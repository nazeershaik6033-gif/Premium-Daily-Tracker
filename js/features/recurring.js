// === RECURRING (minimal) ===
// === RECURRING EXPENSES: template catalog, grouped list, 3-step wizard ===
// Each template: [title, emoji, category id (mapped onto the user's closest category), default frequency].
const REC_GROUPS=[
  {g:"Telecom",items:[["Mobile Recharge","📱","bills","monthly"],["WiFi/Broadband","📶","bills","monthly"]]},
  {g:"Home & Utilities",items:[["House Rent","🏠","bills","monthly"],["Groceries","🛒","groceries","monthly"],["Staff Salary","🧑‍🍳","bills","monthly"],["Electricity","💡","bills","monthly"],["Piped Gas/LPG","🔥","bills","monthly"],["Milk","🥛","milk_curd","monthly"],["Newspaper","📰","bills","monthly"],["Water Purifier","💧","bills","yearly"],["AC Service","❄️","bills","yearly"],["Property Tax","🏛️","bills","yearly"],["Municipal Water","🚰","bills","quarterly"],["Society Maintenance","🏢","bills","monthly"]]},
  {g:"Insurance & Investments",items:[["Term Life Insurance","🛡️","bills","yearly"],["Health Insurance","🏥","health","yearly"],["Vehicle Insurance","🚗","bills","yearly"],["Mutual Fund SIP","📈","other","monthly"],["Recurring Deposit","🏦","other","monthly"],["PPF","🪙","other","yearly"]]},
  {g:"Subscriptions",items:[["OTT Subscription","🎬","subscriptions","monthly"],["AI Subscription","🤖","subscriptions","monthly"]]},
  {g:"Fitness & Wellness",items:[["Gym Membership","🏋️","gym","monthly"],["Yoga/Sports Coaching","🧘","gym","monthly"]]},
  {g:"Education",items:[["Education","🎓","other","quarterly"]]},
  {g:"Other",items:[["Other","📦","other","monthly"]]}
];
const REC_METHODS=["UPI","Credit Card","Debit Card","Bank Mandate / Auto-debit","Net Banking","Cash"];
const recCatOk=id=>{const all=ceAll();return all.some(x=>x.id===id)?id:(all.some(x=>x.id==="other")?"other":(all[0]&&all[0].id)||"food")};
const recToTpl=(g,it)=>({title:it[0],emoji:it[1],cat:recCatOk(it[2]),freq:it[3],group:g});
// Searchable grouped template list (used inline when nothing is set up yet, and in the + picker).
function RecCatalog({onPick}){
  const[q,sQ]=useState("");const ql=q.trim().toLowerCase();
  const groups=REC_GROUPS.map(G=>({g:G.g,items:G.items.filter(it=>!ql||it[0].toLowerCase().includes(ql)||G.g.toLowerCase().includes(ql))})).filter(G=>G.items.length);
  return o("div",{children:[
    o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",marginBottom:6},children:[t(Srch,{size:14,color:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)',minWidth:0}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:12})})]}),
    groups.length===0&&o("div",{style:{padding:"14px 0",textAlign:"center"},children:[t("div",{style:{color:c.tm,fontSize:12.5,marginBottom:10},children:`No template matches "${q.trim()}"`}),t("button",{onClick:()=>onPick({title:q.trim(),emoji:"📦",cat:recCatOk("other"),freq:"monthly",group:"Other"}),className:"act95 trt",style:{padding:"10px 16px",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:13,fontWeight:600},children:`Add “${q.trim()}”`})]}),
    ...groups.map(G=>o("div",{key:G.g,children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"14px 0 4px"},children:G.g}),...G.items.map(it=>t("button",{key:it[0],onClick:()=>onPick(recToTpl(G.g,it)),className:"w100 f ia act98 trt",style:{padding:"10px 4px",gap:12,background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left"},children:[t("span",{style:{width:36,height:36,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:it[1]}),t("span",{style:{fontSize:14,color:c.tx},children:it[0]})]}))]}))
  ]});
}
function Recur({data,persist,onAdd,onDelete,onEdit,onStop,onResume,onClose}){
  const[showStopped,sShowStopped]=useState(false);const[chip,sChip]=useState("all");const[picker,sPicker]=useState(false);
  const[tab,sTab]=useState("all"),[addSav,sAddSav]=useState(false);   // tab: all | exp | sav
  const plans=savAutoOf(data).plans,savOn=plans.filter(p=>!p.stopped),savMo=savPlanMonthly(data),showExp=showStopped||tab!=="sav";
  const[stopId,sStopId]=useState(null);const[delId,sDelId]=useState(null);
  const tIso=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
  const[stopIso,sStopIso]=useState(tIso());
  const cur=data.currency,today=new Date().setHours(0,0,0,0);
  const act=data.recurring.filter(r=>!r.stopped),stp=data.recurring.filter(r=>r.stopped).sort((a,b)=>(b.stopDate||0)-(a.stopDate||0));
  const totMo=act.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);
  const fd=ts=>new Date(ts).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"});
  // Per-item stats from the expenses it has posted.
  const stats=useMemo(()=>{const m={};for(const e of (data.expenses||[])){if(!e.recurringId||e.type!=="expense")continue;const s=m[e.recurringId]||(m[e.recurringId]={spent:0,n:0,last:0});s.spent+=netAmt(e);s.n++;if(e.date>s.last)s.last=e.date}return m},[data.expenses]);
  const grp=r=>r.group||co(r.category).label;
  const dueInfo=r=>{const s=stats[r.id],postedToday=s&&new Date(s.last).setHours(0,0,0,0)===today;const days=Math.round((new Date(r.nextDate).setHours(0,0,0,0)-today)/864e5);
    if(postedToday)return{label:"Posted today",col:c.mt,today:true,amt:r.amount};
    if(days<=0)return{label:"Due today",col:c.gd,today:true,amt:r.amount};
    return{label:days===1?"Due tomorrow":`Due in ${days} days · ${new Date(r.nextDate).toLocaleDateString("en-US",{month:"short",day:"numeric"})}`,col:c.td,today:false,amt:r.amount}};
  const groups=[...new Set(act.map(grp))];
  const chips=[["all","All"],["today","Due Today"],...groups.map(g=>["g:"+g,g])];
  const list0=showStopped?stp:act;
  const list=showStopped?stp:act.filter(r=>chip==="all"||(chip==="today"?dueInfo(r).today:("g:"+grp(r))===chip));
  const sections=showStopped?[{g:null,items:list}]:[...new Set(list.map(grp))].map(g=>({g,items:list.filter(r=>grp(r)===g)}));
  const ib={padding:"4px",background:"transparent",border:"none"};
  const card=(r)=>{const cat=co(r.category),di=dueInfo(r),s=stats[r.id]||{spent:0};
    return o("div",{key:r.id,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,marginBottom:10,overflow:"hidden",opacity:showStopped?.85:1},children:[
      o("div",{className:"f ia",style:{gap:12,padding:"13px 14px 10px"},children:[
        t("span",{style:{width:38,height:38,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:r.emoji||cat.emoji}),
        o("div",{className:"f1 minw0 tl",children:[t("div",{className:"tru",style:{fontSize:14.5,fontWeight:500,color:c.tx},children:r.merchant||r.payee||cat.label}),(r.note||r.payMethod)&&t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:[r.note,r.payMethod].filter(Boolean).join(" · ")})]}),
        o("div",{className:"f",style:{gap:2,flexShrink:0},children:showStopped?[t("button",{key:"r",onClick:()=>onResume&&onResume(r.id),style:{...ib,color:c.ac,fontFamily:'var(--nf)',fontSize:12},children:"Resume"}),t("button",{key:"e",onClick:()=>onEdit&&onEdit(r),style:{...ib,color:c.ac+"cc"},children:t(Pencil,{size:12})}),t("button",{key:"d",onClick:()=>sDelId(r.id),style:{...ib,color:c.co},children:t(X,{size:13})})]
          :[t("button",{key:"e",onClick:()=>onEdit&&onEdit(r),"aria-label":"Edit",style:{...ib,color:c.ac+"cc"},children:t(Pencil,{size:12})}),t("button",{key:"s",onClick:()=>{sStopIso(tIso());sStopId(r.id)},"aria-label":"Stop",style:{...ib,color:c.tm},children:t(X,{size:13})})]})
      ]}),
      o("div",{className:"f jb",style:{padding:"0 14px 12px"},children:[o("div",{className:"tl",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Frequency"}),t("div",{style:{fontSize:12.5,color:c.tx,marginTop:2},children:(MFQ[r.frequency]||{label:r.frequency}).label})]}),o("div",{className:"tr",style:{textAlign:"right"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Total spent"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx,marginTop:2},children:fm(s.spent,r.currency||cur)})]})]}),
      o("div",{className:"f ia jb",style:{padding:"9px 14px",background:c.sf2},children:[t("span",{style:{fontSize:12,color:showStopped?c.tm:di.col,fontWeight:600},children:showStopped?"Stopped · effective "+(r.stopDate?fd(r.stopDate):"—"):"📅 "+di.label}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx},children:fm(r.amount,r.currency||cur)})]})
    ]})};
  return o("div",{style:{padding:`8px ${GUT}px 110px`},children:[
    t(SH,{title:t("em",{children:showStopped?"Stopped":"Recurring"}),onBack:showStopped?()=>sShowStopped(false):onClose,right:o("div",{className:"f ia",style:{gap:8},children:[!showStopped&&t("button",{onClick:()=>tab==="sav"?sAddSav(true):sPicker(true),"aria-label":"Add recurring",title:"Add recurring",className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center"},children:t(Plus,{size:20,strokeWidth:2.5})}),t("button",{onClick:()=>sShowStopped(v=>!v),"aria-label":showStopped?"Show active":"Show stopped",title:showStopped?"Active":"Stopped",className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:showStopped?c.ac:c.sf2,border:`1px solid ${c.brs}`,color:showStopped?"#0a0a0a":c.tx,fontSize:15,position:"relative"},children:["🗂",stp.length>0&&!showStopped&&t("span",{style:{position:"absolute",top:-4,right:-4,minWidth:16,height:16,borderRadius:8,background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:12,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"},children:stp.length})]})]})}),
    !showStopped&&act.length+savOn.length>0&&o("div",{"data-hero":"recurring",className:c.aurora?"au-hero":undefined,style:cardSt({padding:18,marginBottom:12}),children:[
      t("div",{style:{fontSize:13,color:c.tm},children:"Going out every month (est.)"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,color:c.tx,margin:"4px 0"},children:fm(Math.round(totMo+savMo),cur)}),
      t("div",{style:{fontSize:13,color:c.tm},children:[act.length&&`${fm(Math.round(totMo),cur)} expenses`,savOn.length&&`${fm(Math.round(savMo),cur)} savings`,`${act.length+savOn.length} active`].filter(Boolean).join(" · ")})]}),
    !showStopped&&t("div",{className:"f",style:{gap:8,marginBottom:14},children:[["all","All"],["exp","Expenses"],["sav","Savings"]].map(([k,l])=>savChip(tab===k,l,()=>sTab(k),k))}),
    (showStopped?plans.length>savOn.length:tab!=="exp"&&(tab==="sav"||savOn.length>0))&&t(SavPlanList,{data,persist,stopped:showStopped,onAdd:()=>sAddSav(true)}),
    addSav&&t(SavPlanSht,{data,persist,onClose:()=>sAddSav(false)}),
    !showStopped&&showExp&&act.length>0&&o(Fragment,{children:[
      savOn.length>0&&tab==="all"&&t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx,margin:"6px 2px 10px"},children:"Expenses"}),
      t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.45,margin:"-4px 2px 12px"},children:"Recurring expenses add themselves on their due date. To skip one month, use Monthly Budget → Planner."}),
      groups.length>0&&t("div",{className:"f",style:{gap:8,overflowX:"auto",marginBottom:14,paddingBottom:2},children:chips.map(([k,l])=>t("button",{key:k,onClick:()=>sChip(k),className:"act95 trt",style:{flexShrink:0,padding:"8px 14px",borderRadius:10,fontSize:13,background:chip===k?c.ac+"26":"transparent",border:`1px solid ${chip===k?c.ac:c.brs}`,color:chip===k?c.tx:c.td,whiteSpace:"nowrap"},children:(chip===k?"✓ ":"")+l}))})
    ]}),
    showStopped&&stp.length+plans.length-savOn.length===0&&t(ES,{title:t("em",{children:"Nothing stopped"}),subtitle:"Recurring items you stop will appear here with their effective date"}),
    !showStopped&&showExp&&act.length===0&&o(Fragment,{children:[o("div",{style:{textAlign:"center",padding:"22px 0 14px"},children:[t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.td},children:"No active expenses"}),t("div",{style:{fontSize:12.5,color:c.tm,marginTop:6},children:"Add recurring expenses to see them here"})]}),t("div",{style:{fontFamily:c.hf,fontSize:15,color:c.tx,fontWeight:600,marginTop:6},children:"Add recurring"}),tab==="all"&&!savOn.length&&savTypePick(()=>sAddSav(true)),t(RecCatalog,{onPick:onAdd})]}),
    ...(list0.length&&showExp?sections.map(S=>o("div",{key:S.g||"s",children:[S.g&&t("div",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,margin:"6px 2px 10px"},children:S.g}),...S.items.map(card)]})):[]),
    !showStopped&&showExp&&act.length>0&&list.length===0&&t("div",{style:{textAlign:"center",color:c.tm,fontSize:13,padding:"20px 0"},children:chip==="today"?"Nothing due today.":"Nothing in this group."}),
    picker&&t(Sht,{onClose:()=>sPicker(false),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:700,color:c.tx,marginBottom:10},children:"Add recurring"}),savTypePick(()=>{sPicker(false);sAddSav(true)}),t(RecCatalog,{onPick:tp=>{sPicker(false);onAdd(tp)}})]})}),
    stopId&&t(Sht,{onClose:()=>sStopId(null),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22},children:"Stop recurring?"}),t("div",{style:{fontSize:13,color:c.td,marginTop:8},children:"Past auto-posted expenses stay; none will be added after the effective date."}),t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",margin:"16px 0 6px"},children:"Effective date"}),t("input",{type:"date",value:stopIso,onChange:e=>sStopIso(e.target.value),style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 14px",color:c.tx,fontSize:14,colorScheme:c.dk?"dark":"light"}}),o("div",{className:"f",style:{gap:10,marginTop:18},children:[t("button",{onClick:()=>sStopId(null),style:{flex:1,padding:"12px 0",borderRadius:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx},children:"Cancel"}),t("button",{onClick:()=>{if(!stopIso)return;const[y,m,dd]=stopIso.split("-").map(Number);onStop&&onStop(stopId,new Date(y,m-1,dd).getTime());sStopId(null);sShowStopped(true)},style:{flex:1,padding:"12px 0",borderRadius:12,background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),fontWeight:600},children:"Stop"})]})]})}),
    delId&&t(CSht,{onClose:()=>sDelId(null),title:"Delete permanently?",subtitle:"This removes it from the Stopped list. Past auto-posted expenses stay.",onConfirm:()=>{onDelete(delId);sDelId(null)},confirmLabel:"Delete"})
  ]});
}

