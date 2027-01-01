// === CALCULATORS (budget hero + tool grid) ===
// Monthly Budget is the screen's hero (BudgetCalculator in card mode). Every other calculator is a tile
// with a live number; the tools that also live in the side menu (Expense Planner, Investment Calculator,
// Debt Destroyer) open the same screens from here. data.calculators.order keeps the tile order.
const CALCULATORS=[
  {id:"playbook",label:"Money playbook",emoji:"📖",view:"playbook",stat:d=>({sub:mgHomeSub(d).s+` · ${Object.keys(MG_T).length} tools`})},
  {id:"goalInvest",label:"Goal investing",emoji:"🎯",view:"goalInvest",stat:d=>{const T=giTotals(d.goalInvest||[]);return T.n?{sub:`${T.n} goal${T.n===1?"":"s"} · ${sumK(T.target,d.currency||"₹")} target`,ring:T.pct}:{sub:"Set a target, log what you invest"}}},
  {id:"bankStmt",label:"Bank statement",emoji:"🧾",view:"bankStmt",stat:d=>{const ss=d.bankStmts||[],open=ss.reduce((a,s)=>a+(s.rows||[]).filter(r=>r.st==="open").length,0);
    return ss.length?{sub:`${ss.length} statement${ss.length===1?"":"s"}${open?"":" · all reviewed"}`,badge:open?`${open} to review`:null}:{sub:"Match a statement line by line"}}},
  {id:"expPlanner",label:"Can I afford it?",emoji:"🧮",view:"expPlanner",stat:d=>{const n=(d.expensePlans||[]).length;return{sub:n?`${n} plan${n===1?"":"s"} saved`:"EMI and big-buy planner"}}},
  {id:"investCalc",label:"SIP & growth",emoji:"📈",view:"investCalc",stat:d=>{const n=(d.investmentPlans||[]).length;return{sub:n?`${n} plan${n===1?"":"s"} saved`:"Compound and SIP maths"}}},
  {id:"debtPlan",label:"Debt destroyer",emoji:"⚔️",view:"debtPlan",stat:()=>({sub:"Avalanche vs snowball"})},
  {id:"emi",label:"EMI calculator",emoji:"🏦",sheet:true,stat:()=>({sub:"Rate, tenure and interest"})}
];

// Quick EMI maths: amount, yearly rate and tenure give the EMI, total interest and total paid.
function EmiCalcSheet({cur,onClose}){
  const[f,sF]=useState({amt:"",rate:"",ten:"",unit:"y"}),up=p=>sF(v=>({...v,...p}));
  const P=parseFloat(f.amt)||0,r=parseFloat(f.rate)||0,n=Math.round((parseFloat(f.ten)||0)*(f.unit==="y"?12:1));
  const emi=P>0&&n>0?lnEmi(P,n,r):0,total=lnR2(emi*n),int=Math.max(0,lnR2(total-P)),pp=total>0?P/total*100:0;
  const num=x=>x.replace(/[^\d.]/g,"");
  const lab=x=>t("label",{style:{fontSize:13,fontWeight:500,color:c.td,display:"block",margin:"14px 0 6px"},children:x});
  return t(Sht,{onClose,children:o("div",{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"EMI calculator"}),
    lab("Loan amount"),t("input",{value:f.amt,inputMode:"decimal","aria-label":"Loan amount",onChange:e=>up({amt:num(e.target.value)}),placeholder:"500000",style:lnInp()}),
    lab("Interest rate (% a year)"),t("input",{value:f.rate,inputMode:"decimal","aria-label":"Interest rate",onChange:e=>up({rate:num(e.target.value)}),placeholder:"10.5",style:lnInp()}),
    lab("Tenure"),o("div",{className:"f",style:{gap:8},children:[
      t("input",{value:f.ten,inputMode:"decimal","aria-label":"Tenure",onChange:e=>up({ten:num(e.target.value)}),placeholder:f.unit==="y"?"5":"60",style:{...lnInp(),flex:1,minWidth:0}}),
      o("div",{className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:14,flexShrink:0},children:[["y","Years"],["m","Months"]].map(([k,l])=>t("button",{key:k,onClick:()=>up({unit:k}),"aria-pressed":f.unit===k,className:"act95",style:{padding:"9px 12px",borderRadius:10,border:"none",fontSize:13,fontWeight:600,background:f.unit===k?c.sfg:"transparent",color:f.unit===k?c.tx:c.td},children:l}))})]}),
    o("div",{"data-emi":"result",style:{marginTop:16,padding:16,borderRadius:18,background:c.sf2},children:[
      t("div",{style:{fontSize:13,color:c.td},children:"Monthly EMI"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,color:c.tx,letterSpacing:-1,lineHeight:1.15},children:t(Amt,{v:emi,cu:cur})}),
      emi>0&&o(Fragment,{children:[
        o("div",{className:"f",style:{height:8,borderRadius:9,overflow:"hidden",marginTop:12},children:[t("i",{key:"p",style:{width:pp+"%",background:c.ac}}),t("i",{key:"i",style:{flex:1,background:c.co}})]}),
        o("div",{className:"f jb",style:{marginTop:10,gap:10},children:[
          o("div",{className:"minw0",children:[t("div",{style:{fontSize:12,color:c.td},children:"Principal"}),t("div",{style:{fontSize:15,fontWeight:700,color:c.ac},children:fm(P,cur)})]}),
          o("div",{className:"minw0 tc",children:[t("div",{style:{fontSize:12,color:c.td},children:"Interest"}),t("div",{style:{fontSize:15,fontWeight:700,color:c.co},children:fm(Math.round(int),cur)})]}),
          o("div",{className:"minw0 trg",children:[t("div",{style:{fontSize:12,color:c.td},children:"Total paid"}),t("div",{style:{fontSize:15,fontWeight:700,color:c.tx},children:fm(Math.round(total),cur)})]})]})]})]}),
    o("div",{className:"f",style:{marginTop:16},children:lnBtn("Close",onClose)})]})});
}

