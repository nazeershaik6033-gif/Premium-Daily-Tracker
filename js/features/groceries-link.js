// === Groceries: giving a spend its items ===
// Spends with no items show as paper receipts (GlStrip). GlLink opens one at a time (GlBill: tap your usual
// items at that shop, scan, paste or type), all of them (GlAll), or pairs many bill photos (GlMatch).
// Photos are read by the photo sorter and wait in data.photoSort; the ones picked here carry groc:true.
const glName=e=>e.merchant||e.payee||e.note||co(e.category).label;
const glCol=n=>{const L=[c.mt,c.ac,c.co,c.lv,c.gd,c.sk];let h=0;for(const x of grocKey(n)||"x")h=(h*31+x.charCodeAt(0))>>>0;return L[h%L.length]};
const glDay=ts=>{const n=Math.round((ds()-ds(ts))/864e5);return n===0?"Today":n===1?"Yesterday":new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"})};
const GL_ZIG="polygon(0 0,100% 0,100% calc(100% - 7px),"+Array.from({length:24},(_,i)=>`${(100-(i+.5)*100/24).toFixed(2)}% 100%,${(100-(i+1)*100/24).toFixed(2)}% calc(100% - 7px)`).join(",")+")";
// What you usually buy at this shop, most often first. With no history there, what you buy anywhere.
function glUsual(allGroc,merchant){
  const key=grocKey(merchant),all=grocBuys(allGroc),here=key?all.filter(b=>grocKey(b.e.merchant)===key):[],own=here.length>0,m=new Map();
  for(const b of own?here:all){const x=m.get(b.key);if(x)x.n++;else m.set(b.key,{key:b.key,name:b.name,n:1,last:b.date,q:grocQty(b.it)||1,p:grocUnitPrice(b.it),it:b.it,sub:b.sub})}
  return{own,list:[...m.values()].sort((a,b)=>b.n-a.n||b.last-a.last).slice(0,12)};
}
// How much of a period's grocery money has its items.
const glShare=L=>L.reduce((a,e)=>{const v=+e.amount||0;return{all:a.all+v,has:a.has+Math.min(v,grocSum(grocItemsOf(e)))}},{all:0,has:0});
// Expenses a read bill could belong to, best first. sure = same total, and the shop or the day agrees too.
function glMatches(d,r){
  const tot=+r.total||0,ks=phWord(r.store),out=[];if(!(tot>0))return out;
  for(const e of d.expenses||[]){
    if(!e||e.type!=="expense"||e.archived||grocItemsOf(e).length||!(e.amount>0))continue;
    const df=Math.abs(e.amount-tot),dd=r.date?Math.abs(grocDayIdx(e.date)-grocDayIdx(r.date)):null;
    if(dd!=null?dd>5:Date.now()-e.date>120*864e5)continue;
    const T=phWord(glName(e)),shop=ks.some(w=>T.includes(w)),a=df<=1?3:df<=tot*.03?2:df<=tot*.1&&shop?1:0;if(!a)continue;
    const s=a+(shop?2:0)+(dd==null?0:dd===0?2:dd<=2?1:0);if(s<3)continue;
    out.push({e,s,df,sure:a===3&&(shop||dd!=null&&dd<=1)});
  }
  return out.sort((a,b)=>b.s-a.s||a.df-b.df);
}
const glPhotos=d=>phOf(d).items.filter(x=>x.groc||x.st==="ready"&&x.sec==="groceries");
// Each read photo with its expense. An expense is offered to one photo only. skip: {photo id: [expense ids refused]}.
function glPairs(d,skip,pick){
  const L=glPhotos(d).map(it=>({it,c:it.st==="ready"?it.src&&it.src.kind==="exp"?(d.expenses||[]).filter(e=>e.id===it.src.id).map(e=>({e,s:9,sure:true})):glMatches(d,it.r||{}).filter(x=>!((skip||{})[it.id]||[]).includes(x.e.id)):[]}));
  const used=new Set(),by={};
  for(const x of L){const id=(pick||{})[x.it.id],e=id&&(d.expenses||[]).find(y=>y.id===id);if(e){by[x.it.id]={e,s:9,sure:false};used.add(e.id)}}
  for(const x of L.flatMap(y=>y.c.map(m=>({id:y.it.id,m}))).sort((a,b)=>b.m.s-a.m.s))if(!by[x.id]&&!used.has(x.m.e.id)){by[x.id]=x.m;used.add(x.m.e.id)}
  return L.map(x=>({it:x.it,m:by[x.it.id]||null}));
}

// ---- pieces ----
const glDot=(n,z)=>{const k=glCol(n);return t("span",{"aria-hidden":"true",className:"f ia jc",style:{width:z,height:z,borderRadius:99,background:k,color:fgOn(k),fontSize:z>40?20:13,fontWeight:700,flexShrink:0},children:(String(n).match(/[\p{L}\p{N}]/u)||["•"])[0].toUpperCase()})};
const glPaper=(ch,pad)=>t("div",{style:{filter:"drop-shadow(0 4px 10px rgba(30,40,90,.16))"},children:t("div",{style:{background:c.sfg,clipPath:GL_ZIG,WebkitClipPath:GL_ZIG,borderRadius:"16px 16px 0 0",padding:pad},children:ch})});
const glDash=m=>t("div",{style:{borderTop:`1.5px dashed ${c.br}`,margin:m}});
const glBar=(v,all)=>t("div",{style:{height:8,borderRadius:99,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:(all>0?Math.min(100,Math.max(v>0?3:0,v/all*100)):0)+"%",height:8,borderRadius:99,background:c.mt,transition:"width .35s"}})});
const glBtn=(l,f,main,x)=>t("button",{key:l,onClick:f,className:"f1 act95 trt",style:{minHeight:48,padding:"0 12px",borderRadius:999,border:"none",background:main?c.ac:c.sf2,color:main?c.onAc||fgOn(c.ac):c.tx,fontSize:15,fontWeight:600,...x},children:l});
const glPg=()=>({background:c.sfg,boxShadow:cardSh()});
const glFaint=(w,i)=>o("div",{key:i,className:"f jb",style:{marginTop:8},children:[t("i",{style:{width:w+"%",height:5,borderRadius:9,background:c.sf3||c.sf2}}),t("i",{style:{width:"18%",height:5,borderRadius:9,background:c.sf3||c.sf2}})]});
function GlReceipt({e,cur,onClick,w}){const n=glName(e);
  return t("button",{onClick,"data-gl-rec":e.id,"aria-label":`Add items to ${n}, ${fm(e.amount||0,cur)}`,className:"act95 trt",style:{width:w||138,flexShrink:0,background:"transparent",border:"none",padding:0,color:"inherit",textAlign:"left"},
    children:glPaper(o(Fragment,{children:[o("div",{className:"f ia",style:{gap:8},children:[glDot(n,28),t("span",{className:"tru",style:{fontSize:13,fontWeight:700,color:c.tx,minWidth:0},children:n})]}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:5},children:glDay(e.date)+((e.photos||[]).length?" · has photo":"")}),glFaint(56,0),glFaint(42,1),glDash("10px 0 7px"),
      t("div",{style:{fontFamily:"var(--nf)",fontSize:17,fontWeight:700,color:c.tx},children:fm(e.amount||0,cur)})]}),"12px 12px 20px")})}
