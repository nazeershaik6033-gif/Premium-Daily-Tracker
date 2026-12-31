// === PLANNER: AUTOMATIONS ===
// calculators.planner.auto = {rules:[{id,k,on,ask,since,until,p,name}],done:{"<rule>|<event>":ts},log:[…]}
//   k = template in PLA, since = the day it was switched on (nothing older is touched), until = paused until (-1 = until resumed),
//   ask = wait for your OK, p = its settings. done stops an event from ever running twice.
// They run when the app is open: on start, on return and after each change (App → plaRun).
// A template's find(x) returns events {key,ts,t,s,amt,patch}. With patch it can save something; without, it only tells you.
const plaOf=d=>{const A=(((d||{}).calculators||{}).planner||{}).auto||{};return{rules:Array.isArray(A.rules)?A.rules:[],done:A.done||{},log:Array.isArray(A.log)?A.log:[]}};
const plaSet=(d,p)=>plnPL(d,{auto:{...plaOf(d),...p}});
const plaLive=(r,now=Date.now())=>!!r.on&&!(r.until===-1||r.until>now);
const PLA_DAY=864e5;
const plaAcc=(d,not)=>{const L=(d.accounts||[]).filter(a=>a.id!==not&&RECONCILABLE_TYPES.has(a.type));return(L.find(a=>a.type!=="cash")||L[0]||{}).id||""};
const plaPot=d=>((d.savingsPots||[])[0]||{}).id||"";
const plaBal=(d,id)=>{const a=(d.accounts||[]).find(x=>x.id===id);return a?ab(a,d.expenses||[],d.openingBalances):0};
// Money into a pot, with a fixed id so the same event can't add it twice.
function plaDeposit(d,key,potId,accountId,amount,date,extra){
  const pot=savPotOf(d,potId),id="pla_"+key.replace(/[^\w-]/g,"_");
  if(!pot||!(amount>0)||(accountId&&pot.accountId===accountId)||(d.expenses||[]).some(e=>e.id==="svo_"+id||e.id==="svi_"+id))return null;
  const r=savBuildRows(d,d.savingsPots,{potId,accountId:accountId||null,amount:_r2(amount),date,note:null,kind:"deposit",key:id,extra});
  return r?{expenses:plnSort([...r.rows,...(d.expenses||[])]),...(r.goals?{goals:r.goals}:{})}:null;
}
const PLA_EXTRA=/bonus|arrear|variable|overtime/i;
const plaPays=d=>(d.expenses||[]).filter(e=>savIsPay(e)&&!PLA_EXTRA.test(e.subcategory||"")).sort((a,b)=>a.date-b.date);
const plaMed=L=>{const s=[...L].sort((a,b)=>a-b);return s.length?s[Math.floor(s.length/2)]:0};
function plaRaises(x,pct){
  const P=plaPays(x.d),out=[];
  P.forEach((e,i)=>{const q=P.slice(0,i).filter(y=>e.date-y.date>20*PLA_DAY).slice(-1)[0];if(q&&e.date>=x.since&&e.date<=x.now&&e.amount>=q.amount*(1+pct/100)&&e.amount<q.amount*1.4)out.push({e,q,up:_r2(e.amount-q.amount)})});
  return out;
}
// Mondays and period starts between the day it was switched on and now, newest eight.
function plaWeeks(x){const out=[],n=new Date(plnDay0(x.now));n.setDate(n.getDate()-(n.getDay()+6)%7);let w=n.getTime();while(w>=x.since&&out.length<14){out.unshift(w);w=plnAddDays(w,-7)}return out}
function plaMonths(x){const out=[];for(let k=0;k<6;k++){const r=plnRange(x.d,-k,x.now);if(r.from<x.since)break;out.unshift({start:r.from,...plnRange(x.d,-k-1,x.now)})}return out}
const plaSpentIn=(d,a,b)=>(d.expenses||[]).filter(e=>plnIsDaily(e)&&e.date>=a&&e.date<b);
const plaTot=L=>_r2(L.reduce((s,e)=>s+netAmt(e),0));
const plaMon=ts=>new Date(ts).toLocaleDateString("en-GB",{month:"long"});
const plaOwed=x=>plnLoans(x.d).filter(y=>!y.st.closed&&!y.st.flexi&&!y.st.od&&(!x.p.only||x.p.only.includes(y.L.id)));
const plaLoanAcc=(d,L,p)=>{const ids=new Set((L.payments||[]).map(y=>y.expenseId).filter(Boolean)),e=(d.expenses||[]).find(y=>ids.has(y.id)&&(y.accountId||y.cardId));
  return e?plnPayVal(e):p&&p.acc?"acc:"+p.acc:null};
const plaCredit=d=>(d.cards||[]).filter(y=>y.type==="credit"&&!y.isExternal).map(y=>{try{return{y,cy:cc(y,d.expenses||[])}}catch(e){return null}}).filter(Boolean);
const plaBillRows=x=>(x.test?[-3,-2,-1,0]:[-1,0,1]).flatMap(k=>{const r=plnRange(x.d,k,x.now);return plnRows(x.d,r.from,r.to,null,x.now).filter(y=>y.kind==="bill")});
// Settings a template can have: [key,label,type,default,choices or unit]
const PLF={pot:["pot","Pot","pot",plaPot],acc:["acc","From","acc",d=>{const p=(d.savingsPots||[])[0];return plaAcc(d,p&&p.accountId)}],pct:(l,v)=>["pct",l,"num",v,"%"],
  keep:["keep","Always keep in the account","money",5000],days:(l,v)=>["days",l,"num",v,"days"]};
