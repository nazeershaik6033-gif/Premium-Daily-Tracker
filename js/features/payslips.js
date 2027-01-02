// === PAYSLIPS SCREEN: slips · pay log · pay matrix · future pay ===
const psCard=x=>cardSt({padding:16,marginBottom:12,...x});
const psHero=(label,big,sub,extra)=>o("div",{"data-hero":"payslips",style:{borderRadius:22,padding:"16px 18px",marginBottom:12,
  ...(c.aurora?{background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,boxShadow:"0 14px 34px rgba(106,82,230,.30)",color:"#FFFFFF"}:{background:c.sfg,border:`1px solid ${c.brs}`,color:c.tx})},children:[
  t("div",{style:{fontSize:13,opacity:.92},children:label}),
  t("div",{style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:700,lineHeight:1.2,margin:"2px 0",overflowWrap:"anywhere"},children:big}),
  sub&&t("div",{style:{fontSize:13,opacity:.92,lineHeight:1.4},children:sub}),extra]});
const psHead=(txt,right)=>o("div",{className:"f ia jb",style:{marginBottom:4,gap:8},children:[t("div",{style:{fontSize:13,fontWeight:600,color:c.tm},children:txt}),right]});
const psBtn=(label,onClick,{main,danger,dis,...st}={})=>t("button",{onClick,disabled:dis,className:"act98 trt",style:{minHeight:46,padding:"0 16px",borderRadius:999,border:"none",fontSize:15,fontWeight:600,
  background:main?c.ac:c.sf2,color:main?(c.onAc||"#0a0a0a"):danger?c.ro:c.tx,opacity:dis?.5:1,...st},children:label});
const psSeg=(items,val,on,label)=>t("div",{role:"group","aria-label":label,className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12},children:items.map(([id,l])=>
  t("button",{key:id,onClick:()=>on(id),"aria-pressed":val===id,className:"f1 act95 trt",style:{padding:"9px 4px",borderRadius:9,border:"none",fontSize:13,fontWeight:val===id?700:500,whiteSpace:"nowrap",
    background:val===id?c.ac:"transparent",color:val===id?(c.onAc||"#0a0a0a"):c.td},children:l}))});
const psRow=(l,s,v,{col,first,onClick,key}={})=>o(onClick?"button":"div",{key:key||l,onClick,className:"f jb w100"+(onClick?" act98 trt":""),
  style:{gap:12,padding:"9px 0",borderTop:first?"none":`1px solid ${c.brs}`,background:"transparent",textAlign:"left",color:"inherit",...(onClick?{borderLeft:"none",borderRight:"none",borderBottom:"none"}:{})},children:[
  o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),s&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2,lineHeight:1.35},children:s})]}),
  t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:col||c.tx,whiteSpace:"nowrap",flexShrink:0},children:v})]});
const psSelSt=()=>({width:"100%",minHeight:44,background:c.sf2,border:"none",borderRadius:12,padding:"8px 10px",color:c.tx,fontSize:16,fontFamily:"var(--tf)",colorScheme:c.dk?"dark":"light"});
const psSel=(label,val,opts,on)=>o("label",{className:"f1 minw0",style:{display:"block"},children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:label}),
  t("select",{"aria-label":label,value:val,onChange:e=>on(e.target.value),style:psSelSt(),children:opts.map(([v,l])=>t("option",{key:v,value:v,children:l}))})]});
const psMonthIn=(label,val,on)=>o("label",{className:"f1 minw0",style:{display:"block"},children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:label}),
  t("input",{type:"month","aria-label":label,value:val||"",onChange:e=>on(e.target.value),style:psSelSt()})]});
const psNumIn=(val,on,label,w=112)=>t("input",{"aria-label":label,inputMode:"decimal",defaultValue:val||val===0?String(val):"",key:label+val,
  onFocus:e=>e.target.select(),onBlur:e=>{const v=parseFloat(e.target.value.replace(/[^\d.]/g,""));on(isNaN(v)?0:v)},
  style:{width:w,minHeight:40,background:c.sf2,border:"none",borderRadius:10,padding:"6px 10px",color:c.tx,fontSize:16,fontFamily:"var(--nf)",textAlign:"right",flexShrink:0}});
const psTip=txt=>t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.45,marginTop:8},children:txt});
const psArea=(label,val,on,ph)=>o("label",{style:{display:"block"},children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:label}),
  t("textarea",{"aria-label":label,value:val||"",rows:3,placeholder:ph,onChange:e=>on(e.target.value),style:{...psSelSt(),padding:12,resize:"vertical",lineHeight:1.4}})]});

function Payslips({data,persist,onClose}){
  const P=useMemo(()=>psOf(data),[data.payslips]),S=useMemo(()=>psSlips(P),[P]);
  const[tab,sTab]=useState("slips"),[open,sOpen]=useState(null),[draft,sDraft]=useState(null),top=useRef(null);
  const save=patch=>persist({payslips:{...P,...patch}});
  const[rep,sRep]=useState(null); // {ym, refresh}: the "same salary for more months" sheet
  // "Every month by itself": months that began since the last visit are filled when this screen opens.
  useEffect(()=>{if(P.set.auto){const a=psAuto(P);if(a.length)save({slips:psPut(P,a)})}},[]);
  const setAuto=on=>{const Q={...P,set:{...P.set,auto:on}};save({set:Q.set,...(on?{slips:psPut(Q,psAuto(Q))}:{})})};
  const addCopy=s=>{const Q={...P,slips:psPut(P,[s])};save({slips:P.set.auto?psPut(Q,psAuto(Q)):Q.slips})};
  // Each screen inside Payslips starts at its top.
  React.useLayoutEffect(()=>{const el=top.current&&top.current.parentElement;if(el)el.scrollTop=0},[tab,open,!!draft]);
  const slip=open&&S.find(s=>s.id===open);
  const dropFiles=s=>{for(const x of[s.photo,s.file])if(x&&x.id)idbDelFile(x.id)};
  const saveDraft=async()=>{
    const d2=draft,id=d2.id||"ps_"+uid(),{photoUrl,pdf,...rest}=d2;let photo=d2.photo||null,file=d2.file||null;
    if(photoUrl){const pid="psl_"+uid();photo={id:pid,name:`payslip-${d2.ym}.jpg`,type:"image/jpeg"};try{await idbPutFile(pid,_dataUrlToBlob(photoUrl))}catch(e){photo.data=photoUrl}}
    if(pdf){const fid="psf_"+uid();try{await idbPutFile(fid,pdf);file={id:fid,name:pdf.name||"payslip.pdf",type:"application/pdf"}}catch(e){}}
    const clean={...rest,id,photo,file,cell:pmCell(rest.level,rest.f.basic),createdAt:d2.createdAt||Date.now()};for(const k of["flags","copy","up","ttl","forYm"])delete clean[k];
    const old=photoUrl&&P.slips.find(s=>s.id!==id&&s.ym===clean.ym);
    if(old){if(!psHasFile(old))clean.chk={copy:old.copy||"",f:old.f,extra:old.extra||[]};else if(old.chk)clean.chk=old.chk}
    for(const s of P.slips)if(s.id!==id&&s.ym===clean.ym)dropFiles(s);
    // One slip a month: saving a month again replaces it.
    save({slips:[...P.slips.filter(s=>s.id!==id&&s.ym!==clean.ym),clean]});sDraft(null);sOpen(id);
  };
  // Removing a month also stops the monthly filling, or it would come straight back.
  const drop=L=>{L.forEach(dropFiles);save({slips:P.slips.filter(x=>!L.some(y=>y.id===x.id)),...(P.set.auto?{set:{...P.set,auto:false}}:{})});sOpen(null)};
  const sheet=rep&&t(PsRepeat,{key:"rep",P,from:rep.ym,refresh0:rep.refresh,onClose:()=>sRep(null),onSave:add=>{save({slips:psPut(P,add)});sRep(null)}});
  const wrap=(title,back,kids)=>o("div",{ref:top,"data-ps":draft?"check":slip?"slip":tab,className:"st",style:{padding:`8px ${GUT}px 40px`},children:[t("div",{style:{margin:`0 -${GUT}px`},children:t(SH,{title,onBack:back})}),...kids,sheet]});
  if(draft)return wrap(draft.ttl||(draft.id?"Edit payslip":"Check the slip"),()=>sDraft(null),[t(PsCheck,{key:"c",draft,sDraft,P,onSave:saveDraft,onCancel:()=>sDraft(null)})]);
  if(slip)return wrap(psMon(slip.ym,true),()=>sOpen(null),[t(PsSlip,{key:slip.id,s:slip,P,S,data,persist,onEdit:()=>sDraft({...slip}),onDelete:()=>drop([slip]),onDropCopies:()=>drop(P.slips.filter(x=>x.copy)),onRepeat:refresh=>sRep({ym:slip.ym,refresh}),onDraft:sDraft,onNote:note=>save({slips:P.slips.map(x=>x.id===slip.id?{...x,note}:x)})})]);
  return wrap("Payslips",onClose,[
    t("div",{key:"tabs",style:{marginBottom:12},children:psSeg([["slips","Slips"],["log","Pay log"],["matrix","Matrix"],["future","Future"]],tab,sTab,"Payslip sections")}),
    tab==="slips"&&t(PsSlips,{key:"s",P,S,onOpen:sOpen,onDraft:sDraft,onRepeat:()=>sRep({}),onCopy:addCopy,onAuto:setAuto,onFy:fy=>save({set:{...P.set,fy}})}),
    tab==="log"&&t(PsLogTab,{key:"l",P,save}),
    tab==="matrix"&&t(PsMatrix,{key:"m",P}),
    tab==="future"&&t(PsFuture,{key:"f",P,save})]);
}

