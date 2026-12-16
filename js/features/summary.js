// === SUMMARY (tab: pulse, quick actions, deck cards, needs attention, quick look, timeline, insights) ===
// Numbers come from summary-data.js. Tapping anything opens the screen it comes from.
const sumPanel=x=>({background:c.sfg,borderRadius:18,border:`1px solid ${c.aurora?"transparent":c.brs}`,boxShadow:cardSh(),...(x||{})});
const sumTone=k=>c[k]||c.ac;
const sumSec=(title,link,onLink)=>o("div",{className:"f ia jb",style:{margin:"20px 2px 10px",gap:10},children:[
  t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:700,color:c.tx},children:title}),
  link&&t("button",{onClick:onLink,className:"act95 trt",style:{background:"none",border:"none",padding:"4px 0",fontSize:13,fontWeight:600,color:c.ac,flexShrink:0},children:link})]});
const sumIconBtn=(label,icon,onClick,on)=>t("button",{onClick,"aria-label":label,title:label,className:"act90 trt f ia jc",style:{width:38,height:38,borderRadius:999,background:on?c.ac+"26":c.sfg,
  border:`1px solid ${c.aurora?"transparent":c.brs}`,boxShadow:cardSh(),color:on?c.ac:c.td,flexShrink:0},children:t(icon,{size:17})});
