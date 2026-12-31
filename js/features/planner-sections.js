// === PLANNER: EVERY SECTION OF THE APP, IN ONE SHAPE ===
// The Planner can add, edit and delete in every section. Each kind of item is described once here
// (plnSpec) and one form (PlnForm in planner-ui.js) draws it. Everything returns persist() patches.
const plnPayVal=x=>x&&x.cardId?"card:"+x.cardId:x&&x.accountId?"acc:"+x.accountId:"";
const plnPayOf=v=>{const s=String(v||""),i=s.indexOf(":"),k=s.slice(0,i),id=s.slice(i+1);
  return{accountId:k==="acc"?id:null,cardId:k==="card"?id:null}};
const plnPut=(d,f,id,p)=>({[f]:(d[f]||[]).map(x=>x.id===id?{...x,...p}:x)});
const plnCut=(d,f,id)=>({[f]:(d[f]||[]).filter(x=>x.id!==id)});
const plnPush=(d,f,x)=>({[f]:[...(d[f]||[]),x]});
const plnNum=(v,d0=null)=>{const n=parseFloat(v);return isFinite(n)?_r2(n):d0};
const plnD=ts=>ts?new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"";
const plnOrd=n=>n+(n%10===1&&n!==11?"st":n%10===2&&n!==12?"nd":n%10===3&&n!==13?"rd":"th");
// A date from the form, keeping the time of day the item had.
const plnTs=(v,old)=>{const m=String(v||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);if(!m)return old||Date.now();
  if(old&&tsToYMD(old)===v)return old;const x=old?new Date(old):new Date(2000,0,1,12),now=Date.now();
  const ts=new Date(+m[1],+m[2]-1,+m[3],x.getHours(),x.getMinutes()).getTime();return!old&&v===tsToYMD(now)?now:ts};
const PLN_FREQ=()=>FQ.map(x=>[x.id,x.label]);
const PLN_ACC_T=[["savings","Savings"],["checking","Bank account"],["cash","Cash"],["investment","Investment"],["other","Other"]];
const ledSign=k=>k==="gave"||k==="repaid"?1:-1;
const ledBal=p=>_r2((p.entries||[]).reduce((s,e)=>s+ledSign(e.kind)*(+e.amount||0),0));
const PLN_LED=[["gave","I gave"],["got","I got back"],["borrow","I borrowed"],["repaid","I paid back"]];
// Recurring rules after a change: anything already due is added at once, as the Recurring screen does.
function plnRecSave(d,list){const{newExpenses,updatedRecurring}=pr(list,d.expenses||[]);
  return{recurring:updatedRecurring,...(newExpenses.length?{expenses:plnSort([...newExpenses,...(d.expenses||[])])}:{})}}

// ---- the month in numbers (Live, Control and the Dashboard read this) ----
const plnIsDaily=e=>e.type==="expense"&&!e.archived&&!["recurring","bill","loan_emi","savings"].includes(e.source);
function plnSum(d,from,to,now=Date.now()){
  const F=plnFlow(d,from,to,now),exps=d.expenses||[],G={};
  for(const k of["rec","emi","bill","sav","card","sip","ue","income"]){const R=F.rows.filter(r=>r.kind===k&&r.state!=="skipped"),done=R.filter(r=>r.state==="done"),due=R.filter(r=>r.state==="due");
    const s=(L,f)=>_r2(L.reduce((a,r)=>a+(f?Math.abs(r.cash):r.amount),0));
    G[k]={rows:R,total:s(R),paid:s(done),left:s(due),cash:s(R,1),cashPaid:s(done,1),n:R.length,nDone:done.length,next:due[0]||null}}
  const inM=e=>e.date>=from&&e.date<to,daily=exps.filter(e=>plnIsDaily(e)&&inM(e)&&!e.planUe),spent=_r2(daily.reduce((s,e)=>s+netAmt(e),0));
  const byCat={};for(const e of daily){const k=e.category||"other",x=byCat[k]=byCat[k]||{id:k,total:0,list:[]};x.total=_r2(x.total+netAmt(e));x.list.push(e)}
  const cats=Object.values(byCat).sort((a,b)=>b.total-a.total),dCash=_r2(daily.filter(e=>!e.cardId).reduce((s,e)=>s+netAmt(e),0));
  // Usual everyday spending by this day of the month, from up to three earlier months.
  let usual=null;if(F.cur){const v=[];for(let k=1;k<=3;k++){const a=new Date(from),b=new Date(from);a.setMonth(a.getMonth()-k);b.setMonth(b.getMonth()-k+1);
      const L=exps.filter(e=>plnIsDaily(e)&&!e.planUe&&e.date>=a.getTime()&&e.date<b.getTime());if(!L.length)continue;
      const till=Math.min(b.getTime(),plnAddDays(a.getTime(),F.i0+1));v.push(L.filter(e=>e.date<till).reduce((s,e)=>s+netAmt(e),0))}
    if(v.length)usual=_r2(v.reduce((a,b)=>a+b,0)/v.length)}
  const incs=exps.filter(e=>e.type==="income"&&!e.archived&&inM(e)),got=_r2(incs.reduce((s,e)=>s+(+e.amount||0),0)),inc=_r2(got+G.income.left);
  // Where the month's money goes, as money leaving your accounts: card spending shows up as the card bill.
  const parts=[["rec","Recurring","lv"],["emi","Loan EMIs","ac"],["daily","Daily","cr"],["sav","Savings","mt"],["card","Card bills","co"],["bill","Bills","gd"],["ue","Planned once","ac"],["sip","SIPs","mt"]]
    .map(([k,l,col])=>({k,l,col,plan:k==="daily"?_r2(dCash+F.flexCash):G[k].cash,paid:k==="daily"?dCash:G[k].cashPaid})).filter(x=>x.plan>0||x.paid>0);
  const out=_r2(parts.reduce((s,x)=>s+x.plan,0)),paid=_r2(parts.reduce((s,x)=>s+x.paid,0));
  return{d,from,to,F,C:F.C,G,daily:{list:daily,spent,plan:_r2(spent+F.flex),cats,usual},incs,got,inc,parts,out,paid,free:_r2(inc-out),
    done:F.rows.filter(r=>r.state==="done").length,due:F.due.length};
}
const plnLoans=d=>(d.loanTracker||[]).filter(L=>L.direction!=="lent").map(L=>{let st;try{st=loanState(L)}catch(e){return null}return{L,st}}).filter(Boolean);
const plnOwe=d=>plnLoans(d).reduce((s,x)=>s+(x.st.closed?0:x.st.outstanding),0);
const plnShort=(n,cu)=>{const a=Math.abs(n);return cu==="₹"&&a>=1e5?(n<0?"-":"")+cu+(a>=1e7?(a/1e7).toFixed(2)+"Cr":(a/1e5).toFixed(2)+"L"):(n<=-.5?"-":"")+fm(Math.round(a),cu)};

