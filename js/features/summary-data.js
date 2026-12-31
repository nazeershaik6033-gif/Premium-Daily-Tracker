// === SUMMARY DATA (numbers for the Summary tab) ===
// Every figure comes from helpers other screens already use: safeTodayOf (Home), healthMetrics (Tips),
// cc/cbSummary (cards), bdue (bills), wtStats/LnSummary (wealth, loans), nwPrefill (net worth) and so on.
// Layout lives in data.summary: {order,off,cards,cardsOff,tilesOff,snooze,gone}.

const SUM_SECTIONS=[["pulse","Today's pulse"],["actions","Quick actions"],["deck","Deck cards"],["attention","Needs attention"],["quick","Quick look"],["next","Next 14 days"],["compare","This period vs last"],["forecast","Month-end forecast"],["insights","Insights"],["wins","Recent wins"]];
const SUM_CARDS=[["spending","Spending"],["income","Income & salary"],["bills","Bills & recurring"],["cards","Cards"],["goals","Goals & savings"],["wealth","Wealth"],["loans","Loans"],["lending",
  "Lending diary"],["groceries","Groceries & prices"],["threads","Threads & trips"],["health","Budget & health"]];
const SUM_TILES=[["owed","Owed to you"],["cashback","Cashback"],["streak","Streak"],["subs","Subscriptions"],["efund","Emergency fund"],["nwchg","Net worth"],["nospend","No-spend days"]];
const SUM_PERIODS=[["day","Today"],["week","Week"],["month","Month"],["quarter","Quarter"],["year","Year"]];
const SUM_PREV={day:"yesterday",week:"last week",month:"last month",quarter:"last quarter",year:"last year"};
const SUM_THIS={day:"today",week:"this week",month:"this month",quarter:"this quarter",year:"this year"};