function NewRec({data,onSave,onCancel,editing,preset}){
  const iE=!!editing,cats=ceAll(),ucr=(data.cards||[]).filter(c2=>!c2.isExternal);
  const[step,sStep]=useState(0),[tried,sTried]=useState(false);
  const[n,sN]=useState(iE?(editing.merchant||editing.payee||""):(preset?preset.title:""));
  const[nt,sNt]=useState(iE&&editing.note||"");
  const[ct,sCt]=useState(iE?editing.category:(preset?preset.cat:recCatOk("bills")));
  const[am,sAm]=useState(iE?String(editing.amount):"");
  const[fq,sFq]=useState(iE?editing.frequency:(preset?preset.freq:"monthly"));
  const[mop,sMop]=useState(iE?(editing.cardId?"card":"account"):"account");
  const[aId,sAId]=useState(iE?(editing.accountId||(data.accounts[0]&&data.accounts[0].id)):(data.accounts[0]&&data.accounts[0].id));
  const[cId,sCId]=useState(iE&&editing.cardId||null);
  const[pm,sPm]=useState(iE&&editing.payMethod||"");
  const[dt,sDt]=useState(iE?editing.nextDate:Date.now());
  const group=iE?editing.group:(preset?preset.group:undefined),emoji=iE?editing.emoji:(preset?preset.emoji:undefined);
  const dStr=ts=>{const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
  const errs=[!n.trim()?"Enter a title":null,!(parseFloat(am)>0)?"Enter the amount":(mop==="card"?!cId:!aId)?"Choose where it is paid from":null,!dt?"Pick a start date":null];
  const next=()=>{sTried(true);if(errs[step])return;sTried(false);sStep(step+1)};
  const save=()=>{sTried(true);if(errs[0]||errs[1]||errs[2])return;const z=new Date(dt);z.setHours(0,0,0,0);
    onSave({...(iE?{id:editing.id,createdAt:editing.createdAt}:{}),amount:parseFloat(am),currency:data.currency,accountId:mop==="card"?null:aId,cardId:mop==="card"?(cId||null):null,category:ct,merchant:n.trim(),note:nt.trim()||null,frequency:fq,payMethod:pm||null,group:group||null,emoji:emoji||null,nextDate:z.getTime()})};
  const lbl=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"14px 0 6px"},children:x});
  const inp={width:"100%",boxSizing:"border-box",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,padding:"13px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"};
  const stepper=o("div",{className:"f ia jb fw",style:{margin:"0 0 18px",rowGap:8},children:["Overview","Frequency","Schedule"].map((s,i)=>o("div",{key:s,className:"f ia",style:{gap:6,flex:i<2?1:"none"},children:[t("span",{style:{width:20,height:20,borderRadius:10,background:i<=step?c.ac:c.sf2,color:i<=step?(c.onAc||"#0a0a0a"):c.tm,fontSize:12,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"},children:i<step?"✓":i+1}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:i===step?c.tx:c.tm},children:s}),i<2&&t("div",{style:{flex:1,height:1,background:i<step?c.ac:c.brs,marginLeft:4}})]}))});
  const err=tried&&errs[step]?t("div",{style:{fontSize:12,color:c.ro,margin:"10px 0"},children:"⚠ "+errs[step]}):null;
  const btn=(label,onClick,primary)=>t("button",{onClick,className:"act95 tr",style:{flex:1,padding:"13px 0",borderRadius:12,fontSize:14,fontWeight:600,border:primary?"none":`1px solid ${c.brs}`,background:primary?(c.aurora?c.ac+"24":c.ac):"transparent",color:primary?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.tx},children:label});
  const chipBtn=(on,label,onClick,key)=>t("button",{key,onClick,className:"act95 tr f ia",style:{gap:8,padding:"10px 12px",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:on?c.tx:c.td,fontWeight:on?500:400},children:label});
  return o("div",{style:{padding:"8px 24px 40px"},children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t(BB,{onClick:step>0?()=>sStep(step-1):onCancel}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:22},children:t("em",{children:iE?"Edit Recurring Expense":"Add recurring expense"})}),(group||n)&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:group||n})]})]}),
    stepper,
    step===0&&o(Fragment,{children:[
      t(FI,{label:"Expense Title",value:n,onChange:sN,placeholder:"e.g., Netflix, Rent"}),
      o("div",{style:{marginTop:14},children:[t(FI,{label:"Description (Optional)",value:nt,onChange:sNt,placeholder:"Notes"})]}),
      lbl("Category"),
      t(CatField,{value:ct,data,persist:typeof persist==="function"?persist:undefined,onChange:v=>sCt(v.category),style:{padding:"13px 14px"}}),
      err,
      o("div",{className:"f",style:{gap:10,marginTop:18},children:[btn("Cancel",onCancel),btn("Next",next,true)]})
    ]}),
    step===1&&o(Fragment,{children:[
      lbl("Expense amount"),
      o("div",{className:"f ia",style:{gap:8},children:[t("div",{style:{...inp,width:64,flexShrink:0,textAlign:"center",color:c.td},children:data.currency}),t("input",{value:am,inputMode:"decimal",placeholder:"0",onChange:e=>sAm(e.target.value.replace(/[^\d.]/g,"")),style:inp})]}),
      lbl("Frequency"),
      t("select",{value:fq,onChange:e=>sFq(e.target.value),style:inp,children:FQ.map(f=>t("option",{key:f.id,value:f.id,children:f.label}))}),
      lbl("Paid from"),
      o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:[["account","🏦 Account"],["card","💳 Card"]].map(([k,l])=>t("button",{key:k,onClick:()=>sMop(k),className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:mop===k?(c.aurora?c.ac+"24":c.ac):"transparent",color:mop===k?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:13,fontWeight:mop===k?700:400,border:"none"},children:l}))}),
      mop==="account"?o("div",{className:"f sx",style:{gap:8,overflowX:"auto",marginTop:10},children:data.accounts.map(a=>chipBtn(aId===a.id,[t("span",{key:"e",children:a.emoji}),t("span",{key:"n",children:a.name})],()=>sAId(a.id),a.id))})
        :(ucr.length===0?t("div",{style:{padding:"12px 14px",background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:12,color:c.tm,textAlign:"center",marginTop:10},children:"No cards added yet. Go to Cards section to add one."}):o("div",{className:"f sx",style:{gap:8,overflowX:"auto",marginTop:10},children:ucr.map(cr=>chipBtn(cId===cr.id,[t("span",{key:"e",children:"💳"}),t("span",{key:"n",children:cr.name}),cr.last4&&t("span",{key:"l",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"··"+cr.last4})],()=>sCId(cr.id),cr.id))})),
      lbl("Payment method (optional)"),
      t("select",{value:pm,onChange:e=>sPm(e.target.value),style:inp,children:[t("option",{key:"",value:"",children:"Not specified"}),...REC_METHODS.map(m=>t("option",{key:m,value:m,children:m}))]}),
      err,
      o("div",{className:"f",style:{gap:10,marginTop:18},children:[btn("Back",()=>sStep(0)),btn("Next",next,true)]})
    ]}),
    step===2&&o(Fragment,{children:[
      lbl(iE?"Next due date":"Start date"),
      t("input",{type:"date",value:dStr(dt),onChange:e=>{const[y,m,d]=e.target.value.split("-").map(Number);if(!y)return;const x=new Date(dt);x.setFullYear(y,m-1,d);sDt(x.getTime())},style:inp}),
      o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",marginTop:14,fontSize:12.5,color:c.td,lineHeight:1.6},children:[t("div",{style:{color:c.tx,fontWeight:600},children:(emoji||(co(ct)||{}).emoji||"")+" "+(n.trim()||"Recurring expense")}),`${fm(parseFloat(am)||0,data.currency)} · ${(MFQ[fq]||{}).label||fq}${pm?" · "+pm:""}`,t("br",{key:"b"}),"Auto-posts to your expenses on each due date, starting "+new Date(dt).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})+"."]}),
      err,
      o("div",{className:"f",style:{gap:10,marginTop:18},children:[btn("Back",()=>sStep(1)),btn(iE?"Save changes":"Add Expense",save,true)]})
    ]})
  ]});
}



