// === MONEY PLAYBOOK: the screen ===
// view "playbook": seven tabs (Check, Learn, Cover, Goals, Decide, Tax, Grow). Numbers: playbook-tools.js, playbook-more.js. Chapters: playbook-learn.js.
let _mgUi={tab:"check",tool:null,ch:null,back:[]};      // kept while you visit another screen
const MG_GOALS=[["Trip","✈️",150000,1,1],["Car","🚗",800000,4,1],["Home, first payment","🏠",1500000,6,1],["Child's college","🎓",1500000,14,4],["Wedding","💍",1500000,5,1],["Retirement","🏖️",0,25,25],["Year off","🌴",0,4,1]];
const MG_PRI=["Must have","Want","Nice to have"];
const mgCol=st=>c[(MG_ST[st]||MG_ST.todo)[1]];
const mgTop=()=>{const e=document.querySelector("[data-mg=page]");if(e&&e.parentElement)e.parentElement.scrollTop=0};
const mgH=(k,l,v,say,more)=>o("div",{"data-hero":"playbook","data-mg":k,className:c.aurora?"au-hero":undefined,style:{background:c.aurora?undefined:`linear-gradient(135deg,${c.ac}1f 0%,${c.sfg} 62%)`,
  border:c.aurora?undefined:`1px solid ${c.brs}`,borderRadius:22,padding:18,marginTop:12},children:[t("div",{style:{fontSize:13,color:c.aurora?"rgba(255,255,255,.9)":c.td},children:l}),
  t("div",{"data-mg":"val",style:{fontFamily:"var(--nf)",fontSize:String(v).length>16?22:34,fontWeight:700,letterSpacing:-.6,lineHeight:1.2,margin:"2px 0 4px",color:c.aurora?"#fff":c.tx},children:v}),
  say&&t("div",{"data-mg":"say",style:{fontSize:15,lineHeight:1.45,color:c.aurora?"#fff":c.td},children:say}),more]});
const mgHBtn=(x,f)=>t("button",{key:x,onClick:f,className:"act95 tr",style:{minHeight:44,padding:"10px 18px",borderRadius:999,border:"none",fontSize:15,fontWeight:600,background:c.aurora?"#fff":c.ac,color:c.aurora?"#4338A8":(c.onAc||fgOn(c.ac))},children:x});

// ---- pictures ----
// One bar split into parts, or (sep) one bar per row.
function MgBars({bars,sep,pct,cur}){
  const L=bars.filter(b=>b[1]>0||sep),T=L.reduce((s,b)=>s+b[1],0)||1,mx=Math.max(...L.map(b=>b[1]),1),val=b=>pct?b[1]+"%":`${fm(Math.round(b[1]),cur)}${sep?"":` · ${Math.round(b[1]/T*100)}%`}`;
  const row=b=>o("div",{key:b[0],className:"f ia jb",style:{gap:10,padding:"7px 0",fontSize:15,color:c.tx},
    children:[o("span",{className:"f ia minw0",style:{gap:9},children:[t("i",{style:{width:11,height:11,borderRadius:4,background:c[b[2]],flexShrink:0}}),t("span",{children:b[0]})]}),
    t("span",{style:plnNf(15),children:val(b)})]});
  return o("div",{"data-mg":"bars",style:{padding:"12px 0 8px"},children:sep?L.map(b=>o("div",{key:b[0],style:{marginBottom:6},children:[row(b),plnBar(b[1]/mx*100,c[b[2]],10)]}))
    :[t("div",{key:"b",className:"f",style:{height:18,gap:2,borderRadius:6,overflow:"hidden",marginBottom:8},children:L.map(b=>t("i",{key:b[0],style:{width:b[1]/T*100+"%",minWidth:3,background:c[b[2]]}}))}),...L.map(row)]});
}
// Two lines over the years. Touch or move over it to read a year.
function MgLine({a,b,la,lb,x,cur}){
  const[at,sAt]=useState(null),n=a.length-1,W=320,H=150,lo=Math.min(0,...a,...b),hi=Math.max(...a,...b,1),X=i=>5+i/n*(W-10),Y=v=>H-6-(v-lo)/(hi-lo)*(H-16),P=L=>L.map((v,i)=>(i?"L":"M")+X(i).toFixed(1)+","+Y(v).toFixed(1)).join(""),i=at==null?n:at;
  const mv=e=>{const r=e.currentTarget.getBoundingClientRect();sAt(Math.max(0,Math.min(n,Math.round((e.clientX-r.left)/r.width*n))))};
  const key=(l,v,col)=>o("div",{className:"f ia",style:{gap:7,fontSize:13,color:c.td},children:[t("i",{style:{width:14,height:4,borderRadius:3,background:col}}),t("span",{children:l}),t("b",{style:plnNf(13),children:fs(v,cur)})]});
  return o("div",{"data-mg":"line",style:{padding:"14px 0 10px"},children:[
    o("div",{className:"f ia jb fw",style:{gap:10,marginBottom:10},children:[t("span",{"data-mg":"line-at",style:{fontSize:13,fontWeight:600,color:c.tx},children:`After ${i} ${i===1?"year":x}`}),key(la,a[i],c.sk),key(lb,b[i],c.gd)]}),
    o("svg",{viewBox:`0 0 ${W} ${H}`,width:"100%",role:"img","aria-label":`${la} ${fs(a[n],cur)}, ${lb} ${fs(b[n],cur)} after ${n} years`,onPointerMove:mv,onPointerDown:mv,onPointerLeave:()=>sAt(null),style:{display:"block",touchAction:"pan-y",cursor:"crosshair"},children:[
      ...[0,.5,1].map(k=>t("line",{key:"g"+k,x1:0,x2:W,y1:10+k*(H-16),y2:10+k*(H-16),stroke:c.brs,strokeWidth:1})),
      t("line",{x1:X(i),x2:X(i),y1:6,y2:H-6,stroke:c.tm,strokeWidth:1,strokeDasharray:"3 3",opacity:at==null?0:1}),
      ...[[b,c.gd],[a,c.sk]].map(([L,col],k)=>o("g",{key:k,children:[t("path",{d:P(L),fill:"none",stroke:col,strokeWidth:2.4,strokeLinejoin:"round",strokeLinecap:"round"}),t("circle",{cx:X(i),cy:Y(L[i]),r:4.5,fill:col,stroke:c.sfg,strokeWidth:2})]}))]}),
    o("div",{className:"f jb",style:{fontSize:12,color:c.tm,marginTop:4},children:[t("span",{children:"Now"}),t("span",{children:`${n} ${x}`})]})]});
}
const mgMark=ok=>t("span",{"aria-label":ok?"Passes":"Does not pass",className:"f ia jc",style:{width:22,height:22,borderRadius:99,flexShrink:0,fontSize:13,fontWeight:700,background:(ok?c.mt:c.ro)+"22",color:ok?c.mt:c.ro},children:ok?"✓":"✕"});
const mgRows=rows=>rows.map((r,i)=>o("div",{key:i,className:"f jb",style:{gap:14,padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
  o("div",{className:"minw0",style:{flex:"1 1 auto"},children:[t("div",{style:{fontSize:15,color:c.tx},children:r[0]}),r[2]&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2,lineHeight:1.4},children:r[2]})]}),
  r[1]&&t("div",{style:{...plnNf(15),textAlign:"right",flex:"0 1 auto",maxWidth:"55%",color:r[3]?c[r[3]]:c.tx},children:r[1]})]}));