const sumChip=(on,label,onClick,key)=>t("button",{key,onClick,"aria-pressed":on,className:"act95 trt",style:{flexShrink:0,padding:"7px 13px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:on?c.ac+"26":c.sf2,color:on?c.ac:c.td},children:label});

// Draws the period's key numbers on a gradient card and shares it (or downloads it where sharing files isn't supported).
async function sumShare(S,cards){
  const W=1080,H=1350,cv=document.createElement("canvas");cv.width=W;cv.height=H;const x=cv.getContext("2d"),F="Inter, system-ui, sans-serif";
  const g=x.createLinearGradient(0,0,W,H);g.addColorStop(0,"#4F66E8");g.addColorStop(.55,"#6A52E6");g.addColorStop(1,"#A84AD2");x.fillStyle=g;x.fillRect(0,0,W,H);
  x.fillStyle="#fff";x.font=`700 68px ${F}`;x.fillText("My money",80,150);x.globalAlpha=.85;x.font=`500 40px ${F}`;x.fillText(S.label,80,215);x.globalAlpha=1;
  const w=cards.find(k=>k.id==="wealth"),kept=S.now.income-S.now.spent;
  const rows=[["Spent",fm(S.now.spent,S.cu)],S.now.income>0&&["Income",fm(S.now.income,S.cu)],S.now.income>0&&["Kept",fm(kept,S.cu)],S.safe&&["Safe to spend today",fm(Math.max(0,S.safe.val),S.cu)],w&&["Net worth",fm(w.value,S.cu)]].filter(Boolean);
  rows.forEach(([l,v],i)=>{const y=290+i*170;x.fillStyle="rgba(255,255,255,.16)";if(x.roundRect){x.beginPath();x.roundRect(64,y,W-128,140,32);x.fill()}else x.fillRect(64,y,W-128,140);
    x.fillStyle="#fff";x.globalAlpha=.85;x.font=`500 34px ${F}`;x.fillText(l,104,y+56);x.globalAlpha=1;x.font=`700 54px ${F}`;x.fillText(v,104,y+116)});
  x.globalAlpha=.7;x.font=`500 30px ${F}`;x.fillText("Expense Tracker Pro",80,H-70);x.globalAlpha=1;
  const blob=await new Promise(r=>cv.toBlob(r,"image/png"));if(!blob)return;
  const file=new File([blob],"summary.png",{type:"image/png"});
  try{if(navigator.canShare&&navigator.canShare({files:[file]})){await navigator.share({files:[file],title:"My money"});return}}catch(e){if(e&&e.name==="AbortError")return}
  const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="summary.png";document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),4000);
}

// One card in the swipeable deck. Front: the headline; back: a six-period trend or a list.
function SumDeckCard({k,acc,flipped,onFlip,onOpen,M,hide}){
  const AU=!!c.aurora,soft=AU?"rgba(255,255,255,.2)":c.sf2,cu=k.cu;
  const hasBack=!!(k.bars||(k.rows&&k.rows.length));
  const head=o("div",{className:"f ia jb",style:{gap:8},children:[
    t("span",{className:"tru minw0",style:{fontSize:13,fontWeight:600,color:c.td},children:k.label}),
    hasBack&&t("button",{onClick:e=>{e.stopPropagation();onFlip()},"aria-label":flipped?"Show summary":"Show details",className:"act95 trt",style:{flexShrink:0,fontSize:12,fontWeight:600,
      padding:"4px 10px",borderRadius:999,border:"none",background:soft,color:c.td},children:flipped?"Back":(k.bars?"Trend":"Details")+" ↻"})]});
  let body;
  if(!flipped){
    const val=k.text!=null?t("span",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:hide&&/\d/.test(k.text)?"••••":k.text})
      :o("span",{className:"f ib",style:{flexWrap:"wrap",columnGap:6,rowGap:0,minWidth:0},children:[
        k.valuePre&&t("span",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx,maxWidth:"100%"},children:k.valuePre}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,letterSpacing:-1,lineHeight:1.1,color:c.tx},children:hide?cu+"••••":t(Amt,{v:k.value,cu})}),
        k.valueSuffix&&t("span",{style:{fontSize:15,fontWeight:600,color:c.td},children:k.valueSuffix.trim()})]});
    body=o(Fragment,{children:[
      t("div",{style:{marginTop:6},children:val}),
      k.sub&&t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.35},children:hide?k.sub.replace(/[₹$€£]\s?[\d,.]+[kLCr]*/g,"••••"):k.sub}),
      k.pct!=null&&t("div",{style:{height:6,borderRadius:9,background:soft,marginTop:10,overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.max(2,Math.min(100,k.pct))+"%",borderRadius:9,background:AU?"#fff":acc}})}),
      k.tiles&&k.tiles.length>0&&o("div",{className:"g",style:{gridTemplateColumns:`repeat(${Math.min(3,k.tiles.length)},minmax(0,1fr))`,gap:8,marginTop:12},children:k.tiles.map(([l,v],i)=>o("div",
        {key:i,style:{background:soft,border:AU?"1px solid rgba(255,255,255,.24)":`1px solid ${c.brs}`,borderRadius:12,padding:"8px 10px",minWidth:0},children:[
        t("div",{className:"tru",style:{fontSize:12,color:c.td},children:l}),t("div",{className:"tru",style:{fontSize:15,fontWeight:700,color:c.tx,marginTop:2},children:hide&&/[₹$€£]/.test(v)?"••••":v})]}))})]});
  }else if(k.bars){
    const mx=Math.max(1,...k.bars.map(b=>b.v));
    body=o("div",{children:[t("div",{style:{fontSize:12,color:c.td,marginTop:4},children:"Last six periods"}),
      o("div",{className:"f",style:{alignItems:"flex-end",gap:8,height:104,marginTop:10},children:k.bars.map((b,i)=>o("div",{key:i,className:"f fc ia",style:{flex:1,gap:4,minWidth:0,justifyContent:"flex-end",height:"100%"},children:[
        t("div",{className:"tru",style:{fontSize:12,color:c.td,maxWidth:"100%"},children:hide?"":sumK(b.v,cu)}),
        t("div",{style:{width:"100%",maxWidth:28,height:Math.max(3,b.v/mx*64),borderRadius:6,background:i===k.bars.length-1?(AU?"#fff":acc):soft}}),
        t("div",{style:{fontSize:12,color:c.td},children:b.l})]}))})]});
  }else{
    body=t("div",{style:{marginTop:6},children:k.rows.slice(0,5).map(([l,v,s],i)=>o("div",{key:i,className:"f ia jb",style:{gap:8,padding:"6px 0",borderTop:i?`1px solid ${AU?"rgba(255,255,255,.18)":c.brs}`:"none"},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,fontWeight:600,color:c.tx},children:l}),s&&t("div",{className:"tru",style:{fontSize:12,color:c.td},children:s})]}),
      t("span",{style:{fontSize:13,fontWeight:700,color:c.tx,flexShrink:0},children:hide?"••••":v})]}))});
  }
  return o("div",{role:"button",tabIndex:0,onClick:onOpen,onKeyDown:e=>{if(e.key==="Enter")onOpen()},"data-sum-card":k.id,className:(AU?"au-hero ":"")+"act99 trt",
    style:{flex:"0 0 calc(100% - 26px)",scrollSnapAlign:"start",minWidth:0,minHeight:206,borderRadius:22,padding:16,cursor:"pointer",display:"flex",flexDirection:"column",
      background:AU?undefined:`linear-gradient(145deg,${acc}2e 0%,${c.sfg} 62%)`,border:AU?undefined:`1px solid ${acc}40`,boxShadow:AU?undefined:cardSh()},children:[head,body]});
}

