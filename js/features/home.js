// === HOME ===
const MX={daily:30,weekly:4.33,biweekly:2.17,monthly:1,quarterly:0.3333,yearly:0.0833};
// Bottom sheet (not a full screen) — nests correctly under TxSht since it shares
// the same _shtOpen counter and sits one z-index below the shared Sht layer.
function FilteredTxSheet({title,items,accounts,cards,currency,onClose,onHome,onTx}){
  useEffect(()=>{_shtOpen++;document.body.classList.add("sheet-open");return()=>{_shtOpen=Math.max(0,_shtOpen-1);if(_shtOpen===0)document.body.classList.remove("sheet-open")}},[]);
  const[sort,setSort]=useState("date-desc");
  const SORTS=[
    {id:"date-desc",l:"Date ↓"},
    {id:"date-asc",l:"Date ↑"},
    {id:"value-desc",l:"Value ↓"},
    {id:"value-asc",l:"Value ↑"},
    {id:"alpha",l:"A → Z"},
    {id:"type",l:"Type"},
  ];
  const label=(e)=>e.merchant||e.payee||co(e.category).label||"";
  const typeOrder=(e)=>e.type==="income"?0:e.type==="expense"?1:2;
  const sorted=useMemo(()=>{const a=[...items];if(sort==="date-desc")a.sort((x,y)=>y.date-x.date);else if(sort==="date-asc")a.sort((x,y)=>x.date-y.date);else if(sort==="value-desc")a.sort((x,y)=>y.amount-x.amount);else if(sort==="value-asc")a.sort((x,y)=>x.amount-y.amount);else if(sort==="alpha")a.sort((x,y)=>label(x).localeCompare(label(y)));else if(sort==="type")a.sort((x,y)=>typeOrder(x)-typeOrder(y)||y.date-x.date);return a},[items,sort]);
  const exportXls=()=>exportTxnsXlsx(title,sorted,accounts,currency);
  const exportPdf=()=>exportTxnsPdf(title,sorted,accounts,currency);
  const exportImg=()=>exportTxnsImage(title,sorted,accounts,currency);
return createPortal(t("div",{className:"fx f iend",style:{inset:0,top:"var(--hdr-h)",background:"rgba(0,0,0,.6)",color:c.tx,zIndex:45,zoom:"var(--fz)"},onClick:onClose,children:
  o("div",{onClick:e=>e.stopPropagation(),className:"w100",style:{maxWidth:AW,margin:"0 auto",maxHeight:"85vh",display:"flex",flexDirection:"column",background:c.sfg,borderTopLeftRadius:24,borderTopRightRadius:24,borderTop:`1px solid ${c.br}`,boxSizing:"border-box",overflow:"hidden"},children:[
    t("div",{style:{width:40,height:4,margin:"12px auto 2px",borderRadius:999,background:c.br,flexShrink:0}}),
    o("div",{style:{padding:"10px 20px 0",flexShrink:0},children:[
      o("div",{className:"f ia jb",style:{gap:10,marginBottom:12},children:[
        t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:19,color:c.tx,flex:1},children:title}),
        o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[
          t("button",{onClick:()=>{onHome?onHome():onClose()},className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Hm,{size:14,color:c.tx})}),
          t("button",{onClick:onClose,className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(X,{size:14,color:c.tx})}),
        ]})
      ]}),
      t("div",{className:"f",style:{gap:6,paddingBottom:10,overflowX:"auto",WebkitOverflowScrolling:"touch"},children:SORTS.map(s=>t("button",{key:s.id,onClick:()=>setSort(s.id),className:"act95 tr",style:{padding:"5px 12px",background:sort===s.id?c.ac:c.sf2,border:`1px solid ${sort===s.id?"transparent":c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)',color:sort===s.id?"#0a0a0a":c.td,whiteSpace:"nowrap",flexShrink:0},children:s.l}))}),
    ]}),
    o("div",{style:{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"0 20px"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,padding:"6px 0 8px"},children:sorted.length+" Transaction"+(sorted.length===1?"":"S")}),
      sorted.length===0
        ?t(ES,{title:t("em",{children:"Nothing here"}),subtitle:"No transactions for this filter"})
        :t("div",{style:{background:c.sf2,borderRadius:18,border:`1px solid ${c.brs}`,marginBottom:14},children:sorted.map((e,i)=>t(TX,{ctx:"list",key:e.id,expense:e,accounts,cards,isLast:i===sorted.length-1,onClick:()=>onTx(e)}))}),
    ]}),
    sorted.length>0&&o("div",{style:{padding:"10px 20px",paddingBottom:"max(env(safe-area-inset-bottom),14px)",flexShrink:0,borderTop:`1px solid ${c.brs}`},children:o("div",{className:"f ia",style:{gap:6},children:[
      t("button",{onClick:exportXls,className:"act90 trt f ia jc f1",style:{gap:5,padding:"11px 0",background:c.ac,border:"none",borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:(c.onAc||"#0a0a0a"),letterSpacing:.3,fontWeight:600},children:[t(Dl,{size:12,color:"#0a0a0a"}),"EXCEL"]}),
      t("button",{onClick:exportPdf,className:"act90 trt f ia jc f1",style:{gap:5,padding:"11px 0",background:c.sf3,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,letterSpacing:.3,fontWeight:600},children:[t(Dl,{size:12,color:c.tx}),"PDF"]}),
      t("button",{onClick:exportImg,className:"act90 trt f ia jc f1",style:{gap:5,padding:"11px 0",background:c.sf3,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,letterSpacing:.3,fontWeight:600},children:[t(Camera,{size:12,color:c.tx}),"PHOTO"]}),
    ]})}),
  ]})
}),document.body)}
function AlertsSection({data}){
  const currency=data.currency;
  const alerts=useMemo(()=>computeThresholdAlerts(data),[data.thresholdRules,data.expenses,data.cards,data.accounts,data.budgetPeriod,data.monthStartDay]);
  const periodSt=useMemo(()=>currentPeriod(data).st,[data.budgetPeriod,data.monthStartDay]);
  const[dismissed,sDismissed]=useState(()=>new Set());
  const[tips,sTips]=useState({});
  useEffect(()=>{
    if(!gAK())return;
    for(const a of alerts){
      if(tips[a.rule.id])continue;
      const ck="etp-thr-tip-"+a.rule.id+"-"+periodSt;
      try{const cached=localStorage.getItem(ck);if(cached){sTips(m=>({...m,[a.rule.id]:cached}));continue}}catch{}
      aiSuggestThresholdTip(a,currency).then(txt=>{if(!txt)return;try{localStorage.setItem(ck,txt)}catch{}sTips(m=>({...m,[a.rule.id]:txt}))}).catch(()=>{});
    }
  },[alerts.map(a=>a.rule.id).join(","),periodSt]);
  const visible=alerts.filter(a=>!dismissed.has(a.rule.id));
  if(!visible.length)return null;
  return o("div",{style:{marginTop:20,display:"flex",flexDirection:"column",gap:8},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ro},children:"⚠ Alerts · "+visible.length}),
    ...visible.map(a=>o("div",{key:a.rule.id,style:{background:`linear-gradient(135deg,${c.ro}12 0%,${c.sf} 100%)`,borderRadius:16,border:`1px solid ${c.ro}40`,padding:"14px 16px"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:6,gap:8},children:[
        o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[t("span",{style:{fontSize:15,flexShrink:0},children:"⚠️"}),t("span",{className:"tru",style:{fontFamily:c.hf,fontWeight:600,fontSize:13.5,color:c.tx},children:a.label})]}),
        t("button",{onClick:()=>sDismissed(s=>new Set([...s,a.rule.id])),style:{padding:4,background:"transparent",border:"none",color:c.tm,cursor:"pointer",flexShrink:0},children:t(X,{size:14})}),
      ]}),
      o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ro,fontWeight:600,marginBottom:4},children:[fm(a.spent,currency)+" spent · "+fm(a.over,currency)+" over "+fm(a.rule.amount,currency)+" limit"]}),
      t("div",{style:{fontSize:12,color:c.td,lineHeight:1.4},children:tips[a.rule.id]||heuristicThresholdTip(a,currency)}),
    ]})),
  ]});
}
// === SPECIAL INCOME (counts as income in "Safe to spend today"; set in Settings or from that card) ===
function spInPeriod(list,start,end){
  const DAY=864e5;let tot=0;
  for(const it of list||[]){
    if(!it||it.on===false)continue;const amt=Number(it.amount)||0;if(!(amt>0))continue;
    const f=it.from?lnFromYMD(it.from):null,t2=it.to?lnFromYMD(it.to)+DAY:null;
    if(f==null&&t2==null){tot+=it.mode==="perday"?amt*Math.max(1,Math.round((end-start)/DAY)):amt;continue}
    const a=Math.max(start,f==null?start:f),b=Math.min(end,t2==null?end:t2),od=Math.max(0,Math.round((b-a)/DAY));
    if(!od)continue;
    if(it.mode==="perday")tot+=amt*od;else tot+=amt*od/Math.max(1,Math.round(((t2==null?end:t2)-(f==null?start:f))/DAY));
  }
  return tot;
}
function SpecialIncomeSheet({data,persist,onClose}){
  const cals=data.calculators||{},list=cals.specialIncome||[],cur=data.currency;
  const[form,sForm]=useState(null);
  const save=l=>persist({calculators:{...cals,specialIncome:l}});
  const blank=()=>({name:"",amount:"",mode:"total",from:"",to:"",on:true,note:""});
  const ok=form&&form.name.trim()&&parseFloat(form.amount)>0&&(!form.from||!form.to||lnFromYMD(form.to)>=lnFromYMD(form.from));
  const commit=()=>{const it={...form,name:form.name.trim(),amount:parseFloat(form.amount),note:(form.note||"").trim()};save(it.id?list.map(x=>x.id===it.id?it:x):[...list,{...it,id:"si_"+uid()}]);sForm(null)};
  const lab=x=>t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",margin:"12px 0 6px"},children:x});
  const desc=it=>fm(it.amount,cur)+(it.mode==="perday"?" per day":" in total")+(it.from||it.to?" · "+(it.from?lnFmtD(lnFromYMD(it.from)):"…")+" → "+(it.to?lnFmtD(lnFromYMD(it.to)):"…"):" · this period");
  // Enter closes the keypad; focusing a field scrolls it clear of the keypad.
  const kb={onKeyDown:e=>{if(e.key==="Enter"&&e.target.tagName==="INPUT")e.target.blur()},onFocus:e=>{const el=e.target;setTimeout(()=>{try{el.scrollIntoView({block:"center",behavior:"smooth"})}catch(_){}},300)},autoComplete:"off"};
  const done=t("button",{key:"dn",onClick:()=>{const a=document.activeElement;if(a&&a.blur)a.blur()},className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,padding:"0 2px"},children:"Hide keypad"});
  return t(Sht,{onClose,footer:form?o("div",{className:"f",style:{gap:10},children:[lnBtn("Cancel",()=>sForm(null)),lnBtn("Save",commit,true,ok?null:{opacity:.5,pointerEvents:"none"})]}):o("div",{className:"f",style:{gap:10},children:[lnBtn("Close",onClose),lnBtn("＋ Add",()=>sForm(blank()),true)]}),children:form?o(Fragment,{children:[
    o("div",{className:"f ia jb",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:form.id?"Edit special income":"New special income"}),done]}),
    lab("Name"),t("input",{...kb,enterKeyHint:"next",value:form.name,onChange:e=>sForm({...form,name:e.target.value}),placeholder:"e.g. Bonus, Freelance project",style:lnInp()}),
    lab("Amount"),t("input",{...kb,enterKeyHint:"done",value:form.amount,inputMode:"decimal",onChange:e=>sForm({...form,amount:e.target.value.replace(",",".").replace(/[^\d.]/g,"")}),placeholder:"0",style:lnInp()}),
    lab("How is IT counted"),
    o("div",{className:"f",style:{gap:8},children:[["total","Total, spread over the dates"],["perday","Per day"]].map(([k,l])=>t("button",{key:k,onClick:()=>sForm({...form,mode:k}),className:"act95 trt f1",style:{padding:"10px 6px",borderRadius:10,fontSize:12.5,border:`1px solid ${form.mode===k?c.ac:c.brs}`,background:form.mode===k?c.ac+"22":"transparent",color:form.mode===k?c.tx:c.td,fontWeight:form.mode===k?600:400},children:l}))}),
    o("div",{className:"f",style:{gap:10},children:[o("div",{className:"f1",children:[lab("FROM (OPTIONAL)"),t("input",{type:"date",value:form.from,onChange:e=>sForm({...form,from:e.target.value}),style:lnInp()})]}),o("div",{className:"f1",children:[lab("TO (OPTIONAL)"),t("input",{type:"date",value:form.to,onChange:e=>sForm({...form,to:e.target.value}),style:lnInp()})]})]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.45},children:"With no dates it applies to whatever period Safe to spend is showing. “Total” is divided evenly across the dates; “Per day” is added for each day that overlaps the period."}),
    lab("Notes (optional)"),t("textarea",{onFocus:kb.onFocus,autoComplete:"off",value:form.note||"",rows:3,maxLength:400,onChange:e=>sForm({...form,note:e.target.value}),placeholder:"e.g. client, invoice number, when it will arrive",style:{...lnInp(),resize:"none",lineHeight:1.45}}),
    t("div",{style:{height:8}})]})
  :o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Special income"}),
    t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 12px",lineHeight:1.5},children:"Extra income you want counted in the per-day numbers on Home (Safe to spend today). It is added to income there only — it isn't logged as a transaction, so don't also log the same money as income."}),
    list.length===0&&t("div",{style:{padding:"16px 0",fontSize:13,color:c.tm},children:"Nothing added yet."}),
    ...list.map((it,i)=>o("div",{key:it.id,className:"f ia jb",style:{padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none",gap:8,opacity:it.on===false?.5:1},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx},children:it.name}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:desc(it)}),it.note&&t("div",{style:{fontSize:12,color:c.td,marginTop:3,lineHeight:1.4,whiteSpace:"pre-wrap",wordBreak:"break-word"},children:"📝 "+it.note})]}),
      o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[
        t("button",{onClick:()=>save(list.map(x=>x.id===it.id?{...x,on:x.on===false}:x)),role:"switch","aria-checked":it.on!==false,"aria-label":"Count "+it.name,className:"act90 trt",style:{width:40,height:24,borderRadius:12,border:"none",background:it.on!==false?c.ac:c.sf2,position:"relative",padding:0},children:t("span",{style:{position:"absolute",top:3,left:it.on!==false?19:3,width:18,height:18,borderRadius:9,background:it.on!==false?"#0a0a0a":c.tm,transition:"left .2s"}})}),
        t("button",{onClick:()=>sForm({...it,amount:String(it.amount),from:it.from||"",to:it.to||"",note:it.note||""}),"aria-label":"Edit",className:"act90 trt",style:{width:30,height:30,borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:c.tx,fontSize:13},children:"✎"}),
        t("button",{onClick:()=>save(list.filter(x=>x.id!==it.id)),"aria-label":"Delete",className:"act90 trt",style:{width:30,height:30,borderRadius:8,border:`1px solid ${c.brs}`,background:"transparent",color:c.tm,fontSize:13},children:"×"})]})]}))]})});
}
function SpecialIncomeRow({data,persist,variant,has,linkCol}){
  const[open,sOpen]=useState(false),n=((data.calculators||{}).specialIncome||[]).filter(x=>x.on!==false).length;
  return o(Fragment,{children:[
    variant==="link"?t("button",{onClick:e=>{e.stopPropagation();sOpen(true)},className:"act95 trt",style:{alignSelf:"flex-start",background:"transparent",border:"none",padding:"2px 0",fontSize:13,fontWeight:600,color:linkCol||c.ac,fontFamily:'var(--tf)'},children:has||n?"✎ Manage special income":"＋ Add special income"})
    :o("button",{onClick:()=>sOpen(true),className:"w100 f ia jb trc act95",style:{gap:12,padding:"14px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,marginBottom:12,color:"inherit",textAlign:"left"},children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{fontSize:20},children:"🎁"}),o("div",{children:[t("div",{style:{fontSize:14,fontWeight:600,color:c.tx},children:"Special income"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:n?n+" active · counted in Safe to spend":"Add extra income for the per-day numbers"})]})]}),t("span",{style:{color:c.tm,fontSize:18},children:"›"})]}),
    open&&t(SpecialIncomeSheet,{data,persist,onClose:()=>sOpen(false)})]});
}
// Safe to spend for a period: income left after fixed costs, spending, card bills and savings,
// spread over the days left. Shared by Home and Summary. Card bills and savings use the calendar month.
function safeTodayOf(data,periodStart,periodEnd){const expenses=(data.expenses||[]).filter(e=>!e.archived),recurring=(data.recurring||[]).filter(r=>!r.stopped);
const n0=new Date(),y0=n0.getFullYear(),m0=n0.getMonth();
const cardPayMonth=expenses.filter(e=>{if(e.type!=="card-payment")return false;const d=new Date(e.date);return d.getFullYear()===y0&&d.getMonth()===m0}).reduce((s,e)=>_ad(s,e.amount),0);
const savingsMonth=savNetIn(expenses,new Date(y0,m0,1).getTime(),new Date(y0,m0+1,1).getTime());
const DAY=864e5,now=Date.now();const periodDays=Math.max(1,Math.round((periodEnd-periodStart)/DAY));const daysLeft=Math.max(1,Math.ceil((periodEnd-now)/DAY));const daysElapsed=Math.max(1,periodDays-daysLeft);const nd=new Date();const dim=new Date(nd.getFullYear(),nd.getMonth()+1,0).getDate();const income=expenses.filter(e=>e.type==="income"&&e.date>=periodStart&&e.date<periodEnd).reduce((s,e)=>_ad(s,e.amount),0);const special=spInPeriod((data.calculators||{}).specialIncome,periodStart,periodEnd),incomeAll=income+special;const inP=expenses.filter(e=>e.type==="expense"&&e.date>=periodStart&&e.date<periodEnd);const grossSpent=inP.reduce((s,e)=>s+e.amount-lentAmt(e),0);const reimb=inP.filter(e=>e.reimbursedBy).reduce((s,e)=>s+(e.reimbursedAmount??e.amount),0);const spent=Math.max(0,grossSpent-reimb);const recurringSpent=inP.filter(e=>e.source==="recurring").reduce((s,e)=>s+Math.max(0,e.amount-(e.reimbursedBy?(e.reimbursedAmount??e.amount):0)),0);const variableSpent=Math.max(0,spent-recurringSpent);const monthlyRecurring=recurring.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);const fixedPerDay=monthlyRecurring/dim;const fixedForPeriod=fixedPerDay*periodDays;
// Card bill payments and net savings movement are pinned to the current calendar month
// (cardPayMonth/savingsMonth, computed above) rather than the selected Mo/Qtr/6M/Yr period,
// same as their rows on the summary card. To fold a calendar-month figure into a
// period-length total without diluting it when a wider period is selected, treat it as a
// daily rate over the current month's day count (dim) and scale that rate by periodDays —
// exactly how fixedPerDay/fixedForPeriod already turn a monthly recurring total into a
// period total above. A net savings withdrawal (savingsMonth negative) correctly *adds*
// back to what's available, since it's money returning to what's spendable.
const cardPayPerDay=cardPayMonth/dim;const cardPayForPeriod=cardPayPerDay*periodDays;
const savingsPerDay=savingsMonth/dim;const savingsForPeriod=savingsPerDay*periodDays;
const available=incomeAll-fixedForPeriod-variableSpent-cardPayForPeriod-savingsForPeriod;const incPerDay=income/periodDays;const specialPerDay=special/periodDays;const spentPerDay=variableSpent/daysElapsed;const netPerDay=incPerDay+specialPerDay-fixedPerDay-spentPerDay-cardPayPerDay-savingsPerDay;const show=incomeAll>0||monthlyRecurring>0||spent>0;return show?{val:available/daysLeft,available,income:incomeAll,incLogged:income,special,specialPerDay,fixedForPeriod,variableSpent,cardPayPerDay,savingsPerDay,incPerDay,fixedPerDay,spentPerDay,netPerDay,daysLeft,periodDays,monthlyRecurring}:null}
// --- Home shortcut row: one row of circles that scrolls sideways; you pick and order them (data.homeShortcuts) ---
// g = group in the Edit sheet. e = emoji instead of an icon. Keys starting "g_" are category circles:
// tapping one fans its tools out in an arc (HomeFan). "g_off" is a saved marker: you removed them all.
const HOME_GRPS=["g_money","g_debt","g_save","g_spend"];
const HOME_SC_DEF=["search","paste","scan","planner","playbook","cards","loans","summary","goals","salary",...HOME_GRPS];
const HOME_SC={
  search:{l:"Search",I:()=>Srch,col:()=>c.ac,g:"Basics"},
  paste:{l:"Smart paste",I:()=>Clp,col:()=>c.mt,g:"Basics"},scan:{l:"Scan",I:()=>Camera,col:()=>c.ac,g:"Basics"},
  photos:{l:"Photo sorter",I:()=>ImgIc,col:()=>c.lv,view:"photoSort",g:"Basics"},
  widget:{l:"Widget",I:()=>LayoutDash,col:()=>c.sk,view:"widget",g:"Basics"},
  planner:{l:"Planner",I:()=>PLN_IC.cal.I,col:()=>c.ac,view:"planner",g:"Basics"},
  playbook:{l:"Playbook",I:()=>PLN_IC.book.I,col:()=>c.mt,view:"playbook",g:"Basics"},
  summary:{l:"Summary",I:()=>LayoutDash,col:()=>c.lv,view:"summary",g:"Basics"},salary:{l:"Salary",I:()=>IcBriefcase,col:()=>c.mt,view:"payslips",g:"Basics"},
  cards:{l:"Cards",I:()=>CC,col:()=>c.sk,view:"cards",g:"Debt"},loans:{l:"Loans",I:()=>TrendingDown,col:()=>c.co,view:"loanTracker",g:"Debt"},
  debtPlan:{l:"Debt plan",I:()=>Zap,col:()=>c.co,view:"debtPlan",g:"Debt"},las:{l:"LAS",I:()=>IcFile,col:()=>c.co,view:"las",g:"Debt"},
  loanFlow:{l:"Where it went",I:()=>IcCompass,col:()=>c.co,view:"loanFlow",g:"Debt"},
  refunds:{l:"Refunds",I:()=>UndoI,col:()=>c.gd,g:"Money back"},
  diary:{l:"Owed to you",I:()=>IcUsers,col:()=>c.gd,view:"diary",g:"Money back"},reimb:{l:"Reimburse",I:()=>IcReceipt,col:()=>c.gd,view:"stats",g:"Money back"},
  cashback:{l:"Cashback",I:()=>Sparkles,col:()=>c.gd,view:"cashback",g:"Money back"},
  goals:{l:"Goals",I:()=>Target,col:()=>c.mt,view:"goals",g:"Saving"},savings:{l:"Savings",I:()=>Award,col:()=>c.sk,view:"savings",g:"Saving"},
  wealth:{l:"Wealth",I:()=>TrendingUp,col:()=>c.mt,view:"wealthTracker",g:"Saving"},netWorth:{l:"Net worth",I:()=>IcChart,col:()=>c.mt,view:"netWorth",g:"Saving"},
  invest:{l:"Investments",I:()=>IcSprout,col:()=>c.mt,view:"investments",g:"Saving"},goalInvest:{l:"Goal invest",I:()=>Star,col:()=>c.mt,view:"goalInvest",g:"Saving"},
  budget:{l:"Budget",I:()=>Wallet,col:()=>c.gd,view:"budgetCalc",g:"Spending"},bills:{l:"Bills",I:()=>Bell,col:()=>c.lv,view:"bills",g:"Spending"},
  subs:{l:"Subs",I:()=>Rpt,col:()=>c.lv,view:"recurring",g:"Spending"},catBud:{l:"Cat budgets",I:()=>Tag,col:()=>c.lv,view:"categoryBudgets",g:"Spending"},
  groceries:{l:"Groceries",I:()=>IcCart,col:()=>c.lv,view:"groceries",g:"Spending"},subAudit:{l:"Sub audit",I:()=>Srch,col:()=>c.lv,view:"subAudit",g:"Spending"},
  tips:{l:"Health tips",I:()=>Lightbulb,col:()=>c.lv,view:"tips",g:"Spending"},
  g_money:{l:"Money back",I:()=>IcCoins,col:()=>c.gd,g:"Categories",fan:["refunds","diary","reimb","cashback"]},
  g_debt:{l:"Debt",I:()=>IcLandmark,col:()=>c.co,g:"Categories",fan:["loans","cards","debtPlan","las","loanFlow"]},
  g_save:{l:"Saving",I:()=>IcPiggy,col:()=>c.mt,g:"Categories",fan:["goals","savings","netWorth","wealth","invest","goalInvest"]},
  g_spend:{l:"Spending",I:()=>IcPie,col:()=>c.lv,g:"Categories",fan:["subs","budget","catBud","bills","groceries","subAudit","tips"]}
};
// Your names and tool lists for the category circles (data.homeGroups), over the defaults above.
// A tool sits in one category at most; moving it saves all four lists together (homeGrpSave).
const homeGrp=(d,k)=>{const u=d&&d.homeGroups&&d.homeGroups[k],D=HOME_SC[k];
  const fan=(u&&Array.isArray(u.fan)?u.fan:D.fan).filter(f=>HOME_SC[f]&&!HOME_SC[f].fan);return{...D,l:(u&&u.l&&u.l.trim())||D.l,fan}};
const homeGrpAll=d=>Object.fromEntries(HOME_GRPS.map(g=>{const G=homeGrp(d,g);return[g,{l:G.l,fan:G.fan}]}));
const homeScOf=(d,k)=>HOME_SC[k]&&HOME_SC[k].fan?homeGrp(d,k):HOME_SC[k];
// Saved rows from before categories existed get the category circles added at the end.
const homeScKeys=d=>{const s=Array.isArray(d.homeShortcuts)&&d.homeShortcuts.length?d.homeShortcuts:null;if(!s)return HOME_SC_DEF;
  const k=s.some(x=>x.startsWith("g_"))?[...s]:[...s,...HOME_GRPS];
  // Rows saved before Salary existed gain it just before the categories; "salary_off" = you removed it.
  if(!k.includes("salary")&&!k.includes("salary_off")){const i=k.findIndex(x=>x.startsWith("g_"));k.splice(i<0?k.length:i,0,"salary")}
  // The Planner joins them in third place; "planner_off" = you removed it.
  if(!k.includes("planner")&&!k.includes("planner_off"))k.splice(Math.min(2,k.length),0,"planner");
  // So does the Playbook, next to it; "playbook_off" = you removed it.
  if(!k.includes("playbook")&&!k.includes("playbook_off")){const i=k.indexOf("planner");k.splice(i<0?Math.min(2,k.length):i+1,0,"playbook")}
  // Search opens the row; "search_off" = you removed it.
  if(!k.includes("search")&&!k.includes("search_off"))k.unshift("search");
  return k.filter(x=>HOME_SC[x])};
const homeScIcon=(S,size)=>S.e?t("span",{style:{fontSize:Math.round(size*1.05),lineHeight:1},children:S.e}):t(S.I(),{size});
let _hscPos=0; // where the row was scrolled to, so coming back to Home doesn't jump
// Live line under each circle; warn = something needs you (shown in red).
function homeScSubs(data,upiDot,cDue){
  const cur=data.currency,now=Date.now(),out={};
  out.search={s:"Find a tool"};out.paste=upiDot?{s:"New receipt"}:{s:"SMS or note"};out.scan={s:"One or many"};{const n=phOf(data).items.length;out.widget={s:data.widget&&data.widget.sent?"Update it":"For iPhone"};out.photos={s:n?`${n} to check`:"Many at once"}}
  const due=(cDue||[]).reduce((a,x)=>a+x.cycle.outstanding,0);out.cards={s:due>0?fs(due,cur)+" due":"Card dues"};
  let late=0,next=null;
  for(const L of data.loanTracker||[]){if(L.direction==="lent")continue;try{const st=loanState(L);if(st.closed)continue;late+=st.overdue.length;
    if(st.next&&(!next||st.next.due<next.due))next=st.next}catch(e){}}
  out.loans=late?{s:`${late} EMI${late===1?"":"s"} overdue`,warn:true}:next?{s:`${fs(next.emi,cur)} · ${new Date(next.due).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}`}:{s:"Add a loan"};
  const d=new Date(),m0=new Date(d.getFullYear(),d.getMonth(),1).getTime();
  const spent=(data.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&e.date>=m0&&e.date<=now).reduce((a,e)=>a+netAmt(e),0);
  out.summary={s:`${fs(spent,cur)} in ${d.toLocaleDateString("en-GB",{month:"short"})}`};
  const gs=data.goals||[],gDone=gs.filter(g=>(g.currentBalance||0)>=(g.target||1)).length,gLate=gs.filter(g=>g.deadline&&g.deadline<now&&(g.currentBalance||0)<(g.target||1)).length;
  out.goals=!gs.length?{s:"Set a goal"}:gLate?{s:`${gLate} overdue`,warn:true}:{s:`${gDone} of ${gs.length} done`};
  out.planner=plnHomeSub(data);out.playbook=mgHomeSub(data);
  const slip=psLive(psOf(data))[0];out.salary={s:slip?`${fs(psTotals(slip).net,cur)} · ${psMon(slip.ym).slice(0,3)}`:"Add payslip"};
  out.budget={s:"This month"};out.debtPlan={s:"Payoff plan"};out.wealth={s:"Portfolio"};out.bills={s:"Due dates"};out.savings={s:"Pots · moves"};
  out.las={s:"Pledged shares"};out.loanFlow={s:"Loan money"};out.cashback={s:"Card rewards"};out.netWorth={s:"Assets − debts"};
  out.goalInvest={s:"SIP for goals"};out.catBud={s:"Per category"};out.groceries={s:"Trips · items"};out.subAudit={s:"Cut waste"};out.tips={s:"Health check"};
  const owed=(data.ledger||[]).reduce((a,p)=>{const b=(p.entries||[]).reduce((s,e)=>s+((e.kind==="gave"||e.kind==="repaid")?e.amount:-e.amount),0);return a+(b>0?b:0)},0);
  out.diary=owed>0?{s:fs(owed,cur)+" owed"}:{s:"Lending diary"};
  const rb=(data.expenses||[]).filter(e=>e.type==="expense"&&e.reimbursable&&!e.reimbursedBy);
  const rfP=(data.expenses||[]).filter(e=>e.type==="expense"&&e.refundPending&&!e.reimbursedBy),rfS=rfP.reduce((a,e)=>a+(e.refundPending.amount||0),0);
  const rfOld=rfP.some(e=>now-(e.refundPending.since||e.date)>14*864e5);
  out.refunds=rfP.length?{s:fs(rfS,cur)+" pending",warn:rfOld}:{s:"Returns · cancels"};
  out.reimb=rb.length?{s:`${rb.length} waiting`}:{s:"All settled"};
  const rec=(data.recurring||[]).filter(r=>!r.stopped);out.subs={s:rec.length?`${rec.length} active`:"Recurring"};
  const iv=(data.investments||[]).length;out.invest={s:iv?`${iv} holding${iv===1?"":"s"}`:"Add one"};
  // A category circle turns red when any tool in it needs you.
  for(const g of HOME_GRPS){const f=homeGrp(data,g).fan,bad=f.filter(k=>out[k]&&out[k].warn).length;
    out[g]=!f.length?{s:"Tap to fill"}:bad?{s:`${bad} need${bad===1?"s":""} you`,warn:true}:{s:`${f.length} tool${f.length===1?"":"s"}`}}
  return out;
}
// Pending refunds first, then those received, newest first.
const homeRefunds=d=>(d.expenses||[]).filter(e=>e.type==="expense"&&(e.refunded||e.refundPending))
  .sort((a,b)=>(!!b.refundPending&&!b.reimbursedBy)-(!!a.refundPending&&!a.reimbursedBy)||b.date-a.date);
function HomeShortcuts({data,persist,onView,onFlt,upiDot,onUpi,onScan,cDue}){
  const ref=useRef(null),[edit,sEdit]=useState(false),[fan,sFan]=useState(null),[gEd,sGEd]=useState(null),[find,sFind]=useState(false);
  const keys=homeScKeys(data);
  const subs=useMemo(()=>homeScSubs(data,upiDot,cDue),[data.loanTracker,data.expenses,data.goals,data.currency,data.ledger,data.homeGroups,data.recurring,data.investments,data.payslips,data.bills,data.accounts,data.cards,data.savingsAuto,data.upcomingExpenses,data.calculators,data.savingsPots,data.financeProfile,data.photoSort,data.widget,upiDot,cDue]);
  // Edge fades follow the scroll position. Work happens at most once a frame, only flips two attributes,
  // and never re-renders, so the scroll stays on the compositor and keeps its momentum.
  React.useLayoutEffect(()=>{const el=ref.current;if(!el)return;el.scrollLeft=_hscPos;let raf=0;
    const upd=()=>{raf=0;const l=el.scrollLeft>2?"1":"0",r=el.scrollLeft+el.clientWidth<el.scrollWidth-2?"1":"0";
      if(el.dataset.l!==l)el.dataset.l=l;if(el.dataset.r!==r)el.dataset.r=r;_hscPos=el.scrollLeft};
    const on=()=>{if(!raf)raf=requestAnimationFrame(upd)};upd();
    el.addEventListener("scroll",on,{passive:true});const ro=typeof ResizeObserver!=="undefined"?new ResizeObserver(on):null;if(ro)ro.observe(el);
    return()=>{el.removeEventListener("scroll",on);if(ro)ro.disconnect();if(raf)cancelAnimationFrame(raf)}},[keys.join()]);
  const go=k=>(wgUsed(k),k==="search")?sFind(true):k==="paste"?(upiDot&&onUpi?onUpi():(window.__pm="paste",onView("add"))):k==="scan"?onScan():k==="refunds"?onFlt&&onFlt({title:"Refunds",items:homeRefunds(data)}):HOME_SC[k].fan?(homeGrp(data,k).fan.length?sFan(k):sGEd(k)):onView(HOME_SC[k].view);
  const item=(k,l,I,col,s,warn,onClick,dot,grp)=>t("button",{key:k,onClick,"data-sc":k,"aria-label":dot?"smart paste (UPI receipt waiting)":undefined,className:"hsc-it",
    style:{display:"flex",flexDirection:"column",alignItems:"center",gap:6,padding:"6px 2px 4px",background:"transparent",border:"none",color:"inherit",textAlign:"center",minWidth:0},children:[
    o("span",{className:"hsc-ic r f ia jc"+(c.aurora?"":" neu-circ"),style:{width:54,height:54,borderRadius:999,background:c.sfg,boxShadow:c.aurora?cardSh():undefined,color:col,position:"relative",flexShrink:0},
      children:[t(I,{size:22}),dot&&t("span",{className:"sp-dot","aria-hidden":"true",style:{top:2,right:2}}),
        // Category circle: a small badge with how many tools it holds; red when one needs you.
        grp!=null&&t("span",{"data-badge":k,"aria-hidden":"true",className:"f ia jc",style:{position:"absolute",top:-2,right:-2,minWidth:20,height:20,padding:"0 5px",borderRadius:999,
          background:warn?c.ro:col,color:"#fff",fontSize:12,fontWeight:700,boxShadow:`0 0 0 2px ${c.bg}`,boxSizing:"border-box"},children:grp})]}),
    t("span",{className:"tru",style:{fontSize:13,fontWeight:600,color:c.tx,maxWidth:"100%"},children:l}),
    t("span",{className:"tru","data-sub":k,style:{fontSize:12,color:warn?c.ro:c.tm,marginTop:-4,maxWidth:"100%"},children:s})]});
  return o(Fragment,{children:[
    o("div",{ref,className:"hsc",role:"list","data-home":"shortcuts",style:{margin:`0 -${GUT}px`,padding:`0 ${GUT}px 2px`,scrollPaddingInline:GUT},children:[
      ...keys.map(k=>{const S=homeScOf(data,k),sb=subs[k]||{s:""};return item(k,S.l,S.e?()=>homeScIcon(S,22):S.I(),S.col(),sb.s,sb.warn,()=>go(k),k==="paste"&&upiDot,S.fan?S.fan.length:null)}),
      item("edit","Edit",Pencil,c.tm,"Shortcuts",false,()=>sEdit(true))]}),
    find&&t(HomeFindDial,{data,keys,subs,onClose:()=>sFind(false),onPick:k=>{sFind(false);go(k)}}),
    edit&&t(HomeScSheet,{data,keys,persist,onClose:()=>sEdit(false)}),
    gEd&&t(HomeGrpSheet,{data,k:gEd,persist,onClose:()=>sGEd(null)}),
    fan&&t(HomeFan,{k:fan,G:homeGrp(data,fan),subs,onClose:()=>sFan(null),onPick:f=>{sFan(null);go(f)}})]});
}
// Search icon: finds any option of the row by name, also the tools inside categories and those not on Home.
const HOME_FIND={widget:"iphone home screen scriptable update",paste:"sms upi message receipt",scan:"photo bill camera receipt",photos:"photo image gallery scan many read bills",planner:"month calendar plan",playbook:"book tax advice calculator",summary:"report overview",salary:"payslip pay slip income",
  cards:"credit card due statement",loans:"emi loan borrow",debtPlan:"payoff repay",las:"pledge shares loan against",loanFlow:"loan money used",refunds:"return cancel",diary:"lending diary lent borrow friend",
  reimb:"reimbursement office claim",cashback:"reward points",goals:"target save",savings:"pot fund",wealth:"portfolio zerodha stock",netWorth:"assets",invest:"mutual fund fd gold sip",goalInvest:"sip",
  budget:"limit monthly planner",bills:"electricity due reminder",subs:"recurring subscription netflix rent",catBud:"category limit",groceries:"kirana vegetables milk shop list",subAudit:"subscription waste unused",tips:"health score"};
function homeFind(data,keys,q){
  const words=q.toLowerCase().split(/\s+/).filter(Boolean),all=[...keys,...Object.keys(HOME_SC).filter(k=>!keys.includes(k))].filter(k=>k!=="search");
  const hit=k=>{const l=homeScOf(data,k).l.toLowerCase(),x=(" "+l+" "+(HOME_FIND[k]||""));return !words.every(w=>x.includes(" "+w))?0:l.startsWith(words[0]||"")?3:words.every(w=>(" "+l).includes(" "+w))?2:1};
  return all.map((k,i)=>({k,i,r:words.length?hit(k):1})).filter(x=>x.r).sort((a,b)=>b.r-a.r||a.i-b.i).map(x=>x.k);
}
// What the dial suggests before you type: what needs you, then what you opened from here most, then row order.
const HOME_USE_K="etp-find-use",homeUse=()=>{try{return JSON.parse(localStorage.getItem(HOME_USE_K))||{}}catch(e){return{}}};
const homeRec=(L,subs)=>{const u=homeUse();return L.map((k,i)=>({k,i,w:subs[k]&&subs[k].warn&&!HOME_SC[k].fan?1:0,u:u[k]||0})).sort((a,b)=>b.w-a.w||b.u-a.u||a.i-b.i).map(x=>x.k)};
// The search dial: a round plate with the search in its middle and up to eight options around it. Home stays in view.
function HomeFindDial({data,keys,subs,onClose,onPick}){
  const[q,sQ]=useState(""),[pg,sPg]=useState(0),[open,sOpen]=useState(false),shut=useRef(false),N=8;
  const calm=typeof matchMedia!=="undefined"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const found=homeFind(data,keys,q),res=q.trim()?found:homeRec(found,subs),pages=Math.max(1,Math.ceil(res.length/N)),p=Math.min(pg,pages-1),L=res.slice(p*N,p*N+N);
  const S=Math.min(356,window.innerWidth-16),R=S/2-50,mid=126;
  const at=useMemo(()=>{const e=document.querySelector('[data-sc="search"] .hsc-ic'),b=e&&e.getBoundingClientRect(),top=Math.max(64,Math.min((b?b.top:200)-40,window.innerHeight-S-110)),left=(window.innerWidth-S)/2;
    return{top,left,o:b?`${b.left+b.width/2-left}px ${b.top+b.height/2-top}px`:"50% 50%"}},[]);
  const close=k=>{if(shut.current)return;shut.current=true;if(k)try{const u=homeUse();u[k]=(u[k]||0)+1;localStorage.setItem(HOME_USE_K,JSON.stringify(u))}catch(e){}
    sOpen(false);setTimeout(()=>k?onPick(k):onClose(),calm?0:170)};
  useEffect(()=>{const r=requestAnimationFrame(()=>sOpen(true)),kd=e=>{if(e.key==="Escape")close()};window.addEventListener("keydown",kd);return()=>{cancelAnimationFrame(r);window.removeEventListener("keydown",kd)}},[]);
  const spring="cubic-bezier(.34,1.4,.64,1)",white=c.aurora?"#fff":c.onAc||c.bg;
  return createPortal(o("div",{role:"dialog","aria-label":"Search options","data-home":"find",onClick:()=>close(),style:{position:"fixed",inset:0,zIndex:96,background:open?"rgba(10,12,30,.34)":"rgba(10,12,30,0)",transition:calm?"none":"background .2s"},children:[
    o("div",{onClick:e=>e.stopPropagation(),style:{position:"absolute",left:at.left,top:at.top,width:S,height:S,borderRadius:"50%",background:c.sf,boxShadow:`0 18px 50px rgba(10,12,40,.38),inset 0 0 0 1px ${c.brs}`,
      transformOrigin:at.o,transform:open?"scale(1)":"scale(.12)",opacity:open?1:0,transition:calm?"none":`transform .34s ${spring},opacity .16s`},children:[
      t("span",{"aria-hidden":"true",style:{position:"absolute",left:S/2-R,top:S/2-R,width:R*2,height:R*2,boxSizing:"border-box",borderRadius:"50%",border:`1.5px dashed ${c.ac}44`}}),
      ...L.map((k,i)=>{const a=(-90+i*360/L.length)*Math.PI/180,S2=homeScOf(data,k),sb=subs[k]||{s:""};return o("button",{key:k+p,"data-find":k,title:sb.s,"aria-label":S2.l+(sb.s?", "+sb.s:""),onClick:()=>close(k),className:"act90",
        style:{position:"absolute",left:S/2+Math.cos(a)*R-47,top:S/2+Math.sin(a)*R-34,width:94,height:68,padding:0,border:"none",background:"transparent",color:"inherit",textAlign:"center",
          animation:calm?"none":`hfd .3s ${spring} ${i*22}ms both`},children:[
          o("span",{className:"f ia jc",style:{width:48,height:48,margin:"0 auto",borderRadius:"50%",background:c.sfg,color:S2.col(),position:"relative",boxShadow:`0 3px 10px rgba(20,24,60,.16),inset 0 0 0 1px ${c.brs}`},children:[homeScIcon(S2,21),
            sb.warn&&t("span",{"aria-hidden":"true",style:{position:"absolute",top:1,right:1,width:10,height:10,borderRadius:"50%",background:c.ro,boxShadow:`0 0 0 2px ${c.sfg}`}})]}),
          t("span",{className:"tru",style:{display:"inline-block",maxWidth:94,marginTop:3,padding:"0 4px",boxSizing:"border-box",borderRadius:6,background:c.sf,fontSize:12,fontWeight:600,color:c.tx},children:S2.l})]})}),
      o("div",{style:{position:"absolute",left:(S-mid)/2,top:(S-mid)/2,width:mid,height:mid,borderRadius:"50%",background:c.aurora?`linear-gradient(135deg,${c.g1},${c.g2} 55%,${c.g3})`:c.ac,color:white,textAlign:"center",boxShadow:`0 8px 22px ${(c.g2||c.ac)}66`},children:[
        t("span",{"aria-hidden":"true",style:{position:"absolute",left:0,right:0,top:15,display:"flex",justifyContent:"center"},children:t(Srch,{size:18})}),
        t("input",{value:q,onChange:e=>{sQ(e.target.value);sPg(0)},onKeyDown:e=>{if(e.key==="Enter"&&q.trim()&&res.length)close(res[0])},placeholder:"Search","aria-label":"Search options",className:"hfd-in",enterKeyHint:"go",
          style:{position:"absolute",left:6,right:6,top:36,width:mid-12,height:44,boxSizing:"border-box",background:"transparent",border:"none",outline:"none",boxShadow:"none",color:white,caretColor:white,textAlign:"center",fontSize:17,fontWeight:600,fontFamily:"var(--tf)",padding:"0 6px"}}),
        pages>1?t("button",{onClick:()=>sPg((p+1)%pages),"aria-label":`More options, ${p+1} of ${pages}`,className:"act90",style:{position:"absolute",left:28,right:28,top:78,height:44,border:"none",background:"transparent",color:white,fontSize:13,fontWeight:600},children:`More ${p+1}/${pages}`})
          :t("span",{role:"status",style:{position:"absolute",left:14,right:14,top:82,fontSize:12,lineHeight:1.3},children:!res.length?"Not found":q.trim()?`${res.length} found`:""})]})]})]}),document.body);
}
// Pick which circles show and their order. Saved with your data straight away.
function HomeScSheet({data,keys,persist,onClose}){
  const[gEd,sGEd]=useState(null);
  // With no category circle left, "g_off" is saved so they are not added back (see homeScKeys).
  const save=k=>persist({homeShortcuts:k&&[...k,...(k.some(x=>x.startsWith("g_"))?[]:["g_off"]),...["salary","planner","playbook","search"].filter(x=>!k.includes(x)).map(x=>x+"_off")]}),all=Object.keys(HOME_SC),off=all.filter(k=>!keys.includes(k));
  const move=(i,d)=>{const k=[...keys],j=i+d;if(j<0||j>=k.length)return;[k[i],k[j]]=[k[j],k[i]];save(k)};
  const sym={"Move up":"↑","Move down":"↓",Remove:"−",Add:"+"};
  const btn=(lab,f,dis)=>t("button",{onClick:f,disabled:dis,"aria-label":lab,className:"act90 trt",
    style:{width:36,height:36,borderRadius:12,border:"none",background:c.sf2,color:dis?c.tm:c.tx,opacity:dis?.4:1,fontSize:15,fontWeight:700},children:sym[lab]});
  const row=(k,i,on)=>{const S=homeScOf(data,k);return o("div",{key:k,"data-scrow":k,className:"f ia",style:{gap:10,padding:"10px 0",borderTop:`1px solid ${c.brs}`},children:[
    t("span",{className:"r f ia jc",style:{width:36,height:36,borderRadius:999,background:c.sf2,color:S.col(),flexShrink:0},children:homeScIcon(S,17)}),
    o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:S.l}),
      S.fan&&t("div",{className:"tru",style:{fontSize:12,color:c.tm},children:S.fan.map(f=>HOME_SC[f].l).join(" · ")||"Empty"})]}),
    S.fan&&t("button",{onClick:()=>sGEd(k),"aria-label":"Edit category",className:"act90 trt",
      style:{width:36,height:36,borderRadius:12,border:"none",background:c.sf2,color:c.ac,flexShrink:0},children:t("span",{className:"f ia jc",children:t(Pencil,{size:15})})}),
    on&&btn("Move up",()=>move(i,-1),i===0),on&&btn("Move down",()=>move(i,1),i===keys.length-1),
    on?btn("Remove",()=>save(keys.filter(x=>x!==k)),keys.length<=1):btn("Add",()=>save([...keys,k]))]})};
  return t(Sht,{onClose,children:o("div",{"data-home":"scsheet",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Home shortcuts"}),
    t("div",{style:{fontSize:13,color:c.td,margin:"4px 0 12px"},children:"Choose the circles under the hero and their order. Category circles open their tools in a fan."}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"On Home"}),...keys.map((k,i)=>row(k,i,true)),
    ...homeScSecs(data).flatMap(([g,inG])=>{const ks=off.filter(inG);return ks.length?[t("div",{key:"h"+g,style:{fontSize:12,color:c.tm,marginTop:16},children:g}),...ks.map((k,i)=>row(k,i,false))]:[]}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[
      t("button",{onClick:()=>save(null),className:"f1 act95 trt",style:{padding:"13px 0",borderRadius:999,border:"none",background:c.sf2,color:c.tx,fontSize:15,fontWeight:600},children:"Reset"}),
      t("button",{onClick:onClose,className:"f1 act95 trt",style:{padding:"13px 0",borderRadius:999,border:"none",background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:15,fontWeight:600},children:"Done"})]}),
    gEd&&t(HomeGrpSheet,{data,k:gEd,persist,onClose:()=>sGEd(null)})]})});
}
// Edit sheet sections: Basics, the category circles, each category's tools (under your names), the rest.
function homeScSecs(d){const G=homeGrpAll(d),inAny=k=>HOME_GRPS.some(g=>G[g].fan.includes(k));
  return [["Basics",k=>HOME_SC[k].g==="Basics"],["Categories",k=>!!HOME_SC[k].fan],...HOME_GRPS.map(g=>[G[g].l,k=>G[g].fan.includes(k)]),
    ["Other",k=>HOME_SC[k].g!=="Basics"&&!HOME_SC[k].fan&&!inAny(k)]]}
// One category: rename it, order its tools, take tools out, or move tools in from another category.
function HomeGrpSheet({data,k,persist,onClose}){
  const all=homeGrpAll(data),G=all[k],col=HOME_SC[k].col(),[nm,sNm]=useState(G.l);
  const save=nx=>persist({homeGroups:nx});
  const setFan=(g,fan)=>({...all,[g]:{...all[g],fan}});
  const move=(i,d)=>{const f=[...G.fan],j=i+d;if(j<0||j>=f.length)return;[f[i],f[j]]=[f[j],f[i]];save(setFan(k,f))};
  const take=f=>save(setFan(k,G.fan.filter(x=>x!==f)));
  const bring=f=>{const nx={...all};for(const g of HOME_GRPS)nx[g]={...nx[g],fan:nx[g].fan.filter(x=>x!==f)};nx[k]={...nx[k],fan:[...nx[k].fan,f]};save(nx)};
  const rename=v=>{sNm(v);save({...all,[k]:{...G,l:v.slice(0,24)}})};
  const where=f=>{const g=HOME_GRPS.find(g=>g!==k&&all[g].fan.includes(f));return g?"In "+all[g].l:"Not in a category"};
  const btn=(lab,sym,f,dis)=>t("button",{onClick:f,disabled:dis,"aria-label":lab,className:"act90 trt",
    style:{width:36,height:36,borderRadius:12,border:"none",background:c.sf2,color:dis?c.tm:c.tx,opacity:dis?.4:1,fontSize:15,fontWeight:700,flexShrink:0},children:sym});
  const row=(f,sub,acts)=>{const S=HOME_SC[f];return o("div",{key:f,"data-grow":f,className:"f ia",style:{gap:10,padding:"10px 0",borderTop:`1px solid ${c.brs}`},children:[
    t("span",{className:"r f ia jc",style:{width:36,height:36,borderRadius:999,background:c.sf2,color:S.col(),flexShrink:0},children:homeScIcon(S,17)}),
    o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:S.l}),sub&&t("div",{className:"tru",style:{fontSize:12,color:c.tm},children:sub})]}),...acts]})};
  const others=Object.keys(HOME_SC).filter(f=>!HOME_SC[f].fan&&HOME_SC[f].g!=="Basics"&&!G.fan.includes(f));
  return t(Sht,{onClose,children:o("div",{"data-home":"grpsheet",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Edit category"}),
    t("div",{style:{fontSize:13,color:c.td,margin:"4px 0 14px"},children:"Rename it and choose its tools. Adding a tool from another category moves it here."}),
    t(FI,{label:"Name",value:nm,onChange:rename,placeholder:HOME_SC[k].l}),
    t("div",{style:{fontSize:12,color:col,marginTop:18,fontWeight:600},children:`In ${G.l} · ${G.fan.length}`}),
    G.fan.length?null:t("div",{style:{fontSize:13,color:c.tm,padding:"10px 0"},children:"No tools yet. Add some below."}),
    ...G.fan.map((f,i)=>row(f,null,[btn("Move up","↑",()=>move(i,-1),i===0),btn("Move down","↓",()=>move(i,1),i===G.fan.length-1),btn("Remove","−",()=>take(f))])),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:18},children:"Add or move here"}),
    ...others.map(f=>row(f,where(f),[btn("Add","+",()=>bring(f))])),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[
      t("button",{onClick:()=>{persist({homeGroups:null});onClose()},className:"f1 act95 trt",style:{padding:"13px 0",borderRadius:999,border:"none",background:c.sf2,color:c.tx,fontSize:15,fontWeight:600},children:"Reset all"}),
      t("button",{onClick:onClose,className:"f1 act95 trt",style:{padding:"13px 0",borderRadius:999,border:"none",background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:15,fontWeight:600},children:"Done"})]})]})});
}
// Radial fan for a category circle: its tools spring out along an arc above a glowing close button.
// Up to 5 fit; with more, drag along the arc (or scroll the wheel) and it snaps to the nearest tool.
function HomeFan({k,G,subs,onClose,onPick}){
  const items=G.fan,n=items.length,col=G.col(),VIS=5;
  const[open,sOpen]=useState(false),[off,sOff]=useState(0),[drg,sDrg]=useState(false),drag=useRef(null),shut=useRef(false);
  const vw=Math.min(window.innerWidth,640),vh=window.innerHeight,cx=vw/2,cy=Math.round(Math.min(vh*.6,vh-190));
  const R=Math.round(Math.min(150,cx-50)),step=n>VIS?45:n>1?Math.min(60,180/(n-1)):0,span=step*(Math.min(n,VIS)-1);
  const start=270-span/2,maxOff=n>VIS?(n-VIS)*step:0,clamp=v=>Math.max(0,Math.min(maxOff,v));
  const calm=typeof matchMedia!=="undefined"&&matchMedia("(prefers-reduced-motion: reduce)").matches;
  const close=f=>{if(shut.current)return;shut.current=true;sOpen(false);setTimeout(()=>f?onPick(f):onClose(),calm?0:190)};
  useEffect(()=>{const r=requestAnimationFrame(()=>sOpen(true));try{navigator.vibrate&&navigator.vibrate(8)}catch{}
    const kd=e=>{if(e.key==="Escape")close()};window.addEventListener("keydown",kd);return()=>{cancelAnimationFrame(r);window.removeEventListener("keydown",kd)}},[]);
  const angAt=e=>Math.atan2(e.clientY-cy,e.clientX-(window.innerWidth-vw)/2-cx)*180/Math.PI;
  const down=e=>{if(!maxOff)return;drag.current={a:angAt(e),o:off,x:e.clientX,y:e.clientY,moved:false}};
  const move=e=>{const d=drag.current;if(!d)return;if(!d.moved&&Math.hypot(e.clientX-d.x,e.clientY-d.y)<6)return;
    if(!d.moved){d.moved=true;sDrg(true)}let da=angAt(e)-d.a;if(da>180)da-=360;if(da<-180)da+=360;sOff(clamp(d.o-da))};
  const up=()=>{const d=drag.current;if(!d)return;if(d.moved){sDrg(false);sOff(v=>clamp(Math.round(v/step)*step));setTimeout(()=>{drag.current=null},0)}else drag.current=null};
  const wheel=e=>{if(!maxOff)return;sOff(v=>clamp(Math.round((v+(e.deltaY>0?step:-step))/step)*step))};
  const pages=maxOff?Math.round(maxOff/step)+1:0,page=step?Math.round(off/step):0,sb=subs[k]||{s:""};
  const tr=calm||drg?"none":null;
  return createPortal(o("div",{"data-fan":k,role:"dialog","aria-label":G.l,onClick:()=>{if(!(drag.current&&drag.current.moved))close()},
    onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,onWheel:wheel,
    style:{position:"fixed",inset:0,zIndex:96,touchAction:"none",background:"rgba(5,6,14,.66)",backdropFilter:"blur(10px)",WebkitBackdropFilter:"blur(10px)",
      opacity:open?1:0,transition:calm?"none":"opacity .2s ease"},children:[
    o("div",{style:{position:"absolute",top:0,bottom:0,left:"50%",width:vw,marginLeft:-vw/2},children:[
      t("svg",{width:vw,height:cy+4,style:{position:"absolute",left:0,top:0,pointerEvents:"none"},"aria-hidden":"true",
        children:t("path",{d:`M ${cx-R} ${cy} A ${R} ${R} 0 0 1 ${cx+R} ${cy}`,fill:"none",stroke:col,strokeOpacity:open?.28:0,strokeWidth:1.5,strokeDasharray:"3 7",style:{transition:"stroke-opacity .3s"}})}),
      ...items.map((f,i)=>{const S=HOME_SC[f],a=start+i*step-off,rad=a*Math.PI/180,x=Math.cos(rad)*R,y=Math.sin(rad)*R;
        const outBy=Math.max(start-a,a-(start+span),0),vis=outBy<step*.5,fade=Math.max(0,1-outBy/(step*.6)),s2=subs[f]||{s:""};
        return o("button",{key:f,"data-fan-it":f,"aria-label":S.l,tabIndex:vis?0:-1,
          onClick:e=>{e.stopPropagation();if(drag.current&&drag.current.moved)return;close(f)},
          style:{position:"absolute",left:cx-46,top:cy-38,width:92,padding:0,border:"none",background:"transparent",color:"inherit",textAlign:"center",
            pointerEvents:vis&&open?"auto":"none",opacity:open?fade:0,transform:open?`translate(${x}px,${y}px) scale(1)`:"translate(0,0) scale(.2)",
            transition:tr||`transform .42s cubic-bezier(.34,1.56,.64,1) ${i*35}ms,opacity .25s ease ${i*35}ms`},children:[
          o("span",{className:"f ia jc",style:{width:58,height:58,margin:"0 auto",borderRadius:999,background:c.sfg,color:S.col(),position:"relative",
            boxShadow:"0 8px 24px rgba(0,0,0,.35)"},children:[homeScIcon(S,22),
            s2.warn&&t("span",{"aria-hidden":"true",style:{position:"absolute",top:2,right:2,width:10,height:10,borderRadius:9,background:c.ro,boxShadow:`0 0 0 2px ${c.sfg}`}})]}),
          t("div",{className:"tru",style:{fontSize:13,fontWeight:600,color:"#F2F4FB",marginTop:6},children:S.l}),
          t("div",{className:"tru",style:{fontSize:12,color:s2.warn?"#FF9AA0":"#AEB5CF"},children:s2.s})]})}),
      t("button",{"data-fan-close":"1","aria-label":"Close",onClick:e=>{e.stopPropagation();close()},
        style:{position:"absolute",left:cx-36,top:cy-36,width:72,height:72,borderRadius:999,border:"none",color:"#fff",
          background:`linear-gradient(135deg,${c.g1||c.ac},${c.g3||col})`,boxShadow:`0 10px 30px ${(c.g2||col)}99`,
          transform:open?"rotate(0) scale(1)":"rotate(-90deg) scale(.6)",transition:calm?"none":"transform .35s cubic-bezier(.34,1.56,.64,1)"},
        children:t("span",{className:"f ia jc",children:t(X,{size:26})})}),
      o("div",{style:{position:"absolute",left:0,right:0,top:cy+50,textAlign:"center",pointerEvents:"none",opacity:open?1:0,transition:calm?"none":"opacity .3s ease .1s"},children:[
        t("div",{style:{fontSize:17,fontWeight:700,color:"#F2F4FB"},children:G.l}),
        t("div",{style:{fontSize:13,color:sb.warn?"#FF9AA0":"#AEB5CF",marginTop:2},children:maxOff?"Drag along the arc for more":sb.s}),
        pages>1&&t("div",{className:"f jc",style:{gap:5,marginTop:10},children:Array.from({length:pages},(_,i)=>t("span",{key:i,style:{width:i===page?16:6,height:6,borderRadius:9,background:i===page?col:"#ffffff40",transition:"width .2s"}}))})]})]})]}),document.body);
}
function Home({data,persist,onTx,onView,onFlt,onUseProfile,onTour,onAddExpenses,upiDot,onUpi}){const{expenses,bills=[]}=data;const[scanPick,sScanPick]=useState(false),[hDay,sHDay]=useState(0),[hRecent,sHRecent]=useState(false);const recurring=useMemo(()=>(data.recurring||[]).filter(r=>!r.stopped),[data.recurring]);const[pr,sPr]=useState("month");const[spendFlt,setSpendFlt]=useState(()=>{try{const s=localStorage.getItem("etp-spend-flt");return s?JSON.parse(s):{from:"",to:""}}catch{return{from:"",to:""}}});const[snapOpen,setSnapOpen]=useState(false);const[snapItems,setSnapItems]=useState(null);const[snapBusy,setSnapBusy]=useState(false);const[dupAsk,setDupAsk]=useState(null);const[snapErr,setSnapErr]=useState(null);const[snapSel,setSnapSel]=useState({});const[snapEdit,setSnapEdit]=useState(null);const[snapMonthOk,setSnapMonthOk]=useState(false);const[snapPrompt,setSnapPrompt]=useState("");const[snapProgress,setSnapProgress]=useState(null);const[snapBulkPay,setSnapBulkPay]=useState("");const[snapMulti,setSnapMulti]=useState(false);const[newCat,setNewCat]=useState(null);const[cfInfoOpen,setCfInfoOpen]=useState(false);const snapFileRef=useRef(null);const snapGallRef=useRef(null);const snapDocRef=useRef(null);const[nudge,setNudge]=useState(()=>{try{return JSON.parse(localStorage.getItem("etp-nudge-"+new Date().toISOString().slice(0,10)))||null}catch{return null}});const[nudgeLoading,setNudgeLoading]=useState(false);const q=useMemo(()=>dq(),[]);const msd=data.monthStartDay||1;
const periodRange=useMemo(()=>{const n=new Date(),y=n.getFullYear(),m=n.getMonth();if(pr==="quarter"){const sm=Math.floor(m/3)*3;return{start:mss(y,sm,msd),end:mss(y,sm+3,msd)}}if(pr==="half"){const sm=m<6?0:6;return{start:mss(y,sm,msd),end:mss(y,sm+6,msd)}}if(pr==="year")return{start:mss(y,0,msd),end:mss(y+1,0,msd)};return{start:ps(n,msd),end:mse(y,m,msd)}},[pr,msd]);
const periodStart=periodRange.start,periodEnd=periodRange.end;
const periodLabel=useMemo(()=>{const n=new Date();if(pr==="quarter"){const q=Math.floor(n.getMonth()/3)+1;return `Q${q} ${n.getFullYear()}`}if(pr==="half")return (n.getMonth()<6?"H1":"H2")+" "+n.getFullYear();if(pr==="year")return String(n.getFullYear());return n.toLocaleDateString("en-US",{month:"long",year:"numeric"})},[pr]);
const monExp=useMemo(()=>expenses.filter(e=>e.date>=periodStart&&e.date<periodEnd&&e.type==="expense"),[expenses,periodStart,periodEnd]);const monInc=useMemo(()=>expenses.filter(e=>e.date>=periodStart&&e.date<periodEnd&&e.type==="income"),[expenses,periodStart,periodEnd]);const totExp=monExp.reduce((s,e)=>s+e.amount-lentAmt(e),0);const lentItems=monExp.filter(e=>lentAmt(e)>0);const lentPeriod=lentItems.reduce((s,e)=>s+lentAmt(e),0);const _lentBy={};for(const e of lentItems)for(const l of (e.lends||[]))_lentBy[l.personId]=(_lentBy[l.personId]||0)+(Number(l.amount)||0);let lentBack=0;for(const p of (data.ledger||[])){if(!_lentBy[p.id])continue;let r=0;for(const en of (p.entries||[]))if((en.kind==="got"||en.kind==="received")&&en.date>=periodStart&&en.date<periodEnd)r+=Number(en.amount)||0;lentBack+=Math.min(r,_lentBy[p.id])}lentBack=_r2(Math.min(lentBack,lentPeriod));const lentOutstanding=_r2(Math.max(0,lentPeriod-lentBack));const totInc=monInc.reduce((s,e)=>_ad(s,e.amount),0);const periodReimb=monExp.filter(e=>e.reimbursedBy).reduce((s,e)=>s+(e.reimbursedAmount??e.amount),0);const netExp=Math.max(0,totExp-periodReimb);const netCF=totInc-totExp;const pendReimbItems=pr==="month"?monExp.filter(e=>e.reimbursable&&!e.reimbursedBy):[];const pendReimbMonth=pendReimbItems.reduce((s,e)=>s+(e.amount||0),0);const netIfReimbursed=netCF+pendReimbMonth;
// Credit card bill payments are their own transaction type (not "expense"), so they never
// entered totExp/netCF above — this is deliberate for anyone who logs each card swipe as
// its own expense (double-counting risk otherwise), but leaves the summary blind to card
// spending for someone who *only* logs the lump-sum bill payment. Always scoped to the
// current calendar month regardless of the Mo/Qtr/6M/Yr toggle above, since a bill payment
// is a point-in-time event, not something that naturally rolls up across a wider period.
const cardPayMonth=useMemo(()=>{const now=new Date(),y=now.getFullYear(),m=now.getMonth();return expenses.filter(e=>{if(e.type!=="card-payment")return false;const d=new Date(e.date);return d.getFullYear()===y&&d.getMonth()===m}).reduce((s,e)=>_ad(s,e.amount),0)},[expenses]);
// Bank cash flow: what really moved through your accounts this month. Card purchases leave an account only
// when the bill is paid, so they are swapped for the bill payments instead of being subtracted twice.
const cashNetMonth=useMemo(()=>{const now=new Date(),s0=new Date(now.getFullYear(),now.getMonth(),1).getTime(),e0=new Date(now.getFullYear(),now.getMonth()+1,1).getTime();let inc=0,out=0;for(const e of expenses){if(e.archived||e.date<s0||e.date>=e0)continue;if(e.type==="income")inc=_ad(inc,e.amount);else if(e.type==="expense"&&!e.cardId)out+=netAmt(e)}return _r2(inc-out-cardPayMonth)},[expenses,cardPayMonth]);
const netCFInclCardpay=cashNetMonth;
// Savings pot deposits/withdrawals are transfer-out/transfer-in legs (moving the user's own
// money between their own buckets), never "expense" or "income", so they never touched
// totExp/totInc/netCF above either -- same blind spot as card-payment. savNetIn (defined
// with the rest of the savings helpers further down the file, but usable here since the
// whole script runs once before any component ever renders) nets deposits against
// withdrawals, so pulling money back out of savings this month correctly adds back to what's
// free rather than being ignored. Same calendar-month scoping as Cardpay, for the same
// reason: a savings move is a point-in-time event, not something to roll up across periods.
const savingsMonth=useMemo(()=>{const now=new Date();const mStart=new Date(now.getFullYear(),now.getMonth(),1).getTime();const mEnd=new Date(now.getFullYear(),now.getMonth()+1,1).getTime();return savNetIn(expenses,mStart,mEnd)},[expenses]);
const netCFAfterSavings=netCFInclCardpay-savingsMonth;
const totRec=recurring.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);const spendExp = useMemo(() => {
  if (spendFlt.from || spendFlt.to) {
    const fs = spendFlt.from ? new Date(spendFlt.from).getTime() : 0;
    const fe = spendFlt.to ? new Date(spendFlt.to).getTime() + 864e5 : Infinity;
    return expenses.filter(e => e.type === "expense" && e.date >= fs && e.date < fe);
  }
  return monExp;
}, [expenses, spendFlt, monExp]);const spendInc = useMemo(() => {
  if (spendFlt.from || spendFlt.to) {
    const fs = spendFlt.from ? new Date(spendFlt.from).getTime() : 0;
    const fe = spendFlt.to ? new Date(spendFlt.to).getTime() + 864e5 : Infinity;
    return expenses.filter(e => e.type === "income" && e.date >= fs && e.date < fe);
  }
  return monInc;
}, [expenses, spendFlt, monInc]);const accSpend = useMemo(() => {
  const exp = {},
    inc = {};
  for (const e of spendExp) {
    if (e.cardId) continue;
    const k = e.accountId || "";
    exp[k] = (exp[k] || 0) + netAmt(e);
  }
  for (const e of spendInc) {
    const k = e.accountId || "";
    if (k) inc[k] = (inc[k] || 0) + e.amount;
  }
  const ids = new Set([...Object.keys(exp), ...Object.keys(inc)]);
  return Array.from(ids)
    .map(id => ({ acc: data.accounts.find(a => a.id === id), amt: exp[id] || 0, inc: inc[id] || 0 }))
    .filter(x => x.acc && (x.amt > 0 || x.inc > 0))
    .sort((a, b) => b.amt - a.amt);
}, [spendExp, spendInc, data.accounts]);const cardSpend = useMemo(() => {
  const m = {};
  for (const e of spendExp) {
    if (!e.cardId) continue;
    if (!m[e.cardId]) m[e.cardId] = 0;
    m[e.cardId] += netAmt(e);
  }
  return Object.entries(m)
    .map(([id, amt]) => ({ card: (data.cards || []).find(x => x.id === id), amt }))
    .filter(x => x.card && x.amt > 0)
    .sort((a, b) => b.amt - a.amt);
}, [spendExp, data.cards]);const nwData = useMemo(() => {
  const now = Date.now();
  const past = expenses.filter(e => e.date <= now);
  return data.accounts.map(acc => ({
    acc,
    bal: ab(acc, past, data.openingBalances),
    items: expenses.filter(e => e.accountId === acc.id && e.type !== "transfer-in")
  }));
}, [data.accounts, expenses, data.openingBalances]);const recent = (() => {
  const pairs = txPairs(expenses);
  return expenses
    .filter(e => e.type !== "transfer-in" && e.date >= periodStart && e.date < periodEnd)
    .slice(0, 12)
    .map(e => enrichTx(e, pairs));
})();const upBi=useMemo(()=>bdue(bills,expenses,14),[bills,expenses]);const cDue = useMemo(() => {
  const cd = (data.cards || []).filter(x => x.type === "credit");
  return cd.map(x => ({ card: x, cycle: cc(x, expenses) })).filter(x => x.cycle.outstanding > 0);
}, [data.cards, expenses]);const bigAlert = useMemo(() => {
  const th = data.alertThreshold;
  if (!th) return [];
  const now = Date.now();
  return (data.upcomingExpenses || [])
    .filter(e => e.amount >= th && e.date >= now && e.date <= now + 30 * 864e5)
    .sort((a, b) => a.date - b.date);
}, [data.upcomingExpenses, data.alertThreshold]);
const invList=data.investments||[];
const fdSoon=useMemo(()=>invList.filter(iv=>{const dl=fdDaysLeft(iv);return dl!=null&&dl>=0&&dl<=30}).sort((a,b)=>fdDaysLeft(a)-fdDaysLeft(b)),[invList]);
const sipDue=useMemo(()=>{const dom=new Date().getDate(),wkEnd=dom+7;return invList.filter(iv=>iv.sip&&iv.sip.enabled&&iv.sip.day&&iv.sip.day>=dom&&iv.sip.day<=wkEnd)},[invList]);
const safeToday=useMemo(()=>safeTodayOf(data,periodStart,periodEnd),[expenses,recurring,periodStart,periodEnd,cardPayMonth,savingsMonth,data.calculators]);
const budgetOver=safeToday?safeToday.available<0:false;
const capUse=useMemo(()=>catCapUsage(data),[expenses,data.categoryBudgets,data.monthStartDay,data.budgetPeriod]);
const catOver=useMemo(()=>capUse.filter(x=>x.spent>x.limit).map(x=>x.id),[capUse]);
const spendForecast=useMemo(()=>{if(!safeToday||!safeToday.income||safeToday.variableSpent<=0)return null;const projected=safeToday.spentPerDay*safeToday.periodDays+safeToday.fixedForPeriod+safeToday.cardPayPerDay*safeToday.periodDays+safeToday.savingsPerDay*safeToday.periodDays;const overage=projected-safeToday.income;return{projected,overage}},[safeToday]);
const[safeOpen,sSafeOpen]=useState(()=>gSec("safe",false));const[bIdx,sBIdx]=useState(0);
const toggleSafe=()=>{sSafeOpen(v=>{const nv=!v;sSec("safe",nv);return nv})};
useEffect(()=>{if(spendFlt.from||spendFlt.to){try{localStorage.setItem("etp-spend-flt",JSON.stringify(spendFlt))}catch{}}else{try{localStorage.removeItem("etp-spend-flt")}catch{}}},[spendFlt]);
useEffect(()=>{return;const k="etp-nudge-"+new Date().toISOString().slice(0,10);if(nudge||nudgeLoading)return;const eList=expenses.filter(x=>x.type==="expense"&&x.date>=periodStart);const tot=eList.reduce((s,e)=>_ad(s,e.amount),0);const byCat={};for(const e of eList){const lbl=co(e.category)?.label||e.category;byCat[lbl]=(byCat[lbl]||0)+e.amount}const ranked=Object.entries(byCat).sort((a,b)=>b[1]-a[1]);const top=ranked.slice(0,5).map(([l,v])=>`${l}: ${v.toFixed(0)}`).join(", ");const cur=data.currency;const fb=()=>{if(!ranked.length)return`No spending logged this ${periodLabel} yet — a clean slate. Keep logging as you go to stay on track.`;const[tl,tv]=ranked[0];const pct=tot>0?Math.round((tv/tot)*100):0;const vs=[`${tl} is your biggest ${periodLabel} spend so far — ${fs(tv,cur)} (${pct}% of ${fs(tot,cur)}).`,`You've spent ${fs(tot,cur)} this ${periodLabel}; ${tl} leads at ${fs(tv,cur)}. Worth a second look.`,`Top category this ${periodLabel}: ${tl} at ${pct}% of total. Small trims here add up fast.`];return vs[new Date().getDate()%vs.length]};const fbText=fb();const cache=(txt)=>{try{localStorage.setItem(k,JSON.stringify(txt))}catch{}};if(!gAK()){setNudge(fbText);cache(fbText);return}
// Show the local insight instantly, then silently upgrade with the AI one if/when it arrives.
setNudge(fbText);const timeout=new Promise((_,rej)=>setTimeout(()=>rej(new Error("timeout")),8000));Promise.race([cAPI({max_tokens:80,system:"Reply with ONE short spending insight or encouragement (under 20 words). Be specific, friendly, no emoji.",messages:[{role:"user",content:`Currency: ${cur}. Total spent: ${tot.toFixed(0)}. Top categories: ${top||"none"}. Period: ${periodLabel}.`}]}),timeout]).then(r=>{const txt=(r.content?.map(x=>x.text||"").join("")||"").trim();if(txt){setNudge(txt);cache(txt)}else cache(fbText)}).catch(()=>cache(fbText))},[]);
const [snapRd, setSnapRd] = useState(null);
const [snapFixBusy, setSnapFixBusy] = useState(false);
// Photos are read on the phone. AI is used only when the user taps for it (snapPhotosAI, snapAskLines).
const snapPhotos = async (files) => {
  const arr = Array.from(files || []).filter(Boolean);
  if (!arr.length) return;
  setSnapBusy(true); setSnapErr(null); setSnapItems(null); setSnapRd(null); setSnapMonthOk(false); setSnapBulkPay("");
  setSnapProgress(arr.length > 1 ? { done: 0, total: arr.length } : null);
  const out = [], reads = [];
  for (let pi = 0; pi < arr.length; pi++) {
    const tag = { _photoIdx: arr.length > 1 ? pi + 1 : null, _photoTotal: arr.length };
    try {
      const L = await prLines(arr[pi]), u = prUpi(L.lines);
      reads[pi] = L;
      const b = prBill(L.lines);
      if (u) out.push({ merchant: u.merchant || "Payment", amount: u.amount, date: u.date ? prIso(u.date) : null, ...tag });
      // A shop bill is one expense: its printed total. A diary page or list keeps each line on its own date.
      else if (b.total != null && (!snapMulti || b.items.length && b.adds !== false)) {
        const bad = b.bad.filter(i => PR_TOT.some(r => r.test(L.lines[i].t)));
        out.push({ merchant: b.store || "Receipt", amount: b.total, date: prIso(b.date), time: b.time || null,
          category: prCat(b.store), note: b.items.slice(0, 6).map(x => x.name).join(", "), _li: bad[0], ...tag });
      } else for (const x of prDated(L.lines)) out.push({ merchant: x.merchant, amount: x.amount, date: prIso(x.date), category: prCat(x.merchant), _li: x.ok ? undefined : x.li, ...tag });
    } catch (e) { reads[pi] = null; }
    if (arr.length > 1) setSnapProgress({ done: pi + 1, total: arr.length });
  }
  setSnapRd({ files: arr, reads, whole: !out.length, n: out.filter(x => x._li != null).length });
  if (out.length) snapShow(out);
  else { setSnapBusy(false); setSnapProgress(null); }
};
const snapAskLines = async () => {
  setSnapFixBusy(true); setSnapErr(null);
  let got = 0;
  try {
    for (let pi = 0; pi < snapRd.reads.length; pi++) {
      const li = snapItems.filter(x => x._li != null && (x._photoIdx || 1) === pi + 1).map(x => x._li), L = snapRd.reads[pi];
      if (!li.length || !L || !L.canvas) continue;
      const fix = await prAskAI(L, li); got += Object.keys(fix).length;
      setSnapItems(its => its.map(x => { const f = x._li != null && (x._photoIdx || 1) === pi + 1 && fix[x._li];
        return f ? { ...x, amount: f.amount || x.amount, merchant: f.name && !PR_TOT.some(r => r.test(f.name)) ? f.name : x.merchant, _li: undefined } : x; }));
    }
    setSnapRd(r => ({ ...r, ai: (r.ai || 0) + got, n: Math.max(0, r.n - got) }));
  } catch (e) { setSnapErr(friendlyAPIError(e)); }
  setSnapFixBusy(false);
};
const snapPhotosAI = async (files, prompt) => {
  const arr = Array.from(files || []).filter(Boolean);
  if (!arr.length) return;
  if (!gAK()) {
    setSnapErr("Add an AI API key in Settings first.");
    return;
  }
  const pv = AI_PROVIDERS[gProv()] || AI_PROVIDERS.anthropic;
  if (!pv.vision) {
    setSnapErr(
      `${pv.name} doesn't support photo scanning — switch to Anthropic, DeepSeek, OpenAI, or Gemini in Settings.`
    );
    return;
  }
  setSnapBusy(true);
  setSnapErr(null);
  setSnapItems(null);
  setSnapMonthOk(false);
  setSnapBulkPay("");
  setSnapProgress(arr.length > 1 ? { done: 0, total: arr.length } : null);
  const multi = snapMulti;
  const thisYear = new Date().getFullYear();
  const sys = multi
    ? `You are a multi-date expense extractor. The image may be a handwritten diary page, a note, a ledger, a spreadsheet screenshot, or a receipt, and it MAY contain expenses belonging to SEVERAL DIFFERENT DATES.\nRules:\n1. Read every date written on the page — headings, column values, row prefixes, receipt timestamps.\n2. Attach each expense line to the date it sits under or beside. Do NOT merge everything onto one date.\n3. Emit one item per expense line. Never sum lines together and never invent lines.\n4. Normalise dates to YYYY-MM-DD. Day-first formats (12/03, 12-03-2026) are day/month. If the year is missing assume ${thisYear}.\n5. If a line genuinely has no date anywhere above or beside it, set "date":null. Never guess a date and never fall back to today.\n6. TIME: only if a clock time is actually printed or written for that line (receipt/transaction timestamp, a time column, "7:45pm" beside the entry), return it as 24-hour "HH:MM". If no time is visible set "time":null — never guess or invent a time.\nReturn JSON only:\n{"items":[{"merchant":"store or payee","amount":0.00,"date":"YYYY-MM-DD","time":"HH:MM or null","category":"food|shopping|transport|utilities|health|entertainment|other","note":"item or empty"}]}\nIf nothing is readable: {"items":[],"error":"reason"}.`
    : `You are a receipt scanner. Extract ALL expense line items. Return JSON only:\n{"items":[{"merchant":"store name","amount":0.00,"date":"YYYY-MM-DD","time":"HH:MM 24-hour as printed on the receipt, or null if no time is printed (never guess)","category":"food|shopping|transport|utilities|health|entertainment|other","note":"item or empty"}]}\nFor grocery/restaurant, one entry per distinct item, all sharing the merchant. If unreadable: {"items":[],"error":"reason"}.`;
  const userText =
    prompt ||
    (multi
      ? "Extract every expense from this image and keep each one on the date written next to it."
      : "Extract all expense items from this receipt.");
  let allItems = [];
  let globalErr = null;
  for (let pi = 0; pi < arr.length; pi++) {
    const f = arr[pi];
    try {
      const isPdf = /pdf/i.test(f.type || "") || /\.pdf$/i.test(f.name || "");
      const ds = isPdf ? null : await grocDownscale(f, 2000, 0.85);
      const b64 = ds
        ? ds.dataUrl
        : await new Promise(r => {
            const rd = new FileReader();
            rd.onload = () => r(rd.result);
            rd.readAsDataURL(f);
          });
      const mt = ds ? ds.media : f.type || "image/jpeg";
      const r = await cAPI({
        max_tokens: multi ? 8000 : 1500,
        system: sys,
        messages: [
          {
            role: "user",
            content: [
              { type: "image", source: { type: "base64", media_type: mt, data: b64.split(",")[1] } },
              { type: "text", text: userText }
            ]
          }
        ]
      });
      const txt = r.content?.map(x => x.text || "").join("") || "";
      let parsed = extractJSON(txt);
      if (!parsed || !Array.isArray(parsed.items)) parsed = salvageJSONItems(txt);
      if (parsed && Array.isArray(parsed.items) && parsed.items.length) {
        allItems = [
          ...allItems,
          ...parsed.items.map(it => ({
            ...it,
            _photoIdx: arr.length > 1 ? pi + 1 : null,
            _photoTotal: arr.length
          }))
        ];
      } else if (parsed?.error && !allItems.length) {
        globalErr = parsed.error;
      }
    } catch (e) {
      if (!allItems.length) globalErr = friendlyAPIError(e);
    }
    if (arr.length > 1) setSnapProgress({ done: pi + 1, total: arr.length });
  }
  if (!allItems.length) {
    setSnapErr(globalErr || "No items found — try clearer photos.");
    setSnapBusy(false);
    return;
  }
  setSnapRd({ byAI: true });
  snapShow(allItems);
};
const snapShow = allItems => {
  const merchMem = buildMerchantMemory(data.expenses, data.merchantRules);
  const items = allItems.map((it, i) => {
    const guess = it.merchant ? merchMem(it.merchant) : null;
    const cat = (guess?.category || (it.category != null ? String(it.category) : "other")).toLowerCase();
    const grp = (CE_GROUPS.slice(1).find(g => g.ids?.includes(cat)) || {}).id || "all";
    const mop = guess?.cardId ? "card" : "account";
    const dt = SNAP_ISO(it.date);
    return {
      ...it,
      date: dt,
      time: SNAP_TIME(it.time),
      amount: parseFloat(it.amount) || 0,
      category: cat,
      mop,
      accountId: guess?.cardId ? null : guess?.accountId || null,
      cardId: guess?.cardId || null,
      needWant: guess?.needWant || catNW(cat),
      _catGrp: grp,
      _catQ: "",
      _id: i
    };
  });
  setSnapItems(items);
  setSnapEdit(null);
  const s2 = {};
  items.forEach((_, i) => {
    s2[i] = true;
  });
  setSnapSel(s2);
  setSnapBusy(false);
  setSnapProgress(null);
};
const snapUpd=(i,patch)=>setSnapItems(items=>items?items.map((it,j)=>j===i?{...it,...patch}:it):items);
const streakVal=useMemo(()=>calcStreaks(expenses).current,[expenses]);
return o("div",{children:[
  o("div",{className:"st",style:{padding:`16px ${GUT}px 0`},children:[
    safeToday&&(()=>{const over=safeToday.available<0;const AU=!!c.aurora;const hx=AU?{tx:"#FFFFFF",td:"rgba(255,255,255,.86)",tm:"rgba(255,255,255,.78)",mt:"#BDF7DA",co:"#FFD2D6",gd:"#FFE3A6",brs:"rgba(255,255,255,.22)",sf2:"rgba(255,255,255,.20)",chip:"rgba(255,255,255,.16)"}:{tx:c.tx,td:c.td,tm:c.tm,mt:c.mt,co:c.co,gd:c.gd,brs:c.brs,sf2:c.sf2,chip:null};const accent=over?hx.gd:hx.mt;const cur=data.currency;// `total`, when given, is this row's whole-period figure (e.g. the full month's spend, not just
// its per-day slice) -- shown as a small label under the per-day amount, so both are visible
// together without the row's date-range meaning ("/day") getting confused with a period total.
const row=(lbl,val,col,sign,kind,total)=>o("div",{className:"f ia jb",children:[o("span",{className:"f ia",style:{gap:6,minWidth:0},children:[t("span",{style:{fontSize:13,color:hx.td},children:lbl}),kind&&t("span",{style:{fontSize:12,padding:"1px 7px",borderRadius:999,color:kind==="income"?hx.mt:hx.co,background:hx.chip||(kind==="income"?c.mt:c.co)+"1a"},children:kind})]}),o("span",{className:"trg",style:{lineHeight:1.25},children:[t("span",{style:{display:"block",fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:col||hx.td},children:(sign||"")+fm(Math.abs(val),cur)}),total!=null&&t("span",{style:{display:"block",fontFamily:'var(--nf)',fontSize:12,color:hx.tm,marginTop:1},children:(sign||"")+fs(Math.abs(total),cur)+" total"})]})]});const daysTxt=safeToday.daysLeft+" day"+(safeToday.daysLeft!==1?"s":"")+" left";const gone=safeToday.periodDays?Math.max(0,Math.min(1,(safeToday.periodDays-safeToday.daysLeft)/safeToday.periodDays)):0;return o("div",{"data-hero":"safe",style:AU?{background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,borderRadius:22,padding:"18px 18px 16px",color:"#FFFFFF",boxShadow:"0 14px 34px rgba(106,82,230,.32)"}:{background:`linear-gradient(135deg,${accent}12 0%,${c.sf} 100%)`,borderRadius:16,border:`1px solid ${over?accent+"45":c.brs}`,padding:"14px 16px"},children:[
      t("button",{onClick:toggleSafe,"aria-expanded":safeOpen,className:"w100 tl act98 trt",style:{display:"block",background:"transparent",border:"none",padding:0,cursor:"pointer"},children:o("div",{className:"minw0",children:[
        o("div",{className:"f ia jb",style:{gap:6,marginBottom:6},children:[t("span",{style:{fontSize:13,fontWeight:600,color:over?accent:hx.td},children:over?"Over · trim per day":"Safe to spend today"}),t("span",{style:{fontSize:13,fontWeight:600,color:hx.td},children:safeOpen?"Details ▴":"Details ▾"})]}),
        over
          ?o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,color:AU?hx.tx:accent,letterSpacing:-1,lineHeight:1.1},children:t(Amt,{v:Math.abs(safeToday.available)/safeToday.daysLeft,cu:cur,suffix:"/day"})}),t("div",{style:{fontSize:13,color:hx.td,marginTop:6},children:"to recover · "+fs(Math.abs(safeToday.available),cur)+" over income · "+daysTxt})]})
          :o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,color:AU?hx.tx:accent,letterSpacing:-1,lineHeight:1.1},children:t(Amt,{v:safeToday.val,cu:cur})}),t("div",{style:{fontSize:13,color:hx.td,marginTop:6},children:fs(safeToday.available,cur)+" left · "+daysTxt})]}),
        AU&&o("div",{style:{marginTop:12},children:[t("div",{style:{height:6,borderRadius:999,background:"rgba(255,255,255,.22)",overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.round(gone*100)+"%",background:"#FFFFFF",borderRadius:999}})}),t("div",{style:{fontSize:12,color:hx.tm,marginTop:6},children:Math.round(gone*100)+"% of the period gone"})]}),
      ]})}),
      safeOpen&&o("div",{style:{marginTop:14,paddingTop:12,borderTop:`1px solid ${hx.brs}`,display:"flex",flexDirection:"column",gap:9},children:[
        over&&(()=>{const load=safeToday.variableSpent+safeToday.fixedForPeriod+Math.max(0,safeToday.cardPayPerDay*safeToday.periodDays)+Math.max(0,safeToday.savingsPerDay*safeToday.periodDays);const denom=safeToday.income>0?safeToday.income:load;const pct=Math.min(100,Math.round((load/(denom||1))*100));return o("div",{style:{marginBottom:2},children:[o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontSize:13,color:hx.td},children:"Spent + fixed vs income"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:accent},children:pct+"%"})]}),t("div",{style:{height:6,borderRadius:999,background:hx.sf2,overflow:"hidden"},children:t("div",{style:{height:"100%",width:pct+"%",background:accent,borderRadius:999}})})]})})(),
        row("Income / day",safeToday.incPerDay,hx.mt,"+","income",safeToday.incLogged),
        row("Fixed / day",safeToday.fixedPerDay,hx.td,"−","expense",safeToday.fixedForPeriod),
        row("Spent / day",safeToday.spentPerDay,hx.td,"−","expense",safeToday.variableSpent),
        safeToday.cardPayPerDay!==0&&row("Card pay / day",safeToday.cardPayPerDay,hx.td,"−","expense",safeToday.cardPayPerDay*safeToday.periodDays),
        safeToday.savingsPerDay!==0&&row("Savings / day",safeToday.savingsPerDay,hx.td,safeToday.savingsPerDay>=0?"−":"+",undefined,safeToday.savingsPerDay*safeToday.periodDays),
        safeToday.special>0&&row("Special income / day",safeToday.specialPerDay,hx.mt,"+","income",safeToday.special),
        t(SpecialIncomeRow,{key:"spi",data,persist,variant:"link",has:safeToday.special>0,linkCol:AU?"#FFFFFF":undefined}),
        t("div",{style:{height:1,background:hx.brs,margin:"2px 0"}}),
        o("div",{className:"f ia jb",children:[t("span",{style:{fontSize:15,fontWeight:600,color:hx.tx},children:"Net / day"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:safeToday.netPerDay>=0?hx.mt:hx.gd},children:(safeToday.netPerDay>=0?"+":"−")+fm(Math.abs(safeToday.netPerDay),cur)})]}),
        spendForecast&&t("div",{style:{fontSize:13,color:spendForecast.overage>0?hx.gd:hx.mt,marginTop:2,lineHeight:1.4},children:`At this rate: ${fs(spendForecast.projected,cur)} this period${spendForecast.overage>0?" ("+fs(spendForecast.overage,cur)+" over income)":""}`}),
      ]}),
    ]})})(),
    o("div",{style:{marginTop:safeToday?14:0},children:t(HomeShortcuts,{data,persist,onView,onFlt,upiDot,onUpi,onScan:()=>sScanPick(true),cDue})}),
    t(PhHome,{data,onView}),
    (()=>{const Lz=lessonOfDay(),lc=(LESSON_CATS[Lz.cat]||LESSON_CATS.basics).col;const slide={flex:"0 0 100%",scrollSnapAlign:"start",boxSizing:"border-box",background:c.sfg,borderRadius:R,boxShadow:cardSh(),padding:"16px 18px",minHeight:118};
      return o("div",{style:{marginTop:14},children:[
        o("div",{className:"f sx","aria-label":"Quote and money lesson",onScroll:e=>{const el=e.currentTarget,i=Math.round(el.scrollLeft/Math.max(1,el.clientWidth));if(i!==bIdx)sBIdx(i)},style:{gap:10,overflowX:"auto",scrollSnapType:"x mandatory",WebkitOverflowScrolling:"touch",paddingBottom:2},children:[
          o("div",{style:{...slide,display:"flex",flexDirection:"column",justifyContent:"space-between"},children:[
            t("div",{style:{fontSize:12,fontWeight:600,color:c.gd,marginBottom:6},children:"Quote of the day"}),
            t("div",{style:{fontFamily:c.hf,fontWeight:500,fontSize:16,lineHeight:1.45,color:c.tx},children:"“"+q.q+"”"}),
            t("div",{style:{fontSize:13,color:c.tm,marginTop:8},children:"— "+q.a})]}),
          o("button",{onClick:()=>onView("dailyLesson"),className:"act98 trt",style:{...slide,border:"none",color:"inherit",display:"flex",alignItems:"center",gap:12,textAlign:"left"},children:[
            t("span",{className:"f ia jc",style:{width:44,height:44,borderRadius:14,background:lc+"22",fontSize:24,flexShrink:0},children:Lz.emoji}),
            o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:12,fontWeight:600,color:lc,marginBottom:3},children:"Today's money lesson"}),t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:15,color:c.tx,lineHeight:1.3},children:Lz.title}),t("div",{className:"tru",style:{fontSize:13,color:c.tm,marginTop:3},children:Lz.takeaway})]}),
            t(CR,{size:16,color:c.tm})]})]}),
        o("div",{className:"f jc",style:{gap:6,marginTop:8},"aria-hidden":"true",children:[0,1].map(i=>t("span",{key:i,style:{width:i===bIdx?18:6,height:6,borderRadius:999,background:i===bIdx?c.ac:c.br,transition:"width 200ms"}}))})]})})(),