const psHasFile=s=>!!(s.photo||s.file);
const psBlank=(P,x)=>({ym:psYm(Date.now()),f:{},inst:{},extra:[],tot:{},flags:{},level:P.set.level||"",...x});
// Picks a picture or PDF, reads it and hands over a draft. `ui` holds the file input and any message.
// ym: check that month against its slip. def: the month to assume when the slip's own month can't be read.
function usePsReader(P,onDraft,ym,def){
  const ref=useRef(null),[busy,sBusy]=useState(null),[err,sErr]=useState(null),[lock,sLock]=useState(null),[pw,sPw]=useState(""),blank=x=>psBlank(P,{...(ym?{ym,forYm:ym}:def?{ym:def}:{}),...x});
  const read=async(file,password)=>{
    if(!file)return;sErr(null);sBusy("Opening the file…");
    try{
      const r=await psReadFile(file,{password,onPct:p=>sBusy(`Reading the slip… ${p}%`)});sLock(null);sPw("");
      onDraft(blank({...r.slip,photoUrl:r.photo,pdf:/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name)?file:null}));
    }catch(e){if(e.code==="password"){sLock(file);sErr(password?e.message:null)}else sErr({msg:e.message||"Couldn't read this file.",photo:e.photo})}
    sBusy(null);
  };
  // A payslip photo handed over by the photo sorter.
  useEffect(()=>{const f=window.__psFile;if(f&&!ym){window.__psFile=null;read(f)}},[]);
  const input=t("input",{key:"in",ref,type:"file",accept:"image/*,application/pdf,.pdf","aria-label":"Payslip file",style:{display:"none"},onChange:e=>{const f=e.target.files&&e.target.files[0];e.target.value="";read(f)}});
  const msg=o(Fragment,{children:[
    lock&&o("div",{style:psCard(),children:[t(FI,{label:"This PDF is locked. Enter its password",type:"password",value:pw,onChange:sPw}),typeof err==="string"&&t("div",{style:{fontSize:13,color:c.ro,marginTop:6},children:err}),
      t("div",{style:{marginTop:10},children:psBtn("Open PDF",()=>read(lock,pw),{main:true,dis:!pw||!!busy,width:"100%"})})]}),
    err&&err.msg&&o("div",{role:"alert",style:psCard({background:c.co+"14",boxShadow:"none"}),children:[t("div",{style:{fontSize:13,color:c.co,lineHeight:1.45},children:err.msg}),
      err.photo&&t("div",{style:{marginTop:10},children:psBtn("Keep the image and type it in",()=>{onDraft(blank({photoUrl:err.photo}));sErr(null)})})]})]});
  return{busy,pick:()=>ref.current&&ref.current.click(),input,msg};
}

// --- Slips tab: every year in one list; tap a year to open its months ---
const psOnHero=()=>c.aurora?{background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,boxShadow:"0 10px 24px rgba(106,82,230,.28)",color:"#FFFFFF"}:{background:c.sf2,border:`1px solid ${c.ac}`,color:c.tx};
// The ring fills as months are added; green with a tick when all are in.
function PsRing({n,of,on}){
  const r=20,C=2*Math.PI*r,full=n>=of,w=on&&c.aurora,col=w?"#FFFFFF":full?c.mt:c.ac;
  return o("span",{"aria-hidden":true,style:{position:"relative",width:48,height:48,flexShrink:0,display:"block"},children:[
    o("svg",{viewBox:"0 0 48 48",style:{width:48,height:48,display:"block"},children:[t("circle",{cx:24,cy:24,r,fill:"none",stroke:w?"rgba(255,255,255,.28)":c.br,strokeWidth:4.5}),
      n>0&&t("circle",{cx:24,cy:24,r,fill:"none",stroke:col,strokeWidth:4.5,strokeLinecap:"round",strokeDasharray:`${full?C:Math.max(1,C*n/of-2)} ${C}`,transform:"rotate(-90 24 24)"})]}),
    t("span",{className:"f ia jc",style:{position:"absolute",inset:0,fontSize:full?15:13,fontWeight:700,fontFamily:"var(--nf)",color:n?col:c.tm},children:full?"✓":String(n)})]});
}
function PsYearHead({Y,fy,on,onClick}){
  const dim=on&&c.aurora?"rgba(255,255,255,.92)":c.tm,n=Y.live.length,d=Y.due.length,g=Y.grow,up=g>0;
  const sub=!n&&d?`${d} month${d===1?"":"s"} expected`:(n>=Y.of?(Y.of===12?"All 12 months":`All ${Y.of} months`):`${n} of ${Y.of} months`)+(d?` · ${d} expected`:"");
  return o("button",{"data-ps-year":Y.y,...(on?{"data-hero":"payslips"}:{}),"aria-expanded":on,onClick,className:"w100 f ia act98 trt",
    style:{gap:14,padding:"14px 16px",borderRadius:22,border:"none",textAlign:"left",...(on?psOnHero():{background:c.sfg,color:c.tx,boxShadow:cardSh()})},children:[
    t(PsRing,{n,of:Y.of,on}),
    o("span",{className:"f1 minw0",style:{display:"block"},children:[t("span",{style:{display:"block",fontSize:fy?17:22,fontWeight:700,fontFamily:"var(--nf)",whiteSpace:"nowrap"},children:Y.y}),t("span",{style:{display:"block",fontSize:12,color:dim,marginTop:1},children:sub})]}),
    Y.list.length>0&&o("span",{style:{textAlign:"right",flexShrink:0},children:[t("span",{style:{display:"block",fontSize:17,fontWeight:700,fontFamily:"var(--nf)"},children:psR(Y.net)}),
      n>0&&g!=null&&Math.abs(g)>=.05?t("span",{"aria-label":`Average month ${up?"up":"down"} ${psPct(Math.abs(g))} on the year before`,style:{display:"block",fontSize:12,fontWeight:600,marginTop:2,color:on&&c.aurora?"#FFFFFF":up?c.mt:c.co},children:(up?"▲ ":"▼ ")+psPct(Math.abs(g))})
        :!n&&t("span",{style:{display:"block",fontSize:12,marginTop:2,color:dim},children:"expected"})]}),
    t("span",{"aria-hidden":true,style:{fontSize:20,lineHeight:1,color:dim,transition:"transform .2s",transform:on?"rotate(90deg)":"none"},children:"›"})]});
}
const psMark=(txt,col,label)=>t("span",{className:"f ia jc","aria-label":label,style:{width:30,height:30,borderRadius:999,flexShrink:0,fontSize:13,fontWeight:700,boxSizing:"border-box",
  ...(col?{background:col+"1C",color:col}:{border:"1.5px dashed "+c.tm,color:c.tm})},children:txt});
// The months of the open year, newest first, empty ones included.
function PsMonths({Y,S,fy,exp,onExp,onOpen,onAdd}){
  const mon=x=>psMon(x,true).split(" ")[0],nm=x=>fy?psMon(x,true):mon(x),line={gap:12,minHeight:54,padding:"6px 0",background:"transparent",border:"none",color:"inherit",textAlign:"left"};
  const rows=[...psListRows(Y.list,exp),...Y.empty.map(ym=>({ym}))].sort((a,b)=>(a.s?a.s.ym:a.ym)<(b.s?b.s.ym:b.ym)?1:-1);
  return t("div",{style:{padding:"6px 16px 8px"},children:rows.map((r,i)=>{
    const g=r.group,s=r.s,top={borderTop:i?`1px solid ${c.br}`:"none"};
    if(!s)return o("button",{key:r.ym,"data-ps-empty":r.ym,"aria-label":"Add "+psMon(r.ym,true),onClick:()=>onAdd(r.ym),className:"w100 f ia act98 trt",style:{...line,...top},children:[psMark("＋",null,"Empty"),
      t("span",{className:"f1",style:{fontSize:15,fontWeight:500,color:c.tm},children:nm(r.ym)}),t("span",{style:{fontSize:15,fontWeight:600,color:c.ac},children:"Add"})]});
    const prev=!g&&S[S.indexOf(s)+1],n=psTotals(s).net,d=prev?n-psTotals(prev).net:0,due=psDue(s);
    return o("button",{key:s.id+(g?"g":""),...(g?{"data-slip-group":g.from+"/"+g.to}:{"data-slip":s.ym}),onClick:()=>g?onExp(g.from):onOpen(s.id),className:"w100 f ia act98 trt",style:{...line,...top},children:[
      s.copy?psMark("=",c.ac,"Copied"):psMark("✓",c.mt,psHasFile(s)?"Slip":"Typed in"),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:g?`${mon(g.from)} to ${mon(g.to)}`:nm(s.ym)}),
        t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:s.copy?(g?g.n+" months · ":"")+psSameTxt(s)+(due?"":" · not checked"):s.chk?psChkTxt(s):`${psHasFile(s)?"Slip":"Typed in"} · basic ${psR(s.f.basic)}`})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:c.tx},children:psR(n)}),
        due?t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:g?"each, expected":"expected"}):Math.abs(d)>=1&&t("div",{style:{fontSize:12,color:d>0?c.mt:c.co,marginTop:1},children:(d>0?"▲ ":"▼ ")+psR(Math.abs(d))})]})]})})});
}
function PsYearTotals({Y,fy}){
  const L=Y.live,sum=f=>psR(L.reduce((a,s)=>a+f(s),0)),nC=L.filter(s=>s.copy).length,n=L.length-nC;if(!L.length)return null;
  return o("div",{style:psCard({marginTop:4}),"data-ps-fy":Y.y,children:[psHead(fy?`Financial year ${Y.y}`:`Totals for ${Y.y}`,t("span",{style:{fontSize:12,color:c.tm},children:`${n} slip${n===1?"":"s"}${nC?` + ${nC} copied`:""}`})),
    psRow("Gross pay",null,sum(s=>psTotals(s).pay),{first:true}),psRow("Pension paid",null,sum(s=>s.f.pension||0)),psRow("Income tax",null,sum(s=>s.f.itax||0)),
    psRow("Professional tax",null,sum(s=>s.f.ptax||0)),psRow("All deductions",null,sum(s=>psTotals(s).ded),{col:c.co}),psRow("Take-home",null,sum(s=>psTotals(s).net),{col:c.mt}),Y.due.length>0&&psTip("Months still to come are counted once they arrive.")]});
}
// An empty month: add its slip, copy the month before it, or type it in.
function PsAddSheet({ym,S,busy,onPick,onCopy,onType,onClose}){
  const from=S.find(s=>s.ym<ym),wide={width:"100%",minHeight:52};
  return t(Sht,{onClose,children:o("div",{"data-ps":"addmonth",className:"fc",style:{display:"flex",flexDirection:"column",gap:10},children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:4},children:"Add "+psMon(ym,true)}),
    psBtn("Pick its slip (image or PDF)",onPick,{main:true,dis:busy,...wide}),
    from&&psBtn(`Same as ${psMon(from.ym,true)} · ${psR(psTotals(psCopy(from,ym)).net)}`,()=>onCopy(psCopy(from,ym)),wide),
    psBtn("Type it in",onType,wide)]})});
}
function PsSlips({P,S,onOpen,onDraft,onRepeat,onCopy,onAuto,onFy}){
  const[want,sWant]=useState(""),[add,sAdd]=useState(""),R=usePsReader(P,onDraft,null,want),busy=R.busy,[ready,sReady]=useState(false),[exp,sExp]=useState([]);
  useEffect(()=>{let on=true;psWarm().then(r=>on&&sReady(r));return()=>{on=false}},[]);
  const fy=!!P.set.fy,Ys=useMemo(()=>psYears(P,fy),[P,fy]),L=S.find(s=>!psDue(s))||S[0],home=L&&psYearOf(L.ym,fy);
  // The year with your newest month starts open. "" = all closed.
  const[pick,sPick]=useState(null),cur=pick===""?"":Ys.some(y=>y.y===pick)?pick:home;
  const flip=()=>{const a=cur&&cur.slice(0,4);if(a&&cur!==home)sPick(fy?a:psFy(a+"-04"));else if(a)sPick(null);onFy(!fy)};
  return o(Fragment,{children:[
    R.input,
    !L&&o("div",{style:psCard({textAlign:"center",padding:"24px 18px"}),children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:"Add your first payslip"}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:6,lineHeight:1.45},children:"Pick a picture or PDF. Every field is read on this phone, and each amount shows how it was worked out."})]}),
    L&&t(PsAsk,{P,onCopy,onDraft,onAuto}),
    o("div",{className:"f",style:{gap:8,marginBottom:8},children:[psBtn(busy||(L?"＋ Add payslip":"＋ Add payslip (image or PDF)"),()=>{sWant("");R.pick()},{main:true,dis:!!busy,flex:"1 1 auto",minHeight:52}),L&&psBtn("= Repeat",onRepeat,{minHeight:52})]}),
    o("div",{className:"f ia jb",style:{marginBottom:12,gap:8,padding:"0 4px"},children:[t("span",{style:{fontSize:12,color:c.tm},children:ready?"✓ Reader saved on this phone · works offline":"Read on this phone, never uploaded"}),
      t("button",{onClick:()=>onDraft(psBlank(P)),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600,padding:"6px 0"},children:"Type it in"})]}),
    R.msg,
    L&&o("div",{className:"f ia jb",style:{margin:"4px 4px 12px"},children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:"All years"}),
      t("button",{onClick:flip,"aria-label":fy?"Financial year, April to March. Tap for calendar year":"Calendar year, January to December. Tap for financial year",className:"act95 trt",
        style:{minHeight:44,padding:"0 16px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:c.sfg,color:c.ac,boxShadow:cardSh()},children:(fy?"Apr to Mar":"Jan to Dec")+" ⇄"})]}),
    ...Ys.map(Y=>{const on=Y.y===cur;return o("div",{key:Y.y,style:{marginBottom:10},children:[t(PsYearHead,{Y,fy,on,onClick:()=>sPick(on?"":Y.y)}),
      on&&t(PsMonths,{Y,S,fy,exp,onExp:m=>sExp(x=>[...x,m]),onOpen,onAdd:sAdd}),on&&t(PsYearTotals,{Y,fy})]})}),
    S.length>0&&t("div",{style:{textAlign:"center",marginTop:16},children:psBtn("Download all slips (CSV)",()=>dlCSV("payslips.csv",psCsv(P)))}),
    add&&t(PsAddSheet,{ym:add,S,busy:!!busy,onClose:()=>sAdd(""),onPick:()=>{sWant(add);sAdd("");R.pick()},onCopy:s=>{sAdd("");onCopy(s)},onType:()=>onDraft(psBlank(P,{ym:add}))})]});
}

