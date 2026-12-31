// === PLANNER: THE MONTH AS A LIST OF ENTRIES ===
// Every planned entry is kept in its own part of the app; the Planner only reads it from there:
//   recurring → data.recurring, bill → data.bills, one-off expense → data.upcomingExpenses, savings plan → data.savingsAuto,
//   EMI → data.loanTracker, card bill → the card's cycle, SIP → data.investments.
// Only planned income and one-off savings have no other home: calculators.planner.items =
//   [{id,kind:"income"|"sav",name,emoji,amount,date,rep:"once"|"monthly",category,accountId,potId}]
// Skipped entries of a month: calculators.planner.months[mk].off = {rowId:true}.
const plnAddDays=(ts,n)=>{const x=new Date(ts);return new Date(x.getFullYear(),x.getMonth(),x.getDate()+n).getTime()};
const plnDay0=ts=>new Date(ts).setHours(0,0,0,0);
const plnRange=(d,off=0,now=Date.now())=>{const f=new Date(ps(new Date(now),d.monthStartDay||1));f.setMonth(f.getMonth()+off);const e=new Date(f);e.setMonth(e.getMonth()+1);return{from:f.getTime(),to:e.getTime()}};
// The times day `day` falls inside [from,to). Short months use their last day.
function plnDaysIn(day,from,to){const out=[],a=new Date(from);for(let k=0;k<3;k++){const y=a.getFullYear(),m=a.getMonth()+k,x=new Date(y,m,Math.min(day,new Date(y,m+1,0).getDate())).getTime();if(x>=from&&x<to)out.push(x)}return out}
// Income of the Monthly Budget for a month: your own amounts, else what the linked categories received.
function plnBudIncome(d,from,to){
  const B=(d.calculators||{}).budget||{},M=B.months||{},k=new Date(from).toISOString().slice(0,10),cur=from===plnRange(d).from;
  const vals=(M[k]&&M[k].values)||(cur&&!M[k]&&B.values)||{},links=B.links||{};let s=0;
  for(const l of budLineGroups(d).income[0].lines){if(vals[l.id]!=null){s+=+vals[l.id]||0;continue}
    const ids=links[l.id]||[];if(ids.length)for(const e of d.expenses||[])if(e.type==="income"&&ids.includes(e.category)&&e.date>=from&&e.date<to)s+=e.amount||0}
  return Math.round(s);
}
// Plan, spending and usual amounts per budget line, and what is left to plan.
function plCalc(d,from,to,now=Date.now()){
  const cals=d.calculators||{},PL=cals.planner||{},P=plData(d),mk=plKey(from),mo=P.months[mk]||{},{cats,caps}=plMonthOf(d,mk),exps=d.expenses||[],bm=plBudMap(d),cut=planCut(d);
  const spent=plByLine(bm,plSpend(exps,from,to,d.loanTracker)),b0=plBaseline(exps,from,3,d.loanTracker),base={avg:plByLine(bm,b0.avg),rec:plByLine(bm,b0.rec),months:b0.months};
  const rec=plRecMonth(d,from,to,cut),emi=plEmiMonth(d,from,to),emiLn=e=>bm.lineSec[e.line]?e.line:"__other",fixedBy={};
  rec.filter(x=>x.state!=="skipped").forEach(x=>{const k=(x.r&&x.r.category)||(x.e&&x.e.category);if(k){const lk=plLineKey(bm,k);fixedBy[lk]=(fixedBy[lk]||0)+(x.amount||0)}});
  emi.forEach(e=>{const lk=emiLn(e);fixedBy[lk]=(fixedBy[lk]||0)+e.amount});
  const planned=Object.values(cats).reduce((a,v)=>a+(Number(v)||0),0),spentAll=Object.values(spent).reduce((a,v)=>a+v,0);
  const income=plnBudIncome(d,from,to),incHist=plIncomeAvg(exps,from),incNow=plIncomeSum(exps,from,to),incSet=mo.income>0,inc=incSet?mo.income:income>0?income:incHist.avg;
  const goals=PL.goals||[],goalsMonthly=goals.filter(g=>!((g.saved||0)>=g.target)).reduce((a,g)=>a+(g.monthly||0),0);
  const savePct=mo.savePct>0?mo.savePct:0,saveAmt=Math.round(inc*savePct/100),leftAlloc=inc-saveAmt-goalsMonthly-planned;
  return{cals,PL,P,mk,mo,cats,caps,exps,bm,cut,spent,base,rec,emi,emiLn,fixedBy,planned,spentAll,income,incHist,incNow,incSet,inc,goals,goalsMonthly,savePct,saveAmt,leftAlloc,active:from>=cut};
}
// The dates one planned income or one-off saving falls on inside [s,e).
function plnItemDates(it,s,e){const d0=plnDay0(it.date);return(it.rep==="monthly"?plnDaysIn(new Date(it.date).getDate(),s,e).filter(x=>x>=d0):[d0]).filter(x=>x>=s&&x<e)}
const plnItemId=(it,ts)=>`pli_${it.id}_${tsToYMD(ts)}`;
const plnItemsOf=d=>(((d||{}).calculators||{}).planner||{}).items||[];
// Undone planned income and savings before `e`, for the Summary timeline and the 30-day forecast.
function plnItemEvents(d,s,e){
  const items=plnItemsOf(d);if(!items.length)return[];
  const P=plData(d),done=new Set((d.expenses||[]).filter(x=>x.planRow).map(x=>x.planRow)),out=[];
  for(const it of items)for(let a=s;a<e;){const b=Math.min(e,plnAddDays(a,28));
    for(const ts of plnItemDates(it,a,b)){const id=plnItemId(it,ts),mo=P.months[plKey(ps(new Date(ts),d.monthStartDay||1))]||{};if(done.has(id)||(mo.off||{})[id])continue;
      const pot=it.kind==="sav"?savPotOf(d,it.potId):null;out.push({ts,amt:it.kind==="sav"?-it.amount:it.amount,label:it.name||(pot?"Savings · "+pot.name:"Income"),emoji:it.emoji||(it.kind==="sav"?"🐖":"💰"),kind:it.kind,category:it.category,toAccount:pot?pot.accountId||null:null})}a=b}
  return out;
}
// All entries of one month, oldest first.
// row = {id,key,kind,ts,name,sub,amount,cash,state:"due"|"done"|"skipped",auto,line,em,def,view,e,src}
//   cash = what it does to the money in your bank and cash accounts (0 when it is paid by card).
function plnRows(d,from,to,C,now=Date.now()){
  C=C||plCalc(d,from,to,now);const exps=C.exps,bm=C.bm,off=C.mo.off||{},rows=[],liq=new Set((d.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type)).map(a=>a.id));
  const inM=e=>e.date>=from&&e.date<to&&!e.archived,out=(amt,cardId)=>cardId?0:-(+amt||0),st=id=>off[id]?"skipped":"due";
  for(const x of C.rec){const s=x.r||x.e,cid=(x.r&&x.r.category)||(x.e&&x.e.category),cat=co(cid),src=x.e||x.r;
    rows.push({id:x.id,key:"rec:"+(x.r?x.r.id:x.id),kind:"rec",ts:x.ts,name:planRecLabel(x),sub:"Recurring",amount:+x.amount||0,cash:out(x.amount,src.cardId),state:x.state,auto:x.state==="due",line:plLineKey(bm,cid),
      em:s.emoji||(cat&&cat.emoji),def:"@rec",view:"recurring",e:x.e,src:x,card:src.cardId,acc:src.accountId})}
  for(const m of C.emi)rows.push({id:m.id,key:"loan:"+m.L.id,kind:"emi",ts:m.due,name:(m.L.lender||"Loan")+" EMI",sub:`EMI ${m.n} of ${m.total}`,amount:m.amount,cash:-m.amount,state:m.paid?"done":"due",line:C.emiLn(m),def:"@emi",view:"loanTracker",src:m});
  const bp=exps.filter(e=>e.source==="bill"&&!e.archived);
  for(const b of d.bills||[]){const bk="bill:"+b.id,mine=bp.filter(e=>e.billId?e.billId===b.id:e.merchant===b.name),line=plLineKey(bm,b.category||"bills"),B={key:bk,kind:"bill",name:b.name||"Bill",sub:"Bill",line,em:b.emoji,def:"@bill",view:"bills",src:b};
    for(const ts of plnDaysIn(Math.min(28,Math.max(1,b.dueDay||1)),from,to)){const id=`bill_${b.id}_${tsToYMD(ts)}`,e=mine.find(x=>x.billDue===ts)||mine.find(x=>!x.billDue&&inM(x));
      if(!e&&b.createdAt&&ts<plnDay0(b.createdAt))continue;
      rows.push({...B,id,ts,amount:e?e.amount:+b.amount||0,cash:out(e?e.amount:b.amount,(e||b).cardId),state:e?"done":st(id),e,card:(e||b).cardId,acc:(e||b).accountId})}}
  for(const u of d.upcomingExpenses||[]){if(u.date<from||u.date>=to)continue;const cat=u.category||"other";
    rows.push({id:"ue_"+u.id,key:"ue:"+u.id,kind:"ue",ts:u.date,name:u.title||u.name||u.note||"Planned expense",sub:"Planned once",amount:+u.amount||0,cash:out(u.amount,u.cardId),state:"due",line:plLineKey(bm,cat),
      em:u.emoji||co(cat).emoji,def:"@exp",view:"upcomingExp",src:u,card:u.cardId,acc:u.accountId})}
  for(const e of exps){const u=e.planUe;if(!u||e.archived||u.date<from||u.date>=to)continue;
    rows.push({id:"ue_"+u.id,key:"ue:"+u.id,kind:"ue",ts:u.date,name:u.title||"Planned expense",sub:"Planned once",amount:e.amount,cash:out(e.amount,e.cardId),state:"done",line:plLineKey(bm,e.category),em:u.emoji||co(e.category).emoji,def:"@exp",view:"upcomingExp",e,src:u})}
  // Savings: what each plan has already added, then what is still to come.
  const pots=d.savingsPots||[],potRow=(id,pot,ts,amount,more)=>({id,key:"pot:"+(pot?pot.id:""),kind:"sav",ts,name:pot?pot.name:"Savings",sub:"Savings",amount,cash:pot&&pot.accountId&&liq.has(pot.accountId)?0:-amount,def:"@sav",em:pot&&pot.emoji,view:"savings",...more});
  for(const e of exps)if((e.savPlanId||e.savSalaryId)&&savIsLeg(e)&&inM(e))rows.push(potRow(e.id,pots.find(p=>p.id===e.potId),e.date,e.amount,{state:"done",auto:true,e}));
  for(const p of savPlanActive(d)){if(savPlanIssue(d,p))continue;let x=p.nextDate,g=0;while(x&&x<to&&g++<400){if(x>=from)rows.push(potRow(`sp_${p.id}_${tsToYMD(x)}`,savPotOf(d,p.potId),x,+p.amount||0,{state:"due",auto:true,src:p}));x=savNext(x,p.freq,p.day)}}
  // Planned income and one-off savings.
  const byRow=new Map();for(const e of exps)if(e.planRow&&(e.type!=="transfer-in"||!byRow.has(e.planRow)))byRow.set(e.planRow,e);
  const items=plnItemsOf(d),seen=new Set(),itRow=(it,ts,e)=>{const id=plnItemId(it,ts),amt=e?e.amount:+it.amount||0,s=e?"done":st(id);seen.add(id);
    if(it.kind==="sav")return{...potRow(id,pots.find(p=>p.id===it.potId),ts,amt,{state:s,e,src:it,item:it}),sub:"Savings, once",acc:it.accountId};
    return{id,key:"item:"+it.id,kind:"income",ts,name:it.name||"Income",sub:it.rep==="monthly"?"Income, every month":"Income",amount:amt,cash:amt,state:s,em:it.emoji,def:"@income",view:null,e,src:it,item:it,acc:it.accountId}};
  for(const it of items)for(const ts of plnItemDates(it,from,to))rows.push(itRow(it,ts,byRow.get(plnItemId(it,ts))));
  for(const[id,e]of byRow){if(seen.has(id)||!e.planItem||e.planItem.due<from||e.planItem.due>=to)continue;rows.push(itRow(e.planItem,e.planItem.due,e))}
  for(const iv of d.investments||[]){const s=iv.sip;if(!(s&&s.enabled&&s.amount&&s.day))continue;for(const ts of plnDaysIn(s.day,from,to))
    rows.push({id:`sip_${iv.id}_${ts}`,key:"inv:"+iv.id,kind:"sip",ts,name:(iv.name||"Investment")+" SIP",sub:"SIP",amount:+s.amount||0,cash:-(+s.amount||0),state:ts<plnDay0(now)?"done":"due",auto:true,def:"@sip",view:"investments",src:iv})}
  for(const cr of(d.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal)){let cy;try{cy=cc(cr,exps,now)}catch(e){continue}
    const nm=(cr.name||"Card")+" bill",K={key:"card:"+cr.id,kind:"card",name:nm,def:"@card",view:"cards",src:cr};
    for(const e of exps)if(e.type==="card-payment"&&e.cardId===cr.id&&inM(e))rows.push({...K,id:"cp_"+e.id,ts:e.date,sub:"Card bill",amount:e.amount,cash:-e.amount,state:"done",e});
    if(cy.outstanding>0&&cy.dueDate>=from&&cy.dueDate<to)rows.push({...K,id:`card_${cr.id}_${cy.dueDate}`,ts:cy.dueDate,sub:"Card bill",amount:cy.outstanding,cash:-cy.outstanding,state:"due"});
    // The bill after that one, from what is on the card so far.
    const nx=savNext(cy.dueDate,"monthly",cr.dueDay||15);if(cy.currentSpend>0&&nx>=from&&nx<to)rows.push({...K,id:`card_${cr.id}_${nx}`,ts:nx,sub:"Card bill, so far",est:true,amount:cy.currentSpend,cash:-cy.currentSpend,state:"due"})}
  // Expected income that nobody has entered yet: placed on the day your last salary came.
  if(to>now&&C.inc>0&&!rows.some(r=>r.kind==="income"&&r.state!=="skipped")&&C.incNow<C.inc*.5){const last=savLastPay(d),day=last?new Date(last.date).getDate():new Date(from).getDate(),id="pli_exp_"+C.mk,amt=Math.round(C.inc-C.incNow);
    rows.push({id,key:"item:exp",kind:"income",ts:plnDaysIn(day,from,to)[0]||from,name:"Expected income",sub:C.incSet?"Set in Set up":"From your usual income",amount:amt,cash:amt,state:st(id),def:"@income",em:null,exp:true,est:true,src:{id:"exp"},acc:last&&last.accountId})}
  return rows.sort((a,b)=>a.ts-b.ts||(b.cash-a.cash));
}
// Share of everyday spending that leaves your accounts straight away (the rest goes on a card), last 90 days.
function plnCashShare(d,now){let a=0,all=0;for(const e of d.expenses||[]){if(e.type!=="expense"||e.archived||e.source==="recurring"||e.source==="loan_emi"||e.source==="bill"||e.date>now||e.date<now-90*864e5)continue;const n=netAmt(e);all+=n;if(!e.cardId)a+=n}return all>0?a/all:1}
// The month as money: balance for each day (real up to today, expected after it) and the totals behind it.
function plnFlow(d,from,to,now=Date.now(),depth=0){
  const C=plCalc(d,from,to,now),rows=plnRows(d,from,to,C,now),exps=C.exps,accs=(d.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type)),ids=new Set(accs.map(a=>a.id)),mine=exps.filter(e=>ids.has(e.accountId));
  const balAt=ts=>_r2(accs.reduce((s,a)=>s+abAsOf(a,mine,d.openingBalances,ts),0)),n=Math.round((plnDay0(to)-plnDay0(from))/864e5),today=plnDay0(now),cur=now>=from&&now<to,past=to<=now;
  let start=null,prevEst=false;
  if(past||cur)start=balAt(from-1);else if(depth<12){const p=new Date(from);p.setMonth(p.getMonth()-1);start=plnFlow(d,p.getTime(),from,now,depth+1).end;prevEst=true}
  const due=rows.filter(r=>r.state==="due"),dueBy={};for(const r of due)if(r.line)dueBy[r.line]=(dueBy[r.line]||0)+r.amount;
  // Everyday spending still to come: what is left of each line after its known entries. With no plan, your usual amount.
  let flex=0;const usual=!(C.planned>0);
  if(!past){if(!usual)for(const l of Object.keys(C.cats))flex+=Math.max(0,(C.cats[l]||0)-(C.spent[l]||0)-(dueBy[l]||0));
    else{const f=rows.filter(r=>r.state==="done"&&r.line).reduce((s,r)=>s+r.amount,0),u=Object.keys(C.base.avg).reduce((s,l)=>s+Math.max(0,(C.base.avg[l]||0)-(C.base.rec[l]||0)),0);flex=Math.max(0,u-Math.max(0,C.spentAll-f))}}
  const share=plnCashShare(d,now),flexCash=flex*share,nowBal=cur?balAt(now):past?balAt(to-1):start;
  const i0=cur?Math.round((today-plnDay0(from))/864e5):past?n:-1,daysLeft=past?0:cur?n-i0:n,ev=Array(n).fill(0);
  for(const r of due){const i=Math.round((plnDay0(r.ts)-plnDay0(from))/864e5);ev[Math.min(n-1,Math.max(i,cur?i0:0))]+=r.cash}
  const days=[];let run=nowBal;const per=daysLeft>0?flexCash/daysLeft:0;
  for(let i=0;i<n;i++){const ts=plnAddDays(from,i);if(past||i<i0){days.push({ts,bal:balAt(plnAddDays(from,i+1)-1),real:true});continue}
    run+=ev[i]-per;days.push({ts,bal:_r2(run),real:false,today:i===i0})}
  const end=past?nowBal:days.length?days[n-1].bal:nowBal,fut=days.filter(x=>!x.real),low=fut.length?fut.reduce((m,x)=>x.bal<m.bal?x:m):null;
  for(const r of due){const i=Math.min(n-1,Math.max(0,Math.round((plnDay0(r.ts)-plnDay0(from))/864e5),cur?i0:0));r.after=days[i].bal;r.late=cur&&r.ts<today}
  const sum=f=>_r2(due.filter(f).reduce((s,r)=>s+Math.abs(r.cash),0)),inLeft=sum(r=>r.cash>0),outLeft=sum(r=>r.cash<0);
  const perDay=daysLeft>0?Math.max(0,Math.min(usual?Infinity:flex/daysLeft,(end+flexCash)/daysLeft)):0;
  return{C,rows,due,dueBy,days,start,nowBal,end,low,inLeft,outLeft,flex,flexCash,share,usual,perDay,daysLeft,n,i0,cur,past,future:!cur&&!past,prevEst};
}
// How each budget line is doing, for the board and the sheet.
function plnLines(d,F){
  const{C}=F,frac=F.past?1:F.cur?Math.max(.03,(F.i0+1)/F.n):0,ids=[...C.bm.secs.flatMap(s=>s.lines.map(l=>({id:l.id,label:l.label,sec:s}))),{id:"__other",label:"Other",sec:{id:"other",label:"Other",emoji:"📌"}}];
  const rows=ids.map(l=>{const plan=C.cats[l.id]||0,spent=Math.round(C.spent[l.id]||0),fixed=Math.round(C.fixedBy[l.id]||0),due=Math.round(F.dueBy[l.id]||0),usual=Math.round(C.base.avg[l.id]||0),left=plan-spent,pct=plan>0?spent/plan:0,flex=plan-Math.max(fixed,due);
    const cid=plnLineCatFast(C.bm,l.id),em=cid&&(_catOv[cid]||{}).emoji,ic=plnIconOf(d,"line:"+l.id,em,l.id);
    let s="none";if(plan>0)s=spent>plan?"over":left<=plan*.02?"done":due>=left*.98?"ok":flex>plan*.1&&pct>frac+.15?"fast":"ok";
    return{...l,plan,spent,fixed,due,usual,left,pct,frac,status:s,ic,perDay:F.daysLeft>0&&left-due>0?(left-due)/F.daysLeft:0,used:!!(plan||spent||fixed||due||usual)}});
  return{rows,frac};
}
const plnLineCatFast=(bm,lid)=>{const e=Object.entries(bm.lineOf).filter(([cid,l])=>l===lid&&(_catOv[cid]||{}).emoji);return e.length?e[0][0]:null};
const PLN_ST={over:["Over","co"],fast:["Too fast","gd"],ok:["On track","mt"],done:["Used up","ac"],none:["No plan","tm"]};