const mgTable=T=>o("table",{"data-mg":"table",style:{width:"100%",borderCollapse:"collapse",fontSize:13,color:c.tx,margin:"4px 0"},
  children:[t("thead",{children:t("tr",{children:T.head.map((h,i)=>t("th",{key:i,style:{textAlign:i?"right":"left",padding:"9px 0 9px 6px",paddingLeft:i?6:0,fontWeight:600,color:c.td},children:h}))})}),
  t("tbody",{children:T.rows.map((r,i)=>t("tr",{key:i,children:r.map((x,k)=>k?t("td",{key:k,style:{...plnNf(15),textAlign:"right",padding:"9px 0 9px 6px",borderTop:`1px solid ${c.brs}`,color:x[1]===true?c.mt:x[1]===false?c.ro:c.tx},children:(x[1]===true?"✓\u00a0":x[1]===false?"✕\u00a0":"")+x[0]})
    :t("td",{key:k,style:{padding:"9px 6px 9px 0",borderTop:`1px solid ${c.brs}`,fontSize:15,lineHeight:1.35},children:x}))}))})]});

// ---- one box ----
// Shows 12,34,567 while resting and the plain number while you type.
function MgNum({id,label,ty,unit,val,live,typed,on,cur}){
  const el=useRef(null),[f,sF]=useState(false);React.useLayoutEffect(()=>{if(f&&el.current)el.current.select()},[f]);   // tap a box, type over it
  const sh=val===""||val==null?"":f?String(val):Number(val).toLocaleString("en-IN",{maximumFractionDigits:2}),w=ty==="%"?"%":unit;
  return o("label",{className:"gi-fld",style:{display:"flex",flexDirection:"column",justifyContent:"space-between",minWidth:0,padding:"10px 12px",borderRadius:14,background:c.sf2,border:`1px solid ${c.brs}`,cursor:"text"},children:[
    o("span",{className:"f jb",style:{gap:6,fontSize:13,color:c.td,lineHeight:1.3},children:[t("span",{children:label}),live&&t("span",{title:"From your app",style:{color:c.mt,fontSize:12,fontWeight:600,flexShrink:0},children:"live"})]}),
    o("span",{className:"f ia",style:{gap:4,marginTop:4},children:[ty==="₹"&&t("span",{style:{fontSize:15,color:c.tm},children:cur}),t("input",{ref:el,"aria-label":label,"data-in":id,inputMode:"decimal",value:sh,placeholder:"0",onFocus:()=>sF(true),onBlur:()=>sF(false),
      onChange:e=>on(savNum(e.target.value)),style:{flex:1,minWidth:0,width:"100%",background:"transparent",border:"none",outline:"none",padding:"2px 0",color:c.tx,fontSize:17,fontWeight:600,fontFamily:"var(--nf)"}}),w&&t("span",{style:{fontSize:13,color:c.tm,flexShrink:0},children:w})]})]});
}
function MgInputs({id,R,draft,set,cur}){
  const T=MG_T[id],hide=(T.show&&T.show(R.v))||[],tk=T.in.filter(x=>x[2]==="tick");
  return t("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10},
    children:[tk.length>0&&t("div",{key:"tk",className:"f fw",style:{gap:8,gridColumn:"1 / -1"},
    children:tk.map(([k,l])=>t("button",{key:k,"data-tick":k,"aria-pressed":R.v[k]==="y",onClick:()=>set(k,R.v[k]==="y"?"":"y"),className:"act95 tr tl",
    style:{minHeight:44,padding:"9px 14px",borderRadius:14,fontSize:15,lineHeight:1.35,border:`1px solid ${R.v[k]==="y"?c.ac:c.brs}`,background:R.v[k]==="y"?c.ac+"22":c.sf2,color:c.tx,fontWeight:R.v[k]==="y"?600:400},
      children:(R.v[k]==="y"?"✓ ":"")+l}))}),...T.in.filter(x=>x[2]!=="tick"&&!hide.includes(x[0])).map(([k,l,ty,,ex])=>{
    if(ty==="sel")return o("div",{key:k,style:{gridColumn:"1 / -1"},children:[savLab(l,{margin:"6px 0 8px"}),t("div",{className:"f fw",style:{gap:8},children:ex.map(([v,x])=>savChip(R.v[k]===v,x,()=>set(k,v),v))})]});
    if(ty==="pair")return o("div",{key:k,style:{gridColumn:"1 / -1"},
      children:[savLab(l,{margin:"4px 0 6px"}),t("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10},
      children:["A","B"].map(s=>t(MgNum,{key:s,id:k+s,label:(T.pn||"Fund")+" "+s,ty:"n",val:R.v[k+s],on:x=>set(k+s,x),cur}))})]});
    const has=draft[k]!=null;return t(MgNum,{key:k,id:k,label:l,ty,unit:ex,cur,live:R.live[k],val:has?draft[k]:R.v[k]||(ty==="n"||ty==="%"?R.v[k]:""),on:x=>set(k,x)})})]});
}
// Tick list kept for each tool.
const mgTick=(on,x,f,key)=>o("button",{key,role:"checkbox","aria-checked":on,onClick:f,className:"w100 f ia act98 tl",style:{gap:12,minHeight:48,padding:"10px 0",background:"none",border:"none",color:on?c.tm:c.tx,fontSize:15,lineHeight:1.4},children:[
    t("span",{className:"f ia jc",style:{width:24,height:24,borderRadius:8,flexShrink:0,border:`2px solid ${on?c.mt:c.tm}`,background:on?c.mt:"transparent",color:c.sfg,fontSize:15,fontWeight:700},
      children:on?"✓":""}),t("span",{style:{textDecoration:on?"line-through":"none"},children:x})]});