const glFile=(ref,on,many)=>t("input",{ref,type:"file",accept:"image/*",multiple:!!many,"aria-label":many?"Choose bill photos":"Bill photo",style:{display:"none"},onChange:e=>{const L=Array.from(e.target.files||[]);e.target.value="";if(L.length)on(L)}});

// ---- on the Groceries screen ----
function GlStrip({data,needs,scoped,onOpen}){
  const cur=data.currency,ph=glPhotos(data).length,S=glShare(scoped);if(!needs.length&&!ph)return null;
  return o("section",{"data-gl":"strip",style:{margin:"18px 0 14px"},children:[
    o("div",{className:"f ia jb",style:{padding:"0 4px"},children:[t("h2",{style:{fontSize:17,fontWeight:700,color:c.tx,margin:0},children:needs.length?`${needs.length} bill${needs.length===1?"":"s"} without items`:"Bill photos"}),
      needs.length>1&&t("button",{onClick:()=>onOpen({v:"all"}),className:"act95",style:{minHeight:44,padding:"0 4px",background:"transparent",border:"none",color:c.ac,fontSize:15,fontWeight:600},children:"See all"})]}),
    o("div",{className:"f sx",style:{gap:12,overflowX:"auto",margin:`0 -${GUT}px`,padding:`6px ${GUT}px 14px`,alignItems:"stretch"},children:[
      ...needs.slice(0,10).map(e=>t(GlReceipt,{key:e.id,e,cur,onClick:()=>onOpen({v:"one",id:e.id})})),
      o("button",{key:"m",onClick:()=>onOpen({v:"match"}),className:"act95 trt",style:{width:138,flexShrink:0,borderRadius:16,border:`1.5px dashed ${c.ac}`,background:c.ac+"12",color:c.ac,padding:12,textAlign:"left",display:"flex",flexDirection:"column",justifyContent:"space-between",gap:10,marginBottom:7,order:ph?-1:0},children:[
        t(ImgIc,{size:22}),o("span",{children:[t("div",{style:{fontSize:15,fontWeight:700,lineHeight:1.25},children:ph?`${ph} photo${ph===1?"":"s"} to link`:"Match photos"}),t("div",{style:{fontSize:12,color:c.td,marginTop:3,lineHeight:1.35},children:ph?"Check each pair":"Many bills at once"})]})]})]}),
    S.all>0&&o("div",{style:{padding:"0 4px"},children:[o("div",{className:"f ia jb",style:{fontSize:13,color:c.tm,marginBottom:6},children:[t("span",{children:"Money with its items"}),t("span",{style:{fontFamily:"var(--nf)",fontWeight:600,color:c.td},children:`${fm(Math.round(S.has),cur)} of ${fm(Math.round(S.all),cur)}`})]}),glBar(S.has,S.all)]})]});
}