// ---- sections: tile, number and list ----
// row = {kind,id,name,sub,amount,em,key,def,raw,grp,tone,done}
const plnTxRow=e=>{const ct=co(e.category)||{};return{kind:e.type==="income"?"inc":"tx",id:e.id,name:e.merchant||e.payee||e.note||ct.label||"Entry",
  sub:plnD(e.date)+" · "+(ct.label||""),amount:e.type==="income"?e.amount:netAmt(e),em:ct.emoji,def:e.type==="income"?"@income":"@exp",raw:e}};
const PLN_SEC={
  accounts:{l:"Accounts",ic:"wallet",col:"ac",view:"accounts",add:[["acc","Account"]],num:(d,S)=>plnShort(S.F.cur?S.F.nowBal:plnAccSum(d),d.currency),
    rows:d=>(d.accounts||[]).map(a=>({kind:"acc",id:a.id,name:a.name,sub:(PLN_ACC_T.find(x=>x[0]===a.type)||["","Account"])[1],amount:ab(a,d.expenses||[],d.openingBalances),em:a.emoji,key:"acc:"+a.id,def:"@acc",raw:a}))},
  expenses:{l:"Expenses",ic:"receipt",col:"cr",add:[["tx","Expense"]],num:(d,S)=>plnShort(S.daily.spent,d.currency),
    rows:(d,S)=>(d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.date>=S.from&&e.date<S.to).map(plnTxRow)},
  income:{l:"Income",ic:"briefcase",col:"mt",add:[["inc","Income"],["once:income","Expected income"]],num:(d,S)=>plnShort(S.inc,d.currency),
    rows:(d,S)=>[...S.F.rows.filter(r=>r.kind==="income"&&r.state!=="done").map(plnOnceRow),...S.incs.map(e=>({...plnTxRow(e),grp:"Received"}))]},
  recurring:{l:"Recurring",ic:"repeat",col:"lv",view:"recurring",add:[["rec","Recurring expense"]],num:d=>{const n=(d.recurring||[]).filter(r=>!r.stopped).length;return n+(n===1?" item":" items")},
    rows:d=>[...(d.recurring||[])].sort((a,b)=>(a.stopped?1:0)-(b.stopped?1:0)||(a.nextDate||0)-(b.nextDate||0)).map(r=>({kind:"rec",id:r.id,name:planRecLabel({r}),em:r.emoji||(co(r.category)||{}).emoji,key:"rec:"+r.id,def:"@rec",raw:r,
      sub:r.stopped?"Paused":`${(FQ.find(x=>x.id===r.frequency)||{}).label||"Monthly"} · next ${plnD(r.nextDate)}`,amount:r.amount,grp:r.stopped?"Paused":"Active"}))},
  bills:{l:"Bills",ic:"zap",col:"gd",view:"bills",add:[["bill","Bill"]],num:(d,S)=>{const n=S.G.bill.n-S.G.bill.nDone;return S.G.bill.n?(n?n+" due":"All paid"):"None yet"},
    rows:(d,S)=>(d.bills||[]).map(b=>{const m=S.G.bill.rows.find(r=>r.src.id===b.id),dn=m&&m.state==="done";return{kind:"bill",id:b.id,name:b.name,sub:dn?"Paid "+plnD(m.e.date):"Due on the "+plnOrd(b.dueDay||1),
      amount:dn?m.amount:b.amount,em:b.emoji,key:"bill:"+b.id,def:"@bill",raw:b,month:m,done:dn,grp:dn?"Paid":"To pay"}})},
  loans:{l:"Loans",ic:"bank",col:"ac",view:"loanTracker",add:[["go:loanTracker","Loan"]],num:d=>plnShort(plnOwe(d),d.currency),
    rows:(d,S)=>plnLoans(d).sort((a,b)=>(a.st.closed?1:0)-(b.st.closed?1:0)).map(({L,st})=>({kind:"loan",id:L.id,name:L.lender||"Loan",amount:st.outstanding,def:"@emi",key:"loan:"+L.id,raw:L,st,grp:st.closed?"Closed":"Active",
      month:S.G.emi.rows.find(r=>r.src.L.id===L.id),sub:st.closed?"Closed":st.next?`EMI ${fm(st.next.emi,d.currency)} · ${plnD(st.next.due)} · ${st.remainingN} left`:L.kind==="od"?"Overdraft":"No fixed EMI"}))},
  cards:{l:"Cards",ic:"card",col:"co",view:"cards",add:[["card","Card"]],num:(d,S)=>plnShort(S.G.card.left,d.currency),
    rows:d=>(d.cards||[]).map(cr=>{let cy=null;try{if(cr.type==="credit")cy=cc(cr,d.expenses||[])}catch(e){}return{kind:"card",id:cr.id,name:cr.name||"Card",em:null,key:"card:"+cr.id,def:"@card",raw:cr,cy,
      amount:cy?_r2((cy.outstanding||0)+(cy.currentSpend||0)):null,sub:cy&&cy.outstanding>0?`${fm(cy.outstanding,d.currency)} due ${plnD(cy.dueDate)}`:cr.last4?"•• "+cr.last4:cr.type==="credit"?"Nothing due":"Card"}})},
  savings:{l:"Savings",ic:"piggy",col:"mt",view:"savings",add:[["pot","Savings pot"],["plan","Automatic saving"]],num:d=>plnShort((d.savingsPots||[]).reduce((s,p)=>s+savPotBal(p,d.expenses),0),d.currency),
    rows:d=>[...(d.savingsPots||[]).map(p=>({kind:"pot",id:p.id,name:p.name,sub:p.target?`Goal ${fm(p.target,d.currency)}`:"Savings pot",amount:savPotBal(p,d.expenses),em:p.emoji,key:"pot:"+p.id,def:"@sav",raw:p,grp:"Pots"})),
      ...savAutoOf(d).plans.map(p=>{const pot=savPotOf(d,p.potId);return{kind:"plan",id:p.id,name:"To "+(pot?pot.name:"a pot"),sub:p.stopped?"Paused":`${(FQ.find(x=>x.id===p.freq)||{}).label||"Monthly"} · next ${plnD(p.nextDate)}`,
        amount:p.amount,em:pot&&pot.emoji,key:"pot:"+p.potId,def:"@sav",raw:p,grp:"Automatic"}})]},
  goals:{l:"Goals",ic:"target",col:"lv",view:"goals",add:[["goal","Goal"]],num:d=>{const n=(d.goals||[]).filter(g=>(g.currentBalance||0)<(g.target||0)).length;return n?n+" active":"None yet"},
    rows:d=>(d.goals||[]).map(g=>({kind:"goal",id:g.id,name:g.name,sub:`${Math.round(Math.min(1,(g.currentBalance||0)/(g.target||1))*100)}% of ${fm(g.target||0,d.currency)}`,amount:g.currentBalance||0,em:g.emoji,key:"goal:"+g.id,def:"@goal",raw:g}))},
  budget:{l:"Budget",ic:"chart",col:"gd",add:[],num:(d,S)=>S.C.planned>0?plnShort(S.C.planned,d.currency):"Not set",
    rows:(d,S)=>plnLines(d,S.F).rows.map(l=>({kind:"line",id:l.id,name:l.label,amount:l.plan||null,sub:l.plan?`${fm(l.spent,d.currency)} spent · ${PLN_ST[l.status][0]}`:l.spent?`${fm(l.spent,d.currency)} spent, no plan`:"No plan",
      em:l.ic.em,key:"line:"+l.id,def:l.id,raw:l,tone:l.status==="over"?"co":null,used:l.used,grp:l.used?"In use":"Not used"})).sort((a,b)=>(b.used?1:0)-(a.used?1:0))},
  investments:{l:"Investments",ic:"trend",col:"mt",view:"investments",add:[["inv","Investment"]],num:d=>plnShort((d.investments||[]).reduce((s,x)=>s+invCurrent(x),0),d.currency),
    rows:d=>(d.investments||[]).map(x=>({kind:"inv",id:x.id,name:x.name||invType(x.type).label,sub:x.sip&&x.sip.enabled?`SIP ${fm(x.sip.amount,d.currency)} on the ${plnOrd(x.sip.day)}`:`Put in ${fm(x.invested||0,d.currency)}`,
      amount:invCurrent(x),em:x.emoji||invType(x.type).emoji,key:"inv:"+x.id,def:"@sip",raw:x}))},
  groceries:{l:"Groceries",ic:"cart",col:"cr",view:"groceries",add:[["tx:groceries","Grocery bill"]],num:(d,S)=>{const x=S.daily.cats.find(y=>y.id==="groceries");return plnShort(x?x.total:0,d.currency)},
    rows:(d,S)=>(d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.category==="groceries"&&e.date>=S.from&&e.date<S.to).map(e=>{const n=grocItemsOf(e).length;return{...plnTxRow(e),sub:plnD(e.date)+(n?` · ${n} items`:"")}})},
  lending:{l:"Lending",ic:"handshake",col:"gd",view:"diary",add:[["lent","Money given or taken"],["person","Person"]],num:d=>plnShort((d.ledger||[]).reduce((s,p)=>s+ledBal(p),0),d.currency),
    rows:d=>[...(d.ledger||[]).map(p=>{const b=ledBal(p);return{kind:"person",id:p.id,name:p.name,sub:b>0?"Owes you":b<0?"You owe":"Settled",amount:Math.abs(b),em:null,key:"led:"+p.id,def:"@led",raw:p,grp:"People"}}),
      ...(d.ledger||[]).flatMap(p=>(p.entries||[]).map(e=>{const x=e.expenseId&&(d.expenses||[]).find(y=>y.id===e.expenseId);return x?{...plnTxRow(x),id:e.id,name:p.name,sub:`From an expense · ${plnD(e.date)}`,amount:e.amount,grp:"Entries",ts:e.date}
        :{kind:"lent",id:e.id,name:p.name,sub:`${(PLN_LED.find(k=>k[0]===e.kind)||["","Entry"])[1]} · ${plnD(e.date)}`,amount:e.amount,def:"@led",key:"led:"+p.id,raw:{...e,personId:p.id},grp:"Entries",ts:e.date}})).sort((a,b)=>b.ts-a.ts)]},
  once:{l:"Planned once",ic:"cal",col:"ac",view:"upcomingExp",add:[["once:ue","Planned expense"],["once:income","Expected income"],["once:sav","One-time saving"]],num:(d,S)=>{const n=[...S.G.ue.rows,...S.F.due.filter(r=>r.item)].filter(r=>r.state==="due").length;return n?n+" to come":"None yet"},
    rows:(d,S)=>S.F.rows.filter(r=>r.kind==="ue"||r.item).map(plnOnceRow)},
  payslips:{l:"Payslips",ic:"doc",col:"ac",view:"payslips",add:[["go:payslips","Payslip"]],num:d=>{const n=((d.payslips||{}).slips||[]).length;return n?n+(n===1?" slip":" slips"):"None yet"},
    rows:d=>[...((d.payslips||{}).slips||[])].sort((a,b)=>a.ym<b.ym?1:-1).map(s=>({kind:"slip",id:s.id||s.ym,name:new Date(s.ym+"-15").toLocaleDateString("en-GB",{month:"long",year:"numeric"}),sub:"Payslip",amount:null,def:"@slip",key:"slip:"+s.ym,raw:s}))},
  categories:{l:"Categories",ic:"tag",col:"lv",view:"categories",add:[["cat","Category"]],num:()=>String(ceAll().length),
    rows:(d,S)=>{const m=Object.fromEntries(S.daily.cats.map(x=>[x.id,x.total]));return ceAll().map(x=>({kind:"cat",id:x.id,name:x.label,sub:m[x.id]?"This month":"Not used this month",amount:m[x.id]||null,em:x.emoji,key:"cat:"+x.id,def:"@exp",raw:x}))}}
};
const plnAccSum=d=>(d.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type)).reduce((s,a)=>s+ab(a,d.expenses||[],d.openingBalances),0);
const plnOnceRow=r=>({kind:"row",id:r.id,name:r.name,sub:`${r.sub} · ${plnD(r.ts)}`,amount:r.amount,em:r.em,def:r.def,key:r.key,raw:r,done:r.state==="done",grp:r.state==="done"?"Done":r.state==="skipped"?"Skipped":"To come"});
// Sections in the user's order (calculators.planner.secs = {order:[],off:[]}).
const PLN_BOARD_DEF=["income","bills","expenses","recurring","loans","savings","cards","lending"];
function plnOrder(d,which){
  const P=((d.calculators||{}).planner||{})[which]||{},all=Object.keys(PLN_SEC),o2=(P.order||[]).filter(k=>PLN_SEC[k]);
  const base=which==="board"?[...PLN_BOARD_DEF,...all.filter(k=>!PLN_BOARD_DEF.includes(k))]:all,order=[...o2,...base.filter(k=>!o2.includes(k))];
  const off=P.off||(which==="board"?all.filter(k=>!PLN_BOARD_DEF.includes(k)):[]);
  return{order,off,on:order.filter(k=>!off.includes(k))};
}

