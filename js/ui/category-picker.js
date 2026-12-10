// === STATEMENT ANALYZER ===
// === SEARCHABLE CATEGORY PICKER (replaces plain dropdowns) ===
function CatSearchSheet({kind="expense",value,merchant,data,persist,onPick,onClose}){
  const[q,sQ]=useState("");
  const all=kind==="income"?ciAll():ceAll(),exps=(data&&data.expenses)||[];
  const mm=useMemo(()=>buildMerchantMemory(exps,data&&data.merchantRules),[exps,data&&data.merchantRules]);
  const sugId=merchant?((mm(merchant)||{}).category||null):null;
  const recents=useMemo(()=>{const seen=[];for(const e of exps){if(e.type!==kind||!e.category||seen.includes(e.category))continue;seen.push(e.category);if(seen.length>=6)break}return seen.filter(id=>all.some(x=>x.id===id))},[exps,kind]);
  const entries=useMemo(()=>all.flatMap(ct=>[{ct,sb:null,text:(ct.label||"").toLowerCase()},...((co(ct.id).subs||[]).filter(s=>s&&s!=="Other").map(sb=>({ct,sb,text:((ct.label||"")+" "+sb).toLowerCase()})))]),[kind,data&&data.categoryOverrides,data&&data.customExpenseCategories]);
  const tokens=q.trim().toLowerCase().split(/\s+/).filter(Boolean);
  const res=tokens.length?entries.filter(x=>tokens.every(tk=>x.text.includes(tk))).sort((a,b)=>(b.text.startsWith(tokens[0])-a.text.startsWith(tokens[0]))||(!!a.sb-!!b.sb)).slice(0,40):[];
  const pick=(ct,sb)=>{onPick({category:ct.id,subcategory:sb||null});onClose()};
  const row=(key,ct,sb,on)=>o("button",{key,onClick:()=>pick(ct,sb),className:"w100 f ia act99 trt",style:{padding:"11px 4px",gap:12,background:on?c.ac+"1a":"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left"},children:[t("span",{style:{fontSize:20,width:26,textAlign:"center"},children:ct.emoji||"🏷️"}),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx},children:sb?sb:ct.label}),sb&&t("div",{style:{fontSize:10.5,color:c.tm},children:ct.label})]}),on&&t("span",{style:{color:c.ac,fontSize:14},children:"✓"})]});
  const canAdd=persist&&q.trim().length>1&&!all.some(x=>(x.label||"").toLowerCase()===q.trim().toLowerCase());
  const addNew=()=>{const label=q.trim();const nc={id:"custom_"+Math.random().toString(36).slice(2),label,emoji:"🏷️",color:"#A39B8C",subs:["Other"]};const key=kind==="income"?"customIncomeCategories":"customExpenseCategories",co2=data.categoryOrder||{};persist({[key]:[...(data[key]||[]),nc],categoryOrder:{...co2,[kind]:[...(co2[kind]||[]),nc.id]}});onPick({category:nc.id,subcategory:null});onClose()};
  const byId=id=>all.find(x=>x.id===id);
  return createPortal(t("div",{style:{position:"fixed",inset:0,zIndex:95,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,.6)"},onClick:onClose,children:o("div",{onClick:e=>e.stopPropagation(),style:{width:"100%",maxWidth:640,height:"82dvh",display:"flex",flexDirection:"column",background:c.bg,border:`1px solid ${c.brs}`,borderRadius:"22px 22px 0 0",padding:"16px 16px calc(12px + env(safe-area-inset-bottom,0px))"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:c.hf,fontSize:20,fontWeight:700,color:c.tx},children:"Choose category"}),t("button",{onClick:onClose,"aria-label":"Close",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:22,padding:6},children:"×"})]}),
    t("input",{autoFocus:true,value:q,onChange:e=>sQ(e.target.value),placeholder:"Search category or sub-category…",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:"var(--tf)",marginBottom:8}}),
    o("div",{style:{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch"},children:[
      !tokens.length&&sugId&&byId(sugId)&&o(Fragment,{children:[t("div",{key:"sh",style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.ac,letterSpacing:1.2,margin:"6px 4px 2px"},children:"✨ SUGGESTED FOR “"+String(merchant).slice(0,24).toUpperCase()+"”"}),row("sug",byId(sugId),null,value===sugId)]}),
      !tokens.length&&recents.length>0&&o(Fragment,{children:[t("div",{key:"rh",style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2,margin:"10px 4px 2px"},children:"RECENT"}),...recents.map(id=>row("r"+id,byId(id),null,value===id))]}),
      !tokens.length&&t("div",{key:"ah",style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2,margin:"10px 4px 2px"},children:"ALL CATEGORIES"}),
      ...(tokens.length?res.map((x,i)=>row("s"+i,x.ct,x.sb,!x.sb&&value===x.ct.id)):all.map(ct=>row(ct.id,ct,null,value===ct.id))),
      tokens.length>0&&res.length===0&&t("div",{key:"no",style:{padding:"20px 4px",fontSize:13,color:c.tm},children:"No category matches “"+q+"”."}),
      canAdd&&t("button",{key:"add",onClick:addNew,className:"w100 act95 trt",style:{marginTop:10,padding:"12px 0",borderRadius:12,border:`1px dashed ${c.ac}`,background:"transparent",color:c.ac,fontSize:13.5},children:"＋ Add “"+q.trim()+"” as a new category"})
    ]})]})}),document.body);
}
function CatField({kind="expense",value,sub,merchant,data,persist,onChange,style,empty}){
  const[open,sOpen]=useState(false);const ct=value?co(value):null;
  return o(Fragment,{children:[
    o("button",{type:"button",onClick:()=>sOpen(true),className:"w100 f ia jb act98 trt",style:{boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:14,textAlign:"left",gap:8,...style},children:[o("span",{className:"tru",children:[ct?(ct.emoji||"")+" "+ct.label+(sub?" › "+sub:""):(empty||"Choose category")]}),t("span",{style:{color:c.tm,fontSize:12,flexShrink:0},children:"🔍 ▾"})]}),
    open&&t(CatSearchSheet,{kind,value,merchant,data,persist,onPick:onChange,onClose:()=>sOpen(false)})]});
}