// Wording for copied and checked months.
const psSameTxt=(s,long)=>`${s.up?"":"Same as "}${long||s.copy.slice(0,4)!==s.ym.slice(0,4)?psMon(s.copy,long):psMon(s.copy,true).split(" ")[0]}${s.up?s.up===1?" + increment":` + ${s.up} increments`:""}`;
const psChkTxt=s=>{const q=psChecked(s),d=q.to-q.from,w=s.chk.copy?"copy":"typed amounts";return!q.diff.length?`✓ Slip matches the ${w}`:Math.abs(d)<1?`Slip checked · ${q.diff.length} changed`:`Slip checked · ${psR(Math.abs(d))} ${d>0?"more":"less"}`};
// List rows, newest first: months copied ahead with the same pay are one row until it is tapped.
function psListRows(L,open){
  const due=L.filter(psDue),runs=psRuns([...due].reverse()).reverse().flatMap(g=>g.copy&&g.n>1&&!open.includes(g.from)?[{group:g,s:g.list[g.n-1]}]:[...g.list].reverse().map(s=>({s})));
  return[...runs,...L.filter(s=>!psDue(s)).map(s=>({s}))].sort((a,b)=>a.s.ym<b.s.ym?1:-1);
}
// "December: same as November?" for the month that has begun with no entry, and the switch to fill every month by itself.
function PsAsk({P,onCopy,onDraft,onAuto}){
  const A=psAskMonth(P),auto=!!P.set.auto,im=psIncMonth(P),mon=y=>psMon(y,true).split(" ")[0],imN=mon("2026-"+String(im).padStart(2,"0"));if(!A&&!auto)return null;
  const s=A&&psCopy(A.s,A.ym),up=A&&+A.ym.slice(5)===im?psCopy(A.s,A.ym,{incMonth:im}):null,inc=up&&up.f.basic!==A.s.f.basic?up:null,once=A?psOnce(A.s):0;
  return o("div",{"data-ps":"ask",style:psCard({border:"1.5px solid "+(A?c.ac:"transparent")}),children:[
    A&&o(Fragment,{children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:`${mon(A.ym)}: same as ${mon(A.s.ym)}?`}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.45},children:inc?`Your yearly increment is due: basic ${psR(A.s.f.basic)} → ${psR(inc.f.basic)}, take-home about ${psR(psTotals(inc).net)}.`
        :`Net ${psR(psTotals(s).net)}. One tap saves the whole month.${once?` One-time arrears of ${psR(once)} are left out.`:""}`}),
      o("div",{className:"f",style:{gap:8,margin:"12px 0",flexWrap:"wrap"},children:[inc&&psBtn("Add my increment",()=>onCopy(inc),{main:true,flex:"1 1 100%"}),
        psBtn(inc?"No, same":"Yes, same",()=>onCopy(s),{main:!inc,flex:"1 1 auto"}),psBtn("Something changed",()=>onDraft({...(inc||s),id:"",copy:"",up:0,ttl:psMon(A.ym,true)}),{padding:"0 14px",flex:"1 1 auto"})]})]}),
    t(TR,{label:"Do this every month by itself",subtitle:auto?`On. Filled when you open Payslips. In ${imN}, your increment month, it asks first`:"Until you turn it off. A real slip always comes first",active:auto,onToggle:()=>onAuto(!auto)})]});
}
// Copy one month to as many later months as you like.
function PsRepeat({P,from,refresh0,onSave,onClose}){
  const S=psSlips(P),[ym,sYm]=useState(from||(psLive(P)[0]||S[0]).ym),s=S.find(x=>x.ym===ym)||S[0],im=psIncMonth(P);
  const[n,sN]=useState(refresh0?0:6),[chip,sChip]=useState("6"),[inc,sInc]=useState(false),[arr,sArr]=useState(false),[ref,sRef]=useState(!!refresh0);
  const opt={incMonth:inc?im:0,arrears:arr},stale=psStale(P,s),F=psFill(P,s,n,{refresh:ref,...opt}),runs=psRuns(F.add),had=new Set(P.slips.map(x=>x.ym)),nUp=F.add.filter(a=>had.has(a.ym)).length,nNew=F.add.length-nUp;
  // "Till March" and "till the month before the increment", counted from the first empty month.
  const till=mo=>{let m=psYmAdd(s.ym,1);while(had.has(m))m=psYmAdd(m,1);while(+m.slice(5)!==mo)m=psYmAdd(m,1);return[m,psEmptyTill(P,s,m)]};
  const chips=[["3","3",3],["6","6",6],["12","12",12],...[3,im===7?6:12].map(mo=>{const[m,k]=till(mo);return["t"+mo,"Till "+psMon(m,true).split(" ")[0],k]})];
  const set=(v,k="")=>{sN(Math.min(120,Math.max(ref?0:1,v)));sChip(k)},pl=k=>`${k} month${k===1?"":"s"}`,once=psOnce(s),base=psTotals(psCopy({...s,inst:{}},psYmAdd(s.ym,1),opt)).net;
  const nxt=pmCell(s.level,s.f.basic)?pmNext(s.level,s.f.basic):0,big=(l,d,a)=>t("button",{onClick:()=>set(n+d),"aria-label":a,className:"act90 trt",style:{width:54,height:54,borderRadius:999,border:"none",background:c.sf2,color:c.tx,fontSize:22,fontWeight:600},children:l});
  return t(Sht,{onClose,children:o("div",{"data-ps":"repeat",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:14},children:"Same salary for more months"}),
    psSel("Copy from",ym,S.map(x=>[x.ym,`${psMon(x.ym,true)} · ${psR(psTotals(x).net)}${x.copy?" (copied)":""}`]),v=>{sYm(v);sRef(false);if(!n)set(6,"6")}),
    t("div",{style:{fontSize:13,fontWeight:500,color:c.td,margin:"16px 0 8px"},children:"How many empty months to fill?"}),
    o("div",{className:"f ia jc",style:{gap:22,marginBottom:12},children:[big("−",-1,"One month less"),t("div",{"data-ps-n":n,style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:700,color:c.tx,minWidth:62,textAlign:"center"},children:n}),big("+",1,"One month more")]}),
    t("div",{className:"f jc",style:{gap:6,flexWrap:"wrap",marginBottom:14},children:chips.map(([k,l,v])=>t("button",{key:k,onClick:()=>set(v,k),"aria-pressed":chip===k,className:"act95 trt",
      style:{minHeight:38,padding:"0 13px",borderRadius:999,border:"none",fontSize:13,fontWeight:chip===k?700:500,background:chip===k?c.ac:c.sf2,color:chip===k?(c.onAc||"#0a0a0a"):c.td},children:l}))}),
    o("div",{style:{display:"grid",gap:8,marginBottom:12},children:[
      nxt>s.f.basic&&t(TR,{label:"Add my yearly increment",subtitle:`Every ${im===7?"July":"January"} · next basic ${psR(nxt)}${P.set.incMonth?"":". The month is a guess; set it in Future"}`,active:inc,onToggle:()=>sInc(x=>!x)}),
      once>0&&t(TR,{label:"Copy the arrears too",subtitle:`${psR(once)} in ${psMon(s.ym,true)}, usually paid once`,active:arr,onToggle:()=>sArr(x=>!x)}),
      (stale.length>0||ref)&&t(TR,{label:"Update copied months too",subtitle:"Already copied months after this one get this pay",active:ref,onToggle:()=>{sRef(x=>!x);if(ref&&!n)set(6,"6")}})]}),
    o("div",{"data-ps":"runs",style:{background:c.sf2,borderRadius:14,padding:"4px 14px"},children:[
      ...runs.map((g,i)=>psRow(g.n>1?`${psMon(g.from)} to ${psMon(g.to)}`:psMon(g.from,true),`${pl(g.n)} · ${g.up?`basic ${psR(g.basic)}, D.A., H.R.A. and pension worked out`:Math.abs(g.net-base)<1?psSameTxt(g.list[0],true).replace(/^S/,"s"):"an instalment is finished"}`,psR(g.net),{first:!i,key:g.from,col:g.up?c.mt:undefined})),
      psRow(`Total for ${pl(F.add.length)}`,null,psR(runs.reduce((a,g)=>a+g.net*g.n,0)),{first:!runs.length})]}),
    psTip((F.kept.length?`${F.kept.map(m=>psMon(m)).join(", ")} ${F.kept.length===1?"has its own entry and is":"have their own entries and are"} left as is. `:"")+"Months you scanned or typed in are never changed."),
    psBtn(nNew&&nUp?`Fill ${nNew} and update ${nUp}`:nUp?`Update ${pl(nUp)}`:`Fill ${pl(nNew)}`,()=>onSave(F.add),{main:true,dis:!F.add.length,width:"100%",minHeight:52,marginTop:14})]})});
}