const PLA_NEED={pot:d=>(d.savingsPots||[]).length?null:["Add a savings pot first",{kind:"pot"}],loan:d=>plnLoans(d).some(y=>!y.st.closed)?null:["Add a loan first",{go:"loanTracker"}],
  card:d=>(d.cards||[]).some(y=>y.type==="credit")?null:["Add a credit card first",{kind:"card"}],bill:d=>(d.bills||[]).length?null:["Add a bill first",{kind:"bill"}],
  rec:d=>(d.recurring||[]).length?null:["Add a recurring expense first",{kind:"rec"}],plan:d=>savPlanActive(d).length?null:["Add an automatic saving first",{kind:"plan"}],
  split:d=>savAutoOf(d).split.rows.length?null:["Choose how to split it first",{go:"salarySplit"}],goal:d=>(d.goals||[]).some(g=>g.monthlyContribution>0)?null:["Add a goal with a monthly amount first",{kind:"goal"}],
  budget:d=>Object.values(plMonthOf(d,plKey(plnRange(d).from)).cats).some(v=>v>0)?null:["Plan a budget line first",{sec:"budget"}],
  caps:d=>catCapUsage(d).length?null:PLA_NEED.budget(d),cards2:d=>(d.cards||[]).filter(y=>y.type==="credit").length>1?null:["Needs two credit cards",{kind:"card"}]};
const PLA_GRP=[["salary","Salary and income","briefcase","mt","Split it, find a late salary, spot a raise"],["savings","Savings","piggy","mt","Round up, sweep the extra, fill goals"],["loans","Loans","bank","ac","Record EMIs, pay extra, rate alerts"],
  ["cards","Cards","card","co","Bill reminders, limit alerts, cashback"],["bills","Bills and recurring","zap","gd","Add, remind, catch price rises"],
    ["spend","Spending","cart","cr","Slow-down alerts, move budget, no-spend"],["safe","Reports and safety","bell","lv","Low balance, weekly report, backup"]];
