// ---------- PRICE WATCH — screens & sheets ----------
const PW_MEDAL=["🥇","🥈","🥉"];
const PW_STALE_MS=36*60*60*1000; // a price older than this is flagged as possibly out of date
// Write one capture through to storage and return the drop-log entry, if the price beat the target.
function pwSaveCapture(data,persist,productId,sid,price,src){
  const pw=pwOf(data),idx=pw.products.findIndex(x=>x&&x.id===productId);
  if(idx<0)return null;
  const{product,log}=pwApplyCapture(pw.products[idx],sid,price,src);
  persist({priceWatch:{...pw,products:pw.products.map((x,i)=>i===idx?product:x),logs:log?[log,...pw.logs].slice(0,500):pw.logs}});
  return log;
}
// Sparkline drawn by hand rather than with Recharts: the CDN-failure stub at the top of this file
// has no ReferenceLine, and the dashed target line is the whole point of this chart.
function PWSpark({series,target,col,h}){
  const H=h||34,W=100,pts=(series||[]).filter(x=>x&&isFinite(x.p));
  if(pts.length<2)return null;
  const vals=pts.map(x=>x.p).concat(target>0?[target]:[]);
  const lo=Math.min(...vals),span=Math.max(.01,Math.max(...vals)-lo);
  const px=i=>(i/(pts.length-1))*W, py=v=>H-3-((v-lo)/span)*(H-6);
  const line=pts.map((p2,i)=>(i?"L":"M")+px(i).toFixed(2)+" "+py(p2.p).toFixed(2)).join(" ");
  return t("svg",{viewBox:"0 0 "+W+" "+H,preserveAspectRatio:"none",style:{width:"100%",height:H,display:"block"},children:o("g",{children:[
    t("path",{d:line+" L"+W+" "+H+" L0 "+H+" Z",fill:col+"1c",stroke:"none"}),
    t("path",{d:line,fill:"none",stroke:col,strokeWidth:1.6,strokeLinejoin:"round",strokeLinecap:"round",vectorEffect:"non-scaling-stroke"}),
    target>0&&t("line",{x1:0,x2:W,y1:py(target),y2:py(target),stroke:c.tm,strokeWidth:1,strokeDasharray:"3 3",opacity:.85,vectorEffect:"non-scaling-stroke"})
  ]})});
}
function PWStoreChip({sid,price,cur,medal,best,stale,onClick}){
  const s=PW_STORE_BY_ID[sid];if(!s)return null;
  const has=price!=null;
  return o("button",{onClick,className:"act95 tr f ia",style:{flexShrink:0,gap:7,padding:"7px 11px",borderRadius:11,textAlign:"left",background:best?c.mt+"1c":c.sf2,border:has?`1px solid ${best?c.mt+"88":c.brs}`:`1px dashed ${c.brs}`,opacity:has?1:.6},children:[
    t("span",{style:{fontSize:12,lineHeight:1},children:medal||s.e}),
    o("div",{children:[
      t("div",{style:{fontSize:9.5,color:c.tm,lineHeight:1.2,whiteSpace:"nowrap"},children:s.l}),
      o("div",{className:"f ia",style:{gap:4},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:has?(best?c.mt:c.tx):c.tm,lineHeight:1.3,whiteSpace:"nowrap"},children:has?fm(price,cur):"add"}),
        stale&&has&&t("span",{style:{fontSize:8.5,color:c.co,lineHeight:1},children:"●"})
      ]})
    ]})
  ]});
}
function PWCard({p,cur,checked,onCapture,onEdit}){
  const tg=pwTarget(p),best=pwBest(p),dl=pwDelta(p),ranked=pwRank(p),seen=pwLastSeen(p);
  const series=useMemo(()=>pwSeries(p,30),[p]);
  const under=!!(dl&&dl.under),col=under?c.mt:(best?c.tx:c.tm);
  let medalAt=0;
  return o("div",{style:{background:under?`linear-gradient(135deg,${c.mt}12,${c.sfg})`:c.sfg,border:`1px solid ${under?c.mt+"55":c.brs}`,borderRadius:16,padding:"13px 14px"},children:[
    o("div",{className:"f ia jb",style:{gap:10,marginBottom:8},children:[
      o("button",{onClick:onEdit,className:"act98 f ia f1 minw0",style:{gap:9,background:"transparent",border:"none",padding:0,textAlign:"left"},children:[
        t("span",{style:{fontSize:20,flexShrink:0},children:p.emoji||"🛒"}),
        o("div",{className:"minw0",children:[
          t("div",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx},children:p.name||"Untitled"}),
          o("div",{className:"f ia",style:{gap:6,marginTop:2},children:[
            Number(p.qty)>0&&p.unit&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,background:c.sf2,borderRadius:5,padding:"1px 5px"},children:(+Number(p.qty).toFixed(3))+" "+p.unit}),
            tg>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm},children:"target "+fm(tg,cur)}),
            checked&&t("span",{style:{fontSize:9.5,color:c.mt},children:"✓ checked today"})
          ]})
        ]})
      ]}),
      o("div",{className:"trg",style:{flexShrink:0},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:21,fontWeight:700,color:col,lineHeight:1.1},children:best?fm(best.price,cur):"—"}),
        dl?t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:under?c.mt:c.co,marginTop:2,whiteSpace:"nowrap"},children:(under?"▼ ":"▲ ")+fm(dl.abs,cur)+" ("+dl.pct.toFixed(0)+"%) "+(under?"under":"over")}):t("div",{style:{fontSize:9.5,color:c.tm,marginTop:2},children:best?"no target set":"no price yet"})
      ]})
    ]}),
    series.length>1&&t("div",{style:{margin:"2px 0 9px"},children:t(PWSpark,{series,target:tg,col:under?c.mt:c.ac})}),
    o("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2},children:ranked.map(r=>{
      const medal=r.price!=null&&ranked.filter(x=>x.price!=null).length>1?PW_MEDAL[medalAt++]:null;
      return t(PWStoreChip,{key:r.id,sid:r.id,price:r.price,cur,medal,best:r.price!=null&&best&&r.price===best.price,stale:r.at>0&&Date.now()-r.at>PW_STALE_MS,onClick:()=>onCapture(r.id)});
    })}),
    seen>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,marginTop:8},children:"last checked "+rd(seen)})
  ]});
}
function PWProductSht({editing,itemNames,onSave,onDelete,onClose}){
  const e=editing||{};
  const[name,sName]=useState(e.name||"");
  const[emoji,sEmoji]=useState(e.emoji||"🛒");
  const[qty,sQty]=useState(e.qty!=null?String(e.qty):"1");
  const[unit,sUnit]=useState(e.unit||"pc");
  const[target,sTarget]=useState(e.target!=null?String(e.target):"");
  const[showQ,sShowQ]=useState(false);
  const[qs,sQs]=useState(()=>Object.fromEntries(PW_STORES.map(s=>[s.id,pwStoreState(e,s.id).q||""])));
  const[del,sDel]=useState(false);
  const[err,sErr]=useState("");
  const save=()=>{
    const n=name.trim();if(!n){sErr("Give the product a name.");return}
    const tg=parseFloat(target);if(!isFinite(tg)||tg<=0){sErr("Set a target price above 0 — that's what drops are measured against.");return}
    const stores={};
    for(const s of PW_STORES){const st=pwStoreState(e,s.id);stores[s.id]={q:(qs[s.id]||"").trim(),last:st.last,hist:st.hist}}
    onSave({id:e.id||("pw_"+uid()),name:n,emoji:emoji||"🛒",qty:parseFloat(qty)||0,unit,target:Math.round(tg*100)/100,stores,createdAt:e.createdAt||Date.now(),archived:false});
  };
  const fieldSt={width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,fontFamily:"var(--tf)",outline:"none"};
  const lbl=s=>t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:s});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:19,color:c.tx,marginBottom:14},children:e.id?"Edit product":"Track a product"}),
    o("div",{className:"f",style:{gap:8,marginBottom:12},children:[
      t("input",{value:emoji,onChange:ev=>sEmoji(ev.target.value.slice(0,2)),"aria-label":"Emoji",style:{...fieldSt,width:56,textAlign:"center",fontSize:20,flexShrink:0}}),
      t("input",{value:name,list:"grocItemList",onChange:ev=>sName(ev.target.value),placeholder:"e.g. Amul Gold Milk",style:fieldSt})
    ]}),
    o("div",{className:"f",style:{gap:8,marginBottom:12},children:[
      o("div",{className:"f1",children:[lbl("PACK SIZE"),t("input",{value:qty,inputMode:"decimal",onChange:ev=>sQty(ev.target.value.replace(/[^\d.]/g,"")),style:fieldSt})]}),
      o("div",{style:{width:100,flexShrink:0},children:[lbl("UNIT"),t("select",{value:unit,onChange:ev=>sUnit(ev.target.value),style:{...fieldSt,padding:"10px 8px"},children:GROC_UNITS.map(u=>t("option",{key:u,value:u,children:u}))})]})
    ]}),
    o("div",{style:{marginBottom:12},children:[lbl("TARGET PRICE — drops are logged below this"),t("input",{value:target,inputMode:"decimal",onChange:ev=>sTarget(ev.target.value.replace(/[^\d.]/g,"")),placeholder:"33",style:{...fieldSt,fontFamily:'var(--nf)',fontSize:17,fontWeight:600}})]}),
    o("button",{onClick:()=>sShowQ(v=>!v),className:"w100 act95 tr f ia jb",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",gap:10,marginBottom:12},children:[
      o("div",{className:"tl",children:[t("div",{style:{fontSize:12.5,color:c.tx},children:"Per-store search text"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:"Optional — defaults to the product name"})]}),
      t("span",{style:{fontSize:14,color:c.tm,transform:showQ?"rotate(90deg)":"none",transition:"transform .2s",display:"inline-block"},children:"›"})
    ]}),
    showQ&&o("div",{style:{marginBottom:12},children:PW_STORES.map(s=>o("div",{key:s.id,className:"f ia",style:{gap:8,marginBottom:7},children:[
      t("span",{style:{fontSize:13,width:20,flexShrink:0},children:s.e}),
      t("input",{value:qs[s.id]||"",onChange:ev=>sQs(v=>({...v,[s.id]:ev.target.value})),placeholder:s.l,style:{...fieldSt,fontSize:12.5,padding:"8px 10px"}})
    ]}))}),
    err&&t("div",{style:{fontSize:11.5,color:c.cr,marginBottom:10},children:err}),
    o("div",{className:"f",style:{gap:8},children:[
      e.id&&t("button",{onClick:()=>sDel(true),className:"act95 tr f ia jc",style:{width:46,padding:"12px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.cr,flexShrink:0},children:t(Trash2,{size:15,color:c.cr})}),
      t("button",{onClick:save,className:"act95 tr f1",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:14,fontWeight:600},children:e.id?"Save changes":"Start tracking"})
    ]}),
    del&&t(CSht,{title:"Stop tracking this product?",subtitle:"Its price history and past drop-log entries are removed too. This can't be undone.",onClose:()=>sDel(false),onConfirm:()=>{sDel(false);onDelete(e.id)},confirmLabel:"Delete",danger:true})
  ]})});
}
function PWCaptureSht({data,persist,product,storeId,onClose,onDrop}){
  const cur=data.currency,cfg=pwOf(data).cfg,s=PW_STORE_BY_ID[storeId];
  const prev=pwLastPrice(product,storeId),tg=pwTarget(product);
  const[val,sVal]=useState(prev!=null?String(prev):"");
  const[src,sSrc]=useState("manual");
  const[cands,sCands]=useState([]);
  const[busy,sBusy]=useState("");
  const[err,sErr]=useState("");
  const fileRef=useRef(null);
  const setFrom=(v,how)=>{sVal(String(v));sSrc(how)};
  const runOCR=async(file)=>{
    if(!file)return;
    sErr("");sCands([]);sBusy("Loading the OCR engine…");
    let worker=null;
    try{
      const T=await ensureTesseract();
      worker=await T.createWorker("eng",1,{logger:m=>{if(m.status==="recognizing text")sBusy("Reading the screenshot… "+Math.round((m.progress||0)*100)+"%")}});
      await worker.setParameters({tessedit_pageseg_mode:"6"});
      const canvas=await preprocessImageForOCR(file);
      const{data:od}=await worker.recognize(canvas);
      const found=pwExtractPrice(od&&od.text);
      if(!found.length)sErr("Couldn't find a price in that screenshot — type it in instead.");
      else{sCands(found);setFrom(found[0],"ocr")}
    }catch(ex){sErr(describeErr(ex)||"Could not read that screenshot.")}
    finally{try{await worker?.terminate()}catch(ex2){}sBusy("")}
  };
  const doPaste=async()=>{
    sErr("");sCands([]);
    try{
      const txt=await navigator.clipboard.readText();
      const found=pwExtractPrice(txt);
      if(!found.length){sErr("Nothing that looks like a price in your clipboard.");return}
      sCands(found);setFrom(found[0],"paste");
    }catch(ex){sErr("Clipboard access was blocked — paste into the box instead.")}
  };
  const doLive=async()=>{
    sErr("");sCands([]);sBusy("Asking your proxy…");
    const r=await pwFetchLive(product,storeId,cfg);
    sBusy("");
    if(!r.ok){sErr(r.reason);return}
    setFrom(r.price,"live");
  };
  const save=()=>{
    const v=parseFloat(val);
    if(!isFinite(v)||v<=0){sErr("Enter a price above 0.");return}
    const log=pwSaveCapture(data,persist,product.id,storeId,v,src);
    onClose();
    if(log&&onDrop)onDrop(log);
  };
  const willDrop=pwIsDrop(parseFloat(val),tg);
  const actBtn=(icon,label,onClick,dis)=>o("button",{onClick,disabled:!!dis,className:"act95 tr f fc ia jc f1",style:{gap:5,padding:"11px 4px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,opacity:dis?.5:1},children:[icon,t("span",{style:{fontSize:10.5,color:c.td},children:label})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:9,marginBottom:4},children:[
      t("span",{style:{fontSize:18},children:s.e}),
      o("div",{className:"minw0",children:[
        t("div",{style:{fontFamily:c.hf,fontSize:18,color:c.tx},children:s.l}),
        t("div",{className:"tru",style:{fontSize:11.5,color:c.tm,marginTop:1},children:pwFullName(product)})
      ]})
    ]}),
    tg>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginBottom:12},children:"TARGET "+fm(tg,cur)+(prev!=null?" · LAST "+fm(prev,cur):"")}),
    t("button",{onClick:()=>{try{window.open(s.url(pwQuery(product,storeId)),"_blank","noopener")}catch(ex){}},className:"w100 act95 tr f ia jc",style:{gap:8,padding:"13px 0",background:s.col,border:"none",borderRadius:12,color:"#fff",fontSize:13.5,fontWeight:600,marginBottom:6},children:"Open "+s.l+" →"}),
    t("div",{style:{fontSize:10.5,color:c.tm,textAlign:"center",marginBottom:14,lineHeight:1.45},children:"Opens the store's search for this product. If the app is installed it may open there; otherwise your browser."}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"PRICE YOU SEE"}),
    o("div",{className:"f ia",style:{gap:8,background:c.sf2,border:`1px solid ${willDrop?c.mt+"88":c.brs}`,borderRadius:12,padding:"12px 14px",marginBottom:10},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:19,color:c.tm},children:cur||"₹"}),
      t("input",{value:val,inputMode:"decimal",autoFocus:true,onChange:ev=>{sVal(ev.target.value.replace(/[^\d.]/g,""));sSrc("manual")},placeholder:"0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontFamily:'var(--nf)',fontSize:24,fontWeight:700}}),
      willDrop&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.mt,background:c.mt+"22",borderRadius:6,padding:"3px 7px",whiteSpace:"nowrap"},children:"▼ "+((tg-parseFloat(val))/tg*100).toFixed(0)+"% UNDER"})
    ]}),
    cands.length>1&&o("div",{className:"f sx",style:{gap:6,marginBottom:10,overflowX:"auto"},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,alignSelf:"center",flexShrink:0},children:"ALSO FOUND"}),
      ...cands.slice(1).map((v,i)=>t("button",{key:i,onClick:()=>sVal(String(v)),className:"act95 tr",style:{flexShrink:0,padding:"5px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontFamily:'var(--nf)',fontSize:11.5,color:c.td},children:fm(v,cur)}))
    ]}),
    o("div",{className:"f",style:{gap:8,marginBottom:10},children:[
      actBtn(t(Camera,{size:15,color:c.td}),"Scan shot",()=>fileRef.current&&fileRef.current.click(),!!busy),
      actBtn(t(Clp,{size:15,color:c.td}),"Paste",doPaste,!!busy),
      cfg.proxyUrl?actBtn(t(Zap,{size:15,color:c.ac}),"Fetch live",doLive,!!busy):null
    ]}),
    t("input",{ref:fileRef,type:"file",accept:"image/*",style:{display:"none"},onChange:ev=>{const f=ev.target.files&&ev.target.files[0];ev.target.value="";runOCR(f)}}),
    !cfg.proxyUrl&&t("div",{style:{fontSize:10.5,color:c.tm,marginBottom:10,lineHeight:1.45},children:"Automatic fetching is off. These stores block browser requests, so it needs a proxy of your own — add its URL in Price Watch settings."}),
    busy&&t("div",{style:{fontSize:11.5,color:c.ac,marginBottom:10},children:busy}),
    err&&t("div",{style:{fontSize:11.5,color:c.cr,marginBottom:10,lineHeight:1.45},children:err}),
    t("button",{onClick:save,disabled:!!busy,className:"w100 act95 tr",style:{padding:"13px 0",background:willDrop?c.mt:c.ac,border:"none",borderRadius:12,color:(c.onAc||"#0a0a0a"),fontSize:14,fontWeight:600,opacity:busy?.6:1},children:willDrop?"Save — logs a price drop":"Save price"})
  ]})});
}
function PWSettingsSht({data,persist,onClose}){
  const pw=pwOf(data);
  const[pin,sPin]=useState(pw.cfg.pincode||"");
  const[on,sOn]=useState(!!pw.cfg.remindOn);
  const[at,sAt]=useState(pw.cfg.remindAt||"19:00");
  const[proxy,sProxy]=useState(pw.cfg.proxyUrl||"");
  const[perm,sPerm]=useState(typeof Notification!=="undefined"?Notification.permission:"unsupported");
  const fieldSt={width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13.5,fontFamily:"var(--tf)",outline:"none"};
  const lbl=(s,sub)=>o("div",{style:{marginBottom:6},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:s}),sub&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3,lineHeight:1.45},children:sub})]});
  const save=()=>{persist({priceWatch:{...pw,cfg:{pincode:pin.trim(),remindOn:on,remindAt:at,proxyUrl:proxy.trim()}}});onClose()};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:19,color:c.tx,marginBottom:14},children:"Price Watch settings"}),
    o("div",{style:{marginBottom:14},children:[lbl("PINCODE","Quick-commerce prices differ by area. Kept as a reminder of where your prices were captured, and sent to your proxy if you use one."),t("input",{value:pin,inputMode:"numeric",onChange:e=>sPin(e.target.value.replace(/[^\d]/g,"").slice(0,6)),placeholder:"500081",style:{...fieldSt,fontFamily:'var(--nf)'}})]}),
    o("div",{style:{marginBottom:14},children:[
      lbl("DAILY REMINDER"),
      o("div",{className:"f ia jb",style:{gap:10,marginBottom:on?8:0},children:[
        t("button",{onClick:()=>sOn(v=>!v),className:"act95 tr f1 f ia",style:{gap:9,padding:"10px 12px",background:on?c.mt+"18":c.sf2,border:`1px solid ${on?c.mt+"66":c.brs}`,borderRadius:10,color:c.tx,fontSize:13},children:[t("span",{style:{fontSize:14},children:on?"🔔":"🔕"}),on?"Remind me daily":"Reminder off"]}),
        on&&t(TimeField,{value:at,onChange:v=>sAt(v),style:{width:190,flexShrink:0}})
      ]}),
      on&&perm!=="granted"&&perm!=="unsupported"&&t("button",{onClick:async()=>{try{sPerm(await Notification.requestPermission())}catch(e){}},className:"w100 act95 tr",style:{marginTop:8,padding:"10px 0",background:c.ac,border:"none",borderRadius:10,color:(c.onAc||"#0a0a0a"),fontSize:12.5,fontWeight:600},children:"Allow notifications"}),
      on&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:8,lineHeight:1.45},children:"Reliable on Android and desktop. iOS suspends web-app timers in the background, so there you'll usually see the reminder as an in-app notice next time you open the app instead."})
    ]}),
    o("div",{style:{marginBottom:16},children:[lbl("LIVE FETCH PROXY","These stores have no public price API and block browser requests, so live fetching needs a small scraper you host yourself. It must answer GET /price?store=&q=&pin= with {\"price\":123}. Only *.workers.dev and *.vercel.app are reachable — any other host needs this page's CSP edited."),t("input",{value:proxy,onChange:e=>sProxy(e.target.value),placeholder:"https://my-prices.workers.dev",style:{...fieldSt,fontFamily:'var(--nf)',fontSize:12}})]}),
    t("button",{onClick:save,className:"w100 act95 tr",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:14,fontWeight:600},children:"Save settings"})
  ]})});
}
// Main Price Watch surface — rendered inside GroceriesView's padded body, so no header of its own.
function PriceWatchView({data,persist,onView}){
  const cur=data.currency,pw=pwOf(data);
  const products=useMemo(()=>pwProducts(data),[data.priceWatch]);
  const[edit,sEdit]=useState(null);
  const[cap,sCap]=useState(null);
  const[showSet,sShowSet]=useState(false);
  const[toast,sToast]=useState(null);
  useEffect(()=>{if(!toast)return;const id=setTimeout(()=>sToast(null),3600);return()=>clearTimeout(id)},[toast]);
  const today=pwTodayKey();
  const doneToday=(pw.checkins[today]||{}).done||[];
  const dropsToday=pwDropsOn(data,today);
  const monthStart=(()=>{const b=new Date(ps(new Date(),data.monthStartDay||1));return b.getTime()})();
  const savedMonth=pwSavedSince(data,monthStart);
  const under=products.filter(p=>{const d=pwDelta(p);return d&&d.under});
  const sorted=useMemo(()=>[...products].sort((a,b)=>{
    const da=pwDelta(a),db=pwDelta(b);
    const ua=da&&da.under?0:1,ub=db&&db.under?0:1;
    if(ua!==ub)return ua-ub;
    return pwLastSeen(a)-pwLastSeen(b);
  }),[products]);
  const saveProduct=(prod)=>{
    const exists=pw.products.some(x=>x&&x.id===prod.id);
    persist({priceWatch:{...pw,products:exists?pw.products.map(x=>x&&x.id===prod.id?prod:x):[...pw.products,prod]}});
    sEdit(null);
  };
  const delProduct=(id)=>{persist({priceWatch:{...pw,products:pw.products.filter(x=>x&&x.id!==id),logs:pw.logs.filter(l=>l&&l.productId!==id)}});sEdit(null)};
  const tile=(lbl,val,col)=>o("div",{className:"f1",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 11px"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:lbl}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:col||c.tx,marginTop:4},children:val})
  ]});
  const rowBtn=(emoji,title,sub,onClick)=>o("button",{onClick,className:"w100 act95 tr f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 13px",gap:10,marginBottom:10},children:[
    o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[t("span",{style:{fontSize:15},children:emoji}),o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:title}),t("div",{className:"tru",style:{fontSize:10.5,color:c.tm,marginTop:1},children:sub})]})]}),
    t(CR,{size:15,color:c.tm})
  ]});
  const pct=products.length?doneToday.length/products.length:0;
  return o("div",{children:[
    o("div",{className:"f",style:{gap:8,marginBottom:8},children:[
      tile("TRACKING",String(products.length)),
      tile("UNDER TARGET",String(under.length),under.length?c.mt:c.tx),
      tile("SAVED THIS MONTH",fm(savedMonth,cur),savedMonth>0?c.mt:c.tx)
    ]}),
    (pw.streak.count>0||dropsToday.length>0)&&o("div",{className:"f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"9px 12px",marginBottom:12,gap:10},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.td},children:pw.streak.count>0?"🔥 "+pw.streak.count+"-day check-in streak":"No streak yet"}),
      dropsToday.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.mt},children:dropsToday.length+" drop"+(dropsToday.length===1?"":"s")+" today"})
    ]}),
    products.length>0&&o("button",{onClick:()=>onView("priceWatchCheckin"),className:"w100 act95 tr",style:{background:`linear-gradient(135deg,${c.mt}1c,${c.sfg})`,border:`1px solid ${c.mt}55`,borderRadius:14,padding:"13px 14px",marginBottom:12,textAlign:"left"},children:[
      o("div",{className:"f ia jb",style:{gap:10,marginBottom:8},children:[
        o("div",{className:"f ia",style:{gap:9,minWidth:0},children:[t("span",{style:{fontSize:17},children:pct>=1?"✅":"🎯"}),o("div",{className:"tl minw0",children:[
          t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:pct>=1?"Today's check-in is done":"Start today's check-in"}),
          t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:doneToday.length+" of "+products.length+" checked"})
        ]})]}),
        t(CR,{size:16,color:c.mt})
      ]}),
      t("div",{style:{height:5,borderRadius:999,background:c.sf2,overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.round(pct*100)+"%",background:c.mt,borderRadius:999,transition:"width .3s"}})})
    ]}),
    products.length===0?o("div",{style:{textAlign:"center",padding:"40px 16px"},children:[
      t("div",{style:{fontSize:40,marginBottom:10},children:"🎯"}),
      t("div",{style:{fontSize:14,color:c.td,fontWeight:500,marginBottom:4},children:"Nothing on your watchlist"}),
      t("div",{style:{fontSize:12,color:c.tm,marginBottom:16,lineHeight:1.5},children:"Add a product with the price you want to pay. Check Zepto, Instamart, Blinkit, Amazon Now and Flipkart Minutes each day — every price under your target gets logged with the date."}),
      t("button",{onClick:()=>sEdit({}),className:"act95 tr",style:{padding:"11px 20px",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:13,fontWeight:600},children:"+ Track your first product"})
    ]}):o(Fragment,{children:[
      o("div",{className:"f fc",style:{gap:10,marginBottom:12},children:sorted.map(p=>t(PWCard,{key:p.id,p,cur,checked:doneToday.includes(p.id),onCapture:sid=>sCap({p,sid}),onEdit:()=>sEdit(p)}))}),
      t("button",{onClick:()=>sEdit({}),className:"w100 act95 tr",style:{padding:"11px 0",background:"transparent",border:`1px dashed ${c.brs}`,borderRadius:12,color:c.td,fontSize:12.5,fontWeight:500,marginBottom:14},children:"+ Track another product"})
    ]}),
    rowBtn("📉","Price drop log",pw.logs.length?pw.logs.length+" logged drop"+(pw.logs.length===1?"":"s"):"Nothing under target yet",()=>onView("priceWatchLog")),
    rowBtn("⚙️","Price Watch settings",(pw.cfg.remindOn?"Reminder "+pw.cfg.remindAt:"Reminder off")+" · "+(pw.cfg.proxyUrl?"live fetch on":"live fetch off"),()=>sShowSet(true)),
    edit&&t(PWProductSht,{editing:edit,onSave:saveProduct,onDelete:delProduct,onClose:()=>sEdit(null)}),
    cap&&t(PWCaptureSht,{data,persist,product:cap.p,storeId:cap.sid,onClose:()=>sCap(null),onDrop:l=>sToast(l)}),
    showSet&&t(PWSettingsSht,{data,persist,onClose:()=>sShowSet(false)}),
    toast&&t("div",{className:"fi",style:{position:"fixed",left:16,right:16,bottom:92,zIndex:70,background:c.mt,color:"#0a0a0a",borderRadius:14,padding:"12px 16px",boxShadow:"0 8px 28px rgba(0,0,0,.35)"},children:o("div",{className:"f ia jb",style:{gap:10},children:[
      o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,fontWeight:700},children:"🎉 Price drop logged"}),t("div",{className:"tru",style:{fontSize:11,marginTop:2},children:toast.name+" · "+(PW_STORE_BY_ID[toast.store]||{}).l+" · "+fm(toast.price,cur)})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:700,flexShrink:0},children:"−"+toast.savedPct.toFixed(0)+"%"})
    ]})})
  ]});
}
function PriceWatchCheckin({data,persist,onClose}){
  const cur=data.currency,pw=pwOf(data);
  const products=useMemo(()=>pwProducts(data),[data.priceWatch]);
  const today=pwTodayKey();
  const done=(pw.checkins[today]||{}).done||[];
  const[idx,sIdx]=useState(()=>{const i=products.findIndex(p=>!done.includes(p.id));return i<0?products.length:i});
  const[cap,sCap]=useState(null);
  const p=products[idx]||null;
  const mark=(pid)=>{
    const cur2=pwOf(data),ck=cur2.checkins[today]||{done:[],at:Date.now()};
    if(ck.done.includes(pid)){sIdx(i=>i+1);return}
    const nextDone=[...ck.done,pid];
    const all=pwProducts(data).every(x=>nextDone.includes(x.id));
    persist({priceWatch:{...cur2,checkins:{...cur2.checkins,[today]:{done:nextDone,at:Date.now()}},streak:all?pwStreakNext(cur2.streak,today):cur2.streak}});
    sIdx(i=>i+1);
  };
  const pct=products.length?Math.min(1,idx/products.length):0;
  const R=26,CIRC=2*Math.PI*R;
  const ring=t("svg",{width:62,height:62,viewBox:"0 0 64 64",style:{flexShrink:0},children:o("g",{children:[
    t("circle",{cx:32,cy:32,r:R,fill:"none",stroke:c.sf2,strokeWidth:6}),
    t("circle",{cx:32,cy:32,r:R,fill:"none",stroke:c.mt,strokeWidth:6,strokeLinecap:"round",strokeDasharray:CIRC,strokeDashoffset:CIRC*(1-pct),transform:"rotate(-90 32 32)",style:{transition:"stroke-dashoffset .35s"}}),
    t("text",{x:32,y:36,textAnchor:"middle",style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,fill:c.tx},children:String(Math.min(idx,products.length))})
  ]})});
  const body=products.length===0?o("div",{style:{textAlign:"center",padding:"48px 20px"},children:[
    t("div",{style:{fontSize:40,marginBottom:10},children:"🎯"}),
    t("div",{style:{fontSize:13.5,color:c.td},children:"Add a product to your watchlist first."})
  ]}):!p?o("div",{style:{textAlign:"center",padding:"40px 12px"},children:[
    t("div",{style:{fontSize:46,marginBottom:12},children:"✅"}),
    t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx,marginBottom:6},children:"Check-in complete"}),
    t("div",{style:{fontSize:12.5,color:c.tm,marginBottom:18,lineHeight:1.5},children:"You've been through every product on your watchlist today."}),
    o("div",{className:"f",style:{gap:8,marginBottom:18},children:[
      o("div",{className:"f1",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 10px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:"STREAK"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:19,fontWeight:700,color:c.mt,marginTop:4},children:"🔥 "+pwOf(data).streak.count})
      ]}),
      o("div",{className:"f1",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 10px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:"DROPS TODAY"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:19,fontWeight:700,color:c.tx,marginTop:4},children:String(pwDropsOn(data,today).length)})
      ]})
    ]}),
    t("button",{onClick:onClose,className:"act95 tr",style:{padding:"12px 26px",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:13.5,fontWeight:600},children:"Back to Price Watch"})
  ]}):o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:14,marginBottom:16},children:[ring,o("div",{className:"minw0",children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1},children:"PRODUCT "+(idx+1)+" OF "+products.length}),
      t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:20,color:c.tx,marginTop:2},children:(p.emoji||"🛒")+" "+p.name}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,marginTop:3},children:"target "+fm(pwTarget(p),cur)+" · best "+(pwBest(p)?fm(pwBest(p).price,cur):"—")})
    ]})]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"TAP A STORE TO RECORD TODAY'S PRICE"}),
    o("div",{className:"f fc",style:{gap:8,marginBottom:16},children:PW_STORES.map(s=>{
      const last=pwLastPrice(p,s.id),st=pwStoreState(p,s.id).last;
      const fresh=st&&pwDayKey(st.at)===today;
      const drop=last!=null&&pwIsDrop(last,pwTarget(p));
      return o("button",{key:s.id,onClick:()=>sCap(s.id),className:"w100 act95 tr f ia jb",style:{gap:10,padding:"12px 13px",background:fresh?c.mt+"12":c.sfg,border:`1px solid ${fresh?c.mt+"55":c.brs}`,borderRadius:12},children:[
        o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[
          t("span",{style:{fontSize:16,flexShrink:0},children:s.e}),
          o("div",{className:"tl minw0",children:[
            t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:s.l}),
            t("div",{style:{fontSize:10,color:c.tm,marginTop:1},children:fresh?"checked today":(st?"last "+rd(st.at):"never checked")})
          ]})
        ]}),
        o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:600,color:drop?c.mt:(last!=null?c.tx:c.tm)},children:last!=null?fm(last,cur):"—"}),
          fresh?t(Check,{size:14,color:c.mt}):t(CR,{size:14,color:c.tm})
        ]})
      ]});
    })}),
    o("div",{className:"f",style:{gap:8},children:[
      t("button",{onClick:()=>sIdx(i=>i+1),className:"act95 tr f1",style:{padding:"12px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13},children:"Skip"}),
      t("button",{onClick:()=>mark(p.id),className:"act95 tr f1",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontSize:13.5,fontWeight:600},children:"Checked →"})
    ]}),
    idx>0&&t("button",{onClick:()=>sIdx(i=>Math.max(0,i-1)),className:"w100 act95 tr",style:{marginTop:10,padding:"10px 0",background:"transparent",border:"none",color:c.tm,fontSize:12},children:"← Previous product"})
  ]});
  return o("div",{style:{padding:"8px 0 40px"},children:[
    t(SH,{title:t("em",{children:"Daily check-in"}),onBack:onClose}),
    o("div",{style:{padding:"0 24px"},children:[body]}),
    cap&&p&&t(PWCaptureSht,{data,persist,product:p,storeId:cap,onClose:()=>sCap(null)})
  ]});
}
function PriceWatchLog({data,onClose}){
  const cur=data.currency,pw=pwOf(data);
  const[pF,sPF]=useState(null);
  const[sF,sSF]=useState(null);
  const logs=useMemo(()=>pw.logs.filter(l=>l&&(!pF||l.productId===pF)&&(!sF||l.store===sF)).sort((a,b)=>b.at-a.at),[pw.logs,pF,sF]);
  const days=useMemo(()=>{const m=new Map();for(const l of logs){const k=pwDayKey(l.at);if(!m.has(k))m.set(k,[]);m.get(k).push(l)}return[...m.entries()]},[logs]);
  const names=useMemo(()=>{const m=new Map();for(const l of pw.logs)if(l&&!m.has(l.productId))m.set(l.productId,l.name);return[...m.entries()]},[pw.logs]);
  const storesUsed=useMemo(()=>[...new Set(pw.logs.map(l=>l&&l.store).filter(Boolean))],[pw.logs]);
  const totalSaved=logs.reduce((s,l)=>s+Math.max(0,(l.target||0)-(l.price||0)),0);
  const exportRows=()=>{const rows=[["Date","Time","Product","Store","Price","Target","Saved","% under","Source","Currency"]];
    for(const l of logs)rows.push([new Date(l.at).toLocaleDateString("en-CA"),new Date(l.at).toLocaleTimeString("en-US"),l.name||"",(PW_STORE_BY_ID[l.store]||{}).l||l.store,Number(l.price||0).toFixed(2),Number(l.target||0).toFixed(2),Math.max(0,(l.target||0)-(l.price||0)).toFixed(2),Number(l.savedPct||0).toFixed(1),PW_SRC_LABEL[l.src]||l.src||"",cur]);
    dlCSV("price-drops.csv",rows)};
  const chip=(on,label,onClick,key)=>t("button",{key,onClick,className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:on?c.mt+"26":c.sf2,border:`1px solid ${on?c.mt:c.brs}`,borderRadius:999,fontSize:11.5,color:on?c.mt:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:label});
  return o("div",{style:{padding:"8px 0 40px"},children:[
    t(SH,{title:t("em",{children:"Price drop log"}),onBack:onClose}),
    o("div",{style:{padding:"0 24px"},children:[
      pw.logs.length===0?o("div",{style:{textAlign:"center",padding:"48px 20px"},children:[
        t("div",{style:{fontSize:40,marginBottom:10},children:"📉"}),
        t("div",{style:{fontSize:14,color:c.td,fontWeight:500,marginBottom:4},children:"No drops logged yet"}),
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:"Every time you record a price below a product's target, it lands here with the date, the store and how much you'd save."})
      ]}):o(Fragment,{children:[
        o("div",{className:"f ia jb",style:{background:`linear-gradient(135deg,${c.mt}14,${c.sfg})`,border:`1px solid ${c.mt}44`,borderRadius:12,padding:"11px 13px",marginBottom:12},children:[
          o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"TOTAL UNDER TARGET"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:17,fontWeight:700,color:c.mt,marginTop:3},children:fm(totalSaved,cur)})]}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td},children:logs.length+" drop"+(logs.length===1?"":"s")})
        ]}),
        names.length>1&&o("div",{className:"f sx",style:{gap:6,marginBottom:8,overflowX:"auto"},children:[chip(!pF,"All products",()=>sPF(null),"all"),...names.map(([id,n])=>chip(pF===id,n,()=>sPF(pF===id?null:id),id))]}),
        storesUsed.length>1&&o("div",{className:"f sx",style:{gap:6,marginBottom:14,overflowX:"auto"},children:[chip(!sF,"All stores",()=>sSF(null),"all"),...storesUsed.map(id=>chip(sF===id,((PW_STORE_BY_ID[id]||{}).e||"")+" "+((PW_STORE_BY_ID[id]||{}).l||id),()=>sSF(sF===id?null:id),id))]}),
        t("button",{onClick:exportRows,className:"w100 act90 trt f ia jc noprint",style:{gap:6,padding:"11px 0",background:c.sf3||c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,fontWeight:600,letterSpacing:.5,marginBottom:16},children:[t(Dl,{size:13,color:c.tx}),"EXPORT CSV"]}),
        days.length===0?t("div",{style:{textAlign:"center",padding:"32px 0",fontSize:12.5,color:c.tm},children:"No drops match those filters."}):o("div",{className:"f fc",style:{gap:18},children:days.map(([day,items])=>o("div",{key:day,children:[
          o("div",{className:"f ia jb",style:{marginBottom:8},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:11,fontWeight:700,color:c.tx},children:new Date(items[0].at).toLocaleDateString("en-US",{weekday:"short",day:"numeric",month:"short"})}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.mt},children:"−"+fm(items.reduce((s,l)=>s+Math.max(0,(l.target||0)-(l.price||0)),0),cur)})
          ]}),
          o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,overflow:"hidden"},children:items.map((l,i)=>{const st=PW_STORE_BY_ID[l.store]||{};return o("div",{key:l.id||i,className:"f ia jb",style:{gap:10,padding:"11px 13px",borderBottom:i===items.length-1?"none":`1px solid ${c.brs}`},children:[
            o("div",{className:"f ia",style:{gap:9,minWidth:0},children:[
              t("span",{style:{fontSize:14,flexShrink:0},children:st.e||"🛒"}),
              o("div",{className:"tl minw0",children:[
                t("div",{className:"tru",style:{fontSize:12.5,fontWeight:500,color:c.tx},children:l.name}),
                t("div",{style:{fontSize:10,color:c.tm,marginTop:1},children:(st.l||l.store)+" · target "+fm(l.target,cur)+" · "+new Date(l.at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})})
              ]})
            ]}),
            o("div",{className:"trg",style:{flexShrink:0},children:[
              t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:700,color:c.mt},children:fm(l.price,cur)}),
              t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.mt,marginTop:1},children:"▼ "+Number(l.savedPct||0).toFixed(0)+"%"})
            ]})
          ]})})})
        ]}))})
      ]})
    ]})
  ]});
}
