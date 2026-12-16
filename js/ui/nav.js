// === BOTTOM NAV ===
// Floating pill over the content. Every colour is a CSS var written by paintNavVars(), so
// the bar follows the theme instead of carrying baked-in dark shadows.
const NAV_TABS=[
  {id:"home",icon:Hm,label:"home"},
  {id:"calendar",icon:Cal,label:"calendar"},
  {id:"add",icon:Plus,label:"add",main:true},
  {id:"stats",icon:BarChart3,label:"stats"},
  {id:"calculators",icon:Calc,label:"calc"},
];
// Visible names under the tab icons (the aria-labels stay as they were).
const NAV_LBL={home:"Home",calendar:"Calendar",stats:"Stats",calculators:"Calculators"};
// Tab order drives which way a screen slides in — see navDir() below.
const NAV_ORDER=NAV_TABS.filter(x=>!x.main).map(x=>x.id);

function Nav({view,setView,onQuickPick,onVoice}){
  const[open,sOpen]=useState(false);
  const[act,sAct]=useState(null);
  useEffect(()=>{_navSub.add(sAct);_navPub();return()=>{_navSub.delete(sAct)}},[]);
  const[rip,sRip]=useState(null);
  const navRef=useRef(null);

  // Ripple is keyed by timestamp so tapping the same tab twice remounts the
  // node and restarts the animation instead of leaving it finished.
  useEffect(()=>{if(!rip)return;const h=setTimeout(()=>sRip(null),620);return()=>clearTimeout(h)},[rip]);

  // Mobile Safari can leave position:fixed;bottom:0 sitting above the true
  // visible edge while its toolbar shows/hides, since a fixed element doesn't
  // reliably track the *visual* viewport there -- exposing a strip of page
  // background below the bar. Rather than trust the CSS anchor, measure the
  // actual residual gap against visualViewport and nudge the bar down to
  // close it; a no-op (empty transform) wherever the CSS anchor is already correct.
  useEffect(()=>{
    const el=navRef.current;
    if(!el||!window.visualViewport)return;
    const vv=window.visualViewport;
    const sync=()=>{
      const rect=el.getBoundingClientRect();
      // A sheet over the app hides the nav bar via `body.sheet-open .nav-bar{display:none}`,
      // which makes getBoundingClientRect() report an empty rect. Measuring against
      // that would compute a bogus large shift and translate the bar off-screen, so it
      // stays hidden even after the sheet closes and the bar is display:flex again.
      if(rect.width===0&&rect.height===0)return;
      const visualBottom=vv.height+vv.offsetTop;
      const shift=Math.max(0,visualBottom-rect.bottom);
      el.style.transform=shift>0.5?`translateY(${shift.toFixed(2)}px)`:"";
    };
    sync();
    const timers=[120,500,1200].map(ms=>setTimeout(sync,ms));
    vv.addEventListener("resize",sync);
    vv.addEventListener("scroll",sync);
    window.addEventListener("orientationchange",sync);
    // Re-measure once a sheet closes and the bar becomes visible again, in case the
    // real viewport changed while it was hidden (e.g. keyboard/orientation during the scan flow).
    const mo=new MutationObserver(sync);
    mo.observe(document.body,{attributes:true,attributeFilter:["class"]});
    return()=>{timers.forEach(clearTimeout);vv.removeEventListener("resize",sync);vv.removeEventListener("scroll",sync);window.removeEventListener("orientationchange",sync);mo.disconnect()};
  },[]);

  const buzz=()=>{try{navigator.vibrate&&navigator.vibrate(8)}catch{}};
  const go=(id)=>{sOpen(false);setView(id)};

  const tap=(e,id)=>{
    const el=e.currentTarget,r=el.getBoundingClientRect();
    const d=Math.max(r.width,r.height)*1.7;
    const cx=e.clientX||r.width/2+r.left, cy=e.clientY||r.height/2+r.top;
    sRip({k:Date.now(),id,x:cx-r.left-d/2,y:cy-r.top-d/2,d});
    buzz(); go(id);
  };

  const pop=(icon,title,sub,tint,onPick)=>o("button",{
    onClick:onPick,className:"nb-pop act95 trt",
    style:{display:"flex",alignItems:"center",gap:10,padding:12,background:c.sfg,
      border:`1px solid ${tint}44`,borderRadius:18,minWidth:104,textAlign:"left",
      boxShadow:c.dk?"0 10px 28px rgba(0,0,0,.5)":"0 10px 28px rgba(92,80,58,.22)"},
    children:[
      t("div",{style:{width:36,height:36,borderRadius:12,background:c.sf2,display:"flex",
        alignItems:"center",justifyContent:"center",color:tint,flexShrink:0},children:t(icon,{size:18})}),
      o("div",{children:[
        t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:13,color:c.tx},children:title}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:sub}),
      ]}),
    ]});

  return t("div",{className:"nav-bar noprint",ref:navRef,children:o("div",{className:"nb",children:[

    open&&t("div",{onClick:()=>sOpen(false),className:"nb-scrim",
      style:{position:"fixed",inset:0,top:"var(--hdr-h)",zIndex:49}}),

    open&&o("div",{style:{position:"absolute",bottom:"calc(var(--nav-h) + 12px)",left:"50%",transform:"translateX(-50%)",
      display:"flex",gap:10,zIndex:50,padding:4},children:[
      pop(Zap,"quick","profiles",c.cu,()=>{sOpen(false);onQuickPick&&onQuickPick()}),
      pop(Pencil,"add","manual",c.ac,()=>go("add")),
      pop(ArrowUpDown,"move","money",c.mt,()=>go("transfer")),
    ]}),

    o("div",{className:"nb-row",children:[
      (()=>{const i=NAV_TABS.findIndex(tb=>!tb.main&&tb.id===view);
        return t("div",{key:"hl",className:"nb-hl","data-on":i<0?"0":"1",style:i<0?undefined:{"--i":i}})})(),
      ...NAV_TABS.map(tb=>{
      if(tb.main)return t("div",{key:"sp"});
      const a=view===tb.id,I=tb.icon;
      return o("button",{key:tb.id,onClick:e=>tap(e,tb.id),"data-on":a?"1":"0",
        "aria-label":tb.label,title:tb.label,"aria-current":a?"page":undefined,className:"nb-tab",children:[
          rip&&rip.id===tb.id&&t("span",{key:rip.k,className:"nb-rip",
            style:{left:rip.x,top:rip.y,width:rip.d,height:rip.d}}),
          t("div",{className:"nb-ico",children:t(I,{size:22,strokeWidth:a?2.3:1.8})}),
          t("span",{className:"nb-lbl","aria-hidden":"true",children:NAV_LBL[tb.id]||tb.label}),
        ]});
    })]}),

    t("button",{onClick:()=>{if(act&&act.disabled)return;buzz();if(act){sOpen(false);act.run()}else{sOpen(x=>!x)}},"aria-label":act?act.label:(open?"close add menu":"add"),title:act?act.label:undefined,"aria-disabled":act&&act.disabled?"true":undefined,
      "aria-expanded":act?undefined:(open?"true":"false"),"data-open":!act&&open?"1":"0",className:"nb-fab",style:act&&act.disabled?{opacity:.45}:undefined,
      children:t(act&&act.icon?act.icon:Plus,{size:24,strokeWidth:2.4})}),
  ]})});
}


