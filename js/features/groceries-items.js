// === GROCERIES — items first ===
// Groceries is about what you use in a month: a staples plan (usual quantity per month),
// what you actually bought, when each thing usually runs out, and the list for next month.
// Bills are just where items come from. data.groceryPlan = {staples:[{id,name,emoji,qty,unit,
// aliases:[]}], lists:{"YYYY-MM":{checked:{[key]:true},extras:[{id,name,qty,unit}]}}}.
function grocPlan(data){const p=(data&&data.groceryPlan)||{};return{...p,staples:Array.isArray(p.staples)?p.staples:[],lists:(p.lists&&typeof p.lists==="object")?p.lists:{}}}
const GROC_SIZE_U={kg:"kg",kgs:"kg",g:"g",gm:"g",gms:"g",gram:"g",grams:"g",l:"L",lt:"L",ltr:"L",ltrs:"L",litre:"L",litres:"L",liter:"L",liters:"L",ml:"ml"};
const GROC_DIM={g:["w",1],kg:["w",1000],ml:["v",1],L:["v",1000],pc:["n",1],dozen:["n",12],pack:["p",1],box:["b",1]};
const GROC_SIZE_RE=/(\d+(?:\.\d+)?)\s*(kgs?|gms?|grams?|g|ltrs?|lt|litres?|liters?|l|ml)\b/i;
function grocSizeOf(name){const m=String(name||"").match(GROC_SIZE_RE);if(!m)return null;const u=GROC_SIZE_U[m[2].toLowerCase()];return u?{q:parseFloat(m[1]),u}:null}
// Item names vary from bill to bill ("Fortune Sunflower Oil 1L" / "fortune sunflower oil 1 ltr");
// the key drops pack sizes and punctuation so they land on one row.
function grocKey(name){return String(name||"").toLowerCase().replace(/(\d+(?:\.\d+)?)\s*(kgs?|gms?|grams?|g|ltrs?|lt|litres?|liters?|l|ml|pcs?|packs?|x)\b/g," ").replace(/[^a-z0-9]+/g," ").replace(/\s+/g," ").trim()}
// How much of `unit` one bill line holds — kg↔g, L↔ml, dozen↔pc, and "Oil 1L × 2" → 2 L.
function grocQtyIn(it,unit){const q=grocQty(it),u=grocUnit(it),dU=GROC_DIM[u],dT=GROC_DIM[unit];if(!dT)return null;if(dU&&dU[0]===dT[0])return q*dU[1]/dT[1];
  if(u==="pc"||u==="pack"||u==="box"){const sz=grocSizeOf(it&&it.n);if(sz){const dS=GROC_DIM[sz.u];if(dS&&dS[0]===dT[0])return q*sz.q*dS[1]/dT[1]}}return null}
function grocPrefUnit(it){const u=grocUnit(it);if(u==="pc"||u==="pack"||u==="box"){const sz=grocSizeOf(it&&it.n);if(sz)return sz.u}return u}
const grocFmtQ=(q,u)=>{if(q==null||!isFinite(q))return"";const r=Math.abs(q)>=10?Math.round(q):Math.round(q*100)/100;return(r+" "+(u||"")).trim()};
function grocStapleKeys(st){return [st.name,...(st.aliases||[])].map(grocKey).filter(Boolean)}
function grocMatchStaple(staples,key){let best=null,bl=0;const k=" "+key+" ";for(const st of staples||[])for(const sk of grocStapleKeys(st))if(sk.length>bl&&k.includes(" "+sk+" ")){best=st;bl=sk.length}return best}
// Every itemised line on every bill, newest first. Flat subcategory lines aren't items.
function grocBuys(allGroc){const out=[];for(const e of allGroc||[])for(const it of grocItemsOf(e)){const n=String(it.n||"").trim();if(!n||grocIsFlatSub(it))continue;
  out.push({key:grocKey(n)||n.toLowerCase(),name:n,date:e.date,e,it,line:grocLine(it),sub:grocItemSub(it,e),saved:grocLineSaved(it)})}
  return out.sort((a,b)=>b.date-a.date)}
function grocItemRows(buys){const m=new Map();for(const b of buys){let x=m.get(b.key);if(!x){x={key:b.key,name:b.name,unit:grocPrefUnit(b.it),sub:b.sub,spend:0,n:0,qty:0,qtyOk:true,last:b.date,buys:[]};m.set(b.key,x)}
  x.spend+=b.line;x.n++;x.buys.push(b);const v=grocQtyIn(b.it,x.unit);if(v==null)x.qtyOk=false;else x.qty+=v}
  return[...m.values()]}
const grocDayIdx=ts=>{const d=new Date(ts);return Math.round(new Date(d.getFullYear(),d.getMonth(),d.getDate()).getTime()/864e5)};
// How often something gets bought, from the days it was bought on.
function grocCadence(buys,now){const ds=[...new Set(buys.map(b=>grocDayIdx(b.date)))].sort((a,b)=>a-b);if(ds.length<2)return null;
  const every=(ds[ds.length-1]-ds[0])/(ds.length-1);if(every<1)return null;const last=Math.max(...buys.map(b=>b.date));const due=last+every*864e5;
  return{every,last,due,left:Math.round((due-now)/864e5),n:ds.length,how:"cadence"}}
// A staple's run-out: its buying rhythm once there's enough history, else how long the last
// purchase lasts at the planned monthly rate.
function grocStapleRunout(st,buys,now){const cad=grocCadence(buys,now);if(cad&&cad.n>=3)return cad;
  if(buys.length&&st.qty>0){const lastDay=grocDayIdx(buys[0].date);const q=buys.filter(b=>grocDayIdx(b.date)===lastDay).reduce((a,b)=>{const v=grocQtyIn(b.it,st.unit);return v==null?a:a+v},0);
    if(q>0){const days=q/(st.qty/30);const last=buys[0].date,due=last+days*864e5;return{every:days,last,due,left:Math.round((due-now)/864e5),n:cad?cad.n:1,how:"plan"}}}
  return cad}
// ₹ per staple unit, from what it actually cost recently.
function grocUnitCost(buys,unit,before){let sp=0,q=0;for(const b of buys){if(before&&b.date>=before)continue;if(Date.now()-b.date>200*864e5)break;const v=grocQtyIn(b.it,unit);if(v>0){sp+=b.line;q+=v}}
  if(q>0)return sp/q;for(const b of buys){const v=grocQtyIn(b.it,unit);if(v>0)return b.line/v}return null}