t(ReviewCard,{data,persist,onTx}),
data.expenses.length===0&&!(data.cards||[]).length&&!(data.investments||[]).length&&!_lsGet("etp-restore-offer-off")&&t(RestoreOfferCard,{onRestore:()=>onView("backup"),onDismiss:()=>{_lsSet("etp-restore-offer-off","1");onView("home")}}),
data.accounts.length===0&&data.expenses.length===0&&!localStorage.getItem("welcomeDismissed")&&t(WelcomeCard,{onView,onTour:onTour||function(){},onDismiss:()=>{localStorage.setItem("welcomeDismissed","1");onView("home")}}),
    t(AlertsSection,{data}),
    t("div",{style:{marginTop:20},children:t(BudgetBlock,{data})}),
    t(ReinvestHomeCard,{data,onView}),
    (budgetOver||catOver.length>0)&&o("button",{onClick:()=>onView("stats"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:10,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.co}50`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.co+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16},children:"🚨"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:budgetOver?"spending over income":"category over budget"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:budgetOver?"Spending has passed your "+periodLabel+" income":catOver.length+" categor"+(catOver.length===1?"y":"ies")+" over limit"})]})]}),t(CR,{size:16,color:c.co})]})}),
    capUse.length>0&&o("button",{onClick:()=>onView("categoryBudgets"),className:"act99 trt w100",style:{display:"block",marginTop:10,padding:"14px 16px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,textAlign:"left"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Category caps"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac},children:"Edit"})]}),
      ...capUse.slice(0,5).map(u=>{const cat=co(u.id)||{},col=u.pct>100?c.ro:u.pct>=80?c.gd:c.mt;return o("div",{key:u.id,style:{marginBottom:9},children:[
        o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontSize:12.5,color:c.tx},children:(cat.emoji||"")+" "+(cat.label||u.id)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:col},children:`${fm(u.spent,data.currency)} / ${fm(u.limit,data.currency)}`})]}),
        t("div",{style:{height:5,borderRadius:3,background:c.sf2,overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.min(100,u.pct)+"%",background:col,borderRadius:3}})})
      ]})}),
      capUse.length>5&&t("div",{style:{fontSize:12,color:c.tm},children:`+${capUse.length-5} more`})
    ]}),
    o("div",{style:{marginTop:16},children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[
        o("div",{children:[
          t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:20,color:c.tx,lineHeight:1},children:"Summary"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:3},children:periodLabel}),
        ]}),
        o("div",{className:"f ia",style:{gap:4,background:c.sfg,borderRadius:10,padding:3,border:`1px solid ${c.brs}`},children:[{id:"month",l:"Mo"},{id:"quarter",l:"Qtr"},{id:"half",l:"6M"},{id:"year",l:"Yr"}].map(p=>t("button",{key:p.id,onClick:()=>sPr(p.id),className:"act95 tr",style:{padding:"5px 9px",background:pr===p.id?(c.aurora?c.ac+"24":c.ac):"transparent",color:pr===p.id?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:8,fontSize:12,fontFamily:'var(--nf)',fontWeight:pr===p.id?700:400,border:"none"},children:p.l}))}),
      ]}),
      o("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),overflow:"hidden",marginBottom:10},children:[
        o("div",{style:{padding:"12px 16px 10px",borderBottom:`1px solid ${c.brs}`,background:`linear-gradient(135deg,${c.mt}12 0%,transparent 60%)`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[
              c.aurora?null:t("div",{style:{width:6,height:6,borderRadius:"50%",background:c.mt}}),
              t("div",{style:{fontFamily:'var(--tf)',fontSize:c.aurora?15:12,color:c.aurora?c.tx:c.mt,fontWeight:600},children:"Cashflow"}),
            ]}),
            t("button",{onClick:()=>onFlt({title:"All Transactions",items:[...monInc,...monExp].sort((a,b)=>b.date-a.date)}),style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,background:"transparent",border:"none"},children:"View all"}),
          ]}),
        ]}),
        o("div",{className:"g g3",style:{gap:0},children:[
          o("button",{onClick:()=>onFlt({title:"Income",items:monInc}),className:"act95 trt",style:{padding:"14px 12px",borderRight:`1px solid ${c.brs}`,textAlign:"left"},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginBottom:6},children:"Income"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:c.mt,letterSpacing:-0.5},children:fm(totInc,data.currency)}),
          ]}),
          o("button",{onClick:()=>onFlt({title:"Expenses",items:monExp}),className:"act95 trt",style:{padding:"14px 12px",borderRight:`1px solid ${c.brs}`,textAlign:"left"},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginBottom:6},children:"Expenses"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:c.co,letterSpacing:-0.5},children:fm(totExp,data.currency)}),
          ]}),
          o("button",{onClick:()=>onFlt({title:"Net Cashflow",items:[...monInc,...monExp].sort((a,b)=>b.date-a.date)}),className:"act95 trt",style:{padding:"14px 12px",textAlign:"left"},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:netCF>=0?c.mt:c.co,marginBottom:6},children:"Net"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:netCF>=0?c.mt:c.co,letterSpacing:-0.5},children:(netCF>=0?"+":"")+fm(netCF,data.currency)}),
          ]}),
        ]}),
        periodReimb>0&&o("div",{className:"f ia jb",style:{padding:"10px 16px",borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia",style:{gap:6},children:[t(Rpt,{size:12,color:c.mt}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,fontWeight:600},children:"Reimburse"})]}),
          o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["−",fm(periodReimb,data.currency),t("span",{style:{color:c.mt,fontWeight:600},children:["  · net exp ",fm(netExp,data.currency)]})]}),
        ]}),
        lentOutstanding>0.004&&o("button",{onClick:()=>onFlt({title:"Lent to people",items:[...lentItems].sort((a,b)=>b.date-a.date)}),className:"w100 act95 trt",style:{display:"block",textAlign:"left",padding:"10px 16px",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontSize:12},children:"🤝"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.sk||c.td,fontWeight:600},children:pr==="month"?"Lent · outstanding":"Lent · this period"})]}),
            o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:lentBack>0?[fm(lentPeriod,data.currency)," lent · ",fm(lentBack,data.currency)," back · ",t("b",{style:{color:c.tx},children:fm(lentOutstanding,data.currency)})]:[fm(lentPeriod,data.currency),"  · ",lentItems.length+(lentItems.length===1?" entry":" entries")]}),
          ]}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:6},children:"In the lending diary · not counted in expenses"}),
        ]}),
        pendReimbMonth>0&&o("button",{onClick:()=>onFlt({title:"Reimbursable · pending",items:[...pendReimbItems].sort((a,b)=>b.date-a.date)}),className:"w100 act95 trt",style:{display:"block",textAlign:"left",padding:"10px 16px",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[t(Rpt,{size:12,color:c.gd}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.gd,fontWeight:600},children:"Reimbursable · this month"})]}),
            o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["+",fm(pendReimbMonth,data.currency),"  · ",pendReimbItems.length+(pendReimbItems.length===1?" entry":" entries")]}),
          ]}),
          o("div",{className:"f ia jb",style:{marginTop:6},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Net incl. Reimbursable"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:netIfReimbursed>=0?c.mt:c.co},children:(netIfReimbursed>=0?"+":"")+fm(netIfReimbursed,data.currency)}),
          ]}),
        ]}),
        cardPayMonth>0&&o("div",{style:{padding:"10px 16px",borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[t(CC,{size:12,color:c.co}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,fontWeight:600},children:"Card bills paid · this month"})]}),
            o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["−",fm(cardPayMonth,data.currency)]}),
          ]}),
          o("div",{className:"f ia jb",style:{marginTop:6},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Bank cash flow"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:netCFInclCardpay>=0?c.mt:c.co},children:(netCFInclCardpay>=0?"+":"")+fm(netCFInclCardpay,data.currency)}),
          ]}),
        ]}),
        savingsMonth!==0&&o("div",{style:{padding:"10px 16px",borderTop:`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontSize:12},children:"🐖"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,fontWeight:600},children:"Savings · this month"})]}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:(savingsMonth>=0?"−":"+")+fm(Math.abs(savingsMonth),data.currency)}),
          ]}),
          o("div",{className:"f ia jb",style:{marginTop:6},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Net after savings"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:netCFAfterSavings>=0?c.mt:c.co},children:(netCFAfterSavings>=0?"+":"")+fm(netCFAfterSavings,data.currency)}),
          ]}),
        ]}),
        o("button",{onClick:()=>setCfInfoOpen(v=>!v),className:"w100 act95 trt",style:{display:"flex",alignItems:"center",justifyContent:"center",gap:5,padding:"9px 16px",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"ⓘ How these numbers add up"}),
          t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:cfInfoOpen?"▲":"▼"}),
        ]}),
        cfInfoOpen&&o("div",{style:{padding:"0 16px 12px",display:"flex",flexDirection:"column",gap:6},children:[
          t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:"NET = Income − Expenses. A credit card purchase you've logged as its own expense is already counted here, the moment you spend it."}),
          lentPeriod>0&&t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:"LENT is the part of an expense you've linked to the Lending Diary. It's money owed back to you, so it's left out of Expenses, Net, the budget and stats; repayments stay in the diary and aren't counted as income."}),
          pendReimbMonth>0&&t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:"REIMBURSABLE · THIS MONTH is money you've flagged as owed back to you (this month's expenses not yet marked reimbursed; shown in the Mo view only). NET INCL. REIMBURSABLE shows your net if all of it came back — it doesn't change Income, Expenses or Net above."}),
          t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:"BANK CASH FLOW is what actually moved through your bank and cash accounts this month: income, minus spends paid from an account, minus card bills paid. Card purchases are counted once — when the bill is paid — so they are never subtracted twice."}),
          t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:"NET AFTER SAVINGS further subtracts what you moved into savings pots this month (a withdrawal adds back instead, since it's money returning to what's spendable). It's your own money changing buckets, not spending — this just shows what's truly left unearmarked."}),
        ]}),
      ]}),
      monExp.length>0&&o("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),padding:"10px 14px",marginBottom:8},children:[
        o("div",{className:"f ia jb",style:{marginBottom:6},children:[
          o("div",{className:"f ia",style:{gap:5},children:[
            t("div",{style:{width:6,height:6,borderRadius:"50%",background:spendFlt.from||spendFlt.to?c.ac:(c.aurora?c.tm:c.co)}}),
            t("div",{style:{fontFamily:'var(--tf)',fontSize:c.aurora?15:12,color:spendFlt.from||spendFlt.to?c.ac:(c.aurora?c.tx:c.tm),fontWeight:600},children:"Filter spending by date"}),
            (spendFlt.from||spendFlt.to)&&t("span",{style:{fontSize:12},children:"🔒"}),
          ]}),
          (spendFlt.from||spendFlt.to)&&t("button",{onClick:()=>setSpendFlt({from:"",to:""}),style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,background:"transparent",border:"none",cursor:"pointer"},children:"Unlock"}),
        ]}),
        o("div",{className:"f ia",style:{gap:6},children:[
          t("input",{type:"date",value:spendFlt.from,onChange:ev=>setSpendFlt(f=>({...f,from:ev.target.value})),style:{flex:1,background:c.sf2,border:`1px solid ${spendFlt.from?c.ac:c.brs}`,borderRadius:8,padding:"6px 8px",fontSize:12,color:c.tx,fontFamily:'var(--nf)',outline:"none"}}),
          t("span",{style:{fontSize:12,color:c.tm,flexShrink:0},children:"→"}),
          t("input",{type:"date",value:spendFlt.to,onChange:ev=>setSpendFlt(f=>({...f,to:ev.target.value})),style:{flex:1,background:c.sf2,border:`1px solid ${spendFlt.to?c.ac:c.brs}`,borderRadius:8,padding:"6px 8px",fontSize:12,color:c.tx,fontFamily:'var(--nf)',outline:"none"}}),
        ]}),
        (spendFlt.from||spendFlt.to)&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:5,textAlign:"center"},children:`Custom range · ${spendExp.length} expense${spendExp.length!==1?"s":""}`}),
      ]}),
      (accSpend.length>0||((spendFlt.from||spendFlt.to)&&monExp.some(e=>!e.cardId)))&&o("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),overflow:"hidden",marginBottom:10},children:[
        o("div",{style:{padding:"12px 16px 10px",borderBottom:`1px solid ${c.brs}`,background:`linear-gradient(135deg,${c.co}10 0%,transparent 60%)`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6},children:[
              c.aurora?null:t("div",{style:{width:6,height:6,borderRadius:"50%",background:c.co}}),
              t("div",{style:{fontFamily:'var(--tf)',fontSize:c.aurora?15:12,color:c.aurora?c.tx:c.co,fontWeight:600},children:"Account activity"}),
            ]}),
            accSpend.length>0&&t("button",{onClick:()=>onFlt({title:"Account Activity",items:[...spendExp,...spendInc].filter(e=>!e.cardId)}),style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,background:"transparent",border:"none"},children:"View all"}),
          ]}),
        ]}),
        accSpend.length===0
          ?t("div",{style:{padding:"16px",textAlign:"center",fontSize:13,color:c.tm},children:"No account activity in this date range"})
          :t("div",{style:{padding:"4px 0"},children:accSpend.map((x,i)=>{const bl=(nwData.find(n=>n.acc.id===x.acc.id)||{}).bal;const bc=bl==null?c.tm:(bl<0?c.co:c.mt);const hasExp=x.amt>0;return o("button",{key:x.acc.id,onClick:()=>onFlt({title:`${x.acc.emoji} ${x.acc.name}`,items:[...spendExp,...spendInc].filter(e=>e.accountId===x.acc.id&&!e.cardId)}),className:"w100 f ia jb act95 trt",style:{padding:"10px 16px",borderBottom:i===accSpend.length-1?"none":`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[
            t("div",{style:{width:34,height:34,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0},children:x.acc.emoji}),
            o("div",{className:"f ia",style:{gap:7,minWidth:0,flexWrap:"wrap"},children:[
              t("div",{style:{fontSize:13,color:c.tx,fontWeight:500},children:x.acc.name}),
              bl!=null&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:bc,background:bc+"1c",border:`1px solid ${bc}33`,borderRadius:999,padding:"2px 8px",whiteSpace:"nowrap"},children:fm(bl,x.acc.currency||data.currency)}),
            ]}),
          ]}),
          o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:hasExp?c.co:c.mt,letterSpacing:-0.5},children:hasExp?fm(x.amt,data.currency):"+"+fm(x.inc,data.currency)}),t(CR,{size:13,color:c.tm})]}),
        ]})})}),
      ]}),
      (cardSpend.length>0||((spendFlt.from||spendFlt.to)&&monExp.some(e=>!!e.cardId)))&&o("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),overflow:"hidden",marginBottom:10},children:[
        o("div",{style:{padding:"12px 16px 10px",borderBottom:`1px solid ${c.brs}`,background:`linear-gradient(135deg,${c.co}10 0%,transparent 60%)`},children:[
          o("div",{className:"f ia jb",children:[
            o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[
              c.aurora?null:t("div",{style:{width:6,height:6,borderRadius:"50%",background:c.co,flexShrink:0}}),
              t("div",{style:{fontFamily:'var(--tf)',fontSize:c.aurora?15:12,color:c.aurora?c.tx:c.co,fontWeight:600,flexShrink:0},children:"Spending by card"}),
              cardSpend.length>0&&t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:c.tx},children:fm(cardSpend.reduce((s,x)=>s+x.amt,0),data.currency)}),
            ]}),
            cardSpend.length>0&&t("button",{onClick:()=>onFlt({title:"Card Spending",items:spendExp.filter(e=>!!e.cardId)}),style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,background:"transparent",border:"none",flexShrink:0},children:"View all"}),
          ]}),
        ]}),
        cardSpend.length===0
          ?t("div",{style:{padding:"16px",textAlign:"center",fontSize:13,color:c.tm},children:"No card spending in this date range"})
          :t("div",{style:{padding:"4px 0"},children:cardSpend.map((x,i)=>o("button",{key:x.card.id,onClick:()=>onFlt({title:x.card.name+(x.card.last4?" ····"+x.card.last4:""),items:spendExp.filter(e=>e.cardId===x.card.id)}),className:"w100 f ia jb act95 trt",style:{padding:"10px 16px",borderBottom:i===cardSpend.length-1?"none":`1px solid ${c.brs}`},children:[
          o("div",{className:"f ia",style:{gap:10},children:[
            t("div",{style:{width:34,height:34,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16},children:"💳"}),
            o("div",{children:[t("div",{style:{fontSize:13,color:c.tx,fontWeight:500},children:x.card.name}),x.card.last4&&t("div",{style:{fontSize:12,color:c.tm,fontFamily:'var(--nf)'},children:"····"+x.card.last4})]}),
          ]}),
          o("div",{className:"f ia",style:{gap:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:c.co,letterSpacing:-0.5},children:fm(x.amt,data.currency)}),t(CR,{size:13,color:c.tm})]}),
        ]}))}),
      ]}),
    ]}),
    (()=>{const al=chMsAlerts(data,Date.now());if(!al.length)return null;const a=al[0];return o("button",{key:"msal",onClick:()=>onView("cards"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"14px 16px",background:c.sfg,border:`1px solid ${a.st.status==="danger"?c.ro+"66":c.gd+"66"}`,borderRadius:18,textAlign:"left",color:"inherit"},children:o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"f ia minw0",style:{gap:12},children:[t(ChRing,{pct:a.st.pct,col:a.st.status==="danger"?c.ro:c.gd,size:46}),o("div",{className:"minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"🎯 Card milestone"+(al.length>1?" · "+al.length+" Behind":"")}),t("div",{className:"tru",style:{fontSize:13.5,color:c.tx,fontWeight:600,marginTop:3},children:a.card.name+" · "+a.m.name}),t("div",{style:{fontSize:12,color:a.st.status==="danger"?c.ro:c.td,marginTop:2},children:fm(a.st.remaining,data.currency)+" to go · "+a.st.daysLeft+" days left"+(a.m.fee>0?" · "+fm(a.m.fee,data.currency)+" fee at risk":"")})]})]}),t(CR,{size:16,color:c.tm})]})})})(),
    t(LnHomeCard,{data,onView}),
    cDue.length>0&&o("button",{onClick:()=>onView("cards"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.gd}35`,borderRadius:18},children:[
      o("div",{className:"f ia jb",children:[
        o("div",{className:"f ia",style:{gap:10},children:[
          t("div",{style:{width:36,height:36,borderRadius:11,background:c.gd+"22",display:"flex",alignItems:"center",justifyContent:"center",color:c.gd},children:t(CC,{size:16})}),
          o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"Card bills due"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[cDue.length," ",cDue.length===1?"card":"cards"," with outstanding"]})]}),
        ]}),
        o("div",{className:"trg",children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:c.gd},children:fm(cDue.reduce((s,x)=>s+x.cycle.outstanding,0),data.currency)}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:2,fontFamily:'var(--nf)'},children:"Tap to pay"}),
        ]}),
      ]}),
    ]}),
    upBi.length>0&&o("button",{onClick:()=>onView("bills"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.lv}35`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.lv+"22",display:"flex",alignItems:"center",justifyContent:"center",color:c.lv},children:t(Bell,{size:16})}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"Bills due soon"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[upBi.length," in next 14 days · next: ",upBi[0].name," in ",upBi[0].daysLeft,"d"]})]})]}),t(CR,{size:16,color:c.tm})]})}),
    bigAlert.length>0&&o("button",{onClick:()=>onView("upcomingExp"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.ro}35`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.ro+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16},children:"⚠️"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"Big expense ahead"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[bigAlert.length," upcoming · next: ",bigAlert[0].title," · ",fm(bigAlert[0].amount,data.currency)]})]})]})  ,t(CR,{size:16,color:c.tm})]})}),
    fdSoon.length>0&&o("button",{onClick:()=>onView("investments"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.gd}35`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.gd+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16},children:"🏦"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"FD maturing soon"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[fdSoon.length," in next 30 days · next: ",fdSoon[0].name," in ",fdDaysLeft(fdSoon[0]),"d"]})]})]}),t(CR,{size:16,color:c.tm})]})}),
    sipDue.length>0&&o("button",{onClick:()=>onView("investments"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.sk}35`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.sk+"22",display:"flex",alignItems:"center",justifyContent:"center",color:c.sk},children:t(Rpt,{size:16})}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"SIP due this week"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[sipDue.length," scheduled · ",fm(sipDue.reduce((s,iv)=>s+(Number(iv.sip.amount)||0),0),data.currency)]})]})]}),t(CR,{size:16,color:c.tm})]})}),
    recurring.length>0&&o("button",{onClick:()=>onView("recurring"),className:"act99 trt",style:{display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18},children:o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",color:c.ac},children:t(Rpt,{size:16})}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:"Recurring"}),o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[recurring.length," active · ",fm(totRec,data.currency),"/mo est."]})]})]}),t(CR,{size:16,color:c.tm})]})}),
    (()=>{
      const d0=new Date();d0.setDate(d0.getDate()+hDay);d0.setHours(0,0,0,0);const dS=d0.getTime(),dE=new Date(d0.getFullYear(),d0.getMonth(),d0.getDate()+1).getTime();
      const dayList=expenses.filter(e=>!e.archived&&e.date>=dS&&e.date<dE).sort((a,b)=>b.date-a.date);
      const spent=dayList.filter(e=>e.type==="expense").reduce((a,e)=>a+(e.amount||0),0),inc=dayList.filter(e=>e.type==="income").reduce((a,e)=>a+(e.amount||0),0),back=dayList.filter(e=>e.type==="expense").reduce((a,e)=>a+Math.max(0,(e.amount||0)-netAmt(e)),0);
      const list=hRecent?recent:dayList,cu=data.currency;
      const title=hRecent?"Recent":hDay===0?"Today":hDay===-1?"Yesterday":d0.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short"});
      const nb=(l,fn,lab,dis)=>t("button",{onClick:fn,disabled:dis,"aria-label":lab,className:"act90 trt",style:{width:30,height:30,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:15,opacity:dis?.35:1},children:l});
      return o(Fragment,{children:[
        o("div",{className:"f ia jb",style:{marginTop:28,marginBottom:hRecent?12:6,gap:8},children:[o("div",{className:"f ia",style:{gap:8},children:[t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:20,color:c.tx},children:title}),streakVal>=2&&o("span",{className:"f ia",style:{gap:3,padding:"2px 8px",borderRadius:999,background:c.ac+"18",border:`1px solid ${c.ac}40`},children:[t("span",{style:{fontSize:12},children:"🔥"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,fontWeight:600},children:streakVal+"d"})]})]}),
          o("div",{className:"f ia",style:{gap:6},children:[!hRecent&&nb("‹",()=>sHDay(v=>v-1),"Previous day"),!hRecent&&nb("›",()=>sHDay(v=>Math.min(0,v+1)),"Next day",hDay>=0),t("button",{onClick:()=>sHRecent(v=>!v),className:"act95 trt",style:{padding:"0 11px",height:30,borderRadius:9,background:hRecent?c.ac+"22":"transparent",border:`1px solid ${hRecent?c.ac:c.brs}`,color:hRecent?c.ac:c.td,fontSize:12,fontFamily:'var(--nf)'},children:hRecent?"By day":"Recent"})]})]}),
        !hRecent&&o("div",{className:"f ia",style:{gap:14,marginBottom:12,flexWrap:"wrap",fontFamily:'var(--nf)',fontSize:12},children:[t("span",{style:{color:c.tm},children:dayList.length+" entr"+(dayList.length===1?"y":"ies")}),spent>0&&t("span",{style:{color:c.tx},children:"Spent −"+fm(spent,cu)}),back>0&&t("span",{style:{color:c.mt},children:"↩ "+fm(back,cu)+" Back"}),inc>0&&t("span",{style:{color:c.mt},children:"IN +"+fm(inc,cu)})]}),
        list.length===0?(hRecent?t(ES,{title:t("em",{children:"Nothing tracked yet"}),subtitle:"Tap the + below to start"}):o("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh(),padding:"26px 18px",textAlign:"center"},children:[t("div",{style:{fontSize:14,color:c.td},children:hDay===0?"Nothing logged today yet":"Nothing logged on this day"}),o("div",{className:"f jc",style:{gap:8,marginTop:12},children:[t("button",{onClick:()=>onView("add"),className:"act95 trt",style:{padding:"9px 16px",borderRadius:10,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:13,fontWeight:600},children:"＋ Add"}),hDay===0&&t("button",{onClick:()=>sHDay(-1),className:"act95 trt",style:{padding:"9px 16px",borderRadius:10,border:`1px solid ${c.brs}`,background:"transparent",color:c.tx,fontSize:13},children:"Yesterday"})]})]})):t("div",{style:{background:c.sfg,borderRadius:R,boxShadow:cardSh()},children:list.map((e,i)=>t(TX,{ctx:"home",key:e.id,expense:e,accounts:data.accounts,cards:data.cards||[],isLast:i===list.length-1,onClick:()=>onTx(e)}))})
      ]});
    })(),

    o("div",{style:{marginTop:28},children:[
      o("div",{className:"f ia jb",style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:20,color:c.tx},children:"Your accounts"}),
        o("button",{onClick:()=>onView("accounts"),className:"act95",style:{background:"transparent",border:"none",padding:0,fontSize:12,color:c.ac,fontFamily:'var(--nf)'},children:"View all"}),
      ]}),
      o("div",{className:"ox",style:{display:"flex",gap:10,paddingBottom:2,marginLeft:-2,paddingLeft:2},children:nwData.map(({acc,bal})=>
        o("button",{key:acc.id,onClick:()=>onView("accounts"),className:"act95 trt",style:{flexShrink:0,minWidth:108,background:c.sfg,borderRadius:R,boxShadow:cardSh(),padding:14,textAlign:"left",border:"none"},children:[
          t("div",{style:{width:34,height:34,borderRadius:999,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,marginBottom:10},children:acc.emoji||"💰"}),
          t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginBottom:3,maxWidth:96},children:acc.name}),
          t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:bal<0?c.co:c.tx,maxWidth:96},children:fm(bal,acc.currency||data.currency)}),
        ]}))
      }),
    ]}),

    o("button",{onClick:()=>onView("aiInsights"),className:"w100 act98 trt",style:{marginTop:20,textAlign:"left",border:"none",cursor:"pointer",background:`linear-gradient(135deg,${c.ac}17 0%,${c.sfg} 100%)`,borderRadius:R,boxShadow:cardSh(),padding:18,display:"flex",alignItems:"center",gap:14},children:[
      o("div",{className:"f1 minw0",children:[
        t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:15,color:c.tx,marginBottom:4},children:"Your AI insights are ready"}),
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.4},children:"Spending patterns & suggestions, built from what you've logged"}),
      ]}),
      t("div",{style:{width:44,height:44,borderRadius:14,background:c.ac,display:"flex",alignItems:"center",justifyContent:"center",color:fgOn(c.ac),flexShrink:0},children:t(Sparkles,{size:20})}),
    ]}),
  ]}),
  scanPick&&t(Sht,{onClose:()=>sScanPick(false),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Scan"}),
    t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 14px",lineHeight:1.45},children:"One receipt, or many photos at once."}),
    ...[["sort","🗂️","Sort many photos","Groceries, expenses, threads, lending and bills"],["single","📷","Single receipt","Your phone reads one receipt or bill",()=>{const td=new Date();const ds=td.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});setSnapMulti(false);setSnapPrompt("Add the expenses in the photo as on today's date ("+ds+")")}],["multi","🖼️","Multiple photos","Diary pages, ledgers, many receipts · sorted by date",()=>{setSnapMulti(true);setSnapPrompt("")}]].map(([id,em,ti,su,go])=>o("button",{key:id,onClick:()=>{if(id==="sort"){sScanPick(false);onView("photoSort");return}go();sScanPick(false);setSnapOpen(true);setSnapErr(null);setSnapItems(null);setSnapMonthOk(false);setSnapProgress(null);setSnapBulkPay("")},className:"w100 f ia act98 trt",style:{gap:14,padding:"14px 16px",marginBottom:10,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,textAlign:"left",color:"inherit"},children:[t("span",{style:{width:42,height:42,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:21,flexShrink:0},children:em}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:ti}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:su})]})]}))
  ]})}),
  snapOpen&&t(Sht,{onClose:()=>{setSnapOpen(false);setSnapItems(null);setSnapErr(null);setSnapBusy(false);setSnapEdit(null);setSnapMonthOk(false);setSnapProgress(null);setSnapBulkPay("");setSnapMulti(false)},children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:20,marginBottom:4},children:snapMulti?"Multi-Photo Scan":"Scan Receipt"}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:14,lineHeight:1.4},children:snapMulti?"Add several photos. Your phone reads each one and keeps every expense on its own date.":"Your phone reads the shop, date and total. Nothing is sent anywhere."}),
    t("input",{ref:snapFileRef,type:"file",accept:"image/*",capture:"environment",style:{display:"none"},onChange:ev=>{snapPhotos(ev.target.files,snapPrompt);ev.target.value=""}}),
    t("input",{ref:snapGallRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:ev=>{snapPhotos(ev.target.files,snapPrompt);ev.target.value=""}}),
    t("input",{ref:snapDocRef,type:"file",accept:"image/*,application/pdf,.pdf",multiple:true,style:{display:"none"},onChange:ev=>{snapPhotos(ev.target.files,snapPrompt);ev.target.value=""}}),
    !snapItems&&!snapBusy&&o("div",{children:[
      o("div",{className:"f ia",style:{marginBottom:14,gap:8,background:c.sfg,border:`1px solid ${c.ac}44`,borderRadius:14,padding:"10px 12px"},children:[
        t("textarea",{value:snapPrompt,onChange:ev=>setSnapPrompt(ev.target.value),rows:2,placeholder:"Hint for AI, if you use it",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--tf)',resize:"none",lineHeight:1.45,minWidth:0}}),
        t("button",{onClick:()=>snapGallRef.current?.click(),className:"act95 trt",style:{width:38,height:38,borderRadius:10,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none",flexShrink:0,alignSelf:"flex-end"},children:t(Send,{size:16})}),
      ]}),
      snapRd&&snapRd.whole&&t(PrNote,{whole:true,msg:"Your phone could not read "+(snapRd.files.length>1?"these photos":"this photo"),onAI:()=>snapPhotosAI(snapRd.files,snapPrompt)}),
      snapErr&&t("div",{style:{background:c.co+"15",border:`1px solid ${c.co}30`,borderRadius:10,padding:"10px 12px",fontSize:13,color:c.co,marginBottom:12,lineHeight:1.4},children:snapErr}),
      o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:8,marginBottom:4},children:[
        t("button",{onClick:()=>snapFileRef.current?.click(),className:"act95 trt",style:{padding:"16px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,display:"flex",flexDirection:"column",alignItems:"center",gap:8},children:[
          t("span",{style:{width:42,height:42,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(Camera,{size:22,color:c.ac})}),
          t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"Take Photo"}),
        ]}),
        t("button",{onClick:()=>snapGallRef.current?.click(),className:"act95 trt",style:{padding:"16px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,display:"flex",flexDirection:"column",alignItems:"center",gap:8},children:[
          t("span",{style:{width:42,height:42,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(ImgIc,{size:22,color:c.ac})}),
          t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"From Photos"}),
        ]}),
        t("button",{onClick:()=>snapDocRef.current?.click(),className:"act95 trt",style:{padding:"16px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,display:"flex",flexDirection:"column",alignItems:"center",gap:8},children:[
          t("span",{style:{width:42,height:42,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(Clp,{size:22,color:c.ac})}),
          t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"From Files"}),
        ]}),
      ]}),
      t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:4},children:snapMulti?"Diary page · Ledger · Receipts · Select many photos at once":"Receipt · Bill · Invoice · PDF · Select multiple"}),
    ]}),
    snapBusy&&o("div",{className:"tc",style:{padding:"28px 0"},children:[
      t("div",{style:{fontSize:36,marginBottom:10},children:"🔍"}),
      t("div",{style:{fontFamily:c.hf,fontSize:16,color:c.tx,marginBottom:4},children:snapProgress?`Scanning photo ${snapProgress.done+1} of ${snapProgress.total}…`:(snapMulti?"Reading photo…":"Reading receipt…")}),
      t("div",{style:{fontSize:12,color:c.tm},children:snapRd&&snapRd.whole?"AI is reading it":"On your phone"}),
      snapProgress&&t("div",{style:{marginTop:14,height:4,background:c.sf2,borderRadius:99,overflow:"hidden",width:"100%"},children:t("div",{style:{height:"100%",width:`${(snapProgress.done/snapProgress.total)*100}%`,background:c.ac,borderRadius:99,transition:"width 0.3s"}})}),
    ]}),
    snapItems&&!snapBusy&&(()=>{
      const now2=new Date();const curY=now2.getFullYear(),curM=now2.getMonth();
      const isOut=d=>{if(!d)return false;const pts=d.split("-").map(Number);return pts[0]!==curY||(pts[1]-1)!==curM};
      const outCount=snapItems.filter((it,i)=>snapSel[i]&&isOut(it.date)).length;
      const monthLabel=now2.toLocaleDateString("en-GB",{month:"short",year:"numeric"});
      const todayISO=now2.toISOString().slice(0,10);
      return o("div",{children:[
      snapRd&&t(PrNote,{n:snapRd.n||0,ai:snapRd.ai||0,busy:snapFixBusy,err:snapErr,msg:snapRd.byAI?"Read by AI":null,onAI:snapRd.byAI?null:snapAskLines}),
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:snapMulti?(()=>{const ds=new Set(snapItems.filter(it=>it.date&&SNAP_DATE_RE.test(it.date)).map(it=>it.date));return `Found ${snapItems.length} item${snapItems.length!==1?"S":""} · ${ds.size} date${ds.size!==1?"S":""}`})():`Found ${snapItems.length} item${snapItems.length!==1?"S":""}`}),
        t("button",{onClick:()=>{setSnapItems(null);setSnapErr(null);setSnapEdit(null);setSnapMonthOk(false);setSnapBulkPay("")},style:{background:"transparent",border:"none",color:c.ac,fontSize:12,fontFamily:'var(--nf)'},children:"Rescan"}),
      ]}),
      o("div",{style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Pay with — applies to all selected items"}),
        o("select",{value:snapBulkPay,onChange:ev=>{const v=ev.target.value;setSnapBulkPay(v);if(!v)return;const ci=v.indexOf(":");const kind=v.slice(0,ci),pid=v.slice(ci+1);setSnapItems(items=>items?items.map((it,i)=>(!snapSel[i]||it._payOverridden)?it:(kind==="acc"?{...it,mop:"account",accountId:pid,cardId:null}:{...it,mop:"card",cardId:pid,accountId:null})):items)},style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${snapBulkPay?c.ac:c.brs}`,borderRadius:12,padding:"12px",color:snapBulkPay?c.tx:c.tm,fontSize:13,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"},children:[
          t("option",{value:"",children:"Choose account or card for all…"}),
          o("optgroup",{label:"🏦 Accounts",children:data.accounts.map(a=>t("option",{key:a.id,value:"acc:"+a.id,children:(a.emoji||"🏦")+" "+a.name}))}),
          (()=>{const ucr=(data.cards||[]).filter(c2=>!c2.isExternal);return ucr.length?o("optgroup",{label:"💳 Cards",children:ucr.map(cr=>t("option",{key:cr.id,value:"card:"+cr.id,children:"💳 "+cr.name+(cr.last4?" ··"+cr.last4:"")}))}):null})(),
        ]}),
        (()=>{const n=snapItems.filter((it,i)=>snapSel[i]&&it._payOverridden).length;return n>0&&t("div",{style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.4},children:`${n} item${n>1?"s":""} kept the account/card you set individually — tap its name below to change it.`})})(),
      ]}),
      !snapMulti&&outCount>0&&!snapMonthOk&&o("div",{style:{background:"#f59e0b18",border:"1px solid #f59e0b44",borderRadius:12,padding:"12px 14px",marginBottom:12},children:[
        t("div",{style:{fontSize:13,color:"#d97706",fontWeight:600,marginBottom:8},children:`⚠ ${outCount} item${outCount>1?"s":""} have dates outside ${monthLabel}`}),
        o("div",{className:"f ia",style:{gap:8},children:[
          t("button",{onClick:()=>setSnapMonthOk(true),className:"act95 tr",style:{flex:1,padding:"9px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:13,fontWeight:500},children:"OK, keep dates"}),
          t("button",{onClick:()=>{setSnapItems(its=>its.map(it=>isOut(it.date)?{...it,date:todayISO}:it));setSnapMonthOk(true)},className:"act95 tr",style:{flex:1,padding:"9px 0",background:"#f59e0b22",border:"1px solid #f59e0b55",borderRadius:10,color:"#d97706",fontSize:13,fontWeight:600},children:"Fix → today"}),
        ]}),
      ]}),
      (()=>{const renderSnapItem=(it,i)=>{
        const isEd=snapEdit===i;
        const fldL=lbl=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:lbl});
        const inpSty={width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box"};
        return o("div",{key:i,style:{background:c.sf2,borderRadius:12,border:`1px solid ${snapSel[i]?c.ac:c.brs}`,overflow:"hidden"},children:[
          o("div",{style:{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",opacity:snapSel[i]?1:0.55},children:[
            t("input",{type:"checkbox",checked:!!snapSel[i],onChange:ev=>setSnapSel(s=>({...s,[i]:ev.target.checked})),style:{width:17,height:17,accentColor:c.ac,flexShrink:0}}),
            o("div",{style:{flex:1,minWidth:0},children:[
              o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[
                t("div",{style:{fontSize:13,color:c.tx,fontWeight:500,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",flex:1,minWidth:0},children:it.merchant||"Unknown"}),
                it._photoIdx&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,background:c.sfg,borderRadius:5,padding:"2px 5px",flexShrink:0},children:`P${it._photoIdx}`}),
              ]}),
              it.note&&t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:it.note}),
              (()=>{
                const acc=data.accounts.find(a=>a.id===it.accountId);const card=(data.cards||[]).find(cr=>cr.id===it.cardId);
                const pay=it.mop==="card"?(card?("💳 "+card.name):null):(acc?((acc.emoji||"🏦")+" "+acc.name):null);
                const outDate=!snapMulti&&isOut(it.date);
                const prefix=String(co(it.category)?.label||it.category||"other").toUpperCase()+(snapMulti?(it.date?"":" · ⚠ No date"):(it.date?(outDate?" · ⚠ "+it.date:" · "+it.date):""))+(it.time?" · 🕒 "+fmT(tsWithTime(Date.now(),it.time)):"");
                const ucr=(data.cards||[]).filter(c2=>!c2.isExternal);
                const payVal=it.mop==="card"?(it.cardId?"card:"+it.cardId:""):(it.accountId?"acc:"+it.accountId:"");
                // Tapping the pay label opens a real <select> right there — no need to open the
                // full pencil-edit panel just to move one item to a different account/card.
                // Any choice made here is marked _payOverridden so a later bulk "Pay with" pick
                // (which applies to every selected item) leaves this one alone.
                return o("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:pay?outDate?"#d97706":c.tm:c.co,marginTop:2,display:"flex",flexWrap:"wrap",alignItems:"center"},children:[
                  t("span",{children:prefix+" · "}),
                  o("select",{
                    value:payVal,
                    onClick:ev=>ev.stopPropagation(),
                    onChange:ev=>{const v=ev.target.value;if(!v)return;const ci=v.indexOf(":");const kind=v.slice(0,ci),pid=v.slice(ci+1);snapUpd(i,kind==="acc"?{mop:"account",accountId:pid,cardId:null,_payOverridden:true}:{mop:"card",cardId:pid,accountId:null,_payOverridden:true})},
                    style:{background:"transparent",border:"none",color:"inherit",font:"inherit",letterSpacing:"inherit",padding:0,margin:0,appearance:"none",cursor:"pointer",maxWidth:170},
                    children:[
                      t("option",{value:"",children:"⚠ No ACCOUNT/CARD"}),
                      o("optgroup",{label:"🏦 Accounts",children:data.accounts.map(a=>t("option",{key:a.id,value:"acc:"+a.id,children:(a.emoji||"🏦")+" "+a.name}))}),
                      ucr.length?o("optgroup",{label:"💳 Cards",children:ucr.map(cr=>t("option",{key:cr.id,value:"card:"+cr.id,children:"💳 "+cr.name+(cr.last4?" ··"+cr.last4:"")}))}):null,
                    ]
                  }),
                ]})
              })(),
            ]}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx,flexShrink:0},children:fm(it.amount,data.currency)}),
            t("button",{onClick:()=>setSnapEdit(isEd?null:i),title:"Edit item",style:{padding:"6px 7px",background:isEd?c.ac+"22":c.sfg,border:`1px solid ${isEd?c.ac+"55":c.brs}`,borderRadius:8,color:isEd?c.ac:c.td,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Pencil,{size:13})}),
          ]}),
          isEd&&(()=>{const ucr=(data.cards||[]).filter(c2=>!c2.isExternal);const cats=ceAll();const cq=it._catQ||"";const cg=it._catGrp||(it.category?catGroupId(it.category):"all");const fcs=cq?cats.filter(x=>x.label.toLowerCase().includes(cq.toLowerCase())||x.emoji.includes(cq)):cg==="all"?cats:cats.filter(x=>catGroupId(x.id)===cg);const hasPay=!!(it.accountId||it.cardId);return o("div",{style:{padding:"4px 12px 14px",display:"flex",flexDirection:"column",gap:14,borderTop:`1px solid ${c.brs}`},children:[
            o("div",{style:{marginTop:8},children:[fldL("Merchant / name"),t("input",{type:"text",value:it.merchant||"",onChange:ev=>snapUpd(i,{merchant:ev.target.value}),placeholder:"Merchant",style:inpSty})]}),
            o("div",{className:"g g2",style:{gap:8},children:[
              o("div",{children:[fldL("Amount"),o("div",{className:"f ia",style:{gap:6,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:13},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:it._amtEdit!==undefined?it._amtEdit:String(it.amount||""),onChange:ev=>{const cl=ev.target.value.replace(/[^\d.]/g,"");snapUpd(i,{_amtEdit:cl,amount:parseFloat(cl)||0})},placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--nf)',minWidth:0}})]})]}),
              o("div",{children:[fldL("Date"),t("input",{type:"date",value:it.date||"",onChange:ev=>snapUpd(i,{date:ev.target.value}),style:{...inpSty,colorScheme:c.dk?"dark":"light"}})]}),
              o("div",{children:[fldL(it.time?"Time":"Time · not on bill"),t(TimeField,{value:it.time||"",onChange:v=>snapUpd(i,{time:v||null})})]}),
            ]}),
            o("div",{children:[fldL("Mode of payment"),o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:[
              o("button",{onClick:()=>snapUpd(i,{mop:"account",cardId:null}),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",gap:6,background:it.mop!=="card"?(c.aurora?c.ac+"24":c.ac):"transparent",color:it.mop!=="card"?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:13,fontWeight:it.mop!=="card"?700:400,border:"none"},children:"🏦 Account"}),
              o("button",{onClick:()=>snapUpd(i,{mop:"card",accountId:null}),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",gap:6,background:it.mop==="card"?(c.aurora?c.ac+"24":c.ac):"transparent",color:it.mop==="card"?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:13,fontWeight:it.mop==="card"?700:400,border:"none"},children:"💳 Card"}),
            ]})]}),
            it.mop!=="card"&&o("div",{children:[fldL("Account"),t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:data.accounts.map(a=>{const s=it.accountId===a.id;return o("button",{key:a.id,onClick:()=>snapUpd(i,{accountId:a.id,cardId:null,_payOverridden:true}),className:"act95 tr f ia",style:{gap:8,padding:"9px 12px",background:s?c.sf3:c.sf,border:`1px solid ${s?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:s?c.tx:c.td,fontWeight:s?500:400},children:[t("span",{children:a.emoji}),t("span",{children:a.name})]})})})]}),
            it.mop==="card"&&o("div",{children:[fldL("Credit / debit card"),ucr.length===0?t("div",{style:{padding:"12px 14px",background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:12,color:c.tm,textAlign:"center"},children:"No cards added yet. Go to Cards section to add one."}):t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:ucr.map(cr=>{const s=it.cardId===cr.id;return o("button",{key:cr.id,onClick:()=>snapUpd(i,{cardId:cr.id,accountId:null,_payOverridden:true}),className:"act95 tr f ia",style:{gap:8,padding:"9px 12px",background:s?c.sf3:c.sf,border:`1px solid ${s?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:s?c.tx:c.td,fontWeight:s?500:400},children:[t("span",{style:{fontSize:14},children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["··",cr.last4]})]})})})]}),
            !hasPay&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,letterSpacing:.3,padding:"9px 12px",background:c.co+"12",borderRadius:10,border:`1px solid ${c.co}30`},children:"⚠ Select an account or card above to enable saving"}),
            o("div",{children:[
              o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,flexShrink:0},children:"Category"}),o("div",{className:"f ia",style:{flex:1,background:c.sfg,border:`1px solid ${cq?c.ac+"66":c.brs}`,borderRadius:8,padding:"5px 9px",gap:5},children:[t(Srch,{size:12,color:cq?c.ac:c.tm}),t("input",{value:cq,onChange:ev=>snapUpd(i,{_catQ:ev.target.value}),placeholder:"search across all groups…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:12,fontFamily:'var(--tf)',minWidth:0}}),cq&&t("button",{onClick:()=>snapUpd(i,{_catQ:""}),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:11})})]})]}),
              o("div",{style:{display:"flex",height:210},children:[
                !cq&&t("div",{style:{display:"flex",flexDirection:"column",gap:4,overflowY:"auto",paddingRight:6,flexShrink:0},children:CE_GROUPS.filter(g=>g.id!=="more"||cats.some(x=>catGroupId(x.id)==="more")).map(g=>{const on=cg===g.id;return t("button",{key:g.id,onClick:()=>snapUpd(i,{_catGrp:g.id}),className:"act95 tr",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"7px 4px",width:50,background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:10,gap:2,flexShrink:0},children:[t("span",{style:{fontSize:14},children:g.emoji}),t("span",{style:{fontSize:12,fontFamily:'var(--nf)',color:on?c.tx:c.td,lineHeight:1.2,textAlign:"center"},children:g.label})]})})}),
                (()=>{const tiles=fcs.map(x=>{const s=it.category===x.id;return o("button",{key:x.id,ref:s&&!it._catGrp&&!cq?(el=>{if(el)el.scrollIntoView({block:"nearest"})}):undefined,onClick:()=>snapUpd(i,{category:x.id,needWant:catNW(x.id)}),className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:s?c.sf3:c.sf,border:`1px solid ${s?c.ac:c.brs}`,borderRadius:12},children:[t("span",{style:{fontSize:20},children:x.emoji}),t("span",{style:{fontSize:12,color:s?c.tx:c.td,fontWeight:s?500:400,textAlign:"center",lineHeight:1.2},children:x.label})]})});
                // A scanned item can go straight into a category that doesn't exist yet.
                if(persist)tiles.push(t(QuickCatTile,{key:"__newcat",label:cq.trim()?`Create “${cq.trim()}”`:"New category",onClick:()=>setNewCat({label:cq.trim(),group:cq.trim()?"all":(it._catGrp||"all"),onPick:id=>snapUpd(i,{category:id,needWant:catNW(id),_catQ:""})})}));
                return o("div",{style:{flex:1,overflowY:"auto",paddingLeft:cq?0:8},children:(fcs.length>0||persist)?t("div",{className:"g g3",style:{gap:8},children:tiles}):t("div",{style:{padding:"16px 0",color:c.tm,fontSize:12,textAlign:"center"},children:`No match for "${cq}"`})})})(),
              ]}),
            ]}),
            o("div",{children:[fldL("Need or want"),o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:["need","want"].map(k=>{const on=(it.needWant||"want")===k,col=NW_META[k].color;return o("button",{key:k,onClick:()=>snapUpd(i,{needWant:k}),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",gap:6,background:on?col+"26":"transparent",color:on?c.tx:c.td,borderRadius:9,fontSize:13,fontWeight:on?700:400,border:"none"},children:(k==="need"?"🧷 ":"✨ ")+NW_META[k].label})})})]}),
            o("div",{children:[fldL("Note"),t("input",{type:"text",value:it.note||"",onChange:ev=>snapUpd(i,{note:ev.target.value}),placeholder:"Optional note",style:inpSty})]}),
            t("button",{onClick:()=>setSnapEdit(null),className:"act95 trt",style:{alignSelf:"flex-end",padding:"8px 16px",background:hasPay?c.ac:c.sf2,color:hasPay?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:9,fontSize:12,fontWeight:600},children:"Done"}),
          ]})})(),
        ]})
      };
      // Single-receipt mode keeps the original flat list. Multi-photo mode buckets the same
      // item cards under the date each one was read from, newest date first, undated last.
      if(!snapMulti)return o("div",{style:{display:"flex",flexDirection:"column",gap:8,marginBottom:16},children:snapItems.map(renderSnapItem)});
      const buckets=new Map();
      snapItems.forEach((it,i)=>{const k=(it.date&&SNAP_DATE_RE.test(it.date))?it.date:"__undated";if(!buckets.has(k))buckets.set(k,[]);buckets.get(k).push(i)});
      const gKeys=[...buckets.keys()].filter(k=>k!=="__undated").sort((a,b)=>b.localeCompare(a));
      if(buckets.has("__undated"))gKeys.push("__undated");
      const setGroupDate=(idxs,v)=>{if(!v)return;setSnapItems(items=>items?items.map((it,i)=>idxs.includes(i)?{...it,date:v}:it):items)};
      return o("div",{style:{display:"flex",flexDirection:"column",gap:12,marginBottom:16},children:gKeys.map(gk=>{
        const idxs=buckets.get(gk),und=gk==="__undated";
        const sel=idxs.filter(i=>snapSel[i]);
        const sub=sel.reduce((s2,i)=>s2+(Number(snapItems[i].amount)||0),0);
        const allOn=idxs.every(i=>snapSel[i]);
        const dObj=und?null:parseAIDate(gk);
        const title=und?"No date found":dObj.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",year:"numeric"});
        return o("div",{key:gk,style:{background:c.sfg,borderRadius:R,border:`1px solid ${und?c.co+"55":c.brs}`,overflow:"hidden"},children:[
          o("div",{style:{padding:"10px 12px",background:und?c.co+"10":c.sf2,borderBottom:`1px solid ${c.brs}`,display:"flex",flexDirection:"column",gap:8},children:[
            o("div",{className:"f ia",style:{gap:10},children:[
              t("input",{type:"checkbox",checked:allOn,title:"Select all in this group",onChange:ev=>{const on=ev.target.checked;setSnapSel(s=>{const n={...s};idxs.forEach(i=>{n[i]=on});return n})},style:{width:17,height:17,accentColor:c.ac,flexShrink:0}}),
              o("div",{style:{flex:1,minWidth:0},children:[
                t("div",{style:{fontSize:13,fontWeight:600,color:und?c.co:c.tx,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:(und?"⚠ ":"📅 ")+title}),
                t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:`${idxs.length} item${idxs.length!==1?"S":""}${sel.length!==idxs.length?` · ${sel.length} SELECTED`:""}`}),
              ]}),
              t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx,flexShrink:0},children:fm(sub,data.currency)}),
            ]}),
            o("div",{className:"f ia",style:{gap:8},children:[
              t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,flexShrink:0},children:und?"Set date":"Change"}),
              t("input",{type:"date",value:und?"":gk,onChange:ev=>setGroupDate(idxs,ev.target.value),style:{flex:1,minWidth:0,background:c.sf,border:`1px solid ${und?c.co+"55":c.brs}`,borderRadius:9,padding:"7px 9px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--nf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}}),
            ]}),
            und&&t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.35},children:"These lines had no readable date. Pick one above to apply it to the whole group, or edit each item individually."}),
          ]}),
          t("div",{style:{display:"flex",flexDirection:"column",gap:8,padding:8},children:idxs.map(i=>renderSnapItem(snapItems[i],i))}),
        ]})
      })});
      })(),
      (()=>{const selItems=snapItems.filter((_,i)=>snapSel[i]);const nSel=selItems.length;const missing=selItems.filter(it=>!(it.accountId||it.cardId)).length;const noDate=snapMulti?selItems.filter(it=>!(it.date&&SNAP_DATE_RE.test(it.date))).length:0;const canAdd=nSel>0&&missing===0&&noDate===0;return o("div",{children:[
        noDate>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,letterSpacing:.3,textAlign:"center",marginBottom:8},children:`⚠ ${noDate} selected item${noDate>1?"s":""} still ha${noDate>1?"ve":"s"} no date — set one on the “No date found” group above`}),
        missing>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,letterSpacing:.3,textAlign:"center",marginBottom:8},children:`⚠ ${missing} selected item${missing>1?"s":""} need${missing>1?"":"s"} an account or card — tap ✏️ to set`}),
        o("div",{className:"g g2",style:{gap:8},children:[
          t("button",{onClick:()=>{setSnapOpen(false);setSnapItems(null);setSnapErr(null);setSnapEdit(null);setSnapMonthOk(false);setSnapBulkPay("");setSnapMulti(false)},style:{padding:"13px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Cancel"}),
          t("button",{disabled:!canAdd,onClick:()=>{if(!canAdd)return;const toAdd=selItems.map(it=>({type:"expense",amount:it.amount,merchant:it.merchant||null,note:it.note||null,category:(it.category||"other").toLowerCase(),needWant:it.needWant||catNW((it.category||"other").toLowerCase()),date:tsWithTime(it.date?parseAIDate(it.date).getTime():Date.now(),it.time),hasTime:!!SNAP_TIME(it.time),currency:data.currency,accountId:it.mop==="card"?null:(it.accountId||null),cardId:it.mop==="card"?(it.cardId||null):null,source:snapMulti?"multi_photo_scan":"receipt_scan"}));const fin=(list)=>{if(list.length&&onAddExpenses)onAddExpenses(list);setSnapOpen(false);setSnapItems(null);setSnapErr(null);setSnapEdit(null);setSnapMonthOk(false);setSnapBulkPay("");setSnapMulti(false)};const pairs=[];toAdd.forEach((cand,idx)=>{const ex=findDupExpense(expenses,cand);if(ex)pairs.push({idx,cand,exist:ex})});if(pairs.length){setDupAsk({list:toAdd,pairs,fin});return}fin(toAdd)},style:{padding:"13px",background:canAdd?c.ac:c.sf2,border:"none",borderRadius:12,color:canAdd?(c.onAc||"#0a0a0a"):c.tm,fontSize:14,fontWeight:600},children:snapMulti?(()=>{const nd=new Set(selItems.map(it=>it.date).filter(Boolean)).size;return `Add ${nSel} across ${nd} date${nd!==1?"s":""}`})():`Add ${nSel} Expense${nSel!==1?"s":""}`}),
        ]}),
      ]})})(),
    ]})})(),
  ]})}),
  dupAsk&&t(DupSheet,{pairs:dupAsk.pairs,data,onCancel:()=>setDupAsk(null),onDone:flags=>{const skip=new Set(dupAsk.pairs.filter((_,k)=>flags[k]===false).map(x=>x.idx));const fin=dupAsk.fin,list=dupAsk.list.filter((_,k)=>!skip.has(k));setDupAsk(null);fin(list)}}),
  newCat&&persist&&t(QuickCatSheet,{data,persist,initialLabel:newCat.label,group:newCat.group,onCreated:id=>{newCat.onPick&&newCat.onPick(id)},onClose:()=>setNewCat(null)}),
]})}

