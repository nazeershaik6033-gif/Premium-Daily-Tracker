// === PHOTO SORTER ===
// Photos you attach (expenses, Lending Diary, threads) or pick from the gallery are read on the phone and sorted
// into sections. Nothing is saved to a section until you check it. Saved in data.photoSort:
// {on, seen:[photo ids already handled], items:[{id,pid,src,name,at,st:"wait"|"ready",sec,r}]}
// src: where the photo hangs ({kind:"exp"|"lend"|"note",id,sub}), or null for one picked from the gallery.
const PH_SEC={
  groceries:{l:"Groceries",I:()=>IcCart,col:()=>c.mt,s:"Items, prices and shop"},
  expense:{l:"Expenses",I:()=>Wallet,col:()=>c.ac,s:"Shop, date and total"},
  threads:{l:"Threads",I:()=>IcFile,col:()=>c.lv,s:"The text, as a note"},
  lending:{l:"Lending Diary",I:()=>IcUsers,col:()=>c.gd,s:"Person and amount"},
  bills:{l:"Bills",I:()=>Bell,col:()=>c.co,s:"Amount and due date"},
  payslip:{l:"Payslips",I:()=>IcBriefcase,col:()=>c.sk,s:"Opens the payslip reader"},
  unclear:{l:"Not clear",I:()=>Lightbulb,col:()=>c.tm,s:"You choose where it goes"}};
const phOf=d=>({on:true,seen:null,items:[],...((d&&d.photoSort)||{})});
// Every photo attached in the app, with where it hangs.
function phAll(d){
  const out=[],add=(p,src)=>{if(p&&p.id!=null)out.push({pid:String(p.id),name:p.name||"",data:p.data||null,src})};
  for(const e of d.expenses||[])for(const p of e.photos||[])add(p,{kind:"exp",id:e.id});
  for(const x of d.ledger||[])for(const n of x.entries||[])for(const p of n.photos||[])add(p,{kind:"lend",id:x.id,sub:n.id});
  for(const h of d.threads||[])for(const n of h.notes||[])for(const p of n.photos||[])add(p,{kind:"note",id:h.id,sub:n.id});
  return out;
}
// What is new since last time, as a patch, or null. The first run only remembers what is already there.
function phScan(d){
  const P=phOf(d),all=phAll(d),ids=new Set(all.map(x=>x.pid));
  if(!P.seen)return{photoSort:{...P,seen:[...ids]}};
  const seen=new Set(P.seen),fresh=all.filter(x=>!seen.has(x.pid));if(!fresh.length)return null;
  const items=P.on?fresh.filter(x=>!P.items.some(y=>y.pid===x.pid)).map(x=>({id:"ph_"+uid(),pid:x.pid,src:x.src,name:x.name,at:Date.now(),st:"wait"})):[];
  return{photoSort:{...P,seen:[...new Set([...P.seen.filter(x=>ids.has(x)),...fresh.map(x=>x.pid)])],items:[...P.items,...items]}};
}
const phWord=s=>String(s||"").toLowerCase().replace(/[^a-z ]/g," ").split(/\s+/).filter(w=>w.length>2);
// A diary person whose name is printed in the text.
function phPerson(d,text){const T=new Set(phWord(text));
  return(d.ledger||[]).find(p=>{const w=phWord(p.name);return w.length&&w.every(x=>T.has(x))})||null}
// The same spending already in the app: same amount, within two days.
const phSame=(d,amt,ts)=>!(amt>0)?null:(d.expenses||[]).filter(e=>e.type==="expense"&&!e.archived&&Math.abs(e.amount-amt)<.5&&Math.abs(e.date-(ts||Date.now()))<2.6*864e5)
  .sort((a,b)=>Math.abs(a.date-ts)-Math.abs(b.date-ts))[0]||null;
