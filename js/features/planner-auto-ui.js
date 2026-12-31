// === PLANNER SCREEN: AUTO ===
// The Auto tab, what is waiting for your OK, one group of automations, and the page of one automation.
// Everything they do is in planner-auto.js; this file only shows it and saves its patches.
// _plnUi.auto = null | {wait:true} | {g:<group>} | {r:<rule id>} says which page is open.
const plaGrp=k=>PLA_GRP.find(g=>g[0]===k)||PLA_GRP[0];
const plaIcon=(d,r,k)=>{const g=(k||r.k)==="own"?[0,0,"bot","cr"]:plaGrp(PLA[k||r.k].g);return r&&plnIcons(d)["auto:"+r.id]?plnIconOf(d,"auto:"+r.id,null,"@exp"):{ic:g[2],col:g[3]}};
const plaSay=(t0,b)=>t("div",{style:{fontSize:15,color:c.td,padding:"16px 0",lineHeight:1.45,...b},children:t0});
const plaSw=(on,label,onClick)=>t("button",{role:"switch","aria-checked":!!on,"aria-label":label,onClick,className:"act95 tr",
  style:{width:50,height:44,background:"none",border:"none",padding:0,flexShrink:0,display:"flex",alignItems:"center",justifyContent:"flex-end"},
  children:t("span",{style:{width:46,height:28,borderRadius:999,background:on?c.mt:c.sf3,position:"relative",display:"block"},
    children:t("span",{style:{position:"absolute",top:2,left:on?20:2,width:24,height:24,borderRadius:999,background:"#fff",transition:"left 160ms",boxShadow:"0 1px 3px rgba(0,0,0,.3)"}})})});
const plaHeader=(title,sub,onBack,icon)=>o("div",{className:"f ia",style:{gap:12,marginBottom:14},children:[t(BB,{onClick:onBack}),icon,
  o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,lineHeight:1.2},children:title}),sub&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:sub})]})]});
// One line of a list: icon, two lines of text, and something on the right.
const plaLine=({key,v,a,b,right,onClick,last,attr})=>o("div",{key,...attr,className:"f ia",style:{gap:11,minHeight:62,borderBottom:last?"none":`1px solid ${c.brs}`},children:[
  o(onClick?"button":"div",{onClick,className:"f ia f1 minw0 tl"+(onClick?" act98 tr":""),style:{gap:12,background:"none",border:"none",padding:"10px 0",color:c.tx},children:[t(PlnIcon,{v,size:38}),
    o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,lineHeight:1.3},children:a}),b&&t("div",{style:{fontSize:13,color:c.tm,marginTop:2,lineHeight:1.35},children:b})]})]}),right]});
const plaMode=r=>!plaDoes(r)?"Tells you":r.ask?"Asks you first":"By itself";
const plaPaused=r=>r.on&&!plaLive(r)?(r.until===-1?"Paused":`Paused until ${plnD(r.until)}`):null;
const plaState=r=>!r.on?"Off":plaPaused(r)||plaMode(r);
// Which loans or bills it works on.
const plaOnly=(d,r)=>{const f=PLA[r.k].f.find(x=>x[0]==="only");if(!f)return null;const L=f[2]==="loans"?d.loanTracker||[]:d.bills||[],ids=(r.p||{}).only;
  if(!ids)return"All "+f[1].toLowerCase();const n=L.filter(x=>ids.includes(x.id)).map(x=>x.lender||x.name||"Loan");return n.length?n.join(", "):"None chosen"};
const plaOpen=(U,x)=>x.view?()=>U.onView(x.view):x.sec&&PLN_SEC[x.sec]?()=>U.sec(x.sec):undefined;
// Something is missing before this automation can work: go and add it.
const plaFix=(U,n)=>n[1].go?U.onView(n[1].go):n[1].sec?U.sec(n[1].sec):U.open(n[1]);