// Needs-attention row: swipe left for Snooze and Dismiss; the action button does the job in one tap.
function SumSwipe({it,first,onRun,onSnooze,onDismiss}){
  const[x,sX]=useState(0),st=useRef(null),[drag,sDrag]=useState(false);
  const down=e=>{st.current={x0:e.clientX,y0:e.clientY,base:x,on:false}};
  const move=e=>{const s=st.current;if(!s)return;const dx=e.clientX-s.x0;if(!s.on&&Math.abs(dx)>8&&Math.abs(dx)>Math.abs(e.clientY-s.y0)){s.on=true;sDrag(true)}if(s.on)sX(Math.max(-150,Math.min(0,s.base+dx)))};
  const moved=useRef(0);
  const up=()=>{const s=st.current;st.current=null;sDrag(false);if(s&&s.on){moved.current=Date.now();sX(v=>v<-60?-150:0)}};
  // A drag that ends on the action button must not also press it.
  const noTap=e=>{if(Date.now()-moved.current<350){e.stopPropagation();e.preventDefault()}};
  const tone=sumTone(it.tone);
  const sb=(label,bg,fg,fn)=>t("button",{onClick:fn,tabIndex:x?0:-1,className:"act95",style:{width:75,border:"none",background:bg,color:fg,fontSize:13,fontWeight:700},children:label});
  return o("div",{style:{position:"relative",overflow:"hidden",borderTop:first?"none":`1px solid ${c.brs}`},children:[
    o("div",{className:"f",style:{position:"absolute",right:0,top:0,bottom:0},children:[sb("Snooze",c.sf2,c.tx,onSnooze),sb("Dismiss",c.co,c.onAc||"#0a0a0a",onDismiss)]}),
    o("div",{onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,onClickCapture:noTap,className:"f ia",style:{gap:12,padding:"11px 14px",background:c.sfg,position:"relative",transform:`translateX(${x}px)`,transition:drag?"none":"transform .2s",touchAction:"pan-y"},children:[
      t("div",{"aria-hidden":true,className:"f ia jc",style:{width:36,height:36,borderRadius:11,background:tone+"22",fontSize:17,flexShrink:0},children:it.ic}),
      o("div",{className:"minw0 f1",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx,lineHeight:1.3},children:it.title}),t("div",{style:{fontSize:13,color:c.td,marginTop:1,lineHeight:1.35},children:it.sub})]}),
      t("button",{onClick:()=>onRun(it.act),className:"act95 trt",style:{flexShrink:0,padding:"7px 12px",borderRadius:999,border:"none",fontSize:13,fontWeight:700,
        background:it.act.kind==="card"||it.act.kind==="paid"?c.ac:c.sf2,color:it.act.kind==="card"||it.act.kind==="paid"?(c.onAc||"#0a0a0a"):c.tx},children:it.act.label})]})]});
}