// Saved layout merged with defaults, so sections and cards added later still show up.
function sumLayout(data){
  const s=data.summary||{};
  const fill=(saved,all)=>{const ids=all.map(x=>x[0]);return[...(saved||[]).filter(id=>ids.includes(id)),...ids.filter(id=>!(saved||[]).includes(id))]};
  return{order:fill(s.order,SUM_SECTIONS),off:s.off||[],cards:fill(s.cards,SUM_CARDS),cardsOff:s.cardsOff||[],tilesOff:s.tilesOff||[],snooze:s.snooze||{},gone:s.gone||{}};
}
// Start and end of a period; back=1 gives the one before it.
function sumRange(data,k,back=0){
  const msd=data.monthStartDay||1,n=new Date(),y=n.getFullYear(),m=n.getMonth();
  if(k==="day")return{s:new Date(y,m,n.getDate()-back).getTime(),e:new Date(y,m,n.getDate()-back+1).getTime()};
  if(k==="week"){const s=new Date(ws(n));s.setDate(s.getDate()-7*back);const e=new Date(s);e.setDate(e.getDate()+7);return{s:s.getTime(),e:e.getTime()}}
  if(k==="quarter"){const sm=Math.floor(m/3)*3-3*back;return{s:mss(y,sm,msd),e:mss(y,sm+3,msd)}}
  if(k==="year")return{s:mss(y-back,0,msd),e:mss(y-back+1,0,msd)};
  const s=new Date(ps(n,msd));s.setMonth(s.getMonth()-back);const e=new Date(s);e.setMonth(e.getMonth()+1);return{s:s.getTime(),e:e.getTime()};
}
function sumPerLabel(k,r){
  const d=new Date(r.s);
  if(k==="day")return"Today";if(k==="week")return"This week";
  if(k==="quarter")return`Q${Math.floor(d.getMonth()/3)+1} ${d.getFullYear()}`;if(k==="year")return String(d.getFullYear());
  return d.toLocaleDateString("en-US",{month:"long"});
}
// Compact money for tiles: ₹19k, ₹2.4L.
const sumK=(v,cu)=>fs(v,cu).replace(/\.0(?=[kLC]|r)/,"");
const sumDays=ts=>Math.ceil((ts-Date.now())/864e5);
const sumWhen=ts=>{const d=sumDays(ts);return d<=0?"today":d===1?"tomorrow":`in ${d} days`};
function sumSpend(exps,s,e){
  let spent=0,income=0,needs=0,n=0;const byCat={},inBy={};
  for(const x of exps){if(x.date<s||x.date>=e)continue;
    if(x.type==="income"){income=_ad(income,x.amount);inBy[x.category]=(inBy[x.category]||0)+(+x.amount||0)}
    else if(x.type==="expense"){const v=netAmt(x);spent+=v;n++;byCat[x.category]=(byCat[x.category]||0)+v;try{if(nwOf(x)==="need")needs+=v}catch(er){}}}
  return{spent:_r2(spent),income,needs:_r2(needs),byCat,inBy,n};
}
const sumIsSalary=x=>x.type==="income"&&(x.category==="salary"||/salary/i.test((co(x.category)||{}).label||""));
function sumNextPay(exps){
  const last=(exps||[]).filter(sumIsSalary).sort((a,b)=>b.date-a.date)[0];if(!last)return null;
  const d=new Date(last.date);let g=0;while(d.getTime()<=Date.now()-864e5&&g<24){d.setMonth(d.getMonth()+1);g++}
  return{ts:d.getTime(),amount:last.amount};
}
// Money in and out over the next `days`: recurring, bills, planned, SIPs, card bills, EMIs, salary.
function sumUpcoming(data,days){
  const t0=new Date();t0.setHours(0,0,0,0);const s=t0.getTime(),e=s+days*864e5,ev=[];
  const add=(ts,amt,label,view)=>{if(ts>=s&&ts<e&&amt)ev.push({ts,amt:_r2(amt),label,view})};
  const exps=data.expenses||[];
  for(const r of (data.recurring||[]).filter(x=>!x.stopped)){let nx=r.nextDate,g=0;while(nx&&nx<e&&g<60){add(nx,-(recAmt(r,nx)||0),r.merchant||r.note||(co(r.category)||{}).label||"Recurring","recurring");nx=stepFreq(nx,r.frequency);g++}}
  for(const x of savPlanEvents(data,e))add(x.ts,x.amt,x.label,"savings");
  try{for(const b of bdue(data.bills||[],exps,days))add(b.nextDue,-(b.amount||0),b.name||"Bill","bills")}catch(er){}
  for(const u of data.upcomingExpenses||[])add(u.date,-(u.amount||0),u.title||u.name||u.note||"Planned","upcomingExp");
  for(const iv of data.investments||[]){const sp=iv.sip;if(!(sp&&sp.enabled&&sp.amount&&sp.day))continue;for(let k=0;k<2;k++){const dim=new Date(t0.getFullYear(),t0.getMonth()+k+1,
    0).getDate();add(new Date(t0.getFullYear(),t0.getMonth()+k,Math.min(sp.day,dim)).getTime(),-(+sp.amount||0),(iv.name||"SIP")+" SIP","investments")}}
  for(const cr of (data.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal)){try{const cy=cc(cr,exps);if(cy.outstanding>0)add(cy.dueDate,-cy.outstanding,(cr.name||"Card")+" bill","cards")}catch(er){}}
  for(const L of data.loanTracker||[]){if(L.direction==="lent")continue;try{const st=loanState(L);if(st.next)add(lnDay(st.next.due),-(st.next.emi||0),(L.lender||"Loan")+" EMI","loanTracker")}catch(er){}}
  const pay=sumNextPay(exps);if(pay)add(new Date(pay.ts).setHours(0,0,0,0),pay.amount,"Salary","stats");
  return ev.sort((a,b)=>a.ts-b.ts);
}
// Liquid money (bank, cash, savings pots) and how many months of spending it covers.
function sumEfund(data){
  const exps=data.expenses||[];
  const liquid=(data.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type)).reduce((s,a)=>s+Math.max(0,ab(a,exps,data.openingBalances)),0)+Math.max(0,savTotal(data.savingsPots,exps));
  const since=Date.now()-90*864e5,spend=exps.filter(e=>e.type==="expense"&&e.date>=since).reduce((s,e)=>s+netAmt(e),0)/3;
  return{liquid,months:spend>0?liquid/spend:null,goal:((data.financeProfile||{}).emergencyFundMonths)||6};
}
const sumTry=(f,d)=>{try{return f()}catch(er){return d}};