// ---- settings of one automation ----
function PlaField({f,v,set,data}){
  const[k,l,ty,,x]=f,st={...savInp()},opt=L=>L.map(([a,b])=>t("option",{key:a,value:a,children:b}));
  if(ty==="pot")return t("select",{value:v||"","aria-label":l,onChange:e=>set(e.target.value),style:st,children:opt((data.savingsPots||[]).map(p=>[p.id,(p.emoji||"")+" "+p.name]))});
  if(ty==="acc")return t("select",{value:v||"","aria-label":l,onChange:e=>set(e.target.value),style:st,children:opt((data.accounts||[]).map(a=>[a.id,(a.emoji||"")+" "+a.name]))});
  if(ty==="sel")return t("div",{className:"f fw",style:{gap:8},children:x.map(([a,b])=>savChip(String(v)===a,b,()=>set(a)))});
  if(ty==="day")return t("select",{value:String(v),"aria-label":l,onChange:e=>set(e.target.value),style:st,children:opt(Array.from({length:28},(_,i)=>[String(i+1),plnOrd(i+1)]))});
  if(ty==="loans"||ty==="bills"){const L=ty==="loans"?plnLoans(data).filter(y=>!y.st.closed&&!y.st.flexi&&!y.st.od).map(y=>[y.L.id,y.L.lender||"Loan"]):(data.bills||[]).map(b=>[b.id,b.name]);
    const has=id=>!v||v.includes(id),flip=id=>{const n=L.map(y=>y[0]).filter(y=>y===id?!has(y):has(y));set(n.length===L.length?null:n)};
    return t("div",{className:"f fw",style:{gap:8},children:[savChip(!v,"All",()=>set(v?null:[]),"all"),...L.map(([id,n])=>savChip(has(id),n,()=>flip(id),id))]})}
  return o("div",{className:"f ia",style:{gap:10},children:[t("input",{value:v,inputMode:"decimal","aria-label":l,onChange:e=>set(savNum(e.target.value)),style:{...st,fontFamily:"var(--nf)",flex:1}}),
    ty==="num"&&t("span",{style:{fontSize:15,color:c.td,flexShrink:0},children:x})]});
}
const plaTestRows=(d,r)=>plaFind(d,r,{test:true,since:plnDay0(Date.now()-92*PLA_DAY)}).reverse();
function PlaEdit({k,rule,data,persist,onClose,onDone}){
  const T=PLA[k],[v,sV]=useState(()=>rule?{...plaDefs(data,k),...rule.p}:plaDefs(data,k)),[ask,sAsk]=useState(rule?!!rule.ask:!!T.ask),[name,sName]=useState(rule?plaName(rule):T.l);
  const F=T.f,bad=F.find(([key,,ty])=>["num","money"].includes(ty)&&(v[key]===""||!(+v[key]>=0)||(+v[key]===0&&key!=="keep"))||(ty==="pot"&&!v[key])||(["loans","bills"].includes(ty)&&v[key]&&!v[key].length));
  const pot=F.some(f=>f[0]==="pot")&&savPotOf(data,v.pot),same=!!(pot&&pot.accountId&&F.some(f=>f[0]==="acc")&&pot.accountId===v.acc);
  const draft={...(rule||{id:"test",since:0}),k,on:true,ask,p:v},n=useMemo(()=>bad||same?null:plaTestRows(data,draft),[JSON.stringify(v),data,k]);
  const save=()=>{const p=Object.fromEntries(F.map(([key,,ty])=>[key,["num","money"].includes(ty)?+v[key]:v[key]])),nm=name.trim()&&name.trim()!==T.l?name.trim():undefined;
    if(rule)persist(plaRulePatch(data,rule.id,{p,ask,name:nm}));else{const r={...plaNew(data,k),p,ask,name:nm};persist(plaAdd(data,[r]));onDone&&onDone(r)}onClose()};
  const mode=(on,l,s)=>o("button",{onClick:()=>sAsk(on),"aria-pressed":ask===on,className:"f1 tl act98 tr",style:{background:ask===on?c.ac+"1c":c.sf2,border:`1.5px solid ${ask===on?c.ac:"transparent"}`,borderRadius:14,padding:"12px 14px",color:c.tx},
    children:[t("div",{style:{fontSize:15,fontWeight:600},children:l}),t("div",{style:{fontSize:13,color:c.td,marginTop:3,lineHeight:1.35},children:s})]});
  const ok=!bad&&!same;
  return t(Sht,{onClose,footer:t("button",{disabled:!ok,onClick:save,className:"w100 act98 tr",style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:ok?c.ac:c.sf2,color:ok?(c.onAc||fgOn(c.ac)):c.tm},
      children:same?"The pot is this same account":bad?"Enter: "+bad[1].toLowerCase():rule?"Save change":"Switch it on"}),
    children:o(Fragment,{children:[
      o("div",{className:"f ia",style:{gap:12},children:[t(PlnIcon,{v:plaIcon(data,rule,k),size:48}),o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,lineHeight:1.2},children:rule?"Edit automation":T.l}),
        t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:T.s})]})]}),
      rule&&savLab("Name"),rule&&t("input",{value:name,"aria-label":"Name",onChange:e=>sName(e.target.value),style:savInp()}),
      savLab("When"),t("div",{style:{...savInp(),display:"flex",alignItems:"center",color:c.td},children:T.w}),
      ...F.map(f=>o("div",{key:f[0],children:[savLab(f[1]),t(PlaField,{f,v:v[f[0]],set:x=>sV(s=>({...s,[f[0]]:x})),data})]})),
      T.does&&savLab("Before it saves anything"),T.does&&o("div",{className:"f",style:{gap:8},children:[mode(true,"Ask me first","You approve each one"),mode(false,"By itself","You can undo it")]}),
      n&&o("div",{"data-pln":"tested",style:{border:`1px solid ${c.ac}66`,background:c.ac+"14",borderRadius:14,padding:"11px 14px",marginTop:16},children:[t("div",{style:{fontSize:15,fontWeight:600},children:"Tested on your last 3 months"}),
        t("div",{style:{fontSize:13,color:c.td,marginTop:3,lineHeight:1.4},children:n.length?`It would have run ${n.length===1?"once":n.length+" times"}. Latest: ${n[0].t}, ${plnD(n[0].ts)}`:"It would not have run"})]}),
      T.does&&["savings","salary"].includes(T.g)&&k!=="more"&&t("div",{style:{fontSize:13,color:c.tm,marginTop:12,lineHeight:1.45},children:"This writes the move in the app. Send the real money from your bank app."})]})});
}
// ---- waiting for your OK ----
function PlaAmount({w,data,onClose,onOk}){
  const[a,sA]=useState(String(w.amt)),v=plnNum(a);
  return t(Sht,{onClose,footer:t("button",{disabled:!(v>0),onClick:()=>{onOk(v);onClose()},className:"w100 act98 tr",
    style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.ac,color:c.onAc||fgOn(c.ac),opacity:v>0?1:.5},children:v>0?`Approve ${fm(v,data.currency)}`:"Enter an amount"}),
    children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,lineHeight:1.2},children:w.t}),t("div",{style:{fontSize:13,color:c.tm,marginTop:4},children:w.s}),savLab("Amount"),
      t("input",{value:a,inputMode:"decimal","aria-label":"Amount",onChange:e=>sA(savNum(e.target.value)),style:{...savInp(),fontSize:22,fontWeight:700,fontFamily:"var(--nf)"}})]})});
}
function PlaWaitCards({W,data,persist}){
  const[ed,sEd]=useState(null),ok=(L,a)=>{const p=plaApprove(data,L,a);if(p)persist({_noReview:true,...p})};
  return o(Fragment,{children:[...W.map(w=>plnCard([
      o("div",{key:"h",className:"f ia",style:{gap:12},children:[t(PlnIcon,{v:plaIcon(data,w.r),size:38}),
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,lineHeight:1.3},children:w.t}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2,lineHeight:1.35},children:w.s})]})]}),
      o("div",{key:"b",className:"f",style:{gap:8,marginTop:12},children:[plnBtn("Approve",()=>ok([w]),true),!w.fixed&&plnBtn("Edit",()=>sEd(w)),plnBtn("Not now",()=>persist(plaDismiss(data,[w])))]})],
      {padding:"14px 16px",marginBottom:10},{key:w.id,"data-wait":w.r.k})),
    W.length>1&&t("button",{key:"all",onClick:()=>ok(W),className:"w100 act98 tr",style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.ac,color:c.onAc||fgOn(c.ac)},children:`Approve all ${W.length}`}),
    ed&&t(PlaAmount,{key:"ed",w:ed,data,onClose:()=>sEd(null),onOk:a=>ok([ed],a)})]});
}
// ---- what they did ----
function PlaLog({L,data,persist,U}){
  return plnCard(L.map((x,i)=>{const can=plaCanUndo(data,x);
    return plaLine({key:x.id,attr:{"data-did":x.k},v:x.did?{ic:"check",col:x.undone?"tm":"mt"}:{ic:"bell",col:"lv"},a:x.t,last:i===L.length-1,onClick:plaOpen(U,x),
      b:`${plnD(x.ts)}${x.undone?" · taken back":x.did?(x.ok?" · you approved it":" · by itself"):x.s?" · "+x.s:""}`,right:can?plnBtn("Undo",()=>{const p=plaUndo(data,x);if(p)persist({_noReview:true,...p})},false,{color:c.ac}):null})}));
}
// ---- the page of one automation ----
function PlaRule({r,data,persist,U,go}){
  const own=r.k==="own",T=own?{...PLA.own,w:ownWhen(data,r),s:plnCap(ownSay(data,r)),does:plaDoes(r)}:PLA[r.k],[sh,sSh]=useState(null),need=plaNeed(data,r.k),bad=own&&ownProblem(data,r.p),
    W=useMemo(()=>plaWaiting(data).filter(w=>w.r.id===r.id),[data]),L=plaOf(data).log.filter(x=>x.r===r.id).slice(0,20),N=plaLive(r)?plaNext(data,r):[],pz=plaPaused(r);
  const put=p=>persist(plaRulePatch(data,r.id,p)),pause=u=>{put({until:u});sSh(null)},v=plaIcon(data,r),only=plaOnly(data,r);
  const man=(k,ic,col,a,b,f)=>plaLine({key:k,attr:{"data-man":k},v:{ic,col},a,b,onClick:f,last:k==="del",right:t("span",{style:{color:c.tm,fontSize:17},children:"›"})});
  const back=()=>go(own?null:{g:T.g}),ifs=own?(r.p.ifs||[]).map(i=>ownTxt(OWN_IF,data,i)):[];
  return o("div",{"data-pln":"auto-rule",children:[
    plaHeader(plaName(r),T.w===plaName(r)?null:T.w,back,t("button",{onClick:()=>sSh("icon"),"aria-label":"Change the icon",className:"act90 tr",style:{background:"none",border:"none",padding:0},children:t(PlnIcon,{v,size:44})})),
    plnCard([o("div",{key:"s",className:"f ia",style:{gap:12},
      children:[o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,lineHeight:1.35},children:T.s}),
      ifs.length>0&&t("div",{style:{fontSize:13,color:c.td,marginTop:3},children:"Only if: "+ifs.join(", ").toLowerCase()}),
        t("div",{"data-pln":"state",style:{fontSize:13,color:pz?c.gd:c.tm,marginTop:3},children:[only,plaState(r)].filter(Boolean).join(" · ")})]}),plaSw(r.on,"Switch on "+plaName(r),()=>persist(plaToggle(data,r,!r.on)))]}),
      pz&&o("div",{key:"p",style:{marginTop:10},children:[plnBtn("Resume now",()=>put({until:0,since:plnDay0(Date.now())}),true)]}),
      bad&&t("div",{key:"b",style:{marginTop:10,fontSize:13,color:c.co},children:`Can't run: ${bad.toLowerCase()}. Tap Edit to fix it.`}),need&&r.on&&t("div",{key:"n",style:{marginTop:10},children:plnBtn(need[0],()=>plaFix(U,need),true)})],{padding:"14px 16px"}),
    W.length>0&&plnHead("Waiting for your OK"),W.length>0&&t(PlaWaitCards,{W,data,persist}),
    plnHead(T.does?"What it did":"What it told you"),
    L.length?t(PlaLog,{L,data,persist,U}):plnCard([t("div",{key:"e",children:plaSay(T.does?"Nothing yet. Each thing it saves will show here, with Undo.":"Nothing yet. Each message will show here.")})]),
    N.length>0&&plnHead("Coming up"),
    N.length>0&&plnCard(N.map((e,i)=>plaLine({key:e.key,attr:{"data-next":e.skip?"skip":"on"},v:{ic:e.skip?"skip":"cal",col:e.skip?"tm":"gd"},a:`${plnD(e.ts)} · ${e.t}`,b:e.skip?"You left this one out":"Next run",last:i===N.length-1,
      right:plnBtn(e.skip?"Bring back":"Skip",()=>persist(plaSkip(data,r,e,!e.skip)),false,{color:c.ac})}))),
    plnHead("Manage"),plnCard([man("edit","pencil","ac","Edit",T.does?"Name, settings, ask first or by itself":"Name and settings",()=>sSh("edit")),man("test","flask","lv","Test","See what it would do, saves nothing",()=>sSh("test")),
      pz?man("pause","turn","gd","Resume",pz,()=>put({until:0,since:plnDay0(Date.now())})):man("pause","pause","gd","Pause","For a week, a month or until you resume",()=>sSh("pause")),
      man("copy","copy","mt","Duplicate","Start another one from this",()=>{const x={...plaNew(data,r.k),p:{...r.p},ask:r.ask,on:false,name:plaName(r)+" 2"};persist(plaAdd(data,[x]));go({r:x.id})}),
      man("del","bin","co","Delete","Entries it already saved stay",()=>sSh("del"))]),
    sh==="edit"&&t(own?OwnEdit:PlaEdit,{k:r.k,rule:r,data,persist,onClose:()=>sSh(null)}),sh==="test"&&t(PlaTest,{r,data,onClose:()=>sSh(null)}),
    sh==="icon"&&t(PlnIconSheet,{title:plaName(r),value:v,target:null,onClose:()=>sSh(null),onPick:p=>persist(plnIconPatch(data,"auto:"+r.id,p)),onReset:()=>persist(plnIconPatch(data,"auto:"+r.id,null))}),
    sh==="pause"&&t(Sht,{onClose:()=>sSh(null),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,marginBottom:12},children:"Pause for how long?"}),
      ...[["A week",()=>plnAddDays(plnDay0(Date.now()),7)],["A month",()=>lnAddM(plnDay0(Date.now()),1)],["Until I resume it",()=>-1]].map(([l,f])=>t("button",{key:l,onClick:()=>pause(f()),className:"w100 tl act98 tr",
        style:{display:"block",minHeight:52,background:c.sf2,border:"none",borderRadius:14,padding:"13px 15px",marginBottom:8,color:c.tx,fontSize:15,fontWeight:600},children:l}))]})}),
    sh==="del"&&t(CSht,{onClose:()=>sSh(null),title:"Delete this automation?",subtitle:"Entries it already saved stay.",confirmLabel:"Delete",onConfirm:()=>{persist(plaDrop(data,r.id));back()}})]});
}
function PlaTest({r,data,onClose}){
  const L=useMemo(()=>plaTestRows(data,r),[data]),[n,sN]=useState(12);
  return t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:"In your last 3 months"}),
    t("div",{style:{fontSize:13,color:c.tm,margin:"4px 0 8px"},children:L.length?`It would have run ${L.length===1?"once":L.length+" times"}. Nothing was saved.`:"Nothing was saved."}),
    !L.length&&plaSay("It would not have run. Nothing in these months matched it."),
    ...L.slice(0,n).map((e,i)=>plaLine({key:e.key,attr:{"data-test":r.k},v:plaIcon(data,r),a:e.t,b:`${plnD(e.ts)} · ${e.s}`,last:i===Math.min(n,L.length)-1})),L.length>n&&plnBtn(`Show ${L.length-n} more`,()=>sN(999))]})});
}
// ---- one group ----
function PlaGroup({g,data,persist,U,go}){
  const G=plaGrp(g),A=plaOf(data),[sh,sSh]=useState(null),keys=PLA_KEYS.filter(k=>PLA[k].g===g);
  const on=k=>{const T=PLA[k];if(T.f.length||T.does)sSh(k);else persist(plaAdd(data,[plaNew(data,k)]))};
  return o("div",{"data-pln":"auto-group",children:[plaHeader(G[1],null,()=>go(null)),
    plnCard(keys.flatMap((k,i)=>{const end=i===keys.length-1;const T=PLA[k],R=A.rules.filter(r=>r.k===k),need=plaNeed(data,k);
      if(!R.length)return[plaLine({key:k,last:end,attr:{"data-auto":k},v:plaIcon(data,null,k),a:T.l,b:need?need[0]:`${T.w}. ${T.s}.`,onClick:need?()=>plaFix(U,need):()=>sSh(k),right:need?t("span",{style:{color:c.tm,fontSize:17},children:"›"}):plaSw(false,"Switch on "+T.l,()=>on(k))})];
      return R.map((r,j)=>plaLine({key:r.id,last:end&&j===R.length-1,attr:{"data-auto":k},v:plaIcon(data,r),a:plaName(r),b:`${T.w} · ${plaState(r)}`,onClick:()=>go({r:r.id}),right:plaSw(r.on,"Switch on "+plaName(r),()=>persist(plaToggle(data,r,!r.on)))}))})),
    sh&&t(PlaEdit,{key:sh,k:sh,data,persist,onClose:()=>sSh(null)})]});
}
// The first time: switch on a good set in one tap.
function PlaStart({data,persist,onClose}){
  const L=PLA_PICK.filter(k=>!plaNeed(data,k)&&!plaOf(data).rules.some(r=>r.k===k)),[off,sOff]=useState([]),n=L.length-off.length;
  return t(Sht,{onClose,footer:t("button",{disabled:!n,onClick:()=>{persist(plaAdd(data,L.filter(k=>!off.includes(k)).map(k=>plaNew(data,k))));onClose()},className:"w100 act98 tr",
      style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:c.ac,color:c.onAc||fgOn(c.ac),opacity:n?1:.5},children:`Switch on ${n}`}),
    children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:"A good set to start with"}),
      t("div",{style:{fontSize:13,color:c.tm,margin:"4px 0 8px",lineHeight:1.45},children:"They start from today. You can change or delete each one."}),
      ...L.map((k,i)=>plaLine({key:k,attr:{"data-pick":k},v:plaIcon(data,null,k),a:PLA[k].l,b:PLA[k].does?PLA[k].s:PLA[k].w+". Only tells you.",last:i===L.length-1,right:plaSw(!off.includes(k),PLA[k].l,()=>sOff(s=>s.includes(k)?s.filter(x=>x!==k):[...s,k]))}))]})});
}
// ---- the tab ----
function PlnAuto({data,persist,U,go}){
  const A=plaOf(data),W=useMemo(()=>plaWaiting(data),[data]),live=A.rules.filter(r=>plaLive(r)).length,pz=A.rules.filter(plaPaused).length,[st,sSt]=useState(false),[all,sAll]=useState(false),[mk,sMk]=useState(false),mine=A.rules.filter(r=>r.k==="own");
  const pick=PLA_PICK.some(k=>!plaNeed(data,k)&&!A.rules.some(r=>r.k===k)),pill=(l,f)=>t("button",{onClick:f,className:"act95 tr",style:{marginTop:14,minHeight:44,padding:"10px 18px",borderRadius:999,border:"none",background:"#fff",color:"#1B1F3B",fontSize:15,fontWeight:600},children:l});
  return o("div",{"data-pln":"auto",children:[
    o("div",{"data-hero":"auto",className:c.aurora?"au-hero":undefined,style:{background:`linear-gradient(135deg,${c.ac}26 0%,${c.sfg} 60%)`,border:`1px solid ${c.brs}`,borderRadius:22,padding:18},children:[
      t("div",{style:{fontSize:13,color:c.td},children:"Running now"}),t("div",{"data-pln":"running",style:{fontFamily:c.hf,fontSize:34,fontWeight:700,letterSpacing:-.5},children:live?`${live} ${live===1?"automation":"automations"}`:"Nothing yet"}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:4},children:W.length?`${W.length} ${W.length===1?"is":"are"} waiting for your OK`:live?(pz?`${pz} paused`:"Nothing is waiting for you"):"They run each time you open the app"}),
      W.length?pill(W.length===1?"Look at it":"Look at them",()=>go({wait:true})):!A.rules.length&&pick?pill("Start with a good set",()=>sSt(true)):null]}),
    t("div",{style:{height:12}}),
    plnCard(PLA_GRP.map(([g,l,ic,col,s],i)=>{const n=PLA_KEYS.filter(k=>PLA[k].g===g).length,on=A.rules.filter(r=>PLA[r.k]&&PLA[r.k].g===g&&plaLive(r)).length;
      return plaLine({key:g,attr:{"data-grp":g},v:{ic,col},a:l,b:s,onClick:()=>go({g}),last:i===PLA_GRP.length-1,right:o("button",{onClick:()=>go({g}),tabIndex:-1,"aria-hidden":true,className:"f ia",style:{background:"none",border:"none",gap:8,flexShrink:0,padding:0,color:c.tx,fontSize:15},
        children:[on>0&&plnTag(on+" on",c.mt),t("span",{style:plnNf(15),children:n}),t("span",{style:{color:c.tm,fontSize:17},children:"›"})]})})})),
    mine.length>0&&plnHead("Your own"),mine.length>0&&plnCard(mine.map((r,
      i)=>plaLine({key:r.id,attr:{"data-auto":"own"},v:plaIcon(data,r),a:plaName(r),b:`${plnCap(ownSay(data,r))} · ${plaState(r)}`,last:i===mine.length-1,onClick:()=>go({r:r.id}),
      right:plaSw(r.on,"Switch on "+plaName(r),()=>persist(plaToggle(data,r,!r.on)))}))),
    t("button",{onClick:()=>sMk(true),className:"w100 act98 tr",style:{marginTop:12,padding:"15px 0",borderRadius:14,border:`1.5px dashed ${c.ac}`,background:c.ac+"14",color:c.ac,fontSize:15,fontWeight:600},children:"+ Make your own"}),
    A.log.length>0&&plnHead("What Auto did"),A.log.length>0&&t(PlaLog,{L:A.log.slice(0,all?60:5),data,persist,U}),
    A.log.length>5&&!all&&t("div",{style:{marginTop:12,textAlign:"center"},children:plnBtn("Show all",()=>sAll(true))}),
    st&&t(PlaStart,{data,persist,onClose:()=>sSt(false)}),mk&&t(OwnEdit,{data,persist,onClose:()=>sMk(false)})]});
}
// The pages behind the tab.
function PlaPages({at,data,persist,U,go}){
  const r=at.r&&plaOf(data).rules.find(x=>x.id===at.r);
  if(r&&PLA[r.k])return t(PlaRule,{key:r.id,r,data,persist,U,go});
  if(at.g)return t(PlaGroup,{key:at.g,g:at.g,data,persist,U,go});
  const W=plaWaiting(data);
  return o("div",{"data-pln":"auto-wait",children:[plaHeader("Waiting for your OK",null,()=>go(null)),
    W.length?t(PlaWaitCards,{W,data,persist}):plnCard([t("div",{key:"e",children:plaSay("Nothing is waiting. You are up to date.",{textAlign:"center"})})])]});
}