const grocMonKey=ts=>{const d=new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
function grocBillGap(e){const items=grocItemsOf(e);if(!items.length)return 0;return Math.round(((Number(e.amount)||0)-grocSum(items))*100)/100}
// Expenses that look like groceries but have no items yet: grocery-category spends, plus anything
// at a shop you've itemised a grocery bill from before. "Not groceries" hides one for good.
function grocNeedsItems(data,allGroc){
  const shops=new Set(allGroc.filter(e=>grocItemsOf(e).length>0).map(e=>grocKey(e.merchant)).filter(Boolean));
  const since=Date.now()-150*864e5;
  return (data.expenses||[]).filter(e=>e&&!e.archived&&e.type==="expense"&&!e.groceryIgnore&&e.date>=since&&!grocItemsOf(e).length&&(grocIsExp(e)||(e.merchant&&shops.has(grocKey(e.merchant))))).sort((a,b)=>b.date-a.date)}

// Opens the item editor for an expense that already exists — from an expense's detail sheet or
// from Groceries' "Needs items" list. Only the items change; the expense amount stays as logged.
function GrocItemsHost({data,persist,expense,onClose}){
  const itemNames=useMemo(()=>{const m=new Map();for(const e of (data.expenses||[]))for(const it of grocItemsOf(e)){const n=String(it.n||"").trim();if(n&&!m.has(n.toLowerCase()))m.set(n.toLowerCase(),n)}return[...m.values()].sort((a,b)=>a.localeCompare(b))},[data.expenses]);
  const cur=(data.expenses||[]).find(x=>x.id===expense.id)||expense;
  const save=pl=>{const items=pl.groceryItems&&pl.groceryItems.length?pl.groceryItems:null;persist({expenses:(data.expenses||[]).map(x=>x.id===cur.id?{...x,groceryItems:items,grocery:items?true:x.grocery,groceryIgnore:items?undefined:x.groceryIgnore}:x)});onClose()};
  const clear=()=>{persist({expenses:(data.expenses||[]).map(x=>x.id===cur.id?{...x,groceryItems:null}:x)});onClose()};
  return t(GroceryEditor,{data,itemsOnly:true,linked:true,editing:cur,itemNames,onSave:save,onDelete:clear,onClose});
}
function GrocStapleSht({data,persist,editing,buysAll,onClose}){
  const plan=grocPlan(data);const iE=!!(editing&&editing.id);
  const[nm,sNm]=useState((editing&&editing.name)||"");const[em,sEm]=useState((editing&&editing.emoji)||"");
  const[qty,sQty]=useState(editing&&editing.qty?String(editing.qty):"");const[unit,sUnit]=useState((editing&&editing.unit)||"kg");
  const[al,sAl]=useState(((editing&&editing.aliases)||[]).join(", "));
  const draft={name:nm,aliases:al.split(",").map(x=>x.trim()).filter(Boolean)};
  const matched=useMemo(()=>{if(!grocKey(nm)&&!draft.aliases.length)return[];const m=new Map();for(const b of buysAll||[]){if(grocMatchStaple([draft],b.key)&&!m.has(b.key))m.set(b.key,b.name)}return[...m.values()]},[nm,al,buysAll]);
  const va=nm.trim()&&parseFloat(qty)>0;
  const save=()=>{if(!va)return;const st={id:iE?editing.id:"gst_"+uid(),name:nm.trim(),emoji:em.trim()||null,qty:Math.round(parseFloat(qty)*1000)/1000,unit,aliases:draft.aliases};
    persist({groceryPlan:{...plan,staples:iE?plan.staples.map(x=>x.id===st.id?st:x):[...plan.staples,st]}});onClose()};
  const del=()=>{persist({groceryPlan:{...plan,staples:plan.staples.filter(x=>x.id!==editing.id)}});onClose()};
  const inp={width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:'var(--tf)'};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(iE?"Edit staple":"New staple","Something you buy every month and how much you usually need."),
    o("div",{className:"f",style:{gap:10},children:[
      t("input",{value:em,onChange:e=>sEm(e.target.value.slice(0,2)),placeholder:"🌾","aria-label":"Icon",style:{...inp,width:56,textAlign:"center",fontSize:22,padding:"10px 0",flexShrink:0}}),
      t("input",{value:nm,autoFocus:!iE,onChange:e=>sNm(e.target.value),placeholder:"e.g. Rice, Milk, Sunflower oil","aria-label":"Staple name",style:inp})]}),
    thrLbl("Usually need per month"),
    o("div",{className:"f",style:{gap:10},children:[
      t("input",{value:qty,inputMode:"decimal",onChange:e=>sQty(e.target.value.replace(/[^\d.]/g,"")),placeholder:"10","aria-label":"Monthly quantity",style:{...inp,flex:1}}),
      t("select",{value:unit,onChange:e=>sUnit(e.target.value),"aria-label":"Unit",style:{...inp,width:120,colorScheme:c.dk?"dark":"light"},children:GROC_UNITS.map(u=>t("option",{key:u,value:u,children:u}))})]}),
    thrLbl("Also matches (optional)"),
    t("input",{value:al,onChange:e=>sAl(e.target.value),placeholder:"Other names on bills, comma separated","aria-label":"Also matches",style:{...inp,fontSize:13.5}}),
    o("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:matched.length?["Counts bill items like: ",t("span",{style:{color:c.td},children:matched.slice(0,6).join(" · ")+(matched.length>6?" …":"")})]:"Any bill item whose name contains these words counts toward this staple."}),
    o("div",{className:"f",style:{gap:10,marginTop:20},children:[lnBtn("Cancel",onClose),lnBtn(iE?"Save":"Add staple",save,!!va,va?null:{opacity:.5})]}),
    iE&&t("button",{onClick:del,className:"w100 act95 tr",style:{marginTop:12,padding:"12px 0",background:"transparent",border:`1px solid ${c.co}44`,borderRadius:12,color:c.co,fontSize:13},children:"Remove from staples"})]})});
}
// One item across all bills: what it costs, how much you use, how often you buy it.
function GrocItemSht({data,itemKey,buysAll,staples,onClose,onStaple,onOpenBill}){
  const cur=data.currency;
  const st=staples.find(x=>x.id===itemKey)||null;
  const buys=useMemo(()=>st?buysAll.filter(b=>grocMatchStaple([st],b.key)):buysAll.filter(b=>b.key===itemKey),[buysAll,itemKey,st]);
  if(!buys.length&&!st)return null;
  const name=st?st.name:buys[0].name,unit=st?st.unit:grocPrefUnit(buys[0].it);
  const now=Date.now(),ms=ps(new Date(),data.monthStartDay||1);
  const cad=st?grocStapleRunout(st,buys,now):grocCadence(buys,now);
  const mon=buys.filter(b=>b.date>=ms);const monQ=mon.reduce((a,b)=>{const v=grocQtyIn(b.it,unit);return v==null?a:a+v},0),monS=mon.reduce((a,b)=>a+b.line,0);
  const six=buys.filter(b=>now-b.date<183*864e5);const months=Math.max(1,new Set(six.map(b=>grocMonKey(b.date))).size);
  const avgQ=six.reduce((a,b)=>{const v=grocQtyIn(b.it,unit);return v==null?a:a+v},0)/months,avgS=six.reduce((a,b)=>a+b.line,0)/months;
  const per=b=>{const v=grocQtyIn(b.it,unit);return v>0?b.line/v:null};
  const series=[...buys].reverse().map(b=>({p:per(b)})).filter(x=>x.p!=null);
  const prices=series.map(x=>x.p);const lo=prices.length?Math.min(...prices):null,hi=prices.length?Math.max(...prices):null,last=prices.length?prices[prices.length-1]:null;
  const tile=(k,v,sub)=>o("div",{className:"f1 minw0",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"9px 10px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:v}),sub&&t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:1},children:sub})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:14},children:[
      t("div",{style:{width:46,height:46,borderRadius:14,background:c.mt+"1e",display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:(st&&st.emoji)||"🧺"}),
      o("div",{className:"minw0 f1",children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:20,fontWeight:600,color:c.tx},children:name}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[st?"★ Staple · "+grocFmtQ(st.qty,st.unit)+" / month":(buys[0]&&buys[0].sub)||"",buys.length?" · bought "+buys.length+"×":""].join("")})]})]}),
    o("div",{className:"f",style:{gap:8},children:[tile("THIS MONTH",grocFmtQ(monQ,unit)||"—",fm(monS,cur)),tile("AVG / MONTH",grocFmtQ(avgQ,unit)||"—",fm(avgS,cur)),tile("LAST PRICE",last!=null?fm(last,cur):"—",last!=null?"per "+unit:"")]}),
    cad&&o("div",{style:{marginTop:10,padding:"10px 12px",background:(cad.left<0?c.co:cad.left<=5?c.gd:c.mt)+"14",border:`1px solid ${(cad.left<0?c.co:cad.left<=5?c.gd:c.mt)}44`,borderRadius:12,fontSize:12.5,color:c.td,lineHeight:1.45},children:[
      t("b",{style:{color:c.tx},children:cad.left<0?"Probably run out "+Math.abs(cad.left)+" day"+(Math.abs(cad.left)===1?"":"s")+" ago":cad.left===0?"Likely runs out today":"Runs out in ~"+cad.left+" day"+(cad.left===1?"":"s")}),
      " · "+(cad.how==="plan"?"last pack lasts ~"+Math.round(cad.every)+" days at your planned rate":"you buy it every ~"+Math.round(cad.every)+" days")+" · last bought "+rd(cad.last)]}),
    series.length>=2&&o("div",{style:{marginTop:14,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"12px 14px"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Price per "+unit}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(lo,cur)+" – "+fm(hi,cur)})]}),
      t(PWSpark,{series,col:c.mt,h:46})]}),
    thrLbl("Purchases"),
    t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,overflow:"hidden"},children:buys.slice(0,12).map((b,i)=>o("button",{key:i,onClick:()=>onOpenBill&&onOpenBill(b.e),className:"w100 f ia jb act99 trt",style:{gap:10,padding:"10px 13px",background:"transparent",border:"none",borderBottom:i===Math.min(buys.length,12)-1?"none":`1px solid ${c.brs}`,textAlign:"left",color:"inherit",cursor:"pointer"},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.tx},children:b.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:1},children:rd(b.date)+(b.e.merchant?" · "+b.e.merchant:"")+" · "+grocQty(b.it)+" "+grocUnit(b.it)})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:c.tx},children:fm(b.line,cur)}),per(b)!=null&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:fm(per(b),cur)+"/"+unit})]})]}))}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Close",onClose),onStaple&&lnBtn(st?"Edit staple":"★ Add to staples",()=>onStaple(st||{name,unit,qty:avgQ>0?Math.round(avgQ*10)/10:""}),true)]})]})});
}
function GrocBillCard({e,isOpen,onToggle,onEdit,onDelete,cur}){
  const items=grocItemsOf(e),gap=grocBillGap(e);
  return o("div",{style:{background:c.sfg,border:`1px solid ${isOpen?c.mt+"55":c.brs}`,borderRadius:16,overflow:"hidden"},children:[
    o("button",{onClick:onToggle,className:"w100 act98 trc f ia",style:{gap:12,padding:"13px 15px",background:"transparent",border:"none",textAlign:"left"},children:[
      t("div",{style:{width:40,height:40,borderRadius:12,background:c.mt+"1e",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:(e.photos||[]).length>0?"🧾":"🛒"}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:14.5,fontWeight:600,color:c.tx},children:e.merchant||e.note||"Grocery bill"}),o("div",{style:{fontSize:12,color:items.length?c.tm:c.gd,marginTop:2},children:[rdt(e)," · ",items.length?items.length+" item"+(items.length===1?"":"s"):"no items yet"]})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:c.tx},children:fm(e.amount||0,cur)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:isOpen?"Hide":"Details"})]})]}),
    isOpen&&o("div",{style:{padding:"0 15px 14px",borderTop:`1px solid ${c.brs}`},children:[
      items.length>0?t("div",{style:{marginTop:10},children:[...items.map((it,i)=>o("div",{key:i,className:"f ia jb",style:{padding:"5px 0",gap:8},children:[
        o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.td},children:it.n||"—"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:1},children:grocQty(it)+" "+grocUnit(it)+" × "+fm(grocUnitPrice(it),cur)+(it.s?" · "+it.s:"")})]}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:c.tx,flexShrink:0},children:fm(grocLine(it),cur)})]})),
        Math.abs(gap)>=0.01&&o("div",{key:"gap",className:"f ia jb",style:{padding:"6px 0 0",marginTop:4,borderTop:`1px dashed ${c.brs}`,gap:8},children:[t("div",{style:{fontSize:12.5,color:gap>0?c.td:c.mt},children:gap>0?GROC_UNLISTED:"Bill discount"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:gap>0?c.tx:c.mt},children:(gap>0?"":"−")+fm(Math.abs(gap),cur)})]})]})
      :t("div",{style:{marginTop:10,fontSize:12,color:c.tm},children:"No items on this bill yet."}),
      o("div",{className:"f",style:{gap:8,marginTop:12},children:[
        t("button",{onClick:()=>onEdit(e),className:"f1 act95 tr",style:{padding:"10px 0",background:items.length?c.sf2:c.mt,border:items.length?`1px solid ${c.brs}`:"none",borderRadius:10,color:items.length?c.tx:fgOn(c.mt),fontSize:12.5,fontWeight:600},children:items.length?"Edit bill":"＋ Add items"}),
        onDelete&&t("button",{onClick:()=>onDelete(e.id),"aria-label":"Delete bill",className:"act95 tr",style:{padding:"10px 14px",background:"transparent",border:`1px solid ${c.co}40`,borderRadius:10,color:c.co,display:"flex",alignItems:"center"},children:t(Trash2,{size:14,color:c.co})})]})]})]});
}
const GROC_TABS=[["plan","Plan"],["items","Items"],["runout","Run-out"],["list","Shop list"],["shops","Best shop"],["waste","Waste"],["bills","Bills"]];
function GroceriesView({data,persist,onClose,onView}){
  const cur=data.currency;const msd=data.monthStartDay||1;const now=Date.now();
  const[screen,sScreen]=useState("home");
  const[tab,sTab0]=useState(()=>{try{const v=localStorage.getItem("etp-groc-tab");if(GROC_TABS.some(x=>x[0]===v))return v}catch(e){}return"plan"});
  const sTab=v=>{sTab0(v);try{localStorage.setItem("etp-groc-tab",v)}catch(e){}};
  const[monOff,sMonOff]=useState(0);
  const[q,sQ]=useState("");const[itemSort,sItemSort]=useState("spend");const[subF,sSubF]=useState(null);
  const[listWhen,sListWhen]=useState("soon");const[extraNm,sExtraNm]=useState("");
  const[expanded,sExpanded]=useState(null),[editorOpen,sEditorOpen]=useState(false),[editing,sEditing]=useState(null),[delId,sDelId]=useState(null);
  const[linkFor,sLinkFor]=useState(null),[findQ,sFindQ]=useState("");
  const[showCatMgr,sShowCatMgr]=useState(false),[showSubMgr,sShowSubMgr]=useState(false);
  const[stapleEd,sStapleEd]=useState(null),[itemSel,sItemSel]=useState(null);
  const plan=grocPlan(data),staples=plan.staples;
  const allGroc=useMemo(()=>(data.expenses||[]).filter(e=>grocIsExp(e)).sort((a,b)=>b.date-a.date),[data.expenses]);
  const periodStart=useMemo(()=>{const b=new Date(ps(new Date(),msd));b.setMonth(b.getMonth()+monOff);return b.getTime()},[monOff,msd]);
  const periodEnd=useMemo(()=>{const b=new Date(periodStart);b.setMonth(b.getMonth()+1);return b.getTime()},[periodStart]);
  const prevStart=useMemo(()=>{const b=new Date(periodStart);b.setMonth(b.getMonth()-1);return b.getTime()},[periodStart]);
  const monthLabel=new Date(periodStart).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const isNow=monOff===0;
  const scoped=useMemo(()=>allGroc.filter(e=>e.date>=periodStart&&e.date<periodEnd),[allGroc,periodStart,periodEnd]);
  const prevScoped=useMemo(()=>allGroc.filter(e=>e.date>=prevStart&&e.date<periodStart),[allGroc,prevStart,periodStart]);
  const buysAll=useMemo(()=>grocBuys(allGroc),[allGroc]);
  const buysMon=useMemo(()=>buysAll.filter(b=>b.date>=periodStart&&b.date<periodEnd),[buysAll,periodStart,periodEnd]);
  const buysPrev=useMemo(()=>buysAll.filter(b=>b.date>=prevStart&&b.date<periodStart),[buysAll,prevStart,periodStart]);
  const itemNames=useMemo(()=>{const m=new Map();for(const b of buysAll){const k=b.name.toLowerCase();if(!m.has(k))m.set(k,b.name)}return[...m.values()].sort((a,b)=>a.localeCompare(b))},[buysAll]);
  const prevByKey=useMemo(()=>{const m=new Map();for(const r of grocItemRows(buysPrev))m.set(r.key,r);return m},[buysPrev]);
  const itemRows=useMemo(()=>grocItemRows(buysMon).map(r=>({...r,staple:grocMatchStaple(staples,r.key),prev:prevByKey.get(r.key)||null})),[buysMon,prevByKey,staples]);
  const stat=useMemo(()=>{const total=scoped.reduce((s,e)=>s+(e.amount||0),0),prev=prevScoped.reduce((s,e)=>s+(e.amount||0),0);let unl=0,bare=0,bareN=0,saved=0;
    for(const e of scoped){const its=grocItemsOf(e);if(!its.length){bare+=(e.amount||0);bareN++}else{const g=grocBillGap(e);if(g>0)unl+=g;saved+=grocSumSaved(its)}}
    return{total,prev,bills:scoped.length,items:itemRows.length,unl,bare,bareN,saved}},[scoped,prevScoped,itemRows]);
  const subBreak=useMemo(()=>{const m=new Map();for(const e of scoped){const parts=grocItemsOf(e).length?grocSubSplit(e):[{sub:"Not itemised",amt:e.amount||0,items:0}];for(const p of parts){const x=m.get(p.sub)||{id:p.sub,total:0,items:0};x.total+=p.amt;x.items+=p.items;m.set(p.sub,x)}}return[...m.values()].filter(x=>Math.abs(x.total)>=0.01).sort((a,b)=>b.total-a.total)},[scoped]);
  // Staples: planned vs bought this period, what is left, what it should cost, when it runs out.
  const stapleRows=useMemo(()=>staples.map(st=>{const buys=buysAll.filter(b=>grocMatchStaple(staples,b.key)===st);const inP=buys.filter(b=>b.date>=periodStart&&b.date<periodEnd);
    let got=0,unk=0;for(const b of inP){const v=grocQtyIn(b.it,st.unit);if(v==null)unk++;else got+=v}
    const spend=inP.reduce((a,b)=>a+b.line,0),uc=grocUnitCost(buys,st.unit,null),left=Math.max(0,(st.qty||0)-got);
    return{st,buys,got,unk,spend,uc,left,pct:st.qty>0?Math.min(100,got/st.qty*100):0,estMonth:uc!=null?uc*(st.qty||0):null,estLeft:uc!=null?uc*left:null,run:grocStapleRunout(st,buys,now)}}),[staples,buysAll,periodStart,periodEnd]);
  const planTotals=useMemo(()=>{let est=0,left=0,cov=0;for(const r of stapleRows){if(r.estMonth)est+=r.estMonth;if(r.estLeft)left+=r.estLeft;if(r.left<=0.0001)cov++}return{est,left,cov}},[stapleRows]);
  // Items bought on 2+ days in the last six months, with their rhythm; staples use their own estimate.
  const runRows=useMemo(()=>{const out=[];const byKey=new Map();for(const b of buysAll){if(now-b.date>183*864e5)continue;if(grocMatchStaple(staples,b.key))continue;let a=byKey.get(b.key);if(!a){a=[];byKey.set(b.key,a)}a.push(b)}
    for(const[k,bs]of byKey){const cad=grocCadence(bs,now);if(cad)out.push({key:k,name:bs[0].name,cad,staple:null,avgQ:bs.reduce((a,b)=>a+grocQty(b.it),0)/bs.length,unit:grocUnit(bs[0].it),avgCost:bs.reduce((a,b)=>a+b.line,0)/cad.n})}
    for(const r of stapleRows)if(r.run)out.push({key:r.st.id,name:r.st.name,cad:r.run,staple:r.st,emoji:r.st.emoji});
    return out.sort((a,b)=>a.cad.due-b.cad.due)},[buysAll,staples,stapleRows]);
  // Suggested staples: bought in two or more of the last three months.
  const suggestions=useMemo(()=>{const since=ps(new Date(),msd)-92*864e5;const m=new Map();for(const b of buysAll){if(b.date<since)continue;if(grocMatchStaple(staples,b.key))continue;let x=m.get(b.key);if(!x){x={key:b.key,name:b.name,unit:grocPrefUnit(b.it),months:new Set(),qty:0,n:0};m.set(b.key,x)}x.months.add(grocMonKey(b.date));x.n++;const v=grocQtyIn(b.it,x.unit);if(v!=null)x.qty+=v}
    return[...m.values()].filter(x=>x.months.size>=2||x.n>=3).map(x=>({...x,perMonth:Math.round(x.qty/3*10)/10})).sort((a,b)=>b.n-a.n).slice(0,8)},[buysAll,staples,msd]);
  const gsList=useMemo(()=>gsItems(data,buysAll,now),[buysAll,data.groceryPlan]);
  const needs=useMemo(()=>grocNeedsItems(data,allGroc),[data.expenses,allGroc]);
  // Shopping list for the rest of this month or the next one.
  const listKey=listWhen==="next"?grocMonKey(new Date(new Date(ps(new Date(),msd)).setMonth(new Date(ps(new Date(),msd)).getMonth()+1))):grocMonKey(ps(new Date(),msd));
  const listState=plan.lists[listKey]||{checked:{},extras:[]};
  const listRows=useMemo(()=>{const curStart=ps(new Date(),msd);const curEnd=new Date(new Date(curStart).setMonth(new Date(curStart).getMonth()+1)).getTime();const nextEnd=new Date(new Date(curEnd).setMonth(new Date(curEnd).getMonth()+1)).getTime();
    const rows=[];
    for(const st of staples){const r=stapleRows.find(x=>x.st===st);const curBuys=buysAll.filter(b=>grocMatchStaple(staples,b.key)===st&&b.date>=curStart);let got=0;for(const b of curBuys){const v=grocQtyIn(b.it,st.unit);if(v!=null)got+=v}
      const need=listWhen==="next"?(st.qty||0):Math.max(0,(st.qty||0)-got);if(need<=0.0001)continue;const uc=r?r.uc:null;rows.push({key:"s:"+st.id,name:st.name,emoji:st.emoji,qty:need,unit:st.unit,est:uc!=null?uc*need:null,src:"Staple"})}
    const lim=listWhen==="next"?nextEnd:curEnd;const from=listWhen==="next"?curEnd:0;
    for(const r of runRows){if(r.staple)continue;if(r.cad.due<lim&&r.cad.due>=from-30*864e5&&!(listWhen==="next"&&r.cad.due<curEnd&&r.cad.due>=now))rows.push({key:"i:"+r.key,name:r.name,qty:Math.round(r.avgQ*10)/10,unit:r.unit,est:r.avgCost,src:r.cad.left<0?"Overdue":"Due "+new Date(r.cad.due).toLocaleDateString("en-US",{month:"short",day:"numeric"})})}
    for(const x of (listState.extras||[]))rows.push({key:"x:"+x.id,name:x.name,qty:x.qty||null,unit:x.unit||"",est:null,src:"Added",extra:x});
    return rows},[staples,stapleRows,runRows,buysAll,listWhen,listState,msd]);
  const setList=patch=>persist({groceryPlan:{...plan,lists:{...plan.lists,[listKey]:{checked:{},extras:[],...listState,...patch}}}});
  const toggleCheck=k=>setList({checked:{...(listState.checked||{}),[k]:!(listState.checked||{})[k]}});
  const addExtra=()=>{const n=extraNm.trim();if(!n)return;setList({extras:[...(listState.extras||[]),{id:uid(),name:n}]});sExtraNm("")};
  const rmExtra=id=>setList({extras:(listState.extras||[]).filter(x=>x.id!==id)});
  const listText=()=>listRows.filter(r=>!(listState.checked||{})[r.key]).map(r=>"• "+r.name+(r.qty?" — "+grocFmtQ(r.qty,r.unit):"")).join("\n");
  const shareList=async()=>{const txt="Groceries · "+(listWhen==="next"?"next month":"rest of "+new Date().toLocaleDateString("en-US",{month:"long"}))+"\n"+listText();try{if(navigator.share){await navigator.share({text:txt});return}}catch(e){return}try{await navigator.clipboard.writeText(txt);alert("List copied.")}catch(e){alert(txt)}};
  const addStaple=sg=>persist({groceryPlan:{...plan,staples:[...staples,{id:"gst_"+uid(),name:sg.name.replace(GROC_SIZE_RE,"").replace(/\s+/g," ").trim()||sg.name,emoji:null,qty:sg.perMonth>0?sg.perMonth:1,unit:sg.unit,aliases:[]}]}});
  const monShift=d=>sMonOff(o2=>Math.min(0,o2+d));
  const openAdd=()=>{sEditing(null);sEditorOpen(true)};
  const openEdit=e=>{sEditing(e);sEditorOpen(true)};
  const saveEntry=exp=>{const full=data.expenses||[];let next;if(exp.id)next=full.map(x=>x.id===exp.id?{...x,...exp}:x);else next=[{...exp,id:"g_"+uid(),createdAt:Date.now()},...full];persist({expenses:next.sort((a,b)=>b.date-a.date)});sEditorOpen(false);sEditing(null)};
  const doDeleteEntry=()=>{persist({expenses:(data.expenses||[]).filter(x=>x.id!==delId)});sDelId(null);sEditorOpen(false);sEditing(null);sExpanded(null)};
  const ignore=id=>persist({expenses:(data.expenses||[]).map(x=>x.id===id?{...x,groceryIgnore:true}:x)});
  const LBL=(txt,right)=>o("div",{className:"f ia jb",style:{margin:"18px 2px 8px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:txt}),right||null]});
  const cardBox=(children,extra)=>t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,overflow:"hidden",boxShadow:cardSh(),...(extra||{})},children});
  const pill=(on,label,onClick,key)=>thrChip(on,label,onClick,key,c.mt);
  const addBtn=t("button",{onClick:openAdd,"aria-label":"Add grocery bill",className:"act90 f ia jc",style:{width:38,height:38,borderRadius:999,background:c.mt,border:"none"},children:t(Plus,{size:19,color:fgOn(c.mt)})});
  const overlays=[
    editorOpen&&t(GroceryEditor,{key:"ed",data,editing,itemNames,onSave:saveEntry,onDelete:id=>sDelId(id),onClose:()=>{sEditorOpen(false);sEditing(null)}}),
    linkFor&&t(GrocItemsHost,{key:"lk",data,persist,expense:linkFor,onClose:()=>sLinkFor(null)}),
    delId&&t(CSht,{key:"del",title:"Delete this bill?",subtitle:"This also removes the expense from your tracker — it can't be undone.",onClose:()=>sDelId(null),onConfirm:doDeleteEntry,confirmLabel:"Delete",danger:true}),
    showCatMgr&&t(GroceryCatSht,{key:"cm",data,persist,onClose:()=>sShowCatMgr(false)}),
    showSubMgr&&t(GrocSubMgrSht,{key:"sm",data,persist,onClose:()=>sShowSubMgr(false)}),
    stapleEd&&t(GrocStapleSht,{key:"st",data,persist,editing:stapleEd,buysAll,onClose:()=>sStapleEd(null)}),
    itemSel&&t(GrocItemSht,{key:"it",data,itemKey:itemSel,buysAll,staples,onClose:()=>sItemSel(null),onStaple:st=>{sItemSel(null);sStapleEd(st)},onOpenBill:e=>{sItemSel(null);openEdit(e)}})].filter(Boolean);
  const linkRow=(emoji,title,sub,onClick,last,badge)=>o("button",{key:title,onClick,className:"w100 act95 trc f ia jb",style:{gap:12,padding:"13px 14px",background:"transparent",border:"none",borderBottom:last?"none":`1px solid ${c.brs}`,textAlign:"left"},children:[
    o("div",{className:"f ia minw0",style:{gap:11},children:[t("span",{style:{fontSize:16,flexShrink:0},children:emoji}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:title}),sub&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:sub})]})]}),
    o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[badge&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,background:c.mt+"22",borderRadius:6,padding:"2px 7px"},children:badge}),t(CR,{size:15,color:c.tm})]})]});

  // ---- Settings -------------------------------------------------------------
  if(screen==="settings"){const subMgrCount=(data.groceryCategories||GROC_CATS_DEFAULT).reduce((a,id)=>a+grocSubsFor(id).length,0);
    return o("div",{style:{padding:"8px 0 40px"},children:[t(SH,{title:t("em",{children:"Groceries settings"}),onBack:()=>sScreen("home")}),
    o("div",{style:{padding:"0 24px"},children:[
      t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.5},children:"Which expense categories count as groceries, and the subcategories items sort into."}),
      cardBox([
        linkRow("🏷️","Categories in Groceries",(data.groceryCategories||GROC_CATS_DEFAULT).length+" categor"+((data.groceryCategories||GROC_CATS_DEFAULT).length===1?"y":"ies")+" counted · add your own",()=>sShowCatMgr(true)),
        linkRow("🧺","Grocery subcategories",subMgrCount+" bucket"+(subMgrCount===1?"":"s")+" · default "+(grocDefSub(data,"groceries")||"none"),()=>sShowSubMgr(true)),
        linkRow("★","Staples",staples.length+" staple"+(staples.length===1?"":"s")+" in your monthly plan",()=>{sScreen("home");sTab("plan")},true)]),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:14,lineHeight:1.5,textAlign:"center"},children:"Subcategory lists are shared with Settings → Categories, so a list edited here is the list everywhere."})]}),...overlays]})}
  // ---- Price watch ----------------------------------------------------------
  if(screen==="watch")return o("div",{style:{padding:"8px 0 40px"},children:[t(SH,{title:t("em",{children:"Price watch"}),onBack:()=>sScreen("home")}),t("div",{style:{padding:"0 24px"},children:t(PriceWatchView,{data,persist,onView:onView||(()=>{})})}),...overlays]});
  // ---- Needs items: attach items to expenses that were logged elsewhere -----
  if(screen==="link"){const fq=findQ.trim().toLowerCase();const needIds=new Set(needs.map(e=>e.id));
    const found=fq?(data.expenses||[]).filter(e=>e&&!e.archived&&e.type==="expense"&&!needIds.has(e.id)&&!grocItemsOf(e).length&&now-e.date<120*864e5&&[e.merchant,e.payee,e.note,co(e.category).label,String(e.amount)].join(" ").toLowerCase().includes(fq)).sort((a,b)=>b.date-a.date).slice(0,20):[];
    const row=(e,i,len,canIgnore)=>{const cat=co(e.category);return o("div",{key:e.id,className:"f ia",style:{gap:10,padding:"11px 13px",borderBottom:i===len-1?"none":`1px solid ${c.brs}`},children:[
      t("div",{style:{width:36,height:36,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0},children:(e.photos||[]).length?"🧾":cat.emoji}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,fontWeight:500,color:c.tx},children:e.merchant||e.payee||e.note||cat.label}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:[rdt(e)," · ",cat.label,(e.photos||[]).length?" · has bill photo":""]})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx},children:fm(e.amount||0,cur)}),
        o("div",{className:"f ia",style:{gap:6,marginTop:4,justifyContent:"flex-end"},children:[canIgnore&&t("button",{onClick:()=>ignore(e.id),"aria-label":"Not groceries",style:{background:"transparent",border:"none",padding:0,fontFamily:'var(--nf)',fontSize:12,color:c.tm,cursor:"pointer"},children:"Not groceries"}),
          t("button",{onClick:()=>sLinkFor(e),"aria-label":"Add items to "+(e.merchant||cat.label),style:{background:c.mt+"22",border:`1px solid ${c.mt}55`,borderRadius:999,padding:"3px 9px",fontFamily:'var(--nf)',fontSize:12,fontWeight:700,color:c.mt,cursor:"pointer"},children:"＋ Items"})]})]})]})};
    return o("div",{style:{padding:"8px 0 40px"},children:[t(SH,{title:t("em",{children:"Needs items"}),onBack:()=>sScreen("home")}),
      o("div",{style:{padding:"0 24px"},children:[
        t("div",{style:{fontSize:12,color:c.td,marginBottom:14,lineHeight:1.5},children:"Grocery spends already in your expenses (card, UPI, cash) that have no items yet. Tap ＋ ITEMS, then scan the bill, paste a list or type — the expense amount stays as logged, and anything the items don't cover is kept as “"+GROC_UNLISTED+"”."}),
        needs.length===0?t("div",{style:{textAlign:"center",padding:"26px 20px",fontSize:12.5,color:c.tm,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14},children:"All caught up — every grocery spend has its items."})
          :cardBox(needs.map((e,i)=>row(e,i,needs.length,true))),
        LBL("Find another expense"),
        o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${findQ?c.mt+"88":c.brs}`,borderRadius:12,padding:"11px 13px",marginBottom:10},children:[t(Srch,{size:15,color:findQ?c.mt:c.tm}),t("input",{value:findQ,onChange:e=>sFindQ(e.target.value),placeholder:"Merchant, note or amount…","aria-label":"Find an expense",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}}),findQ&&t("button",{onClick:()=>sFindQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]}),
        fq&&(found.length?cardBox(found.map((e,i)=>row(e,i,found.length,false))):t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",padding:"10px 0"},children:"No matching expense in the last 4 months."}))]}),...overlays]})}

  // ---- Home -----------------------------------------------------------------
  const d=stat.total-stat.prev;
  const tabBar=o("div",{role:"tablist",className:"f sx",style:{gap:4,padding:4,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,overflowX:"auto",marginBottom:4},children:GROC_TABS.map(([k,l])=>{const on=tab===k;return t("button",{key:k,role:"tab","aria-selected":on,onClick:()=>sTab(k),className:"act95 tr",style:{flex:"1 0 auto",padding:"9px 7px",borderRadius:10,border:"none",background:on?c.sfg:"transparent",boxShadow:on?cardSh():"none",color:on?c.tx:c.tm,fontSize:12.5,fontWeight:on?600:500,whiteSpace:"nowrap",cursor:"pointer"},children:l})})});
  const hero=o("div",{"data-hero":"groceries",className:c.aurora?"au-hero":undefined,style:{position:"relative",overflow:"hidden",background:`linear-gradient(145deg,${c.mt}26 0%,${c.sfg} 60%)`,border:`1px solid ${c.mt}40`,borderRadius:22,padding:"14px 16px 16px",marginBottom:12,boxShadow:cardSh()},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[
      t("button",{onClick:()=>monShift(-1),"aria-label":"Previous month",className:"act90 trt",style:{width:32,height:32,borderRadius:10,background:c.sfg,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(CL,{size:16,color:c.tx})}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:monthLabel}),
      t("button",{onClick:()=>monShift(1),disabled:isNow,"aria-label":"Next month",className:"act90 trt",style:{width:32,height:32,borderRadius:10,background:c.sfg,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",opacity:isNow?.35:1},children:t(CR,{size:16,color:c.tx})})]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,textAlign:"center"},children:"Spent on groceries"}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:30,fontWeight:300,color:c.tx,letterSpacing:-1,textAlign:"center",marginTop:2},children:fm(stat.total,cur)}),
    stat.prev>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:d>0?c.co:c.mt,textAlign:"center",marginTop:2},children:(d===0?"Same as":(d>0?"▲ ":"▼ ")+fm(Math.abs(d),cur)+(d>0?" more than":" less than"))+" last month"}),
    staples.length>0&&o("div",{style:{marginTop:12},children:[
      o("div",{className:"f ia jb",style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,marginBottom:5},children:[t("span",{children:"Staples "+planTotals.cov+"/"+staples.length+" COVERED"}),planTotals.est>0&&t("span",{children:"Plan ≈ "+fs(planTotals.est,cur)+" / MO"})]}),
      t("div",{style:{height:6,borderRadius:999,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.round(planTotals.cov/staples.length*100)+"%",height:"100%",background:c.mt,borderRadius:999,transition:"width .5s"}})})]}),
    o("div",{className:"f",style:{gap:8,marginTop:12},children:[
      ["Items",String(stat.items)],["Bills",String(stat.bills)],stat.saved>0?["Saved vs MRP",fs(stat.saved,cur)]:["Still to buy",planTotals.left>0?"≈ "+fs(planTotals.left,cur):"—"]].map(([k,v])=>o("div",{key:k,className:"f1 minw0",style:{background:c.aurora?"rgba(255,255,255,.16)":c.sf2,border:c.aurora?"1px solid rgba(255,255,255,.24)":`1px solid ${c.brs}`,borderRadius:12,padding:"8px 10px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:v})]}))})]});
  const needsBanner=needs.length>0&&o("button",{onClick:()=>sScreen("link"),className:"w100 act98 trc f ia jb",style:{gap:10,padding:"12px 14px",marginBottom:12,background:`linear-gradient(135deg,${c.gd}1c,${c.sfg})`,border:`1px solid ${c.gd}55`,borderRadius:14,textAlign:"left",cursor:"pointer"},children:[
    o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{fontSize:18},children:"🔗"}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:needs.length+" grocery spend"+(needs.length===1?" needs":"s need")+" items"}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:needs.slice(0,3).map(e=>(e.merchant||co(e.category).label)+" "+fs(e.amount||0,cur)).join(" · ")})]})]}),
    t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.gd,fontWeight:700,flexShrink:0},children:"Add →"})]});
  let body=null;
  if(tab==="plan"){
    body=o(Fragment,{children:[
      staples.length===0?o("div",{style:{marginTop:12,padding:"20px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,textAlign:"center"},children:[
        t("div",{style:{fontSize:30,marginBottom:6},children:"🗓️"}),
        t("div",{style:{fontSize:15,fontWeight:600,color:c.tx,marginBottom:4},children:"Plan your month"}),
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginBottom:14},children:"Add the things you buy every month and how much you need — rice 10 kg, milk 30 L. Groceries then tracks what's bought, what's left, what it'll cost and when it runs out."}),
        t("button",{onClick:()=>sStapleEd({}),className:"act95 tr",style:{padding:"11px 20px",background:c.mt,border:"none",borderRadius:12,color:fgOn(c.mt),fontSize:13,fontWeight:700},children:"＋ Add a staple"})]})
      :o(Fragment,{children:[
        LBL(isNow?"Staples · this month":"Staples · "+monthLabel,t("button",{onClick:()=>sStapleEd({}),style:{background:"transparent",border:"none",color:c.mt,fontSize:12,fontWeight:600,cursor:"pointer"},children:"＋ Staple"})),
        planTotals.est>0&&t("div",{style:{fontSize:12,color:c.td,margin:"-2px 2px 10px",lineHeight:1.5},children:"Planned ≈ "+fm(planTotals.est,cur)+" a month"+(isNow&&planTotals.left>0?" · still to buy ≈ "+fm(planTotals.left,cur):isNow?" · everything's covered":"")}),
        cardBox(stapleRows.map((r,i)=>{const done=r.left<=0.0001,col=done?c.mt:r.pct>=50?c.gd:c.co;return o("div",{key:r.st.id,className:"f ia",style:{gap:10,padding:"12px 13px",borderBottom:i===stapleRows.length-1?"none":`1px solid ${c.brs}`},children:[
          o("button",{onClick:()=>sItemSel(r.st.id),"aria-label":"Open "+r.st.name,className:"f1 minw0 f ia act99 tl",style:{gap:11,background:"transparent",border:"none",padding:0,color:"inherit",cursor:"pointer"},children:[
            t("div",{style:{width:38,height:38,borderRadius:11,background:col+"1c",border:`1px solid ${col}44`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:r.st.emoji||(done?"✓":"🧺")}),
            o("div",{className:"f1 minw0",children:[
              o("div",{className:"f ia jb",style:{gap:8},children:[t("div",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx},children:r.st.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:done?c.mt:c.tx,fontWeight:600,flexShrink:0},children:done?"✓ Covered":grocFmtQ(r.left,r.st.unit)+" left"})]}),
              t("div",{style:{height:5,borderRadius:999,background:c.sf2,overflow:"hidden",margin:"6px 0 5px"},children:t("div",{style:{width:r.pct+"%",height:"100%",background:col,borderRadius:999}})}),
              o("div",{className:"f ia jb",style:{gap:8,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:[t("span",{className:"tru",children:grocFmtQ(r.got,r.st.unit)+" of "+grocFmtQ(r.st.qty,r.st.unit)+(r.spend>0?" · "+fm(r.spend,cur):"")+(r.unk?" · "+r.unk+" unsized":"")}),
                t("span",{style:{flexShrink:0,color:r.run&&isNow?(r.run.left<0?c.co:r.run.left<=5?c.gd:c.tm):c.tm},children:isNow&&r.run?(r.run.left<0?"out ~"+Math.abs(r.run.left)+"d ago":"runs out ~"+r.run.left+"d"):(!done&&r.estLeft?"≈ "+fs(r.estLeft,cur):"")})]})]})]}),
          t("button",{onClick:()=>sStapleEd(r.st),"aria-label":"Edit "+r.st.name,style:{background:"transparent",border:"none",color:c.tm,padding:4,display:"flex",flexShrink:0,cursor:"pointer"},children:t(Pencil,{size:13})})]})}))]}),
      suggestions.length>0&&o(Fragment,{children:[
        LBL("Bought regularly — add as staples?"),
        o("div",{className:"f fw",style:{gap:6},children:suggestions.map(sg=>t("button",{key:sg.key,onClick:()=>addStaple(sg),"aria-label":"Add "+sg.name+" to staples",className:"act95 trt",style:{display:"inline-flex",alignItems:"center",gap:6,padding:"7px 12px",borderRadius:999,background:c.sfg,border:`1px dashed ${c.mt}77`,color:c.td,fontSize:12,cursor:"pointer"},children:["＋ ",sg.name.replace(GROC_SIZE_RE,"").trim()||sg.name,t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:sg.perMonth>0?"~"+grocFmtQ(sg.perMonth,sg.unit)+"/mo":""})]}))})]})]});
  }else if(tab==="items"){
    const ql=q.trim().toLowerCase();
    let rows=itemRows.filter(r=>(!subF||r.sub===subF)&&(!ql||r.name.toLowerCase().includes(ql)||r.key.includes(ql)));
    const delta=r=>r.spend-(r.prev?r.prev.spend:0);
    rows=[...rows].sort(itemSort==="name"?((a,b)=>a.name.localeCompare(b.name)):itemSort==="change"?((a,b)=>Math.abs(delta(b))-Math.abs(delta(a))):itemSort==="buys"?((a,b)=>b.n-a.n):((a,b)=>b.spend-a.spend));
    const maxS=Math.max(1,...subBreak.map(x=>Math.abs(x.total)));
    body=o(Fragment,{children:[
      subBreak.length>0&&o(Fragment,{children:[LBL("Where IT went",subF&&t("button",{onClick:()=>sSubF(null),style:{background:"transparent",border:"none",color:c.mt,fontSize:12,cursor:"pointer"},children:"Clear"})),
        cardBox(subBreak.map((x,i)=>{const on=subF===x.id,special=x.id===GROC_UNLISTED||x.id==="Not itemised"||x.id==="Bill discount";return o("button",{key:x.id,onClick:()=>!special&&sSubF(on?null:x.id),className:"w100 act99 trt",style:{display:"block",padding:"9px 13px",background:on?c.mt+"14":"transparent",border:"none",borderBottom:i===subBreak.length-1?"none":`1px solid ${c.brs}`,textAlign:"left",color:"inherit",cursor:special?"default":"pointer"},children:[
          o("div",{className:"f ia jb",style:{gap:8,marginBottom:5},children:[t("span",{className:"tru",style:{fontSize:12.5,color:special?c.tm:c.td,fontStyle:special?"italic":"normal"},children:x.id}),o("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:x.total<0?c.mt:c.tx,flexShrink:0},children:[(x.total<0?"−":"")+fm(Math.abs(x.total),cur),t("span",{style:{color:c.tm,fontWeight:400,fontSize:12},children:stat.total>0?" · "+Math.round(Math.abs(x.total)/stat.total*100)+"%":""})]})]}),
          t("div",{style:{height:4,borderRadius:999,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.round(Math.abs(x.total)/maxS*100)+"%",height:"100%",background:special?c.tm:c.mt,borderRadius:999}})})]})}))]}),
      LBL("Items"+(isNow?" this month":" · "+monthLabel)+" · "+rows.length),
      o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${q?c.mt+"88":c.brs}`,borderRadius:12,padding:"10px 12px",marginBottom:8},children:[t(Srch,{size:15,color:q?c.mt:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search items…","aria-label":"Search items",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]}),
      o("div",{className:"f sx",style:{gap:6,overflowX:"auto",marginBottom:10},children:[["spend","Top spend"],["change","Biggest change"],["buys","Most bought"],["name","A–Z"]].map(([k,l])=>pill(itemSort===k,l,()=>sItemSort(k),"is"+k))}),
      rows.length===0?t("div",{style:{textAlign:"center",padding:"28px 16px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,fontSize:12.5,color:c.tm,lineHeight:1.5},children:itemRows.length?"No items match.":stat.bills?"These bills don't have items yet — add them from Needs items or the Bills tab.":"No grocery bills this month yet."})
      :cardBox(rows.map((r,i)=>{const dl=delta(r),hadPrev=!!r.prev,avgP=r.qtyOk&&r.qty>0?r.spend/r.qty:null;return o("button",{key:r.key,onClick:()=>sItemSel(r.staple?r.staple.id:r.key),className:"w100 f ia act99 trt",style:{gap:10,padding:"11px 13px",background:"transparent",border:"none",borderBottom:i===rows.length-1?"none":`1px solid ${c.brs}`,textAlign:"left",color:"inherit",cursor:"pointer"},children:[
        o("div",{className:"f1 minw0",children:[o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[r.staple&&t("span",{title:"Staple",style:{color:c.gd,fontSize:12,flexShrink:0},children:"★"}),t("div",{className:"tru",style:{fontSize:13.5,fontWeight:500,color:c.tx},children:r.name})]}),
          t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:[r.n+"×",r.qtyOk&&r.qty>0?grocFmtQ(r.qty,r.unit):"",avgP!=null?"avg "+fm(avgP,cur)+"/"+r.unit:"",r.sub].filter(Boolean).join(" · ")})]}),
        o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:600,color:c.tx},children:fm(r.spend,cur)}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:!hadPrev?c.tm:dl>0.5?c.co:dl<-0.5?c.mt:c.tm,marginTop:2},children:!hadPrev?"new":Math.abs(dl)<0.5?"= last month":(dl>0?"▲ ":"▼ ")+fs(Math.abs(dl),cur)})]})]})}))]});
  }else if(tab==="runout"){
    const soon=runRows.filter(r=>r.cad.left<=7),later=runRows.filter(r=>r.cad.left>7);
    const rr=(r,i,len)=>{const el=Math.max(0,Math.min(1,(now-r.cad.last)/(r.cad.every*864e5))),col=r.cad.left<0?c.co:r.cad.left<=3?c.gd:c.mt;return o("button",{key:r.key,onClick:()=>sItemSel(r.key),className:"w100 f ia act99 trt",style:{gap:11,padding:"12px 13px",background:"transparent",border:"none",borderBottom:i===len-1?"none":`1px solid ${c.brs}`,textAlign:"left",color:"inherit",cursor:"pointer"},children:[
      t("div",{style:{width:38,height:38,borderRadius:999,flexShrink:0,background:`conic-gradient(${col} ${Math.round(el*360)}deg, ${c.sf2} 0deg)`,display:"flex",alignItems:"center",justifyContent:"center"},children:t("div",{style:{width:28,height:28,borderRadius:999,background:c.sfg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13},children:r.emoji||(r.staple?"★":"🧺")})}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,fontWeight:600,color:c.tx},children:r.name}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:(r.cad.how==="plan"?"lasts ~"+Math.round(r.cad.every)+"d at plan":"every ~"+Math.round(r.cad.every)+"d")+" · last "+rd(r.cad.last)+(r.staple?" · staple":"")})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:col,flexShrink:0,textAlign:"right"},children:r.cad.left<0?"overdue "+Math.abs(r.cad.left)+"d":r.cad.left===0?"today":"in "+r.cad.left+"d"})]})};
    body=runRows.length===0?t("div",{style:{marginTop:12,textAlign:"center",padding:"28px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,fontSize:12.5,color:c.tm,lineHeight:1.5},children:"Once an item shows up on two or more bills, Groceries learns how often you buy it and predicts when it runs out. Staples use your monthly quantity until there's enough history."})
      :o(Fragment,{children:[soon.length>0&&o(Fragment,{children:[LBL("Due in the next week · "+soon.length),cardBox(soon.map((r,i)=>rr(r,i,soon.length)))]}),later.length>0&&o(Fragment,{children:[LBL("Later"),cardBox(later.map((r,i)=>rr(r,i,later.length)))]}),
        t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginTop:12,lineHeight:1.5},children:"Estimates come from how often you've bought each item over the last six months."})]});
  }else if(tab==="list"){
    const chk=listState.checked||{};const open=listRows.filter(r=>!chk[r.key]),done=listRows.filter(r=>chk[r.key]);
    const est=open.reduce((a,r)=>a+(r.est||0),0);
    const lr=(r,i,len)=>o("div",{key:r.key,className:"f ia",style:{gap:10,padding:"11px 13px",borderBottom:i===len-1?"none":`1px solid ${c.brs}`,opacity:chk[r.key]?.55:1},children:[
      t("button",{onClick:()=>toggleCheck(r.key),role:"checkbox","aria-checked":!!chk[r.key],"aria-label":r.name,style:{width:22,height:22,borderRadius:7,flexShrink:0,border:`1.5px solid ${chk[r.key]?c.mt:c.td}`,background:chk[r.key]?c.mt:"transparent",display:"flex",alignItems:"center",justifyContent:"center",padding:0,cursor:"pointer"},children:chk[r.key]&&t(Check,{size:14,color:fgOn(c.mt)})}),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx,textDecoration:chk[r.key]?"line-through":"none"},children:(r.emoji?r.emoji+" ":"")+r.name}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:r.src==="Overdue"?c.co:c.tm,marginTop:1},children:[r.qty?grocFmtQ(r.qty,r.unit):"",r.src].filter(Boolean).join(" · ")})]}),
      r.est!=null&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,flexShrink:0},children:"≈ "+fm(r.est,cur)}),
      r.extra&&t("button",{onClick:()=>rmExtra(r.extra.id),"aria-label":"Remove "+r.name,style:{background:"transparent",border:"none",color:c.tm,padding:2,display:"flex",flexShrink:0},children:t(X,{size:14})})]});
    body=o(Fragment,{children:[
      o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,margin:"12px 0 4px"},children:[["soon","This week"],["rest","Rest of "+new Date().toLocaleDateString("en-US",{month:"long"})],["next","Next month"]].map(([k,l])=>{const on=listWhen===k;return t("button",{key:k,onClick:()=>sListWhen(k),className:"f1 act95 tr",style:{padding:"9px 0",background:on?c.mt:"transparent",color:on?fgOn(c.mt):c.td,borderRadius:9,fontSize:12.5,fontWeight:on?700:400,border:"none"},children:l})})}),
      listWhen==="soon"?t(GsSoon,{data,persist,items:gsList,onItem:sItemSel}):o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{margin:"10px 2px 10px"},children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:open.length+" To buy"}),est>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:300,color:c.tx,marginTop:2},children:"≈ "+fm(est,cur)})]}),
        open.length>0&&t("button",{onClick:shareList,className:"act95 tr f ia",style:{gap:6,padding:"8px 13px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:999,color:c.tx,fontSize:12},children:[t(Share2,{size:13}),"Share list"]})]}),
      listRows.length===0?t("div",{style:{textAlign:"center",padding:"24px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,fontSize:12.5,color:c.tm,lineHeight:1.5},children:staples.length?"Nothing needed — your staples are covered and nothing is due.":"Add staples on the Plan tab and this list fills itself in — with quantities and estimated cost."})
        :cardBox([...open,...done].map((r,i,all)=>lr(r,i,all.length))),
      o("div",{className:"f ia",style:{gap:8,marginTop:10},children:[t("input",{value:extraNm,onChange:e=>sExtraNm(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addExtra()},placeholder:"Add something else…","aria-label":"Add to list",style:{flex:1,minWidth:0,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 13px",color:c.tx,fontSize:13.5,outline:"none",fontFamily:'var(--tf)'}}),t("button",{onClick:addExtra,disabled:!extraNm.trim(),className:"act95 tr",style:{padding:"11px 15px",borderRadius:12,border:"none",background:extraNm.trim()?c.mt:c.sf2,color:extraNm.trim()?fgOn(c.mt):c.tm,fontSize:13,fontWeight:600},children:"Add"})]}),
      done.length>0&&t("button",{onClick:()=>setList({checked:{}}),style:{display:"block",margin:"10px auto 0",background:"transparent",border:"none",color:c.tm,fontSize:12,cursor:"pointer"},children:"Uncheck all"})]})]});
  }else if(tab==="shops"){body=t(GsShops,{data,items:gsList,onItem:sItemSel})
  }else if(tab==="waste"){body=t(GsWaste,{data,persist,items:gsList,onItem:sItemSel})
  }else{
    const ql=q.trim().toLowerCase();
    const bills=scoped.filter(e=>!ql||[e.merchant,e.note,rd(e.date)].join(" ").toLowerCase().includes(ql)||grocItemsOf(e).some(it=>String(it.n||"").toLowerCase().includes(ql)));
    const exportTitle="Groceries "+monthLabel;
    body=o(Fragment,{children:[
      LBL(monthLabel+" · "+bills.length+" Bill"+(bills.length===1?"":"S"),bills.length>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(bills.reduce((s,e)=>s+(e.amount||0),0),cur)})),
      o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${q?c.mt+"88":c.brs}`,borderRadius:12,padding:"10px 12px",marginBottom:10},children:[t(Srch,{size:15,color:q?c.mt:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search bills or items…","aria-label":"Search bills",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]}),
      (stat.unl>0||stat.bareN>0)&&t("div",{style:{fontSize:12,color:c.tm,margin:"0 2px 10px",lineHeight:1.5},children:[stat.unl>0?fm(stat.unl,cur)+" of this month is "+GROC_UNLISTED.toLowerCase():"",stat.bareN>0?stat.bareN+" bill"+(stat.bareN===1?"":"s")+" ("+fm(stat.bare,cur)+") without items":""].filter(Boolean).join(" · ")}),
      bills.length===0?o("div",{style:{textAlign:"center",padding:"34px 20px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16},children:[t("div",{style:{fontSize:34,marginBottom:8},children:"🛒"}),t("div",{style:{fontSize:13,color:c.td,marginBottom:12},children:allGroc.length?"No bills here.":"No grocery bills yet."}),t("button",{onClick:openAdd,className:"act95 tr",style:{padding:"10px 18px",background:c.mt,border:"none",borderRadius:12,color:fgOn(c.mt),fontSize:13,fontWeight:600},children:"＋ Add a bill"})]})
        :t("div",{className:"f fc",style:{gap:10},children:bills.map(e=>t(GrocBillCard,{key:e.id,e,cur,isOpen:expanded===e.id,onToggle:()=>sExpanded(expanded===e.id?null:e.id),onEdit:x=>grocItemsOf(x).length?openEdit(x):sLinkFor(x),onDelete:id=>sDelId(id)}))}),
      bills.length>0&&o("div",{className:"f ia noprint",style:{gap:8,marginTop:16},children:[
        t("button",{onClick:()=>exportGrocXlsx(exportTitle,bills,cur),className:"act90 trt f ia jc f1",style:{gap:6,padding:"11px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,fontWeight:600},children:[t(Dl,{size:13}),"EXCEL"]}),
        t("button",{onClick:()=>exportGrocPdf(exportTitle,bills,cur),className:"act90 trt f ia jc f1",style:{gap:6,padding:"11px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,fontWeight:600},children:[t(Dl,{size:13}),"PDF"]}),
        t("button",{onClick:()=>dlCSV(_safeName(exportTitle)+".csv",grocRows(bills,cur)),className:"act90 trt f ia jc f1",style:{gap:6,padding:"11px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,fontWeight:600},children:[t(Dl,{size:13}),"CSV"]})]})]});
  }
  return o("div",{style:{padding:"8px 0 40px"},children:[
    t(SH,{title:t("em",{children:"Groceries"}),onBack:onClose,right:addBtn}),
    o("div",{style:{padding:`0 ${GUT}px`},children:[
      hero,isNow&&t(GsBudget,{data,persist,allGroc}),needsBanner,tabBar,body,
      LBL("More"),
      cardBox([
        needs.length===0&&linkRow("🔗","Add items to an expense","Attach a bill to a spend logged elsewhere",()=>sScreen("link")),
        onView&&linkRow("📅","Calendar","Your bills on a month grid",()=>onView("groceryCalendar")),
        onView&&linkRow("📊","Price & savings","Monthly spend, savings vs MRP, item price history",()=>onView("groceryAnalytics")),
        linkRow("🎯","Price watch","Target prices, alerts & check-ins",()=>sScreen("watch")),
        linkRow("⚙️","Settings","Categories & subcategories",()=>sScreen("settings"),true)].filter(Boolean))]}),
    ...overlays]});
}
// Spend and savings over time, and what an item has cost you per unit over time.
function GroceryAnalytics({data,onClose}){
  const cur=data.currency;
  const[q,sQ]=useState("");
  const all=useMemo(()=>(data.expenses||[]).filter(e=>grocIsExp(e)).sort((a,b)=>b.date-a.date),[data.expenses]);
  const buys=useMemo(()=>grocBuys(all),[all]);
  const tot=useMemo(()=>{let spent=0,mrp=0,saved=0;for(const e of all){const its=grocItemsOf(e);spent+=(e.amount||0);mrp+=its.length?grocSumMrp(its):(e.amount||0);saved+=grocSumSaved(its)}return{spent,saved,bills:all.length,items:new Set(buys.map(b=>b.key)).size,discPct:mrp>0?saved/mrp*100:0}},[all,buys]);
  const months=useMemo(()=>{const now=new Date();const arr=[];for(let i=11;i>=0;i--){const d=new Date(now.getFullYear(),now.getMonth()-i,1);const s=d.getTime();const e2=new Date(d.getFullYear(),d.getMonth()+1,1).getTime();let spent=0,saved=0;for(const e of all){if(e.date>=s&&e.date<e2){spent+=(e.amount||0);saved+=grocSumSaved(grocItemsOf(e))}}arr.push({label:d.toLocaleDateString("en-US",{month:"short"}),spent,saved})}return arr},[all]);
  const maxMonth=Math.max(1,...months.map(m=>m.spent)),maxSaved=Math.max(1,...months.map(m=>m.saved));
  const names=useMemo(()=>{const m=new Map();for(const b of buys)if(!m.has(b.key))m.set(b.key,{key:b.key,name:b.name,n:0});for(const b of buys)m.get(b.key).n++;return[...m.values()].sort((a,b)=>b.n-a.n)},[buys]);
  const ql=q.trim().toLowerCase();
  const sug=(ql?names.filter(x=>x.name.toLowerCase().includes(ql)||x.key.includes(ql)):names).slice(0,10);
  const selKey=ql?((names.find(x=>x.name.toLowerCase()===ql||x.key===grocKey(ql))||sug[0]||{}).key):null;
  const sel=useMemo(()=>{if(!selKey)return null;const bs=buys.filter(b=>b.key===selKey);if(!bs.length)return null;const unit=grocPrefUnit(bs[0].it);
    const pts=[...bs].reverse().map(b=>{const v=grocQtyIn(b.it,unit);return v>0?{p:b.line/v,date:b.date,b}:null}).filter(Boolean);if(!pts.length)return{name:bs[0].name,unit,pts,bs};
    const ps2=pts.map(x=>x.p);return{name:bs[0].name,unit,pts,bs,lo:Math.min(...ps2),hi:Math.max(...ps2),avg:ps2.reduce((a,b)=>a+b,0)/ps2.length,last:ps2[ps2.length-1]}},[selKey,buys]);
  const tile=(label,val,sub,col)=>o("div",{className:"f1",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:col||c.tx,marginTop:3},children:val}),sub&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:sub})]});
  const SEC=(txt)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"20px 0 10px"},children:txt});
  const bars=(key,max,col)=>o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"14px 12px 8px"},children:[o("div",{className:"f",style:{gap:4,alignItems:"flex-end",height:110},children:months.map((m,i)=>o("div",{key:i,className:"f1 f fc ia",style:{gap:4,justifyContent:"flex-end",height:"100%",minWidth:0},children:[m[key]>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,whiteSpace:"nowrap"},children:fs(m[key],cur)}),t("div",{style:{width:"100%",maxWidth:20,height:Math.max(2,Math.round(m[key]/max*80))+"px",background:m[key]>0?col:c.sf2,borderRadius:4}}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:m.label})]}))})]});
  if(all.length===0)return o("div",{style:{padding:"8px 0 40px"},children:[t(SH,{title:t("em",{children:"Price & savings"}),onBack:onClose}),o("div",{style:{textAlign:"center",padding:"60px 30px",color:c.tm},children:[t("div",{style:{fontSize:40,marginBottom:10},children:"📊"}),t("div",{style:{fontSize:14,color:c.td,fontWeight:500,marginBottom:4},children:"No grocery data yet"}),t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:"Add items to your grocery bills (or scan them) and spend, savings and price trends appear here."})]})]});
  return o("div",{style:{padding:"8px 0 40px"},children:[
    t(SH,{title:t("em",{children:"Price & savings"}),onBack:onClose}),
    o("div",{style:{padding:"0 24px"},children:[
      o("div",{className:"f",style:{gap:8},children:[tile("Spent",fs(tot.spent,cur),tot.bills+" bills"),tile("Saved",fs(tot.saved,cur),tot.discPct>=0.5?tot.discPct.toFixed(0)+"% off MRP":"vs MRP",c.mt),tile("Items",String(tot.items),"different items")]}),
      SEC("Monthly spend · last 12 months"),bars("spent",maxMonth,c.mt),
      months.some(m=>m.saved>0)&&SEC("Saved vs MRP · by month"),months.some(m=>m.saved>0)&&bars("saved",maxSaved,c.gd),
      SEC("Item price over time"),
      o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${q?c.ac+"66":c.brs}`,borderRadius:12,padding:"11px 13px"},children:[t(Srch,{size:15,color:q?c.ac:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search an item, e.g. Milk, Rice…","aria-label":"Search an item",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)',minWidth:0}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]}),
      sug.length>0&&o("div",{className:"f sx",style:{gap:6,marginTop:8,overflowX:"auto"},children:sug.map(x=>{const on=selKey===x.key;return t("button",{key:x.key,onClick:()=>sQ(x.name),className:"act95 tr",style:{flexShrink:0,padding:"6px 11px",background:on?c.ac+"22":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:on?c.tx:c.td,whiteSpace:"nowrap"},children:x.name})})}),
      sel&&sel.pts.length>0&&o("div",{style:{marginTop:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"12px 14px"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:sel.name+" · Price per "+sel.unit}),
        o("div",{className:"f",style:{gap:8,marginBottom:10},children:[tile("LATEST",fm(sel.last,cur)),tile("LOWEST",fm(sel.lo,cur),null,c.mt),tile("AVERAGE",fm(sel.avg,cur))]}),
        sel.pts.length>=2&&t(PWSpark,{series:sel.pts,col:c.mt,h:48}),
        ...[...sel.pts].reverse().slice(0,10).map((x,i)=>o("div",{key:i,className:"f ia jb",style:{padding:"7px 0",borderTop:`1px solid ${c.brs}`,marginTop:i?0:8},children:[t("span",{style:{fontSize:12,color:c.td},children:rd(x.date)+(x.b.e.merchant?" · "+x.b.e.merchant:"")}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:600,color:x.p<=sel.lo+0.005?c.mt:c.tx},children:fm(x.p,cur)})]}))]}),
      q.trim()&&!sel&&t("div",{style:{marginTop:12,fontSize:12,color:c.tm,textAlign:"center",padding:"12px 0"},children:'No priced records for "'+q.trim()+'" yet'})]})]});
}
