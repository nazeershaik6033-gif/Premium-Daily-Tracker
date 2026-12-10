// === THREAD NOTES — tree model, attachments & monthly snapshots ===
// Notes are a flat array with a parentId link, so any note can hold child notes to
// any depth. Sibling order is array order; a node's descendants sit directly after
// it, which keeps drag-reordering a single splice.
const THN_MAX_DEPTH=6;
const thnKids=(notes,pid)=>(notes||[]).filter(n=>(n.parentId||null)===(pid||null));
function thnDesc(notes,id){const out=[];const walk=p=>{for(const n of (notes||[]))if((n.parentId||null)===p){out.push(n.id);walk(n.id)}};walk(id);return out}
function thnDepth(notes,id){let d=0,cur=(notes||[]).find(n=>n.id===id);const seen=new Set();while(cur&&cur.parentId&&!seen.has(cur.id)){seen.add(cur.id);cur=(notes||[]).find(n=>n.id===cur.parentId);d++}return d}
// Flatten to the rows actually on screen — a collapsed node hides its subtree.
function thnFlat(notes,pid=null,depth=0,out=[]){for(const n of thnKids(notes,pid)){out.push({n,depth});if(!n.collapsed)thnFlat(notes,n.id,depth+1,out)}return out}
const thnAtt=n=>[...((n&&n.photos)||[]),...((n&&n.files)||[])];
function thnSubtreeIds(notes,id){return [id,...thnDesc(notes,id)]}
// Move `id` (with its whole subtree) under newParentId, positioned right after
// afterId — or first among its new siblings when afterId is null.
function thnMove(notes,id,newParentId,afterId){
  const subIds=new Set(thnSubtreeIds(notes,id));
  if(newParentId&&subIds.has(newParentId))return notes; // never nest a node inside itself
  const sub=notes.filter(n=>subIds.has(n.id)).map(n=>n.id===id?{...n,parentId:newParentId||null}:n);
  const rest=notes.filter(n=>!subIds.has(n.id));
  let idx;
  if(afterId){const ai=rest.findIndex(n=>n.id===afterId);if(ai<0)idx=rest.length;else{const ds=new Set(thnDesc(rest,afterId));let j=ai+1;while(j<rest.length&&ds.has(rest[j].id))j++;idx=j}}
  else if(newParentId){const pi=rest.findIndex(n=>n.id===newParentId);idx=pi<0?rest.length:pi+1}
  else idx=0;
  return [...rest.slice(0,idx),...sub,...rest.slice(idx)];
}
function thnIndent(notes,id){const n=(notes||[]).find(x=>x.id===id);if(!n)return notes;const sibs=thnKids(notes,n.parentId||null);const i=sibs.findIndex(s=>s.id===id);if(i<=0)return notes;const np=sibs[i-1];
  const deepest=Math.max(...thnSubtreeIds(notes,id).map(k=>thnDepth(notes,k)));const grow=thnDepth(notes,np.id)+1-thnDepth(notes,id);
  if(deepest+grow>=THN_MAX_DEPTH)return notes;
  const kids=thnKids(notes,np.id);return thnMove(notes,id,np.id,kids.length?kids[kids.length-1].id:null)}
function thnOutdent(notes,id){const n=(notes||[]).find(x=>x.id===id);if(!n||!n.parentId)return notes;const par=(notes||[]).find(x=>x.id===n.parentId);if(!par)return notes;return thnMove(notes,id,par.parentId||null,par.id)}
// Insert a new note at the end of its sibling group so a thread reads top-down.
function thnInsert(notes,note){const list=notes||[];const pid=note.parentId||null;
  if(!pid)return [...list,note];
  const pi=list.findIndex(n=>n.id===pid);if(pi<0)return [...list,{...note,parentId:null}];
  const ds=new Set(thnDesc(list,pid));let j=pi+1;while(j<list.length&&ds.has(list[j].id))j++;
  return [...list.slice(0,j),note,...list.slice(j)]}

// Attachments reuse the app-wide IndexedDB blob store: JSON keeps only {id,name}.
async function thnStorePhotos(files){const out=[];for(const f of Array.from(files||[])){if(!f||!f.type||!f.type.startsWith("image/"))continue;const d2=await resizeImg(f,1400,0.78);const pid="thp_"+uid();let ok=false;try{await idbPutFile(pid,_dataUrlToBlob(d2));ok=true}catch(e){}out.push(ok?{id:pid,name:f.name||null}:{id:pid,name:f.name||null,data:d2})}return out}
async function thnStoreFiles(files){const ph=[],fl=[];for(const f of Array.from(files||[])){if(!f)continue;
  if(f.type&&f.type.startsWith("image/")){ph.push(...await thnStorePhotos([f]));continue}
  if(f.size>20e6){alert(`"${f.name}" is over 20MB — attach a smaller file.`);continue}
  const fid="thf_"+uid();try{await idbPutFile(fid,f);fl.push({id:fid,name:f.name||"file",size:f.size||0,type:f.type||""})}catch(e){alert("Could not store "+(f.name||"that file")+".")}}
  return{photos:ph,files:fl}}