// Everything the Summary screen shows, worked out once per data change and period.
function sumBuild(data,per){
  const exps=data.expenses||[],cu=data.currency||"₹",r=sumRange(data,per),pr=sumRange(data,per,1);
  const now=sumSpend(exps,r.s,r.e),prev=sumSpend(exps,pr.s,pr.e);
  const mR=sumRange(data,"month"),safe=sumTry(()=>safeTodayOf(data,mR.s,mR.e),null);
  // Spent so far this month against the same number of days last month.
  const lm=sumRange(data,"month",1),el=Date.now()-mR.s;
  const mNow=sumSpend(exps,mR.s,mR.e).spent,mThen=sumSpend(exps,lm.s,Math.min(lm.e,lm.s+el)).spent;
  const credit=(data.cards||[]).filter(x=>x.type==="credit");
  const cyc=credit.map(cr=>({cr,cy:sumTry(()=>cc(cr,exps),null)})).filter(x=>x.cy);
  const cb=_r2((data.cards||[]).reduce((s,cr)=>s+sumTry(()=>cbSummary(cr,exps,r.s,r.e).total,0),0));
  const wt=sumTry(()=>wtStats(data),null),ln=sumTry(()=>LnSummary(data),null);
  const nwp=sumTry(()=>nwPrefill(data),{assets:[],liabilities:[]});
  const ledger=(data.ledger||[]).map(p=>({p,bal:_r2((p.entries||[]).reduce((s,e)=>s+((e.kind==="gave"||e.kind==="repaid")?(+e.amount||0):-(+e.amount||0)),0))}));
  const hm=sumTry(()=>healthMetrics(data),null),caps=sumTry(()=>catCapUsage(data),[]);
  const streak=calcStreaks(exps),up=sumUpcoming(data,30);
  return{cu,per,r,pr,now,prev,safe,mNow,mThen,cyc,cb,wt,ln,nwp,ledger,hm,caps,streak,up,label:sumPerLabel(per,r),prevLabel:SUM_PREV[per],thisLabel:SUM_THIS[per]};
}

// Six bars for the back of a card: the value in this period and the five before it.
function sumBars(data,per,f){
  const out=[];for(let b=5;b>=0;b--){const r=sumRange(data,per,b),d=new Date(r.s);
    const l=per==="day"?d.toLocaleDateString("en-US",{weekday:"narrow"}):per==="week"?String(d.getDate()):per==="year"?String(d.getFullYear()).slice(2):per==="quarter"?"Q"+(Math.floor(d.getMonth()/3)+1):d.toLocaleDateString("en-US",{month:"narrow"});
    out.push({l,v:f(sumSpend(data.expenses||[],r.s,r.e))})}
  return out;
}
const SUM_HSHORT={"Savings Rate":"Savings","Essentials Ratio":"Needs","Discretionary":"Wants","Subscription Drag":"Subscriptions","Debt-to-Income":"Debt"};
const sumCatLabel=id=>(co(id)||{}).label||id||"Other";
const sumTop=(by,n)=>Object.entries(by).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1]).slice(0,n);

