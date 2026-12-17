function DebtPlan({data,persist,onClose}){
  const{currency}=data;
  const plan=data.debtPlan||{debts:null,monthly:0};
  const autoDebts=useMemo(()=>{
    const list=[];
    for(const cr of (data.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal)){try{const cy=cc(cr,data.expenses||[]);if(cy.outstanding>0.5)list.push({id:"card_"+cr.id,name:cr.name||"Card",balance:Math.round(cy.outstanding),apr:cr.apr||40,min:Math.max(Math.round(cy.outstanding*0.05),100),source:"card"})}catch(e){}}
    for(const l of (data.budgetLoans||[]).filter(x=>x.status!=="paid")){const paid=(l.payments||[]).reduce((s,p)=>s+(p.amount||0),0);const bal=Math.max(0,(l.principal||0)-paid);if(bal>0.5)list.push({id:"loan_"+l.id,name:"Budget loan · "+new Date(l.sourceMonth).toLocaleDateString("en-US",{month:"short",year:"numeric"}),balance:Math.round(bal),apr:0,min:Math.max(Math.round(bal*0.1),50),source:"loan"})}
    // Loans from the Loan Tracker and the LAS loan, at their real rate with the EMI as the minimum.
    try{list.push(...lnDebts(data))}catch(e){}
    return list;
  },[data.cards,data.expenses,data.budgetLoans,data.loanTracker,data.las]);
  // Found debts stay fresh; the plan stores only debts typed in by hand and the found ones you removed.
  // Plans saved before this kept a snapshot of found debts: those missing from it count as removed.
  const[manual,sManual]=useState(()=>(plan.debts||[]).filter(d=>d.source==="manual"));
  const[hidden,sHidden]=useState(()=>plan.hidden?plan.hidden:(plan.debts&&plan.debts.length?autoDebts.filter(a=>/^(card|loan)_/.test(a.id)&&!plan.debts.some(d=>d.id===a.id)).map(a=>a.id):[]));
  const debts=useMemo(()=>[...autoDebts.filter(d=>!hidden.includes(d.id)),...manual],[autoDebts,hidden,manual]);
  const[monthly,sMonthly]=useState(plan.monthly||"");
  const[name,sName]=useState(""),[bal,sBal]=useState(""),[apr,sApr]=useState(""),[min,sMin]=useState("");
  const save=(nd,nm,nh)=>{const m=nd.filter(d=>d.source==="manual"),h=nh||hidden;sManual(m);sHidden(h);if(nm!==undefined)sMonthly(nm);persist&&persist({debtPlan:{debts:m,hidden:h,monthly:nm!==undefined?nm:monthly}})};
  const addDebt=()=>{if(!name.trim()||!(parseFloat(bal)>0))return;const nd=[...debts,{id:"manual_"+uid(),name:name.trim(),balance:parseFloat(bal),apr:parseFloat(apr)||0,min:parseFloat(min)||Math.max(Math.round(parseFloat(bal)*0.03),100),source:"manual"}];save(nd);sName("");sBal("");sApr("");sMin("")};
  const removeDebt=(id)=>{const d=debts.find(x=>x.id===id);if(!d)return;if(d.source==="manual")save(debts.filter(x=>x.id!==id));else save(debts,undefined,[...hidden,id])};
  const monthlyNum=parseFloat(monthly)||0;
  const avalanche=useMemo(()=>simulatePayoff(debts,monthlyNum,"avalanche"),[debts,monthlyNum]);
  const snowball=useMemo(()=>simulatePayoff(debts,monthlyNum,"snowball"),[debts,monthlyNum]);
  const totalBal=debts.reduce((s,d)=>s+(Number(d.balance)||0),0);
  const fmtMonths=m=>m==null?"—":m<1?"<1 mo":m<12?m+" mo":(m/12).toFixed(1)+" yr";
  const payoffDate=m=>{if(m==null)return"—";const d=new Date();d.setMonth(d.getMonth()+m);return d.toLocaleDateString("en-US",{month:"short",year:"numeric"})};
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Debt destroyer"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"Compare avalanche (highest interest first) vs snowball (smallest balance first) across your cards, Loan Tracker loans and budget loans. Loans use their EMI as the minimum payment."}),
    totalBal===0?t("div",{style:{padding:"32px 8px",textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.6},children:"No card balances, loans or budget loans found. Add a debt manually below to plan a payoff."}):null,
    debts.length>0&&t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:14},children:debts.map((d,i)=>o("div",{key:d.id,className:"f ia jb",style:{padding:"12px 14px",borderBottom:i===debts.length-1?"none":`1px solid ${c.brs}`},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx,fontWeight:500},children:d.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:`${d.apr}% APR · min ${fm(d.min,currency)}`})]}),
      o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,fontWeight:600},children:fm(d.balance,currency)}),t("button",{onClick:()=>removeDebt(d.id),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:14})})]}),
    ]}))}),
    hidden.length>0&&t("button",{onClick:()=>save(debts,undefined,[]),"data-dp":"unhide",className:"act95 trt",style:{background:"none",border:"none",padding:"0 0 12px",fontSize:13,fontWeight:600,color:c.ac},children:`Show ${hidden.length} removed debt${hidden.length===1?"":"s"}`}),
    o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14,marginBottom:14},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Add a debt manually"}),
      o("div",{className:"g g2",style:{gap:8,marginBottom:8},children:[
        t("input",{value:name,onChange:e=>sName(e.target.value),placeholder:"Name",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none"}}),
        t("input",{value:bal,onChange:e=>sBal(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Balance",inputMode:"decimal",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)'}}),
        t("input",{value:apr,onChange:e=>sApr(e.target.value.replace(/[^\d.]/g,"")),placeholder:"APR %",inputMode:"decimal",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)'}}),
        t("input",{value:min,onChange:e=>sMin(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Min payment",inputMode:"decimal",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)'}}),
      ]}),
      t("button",{onClick:addDebt,className:"w100 act95 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:13,fontWeight:600},children:"+ Add debt"}),
    ]}),
    o("div",{style:{marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Monthly budget toward debt"}),
      o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:currency}),t("input",{value:monthly,onChange:e=>save(debts,e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",inputMode:"decimal",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:600}})]}),
    ]}),
    debts.length>0&&monthlyNum>0&&o(Fragment,{children:[
      (avalanche?.infeasible||snowball?.infeasible)&&o("div",{style:{background:c.co+"18",border:`1px solid ${c.co}40`,borderRadius:12,padding:"12px 14px",marginBottom:14,fontSize:12.5,color:c.co,lineHeight:1.5},children:`Your monthly budget doesn't cover minimum payments (needs at least ${fm((avalanche||snowball)?.minSum||0,currency)}/mo). Increase the budget above.`}),
      !avalanche?.infeasible&&!snowball?.infeasible&&o("div",{className:"g g2",style:{gap:10,marginBottom:14},children:[
        o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${avalanche.interest<=snowball.interest?c.ac:c.brs}`,padding:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:6},children:"Avalanche"}),
          t("div",{style:{fontSize:12,color:c.tm,marginBottom:8},children:"Highest interest first"}),
          t("div",{style:{fontFamily:"var(--nf)",fontSize:18,color:c.tx},children:fmtMonths(avalanche.months)}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"debt-free "+payoffDate(avalanche.months)}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginTop:8},children:fm(avalanche.interest,currency)+" interest"}),
        ]}),
        o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${snowball.interest<avalanche.interest?c.ac:c.brs}`,padding:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.gd,marginBottom:6},children:"Snowball"}),
          t("div",{style:{fontSize:12,color:c.tm,marginBottom:8},children:"Smallest balance first"}),
          t("div",{style:{fontFamily:"var(--nf)",fontSize:18,color:c.tx},children:fmtMonths(snowball.months)}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"debt-free "+payoffDate(snowball.months)}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginTop:8},children:fm(snowball.interest,currency)+" interest"}),
        ]}),
      ]}),
      !avalanche?.infeasible&&o("div",{style:{marginBottom:16},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Avalanche payoff order"}),
        t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,overflow:"hidden"},children:avalanche.order.map((it,i)=>o("div",{key:it.id,className:"f ia jb",style:{padding:"11px 14px",borderBottom:i===avalanche.order.length-1?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,color:c.tx},children:(i+1)+". "+it.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt},children:it.paidMonth?payoffDate(it.paidMonth):"—"})]}))}),
      ]}),
      [1000,2000,5000].map(extra=>{const sim=simulatePayoff(debts,monthlyNum+extra,"avalanche");if(!sim||sim.infeasible)return null;const saved=avalanche&&!avalanche.infeasible?avalanche.months-sim.months:null;return o("div",{key:extra,className:"f ia jb",style:{padding:"10px 14px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,marginBottom:8},children:[t("span",{style:{fontSize:12.5,color:c.td},children:`+${fm(extra,currency)}/mo extra`}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt},children:saved!=null&&saved>0?`${fmtMonths(saved)} sooner`:fmtMonths(sim.months)})]})}),
    ]}),
  ]})
}