const mgTodo=(tool,d,persist,v)=>{const Q=MG_T[tool].todo;if(!Q)return null;const fn=typeof Q==="function"?Q(v):null,L=fn?fn[1]:Q,id=fn?tool+"_"+fn[2]:tool,G=mgOf(d),C=G.chk[id]||{};
  return o(Fragment,{children:[plnHead(fn?fn[0]:"Before you decide",t("span",{style:{fontSize:13,color:c.tm},children:`${L.filter((_,i)=>C[i]).length} of ${L.length}`})),
    plnCard(L.map((x,i)=>t("div",{key:i,style:{borderTop:i?`1px solid ${c.brs}`:"none"},children:mgTick(!!C[i],x,()=>persist(mgPatch(d,{chk:{...G.chk,[id]:{...C,[i]:C[i]?0:1}}})))})))]})};

// ---- one calculator ----
function MgTool({id,data,persist,U}){
  const T=MG_T[id],cur=data.currency||"₹",[draft,sD]=useState(()=>({...(mgOf(data).v[id]||{})})),ref=useRef({}),R=useMemo(()=>mgRun(id,data,draft),[id,data,draft]);
  ref.current={data,draft,persist};
  // Saved a moment after you stop typing, and when you leave.
  const save=()=>{const{data:d,draft:f,persist:p}=ref.current,G=mgOf(d),v=Object.fromEntries(Object.entries(f).filter(x=>x[1]!==""&&x[1]!=null));
    if(JSON.stringify(v)!==JSON.stringify(G.v[id]||{}))p(mgPatch(d,{v:{...G.v,[id]:v}}))};
  useEffect(()=>{const h=setTimeout(save,900);return()=>clearTimeout(h)},[draft]);useEffect(()=>()=>save(),[]);
  const set=(k,x)=>sD(f=>({...f,[k]:x})),typed=T.in.some(([k,,ty,def])=>typeof def==="function"&&draft[k]!=null&&draft[k]!=="");
  const S={good:["Safe","mt"],warn:["Careful","gd"],bad:["Risky","ro"]}[R.st];
  return o("div",{"data-mg":"tool-"+id,children:[
    t("div",{style:{fontSize:15,color:c.td,lineHeight:1.5,margin:"2px 2px 0"},children:T.why}),
    mgH("hero",(R.ex?"Example · ":"")+R.lab,R.val,R.say,R.pct!=null&&t("div",
      {style:{height:8,borderRadius:99,marginTop:12,background:c.aurora?"rgba(255,255,255,.28)":c.sf3,overflow:"hidden"},
      children:t("div",{style:{width:Math.min(100,R.pct)+"%",height:"100%",borderRadius:99,background:c.aurora?"#fff":mgCol(R.st)}})})),
    T.custom==="MgFundLog"&&t(MgFundLog,{data,persist}),
    T.in.length>0&&o(Fragment,{children:[plnHead(T.in.every(x=>x[2]==="tick"||x[2]==="sel")?"About you":"Your numbers",typed&&t("button",{onClick:()=>sD(f=>Object.fromEntries(Object.entries(f).filter(([k])=>!T.in.some(x=>x[0]===k&&typeof x[3]==="function")))),className:"act95",
      style:{background:"none",border:"none",color:c.ac,fontSize:13,fontWeight:600,minHeight:36},children:"Use my app's numbers"})),t(MgInputs,{id,R,draft,set,cur})]}),
    (R.rules||[]).length>0&&o(Fragment,{children:[plnHead("The rules",S&&plnTag(S[0],c[S[1]])),plnCard(R.rules.map((r,i)=>o("div",{key:i,"data-rule":r[0]?"ok":"no",className:"f ia",style:{gap:12,padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[mgMark(r[0]),
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,color:c.tx},children:r[1]}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:r[2]})]})]})))]}),
    (R.line||R.bars||R.table||(R.rows||[]).length>0)&&o(Fragment,{children:[plnHead("What it means"),R.line&&plnCard(t(MgLine,{...R.line,cur}),{marginBottom:12}),
      R.bars&&R.bars.some(b=>b[1]>0)&&plnCard(t(MgBars,{bars:R.bars,sep:R.sep,pct:R.pctBars,cur}),{marginBottom:12}),R.table&&plnCard(mgTable(R.table),{marginBottom:12}),(R.rows||[]).length>0&&plnCard(mgRows(R.rows))]}),
    (R.acts||[]).length>0&&t("div",{className:"f fw",style:{gap:10,marginTop:16},children:R.acts.map(([l,a],i)=>plnBtn(l,()=>U.act(a),i===0,{minHeight:46,padding:"11px 18px",fontSize:15}))}),
    mgTodo(id,data,persist,R.v),t(MgLesson,{id,data,U}),
    T.note&&t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,margin:"16px 2px 0"},children:T.note})]});
}
// Tiles with each calculator's live answer.
function MgGrid({tab,data,U}){return o(Fragment,{children:MG_GRP[tab].map(([h,L])=>o(Fragment,{children:[plnHead(h),t(MgTiles,{L,data,U})]},h))})}
function MgTiles({L,data,U}){
  return t("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10},children:L.map(id=>{const T=MG_T[id],R=sumTry(()=>mgRun(id,data),{lab:"",val:"Open",st:"good"});
    return o("button",{key:id,"data-tool":id,onClick:()=>U.act({tool:id}),className:"act98 tr tl",style:{display:"flex",flexDirection:"column",gap:10,minWidth:0,padding:14,borderRadius:18,background:c.sfg,border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:cardSh(),color:c.tx},children:[
      o("span",{className:"f ia",style:{gap:9},children:[t("span",{"aria-hidden":true,style:{fontSize:21,lineHeight:1},children:T.e}),t("span",{style:{fontSize:15,fontWeight:600,lineHeight:1.25},children:T.l})]}),
      o("span",{style:{marginTop:"auto"},children:[t("span",{style:{display:"block",fontSize:12,color:c.tm,lineHeight:1.35},children:(R.ex?"Example · ":"")+R.lab}),
        t("span",{style:{...plnNf(17,{fontWeight:700}),display:"block",marginTop:2,lineHeight:1.25,color:R.st==="bad"&&!R.ex?c.ro:c.tx},children:R.val})]})]})})});
}