// One deck card per area. Each returns {label,value,sub,pct,tiles,back,view} or null when the area is empty.
function sumCard(id,data,S){
  const cu=S.cu,K=v=>sumK(v,cu),exps=data.expenses||[];
  if(id==="spending"){const n=S.now,pct=n.income>0?n.spent/n.income*100:null;
    const tiles=sumTop(n.byCat,2).map(([k,v])=>[sumCatLabel(k),K(v)]);
    if(n.spent>0)tiles.push(["Needs",Math.round(n.needs/n.spent*100)+"%"]);
    return{label:"Spending · "+S.label,value:n.spent,sub:n.income>0?`of ${fm(n.income,cu)} income · ${Math.round(pct)}%`:`${n.n} expense${n.n===1?"":"s"}`,pct,tiles,bars:sumBars(data,S.per,x=>x.spent),view:"stats"}}
  if(id==="income"){const n=S.now,pay=sumNextPay(exps);if(!n.income&&!pay)return null;
    return{label:"Income · "+S.label,value:n.income,sub:pay?`Next pay ${sumWhen(pay.ts)}`:"Money in this period",tiles:sumTop(n.inBy,3).map(([k,v])=>[sumCatLabel(k),K(v)]),bars:sumBars(data,S.per,x=>x.income),view:"stats"}}
  if(id==="bills"){const list=S.up.filter(x=>x.amt<0&&["bills","recurring","upcomingExp"].includes(x.view));if(!list.length&&!(data.bills||[]).length&&!(data.recurring||[]).length)return null;
    const tot=list.reduce((s,x)=>s-x.amt,0);
    return{label:"Bills & recurring",value:tot,sub:`${list.length} due in 30 days`,tiles:list.slice(0,3).map(x=>[x.label,K(-x.amt)]),rows:list.slice(0,6).map(x=>[x.label,fm(-x.amt,cu),sumWhen(x.ts)]),view:(data.bills||[]).length?"bills":"recurring"}}
  if(id==="cards"){if(!S.cyc.length)return null;const due=S.cyc.reduce((s,x)=>s+x.cy.outstanding,0),lim=S.cyc.reduce((s,x)=>s+(+x.cr.limit||0),0),used=S.cyc.reduce((s,x)=>s+x.cy.outstanding+x.cy.currentSpend,0);
    const pct=lim>0?used/lim*100:null;
    return{label:"Cards",value:due,valueSuffix:due>0?" due":"",sub:(due>0?"":"All bills paid · ")+(pct!=null?`${Math.round(pct)}% of limit used`:`${S.cyc.length} cards`)+(S.cb>0?` · ${K(S.cb)} cashback`:""),pct,
      tiles:S.cyc.filter(x=>x.cy.outstanding>0).slice(0,3).map(x=>[x.cr.name||"Card",K(x.cy.outstanding)]),rows:S.cyc.map(x=>[x.cr.name||"Card",fm(x.cy.outstanding,cu),x.cy.outstanding>0?(x.cy.overdue?"overdue":"due "+sumWhen(x.cy.dueDate)):"paid"]),view:"cards"}}
  if(id==="goals"){const g=(data.goals||[]).filter(x=>(+x.target||0)>0),pots=data.savingsPots||[];if(!g.length&&!pots.length)return null;
    const saved=savTotal(pots,exps),pcts=g.map(x=>Math.min(100,(x.currentBalance||0)/x.target*100)),avg=pcts.length?pcts.reduce((a,b)=>a+b,0)/pcts.length:null;
    return{label:"Goals & savings",value:saved+g.reduce((s,x)=>s+(x.currentBalance||0),0),valueSuffix:" saved",sub:[g.length&&`${g.length} goal${g.length===1?"":"s"} · ${Math.round(avg)}% avg`,pots.length&&`${pots.length} pot${pots.length===1?"":"s"}`].filter(Boolean).join(" · "),pct:avg,
      tiles:g.slice(0,3).map((x,i)=>[x.name||"Goal",Math.round(pcts[i])+"%"]),rows:[...g.map((x,i)=>[(x.emoji?x.emoji+" ":"")+(x.name||"Goal"),fm(x.currentBalance||0,cu),
        Math.round(pcts[i])+"% of "+K(x.target)]),...pots.map(p=>[(p.emoji?p.emoji+" ":"")+(p.name||"Pot"),fm(savPotBal(p,exps),cu),"pot"])],view:pots.length?"savings":"goals"}}
  if(id==="wealth"){const W=S.wt,a=nwSum(S.nwp.assets)+(W?W.assets:0),l=nwSum(S.nwp.liabilities)+(W?W.liab:0);if(!a&&!l)return null;
    const inv=(data.investments||[]).reduce((s,iv)=>s+invCurrent(iv),0),acc=S.nwp.assets.filter(x=>x.source==="account").reduce((s,x)=>s+x.amount,0);
    const tiles=[["Accounts",K(acc)],inv>0&&["Investments",K(inv)],W&&W.zVal>0&&["Zerodha",K(W.zVal)],W&&W.rVal>0&&["Reinvested",K(W.rVal)]].filter(Boolean).slice(0,3);
    return{label:"Net worth",value:a-l,sub:`${K(a)} owned · ${K(l)} owed`,tiles,rows:[...S.nwp.assets.slice(0,4).map(x=>[x.label,fm(x.amount,cu),"asset"]),W&&W.zVal>0&&["Zerodha",fm(W.zVal,cu),
      "asset"],...S.nwp.liabilities.slice(0,3).map(x=>[x.label,fm(-x.amount,cu),"owed"]),W&&W.liab>0&&["Loans",fm(-W.liab,cu),"owed"]].filter(Boolean),view:"wealthTracker"}}
  if(id==="loans"){const W=S.wt;if(!W||!W.loans.length)return null;
    const free=W.debtFree?new Date(W.debtFree).toLocaleDateString("en-US",{month:"short",year:"numeric"}):null;
    return{label:"Loans",value:W.liab,valueSuffix:" left",sub:(free?`Debt-free ${free}`:`${W.loans.length} loan${W.loans.length===1?"":"s"}`)+(W.overdue?` · ${W.overdue} overdue`:""),pct:W.paid+W.liab>0?W.paid/(W.paid+W.liab)*100:null,
      tiles:[["EMIs a month",K(W.emiMo)],["Avg rate",(Math.round(W.wRate*10)/10)+"%"],W.emiInc!=null&&["Of income",Math.round(W.emiInc)+"%"]].filter(Boolean),rows:W.loans.map(x=>[x.name,fm(x.out,cu),x.emi?K(x.emi)+" a month":""]),view:"loanTracker"}}
  if(id==="lending"){const L=S.ledger.filter(x=>Math.abs(x.bal)>0.004);if(!L.length)return null;
    const owed=L.filter(x=>x.bal>0).reduce((s,x)=>s+x.bal,0),owe=L.filter(x=>x.bal<0).reduce((s,x)=>s-x.bal,0);
    return{label:"Lending diary",value:owed,valueSuffix:" owed to you",sub:`${L.length} ${L.length===1?"person":"people"}`+(owe>0?` · you owe ${K(owe)}`:""),
      tiles:L.slice(0,3).map(x=>[x.p.name||"Someone",(x.bal<0?"−":"")+K(Math.abs(x.bal))]),rows:L.map(x=>[x.p.name||"Someone",fm(Math.abs(x.bal),cu),x.bal>0?"owes you":"you owe"]),view:"diary"}}
  if(id==="groceries"){const g=exps.filter(x=>x.type==="expense"&&x.date>=S.r.s&&x.date<S.r.e&&(x.category==="groceries"||x.source==="grocery")).reduce((s,x)=>s+netAmt(x),0);
    const prods=sumTry(()=>pwProducts(data),[]),drops=sumTry(()=>pwDropsOn(data,pwTodayKey()).length,0);if(!g&&!prods.length)return null;
    return{label:"Groceries · "+S.label,value:g,sub:prods.length?`${drops} price drop${drops===1?"":"s"} today · ${prods.length} watched`:"Grocery spending",tiles:[],view:"groceries"}}
  if(id==="threads"){const th=(data.threads||[]).filter(x=>!x.archived);if(!th.length)return null;
    const idx=thrIndex(exps),rows=th.map(x=>sumTry(()=>thrRow(x,idx.get(x.id)||[],S.r.s),null)).filter(Boolean).sort((a,b)=>(b.lastTs||0)-(a.lastTs||0));
    const top=rows.find(x=>x.amt>0),nOpen=`${th.length} open thread${th.length===1?"":"s"}`;
    return{label:"Threads & trips",...(top?{value:top.amt,valuePre:(top.th.name||"Thread")+" · ",sub:nOpen}:{text:nOpen,sub:"Nothing logged to them yet"}),tiles:rows.filter(x=>x!==top).slice(0,
      3).map(x=>[x.th.name||"Thread",K(x.amt)]),rows:rows.slice(0,6).map(x=>[(x.th.emoji?x.th.emoji+" ":"")+(x.th.name||"Thread"),fm(x.amt,cu),x.over?"over budget":""]),view:"threads"}}
  if(id==="health"){const h=S.hm;if(!h)return null;const over=S.caps.filter(x=>x.spent>x.limit).length;
    const ok503020=h.essRatio<=50&&h.discRatio<=30;
    return{label:"Budget & health",text:`Score ${h.score}/${h.metrics.length}`,sub:[S.caps.length?(over?`${over} cap${over===1?"":"s"} over`:"All caps on track"):null,ok503020?"50/30/20 ok":"50/30/20 off"].filter(Boolean).join(" · "),pct:h.metrics.length?h.score/h.metrics.length*100:null,
      tiles:h.metrics.slice(0,3).map(m=>[SUM_HSHORT[m.label]||m.label,m.current]),rows:h.metrics.map(m=>[m.label,m.current,m.good?"good":m.desc]),view:"tips"}}
  return null;
}