function BudgetBlock({data}){const{expenses,budget,budgetPeriod,currency,monthStartDay=1}=data;const now=new Date();const st=budgetPeriod==="weekly"?ws():budgetPeriod==="yearly"?ys():ps(now,monthStartDay);const en=budgetPeriod==="weekly"?st+7*864e5:budgetPeriod==="yearly"?new Date(now.getFullYear()+1,0,1).getTime():mse(now.getFullYear(),now.getMonth(),monthStartDay);const sp=useMemo(()=>expenses.filter(e=>e.type==="expense"&&e.date>=st&&e.date<en).reduce((s,e)=>s+e.amount-lentAmt(e),0),[expenses,st,en]);const reimb=useMemo(()=>expenses.filter(e=>e.type==="expense"&&e.date>=st&&e.date<en&&e.reimbursedBy).reduce((s,e)=>s+(e.reimbursedAmount??e.amount),0),[expenses,st,en]);const netSp=Math.max(0,sp-reimb);const re=budget?budget-netSp:null,barPct=budget?Math.min(100,(netSp/budget)*100):0,realPct=budget?Math.round((netSp/budget)*100):0,ov=budget&&netSp>budget;const dot=ov?c.co:c.ac;
const isMonthly=budgetPeriod!=="weekly"&&budgetPeriod!=="yearly";
const weekRows=useMemo(()=>{if(!isMonthly)return null;const wks=monthWeeks(st,en);const nowTs=Date.now();const todayS=ds(new Date());const remDays=Math.max(1,Math.round((en-todayS)/864e5));const remBudget=budget!=null?budget-netSp:null;const perDay=remBudget!=null?Math.max(0,remBudget)/remDays:null;
  // Each week's fair share of the monthly limit, pro-rated by its day count — lets a
  // past/current week be flagged as having overspent on its own, independent of how
  // the other weeks landed (that's what the overall budget bar already shows).
  const totalDays=Math.max(1,Math.round((en-st)/864e5));const perDayBudget=budget!=null?budget/totalDays:null;
  return wks.map(w=>{const spent=expenses.filter(e=>e.type==="expense"&&e.date>=w.s&&e.date<w.e).reduce((s,e)=>s+netAmt(e),0);const days=Math.round((w.e-w.s)/864e5);const state=w.e<=nowTs?"past":(w.s<=nowTs&&nowTs<w.e?"current":"future");const left=perDay!=null?perDay*days:null;const fairShare=perDayBudget!=null?perDayBudget*days:null;// Only flag full 7-day weeks. The month's first/last week is often a short partial
// stub (e.g. 2 days), so its pro-rated share is tiny and any normal lump-sum expense
// (rent on the 1st, etc.) trivially blows past it -- a huge, meaningless "over" figure
// rather than a real overspending signal.
const over=state!=="future"&&days>=7&&fairShare!=null&&spent>fairShare;const sd=new Date(w.s),ed=new Date(w.e-864e5);const range=sd.toLocaleDateString("en-US",{month:"short",day:"numeric"})+(days>1?"–"+ed.toLocaleDateString("en-US",{day:"numeric"}):"");return{wk:w.wk,range,spent,left,state,over,overBy:over?spent-fairShare:0}})},[expenses,st,en,isMonthly,budget,netSp]);
const[budOpen,sBudOpen]=useState(()=>gSec("budget",SEC_DEFAULTS.budget));const toggleBud=()=>{sBudOpen(v=>{const nv=!v;sSec("budget",nv);return nv})};
return o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${ov?c.co+"50":c.brs}`,overflow:"hidden",marginBottom:10},children:[
  o("div",{style:{padding:"12px 16px 10px",borderBottom:budOpen?`1px solid ${c.brs}`:"none",background:`linear-gradient(135deg,${dot}12 0%,transparent 60%)`},children:[
    t("button",{onClick:toggleBud,"aria-expanded":budOpen,className:"w100 tl act98 trt",style:{display:"block",background:"transparent",border:"none",padding:0,cursor:"pointer"},children:o("div",{className:"f ia jb",children:[
      o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[
        t("div",{style:{width:6,height:6,borderRadius:"50%",background:dot,flexShrink:0}}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:dot,fontWeight:600},children:(b=>b[0].toUpperCase()+b.slice(1))(budgetPeriod||"monthly")+" budget"}),
      ]}),
      o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[
        budget!=null&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:ov?c.co:c.td,fontWeight:ov?700:400},children:realPct+"% Used"}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:budOpen?"▼":"▶"}),
      ]}),
    ]})}),
    !budOpen&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,marginTop:8,letterSpacing:.2},children:budget!=null?("Spent "+fm(sp,currency)+" of "+fm(budget,currency)+" · "+((re??0)<0?"−"+fm(Math.abs(re??0),currency)+" over":fm(re??0,currency)+" left")):("Spent "+fm(sp,currency)+" · no limit set")}),
    budOpen&&reimb>0&&o("div",{className:"f ia jb",style:{marginTop:8},children:[
      o("div",{className:"f ia",style:{gap:6},children:[t(Rpt,{size:11,color:c.mt}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,fontWeight:600},children:"Reimburse"})]}),
      o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,letterSpacing:.3},children:["−",fm(reimb,currency),t("span",{style:{color:c.mt,fontWeight:600},children:["  · net ",fm(netSp,currency)]})]}),
    ]}),
  ]}),
  budOpen&&o("div",{className:"g g3",style:{gap:0},children:[
    o("button",{className:"act95 trt",style:{padding:"14px 12px",borderRight:`1px solid ${c.brs}`,textAlign:"left"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginBottom:6},children:"Spent"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:c.co,letterSpacing:-0.5},children:t(CountUp,{v:sp,fmt:x=>fm(x,currency)})}),
    ]}),
    o("button",{className:"act95 trt",style:{padding:"14px 12px",borderRight:`1px solid ${c.brs}`,textAlign:"left"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Limit"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:budget==null?c.td:c.tx,letterSpacing:-0.5},children:budget!=null?t(CountUp,{v:budget,fmt:x=>fm(x,currency)}):"—"}),
    ]}),
    o("button",{className:"act95 trt",style:{padding:"14px 12px",textAlign:"left"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:ov?c.co:c.mt,marginBottom:6},children:ov?"Over":"Frugal"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:ov?c.co:budget==null?c.td:c.mt,letterSpacing:-0.5},children:budget!=null?t(CountUp,{v:Math.abs(re??0),fmt:x=>((re??0)<0?"−":"")+fm(x,currency)}):"—"}),
    ]}),
  ]}),
  budOpen&&budget!=null&&t("div",{style:{padding:"0 16px 14px"},children:t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:barPct+"%",height:"100%",background:ov?`linear-gradient(90deg,${c.co},#FF3300)`:c.ac,transition:"width 600ms cubic-bezier(0.2,0.9,0.2,1)",boxShadow:ov?`0 0 10px ${c.co}60`:`0 0 6px ${c.ac}40`}})})}),
  budOpen&&weekRows&&weekRows.length>0&&o("div",{className:"stg",style:{padding:"2px 16px 14px",borderTop:`1px solid ${c.brs}`},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"10px 0 6px"},children:"This month · by week"}),
    ...weekRows.map((w,i)=>{const stateLbl=w.state==="past"?"spent":w.state==="current"?"spent so far":"left to spend";const isFut=w.state==="future";const val=isFut?(w.left!=null?fm(w.left,currency):"—"):fm(w.spent,currency);const valCol=w.over?c.co:isFut?c.mt:w.state==="current"?c.tx:c.td;return o("div",{key:i,className:"f ia jb",style:{padding:"7px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
      o("div",{className:"f ia",style:{gap:8,minWidth:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:'calc(var(--ns) * 0.79)',color:w.state==="current"?dot:c.td,fontWeight:w.state==="current"?700:500,flexShrink:0},children:"W"+w.wk}),t("span",{className:"tru",style:{fontSize:'calc(var(--ns) * 0.79)',color:c.tm},children:w.range}),w.state==="current"&&t("span",{style:{fontFamily:'var(--nf)',fontSize:'calc(var(--ns) * 0.54)',padding:"1px 5px",borderRadius:999,color:dot,background:dot+"1a",flexShrink:0},children:"now"}),w.over&&t("span",{title:`${fm(w.overBy,currency)} over this week's fair share`,style:{fontFamily:'var(--nf)',fontSize:'calc(var(--ns) * 0.54)',padding:"1px 5px",borderRadius:999,color:c.co,background:c.co+"1a",flexShrink:0},children:"⚠ over"})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:'calc(var(--ns) * 0.86)',fontWeight:600,color:valCol},children:val}),t("div",{style:{fontFamily:'var(--nf)',fontSize:'calc(var(--ns) * 0.57)',color:w.over?c.co:c.tm,letterSpacing:.3,marginTop:1},children:w.over?`+${fm(w.overBy,currency)} over share`:stateLbl})]}),
    ]})}),
  ]}),
]})}