// ---- one form per kind ----
// spec = {title,sub,key,em,def,fields,init,save(v)→patch|null,acts:[{l,patch|run}],dels:[{l,sub,patch}],view}
// field = {k,l,t:"text|money|date|day|sel|cat|pay|acc",opts,req,ph,when(v)}
const F_=(k,l,ty,more)=>({k,l,t:ty,...more});
const plnPayF=()=>F_("pay","Paid from","pay"),plnCatF=k=>F_("category","Category","cat",{ck:k});
function plnTxSpec(d,raw,ctx,inc){
  const e=raw||{},cur=d.currency,E=d.expenses||[],a0=(d.accounts||[])[0],cat=ctx.cat||(inc?"salary":"");
  const save=v=>{const p=plnPayOf(v.pay),date=plnTs(v.date,e.date),base={merchant:v.name.trim()||null,amount:plnNum(v.amount),date,category:v.category||(inc?"income_other":"other"),note:v.note.trim()||null,...p,payMode:p.cardId?"card":"account"};
    if(v.category!==e.category)base.subcategory=null;
    if(raw){if(cbOn(e)&&!base.cardId)Object.assign(base,{cashback:0,cashbackPct:null,cashbackStatus:null});
      else if(cbOn(e)&&!e.cashbackManual&&e.cashbackPct>0)base.cashback=cbAmt(base.amount,e.cashbackPct);
      return{expenses:plnSort(E.map(x=>x.id===e.id?{...x,...base}:x))}}
    return{expenses:plnSort([{id:uid(),type:inc?"income":"expense",currency:cur,createdAt:Date.now(),source:"planner",...(inc?{}:{needWant:catNW(base.category)}),...base},...E])}};
  const L=raw&&e.loanId&&(d.loanTracker||[]).find(x=>x.id===e.loanId),pay=L&&(L.payments||[]).find(x=>x.expenseId===e.id);
  const row=raw&&ctx.S&&ctx.S.F.rows.find(r=>r.e&&r.e.id===e.id&&plnCanUndo(r)&&(r.kind==="bill"||r.item));
  const dels=!raw?[]:pay?[{l:"Delete it",sub:"The EMI goes back to unpaid in Loans",patch:()=>lnUndoPatch(d,L,pay.n)}]
    :row?[{l:"Delete it",sub:row.kind==="bill"?"The bill goes back to unpaid":"It goes back to your plan",patch:()=>plnUndo(d,row)}]
    :[{l:"Delete it",sub:e.transferId?"Both sides of the transfer are removed":"It is removed from every total",patch:()=>txDelPatch(d,e.id)}];
  return{title:inc?"Income":"Expense",def:inc?"@income":"@exp",em:(co(raw?e.category:cat)||{}).emoji,fields:[F_("name",inc?"From":"What for","text",{ph:inc?"Salary":"BigBasket"}),F_("amount","Amount","money",{req:1}),F_("date","Date","date"),plnCatF(inc?"income":"expense"),
    inc?F_("pay","Into","pay",{accOnly:1}):plnPayF(),F_("note","Note","text",{ph:"Optional"})],
    init:{name:e.merchant||e.payee||"",amount:e.amount||"",date:tsToYMD(e.date||Date.now()),category:e.category||cat,pay:raw?plnPayVal(e):a0?"acc:"+a0.id:"",note:e.note||""},save,dels,
    acts:raw?[{l:"More options",run:u=>u.onTx(e)},{l:"Duplicate",
      patch:()=>({expenses:plnSort([{...e,id:uid(),date:Date.now(),createdAt:Date.now(),source:"planner",lends:undefined,reimbursedBy:null,transferId:undefined,loanId:undefined,billId:undefined,billDue:undefined,
      recurringId:undefined,planRow:undefined,planItem:undefined,planUe:undefined,cashback:0,photos:[]},...E])})}]:[]};
}
const PLN_KIND={
  tx:(d,raw,ctx)=>plnTxSpec(d,raw,ctx,false),inc:(d,raw,ctx)=>plnTxSpec(d,raw,ctx,true),
  acc:(d,raw)=>{const a=raw||{},rest=(d.accounts||[]).filter(x=>x.id!==a.id),used=(d.expenses||[]).filter(e=>e.accountId===a.id).length;
    const mv=to=>x=>x&&x.accountId===a.id?{...x,accountId:to}:x;
    return{title:"Account",def:"@acc",key:raw&&"acc:"+a.id,em:a.emoji,fields:[F_("name","Name","text",{req:1,ph:"HDFC Savings"}),F_("type","Type","sel",{opts:PLN_ACC_T}),F_("opening","Starting balance","money",{neg:1,hint:"What it held before your first entry here"})],
      init:{name:a.name||"",type:a.type||"savings",opening:a.opening!=null?a.opening:""},
      save:v=>{const p={name:v.name.trim(),type:v.type,opening:plnNum(v.opening,0)};return raw?plnPut(d,"accounts",a.id,p):plnPush(d,"accounts",{id:"acc_"+uid(),currency:d.currency,emoji:v.type==="cash"?"💵":"🏦",isBank:v.type!=="cash",...p})},
      acts:raw?[{l:"Correct the balance",view:"reconcile"},{l:"Move money",view:"transfer"}]:[],
      dels:raw&&rest.length?rest.map(x=>({l:used?`Delete, and move its entries to ${x.name}`:`Delete, and use ${x.name} instead`,sub:(used?`${used} ${used===1?"entry":"entries"} will move`:"It has no entries")+(a.opening?`. Its starting balance of ${fm(a.opening,d.currency)} goes.`:""),
        patch:()=>({accounts:rest,expenses:(d.expenses||[]).map(mv(x.id)),recurring:(d.recurring||[]).map(mv(x.id)),bills:(d.bills||[]).map(mv(x.id)),...savAutoMoveAcc(d,mv(x.id))})})):[],
      noDel:raw&&!rest.length?"Keep at least one account.":null}},
  rec:(d,raw)=>{const r=raw||{},R=d.recurring||[],a0=(d.accounts||[])[0],past=(d.expenses||[]).filter(e=>raw&&(e.recurringId===r.id||String(e.id).startsWith(`rec_${r.id}_`)));
    const sum=_r2(past.reduce((s,e)=>s+(+e.amount||0),0)),id0="rec_"+r.id+"_"+r.nextDate,skRow={kind:"rec",src:{id:id0,r,ts:r.nextDate}};
    return{title:"Recurring expense",def:"@rec",key:raw&&"rec:"+r.id,em:r.emoji||(co(r.category)||{}).emoji,
      fields:[F_("name","Name","text",{req:1,ph:"House rent"}),F_("amount","Amount","money",{req:1}),
      ...(raw?[F_("scope","Change the amount for","sel",{opts:[["all","Every time from now"],["one",`Only ${plnD(r.nextDate)}`]],when:v=>plnNum(v.amount)!==r.amount})]:[]),
        F_("date",raw?"Next date":"First date","date"),F_("frequency","Repeats","sel",{opts:PLN_FREQ()}),plnCatF("expense"),plnPayF()],
      init:{name:raw?planRecLabel({r}):"",amount:r.amount||"",date:tsToYMD(r.nextDate||Date.now()),frequency:r.frequency||"monthly",category:r.category||"",pay:raw?plnPayVal(r):a0?"acc:"+a0.id:"",scope:"all"},
      save:v=>{const amount=plnNum(v.amount),one=raw&&v.scope==="one"&&amount!==r.amount,nextDate=raw?plnTs(v.date,r.nextDate):plnDay0(plnTs(v.date));
        const p={merchant:v.name.trim(),frequency:v.frequency,category:v.category||"other",...plnPayOf(v.pay),nextDate,...(one?{once:{...(r.once||{}),[nextDate]:amount}}:{amount})};
        if(!one&&r.once&&amount!==r.amount){const x={...r.once};delete x[r.nextDate];p.once=x}
        return plnRecSave(d,raw?R.map(x=>x.id===r.id?{...x,...p}:x):[{id:"rec_"+uid(),currency:d.currency,needWant:catNW(p.category),createdAt:Date.now(),...p},...R])},
      year:v=>(plnNum(v.amount,0)*(MX[v.frequency]||1)-(raw?r.amount*(MX[r.frequency]||1):0))*12*(raw&&v.scope==="one"?0:1),
      acts:raw?[r.stopped?{l:"Start again",patch:()=>{let nx=r.nextDate,g=0;const t0=plnDay0(Date.now());while(nx&&nx<t0&&g++<2000){const y=nrd(nx,r.frequency);if(!y||y===nx)break;nx=y}return plnPut(d,"recurring",r.id,{stopped:false,stopDate:null,nextDate:nx})}}
          :{l:"Pause",patch:()=>plnRecSave(d,R.map(x=>x.id===r.id?{...x,stopped:true,stopDate:Date.now()}:x))},
        ...(r.stopped||r.nextDate<planCut(d)?[]:[{l:`Skip ${plnD(r.nextDate)}`,patch:()=>plnSkip(d,skRow,true)}]),
        {l:"Duplicate",patch:()=>({recurring:[...R,{...r,id:"rec_"+uid(),merchant:planRecLabel({r})+" copy",once:undefined,createdAt:Date.now()}]})}]:[],
      dels:raw?[{l:"Stop it from now on",sub:"Past expenses stay",patch:()=>plnCut(d,"recurring",r.id)},
        ...(past.length?[{l:"Delete it and its past expenses",sub:`${past.length} ${past.length===1?"expense":"expenses"}, ${fm(sum,d.currency)}. Past months change too.`,
          patch:()=>{const ids=new Set(past.map(e=>e.id));return{...plnCut(d,"recurring",r.id),expenses:(d.expenses||[]).filter(e=>!ids.has(e.id))}}}]:[])]:[]}},
  bill:(d,raw,ctx)=>{const b=raw||{},a0=(d.accounts||[])[0],m=raw&&ctx.S&&ctx.S.G.bill.rows.find(r=>r.src.id===b.id);
    return{title:"Bill",def:"@bill",key:raw&&"bill:"+b.id,em:b.emoji,fields:[F_("name","Name","text",{req:1,ph:"Electricity"}),F_("amount","Amount","money",{req:1}),F_("dueDay","Due on day","day"),plnCatF("expense"),plnPayF(),
        F_("reminderDays","Remind me","sel",{opts:[["1","1 day before"],["2","2 days before"],["3","3 days before"],["5","5 days before"],["7","A week before"]]})],
      init:{name:b.name||"",amount:b.amount||"",dueDay:String(b.dueDay||new Date().getDate()),category:b.category||"bills",pay:raw?plnPayVal(b):a0?"acc:"+a0.id:"",reminderDays:String(b.reminderDays||3)},
      save:v=>{const p={name:v.name.trim(),amount:plnNum(v.amount),dueDay:Math.min(28,Math.max(1,parseInt(v.dueDay,10)||1)),category:v.category||"bills",reminderDays:parseInt(v.reminderDays,10)||3,...plnPayOf(v.pay)};
        return raw?plnPut(d,"bills",b.id,p):plnPush(d,"bills",{id:"bill_"+uid(),emoji:(co(p.category)||{}).emoji||"⚡",autopay:false,createdAt:Date.now(),history:[],...p})},
      year:v=>(plnNum(v.amount,0)-(raw?b.amount:0))*12,
      acts:m?[m.state==="done"?{l:"Undo the payment",patch:()=>plnUndo(d,m)}:{l:"Mark as paid",main:1,patch:()=>plnDone(d,m)},...(m.state==="done"?[]:[{l:m.state==="skipped"?"Bring back":"Skip this month",patch:()=>plnSkip(d,m,m.state!=="skipped",ctx.S.C.mk)}])]:[],
      dels:raw?[{l:"Delete this bill",sub:"Payments you already logged stay",patch:()=>plnCut(d,"bills",b.id)}]:[]}},
  card:(d,raw)=>{const x=raw||{};return{title:"Card",def:"@card",key:raw&&"card:"+x.id,fields:[F_("name","Name","text",{req:1,ph:"HDFC Regalia"}),F_("type","Type","sel",{opts:[["credit","Credit card"],["debit","Debit card"]]}),F_("last4","Last 4 digits","text",{ph:"1234"}),
        F_("limit","Limit","money",{when:v=>v.type==="credit"}),F_("statementDay","Bill made on day","day",{max:31,when:v=>v.type==="credit"}),F_("dueDay","Pay by day","day",{max:31,when:v=>v.type==="credit"})],
      init:{name:x.name||"",type:x.type||"credit",last4:x.last4||"",limit:x.limit||"",statementDay:String(x.statementDay||5),dueDay:String(x.dueDay||25)},
      save:v=>{const p={name:v.name.trim(),type:v.type,last4:v.last4.replace(/\D/g,"").slice(-4)||null,limit:plnNum(v.limit),statementDay:parseInt(v.statementDay,10)||5,dueDay:parseInt(v.dueDay,10)||25};
        return raw?plnPut(d,"cards",x.id,p):plnPush(d,"cards",{id:"card_"+uid(),gradient:0,...p})},
      acts:raw&&x.type==="credit"?[{l:"Pay the bill",main:1,run:u=>u.open({pay:"card",raw:x})}]:[],
      dels:raw?[{l:"Delete this card",sub:"Its purchases stay, without a card",patch:()=>({...plnCut(d,"cards",x.id),expenses:(d.expenses||[]).map(e=>e.cardId===x.id?{...e,cardId:null}:e),cardStatements:(d.cardStatements||[]).filter(s=>s.cardId!==x.id)})}]:[]}},
  pot:(d,raw)=>{const p=raw||{},plans=savAutoOf(d).plans.filter(x=>x.potId===p.id).length;return{title:"Savings pot",def:"@sav",key:raw&&"pot:"+p.id,em:p.emoji,
      fields:[F_("name","Name","text",{req:1,ph:"Emergency fund"}),F_("target","Goal amount","money",{ph:"Optional"}),F_("opening","Already saved","money",{ph:"0"}),F_("accountId","Kept in","acc",{none:"Not a separate account"})],
      init:{name:p.name||"",target:p.target||"",opening:p.opening||"",accountId:p.accountId||""},
      save:v=>{const q={name:v.name.trim(),target:plnNum(v.target),opening:plnNum(v.opening,0),accountId:v.accountId||null};return raw?plnPut(d,"savingsPots",p.id,q):plnPush(d,"savingsPots",{...savNewPot(v.name),...q})},
      acts:raw?[{l:"Add money",main:1,run:u=>u.open({pay:"deposit",raw:p})},{l:"Take out",run:u=>u.open({pay:"withdraw",raw:p})}]:[],
      dels:raw?[{l:"Delete this pot",sub:plans?"Its automatic saving stops. Past transfers stay.":"Past transfers stay",patch:()=>({...plnCut(d,"savingsPots",p.id),...savAutoDropPot(d,p.id)})}]:[]}},
  plan:(d,raw)=>{const p=raw||{},P=savAutoOf(d).plans,pots=d.savingsPots||[];return{title:"Automatic saving",def:"@sav",fields:[F_("potId","Save to","sel",{req:1,opts:pots.map(x=>[x.id,(x.emoji||"🐖")+" "+x.name]),empty:"Add a savings pot first"}),F_("amount","Amount","money",{req:1}),
        F_("date",raw?"Next date":"First date","date"),F_("freq","Repeats","sel",{opts:PLN_FREQ()}),F_("accountId","From","acc",{req:1}),F_("note","Note","text",{ph:"Optional"})],
      init:{note:p.note||"",potId:p.potId||(pots[0]||{}).id||"",amount:p.amount||"",date:tsToYMD(p.nextDate||Date.now()),freq:p.freq||"monthly",accountId:p.accountId||((d.accounts||[]).find(a=>!pots[0]||a.id!==pots[0].accountId)||{}).id||""},
      check:v=>savPlanIssue(d,{potId:v.potId,accountId:v.accountId}),
      save:v=>{const nextDate=raw&&tsToYMD(p.nextDate)===v.date?p.nextDate:plnDay0(plnTs(v.date)),q={potId:v.potId,accountId:v.accountId,amount:plnNum(v.amount),freq:v.freq,nextDate,note:(v.note||"").trim()||null,day:raw&&nextDate===p.nextDate?p.day:new Date(nextDate).getDate()};
        if(raw)return savPlansPatch(d,P.map(x=>x.id===p.id?{...x,...q}:x));const Q=savReminderOff(pots,v.potId);return{savingsPots:Q,...savPlansPatch({...d,savingsPots:Q},[{id:uid(),createdAt:Date.now(),...q},...P])}},
      year:v=>(plnNum(v.amount,0)*(MX[v.freq]||1)-(raw?p.amount*(MX[p.freq]||1):0))*12,yearL:"saved",
      acts:raw?[p.stopped?{l:"Start again",patch:()=>{let nx=p.nextDate,g=0;const t0=plnDay0(Date.now());while(nx&&nx<t0&&g++<2000)nx=savNext(nx,p.freq,p.day);return savPlansPatch(d,P.map(x=>x.id===p.id?{...x,stopped:false,nextDate:nx}:x))}}
        :{l:"Pause",patch:()=>savPlansPatch(d,P.map(x=>x.id===p.id?{...x,stopped:true}:x))}]:[],
      dels:raw?[{l:"Stop this saving",sub:"What you already saved stays",patch:()=>savPlansPatch(d,P.filter(x=>x.id!==p.id))}]:[]}},
  goal:(d,raw)=>{const g=raw||{};return{title:"Goal",def:"@goal",key:raw&&"goal:"+g.id,em:g.emoji,
    fields:[F_("name","Name","text",{req:1,ph:"New laptop"}),F_("kind","Type","sel",{opts:[["save","Save up"],["debt","Pay off"]]}),F_("target","Target","money",{req:1}),F_("currentBalance","So far","money",{ph:"0"}),
        F_("monthlyContribution","Each month","money",{ph:"Optional"}),F_("deadline","By","date",{ph:"Optional",opt:1})],
      init:{name:g.name||"",kind:g.kind||"save",target:g.target||"",currentBalance:g.currentBalance||"",monthlyContribution:g.monthlyContribution||"",deadline:g.deadline?tsToYMD(g.deadline):""},
      save:v=>{const p={name:v.name.trim(),kind:v.kind,target:plnNum(v.target),currentBalance:plnNum(v.currentBalance,0),monthlyContribution:plnNum(v.monthlyContribution),deadline:v.deadline?plnTs(v.deadline,g.deadline):null};
        return raw?plnPut(d,"goals",g.id,p):plnPush(d,"goals",{id:"goal_"+uid(),emoji:"🎯",createdAt:Date.now(),...p})},acts:[],
      dels:raw?[{l:"Delete this goal",sub:"Money you saved stays where it is",patch:()=>plnCut(d,"goals",g.id)}]:[]}},
  line:(d,raw,ctx)=>{const l=raw,mk=ctx.S.C.mk,put=n=>plnMonthPatch(d,mk,m=>{const lines={...ctx.S.C.cats};if(n>0)lines[l.id]=n;else delete lines[l.id];return{lines,cats:undefined}});
    return{title:l.label,def:l.id,key:"line:"+l.id,em:l.ic.em,sub:`${fm(l.spent,d.currency)} spent · usual ${fm(l.usual,d.currency)}`,fields:[F_("amount","Plan for this month","money",{ph:"0"})],init:{amount:l.plan||""},save:v=>put(plnNum(v.amount,0)),
      acts:l.usual>0&&l.usual!==l.plan?[{l:`Use the usual ${fm(l.usual,d.currency)}`,patch:()=>put(l.usual)}]:[],dels:l.plan?[{l:"Remove the plan for this month",sub:"What you spent stays",patch:()=>put(0)}]:[]}},
  inv:(d,raw)=>{const x=raw||{},s=x.sip||{};return{title:"Investment",def:"@sip",key:raw&&"inv:"+x.id,em:x.emoji||(raw&&invType(x.type).emoji),
    fields:[F_("name","Name","text",{req:1,ph:"Index fund"}),F_("type","Type","sel",{opts:INV_TYPES.map(y=>[y.id,y.label])}),F_("invested","Put in","money",{ph:"0"}),F_("current","Worth now","money",{ph:"Same as put in"}),
        F_("sipAmt","SIP each month","money",{ph:"No SIP"}),F_("sipDay","SIP day","day",{when:v=>plnNum(v.sipAmt,0)>0})],
      init:{name:x.name||"",type:x.type||"mf",invested:x.invested||"",current:x.current!=null?x.current:"",sipAmt:s.enabled?s.amount:"",sipDay:String(s.day||5)},
      save:v=>{const amt=plnNum(v.sipAmt,0),p={name:v.name.trim(),type:v.type,invested:plnNum(v.invested,0),current:plnNum(v.current),sip:amt>0?{enabled:true,amount:amt,day:Math.min(28,Math.max(1,parseInt(v.sipDay,10)||1)),lastPosted:s.lastPosted||Date.now()}:null};
        return raw?plnPut(d,"investments",x.id,p):plnPush(d,"investments",{id:"inv_"+uid(),emoji:invType(v.type).emoji,startDate:null,maturityDate:null,rate:null,note:null,createdAt:Date.now(),...p})},acts:[],
      dels:raw?[{l:"Delete this investment",sub:"Money you already moved stays in your entries",patch:()=>plnCut(d,"investments",x.id)}]:[]}},
  person:(d,raw)=>{const p=raw||{};return{title:"Person",def:"@led",key:raw&&"led:"+p.id,fields:[F_("name","Name","text",{req:1,ph:"Ravi"}),F_("dueDate","Give back by","date",{opt:1}),F_("note","Note","text",{ph:"Optional"})],
      init:{name:p.name||"",dueDate:p.dueDate?tsToYMD(p.dueDate):"",note:p.note||""},save:v=>{const q={name:v.name.trim(),note:v.note.trim(),dueDate:v.dueDate?plnTs(v.dueDate,p.dueDate):null};
        return raw?plnPut(d,"ledger",p.id,q):{ledger:[{id:"ld_"+uid(),photo:null,createdAt:Date.now(),entries:[],...q},...(d.ledger||[])]}},
      acts:raw?[{l:"Add an entry",main:1,run:u=>u.open({kind:"lent",ctx:{personId:p.id}})}]:[],
      dels:raw?[{l:"Delete this person",sub:`${(p.entries||[]).length} ${(p.entries||[]).length===1?"entry goes":"entries go"} too. Expenses stay.`,patch:()=>plnCut(d,"ledger",p.id)}]:[]}},
  lent:(d,raw,ctx)=>{const e=raw||{},L=d.ledger||[];const put=(L0,pid,x)=>L0.map(p=>p.id===pid?{...p,entries:[x,...(p.entries||[]).filter(y=>y.id!==x.id)]}:p);
    return{title:"Lending entry",def:"@led",fields:[...(raw?[]:[F_("personId","Person","sel",{opts:[...L.map(p=>[p.id,p.name]),["","Someone new"]]}),F_("name","Name","text",{ph:"Ravi",req:1,when:v=>!v.personId})]),
        F_("kind","What happened","sel",{opts:PLN_LED}),F_("amount","Amount","money",{req:1}),F_("date","Date","date"),F_("note","Note","text",{ph:"Optional"})],
      init:{personId:e.personId||ctx.personId||(L[0]||{}).id||"",name:"",kind:PLN_LED.some(k=>k[0]===e.kind)?e.kind:raw?"got":"gave",amount:e.amount||"",date:tsToYMD(e.date||Date.now()),note:e.note||""},
      save:v=>{let base=L,pid=raw?e.personId:v.personId;if(!pid){pid="ld_"+uid();base=[{id:pid,name:v.name.trim(),note:"",dueDate:null,photo:null,createdAt:Date.now(),entries:[]},...L]}
        const old=raw?(L.find(p=>p.id===pid).entries||[]).find(y=>y.id===e.id):{id:"le_"+uid(),photos:[]};return{ledger:put(base,pid,{...old,kind:v.kind,amount:plnNum(v.amount),date:plnTs(v.date,e.date),note:v.note.trim()})}},acts:[],
      dels:raw?[{l:"Delete this entry",sub:"The balance with this person changes",patch:()=>({ledger:L.map(p=>p.id===e.personId?{...p,entries:(p.entries||[]).filter(y=>y.id!==e.id)}:p)})}]:[]}},
  cat:(d,raw)=>{const x=raw||{},cu=d.customExpenseCategories||[],own=cu.some(y=>y.id===x.id),ov=d.categoryOverrides||{},n=(d.expenses||[]).filter(e=>e.category===x.id).length,co2=d.categoryOrder||{expense:[],income:[]};
    const setOv=p=>({categoryOverrides:{...ov,[x.id]:{...(ov[x.id]||{}),...p}}});
    return{title:"Category",def:"@exp",key:raw&&"cat:"+x.id,em:x.emoji,fields:[F_("name","Name","text",{req:1,ph:"Pets"})],init:{name:x.label||""},
      save:v=>raw?(own?plnPut(d,"customExpenseCategories",x.id,{label:v.name.trim()}):setOv({label:v.name.trim()})):{customExpenseCategories:[...cu,{id:"custom_"+uid(),label:v.name.trim(),emoji:suggestEmojis(v.name)[0]||"✨",color:"#A39B8C",subs:["Other"]}]},acts:[],
      dels:!raw?[]:own?[{l:"Delete this category",sub:n?`${n} ${n===1?"entry moves":"entries move"} to Other`:"No entries use it",
          patch:()=>({customExpenseCategories:cu.filter(y=>y.id!==x.id),categoryOrder:{...co2,expense:(co2.expense||[]).filter(y=>y!==x.id)},...(n?{expenses:d.expenses.map(e=>e.category===x.id?{...e,category:"other",subcategory:null}:e)}:{})})}]
        :[{l:"Hide this category",sub:"Its entries stay. Show it again in Categories.",patch:()=>setOv({hidden:true})}]}},
  // A planned one-time item: ue (expense), income or sav.
  once:(d,raw,ctx)=>{const k=ctx.once||"ue",pots=d.savingsPots||[],a0=(d.accounts||[])[0];
    return{title:k==="ue"?"Planned expense":k==="income"?"Expected income":"One-time saving",def:k==="ue"?"@exp":k==="income"?"@income":"@sav",
      fields:[...(k==="sav"?[F_("potId","Save to","sel",{req:1,opts:pots.map(x=>[x.id,(x.emoji||"🐖")+" "+x.name]),empty:"Add a savings pot first"})]:[F_("name","Name","text",{req:1,ph:k==="ue"?"Bike insurance":"Bonus"})]),
        F_("amount","Amount","money",{req:1}),F_("date","Date","date"),...(k==="income"?[F_("freq","Repeats","sel",{opts:[["once","Once"],["monthly","Every month"]]})]:[]),...(k==="sav"?[]:[plnCatF(k==="ue"?"expense":"income")]),F_("pay",k==="income"?"Into":"Paid from","pay",{accOnly:k!=="ue"})],
      init:{name:"",potId:(pots[0]||{}).id||"",amount:"",date:tsToYMD(Date.now()),freq:"once",category:k==="income"?"salary":"",pay:a0?"acc:"+a0.id:""},
      save:v=>plnAdd(d,{kind:k==="ue"?"exp":k,name:(v.name||"").trim(),amount:plnNum(v.amount),date:plnTs(v.date),freq:v.freq,category:v.category||null,...plnPayOf(v.pay),potId:v.potId}),acts:[],dels:[]}},
  // An entry of the month's plan (from Live, Income or Planned once).
  row:(d,r,ctx)=>{const own=plnOwn(r),s=r.src||{},mk=ctx.S.C.mk,isSav=r.kind==="sav",pay=r.kind==="ue"?plnPayVal(s):r.acc?"acc:"+r.acc:"";
    return{title:r.kind==="ue"?"Planned expense":isSav?"One-time saving":r.kind==="income"?"Expected income":r.sub,def:r.def,key:own?r.key:null,em:r.em,
      fields:own&&r.state!=="done"?[...(isSav?[]:[F_("name","Name","text",{req:1})]),F_("amount","Amount","money",{req:1}),F_("date","Date","date"),...(r.kind==="ue"?[plnCatF("expense")]:[]),F_("pay",r.kind==="income"?"Into":"Paid from","pay",{accOnly:r.kind!=="ue"})]:[],
      init:{name:r.name,amount:r.amount,date:tsToYMD(r.ts),category:s.category||"",pay},ro:`${fm(r.amount,d.currency)} on ${plnD(r.ts)}`,
      save:v=>{const p=plnPayOf(v.pay),date=plnDay0(plnTs(v.date,r.ts)),amount=plnNum(v.amount);
        return plnEdit(d,r,r.kind==="ue"?{title:v.name.trim(),amount,date,category:v.category||"other",...p}:{...(isSav?{}:{name:v.name.trim()}),amount,...(tsToYMD(date)!==tsToYMD(r.ts)?{date}:{}),accountId:p.accountId})},
      acts:[...(r.state!=="done"&&r.state!=="skipped"&&plnCanDone(r)?[{l:r.kind==="income"?"Received":isSav?"Move it now":"Mark as done",main:1,patch:()=>plnDone(d,r)}]:[]),...(plnCanUndo(r)?[{l:"Undo",patch:()=>plnUndo(d,r)}]:[]),
        ...(r.kind!=="ue"&&r.state!=="done"?[{l:r.state==="skipped"?"Bring back":"Skip this month",patch:()=>plnSkip(d,r,r.state!=="skipped",mk)}]:[])],
      dels:own&&r.state!=="done"?[{l:"Delete it",sub:"It leaves your plan",patch:()=>plnDelete(d,r)}]:[]}}
};
const plnCardPay=(d,{cardId,accountId,amount,date})=>{const cr=(d.cards||[]).find(x=>x.id===cardId);
  return{expenses:plnSort([{id:"cp_"+uid(),type:"card-payment",amount:_r2(amount),currency:d.currency,accountId,cardId,category:"other",merchant:`${(cr||{}).name||"Card"} payment`,note:"Credit card bill payment",date,source:"card-payment"},...(d.expenses||[])])}};
