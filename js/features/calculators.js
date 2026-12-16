// === CALCULATORS (Advanced HNI · extensible registry — add future calculators here) ===
const BUD_INFLOWS=[
  {id:"income",label:"Monthly Income"},
  {id:"additional",label:"Additional Income"},
  {id:"rental",label:"Rental Income"},
  {id:"spouse",label:"Spouse's Income"},
];
const BUD_SECTIONS=[
  {id:"essential",label:"Essential Expenses",emoji:"🏠",color:"#4F8DFD",thresh:0.40,good:"The expenses are in line with the income",bad:"Cut the unnecessary expenses",lines:[
    {id:"rent",label:"House Rent & Maintenance"},{id:"propertytax",label:"Property Tax"},{id:"utilities",label:"Utilities"},{id:"groceries",label:"Groceries"},{id:"transport",label:"Transportation"},{id:"medical",label:"Medical Expenses"},{id:"schoolfees",label:"Children School Fees"},{id:"insurance",label:"Insurance Premiums"}
  ]},
  {id:"lifestyle",label:"Lifestyle Expenses",emoji:"🎉",color:"#F59E0B",thresh:0.20,good:"The expenses are in line with the income",bad:"Cut the unnecessary expenses",lines:[
    {id:"maid",label:"Maid"},{id:"shopping",label:"Shopping"},{id:"travel",label:"Travel"},{id:"dining",label:"Dine & Entertainment"}
  ]},
  {id:"emi",label:"EMIs",emoji:"🏦",color:"#9CA3AF",thresh:0.30,good:"The leverage utilisation is good",bad:"Close the loans with higher rate ASAP",lines:[
    {id:"homeloan",label:"Home Loan EMI"},{id:"carloan",label:"Car Loan EMI"},{id:"personalloan",label:"Personal Loan EMI"},{id:"otheremi",label:"Other EMIs"}
  ]},
  {id:"invest",label:"Investments",emoji:"💼",color:"#F5B301",thresh:0.20,good:"Increase the investment",bad:"Maintain the investment — if possible, increase",lines:[
    {id:"mf",label:"Mutual Funds"},{id:"stocks",label:"Stocks"},{id:"fd",label:"Fixed Deposits"},{id:"otherinvest",label:"Others"}
  ]},
];
const BUD_SECTION_PALETTE=["#4F8DFD","#F59E0B","#9CA3AF","#F5B301","#2FC59B","#FF6B9D","#A78BFA","#5EB1FF"];
// Category → budget-line mapping helpers. Shared by the budget screen, the new-category forms and the
// "unmapped categories" tool, so they all see the same visible lines (renamed / hidden / custom ones included).
function budLineGroups(data){
  const B=(data.calculators||{}).budget||{},lc=B.lineConfig||{};
  const labels=lc.labels||{},hidden=new Set(lc.hidden||[]),customLines=lc.customLines||[],order=lc.order||{};
  const lines=(sid,def)=>{const all=[...def,...customLines.filter(l=>l.section===sid)].map(l=>({id:l.id,label:labels[l.id]||l.label})).filter(l=>!hidden.has(l.id));const ord=order[sid];if(!ord||!ord.length)return all;const ix=id=>{const i=ord.indexOf(id);return i===-1?999:i};return[...all].sort((a,b)=>ix(a.id)-ix(b.id))};
  const secs=[...BUD_SECTIONS.map(s=>({id:s.id,label:labels[s.id]||s.label,emoji:s.emoji,def:s.lines})),...(lc.customSections||[]).map(s=>({id:s.id,label:labels[s.id]||s.label,emoji:s.emoji||"📌",def:[]}))].filter(s=>!hidden.has(s.id));
  return{income:[{id:"inflow",label:"Monthly inflows",emoji:"💰",lines:lines("inflow",BUD_INFLOWS)}],expense:secs.map(s=>({id:s.id,label:s.label,emoji:s.emoji,lines:lines(s.id,s.def)}))};
}
const BUD_CAT_DEFAULT={food:"dining",groceries:"groceries",milk_curd:"groceries",eggs:"groceries",transport:"transport",bike:"transport",travel_outstation:"travel",travel_hyd:"travel",shopping:"shopping",apparel_online:"shopping",apparel_offline:"shopping",online_purchases:"shopping",household_sam:"maid",entertainment:"dining",subscriptions:"dining",gym:"medical",bills:"utilities",health:"medical",salary:"income",arrears:"income",savings_deposit:"additional",trading:"additional",interest:"additional",cashback:"additional",gift:"additional",rental:"rental",business:"additional",income_other:"additional"};
const BUD_KW={
  expense:[[/home\s*loan|housing\s*loan|mortgage/,"homeloan"],[/car\s*loan|vehicle\s*loan|auto\s*loan/,"carloan"],[/personal\s*loan/,"personalloan"],[/\bemi\b|loan/,"otheremi"],[/mutual|\bsip\b|\bmf\b/,"mf"],[/stock|share|equity|demat|trading/,"stocks"],[/\bfd\b|fixed deposit|\brd\b|deposit|ppf|epf/,"fd"],[/invest|gold|\bnps\b|crypto|bond/,"otherinvest"],[/property tax|house tax/,"propertytax"],[/rent|maintenance/,"rent"],[/school|tuition|college|fees|education/,"schoolfees"],[/insurance|premium|\blic\b/,"insurance"],[/doctor|medic|pharma|hospital|health|clinic|dental|therapy/,"medical"],[/electric|water|\bgas\b|internet|wifi|broadband|mobile|recharge|phone|\bdth\b|utilit|bill|cable/,"utilities"],[/grocer|milk|curd|\begg|veg|fruit|kirana|bread/,"groceries"],[/fuel|petrol|diesel|\bcab\b|taxi|uber|\bola\b|metro|\bbus\b|train|\bauto\b|bike|\bcar\b|parking|toll|transport|commute/,"transport"],[/maid|\bcook|servant|nanny|helper|domestic/,"maid"],[/travel|trip|flight|hotel|holiday|vacation|\btour/,"travel"],[/shop|cloth|apparel|fashion|amazon|flipkart|gadget|electronics|beauty|salon|saloon|personal care/,"shopping"],[/dine|restaurant|food|cafe|coffee|movie|entertain|\bfun\b|swiggy|zomato|\bbar\b|\bpub\b|netflix|subscr|party|game/,"dining"]],
  income:[[/spouse|wife|husband|partner/,"spouse"],[/rent/,"rental"],[/salary|bonus|arrear|reimb|payroll|wage|stipend/,"income"]]
};
// Best-guess budget line for a category (built-in default first, then name keywords). Only returns a line that
// is currently visible; null when there is no confident match (e.g. "Other", "Donation").
function budSuggestLine(cat,kind,groups){
  const id=cat&&typeof cat==="object"?cat.id:null,label=String(cat&&typeof cat==="object"?cat.label:cat||"").toLowerCase().trim();
  const vis=new Set(groups[kind].flatMap(g=>g.lines.map(l=>l.id)));
  const cand=[];
  if(id&&BUD_CAT_DEFAULT[id])cand.push(BUD_CAT_DEFAULT[id]);
  if(label)for(const[re,lid]of BUD_KW[kind]){if(re.test(label))cand.push(lid)}
  if(kind==="income")cand.push("additional");
  return cand.find(x=>vis.has(x))||null;
}
// Categories of `kind` that don't feed any visible budget line yet.
function budUnmapped(data,kind){
  const groups=budLineGroups(data),links=((data.calculators||{}).budget||{}).links||{};
  const mapped=new Set();groups[kind].forEach(g=>g.lines.forEach(l=>(links[l.id]||[]).forEach(cid=>mapped.add(cid))));
  return(kind==="income"?ciAll():ceAll()).filter(cc=>!mapped.has(cc.id));
}
// persist() patch that links categories to lines: pairs = [[lineId,catId],…]. Merge it into the same
// persist call that creates the category — two back-to-back persists would clobber each other.
function budLinkPatch(data,pairs){
  const cals=data.calculators||{},B=cals.budget||{},links={...(B.links||{})};let changed=false;
  for(const[lid,cid]of pairs){if(!lid||!cid)continue;const cl=links[lid]||[];if(!cl.includes(cid)){links[lid]=[...cl,cid];changed=true}}
  return changed?{calculators:{...cals,budget:{...B,links}}}:{};
}
function BudLinePicker({data,kind,value,onChange}){
  const g=budLineGroups(data)[kind];
  return o("select",{value:value||"",onChange:e=>onChange(e.target.value||null),style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)'},children:[
    t("option",{key:"__none",value:"",children:"Don't add to the budget"}),
    ...g.map(s=>o("optgroup",{key:s.id,label:s.emoji+" "+s.label,children:s.lines.map(l=>t("option",{key:l.id,value:l.id,children:l.label}))}))
  ]});
}
function BudLineSheet({line,kind,secLabel,cur,monthLabel,value,auto,linkedIds,catAmt,onSetVal,onToggleLink,onClose}){
  const linked=linkedIds.length>0;
  const[draft,sDraft]=useState(value==null?"":String(value));
  const[q,sQ]=useState("");const[pick,sPick]=useState(false);const[showZero,sShowZero]=useState(false);
  const cats=kind==="income"?ciAll():ceAll();
  // Only categories that actually have money this month are listed; the rest stay linked but tucked away.
  const activeIds=linkedIds.filter(cid=>catAmt(cid)!==0),idleIds=linkedIds.filter(cid=>catAmt(cid)===0);
  const catRow=cid=>{const cc=co(cid);return o("div",{key:cid,className:"f ia jb",style:{padding:"9px 0",borderBottom:`1px solid ${c.brs}`,gap:8},children:[t("span",{className:"tru",style:{fontSize:13.5,color:c.tx,flex:1,minWidth:0},children:(cc?cc.emoji+" "+cc.label:cid)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.td,flexShrink:0},children:fm(catAmt(cid),cur)}),t("button",{onClick:()=>onToggleLink(cid),"aria-label":"Unlink",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:"0 4px"},children:"×"})]})};
  const eff=value!=null?value:(auto!=null?auto:0);
  const mode=value!=null?"Manual":(linked?"Auto":"Not set");
  const modeCol=value!=null?c.gd:(linked?c.mt:c.tm);
  const dn=parseFloat(draft);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(line.label,secLabel+" · "+monthLabel),
    o("div",{className:"f ia jb",style:{padding:"12px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:24,fontWeight:300,color:c.tx},children:fm(eff,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:modeCol,border:`1px solid ${modeCol}66`,borderRadius:999,padding:"3px 9px"},children:mode})]}),
    value!=null&&auto!=null&&auto!==value&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"Your categories add up to "+fm(auto,cur)+" this month, but your own amount is being used."}),
    lnLbl("Set your own amount"),
    t("input",{value:draft,inputMode:"decimal",placeholder:linked?String(auto||0)+" (auto)":"0",onChange:e=>sDraft(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:12},children:[
      (value!=null)&&lnBtn(linked?"Back to auto":"Clear",()=>{onSetVal(null);sDraft("")},false),
      lnBtn("Save amount",()=>{if(draft===""){onSetVal(null)}else if(dn>=0){onSetVal(dn)}onClose()},true)]}),
    lnLbl("Linked categories"),
    t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginBottom:8},children:linked?"This line adds up your transactions in these categories for the month, unless you type your own amount above. Categories with nothing this month are hidden.":"Link categories so this line fills itself from your transactions."}),
    ...activeIds.map(catRow),
    linked&&activeIds.length===0&&t("div",{style:{fontSize:12,color:c.tm,padding:"8px 0"},children:"None of the linked categories have a transaction in "+monthLabel+"."}),
    idleIds.length>0&&t("button",{onClick:()=>sShowZero(v=>!v),className:"act95 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:12,padding:"9px 0 2px",fontFamily:'var(--nf)'},children:(showZero?"Hide ":"Show ")+idleIds.length+" linked with no activity this month"}),
    ...(showZero?idleIds.map(catRow):[]),
    t("button",{onClick:()=>sPick(v=>!v),className:"w100 act95 trt",style:{marginTop:10,padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.ac,fontSize:13},children:pick?"Done adding":"＋ Add categories"}),
    pick&&o("div",{style:{marginTop:10},children:[
      cats.length>9&&t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search category…",style:{...lnInp(),marginBottom:8}}),
      t("div",{className:"g g3",style:{gap:6},children:cats.filter(cc=>!q.trim()||cc.label.toLowerCase().includes(q.trim().toLowerCase())).map(cc=>{const on=linkedIds.includes(cc.id);return o("button",{key:cc.id,onClick:()=>onToggleLink(cc.id),className:"act95 trt",style:{padding:"9px 4px",background:on?c.ac+"26":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:10,color:on?c.tx:c.td,fontSize:12,textAlign:"center"},children:[t("div",{style:{fontSize:17},children:cc.emoji}),t("div",{className:"tru",children:cc.label})]})})})]}),
    o("div",{className:"f",style:{marginTop:18},children:lnBtn("Close",onClose)})
  ]})});
}
function BudgetShell({mode,onOpen,onClose,cur,monthLabel,income,outTotal,leftout,children}){
  if(mode==="page")return o("div",{style:{padding:"8px 20px 140px"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:14},children:[t(BB,{onClick:onClose}),t("div",{style:{fontFamily:c.hf,fontSize:24},children:t("em",{children:"Monthly Budget"})}),t("div",{style:{width:38}})]}),
    children]});
  const used=income>0?Math.min(100,Math.max(0,outTotal/income*100)):0,over=leftout<0,AU=!!c.aurora,soft=AU?"rgba(255,255,255,.18)":c.sf2;
  const tile=(l,v,col)=>o("div",{className:"minw0",style:{background:soft,border:AU?"1px solid rgba(255,255,255,.24)":`1px solid ${c.brs}`,borderRadius:12,padding:"8px 10px"},children:[t("div",{className:"tru",style:{fontSize:12,color:c.td},children:l}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:col||c.tx,marginTop:2},children:v})]});
  // Calculators hero: what is left after the plan, with income and planned underneath.
  return o("button",{onClick:onOpen,"data-hero":"budget",className:(AU?"au-hero ":"")+"w100 act98 trt",style:{display:"block",textAlign:"left",marginTop:12,padding:18,background:AU?undefined:`linear-gradient(135deg,${over?c.ro:c.mt}1f 0%,${c.sfg} 60%)`,border:AU?undefined:`1px solid ${over?c.ro+"66":c.brs}`,borderRadius:22,color:"inherit",boxShadow:AU?undefined:cardSh()},children:[
    o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru minw0",style:{fontSize:13,fontWeight:600,color:c.td},children:"🧮 Monthly budget · "+monthLabel}),t("span",{style:{flexShrink:0,fontSize:12,fontWeight:600,padding:"4px 10px",borderRadius:999,background:soft,color:c.td},children:"Open ›"})]}),
    o("div",{className:"f ib",style:{gap:6,flexWrap:"wrap",marginTop:6},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,letterSpacing:-1,lineHeight:1.1,color:over?c.ro:c.tx},children:t(Amt,{v:Math.abs(leftout),cu:cur})}),t("span",{style:{fontSize:15,fontWeight:600,color:c.td},children:over?"over":"left"})]}),
    t("div",{style:{fontSize:13,color:c.td,marginTop:4},children:income>0?`${fm(outTotal,cur)} planned of ${fm(income,cur)} income`:"Add your income and plan to see what's left"}),
    income>0&&t("div",{style:{height:6,borderRadius:9,background:soft,marginTop:12,overflow:"hidden"},children:t("div",{style:{width:used+"%",height:"100%",borderRadius:9,background:AU?"#fff":(over?c.ro:c.mt)}})}),
    o("div",{className:"g",style:{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginTop:12},children:[tile("Income",fm(income,cur)),tile("Planned",fm(outTotal,cur)),tile(over?"Over":"Left",fm(Math.abs(leftout),cur),over?c.ro:c.mt)]})
  ]});
}