// A bill to pay later: what is due and by when.
function phDue(L){
  let due=null,amt=null;
  L.forEach((l,i)=>{const m=/(due\s*(date|by|on)|pay(able)?\s*(by|before)|last\s*date)/i.exec(l.t);
    if(m&&due==null){const after=l.t.slice(m.index+m[0].length)+" "+(prNums(l.t.slice(m.index)).length?"":(L[i+1]||{}).t||""),w=txnWhen(after,Date.now()+200*864e5);if(w.date)due=w.date}
    if(/(amount|amt|total|bill)\s*(due|payable)|bill\s*amount|net\s*payable/i.test(l.t)&&!/min/i.test(l.t)){const n=prNums(l.t.replace(/\b20\d\d\b/g," ")).pop();if(n&&n.v>0)amt=Math.max(amt||0,n.v)}});
  return{due,amt};
}
// Read lines → {sec, r}. d: the app's data. src: where the photo hangs.
function phSort(lines,d,src){
  const L=(lines||[]).filter(l=>l.c>=35),text=L.filter(l=>l.c>=50).map(l=>l.t.replace(/\s{2,}/g,"  ").trim()).join("\n").slice(0,1500),letters=prWord(text).length;
  if(letters<6)return{sec:"unclear",r:{text}};
  const slip=[/pay\s*slip|salary\s*slip|pay\s*bill/i,/net\s*(pay|salary)/i,/basic\s*(pay|salary)?/i,/\b(hra|d\.?a\.?|gpf|nps|deductions?)\b/i].filter(x=>x.test(text)).length;
  if(slip>=3)return{sec:"payslip",r:{text}};
  const who=phPerson(d,text),u=prUpi(L);
  if(u)return{sec:phPerson(d,u.merchant)?"lending":"expense",r:{text,upi:true,store:u.merchant||"",date:u.date||null,total:u.amount,person:(phPerson(d,u.merchant)||{}).id||null}};
  const b=prBill(L),D=phDue(L),low=b.bad.length;
  if(D.due&&(D.amt||b.total))return{sec:"bills",r:{text,store:b.store,total:D.amt||b.total,due:D.due}};
  const sub=prSubs(d),mem=buildMerchantMemory(d.expenses||[],d.merchantRules),g=b.store?mem(b.store):null,cat=(g&&g.category)||prCat(b.store);
  const food=b.items.filter(x=>sub(x.name)||/\b(kg|gm?s?|ltr|ml|l)\b/i.test((x.unit||"")+" "+x.name)).length;
  const r={text,store:b.store,date:b.date||null,time:b.time||null,total:b.total!=null?b.total:b.items.length>1?b.sum:null,items:b.items.map(({name,qty,unit,paid,mrp,ok})=>({name,qty,unit,paid,mrp,ok})),adds:b.adds,low,cat,person:who?who.id:null};
  if(b.items.length>1&&(_grocCats.includes(cat)||cat==="groceries"||food*2>=b.items.length))return{sec:"groceries",r};
  if(src&&src.kind==="note")return{sec:b.total!=null&&b.adds&&!phSame(d,b.total,b.date)?"expense":"threads",r};
  if(b.total!=null)return{sec:"expense",r};
  const amts=L.map(l=>txnWhen(l.t).date?null:prNums(l.t).pop()).filter(Boolean);
  if(who&&amts.length)return{sec:"lending",r:{...r,total:Math.max(...amts.map(x=>x.v))}};
  return{sec:letters>=20?"threads":"unclear",r};
}
// Nothing to add? A photo on an expense that already has its items, or whose amount agrees.
function phUseless(it,d){
  const s=it.src;if(!s)return false;
  if(s.kind==="exp"){const e=(d.expenses||[]).find(x=>x.id===s.id);if(!e)return true;
    if(it.sec==="groceries")return grocItemsOf(e).length>0;
    return!(["expense","lending"].includes(it.sec)&&it.r.total>0&&(it.r.upi||it.r.adds)&&Math.abs(it.r.total-e.amount)>=1)}
  if(s.kind==="lend"){const n=phEntry(d,s);return!n||!(it.r.total>0&&(it.r.upi||it.r.adds)&&Math.abs(it.r.total-n.amount)>=1)}
  return it.sec==="unclear";
}
const phEntry=(d,s)=>((((d.ledger||[]).find(x=>x.id===s.id)||{}).entries)||[]).find(x=>x.id===s.sub)||null;
async function phFile(d,it){
  const at=phAll(d).find(x=>x.pid===it.pid),b=at&&at.data?_dataUrlToBlob(at.data):await idbGetFile(it.pid);
  return b?new File([b],it.name||"photo.jpg",{type:b.type||"image/jpeg"}):null;
}
// One photo read: the item it becomes, or null when there is nothing to do with it.
async function phRead(d,it){
  let out={sec:"unclear",r:{}};
  try{const f=await phFile(d,it);if(!f)return null;out=phSort((await prLines(f)).lines,d,it.src);
    if(!it.src){const u=await resizeImg(f,1600,.8);await idbPutFile(it.pid,_dataUrlToBlob(u))}}catch(e){}
  const x={...it,...out,st:"ready"};return phUseless(x,d)?null:x;
}
// Runs inside App: looks for new photos after each change and reads them one at a time.
function usePhotoSort(d,dRef,pstRef){
  const ref=useRef({busy:false});
  useEffect(()=>{if(d.loading)return;const R=ref.current;clearTimeout(R.t);
    const save=p=>pstRef.current({_noHist:true,_noReview:true,...p});
    R.t=setTimeout(async()=>{
      const cur=dRef.current;if(!cur||cur.loading||document.visibilityState==="hidden")return;
      const p=phScan(cur);if(p){save(p);return}
      const it=!R.busy&&phOf(cur).items.find(x=>x.st==="wait");if(!it)return;
      R.busy=true;let x=null;try{x=await phRead(cur,it)}finally{R.busy=false}
      const now=dRef.current,P=phOf(now);if(!now||now.loading||!P.items.some(y=>y.id===it.id))return;
      save({photoSort:{...P,items:x?P.items.map(y=>y.id===it.id?x:y):P.items.filter(y=>y.id!==it.id)}})},900);
  },[d]);
  useEffect(()=>()=>clearTimeout(ref.current.t),[]);
}
// Gallery photos, kept on the phone until you have dealt with them.
async function phAdd(files){
  const out=[];
  for(const f of files||[]){if(!f||!/^image\//.test(f.type||""))continue;const pid="phs_"+uid();
    try{await idbPutFile(pid,f);out.push({id:"ph_"+uid(),pid,src:null,name:f.name||"photo.jpg",at:Date.now(),st:"wait"})}catch(e){}}
  return out;
}
const phMeth=m=>{const[k,id]=String(m||"").split(":");return k==="c"?{accountId:null,cardId:id}:{accountId:id||null,cardId:null}};
// The check form of one photo, filled from what was read.
function phForm(it,d){
  const r=it.r||{},s=it.src,last=(d.expenses||[]).find(e=>e.type==="expense"&&(e.cardId||e.accountId)),e0=s&&s.kind==="exp"?(d.expenses||[]).find(x=>x.id===s.id):null,n0=s&&s.kind==="lend"?phEntry(d,s):null;
  const same=e0||(["groceries","expense"].includes(it.sec)?phSame(d,r.total,r.date||Date.now()):null);
  return{sec:it.sec,store:r.store||"",date:tsToYMD(r.date||(e0&&e0.date)||(n0&&n0.date)||Date.now()),time:r.time||null,total:r.total!=null?String(r.total):"",
    pay:last?(last.cardId?"c:"+last.cardId:"a:"+last.accountId):"a:"+(((d.accounts||[])[0]||{}).id||""),cat:r.cat&&r.cat!=="other"?r.cat:it.sec==="groceries"?"groceries":"other",
    rows:(r.items||[]).map(x=>({on:true,ok:x.ok,name:x.name,qty:String(x.qty||1),unit:x.unit||"pc",paid:String(x.paid),mrp:x.mrp})),
    same:same?same.id:null,thread:s&&s.kind==="note"?s.id:"",newThread:"",text:r.text||"",who:{personId:r.person||null,name:"",amt:""},got:false,due:tsToYMD(r.due||Date.now()),name:r.store||""};
}
const phSum=f=>_r2(f.rows.filter(x=>x.on).reduce((s,x)=>s+(parseFloat(x.paid)||0),0));
function phOk(f,it){
  const n=parseFloat(f.total);
  if(f.sec==="groceries")return f.rows.some(x=>x.on&&x.name.trim()&&parseFloat(x.paid)>0);
  if(f.sec==="expense")return n>0;if(f.sec==="threads")return!!f.text.trim()&&!!(f.thread||f.newThread.trim());
  if(f.sec==="lending")return n>0&&(it.src&&it.src.kind==="lend"||!!(f.who.personId||f.who.name.trim()));
  if(f.sec==="bills")return n>0&&!!f.name.trim();return false;
}
// The saved form → a data patch. Pure apart from new ids. A photo from the gallery goes along with what it became.
function phSave(d,it,f){
  const own=it.src?[]:[{id:it.pid,name:it.name}],ts=lnFromYMD(f.date)||Date.now(),n=parseFloat(f.total)||0,pay=phMeth(f.pay),P=phOf(d);
  const done={photoSort:{...P,items:P.items.filter(x=>x.id!==it.id),seen:[...(P.seen||[]),...own.map(x=>x.id)]}},sortE=L=>L.sort((a,b)=>b.date-a.date);
  const at=tsWithTime(ts+432e5,SNAP_TIME(f.time)),mk=x=>({id:uid(),type:"expense",currency:d.currency,...pay,date:at,hasTime:!!SNAP_TIME(f.time),merchant:f.store.trim()||null,photos:own,createdAt:Date.now(),source:"photo_sort",...x});
  const upd=x=>({expenses:(d.expenses||[]).map(e=>e.id===f.same?{...e,...(typeof x==="function"?x(e):x),photos:[...(e.photos||[]),...own]}:e)});
  if(f.sec==="groceries"){
    const rows=f.rows.filter(x=>x.on&&x.name.trim()&&parseFloat(x.paid)>0),sub=prSubs(d),cat=_grocCats.includes(f.cat)?f.cat:"groceries";
    const items=rows.map(x=>{const r=grocTextToRow({name:x.name,qty:x.qty,unit:x.unit,paid:x.paid,mrp:x.mrp});return{n:r.n,q:+r.q||1,u:r.u,p:+r.p||0,mrp:+r.mrp||+r.p||0,...(+r.disc>0?{disc:+r.disc}:{}),s:grocSnapSub(sub(r.n),cat,d)}});
    if(f.same)return{...upd({groceryItems:items,grocery:true,groceryIgnore:undefined}),...done};
    return{expenses:sortE([mk({amount:n>0?n:phSum(f),category:cat,grocery:true,groceryItems:items}),...(d.expenses||[])]),...done};
  }
  if(f.sec==="expense"){
    if(f.same)return{...upd(it.src&&it.src.kind==="exp"?{amount:n}:{}),...done};
    return{expenses:sortE([mk({amount:n,category:f.cat||"other"}),...(d.expenses||[])]),...done};
  }
  if(f.sec==="lending"){
    if(it.src&&it.src.kind==="lend")return{ledger:(d.ledger||[]).map(p=>p.id!==it.src.id?p:{...p,entries:p.entries.map(x=>x.id===it.src.sub?{...x,amount:n}:x)}),...done};
    const nm=f.who.name.trim();let L=d.ledger||[],pid=f.who.personId||(L.find(p=>(p.name||"").trim().toLowerCase()===nm.toLowerCase())||{}).id;
    if(!pid){pid="ld_"+uid();L=[{id:pid,name:nm,note:"",dueDate:null,photo:null,createdAt:Date.now(),entries:[]},...L]}
    return{ledger:L.map(p=>p.id!==pid?p:{...p,entries:[{id:"le_"+uid(),kind:f.got?"got":"gave",amount:n,date:at,note:f.store.trim()||"From a photo",photos:own},...(p.entries||[])]}),...done};
  }
  if(f.sec==="threads"){
    const text=f.text.trim(),s=it.src;
    if(s&&s.kind==="note"&&f.thread===s.id)return{threads:(d.threads||[]).map(h=>h.id!==s.id?h:{...h,notes:h.notes.map(x=>x.id===s.sub?{...x,text:[x.text,text].filter(Boolean).join("\n"),updatedAt:Date.now()}:x)}),...done};
    let T=d.threads||[],id=f.thread;if(!id){id="th_"+uid();T=[{id,name:f.newThread.trim(),emoji:"📷",budget:null,notes:[],createdAt:Date.now()},...T]}
    return{threads:T.map(h=>h.id!==id?h:{...h,notes:thnInsert(h.notes||[],{id:"n_"+uid(),text,parentId:null,photos:own,files:[],createdAt:Date.now()})}),...done};
  }
  if(f.sec==="bills"){
    const nm=f.name.trim(),old=(d.bills||[]).find(b=>(b.name||"").trim().toLowerCase()===nm.toLowerCase()),day=Math.min(28,new Date(lnFromYMD(f.due)||Date.now()).getDate()),P2={amount:n,dueDay:day};
    return{bills:old?d.bills.map(b=>b.id===old.id?{...b,...P2}:b):[...(d.bills||[]),{name:nm,category:"bills",emoji:"⚡",reminderDays:3,autopay:false,accountId:((d.accounts||[])[0]||{}).id,...P2,id:"bill_"+uid(),createdAt:Date.now(),history:[]}],...done};
  }
  return done;
}

// ---- screen ----
const phInp=()=>({width:"100%",boxSizing:"border-box",minHeight:44,marginTop:4,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px",color:c.tx,fontSize:16,outline:"none",fontFamily:"var(--tf)",colorScheme:c.dk?"dark":"light"});
const phLab=(l,kid)=>o("label",{style:{display:"block",flex:1,minWidth:0,fontSize:13,color:c.tm,marginTop:12},children:[l,kid]});
const phBtn=(l,f,main,dis)=>t("button",{key:l,disabled:dis,onClick:f,className:"f1 act95 trt",style:{minHeight:48,padding:"0 14px",borderRadius:999,border:"none",background:dis?c.sf2:main?c.ac:c.sf2,color:dis?c.tm:main?c.onAc||fgOn(c.ac):c.tx,fontSize:15,fontWeight:600},children:l});
const phFrom=(d,it)=>{const s=it.src;if(!s)return"From your gallery";
  if(s.kind==="exp"){const e=(d.expenses||[]).find(x=>x.id===s.id);return"On "+((e&&(e.merchant||co(e.category).label))||"an expense")}
  const p=(s.kind==="lend"?d.ledger:d.threads||[]).find(x=>x.id===s.id);return(s.kind==="lend"?"Lending Diary":"Thread")+(p?" · "+p.name:"")};
// A switch row's picture.
const phSw=on=>t("span",{"aria-hidden":"true",style:{width:44,height:26,borderRadius:99,background:on?c.ac:c.br,position:"relative",flexShrink:0},children:t("span",{style:{position:"absolute",top:3,left:on?21:3,width:20,height:20,borderRadius:99,background:"#fff",transition:"left .2s"}})});
function PhotoSort({data,persist,onView,onClose}){
  const P=phOf(data),[sec,sSec]=useState(null),[ed,sEd]=useState({}),[zoom,sZoom]=useState(null),[msg,sMsg]=useState(null),[busy,sBusy]=useState(false),ref=useRef(null);
  const ready=P.items.filter(x=>x.st==="ready"),wait=P.items.length-ready.length,refs=useMemo(()=>P.items.map(x=>({id:x.pid})),[P.items]),src=usePhotoSrc(refs);
  // A photo can be moved to another section while you check it; the list follows its new section.
  const form=it=>ed[it.id]||phForm(it,data),secOf=it=>form(it).sec,inSec=k=>ready.filter(x=>secOf(x)===k),list=sec?inSec(sec):[];
  useEffect(()=>{if(sec&&!list.length)sSec(null)},[sec,list.length]);
  const add=async fs2=>{sBusy(true);const n=await phAdd(Array.from(fs2||[]));sBusy(false);if(n.length){sMsg(null);const Q=phOf(data);persist({photoSort:{...Q,items:[...Q.items,...n]},_noHist:true})}};
  const up=(it,p)=>sEd(e=>({...e,[it.id]:{...form(it),...p}}));
  const save=its=>{let cur=data,all={};for(const it of its){const f=form(it);if(!phOk(f,it))continue;const p=phSave(cur,it,f);cur={...cur,...p};all={...all,...p}}
    for(const it of its)if(!it.src&&form(it).sec==="bills")idbDelFile(it.pid);
    persist(all);sMsg(`${its.length} saved in ${PH_SEC[sec].l}`)};
  const drop=it=>{if(!it.src)idbDelFile(it.pid);persist({photoSort:{...P,items:P.items.filter(x=>x.id!==it.id)}})};
  const slip=async it=>{const f=await phFile(data,it);if(!f)return;window.__psFile=f;drop(it);onView("payslips")};
  const good=list.filter(x=>phOk(form(x),x));
  const pick=o(Fragment,{children:[t("input",{ref,type:"file",accept:"image/*",multiple:true,"aria-label":"Choose photos",style:{display:"none"},onChange:e=>{add(e.target.files);e.target.value=""}}),
    t("button",{onClick:()=>ref.current&&ref.current.click(),disabled:busy,className:"w100 act98 trt",style:{minHeight:52,borderRadius:16,border:"none",background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:17,fontWeight:600},children:busy?"Adding…":"Choose photos"})]});
  const head=sec?PH_SEC[sec].l:"Photo sorter";
  return o("div",{"data-ph":"screen",style:{padding:"8px 0 32px"},className:"st",children:[
    t(SH,{title:head,onBack:()=>sec?sSec(null):onClose()}),
    !sec&&o("div",{style:{padding:`0 ${GUT}px`},children:[
      o("div",{style:{borderRadius:24,padding:20,marginBottom:14,color:c.aurora?"#fff":c.tx,background:c.aurora?`linear-gradient(135deg,${c.g1},${c.g2} 55%,${c.g3})`:c.sfg,border:c.aurora?"none":`1px solid ${c.brs}`},children:[
        t("div",{style:{fontSize:13,opacity:.9},children:wait?"Reading on your phone":"To check"}),
        t("div",{"data-ph":"count",role:"status",style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:700,lineHeight:1.2},children:wait?`${ready.length} of ${P.items.length}`:ready.length+(ready.length===1?" photo":" photos")}),
        wait>0&&t("div",{style:{height:6,borderRadius:9,background:c.aurora?"rgba(255,255,255,.3)":c.sf2,margin:"10px 0 8px",overflow:"hidden"},children:t("div",{style:{height:6,borderRadius:9,width:100*ready.length/P.items.length+"%",background:c.aurora?"#fff":c.ac}})}),
        t("div",{style:{fontSize:13,opacity:.9},children:wait?"You can use other screens meanwhile. Keep the app open.":"Nothing is sent to AI, and nothing is saved until you check it."})]}),
      pick,msg&&t("div",{role:"status",style:{fontSize:15,color:c.mt,fontWeight:600,textAlign:"center",padding:"14px 0 0"},children:msg}),
      ready.length>0&&t("div",{style:{background:c.sfg,borderRadius:20,boxShadow:c.aurora?cardSh():undefined,border:c.aurora?"none":`1px solid ${c.brs}`,padding:"4px 16px",marginTop:14},
        children:Object.keys(PH_SEC).filter(k=>inSec(k).length).map((k,i)=>{const S=PH_SEC[k],n=inSec(k).length,sum=["expense","lending","bills"].includes(k)?inSec(k).reduce((a,x)=>a+(parseFloat(form(x).total)||0),0):0,its=k==="groceries"?inSec(k).reduce((a,x)=>a+form(x).rows.length,0):0;
          return o("button",{key:k,"data-ph-sec":k,onClick:()=>{sSec(k);sMsg(null)},className:"w100 f ia act98 trt",style:{gap:12,minHeight:64,background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
            t("span",{className:"f ia jc",style:{width:42,height:42,borderRadius:99,background:S.col()+"1c",color:S.col(),flexShrink:0},children:t(S.I(),{size:20})}),
            o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:S.l}),t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:its?`${its} items`:sum?fm(sum,data.currency):S.s})]}),
            t("span",{style:{fontFamily:"var(--nf)",fontSize:17,fontWeight:700,color:S.col()},children:n}),t(CR,{size:16,color:c.tm})]})})}),
      o("button",{role:"switch","aria-checked":P.on,onClick:()=>persist({photoSort:{...P,on:!P.on}}),className:"w100 f ia trt",style:{gap:12,minHeight:64,marginTop:14,padding:"10px 16px",background:c.sfg,borderRadius:20,border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:c.aurora?cardSh():undefined,color:"inherit",textAlign:"left"},children:[
        o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Read photos by itself"}),t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.4},children:"Each new photo you attach to an expense, the Lending Diary or a thread"})]}),phSw(P.on)]}),
      t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.5,padding:"14px 4px 0"},children:"Printed bills and screenshots read best. Handwriting is often not clear, so you choose where it goes."})]}),
    sec&&o("div",{style:{padding:`0 ${GUT}px`},children:[
      ...list.map(it=>t(PhCard,{key:it.id,it,f:form(it),data,url:src({id:it.pid}),onZoom:sZoom,up:p=>up(it,p),onSave:()=>save([it]),onDrop:()=>drop(it),onSlip:()=>slip(it)})),
      good.length>1&&t("div",{className:"f",children:phBtn(`Save all ${good.length}`,()=>save(good),true)}),
      good.length>1&&good.length<list.length&&t("div",{style:{fontSize:13,color:c.tm,textAlign:"center",marginTop:8},children:`${list.length-good.length} still need${list.length-good.length===1?"s":""} something filled in`})]}),
    zoom&&t(GalleryViewer,{photos:[{id:zoom}],idx:0,onClose:()=>sZoom(null),onNav:()=>{}})]});
}
function PhCard({it,f,data,url,up,onZoom,onSave,onDrop,onSlip}){
  const r=it.r||{},e=f.same&&(data.expenses||[]).find(x=>x.id===f.same),n=parseFloat(f.total)||0,own=it.src&&it.src.kind,cur=data.currency;
  const txt=(k,l,p={})=>phLab(l,t("input",{"aria-label":l,value:f[k],onChange:x=>up({[k]:p.num?x.target.value.replace(/[^\d.]/g,""):x.target.value}),...(p.num?{inputMode:"decimal"}:{}),...(p.type?{type:p.type}:{}),style:phInp()}));
  const fix=f.sec==="expense"&&own==="exp"&&e,lfix=f.sec==="lending"&&own==="lend",here=f.sec==="threads"&&own==="note"&&f.thread===it.src.id;
  const pay=phLab("Paid with",t("select",{"aria-label":"Paid with",value:f.pay,onChange:x=>up({pay:x.target.value}),style:phInp(),children:[...(data.accounts||[]).map(a=>t("option",{key:a.id,value:"a:"+a.id,children:a.name})),...(data.cards||[]).map(a=>t("option",{key:a.id,value:"c:"+a.id,children:a.name}))]}));
  const sum=phSum(f),line=s=>t("div",{style:{fontSize:13,color:c.td,lineHeight:1.5,marginTop:10},children:s});
  const match=e&&!fix&&o("div",{style:{marginTop:12,padding:"10px 12px",borderRadius:12,background:c.mt+"18",fontSize:13,lineHeight:1.5,color:c.td},children:[
    `Already in the app: ${e.merchant||co(e.category).label}, ${fm(e.amount,cur)}, ${new Date(e.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}. `+(f.sec==="groceries"?"The items go on that expense.":"The photo goes on that expense."),
    own!=="exp"&&t("button",{onClick:()=>up({same:null}),className:"act95",style:{display:"block",minHeight:36,padding:0,background:"transparent",border:"none",color:c.ac,fontSize:13,fontWeight:600},children:"No, this is a new expense"})]});
  const body=f.sec==="groceries"?[match,!e&&o("div",{className:"f",style:{gap:10},children:[txt("store","Shop"),txt("date","Date",{type:"date"})]}),
      t("div",{style:{marginTop:12},children:f.rows.map((x,i)=>{const set=p=>up({rows:f.rows.map((y,j)=>j===i?{...y,...p}:y)});return o("div",{key:i,className:"f ia",style:{gap:8,padding:"4px 0",opacity:x.on?1:.45},children:[
        t("input",{type:"checkbox",checked:x.on,"aria-label":"Keep "+x.name,onChange:z=>set({on:z.target.checked}),style:{width:22,height:22,flexShrink:0,accentColor:c.ac}}),
        t("input",{value:x.name,"aria-label":"Item name",onChange:z=>set({name:z.target.value}),style:{...phInp(),marginTop:0,flex:1,minWidth:0,borderColor:x.ok===false?c.gd:c.brs}}),
        t("input",{value:x.qty,"aria-label":"Quantity",inputMode:"decimal",onChange:z=>set({qty:z.target.value.replace(/[^\d.]/g,"")}),style:{...phInp(),marginTop:0,width:52,padding:"10px 4px",textAlign:"center",fontFamily:"var(--nf)"}}),
        t("input",{value:x.paid,"aria-label":"Price",inputMode:"decimal",onChange:z=>set({paid:z.target.value.replace(/[^\d.]/g,"")}),style:{...phInp(),marginTop:0,width:82,padding:"10px 8px",textAlign:"right",fontFamily:"var(--nf)"}})]})})}),
      t("button",{onClick:()=>up({rows:[...f.rows,{on:true,name:"",qty:"1",unit:"pc",paid:""}]}),className:"act95",style:{minHeight:44,padding:0,background:"transparent",border:"none",color:c.ac,fontSize:15,fontWeight:600},children:"+ Add an item"}),
      line(`Items ${fm(sum,cur)}`+(n>0?Math.abs(n-sum)<1?`, same as the bill's total.`:`. The bill's total is ${fm(n,cur)}.`:"")),!e&&pay]
    :f.sec==="expense"?fix?[line(`The photo says ${fm(n,cur)}, but this expense says ${fm(e.amount,cur)}.`),txt("total","Right amount",{num:true})]
      :[match,...(e?[]:[txt("store","Shop or person"),o("div",{className:"f",style:{gap:10},children:[txt("total","Amount",{num:true}),txt("date","Date",{type:"date"})]}),
        phLab("Category",t("div",{style:{marginTop:4},children:t(CatField,{value:f.cat,merchant:f.store,data,onChange:v=>up({cat:v.category})})})),pay])]
    :f.sec==="threads"?[phLab("Text read from the photo",t("textarea",{"aria-label":"Text",value:f.text,rows:6,onChange:x=>up({text:x.target.value}),style:{...phInp(),resize:"vertical",lineHeight:1.5,fontSize:15}})),
      here?line("This text is added to the note the photo is on."):phLab("Thread",t("select",{"aria-label":"Thread",value:f.thread,onChange:x=>up({thread:x.target.value}),style:phInp(),children:[t("option",{key:"n",value:"",children:"New thread"}),...(data.threads||[]).map(h=>t("option",{key:h.id,value:h.id,children:(h.emoji?h.emoji+" ":"")+h.name}))]})),
      !here&&!f.thread&&txt("newThread","Name of the new thread")]
    :f.sec==="lending"?lfix?[line(`The photo says ${fm(n,cur)}, but the diary entry says ${fm((phEntry(data,it.src)||{}).amount||0,cur)}.`),txt("total","Right amount",{num:true})]
      :[o("div",{role:"radiogroup","aria-label":"Direction",className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12,marginTop:12},children:[[false,"You gave"],[true,"You got"]].map(([k,l])=>t("button",{key:l,role:"radio","aria-checked":f.got===k,onClick:()=>up({got:k}),className:"f1 act95 trt",
        style:{minHeight:44,borderRadius:9,border:"none",fontSize:15,fontWeight:f.got===k?600:400,background:f.got===k?c.sfg:"transparent",color:f.got===k?c.tx:c.td},children:l}))}),
        o("div",{className:"f",style:{gap:10},children:[txt("total","Amount",{num:true}),txt("date","Date",{type:"date"})]}),
        phLab("Person",t("select",{"aria-label":"Person",value:f.who.personId||"",onChange:x=>up({who:{...f.who,personId:x.target.value||null}}),style:phInp(),children:[t("option",{key:"n",value:"",children:"New person"}),...(data.ledger||[]).map(p=>t("option",{key:p.id,value:p.id,children:p.name}))]})),
        !f.who.personId&&phLab("New person's name",t("input",{"aria-label":"New person's name",value:f.who.name,onChange:x=>up({who:{...f.who,name:x.target.value}}),style:phInp()}))]
    :f.sec==="bills"?[txt("name","Bill"),o("div",{className:"f",style:{gap:10},children:[txt("total","Amount",{num:true}),txt("due","Due",{type:"date"})]}),line("It goes in Bills with a reminder 3 days before. A bill of the same name is updated.")]
    :f.sec==="payslip"?[line("The payslip reader checks every line of it against the totals.")]
    :[line(r.text?"Read: "+r.text.slice(0,140):"No text could be read from this photo."),line("Choose where it goes:")];
  const sects=["groceries","expense","threads","lending","bills","payslip"].filter(k=>!(own==="lend"&&k!=="lending"));
  return o("div",{"data-ph-card":it.id,style:{background:c.sfg,borderRadius:20,padding:16,marginBottom:14,boxShadow:c.aurora?cardSh():undefined,border:c.aurora?"none":`1px solid ${c.brs}`},children:[
    o("div",{className:"f ia",style:{gap:12},children:[
      t("button",{onClick:()=>onZoom(it.pid),"aria-label":"See the photo",className:"act95",style:{width:64,height:80,padding:0,borderRadius:12,border:`1px solid ${c.brs}`,background:c.sf2,overflow:"hidden",flexShrink:0},children:url&&t("img",{src:url,alt:"",style:{width:"100%",height:"100%",objectFit:"cover",display:"block"}})}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:17,fontWeight:700,color:c.tx},children:f.store||f.name||PH_SEC[f.sec].l}),t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:phFrom(data,it)}),
        r.low>0&&t("div",{style:{fontSize:13,color:c.gd},children:`${r.low} line${r.low===1?"":"s"} not clear`})]})]}),
    ...body,
    !fix&&!lfix&&o("div",{style:{marginTop:14},children:[t("div",{style:{fontSize:13,color:c.tm,marginBottom:6},children:"Goes to"}),
      t("div",{role:"radiogroup","aria-label":"Goes to",className:"f",style:{gap:8,flexWrap:"wrap"},children:sects.map(k=>t("button",{key:k,role:"radio","aria-checked":f.sec===k,onClick:()=>up({sec:k,...(k==="groceries"&&!f.rows.length?{rows:[{on:true,name:"",qty:"1",unit:"pc",paid:f.total}]}:{})}),className:"act95 trt",
        style:{minHeight:40,padding:"0 14px",borderRadius:99,border:"none",background:f.sec===k?c.ac:c.sf2,color:f.sec===k?c.onAc||fgOn(c.ac):c.tx,fontSize:13,fontWeight:600},children:PH_SEC[k].l}))})]}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[phBtn("Dismiss",onDrop),f.sec==="payslip"?phBtn("Open reader",onSlip,true):f.sec!=="unclear"&&phBtn(fix||lfix?`Change to ${fm(n,cur)}`:"Save",onSave,true,!phOk(f,it))]})]});
}
// Home: shown only while photos wait for you.
function PhHome({data,onView}){
  const L=phOf(data).items,n=L.filter(x=>x.st==="ready").length,w=L.length-n;if(!L.length)return null;
  const by=Object.keys(PH_SEC).map(k=>[k,L.filter(x=>x.st==="ready"&&x.sec===k).length]).filter(x=>x[1]);
  return o("button",{"data-home":"photos",onClick:()=>onView("photoSort"),className:"w100 f ia act98 trt",style:{gap:12,minHeight:64,marginTop:14,padding:"12px 16px",borderRadius:20,background:c.sfg,border:c.aurora?"none":`1px solid ${c.brs}`,boxShadow:c.aurora?cardSh():undefined,color:"inherit",textAlign:"left"},children:[
    t("span",{className:"f ia jc",style:{width:42,height:42,borderRadius:99,background:c.ac+"1c",color:c.ac,flexShrink:0},children:t(ImgIc,{size:20})}),
    o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:n?`${n} photo${n===1?"":"s"} read, check ${n===1?"it":"them"}`:`Reading ${w} photo${w===1?"":"s"}`}),
      t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:by.map(([k,x])=>`${PH_SEC[k].l} ${x}`).join(" · ")||"On your phone, nothing is sent"})]}),t(CR,{size:16,color:c.tm})]});
}