// ---- one bill ----
function GlBill({data,e,allGroc,need,pos,onSave,onIgnore,onLater,onHost}){
  const cur=data.currency,n=glName(e),U=useMemo(()=>glUsual(allGroc,e.merchant),[allGroc,e.merchant]),[on,sOn]=useState({}),ref=useRef(null);
  const card=(data.cards||[]).find(x=>x.id===e.cardId),acc=(data.accounts||[]).find(x=>x.id===e.accountId),rows=U.list.filter(x=>on[x.key]),num=x=>parseFloat(x)||0;
  const sum=_r2(rows.reduce((a,x)=>a+on[x.key].q*num(on[x.key].p),0)),amt=+e.amount||0,over=sum>amt+1;
  const items=()=>rows.filter(x=>on[x.key].q>0).map(x=>({n:x.name,q:on[x.key].q,u:grocUnit(x.it),p:num(on[x.key].p),mrp:x.it.mrp||null,disc:null,s:x.sub}));
  const tog=x=>sOn(m=>{const r={...m};if(r[x.key])delete r[x.key];else r[x.key]={q:x.q,p:String(x.p)};return r}),up=(k,p)=>sOn(m=>({...m,[k]:{...m[k],...p}}));
  const st=(l,s,f)=>t("button",{onClick:f,"aria-label":l,className:"act90 trt",style:{width:36,height:36,borderRadius:99,border:"none",background:c.sf2,color:c.tx,fontSize:17,fontWeight:600,flexShrink:0},children:s});
  return o("div",{"data-gl":"bill",children:[
    glPaper(o(Fragment,{children:[
      o("div",{className:"f ia",style:{gap:12},children:[glDot(n,48),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:17,fontWeight:700,color:c.tx},children:n}),t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:[glDay(e.date),(card||acc||{}).name].filter(Boolean).join(" · ")})]}),t("div",{style:{fontFamily:"var(--nf)",fontSize:22,fontWeight:700,color:c.tx},children:fm(amt,cur)})]}),
      glDash("16px 0 12px"),
      U.list.length?o(Fragment,{children:[t("div",{style:{fontSize:13,color:c.tm},children:(U.own?`Your usual at ${n}`:"What you often buy")+". Tap what you bought."}),
        t("div",{className:"f",style:{gap:8,flexWrap:"wrap",marginTop:10},children:U.list.map(x=>{const y=!!on[x.key];return t("button",{key:x.key,"aria-pressed":y,onClick:()=>tog(x),className:"act95 trt",style:{minHeight:40,maxWidth:"100%",padding:"0 14px",borderRadius:99,border:"none",background:y?c.mt:c.sf2,color:y?fgOn(c.mt):c.tx,fontSize:13,fontWeight:600},children:(y?"✓ ":"+ ")+x.name})})})]})
        :t("div",{style:{fontSize:15,color:c.td,lineHeight:1.5},children:"Scan or paste this bill. Next time, the things you bought show here to tap."}),
      rows.length>0&&t("div",{style:{marginTop:14},children:rows.map(x=>{const v=on[x.key];return o("div",{key:x.key,"data-gl-line":x.key,className:"f ia",style:{gap:6,minHeight:48,borderTop:`1px solid ${c.brs}`},children:[
        t("span",{className:"f1 minw0",style:{fontSize:15,color:c.tx,overflowWrap:"anywhere",lineHeight:1.3},children:x.name}),st("Less "+x.name,"−",()=>v.q<=1?tog(x):up(x.key,{q:_r2(v.q-1)})),
        t("span",{style:{minWidth:22,textAlign:"center",fontFamily:"var(--nf)",fontSize:15,color:c.tx},children:v.q}),st("More "+x.name,"+",()=>up(x.key,{q:_r2(v.q+1)})),
        t("input",{value:v.p,inputMode:"decimal","aria-label":"Price of one "+x.name,onChange:z=>up(x.key,{p:z.target.value.replace(/[^\d.]/g,"")}),style:{width:68,boxSizing:"border-box",minHeight:40,borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:16,textAlign:"right",padding:"0 8px",fontFamily:"var(--nf)"}})]})})}),
      rows.length>0&&o("div",{style:{marginTop:14},children:[o("div",{className:"f ia jb",style:{fontSize:13,marginBottom:6},children:[t("span",{style:{color:c.tm},children:over?`${fm(_r2(sum-amt),cur)} more than you paid`:sum>=amt-1?"The whole bill":`${fm(_r2(amt-sum),cur)} stays as "${GROC_UNLISTED}"`}),
        t("span",{"data-gl":"sum",style:{fontFamily:"var(--nf)",fontWeight:700,color:over?c.ro:c.mt},children:fm(sum,cur)})]}),glBar(sum,amt)]})]}),"20px 18px 30px"),
    rows.length>0&&t("div",{className:"f",style:{marginTop:16},children:glBtn(`Save ${rows.length} item${rows.length===1?"":"s"}`,()=>onSave(items()),true)}),
    glFile(ref,L=>onHost({file:L[0],items:items()})),
    o("div",{className:"f",style:{gap:10,marginTop:rows.length?10:16},children:[glBtn("Scan bill",()=>ref.current&&ref.current.click(),!rows.length,rows.length?glPg():null),glBtn("Paste list",()=>onHost({paste:true,items:items()}),false,glPg()),glBtn("Type",()=>onHost({items:items()}),false,glPg())]}),
    o("div",{className:"f",style:{gap:10,marginTop:6},children:[need&&glBtn("Not groceries",onIgnore,false,{background:"transparent",color:c.td}),pos>1&&glBtn("Later",onLater,false,{background:"transparent",color:c.td})]})]});
}