const thnFileSize=b=>!b?"":b<1024?b+" B":b<1048576?(b/1024).toFixed(0)+" KB":(b/1048576).toFixed(1)+" MB";
const thnFileIcon=f=>{const n=((f&&f.name)||"").toLowerCase(),ty=(f&&f.type)||"";
  if(ty.includes("pdf")||n.endsWith(".pdf"))return"📕";if(ty.includes("sheet")||/\.(xlsx?|csv|numbers)$/.test(n))return"📊";
  if(ty.includes("word")||/\.(docx?|pages|rtf)$/.test(n))return"📘";if(ty.startsWith("audio/"))return"🎵";if(ty.startsWith("video/"))return"🎬";
  if(/\.(zip|rar|7z|tar|gz)$/.test(n))return"🗜️";return"📄"};
// Preserve line breaks (whiteSpace:pre-wrap on the container) and light **bold** + links.
function thnInline(s){const parts=[];const re=/(\*\*[^*\n]+\*\*)|((?:https?:\/\/|www\.)[^\s<>"]+)/g;let last=0,m,k=0;
  while((m=re.exec(s))){if(m.index>last)parts.push(s.slice(last,m.index));
    if(m[1])parts.push(t("strong",{key:"b"+(k++),style:{fontWeight:700},children:m[1].slice(2,-2)}));
    else{let u=m[2],tail="";const tm=u.match(/[.,;:!?)\]]+$/);if(tm){tail=tm[0];u=u.slice(0,-tail.length)}
      parts.push(t("a",{key:"a"+(k++),href:u.startsWith("http")?u:"https://"+u,target:"_blank",rel:"noopener noreferrer",onClick:ev=>ev.stopPropagation(),style:{color:c.ac,textDecoration:"underline",wordBreak:"break-all"},children:u}));
      if(tail)parts.push(tail)}
    last=m.index+m[0].length}
  if(last<s.length)parts.push(s.slice(last));
  return parts.length?parts:[s]}

// --- Monthly home-screen snapshot ---------------------------------------
// A PWA can't wake itself on the last day of the month, so the snapshot is written
// on the first open after the month closes and back-dated to that month's final day.
const MSNAP_SYS="monthlySnapshot",MSNAP_SEED_KEY="etp-msnap-seeded";
const msnapKey=(y,m)=>y+"-"+String(m+1).padStart(2,"0");
const msnapLabel=(y,m)=>new Date(y,m,1).toLocaleDateString("en-US",{month:"long",year:"numeric"});
function buildMonthSnapshot(d,y,m){
  const start=new Date(y,m,1).getTime(),end=new Date(y,m+1,1).getTime();
  const all=d.expenses||[],inMon=all.filter(e=>e.date>=start&&e.date<end&&!e.archived);
  const spentList=inMon.filter(e=>e.type==="expense");
  const spent=spentList.reduce((s,e)=>s+netAmt(e),0);
  const income=inMon.filter(e=>e.type==="income").reduce((s,e)=>_ad(s,e.amount),0);
  const catMap={};for(const e of spentList)catMap[e.category]=(catMap[e.category]||0)+netAmt(e);
  const cats=Object.entries(catMap).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([id,amt])=>{const k=co(id)||{};return{id,label:k.label||id,emoji:k.emoji||"•",amt}});
  const upto=all.filter(e=>e.date<end);
  const accounts=(d.accounts||[]).map(a=>({name:a.name,emoji:a.emoji||"🏦",balance:ab(a,upto,d.openingBalances)}));
  const invested=(d.investments||[]).reduce((s,i)=>s+(Number(i.invested)||0),0);
  const invCur=(d.investments||[]).reduce((s,i)=>s+invCurrent(i),0);
  const budget=Number(d.budget)||0;
  return{key:msnapKey(y,m),label:msnapLabel(y,m),currency:d.currency||"₹",spent,income,net:income-spent,txCount:inMon.length,
    budget,budgetPct:budget>0?Math.round((spent/budget)*100):null,cats,accounts,invested,invCur,capturedAt:Date.now()}}
const msnapText=s=>`📸 ${s.label} — spent ${fm(s.spent,s.currency)} · income ${fm(s.income,s.currency)} · ${s.txCount} entr${s.txCount===1?"y":"ies"}`;
// Which closed months still need a snapshot. The first ever run backfills up to a
// year of history; after that only the month that just ended is considered.
function msnapDue(d){
  let seeded=false;try{seeded=localStorage.getItem(MSNAP_SEED_KEY)==="1"}catch(e){}
  const th=(d.threads||[]).find(x=>x.system===MSNAP_SYS);
  const have=new Set((((th&&th.notes)||[]).filter(n=>n&&n.snap&&n.snap.key)).map(n=>n.snap.key));
  const now=new Date(),out=[];
  for(let i=seeded?1:12;i>=1;i--){const dt=new Date(now.getFullYear(),now.getMonth()-i,1),y=dt.getFullYear(),m=dt.getMonth();
    if(have.has(msnapKey(y,m)))continue;
    const start=new Date(y,m,1).getTime(),end=new Date(y,m+1,1).getTime();
    if(!(d.expenses||[]).some(e=>e.date>=start&&e.date<end))continue;
    out.push({y,m})}
  return out}
