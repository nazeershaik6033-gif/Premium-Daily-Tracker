// === LOAN MONEY FLOW — where each loan's money went ===
// A "pool" is one borrowed loan (or LAS). Every rupee that came out of a pool lands in a type: invested, interest of this
// loan, interest/EMI of another loan, the loan's purpose, fees… Whatever is not assigned is "not used yet".
// Entries live in data.calculators.ffEntries, custom types in ffTypes, dismissed suggestions in ffSeen:
//   entry = {id,loanId:poolId,type,amount,date,toId:poolId|null,toName,note,src:"manual"|"ai"|"rule"|"pay"|"move",lock,off,
//            ref:{k,lid?,n?,id?}|null (the payment/holding it came from),inv:holding|null (snapshot of a holding moved out)}
// Holdings in data.investments linked to a loan count as "Invested" without needing an entry. A holding that was really a
// payment is moved out: it leaves the investments list and a snapshot stays on its entry, so it can be moved back.
const FF_NONE=[];
const FF_GROUPS=[["earn","Working for you","#6BD9B5"],["debt","Paying debt","#FF9F6B"],["spend","Spent","#FFC857"],["lend","Lent out","#5EC8C8"]];
const FF_TYPES=[
  {id:"invest",l:"Invested",e:"📈",col:"#6BD9B5",g:"earn",d:"Put into an FD, bond, fund, stock…"},
  {id:"trading",l:"Trading",e:"📊",col:"#7FB8FF",g:"earn",d:"Money you used as trading capital"},
  {id:"own_int",l:"This loan's own interest",e:"🔁",col:"#FF9F6B",g:"debt",d:"Interest of this same loan, paid from its own money"},
  {id:"own_prin",l:"This loan's own EMI / principal",e:"↩️",col:"#F2C38B",g:"debt",d:"EMI or part-payment of this same loan, paid from its own money"},
  {id:"other_int",l:"Another loan's interest",e:"🔗",col:"#F49BD0",g:"debt",d:"Interest of a different loan"},
  {id:"other_emi",l:"Another loan's EMI / part-payment",e:"🏦",col:"#C9A6FF",g:"debt",d:"EMI, principal or part-payment of a different loan"},
  {id:"purpose",l:"The loan's purpose",e:"🎯",col:"#FFC857",g:"spend",d:"What you borrowed it for — wedding, repairs, a purchase…"},
  {id:"fees",l:"Fees & charges",e:"🧾",col:"#A8A29E",g:"spend",d:"Processing fee, GST, insurance, foreclosure charge"},
  {id:"lent",l:"Lent to someone",e:"🤝",col:"#5EC8C8",g:"lend",d:"Money you passed on to a person"},
  {id:"other",l:"Other",e:"🧩",col:"#9AA5B1",g:"spend",d:"Anything else"}
];
// What a payment can be, as the AI and the quick-add see it. "loan" is a payment to a loan; its type is worked out from whose money paid it.
const FF_KINDS={loan:"Payment to a loan",invest:"Invested",trading:"Trading",purpose:"The loan's purpose",fees:"Fees & charges",lent:"Lent to someone",other:"Other"};
const FF_KIND_TYPE={invest:"invest",trading:"trading",purpose:"purpose",fees:"fees",lent:"lent",other:"other"};
const ffNum=x=>{const n=Number(x);return isFinite(n)?n:0};
const ffEntriesRaw=data=>((data.calculators||{}).ffEntries)||FF_NONE;
const ffCustom=data=>((data.calculators||{}).ffTypes)||FF_NONE;
function ffTypeMap(data){const m=new Map();FF_TYPES.forEach(x=>m.set(x.id,x));ffCustom(data).forEach(x=>m.set(x.id,{g:"spend",e:"🏷️",col:"#9AA5B1",...x}));return m}
const ffTy=(tm,id)=>tm.get(id)||tm.get("other");
const ffIntType=id=>id==="own_int"||id==="other_int";
// Money that has come in from a loan so far (not what is left): drawdowns and repaid principal both count.
function ffBase(L){
  if(L.kind==="od")return lnR2((L.principal||0)+(L.odTxns||[]).filter(x=>x.kind==="repay").reduce((a,x)=>a+(x.prin!=null?x.prin:x.amount),0));
  if(L.kind==="flexi")return loanFlexi(L).borrowed;
  return L.principal||0;
}
let _ffPc={a:null,b:null,e:null,v:null};
// Every borrowed loan plus LAS, with the figures the flow needs.
function ffPools(data){
  const a=data.loanTracker,b=data.las,e0=ffEntriesRaw(data);
  if(_ffPc.v&&_ffPc.a===a&&_ffPc.b===b&&_ffPc.e===e0)return _ffPc.v;
  const out=[];
  for(const L of a||[]){
    if(L.direction==="lent")continue;
    const K=LOAN_KINDS[L.kind]||{e:"🏦",l:"Loan"};
    out.push({id:L.id,name:L.lender||K.l,e:K.e,rate:lnCurRate(L),base:ffBase(L),from:L.sanction||L.createdAt||0,L,las:false,closed:!!loanState(L).closed});
  }
  if(b){
    const loan=Math.max(0,ffNum(b.loan)),rep=(b.txns||[]).filter(x=>x.type==="repay").reduce((s,x)=>s+ffNum(x.amount),0);
    if(loan>0||e0.some(x=>x.loanId==="las"||x.toId==="las"))out.push({id:"las",name:"LAS",e:"📈",rate:ffNum(b.rate),base:lnR2(loan+rep),from:b.loanDate||0,L:null,las:true,closed:loan<=0});
  }
  _ffPc={a,b,e:e0,v:out};return out;
}
// Everything that came out of a pool, newest first: stored entries plus holdings linked to a loan (shown as "Invested").
function ffRows(data){
  const ids=new Set(ffPools(data).map(p=>p.id)),es=ffEntriesRaw(data),rows=[];
  const moved=new Set(es.filter(e=>e.ref&&e.ref.k==="inv").map(e=>e.ref.id)),dup=riZjDups(data);
  for(const e of es)if(ids.has(e.loanId))rows.push({...e,amount:ffNum(e.amount),derived:false});
  for(const h of data.investments||[]){
    if(!h.loanId||!ids.has(h.loanId)||moved.has(h.id)||dup.has(h.id))continue;
    rows.push({id:"inv:"+h.id,loanId:h.loanId,type:"invest",amount:ffNum(h.invested),date:h.startDate||h.createdAt||0,toId:null,toName:"",note:h.name||"",src:"inv",lock:true,off:false,ref:{k:"inv",id:h.id},derived:true,h});
  }
  rows.push(...ffAutoRows(data,ids,es));
  return rows.sort((a,b)=>b.date-a.date);
}
// Rows nobody has to type: borrowed money that went into Zerodha (tagged funds, stocks and mutual funds
// count as Invested, at what was put in) and, for LAS, the interest and repayments logged in the LAS tracker.
// A LAS line that already has an entry of its own (AI or by hand) is left to that entry.
function ffAutoRows(data,ids,es){
  const out=[],have=new Set(es.map(e=>ffRefKey(e.ref))),base={toId:null,toName:"",note:"",lock:true,off:false,derived:true};
  for(const[lid,x]of zjLoanShares(data)){
    if(!ids.has(lid))continue;
    for(const it of x.items)if(it.inv>0)out.push({...base,id:"zj:"+lid+":"+(it.sym||it.mf||it.name),loanId:lid,type:"invest",amount:_r2(it.inv),date:it.date||x.fdate||0,src:"zj",h:{name:it.name},zj:{sym:it.sym||null,mf:it.mf||null,val:_r2(it.val)}});
    if(x.rest>0)out.push({...base,id:"zj:"+lid+":rest",loanId:lid,type:"invest",amount:x.rest,date:x.fdate||0,src:"zj",h:{name:"Zerodha · cash & untagged holdings"},zj:{rest:true,val:x.restVal}});
  }
  if(ids.has("las"))for(const tx of (data.las&&data.las.txns)||[]){
    if((tx.type!=="interest"&&tx.type!=="repay")||!(ffNum(tx.amount)>0)||have.has(ffRefKey({k:"las",id:tx.id})))continue;
    const i=tx.type==="interest";
    out.push({...base,id:"las:"+tx.id,loanId:"las",type:i?"own_int":"own_prin",amount:ffNum(tx.amount),date:tx.date||0,note:tx.note||"",src:"las",ref:{k:"las",id:tx.id},h:{name:i?"LAS interest":"LAS repayment"}});
  }
  return out;
}
// One pool's split: amount per type, what is left unassigned, and how much of it went on interest.
function ffSummary(data,pool,rows,tm){
  rows=rows||ffRows(data);tm=tm||ffTypeMap(data);
  const mine=rows.filter(r=>r.loanId===pool.id&&!r.off),by=new Map(),g={earn:0,debt:0,spend:0,lend:0};let used=0;
  for(const r of mine){by.set(r.type,lnR2((by.get(r.type)||0)+r.amount));used=lnR2(used+r.amount)}
  by.forEach((v,k)=>{const gk=ffTy(tm,k).g;g[gk]=lnR2((g[gk]||0)+v)});
  const base=pool.base,idle=Math.max(0,lnR2(base-used)),over=Math.max(0,lnR2(used-base)),now=Date.now();
  const ir=mine.filter(r=>ffIntType(r.type)),intAmt=lnR2(ir.reduce((a,r)=>_ad(a,r.amount),0));
  return{pool,rows:mine,by,g,used,base,idle,over,n:mine.length,intAmt,
    carryYr:lnR2(intAmt*pool.rate/100),carrySoFar:lnR2(ir.reduce((a,r)=>a+r.amount*pool.rate/100*Math.max(0,(now-r.date)/RI_YR),0)),idleYr:lnR2(idle*pool.rate/100)};
}
// All pools together, plus the money moving from one loan into another.
function ffAll(data){
  const pools=ffPools(data),rows=ffRows(data),tm=ffTypeMap(data),sums=pools.map(p=>ffSummary(data,p,rows,tm));
  const by=new Map(),g={earn:0,debt:0,spend:0,lend:0};let base=0,used=0,idle=0,intAmt=0,carryYr=0,idleYr=0;
  for(const s of sums){base+=s.base;used+=s.used;idle+=s.idle;intAmt+=s.intAmt;carryYr+=s.carryYr;idleYr+=s.idleYr;s.by.forEach((v,k)=>by.set(k,lnR2((by.get(k)||0)+v)));for(const k in g)g[k]=lnR2(g[k]+s.g[k])}
  const mv=new Map();
  for(const r of rows){
    if(r.off||!r.toId||r.toId===r.loanId)continue;
    const k=r.loanId+">"+r.toId;let m=mv.get(k);if(!m){m={from:r.loanId,to:r.toId,amt:0,int:0,emi:0,other:0,n:0};mv.set(k,m)}
    m.amt=lnR2(m.amt+r.amount);m.n++;if(r.type==="other_int")m.int=lnR2(m.int+r.amount);else if(r.type==="other_emi")m.emi=lnR2(m.emi+r.amount);else m.other=lnR2(m.other+r.amount);
  }
  return{pools,rows,tm,sums,by,g,base:lnR2(base),used:lnR2(used),idle:lnR2(idle),intAmt:lnR2(intAmt),carryYr:lnR2(carryYr),idleYr:lnR2(idleYr),moves:[...mv.values()].sort((a,b)=>b.amt-a.amt)};
}
// Segments for the split bar: one per type used, then "not used yet".
function ffSegs(sm,tm){
  const segs=[...sm.by.entries()].map(([k,v])=>{const ty=ffTy(tm,k);return{key:k,label:ty.l,e:ty.e,col:ty.col,v}}).sort((a,b)=>b.v-a.v);
  if(sm.idle>0)segs.push({key:"idle",label:"Not used yet",e:"💤",col:null,idle:true,v:sm.idle});
  return segs;
}
// The same facts as plain sentences. {e:emoji,t:text,warn?:true}
function ffWords(sm,cur,what){
  const out=[],base=sm.base,pct=v=>base>0?Math.round(v/base*100):0,rate=sm.pool.rate,nm=what||"this loan";
  if(!sm.n)return[{e:"🧭",t:"Nothing recorded yet for "+nm+". Let AI find the payments, or add them yourself."}];
  const earn=sm.g.earn;
  if(base>0)out.push(earn>=base*.9?{e:"✅",t:`Almost all of ${nm} (${fs(earn,cur)}) is working for you — invested or used for trading.`}
    :earn>0?{e:"📈",t:`${pct(earn)}% of ${nm} (${fs(earn,cur)}) is working for you — invested or used for trading.`}
    :{e:"📈",t:`None of ${nm} is invested or traded yet.`,warn:true});
  if(sm.intAmt>0)out.push({e:"🔁",warn:true,t:`${fs(sm.intAmt,cur)} went to paying interest. That money earns nothing, and you still pay about ${fs(sm.carryYr,cur)} a year in interest on it (at ${rate.toFixed(2)}%).`});
  const emi=(sm.by.get("other_emi")||0)+(sm.by.get("own_prin")||0);
  if(emi>0)out.push({e:"🏦",t:`${fs(emi,cur)} went to EMIs and part-payments of loans.`});
  if(sm.g.spend>0)out.push({e:"🎯",t:`${fs(sm.g.spend,cur)} was spent — the loan's purpose, fees or other things.`});
  if(sm.g.lend>0)out.push({e:"🤝",t:`${fs(sm.g.lend,cur)} was lent to others.`});
  if(sm.idle>0&&base>0)out.push({e:"💤",t:`${fs(sm.idle,cur)} (${pct(sm.idle)}%) isn't assigned to anything yet. Unused money still costs about ${fs(sm.idleYr,cur)} a year in interest.`});
  if(sm.over>0)out.push({e:"⚠️",warn:true,t:`You've assigned ${fs(sm.over,cur)} more than the ${fs(base,cur)} borrowed. Check the amounts.`});
  return out;
}

