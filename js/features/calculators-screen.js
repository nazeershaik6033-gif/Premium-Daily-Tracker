const CALCULATORS=[{id:"budget",label:"Monthly Budget",emoji:"🧮",component:BudgetCalculator},{id:"goalInvest",label:"Goal Investing",emoji:"🎯",component:GoalInvestCard},{id:"bankStmt",label:"Bank Statement",emoji:"🧾",component:BankStmtCard}];
function CalculatorsScreen({data,persist,onView}){
  const[edit,sEdit]=useState(false);
  // Saved order (data.calcOrder) first; calculators added later fall in at the end.
  const saved=(data.calculators||{}).order||[],ordered=[...saved.map(id=>CALCULATORS.find(k=>k.id===id)).filter(Boolean),...CALCULATORS.filter(k=>!saved.includes(k.id))];
  const move=(i,dir)=>{const j=i+dir;if(j<0||j>=ordered.length)return;const ids=ordered.map(k=>k.id);[ids[i],ids[j]]=[ids[j],ids[i]];persist({calculators:{...(data.calculators||{}),order:ids}})};
  const[spendFlt]=useState(()=>{try{const s=localStorage.getItem("etp-spend-flt");return s?JSON.parse(s):{from:"",to:""}}catch{return{from:"",to:""}}});
  return o("div",{style:{padding:`8px ${GUT}px 100px`},children:[
    o("div",{style:{marginTop:12,marginBottom:4},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1.5,color:c.tm},children:"CALCULATORS"}),
      o("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:30,lineHeight:1.1,marginTop:2},children:["do the ",t("span",{style:{color:c.ac},children:"math"})]}),
      t("div",{style:{fontSize:12.5,color:c.tm,marginTop:6,lineHeight:1.5},children:"Every calculator you add lives here."})
    ]}),
    o("div",{className:"f ia jb",style:{margin:"8px 0 0"},children:[t("span",{style:{fontSize:11,color:c.tm},children:edit?"Use the arrows to move a calculator":""}),t("button",{onClick:()=>sEdit(v=>!v),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,padding:"6px 12px",fontSize:12,color:edit?c.ac:c.td},children:edit?"Done":"⇅ Reorder"})]}),
    ...ordered.map((k,i)=>{
      const card=t(k.component,{key:k.id,data,persist,cur:data.currency,spendFlt,onView});
      if(!edit)return card;
      const arrow=(dir,lbl,dis)=>t("button",{onClick:()=>move(i,dir),disabled:dis,"aria-label":lbl+" "+k.label,className:"act90 trt",style:{width:38,height:38,borderRadius:10,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:16,opacity:dis?.3:1},children:dir<0?"↑":"↓"});
      return o("div",{key:k.id,style:{marginTop:14},children:[
        o("div",{className:"f ia jb",style:{gap:8,padding:"8px 12px",background:c.sf2,borderRadius:"14px 14px 0 0",border:`1px solid ${c.brs}`,borderBottom:"none"},children:[t("span",{style:{fontSize:13,color:c.tx},children:(i+1)+". "+k.emoji+" "+k.label}),o("div",{className:"f",style:{gap:6},children:[arrow(-1,"Move up",i===0),arrow(1,"Move down",i===ordered.length-1)]})]}),
        t("div",{style:{pointerEvents:"none",marginTop:-14,opacity:.75},children:card})]});
    })
  ]});
}
