// === LOAN TRACKER ===
// data.loanTracker = [{id,kind,lender,purpose,desc,principal,rate,tenure,sanction,emiStart,emi,emiManual,
//   direction:"borrowed"|"lent" (friends only),remindDays,loanNo,charges,payments:[{n,date,amount,auto,expenseId}],
//   prepayments:[{id,date,amount,mode,charge,expenseId}],odTxns:[{id,date,amount,kind:"draw"|"repay",note}],docs:[],closedAt,foreclosure,
//   fee,feeGst,insurance,lockIn,forePct,partPct,partCap (true cost and lender rules, see below), quick (added with "Already paying")}]
const LOAN_KINDS={
  home:{l:"Home Loan",e:"🏠",g:"Secured",s:"Housing loan from a bank"},
  vehicle:{l:"Vehicle Loan",e:"🚗",g:"Secured",s:"Car or bike loan"},
  personal:{l:"Personal Loan",e:"💸",g:"Unsecured",s:"Unsecured bank loan"},
  cc_emi:{l:"Credit Card EMI",e:"💳",g:"Unsecured",s:"Purchases converted to EMI"},
  od:{l:"Overdraft Loan (OD)",e:"🏧",g:"Unsecured",s:"Flexi / overdraft limit"},
  flexi:{l:"Outstanding-Balance Loan",e:"📉",g:"Unsecured",s:"No fixed EMI · interest on what you still owe"},
  friends:{l:"Friends / Family Loan",e:"🤝",g:"Informal",s:"Borrowed from or lent to people"}
};
const lnDay=ts=>{const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()};
const lnAddM=(ts,k)=>{const d=new Date(ts),day=d.getDate(),x=new Date(d.getFullYear(),d.getMonth()+k,1),dim=new Date(x.getFullYear(),x.getMonth()+1,0).getDate();x.setDate(Math.min(day,dim));return x.getTime()};
const lnR2=x=>Math.round((Number(x)||0)*100)/100;
const lnEmi=(P,n,rate)=>{const r=(rate||0)/1200;if(!(n>0))return lnR2(P);if(!r)return lnR2(P/n);const f=Math.pow(1+r,n);return lnR2(P*r*f/(f-1))};
// Floating rates: L.rate is the opening rate; L.rateChanges=[{id,date,rate,mode:"tenure"|"emi",note}] are resets
// that apply from their date onward. mode: "tenure" keeps the EMI (loan ends sooner/later), "emi" keeps the end date.
// Balance today of a loan from what you pay: n EMIs left at a yearly rate (rounded down to the paisa).
const lnQuickPV=(emi,n,rate)=>{const r=(rate||0)/1200,pv=r?emi*(1-Math.pow(1+r,-n))/r:emi*n;return Math.floor(pv*100)/100};
const lnRateList=L=>[...((L&&L.rateChanges)||[])].filter(x=>x&&x.date&&Number(x.rate)>=0).sort((a,b)=>a.date-b.date);
const lnRateAt=(L,ts)=>{let r=(L&&L.rate)||0;const d=lnDay(ts||Date.now());for(const x of lnRateList(L)){if(lnDay(x.date)<=d)r=Number(x.rate);else break}return r};
const lnCurRate=L=>lnRateAt(L,Date.now());
const lnFmtD=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});
const lnYMD=ts=>tsToYMD(ts);
const lnFromYMD=s=>{const m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,+m[3]).getTime():null};
// Month-by-month schedule. Part payments are applied on the first due date on/after their date, before that
// month's interest: mode "tenure" keeps the EMI (loan ends sooner), mode "emi" keeps the end date (EMI drops).
function loanSchedule(L){
  if(!L||L.kind==="od"||!(L.principal>0)||!L.emiStart)return[];
  let rate=L.rate||0;let bal=L.principal;const rows=[];
  let emi=L.emi>0?L.emi:lnEmi(L.principal,L.tenure,rate);
  // Part payments and rate resets share one timeline; a reset on the same day applies first.
  const rc=lnRateList(L),pre=[...(L.prepayments||[])];
  const ev=[...pre.map(p=>({k:"pre",date:p.date,p})),...rc.map(x=>({k:"rate",date:x.date,x}))].sort((a,b)=>a.date-b.date||(a.k===b.k?0:a.k==="rate"?-1:1));
  // Once the EMI and the interest no longer line up with the original tenure, the last row must not sweep the balance.
  const free=pre.length>0||rc.some(x=>x.mode!=="emi");let pi=0;
  for(let k=0;bal>0.005&&k<1200;k++){
    const due=lnAddM(L.emiStart,k);let prepaid=0;
    while(pi<ev.length&&lnDay(ev[pi].date)<=due){
      const e=ev[pi++];
      if(e.k==="rate"){rate=Number(e.x.rate);if(e.x.mode==="emi"&&bal>0.005)emi=lnEmi(bal,Math.max(1,L.tenure-k),rate);continue}
      const p=e.p,amt=Math.min(p.amount,bal);bal-=amt;prepaid+=amt;
      if(p.mode==="emi"&&bal>0.005)emi=lnEmi(bal,Math.max(1,L.tenure-k),rate);
    }
    if(bal<=0.005)break;
    const interest=lnR2(bal*rate/1200);
    // A higher rate can push the interest past a fixed EMI; re-base the EMI so the loan still amortises.
    if(!(emi>interest+0.005))emi=lnEmi(bal,Math.max(1,L.tenure-k),rate);
    let pay=Math.min(emi,lnR2(bal+interest));let principal=lnR2(pay-interest);
    if(principal<=0){principal=0.01;pay=lnR2(interest+0.01)}
    if(pay>=lnR2(bal+interest)-0.005||(!L.emiManual&&k>=L.tenure-1&&!free)){pay=lnR2(bal+interest);principal=lnR2(bal)}
    bal=lnR2(bal-principal);
    rows.push({n:k+1,due,emi:pay,interest,principal,balance:Math.max(0,bal),prepaid,rate});
  }
  return rows;
}
// Outstanding-balance loan: no EMI schedule. Simple interest accrues on the principal still owed (time-weighted
// within each monthly cycle) and is charged once a month — never compounded. A repayment clears charged interest
// first, then principal; a drawdown adds principal. `settle` pays the interest accrued so far in the open cycle too.
function loanFlexi(L,now){
  const end=L.closedAt?Math.min(lnDay(now||Date.now()),lnDay(L.closedAt)):lnDay(now||Date.now());
  const start=lnDay(L.sanction||end);let r=(L.rate||0)/1200;
  // Rate resets are events on the same timeline: interest accrues at the rate in force on each day.
  const rk={draw:0,rate:1,repay:2};
  const ev=[{id:"init",date:start,kind:"draw",amount:L.principal||0},...(L.fxTxns||[]).map(x=>({...x,date:Math.max(start,lnDay(x.date))})),...lnRateList(L).map(x=>({id:x.id,kind:"rate",rate:Number(x.rate),date:Math.max(start,lnDay(x.date))}))]
    .sort((a,b)=>a.date-b.date||(rk[a.kind]||0)-(rk[b.kind]||0));
  let P=0,U=0,charged=0,paidAmt=0,borrowed=0,accruing=0,nextCharge=null,pi=0;const cycles=[],ipay=[];
  for(let k=0;k<1200;k++){
    const cs=lnAddM(start,k),ce=lnAddM(start,k+1);if(cs>end)break;
    const len=Math.max(1,Math.round((ce-cs)/864e5));
    let accr=0,done=0,cur=cs;const row={n:k+1,from:cs,to:ce,open:P,draw:0,paid:0,toInt:0};
    const seg=to=>{accr+=P*r*Math.max(0,(to-cur)/864e5)/len;cur=Math.max(cur,to)};
    const charge=()=>{const add=lnR2(accr-done);U=lnR2(U+add);charged=lnR2(charged+add);done=lnR2(done+add)};
    while(pi<ev.length&&ev[pi].date<ce&&ev[pi].date<=end){
      const e=ev[pi++];seg(e.date);
      if(e.kind==="rate"){r=e.rate/1200;continue}
      if(e.kind==="draw"){P=lnR2(P+e.amount);borrowed=lnR2(borrowed+e.amount);if(e.id==="init")row.open=P;else row.draw=lnR2(row.draw+e.amount)}
      else{
        if(e.settle)charge();
        // `split` payments carry the interest/principal split chosen by hand; others clear interest first.
        let ti,tp;
        if(e.split){ti=Math.min(lnR2(e.toInt||0),U);tp=Math.min(lnR2(e.toPrin||0),P)}
        else{const a=Math.min(e.amount,lnR2(P+U));ti=Math.min(a,U);tp=Math.min(lnR2(a-ti),P)}
        U=lnR2(U-ti);P=lnR2(P-tp);
        paidAmt=lnR2(paidAmt+ti+tp);row.paid=lnR2(row.paid+ti+tp);row.toInt=lnR2(row.toInt+ti);if(ti>0)ipay.push({date:e.date,amt:ti,target:e.forCycle});
      }
    }
    if(ce<=end){seg(ce);charge();row.interest=lnR2(accr);row.close=P;cycles.push(row)}
    else{seg(end);accruing=Math.max(0,lnR2(accr-done));row.interest=lnR2(accr);row.close=P;row.pending=true;cycles.push(row);nextCharge=ce;break}
  }
  const settled=!!L.closedAt;
  // Interest payments are matched to the month they were recorded for first, then to the oldest unpaid months.
  const byTo=new Map(cycles.map(cy=>[cy.to,cy]));
  cycles.forEach(cy=>{cy.ipaid=0;cy.lastPay=0});
  const rest=[];
  ipay.forEach(x=>{let amt=x.amt;const cy=x.target?byTo.get(x.target):null;
    if(cy&&!cy.pending){const give=Math.min(amt,Math.max(0,lnR2(cy.interest-cy.ipaid)));cy.ipaid=lnR2(cy.ipaid+give);if(give>0)cy.lastPay=Math.max(cy.lastPay,x.date);amt=lnR2(amt-give)}
    if(amt>0.005)rest.push({date:x.date,amt})});
  let qi=0,left=rest.length?rest[0].amt:0;
  const take=need=>{let got=0,last=0;while(need-got>0.005&&qi<rest.length){const x=Math.min(left,need-got);got+=x;left-=x;last=rest[qi].date;if(left<=0.005){qi++;left=qi<rest.length?rest[qi].amt:0}}return{got:lnR2(got),last}};
  cycles.forEach(cy=>{
    if(cy.pending){cy.st=settled?"ontime":"upcoming";cy.ipaid=settled?cy.interest:0;return}
    if(cy.interest<=0.005){cy.st="none";cy.ipaid=0;return}
    const need=Math.max(0,lnR2(cy.interest-cy.ipaid));let last=cy.lastPay;
    if(need>0.005){const r=take(need);cy.ipaid=lnR2(cy.ipaid+r.got);if(r.got>0)last=Math.max(last,r.last)}
    cy.st=cy.ipaid>=cy.interest-0.005?(last<=cy.to?"ontime":"delayed"):cy.ipaid>0.005?"partial":(end>cy.to?"overdue":"upcoming");
  });
  return{P:settled?0:P,U:settled?0:U,accruing:settled?0:accruing,totalDue:settled?0:lnR2(P+U+accruing),charged,interestTotal:lnR2(charged+accruing),paidAmt,borrowed,cycles,nextCharge,monthlyInt:lnR2(P*r)};
}
// Everything the UI needs about one loan at a point in time.
function loanState(L,now){
  const today=lnDay(now||Date.now());
  if(L.kind==="flexi"){
    const fx=loanFlexi(L,now),closed=!!L.closedAt;
    return{fx,flexi:true,rows:[],unpaid:[],outstanding:fx.totalDue,principalDue:fx.P,remaining:fx.totalDue,paidAmt:fx.paidAmt,next:null,overdue:[],closed,remainingN:0,monthlyInt:fx.monthlyInt,
      progress:fx.paidAmt+fx.totalDue>0?Math.min(100,fx.paidAmt/(fx.paidAmt+fx.totalDue)*100):0,totalPayable:lnR2(fx.paidAmt+fx.totalDue),interestTotal:fx.interestTotal,interestLeft:fx.U+fx.accruing,lastRow:null};
  }
  if(L.kind==="od"){
    const used=Math.max(0,L.principal||0);
    return{od:true,rows:[],unpaid:[],outstanding:used,remaining:used,paidAmt:0,next:null,overdue:[],closed:!!L.closedAt||used<=0.005,remainingN:0,monthlyInt:lnR2(used*lnRateAt(L,now)/1200),progress:0,totalPayable:used,interestTotal:0,interestLeft:0,lastRow:null};
  }
  const rows=loanSchedule(L),pays=new Map((L.payments||[]).map(p=>[p.n,p]));
  const unpaid=rows.filter(r=>!pays.has(r.n)),paidRows=rows.filter(r=>pays.has(r.n));
  const preAmt=(L.prepayments||[]).reduce((a,p)=>_ad(a,p.amount),0);
  const paidAmt=lnR2((L.payments||[]).reduce((a,p)=>_ad(a,p.amount),0)+preAmt);
  const outstanding=Math.max(0,lnR2(L.principal-paidRows.reduce((a,r)=>a+r.principal,0)-preAmt));
  const closed=!!L.closedAt||(!unpaid.length&&outstanding<=0.5);
  const remaining=closed?0:lnR2(unpaid.reduce((a,r)=>a+r.emi,0));
  const overdue=closed?[]:unpaid.filter(r=>lnDay(r.due)<today);
  const totalPayable=lnR2(paidAmt+remaining);
  return{rows,unpaid:closed?[]:unpaid,outstanding:closed?0:outstanding,remaining,paidAmt,next:closed?null:unpaid[0]||null,overdue,closed,remainingN:closed?0:unpaid.length,
    progress:totalPayable>0?Math.min(100,paidAmt/totalPayable*100):0,totalPayable,interestTotal:lnR2(rows.reduce((a,r)=>a+r.interest,0)),interestLeft:lnR2(unpaid.reduce((a,r)=>a+r.interest,0)),lastRow:rows[rows.length-1]||null};
}
// Installments whose due date has already passed when a loan is first created are treated as paid.
function loanAutoPay(L,now){
  const today=lnDay(now||Date.now());
  return loanSchedule(L).filter(r=>lnDay(r.due)<today).map(r=>({n:r.n,date:r.due,amount:r.emi,auto:true}));
}
function lnPayStatus(L,row,pay,now){
  const today=lnDay(now||Date.now());
  if(pay)return lnDay(pay.date)<=lnDay(row.due)?"ontime":"delayed";
  return lnDay(row.due)<today?"overdue":"upcoming";
}
const LN_ST={ontime:{c:()=>c.mt,l:"On time"},delayed:{c:()=>c.gd,l:"Delayed"},overdue:{c:()=>c.ro,l:"Overdue"},upcoming:{c:()=>c.tm,l:"Upcoming"}};
// Prepayment / foreclosure what-if: interest saved vs. the current plan.
function loanWhatIf(L,amount,mode){
  const base=loanState(L);if(base.closed||!(amount>0))return null;
  const amt=Math.min(amount,base.outstanding);
  const L2={...L,prepayments:[...(L.prepayments||[]),{id:"x",date:Date.now(),amount:amt,mode}]};
  const s2=loanState(L2);
  const lastBase=base.unpaid[base.unpaid.length-1],lastNew=s2.unpaid[s2.unpaid.length-1];
  return{amt,saved:lnR2(base.interestLeft-s2.interestLeft),newN:s2.remainingN,oldN:base.remainingN,newEmi:s2.next?s2.next.emi:0,oldEmi:base.next?base.next.emi:0,closeOld:lastBase?lastBase.due:null,closeNew:lastNew?lastNew.due:null,closed:s2.closed};
}
// Rate-reset what-if: what a new floating rate does to the EMI, the remaining EMIs and the interest still to pay.
function loanRateWhatIf(L,rate,dateTs,mode){
  const base=loanState(L);if(base.closed)return null;
  const L2={...L,rateChanges:[...(L.rateChanges||[]).filter(x=>lnDay(x.date)!==lnDay(dateTs)),{id:"x",date:dateTs,rate,mode}]};
  const s2=loanState(L2);
  if(L.kind==="flexi"||L.kind==="od"){
    const P=base.principalDue!=null?base.principalDue:base.outstanding;
    return{flat:true,oldInt:lnR2(P*lnCurRate(L)/1200),newInt:lnR2(P*rate/1200)};
  }
  const day=lnDay(dateTs),pick=st=>st.unpaid.find(r=>lnDay(r.due)>=day)||st.next||{emi:0};
  const lastB=base.unpaid[base.unpaid.length-1],lastN=s2.unpaid[s2.unpaid.length-1];
  return{flat:false,oldEmi:pick(base).emi,newEmi:pick(s2).emi,oldN:base.remainingN,newN:s2.remainingN,extra:lnR2(s2.interestLeft-base.interestLeft),closeOld:lastB?lastB.due:null,closeNew:lastN?lastN.due:null};
}
// --- True cost and lender rules ---
// Optional per-loan fields: fee (processing fee, before GST), feeGst (false = fee already includes GST),
// insurance, charges (other one-time costs), lockIn (months from sanction), forePct (foreclosure charge %),
// partPct (part-payment charge %), partCap (part payments allowed per financial year, % of the loan amount).
const LN_GST=0.18;
const lnFeeTotal=L=>lnR2((Number(L.fee)||0)*(L.feeGst===false?1:1+LN_GST));
const lnUpfront=L=>lnR2(lnFeeTotal(L)+(Number(L.insurance)||0)+(Number(L.charges)||0));
const lnHasRules=L=>[L.fee,L.insurance,L.lockIn,L.forePct,L.partPct,L.partCap].some(x=>Number(x)>0);
const lnLockEnd=L=>Number(L.lockIn)>0&&L.sanction?lnAddM(L.sanction,Number(L.lockIn)):null;
const lnLocked=(L,ts)=>{const e=lnLockEnd(L);return !!e&&lnDay(ts||Date.now())<lnDay(e)};
// Effective yearly rate of the original plan: the EMIs you agreed to against the money you really got
// (loan amount minus fees, GST, insurance and charges). With no costs it equals the quoted rate.
function lnEffRate(L){
  if(!L||L.kind==="od"||L.kind==="flexi"||!(L.principal>0)||!L.emiStart)return null;
  const rows=loanSchedule({...L,prepayments:[],rateChanges:[]}),net=L.principal-lnUpfront(L);
  if(!rows.length||!(net>0))return null;
  const pv=r=>rows.reduce((a,x,i)=>a+x.emi/Math.pow(1+r,i+1),0);
  if(pv(0)<=net)return 0;
  let lo=0,hi=0.5;
  for(let i=0;i<80;i++){const m=(lo+hi)/2;if(pv(m)>net)lo=m;else hi=m}
  return Math.round((lo+hi)/2*1200*100)/100;
}
// Interest over the loan's life plus every one-time cost.
function lnTrueCost(L){
  const st=loanState(L),int=L.kind==="flexi"?st.fx.interestTotal:st.interestTotal;
  return{interest:lnR2(int),fee:lnFeeTotal(L),insurance:Number(L.insurance)||0,other:Number(L.charges)||0,
    total:lnR2(int+lnUpfront(L)),eff:lnEffRate(L),rate:lnCurRate(L)};
}
// Foreclosure quote: principal, broken-period interest since the last EMI date, charge and GST on it.
function lnForeQuote(L,ts,pct){
  const st=loanState(L),d=lnDay(ts||Date.now());
  const last=[...st.rows].reverse().find(r=>lnDay(r.due)<=d),from=lnDay(last?last.due:(L.sanction||d));
  const days=Math.max(0,Math.round((d-from)/864e5));
  const interest=lnR2(st.outstanding*lnRateAt(L,d)/100*days/365);
  const p=pct!=null?pct:(Number(L.forePct)||0),charge=lnR2(st.outstanding*p/100),gst=lnR2(charge*LN_GST);
  return{outstanding:st.outstanding,interest,days,charge,gst,total:lnR2(st.outstanding+interest+charge+gst),locked:lnLocked(L,d),lockEnd:lnLockEnd(L)};
}
// Part payment against the lender's rules: lock-in, the yearly limit (Apr–Mar) and any charge.
function lnPartCheck(L,amount,ts){
  const d=new Date(lnDay(ts||Date.now())),fy0=new Date(d.getMonth()>=3?d.getFullYear():d.getFullYear()-1,3,1).getTime(),fy1=lnAddM(fy0,12);
  const used=lnR2((L.prepayments||[]).filter(p=>!p.foreclosure&&p.date>=fy0&&p.date<fy1).reduce((a,p)=>a+p.amount,0));
  const cap=Number(L.partCap)>0?lnR2(L.principal*L.partCap/100):null,left=cap==null?null:Math.max(0,lnR2(cap-used));
  return{locked:lnLocked(L,d.getTime()),lockEnd:lnLockEnd(L),cap,used,left,over:left!=null&&amount>left+0.005,
    charge:lnR2((amount||0)*(Number(L.partPct)||0)/100*(1+LN_GST))};
}
// Every loan still owed, in the shape Debt plan, Net worth and the payoff advisor use.
function lnDebts(data){
  const out=[];
  for(const L of data.loanTracker||[]){
    if(L.direction==="lent")continue;let st;try{st=loanState(L)}catch(e){continue}
    if(st.closed)continue;const K=LOAN_KINDS[L.kind]||{l:"Loan",e:"🏦"};
    const bal=L.kind==="flexi"?lnR2(st.fx.P+st.fx.U):st.outstanding;if(!(bal>0.5))continue;
    const plan=L.kind==="flexi"&&L.repayMode&&L.repayMode!=="int"?(Number(L.repayPrin)||0):0;
    const min=st.next?st.next.emi:lnR2((st.monthlyInt||0)+plan);
    out.push({id:"tl_"+L.id,loanId:L.id,e:K.e,name:(L.lender||K.l)+" · "+K.l.replace(" (OD)",""),balance:Math.round(bal),apr:lnCurRate(L),min:Math.max(1,Math.round(min)),source:"loanTracker"});
  }
  const las=data.las||{},lasLoan=Number(las.loan)||0,lr=Number(las.rate)||0;
  if(lasLoan>0.5)out.push({id:"las",e:"🏛️",name:"Loan against securities",balance:Math.round(lasLoan),apr:lr,min:Math.max(1,Math.round(lasLoan*lr/1200)),source:"las"});
  return out;
}
// EMI reminders: fire a notification when an installment is due within `remindDays` (or overdue), once a day.
function checkLoanReminders(d){
  if(typeof Notification==="undefined"||Notification.permission!=="granted")return;
  const today=lnDay(Date.now());
  for(const L of (d.loanTracker||[])){
    if(L.kind==="od"||!(L.remindDays>0)||L.direction==="lent")continue;
    const st=loanState(L),nx=st.next;if(!nx)continue;
    const days=Math.round((lnDay(nx.due)-today)/864e5);if(days>L.remindDays)continue;
    const key=`etp-emi-notif:${L.id}:${nx.n}:${lnYMD(Date.now())}`;
    try{if(localStorage.getItem(key))continue;localStorage.setItem(key,"1")}catch{}
    const title=days<0?"⚠️ EMI overdue":days===0?"🏦 EMI due today":`🏦 EMI due in ${days} day${days===1?"":"s"}`;
    const body=`${L.lender||"Loan"} · ${fm(nx.emi,d.currency)} · ${lnFmtD(nx.due)}`;
    if(navigator.serviceWorker?.controller)navigator.serviceWorker.controller.postMessage({type:"SHOW_REMINDER",title,body,tag:"emi-"+L.id});
    else{try{new Notification(title,{body,tag:"emi-"+L.id})}catch{}}
  }
}
// Exports: one loan (summary + schedule + payments) or all loans.
function loanExportRows(L,cur){
  const st=loanState(L),pays=new Map((L.payments||[]).map(p=>[p.n,p]));
  const summary=[["Lender / Person",L.lender||""],["Type",(LOAN_KINDS[L.kind]||{}).l||""],["Purpose",L.purpose||""],["Loan amount",L.principal],["Interest rate % (yearly)",lnCurRate(L)],["Tenure (months)",L.tenure],["Sanction date",lnFmtD(L.sanction)],["First EMI date",L.emiStart?lnFmtD(L.emiStart):""],["Monthly EMI",st.next?st.next.emi:(st.rows[0]?st.rows[0].emi:"")],["Paid till date",st.paidAmt],["Principal outstanding",st.outstanding],["Remaining amount",st.remaining],["Total interest",st.interestTotal],["Currency",cur]];
  const sched=[["#","Due date","EMI","Principal","Interest","Balance","Status","Paid on"],...st.rows.map(r=>{const p=pays.get(r.n);return[r.n,lnFmtD(r.due),r.emi,r.principal,r.interest,r.balance,LN_ST[lnPayStatus(L,r,p)].l,p?lnFmtD(p.date):""]})];
  const events=[["Date","Type","Amount","Note"],...(L.payments||[]).map(p=>[lnFmtD(p.date),"EMI #"+p.n,p.amount,p.auto?"Auto-marked paid":""]),...(L.prepayments||[]).map(p=>[lnFmtD(p.date),"Part payment",p.amount,p.mode==="emi"?"Reduce EMI":"Reduce tenure"]),...(L.fxTxns||[]).map(p=>[lnFmtD(p.date),p.settle?"Settlement":p.kind==="draw"?"Drawdown":"Repayment",p.amount,p.note||""]),...(L.odTxns||[]).map(p=>[lnFmtD(p.date),p.kind==="draw"?"Withdrawal":"Repayment",p.amount,p.note||""]),...lnRateList(L).map(x=>[lnFmtD(x.date),"Rate change",x.rate,(L.kind==="flexi"||L.kind==="od"?"":(x.mode==="emi"?"Keep tenure, EMI changes":"Keep EMI, tenure changes"))])];
  return{summary,sched,events};
}
function exportLoanXlsx(loans,cur,title){
  const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}
  const wb=X.utils.book_new();
  if(loans.length>1){
    const rows=[["Lender / Person","Type","Loan amount","Rate %","Tenure","Next EMI","Next due","Paid till date","Outstanding","Remaining"],...loans.map(L=>{const st=loanState(L);return[L.lender||"",(LOAN_KINDS[L.kind]||{}).l||"",L.principal,lnCurRate(L),L.tenure,st.next?st.next.emi:"",st.next?lnFmtD(st.next.due):"",st.paidAmt,st.outstanding,st.remaining]})];
    X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(rows),"All loans");
  }
  loans.forEach((L,i)=>{const{summary,sched,events}=loanExportRows(L,cur);const nm=(i+1)+". "+(String(L.lender||"Loan").replace(/[\\/?*\[\]:]/g,"").slice(0,12)||"Loan");
    X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(summary),nm+" Summary");
    if(sched.length>1)X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(sched),nm+" Schedule");
    if(events.length>1)X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(events),nm+" Payments")});
  X.writeFile(wb,_safeName(title||"loans")+".xlsx");
}
function exportLoanPdf(loans,cur,title){
  const f=n=>(cur||"")+Number(n||0).toLocaleString(numLoc(cur),{minimumFractionDigits:2,maximumFractionDigits:2});
  const sec=L=>{const st=loanState(L),pays=new Map((L.payments||[]).map(p=>[p.n,p]));
    const rows=st.rows.map(r=>{const p=pays.get(r.n);const s=lnPayStatus(L,r,p);return`<tr><td>${r.n}</td><td>${_htmlEsc(lnFmtD(r.due))}</td><td class="r">${f(r.emi)}</td><td class="r">${f(r.principal)}</td><td class="r">${f(r.interest)}</td><td class="r">${f(r.balance)}</td><td>${LN_ST[s].l}${p?" · "+_htmlEsc(lnFmtD(p.date)):""}</td></tr>`}).join("");
    return`<h2>${_htmlEsc((LOAN_KINDS[L.kind]||{}).e+" "+(L.lender||"Loan"))} <small>${_htmlEsc(L.purpose||"")}</small></h2><div class="kv"><span>Loan <b>${f(L.principal)}</b></span><span>Rate <b>${lnCurRate(L)}% yearly</b></span><span>Tenure <b>${L.tenure} mo</b></span><span>Paid <b>${f(st.paidAmt)}</b></span><span>Outstanding <b>${f(st.outstanding)}</b></span><span>Remaining <b>${f(st.remaining)}</b></span></div>${rows?`<table><thead><tr><th>#</th><th>Due</th><th>EMI</th><th>Principal</th><th>Interest</th><th>Balance</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`:""}`};
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${_htmlEsc(title||"Loans")}</title><style>*{box-sizing:border-box}body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:18px;margin:0 0 2px}h2{font-size:15px;margin:22px 0 6px}h2 small{color:#666;font-weight:400}.sub{color:#666;font-size:11px;margin-bottom:10px}.kv{display:flex;flex-wrap:wrap;gap:6px 22px;margin-bottom:10px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:5px 7px;border-bottom:1px solid #e6e6e6}th{font-size:10px;text-transform:uppercase;color:#555;border-bottom:2px solid #999}td.r{text-align:right;white-space:nowrap}@media print{body{margin:12mm}tr{break-inside:avoid}h2{break-before:page}h2:first-of-type{break-before:auto}}</style></head><body><h1>${_htmlEsc(title||"Loan report")}</h1><div class="sub">Generated ${_htmlEsc(new Date().toLocaleString("en-US"))}</div>${loans.map(sec).join("")}</body></html>`;
  _printHTML(html);
}

// Inputs are 16px: anything smaller makes iOS zoom the page on focus and push the field out of view.
const lnInp=()=>({width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,padding:"13px 15px",color:c.tx,fontSize:16,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"});
const lnLbl=(x)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"14px 0 6px"},children:x});
const lnCard=(children,extra)=>o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:16,marginBottom:12,...extra},children});
const lnBtn=(label,onClick,primary,extra)=>t("button",{onClick,className:"act95 tr",style:{flex:1,padding:"14px 0",borderRadius:14,fontSize:14.5,fontWeight:600,border:primary?"none":`1px solid ${c.brs}`,background:primary?c.ac:c.sfg,color:primary?(c.onAc||fgOn(c.ac)):c.tx,boxShadow:primary&&!c.dk?`0 6px 16px ${c.ac}33`:"none",...extra},children:label});
function LnPayWith({data,value,onChange}){
  const opts=[...(data.accounts||[]).map(a=>["acc:"+a.id,(a.emoji||"")+" "+a.name]),...(data.cards||[]).map(cd=>["card:"+cd.id,"💳 "+cd.name])];
  return t("select",{value,onChange:e=>onChange(e.target.value),style:lnInp(),children:opts.map(([v,l])=>t("option",{key:v,value:v,children:l}))});
}
// Optional expense for an EMI / part payment so budgets and stats stay accurate.
function lnMakeExpense(data,L,amount,payWith,dateTs,note){
  if(!payWith)return null;const[k,id]=payWith.split(":");
  return{id:uid(),type:"expense",amount,accountId:k==="acc"?id:null,cardId:k==="card"?id:null,payMode:k==="card"?"card":"account",category:"bills",subcategory:"EMI",merchant:L.lender||"Loan EMI",note,date:dateTs,hasTime:false,currency:data.currency,source:"loan_emi",loanId:L.id,createdAt:Date.now()};
}