// --- writing: every change is a pure patch for persist() ---
function ffPatch(data,{add,del,upd,seen,types,invRemove,invAdd}){
  const cals=data.calculators||{},delSet=new Set(del||[]),updMap=new Map((upd||[]).map(u=>[u.id,u]));
  let es=ffEntriesRaw(data).filter(e=>!delSet.has(e.id)).map(e=>updMap.has(e.id)?{...e,...updMap.get(e.id)}:e);
  if(add&&add.length)es=[...es,...add];
  const out={calculators:{...cals,ffEntries:es}};
  if(seen&&seen.length)out.calculators.ffSeen=[...new Set([...(cals.ffSeen||[]),...seen])].slice(-600);
  if(types)out.calculators.ffTypes=types;
  if((invRemove&&invRemove.length)||(invAdd&&invAdd.length)){
    const rm=new Set(invRemove||[]);
    out.investments=[...(data.investments||[]).filter(h=>!rm.has(h.id)),...(invAdd||[])];
  }
  return out;
}
// Entries tied to a payment that was undone or deleted go with it.
function ffDropRefs(data,pred){
  const es=ffEntriesRaw(data);if(!es.some(e=>e.ref&&pred(e.ref)))return{};
  return{calculators:{...(data.calculators||{}),ffEntries:es.filter(e=>!(e.ref&&pred(e.ref)))}};
}
// A deleted loan takes its own entries with it; entries that paid it keep the name but lose the link.
function ffOnLoanDelete(data,L){
  const es=ffEntriesRaw(data);if(!es.some(e=>e.loanId===L.id||e.toId===L.id))return{};
  return{calculators:{...(data.calculators||{}),ffEntries:es.filter(e=>e.loanId!==L.id).map(e=>e.toId===L.id?{...e,toId:null,toName:e.toName||L.lender||"a deleted loan"}:e)}};
}
// Loan money used to pay a loan, recorded from that loan's own payment sheet. parts = {int,prin,fee} for the whole payment;
// fund = {from:poolId,amt} is how much of it came from that pool's money (the rest was the person's own).
function ffFromPay(data,L,fund,total,date,parts,ref,extra){
  if(!fund||!fund.from||!(fund.amt>0)||!(total>0))return null;
  const take=Math.min(fund.amt,total),sc=take/total,pools=ffPools(data),same=fund.from===L.id,name=L.lender||"Loan";
  const mk=(type,amt,r)=>amt*sc>0.004?{id:"ff_"+uid(),loanId:fund.from,type,amount:lnR2(amt*sc),date,toId:L.id,toName:name,note:"",src:"pay",lock:true,off:false,ref:r||ref}:null;
  const es=[mk(same?"own_int":"other_int",parts.int||0),mk(same?"own_prin":"other_emi",parts.prin||0),mk("fees",parts.fee||0),extra?mk(same?"own_prin":"other_emi",extra.amt,extra.ref):null].filter(Boolean);
  if(!es.length||!pools.some(p=>p.id===fund.from))return null;
  return ffPatch(data,{add:es});
}