// ---- pair photos with expenses ----
function GlMatch({data,persist,onView}){
  const cur=data.currency,ref=useRef(null),[busy,sBusy]=useState(false),[skip,sSkip]=useState({}),[pick,sPick]=useState({}),[open,sOpen]=useState(null),[ed,sEd]=useState({}),[done,sDone]=useState([]);
  const L=useMemo(()=>glPairs(data,skip,pick),[data.expenses,data.photoSort,skip,pick]),src=usePhotoSrc(useMemo(()=>L.map(x=>({id:x.it.pid})),[data.photoSort]));
  const form=it=>({...phForm(it,data),sec:"groceries",...(ed[it.id]||{})}),ready=L.filter(x=>x.it.st==="ready"),wait=L.length-ready.length;
  const add=async f=>{sBusy(true);const n=(await phAdd(f)).map(x=>({...x,groc:true}));sBusy(false);if(n.length){const Q=phOf(data);persist({photoSort:{...Q,items:[...Q.items,...n]},_noHist:true})}};
  const link=P=>{let d=data,all={};const ok=[];for(const x of P){const f={...form(x.it),same:x.m?x.m.e.id:null};if(!phOk(f,x.it))continue;const p=phSave(d,x.it,f);d={...d,...p};all={...all,...p};ok.push({id:x.it.id,name:x.m?glName(x.m.e):f.store||"New expense",n:f.rows.filter(y=>y.on).length,made:!x.m})}
    if(ok.length){persist(all);sDone(z=>[...ok,...z])}};
  const drop=it=>{if(!it.src)idbDelFile(it.pid);const P=phOf(data);persist({photoSort:{...P,items:P.items.filter(x=>x.id!==it.id)},_noHist:true})};
  const sure=ready.filter(x=>x.m&&x.m.sure&&phOk(form(x.it),x.it)&&!(x.it.r||{}).low);
  const side=(h,a,b,x)=>o("div",{className:"f1 minw0",style:{borderRadius:14,background:c.sf2,padding:"12px 14px",...x},children:[t("div",{style:{fontSize:12,color:c.tm},children:h}),t("div",{style:{fontSize:15,fontWeight:700,color:c.tx,marginTop:3,overflowWrap:"anywhere",lineHeight:1.25},children:a}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:b})]});
  const card=({it,m})=>{const f=form(it),r=it.r||{},n=f.rows.filter(x=>x.on).length,u=src({id:it.pid}),tot=parseFloat(f.total)||phSum(f),set=(i,p)=>sEd(z=>({...z,[it.id]:{rows:f.rows.map((y,j)=>j===i?{...y,...p}:y)}})),canN=(data.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&!grocItemsOf(e).length&&Date.now()-e.date<120*864e5).sort((a,b)=>b.date-a.date).slice(0,60);
    return o("div",{key:it.id,"data-gl-pair":m?m.e.id:"none",style:{background:c.sfg,borderRadius:22,padding:14,marginTop:12,boxShadow:cardSh(),border:c.aurora?"none":`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia",children:[side("Bill photo",n?`${n} item${n===1?"":"s"}`:"No items read",[tot>0&&fm(tot,cur),r.date&&glDay(r.date)].filter(Boolean).join(" · ")||"Not clear"),
        t("span",{"aria-hidden":"true",className:"f ia jc",style:{width:42,height:42,margin:"0 -10px",zIndex:1,borderRadius:99,border:`4px solid ${c.sfg}`,boxSizing:"border-box",background:m?m.sure?c.mt:c.ac:c.gd,color:fgOn(m?m.sure?c.mt:c.ac:c.gd),fontSize:15,fontWeight:700,flexShrink:0},children:m?m.sure?"✓":"≈":"?"}),
        m?side("Expense",glName(m.e),`${fm(m.e.amount,cur)} · ${glDay(m.e.date)}`,{paddingLeft:20}):side("Expense","No match","Choose below",{paddingLeft:20})]}),
      m&&tot>0&&Math.abs(tot-m.e.amount)>1&&t("div",{style:{fontSize:13,color:c.td,marginTop:10,lineHeight:1.45},children:`The bill is ${fm(_r2(Math.abs(tot-m.e.amount)),cur)} ${tot>m.e.amount?"more":"less"} than the expense. The expense stays as it is.`}),
      o("div",{className:"f ia jb",style:{marginTop:4},children:[n||f.rows.length?t("button",{onClick:()=>sOpen(open===it.id?null:it.id),"aria-expanded":open===it.id,className:"act95",style:{minHeight:44,padding:"0 4px",background:"transparent",border:"none",color:c.ac,fontSize:15,fontWeight:600},children:open===it.id?"Hide items":r.low?`Check items, ${r.low} not clear`:"Check items"}):t("span",{}),
        t("button",{onClick:()=>drop(it),className:"act95",style:{minHeight:44,padding:"0 4px",background:"transparent",border:"none",color:c.tm,fontSize:13},children:"Remove photo"})]}),
      open===it.id&&o("div",{style:{marginBottom:10},children:[u&&t("img",{src:u,alt:"The bill",style:{width:"100%",maxHeight:240,objectFit:"contain",borderRadius:12,background:c.sf2,marginBottom:8}}),
        ...f.rows.map((x,i)=>o("div",{key:i,className:"f ia",style:{gap:8,padding:"4px 0",opacity:x.on?1:.45},children:[t("input",{type:"checkbox",checked:x.on,"aria-label":"Keep "+x.name,onChange:z=>set(i,{on:z.target.checked}),style:{width:22,height:22,flexShrink:0,accentColor:c.ac}}),
          t("input",{value:x.name,"aria-label":"Item name",onChange:z=>set(i,{name:z.target.value}),style:{...phInp(),marginTop:0,flex:1,minWidth:0,borderColor:x.ok===false?c.gd:c.brs}}),
          t("input",{value:x.paid,"aria-label":"Price",inputMode:"decimal",onChange:z=>set(i,{paid:z.target.value.replace(/[^\d.]/g,"")}),style:{...phInp(),marginTop:0,width:84,padding:"10px 8px",textAlign:"right",fontFamily:"var(--nf)"}})]}))]}),
      !m&&t("select",{"aria-label":"Choose the expense",value:"",onChange:e=>{const v=e.target.value;if(v)sPick(z=>({...z,[it.id]:v}))},style:{...phInp(),marginTop:0,marginBottom:10},children:[t("option",{key:"n",value:"",children:"Choose the expense"}),...canN.map(e=>t("option",{key:e.id,value:e.id,children:`${glName(e)} · ${fm(e.amount,cur)} · ${glDay(e.date)}`}))]}),
      phOk(f,it)?o("div",{className:"f",style:{gap:10},children:m?[!(it.src&&it.src.kind==="exp")&&glBtn("Not this one",()=>{sPick(z=>({...z,[it.id]:null}));sSkip(z=>({...z,[it.id]:[...(z[it.id]||[]),m.e.id]}))}),glBtn("Link them",()=>link([{it,m}]),true)]:[glBtn("Save as a new expense",()=>link([{it,m:null}]))]})
        :o("div",{className:"f",children:[glBtn("Open in Photo sorter",()=>onView&&onView("photoSort"))]})]})};
  return o("div",{"data-gl":"match",children:[glFile(ref,add,true),
    !L.length&&!done.length&&o("div",{style:{textAlign:"center",padding:"10px 16px 18px"},children:[t("span",{className:"f ia jc",style:{width:64,height:64,borderRadius:99,background:c.ac+"18",color:c.ac,margin:"0 auto 12px"},children:t(ImgIc,{size:28})}),
      t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Many bills at once"}),t("div",{style:{fontSize:15,color:c.td,lineHeight:1.5,marginTop:4},children:"Each photo is read on your phone and paired with its expense by shop, date and total. You confirm each pair."})]}),
    t("div",{className:"f",children:glBtn(busy?"Adding…":L.length||done.length?"Choose more photos":"Choose bill photos",()=>!busy&&ref.current&&ref.current.click(),!ready.length,ready.length?glPg():null)}),
    wait>0&&t("div",{role:"status",style:{fontSize:13,color:c.td,textAlign:"center",padding:"12px 0 0"},children:`Reading ${wait} photo${wait===1?"":"s"} on your phone. Keep the app open.`}),
    sure.length>1&&t("div",{className:"f",style:{marginTop:12},children:glBtn(`Link all ${sure.length} with the same total`,()=>link(sure),true)}),
    ...ready.map(card),
    ...done.map(x=>o("div",{key:"d"+x.id,role:"status",className:"f ia",style:{gap:10,marginTop:12,padding:"12px 16px",borderRadius:16,background:c.mt+"18",color:c.tx,fontSize:15},children:[t("span",{"aria-hidden":"true",style:{color:c.mt,fontWeight:700},children:"✓"}),`${x.name}: ${x.n} item${x.n===1?"":"s"} ${x.made?"saved as a new expense":"linked"}`]}))]});
}

// ---- the screen behind the strip ----
function GlLink({data,persist,needs,allGroc,start,onBack,onView}){
  const [v,sV]=useState(start||{v:"all"}),[q,sQ]=useState(""),[host,sHost]=useState(null),cur=data.currency,ids=needs.map(x=>x.id);
  const at=ids.indexOf(v.id),e=v.v==="one"?(data.expenses||[]).find(x=>x.id===v.id):null,put=p=>persist({expenses:(data.expenses||[]).map(x=>x.id===v.id?{...x,...p}:x)});
  // After one is done, the next receipt takes its place; after the last, back to Groceries.
  const next=()=>{const r=ids.filter(x=>x!==v.id);at>=0&&r.length?sV({v:"one",id:r[Math.min(at,r.length-1)]}):at<0&&v.back?sV({v:v.back}):onBack()};
  const later=()=>sV({v:"one",id:ids[(at+1)%ids.length]}),fq=q.trim().toLowerCase();
  const found=fq?(data.expenses||[]).filter(x=>x&&!x.archived&&x.type==="expense"&&!ids.includes(x.id)&&!grocItemsOf(x).length&&Date.now()-x.date<120*864e5&&[x.merchant,x.payee,x.note,co(x.category).label,String(x.amount)].join(" ").toLowerCase().includes(fq)).sort((a,b)=>b.date-a.date).slice(0,20):[];
  const grid=L=>t("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:14},children:L.map(x=>t(GlReceipt,{key:x.id,e:x,cur,w:"100%",onClick:()=>sV({v:"one",id:x.id,back:"all"})}))});
  const title=v.v==="match"?"Match photos":v.v==="all"?"Bills without items":at>=0?`${at+1} of ${ids.length}`:"Add items";
  const back=()=>v.back?sV({v:v.back}):onBack();
  return o("div",{"data-gl":"link",style:{padding:"8px 0 40px"},children:[t(SH,{title,onBack:back}),o("div",{style:{padding:`0 ${GUT}px`},children:[
    v.v==="match"&&t(GlMatch,{data,persist,onView}),
    e&&t(GlBill,{key:e.id,data,e,allGroc,need:at>=0,pos:at>=0?ids.length:0,onSave:L=>{put({groceryItems:L,grocery:true,groceryIgnore:undefined});next()},onIgnore:()=>{put({groceryIgnore:true});next()},onLater:later,onHost:s=>sHost({e,s})}),
    v.v==="all"&&o(Fragment,{children:[
      needs.length?grid(needs):t("div",{style:{textAlign:"center",padding:"26px 20px",fontSize:15,color:c.td,background:c.sfg,borderRadius:16,boxShadow:cardSh()},children:"Every grocery spend has its items."}),
      t("div",{className:"f",style:{marginTop:18},children:glBtn("Match many photos",()=>sV({v:"match",back:"all"}),false,glPg())}),
      t("h2",{style:{fontSize:17,fontWeight:700,color:c.tx,margin:"24px 4px 10px"},children:"Another expense"}),
      o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"0 14px",minHeight:48,marginBottom:14},children:[t(Srch,{size:16,color:c.tm}),t("input",{value:q,onChange:x=>sQ(x.target.value),placeholder:"Shop, note or amount","aria-label":"Find an expense",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:"var(--tf)"}})]}),
      fq&&(found.length?grid(found):t("div",{style:{fontSize:13,color:c.tm,textAlign:"center"},children:"No matching expense in the last 4 months."}))]})]}),
    host&&t(GrocItemsHost,{data,persist,expense:host.e,start:host.s,onClose:saved=>{sHost(null);if(saved===true)next()}})]});
}