// Quick-look tiles.
function sumTiles(data,S){
  const cu=S.cu,K=v=>sumK(v,cu),out=[];
  const owed=S.ledger.filter(x=>x.bal>0).reduce((s,x)=>s+x.bal,0);
  out.push({id:"owed",label:"Owed to you",value:K(owed),sub:(n=>owed>0?`${n} ${n===1?"person":"people"}`:"all settled")(S.ledger.filter(x=>x.bal>0).length),view:"diary"});
  if((data.cards||[]).length)out.push({id:"cashback",label:"Cashback",value:K(S.cb),sub:S.thisLabel,view:"cashback"});
  out.push({id:"streak",label:"Streak",value:`${S.streak.current} day${S.streak.current===1?"":"s"}`,sub:`best ${S.streak.longest}`,view:"wrapped"});
  const rec=(data.recurring||[]).filter(r=>!r.stopped);if(rec.length){const mo=rec.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);out.push({id:"subs",label:"Subscriptions",value:K(mo),sub:`a month · ${rec.length}`,view:"subAudit"})}
  const ef=sumEfund(data);if(ef.months!=null)out.push({id:"efund",label:"Emergency fund",value:(Math.round(ef.months*10)/10)+" mo",sub:`goal ${ef.goal}`,view:"savings",tone:ef.months>=ef.goal?"mt":ef.months>=ef.goal/2?"gd":"co"});
  const sn=nwSorted(data.netWorthSnapshots||[]);if(sn.length>=2){const a=nwTotal(sn[0]),b=nwTotal(sn[1]),ch=b?((a-b)/Math.abs(b))*100:0;out.push({id:"nwchg",label:"Net worth",
    value:(ch>=0?"+":"−")+Math.abs(Math.round(ch*10)/10)+"%",sub:"since "+nwQShort(sn[1].qKey),view:"netWorth",tone:ch>=0?"mt":"co"})}
  out.push({id:"nospend",label:"No-spend days",value:String(S.streak.noSpendThisMonth),sub:"this month",view:"calendar"});
  return out;
}