const plnPotMove=(d,m)=>{const r=savBuildRows(d,d.savingsPots,m);return r?{expenses:plnSort([...r.rows,...(d.expenses||[])]),...(r.goals?{goals:r.goals}:{})}:null};
// Several deletes as one save. Each delete sees the data the one before it left.
function plnDelMany(d,rows,S){let cur=d;const out={};
  for(const r of rows){if(r.kind==="loan"){const p=lnDeletePatch(cur,(cur.loanTracker||[]).find(x=>x.id===r.id)||r.raw);Object.assign(out,p);cur={...cur,...p};continue}
    const mk=PLN_KIND[r.kind];if(!mk)continue;const sp=mk(cur,r.raw,{S}),x=sp.dels[0];if(!x)continue;const p=x.patch();if(!p)continue;Object.assign(out,p);cur={...cur,...p}}
  return Object.keys(out).length?out:null}
// The item as it is saved now (its icon or amount may have changed while its sheet is open).
const PLN_RAWF={tx:"expenses",inc:"expenses",acc:"accounts",rec:"recurring",bill:"bills",card:"cards",pot:"savingsPots",goal:"goals",inv:"investments",person:"ledger"};
const plnFresh=(d,kind,raw)=>raw&&(kind==="cat"?ceAll().find(x=>x.id===raw.id):PLN_RAWF[kind]&&(d[PLN_RAWF[kind]]||[]).find(x=>x.id===raw.id))||raw;