// Thumbnails + file chips for one note. Photos open in the shared zoom gallery;
// files open through a blob URL from the IndexedDB store.
function ThnAtts({photos,files,onOpenPhoto,onRemove,size=58}){
  const ph=photos||[],fl=files||[];const getSrc=usePhotoSrc(ph);
  if(!ph.length&&!fl.length)return null;
  return o("div",{style:{marginTop:8},children:[
    ph.length>0&&t("div",{className:"f fw",style:{gap:6},children:ph.map((p,i)=>o("div",{key:p.id||i,style:{position:"relative",width:size,height:size,flexShrink:0},children:[
      (()=>{const src=getSrc(p);return src
        ?t("img",{src,alt:p.name||"",onClick:()=>onOpenPhoto&&onOpenPhoto(ph,i),style:{width:"100%",height:"100%",objectFit:"cover",borderRadius:9,border:`1px solid ${c.brs}`,cursor:"pointer",display:"block"}})
        :t("div",{style:{width:"100%",height:"100%",borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.4},children:"📷"})})(),
      onRemove&&t("button",{onClick:()=>onRemove("photo",p.id),"aria-label":"Remove photo",style:{position:"absolute",top:-5,right:-5,width:19,height:19,borderRadius:999,background:c.ro,color:"#fff",border:`1.5px solid ${c.sfg}`,display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:t(X,{size:10,strokeWidth:3})}),
    ]}))}),
    fl.length>0&&t("div",{className:"f fw",style:{gap:6,marginTop:ph.length?6:0},children:fl.map((f,i)=>o("div",{key:f.id||i,className:"f ia",style:{gap:6,maxWidth:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"6px 9px"},children:[
      t("span",{style:{fontSize:14,flexShrink:0},children:thnFileIcon(f)}),
      o("button",{onClick:()=>{if(f.data){const a=document.createElement("a");a.href=f.data;a.download=f.name||"file";a.click()}else idbOpenFile(String(f.id)).then(ok=>{if(!ok)alert("That file is no longer stored on this device.")})},className:"f1 minw0 tl",style:{background:"transparent",border:"none",padding:0,color:"inherit",cursor:"pointer"},children:[
        t("div",{className:"tru",style:{fontSize:11.5,color:c.tx,maxWidth:150},children:f.name||"File"}),
        f.size?t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm},children:thnFileSize(f.size)}):null]}),
      onRemove&&t("button",{onClick:()=>onRemove("file",f.id),"aria-label":"Remove file",style:{background:"transparent",border:"none",color:c.tm,padding:2,display:"flex",flexShrink:0,cursor:"pointer"},children:t(X,{size:12})}),
    ]}))}),
  ]})
}

// Shared composer — used both for adding a note (root or reply) and for editing one.
const ThnEditor=forwardRef(function ThnEditor({initText="",initPhotos=[],initFiles=[],placeholder,submitLabel="Add",autoFocus,onSubmit,onCancel,hideSaveRow},ref){
  const[text,sText]=useState(initText);
  const[photos,sPhotos]=useState(initPhotos);
  const[files,sFiles]=useState(initFiles);
  const[busy,sBusy]=useState(false);
  const camRef=useRef(null),galRef=useRef(null),docRef=useRef(null);
  const addedRef=useRef([]); // blobs stored during this session, dropped if cancelled
  const taRef=useRef(null);
  useEffect(()=>{if(autoFocus&&taRef.current)taRef.current.focus()},[autoFocus]);
  const takePhotos=async fl=>{if(!fl||!fl.length)return;sBusy(true);try{const ps=await thnStorePhotos(fl);addedRef.current.push(...ps.map(p=>p.id));sPhotos(x=>[...x,...ps])}catch(e){alert("Could not attach that photo.")}sBusy(false)};
  const takeFiles=async fl=>{if(!fl||!fl.length)return;sBusy(true);try{const r=await thnStoreFiles(fl);addedRef.current.push(...r.photos.map(p=>p.id),...r.files.map(f=>f.id));if(r.photos.length)sPhotos(x=>[...x,...r.photos]);if(r.files.length)sFiles(x=>[...x,...r.files])}catch(e){alert("Could not attach that file.")}sBusy(false)};
  const removeAtt=(kind,id)=>{if(addedRef.current.includes(id)){try{idbDelFile(String(id))}catch(e){}addedRef.current=addedRef.current.filter(x=>x!==id)}
    if(kind==="photo")sPhotos(x=>x.filter(p=>p.id!==id));else sFiles(x=>x.filter(f=>f.id!==id))};
  const canSave=!!text.trim()||photos.length>0||files.length>0;
  const submit=()=>{if(!canSave||busy)return;addedRef.current=[];onSubmit({text:text.trim(),photos,files});sText("");sPhotos([]);sFiles([])};
  const cancel=()=>{addedRef.current.forEach(id=>{try{idbDelFile(String(id))}catch(e){}});addedRef.current=[];onCancel&&onCancel()};
  useImperativeHandle(ref,()=>({submit,cancel,canSave:()=>canSave}));
  const iconBtn=(icon,label,onClick)=>t("button",{onClick,title:label,"aria-label":label,className:"act90 trt",style:{width:34,height:34,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:"pointer"},children:icon});
  return o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:12},children:[
    t("textarea",{ref:taRef,value:text,onChange:ev=>sText(ev.target.value),
      onKeyDown:ev=>{if(ev.key==="Enter"&&(ev.metaKey||ev.ctrlKey)){ev.preventDefault();submit()}if(ev.key==="Escape"&&onCancel){ev.preventDefault();cancel()}},
      placeholder:placeholder||"Jot something down…",rows:Math.min(10,Math.max(2,text.split("\n").length+1)),
      style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13,lineHeight:1.5,outline:"none",fontFamily:'var(--tf)',resize:"vertical",display:"block"}}),
    t(ThnAtts,{photos,files,onRemove:removeAtt,size:50}),
    hideSaveRow
      ?o("div",{className:"f ia",style:{gap:6,marginTop:10},children:[
          iconBtn(t(Camera,{size:15}),"Take a photo",()=>camRef.current&&camRef.current.click()),
          iconBtn(t(ImgIc,{size:15}),"Add photos",()=>galRef.current&&galRef.current.click()),
          iconBtn(t(PaperClip,{size:15}),"Attach a file",()=>docRef.current&&docRef.current.click()),
          busy&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:"attaching…"}),
        ]})
      :o("div",{className:"f ia jb",style:{gap:8,marginTop:10},children:[
      o("div",{className:"f ia",style:{gap:6},children:[
        iconBtn(t(Camera,{size:15}),"Take a photo",()=>camRef.current&&camRef.current.click()),
        iconBtn(t(ImgIc,{size:15}),"Add photos",()=>galRef.current&&galRef.current.click()),
        iconBtn(t(PaperClip,{size:15}),"Attach a file",()=>docRef.current&&docRef.current.click()),
        busy&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:"attaching…"}),
      ]}),
      o("div",{className:"f ia",style:{gap:6},children:[
        onCancel&&t("button",{onClick:cancel,className:"act95 tr",style:{padding:"9px 12px",background:"transparent",color:c.tm,borderRadius:9,border:`1px solid ${c.brs}`,fontSize:12.5,cursor:"pointer"},children:"Cancel"}),
        t("button",{disabled:!canSave||busy,onClick:submit,className:"act95 tr",style:{padding:"9px 16px",background:canSave&&!busy?c.ac:c.sf2,color:canSave&&!busy?(c.onAc||"#0a0a0a"):c.tm,borderRadius:9,border:"none",fontSize:12.5,fontWeight:600,flexShrink:0,cursor:canSave&&!busy?"pointer":"default"},children:submitLabel}),
      ]}),
    ]}),
    t("input",{ref:camRef,type:"file",accept:"image/*",capture:"environment",multiple:true,onChange:ev=>{takePhotos(ev.target.files);ev.target.value=""},style:{display:"none"}}),
    t("input",{ref:galRef,type:"file",accept:"image/*",multiple:true,onChange:ev=>{takePhotos(ev.target.files);ev.target.value=""},style:{display:"none"}}),
    t("input",{ref:docRef,type:"file",multiple:true,onChange:ev=>{takeFiles(ev.target.files);ev.target.value=""},style:{display:"none"}}),
  ]})
});