// --- check / edit screen ---
function PsCheck({draft,sDraft,P,onSave,onCancel}){
  const D=draft,set=p=>sDraft(x=>({...x,...p})),setF=(k,v)=>sDraft(x=>{const fl={...x.flags};delete fl[k];return{...x,f:{...x.f,[k]:v},flags:fl}});
  const[ask,sAsk]=useState(false),[zero,sZero]=useState(!D.photoUrl&&!D.id&&!D.ttl),[view,sView]=useState(false),[saving,sSaving]=useState(false);
  // Rows keep their place while you type: which fields count as "zero" is fixed when the screen opens.
  const[shown]=useState(()=>PS_FIELDS.filter(([k])=>D.f[k]||(D.flags||{})[k]).map(([k])=>k));
  const kept=usePhotoSrc(useMemo(()=>D.photo?[D.photo]:[],[D.photo])),img=D.photoUrl||(D.photo&&kept(D.photo));
  const C2=psCheck(D),dup=P.slips.find(s=>s.ym===D.ym&&s.id!==D.id),cell=pmCell(D.level,D.f.basic);
  // An uploaded slip is checked against the copied or typed figures it replaces. A month with its own slip is replaced only after asking.
  const cmp=D.photoUrl&&dup&&!psHasFile(dup)?psCompare(dup,D):null,save=async()=>{sAsk(false);sSaving(true);await onSave()},trySave=()=>dup&&psHasFile(dup)?sAsk(true):save();
  const badMon=D.forYm&&D.ym!==D.forYm;
  const chip=(ok,good,bad)=>ok==null?null:t("div",{style:{fontSize:13,fontWeight:600,color:ok?c.mt:c.co,padding:"3px 0",lineHeight:1.4},children:(ok?"✓ ":"✕ ")+(ok?good:bad)});
  const field=([k,l,kd],i)=>{const fl=(D.flags||{})[k];return o("div",{key:k,"data-psf":k,className:"f ia jb",style:{gap:10,padding:"7px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
    o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,color:c.tx},children:l}),
      fl&&t("div",{style:{fontSize:12,color:c.gd,marginTop:2},children:fl==="fixed"?"Unclear print. Worked out from the slip's total":"Couldn't read this one. Please check"})]}),
    psNumIn(D.f[k]||0,v=>setF(k,v),l)]})};
  const list=(title,kd,on)=>{const r=PS_FIELDS.filter(([k,,x])=>(kd==="d"?x==="d":x!=="d")&&shown.includes(k)===on);return r.length>0&&o("div",{style:psCard(),children:[psHead(title),...r.map(field)]})};
  const ex=D.extra||[],setEx=(i,p)=>set({extra:ex.map((x,n)=>n===i?{...x,...p}:x)}),nZero=PS_FIELDS.length-shown.length;
  return o(Fragment,{children:[
    img&&o("button",{onClick:()=>sView(true),className:"w100 act98 trt",style:psCard({padding:10,border:"none",display:"block",color:"inherit"}),children:[
      t("img",{src:img,alt:"Payslip",style:{width:"100%",height:150,objectFit:"cover",objectPosition:"50% 35%",borderRadius:12,display:"block"}}),t("div",{style:{fontSize:12,color:c.tm,marginTop:6},children:"Tap to zoom"})]}),
    o("div",{style:psCard(),"data-ps-check":[C2.okPay,C2.okDed,C2.okNet].join(),children:[
      chip(C2.okPay,`Earnings add up to ${psR(C2.pay)}`,`Earnings add up to ${psR(C2.pay)}, but the slip says ${psR(D.tot&&D.tot.pay)}`),
      chip(C2.okDed,`Deductions add up to ${psR(C2.ded)}`,`Deductions add up to ${psR(C2.ded)}, but the slip says ${psR(D.tot&&D.tot.ded)}`),
      chip(C2.okNet,`Net salary matches: ${psR(C2.net)}`,`Net comes to ${psR(C2.net)}, but the slip says ${psR(D.tot&&D.tot.net)}`),
      [C2.okPay,C2.okDed,C2.okNet].every(x=>x==null)&&t("div",{style:{fontSize:15,color:c.tx},children:`Net salary ${psR(C2.net)}`})]}),
    badMon&&o("div",{role:"alert","data-ps":"badmonth",style:psCard({background:c.co+"14",boxShadow:"none"}),children:[t("div",{style:{fontSize:13,color:c.co,lineHeight:1.45},children:`This slip says ${psMon(D.ym,true)}, but you are checking ${psMon(D.forYm,true)}.`}),
      o("div",{className:"f",style:{gap:8,marginTop:10,flexWrap:"wrap"},children:[psBtn("Go back",onCancel,{main:true}),psBtn(`It is ${psMon(D.forYm,true)}`,()=>set({ym:D.forYm}))]})]}),
    cmp&&!badMon&&o("div",{"data-ps":"compare",style:psCard({border:"1.5px solid "+(cmp.diff.length?c.gd:c.mt)}),children:[t(PsCompare,{cmp,copy:dup.copy,ym:D.ym}),
      [C2.okPay,C2.okDed,C2.okNet].includes(false)&&psTip("The slip's own totals don't add up yet. Correct the amounts below first, then look here again."),
      o("div",{className:"f",style:{gap:8,marginTop:12,flexWrap:"wrap"},children:[psBtn(saving?"Saving…":"Save this slip",trySave,{main:true,dis:saving,flex:"1 1 auto"}),psBtn(dup.copy?"Keep the copy":"Keep what I typed",onCancel,{flex:"1 1 auto"})]})]}),
    o("div",{style:psCard(),children:[o("div",{className:"f",style:{gap:10},children:[psMonthIn("Month",D.ym,v=>v&&set({ym:v})),psSel("Pay level",D.level||"",[["","Choose"],...PM_LEVELS.map(l=>[l,"Level "+l])],v=>set({level:v}))]}),
      t("div",{"data-ps-cell":cell,style:{fontSize:13,color:cell||!D.f.basic?c.td:c.gd,marginTop:10,lineHeight:1.4},children:cell?`Basic ${psR(D.f.basic)} is Level ${D.level}, cell ${cell} of the 7th CPC matrix`
        :!D.f.basic?"Enter basic pay to find its cell":!D.level?"Choose your level to find the matrix cell":`${psR(D.f.basic)} is not a cell of Level ${D.level}. Check the level and basic pay.`}),
      dup&&t("div",{style:{fontSize:13,color:dup.copy?c.td:c.gd,marginTop:6},children:dup.copy?`Takes the place of the copied ${psMon(D.ym,true)}.`:`You already have ${psMon(D.ym,true)}. Saving replaces it.`})]}),
    list("Earnings · tap an amount to correct it","e",true),list("Deductions","d",true),
    t("button",{onClick:()=>sZero(z=>!z),"aria-expanded":zero,className:"w100 act98 trt",style:psCard({border:"none",color:c.td,fontSize:13,textAlign:"center"}),children:`${nZero} fields at zero ${zero?"▴":"▾"}`}),
    zero&&list("Earnings at zero","e",false),zero&&list("Deductions at zero","d",false),
    o("div",{style:psCard(),children:[psHead("Not in the list?"),...ex.map((x,i)=>o("div",{key:x.id,className:"f ia",style:{gap:8,padding:"6px 0"},children:[
      t("input",{"aria-label":"Field name",value:x.label,placeholder:"Name",onChange:e=>setEx(i,{label:e.target.value}),style:{...psSelSt(),flex:1,minWidth:0}}),
      t("button",{onClick:()=>setEx(i,{kind:x.kind==="d"?"e":"d"}),"aria-label":"Earning or deduction",className:"act95 trt",style:{border:"none",borderRadius:10,background:c.sf2,color:x.kind==="d"?c.co:c.mt,width:40,height:40,fontSize:17,fontWeight:700,flexShrink:0},children:x.kind==="d"?"−":"+"}),
      psNumIn(x.amount,v=>setEx(i,{amount:v}),"Amount for "+(x.label||"field "+(i+1)),92),
      t("button",{onClick:()=>set({extra:ex.filter((_,n)=>n!==i)}),"aria-label":"Remove field",className:"act95 trt",style:{border:"none",background:"transparent",color:c.tm,padding:4},children:t(X,{size:16})})]})),
      psBtn("＋ Add a field",()=>set({extra:[...ex,{id:"x"+uid(),label:"",amount:0,kind:"d"}]}),{width:"100%",marginTop:6})]}),
    t("div",{style:psCard(),children:psArea("Note",D.note,v=>set({note:v}),"Anything to remember about this month")}),
    psBtn(saving?"Saving…":"Save payslip",trySave,{main:true,dis:saving||!D.ym||!(D.f.basic||C2.pay),width:"100%",minHeight:52}),
    ask&&t(CSht,{title:`Replace ${psMon(D.ym,true)}?`,subtitle:"This month already has its own slip. Saving puts this one in its place.",confirmLabel:"Replace",onConfirm:save,onClose:()=>sAsk(false)}),
    view&&t(PsImage,{src:img,onClose:()=>sView(false)})]});
}
// Copied (or typed) figures against the real slip.
function PsCompare({cmp,copy,ym}){
  const n=cmp.diff.length,d=cmp.to-cmp.from,what=copy?`the copied ${psMon(ym,true).split(" ")[0]}`:"what you typed";
  return o(Fragment,{children:[t("div",{style:{fontSize:17,fontWeight:600,color:n?c.tx:c.mt},children:n?`${n} difference${n===1?"":"s"} from ${what}`:`✓ Matches ${what}`}),
    t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.45},children:!n?`Every amount is the same. Net ${psR(cmp.to)}.`:Math.abs(d)<1?`Take-home is still ${psR(cmp.to)}.`:`Take-home is ${psR(Math.abs(d))} ${d>0?"more":"less"}: ${psR(cmp.from)} → ${psR(cmp.to)}.`}),
    n>0&&t("div",{style:{marginTop:6},children:cmp.diff.map((x,i)=>{const up=x.to>x.from;return psRow(x.l,`${copy?"Copied":"Typed"} ${psR(x.from)} → slip ${psR(x.to)}`,(up?"+":"−")+psR(Math.abs(x.to-x.from)),{first:!i,key:x.k,col:up===(x.kind==="e")?c.mt:c.co})})})]});
}
function PsImage({src,onClose}){
  const[big,sBig]=useState(false);
  return t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{overflow:"auto",WebkitOverflowScrolling:"touch",maxHeight:"70vh",borderRadius:12,background:"#fff"},children:
    t("img",{src,alt:"Payslip, full size",onClick:()=>sBig(b=>!b),style:{width:big?"280%":"100%",maxWidth:"none",display:"block"}})}),
    psTip(big?"Drag to move around. Tap to shrink.":"Tap the slip to zoom in.")]})});
}