// {g:group, l:name, w:when it runs, s:what it does, does:true = can save, ask:default, f:settings, need, find}
const PLA={
  // --- salary ---
  split:{g:"salary",l:"Split my salary",w:"When salary is added",s:"Moves your chosen shares into savings pots",does:1,ask:0,need:["split"],f:[],find:x=>(x.d.expenses||[]).filter(e=>savIsPay(e)&&e.date>=x.since&&e.date<=x.now+PLA_DAY&&(x.test||!savSplitDone(x.d,e.id))).map(e=>{
    const L=savSplitRows(x.d,e.amount,e.accountId).filter(r=>r.amt>0),amt=_r2(L.reduce((s,r)=>s+r.amt,0));
    return amt>0&&amt<=e.amount&&{key:e.id,ts:e.date,t:`Split ${x.m(amt)} of your salary`,s:L.map(r=>`${r.pot.name} ${x.m(r.amt)}`).join(", "),amt,fixed:1,sec:"savings",patch:d=>savSplitPatch(d,e,L.map(r=>({rowId:r.row.id,potId:r.pot.id,amount:r.amt})))}})},
  late:{g:"salary",l:"Salary is late",w:"After your usual salary day",s:"Tells you when it hasn't come",f:[PLF.days("Wait after the usual day",2)],find:x=>{
    const P=plaPays(x.d);if(P.length<2)return[];const day=plaMed(P.slice(-3).map(e=>new Date(e.date).getDate())),r=plnRange(x.d,0,x.now),due=plnDaysIn(day,r.from,r.to)[0];
    if(!due||x.now<plnAddDays(due,x.p.days)||P.some(e=>e.date>=due-10*PLA_DAY))return[];return[{key:plKey(r.from),ts:x.now,t:"Your salary hasn't come yet",s:`It usually comes on the ${plnOrd(day)}`,sec:"income"}]}},
  raise:{g:"salary",l:"Spot a raise",w:"When salary goes up",s:"Shows the difference in a month and a year",f:[PLF.pct("Only if it rises by",3)],
    find:x=>plaRaises(x,x.p.pct).map(({e,up})=>({key:e.id,ts:e.date,t:`Your salary went up by ${x.m(up)}`,s:`That is ${x.m(up*12)} more in a year`,sec:"income"}))},
  bonus:{g:"salary",l:"Plan a bonus",w:"When a bonus or arrears come",s:"Suggests saving part of it",does:1,ask:1,need:["pot"],f:[PLF.pct("Save this much of it",50),PLF.pot],find:x=>{const P=plaPays(x.d);
    return(x.d.expenses||[]).filter(e=>e.type==="income"&&!e.archived&&e.date>=x.since&&e.date<=x.now).map(e=>{const usual=plaMed(P.filter(y=>y.date<e.date-20*PLA_DAY).slice(-3).map(y=>y.amount));
      const ex=PLA_EXTRA.test(e.subcategory||"")?e.amount:savIsPay(e)&&usual>0&&e.amount>usual*1.4?e.amount-usual:0,amt=Math.round(ex*x.p.pct/100);
      return amt>0&&{key:e.id,ts:e.date,t:`Save ${x.m(amt)} of your bonus`,s:`${x.m(ex)} extra came on ${plnD(e.date)}`,amt,sec:"savings",patch:(d,a)=>plaDeposit(d,x.r.id+e.id,x.p.pot,e.accountId,a,Date.now())}})}},
  // --- savings ---
  round:{g:"savings",l:"Round up my spending",w:"Every Monday",s:"Rounds each spend up and saves the change",does:1,ask:1,need:["pot"],f:[["to","Round up to the next","sel","10",[["10","₹10"],["50","₹50"],["100","₹100"]]],PLF.pot,PLF.acc,PLF.keep],
    find:x=>plaWeeks(x).map(w=>{const to=+x.p.to,L=plaSpentIn(x.d,plnAddDays(w,-7),w),amt=_r2(L.reduce((s,e)=>s+(Math.ceil(e.amount/to)*to-e.amount),0));
      return amt>0&&(x.test||x.avail()>=amt)&&{key:tsToYMD(w),ts:w,t:`Save ${x.m(amt)} from round-ups`,s:`${L.length} spends in the week before ${plnD(w)}`,amt,sec:"savings",patch:(d,a)=>plaDeposit(d,x.r.id+tsToYMD(w),x.p.pot,x.p.acc,a,w)}})},
  sweep:{g:"savings",l:"Save what is left over",w:"When a month ends",s:"Moves part of the money you didn't use",does:1,ask:1,need:["pot"],f:[PLF.pct("Move this much of it",50),PLF.pot,PLF.acc,PLF.keep],find:x=>plaMonths(x).map(m=>{const P=x.sum(m.from,m.to),left=P.got-P.paid;
    const amt=Math.floor(Math.min(left*x.p.pct/100,x.test?Infinity:x.avail())/100)*100;
    return amt>=100&&{key:plKey(m.from),ts:m.to,t:`Move ${x.m(amt)} to ${x.potName()}`,s:`${x.m(Math.round(left))} was left over in ${plaMon(m.from)}`,amt,sec:"savings",patch:(d,a)=>plaDeposit(d,x.r.id+plKey(m.from),x.p.pot,x.p.acc,a,Date.now())}})},
  goals:{g:"savings",l:"Fill my goals",w:"When salary is added",s:"Adds each goal's monthly amount",does:1,ask:1,need:["goal"],f:[],find:x=>plaPays(x.d).filter(e=>e.date>=x.since&&e.date<=x.now).flatMap(e=>(x.d.goals||[]).map(g=>{
    const amt=Math.min(g.monthlyContribution||0,(g.target||0)-(g.currentBalance||0)),pot=(x.d.savingsPots||[]).find(p=>p.goalId===g.id);if(!(amt>0)||(pot&&savPlanActive(x.d).some(p=>p.potId===pot.id)))return null;
    return{key:e.id+g.id,ts:e.date,t:`Add ${x.m(amt)} to ${g.name}`,s:g.kind==="debt"?"Counts as paid off":pot?`Into the ${pot.name} pot`:`${Math.round((g.currentBalance||0)/(g.target||1)*100)}% done so far`,amt,sec:"goals",
      patch:(d,a)=>pot?plaDeposit(d,x.r.id+e.id+g.id,pot.id,e.accountId,a,Date.now()):{goals:d.goals.map(y=>y.id===g.id?{...y,currentBalance:_r2((y.currentBalance||0)+a)}:y)}}}))},
  more:{g:"savings",l:"Save more after a raise",w:"When salary goes up",s:"Raises your automatic saving",does:1,ask:1,need:["plan"],f:[PLF.pct("Add this much of the raise",50)],
    find:x=>plaRaises(x,3).map(({e,up})=>{const p=savPlanActive(x.d)[0],amt=Math.round(up*x.p.pct/100/10)*10,pot=p&&savPotOf(x.d,p.potId);
    return p&&amt>0&&{key:e.id,ts:e.date,t:`Save ${x.m(amt)} more each time`,s:`${pot?pot.name:"Saving"}: ${x.m(p.amount)} → ${x.m(p.amount+amt)}`,amt,sec:"savings",patch:(d,a)=>savPlansPatch(d,savAutoOf(d).plans.map(y=>y.id===p.id?{...y,amount:_r2(y.amount+a)}:y))}})},
  unspent:{g:"savings",l:"Save unspent budget",w:"Every Monday",s:"When you spend less than planned in a week",does:1,ask:1,need:["pot","budget"],f:[PLF.pot,PLF.acc,PLF.keep],find:x=>plaWeeks(x).map(w=>{const a=plnAddDays(w,-7),r=plnRange(x.d,0,a),S=x.sum(r.from,r.to);
    const plan=Object.keys(S.C.cats).reduce((s,l)=>s+Math.max(0,(S.C.cats[l]||0)-(S.C.fixedBy[l]||0)),0)/S.F.n*7,sp=plaTot(plaSpentIn(x.d,a,w)),amt=Math.floor(Math.min(plan-sp,x.test?Infinity:x.avail())/10)*10;
    return amt>=50&&{key:tsToYMD(w),ts:w,t:`Move ${x.m(amt)} to ${x.potName()}`,s:"You spent less than planned last week",amt,sec:"savings",patch:(d,v)=>plaDeposit(d,x.r.id+tsToYMD(w),x.p.pot,x.p.acc,v,Date.now())}})},
  // --- loans ---
  emi:{g:"loans",l:"Record my EMIs",w:"On the EMI date",s:"Marks it paid in Loans and adds the expense",does:1,ask:0,need:["loan"],f:[["only","Loans","loans",null],["acc","Paid from, if never paid before","acc",d=>plaAcc(d)]],
    find:x=>plaOwed(x).flatMap(({L,st})=>(x.test?st.rows:st.unpaid).filter(r=>r.due>=x.since&&plnDay0(r.due)<=x.now).map(r=>({key:L.id+":"+r.n,ts:r.due,t:`${L.lender||"Loan"} EMI ${x.m(r.emi)}`,s:`EMI ${r.n} of ${st.rows.length}`,amt:r.emi,fixed:1,sec:"loans",
      patch:d=>{const l=(d.loanTracker||[]).find(y=>y.id===L.id);return l&&!(l.payments||[]).some(p=>p.n===r.n)?lnPayPatch(d,l,{n:r.n,date:r.due,amount:r.emi},plaLoanAcc(d,l,x.p),null):null}}))),
    next:x=>plaOwed(x).flatMap(({L,st})=>st.unpaid.filter(r=>plnDay0(r.due)>x.now).slice(0,2).map(r=>({key:L.id+":"+r.n,ts:r.due,t:`${L.lender||"Loan"} ${x.m(r.emi)}`})))},
  extra:{g:"loans",l:"Pay a little extra",w:"Once a month",s:"Suggests a part payment on the costliest loan",does:1,ask:1,need:["loan"],
    f:[["amt","Extra amount","money",2000],["day","On day","day","25"],PLF.keep,["acc","Paid from","acc",d=>plaAcc(d)]],find:x=>{const r=plnRange(x.d,0,x.now),ts=plnDaysIn(+x.p.day,r.from,r.to)[0];
    if(!ts||ts>x.now||ts<x.since)return[];const X=plaOwed({...x,p:{}}).filter(y=>y.st.next&&y.st.outstanding>x.p.amt).sort((a,b)=>lnCurRate(b.L)-lnCurRate(a.L))[0];if(!X||x.sum(r.from,r.to).free<x.p.amt||x.avail()<x.p.amt)return[];
    const w=loanWhatIf(X.L,x.p.amt,"tenure"),mo=w.oldN-w.newN;
      return[{key:plKey(r.from),ts,t:`Pay ${x.m(x.p.amt)} extra on ${X.L.lender||"your loan"}`,
      s:`Saves about ${x.m(Math.round(w.saved))}`+(mo>0?`, ends ${mo} ${mo===1?"month":"months"} sooner`:"")+(X.L.partPct>0?`. Your lender charges ${X.L.partPct}%`:""),
      amt:x.p.amt,sec:"loans",patch:(d,a)=>{const l=(d.loanTracker||[]).find(y=>y.id===X.L.id);return l?lnPrePatch(d,l,{id:"pp_"+uid(),date:Date.now(),amount:a,mode:"tenure"},x.p.acc?"acc:"+x.p.acc:null,null):null}}]}},
  short:{g:"loans",l:"Money is low before an EMI",w:"A few days before an EMI",s:"Warns you if the account can't cover it",need:["loan"],
    f:[PLF.days("Days before",3),["acc","Paid from, if never paid before","acc",d=>plaAcc(d)]],
    find:x=>plaOwed({...x,p:{}}).filter(({st})=>st.next&&st.next.due>=plnDay0(x.now)&&st.next.due<=x.now+x.p.days*PLA_DAY).map(({L,st})=>{
    const v=plaLoanAcc(x.d,L,x.p),id=v&&v.startsWith("acc:")?v.slice(4):null,b=id?plaBal(x.d,id):0,gap=st.next.emi-b;
      return id&&gap>0&&{key:L.id+":"+st.next.n,ts:x.now,t:`Add ${x.m(Math.ceil(gap))} before ${plnD(st.next.due)}`,s:`${L.lender||"Loan"} EMI is ${x.m(st.next.emi)}, you have ${x.m(b)}`,sec:"loans"}})},
  rate:{g:"loans",l:"Check my loan rate",w:"Every few months",s:"For home loans and loans whose rate has changed",need:["loan"],f:[["m","Every","num",6,"months"]],
    find:x=>plaOwed({...x,p:{}}).filter(({L})=>L.kind==="home"||(L.rateChanges||[]).length).map(({L})=>{const b=Math.max(L.sanction||L.emiStart,...lnRateList(L).map(r=>r.date));
    let k=1,ts=lnAddM(b,x.p.m);while(lnAddM(b,x.p.m*(k+1))<=x.now&&k<200)ts=lnAddM(b,x.p.m*++k);return ts<=x.now&&ts>=x.since&&{key:L.id+":"+tsToYMD(ts),ts,t:`Is ${L.lender||"your loan"} still at ${lnCurRate(L)}%?`,s:"Check with the bank, then update the rate",sec:"loans"}})},
  close:{g:"loans",l:"Loan nearly finished",w:"In the last few EMIs, and when it closes",s:"Counts down, then tells you what is freed",need:["loan"],f:[["n","Start at the last","num",3,"EMIs"]],
    find:x=>plnLoans(x.d).filter(({L,st})=>!st.od&&!st.flexi&&st.rows.length).map(({L,st})=>{const e=Math.round((st.rows[0]||{}).emi||0);
    if(st.closed){const at=L.closedAt||Math.max(0,...(L.payments||[]).map(p=>p.date));return at>=x.since&&{key:L.id+":done",ts:at,t:`${L.lender||"Loan"} is finished`,s:`${x.m(e)} a month is free now`,sec:"loans"}}
    return st.remainingN<=x.p.n&&{key:L.id+":near",ts:x.now,t:`${st.remainingN} ${st.remainingN===1?"EMI":"EMIs"} left on ${L.lender||"your loan"}`,s:`${x.m(e)} a month will be free after that`,sec:"loans"}})},
  // --- cards ---
  cbill:{g:"cards",l:"Card bill reminder",w:"Before a card bill is due",s:"Tells you the amount and the date",need:["card"],f:[PLF.days("Days before",3)],
    find:x=>plaCredit(x.d).filter(({cy})=>cy.outstanding>0&&cy.dueDate<=x.now+x.p.days*PLA_DAY).map(({y,cy})=>({key:y.id+":"+cy.dueDate,ts:x.now,t:`${y.name} bill ${x.m(cy.outstanding)}`,
    s:cy.overdue?`Was due on ${plnD(cy.dueDate)}`:`Pay by ${plnD(cy.dueDate)}`,sec:"cards"}))},
  limit:{g:"cards",l:"Card limit alert",w:"When a card fills up",s:"Warns you at the share you choose",need:["card"],f:[PLF.pct("Warn me at",50)],
    find:x=>plaCredit(x.d).map(({y,cy})=>{const u=(cy.outstanding||0)+(cy.currentSpend||0),q=y.limit>0?u/y.limit*100:0;
    return q>=x.p.pct&&{key:y.id+":"+cy.nextClose,ts:x.now,t:`${y.name} is ${Math.round(q)}% used`,s:`${x.m(u)} of ${x.m(y.limit)}`,sec:"cards"}})},
  best:{g:"cards",l:"Best card to use now",w:"When a card's bill is made",s:"The card that gives you most days to pay",need:["cards2"],f:[],find:x=>{const L=plaCredit(x.d).map(z=>({...z,due:savNext(z.cy.dueDate,"monthly",z.y.dueDay||15)})).sort((a,b)=>b.due-a.due),b=L[0];
    return L.length>1&&b.due>L[1].due&&b.cy.lastClose>=x.since-31*PLA_DAY?[{key:b.y.id+":"+b.cy.lastClose,ts:x.now,t:`Use ${b.y.name} for now`,s:`What you buy today is due on ${plnD(b.due)}, ${Math.round((b.due-x.now)/PLA_DAY)} days away`,sec:"cards"}]:[]}},
  cback:{g:"cards",l:"Cashback check",w:"When cashback is still waiting",s:"Lists what the bank hasn't credited",need:["card"],f:[PLF.days("Waiting more than",45)],
    find:x=>{const r=plnRange(x.d,0,x.now),m={};for(const e of x.d.expenses||[])if(cbOn(e)&&e.cashbackStatus!=="received"&&e.date<x.now-x.p.days*PLA_DAY)m[e.cardId]=_r2((m[e.cardId]||0)+ +e.cashback);
    return(x.d.cards||[]).filter(y=>m[y.id]>0).map(y=>({key:y.id+":"+plKey(r.from),ts:x.now,t:`${x.m(m[y.id])} cashback is still waiting`,s:`${y.name}, for more than ${x.p.days} days`,view:"cashback"}))}},
  // --- bills and recurring ---
  badd:{g:"bills",l:"Add my bills by itself",w:"On the due date",s:"Marks the bill paid and adds the expense",does:1,ask:0,need:["bill"],f:[["only","Bills","bills",d=>{const L=(d.bills||[]).filter(b=>b.autopay).map(b=>b.id);return L.length?L:null}]],
    find:x=>plaBillRows(x).filter(r=>(!x.p.only||x.p.only.includes(r.src.id))&&r.ts>=x.since&&r.ts<=x.now&&(x.test?r.state!=="skipped":r.state==="due")).map(r=>({key:r.id,ts:r.ts,t:`${r.name} ${x.m(r.amount)}`,s:"Bill due on "+plnD(r.ts),amt:r.amount,sec:"bills",
      patch:(d,a)=>{const b=(d.bills||[]).find(y=>y.id===r.src.id);return b&&!(d.expenses||[]).some(e=>e.billId===b.id&&e.billDue===r.ts)?billPayPatch(d,b,{amount:a,date:r.ts,due:r.ts}):null}})),
    next:x=>plaBillRows(x).filter(r=>r.state==="due"&&r.ts>x.now&&(!x.p.only||x.p.only.includes(r.src.id))).map(r=>({key:r.id,ts:r.ts,t:`${r.name} ${x.m(r.amount)}`}))},
  bremind:{g:"bills",l:"Bill reminder",w:"Before a bill is due",s:"Uses the days you set on each bill",need:["bill"],f:[],
    find:x=>plaBillRows(x).filter(r=>r.state==="due"&&r.ts>=x.now-7*PLA_DAY&&r.ts<=x.now+(r.src.reminderDays||3)*PLA_DAY&&!plaCovers(x.d,"badd",r.id,
    r.src.id)).map(r=>({key:r.id,ts:x.now,t:`${r.name} ${x.m(r.amount)}`,s:(r.ts<plnDay0(x.now)?"Was due on ":"Due on ")+plnD(r.ts),sec:"bills"}))},
  rise:{g:"bills",l:"Catch price rises",w:"When you pay more than usual",s:"Offers to update the amount",does:1,ask:1,need:["rec"],f:[PLF.pct("Only if it rises by",3)],
    find:x=>{const E=(x.d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.source!=="recurring"&&e.date>=x.since&&e.date<=x.now),k=1+x.p.pct/100,out=[];
    for(const r of(x.d.recurring||[]).filter(y=>!y.stopped)){const nm=planRecLabel({r}),e=E.find(y=>y.amount>=r.amount*k&&y.amount<r.amount*2&&(y.merchant||y.payee)&&merchantsSimilar(y.merchant||y.payee,nm));
      if(e)out.push({key:r.id+":"+e.amount,ts:e.date,t:`${nm} went up to ${x.m(e.amount)}`,s:`Change it from ${x.m(r.amount)} from now on?`,amt:e.amount,sec:"recurring",
      patch:(d,a)=>plnPut(d,"recurring",r.id,{amount:a})})}
    for(const b of x.d.bills||[]){const h=(b.history||[]).slice(-1)[0];
      if(h&&h.date>=x.since&&h.amount>=b.amount*k)out.push({key:b.id+":"+h.amount,ts:h.date,t:`${b.name} went up to ${x.m(h.amount)}`,s:`Change it from ${x.m(b.amount)} from now on?`,amt:h.amount,sec:"bills",
      patch:(d,a)=>plnPut(d,"bills",b.id,{amount:a})})}return out}},
  unused:{g:"bills",l:"Still using this?",w:"Every few months",s:"Asks about small regular payments, with the yearly cost",need:["rec"],f:[["m","Every","num",6,"months"],["max","Only below, each time","money",3000]],
    find:x=>(x.d.recurring||[]).filter(r=>!r.stopped&&r.createdAt&&r.amount<=x.p.max).map(r=>{let ts=lnAddM(r.createdAt,x.p.m),k=1;while(lnAddM(r.createdAt,x.p.m*(k+1))<=x.now&&k<200)ts=lnAddM(r.createdAt,x.p.m*++k);
    return ts<=x.now&&ts>=x.since&&{key:r.id+":"+tsToYMD(ts),ts,t:`Still using ${planRecLabel({r})}?`,s:`It costs ${x.m(Math.round(r.amount*(MX[r.frequency]||1)*12))} a year`,sec:"recurring"}})},
  dup:{g:"bills",l:"Spot double entries",w:"When two entries look the same",s:"Same name and amount within a day",f:[],
    find:x=>{const L=(x.d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.date>=x.since-PLA_DAY&&e.date<=x.now&&_normM(e.merchant||e.payee)).sort((a,b)=>a.date-b.date),out=[];
    for(let i=0;i<L.length;i++)for(let j=i+1;j<L.length&&L[j].date-L[i].date<=PLA_DAY;
      j++)if(L[i].amount===L[j].amount&&_normM(L[i].merchant||L[i].payee)===_normM(L[j].merchant||L[j].payee))out.push({key:[L[i].id,L[j].id].sort().join("+"),ts:L[j].date,
      t:`${L[j].merchant||L[j].payee} ${x.m(L[j].amount)} is there twice`,s:`${plnD(L[i].date)} and ${plnD(L[j].date)}. Delete one if it is a mistake.`,sec:"expenses"});return out}},
  // --- spending ---
  p80:{g:"spend",l:"Budget nearly used",w:"When a budget line fills up",s:"Warns you before it runs out",need:["caps"],f:[PLF.pct("Warn me at",80)],
    find:x=>{const r=plnRange(x.d,0,x.now),mk=plKey(r.from),S=x.sum(r.from,r.to),q=v=>Math.round(v*100),
    out=plnLines(x.d,S.F).rows.filter(l=>l.plan>0&&l.spent>0&&l.pct*100>=x.p.pct&&l.spent-l.fixed>0).map(l=>({key:mk+l.id+(l.pct>1?"over":""),ts:x.now,
    t:l.pct>1?`${l.label} is over by ${x.m(l.spent-l.plan)}`:`${l.label} is ${q(l.pct)}% used`,s:`${x.m(l.spent)} of ${x.m(l.plan)}, ${S.F.daysLeft} days to go`,sec:"budget"}));
    return out.length?out:catCapUsage(x.d).filter(y=>y.pct>=x.p.pct).map(y=>({key:mk+y.id+(y.pct>100?"over":""),ts:x.now,t:`${(co(y.id)||{}).label||"Category"} is ${Math.round(y.pct)}% used`,s:`${x.m(y.spent)} of ${x.m(y.limit)}`,view:"categoryBudgets"}))}},
  fast:{g:"spend",l:"Spending too fast",w:"When a line runs ahead of the month",s:"Tells you what you can spend a day",need:["budget"],f:[],
    find:x=>{const r=plnRange(x.d,0,x.now),S=x.sum(r.from,r.to),wk=plaWeeks({...x,since:0}).pop();
    return plnLines(x.d,S.F).rows.filter(l=>l.status==="fast").map(l=>({key:tsToYMD(wk)+l.id,ts:x.now,t:`Slow down on ${l.label}`,s:`${Math.round(l.pct*100)}% used. ${x.m(Math.round(l.perDay))} a day keeps you on plan.`,
    sec:"budget"}))}},
  move:{g:"spend",l:"Move budget to where it's needed",w:"When a line goes over",s:"Takes it from the line with most to spare",does:1,ask:1,need:["budget"],f:[],
    find:x=>{const r=plnRange(x.d,0,x.now),mk=plKey(r.from),L=plnLines(x.d,x.sum(r.from,r.to).F).rows;
    return L.filter(l=>l.status==="over").map(l=>{const amt=l.spent-l.plan,f=L.filter(y=>y.id!==l.id&&y.plan>0&&y.status!=="over"&&y.left-y.due>=amt).sort((a,b)=>(b.left-b.due)-(a.left-a.due))[0];
    return f&&{key:mk+l.id+":"+l.plan,ts:x.now,t:`Move ${x.m(amt)} to ${l.label}`,s:`From ${f.label}, which has ${x.m(f.left)} left`,amt,sec:"budget",
      patch:(d,a)=>plaMoveLine(d,mk,f.id,l.id,a)}})}},
  nospend:{g:"spend",l:"No-spend days",w:"Every Monday",s:"Counts the days you spent nothing extra",f:[["n","Tell me from","num",2,"days"]],
    find:x=>plaWeeks(x).map(w=>{const a=plnAddDays(w,-7),D=new Set(plaSpentIn(x.d,a,w).map(e=>plnDay0(e.date))),n=7-D.size;
    return D.size>0&&n>=x.p.n&&{key:tsToYMD(w),ts:w,t:`${n} no-spend days last week`,s:`${plnD(a)} to ${plnD(plnAddDays(w,-1))}`,sec:"expenses"}})},
  odd:{g:"spend",l:"Unusual spending",w:"When one spend is much bigger than usual",s:"Compares with your average in that category",f:[["x","Times your average","num",3,"times"],["min","Only above","money",500]],
    find:x=>{const L=(x.d.expenses||[]).filter(plnIsDaily);return L.filter(e=>e.date>=x.since&&e.date<=x.now&&e.amount>=x.p.min).map(e=>{const B=L.filter(y=>y.category===e.category&&y.date<e.date&&y.date>e.date-120*PLA_DAY);
    if(B.length<5)return null;const av=plaTot(B)/B.length;
    return e.amount>=av*x.p.x&&{key:e.id,ts:e.date,t:`${e.merchant||(co(e.category)||{}).label} ${x.m(e.amount)} is unusual`,s:`Your average for ${(co(e.category)||{}).label} is ${x.m(Math.round(av))}`,sec:"expenses"}})}},
  // --- reports and safety ---
  low:{g:"safe",l:"Low balance",w:"When money is or will be low",s:"Looks at today and the rest of the month",f:[["min","Warn me below","money",d=>d.alertThreshold>0?d.alertThreshold:5000]],
    find:x=>{const r=plnRange(x.d,0,x.now),F=x.sum(r.from,r.to).F,mk=plKey(r.from);
    if(F.nowBal<x.p.min)return[{key:mk+":now",ts:x.now,t:F.nowBal<0?`You are ${x.m(Math.round(-F.nowBal))} below zero`:`Only ${x.m(Math.round(F.nowBal))} left`,s:`Below your ${x.m(x.p.min)} limit`,sec:"accounts"}];
    return F.low&&F.low.bal<x.p.min?[{key:mk+":soon",ts:x.now,t:F.low.bal<0?`Money may run out by ${plnD(F.low.ts)}`:`${x.m(Math.round(F.low.bal))} expected on ${plnD(F.low.ts)}`,s:`That is below your ${x.m(x.p.min)} limit`,sec:"accounts"}]:[]}},
  week:{g:"safe",l:"Weekly report",w:"Every Monday",s:"Last week against the week before",f:[],
    find:x=>plaWeeks(x).map(w=>{const a=plnAddDays(w,-7),L=plaSpentIn(x.d,a,w),v=plaTot(L),b=plaTot(plaSpentIn(x.d,plnAddDays(w,-14),a)),m={};for(const e of L)m[e.category]=(m[e.category]||0)+netAmt(e);
    const top=Object.entries(m).sort((p,q)=>q[1]-p[1])[0],df=Math.round(v-b);
    return v>0&&{key:tsToYMD(w),ts:w,t:`You spent ${x.m(v)} last week`,s:(b>0&&df?`${x.m(Math.abs(df))} ${df>0?"more":"less"} than the week before. `:"")+(top?`Most on ${(co(top[0])||{}).label||"Other"}, ${x.m(Math.round(top[1]))}`:""),sec:"expenses"}})},
  month:{g:"safe",l:"Month-end review",w:"When a month ends",s:"What came in, went out and was saved",f:[],
    find:x=>plaMonths(x).map(m=>{const P=x.sum(m.from,m.to),sv=_r2(P.G.sav.cashPaid+P.G.sip.cashPaid);
    return(P.got>0||P.paid>0)&&{key:plKey(m.from),ts:m.to,t:`${plaMon(m.from)}: ${x.m(Math.round(P.got))} in, ${x.m(Math.round(P.paid))} out`,
    s:sv>0?`${x.m(sv)} was saved`+(P.got>0?`, ${Math.round(sv/P.got*100)}% of income`:""):"Nothing was saved",sec:"expenses"}})},
  backup:{g:"safe",l:"Backup reminder",w:"When your backup is old",s:"Your data lives on this phone, so keep a copy",f:[PLF.days("Remind me after",14)],
    find:x=>{const L=x.d.lastBackupAt||0,wk=plaWeeks({...x,since:0}).pop();if(x.now-L<x.p.days*PLA_DAY||!(x.d.expenses||[]).length)return[];
    return[{key:tsToYMD(wk),ts:x.now,t:"Time for a backup",s:L?`The last one was on ${plnD(L)}`:"You have no backup yet",view:"backup"}]}}
};
// Does it save something, or only tell you? (Your own rules, k:"own", are in planner-own.js.)
const plaDoes=r=>r.k==="own"?ownDoes(r.p):!!(PLA[r.k]||{}).does;
// Move part of a month's plan from one budget line to another.
const plaMoveLine=(d,mk,from,to,a)=>plnMonthPatch(d,mk,()=>{const L={...plMonthOf(d,mk).cats};L[from]=Math.max(0,(L[from]||0)-a);L[to]=(L[to]||0)+a;return{lines:L,cats:undefined}});
const PLA_KEYS=Object.keys(PLA),plaAmtTxt=(n,cu)=>fm(n,cu);
// Good ones to start with: they only tell you things, apart from recording EMIs.
const PLA_PICK=["emi","cbill","bremind","low","short","p80","dup","late","week"];
const plaNeed=(d,k)=>{for(const n of PLA[k].need||[]){const m=PLA_NEED[n](d);if(m)return m}return null};
const plaDefs=(d,k)=>Object.fromEntries(PLA[k].f.map(f=>[f[0],typeof f[3]==="function"?f[3](d):f[3]]));
const plaNew=(d,k)=>({id:"au_"+uid(),k,on:true,ask:!!PLA[k].ask,since:plnDay0(Date.now()),until:0,p:plaDefs(d,k)});
const plaName=r=>r.name||(PLA[r.k]||{}).l||"Automation";
// Everything a rule's template needs to look at the data. Month totals are worked out once per version of the data.
function plaCtx(d,r,o2={}){
  const now=o2.now||Date.now(),p={...plaDefs(d,r.k),...(r.p||{})},cu=d.currency,C=o2.cache||new Map();
  for(const f of PLA[r.k].f)if(["num","money"].includes(f[2]))p[f[0]]=+p[f[0]]||0;
  return{d,r,p,now,test:!!o2.test,since:o2.since!=null?o2.since:r.since||0,m:n=>fm(n,cu),sum:(a,b)=>{const k=a+":"+b;if(!C.has(k))C.set(k,plnSum(d,a,b,now));return C.get(k)},
    avail:()=>_r2(plaBal(d,p.acc)-(p.keep||0)),potName:()=>(savPotOf(d,p.pot)||{}).name||"savings"};
}
function plaFind(d,r,o2){
  const T=PLA[r.k];if(!T||plaNeed(d,r.k))return[];
  try{return(T.find(plaCtx(d,r,o2))||[]).filter(Boolean).sort((a,b)=>a.ts-b.ts)}catch(e){return[]}
}
// Coming runs of a rule that acts on fixed dates.
const plaNext=(d,r)=>{const T=PLA[r.k];if(!T||!T.next||plaNeed(d,r.k))return[];const D=plaOf(d).done;
  try{return T.next(plaCtx(d,r)).sort((a,b)=>a.ts-b.ts).slice(0,4).map(e=>({...e,skip:D[r.id+"|"+e.key]!=null}))}catch(e){return[]}};