// A month-end capture of the home screen's numbers, rendered as a card.
function ThnSnapCard({snap:s}){
  const cur=s.currency||"₹";
  const row=(label,val,col)=>o("div",{className:"f ia jb",style:{gap:10,padding:"5px 0"},children:[
    t("span",{style:{fontSize:11.5,color:c.tm},children:label}),
    t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:col||c.tx},children:val})]});
  return o("div",{style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 13px",marginTop:2},children:[
    o("div",{className:"f ia jb",style:{gap:8,marginBottom:8},children:[
      o("div",{className:"f ia",style:{gap:7,minWidth:0},children:[t("span",{style:{fontSize:15},children:"📸"}),t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:16,color:c.tx},children:s.label})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,flexShrink:0},children:s.partial?"MONTH TO DATE":"MONTH END"})]}),
    o("div",{className:"f",style:{gap:8,marginBottom:8},children:[
      o("div",{style:{flex:1,background:c.sfg,borderRadius:10,padding:"9px 10px",border:`1px solid ${c.brs}`},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:"SPENT"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:17,fontWeight:300,color:c.co,letterSpacing:-.5,marginTop:2},children:fm(s.spent,cur)})]}),
      o("div",{style:{flex:1,background:c.sfg,borderRadius:10,padding:"9px 10px",border:`1px solid ${c.brs}`},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:"INCOME"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:17,fontWeight:300,color:c.mt,letterSpacing:-.5,marginTop:2},children:fm(s.income,cur)})]}),
    ]}),
    row("Net",(s.net>=0?"+":"")+fm(s.net,cur),s.net>=0?c.mt:c.co),
    s.budgetPct!=null&&row("Budget used",s.budgetPct+"% of "+fm(s.budget,cur),s.budgetPct>100?c.ro:c.tx),
    row("Entries logged",String(s.txCount)),
    (s.cats||[]).length>0&&o("div",{style:{marginTop:8,paddingTop:8,borderTop:`1px solid ${c.brs}`},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1,marginBottom:5},children:"TOP CATEGORIES"}),
      ...s.cats.map(k=>o("div",{key:k.id,className:"f ia jb",style:{gap:8,padding:"3px 0"},children:[
        o("span",{className:"tru",style:{fontSize:11.5,color:c.td},children:[k.emoji," ",k.label]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:11.5,color:c.tx,flexShrink:0},children:fm(k.amt,cur)})]}))]}),
    (s.accounts||[]).length>0&&o("div",{style:{marginTop:8,paddingTop:8,borderTop:`1px solid ${c.brs}`},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1,marginBottom:5},children:"BALANCES AT MONTH END"}),
      ...s.accounts.map((a,i)=>o("div",{key:i,className:"f ia jb",style:{gap:8,padding:"3px 0"},children:[
        o("span",{className:"tru",style:{fontSize:11.5,color:c.td},children:[a.emoji," ",a.name]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:11.5,color:a.balance<0?c.co:c.tx,flexShrink:0},children:fm(a.balance,cur)})]}))]}),
    s.invCur>0&&o("div",{className:"f ia jb",style:{gap:8,marginTop:8,paddingTop:8,borderTop:`1px solid ${c.brs}`},children:[
      t("span",{style:{fontSize:11.5,color:c.tm,flexShrink:0},children:"Investments"}),
      o("span",{className:"tr",style:{fontFamily:'var(--nf)',fontSize:11,color:c.tx,textAlign:"right",whiteSpace:"nowrap"},children:[fm(s.invCur,cur),t("span",{style:{color:c.tm},children:" of "+fm(s.invested,cur)})]})]}),
  ]})
}