// Customise: turn sections, deck cards and tiles on or off; move sections and cards with the arrows.
function SumCustomise({L,setL,onClose,goneN}){
  const sw=(on,fn,label)=>t("button",{role:"switch","aria-checked":on,"aria-label":label,onClick:fn,className:"trt",style:{width:44,height:26,borderRadius:99,border:"none",background:on?c.ac:c.sf2,
    position:"relative",flexShrink:0},children:t("span",{style:{position:"absolute",top:3,left:on?21:3,width:20,height:20,borderRadius:99,background:"#fff",transition:"left .2s",boxShadow:"0 1px 3px rgba(0,0,0,.3)"}})});
  const ar=(lbl,dis,fn)=>t("button",{onClick:fn,disabled:dis,"aria-label":lbl,className:"act90",style:{width:32,height:32,borderRadius:10,border:"none",background:c.sf2,color:c.td,opacity:dis?.35:1,fontSize:15,flexShrink:0},children:lbl.startsWith("Move up")?"↑":"↓"});
  const mv=(arr,i,d)=>{const a=[...arr],j=i+d;[a[i],a[j]]=[a[j],a[i]];return a};
  const tog=(arr,id)=>arr.includes(id)?arr.filter(x=>x!==id):[...arr,id];
  const list=(ids,names,offKey,orderKey)=>t("div",{style:sumPanel({padding:"2px 12px"}),children:ids.map((id,i)=>{const nm=(names.find(x=>x[0]===id)||[])[1]||id;return o("div",{key:id,className:"f ia",style:{gap:8,padding:"10px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
    t("span",{className:"f1 minw0",style:{fontSize:15,color:c.tx},children:nm}),
    orderKey&&ar("Move up "+nm,i===0,()=>setL({[orderKey]:mv(ids,i,-1)})),orderKey&&ar("Move down "+nm,i===ids.length-1,()=>setL({[orderKey]:mv(ids,i,1)})),
    sw(!L[offKey].includes(id),()=>setL({[offKey]:tog(L[offKey],id)}),nm)]})})});
  const hd=x=>t("div",{style:{fontSize:13,fontWeight:600,color:c.tm,margin:"16px 2px 8px"},children:x});
  return t(Sht,{onClose,children:o("div",{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Customise summary"}),
    t("div",{style:{fontSize:13,color:c.td,marginTop:4},children:"Turn parts on or off and use the arrows to reorder."}),
    hd("Sections"),list(L.order,SUM_SECTIONS,"off","order"),
    hd("Deck cards"),list(L.cards,SUM_CARDS,"cardsOff","cards"),
    hd("Quick look tiles"),list(SUM_TILES.map(x=>x[0]),SUM_TILES,"tilesOff"),
    o("div",{className:"f",style:{gap:10,marginTop:16,flexWrap:"wrap"},children:[
      goneN>0&&t("button",{onClick:()=>setL({gone:{},snooze:{}}),className:"act95",style:{flex:"1 1 160px",padding:"12px",borderRadius:14,border:"none",background:c.sf2,color:c.tx,fontSize:15,fontWeight:600},children:`Bring back ${goneN} hidden alert${goneN===1?"":"s"}`}),
      t("button",{onClick:()=>setL({order:null,off:[],cards:null,cardsOff:[],tilesOff:[]}),className:"act95",style:{flex:"1 1 160px",padding:"12px",borderRadius:14,border:"none",background:c.sf2,color:c.tx,fontSize:15,fontWeight:600},children:"Reset layout"})]})]})});
}

