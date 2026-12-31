// === ATOMS ===
const Gr=()=>t("div",{className:"grain"});
const Hr=({mt:m="0",mb:mb2="0"})=>t("div",{style:{height:1,background:c.brs,marginTop:m,marginBottom:mb2}});
const Pl=({children,col=c.ac})=>t("span",{style:{display:"inline-flex",alignItems:"center",gap:4,padding:"3px 9px",borderRadius:999,fontFamily:'var(--tf)',fontSize:12,fontWeight:600,background:col+"1F",color:col},children});
const Mast=({date=new Date()})=>o("div",{className:"f ia",style:{gap:12,color:c.tm,fontFamily:'var(--nf)',fontSize:12},children:[t("div",{style:{flex:1,height:1,background:c.br}}),t("span",{children:date.toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}),t("div",{style:{flex:1,height:1,background:c.br}})]});
// Eases a number toward its new value instead of snapping. Cubic ease-out over
// ~0.5s; re-targets mid-flight from wherever it currently is, so rapid changes
// chain smoothly rather than jumping back to the old start value.
function CountUp({v,fmt,style,className}){
  const[n,sN]=useState(v);const cur=useRef(v),raf=useRef(0);
  useEffect(()=>{
    const a=cur.current,b=v;
    if(a===b||typeof b!=="number"||!isFinite(b)){cur.current=b;sN(b);return}
    if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion:reduce)").matches){cur.current=b;sN(b);return}
    const t0=performance.now(),D=560;
    const step=(now)=>{
      const q=Math.min(1,(now-t0)/D),e=1-Math.pow(1-q,3),val=a+(b-a)*e;
      cur.current=val;sN(val);
      if(q<1)raf.current=requestAnimationFrame(step);else{cur.current=b;sN(b)}
    };
    raf.current=requestAnimationFrame(step);
    return()=>cancelAnimationFrame(raf.current);
  },[v]);
  return t("span",{className,style,children:fmt?fmt(n):n});
}
const IB=({onClick,children,size=36,label})=>t("button",{onClick,"aria-label":label,className:"act90 trt neu neu-press",style:{width:size,height:size,borderRadius:12,background:c.sfg,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children});
const BB=({onClick})=>c.dk?t("button",{onClick,"aria-label":"back",className:"neu-circ neu-press act95 f ia jc",style:{width:38,height:38,borderRadius:999,background:c.sfg,border:`1px solid ${c.brs}`},children:t(CL,{size:18,color:c.cu})}):t(IB,{onClick,size:38,label:"back",children:t(CL,{size:20,color:c.tx})});
const SH=({title,onBack,right})=>o("div",{className:"f ia jb",style:{padding:"0 24px",marginBottom:20},children:[onBack?t(BB,{onClick:onBack}):t("div",{style:{width:38}}),t("div",{style:{fontFamily:c.hf,fontSize:c.aurora?22:24,fontWeight:c.aurora?700:undefined,letterSpacing:c.aurora?-.3:undefined},children:title}),right||t("div",{style:{width:38}})]});
// A save action pinned to the viewport so it's always reachable, even on a long
// scrolling form — unlike a button placed inline in a header or at the bottom
// of the content, which scrolls out of reach as soon as you scroll past it.
// Also draggable (pointer events cover mouse + touch): a plain tap still saves,
// but a press-and-drag repositions it, for when it lands over something you
// need to see or tap underneath. The position is remembered across every
// screen that uses this button (localStorage) and re-clamped to the viewport
// on load and on resize/rotation, so it can never end up stranded off-screen.
// Save for long forms: the bottom nav's centre button turns into a ✓ Save button instead of a second floating circle.
// It stays a ✓ for as long as the form is open (dimmed while the form can't be saved yet), so it never flips back and
// forth while scrolling. `anchorSel` (optional) points at an in-page Save button; while that is on screen the nav
// button keeps its normal job.
const FloatingSave=({onClick,disabled,label="Save",anchorSel})=>{
  const[anchorVis,setAnchorVis]=useState(false);
  useEffect(()=>{
    if(!anchorSel||typeof IntersectionObserver==="undefined")return;
    let io=null;const tm=setTimeout(()=>{const el=document.querySelector(anchorSel);if(!el)return;io=new IntersectionObserver(es=>setAnchorVis(es[0].isIntersecting),{threshold:.6});io.observe(el)},60);
    return()=>{clearTimeout(tm);io&&io.disconnect()};
  },[anchorSel]);
  useNavAction(anchorVis?null:label,onClick,{icon:Check,disabled});
  return null;
};
const ES=({title,subtitle,cta,onCta})=>o("div",{className:"tc",style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"48px 24px"},children:[t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.td},children:title}),subtitle&&t("div",{style:{fontSize:13,color:c.tm,marginTop:8},children:subtitle}),cta&&(c.dk?t("div",{className:"f jc",style:{marginTop:20},children:t(NeuBtn,{label:cta,flat:true,onClick:onCta})}):t("button",{onClick:onCta,className:"act95 trt",style:{marginTop:20,padding:"10px 18px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:11,fontSize:13,fontWeight:600,border:"none"},children:cta}))]});
// === Synth-style neumorphic buttons (ref: CRED Synth) ===
// NeuImg: circular neumorphic image/icon button (Synth SynthImageButton)
const NeuImg=({icon,onClick,size=44,col,style={}})=>t("button",{onClick,"aria-label":"button",className:(c.dk?"neu-circ neu-press ":"")+"act95 f ia jc",style:{width:size,height:size,borderRadius:999,background:c.sfg,border:`1px solid ${c.brs}`,color:col||(c.dk?c.cu:c.ac),flexShrink:0,...style},children:icon});
// NeuBtn: pill button. flat=blue Synth CTA, else soft neumorphic platform. icon renders in a neumorphic "pit".
const NeuBtn=({label,icon,onClick,flat=false,full=false,disabled=false,style={}})=>{const bg=flat?(c.aurora?`linear-gradient(135deg,${c.g1} 0%,${c.g2} 60%,${c.g3} 100%)`:`linear-gradient(180deg,${c.sk} 0%,${c.sk}D9 100%)`):(c.aurora?c.sf2:c.sfg);const fg=flat?"#fff":c.tx;return o("button",{onClick:disabled?null:onClick,disabled,className:`act98 f ia ${c.dk&&!c.aurora?("neu-press "+(flat?"neu-flat":"neu")):""}`,style:{gap:icon?12:0,justifyContent:icon?"flex-start":"center",width:full?"100%":"auto",minHeight:52,padding:icon?"7px 20px 7px 7px":"13px 24px",borderRadius:999,background:bg,border:flat||c.aurora?"none":`1px solid ${c.brs}`,boxShadow:flat&&c.aurora?"0 8px 22px rgba(106,82,230,.35)":undefined,color:fg,fontFamily:c.hf,fontSize:15,fontWeight:600,opacity:disabled?0.5:1,...style},children:[icon&&t("span",{className:(c.dk&&!c.aurora?"neu-pit ":"")+"f ia jc",style:{width:38,height:38,borderRadius:999,background:flat?"rgba(0,0,0,0.18)":c.sf2,color:flat?"#fff":(c.dk?c.cu:c.ac),flexShrink:0},children:icon}),t("span",{children:label})]})};
// Money for a screen's hero number: paise (when not zero) shown smaller and fainter.
const Amt=({v,cu,suffix,style})=>{const s=fm(v,cu),i=s.lastIndexOf(".");return o("span",{style,children:[i>0?s.slice(0,i):s,i>0&&t("span",{style:{fontSize:"0.55em",opacity:.62,fontWeight:600},children:s.slice(i)}),suffix&&t("span",{style:{fontSize:"0.5em",opacity:.75,fontWeight:600,marginLeft:2},children:suffix})]})};
// AI screens' greeting (Aurora): a glowing gradient orb with a line of text under it.
const AiHero=({title,sub})=>o("div",{"data-hero":"ai",className:"f fc ia tc",style:{gap:10,padding:"6px 24px 18px"},children:[
  t("div",{"aria-hidden":"true",style:{width:72,height:72,borderRadius:999,background:`radial-gradient(circle at 32% 28%,#FFFFFF 0%,${c.g1||c.ac} 30%,${c.g2||c.lv} 62%,${c.g3||c.cr} 100%)`,boxShadow:`0 0 0 8px ${(c.g2||c.ac)}22,0 14px 36px ${(c.g2||c.ac)}55`}}),
  t("div",{style:{fontFamily:c.hf,fontSize:20,fontWeight:700,color:c.tx,marginTop:4},children:title}),
  sub&&t("div",{style:{fontSize:13,color:c.td,lineHeight:1.5,maxWidth:320},children:sub})]});
let _shtOpen=0;
// While a text field has focus and the on-screen keyboard is up, hide the fixed
// bottom nav so it can't float mid-screen above the keyboard and break page forms.
(()=>{
  const vv=window.visualViewport;if(!vv)return;
  const upd=()=>{
    const ae=document.activeElement;
    const typing=!!ae&&/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName)&&!/^(checkbox|radio|button|submit|file|date)$/.test(ae.type||"");
    document.body.classList.toggle("kb-open",typing&&(window.innerHeight-vv.height)>100);
  };
  vv.addEventListener("resize",upd);
  document.addEventListener("focusin",()=>setTimeout(upd,50));
  document.addEventListener("focusout",()=>setTimeout(upd,50));
})();
const Sht=({children,onClose,footer})=>{
  useEffect(()=>{_shtOpen++;document.body.classList.add("sheet-open");return()=>{_shtOpen=Math.max(0,_shtOpen-1);if(_shtOpen===0)document.body.classList.remove("sheet-open")}},[]);
  const pnl=useRef(null),body=useRef(null),scrim=useRef(null),dr=useRef(null),ov=useRef(null);
  // Same mobile-Safari fixed-position gap as the nav bar (see Nav below): inset:0
  // can leave the overlay short of the true visible viewport while the browser
  // chrome/keyboard is animating, exposing page content below the scrim. Only
  // ever GROW the overlay to close a gap, never shrink it -- UNLESS a keyboard
  // is genuinely open (a form control is focused AND visualViewport is
  // meaningfully shorter than the layout viewport). Tapping a field like the
  // entry note input opens the keyboard and mobile browsers pan the page to
  // bring it into view -- since this overlay is fixed to the *layout*
  // viewport, the panel (bottom-anchored inside it) stayed pinned to the
  // layout viewport's bottom edge, which the keyboard now covers, so the
  // footer/save button ended up hidden below the visible area. Following
  // visualViewport's offsetTop/height in that case keeps the overlay matched
  // to what's actually on screen so the footer stays reachable above the
  // keyboard.
  //
  // A previous version of this trusted visualViewport.height unconditionally
  // once a fixed "it must be settled by now" timer had fired -- but that
  // reading can stay unreliable well past that window (no keyboard involved
  // at all), which silently clipped the sheet -- footer, save button, and
  // everything below the bad reading -- to whatever undersized number the
  // browser happened to report at that instant, with no way to recover since
  // nothing ever grew it back. Gating the shrink on an actual focused form
  // control removes that failure mode: with nothing focused, the overlay is
  // only ever grown to full coverage, never shrunk.
  useEffect(()=>{
    const el=ov.current;
    if(!el||!window.visualViewport)return;
    const vv=window.visualViewport;
    const keyboardOpen=()=>{
      const ae=document.activeElement;
      if(!ae||!/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return false;
      return (window.innerHeight-vv.height)>100;
    };
    const sync=()=>{
      if(keyboardOpen()){
        el.style.top=vv.offsetTop+"px";
        el.style.height=vv.height+"px";
        return;
      }
      el.style.top="0px";
      const rect=el.getBoundingClientRect();
      const full=Math.max(window.innerHeight,vv.height+vv.offsetTop);
      if(full-rect.height>0.5)el.style.height=full+"px";
    };
    // Keep the field being typed in on screen: once the keyboard has settled, scroll the sheet's own
    // body so the focused field sits near the top of what is visible (it used to end up above the screen).
    const reveal=()=>{const b=body.current,ae=document.activeElement;
      if(!b||!ae||!b.contains(ae)||!/^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName))return;
      const r=ae.getBoundingClientRect(),br=b.getBoundingClientRect();
      if(r.top<br.top+8||r.bottom>br.bottom-8)b.scrollTop+=r.top-br.top-Math.min(56,Math.max(8,(br.height-r.height)/3));};
    const onFocus=()=>[60,320,650].forEach(ms=>setTimeout(()=>{sync();reveal()},ms));
    const onVv=()=>{sync();reveal()};
    el.addEventListener("focusin",onFocus);
    sync();
    const timers=[120,500,1200,1800].map(ms=>setTimeout(sync,ms));
    vv.addEventListener("resize",onVv);
    vv.addEventListener("scroll",sync);
    window.addEventListener("orientationchange",sync);
    return()=>{timers.forEach(clearTimeout);el.removeEventListener("focusin",onFocus);vv.removeEventListener("resize",onVv);vv.removeEventListener("scroll",sync);window.removeEventListener("orientationchange",sync)};
  },[]);
  // Drag-to-dismiss. Driven straight through the DOM rather than React state so
  // the panel tracks the finger at frame rate. Only engages when the scrollable
  // body is scrolled to the top, otherwise it would fight the inner scroll.
  const H=()=>pnl.current?pnl.current.offsetHeight:1;
  // Capturing the pointer on a tap into a text field fights the browser's own
  // focus/keyboard handling (the input still focuses, but the page's
  // scroll-into-view-above-keyboard jumps/re-settles) -- so leave form
  // controls alone and let them handle their own taps natively.
  const down=e=>{const el=body.current;if(!el||el.scrollTop>0)return;
    if(e.target.closest('input,textarea,select,button,[contenteditable="true"]'))return;
    dr.current={y:e.clientY,t:performance.now(),ly:e.clientY,v:0,on:false};
    try{el.setPointerCapture(e.pointerId)}catch{}};
  const move=e=>{const d=dr.current,panel=pnl.current;if(!d||!panel)return;
    const dy=e.clientY-d.y;
    if(!d.on){if(dy<6)return;d.on=true;panel.style.transition="none";panel.style.animation="none"}
    const now=performance.now(),dt=now-d.t;
    if(dt>0){d.v=(e.clientY-d.ly)/dt;d.t=now;d.ly=e.clientY}
    const y=Math.max(0,dy);
    panel.style.transform="translate3d(0,"+y+"px,0)";
    if(scrim.current)scrim.current.style.opacity=String(Math.max(0,1-y/(H()*0.9)));};
  const up=()=>{const d=dr.current,panel=pnl.current;dr.current=null;
    if(!d||!d.on||!panel)return;
    const y=parseFloat((panel.style.transform.match(/,\s*(-?[\d.]+)px/)||[0,0])[1])||0;
    // Either dragged far enough, or flicked hard enough to mean it.
    if(y>H()*0.32||d.v>0.55){onClose&&onClose();return}
    panel.style.transition="transform 420ms var(--sp-s)";
    panel.style.transform="translate3d(0,0,0)";
    if(scrim.current){scrim.current.style.transition="opacity 300ms var(--ez)";scrim.current.style.opacity="1"}};

  // Body scrolls independently inside a flex column, and an optional footer
  // (the sheet's primary action button, most often) stays pinned below it --
  // a tall sheet (many fields, photos, etc.) no longer buries that button
  // past the bottom of the screen where a scroll gesture is needed to reach it.
  //
  // Rendered through a portal onto document.body, not inline in the tree:
  // every screen in this app is wrapped in a `.st` container, and `.st>*`
  // carries a `fu` entrance animation (`transform:translateY(...)`) with
  // `animation-fill-mode:both` -- so the transform never goes away once the
  // animation ends. Per the CSS spec, ANY non-"none" transform on an
  // ancestor (even the identity transform the animation settles on)
  // establishes a new containing block for `position:fixed` descendants.
  // Left inline, this sheet's "fixed" overlay was actually positioned
  // relative to that animated screen container instead of the real
  // viewport -- offsetting the whole overlay down by however far that
  // container sits below the fixed app header, and clipping exactly that
  // much off the sheet's bottom, footer/Save button included. It reproduced
  // on every sheet, immediately on open, regardless of content height --
  // not the separate, timing-based visualViewport issue above. A portal
  // renders outside any transformed ancestor, so `position:fixed` always
  // resolves against the true viewport again.
  return createPortal(t("div",{ref:ov,className:"fx f iend",style:{inset:0,top:"var(--hdr-h)",zIndex:50,zoom:"var(--fz)"},onClick:onClose,children:o(Fragment,{children:[
    t("div",{ref:scrim,className:"fx scrimin",style:{inset:0,top:"var(--hdr-h)",background:c.aurora?(c.dk?"rgba(5,6,14,.62)":"rgba(15,19,36,.30)"):c.dk?"rgba(0,0,0,.6)":"rgba(26,24,20,.34)",backdropFilter:"blur(8px)",WebkitBackdropFilter:"blur(8px)"}}),
    t("div",{ref:pnl,className:"w100 shn r",onClick:e=>e.stopPropagation(),
      style:{maxWidth:AW,margin:"0 auto",maxHeight:"min(calc(85vh / var(--fz)), calc(100% - 8px))",display:"flex",flexDirection:"column",background:c.sfg,color:c.tx,borderTopLeftRadius:28,borderTopRightRadius:28,paddingTop:12,borderTop:c.aurora?"none":`1px solid ${c.br}`,boxShadow:c.aurora?(c.dk?"0 -16px 48px rgba(0,0,0,.55)":"0 -16px 44px rgba(15,19,36,.16)"):c.dk?"0 -12px 40px rgba(0,0,0,.5)":"0 -12px 40px rgba(92,80,58,.20)"},
      children:o(Fragment,{children:[
        t("div",{style:{width:40,height:5,margin:"0 auto 18px",borderRadius:999,background:c.br,flexShrink:0}}),
        t("div",{ref:body,onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,
          style:{flex:1,minHeight:0,overflowY:"auto",padding:`0 24px ${footer?20:32}px`,touchAction:"pan-y",WebkitOverflowScrolling:"touch"},
          children}),
        footer&&t("div",{style:{flexShrink:0,padding:`14px 24px calc(env(safe-area-inset-bottom, 0px) + 20px)`,borderTop:c.aurora?"none":`1px solid ${c.brs}`},children:footer})
      ]})})
  ]})}),document.body);
}
const CSht=({title,subtitle,onClose,onConfirm,confirmLabel="Confirm",danger=true})=>t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22},children:title}),subtitle&&t("div",{style:{fontSize:13,color:c.td,marginTop:8},children:subtitle}),o("div",{className:"g g2",style:{gap:8,marginTop:20},children:[t("button",{onClick:onClose,className:"act95 trt",style:{minHeight:52,padding:"14px 0",background:c.sf2,border:c.aurora?"none":`1px solid ${c.brs}`,borderRadius:999,color:c.tx,fontWeight:600,fontSize:15},children:"Cancel"}),t("button",{onClick:onConfirm,className:"act95 trt",style:{minHeight:52,padding:"14px 0",background:danger?c.ro:c.ac,color:danger?"#fff":(c.onAc||"#0a0a0a"),borderRadius:999,fontWeight:600,fontSize:15,border:"none"},children:confirmLabel})]})]})});