// --- finding payments that may have used loan money ---
const FF_RX_LOAN=/\b(emi|interest|instal+ment|loan|repay\w*|principal|overdraft|las|flexi)\b/i;
const ffRefKey=r=>r?(r.k+":"+(r.lid||"")+":"+(r.n!=null?r.n:(r.id||""))):"";
const ffEsc=s=>s.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
// People say "HDFC" for "HDFC Personal Loan" and "Bajaj" for "Bajaj Flexi", so a loan is recognised by its distinctive words.
const FF_STOP=new Set("loan loans personal home vehicle car bike bank finance limited ltd the of and flexi od overdraft credit card friends family emi".split(" "));
function ffToks(p){const w=p.name.toLowerCase().split(/[^a-z0-9]+/).filter(Boolean),k=w.filter(x=>x.length>=3&&!FF_STOP.has(x));return k.length?k:w.filter(x=>x.length>=3)}
// The one loan a text names, or null when it names none or can't tell two apart.
function ffMention(txt,pools){
  const low=String(txt||"").toLowerCase();let best=null,tie=false;
  for(const p of pools){
    const tk=ffToks(p);if(!tk.length)continue;
    const hit=tk.filter(x=>new RegExp("\\b"+ffEsc(x)+"\\b").test(low)).length;if(!hit)continue;
    const sc=hit/tk.length+hit/10;
    if(!best||sc>best.sc){best={p,sc};tie=false}else if(sc===best.sc)tie=true;
  }
  return best&&!tie?best.p:null;
}
// "paid from HDFC", "using LAS funds": which loan's money, and which loan is named elsewhere in the text (the one paid).
function ffMentions(txt,pools){
  const low=String(txt||"").toLowerCase();let from=null,rest=low;
  for(const p of pools){
    const alt=ffToks(p).map(ffEsc).join("|");if(!alt)continue;
    const rx=new RegExp("\\b(?:from|using|via|out of|with|by)\\s+(?:the\\s+|my\\s+)?(?:"+alt+")\\b|\\b(?:"+alt+")\\s+(?:\\w+\\s+)?(?:money|funds?|limit|amount)\\b","i");
    const m=rx.exec(low);if(m){from=p;rest=low.slice(0,m.index)+" "+low.slice(m.index+m[0].length);break}
  }
  return{from,to:ffMention(rest,pools)};
}
const ffGuessTo=(txt,pools)=>{const m=ffMentions(txt,pools).to;return m?m.id:null};