// --- one slip (layout like the paper) ---
function PsSlip({s,P,S,data,persist,onEdit,onDelete,onDropCopies,onRepeat,onDraft,onNote}){
  const T=psTotals(s),[zero,sZero]=useState(false),[steps,sSteps]=useState(false),[view,sView]=useState(false),[ask,sAsk]=useState(null),[note,sNote]=useState(s.note||""),[done,sDone]=useState(false);
  const src=usePhotoSrc(useMemo(()=>[s.photo].filter(Boolean),[s.photo])),img=s.photo&&src(s.photo),prev=S[S.indexOf(s)+1],diff=prev?psDiff(prev,s):[];
  const rows=(kd,z)=>PS_FIELDS.filter(([k,,x])=>x===kd&&(z?!s.f[k]:!!s.f[k])),ex=(s.extra||[]).filter(x=>+x.amount);
  const box=(title,kd,total)=>o("div",{style:psCard(),"data-ps-box":kd,children:[psHead(title,t("span",{style:{fontFamily:"var(--nf)",fontSize:13,fontWeight:600,color:c.td},children:psR(total)})),
    ...rows(kd).map(([k,l],i)=>psRow(l,psWhy(s,k).txt+(s.inst&&s.inst[k]?` · instalment ${s.inst[k]}`:""),(kd==="d"?"−":"")+psR(s.f[k]),{first:!i,key:k,col:kd==="d"?c.co:undefined})),
    ...ex.filter(x=>x.kind===kd).map(x=>psRow(x.label||"Other","Added by you",(kd==="d"?"−":"")+psR(x.amount),{key:x.id,col:kd==="d"?c.co:undefined}))]});
  const IT=data.incomeTracker||{},copy=()=>{persist({incomeTracker:psToTracker(IT,s)});sAsk(null);sDone(true)};
  const R=usePsReader(P,onDraft,s.ym),stale=s.copy?[]:psStale(P,s),nCopies=P.slips.filter(x=>x.copy).length,off=P.set.auto?" Filling every month by itself is turned off.":"";
  const zs=[...rows("e",true),...rows("d",true),...PS_FIELDS.filter(([,,x])=>x==="i")];
  return o(Fragment,{children:[
    psHero("Net salary",psR(T.net),`Gross ${psR(T.pay)} − deductions ${psR(T.ded)}`),
    o("div",{className:"f",style:{gap:8,marginBottom:12},children:[psBtn("How it's worked out",()=>sSteps(true),{main:true,flex:"1 1 auto",padding:"0 12px"}),img&&psBtn("Image",()=>sView(true)),!s.copy&&psBtn("Edit",onEdit)]}),
    s.copy&&o("div",{"data-ps":"copied",style:psCard({border:"1.5px dashed "+c.ac}),children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"= "+psSameTxt(s,true)}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.45},children:"Not checked yet. Pick the real slip to see if anything differs, or change an amount yourself. Other months stay as they are."}),
      o("div",{className:"f",style:{gap:8,marginTop:12},children:[psBtn(R.busy||"Check with real slip",R.pick,{main:true,dis:!!R.busy,flex:"1 1 auto",padding:"0 12px"}),psBtn("Change amounts",()=>onDraft({...s,ttl:psMon(s.ym,true)}),{padding:"0 14px"})]})]}),
    s.copy&&R.input,s.copy&&R.msg,
    stale.length>0&&o("div",{"data-ps":"stale",style:psCard({border:"1.5px solid "+c.ac}),children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:`${stale.length} later month${stale.length===1?"":"s"} copied from older pay`}),
      t("div",{style:{marginTop:12},children:psBtn("Update to match this slip",()=>onRepeat(true),{main:true,width:"100%"})})]}),
    box("Earnings","e",T.pay),box("Deductions","d",T.ded),
    t("button",{onClick:()=>sZero(z=>!z),"aria-expanded":zero,className:"w100 act98 trt",style:psCard({border:"none",color:c.td,fontSize:13,textAlign:"center"}),children:`${zs.length} other fields on the slip ${zero?"▴":"▾"}`}),
    zero&&t("div",{style:psCard(),children:zs.map(([k,l,kd],i)=>psRow(l,kd==="i"?(s.f[k]?"Already inside basic pay":null):null,psR(s.f[k]||0),{first:!i,key:k,col:c.td}))}),
    s.chk&&o("div",{"data-ps":"checked",style:psCard(),children:t(PsCompare,{cmp:psChecked(s),copy:s.chk.copy,ym:s.ym})}),
    prev&&o("div",{style:psCard(),"data-ps-diff":diff.length,children:[psHead("Changed since "+psMon(prev.ym,true)),diff.length?diff.map((x,i)=>{const up=x.to>x.from,good=up===(x.kind==="e");
      return psRow(x.l,`${psR(x.from)} → ${psR(x.to)}`,(up?"+":"−")+psR(Math.abs(x.to-x.from)),{first:!i,key:x.k,col:good?c.mt:c.co})}):t("div",{style:{fontSize:13,color:c.td},children:"Nothing changed."})]}),
    o("div",{style:psCard(),children:[psHead("Slip details"),psRow("Pay level",s.cell?`Cell ${s.cell} in the 7th CPC matrix`:null,s.level?"Level "+s.level:"Not set",{first:true}),
      s.payBand&&psRow("Old pay band",null,s.payBand),(s.gradePay||PM_GP[s.level])&&psRow("Old grade pay",s.gradePay?null:"For this level",psR(s.gradePay||PM_GP[s.level])),
      s.bill&&psRow("Bill no.",null,s.bill),s.org&&psRow("Office",s.org,""),s.file&&psRow("Original PDF","Tap to open","›",{onClick:()=>idbOpenFile(s.file.id)})]}),
    o("div",{style:psCard(),children:[psArea("Note",note,sNote,"Anything to remember about this month"),note!==(s.note||"")&&psBtn("Save note",()=>onNote(note),{main:true,marginTop:8,width:"100%"})]}),
    t("div",{style:{marginBottom:8},children:psBtn("= Repeat for more months",()=>onRepeat(false),{width:"100%"})}),
    o("div",{className:"f",style:{gap:8,flexWrap:"wrap"},children:[psBtn(done?"✓ Copied":"Copy to Salary tracker",()=>IT.cells&&IT.cells[s.ym]?sAsk("copy"):copy(),{flex:"1 1 auto",padding:"0 12px",dis:done}),psBtn(s.copy?"Remove":"Delete",()=>sAsk("del"),{danger:true}),s.copy&&nCopies>1&&psBtn(`Remove all ${nCopies} copied months`,()=>sAsk("all"),{danger:true,flex:"1 1 100%"})]}),
    steps&&t(PsSteps,{s,onClose:()=>sSteps(false)}),view&&t(PsImage,{src:img,onClose:()=>sView(false)}),
    ask==="del"&&t(CSht,{title:(s.copy?"Remove ":"Delete ")+psMon(s.ym,true)+"?",subtitle:(s.copy?"Only this copied month is removed.":"The slip and its image are removed from this phone.")+off,confirmLabel:s.copy?"Remove":"Delete",onConfirm:onDelete,onClose:()=>sAsk(null)}),
    ask==="all"&&t(CSht,{title:`Remove ${nCopies} copied months?`,subtitle:"Months you scanned or typed in stay."+off,confirmLabel:"Remove",onConfirm:onDropCopies,onClose:()=>sAsk(null)}),
    ask==="copy"&&t(CSht,{title:"Replace "+psMon(s.ym,true)+"?",subtitle:"The Salary tracker already has values for this month. They will be replaced with this slip.",confirmLabel:"Replace",danger:false,onConfirm:copy,onClose:()=>sAsk(null)})]});
}
// The whole sum with a running total, basic to net.
function PsSteps({s,onClose}){
  let run=0;const T=psTotals(s),ex=(s.extra||[]).filter(x=>+x.amount);
  const line=(k,l,v,kd,calc,i)=>{run+=kd==="d"?-v:v;const col=kd==="d"?c.co:c.tx;return o("div",{key:k,className:"f",style:{gap:10,padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
    t("span",{className:"f ia jc",style:{width:26,height:26,borderRadius:8,background:c.sf2,color:col,fontWeight:700,fontSize:15,flexShrink:0},children:kd==="d"?"−":i?"+":"="}),
    o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2,lineHeight:1.35},children:calc})]}),
    o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:col},children:psR(v)}),t("div",{style:{fontFamily:"var(--nf)",fontSize:12,color:c.tm,marginTop:2},children:(kd==="d"?"left ":"total ")+psR(run)})]})]})};
  const part=kd=>[...PS_FIELDS.filter(([k,,x])=>x===kd&&s.f[k]).map(([k,l])=>[k,l,s.f[k],kd,psWhy(s,k).calc]),...ex.filter(x=>x.kind===kd).map(x=>[x.id,x.label||"Other",+x.amount,kd,"Added by you"])];
  const E=part("e").map((a,i)=>line(...a,i)),D=part("d").map((a,i)=>line(...a,i));
  return t(Sht,{onClose,children:o("div",{"data-ps":"steps",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:10},children:"How it's worked out"}),
    psHead("Building up to gross"),...E,t("div",{style:{height:14}}),psHead("Taking off deductions"),...D,
    o("div",{className:"f ia jb",style:{marginTop:12,padding:"12px 14px",borderRadius:12,background:c.sf2},children:[t("span",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Net salary"}),
      t("span",{style:{fontFamily:"var(--nf)",fontSize:17,fontWeight:700,color:c.mt},children:psR(T.net)})]}),
    psTip("The slip prints only amounts. The percentages are worked out from them.")]})});
}