// persist() patches for one EMI, used by the loan page and the Planner.
// p = {n,date,amount}; payWith = "acc:<id>" | "card:<id>" | null; an amount above the EMI becomes a part payment.
function lnPayPatch(data,L,p,payWith,fund){
  const st=loanState(L),r0=st.rows.find(x=>x.n===p.n),extra=r0&&p.amount>r0.emi+0.005?lnR2(p.amount-r0.emi):0;
  const pay=extra?{...p,amount:r0.emi}:p,ppId="pp_"+uid();
  const exp=lnMakeExpense(data,L,p.amount,payWith,p.date,`EMI ${p.n}/${st.rows.length} · ${L.purpose||LOAN_KINDS[L.kind].l}`);
  const emiPart=lnR2(p.amount-extra),sc=r0&&r0.emi>0?Math.min(1,emiPart/r0.emi):0;
  const parts={int:r0?lnR2(r0.interest*sc):0,prin:r0?lnR2(emiPart-r0.interest*sc):emiPart};
  const ff=fund?ffFromPay(data,L,fund,p.amount,p.date,parts,{k:"pay",lid:L.id,n:p.n},extra?{amt:extra,ref:{k:"pre",lid:L.id,id:ppId}}:null):null;
  const nx={payments:[...(L.payments||[]),{...pay,expenseId:exp?exp.id:null}],
    ...(extra?{prepayments:[...(L.prepayments||[]),{id:ppId,date:p.date,amount:extra,mode:"tenure"}]}:{})};
  return{loanTracker:(data.loanTracker||[]).map(x=>x.id===L.id?{...x,...nx}:x),
    ...(exp?{expenses:[exp,...(data.expenses||[])].sort((a,b)=>b.date-a.date)}:{}),...(ff||{})};
}
// A part payment. p = {id,date,amount,charge,mode}.
function lnPrePatch(data,L,p,payWith,fund){
  const note="Part payment · "+(L.purpose||LOAN_KINDS[L.kind].l),exp=lnMakeExpense(data,L,lnR2(p.amount+(p.charge||0)),payWith,p.date,note);
  const ff=fund?ffFromPay(data,L,fund,p.amount,p.date,{prin:p.amount},{k:"pre",lid:L.id,id:p.id}):null;
  const prepayments=[...(L.prepayments||[]),{...p,expenseId:exp?exp.id:null}];
  return{loanTracker:(data.loanTracker||[]).map(x=>x.id===L.id?{...x,prepayments}:x),
    ...(exp?{expenses:[exp,...(data.expenses||[])].sort((a,b)=>b.date-a.date)}:{}),...(ff||{})};
}
function lnUndoPatch(data,L,n){
  const p=(L.payments||[]).find(x=>x.n===n);if(!p)return null;
  const nx={payments:L.payments.filter(x=>x.n!==n),closedAt:null,foreclosure:null};
  return{loanTracker:(data.loanTracker||[]).map(x=>x.id===L.id?{...x,...nx}:x),
    ...(p.expenseId?{expenses:(data.expenses||[]).filter(e=>e.id!==p.expenseId)}:{}),
    ...ffDropRefs(data,r=>r.k==="pay"&&r.lid===L.id&&r.n===n)};
}
function lnDeletePatch(data,L){
  const inv=data.investments||[];
  return{loanTracker:(data.loanTracker||[]).filter(x=>x.id!==L.id),
    ...(inv.some(x=>x.loanId===L.id)?{investments:inv.map(x=>x.loanId===L.id?{...x,loanId:null}:x)}:{}),...ffOnLoanDelete(data,L)};
}