// === THREAD SUMMARY (total + category donut/chips + filters) ===
const THREAD_F0={cats:[],range:"all",from:"",to:"",acct:"",q:"",amin:"",amax:"",tFrom:"",tTo:"",kind:"all",flag:""};
// A thread's character follows what is in it, so there is nothing to configure:
//   expenses only → spending (total spent, budget is a spending cap)
//   income only   → earnings (total received, budget becomes a target to reach)
//   both          → net = income − expenses, with the two sides shown separately (budget still caps spending)
// Only "income" and "expense" entries count; transfers, card payments and reimbursements never do.
function thrStats(entries){
  const exp=[],inc=[];
  for(const e of entries||[]){if(e.type==="expense")exp.push(e);else if(e.type==="income")inc.push(e)}
  const spent=exp.reduce((a,e)=>a+netAmt(e),0),earned=inc.reduce((a,e)=>_ad(a,e.amount),0);
  // gross = what the entries add up to; back = the part reimbursed or lent out (spent = gross - back);
  // other = transfers, savings moves etc. that are tagged here but are not spending or income.
  const gross=exp.reduce((a,e)=>a+(e.amount||0),0),other=(entries||[]).length-exp.length-inc.length;
  return{exp,inc,spent,earned,gross,back:gross-spent,other,net:earned-spent,kind:exp.length&&inc.length?"mixed":inc.length?"income":"expense"};
}
const thrSigned=(v,cur)=>(v<0?"−":"+")+fm(Math.abs(v),cur);
const thrActive=f=>(f.cats.length?1:0)+(f.range!=="all"?1:0)+(f.acct?1:0)+(f.q.trim()?1:0)+((f.amin!==""||f.amax!=="")?1:0)+((f.tFrom||f.tTo)?1:0)+(f.kind&&f.kind!=="all"?1:0)+(f.flag?1:0);
// skipCat: ignore the category filter so the breakdown keeps showing every category while one is selected.
function thrMatch(e,f,skipCat,data){
  if(!skipCat&&f.cats.length&&!f.cats.includes(e.category))return false;
  if(f.kind&&f.kind!=="all"&&e.type!==f.kind)return false;
  if(f.flag==="photo"&&!(e.photos||[]).length)return false;
  if(f.flag==="reimb"&&!(e.reimbursable||e.reimbursedBy))return false;
  if(f.flag==="note"&&!String(e.note||"").trim())return false;
  if(f.flag==="lent"&&!(e.lends||[]).length)return false;
  if(f.range!=="all"){
    const now=new Date();let a=0,b=Infinity;
    if(f.range==="month")a=new Date(now.getFullYear(),now.getMonth(),1).getTime();
    else if(f.range==="30d")a=Date.now()-30*864e5;
    else{if(f.from){const[y,m,d]=f.from.split("-").map(Number);a=new Date(y,m-1,d).getTime()}if(f.to){const[y,m,d]=f.to.split("-").map(Number);b=new Date(y,m-1,d+1).getTime()}}
    if(e.date<a||e.date>=b)return false;
  }
  if(f.acct){const[k,id]=f.acct.split(":");if(k==="card"?e.cardId!==id:(e.accountId!==id||!!e.cardId))return false}
  const amt=e.type==="expense"?netAmt(e):(e.amount||0);
  if(f.amin!==""&&amt<parseFloat(f.amin))return false;
  if(f.amax!==""&&amt>parseFloat(f.amax))return false;
  const q=f.q.trim().toLowerCase();
  if(q&&!((e.merchant||"").toLowerCase().includes(q)||(e.payee||"").toLowerCase().includes(q)||(e.note||"").toLowerCase().includes(q)||(e.subcategory||"").toLowerCase().includes(q)||(co(e.category).label||"").toLowerCase().includes(q)))return false;
  if(f.tFrom||f.tTo){if(!e.hasTime)return false;const m=new Date(e.date).getHours()*60+new Date(e.date).getMinutes();const toM=h=>{const[x,y]=h.split(":").map(Number);return x*60+y};const a=f.tFrom?toM(f.tFrom):0,b=f.tTo?toM(f.tTo):1439;if(a<=b?(m<a||m>b):(m<a&&m>b))return false}
  return true;
}
function ThreadSummary({entries,f,setF,data}){
  const[side,sSide]=useState("exp");
  const cur=data.currency;
  const PAL=[c.mt,"#7FB8FF","#C9A6FF",c.gd,"#FF9F6B","#5EC8C8",c.co,"#F49BD0"];
  // `exp` is the side the donut and chips describe: the only side present, or the one picked in a mixed thread.
  const st=thrStats(entries),mixed=st.kind==="mixed",isInc=mixed?side==="inc":st.kind==="income";
  const exp=isInc?st.inc:st.exp;
  const base=exp.filter(e=>thrMatch(e,f,true,data));
  const shownExp=exp.filter(e=>thrMatch(e,f,false,data));
  const amt=e=>st.kind==="expense"?(e.amount||0):netAmt(e);  // an expense-only thread shows what the entries add up to; the reimbursed part is shown separately
  const sum=l=>l.reduce((a,e)=>a+amt(e),0);
  const total=sum(shownExp),allTotal=sum(exp),act=thrActive(f);
  const incT=mixed?sum(st.inc.filter(e=>thrMatch(e,f,false,data))):0,expT=mixed?sum(st.exp.filter(e=>thrMatch(e,f,false,data))):0,net=incT-expT;
  const m={};for(const e of base){const k=e.category;(m[k]=m[k]||{id:k,v:0,n:0}).v+=amt(e);m[k].n++}
  const cats=Object.values(m).filter(x=>x.v>0).sort((a,b)=>b.v-a.v).map((x,i)=>({...x,...co(x.id),color:PAL[i%PAL.length]}));
  const baseTotal=cats.reduce((a,x)=>a+x.v,0);
  const donut=cats.map(x=>({value:x.v,color:x.color,label:x.label,id:x.id}));
  const toggle=id=>setF(p=>({...p,cats:p.cats.includes(id)?p.cats.filter(x=>x!==id):[...p.cats,id]}));
  const mer={};for(const e of shownExp){const k=(e.merchant||e.payee||"").trim();if(k)mer[k]=(mer[k]||0)+amt(e)}
  const topMer=Object.entries(mer).sort((a,b)=>b[1]-a[1])[0];
  const days=new Set(shownExp.map(e=>tsToYMD(e.date))).size;
  const big=shownExp.reduce((a,e)=>(!a||amt(e)>amt(a))?e:a,null);
  const chip=(on,label,onClick,key)=>t("button",{key,onClick,className:"act95 trt",style:{padding:"6px 11px",borderRadius:999,fontSize:12,background:on?c.ac+"26":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,color:on?c.tx:c.td,fontWeight:on?600:400},children:label});
  const inp={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark"};
  const lbl=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,margin:"12px 0 6px"},children:x});
  const accOpts=[...(data.accounts||[]).map(a=>["acc:"+a.id,(a.emoji||"")+" "+a.name]),...(data.cards||[]).map(cd=>["card:"+cd.id,"💳 "+cd.name])];
  if(!st.exp.length&&!st.inc.length)return null;
  return o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:16,marginBottom:20},children:[
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"SUMMARY"}),
      o("div",{className:"f ia",style:{gap:6},children:[
        act>0&&t("button",{onClick:()=>setF(THREAD_F0),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,padding:"4px 6px"},children:"Clear"}),
      ]})
    ]}),
    mixed&&o("div",{className:"f",style:{gap:6,marginBottom:12},children:[["exp","Spending"],["inc","Income"]].map(([k,l])=>chip(isInc===(k==="inc"),l+" · "+(k==="inc"?st.inc.length:st.exp.length),()=>{sSide(k);setF(p=>({...p,cats:[]}))},"side_"+k))}),
    o("div",{className:"f ia",style:{gap:14},children:[
      t("div",{style:{width:112,flexShrink:0},children:t(SvgDonut,{data:donut,size:112,innerR:32,outerR:52,activeIdx:f.cats.length===1?cats.findIndex(x=>x.id===f.cats[0]):undefined,onSegmentClick:(i,d)=>toggle(d.id)})}),
      o("button",{onClick:()=>setF(THREAD_F0),className:"f1 minw0 tl act98 trt",style:{background:"transparent",border:"none",padding:0,color:"inherit"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:(act>0?"FILTERED ":"")+(isInc?"RECEIVED":"SPENT")}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:isInc?c.mt:c.tx,letterSpacing:-1,marginTop:2},children:fm(total,cur)}),
        !isInc&&st.kind==="expense"&&(()=>{const bk=shownExp.reduce((a,e)=>a+Math.max(0,(e.amount||0)-netAmt(e)),0);return bk>0&&t("div",{style:{fontSize:11,color:c.mt,marginTop:2},children:"Reimbursed / lent back −"+fm(bk,cur)+" · you bear "+fm(total-bk,cur)})})(),
        mixed&&t("div",{style:{fontSize:11,color:net<0?c.ro:c.mt,marginTop:2},children:`Net ${thrSigned(net,cur)} · ${fm(incT,cur)} in · ${fm(expT,cur)} out`}),
        t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:act>0?`${shownExp.length} of ${exp.length} ${isInc?(exp.length===1?"income entry":"income entries"):(exp.length===1?"expense":"expenses")} · of ${fm(allTotal,cur)}`:`${exp.length} ${isInc?(exp.length===1?"income entry":"income entries"):(exp.length===1?"expense":"expenses")} · ${cats.length} categor${cats.length===1?"y":"ies"}`}),
        act>0&&t("div",{style:{fontSize:10.5,color:c.ac,marginTop:3},children:"Tap to show all"})
      ]})
    ]}),
    o("div",{className:"f fw",style:{gap:6,marginTop:12},children:cats.map(x=>chip(f.cats.includes(x.id),o("span",{children:[t("span",{style:{display:"inline-block",width:8,height:8,borderRadius:4,background:x.color,marginRight:6}}),(x.emoji||"")+" "+x.label+" ",t("span",{style:{fontFamily:'var(--nf)',fontSize:11,opacity:.8},children:fm(x.v,cur)+(baseTotal>0?` · ${Math.round(x.v/baseTotal*100)}%`:"")})]}),()=>toggle(x.id),x.id))}),
    shownExp.length>0&&o("div",{className:"g g3",style:{gap:8,marginTop:14},children:[
      [ isInc?"TOP SOURCE":"TOP MERCHANT",topMer?topMer[0]:"—",topMer?fm(topMer[1],cur):""],
      [ isInc?"AVG / ENTRY":"DAILY AVG",isInc?fm(shownExp.length?total/shownExp.length:0,cur):fm(days?total/days:0,cur),isInc?shownExp.length+" entr"+(shownExp.length!==1?"ies":"y"):days+" active day"+(days!==1?"s":"")],
      [ "BIGGEST",big?fm(amt(big),cur):"—",big?(big.merchant||big.payee||co(big.category).label):""]
    ].map(([k,v,sub])=>o("div",{key:k,style:{background:c.sf2,borderRadius:10,padding:"8px 10px",minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:k}),t("div",{className:"tru",style:{fontSize:12.5,color:c.tx,fontWeight:600,marginTop:3},children:v}),t("div",{className:"tru",style:{fontSize:10,color:c.tm,marginTop:1},children:sub})]}))}),
  ]});
}
// === THREAD ASSISTANT: ask questions about one thread's entries ===
// Simple questions (total, top N, by category / merchant, reimbursed, latest, how many) are answered
// on the spot from the entries; anything else goes to the AI with only this thread's data.
function thrAskLocal(q,entries,cur,th){
  const ql=q.toLowerCase().trim();if(!ql)return null;
  const now=new Date(),ms=new Date(now.getFullYear(),now.getMonth(),1).getTime(),ls=new Date(now.getFullYear(),now.getMonth()-1,1).getTime();
  let scope="",list=entries;
  if(/this month/.test(ql)){list=entries.filter(e=>e.date>=ms);scope=" this month"}
  else if(/last month|previous month/.test(ql)){list=entries.filter(e=>e.date>=ls&&e.date<ms);scope=" last month"}
  const exp=list.filter(e=>e.type==="expense"),inc=list.filter(e=>e.type==="income");
  const g=l=>l.reduce((a,e)=>a+(e.amount||0),0),nm=e=>e.merchant||e.payee||co(e.category).label,line=e=>rd(e.date)+" · "+nm(e)+" · "+fm(e.amount||0,cur);
  const grp=(l,key)=>{const m={};l.forEach(e=>{const k=key(e);m[k]=(m[k]||0)+(e.amount||0)});return Object.entries(m).sort((a,b)=>b[1]-a[1])};
  if(!list.length)return"No entries in this thread"+scope+".";
  const topN=/\b(?:top|biggest|largest|highest)\s*(\d+)?/.exec(ql);
  if(topN&&exp.length){const n=Math.min(15,parseInt(topN[1])||5);return"Top "+Math.min(n,exp.length)+" expenses"+scope+":\n"+[...exp].sort((a,b)=>(b.amount||0)-(a.amount||0)).slice(0,n).map((e,i)=>(i+1)+". "+line(e)).join("\n")}
  if(/categor/.test(ql)&&exp.length)return"By category"+scope+":\n"+grp(exp,e=>co(e.category).label).map(([k,v])=>k+" — "+fm(v,cur)).join("\n");
  if(/merchant|payee|\bwho\b|\bwhere\b|shop|store/.test(ql)&&exp.length)return"By merchant"+scope+":\n"+grp(exp,nm).slice(0,10).map(([k,v])=>k+" — "+fm(v,cur)).join("\n");
  if(/reimb|lent|lend|back|bear/.test(ql)&&exp.length){const gr=g(exp),net=exp.reduce((a,e)=>a+netAmt(e),0);return"Entries add up to "+fm(gr,cur)+scope+". Reimbursed / lent back: "+fm(gr-net,cur)+". You bear: "+fm(net,cur)+"."}
  if(/latest|recent|last (?:few|\d+)|newest/.test(ql))return"Latest entries"+scope+":\n"+[...list].sort((a,b)=>b.date-a.date).slice(0,5).map(line).join("\n");
  if(/how many|count|number of/.test(ql))return list.length+" entr"+(list.length===1?"y":"ies")+scope+": "+exp.length+" expense"+(exp.length===1?"":"s")+(inc.length?", "+inc.length+" income":"")+".";
  if(/\b(total|how much|sum|spent|spend|received|earned)\b/.test(ql)&&ql.split(/\s+/).length<=6){
    const out=[];if(exp.length)out.push("Spent "+fm(g(exp),cur)+" across "+exp.length+" expense"+(exp.length===1?"":"s"));if(inc.length)out.push("Received "+fm(g(inc),cur)+" across "+inc.length+" income entr"+(inc.length===1?"y":"ies"));
    const back=exp.reduce((a,e)=>a+Math.max(0,(e.amount||0)-netAmt(e)),0);return out.join(". ")+scope+"."+(back>0?" Of the spending, "+fm(back,cur)+" was reimbursed or lent back.":"")}
  return null;
}
function ThreadAssistant({th,entries,cur,onClose}){
  const[q,sQ]=useState(""),[log,sLog]=useState([]),[busy,sBusy]=useState(false);
  const endRef=useRef(null);
  useEffect(()=>{if(endRef.current)endRef.current.scrollIntoView({block:"end"})},[log,busy]);
  const ask=async text=>{
    const m=(text||q).trim();if(!m||busy)return;sQ("");
    const local=thrAskLocal(m,entries,cur,th);
    if(local!=null){sLog(l=>[...l,{q:m,a:local,local:true}]);return}
    if(!gAK()){sLog(l=>[...l,{q:m,a:"I can answer simple questions (total, top 5, by category, by merchant, reimbursed, latest) without AI. For anything else, add your AI key in Settings.",err:true}]);return}
    sBusy(true);
    try{
      const rows=[...entries].sort((a,b)=>b.date-a.date).slice(0,400).map(e=>({date:tsToYMD(e.date),type:e.type,amount:e.amount,reimbursedOrLentBack:Math.max(0,(e.amount||0)-netAmt(e)),category:co(e.category).label,merchant:e.merchant||e.payee||null,note:e.note||null}));
      const sys="You answer questions about ONE expense thread. Use only the entries given. Amounts are in "+cur+". Be brief and plain: a few short lines, no markdown tables. If the data cannot answer, say so. Never invent entries.";
      const r=await cAPI({system:sys,max_tokens:600,messages:[{role:"user",content:"Thread: "+th.name+(th.budget?" (budget "+th.budget+")":"")+"\nEntries ("+rows.length+" of "+entries.length+", newest first):\n"+JSON.stringify(rows)+"\n\nQuestion: "+m}]});
      sLog(l=>[...l,{q:m,a:String((r.content&&r.content[0]&&r.content[0].text)||"No answer.").trim()}]);
    }catch(e){sLog(l=>[...l,{q:m,a:e&&e.code==="NO_API_KEY"?"Add your AI key in Settings to use this.":"AI could not answer: "+((e&&e.message)||e),err:true}])}
    finally{sBusy(false)}
  };
  const chips=["Total","Top 5","By category","By merchant","Reimbursed","Latest","This month"];
  return createPortal(t("div",{style:{position:"fixed",inset:0,zIndex:90,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,.6)"},onClick:onClose,children:o("div",{onClick:e=>e.stopPropagation(),style:{width:"100%",maxWidth:640,height:"78dvh",display:"flex",flexDirection:"column",background:c.bg,border:`1px solid ${c.brs}`,borderRadius:"22px 22px 0 0",padding:"16px 16px calc(14px + env(safe-area-inset-bottom,0px))"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontSize:19,fontWeight:700,color:c.tx},children:"✨ Ask about this thread"}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:2},children:th.name+" · "+entries.length+" entries"})]}),t("button",{onClick:onClose,"aria-label":"Close",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:22,padding:6},children:"×"})]}),
    o("div",{style:{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"4px 0"},children:[
      !log.length&&t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.5,padding:"8px 2px"},children:"Ask anything about this thread's entries. Simple questions like the buttons below answer instantly; other questions use your AI key."}),
      ...log.map((x,i)=>o("div",{key:i,style:{marginTop:10},children:[t("div",{style:{marginLeft:"auto",width:"fit-content",maxWidth:"86%",background:c.ac+"26",border:`1px solid ${c.ac}55`,borderRadius:14,padding:"8px 12px",fontSize:13,color:c.tx},children:x.q}),t("div",{style:{marginTop:6,maxWidth:"94%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,padding:"10px 12px",fontSize:13,color:x.err?c.co:c.tx,lineHeight:1.5,whiteSpace:"pre-wrap",wordBreak:"break-word"},children:x.a})]})),
      busy&&t("div",{style:{marginTop:10,fontSize:12,color:c.tm},children:"Thinking…"}),t("div",{ref:endRef})]}),
    t("div",{style:{display:"flex",gap:6,overflowX:"auto",padding:"8px 0"},children:chips.map(x=>t("button",{key:x,onClick:()=>ask(x),className:"act95 trt",style:{flexShrink:0,padding:"7px 12px",borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:12,whiteSpace:"nowrap"},children:x}))}),
    o("div",{className:"f",style:{gap:8},children:[t("input",{value:q,onChange:e=>sQ(e.target.value),onKeyDown:e=>{if(e.key==="Enter")ask()},placeholder:"e.g. how much on medicines?",style:{flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 13px",color:c.tx,fontSize:14,outline:"none",fontFamily:"var(--tf)"}}),t("button",{onClick:()=>ask(),disabled:!q.trim()||busy,className:"act95 tr",style:{padding:"0 16px",borderRadius:12,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:14,fontWeight:600,opacity:!q.trim()||busy?.5:1},children:"Ask"})]})]})}),document.body);
}