// ---- sheets ----
const mgShBtn=(x,ok,f)=>t("button",{disabled:!ok,onClick:f,className:"w100 act98 tr",style:{minHeight:52,borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:ok?c.ac:c.sf2,color:ok?(c.onAc||fgOn(c.ac)):c.tm},children:x});
const mgTxt=(l,v,on,ph)=>o("label",{style:{display:"block"},children:[savLab(l),t("input",{"aria-label":l,value:v,placeholder:ph,onChange:e=>on(e.target.value),style:savInp()})]});
function MgSaveSheet({f:f0,data,persist,onClose,onDone}){
  const cur=data.currency||"₹",accs=(data.accounts||[]).filter(a=>!a.archived),last=sumTry(()=>savLastPay(data),null);
  const[f,sF]=useState({name:f0.name||"",amount:String(Math.max(1,Math.ceil((f0.amount||0)/100)*100)),day:String(last?new Date(last.date).getDate():1),accountId:(last&&last.accountId)||(accs[0]||{}).id||null}),up=p=>sF(x=>({...x,...p}));
  const day=Math.max(1,Math.min(31,parseInt(f.day)||1)),amt=mgN(f.amount),old=(data.savingsPots||[]).find(p=>p.name.toLowerCase()===f.name.trim().toLowerCase()),same=old&&old.accountId&&old.accountId===f.accountId,ok=!!f.name.trim()&&amt>0&&!!f.accountId&&!same;
  const go=()=>{const r=mgAutoSave(data,{name:f.name,emoji:f0.emoji,target:f0.target,amount:amt,day,accountId:f.accountId});persist({...r.patch,...(onDone?onDone(r):{})});onClose()};
  return t(Sht,{onClose,footer:mgShBtn(ok?`Save ${fm(amt,cur)} every month`:"Save every month",ok,go),children:o("div",{"data-mg":"save-sheet",children:[lnSheetTitle("Save by itself",old?`Goes into your pot ${old.name}.`:"Makes a savings pot and a recurring saving into it."),
    mgTxt("Pot name",f.name,name=>up({name}),"Emergency fund"),o("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10},children:[mgTxt("Amount a month",f.amount,x=>up({amount:savNum(x)}),"0"),mgTxt("Day of the month",f.day,x=>up({day:x.replace(/\D/g,"").slice(0,2)}),"1")]}),
    savLab("From"),t("div",{className:"f fw",style:{gap:8},children:accs.map(a=>savChip(f.accountId===a.id,`${a.emoji||"🏦"} ${a.name}`,()=>up({accountId:a.id}),a.id))}),
    same&&t("div",{style:{fontSize:13,color:c.ro,marginTop:10},children:"This pot is that same account. Choose another one."}),t("div",{style:{fontSize:13,color:c.tm,marginTop:14,lineHeight:1.5},children:"You can change, pause or delete it on the Recurring screen."})]})});
}
function MgGoalSheet({goal,data,persist,onClose}){
  const cur=data.currency||"₹",B=mgBase(data),iE=!!goal.id,[f,
    sF]=useState(()=>({name:goal.name||"",emoji:goal.emoji||"🎯",cost:goal.cost?String(Math.round(goal.cost)):"",years:String(Math.round((goal.years??3)*10)/10),infl:String(goal.infl??6),ret:goal.ret!=null?String(goal.ret):"",
    have:goal.have?String(Math.round(goal.have)):"",span:String(goal.span||1),pri:goal.pri||2})),[del,sDel]=useState(false),up=p=>sF(x=>({...x,...p}));
  const r=mgGoal({...f,have:goal.link?mgHave(data,goal):f.have}),ok=!!f.name.trim()&&mgN(f.cost)>0,G=mgOf(data);
  const save=()=>{const g={id:goal.id||"mg_"+uid(),name:f.name.trim(),emoji:f.emoji,cost:_r2(f.cost),years:mgN(f.years),by:mgBy(f.years),y0:Math.max(mgN(goal.y0),mgN(f.years)),pri:f.pri,infl:mgN(f.infl),
    ret:f.ret===""?null:mgN(f.ret),have:mgN(f.have),span:Math.max(1,Math.round(mgN(f.span)||1)),...(goal.link?{link:goal.link}:{})};
    persist(mgPatch(data,{goals:iE?G.goals.map(x=>x.id===g.id?g:x):[...G.goals,g]}));onClose()};
  if(del)return t(CSht,{title:"Delete this goal?",subtitle:"Savings pots and entries stay as they are.",confirmLabel:"Delete goal",onClose:()=>sDel(false),onConfirm:()=>{persist(mgPatch(data,{goals:G.goals.filter(x=>x.id!==goal.id)}));onClose()}});
  const num=(k,l,ty,unit)=>t(MgNum,{key:k,id:"g-"+k,label:l,ty,unit,cur,val:f[k],on:x=>up({[k]:x})});
  return t(Sht,{onClose,footer:mgShBtn(iE?"Save goal":"Add goal",ok,save),children:o("div",{"data-mg":"goal-sheet",children:[lnSheetTitle(iE?"Edit goal":"New goal"),
    !iE&&!goal.link&&t("div",{className:"f hsc",style:{gap:8,overflowX:"auto",margin:"0 -24px",padding:"2px 24px 6px"},
      children:MG_GOALS.map(([n,e,cost,y,span])=>savChip(f.name===n,`${e} ${n}`,()=>up({name:n,emoji:e,cost:String(cost||Math.round(B.spend*12)||""),years:String(y),span:String(span)}),n))}),
    mgTxt("Goal",f.name,name=>up({name}),"What is it for?"),savLab("How much does it matter?"),t("div",{className:"f fw",style:{gap:8},children:MG_PRI.map((l,i)=>savChip(f.pri===i+1,l,()=>up({pri:i+1}),l))}),
      savLab("Icon"),t("div",{className:"f hsc",style:{gap:8,overflowX:"auto",margin:"0 -24px",padding:"0 24px 4px"},children:[...new Set([f.emoji,...GI_EMOJI])].map(x=>savChip(f.emoji===x,x,()=>up({emoji:x}),x))}),
    o("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16},
      children:[num("cost",mgN(f.span)>1?"Cost of one year, today":"Cost today","₹"),num("years","Needed after","n","years"),goal.link?null:num("have","Saved so far","₹"),num("infl","Price rises a year","%"),
      num("span","Money needed for","n","years"),
      t(MgNum,{key:"ret",id:"g-ret",label:"Savings grow a year",ty:"%",cur,val:f.ret===""?r.b[5]:f.ret,live:false,on:x=>up({ret:x})})].filter(Boolean)}),
    ok&&t("div",{"data-mg":"goal-live",style:{marginTop:14,padding:14,borderRadius:14,background:c.mt+"18",fontSize:15,lineHeight:1.5,color:c.tx},children:r.done?"You already have enough for this.":`It will cost ${fm(Math.round(r.fv),cur)}. Save ${fm(Math.round(r.sip),cur)} a month.`}),
    iE&&t("button",{onClick:()=>sDel(true),className:"w100 act98",style:{marginTop:14,minHeight:48,background:"none",border:`1px solid ${c.ro}55`,borderRadius:14,color:c.ro,fontSize:15},children:"Delete goal"})]})});
}
const MG_POL=[["life","Life","☂️"],["health","Health","🏥"],["other","Other","🛡️"]];
function MgPolSheet({pol,data,persist,onClose}){
  const cur=data.currency||"₹",G=mgOf(data),iE=!!pol.id,[f,sF]=useState({kind:pol.kind||"health",name:pol.name||"",cover:pol.cover?String(pol.cover):"",premium:pol.premium?String(pol.premium):"",own:pol.own||"me",
    renew:pol.renew?tsToYMD(pol.renew):"",remind:false}),[del,sDel]=useState(false),up=p=>sF(x=>({...x,...p}));
  const K=MG_POL.find(x=>x[0]===f.kind),ok=mgN(f.cover)>0,ts=f.renew?lnFromYMD(f.renew):null,canR=ts&&mgN(f.premium)>0;
  const save=()=>{const p={id:pol.id||"pol_"+uid(),kind:f.kind,name:f.name.trim()||K[1]+" cover",cover:mgN(f.cover),premium:mgN(f.premium),own:f.own,renew:ts};
    persist({...mgPatch(data,{pol:iE?G.pol.map(x=>x.id===p.id?p:x):[...G.pol,p]}),...(canR&&f.remind?{upcomingExpenses:[{id:"ue_"+uid(),title:p.name+" renewal",amount:p.premium,date:ts,category:"insurance",note:null,createdAt:Date.now()},...(data.upcomingExpenses||[])]}:{})});onClose()};
  if(del)return t(CSht,{title:"Delete this policy?",subtitle:"It is only removed from this list.",confirmLabel:"Delete policy",onClose:()=>sDel(false),onConfirm:()=>{persist(mgPatch(data,{pol:G.pol.filter(x=>x.id!==pol.id)}));onClose()}});
  return t(Sht,{onClose,footer:mgShBtn(iE?"Save policy":"Add policy",ok,save),children:o("div",{"data-mg":"pol-sheet",children:[lnSheetTitle(iE?"Edit policy":"Add a policy"),t("div",{className:"f fw",style:{gap:8},children:MG_POL.map(([k,l,e])=>savChip(f.kind===k,`${e} ${l}`,()=>up({kind:k}),k))}),
    mgTxt("Name",f.name,name=>up({name}),f.kind==="life"?"LIC term plan":"Star Health"),
      o("div",{className:"g",style:{gridTemplateColumns:"1fr 1fr",gap:10,marginTop:16},
      children:[t(MgNum,{id:"p-cover",label:"Cover",ty:"₹",cur,val:f.cover,on:x=>up({cover:x})}),t(MgNum,{id:"p-prem",label:"Premium a year",ty:"₹",cur,val:f.premium,on:x=>up({premium:x})})]}),
    savLab("Who gives it"),o("div",{className:"f fw",style:{gap:8},children:[savChip(f.own!=="emp","My own",()=>up({own:"me"}),"me"),savChip(f.own==="emp","My employer",()=>up({own:"emp"}),"emp")]}),
    savLab("Renews on"),t("input",{type:"date","aria-label":"Renews on",value:f.renew,onChange:e=>up({renew:e.target.value}),style:savInp()}),canR&&t("div",{style:{marginTop:12},children:t(TR,{label:"Add the renewal to Upcoming expenses",active:f.remind,onToggle:()=>up({remind:!f.remind})})}),
    iE&&t("button",{onClick:()=>sDel(true),className:"w100 act98",style:{marginTop:14,minHeight:48,background:"none",border:`1px solid ${c.ro}55`,borderRadius:14,color:c.ro,fontSize:15},children:"Delete policy"})]})});
}