// --- Pay log tab: increments, promotions and revisions, with a written note for each ---
function PsLogTab({P,save}){
  const N=psNow(P),E=psTimeline(P),[ed,sEd]=useState(null),[da,sDa]=useState(null),b=psBase(P),daNow=pmDaAt(psYm(Date.now()),P.set.da);
  const first=[...E].reverse().find(e=>e.basic&&e.type!=="da"),oldest=psSlips(P).slice(-1)[0],start=first&&first.prevBasic?first.prevBasic:first?first.basic:oldest?oldest.f.basic:0;
  const add=()=>{const ym=psYm(Date.now());sEd({ym,type:"inc",...psGuessEntry(P,"inc",ym)})};
  const store=e=>{const{auto,ann,hraFrom,hraTo,...x}=e,isNew=auto||!e.id;save({log:isNew?[...P.log,{...x,id:"pl_"+uid(),createdAt:Date.now()}]:P.log.map(y=>y.id===e.id?x:y)});sEd(null)};
  return o(Fragment,{children:[
    psHero("Basic pay now",N?psR(N.basic):"—",N&&N.cell?`Level ${N.level}, cell ${N.cell} · D.A. ${psPct(daNow)} · H.R.A. ${psPct(pmHraAt(daNow,psCity(P)))}`:"Add a payslip or an entry to start",
      start>0&&N&&N.basic>start&&t("div",{style:{fontSize:13,marginTop:6,fontWeight:600},children:`Up ${psR(N.basic-start)} (${psPct((N.basic-start)/start*100)}) since ${psR(start)}`})),
    t("div",{style:{marginBottom:12},children:psBtn("＋ Add increment, promotion or revision",add,{main:true,width:"100%",minHeight:52})}),
    E.length===0&&o("div",{style:psCard(),children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"No changes logged yet"}),
      psTip("When you add a slip where basic pay, level or D.A. differs from the slip before, it is logged here for you. Add earlier events yourself, like joining or past increments."),
      N&&N.cell>1&&psTip(`Your basic is cell ${N.cell}, so it is ${N.cell-1} step${N.cell===2?"":"s"} above the start of Level ${N.level} (${psR(pmPay(N.level,1))}).`)]}),
    ...[...new Set(E.map(e=>e.ym.slice(0,4)))].map(y=>o("div",{key:y,"data-ps-logyear":y,children:[t("div",{style:{fontSize:17,fontWeight:600,color:c.tx,margin:"4px 4px 8px",fontFamily:"var(--nf)"},children:y}),
      t("div",{style:psCard({padding:"4px 14px"}),children:E.filter(e=>e.ym.startsWith(y)).map((e,i,A)=>t(PsLogRow,{key:e.id,e,first:!i,last:i===A.length-1,onClick:()=>e.type==="da"&&e.daTo!=null?sDa(e):sEd({...e})}))})]})),
    b&&t(PsDaTable,{P,save,base:b}),
    da&&t(PsDaSheet,{e:da,P,onClose:()=>sDa(null),onEdit:()=>{sDa(null);sEd({...da})}}),
    ed&&t(PsLogSheet,{e:ed,P,onSave:store,onClose:()=>sEd(null),onDelete:ed.id&&!ed.auto?()=>{save({log:P.log.filter(x=>x.id!==ed.id)});sEd(null)}:null})]});
}
// One line of the timeline.
function PsLogRow({e,first,last,onClick}){
  const da=e.type==="da",d=da?e.daTo-e.daFrom:e.prevBasic?e.basic-e.prevBasic:0,gain=da?Math.round((e.basic||0)*d/100):0,sg=d>0?"+":"−",col=da?c.ac:c.mt;
  const pill=(txt,strong)=>t("span",{style:{padding:"4px 10px",borderRadius:999,fontSize:12,fontWeight:600,background:strong?c.ac+"1A":c.sf2,color:strong?c.ac:c.td,whiteSpace:"nowrap"},children:txt});
  const title=da?`D.A. ${psPct(e.daFrom||0)} → ${psPct(e.daTo||0)}`:(PS_LOG[e.type]||PS_LOG.other)[0]+(/^(promo|macp)$/.test(e.type)&&e.level?" to Level "+e.level:"");
  const sub=da?"Counts from 1 "+psMon(e.ym):(e.basic?(e.prevBasic?`Basic ${psR(e.prevBasic)} → ${psR(e.basic)} · `:`Basic ${psR(e.basic)} · `):"")+psMon(e.ym,true)+(e.est?" · added while copying":"")+(e.order?" · order "+e.order:"");
  return o("button",{"data-pslog":e.type,onClick,className:"w100 f act98 trt",style:{gap:12,padding:0,background:"transparent",border:"none",textAlign:"left",color:"inherit",alignItems:"stretch"},children:[
    o("span",{"aria-hidden":true,style:{width:14,flexShrink:0,position:"relative"},children:[!(first&&last)&&t("span",{style:{position:"absolute",left:6,width:2,background:c.br,top:first?22:0,...(last?{height:22}:{bottom:0})}}),
      t("span",{style:{position:"absolute",left:1,top:17,width:12,height:12,borderRadius:999,background:col,boxShadow:"0 0 0 3px "+c.sf}})]}),
    o("span",{className:"f1 minw0",style:{display:"block",padding:"12px 0",borderTop:first?"none":`1px solid ${c.brs}`},children:[
      o("span",{className:"f jb",style:{gap:10},children:[t("span",{style:{fontSize:15,fontWeight:600,color:c.tx},children:title}),
        d!==0&&t("span",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:700,color:d>0?c.mt:c.co,flexShrink:0},children:sg+(da&&!gain?psPct(Math.abs(d)):psR(Math.abs(da?gain:d)))})]}),
      t("span",{style:{display:"block",fontSize:12,color:c.tm,marginTop:3,lineHeight:1.4},children:sub}),
      da&&(e.ann||e.hraTo!==e.hraFrom)&&o("span",{className:"f fw",style:{gap:6,marginTop:7},children:[e.ann&&pill("📣 Announced "+psDay(e.ann),true),e.hraTo!==e.hraFrom&&pill(`🏠 H.R.A. ${psPct(e.hraFrom)} → ${psPct(e.hraTo)}`)]}),
      e.note&&t("span",{style:{display:"block",fontSize:13,color:c.tx,lineHeight:1.5,marginTop:8,padding:"8px 10px",background:c.sf2,borderRadius:10,whiteSpace:"pre-wrap"},children:e.note})]})]});
}
// A D.A. rise: when it was announced, when it counts from, and what it adds to your pay.
function PsDaSheet({e,P,onEdit,onClose}){
  const g=psDaGain(P,e),d=e.daTo-e.daFrom,h=e.hraTo-e.hraFrom,sg=v=>(v<0?"−":"+"),mon=m=>psMon(m,true).split(" ")[0],n=g.due.length;
  const box=(l,v,s)=>o("div",{className:"f1 minw0",style:{background:s?c.ac+"14":c.sf2,borderRadius:12,padding:"12px 14px"},children:[t("div",{style:{fontSize:12,color:c.tm},children:l}),t("div",{style:{fontSize:17,fontWeight:600,marginTop:3,color:s?c.ac:c.tx,fontFamily:"var(--nf)"},children:v})]});
  return t(Sht,{onClose,children:o("div",{"data-ps":"dasheet",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:14},children:`D.A. ${d<0?"cut":"raised"} to ${psPct(e.daTo)}`}),
    o("div",{className:"f",style:{gap:10,marginBottom:10},children:[box("Announced",e.ann?psDay(e.ann):"Not known",!!e.ann),box("Counts from","1 "+psMon(e.ym))]}),
    psRow("D.A.",`${psPct(e.daFrom)} → ${psPct(e.daTo)}`,sg(d)+psPct(Math.abs(d)),{first:true}),
    psRow(`H.R.A. (${psCity(P)} city)`,h?`${psPct(e.hraFrom)} → ${psPct(e.hraTo)}`:`Stays at ${psPct(e.hraTo)}`,h?sg(h)+psPct(Math.abs(h)):"No change"),
    e.basic?psRow("On your basic",`${psPct(Math.abs(d))} of ${psR(e.basic)}`,`${sg(d)}${psR(Math.abs(g.da))} a month`):psTip("Add this month's slip to see what it adds to your pay."),
    e.basic>0&&h!==0&&psRow("H.R.A. on your basic",`${psPct(Math.abs(h))} of ${psR(e.basic)}`,`${sg(h)}${psR(Math.abs(g.hra))} a month`),
    g.owed>0&&psRow(`Due for ${n>1?mon(g.due[0].ym)+" to ":""}${mon(g.due[n-1].ym)}`,`${n} month${n===1?"":"s"} before the announcement`,psR(g.owed)),
    e.basic>0&&psTip("On basic pay only, before deductions."+(g.owed>0?" Look for “D.A. arrears” on your slips to see when it was paid.":"")),
    e.note&&t("div",{style:{fontSize:13,color:c.tx,lineHeight:1.5,marginTop:10,padding:"10px 12px",background:c.sf2,borderRadius:12,whiteSpace:"pre-wrap"},children:e.note}),
    t("div",{style:{marginTop:14},children:psBtn(e.auto?"Add a note or correct it":"Edit this entry",onEdit,{width:"100%"})})]})});
}
// D.A. rates used for notes and sums. New rates are added here as they are announced.
function PsDaTable({P,save,base}){
  const[all,sAll]=useState(false),[add,sAdd]=useState(null),L=pmDaList(P.set.da).reverse(),mine=P.set.da||{},dates=P.set.daAnn||{},news=pmDaNews(mine,dates),city=psCity(P);
  const put=(da,ann)=>{const A={...dates};if(ann)A[add.ym]=ann;else delete A[add.ym];save({set:{...P.set,da,daAnn:A}});sAdd(null)};
  const sub=(ym,v,before)=>{const N=news.filter(n=>n.ym===ym),n=N[N.length-1],x=[];if(!n||!before)return"";x.push(N.length>1?N.map(q=>psPct(q.to)).join(", then "):(v<before[1]?"−":"+")+psPct(Math.abs(v-before[1])));x.push("H.R.A. "+psPct(pmHraAt(v,city)));if(n.ann)x.push("announced "+psDay(n.ann));if(mine[ym]!=null)x.push("yours");return x.join(" · ")};
  return o("div",{style:psCard(),children:[psHead("D.A. and H.R.A. rates",t("button",{onClick:()=>sAdd({ym:psYmAdd(L[0][0],6),v:L[0][1],ann:""}),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600},children:"＋ Add or correct"})),
    ...(all?L:L.slice(0,4)).map(([ym,v],i,a)=>{const before=L[i+1];return psRow(psMon(ym),sub(ym,v,before),psPct(v),{first:!i,key:ym,onClick:()=>sAdd({ym,v,ann:(news.filter(n=>n.ym===ym).pop()||{}).ann||"",own:mine[ym]!=null})})}),
    t("button",{onClick:()=>sAll(x=>!x),className:"w100 act98 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600,paddingTop:10},children:all?"Show fewer":"Show all since 2016"}),
    add&&t(Sht,{onClose:()=>sAdd(null),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:12},children:"D.A. rate"}),
      o("div",{className:"f iend",style:{gap:10},children:[psMonthIn("From",add.ym,v=>v&&sAdd(x=>({...x,ym:v}))),o("div",{children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:"D.A. %"}),psNumIn(add.v,v=>sAdd(x=>({...x,v})),"D.A. percent",90)]})]}),
      o("label",{style:{display:"block",marginTop:12},children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:"Announced on (optional)"}),
        t("input",{type:"date","aria-label":"Announced on",value:add.ann||"",onChange:e=>{const v=e.target.value;sAdd(x=>({...x,ann:v}))},style:psSelSt()})]}),
      t("div",{style:{marginTop:16},children:psBtn("Save rate",()=>put({...mine,[add.ym]:add.v},add.ann),{main:true,width:"100%"})}),
      add.own&&t("div",{style:{marginTop:8},children:psBtn("Remove my rate",()=>{const m={...mine};delete m[add.ym];put(m,"")},{danger:true,width:"100%"})})]})})]});
}
function PsLogSheet({e,P,onSave,onDelete,onClose}){
  const[x,sX]=useState(e),[own,sOwn]=useState(!!e.id),da=x.type==="da";
  const set=p=>sX(y=>({...y,...p})),pay=p=>{sOwn(true);set(p)};
  // Until you change the pay yourself, it follows the type and month you pick.
  const pick=p=>sX(y=>{const n={...y,...p};return own&&(n.type!=="da"||n.daTo!=null)?n:{...n,...psGuessEntry(P,n.type,n.ym,e.id)}});
  const cells=PAY_MATRIX[x.level]||[],opts=l=>(PAY_MATRIX[l]||[]).map((v,i)=>[String(v),`Cell ${i+1} · ${psR(v)}`]);
  const full=da||x.type==="join"?{...x,prevBasic:0}:x;
  const pickLevel=l=>{const L=PAY_MATRIX[l],b=x.prevBasic&&l!==x.prevLevel&&pmCell(x.prevLevel,x.prevBasic)?pmPromote(x.prevLevel,x.prevBasic,l).pay:L.includes(x.basic)?x.basic:L[0];pay({level:l,basic:b})};
  const lv=PM_LEVELS.map(l=>[l,"Level "+l]),inList=v=>cells.includes(v);
  return t(Sht,{onClose,children:o("div",{"data-ps":"logsheet",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginBottom:12},children:x.id?"Pay log entry":"Add to pay log"}),
    t("div",{className:"f fw",style:{gap:6,marginBottom:14},children:Object.entries(PS_LOG).map(([k,[l,ic]])=>t("button",{key:k,onClick:()=>pick({type:k}),"aria-pressed":x.type===k,className:"act95 trt",
      style:{padding:"8px 12px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:x.type===k?c.ac:c.sf2,color:x.type===k?(c.onAc||"#0a0a0a"):c.td},children:ic+" "+l}))}),
    o("div",{className:"f",style:{gap:10,marginBottom:12},children:[psMonthIn("From month",x.ym,v=>v&&pick({ym:v})),!da&&psSel("Level",x.level||"",lv,pickLevel)]}),
    da?o("div",{className:"f",style:{gap:16,marginBottom:12},children:[["daFrom","Old D.A. %"],["daTo","New D.A. %"]].map(([k,l])=>o("div",{key:k,children:[t("div",{style:{fontSize:13,fontWeight:500,color:c.td,marginBottom:6},children:l}),psNumIn(x[k],v=>pay({[k]:v}),l)]}))})
      :o("div",{style:{marginBottom:12},children:[t("div",{className:"f",style:{gap:10},children:psSel("New basic pay",inList(x.basic)?String(x.basic):"",[...(inList(x.basic)?[]:[["","Choose a cell"]]),...opts(x.level)],v=>pay({basic:+v}))}),
        x.type!=="join"&&o("div",{className:"f",style:{gap:10,marginTop:12},children:[psSel("Old level",full.prevLevel||"",[["","Choose"],...lv],v=>pay({prevLevel:v,prevBasic:PAY_MATRIX[v]?PAY_MATRIX[v][0]:0})),
          psSel("Old basic pay",full.prevBasic?String(full.prevBasic):"",[["","Not known"],...opts(full.prevLevel)],v=>pay({prevBasic:+v}))]})]}),
    t("div",{style:{marginBottom:12},children:t(FI,{label:"Order number (optional)",value:x.order,onChange:v=>set({order:v})})}),
    psArea("Your note",x.note,v=>set({note:v}),"Why it changed, arrears due, anything to follow up"),
    t("div",{"data-ps":"preview",style:{fontSize:13,color:c.td,lineHeight:1.5,margin:"12px 0",padding:12,background:c.sf2,borderRadius:12},children:psEventNote(full,P)||"Pick the new basic pay to see what it does to your salary."}),
    psBtn("Save",()=>onSave(full),{main:true,width:"100%",minHeight:52,dis:da?x.daTo==null:!inList(x.basic)}),
    onDelete&&t("div",{style:{marginTop:8},children:psBtn("Delete entry",onDelete,{danger:true,width:"100%"})})]})});
}

// --- Matrix tab ---
function PsMatrix({P}){
  const N=psNow(P),b=psBase(P),da=b?b.da:pmDaAt(psYm(Date.now()),P.set.da),hra=b&&b.hra?b.hra:pmHraAt(da,P.set.city),[lvl,sLvl]=useState(N&&N.level||"6"),[all,sAll]=useState(false),bar=useRef(null),mine=useRef(null);
  const inc=(P.set.incMonth||psGuessInc(P)||7),next=psNextInc(inc),here=N&&N.level===lvl?N.cell:0,L=PAY_MATRIX[lvl];
  React.useLayoutEffect(()=>{const el=bar.current&&bar.current.querySelector('[aria-pressed="true"]');if(el)bar.current.scrollLeft=el.offsetLeft-120},[lvl,all]);
  React.useLayoutEffect(()=>{const el=mine.current;if(all&&el){const p=el.closest("[data-pm]");p.scrollLeft=el.offsetLeft-150;p.scrollTop=el.offsetTop-120}},[all]);
  const cellS={padding:"8px 8px",fontFamily:"var(--nf)",fontSize:12,textAlign:"right",whiteSpace:"nowrap"},on={background:c.ac,color:c.onAc||"#0a0a0a",fontWeight:700};
  return o(Fragment,{children:[
    psHero("Your place in the 7th CPC matrix",N&&N.cell?`Level ${N.level}, cell ${N.cell}`:"Not set yet",N&&N.cell?`Basic ${psR(N.basic)} · ${PAY_MATRIX[N.level].length-N.cell} more steps in this level`:"Add a payslip to mark your cell"),
    t("div",{style:{marginBottom:12},children:psSeg([["one","One level"],["all","Full matrix"]],all?"all":"one",v=>sAll(v==="all"),"Matrix view")}),
    !all&&t("div",{ref:bar,className:"f",style:{gap:6,overflowX:"auto",margin:`0 -${GUT}px 12px`,padding:`0 ${GUT}px`,scrollbarWidth:"none"},children:PM_LEVELS.map(l=>t("button",{key:l,"aria-pressed":l===lvl,"aria-label":"Level "+l,onClick:()=>sLvl(l),className:"act95 trt",
      style:{minWidth:44,height:40,padding:"0 12px",borderRadius:999,border:"none",fontSize:15,fontWeight:600,flexShrink:0,background:l===lvl?c.ac:c.sfg,color:l===lvl?(c.onAc||"#0a0a0a"):c.td},children:l}))}),
    !all?o("div",{style:psCard({padding:"12px 8px"}),"data-pm-level":lvl,children:[t("div",{style:{padding:"0 8px"},children:psHead(`Level ${lvl}${PM_GP[lvl]?` · old grade pay ${PM_GP[lvl]}`:""}`,t("span",{style:{fontSize:12,color:c.tm},children:`D.A. ${psPct(da)} · H.R.A. ${psPct(hra)}`}))}),
      o("table",{style:{width:"100%",borderCollapse:"collapse"},children:[t("thead",{children:t("tr",{children:["Cell","Basic","+ D.A.","+ H.R.A.",here?"When":""].map((h,i)=>t("th",{key:i,style:{...cellS,fontFamily:"var(--tf)",fontWeight:500,color:c.tm,textAlign:i?"right":"left"},children:h}))})}),
        t("tbody",{children:L.map((v,i)=>{const me=here===i+1,n=i+1-here,w=here&&n>0?psMon(psYmAdd(next,(n-1)*12)):me?"You":"";
          return t("tr",{key:v,"data-me":me||undefined,style:{borderTop:`1px solid ${c.brs}`,color:c.tx,...(me?on:{})},children:[i+1,v,Math.round(v*(1+da/100)),Math.round(v*(1+(da+hra)/100)),w].map((x,j)=>t("td",{key:j,style:{...cellS,fontSize:j===1?13:12,fontWeight:j===1||me?700:400,textAlign:j?"right":"left",color:me?"inherit":j===1?c.tx:c.td},children:j&&j<4?x.toLocaleString("en-IN"):x}))})})})]}),
      here>0&&t("div",{style:{padding:"0 8px"},children:psTip(`"When" assumes one increment every ${inc===1?"January":"July"} and no promotion.`)})]})
    :t("div",{"data-pm":"full",style:cardSt({overflow:"auto",WebkitOverflowScrolling:"touch",maxHeight:"62vh",marginBottom:12}),children:o("table",{style:{borderCollapse:"separate",borderSpacing:0},children:[
      t("thead",{children:t("tr",{children:["Cell",...PM_LEVELS].map((h,i)=>t("th",{key:h,style:{...cellS,position:"sticky",top:0,left:i?undefined:0,zIndex:i?2:3,background:c.sfg,color:N&&N.level===h?c.ac:c.td,fontWeight:700,borderBottom:`1px solid ${c.brs}`},children:i?"L"+h:h}))})}),
      t("tbody",{children:Array.from({length:40},(_,i)=>t("tr",{key:i,children:[t("td",{key:"n",style:{...cellS,position:"sticky",left:0,background:c.sfg,color:c.tm},children:i+1}),
        ...PM_LEVELS.map(l=>{const v=PAY_MATRIX[l][i],me=N&&N.level===l&&N.cell===i+1;return t("td",{key:l,ref:me?mine:undefined,style:{...cellS,color:c.tx,...(me?{...on,borderRadius:8}:{})},children:v?v.toLocaleString("en-IN"):""})})]}))})]})})]});
}

// --- Future tab: next increment, year by year, promotion, D.A. and pay commission what-ifs ---
function PsFuture({P,save}){
  const b=psBase(P),[yrs,sYrs]=useState(5),step=P.set.daStep||0,setS=p=>save({set:{...P.set,...p}});
  if(!b)return o("div",{style:psCard(),children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Add a payslip first"}),psTip("Future pay is worked out from your level, cell and allowances on the latest slip.")]});
  const inc=b.incMonth,nx=psNextInc(inc,null),nb=pmNext(b.level,b.basic),im=psImpact(b.basic,nb,b.da,b.hra,b.pen),pr=psProject({...b,daStep:step,years:yrs}),rows=pr.filter((r,i)=>i===0||+r.ym.slice(5)===inc),max=Math.max(...pr.map(r=>r.net)),top=nb===b.basic;
  const last=rows[rows.length-1],known=!!(P.set.incMonth||psGuessInc(P));
  return o(Fragment,{children:[
    psHero(`Next increment · 1 ${psMon(nx,true)}`,top?psR(b.basic):`${psR(b.basic)} → ${psR(nb)}`,top?`You are on the last cell of Level ${b.level}`:`Level ${b.level}, cell ${b.cell} → cell ${b.cell+1} · take-home up about ${psR(im.net)} a month`),
    o("div",{style:psCard(),children:[psHead("Your increment month"),psSeg([[1,"1 January"],[7,"1 July"]],inc,v=>setS({incMonth:v}),"Increment month"),!known&&psTip("July is a guess. Tap the right one; it is on your increment order.")]}),
    !top&&o("div",{style:psCard(),"data-ps":"next",children:[psHead("What the next increment adds each month"),psRow("Basic pay",`${psPct(im.pct)} more, rounded to the matrix cell`,"+"+psR(im.basic),{first:true}),psRow("D.A.",`${psPct(b.da)} of the rise`,"+"+psR(im.da)),
      b.hra>0&&psRow("H.R.A.",`${psPct(b.hra)} of the rise`,"+"+psR(im.hra)),b.pen>0&&psRow("Pension",`${psPct(b.pen)} of the basic and D.A. rise`,"−"+psR(im.pen),{col:c.co}),psRow("Take-home",`${psR(im.net*12)} a year`,"+"+psR(im.net),{col:c.mt})]}),
    o("div",{style:psCard(),"data-ps":"years",children:[psHead("Year by year"),psSeg([[5,"5 years"],[10,"10 years"],[20,"20 years"]],yrs,sYrs,"Years"),
      o("div",{className:"f ia jb",style:{margin:"12px 0 6px",gap:10},children:[t("span",{style:{fontSize:13,color:c.td},children:"D.A. goes up every 6 months by"}),t(PsStep,{v:step,on:v=>setS({daStep:v}),min:0,max:6,step:1,fmt:v=>v+"%",label:"D.A. rise"})]}),
      ...rows.map((r,i)=>o("div",{key:r.ym,style:{padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
        o("div",{className:"f jb",style:{gap:8},children:[t("span",{style:{fontSize:15,fontWeight:500,color:c.tx},children:i?psMon(r.ym):"Now"}),t("span",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:c.tx},children:psR(r.net)})]}),
        t("div",{style:{height:8,margin:"5px 0",borderRadius:4,background:c.sf2},children:t("div",{style:{height:8,width:Math.max(2,r.net/max*100)+"%",borderRadius:"0 4px 4px 0",background:c.ac}})}),
        t("div",{style:{fontSize:12,color:c.tm},children:`Cell ${r.cell} · basic ${psR(r.basic)} · D.A. ${psPct(r.daPct)} · gross ${psR(r.gross)}`})]})),
      psTip(`Take-home is ${psR(last.net-rows[0].net)} a month higher by ${psMon(last.ym)}. Assumes no promotion, the same H.R.A. rate, and other deductions staying as they are now.`)]}),
    t(PsPromoCard,{b}),t(PsDaCalc,{b}),t(PsNextCpc,{b,P,setS})]});
}
function PsStep({v,on,min,max,step,fmt,label}){
  const bt=(s,d,a)=>t("button",{onClick:()=>on(Math.min(max,Math.max(min,Math.round((v+d)*100)/100))),"aria-label":a+" "+label,disabled:d<0?v<=min:v>=max,className:"act90 trt",
    style:{width:40,height:40,borderRadius:12,border:"none",background:c.sf2,color:c.tx,fontSize:17,fontWeight:700,opacity:(d<0?v<=min:v>=max)?.4:1},children:s});
  return o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[bt("−",-step,"Less"),t("span",{style:{minWidth:52,textAlign:"center",fontFamily:"var(--nf)",fontSize:15,fontWeight:700,color:c.tx},children:fmt(v)}),bt("+",step,"More")]});
}
function PsPromoCard({b}){
  const i=PM_LEVELS.indexOf(b.level),ups=PM_LEVELS.slice(i+1),[to,sTo]=useState(ups[0]||""),[ym,sYm]=useState(psYmAdd(psYm(Date.now()),1));if(!ups.length)return null;
  const r=psPromo({...b,to,ym}),x=(p,cl)=>`Level ${to}, cell ${cl} · ${psR(p)}`,im=psImpact(b.basic,r.A.pay,b.da,b.hra,b.pen),best=Math.abs(r.diff)<50?"Both choices pay about the same over two years.":`${r.diff>0?"Option B":"Option A"} pays about ${psR(Math.abs(r.diff))} more over two years.`;
  const h=l=>t("div",{style:{fontSize:15,fontWeight:600,color:c.tx,marginTop:14},children:l});
  return o("div",{style:psCard(),"data-ps":"promo",children:[psHead("If you are promoted"),o("div",{className:"f",style:{gap:10,marginTop:6},children:[psSel("To",to,ups.map(l=>[l,"Level "+l]),sTo),psMonthIn("From",ym,v=>v&&sYm(v))]}),
    h("Option A · fix pay on the promotion date"),psRow("One increment in your level, then the next cell up",`${psR(b.basic)} → ${psR(r.bumped)} → Level ${to}, cell ${r.A.cell}`,psR(r.A.pay),{first:true}),
    h("Option B · fix pay from your next increment"),psRow("At first",x(r.B.first,r.B.firstCell),psR(r.B.first),{first:true}),psRow("From 1 "+psMon(r.B.dni),"Yearly and promotion increments together",psR(r.B.pay)),
    o("div",{style:{marginTop:12,padding:12,borderRadius:12,background:c.sf2,fontSize:13,color:c.tx,lineHeight:1.5},children:[t("b",{children:best}),` With option A, gross goes up about ${psR(im.gross+r.tpa)} a month straight away. The next increment is on 1 ${psMon(r.A.next)} with A and 1 ${psMon(r.B.next)} with B.`]}),
    psTip("Uses pay fixation Rule 13 and the FR 22(I)(a)(1) option, usually chosen within a month of the promotion order. Check with your office before choosing.")]});
}
function PsDaCalc({b}){
  const[to,sTo]=useState(b.da+3),[m,sM]=useState(3),up=to-b.da,basic=b.basic*up/100,tp=b.tpaBase*up/100,pen=basic*b.pen/100,net=basic+tp-pen;
  const line=(l,ctl)=>o("div",{className:"f ia jb",style:{padding:"6px 0",gap:10},children:[t("span",{style:{fontSize:15,color:c.tx},children:l}),ctl]});
  return o("div",{style:psCard(),"data-ps":"da",children:[psHead("When D.A. goes up"),line("New D.A.",t(PsStep,{v:to,on:sTo,min:b.da,max:b.da+30,step:1,fmt:v=>v+"%",label:"new D.A."})),line("Months of arrears",t(PsStep,{v:m,on:sM,min:0,max:12,step:1,fmt:v=>v,label:"arrear months"})),
    psRow("D.A. on basic",`${psPct(up)} of ${psR(b.basic)}`,"+"+psR(basic)),b.tpaBase>0&&psRow("On transport allowance",`${psPct(up)} of ${psR(b.tpaBase)}`,"+"+psR(tp)),b.pen>0&&psRow("Pension",psPct(b.pen)+" of the D.A. rise","−"+psR(pen),{col:c.co}),
    psRow("Take-home each month",null,"+"+psR(net),{col:c.mt}),m>0&&psRow("Arrears",`${m} month${m===1?"":"s"}`,psR(net*m),{col:c.mt})]});
}
function PsNextCpc({b,P,setS}){
  const f=P.set.fit||2,nb=Math.ceil(b.basic*f/100)*100,now=b.basic*(1+b.da/100);
  return o("div",{style:psCard(),"data-ps":"cpc",children:[psHead("8th Pay Commission: what if"),o("div",{className:"f ia jb",style:{padding:"6px 0",gap:10},children:[t("span",{style:{fontSize:15,color:c.tx},children:"Fitment factor"}),t(PsStep,{v:f,on:v=>setS({fit:v}),min:1,max:4,step:.05,fmt:v=>v.toFixed(2),label:"fitment factor"})]}),
    psRow("New basic",`${psR(b.basic)} × ${f.toFixed(2)}`,psR(nb)),psRow("Basic + D.A. today","D.A. restarts at 0 with a new commission",psR(now)),psRow("Real change",psPct((nb-now)/now*100)+" on basic and D.A.",(nb>=now?"+":"−")+psR(Math.abs(nb-now)),{col:nb>=now?c.mt:c.co}),
    psTip("Only an estimate. Put in the official factor once it is announced.")]});
}