// Needs attention: what to act on now, most urgent first. Each item has a stable key for snooze/dismiss.
function sumAttention(data,S){
  const cu=S.cu,exps=data.expenses||[],out=[],today=pwTodayKey(),mk=new Date().toISOString().slice(0,7);
  const add=x=>out.push(x);
  for(const{cr,cy}of S.cyc){if(cy.outstanding>0&&(cy.overdue||cy.daysUntilDue<=10))add({key:`card:${cr.id}:${cy.dueDate}`,ic:"💳",tone:cy.overdue||cy.daysUntilDue<=3?"co":"gd",
    prio:cy.overdue?0:cy.daysUntilDue,title:`${cr.name||"Card"} bill ${cy.overdue?"overdue":"due"}`,
    sub:`${fm(cy.outstanding,cu)} · ${cy.overdue?"was due":"due"} ${new Date(cy.dueDate).toLocaleDateString("en-US",{month:"short",day:"numeric"})}`,act:{label:"Pay",kind:"card",arg:cr.id}})}
  for(const b of sumTry(()=>bdue(data.bills||[],exps,7),[]))add({key:`bill:${b.id}:${b.nextDue}`,ic:"🧾",tone:b.daysLeft<=2?"co":"ac",prio:b.daysLeft+1,title:`${b.name||"Bill"} due`,sub:`${fm(b.amount||0,cu)} · ${sumWhen(b.nextDue)}`,act:{label:"Mark paid",kind:"paid",arg:b}});
  for(const L of (S.ln?S.ln.owe:[])){if(L.st.overdue.length)add({key:`emi:${L.L.id}:${L.st.overdue[0].due}`,ic:"🏦",tone:"co",prio:0,title:`${L.L.lender||"Loan"} EMI overdue`,
    sub:`${L.st.overdue.length} instalment${L.st.overdue.length===1?"":"s"} · ${fm(L.st.overdue.reduce((s,x)=>s+(x.emi||0),0),cu)}`,act:{label:"Open",kind:"view",arg:"loanTracker"}})}
  for(const x of S.caps){if(x.spent>x.limit)add({key:`cap:${x.id}:${currentPeriod(data).st}`,ic:"🛒",tone:"gd",prio:4,title:`${sumCatLabel(x.id)} over cap`,sub:`${fm(x.spent,cu)} of ${fm(x.limit,cu)}`,act:{label:"Review",kind:"view",arg:"categoryBudgets"}})}
  const pst0=currentPeriod(data).st;
  for(const a of sumTry(()=>computeThresholdAlerts(data),[]).slice(0,3)){const items=exps.filter(e=>e.type==="expense"&&e.date>=pst0&&(a.rule.targetType==="overall"||e[{card:"cardId",account:"accountId",category:"category"}[a.rule.targetType]]===a.rule.targetId));
    add({key:`thr:${a.rule.id}:${pst0}`,ic:"⚠️",tone:"gd",prio:5,title:`${a.label} past your limit`,sub:`${fm(a.spent,cu)} · ${fm(a.over,cu)} over`,act:{label:"Review",kind:"flt",arg:{title:a.label,items}}})}
  // Possible duplicates: same day, same amount, similar merchant, in the last 14 days.
  const since=Date.now()-14*864e5,bk={};let dn=0;
  for(const e of exps){if(e.type!=="expense"||e.date<since||!(e.amount>0)||String(e.id).startsWith("rec_"))continue;const k=tsToYMD(e.date)+"|"+e.amount;(bk[k]=bk[k]||[]).push(e)}
  for(const k in bk){const L=bk[k];for(let i=0;i<L.length&&dn<3;i++)for(let j=i+1;j<L.length&&dn<3;j++){const a=L[i],b=L[j];if(a.transferId&&a.transferId===b.transferId)continue;if(!sumTry(()=>merchantsSimilar(a.merchant||a.payee||"",b.merchant||b.payee||""),false))continue;dn++;
    add({key:`dup:${a.id}:${b.id}`,ic:"⧉",tone:"sk",prio:6,title:"Possible duplicate",
      sub:`${a.merchant||a.payee||sumCatLabel(a.category)} ${fm(a.amount,cu)} · twice on ${new Date(a.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})}`,act:{label:"Review",kind:"flt",
      arg:{title:"Possible duplicate",items:[a,b]}}})}}
  const unc=exps.filter(e=>e.type==="expense"&&e.date>=S.r.s&&e.date<S.r.e&&(!e.category||e.category==="other"));
  if(unc.length>=3)add({key:`uncat:${S.r.s}:${unc.length}`,ic:"🏷️",tone:"sk",prio:8,title:`${unc.length} entries in Other`,sub:"Give them a category for better stats",act:{label:"Review",kind:"flt",arg:{title:"Entries in Other",items:unc}}});
  const rb=exps.filter(e=>e.reimbursable&&!e.reimbursedBy);
  if(rb.length)add({key:`reimb:${rb.length}:${rb[0].id}`,ic:"↩️",tone:"ac",prio:7,title:`${rb.length} reimbursement${rb.length===1?"":"s"} pending`,sub:fm(rb.reduce((s,e)=>s+(e.amount||0),0),cu)+" to get back",act:{label:"Review",kind:"flt",arg:{title:"Reimbursements pending",items:rb}}});
  for(const x of S.ledger){if(x.bal<=0.004)continue;const lastGave=(x.p.entries||[]).filter(e=>e.kind==="gave").reduce((m,e)=>Math.max(m,e.date||0),0);const d=lastGave?Math.floor((Date.now()-lastGave)/864e5):0;
    if(d>=14)add({key:`owed:${x.p.id}:${x.bal}`,ic:"🤝",tone:"mt",prio:9,title:`${x.p.name||"Someone"} owes you ${fm(x.bal,cu)}`,sub:`Lent ${d} days ago`,act:{label:"Remind",kind:"remind",arg:{name:x.p.name||"",amt:fm(x.bal,cu)}}})}
  for(const a of sumTry(()=>chMsAlerts(data,Date.now()),[]).slice(0,2))add({key:`ms:${a.card.id}:${a.m.id||a.m.name}`,ic:"🎯",tone:"gd",prio:10,title:`${a.card.name||"Card"}: ${a.m.name||"milestone"}`,
    sub:`${fm(Math.max(0,a.st.remaining||0),cu)} to go · ${a.st.daysLeft} days left`,act:{label:"Open",kind:"card",arg:a.card.id}});
  for(const p of data.savingsPots||[]){const d=sumTry(()=>savDue(p,exps,data.monthStartDay),null);if(d&&d.overdue)add({key:`pot:${p.id}:${mk}`,ic:"🐖",tone:"ac",prio:9,title:`Feed ${p.name||"savings pot"}`,sub:`${fm(d.amount,cu)} planned on ${d.label}`,act:{label:"Open",kind:"view",arg:"savings"}})}
  for(const iv of data.investments||[]){const d=fdDaysLeft(iv);if(d!=null&&d>=0&&d<=7)add({key:`fd:${iv.id}`,ic:"🏦",tone:"ac",prio:9,title:`${iv.name||"FD"} matures ${sumWhen(iv.maturityDate)}`,sub:fm(invCurrent(iv),cu),act:{label:"Open",kind:"view",arg:"investments"}})}
  const th=data.alertThreshold;if(th)for(const u of data.upcomingExpenses||[]){if(u.amount>=th&&u.date>=Date.now()&&u.date<=Date.now()+7*864e5)add({key:`big:${u.id||u.date}`,ic:"📅",tone:"gd",prio:3,
    title:`${u.name||u.note||"Big expense"} coming`,sub:`${fm(u.amount,cu)} · ${sumWhen(u.date)}`,act:{label:"Open",kind:"view",arg:"upcomingExp"}})}
  const W=S.wt,las=W&&W.loans.find(x=>x.kind==="las");if(las&&las.ltv!=null&&las.ltv>=(las.maxLtv||45)*0.9)add({key:`las:${today}`,ic:"🏛️",tone:"co",prio:1,title:"LAS margin is tight",
    sub:`Loan is ${Math.round(las.ltv)}% of pledged value (limit ${las.maxLtv}%)`,act:{label:"Open",kind:"view",arg:"las"}});
  const drops=sumTry(()=>pwDropsOn(data,today),[]);if(drops.length)add({key:`drop:${today}`,ic:"📉",tone:"mt",prio:11,title:`${drops.length} price drop${drops.length===1?"":"s"} today`,sub:"On items you watch",act:{label:"View",kind:"view",arg:"groceries"}});
  if(exps.length>=20&&Date.now()-(data.lastBackupAt||0)>30*864e5)add({key:`backup:${mk}`,ic:"💾",tone:"sk",prio:12,title:data.lastBackupAt?"Backup is over a month old":"No backup yet",sub:`${exps.length} entries not backed up`,act:{label:"Back up",kind:"view",arg:"backup"}});
  return out.sort((a,b)=>a.prio-b.prio);
}