function Summary({data,persist,onView,onTx,onCard,onMarkPaid,onFlt}){
  const L=sumLayout(data),cu=data.currency||"₹";
  const[per,sPer0]=useState(()=>{const v=localStorage.getItem("etp-sum-per");return SUM_PERIODS.some(x=>x[0]===v)?v:"month"});
  const sPer=v=>{sPer0(v);try{localStorage.setItem("etp-sum-per",v)}catch(e){}};
  const[hide,sHide0]=useState(()=>localStorage.getItem("etp-sum-hide")==="1");
  const sHide=()=>{const nv=!hide;sHide0(nv);try{localStorage.setItem("etp-sum-hide",nv?"1":"0")}catch(e){}};
  const[cust,sCust]=useState(false),[all,sAll]=useState(false),[flip,sFlip]=useState({}),[idx,sIdx]=useState(0),[busy,sBusy]=useState(false);
  const deckRef=useRef(null),chipRef=useRef(null);
  useEffect(()=>{const r=chipRef.current,ch=r&&r.children[idx];if(!ch)return;const l=ch.offsetLeft-r.children[0].offsetLeft;if(l<r.scrollLeft||l+ch.offsetWidth>r.scrollLeft+r.clientWidth)r.scrollTo({left:Math.max(0,l-24),behavior:"smooth"})},[idx]);
  const S=useMemo(()=>sumBuild(data,per),[data,per]);
  const M=v=>hide?cu+"••••":fm(v,cu),MK=v=>hide?cu+"••••":sumK(v,cu);
  const setL=p=>persist({summary:{...(data.summary||{}),...p}});
  const cards=useMemo(()=>L.cards.filter(id=>!L.cardsOff.includes(id)).map(id=>{const k=sumCard(id,data,S);return k?{...k,id,cu}:null}).filter(Boolean),[S,data.summary]);
  const accOf={spending:c.ac,income:c.mt,bills:c.co,cards:c.sk,goals:c.gd,wealth:c.lv,loans:c.co,lending:c.mt,groceries:c.mt,threads:c.lv,health:c.sk};
  const nowTs=Date.now(),attAll=useMemo(()=>sumAttention(data,S),[S]);
  const att=attAll.filter(x=>!L.gone[x.key]&&!((L.snooze[x.key]||0)>nowTs));
  const goneN=attAll.length-att.length;
  const keep=(m,ttl)=>{const o2={};for(const k in m)if(m[k]>nowTs-ttl)o2[k]=m[k];return o2};
  const snooze=k=>setL({snooze:{...keep(L.snooze,0),[k]:nowTs+864e5}});
  const dismiss=k=>setL({gone:{...keep(L.gone,180*864e5),[k]:nowTs}});
  const run=a=>{if(a.kind==="view")onView(a.arg);else if(a.kind==="card")onCard(a.arg);else if(a.kind==="paid")onMarkPaid(a.arg);else if(a.kind==="flt")onFlt(a.arg);
    else if(a.kind==="remind"){const txt=`Hi ${a.arg.name}, a gentle reminder about the ${a.arg.amt} I lent you. Thanks!`;if(navigator.share)navigator.share({text:txt}).catch(()=>{});else onView("diary")}};
  const goCard=i=>{const el=deckRef.current;if(!el||!el.children[i])return;el.scrollTo({left:el.children[i].offsetLeft-el.children[0].offsetLeft,behavior:"smooth"});sIdx(i)};
  const onDeck=e=>{const el=e.currentTarget,w=el.children[0]?el.children[0].offsetWidth+10:1;const i=Math.round(el.scrollLeft/w);if(i!==idx)sIdx(Math.max(0,Math.min(cards.length-1,i)))};
  const share=async()=>{if(busy)return;sBusy(true);try{await sumShare(S,cards)}catch(e){console.error(e)}sBusy(false)};
  const empty=!(data.expenses||[]).length;

  const sec={
    pulse:()=>{const sf=S.safe;if(!sf)return null;const over=sf.available<0,left=sf.daysLeft,pct=Math.round(left/Math.max(1,sf.periodDays)*100),diff=S.mNow-S.mThen;
      return t("button",{onClick:()=>onView("home"),className:"w100 tl act99 trt",style:sumPanel({display:"flex",alignItems:"center",gap:12,padding:"12px 14px",marginTop:12}),children:o(Fragment,{children:[
        t("div",{"aria-hidden":true,className:"f ia jc",style:{width:48,height:48,borderRadius:99,background:`conic-gradient(${over?c.co:c.mt} ${pct}%,${c.sf2} 0)`,flexShrink:0},children:t("div",
          {className:"f ia jc",style:{width:38,height:38,borderRadius:99,background:c.sfg,fontSize:12,fontWeight:700,color:c.tx},children:left+"d"})}),
        o("div",{className:"minw0 f1",children:[t("div",{style:{fontSize:12,color:c.tm},children:`Today's pulse · ${left} day${left===1?"":"s"} left`}),
          t("div",{style:{fontSize:15,fontWeight:700,color:over?c.co:c.tx,marginTop:2},children:over?`Over by ${M(Math.round(Math.abs(sf.available)/left))} a day`:`${M(Math.round(sf.val))} safe to spend today`}),
          S.mThen>0&&t("div",{style:{fontSize:12,color:diff<=0?c.mt:c.co,marginTop:2},children:`${M(Math.round(Math.abs(diff)))} ${diff<=0?"less":"more"} than this day last month`})]})]})})},
    actions:()=>t("div",{className:"g",style:{gridTemplateColumns:"repeat(auto-fit,minmax(96px,1fr))",gap:8,marginTop:12},children:[["Add",Plus,"add"],["Move",ArrowUpDown,"transfer"],["Scan bill",
      Camera,"billScan"],["Voice",Mic,"voiceAdd"],["Ask AI",Sparkles,"moneyChat"],["Calculators",Calc,"calculators"]].map(([l,I,v])=>
      t("button",{key:v,onClick:()=>onView(v),className:"act95 trt f ia",style:sumPanel({flexDirection:"column",justifyContent:"center",gap:6,padding:"10px 6px",minWidth:0,borderRadius:16}),
        children:o(Fragment,{children:[t("span",{className:"f ia jc",style:{width:32,height:32,borderRadius:10,background:c.ac+"22",color:c.ac,flexShrink:0},children:t(I,{size:17})}),t("span",{className:"tru",
        style:{fontSize:13,fontWeight:600,color:c.tx,maxWidth:"100%"},children:l})]})}))}),
    deck:()=>cards.length?o("div",{children:[
      t("div",{ref:chipRef,className:"sx f",style:{gap:6,overflowX:"auto",margin:"16px 0 10px"},children:cards.map((k,i)=>sumChip(i===idx,(SUM_CARDS.find(x=>x[0]===k.id)||[])[1],()=>goCard(i),k.id))}),
      t("div",{ref:deckRef,onScroll:onDeck,className:"sx f",style:{gap:10,overflowX:"auto",scrollSnapType:"x mandatory",paddingBottom:4},children:cards.map((k,i)=>t(SumDeckCard,{key:k.id,k,
        acc:accOf[k.id]||c.ac,hide,M,flipped:!!flip[k.id],onFlip:()=>sFlip(f=>({...f,[k.id]:!f[k.id]})),onOpen:()=>onView(k.view)}))}),
      cards.length>1&&t("div",{className:"f jc",style:{gap:6,marginTop:10},children:cards.map((k,i)=>t("span",{key:k.id,style:{width:i===idx?18:6,height:6,borderRadius:9,background:i===idx?c.ac:c.sf2,transition:"width .2s"}}))})]}):null,
    attention:()=>{if(!att.length)return o("div",{children:[sumSec("Needs attention"),t("div",{style:sumPanel({padding:"14px",fontSize:13,color:c.td}),children:"All clear. Nothing needs you right now."})]});
      const shown=all?att:att.slice(0,4);
      return o("div",{children:[sumSec(`Needs attention · ${att.length}`,att.length>4?(all?"Show less":"See all"):null,()=>sAll(v=>!v)),
        t("div",{"data-sum":"attention",style:sumPanel({overflow:"hidden"}),children:shown.map((it,i)=>t(SumSwipe,{key:it.key,it,first:i===0,onRun:run,onSnooze:()=>snooze(it.key),onDismiss:()=>dismiss(it.key)}))}),
        t("div",{style:{fontSize:12,color:c.tm,margin:"6px 4px 0"},children:"Swipe a row left to snooze it for a day or dismiss it."})]})},
    quick:()=>{const tl=sumTiles(data,S).filter(x=>!L.tilesOff.includes(x.id));if(!tl.length)return null;
      return o("div",{children:[sumSec("Quick look","Edit",()=>sCust(true)),t("div",{className:"g",style:{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8},children:tl.map(x=>t("button",{key:x.id,
        onClick:()=>onView(x.view),className:"act95 trt tl",style:sumPanel({padding:"10px 11px",minWidth:0,borderRadius:16}),children:o(Fragment,{children:[
        t("div",{style:{fontSize:12,color:c.td,lineHeight:1.3},children:x.label}),t("div",{className:"tru",style:{fontSize:15,fontWeight:700,color:x.tone?sumTone(x.tone):c.tx,marginTop:3},
          children:hide&&/[₹$€£]/.test(x.value)?"••••":x.value}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:x.sub})]})}))})]})},
    next:()=>{const ev=S.up.filter(x=>x.ts<Date.now()+14*864e5);if(!ev.length)return null;
      return o("div",{children:[sumSec("Next 14 days","Calendar",()=>onView("calendar")),t("div",{className:"sx f",style:{gap:8,overflowX:"auto",paddingBottom:2},children:ev.slice(0,20).map((x,
        i)=>t("button",{key:i,onClick:()=>onView(x.view),className:"act95 trt tc",style:sumPanel({flex:"0 0 92px",padding:"9px 6px",borderRadius:14,background:x.amt>0?c.mt+"1c":c.sfg,minWidth:0}),
        children:o(Fragment,{children:[
        t("div",{style:{fontSize:12,color:c.tm},children:(d=>d.toLocaleDateString("en-US",{weekday:"short"})+" "+d.getDate())(new Date(x.ts))}),t("div",{style:{fontSize:15,fontWeight:700,
          color:x.amt>0?c.mt:c.tx,marginTop:2},children:(x.amt>0?"+":"")+MK(Math.abs(x.amt))}),t("div",{className:"tru",style:{fontSize:12,color:c.td,marginTop:1},children:x.label})]})}))})]})},
    compare:()=>{const rows=sumCompare(S);if(!rows.length)return null;const mx=Math.max(1,...rows.map(r=>Math.max(r.now,r.prev)));
      return o("div",{children:[sumSec(`${S.label} vs ${S.prevLabel}`,"Details",()=>onView("stats")),t("div",{style:sumPanel({padding:"10px 14px"}),children:rows.map(r=>{const up=r.now>r.prev;return o("div",{key:r.id,className:"f ia",style:{gap:10,padding:"6px 0"},children:[
        t("span",{className:"tru",style:{width:92,fontSize:13,color:c.td,flexShrink:0},children:r.label}),
        t("div",{className:"f1",style:{height:8,borderRadius:9,background:c.sf2,overflow:"hidden",minWidth:0},children:t("div",{style:{height:"100%",width:Math.max(2,r.now/mx*100)+"%",borderRadius:9,background:up?c.co:c.mt}})}),
        t("span",{style:{width:58,textAlign:"right",fontSize:13,fontWeight:600,color:up?c.co:c.mt,flexShrink:0},children:r.ch==null?"new":(up?"▲ ":"▼ ")+Math.abs(Math.round(r.ch))+"%"})]})})})]})},
    forecast:()=>{const f=sumForecast(data,S);if(!f)return null;const W=330,Hh=64,top=Math.max(1,f.likely),X=i=>i/Math.max(1,f.days-1)*W,Y=v=>Hh-4-v/top*(Hh-10);
      const pts=f.pts.map((v,i)=>`${X(i).toFixed(1)} ${Y(v).toFixed(1)}`),last=f.pts.length-1;
      return o("div",{children:[sumSec("Month-end forecast","Autopilot",()=>onView("autopilot")),o("div",{style:sumPanel({padding:"12px 14px"}),children:[
        o("div",{className:"f jb",style:{gap:10},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:12,color:c.td},children:"Likely spend"}),t("div",{style:{fontSize:22,fontWeight:700,color:c.tx},children:M(Math.round(f.likely))})]}),
          f.saved!=null&&o("div",{className:"minw0",style:{textAlign:"right"},children:[t("div",{style:{fontSize:12,color:c.td},children:f.saved>=0?"Likely saved":"Likely short"}),t("div",
            {style:{fontSize:22,fontWeight:700,color:f.saved>=0?c.mt:c.co},children:M(Math.round(Math.abs(f.saved)))})]})]}),
        o("svg",{viewBox:`0 0 ${W} ${Hh}`,style:{width:"100%",height:64,marginTop:6,display:"block"},"aria-hidden":true,children:[
          t("path",{d:"M"+pts.join(" L"),stroke:c.ac,strokeWidth:3,fill:"none",strokeLinecap:"round",strokeLinejoin:"round"}),
          t("path",{d:`M${X(last).toFixed(1)} ${Y(f.pts[last]).toFixed(1)} L${W} ${Y(f.likely).toFixed(1)}`,stroke:c.ac,strokeWidth:3,strokeDasharray:"6 6",fill:"none",opacity:.6}),
          t("circle",{cx:X(last),cy:Y(f.pts[last]),r:5,fill:c.ac})]})]})]})},
    insights:()=>{const ins=sumInsights(data,S);if(!ins.length)return null;
      return o("div",{children:[sumSec("Insights","Ask AI",()=>onView("moneyChat")),t("div",{style:sumPanel({padding:"2px 14px"}),children:ins.map((s,i)=>o("div",{key:i,className:"f ia",style:{gap:12,padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
        t("span",{"aria-hidden":true,className:"f ia jc",style:{width:32,height:32,borderRadius:10,background:c.lv+"22",color:c.lv,flexShrink:0},children:t(Sparkles,{size:15})}),t("span",{style:{fontSize:13,color:c.tx,lineHeight:1.45},children:hide?s.replace(/[₹$€£][\d,.]+/g,"••••"):s})]}))})]})},
    wins:()=>{const w=sumWins(data,S);if(!w.length)return null;
      return o("div",{children:[sumSec("Recent wins"),t("div",{className:"sx f",style:{gap:8,overflowX:"auto",paddingBottom:2},children:w.map((x,i)=>t("button",{key:i,onClick:()=>onView(x.view),
        className:"act95 trt tc",style:sumPanel({flex:"0 0 112px",padding:"12px 8px",borderRadius:16}),children:o(Fragment,{children:[t("div",{"aria-hidden":true,style:{fontSize:22},children:x.ic}),t("div",
        {style:{fontSize:12,color:c.td,marginTop:4,lineHeight:1.35},children:hide?x.t.replace(/[₹$€£][\d.]+[kLC]?r?/g,"••••"):x.t})]})}))})]})}
  };

  return o("div",{"data-view":"summary",style:{padding:`8px ${GUT}px 100px`},children:[
    o("div",{className:"f ia jb",style:{gap:10,marginTop:8},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:12,color:c.tm},children:new Date().toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long"})}),t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx,marginTop:2},children:"Summary"})]}),
      o("div",{className:"f",style:{gap:8},children:[sumIconBtn(hide?"Show amounts":"Hide amounts",hide?EyeOff:Eye,sHide,hide),sumIconBtn("Share as image",Share2,share),sumIconBtn("Customise",Pencil,()=>sCust(true))]})]}),
    t("div",{className:"sx f",role:"group","aria-label":"Period",style:{gap:6,overflowX:"auto",marginTop:12},children:SUM_PERIODS.map(([k,l])=>sumChip(per===k,l,()=>sPer(k),k))}),
    empty&&o("div",{style:sumPanel({padding:16,marginTop:12}),children:[t("div",{style:{fontSize:15,fontWeight:700,color:c.tx},children:"Your summary fills in as you log"}),t("div",{style:{fontSize:13,
      color:c.td,marginTop:4},children:"Add an expense or income and the cards, alerts and timeline appear here."}),t("div",{style:{marginTop:12},children:t(NeuBtn,{label:"Add an entry",flat:true,
      onClick:()=>onView("add")})})]}),
    ...L.order.filter(id=>!L.off.includes(id)).map(id=>t(Fragment,{key:id,children:sec[id]?sec[id]():null})),
    cust&&t(SumCustomise,{L,setL,onClose:()=>sCust(false),goneN})
  ]});
}