function CalcTile({k,data,onOpen,edit,first,last,onMove}){
  const s=k.stat(data)||{};
  const ring=s.ring!=null?t("div",{"aria-hidden":true,className:"f ia jc",style:{width:42,height:42,borderRadius:99,background:`conic-gradient(${c.mt} ${Math.min(100,s.ring)}%,${c.sf2} 0)`,flexShrink:0},children:t("div",{className:"f ia jc",style:{width:32,height:32,borderRadius:99,background:c.sfg,fontSize:12,fontWeight:700,color:c.tx},children:Math.round(s.ring)+"%"})}):null;
  const badge=s.badge?t("span",{className:"tru",style:{fontSize:12,fontWeight:700,padding:"3px 8px",borderRadius:99,background:c.gd+"26",color:c.gd,minWidth:0},children:s.badge}):null;
  const arrow=(d,lbl,dis)=>t("button",{onClick:e=>{e.stopPropagation();onMove(d)},disabled:dis,"aria-label":lbl+" "+k.label,className:"act90",style:{width:32,height:32,borderRadius:10,border:"none",background:c.sf2,color:c.td,opacity:dis?.35:1,fontSize:15},children:d<0?"←":"→"});
  return o("div",{role:"button",tabIndex:0,"data-calc":k.id,onClick:edit?undefined:onOpen,onKeyDown:e=>{if(!edit&&e.key==="Enter")onOpen()},className:"act98 trt",
    style:{minWidth:0,padding:14,borderRadius:18,background:c.sfg,border:`1px solid ${c.aurora?"transparent":c.brs}`,boxShadow:cardSh(),cursor:edit?"default":"pointer",display:"flex",flexDirection:"column",gap:8},children:[
    o("div",{className:"f ia jb",style:{gap:8,minHeight:42},children:[t("span",{"aria-hidden":true,className:"f ia jc",style:{width:38,height:38,borderRadius:12,background:c.sf2,fontSize:19,flexShrink:0},children:k.emoji}),ring||badge]}),
    o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontSize:15,fontWeight:700,color:c.tx,lineHeight:1.3},children:k.label}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2,lineHeight:1.4},children:s.sub})]}),
    edit&&o("div",{className:"f jb",style:{marginTop:2},children:[arrow(-1,"Move before",first),arrow(1,"Move after",last)]})]});
}

function CalculatorsScreen({data,persist,onView}){
  const[edit,sEdit]=useState(false),[emi,sEmi]=useState(false);
  // Saved order first; calculators added later fall in at the end.
  const saved=(data.calculators||{}).order||[],ordered=[...saved.map(id=>CALCULATORS.find(k=>k.id===id)).filter(Boolean),...CALCULATORS.filter(k=>!saved.includes(k.id))];
  const move=(i,dir)=>{const j=i+dir;if(j<0||j>=ordered.length)return;const ids=ordered.map(k=>k.id);[ids[i],ids[j]]=[ids[j],ids[i]];persist({calculators:{...(data.calculators||{}),order:ids}})};
  const[spendFlt]=useState(()=>{try{const s=localStorage.getItem("etp-spend-flt");return s?JSON.parse(s):{from:"",to:""}}catch{return{from:"",to:""}}});
  return o("div",{style:{padding:`8px ${GUT}px 100px`},children:[
    o("div",{className:"f ia jb",style:{gap:10,marginTop:8},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:12,color:c.tm},children:"Plan, check and grow"}),t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginTop:2},children:"Calculators"})]}),
      t("button",{onClick:()=>sEdit(v=>!v),"aria-pressed":edit,className:"act95 trt",style:{flexShrink:0,background:edit?c.ac+"26":c.sfg,border:`1px solid ${c.aurora?"transparent":c.brs}`,boxShadow:cardSh(),borderRadius:999,padding:"8px 14px",fontSize:13,fontWeight:600,color:edit?c.ac:c.td},children:edit?"Done":"⇅ Reorder"})]}),
    t(BudgetCalculator,{data,persist,cur:data.currency,spendFlt,onView}),
    o("div",{className:"f ia jb",style:{margin:"20px 2px 10px"},children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:700,color:c.tx},children:"Your calculators"}),edit&&t("span",{style:{fontSize:12,color:c.tm},children:"Use the arrows to move a tile"})]}),
    t("div",{className:"g",style:{gridTemplateColumns:"repeat(auto-fill,minmax(150px,1fr))",gap:10},children:ordered.map((k,i)=>t(CalcTile,{key:k.id,k,data,edit,first:i===0,last:i===ordered.length-1,onMove:d=>move(i,d),onOpen:()=>k.sheet?sEmi(true):onView&&onView(k.view)}))}),
    emi&&t(EmiCalcSheet,{cur:data.currency||"₹",onClose:()=>sEmi(false)})
  ]});
}