// --- Fees and lender rules form (add wizard and edit sheet) ---
const lnFeeForm=L=>({fee:L&&L.fee?String(L.fee):"",feeGst:!(L&&L.feeGst===false),insurance:L&&L.insurance?String(L.insurance):"",
  lockIn:L&&L.lockIn?String(L.lockIn):"",forePct:L&&L.forePct?String(L.forePct):"",partPct:L&&L.partPct?String(L.partPct):"",partCap:L&&L.partCap?String(L.partCap):""});
const lnFeePatch=f=>{const n=k=>Math.max(0,parseFloat(f[k])||0);
  return{fee:n("fee"),feeGst:!!f.feeGst,insurance:n("insurance"),lockIn:Math.round(n("lockIn")),forePct:n("forePct"),partPct:n("partPct"),partCap:Math.min(100,n("partCap"))}};
function LnFeeFields({f,up,cur,emiLoan,noLock}){
  const inp=(k,ph,dec)=>t("input",{value:f[k],inputMode:dec?"decimal":"numeric","data-ln":"fee-"+k,placeholder:ph,
    onChange:e=>up({[k]:e.target.value.replace(dec?/[^\d.]/g:/[^\d]/g,"")}),style:lnInp()});
  const cell=(label,k,ph,dec)=>o("div",{className:"minw0",children:[lnLbl(label),inp(k,ph,dec)]});
  return o("div",{"data-ln":"fees",children:[
    o("div",{className:"g",style:{gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:"0 10px"},children:[
      cell("Processing fee ("+cur+")","fee","0",true),cell("Insurance ("+cur+")","insurance","0",true)]}),
    lnToggle(f.feeGst,()=>up({feeGst:!f.feeGst}),"Add 18% GST to the fee","Turn off if the fee you entered already includes GST."),
    emiLoan&&o("div",{className:"g",style:{gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:"0 10px"},children:[
      !noLock&&cell("Lock-in (months)","lockIn","0"),cell("Foreclosure charge %","forePct","0",true),
      cell("Part-payment charge %","partPct","0",true),cell("Part-pay limit a year %","partCap","No limit",true)]}),
    emiLoan&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.45},children:"Find these in your loan agreement or key fact statement. GST is added on top of foreclosure and part-payment charges."})
  ]});
}
// --- Add-loan wizard (Overview → Terms → Schedule) ---
function LnWizard({kind,data,onSave,onCancel}){
  const K=LOAN_KINDS[kind],isOD=kind==="od",isF=kind==="friends",isFx=kind==="flexi",noE=isOD||isFx;
  const[step,sStep]=useState(0);
  const[f,sF]=useState({lender:"",purpose:"",desc:"",dir:"borrowed",amount:"",rate:"",tenure:"",sanction:lnYMD(Date.now()),start:lnYMD(lnAddM(Date.now(),1)),emi:"",used:"",markPaid:false,repayMode:"int",repayPrin:"",quick:false,qEmi:"",qLeft:"",fees:false,...lnFeeForm(null)});
  const[tried,sTried]=useState(false);
  const up=p=>sF(x=>({...x,...p}));
  const num=s=>parseFloat(String(s).replace(/,/g,""));
  // "Already paying": EMI, EMIs left and rate are enough; the balance today is worked out from them.
  const canQ=!noE&&!isF,Q=canQ&&f.quick,qPV=Q&&num(f.qEmi)>0&&num(f.qLeft)>=1?lnQuickPV(num(f.qEmi),num(f.qLeft),num(f.rate)||0):null;
  const e0=!f.lender.trim()?"Enter a name":null;
  const eQ=!(num(f.qEmi)>0)?"Enter your monthly EMI":!(Number.isInteger(num(f.qLeft))&&num(f.qLeft)>=1&&num(f.qLeft)<=600)?"EMIs left must be 1–600":!(num(f.rate)>=0)?"Enter the interest rate (0 if interest-free)":!(qPV>0)?"Check the EMI and rate":null;
  const e1=Q?eQ:isFx?(!(num(f.amount)>0)?"Enter the loan amount":!(num(f.rate)>=0)?"Enter the interest rate (0 if interest-free)":null):isOD?(!(num(f.amount)>0)?"Enter the OD limit":!(num(f.used)>=0)||num(f.used)>num(f.amount)?"Amount used must be within the limit":!(num(f.rate)>=0)?"Enter the interest rate":null)
    :(!(num(f.amount)>0)?"Enter the loan amount":!(num(f.rate)>=0)?"Enter the interest rate (0 if interest-free)":!(Number.isInteger(num(f.tenure))&&num(f.tenure)>=1&&num(f.tenure)<=600)?"Tenure must be 1–600 months":null);
  const sTs=lnFromYMD(f.sanction),eTs=lnFromYMD(f.start);
  const e2=Q?(!eTs?"Pick the next EMI date":null):!sTs?"Pick the sanction date":(!noE&&!eTs)?"Pick the EMI start date":(!noE&&eTs<=sTs)?"EMI start date must be after sanction date":(f.emi!==""&&!(num(f.emi)>0))?"Enter a valid EMI amount":(!noE&&f.emi!==""&&num(f.emi)<=num(f.amount)*(num(f.rate)||0)/1200+0.005)?"EMI must be more than the first month's interest ("+fm(num(f.amount)*(num(f.rate)||0)/1200,data.currency)+")":null;
  const errs=[e0,e1,e2];
  const fxPast=isFx&&sTs&&num(f.amount)>0?loanFlexi({principal:num(f.amount),rate:num(f.rate)||0,sanction:sTs,fxTxns:[]}).cycles.filter(cy=>!cy.pending&&cy.interest>0.005):[];
  const autoEmi=!noE&&num(f.amount)>0&&num(f.tenure)>=1?lnEmi(num(f.amount),num(f.tenure),num(f.rate)||0):null;
  const next=()=>{sTried(true);if(errs[step])return;sTried(false);sStep(step+1)};
  const create=()=>{
    sTried(true);if(errs[2]||errs[1]||errs[0])return;
    const base={id:"ln_"+uid(),kind,lender:f.lender.trim(),purpose:f.purpose.trim(),desc:f.desc.trim(),direction:isF?f.dir:"borrowed",sanction:sTs,...(isF?{}:lnFeePatch(f)),loanNo:"#"+new Date().getFullYear()+String(Math.floor(Math.random()*1e8)).padStart(8,"0"),charges:0,remindDays:2,payments:[],prepayments:[],odTxns:[],docs:[],createdAt:Date.now()};
    let L;
    if(isOD)L={...base,principal:num(f.used)||0,limit:num(f.amount),rate:num(f.rate)||0,tenure:0,emiStart:null,emi:0,emiManual:false};
    else if(isFx){L={...base,principal:num(f.amount),rate:num(f.rate)||0,tenure:0,emiStart:null,emi:0,emiManual:false,fxTxns:[],repayMode:f.repayMode,repayPrin:f.repayMode==="int"?0:(num(f.repayPrin)||0)};
      if(f.markPaid)L.fxTxns=loanFlexi(L).cycles.filter(cy=>!cy.pending&&cy.interest>0.005).map(cy=>({id:"fx_"+uid(),date:cy.to,amount:cy.interest,kind:"repay",note:"Interest · marked paid when the loan was added"}))}
    else if(Q){L={...base,quick:true,sanction:lnAddM(eTs,-1),principal:qPV,rate:num(f.rate)||0,tenure:num(f.qLeft),emiStart:eTs,emi:num(f.qEmi),emiManual:true};L.payments=loanAutoPay(L)}
    else{L={...base,principal:num(f.amount),rate:num(f.rate)||0,tenure:num(f.tenure),emiStart:eTs,emi:f.emi!==""?num(f.emi):0,emiManual:f.emi!==""};L.payments=loanAutoPay(L)}
    onSave(L);
  };
  const stepper=o("div",{className:"f ia jb",style:{margin:"0 0 18px"},children:["Overview","Terms","Schedule"].map((s,i)=>o("div",{key:s,className:"f ia",style:{gap:6,flex:i<2?1:"none"},children:[t("span",{style:{width:20,height:20,borderRadius:10,background:i<=step?c.ac:c.sf2,color:i<=step?(c.onAc||"#0a0a0a"):c.tm,fontSize:12,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"},children:i<step?"✓":i+1}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:i===step?c.tx:c.tm},children:s}),i<2&&t("div",{style:{flex:1,height:1,background:i<step?c.ac:c.brs,marginLeft:4}})]}))});
  const fld=(label,key,ph,opts={})=>o("div",{style:{marginBottom:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:label}),o("div",{className:"f ia",style:{gap:8},children:[opts.prefix&&t("div",{style:{...lnInp(),width:64,flexShrink:0,textAlign:"center",color:c.td},children:opts.prefix}),t("input",{value:f[key],type:opts.type||"text",inputMode:opts.inputMode,placeholder:ph,onChange:e=>up({[key]:opts.num?e.target.value.replace(/[^\d.]/g,""):e.target.value}),style:lnInp()})]}),opts.hint&&t("div",{style:{fontSize:12,color:c.tm,marginTop:5,lineHeight:1.4},children:opts.hint})]});
  const err=tried&&errs[step]?t("div",{style:{fontSize:12,color:c.ro,marginBottom:10},children:"⚠ "+errs[step]}):null;
  const cur=data.currency;
  return o("div",{style:{padding:"8px 24px 40px"},children:[
    t(SH,{title:t("em",{children:"Add "+K.l.replace(" (OD)","")}),onBack:onCancel}),
    stepper,
    step===0&&o(Fragment,{children:[
      isF&&o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:14},children:[["borrowed","I borrowed"],["lent","I lent"]].map(([k,l])=>t("button",{key:k,onClick:()=>up({dir:k}),className:"act95 tr",style:{flex:1,padding:"10px 0",borderRadius:9,border:"none",fontSize:13,fontWeight:f.dir===k?600:400,background:f.dir===k?c.sf3:"transparent",color:f.dir===k?c.tx:c.td},children:l}))}),
      fld(isF?"Person's name":"Lender name (e.g., bank name)","lender",isF?"e.g., Ravi":"e.g., HDFC Bank"),
      fld("Loan purpose (e.g., loan for wedding)","purpose","Purpose"),
      fld("Description (optional)","desc","Notes"),
      err,
      o("div",{className:"f",style:{gap:10},children:[lnBtn("Cancel",onCancel),lnBtn("Next",next,true)]})
    ]}),
    step===1&&o(Fragment,{children:[
      canQ&&o("div",{className:"f",role:"tablist",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:14},
        children:[[false,"New loan"],[true,"Already paying"]].map(([k,l])=>t("button",{key:l,role:"tab","aria-selected":f.quick===k,"data-ln":k?"quick":"full",
        onClick:()=>{up({quick:k});sTried(false)},className:"act95 tr",style:{flex:1,padding:"10px 0",borderRadius:9,border:"none",fontSize:13,fontWeight:f.quick===k?600:400,background:f.quick===k?c.sf3:"transparent",color:f.quick===k?c.tx:c.td},children:l}))}),
      Q&&t("div",{style:{fontSize:13,color:c.td,marginBottom:12,lineHeight:1.45},children:"Don't have the loan papers? Enter what you pay now and the app works out the balance and schedule."}),
      Q&&fld("Monthly EMI","qEmi","0",{prefix:cur,num:true,inputMode:"decimal"}),
      Q&&fld("EMIs left (including the next one)","qLeft","e.g., 34",{num:true,inputMode:"numeric"}),
      !Q&&fld(isOD?"OD limit":"Loan amount","amount","0",{prefix:cur,num:true,inputMode:"decimal"}),
      isOD&&fld("Amount used so far","used","0",{prefix:cur,num:true,inputMode:"decimal"}),
      fld("Rate of interest % (yearly)","rate",isF?"0 if interest-free":"e.g., 10",{num:true,inputMode:"decimal"}),
      isFx&&t("div",{style:{fontSize:12,color:c.td,marginBottom:10,lineHeight:1.5},children:"No fixed EMI. Simple interest is charged every month on what you still owe, and each repayment clears interest first, then principal. You can repay or draw more any time."}),
      isFx&&t(LnStyleFields,{mode:f.repayMode,plan:f.repayPrin,onMode:v=>up({repayMode:v}),onPlan:v=>up({repayPrin:v}),cur}),
      !noE&&!Q&&fld("Loan tenure (months)","tenure","e.g., 12",{num:true,inputMode:"numeric"}),
      qPV>0&&t("div",{"data-ln":"qbal",style:{fontSize:13,color:c.td,marginBottom:10},children:`Balance today ≈ ${fm(qPV,cur)} · interest left ${fm(lnR2(num(f.qEmi)*num(f.qLeft)-qPV),cur)}`}),
      !Q&&autoEmi!=null&&t("div",{style:{fontSize:12,color:c.td,marginBottom:10},children:`Estimated EMI ≈ ${fm(autoEmi,cur)} · total ${fm(autoEmi*num(f.tenure),cur)}`}),
      err,
      o("div",{className:"f",style:{gap:10},children:[lnBtn("Back",()=>sStep(0)),lnBtn("Next",next,true)]})
    ]}),
    step===2&&o(Fragment,{children:[
      !Q&&fld(isOD?"Start date":isFx?"Disbursal date":"Sanction date","sanction","",{type:"date"}),
      !noE&&fld(Q?"Next EMI date":"EMI start date","start","",{type:"date"}),
      !noE&&!Q&&fld("Monthly EMI amount (optional)","emi",autoEmi!=null?"Auto: "+fm(autoEmi,cur):"Auto-calculated",{prefix:cur,num:true,inputMode:"decimal",hint:"Leave blank to calculate it from amount, rate and tenure."}),
      isFx&&fxPast.length>0&&lnToggle(f.markPaid,()=>up({markPaid:!f.markPaid}),`Mark ${fxPast.length} month${fxPast.length===1?"":"s"} of interest as already paid`,`${fm(fxPast.reduce((a,cy)=>a+cy.interest,0),cur)} was charged since the start date. Leave off to record payments yourself in Payment History.`),
      !noE&&!Q&&o("div",{style:{background:c.sk+"18",border:`1px solid ${c.sk}40`,borderRadius:10,padding:"9px 12px",fontSize:12,color:c.td,marginBottom:12},children:"ℹ️ EMIs till date will be marked as paid automatically."}),
      !isF&&lnToggle(f.fees,()=>up({fees:!f.fees}),"Add fees and lender rules","Optional · processing fee, insurance, lock-in and charges show the loan's true cost."),
      !isF&&f.fees&&t(LnFeeFields,{f,up,cur,emiLoan:!noE,noLock:Q}),
      t("div",{style:{height:16}}),
      err,
      o("div",{className:"f",style:{gap:10},children:[lnBtn("Back",()=>sStep(1)),lnBtn("Create Loan",create,true)]})
    ]})
  ]});
}

// --- Sheets used from the loan detail page ---
const lnSheetTitle=(x,sub)=>o("div",{style:{marginBottom:16},children:[t("div",{style:{fontFamily:c.hf,fontSize:24,fontWeight:600,letterSpacing:-.2,lineHeight:1.15,color:c.tx},children:x}),sub&&t("div",{style:{fontSize:12.5,color:c.td,marginTop:5,lineHeight:1.45},children:sub})]});
const lnToggle=(on,onClick,label,sub)=>t("button",{onClick,className:"w100 f ia jb act99 trt",style:{padding:"11px 13px",background:c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:12,textAlign:"left",color:"inherit",marginTop:14},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13.5,color:c.tx},children:label}),sub&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:sub})]}),t("span",{style:{width:36,height:20,borderRadius:10,background:on?c.ac:c.sf3,position:"relative",flexShrink:0},children:t("span",{style:{position:"absolute",top:2,left:on?18:2,width:16,height:16,borderRadius:8,background:on?"#0a0a0a":c.tm,transition:"left .15s"}})})]});
function LnPaySheet({L,data,row,onClose,onSave}){
  const st=loanState(L),cur=data.currency,lent=L.direction==="lent";
  const[n,sN]=useState(row?row.n:(st.next?st.next.n:null));
  const r=st.unpaid.find(x=>x.n===n)||st.next;
  const[date,sDate]=useState(lnYMD(Date.now()));const[amt,sAmt]=useState(r?String(r.emi):"");
  const[log,sLog]=useState(!lent);const[pw,sPw]=useState(((data.accounts||[])[0]?"acc:"+data.accounts[0].id:""));const[fund,sFund]=useState(null);
  if(!r)return t(Sht,{onClose,children:lnSheetTitle("All EMIs are paid 🎉")});
  const ok=parseFloat(amt)>0&&lnFromYMD(date);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(lent?"Record received":"Record EMI payment",`EMI ${r.n} of ${st.rows.length} · due ${lnFmtD(r.due)}`),
    lnLbl("Installment"),
    t("select",{value:n,onChange:e=>{const v=+e.target.value;sN(v);const rr=st.unpaid.find(x=>x.n===v);if(rr)sAmt(String(rr.emi))},style:lnInp(),children:st.unpaid.slice(0,60).map(x=>t("option",{key:x.n,value:x.n,children:`#${x.n} · ${lnFmtD(x.due)} · ${fm(x.emi,cur)}`}))}),
    lnLbl(lent?"Received on":"Paid on"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    lnLbl("Amount"),t("input",{value:amt,inputMode:"decimal",onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    r&&parseFloat(amt)>r.emi+0.005&&t("div",{style:{fontSize:12,color:c.td,marginTop:6,lineHeight:1.45},children:`The EMI is ${fm(r.emi,cur)}. The extra ${fm(parseFloat(amt)-r.emi,cur)} is recorded as a part payment and shortens the loan.`}),
    r&&parseFloat(amt)>0&&parseFloat(amt)<r.emi-0.005&&t("div",{style:{fontSize:12,color:c.td,marginTop:6,lineHeight:1.45},children:`Less than the EMI of ${fm(r.emi,cur)}. This instalment is still marked paid, and your total paid shows ${fm(parseFloat(amt),cur)}.`}),
    !lent&&lnToggle(log,()=>sLog(v=>!v),"Also log as an expense","Adds it to your spending under Bills · EMI"),
    !lent&&log&&o("div",{children:[lnLbl("Paid from"),t(LnPayWith,{data,value:pw,onChange:sPw})]}),
    !lent&&t(FfFundedBy,{data,destId:L.id,total:parseFloat(amt)||0,value:fund,onChange:sFund}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>{if(!ok)return;onSave({n:r.n,date:lnFromYMD(date),amount:parseFloat(amt)},log&&!lent?pw:null,!lent?ffFundOut(fund,parseFloat(amt)):null)},ok,{opacity:ok?1:.5})]})
  ]})});
}
function LnPrepaySheet({L,data,onClose,onSave}){
  const st=loanState(L),cur=data.currency;
  const[amt,sAmt]=useState("");const[mode,sMode]=useState("tenure");const[date,sDate]=useState(lnYMD(Date.now()));
  const[log,sLog]=useState(L.direction!=="lent");const[pw,sPw]=useState(((data.accounts||[])[0]?"acc:"+data.accounts[0].id:""));const[fund,sFund]=useState(null);
  const a=parseFloat(amt)||0,w=a>0?loanWhatIf(L,a,mode):null,over=a>st.outstanding+0.005,pc=lnPartCheck(L,a,lnFromYMD(date)||Date.now());
  const warn=(k,x,red)=>t("div",{"data-ln":k,style:{fontSize:12,color:red?c.ro:c.tm,marginTop:6,lineHeight:1.45},children:x});
  const chip=(k,l)=>t("button",{key:k,onClick:()=>sMode(k),className:"act95 trt",style:{flex:1,padding:"10px 6px",borderRadius:10,fontSize:12.5,background:mode===k?c.ac+"26":c.sf2,border:`1px solid ${mode===k?c.ac:c.brs}`,color:mode===k?c.tx:c.td},children:l});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Part payment",`Principal outstanding ${fm(st.outstanding,cur)}. See how much interest you save before you commit.`),
    lnLbl("Amount"),t("input",{value:amt,inputMode:"decimal",placeholder:"0",autoFocus:true,onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    over&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:"That's more than the outstanding principal — use Foreclosure to close the loan."}),
    pc.locked&&warn("lockwarn",`Lock-in until ${lnFmtD(pc.lockEnd)}. Your lender may not accept part payments before then.`,true),
    pc.cap!=null&&warn("capwarn",pc.over?`Over this year's limit: ${fm(pc.left,cur)} of ${fm(pc.cap,cur)} left until 31 Mar.`:`${fm(pc.left,cur)} of your ${fm(pc.cap,cur)} yearly part-payment limit left.`,pc.over),
    lnLbl("After the payment"),o("div",{className:"f",style:{gap:8},children:[chip("tenure","Reduce tenure"),chip("emi","Reduce EMI")]}),
    w&&!over&&lnCard([
      o("div",{key:"s",className:"f ia jb",children:[t("span",{style:{fontSize:12.5,color:c.td},children:pc.charge>0?"Interest saved after charge":"Interest saved"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:17,color:c.mt,fontWeight:600},children:fm(lnR2(w.saved-pc.charge),cur)})]}),
      pc.charge>0&&o("div",{key:"pc",className:"f ia jb",style:{marginTop:8},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Part-payment charge incl. GST"}),t("span",{style:{fontSize:12.5,color:c.tx},children:fm(pc.charge,cur)})]}),
      o("div",{key:"t",className:"f ia jb",style:{marginTop:8},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Remaining EMIs"}),t("span",{style:{fontSize:12.5,color:c.tx},children:`${w.oldN} → ${w.newN}`})]}),
      o("div",{key:"e",className:"f ia jb",style:{marginTop:4},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Monthly EMI"}),t("span",{style:{fontSize:12.5,color:c.tx},children:`${fm(w.oldEmi,cur)} → ${fm(w.newEmi,cur)}`})]}),
      w.closeNew&&o("div",{key:"c",className:"f ia jb",style:{marginTop:4},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Debt-free by"}),t("span",{style:{fontSize:12.5,color:c.tx},children:`${lnFmtD(w.closeOld)} → ${lnFmtD(w.closeNew)}`})]})
    ],{marginTop:12,marginBottom:0,background:c.sf2}),
    lnLbl("Date"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    L.direction!=="lent"&&lnToggle(log,()=>sLog(v=>!v),"Also log as an expense"),
    L.direction!=="lent"&&log&&o("div",{children:[lnLbl("Paid from"),t(LnPayWith,{data,value:pw,onChange:sPw})]}),
    L.direction!=="lent"&&t(FfFundedBy,{data,destId:L.id,total:a,value:fund,onChange:sFund}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Record",()=>{if(a>0&&!over&&lnFromYMD(date))onSave({id:"pp_"+uid(),date:lnFromYMD(date),amount:a,mode,...(pc.charge>0?{charge:pc.charge}:{})},log&&L.direction!=="lent"?pw:null,L.direction!=="lent"?ffFundOut(fund,a):null)},a>0&&!over,{opacity:a>0&&!over?1:.5})]})
  ]})});
}
// Floating-rate reset: the new rate applies from the chosen date to the end of the loan (or the next reset).
function LnRateSheet({L,data,onClose,onSave}){
  const cur=data.currency,flat=L.kind==="flexi"||L.kind==="od",now=lnCurRate(L);
  const[rate,sRate]=useState("");const[date,sDate]=useState(lnYMD(Date.now()));const[mode,sMode]=useState("tenure");const[note,sNote]=useState("");
  const rn=parseFloat(rate),dTs=lnFromYMD(date);
  const beforeStart=!!dTs&&dTs<lnDay(L.sanction||dTs),same=!!dTs&&rate!==""&&Math.abs(rn-lnRateAt(L,dTs))<0.00005;
  const ok=rate!==""&&rn>=0&&rn<=100&&!!dTs&&!beforeStart&&!same;
  const w=ok?loanRateWhatIf(L,rn,dTs,mode):null;
  const chip=(k,l)=>t("button",{key:k,onClick:()=>sMode(k),className:"act95 trt",style:{flex:1,padding:"10px 6px",borderRadius:10,fontSize:12.5,background:mode===k?c.ac+"26":c.sf2,border:`1px solid ${mode===k?c.ac:c.brs}`,color:mode===k?c.tx:c.td},children:l});
  const rowOf=(k,l,v)=>o("div",{key:k,className:"f ia jb",style:{marginTop:k==="s"?0:6},children:[t("span",{style:{fontSize:12,color:c.tm},children:l}),t("span",{style:{fontSize:12.5,color:c.tx},children:v})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Change interest rate",`Currently ${now.toFixed(2)}% a year. Enter the new rate and the date it starts — the loan is recalculated from that date.`),
    lnLbl("New rate % (yearly)"),t("input",{value:rate,inputMode:"decimal",placeholder:now.toFixed(2),autoFocus:true,onChange:e=>sRate(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    lnLbl("Effective from"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    beforeStart&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:"That's before the loan started ("+lnFmtD(L.sanction)+")."}),
    same&&!beforeStart&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:"The rate on that date is already "+lnRateAt(L,dTs).toFixed(2)+"%."}),
    !flat&&o("div",{children:[lnLbl("After the change"),o("div",{className:"f",style:{gap:8},children:[chip("tenure","Keep EMI · tenure changes"),chip("emi","Keep tenure · EMI changes")]})]}),
    w&&lnCard(w.flat?[
      rowOf("s","Interest a month (today's balance)",`${fm(w.oldInt,cur)} → ${fm(w.newInt,cur)}`)
    ]:[
      o("div",{key:"s",className:"f ia jb",children:[t("span",{style:{fontSize:12.5,color:c.td},children:w.extra>0?"Extra interest":"Interest saved"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:17,color:w.extra>0?c.ro:c.mt,fontWeight:600},children:fm(Math.abs(w.extra),cur)})]}),
      rowOf("t","Remaining EMIs",`${w.oldN} → ${w.newN}`),
      rowOf("e","Monthly EMI",`${fm(w.oldEmi,cur)} → ${fm(w.newEmi,cur)}`),
      w.closeNew&&rowOf("c","Last installment",`${lnFmtD(w.closeOld)} → ${lnFmtD(w.closeNew)}`)
    ],{marginTop:12,marginBottom:0,background:c.sf2}),
    lnLbl("Note (optional)"),t("input",{value:note,placeholder:"e.g., repo rate cut, bank reset",onChange:e=>sNote(e.target.value),style:lnInp()}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:10,lineHeight:1.45},children:flat?"Interest is charged at the old rate up to this date and the new rate after it.":"The new rate applies from the first EMI due on or after this date. Installments already marked paid keep their recorded amounts. You can add more resets later or remove one from Loan Activity."}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{if(ok)onSave({id:"rc_"+uid(),date:dTs,rate:rn,mode:flat?"tenure":mode,note:note.trim()||undefined})},ok,{opacity:ok?1:.5})]})
  ]})});
}
function LnForeSheet({L,data,onClose,onSave}){
  const st=loanState(L),cur=data.currency;
  const[pct,sPct]=useState(String(L.forePct||0));const[date,sDate]=useState(lnYMD(Date.now()));
  const[log,sLog]=useState(L.direction!=="lent");const[pw,sPw]=useState(((data.accounts||[])[0]?"acc:"+data.accounts[0].id:""));const[fund,sFund]=useState(null);
  const q=lnForeQuote(L,lnFromYMD(date)||Date.now(),parseFloat(pct)||0),total=q.total;
  const line=(k,l,v,col,top)=>o("div",{key:k,className:"f ia jb",style:{marginTop:top?8:6,...(top?{paddingTop:8,borderTop:`1px solid ${c.brs}`}:{})},children:[
    t("span",{style:{fontSize:top?13:12.5,color:top?c.tx:c.td,fontWeight:top?600:400},children:l}),t("span",{style:{fontFamily:'var(--nf)',fontSize:top?17:13.5,color:col||c.tx,fontWeight:top?600:400},children:v})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Foreclose loan","Pay off everything you owe on a date and close the loan."),
    q.locked&&t("div",{"data-ln":"lockwarn",style:{background:c.ro+"18",border:`1px solid ${c.ro}55`,borderRadius:12,padding:"9px 12px",fontSize:13,color:c.ro,marginBottom:12,lineHeight:1.45},children:`Lock-in until ${lnFmtD(q.lockEnd)}. Your lender may refuse to close the loan before then.`}),
    lnCard([
      line("a","Principal outstanding",fm(q.outstanding,cur)),
      line("i",`Interest since last EMI (${q.days} day${q.days===1?"":"s"})`,fm(q.interest,cur)),
      line("b","Foreclosure charge",fm(q.charge,cur)),
      q.gst>0&&line("g","GST on the charge (18%)",fm(q.gst,cur)),
      line("c","Pay to close",fm(total,cur),null,true),
      line("d","Future interest you avoid",fm(Math.max(0,lnR2(st.interestLeft-q.interest-q.charge-q.gst)),cur),c.mt)
    ].filter(Boolean),{background:c.sf2,marginBottom:0}),
    lnLbl("Foreclosure charge % (if any)"),t("input",{value:pct,inputMode:"decimal",onChange:e=>sPct(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    lnLbl("Date"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    L.direction!=="lent"&&lnToggle(log,()=>sLog(v=>!v),"Also log as an expense"),
    L.direction!=="lent"&&log&&o("div",{children:[lnLbl("Paid from"),t(LnPayWith,{data,value:pw,onChange:sPw})]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:10,lineHeight:1.45},children:"Interest since the last EMI is an estimate at today's rate. Confirm the final figure with your lender."}),
    L.direction!=="lent"&&t(FfFundedBy,{data,destId:L.id,total,value:fund,onChange:sFund}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",onClose),lnBtn("Close loan",()=>{
      if(lnFromYMD(date))onSave({date:lnFromYMD(date),outstanding:q.outstanding,interest:q.interest,charge:lnR2(q.charge+q.gst),total},log&&L.direction!=="lent"?pw:null,L.direction!=="lent"?ffFundOut(fund,total):null)},true)]})
  ]})});
}
function LnRemindSheet({L,onClose,onSave}){
  const[d,sD]=useState(L.remindDays??2);const perm=typeof Notification!=="undefined"?Notification.permission:"unsupported";const[p,sP]=useState(perm);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("EMI reminders","Get a notification before every EMI due date — and again if it goes overdue."),
    o("div",{className:"f fw",style:{gap:8},children:[[0,"Off"],[1,"1 day"],[2,"2 days"],[3,"3 days"],[5,"5 days"],[7,"7 days"]].map(([v,l])=>t("button",{key:v,onClick:()=>sD(v),className:"act95 trt",style:{padding:"9px 14px",borderRadius:999,fontSize:13,background:d===v?c.ac+"26":c.sf2,border:`1px solid ${d===v?c.ac:c.brs}`,color:d===v?c.tx:c.td},children:l}))}),
    d>0&&p!=="granted"&&o("div",{style:{marginTop:14},children:[t("div",{style:{fontSize:12,color:c.td,lineHeight:1.45,marginBottom:8},children:p==="denied"?"Notifications are blocked for this site — enable them in your browser settings to receive reminders.":p==="unsupported"?"This browser doesn't support notifications; you'll still see due EMIs inside the app.":"Allow notifications so reminders can reach you."}),p==="default"&&lnBtn("Allow notifications",async()=>{try{sP(await Notification.requestPermission())}catch{}},false,{flex:"none",padding:"11px 16px"})]}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>onSave(d),true)]})
  ]})});
}
function LnEditSheet({L,data,onClose,onSave}){
  const[f,sF]=useState({lender:L.lender||"",purpose:L.purpose||"",desc:L.desc||"",charges:String(L.charges||""),emi:L.emiManual?String(L.emi):"",amount:String(L.kind==="od"?(L.limit||""):(L.principal||"")),rate:String(L.rate||0),tenure:String(L.tenure||""),sanction:lnYMD(L.sanction||Date.now()),start:L.emiStart?lnYMD(L.emiStart):"",repayMode:L.repayMode||"int",repayPrin:String(L.repayPrin||""),...lnFeeForm(L)});
  const up=p=>sF(x=>({...x,...p}));const isOD=L.kind==="od",noE=isOD||L.kind==="flexi";
  const field=(lab,k,opts={})=>o("div",{children:[lnLbl(lab),t("input",{value:f[k],type:opts.type||"text",inputMode:opts.num?"decimal":undefined,onChange:e=>up({[k]:opts.num?e.target.value.replace(/[^\d.]/g,""):e.target.value}),placeholder:opts.ph,style:lnInp()})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Edit loan details"),
    field(L.kind==="friends"?"Person":"Lender","lender"),field("Purpose","purpose"),field("Description","desc"),field(isOD?"OD limit ("+data.currency+")":"Loan amount ("+data.currency+")","amount",{num:true,ph:"0"}),field((L.rateChanges||[]).length?"OPENING INTEREST RATE % (YEARLY)":"Interest rate % (yearly)","rate",{num:true,ph:"0"}),
    !noE&&field("Tenure (months)","tenure",{num:true,ph:"e.g., 12"}),
    field(isOD?"Start date":"Sanction date","sanction",{type:"date"}),
    !noE&&field("First EMI date","start",{type:"date"}),
    field("Other one-time charges ("+data.currency+")","charges",{num:true,ph:"0"}),
    L.kind!=="friends"&&t(LnFeeFields,{f,up,cur:data.currency,emiLoan:!noE,noLock:!!L.quick}),
    L.kind==="flexi"&&t(LnStyleFields,{mode:f.repayMode,plan:f.repayPrin,onMode:v=>up({repayMode:v}),onPlan:v=>up({repayPrin:v}),cur:data.currency}),
    !noE&&field("Monthly EMI override (blank = auto)","emi",{num:true,ph:"Auto-calculated"}),
    !noE&&t("div",{style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.4},children:"Changing the EMI re-computes the remaining schedule; installments already marked paid keep their recorded amounts."}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>{if(!f.lender.trim())return;
      const amt=parseFloat(f.amount),rate=parseFloat(f.rate),ten=parseFloat(f.tenure),sTs=lnFromYMD(f.sanction),eTs=lnFromYMD(f.start);
      if(!(amt>0)){alert("Enter a valid amount.");return}
      if(!(rate>=0)){alert("Enter a valid interest rate.");return}
      if(!sTs){alert("Pick a valid date.");return}
      if(!noE){if(!(Number.isInteger(ten)&&ten>=1&&ten<=600)){alert("Tenure must be 1–600 months.");return}if(!eTs||eTs<=sTs){alert("First EMI date must be after the sanction date.");return}}
      if(!noE&&f.emi!==""&&parseFloat(f.emi)<=amt*rate/1200+0.005){alert("EMI must be more than the monthly interest on the loan amount.");return}
      onSave({lender:f.lender.trim(),purpose:f.purpose.trim(),desc:f.desc.trim(),charges:parseFloat(f.charges)||0,...(L.kind==="friends"?{}:lnFeePatch(f)),rate,sanction:sTs,...(L.kind==="flexi"?{repayMode:f.repayMode,repayPrin:f.repayMode==="int"?0:(parseFloat(f.repayPrin)||0)}:{}),...(isOD?{limit:amt}:noE?{principal:amt}:{principal:amt,tenure:ten,emiStart:eTs}),...(noE?{}:(f.emi!==""&&parseFloat(f.emi)>0?{emi:parseFloat(f.emi),emiManual:true}:{emi:0,emiManual:false}))})},!!f.lender.trim())]})
  ]})});
}
// Amount + how it splits between interest and principal. Typing the amount fills interest first; typing a part
// updates the amount, so a payment can be split by hand.
function useLnSplit(i0,p0){
  const f=x=>x>0?String(lnR2(x)):"",n=x=>parseFloat(x)||0;
  const[s,sS]=useState({amt:f(i0+p0),ti:f(i0),tp:f(p0)});
  return{amt:s.amt,ti:s.ti,tp:s.tp,i:n(s.ti),p:n(s.tp),a:lnR2(n(s.ti)+n(s.tp)),
    onAmt:(v,intCap)=>{const a=n(v),i=Math.min(a,Math.max(0,intCap));sS({amt:v,ti:f(i),tp:f(a-i)})},
    onInt:v=>sS(x=>({...x,ti:v,amt:f(n(v)+n(x.tp))})),
    onPrin:v=>sS(x=>({...x,tp:v,amt:f(n(x.ti)+n(v))}))};
}
function LnSplit({sp,intCap,intMax,prinMax,cur,intHint,prinHint}){
  const num=e=>e.target.value.replace(/[^\d.]/g,"");
  const fld=(label,v,fn,sub)=>o("div",{className:"f1",style:{minWidth:0},children:[lnLbl(label),t("input",{value:v,inputMode:"decimal",placeholder:"0",onChange:e=>fn(num(e)),style:lnInp()}),sub&&t("div",{style:{fontSize:12,color:c.tm,marginTop:4},children:sub})]});
  return o(Fragment,{children:[
    lnLbl("Total paid"),t("input",{value:sp.amt,inputMode:"decimal",placeholder:"0",autoFocus:true,onChange:e=>sp.onAmt(num(e),intCap),style:lnInp()}),
    o("div",{className:"f",style:{gap:10},children:[fld("TO INTEREST",sp.ti,sp.onInt,intHint||"Due "+fm(intMax,cur)),fld("TO PRINCIPAL",sp.tp,sp.onPrin,prinHint||"Owed "+fm(prinMax,cur))]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.4},children:"Change the total to re-split it (interest first), or type the interest and principal parts yourself."})
  ]});
}
const LN_STYLES=[["int","Interest only","Principal stays the same"],["both","Interest + principal","Interest plus a fixed principal amount"],["prin","Principal only","Interest keeps adding up, unpaid"]];
const lnStyleName=k=>(LN_STYLES.find(x=>x[0]===k)||LN_STYLES[0])[1];
function LnStyleFields({mode,plan,onMode,onPlan,cur}){
  return o(Fragment,{children:[
    lnLbl("How do you repay this loan?"),
    o("div",{className:"f fc",style:{gap:8},children:LN_STYLES.map(([k,l,sub])=>t("button",{key:k,onClick:()=>onMode(k),className:"act95 trt",style:{padding:"11px 13px",borderRadius:12,textAlign:"left",background:mode===k?c.ac+"22":c.sf2,border:`1px solid ${mode===k?c.ac:c.brs}`,color:"inherit"},children:[t("div",{style:{fontSize:13.5,color:c.tx,fontWeight:mode===k?600:400},children:l}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:sub})]}))}),
    mode!=="int"&&o("div",{children:[lnLbl("Principal you pay each month ("+cur+")"),t("input",{value:plan,inputMode:"decimal",placeholder:"e.g. 5000",onChange:e=>onPlan(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),t("div",{style:{fontSize:12,color:c.tm,marginTop:4,lineHeight:1.4},children:"Used to pre-fill each payment. You can still change the amount and the split every time."})]})
  ]});
}
const lnTxNote=(x,cur)=>{const i=x.toInt!=null?x.toInt:x.interest,pr=x.toPrin!=null?x.toPrin:x.prin,bits=[];if(x.kind==="repay"&&(i>0||pr>0))bits.push(`Interest ${fm(i||0,cur)} · Principal ${fm(pr||0,cur)}`);if(x.note)bits.push(x.note);return bits.join(" · ")};
function LnFxSheet({L,data,kind,cycle,onClose,onSave}){
  const cur=data.currency,lent=L.direction==="lent",settle=kind==="settle",draw=kind==="draw";
  const mode=L.repayMode||"int",plan=Math.max(0,Number(L.repayPrin)||0);
  const d0=cycle?cycle.to:Date.now(),at0=loanFlexi(L,Math.max(lnDay(d0),lnDay(L.sanction||d0)));
  const iDue0=cycle?Math.max(0,lnR2(cycle.interest-cycle.ipaid)):at0.U;
  const sp=useLnSplit(settle||draw?0:(mode==="prin"?0:iDue0),settle||draw?0:(mode==="int"?0:Math.min(plan,at0.P)));
  const[amt,sAmt]=useState("");const[note,sNote]=useState("");const[date,sDate]=useState(lnYMD(d0));
  const[log,sLog]=useState(!lent);const[pw,sPw]=useState(((data.accounts||[])[0]?"acc:"+data.accounts[0].id:""));const[fund,sFund]=useState(null);
  const ts=lnFromYMD(date),at=ts?loanFlexi(L,Math.max(ts,lnDay(L.sanction||ts))):null;
  const a=settle?(at?at.totalDue:0):draw?(parseFloat(amt)||0):sp.a;
  const overI=!settle&&!draw&&at&&sp.i>at.U+0.005,overP=!settle&&!draw&&at&&sp.p>at.P+0.005;
  const ok=a>0&&ts&&!overI&&!overP;
  const mname=cycle?new Date(cycle.to-864e5).toLocaleDateString("en-GB",{month:"short",year:"numeric"}):"";
  const title=settle?"Settle & close":draw?"Add drawdown":(lent?"Record payment received":cycle?"Record payment · "+mname:"Add repayment");
  const sub=at?(draw?`Principal owed ${fm(at.P,cur)}. The extra amount starts earning interest from the date below.`:`On ${lnFmtD(ts)}: principal ${fm(at.P,cur)} + interest charged ${fm(at.U,cur)}${at.accruing>0?` + ${fm(at.accruing,cur)} accruing`:""}.`):"";
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(title,sub),
    !draw&&!settle&&t("div",{style:{fontSize:12,color:c.td,marginBottom:2},children:"Repayment style: "+lnStyleName(mode)+(mode!=="int"&&plan>0?` (${fm(plan,cur)} principal a month)`:"")}),
    lnLbl("Date"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    settle?lnCard([o("div",{key:"s",className:"f ia jb",children:[t("span",{style:{fontSize:13,color:c.tx,fontWeight:600},children:"Pay to close"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:17,color:c.tx,fontWeight:600},children:fm(a,cur)})]})],{background:c.sf2,marginTop:14,marginBottom:0})
    :draw?o(Fragment,{children:[lnLbl("Amount"),t("input",{value:amt,inputMode:"decimal",placeholder:"0",autoFocus:true,onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()})]})
    :t(LnSplit,{sp,intCap:at?at.U:0,intMax:at?at.U:0,prinMax:at?at.P:0,cur}),
    overI&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:`The interest part is more than the interest charged so far (${fm(at.U,cur)}).`}),
    overP&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:`The principal part is more than the principal owed (${fm(at.P,cur)}). Use Settle & close to pay off everything.`}),
    !draw&&!settle&&a>0&&!overI&&!overP&&lnCard([
      o("div",{key:"p",className:"f ia jb",children:[t("span",{style:{fontSize:12.5,color:c.td},children:"Principal after"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:fm(Math.max(0,at.P-sp.p),cur)})]}),
      o("div",{key:"i",className:"f ia jb",style:{marginTop:6},children:[t("span",{style:{fontSize:12.5,color:c.td},children:"Interest still unpaid"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:at.U-sp.i>0.005?c.gd:c.mt},children:fm(Math.max(0,at.U-sp.i),cur)})]})
    ],{background:c.sf2,marginTop:12,marginBottom:0}),
    lnLbl("Note (optional)"),t("input",{value:note,onChange:e=>sNote(e.target.value),style:lnInp()}),
    !draw&&!lent&&lnToggle(log,()=>sLog(v=>!v),"Also log as an expense","Adds it to your spending under Bills"),
    !draw&&!lent&&log&&o("div",{children:[lnLbl("Paid from"),t(LnPayWith,{data,value:pw,onChange:sPw})]}),
    !draw&&!lent&&t(FfFundedBy,{data,destId:L.id,total:a,value:fund,onChange:sFund}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn(settle?"Close loan":"Save",()=>{if(!ok)return;onSave({id:"fx_"+uid(),date:ts,amount:a,kind:draw?"draw":"repay",note:note.trim(),...(settle?{settle:true}:{}),...(!draw&&!settle?{split:true,toInt:sp.i,toPrin:sp.p,...(cycle?{forCycle:cycle.to}:{})}:{})},!draw&&!lent&&log?pw:null,!draw&&!lent?ffFundOut(fund,a):null)},ok,{opacity:ok?1:.5})]})
  ]})});
}
function LnOdSheet({L,data,kind,onClose,onSave}){
  const cur=data.currency,rep=kind!=="draw";
  const sp=useLnSplit(0,0);const[amt,sAmt]=useState("");const[note,sNote]=useState("");const[date,sDate]=useState(lnYMD(Date.now()));const[fund,sFund]=useState(null);
  const a=rep?sp.a:(parseFloat(amt)||0),over=rep&&sp.p>(L.principal||0)+0.005;
  const ok=a>0&&lnFromYMD(date)&&!over;
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(kind==="draw"?"Add withdrawal":"Add repayment",`Used ${fm(L.principal,cur)} of ${fm(L.limit||0,cur)} limit`),
    rep?t(LnSplit,{sp,intCap:0,intMax:0,prinMax:L.principal||0,cur,intHint:"Optional: interest you paid",prinHint:"Reduces the amount used"})
      :o(Fragment,{children:[lnLbl("Amount"),t("input",{value:amt,inputMode:"decimal",autoFocus:true,onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()})]}),
    over&&t("div",{style:{fontSize:12,color:c.ro,marginTop:6},children:`The principal part is more than the amount used (${fm(L.principal||0,cur)}).`}),
    lnLbl("Date"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:lnInp()}),
    lnLbl("Note (optional)"),t("input",{value:note,onChange:e=>sNote(e.target.value),style:lnInp()}),
    rep&&t(FfFundedBy,{data,destId:L.id,total:a,value:fund,onChange:sFund}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>{if(!ok)return;onSave({id:"od_"+uid(),date:lnFromYMD(date),amount:a,kind,note:note.trim(),...(rep?{interest:sp.i,prin:sp.p}:{})},rep?ffFundOut(fund,a):null)},ok,{opacity:ok?1:.5})]})
  ]})});
}

