// === LENDING DIARY (who owes you / you owe — running per-person ledger) ===
function Avatar({photo,name,size=40,radius=11,fontSize}){
  const getSrc=usePhotoSrc(photo?[photo]:[]);
  const src=photo?getSrc(photo):null;
  return src?t("img",{src,alt:"",style:{width:size,height:size,borderRadius:radius,objectFit:"cover",flexShrink:0,border:`1px solid ${c.brs}`}}):t("div",{style:{width:size,height:size,borderRadius:radius,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:fontSize||size*0.4,fontWeight:600,color:c.td,flexShrink:0},children:(name||"?").slice(0,1)});
}
function PhotoThumb({photos,size=38,onClick}){
  const getSrc=usePhotoSrc(photos||[]);
  const first=(photos||[])[0];
  if(!first)return null;
  const src=getSrc(first);
  return o("div",{onClick,style:{position:"relative",width:size,height:size,borderRadius:8,flexShrink:0,cursor:"pointer"},children:[
    src?t("img",{src,alt:"",style:{width:"100%",height:"100%",borderRadius:8,objectFit:"cover",border:`1px solid ${c.brs}`}}):t("div",{style:{width:"100%",height:"100%",borderRadius:8,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:size*0.4},children:"📷"}),
    photos.length>1&&t("div",{style:{position:"absolute",bottom:-2,right:-2,background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:12,fontWeight:700,borderRadius:999,padding:"1px 4px",fontFamily:'var(--nf)',border:`1px solid ${c.bg}`},children:"+"+(photos.length-1)})
  ]})
}
function GalleryViewer({photos,idx,onClose,onNav}){
  const getSrc=usePhotoSrc(photos||[]);
  const cur=(photos||[])[idx];
  // Pinch/double-tap/drag zoom, ported from the transaction-detail photo viewer (TxSht)
  // below -- this viewer previously had no zoom at all, so a photo attached before
  // saving (lending-diary proof photos) couldn't be zoomed in to check details, unlike
  // an already-saved expense's photos.
  const[zoom,sZoom]=useState(1);
  const pvRef=useRef(null),pvPend=useRef(null),pinchRef=useRef(null),tapRef=useRef(0),tapStartRef=useRef(null),dragRef=useRef(null);
  useEffect(()=>{sZoom(1)},[idx]);
  useEffect(()=>{const el=pvRef.current;if(el&&pvPend.current){el.scrollLeft=pvPend.current.l;el.scrollTop=pvPend.current.t;pvPend.current=null}},[zoom]);
  if(!cur)return null;
  const src=getSrc(cur);
  const clampZ=z=>Math.max(1,Math.min(5,z));
  const applyZoom=(nz,ax,ay)=>{nz=clampZ(+(+nz).toFixed(3));if(nz===zoom)return;const el=pvRef.current;if(el){const r=el.getBoundingClientRect();const cx=ax!=null?ax-r.left:r.width/2,cy=ay!=null?ay-r.top:r.height/2;const k=nz/zoom;pvPend.current={l:(el.scrollLeft+cx)*k-cx,t:(el.scrollTop+cy)*k-cy}}sZoom(nz)};
  const dblTap=(x,y)=>applyZoom(zoom>1.05?1:2.5,x,y);
  return o("div",{onClick:onClose,className:"fx f fc",style:{inset:0,background:"rgba(0,0,0,.92)",zIndex:60},children:[
    o("div",{onClick:e=>e.stopPropagation(),className:"f ia jb",style:{width:"100%",padding:"14px 14px 10px",flexShrink:0},children:[
      t("button",{onClick:onClose,style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:999,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",cursor:"pointer"},children:t(X,{size:20})}),
      o("div",{className:"f ia",style:{gap:8},children:[
        t("button",{onClick:()=>applyZoom(zoom-0.25),style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:999,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:22,lineHeight:1,cursor:"pointer"},children:t("span",{style:{marginTop:-2},children:"−"})}),
        t("span",{style:{color:"rgba(255,255,255,.85)",fontFamily:'var(--nf)',fontSize:12,minWidth:40,textAlign:"center"},children:Math.round(zoom*100)+"%"}),
        t("button",{onClick:()=>applyZoom(zoom+0.25),style:{background:"rgba(255,255,255,.15)",border:"none",borderRadius:999,width:36,height:36,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",fontSize:22,lineHeight:1,cursor:"pointer"},children:t("span",{style:{marginTop:-2},children:"+"})}),
      ]}),
      t("div",{style:{width:36}}),
    ]}),
    t("div",{ref:pvRef,onClick:e=>e.stopPropagation(),
      onTouchStart:ev=>{if(ev.touches.length===2){const a=ev.touches[0],b=ev.touches[1];pinchRef.current={d:Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY),z:zoom,moved:false}}else if(ev.touches.length===1){tapStartRef.current={x:ev.touches[0].clientX,y:ev.touches[0].clientY}}},
      onTouchMove:ev=>{const pc=pinchRef.current;if(pc&&ev.touches.length===2){const a=ev.touches[0],b=ev.touches[1];const dd=Math.hypot(a.clientX-b.clientX,a.clientY-b.clientY);if(Math.abs(dd-pc.d)>4)pc.moved=true;if(pc.moved)applyZoom(pc.z*dd/pc.d,(a.clientX+b.clientX)/2,(a.clientY+b.clientY)/2)}},
      onTouchEnd:ev=>{if(ev.touches.length>0)return;const wasPinch=pinchRef.current&&pinchRef.current.moved;pinchRef.current=null;if(wasPinch){tapRef.current=0;return}const t0=ev.changedTouches[0],st=tapStartRef.current;if(!t0||!st||Math.hypot(t0.clientX-st.x,t0.clientY-st.y)>12){tapRef.current=0;return}const now=Date.now();if(now-tapRef.current<320){tapRef.current=0;dblTap(t0.clientX,t0.clientY)}else tapRef.current=now},
      onMouseDown:ev=>{const el=pvRef.current;if(el&&zoom>1){dragRef.current={x:ev.clientX,y:ev.clientY,l:el.scrollLeft,t:el.scrollTop};ev.preventDefault()}},
      onMouseMove:ev=>{const dr=dragRef.current,el=pvRef.current;if(dr&&el){el.scrollLeft=dr.l-(ev.clientX-dr.x);el.scrollTop=dr.t-(ev.clientY-dr.y)}},
      onMouseUp:()=>{dragRef.current=null},onMouseLeave:()=>{dragRef.current=null},
      onDoubleClick:ev=>dblTap(ev.clientX,ev.clientY),
      style:{flex:1,minHeight:0,overflow:"auto",width:"100%",WebkitOverflowScrolling:"touch",touchAction:zoom>1?"pan-x pan-y":"none",overscrollBehavior:"contain",cursor:zoom>1?"grab":"zoom-in"},
      children:src?t("div",{style:{width:"max-content",minWidth:"100%",minHeight:"100%",display:"flex",alignItems:"center",justifyContent:"center"},children:t("img",{src,alt:"",draggable:false,style:zoom===1?{display:"block",maxWidth:"100vw",maxHeight:"calc(100dvh - 140px)",objectFit:"contain",pointerEvents:"none",userSelect:"none"}:{display:"block",width:Math.round(zoom*100)+"vw",height:"auto",pointerEvents:"none",userSelect:"none"}})}):t("div",{style:{color:"#fff",fontSize:13,height:"100%",display:"flex",alignItems:"center",justifyContent:"center"},children:"Loading…"})}),
    photos.length>1&&o("div",{onClick:e=>e.stopPropagation(),className:"f ia jc",style:{gap:16,padding:"10px 0 calc(env(safe-area-inset-bottom, 0px) + 12px)",flexShrink:0},children:[
      t("button",{onClick:()=>onNav((idx-1+photos.length)%photos.length),style:{background:"rgba(255,255,255,.12)",border:"none",color:"#fff",width:40,height:40,borderRadius:999,display:"flex",alignItems:"center",justifyContent:"center"},children:t(CL,{size:18,color:"#fff"})}),
      t("div",{style:{color:"#fff",fontFamily:'var(--nf)',fontSize:12,alignSelf:"center"},children:(idx+1)+" / "+photos.length}),
      t("button",{onClick:()=>onNav((idx+1)%photos.length),style:{background:"rgba(255,255,255,.12)",border:"none",color:"#fff",width:40,height:40,borderRadius:999,display:"flex",alignItems:"center",justifyContent:"center"},children:t(CR,{size:18,color:"#fff"})}),
    ]})
  ]})
}
function LendingDiary({data,onClose,onAddPerson,onUpdatePerson,onDeletePerson,onAddEntry,onDeleteEntry,onEditEntry}){
  const{ledger=[],currency}=data;
  const kindLabel=k=>k==="gave"?"Lent":k==="borrow"?"Borrowed":k==="repaid"?"Repaid":"Received";
  const cashOut=k=>k==="gave"||k==="repaid";// money leaving you (shown red, −)
  const[sel,sSel]=useState(null);
  const[addP,sAddP]=useState(false);const[pName,sPName]=useState("");const[pNote,sPNote]=useState("");const[pDue,sPDue]=useState("");const[pPhoto,sPPhoto]=useState(null);const pPhotoRef=useRef(null);
  const[entryFor,sEntryFor]=useState(null);const[editEntryId,sEditEntryId]=useState(null);const[eKind,sEKind]=useState("gave");const[eAmt,sEAmt]=useState("");const[eNote,sENote]=useState("");const[eDate,sEDate]=useState("");const[ePhotos,sEPhotos]=useState([]);const[gallery,sGallery]=useState(null);const photoRef=useRef(null);
  const[editP,sEditP]=useState(null);const[edName,sEdName]=useState("");const[edNote,sEdNote]=useState("");const[edDue,sEdDue]=useState("");const[edPhoto,sEdPhoto]=useState(null);const edPhotoRef=useRef(null);
  const[delP,sDelP]=useState(null);
  const[delEntry,sDelEntry]=useState(null);
  const[settledCollapsed,sSettledCollapsed]=useState(()=>!gSec("ldSettled",false));
  useEffect(()=>{sSec("ldSettled",!settledCollapsed)},[settledCollapsed]);
  const entryPhotoSrc=usePhotoSrc(ePhotos);
  const addAvatarSrc=usePhotoSrc(pPhoto?[pPhoto]:[]);
  const editAvatarSrc=usePhotoSrc(edPhoto?[edPhoto]:[]);
  const today=()=>new Date().toISOString().slice(0,10);
  const bal=p=>(p.entries||[]).reduce((s,e)=>s+((e.kind==="gave"||e.kind==="repaid")?e.amount:-e.amount),0);
  const overdue=p=>bal(p)>0.005&&p.dueDate&&p.dueDate<Date.now();
  const totOwed=ledger.reduce((s,p)=>{const b=bal(p);return s+(b>0?b:0)},0);
  const totYouOwe=ledger.reduce((s,p)=>{const b=bal(p);return s+(b<0?-b:0)},0);
  const sorted=[...ledger].sort((a,b)=>{const oa=overdue(a)?1:0,ob=overdue(b)?1:0;if(oa!==ob)return ob-oa;return Math.abs(bal(b))-Math.abs(bal(a))});
  const toSettle=sorted.filter(p=>Math.abs(bal(p))>0.005);
  const settledUp=sorted.filter(p=>Math.abs(bal(p))<=0.005);
  const personRow=p=>{const b=bal(p),bl=balLine(b),od=overdue(p);return o("button",{key:p.id,onClick:()=>sSel(p.id),className:"w100 act98 trc f ia jb",style:{background:c.sfg,borderRadius:14,border:`1px solid ${od?c.co:c.brs}`,padding:"14px 16px",gap:10,textAlign:"left"},children:[
    o("div",{className:"f ia",style:{gap:12,minWidth:0},children:[
      t(Avatar,{photo:p.photo,name:p.name,size:40,radius:11,fontSize:16}),
      o("div",{className:"minw0",children:[
        t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:p.name}),
        o("div",{className:"f ia",style:{gap:6,marginTop:2},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:bl.col},children:bl.txt}),
          p.dueDate&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:od?c.co:c.tm},children:"· "+(od?"⚠ ":"")+dueLabel(p)})
        ]})
      ]})
    ]}),
    t("div",{style:{fontFamily:"var(--nf)",fontSize:20,fontWeight:400,color:bl.col,flexShrink:0},children:fm(Math.abs(b),currency)})
  ]})};
  const selP=sel?ledger.find(p=>p.id===sel):null;
  const dueLabel=p=>{if(!p.dueDate)return null;const md=Math.ceil((p.dueDate-Date.now())/864e5);return md<0?`${Math.abs(md)}d overdue`:md===0?"due today":`due in ${md}d`};
  const photoPayload=p=>p?((p._idb||!p.data)?{id:p.id,name:p.name||null}:{id:p.id,name:p.name||null,data:p.data}):null;
  const openEntry=(pid,kind)=>{sEntryFor(pid);sEditEntryId(null);sEKind(kind);sEAmt("");sENote("");sEDate(today());sEPhotos([])};
  const openEditEntry=(pid,en)=>{sEntryFor(pid);sEditEntryId(en.id);sEKind(en.kind);sEAmt(String(en.amount));sENote(en.note||"");sEDate(new Date(en.date).toISOString().slice(0,10));sEPhotos(en.photos||[])};
  const addEntryPhotos=async fs2=>{const ls=[];for(const f of fs2){if(!f||!f.type||!f.type.startsWith("image/"))continue;const d2=await resizeImg(f,1200,0.75);const pid="lph_"+uid();let stored=false;try{await idbPutFile(pid,_dataUrlToBlob(d2));stored=true}catch(e3){}ls.push({id:pid,data:d2,name:f.name,_idb:stored})}sEPhotos(p=>[...p,...ls])};
  const removeEntryPhoto=pid2=>{idbDelFile(String(pid2));sEPhotos(ps2=>ps2.filter(x=>x.id!==pid2))};
  const pickAvatar=async(f,current,setter)=>{if(!f||!f.type||!f.type.startsWith("image/"))return;if(current&&current.id)idbDelFile(String(current.id));const d2=await resizeImg(f,600,0.75);const pid="lav_"+uid();let stored=false;try{await idbPutFile(pid,_dataUrlToBlob(d2));stored=true}catch(e3){}setter({id:pid,data:d2,name:f.name,_idb:stored})};
  const clearAvatar=(photo,setter)=>{if(photo&&photo.id)idbDelFile(String(photo.id));setter(null)};
  const balLine=(b)=>b>0.005?{txt:fm(b,currency)+" owes you",col:c.mt}:b<-0.005?{txt:fm(-b,currency)+" you owe",col:c.co}:{txt:"settled up",col:c.tm};
  // ---- DETAIL VIEW ----
  if(selP){const b=bal(selP),bl=balLine(b),od=overdue(selP);
    return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
      t(SH,{title:t("em",{children:selP.name}),onBack:()=>sSel(null),right:o("div",{className:"f ia",style:{gap:2},children:[
        t("button",{onClick:()=>{sEditP(selP);sEdName(selP.name);sEdNote(selP.note||"");sEdDue(selP.dueDate?new Date(selP.dueDate).toISOString().slice(0,10):"");sEdPhoto(selP.photo||null)},style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:6},children:t(Pencil,{size:15})}),
        t("button",{onClick:()=>sDelP(selP),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:6},children:t(Trash2,{size:15})})
      ]})}),
      o("div",{style:{background:`linear-gradient(135deg,${(b<-0.005?c.co:c.mt)}1f 0%,${c.sfg} 60%)`,borderRadius:20,border:`1px solid ${od?c.co:c.brs}`,padding:18,marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:b<-0.005?"You owe":"Owes you"}),
        t("div",{style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:300,marginTop:4,color:bl.col,letterSpacing:-1,lineHeight:1},children:fm(Math.abs(b),currency)}),
        o("div",{className:"f ia",style:{gap:8,marginTop:10,flexWrap:"wrap"},children:[
          selP.dueDate&&t(Pl,{col:od?c.co:c.td,children:(od?"⚠ ":"")+dueLabel(selP)}),
          selP.note&&t("div",{style:{fontSize:12,color:c.td},children:selP.note})
        ]})
      ]}),
      o("div",{style:{marginBottom:16},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Lending · they owe you"}),
        o("div",{className:"g g2",style:{gap:10,marginBottom:12},children:[
          t("button",{onClick:()=>openEntry(selP.id,"gave"),className:"act98 tr",style:{padding:"13px 0",background:c.co+"22",color:c.co,border:`1px solid ${c.co}55`,borderRadius:12,fontWeight:600,fontSize:13},children:"− Lent"}),
          t("button",{onClick:()=>openEntry(selP.id,"got"),className:"act98 tr",style:{padding:"13px 0",background:c.mt+"22",color:c.mt,border:`1px solid ${c.mt}55`,borderRadius:12,fontWeight:600,fontSize:13},children:"+ Received"})
        ]}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Borrowing · you owe them"}),
        o("div",{className:"g g2",style:{gap:10},children:[
          t("button",{onClick:()=>openEntry(selP.id,"borrow"),className:"act98 tr",style:{padding:"13px 0",background:c.mt+"22",color:c.mt,border:`1px solid ${c.mt}55`,borderRadius:12,fontWeight:600,fontSize:13},children:"+ Borrowed"}),
          t("button",{onClick:()=>openEntry(selP.id,"repaid"),className:"act98 tr",style:{padding:"13px 0",background:c.co+"22",color:c.co,border:`1px solid ${c.co}55`,borderRadius:12,fontWeight:600,fontSize:13},children:"− Repaid"})
        ]})
      ]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"History"}),
      (selP.entries||[]).length===0?t("div",{style:{fontSize:13,color:c.tm,textAlign:"center",padding:"24px 0",background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`},children:"No entries yet. Use the buttons above."}):t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:[...(selP.entries||[])].sort((a,b2)=>b2.date-a.date).map(en=>o("div",{key:en.id,className:"f ia jb",style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"12px 14px",gap:8},children:[
        o("div",{className:"f1 f ia minw0",style:{gap:10},children:[
          (en.photos&&en.photos.length>0)&&t(PhotoThumb,{photos:en.photos,size:38,onClick:()=>sGallery({photos:en.photos,idx:0})}),
          o("div",{className:"minw0",children:[
            t("div",{style:{fontSize:13,color:c.tx,fontWeight:500},children:kindLabel(en.kind)}),
            t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:new Date(en.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})+(en.note?" · "+en.note:"")})
          ]})
        ]}),
        o("div",{className:"f ia",style:{gap:2,flexShrink:0},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:cashOut(en.kind)?c.co:c.mt,marginRight:6},children:(cashOut(en.kind)?"−":"+")+fm(en.amount,currency)}),
          // Edit/delete are separate 36px targets with their own hit area, not bare 13px
          // icons a few px apart -- those were easy to mis-tap, hitting delete (with no
          // confirmation, until the sheet below) when reaching for edit.
          t("button",{"aria-label":"Edit entry",onClick:()=>openEditEntry(selP.id,en),className:"act90 trt",style:{width:36,height:36,borderRadius:10,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Pencil,{size:14})}),
          t("button",{"aria-label":"Delete entry",onClick:()=>sDelEntry({pid:selP.id,en}),className:"act90 trt",style:{width:36,height:36,borderRadius:10,background:c.sf2,border:`1px solid ${c.brs}`,color:c.co,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(X,{size:14})})
        ]})
      ]}))}),
      entryFor&&t(Sht,{onClose:()=>{sEntryFor(null);sEditEntryId(null)},footer:t("button",{disabled:!parseFloat(eAmt)||parseFloat(eAmt)<=0,onClick:()=>{try{const orig=selP&&editEntryId&&(selP.entries||[]).find(x=>x.id===editEntryId);((orig&&orig.photos)||[]).forEach(op=>{if(op&&op.id&&!ePhotos.some(p2=>p2.id===op.id))idbDelFile(String(op.id))})}catch(err){}const payload={kind:eKind,amount:parseFloat(eAmt),note:eNote,date:eDate?new Date(eDate).getTime():Date.now(),photos:ePhotos.map(photoPayload)};if(editEntryId)onEditEntry(entryFor,editEntryId,payload);else onAddEntry(entryFor,payload);sEntryFor(null);sEditEntryId(null)},className:"w100 act98 tr",style:{padding:"14px 0",background:parseFloat(eAmt)?c.ac:c.sf2,color:parseFloat(eAmt)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(eAmt)?`${editEntryId?"Save":"Add"} ${kindLabel(eKind)} ${cashOut(eKind)?"−":"+"}${fm(parseFloat(eAmt),currency)}`:"Enter an amount"}),children:o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:14},children:editEntryId?"Edit entry":"Add entry"}),
        // Grouped under the same two headers the detail-view action buttons use, instead
        // of a flat 4-up grid -- picking blind between "Lent"/"Received"/"Borrowed"/"Repaid"
        // with no grouping is exactly the kind of thing that's easy to get wrong, especially
        // when re-selecting a kind while editing an entry you didn't create moments ago.
        o("div",{style:{marginBottom:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Lending · they owe you"}),
          o("div",{className:"g g2",style:{gap:8,marginBottom:10},children:[["gave","Lent (−)",c.co],["got","Received (+)",c.mt]].map(([k,lbl,col])=>t("button",{key:k,onClick:()=>sEKind(k),className:"act95 tr",style:{padding:"11px 0",background:eKind===k?col+"22":c.sf2,color:eKind===k?col:c.td,border:`1px solid ${eKind===k?col:c.brs}`,borderRadius:10,fontSize:13,fontWeight:600},children:lbl}))}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Borrowing · you owe them"}),
          o("div",{className:"g g2",style:{gap:8},children:[["borrow","Borrowed (+)",c.mt],["repaid","Repaid (−)",c.co]].map(([k,lbl,col])=>t("button",{key:k,onClick:()=>sEKind(k),className:"act95 tr",style:{padding:"11px 0",background:eKind===k?col+"22":c.sf2,color:eKind===k?col:c.td,border:`1px solid ${eKind===k?col:c.brs}`,borderRadius:10,fontSize:13,fontWeight:600},children:lbl}))}),
        ]}),
        t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:14,lineHeight:1.5},children:eKind==="gave"?"Money you lent / paid them → increases what they owe you":eKind==="got"?"Money they paid back → decreases what they owe you":eKind==="borrow"?"Money you borrowed from them → increases what you owe them":"Money you paid back to them → decreases what you owe them"}),
        o("div",{style:{marginBottom:14,textAlign:"center"},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Amount"}),
          o("div",{className:"f ib jc",style:{gap:4},children:[
            t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:currency}),
            t("input",{type:"text",inputMode:"decimal",value:eAmt,onChange:e=>sEAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:{fontFamily:'var(--nf)',fontSize:38,fontWeight:300,background:"transparent",border:"none",outline:"none",color:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}})
          ]})
        ]}),
        o("div",{style:{marginBottom:14},children:t(FI,{label:"Note (optional)",value:eNote,onChange:sENote,placeholder:"e.g., lunch, cash"})}),
        o("div",{style:{marginBottom:16},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Date"}),t("input",{type:"date",value:eDate,max:today(),onChange:e=>sEDate(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]}),
        o("div",{style:{marginBottom:18},children:[
          o("div",{className:"f jb",style:{marginBottom:6,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:[t("span",{children:"Proof photos (optional)"}),t("span",{children:ePhotos.length>0&&`${ePhotos.length} attached`})]}),
          t("input",{ref:photoRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:e=>{addEntryPhotos(Array.from(e.target.files||[]));e.target.value=""}}),
          ePhotos.length===0?o("button",{onClick:()=>photoRef.current?.click(),className:"w100 f ia jc act98 trt",style:{gap:8,padding:"16px 0",border:`1px dashed ${c.br}`,borderRadius:12,color:c.td,fontSize:13,background:"transparent"},children:[t(Camera,{size:14})," Tap to add photo(s)"]}):t("div",{className:"f sx",style:{gap:8,paddingBottom:4,overflowX:"auto"},children:[...ePhotos.map((p,pi)=>o("div",{key:p.id,style:{flexShrink:0,position:"relative",width:80,height:80,borderRadius:10,overflow:"hidden",border:`1px solid ${c.brs}`},children:[entryPhotoSrc(p)?t("img",{src:entryPhotoSrc(p),alt:"",onClick:()=>sGallery({photos:ePhotos,idx:pi}),style:{width:"100%",height:"100%",objectFit:"cover",cursor:"pointer"}}):t("div",{style:{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:c.sf2,fontSize:20},children:"📷"}),t("button",{onClick:()=>removeEntryPhoto(p.id),style:{position:"absolute",top:3,right:3,width:20,height:20,borderRadius:6,background:"rgba(0,0,0,.7)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"},children:t(X,{size:11})})]})),t("button",{key:"add",onClick:()=>photoRef.current?.click(),className:"act95 trt",style:{flexShrink:0,width:80,height:80,borderRadius:10,border:`1px dashed ${c.br}`,background:"transparent",display:"flex",alignItems:"center",justifyContent:"center",color:c.tm},children:t(Plus,{size:20})})]})
        ]}),
      ]})}),
      editP&&t(Sht,{onClose:()=>sEditP(null),children:o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:14},children:"Edit person"}),
        o("div",{style:{display:"flex",justifyContent:"center",marginBottom:16},children:[
          t("input",{ref:edPhotoRef,type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{pickAvatar(e.target.files&&e.target.files[0],edPhoto,sEdPhoto);e.target.value=""}}),
          o("div",{onClick:()=>edPhotoRef.current&&edPhotoRef.current.click(),style:{position:"relative",cursor:"pointer"},children:[
            edPhoto?t("img",{src:editAvatarSrc(edPhoto),alt:"",style:{width:72,height:72,borderRadius:999,objectFit:"cover",border:`1px solid ${c.brs}`}}):t("div",{style:{width:72,height:72,borderRadius:999,background:c.sf2,border:`1px dashed ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Camera,{size:22,color:c.tm})}),
            edPhoto&&t("button",{onClick:e=>{e.stopPropagation();clearAvatar(edPhoto,sEdPhoto)},style:{position:"absolute",top:-2,right:-2,width:22,height:22,borderRadius:999,background:c.co,border:`2px solid ${c.bg}`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"},children:t(X,{size:11})})
          ]})
        ]}),
        o("div",{style:{marginBottom:14},children:t(FI,{label:"Name",value:edName,onChange:sEdName,placeholder:"Name"})}),
        o("div",{style:{marginBottom:14},children:t(FI,{label:"Note (optional)",value:edNote,onChange:sEdNote,placeholder:"e.g., colleague"})}),
        o("div",{style:{marginBottom:20},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Remind me by (optional)"}),t("input",{type:"date",value:edDue,onChange:e=>sEdDue(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]}),
        t("button",{onClick:()=>{onUpdatePerson(editP.id,{name:edName,note:edNote,dueDate:edDue?new Date(edDue).getTime():null,photo:photoPayload(edPhoto)});sEditP(null)},className:"w100 act98 tr",style:{padding:"14px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:"Save changes"})
      ]})}),
      delP&&t(Sht,{onClose:()=>sDelP(null),children:o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:8},children:`Delete ${delP.name}?`}),
        t("div",{style:{fontSize:13,color:c.td,marginBottom:20,lineHeight:1.5},children:"This removes the person and their whole history. This can't be undone."}),
        o("div",{className:"f",style:{gap:10},children:[
          t("button",{onClick:()=>sDelP(null),className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),
          t("button",{onClick:()=>{onDeletePerson(delP.id);sDelP(null);sSel(null)},className:"f1 act98 tr",style:{padding:"13px 0",background:c.co,color:"#0a0a0a",border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:"Delete"})
        ]})
      ]})}),
      delEntry&&t(Sht,{onClose:()=>sDelEntry(null),children:o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:8},children:"Delete this entry?"}),
        t("div",{style:{fontSize:13,color:c.td,marginBottom:20,lineHeight:1.5},children:`${kindLabel(delEntry.en.kind)} ${fm(delEntry.en.amount,currency)} on ${new Date(delEntry.en.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})}. This can't be undone.`}),
        o("div",{className:"f",style:{gap:10},children:[
          t("button",{onClick:()=>sDelEntry(null),className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),
          t("button",{onClick:()=>{onDeleteEntry(delEntry.pid,delEntry.en.id);sDelEntry(null)},className:"f1 act98 tr",style:{padding:"13px 0",background:c.co,color:"#0a0a0a",border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:"Delete"})
        ]})
      ]})}),
      gallery&&t(GalleryViewer,{photos:gallery.photos,idx:gallery.idx,onClose:()=>sGallery(null),onNav:i=>sGallery(g=>({...g,idx:i}))}),
    ]});
  }
  // ---- LIST VIEW ----
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Lending Diary"}),onBack:onClose,right:t("button",{onClick:()=>{sAddP(true);sPName("");sPNote("");sPDue("");sPPhoto(null)},className:"act95 trt",style:{padding:"8px 13px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:12,fontWeight:600,border:"none"},children:"+ Person"})}),
    ledger.length===0?t(ES,{title:t("em",{children:"Your diary is empty"}),subtitle:"Track who owes you and who you owe. Add a person, then log money you lend, borrow, or pay back — the running balance does the rest.",cta:"Add a person",onCta:()=>{sAddP(true);sPName("");sPNote("");sPDue("");sPPhoto(null)}}):o(Fragment,{children:[
      o("div",{className:"g g2",style:{gap:10,marginBottom:16},children:[
        o("div",{style:{background:`linear-gradient(135deg,${c.mt}1f 0%,${c.sfg} 60%)`,borderRadius:16,border:`1px solid ${c.brs}`,padding:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Owed to you"}),
          t("div",{style:{fontFamily:"var(--nf)",fontSize:26,fontWeight:300,marginTop:4,color:c.mt,letterSpacing:-.5,lineHeight:1},children:fm(totOwed,currency)})
        ]}),
        o("div",{style:{background:`linear-gradient(135deg,${c.co}1f 0%,${c.sfg} 60%)`,borderRadius:16,border:`1px solid ${c.brs}`,padding:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"You owe"}),
          t("div",{style:{fontFamily:"var(--nf)",fontSize:26,fontWeight:300,marginTop:4,color:c.co,letterSpacing:-.5,lineHeight:1},children:fm(totYouOwe,currency)})
        ]})
      ]}),
      toSettle.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:`To be settled · ${toSettle.length}`}),
      toSettle.length>0&&t("div",{style:{display:"flex",flexDirection:"column",gap:10,marginBottom:settledUp.length>0?22:0},children:toSettle.map(personRow)}),
      settledUp.length>0&&o(Fragment,{children:[
        t("button",{onClick:()=>sSettledCollapsed(v=>!v),className:"act95 tr",style:{background:"transparent",border:"none",color:c.tm,fontFamily:'var(--nf)',fontSize:12,marginBottom:8,padding:0,display:"flex",alignItems:"center",gap:6},children:`✓ Settled up · ${settledUp.length} ${settledCollapsed?"▶":"▼"}`}),
        !settledCollapsed&&t("div",{style:{display:"flex",flexDirection:"column",gap:10,opacity:.7},children:settledUp.map(personRow)}),
      ]}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:14,lineHeight:1.5,textAlign:"center"},children:"Record-only — this diary doesn't change your account balances."})
    ]}),
    addP&&t(Sht,{onClose:()=>sAddP(false),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:14},children:"Add a person"}),
      o("div",{style:{display:"flex",justifyContent:"center",marginBottom:16},children:[
        t("input",{ref:pPhotoRef,type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{pickAvatar(e.target.files&&e.target.files[0],pPhoto,sPPhoto);e.target.value=""}}),
        o("div",{onClick:()=>pPhotoRef.current&&pPhotoRef.current.click(),style:{position:"relative",cursor:"pointer"},children:[
          pPhoto?t("img",{src:addAvatarSrc(pPhoto),alt:"",style:{width:72,height:72,borderRadius:999,objectFit:"cover",border:`1px solid ${c.brs}`}}):t("div",{style:{width:72,height:72,borderRadius:999,background:c.sf2,border:`1px dashed ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Camera,{size:22,color:c.tm})}),
          pPhoto&&t("button",{onClick:e=>{e.stopPropagation();clearAvatar(pPhoto,sPPhoto)},style:{position:"absolute",top:-2,right:-2,width:22,height:22,borderRadius:999,background:c.co,border:`2px solid ${c.bg}`,display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"},children:t(X,{size:11})})
        ]})
      ]}),
      o("div",{style:{marginBottom:14},children:t(FI,{label:"Name",value:pName,onChange:sPName,placeholder:"e.g., Rahul"})}),
      o("div",{style:{marginBottom:14},children:t(FI,{label:"Note (optional)",value:pNote,onChange:sPNote,placeholder:"e.g., flatmate"})}),
      o("div",{style:{marginBottom:20},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Remind me by (optional)"}),t("input",{type:"date",value:pDue,onChange:e=>sPDue(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]}),
      t("button",{disabled:!pName.trim(),onClick:()=>{const id=onAddPerson({name:pName,note:pNote,dueDate:pDue?new Date(pDue).getTime():null,photo:photoPayload(pPhoto)});sAddP(false);sPPhoto(null);if(id)sSel(id)},className:"w100 act98 tr",style:{padding:"14px 0",background:pName.trim()?c.ac:c.sf2,color:pName.trim()?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:"Add person"})
    ]})})
  ]});
}


// "Lent to someone?" on quick forms: pick a person from the diary or add a new one.
// value: null or {personId or null, name, amt (text; "" = the whole amount)}
const lendOk=(v,total)=>!v||!!(v.personId||(v.name||"").trim())&&(v.amt===""||parseFloat(v.amt)>0&&parseFloat(v.amt)<=total+.005);
const lendOf=(v,total)=>v&&{personId:v.personId||null,name:(v.name||"").trim(),amount:v.amt===""?total:parseFloat(v.amt)};
function LendPick({data,total,value:v,onChange,only}){
  const ppl=useMemo(()=>{const at=p=>Math.max(p.createdAt||0,...(p.entries||[]).map(e=>e.date||0));return[...(data.ledger||[])].sort((a,b)=>at(b)-at(a))},[data.ledger]),[all,sAll]=useState(false);
  const inp={width:"100%",boxSizing:"border-box",minHeight:44,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px",color:c.tx,fontSize:16,outline:"none",fontFamily:"var(--tf)"};
  const pick=p=>onChange({amt:"",...(v||{}),personId:p?p.id:null,name:p?p.name:""}),chip=(key,on,l,f)=>t("button",{key,role:"radio","aria-checked":on,onClick:f,className:"act95 trt tru",
    style:{maxWidth:190,minHeight:44,padding:"0 14px",borderRadius:999,border:`1px solid ${on?c.ac:c.brs}`,background:on?c.ac+"1f":c.sfg,color:on?c.ac:c.tx,fontSize:15,fontWeight:on?600:500},children:l});
  const amt=v?v.amt===""?total:parseFloat(v.amt)||0:0;
  return o("div",{"data-lend":"pick",style:{marginTop:only?0:14,background:c.sf2,borderRadius:14,padding:"4px 14px 4px"},children:[
    !only&&o("button",{role:"switch","aria-checked":!!v,onClick:()=>onChange(v?null:{personId:ppl[0]?ppl[0].id:null,name:ppl[0]?ppl[0].name:"",amt:""}),className:"w100 f ia trt",style:{gap:12,minHeight:52,background:"transparent",border:"none",color:"inherit",textAlign:"left"},children:[
      t("span",{style:{color:c.gd,display:"flex"},children:t(IcUsers,{size:20})}),
      o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Lent to someone?"}),t("div",{style:{fontSize:13,color:c.tm},children:"Adds it to the Lending Diary"})]}),
      t("span",{"aria-hidden":"true",style:{width:44,height:26,borderRadius:99,background:v?c.ac:c.br,position:"relative",flexShrink:0,transition:"background .2s"},children:t("span",{style:{position:"absolute",top:3,left:v?21:3,width:20,height:20,borderRadius:99,background:"#fff",transition:"left .2s"}})})]}),
    v&&o("div",{style:{padding:"8px 0 10px"},children:[
      o("div",{role:"radiogroup","aria-label":"Person",className:"f",style:{gap:8,flexWrap:"wrap"},children:[...(all?ppl:ppl.slice(0,5)).map(p=>chip(p.id,v.personId===p.id,p.name||"Unnamed",()=>pick(p))),
        !all&&ppl.length>5&&chip("all",false,`All ${ppl.length}`,()=>sAll(true)),chip("new",!v.personId,"+ New person",()=>pick(null))]}),
      !v.personId&&t("input",{"aria-label":"New person's name",value:v.name,placeholder:"Name",onChange:e=>onChange({...v,name:e.target.value.slice(0,40)}),style:{...inp,marginTop:10}}),
      o("label",{style:{display:"block",fontSize:13,color:c.tm,marginTop:10},children:["Amount lent",t("input",{"aria-label":"Amount lent",value:v.amt,inputMode:"decimal",placeholder:String(total||""),onChange:e=>onChange({...v,amt:e.target.value.replace(/[^\d.]/g,"")}),style:{...inp,marginTop:4,fontFamily:"var(--nf)"}})]}),
      t("div",{role:"status",style:{fontSize:13,color:amt>total+.005?c.ro:c.td,marginTop:8},children:amt>total+.005?"More than the amount paid.":amt>=total?"The whole amount comes back to you.":`Your own share: ${fm(total-amt,data.currency)}`})]})]});
}