// Is this EMI or bill going to be added by an automation without asking?
const plaCovers=(d,k,key,id)=>{const A=plaOf(d);return A.rules.some(r=>r.k===k&&!r.ask&&plaLive(r)&&(!(r.p||{}).only||r.p.only.includes(id))&&A.done[r.id+"|"+key]==null)};
const plaOnK=(d,k)=>plaOf(d).rules.some(r=>r.k===k&&!r.ask&&plaLive(r));
// Waiting for your OK: worked out from the data each time, so it disappears once it no longer applies.
function plaWaiting(d,now=Date.now()){
  const A=plaOf(d),out=[],cache=new Map();
  for(const r of A.rules)if(r.ask&&plaLive(r,now)&&plaDoes(r))for(const e of plaFind(d,r,{now,cache}))if(A.done[r.id+"|"+e.key]==null)out.push({...e,r,id:r.id+"|"+e.key});
  return out;
}
const plaTrim=(done,now)=>{const L=Object.entries(done);return L.length<1500?done:Object.fromEntries(L.filter(([,ts])=>Math.abs(ts)>now-400*PLA_DAY))};
const plaEntry=(r,e,now,o2)=>({id:uid(),r:r.id,k:r.k,ts:e.ts,at:now,t:e.t,s:e.s,...(e.sec?{sec:e.sec}:{}),...(e.view?{view:e.view}:{}),...o2});
// What a save changed, kept small, so it can be taken back later.
const plaBack=(a,b)=>{const g=plnLogDiff(a,b,true);if(!g||g.items.length>40)return null;return JSON.stringify(g.items).length<3e4?g.items:null};
// Run everything that is due. Returns {patch,log} or null when there is nothing to do.
function plaRun(d,now=Date.now()){
  const A=plaOf(d);if(!A.rules.some(r=>plaLive(r,now)))return null;
  let cur=d,cache=new Map();const patch={},done={...A.done},log=[];
  for(const r of A.rules){if(!plaLive(r,now)||!PLA[r.k]||(plaDoes(r)&&r.ask))continue;
    for(const e of plaFind(cur,r,{now,cache})){const id=r.id+"|"+e.key;if(done[id]!=null)continue;let u=null;
      if(e.patch){const p=e.patch(cur,e.amt);if(!p)continue;const nx={...cur,...p};u=plaBack(cur,nx);cur=nx;Object.assign(patch,p);cache=new Map()}
      done[id]=now;log.push(plaEntry(r,e,now,e.patch?{did:1,u}:{}))}}
  if(!log.length)return null;
  return{patch:{...patch,...plaSet(cur,{done:plaTrim(done,now),log:plaKeep([...log.reverse(),...A.log])})},log};
}
const plaKeep=L=>L.slice(0,60).map((x,i)=>i>=25&&x.u?{...x,u:null}:x);
// Approve waiting items (with a changed amount if you edited it), or leave them out.
function plaApprove(d,items,amt){
  let cur=d;const patch={},A=plaOf(d),done={...A.done},log=[],now=Date.now();
  for(const w of items){const e=plaFind(cur,w.r,{now}).find(y=>y.key===w.key);if(!e)continue;const p=e.patch(cur,amt!=null&&items.length===1?amt:e.amt);if(!p)continue;
    const nx={...cur,...p},u=plaBack(cur,nx);cur=nx;Object.assign(patch,p);done[w.id]=now;log.push(plaEntry(w.r,{...e,...(amt!=null&&items.length===1?{t:e.t.replace(fm(e.amt,d.currency),fm(amt,d.currency))}:{})},now,{did:1,ok:1,u}))}
  return log.length?{...patch,...plaSet(cur,{done,log:plaKeep([...log.reverse(),...A.log])})}:null;
}
const plaDismiss=(d,items)=>{const A=plaOf(d),done={...A.done};for(const w of items)done[w.id]=Date.now();return plaSet(d,{done})};
const plaSkip=(d,r,e,on)=>{const done={...plaOf(d).done},k=r.id+"|"+e.key;if(on)done[k]=Date.now();else delete done[k];return plaSet(d,{done})};
const plaCanUndo=(d,x)=>!!(x.u&&x.u.length&&plnLogCan(d,{items:x.u}));
function plaUndo(d,x){const p=plaCanUndo(d,x)&&plnLogUndo(d,{items:x.u});if(!p)return null;const cur={...d,...p};
  return{...p,...plaSet(cur,{log:plaOf(cur).log.map(y=>y.id===x.id?{...y,u:null,undone:1}:y)})}}
const plaRulePatch=(d,id,p)=>plaSet(d,{rules:plaOf(d).rules.map(r=>r.id===id?{...r,...p}:r)});
// Switching on starts from today, so it never fills in old months.
const plaToggle=(d,r,on)=>plaRulePatch(d,r.id,on?{on:true,until:0,since:plnDay0(Date.now())}:{on:false});
const plaAdd=(d,L)=>plaSet(d,{rules:[...plaOf(d).rules,...L]});
const plaDrop=(d,id)=>{const A=plaOf(d);return plaSet(d,{rules:A.rules.filter(r=>r.id!==id),done:Object.fromEntries(Object.entries(A.done).filter(([k])=>!k.startsWith(id+"|")))})};