// ---- saving ----
const plnSort=L=>L.sort((a,b)=>b.date-a.date);
const plnPL=(d,patch)=>{const cals=d.calculators||{},PL=cals.planner||{};return{calculators:{...cals,planner:{...PL,start:PL.start||PLAN_START_DEFAULT,...patch}}}};
const plnMonthPatch=(d,mk,f)=>{const M=plData(d).months;return plnPL(d,{months:{...M,[mk]:{...(M[mk]||{}),...f(M[mk]||{})}}})};
// Mark a bill as paid: logs the expense and moves the bill on. `due` = the due date it settles.
// lastPaidDate stays before the due date so a late payment never hides next month's bill.
function billPayPatch(d,b,o2={}){
  const now=Date.now(),date=o2.date||now,due=o2.due||null,amount=o2.amount!=null?o2.amount:b.amount,pick=o2.accountId!==undefined||o2.cardId!==undefined;
  const e={id:uid(),type:"expense",amount,currency:d.currency,accountId:pick?o2.accountId||null:b.accountId,cardId:pick?o2.cardId||null:b.cardId||null,category:b.category||"bills",subcategory:b.subcategory||null,
    merchant:b.name,note:"Bill paid",date,source:"bill",billId:b.id,...(due?{billDue:due}:{})};
  const lastPaidDate=Math.max(b.lastPaidDate||0,due?Math.min(date,due-1):date);
  return{expenses:plnSort([e,...(d.expenses||[])]),bills:(d.bills||[]).map(x=>x.id===b.id?{...x,lastPaidDate,history:[...(x.history||[]),{date,amount,expId:e.id,prev:b.lastPaidDate||0}]}:x)};
}
// One entry becomes real. o2 = {amount,date,accountId,cardId} from the entry's sheet. Returns a persist() patch or null.
function plnDone(d,row,o2={}){
  const exps=d.expenses||[],amount=_r2(o2.amount!=null?o2.amount:row.amount),date=o2.date||(row.kind==="rec"&&row.ts<=Date.now()?row.ts:Date.now());
  const pay=o2.accountId!==undefined||o2.cardId!==undefined?{accountId:o2.accountId||null,cardId:o2.cardId||null}:null;
  if(row.state==="done"||!(amount>0))return null;
  if(row.kind==="rec"){const x=row.src;if(!x.r||exps.some(e=>e.id===x.id))return null;
    const e={...recMkExpense(x.r,x.ts),amount,date,...(pay?{...pay,payMode:pay.cardId?"card":"account"}:{})},all=plnSort([e,...exps]),sk={...plData(d).skipped};delete sk[x.id];
    return{expenses:all,recurring:plAdvance(d.recurring,all,sk,planCut(d)),...plnPL(d,{skipped:sk})}}
  if(row.kind==="bill")return billPayPatch(d,row.src,{amount,date,due:row.ts,...(pay||{})});
  if(row.kind==="ue"){const u=row.src,a=pay||{accountId:u.cardId?null:u.accountId||(d.accounts[0]||{}).id||null,cardId:u.cardId||null},cat=u.category||"other";
    const e={id:"plu_"+u.id,type:"expense",amount,currency:d.currency,...a,payMode:a.cardId?"card":"account",category:cat,subcategory:u.subcategory||null,merchant:u.title||null,note:u.note||null,needWant:catNW(cat),date,source:"planner",planUe:u};
    return{expenses:plnSort([e,...exps]),upcomingExpenses:(d.upcomingExpenses||[]).filter(x=>x.id!==u.id)}}
  if(row.kind==="income"){const it=row.src,acc=(pay&&pay.accountId)||row.acc||(d.accounts[0]||{}).id||null;if(exps.some(e=>e.id===row.id))return null;
    const e={id:row.id,type:"income",amount,currency:d.currency,accountId:acc,category:it.category||"salary",merchant:row.exp?"Salary":row.name,note:null,date,source:"planner",planRow:row.id,...(row.exp?{}:{planItem:{...it,due:row.ts}})};
    return{expenses:plnSort([e,...exps])}}
  if(row.kind==="sav"&&row.item){const it=row.item,from=(pay&&pay.accountId)||it.accountId||null,pot=savPotOf(d,it.potId);if(!pot||(from&&pot.accountId===from))return null;
    const r=savBuildRows(d,d.savingsPots,{potId:it.potId,accountId:from,amount,date,note:null,kind:"deposit",key:row.id,extra:{planRow:row.id,planItem:{...it,due:row.ts}}});
    return r?{expenses:plnSort([...r.rows,...exps]),...(r.goals?{goals:r.goals}:{})}:null}
  return null;
}
// Take a logged entry back, so it is planned again.
function plnUndo(d,row){
  const exps=d.expenses||[],e=row.e;if(!e)return null;
  if(row.kind==="rec"){const x=row.src;if(!x.r)return null;const sk={...plData(d).skipped},late=plnDay0(x.ts)<=Date.now();
    // Its date has passed, so it would add itself again: keep it as skipped instead.
    if(late)sk[x.id]=true;return{expenses:exps.filter(y=>y.id!==x.id),recurring:(d.recurring||[]).map(r=>!late&&r.id===x.r.id&&x.ts<r.nextDate?{...r,nextDate:x.ts}:r),...plnPL(d,{skipped:sk})}}
  if(row.kind==="bill")return{expenses:exps.filter(y=>y.id!==e.id),bills:(d.bills||[]).map(b=>{if(b.id!==row.src.id)return b;const h=b.history||[],i=h.findIndex(x=>x.expId===e.id),one=i<0?h.findIndex(x=>x.date===e.date):i;
    return{...b,history:h.filter((_,k)=>k!==one),lastPaidDate:one>=0&&h[one].prev!=null?h[one].prev:0}})};
  if(row.kind==="ue")return{expenses:exps.filter(y=>y.id!==e.id),upcomingExpenses:[e.planUe,...(d.upcomingExpenses||[])]};
  if(row.kind==="income")return{expenses:exps.filter(y=>y.id!==e.id)};
  if(row.kind==="sav"&&row.item){const pot=savPotOf(d,row.item.potId),gid=pot&&pot.goalId;
    return{expenses:exps.filter(y=>y.planRow!==row.id),...(gid?{goals:(d.goals||[]).map(g=>g.id===gid?{...g,currentBalance:Math.max(0,(g.currentBalance||0)-e.amount)}:g)}:{})}}
  return null;
}
const plnCanDone=r=>r.kind==="rec"?!!r.src.r:r.kind==="bill"||r.kind==="ue"||r.kind==="income"||(r.kind==="sav"&&!!r.item);
const plnCanUndo=r=>r.state==="done"&&!!r.e&&plnCanDone(r);
// Leave an entry out of this month, or bring it back.
function plnSkip(d,row,on,mk){
  if(row.kind==="rec"){const x=row.src,sk={...plData(d).skipped};if(on)sk[x.id]=true;else delete sk[x.id];
    const recurring=on?plAdvance(d.recurring,d.expenses||[],sk,planCut(d)):(d.recurring||[]).map(r=>x.r&&r.id===x.r.id&&r.nextDate&&x.ts<r.nextDate&&x.ts>=planCut(d)?{...r,nextDate:x.ts}:r);
    return{...plnPL(d,{skipped:sk}),recurring}}
  return plnMonthPatch(d,mk,m=>{const off={...(m.off||{})};if(on)off[row.id]=true;else delete off[row.id];return{off}});
}
// Save a new entry in the part of the app it belongs to.
// f = {kind:"exp"|"bill"|"sav"|"income",name,emoji,amount,date,freq:"once"|…,category,subcategory,accountId,cardId,potId}
function plnAdd(d,f){
  const amount=_r2(f.amount),date=plnDay0(f.date),id=uid(),pay={accountId:f.cardId?null:f.accountId||null,cardId:f.cardId||null},em=f.emoji?{emoji:f.emoji}:{};
  if(f.kind==="exp"&&f.freq==="once")return{upcomingExpenses:[{id:"ue_"+id,title:f.name,amount,date,note:null,category:f.category||"other",subcategory:f.subcategory||null,...pay,...em,createdAt:Date.now()},...(d.upcomingExpenses||[])]};
  if(f.kind==="exp"){const r={id:"rec_"+id,merchant:f.name,amount,currency:d.currency,frequency:f.freq,nextDate:date,category:f.category||"other",subcategory:f.subcategory||null,...pay,...em,needWant:catNW(f.category||"other"),createdAt:Date.now()};
    const{newExpenses,updatedRecurring}=pr([r,...(d.recurring||[])],d.expenses||[]);return{recurring:updatedRecurring,...(newExpenses.length?{expenses:plnSort([...newExpenses,...(d.expenses||[])])}:{})}}
  if(f.kind==="bill")return{bills:[...(d.bills||[]),{id:"bill_"+id,name:f.name,amount,category:f.category||"bills",emoji:f.emoji||"⚡",dueDay:Math.min(28,new Date(date).getDate()),reminderDays:3,autopay:false,...pay,createdAt:Math.min(Date.now(),date),history:[]}]};
  let pots=d.savingsPots||[],potId=f.potId;const extra={};
  if(f.kind==="sav"){if(f.newPot){const np=savNewPot(f.newPot);if(f.emoji)np.emoji=f.emoji;pots=[...pots,np];potId=np.id;extra.savingsPots=pots}
    if(f.freq!=="once"){const row={id,createdAt:Date.now(),potId,accountId:f.accountId,amount,freq:f.freq,day:new Date(date).getDate(),nextDate:date},P=savReminderOff(pots,potId);return{savingsPots:P,...savPlansPatch({...d,savingsPots:P},[row,...savAutoOf(d).plans])}}}
  const it={id,kind:f.kind,name:f.kind==="sav"?null:f.name,amount,date,rep:f.freq==="monthly"?"monthly":"once",category:f.category||null,accountId:f.accountId||null,...(potId?{potId}:{}),...(f.kind==="income"?em:{}),createdAt:Date.now()};
  return{...extra,...plnPL(d,{items:[...plnItemsOf(d),it]})};
}
// Change or remove an entry that only lives in the plan (one-off expense, planned income, one-off saving).
const plnOwn=r=>r.kind==="ue"||(!!r.item&&(r.kind==="income"||r.kind==="sav"));
function plnEdit(d,row,p){if(row.kind==="ue")return{upcomingExpenses:(d.upcomingExpenses||[]).map(x=>x.id===row.src.id?{...x,...p}:x)};
  return plnPL(d,{items:plnItemsOf(d).map(x=>x.id===row.src.id?{...x,...p}:x)})}
function plnDelete(d,row){if(row.kind==="ue")return{upcomingExpenses:(d.upcomingExpenses||[]).filter(x=>x.id!==row.src.id)};return plnPL(d,{items:plnItemsOf(d).filter(x=>x.id!==row.src.id)})}
// Home circle: what needs you this month.
function plnHomeSub(d){try{const{from,to}=plnRange(d),t0=plnDay0(Date.now()),R=plnRows(d,from,to).filter(r=>r.state==="due"&&!r.auto&&!r.est),late=R.filter(r=>r.ts<t0).length,ok=late?0:plaWaiting(d).length;
  return late?{s:`${late} overdue`,warn:true}:ok?{s:`${ok} to approve`}:R.length?{s:`${R.length} to do`}:{s:"This month"}}catch(e){return{s:"This month"}}}