// ---- tabs ----
function MgCheckUp({data,persist,U}){
  const C=useMemo(()=>mgCheck(data),[data]),B=C.B,cur=data.currency||"₹",[open,sOpen]=useState(null),St=mgSteps(data,C),now=St.find(s=>s.now),ord={bad:0,warn:1,todo:2,good:3},items=[...C.items].sort((a,b)=>ord[a.st]-ord[b.st]),seg=C.items.filter(x=>x.st!=="todo").sort((a,b)=>ord[b.st]-ord[a.st]);
  const hb={good:"#7CF0B0",warn:"#FFD479",bad:"#FFB3B8"};
  return o(Fragment,{children:[
    mgH("check",C.n?"Money check-up":"Start here",C.n?`${C.good} of ${C.n} good`:"No data yet",now?`Next: ${now.l.charAt(0).toLowerCase()+now.l.slice(1)}.`:"Every step is done. Look again next month.",o("div",{children:[
      t("div",{className:"f",style:{gap:3,margin:"14px 0 16px"},children:seg.map(x=>t("i",{key:x.id,title:`${x.l}: ${MG_ST[x.st][0]}`,style:{flex:1,height:8,borderRadius:99,background:c.aurora?hb[x.st]:mgCol(x.st)}}))}),now&&mgHBtn("Do this now",()=>U.act(now.go))]})),
    B.known&&o(Fragment,{children:[plnHead("Where a month goes",t("span",{style:{fontSize:13,color:c.tm},children:B.n?`Average of ${B.n} month${B.n===1?"":"s"}`:"This month"})),
      plnCard(t(MgBars,{cur,bars:[["Fixed bills and EMIs",B.fixed,"sk"],["Needs that change",B.vari,"cr"],["Wants",B.want,"gd"],["Kept",B.free,"mt"]]}))]}),
    plnHead("Your order"),plnCard(St.map((s,i)=>o("button",{key:i,"data-step":s.done?"done":s.now?"now":"later",onClick:()=>U.act(s.go),className:"w100 f ia act98 tl",
      style:{gap:12,minHeight:50,padding:"10px 0",background:"none",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:s.done?c.tm:c.tx,fontSize:15,fontWeight:s.now?600:400},children:[
      t("span",{className:"f ia jc",style:{width:28,height:28,borderRadius:99,flexShrink:0,fontSize:13,fontWeight:700,background:s.done?c.mt+"22":s.now?c.ac:c.sf2,color:s.done?c.mt:s.now?(c.onAc||fgOn(c.ac)):c.td},
        children:s.done?"✓":i+1}),t("span",{className:"f1",children:s.l}),s.now&&plnTag("Now",c.ac)]}))),
    plnHead("All checks"),plnCard(items.map((x,i)=>{const S=MG_ST[x.st],on=open===x.id;return o("div",{key:x.id,"data-check":x.id,"data-st":x.st,style:{borderTop:i?`1px solid ${c.brs}`:"none"},children:[
      o("button",{onClick:()=>sOpen(on?null:x.id),"aria-expanded":on,className:"w100 f ia act98 tl",style:{gap:12,minHeight:60,padding:"10px 0",background:"none",border:"none",color:c.tx},
        children:[t("span",{"aria-hidden":true,style:{fontSize:21,width:28,textAlign:"center",flexShrink:0},children:x.e}),
        o("span",{className:"f1 minw0",children:[t("span",{style:{display:"block",fontSize:15},children:x.l}),t("span",{style:{...plnNf(13),display:"block",color:c.td,marginTop:2},children:x.val})]}),plnTag(S[0],c[S[1]])]}),
      on&&o("div",{style:{padding:"0 0 14px 40px"},children:[t("div",{style:{fontSize:15,lineHeight:1.5,color:c.tx},children:x.say}),t("div",{style:{fontSize:13,color:c.tm,margin:"4px 0 12px"},children:"Rule: "+x.rule}),
        o("div",{className:"f fw",style:{gap:8},children:[plnBtn(x.st==="good"?"Open":x.st==="todo"?"Set it up":"Fix this",()=>U.act(x.go),true),mgChOfCheck(x.id)&&plnBtn("Why this matters",()=>U.act({ch:mgChOfCheck(x.id).id})),
          (x.id==="life")&&plnBtn(mgOf(data).chk.noDeps?"Someone depends on me":"No one depends on my pay",()=>persist(mgPatch(data,{chk:{...mgOf(data).chk,noDeps:mgOf(data).chk.noDeps?0:1}})))]})]})]})})),
    t(MgGrid,{tab:"check",data,U}),
    t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,margin:"20px 2px 0"},children:`Ideas from “The Money Guide” by Anushka Rathod, worked out on your own numbers. Tax rules and scheme rates checked on ${MG_ASOF}. For learning, not personal advice.`})]});
}
function MgProtect({data,U}){
  const P=mgOf(data).pol,cur=data.currency||"₹",em=mgRun("efund",data),li=mgRun("life",data),ow=P.filter(p=>p.kind==="health").reduce((s,p)=>s+mgN(p.cover),0);
  return o(Fragment,{children:[mgH("protect","You are covered for",em.val,em.say,em.acts.length>0&&t("div",{style:{marginTop:14},children:mgHBtn(em.acts[0][0],()=>U.act(em.acts[0][1]))})),
    plnHead("Your policies",plnBtn("+ Add",()=>U.act({policy:"health"}))),
      plnCard(P.length?P.map((p,i)=>{const K=MG_POL.find(x=>x[0]===p.kind)||MG_POL[2];
      return o("button",{key:p.id,"data-pol":p.id,onClick:()=>U.act({editPol:p}),className:"w100 f ia act98 tl",
      style:{gap:12,minHeight:60,padding:"10px 0",background:"none",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:c.tx},children:[
      t("span",{"aria-hidden":true,style:{fontSize:21},children:K[2]}),
        o("span",{className:"f1 minw0",children:[t("span",{className:"tru",style:{display:"block",fontSize:15},children:p.name}),
        t("span",{style:{display:"block",fontSize:13,color:c.tm,marginTop:2},
        children:[p.own==="emp"?"From work":"Your own",p.premium&&fm(p.premium,cur)+" a year",p.renew&&"renews "+savDateTxt(p.renew)].filter(Boolean).join(" · ")})]}),t("span",{style:plnNf(15),children:fs(p.cover,cur)})]})})
      :t("div",{style:{padding:"16px 0",fontSize:15,lineHeight:1.5,color:c.td},children:"Add your life and health policies. Then the check-up can tell you if the cover is enough."})),
    t(MgGrid,{tab:"protect",data,U})]});
}
function MgGoals({data,persist,U}){
  const S=useMemo(()=>mgGoalsSum(data),[data]),cur=data.currency||"₹",G=mgOf(data),found=mgFound(data),L=S.L,M=n=>fm(Math.round(n),cur),yr=new Date().getFullYear();
  const isOn=g=>!!g.auto&&savAutoOf(data).plans.some(p=>p.id===g.auto&&!p.stopped);
  const put=(g,p)=>persist(mgPatch(data,{goals:G.goals.map(x=>x.id===g.id?{...x,...p}:x)})),alt=(g,p)=>mgGoal({...g,have:mgHave(data,g),...p}).sip;
  return o(Fragment,{children:[L.length?mgH("goals","All goals need",M(S.sip)+" a month",!S.free?"Add your income to see if it fits.":S.ok?`You have about ${M(S.free)} free. It fits.`:`You have about ${M(S.free)} free. Keep the must-haves. Make the others smaller, later, or drop one.`)
      :mgH("goals","Goals","Start with one","Write the cost today and the year you need it. Rising prices are added for you.",t("div",{style:{marginTop:14},children:mgHBtn("Add a goal",()=>U.act({goal:{}}))})),
    found.length>0&&o(Fragment,{children:[plnHead("Already in your app"),
      t("div",{className:"f fw",style:{gap:8},children:found.map(x=>t("button",
      {key:x.link,"data-found":x.link,onClick:()=>persist(mgPatch(data,{goals:[...G.goals,{id:"mg_"+uid(),name:x.name,emoji:x.emoji,cost:x.cost,years:x.years,by:mgBy(x.years),y0:x.years,infl:0,ret:null,have:0,span:1,link:x.link}]})),className:"act95 tr",
      style:{minHeight:44,padding:"8px 14px",borderRadius:999,border:`1px dashed ${c.ac}`,background:"none",color:c.ac,fontSize:13,fontWeight:600},children:`+ ${x.emoji} ${x.name}`}))})]}),
    L.length>0&&plnHead("Your goals",plnBtn("+ Add",()=>U.act({goal:{}}))),
    ...L.map(({g,r,fits})=>plnCard([o("button",{key:"h",onClick:()=>U.act({goal:g}),"aria-label":"Edit "+g.name,className:"w100 f ia act98 tl",style:{gap:12,background:"none",border:"none",color:c.tx,padding:0},children:[t("span",{"aria-hidden":true,style:{fontSize:24},children:g.emoji}),
      o("span",{className:"f1 minw0",children:[t("span",{className:"tru",style:{display:"block",fontSize:17,fontWeight:600},children:g.name}),
        t("span",{style:{display:"block",fontSize:13,color:c.tm,marginTop:2},children:`${Math.round(yr+mgN(g.years))}${r.span>1?`, for ${r.span} years`:""} · ${M(r.fv)}`})]}),
      o("span",{style:{textAlign:"right",flexShrink:0},children:[t("span",{"data-mg":"goal-sip",style:{...plnNf(17),display:"block",color:r.done?c.mt:c.tx},children:r.done?"Ready":M(r.sip)}),!r.done&&t("span",{style:{fontSize:12,color:c.tm},children:"a month"})]})]}),
      o("div",{key:"p",className:"f fw",style:{gap:6,marginTop:10},children:[plnTag(MG_PRI[(g.pri||2)-1],[c.ac,c.sk,c.tm][(g.pri||2)-1]),!r.done&&S.free>0&&!fits&&plnTag("Does not fit yet",c.gd)]}),
      t("div",{key:"b",style:{margin:"12px 0 8px"},children:plnBar(r.fv?r.grown/r.fv*100:0,c.mt,8)}),
      o("div",{key:"w",className:"f jb fw",style:{fontSize:13,color:c.td,gap:6},children:[t("span",{children:`${M(mgHave(data,g))} saved`}),t("span",{children:`${r.b[2]}: ${r.b[3].map(x=>`${x[1]}% ${x[0].toLowerCase()}`).join(", ")}`})]}),
      mgShift(g,r)&&o("div",{key:"s","data-mg":"goal-shift",style:{marginTop:12,padding:12,borderRadius:12,background:c.gd+"1c",fontSize:15,lineHeight:1.45,color:c.tx},
        children:[mgShift(g,r)," ",t("button",{onClick:()=>U.act({tool:"keep"}),style:{background:"none",border:"none",padding:0,color:c.ac,fontSize:15,fontWeight:600},children:"How"})]}),
      !r.done&&o("div",{key:"c",className:"f fw",style:{gap:8,marginTop:12},children:[plnBtn(isOn(g)?"Saving by itself ✓":"Save every month",()=>isOn(g)?U.act({view:"recurring"}):U.act({save:{name:g.name,amount:r.sip,target:r.fv,emoji:g.emoji},goal2:g}),!isOn(g)),
        plnBtn(`1 year later: ${M(alt(g,{years:mgN(g.years)+1}))}`,()=>put(g,{years:mgN(g.years)+1,by:mgBy(mgN(g.years)+1)})),plnBtn(`20% smaller: ${M(alt(g,{cost:g.cost*.8}))}`,()=>put(g,{cost:_r2(g.cost*.8)}))]})],{padding:16,marginBottom:12},{key:g.id,"data-goal":g.id}))]});
}
const MG_LEAD={decide:["Big decisions","Ask first, buy later","Each one starts with your own income and savings. Change any number and the answer moves."],tax:["Tax year "+MG_TAX.fy,null,null],grow:["Make it grow",null,null]};
function MgMore({tab,data,U}){
  const hero=tab==="tax"?(()=>{const R=mgRun("tax",data);return mgH("tax",R.v.gross?R.lab:"Old or new regime",R.v.gross?R.val:"Compare",R.v.gross?R.say:"Type your yearly salary to see which costs less.",t("div",{style:{marginTop:14},children:mgHBtn("Open the sums",()=>U.act({tool:"tax"}))}))})()
    :tab==="grow"?(()=>{const R=mgRun("mix",data);return mgH("grow",R.lab,R.val,R.say,t("div",{style:{marginTop:14},children:mgHBtn("See my mix",()=>U.act({tool:"mix"}))}))})()
    :(()=>{const R=mgRun("debt",data),n=mgBase(data).debts.length;return n?mgH("decide",R.lab,R.val,R.say,t("div",{style:{marginTop:14},children:mgHBtn("Which loan first",()=>U.act({tool:"debt"}))})):mgH("decide",...MG_LEAD.decide)})();
  return o(Fragment,{children:[hero,t(MgGrid,{tab,data,U})]});
}