// Payments made to loans (and loan-looking expenses) that no entry covers yet, newest first.
function ffCandidates(data,pools){
  pools=pools||ffPools(data);
  const have=new Set(ffEntriesRaw(data).map(e=>ffRefKey(e.ref))),seen=new Set((data.calculators||{}).ffSeen||[]);
  const exps=new Map((data.expenses||[]).map(e=>[e.id,e])),accs=new Map((data.accounts||[]).map(a=>[a.id,a.name])),cards=new Map((data.cards||[]).map(a=>[a.id,a.name]));
  const acct=e=>e?((e.accountId?accs.get(e.accountId):e.cardId?cards.get(e.cardId):null)||""):"";
  const out=[],linked=new Set();
  const add=c=>{c.key=ffRefKey(c.ref);if(!(c.amount>0)||have.has(c.key)||seen.has(c.key))return;out.push(c)};
  for(const p of pools){
    const L=p.L;if(!L)continue;
    const rows=new Map(loanSchedule(L).map(r=>[r.n,r]));
    for(const x of L.payments||[]){
      if(x.auto)continue;
      const e=exps.get(x.expenseId);if(e)linked.add(e.id);
      const r=rows.get(x.n),sc=r&&r.emi>0?Math.min(1,x.amount/r.emi):0;
      add({kind:"pay",lid:L.id,date:x.date,amount:x.amount,interest:r?lnR2(r.interest*sc):0,principal:r?lnR2(r.principal*sc):0,label:"EMI "+x.n+" · "+p.name,acct:acct(e),ref:{k:"pay",lid:L.id,n:x.n}});
    }
    for(const x of L.prepayments||[]){
      const e=exps.get(x.expenseId);if(e)linked.add(e.id);
      add({kind:"pre",lid:L.id,date:x.date,amount:x.amount,interest:0,principal:x.amount,label:(x.foreclosure?"Foreclosure":"Part payment")+" · "+p.name,acct:acct(e),ref:{k:"pre",lid:L.id,id:x.id}});
    }
    for(const x of L.fxTxns||[]){
      if(x.kind!=="repay")continue;
      const e=exps.get(x.expenseId);if(e)linked.add(e.id);
      const sp=x.toInt!=null||x.toPrin!=null;
      add({kind:"fx",lid:L.id,date:x.date,amount:x.amount,interest:sp?ffNum(x.toInt):0,principal:sp?ffNum(x.toPrin):0,label:(x.settle?"Settled · ":"Repayment · ")+p.name+(x.note?" · "+x.note:""),acct:acct(e),ref:{k:"fx",lid:L.id,id:x.id}});
    }
    for(const x of L.odTxns||[]){
      if(x.kind!=="repay")continue;
      const it=ffNum(x.interest);
      add({kind:"od",lid:L.id,date:x.date,amount:x.amount,interest:it,principal:x.prin!=null?ffNum(x.prin):Math.max(0,x.amount-it),label:"Repayment · "+p.name+(x.note?" · "+x.note:""),acct:"",ref:{k:"od",lid:L.id,id:x.id}});
    }
  }
  for(const x of (data.las&&data.las.txns)||[]){
    if(x.type!=="interest"&&x.type!=="repay")continue;
    add({kind:"las",lid:"las",date:x.date,amount:x.amount,interest:x.type==="interest"?x.amount:0,principal:x.type==="repay"?x.amount:0,label:(x.type==="interest"?"LAS interest":"LAS repayment")+(x.note?" · "+x.note:""),acct:"",ref:{k:"las",id:x.id}});
  }
  // Other expenses that read like loan payments. One that matches a loan record (same amount, within a few days) is the same
  // payment logged twice: its note is merged into the record instead of becoming a second line.
  const minD=pools.reduce((m,p)=>p.from?Math.min(m,p.from):m,Infinity);
  for(const e of data.expenses||[]){
    if(e.type!=="expense"||linked.has(e.id)||e.source==="loan_emi")continue;
    if(isFinite(minD)&&e.date<minD)continue;
    const txt=[e.merchant,e.note,e.subcategory,e.payee].filter(Boolean).join(" · ");
    if(!txt||!(FF_RX_LOAN.test(txt)||pools.some(p=>ffToks(p).length&&ffMention(txt,[p]))))continue;
    const twin=out.find(r=>r.kind!=="exp"&&Math.abs(r.amount-e.amount)<0.5&&Math.abs(r.date-e.date)<=4*864e5&&(!ffGuessTo(txt,pools)||ffGuessTo(txt,pools)===r.lid));
    if(twin){twin.label+=" · "+txt;twin.acct=twin.acct||acct(e);continue}
    const isInt=/interest/i.test(txt);
    add({kind:"exp",lid:ffGuessTo(txt,pools),date:e.date,amount:e.amount,interest:isInt?e.amount:0,principal:isInt?0:e.amount,label:txt,acct:acct(e),ref:{k:"exp",id:e.id}});
  }
  return out.sort((a,b)=>b.date-a.date).slice(0,200);
}
// Rules that work without any AI: an explicit mention in the note, or a payment soon after another loan's money arrived.
function ffGuessFrom(c,pools){
  const txt=String(c.label||"").toLowerCase();
  if(/\b(from|using|via|out of|with)\s+(my\s+)?(own|salary|savings?|pocket|income)\b/.test(txt))return{from:"own",why:"The note says it was your own money",conf:"high"};
  const m=ffMentions(txt,pools).from;
  if(m)return{from:m.id,why:"The note mentions "+m.name,conf:"high"};
  let best=null;
  for(const p of pools){
    if(!p.from||p.id===c.lid)continue;
    const d=(c.date-p.from)/864e5;if(d>=0&&d<=10&&(!best||d<best.d))best={p,d};
  }
  if(best){const n=Math.round(best.d);return{from:best.p.id,why:`Paid ${n} day${n===1?"":"s"} after ${best.p.name} was disbursed`,conf:"low"}}
  return{from:null,why:"",conf:"none"};
}
function ffRuleProposal(c,pools){
  const g=ffGuessFrom(c,pools);
  return{pk:c.key,from:g.from,kind:c.lid||FF_RX_LOAN.test(c.label||"")?"loan":"other",to:c.lid||null,why:g.why,conf:g.conf,src:"rule"};
}
// A proposal says whose money paid a payment and what it was; this turns it into entries.
// A payment to a loan is split into interest and principal from that loan's own schedule.
function ffExpand(p,c,pools){
  if(!p.from||p.from==="own")return[];
  const nm=id=>(pools.find(x=>x.id===id)||{}).name||"";
  const mk=(type,amount,toId)=>amount>0.004?{id:"ff_"+uid(),loanId:p.from,type,amount:lnR2(amount),date:c.date,toId:toId||null,toName:toId?nm(toId):"",note:String(c.label||"").slice(0,90),src:p.src||"ai",lock:false,off:false,ref:c.ref||null}:null;
  if(p.kind==="loan"){
    const to=p.to||c.lid||null,same=!!to&&to===p.from;
    let i=ffNum(c.interest),pr=ffNum(c.principal);const sum=i+pr;
    if(sum<=0.004){if(/interest/i.test(c.label||""))i=c.amount;else pr=c.amount}
    else if(Math.abs(sum-c.amount)>0.5){const k=c.amount/sum;i*=k;pr*=k}
    return[mk(same?"own_int":"other_int",i,to),mk(same?"own_prin":"other_emi",pr,to)].filter(Boolean);
  }
  return[mk(FF_KIND_TYPE[p.kind]||"other",c.amount,null)].filter(Boolean);
}
// Same thing for a typed sentence when no AI key is set: amount, date, loan names and the kind of payment, by keyword.
const FF_MONTHS=["jan","feb","mar","apr","may","jun","jul","aug","sep","oct","nov","dec"];
function ffBasicParse(text,pools,today){
  const s=String(text||"").replace(/,/g,""),low=s.toLowerCase();let amount=0,m;
  const rx=/(?:₹|rs\.?\s*|inr\s*)?(\d+(?:\.\d+)?)\s*(k|thousand|l|lac|lakh|lakhs|cr|crore)?(?![a-z0-9])/gi;
  while((m=rx.exec(s))){
    const after=s.slice(m.index+m[0].length,m.index+m[0].length+5).toLowerCase(),before=s.slice(Math.max(0,m.index-12),m.index).toLowerCase();
    if(/^\s*(st|nd|rd|th)\b/.test(after)||/^\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/.test(after)||/\bon\s*$/.test(before)||/(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s*$/.test(before))continue;
    const u=(m[2]||"").toLowerCase(),mult=/^(k|thousand)$/.test(u)?1e3:/^(l|lac|lakh|lakhs)$/.test(u)?1e5:/^(cr|crore)$/.test(u)?1e7:1,v=parseFloat(m[1])*mult;
    if(v>amount)amount=v;
  }
  if(!(amount>0))return[];
  let date=lnDay(today);
  if(/\byesterday\b/.test(low))date=lnDay(today-864e5);
  else{
    const d1=low.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*(?:\s+(\d{4}))?/),d2=low.match(/\b(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\s+(\d{1,2})(?:st|nd|rd|th)?(?:\s+(\d{4}))?/);
    const dd=d1?{d:+d1[1],m:FF_MONTHS.indexOf(d1[2]),y:d1[3]}:d2?{d:+d2[2],m:FF_MONTHS.indexOf(d2[1]),y:d2[3]}:null;
    if(dd&&dd.d>=1&&dd.d<=31){const now=new Date(today);let ts=new Date(dd.y?+dd.y:now.getFullYear(),dd.m,dd.d).getTime();if(!dd.y&&ts>today+864e5)ts=new Date(now.getFullYear()-1,dd.m,dd.d).getTime();date=ts}
  }
  // which loan's money, and which loan was paid
  const mm=ffMentions(low,pools),named=pools.filter(p=>ffMention(low,[p])),own=/\b(same|its own|own interest|this loan|itself)\b/.test(low);
  let from=mm.from?mm.from.id:null,to=mm.to?mm.to.id:null;
  if(!from&&to&&own)from=to;
  else if(!from&&to&&named.length>1)from=(named.find(p=>p.id!==to)||{}).id||null;
  else if(!from&&!to&&named.length===1)from=named[0].id;
  if(from&&!to&&own)to=from;
  const isInt=/interest/.test(low);
  let kind="other";
  if(isInt||/\b(emi|instal+ment|principal|part ?payment|prepay\w*|repay\w*|foreclos\w*)\b/.test(low))kind="loan";
  else if(/\b(invest\w*|fd|fixed deposit|bond|sgb|mutual|mf|stocks?|shares?|sip|nps|ppf)\b/.test(low))kind="invest";
  else if(/\btrad(e|ing)\b/.test(low))kind="trading";
  else if(/\b(fees?|charges?|gst|processing|insurance|stamp)\b/.test(low))kind="fees";
  else if(/\b(lent|lend|gave|friend|brother|sister|cousin)\b/.test(low))kind="lent";
  else if(/\b(wedding|renovat\w*|repairs?|bought|buy|purchase|furniture|tuition|travel|medical|purpose)\b/.test(low))kind="purpose";
  if(kind==="loan"&&!to)to=from&&named.length===1?from:null;
  return[{pk:"d_"+uid(),from,kind,to,why:"Read from your sentence",conf:"low",src:"rule",c:{date,amount,interest:kind==="loan"&&isInt?amount:0,principal:kind==="loan"&&!isInt?amount:0,label:s.trim().slice(0,90),ref:null,lid:to}}];
}

// --- AI: it only proposes; every reply is checked against known ids before anything is shown ---
function ffParseAi(txt){
  let s=String(txt||"").replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");
  const fence=s.match(/```(?:json)?\s*([\s\S]*?)```/i);if(fence)s=fence[1];
  const m=s.match(/\{[\s\S]*\}/);
  try{const j=JSON.parse(m?m[0]:s);return{answer:String(j.answer||""),items:Array.isArray(j.items)?j.items:[]}}catch{return null}
}
const ffAiText=r=>(r.content&&r.content[0]&&r.content[0].text)||"";
function ffAiErr(e){return e.code==="NO_API_KEY"?"Add an AI API key in Settings → AI Assistant to use this.":(e.message||"Something went wrong.")}
function ffCleanScan(raw,keys,poolIds){
  const out=[];
  for(const x of Array.isArray(raw)?raw:[]){
    if(!x||!keys.has(String(x.key)))continue;
    const from=x.from==null||x.from==="own"?"own":String(x.from);
    if(from!=="own"&&!poolIds.has(from))continue;
    out.push({pk:String(x.key),from,kind:FF_KINDS[x.kind]?x.kind:"loan",to:x.to&&poolIds.has(String(x.to))?String(x.to):null,why:String(x.why||"").slice(0,140),conf:x.conf==="low"?"low":"high",src:"ai"});
  }
  return out;
}
async function ffAiScan(data,cands,pools){
  const pl=pools.map(p=>({id:p.id,name:p.name,rate:p.rate,amount:Math.round(p.base),disbursed:p.from?lnYMD(p.from):null}));
  const sys=`You sort a person's payments for a loan-money tracker (India, ₹). They have several loans and sometimes use one loan's money to pay another loan's interest or EMI, or the same loan's own interest. For each payment decide: (1) "from" — the id of the loan whose money paid it, or "own" if it came from their own income or savings; (2) "kind" — "loan" if it pays a loan, otherwise invest | trading | purpose | fees | lent | other; (3) "to" — for kind loan, the id of the loan that was paid (use paid_to when it is given). Decide "from" only from evidence: the text (for example "from HDFC", "using LAS"), the account, and timing (a payment soon after a loan was disbursed or drawn is often paid from it). With no evidence choose "own" and set conf "low". Reply with ONLY a JSON object: {"answer":"one short sentence","items":[{"key":"<key>","from":"<loan id>|own","kind":"loan|invest|trading|purpose|fees|lent|other","to":"<loan id>|null","conf":"high|low","why":"max 12 words"}]}. Use only keys from PAYMENTS and ids from LOANS.`;
  const poolIds=new Set(pools.map(p=>p.id)),out=[];let answer="";
  for(let i=0;i<cands.length;i+=40){
    const chunk=cands.slice(i,i+40),keys=new Set(chunk.map(c=>c.key));
    const pay=chunk.map(c=>({key:c.key,date:lnYMD(c.date),amount:c.amount,text:String(c.label||"").slice(0,120),paid_to:c.lid||null,account:c.acct||undefined}));
    const r=await cAPI({system:sys,max_tokens:2500,messages:[{role:"user",content:`TODAY: ${lnYMD(Date.now())}\nLOANS:\n${JSON.stringify(pl)}\n\nPAYMENTS:\n${JSON.stringify(pay)}`}]});
    const p=ffParseAi(ffAiText(r));if(!p)throw new Error("The AI reply wasn't in a usable format — try again.");
    if(p.answer)answer=p.answer;out.push(...ffCleanScan(p.items,keys,poolIds));
  }
  return{answer,items:out};
}
async function ffAiDescribe(data,text,pools){
  const pl=pools.map(p=>({id:p.id,name:p.name,rate:p.rate}));
  const sys=`You turn a sentence about loan money into records for a tracker (India, ₹). Reply with ONLY a JSON object: {"answer":"one short plain sentence","items":[{"amount":number,"date":"YYYY-MM-DD","from":"<loan id>|null","kind":"loan|invest|trading|purpose|fees|lent|other","to":"<loan id>|null","interest":number,"principal":number,"note":"short","why":"max 12 words"}]}. "from" is the loan whose money was used; "to" is the loan that was paid (kind loan only). For kind loan give "interest" and "principal" when the sentence says how the payment splits, otherwise leave them 0. Work out dates relative to TODAY. Use only ids from LOANS. If the sentence does not say which loan's money was used, set "from" to null. Never invent amounts.`;
  const r=await cAPI({system:sys,max_tokens:1200,messages:[{role:"user",content:`TODAY: ${lnYMD(Date.now())}\nLOANS:\n${JSON.stringify(pl)}\n\nSENTENCE: ${String(text).slice(0,600)}`}]});
  const p=ffParseAi(ffAiText(r));if(!p)throw new Error("The AI reply wasn't in a usable format — try rephrasing.");
  const ids=new Set(pools.map(x=>x.id)),today=lnDay(Date.now()),out=[];
  for(const x of p.items){
    if(!x)continue;const amount=ffNum(x.amount);if(!(amount>0))continue;
    const from=x.from==null?null:(x.from==="own"?"own":(ids.has(String(x.from))?String(x.from):null)),to=x.to&&ids.has(String(x.to))?String(x.to):null,kind=FF_KINDS[x.kind]?x.kind:"other";
    out.push({pk:"d_"+uid()+out.length,from,kind,to,why:String(x.why||"").slice(0,140),conf:"high",src:"ai",c:{date:(x.date&&lnFromYMD(String(x.date)))||today,amount,interest:Math.max(0,ffNum(x.interest)),principal:Math.max(0,ffNum(x.principal)),label:String(x.note||"").slice(0,90),ref:null,lid:to}});
  }
  return{answer:p.answer,items:out};
}

// --- reinvestments that are really payments ---
const FF_RX_PAY=/\b(interest|emi|instal+ment|loan|repay\w*|principal|processing|fees?|charges?|gst|penalt\w*|overdraft)\b/i;
function ffInvType(h,kind,to,part){
  if(kind==="loan"){const same=!to||to===h.loanId;return part==="interest"?(same?"own_int":"other_int"):(same?"own_prin":"other_emi")}
  return FF_KIND_TYPE[kind]||"other";
}
// Holdings whose name or note reads like a payment. Real FDs, funds and stocks are never flagged.
function ffInvFlags(data,pools){
  pools=pools||ffPools(data);
  const ids=new Set(pools.map(p=>p.id)),out=[];
  for(const h of data.investments||[]){
    if(!h.loanId||!ids.has(h.loanId))continue;
    const txt=[h.name,h.note].filter(Boolean).join(" · ");
    if(!FF_RX_PAY.test(txt)||riMarket(h.type)||(ffNum(h.rate)>0&&h.maturityDate))continue;
    const low=txt.toLowerCase(),named=ffMention(low,pools),toId=named?named.id:h.loanId;
    const fee=/\b(fees?|charges?|gst|processing|penalt\w*)\b/.test(low),int=/\binterest\b/.test(low);
    out.push({h,type:fee?"fees":ffInvType(h,"loan",toId,int?"interest":"principal"),toId:fee?null:toId,why:"“"+String(h.name||"").slice(0,40)+"” reads like a payment, not an investment",src:"rule"});
  }
  return out;
}
async function ffAiInv(data,pools){
  const hs=(data.investments||[]).filter(h=>h.loanId&&pools.some(p=>p.id===h.loanId));
  if(!hs.length)return{answer:"",items:[]};
  const pl=pools.map(p=>({id:p.id,name:p.name}));
  const sys=`You review the list of "reinvestments" a person recorded for money borrowed from loans. Some entries are not real investments: they are payments of loan interest or EMI, fees, or spending. A real investment is an FD, bond, SGB, mutual fund, stock, NPS or similar that can earn a return. Reply with ONLY a JSON object: {"answer":"one short sentence","items":[{"id":"<holding id>","investment":false,"kind":"loan|fees|purpose|lent|other","part":"interest|principal","to":"<loan id>|null","why":"max 12 words"}]}. Include ONLY entries that are not real investments. For kind loan, "to" is the loan that was paid and "part" says whether it was interest or principal/EMI. Use only ids from HOLDINGS and LOANS.`;
  const list=hs.slice(0,80).map(h=>({id:h.id,name:String(h.name||"").slice(0,60),type:h.type,invested:ffNum(h.invested),note:String(h.note||"").slice(0,80),rate:h.rate==null?null:ffNum(h.rate),maturity:h.maturityDate?lnYMD(h.maturityDate):null,funded_by:h.loanId}));
  const r=await cAPI({system:sys,max_tokens:2000,messages:[{role:"user",content:`LOANS:\n${JSON.stringify(pl)}\n\nHOLDINGS:\n${JSON.stringify(list)}`}]});
  const p=ffParseAi(ffAiText(r));if(!p)throw new Error("The AI reply wasn't in a usable format — try again.");
  const ids=new Set(pools.map(x=>x.id)),byId=new Map(hs.map(h=>[h.id,h])),out=[];
  for(const x of p.items){
    const h=x&&byId.get(String(x.id));if(!h||x.investment!==false)continue;
    const kind=FF_KINDS[x.kind]&&x.kind!=="invest"&&x.kind!=="trading"?x.kind:"other",to=x.to&&ids.has(String(x.to))?String(x.to):null;
    out.push({h,type:ffInvType(h,kind,to,x.part==="interest"?"interest":"principal"),toId:kind==="loan"?(to||h.loanId):null,why:String(x.why||"").slice(0,140),src:"ai"});
  }
  return{answer:p.answer,items:out};
}
// Moving a holding out of Reinvestments: it leaves the investments list; a snapshot stays on its entry so it can be moved back.
function ffMoveOut(data,items){
  const pools=ffPools(data),nm=id=>(pools.find(x=>x.id===id)||{}).name||"",es=[],rm=[];
  for(const it of items){
    const h=it.h;rm.push(h.id);
    es.push({id:"ff_"+uid(),loanId:h.loanId,type:it.type,amount:ffNum(h.invested),date:h.startDate||h.createdAt||Date.now(),toId:it.toId||null,toName:it.toId?nm(it.toId):"",note:String(h.name||"").slice(0,90),src:it.src||"rule",lock:false,off:false,ref:{k:"inv",id:h.id},inv:h});
  }
  return ffPatch(data,{add:es,invRemove:rm});
}
function ffMoveBack(data,entryId){
  const e=ffEntriesRaw(data).find(x=>x.id===entryId);if(!e||!e.inv)return null;
  const has=(data.investments||[]).some(h=>h.id===e.inv.id);
  return ffPatch(data,{del:[entryId],invAdd:has?[]:[e.inv]});
}
// Capital put into trading from a loan, for the yearly-return maths in riLoanSummary.
const ffTradingCapital=(data,loanId)=>ffEntriesRaw(data).filter(e=>e.loanId===loanId&&e.type==="trading"&&!e.off);