function FI({label,value,onChange,placeholder,type="text",readOnly,small,mono,icon}){return o("div",{children:[t("label",{style:{fontFamily:'var(--tf)',fontSize:13,fontWeight:500,color:c.td,display:"block",marginBottom:6},children:label}),o("div",{className:"f ia gi-fld",style:{background:c.aurora?c.sf2:c.sfg,borderRadius:12,border:`1px solid ${c.aurora?"transparent":c.brs}`,minHeight:small?44:52,padding:small?"8px 12px":"10px 14px",gap:8},children:[icon&&t("span",{style:{color:c.tm,display:"flex"},children:icon}),t("input",{type,value:value||"",onChange:e=>onChange&&onChange(e.target.value),placeholder,readOnly,style:{flex:1,minWidth:0,width:"100%",background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:mono?'var(--nf)':'var(--tf)'}})]})]})}

function TR({label,subtitle,active,onToggle,icon}){return o("button",{onClick:onToggle,className:"w100 f ia jb act99 trt",style:{background:c.sfg,border:`1px solid ${c.aurora?"transparent":active?c.ac:c.brs}`,borderRadius:14,minHeight:52,padding:"12px 16px",boxShadow:c.aurora?cardSh():undefined},children:[o("div",{className:"f ia",style:{gap:12},children:[icon&&t("div",{style:{color:active?c.ac:c.td,display:"flex"},children:icon}),o("div",{className:"tl",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:label}),subtitle&&t("div",{style:{fontSize:13,color:c.tm,marginTop:1},children:subtitle})]})]}),t("div",{style:{width:46,height:28,flexShrink:0,borderRadius:999,background:active?(c.mt):c.sf3,position:"relative",transition:"background 200ms"},children:t("div",{style:{position:"absolute",top:2,left:active?20:2,width:24,height:24,borderRadius:999,background:"#FFFFFF",boxShadow:"0 1px 3px rgba(0,0,0,.25)",transition:"left 200ms"}})})]})}

// Global multi-select for transaction rows (long-press any TX row). BulkBar in App acts on it.
const _bsel={ids:new Set(),subs:new Set(),fired:false,timer:null};
const bselSet=ids=>{_bsel.ids=new Set(ids);_bsel.subs.forEach(f=>f())};
const bselToggle=id=>{const n=new Set(_bsel.ids);n.has(id)?n.delete(id):n.add(id);bselSet(n)};
const bselOk=e=>e&&(e.type==="expense"||e.type==="income");
const useBsel=()=>{const[,f]=useState(0);useEffect(()=>{const fn=()=>f(x=>x+1);_bsel.subs.add(fn);return()=>{_bsel.subs.delete(fn)}},[]);return _bsel.ids};