function PlaybookPage({data,persist,onClose,onView}){
  const[ui,sU]=useState(_mgUi),go=p=>{sU(s=>_mgUi={...s,...p});setTimeout(mgTop,0)},[sh,sSh]=useState(null),T=ui.tool&&MG_T[ui.tool],C=!T&&ui.ch?mgCh(ui.ch):null,here=ui.tool||ui.ch?[...ui.back,{tool:ui.tool,ch:ui.ch}]:[];
  const act=a=>{if(a.book)sSh(a);else if(a.read)sSh(mgBookFile(data,a.read.r[0])?a:{book:1,then:a.read});else if(a.save)sSh(a);else if(a.goal)sSh(a);else if(a.policy)sSh(a);else if(a.editPol)sSh(a);
    else if(a.tool)go({tool:a.tool,ch:null,back:here});else if(a.ch)go({ch:a.ch,tool:null,back:a.swap?ui.back:here});
    else if(a.tab)go({tab:a.tab,tool:null,ch:null,back:[]});else if(a.view)onView(a.view)},U={act};
  const back=()=>{if(!ui.tool&&!ui.ch)return onClose();const b=[...ui.back],p=b.pop()||{tool:null,ch:null};go({...p,back:b})};
  const nav=ui.tool||ui.ch?null:ui.tab==="goals"?["Add a goal",()=>sSh({goal:{}})]:ui.tab==="protect"?["Add a policy",()=>sSh({policy:"health"})]:null;
  useNavAction(nav&&nav[0],nav&&nav[1]);
  const close=()=>sSh(null);
  return o("div",{"data-mg":"page",style:{padding:`8px ${GUT}px 150px`,color:c.tx},children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:12},
      children:[t(BB,{onClick:back}),o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,lineHeight:1.2},children:T?T.l:C?C.l:"Money playbook"}),
      t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:T?T.q:C?"Short lessons, on your own numbers":"Simple money rules, on your own numbers"})]})]}),
    T?t(MgTool,{key:ui.tool,id:ui.tool,data,persist,U}):C?t(MgChapter,{key:ui.ch,id:ui.ch,data,persist,U}):o(Fragment,{children:[
      t("div",{role:"tablist",className:"f",style:{gap:1,padding:4,background:c.sf2,borderRadius:16},
        children:MG_TABS.map(([k,l,ic])=>{const on=ui.tab===k;return o("button",{key:k,role:"tab","aria-selected":on,"data-tab":k,onClick:()=>go({tab:k}),className:"act95 tr",
        style:{display:"flex",flexDirection:"column",alignItems:"center",flex:"1 1 auto",gap:4,minWidth:0,minHeight:52,padding:"8px 0",border:"none",borderRadius:12,fontSize:12,fontWeight:600,background:on?c.sf3:"transparent",
          color:on?c.tx:c.td,whiteSpace:"nowrap"},children:[t(PLN_IC[ic].I,{size:19,color:on?c.ac:c.td}),t("span",{children:l})]})})}),
      ui.tab==="learn"?t(MgLearn,{data,U}):ui.tab==="check"?t(MgCheckUp,{data,persist,U}):ui.tab==="protect"?t(MgProtect,{data,U}):ui.tab==="goals"?t(MgGoals,{data,persist,U}):t(MgMore,{tab:ui.tab,data,U})]}),
    sh&&(sh.read?t(MgReader,{key:"rd",read:sh.read,data,persist,onClose:close,onFiles:()=>sSh({book:1})}):sh.book?t(MgBookSheet,{data,persist,then:sh.then,onClose:close,onRead:read=>sSh({read})}):sh.save?t(MgSaveSheet,
      {f:sh.save,data,persist,onClose:close,onDone:sh.goal2&&(r=>mgPatch(data,{goals:mgOf(data).goals.map(x=>x.id===sh.goal2.id?{...x,auto:r.plan.id,...(x.link?{}:{link:"pot:"+r.pot.id})}:x)}))})
      :sh.goal?t(MgGoalSheet,{goal:sh.goal,data,persist,onClose:close}):t(MgPolSheet,{pol:sh.editPol||{kind:sh.policy},data,persist,onClose:close}))]});
}