// Category changes against the period before, biggest moves first.
function sumCompare(S){
  const ids=new Set([...Object.keys(S.now.byCat),...Object.keys(S.prev.byCat)]);
  return[...ids].map(id=>{const a=S.now.byCat[id]||0,b=S.prev.byCat[id]||0;return{id,label:sumCatLabel(id),now:a,prev:b,ch:b>0?(a-b)/b*100:null}}).filter(x=>x.now>0||x.prev>0).sort((x,y)=>Math.abs(y.now-y.prev)-Math.abs(x.now-x.prev)).slice(0,4);
}
// Month-end forecast from Home's safe-to-spend numbers, plus the daily spend line for the chart.
function sumForecast(data,S){
  const sf=S.safe;if(!sf||sf.variableSpent<=0)return null;
  const likely=sf.spentPerDay*sf.periodDays+sf.fixedForPeriod+sf.cardPayPerDay*sf.periodDays;
  const r=sumRange(data,"month"),days=Math.max(1,Math.round((r.e-r.s)/864e5)),pts=[];let run=0;
  const by={};for(const e of data.expenses||[]){if(e.type!=="expense"||e.date<r.s||e.date>=r.e)continue;const i=Math.floor((e.date-r.s)/864e5);by[i]=(by[i]||0)+netAmt(e)}
  const today=Math.min(days-1,Math.floor((Date.now()-r.s)/864e5));for(let i=0;i<=today;i++){run+=by[i]||0;pts.push(run)}
  return{likely:Math.max(likely,run),saved:sf.income>0?sf.income-Math.max(likely,run):null,pts,days,income:sf.income};
}
// Short local insights (no AI call), at most three.
function sumInsights(data,S){
  const cu=S.cu,out=[],exps=data.expenses||[],since=Date.now()-60*864e5;
  let we=0,wd=0;const weCat={};for(const e of exps){if(e.type!=="expense"||e.date<since)continue;const v=netAmt(e),dw=new Date(e.date).getDay();if(dw===0||dw===6){we+=v;weCat[e.category]=(weCat[e.category]||0)+v}else wd+=v}
  const r=wd>0?(we/2)/(wd/5):0;if(r>=1.5){const top=sumTop(weCat,1)[0];out.push(`Weekend spending is ${Math.round(r*10)/10}× weekdays.`+(top?` Most of it is ${sumCatLabel(top[0]).toLowerCase()}.`:""))}
  const n=new Date(),ms=sumTry(()=>buildMonthStats(data,n.getFullYear(),n.getMonth()),null);
  if(ms&&ms.anomalies.length){const a=ms.anomalies[0];out.push(`${a.cat} is ${Math.round((a.now/a.avg-1)*100)}% above your 3-month average.`)}
  if(ms&&ms.topMerch.length)out.push(`${ms.topMerch[0][0]} is your top merchant this month at ${fm(ms.topMerch[0][1],cu)}.`);
  if(S.now.income>0&&S.now.spent<S.now.income)out.push(`You've kept ${Math.round((1-S.now.spent/S.now.income)*100)}% of your income so far ${S.thisLabel}.`);
  return out.slice(0,3);
}
// Recent wins: streaks, goal progress, loans repaid, quiet days, badges.
function sumWins(data,S){
  const out=[],cu=S.cu;
  if(S.streak.current>=2)out.push({ic:"🔥",t:`${S.streak.current}-day streak`,view:"wrapped"});
  const g=(data.goals||[]).filter(x=>(+x.target||0)>0).map(x=>({x,p:Math.min(100,(x.currentBalance||0)/x.target*100)})).sort((a,b)=>b.p-a.p)[0];
  if(g&&g.p>=10)out.push({ic:"🎯",t:`${g.x.name||"Goal"} ${Math.round(g.p)}%`,view:"goals"});
  if(S.wt&&S.wt.paid>0)out.push({ic:"📉",t:`Loans −${sumK(S.wt.paid,cu)} repaid`,view:"loanTracker"});
  if(S.streak.noSpendThisMonth>=3)out.push({ic:"🧊",t:`${S.streak.noSpendThisMonth} no-spend days`,view:"calendar"});
  const bd=sumTry(()=>calcBadges(data),[]),got=bd.filter(b=>b.earned).length;if(got)out.push({ic:"🏅",t:`${got} of ${bd.length} badges`,view:"wrapped"});
  if(S.caps.length&&!S.caps.some(x=>x.spent>x.limit))out.push({ic:"✅",t:"All budgets on track",view:"categoryBudgets"});
  return out.slice(0,6);
}
