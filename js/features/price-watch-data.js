// === PRICE WATCH — forward-looking watchlist over the quick-commerce apps ===
// A product is something you want at a target price. Each product keeps a per-store price history,
// captured by hand (deep-link + type), by OCR (screenshot), by paste, or by an optional proxy.
// Any captured price strictly BELOW the target writes a dated entry into the drop log.
// Unlike groceries this is genuinely new state, so it lives under data.priceWatch (see strip()).
const PW_STORES=[
  {id:"zepto",l:"Zepto",e:"⚡",col:"#7C3AED",url:q=>"https://www.zeptonow.com/search?query="+encodeURIComponent(q)},
  {id:"instamart",l:"Swiggy Instamart",e:"🛵",col:"#FC8019",url:q=>"https://www.swiggy.com/instamart/search?custom_back=true&query="+encodeURIComponent(q)},
  {id:"blinkit",l:"Blinkit",e:"🟡",col:"#EFC800",url:q=>"https://blinkit.com/s/?q="+encodeURIComponent(q)},
  {id:"amazonnow",l:"Amazon Now",e:"📦",col:"#FF9900",url:q=>"https://www.amazon.in/s?k="+encodeURIComponent(q)+"&i=nowstore"},
  {id:"fkminutes",l:"Flipkart Minutes",e:"🔵",col:"#2874F0",url:q=>"https://www.flipkart.com/search?q="+encodeURIComponent(q)+"&marketplace=GROCERY"}
];
const PW_STORE_BY_ID=Object.fromEntries(PW_STORES.map(s=>[s.id,s]));
const PW_SRC_LABEL={manual:"typed",ocr:"scanned",paste:"pasted",live:"fetched"};
const PW_HIST_MAX=90; // per store, per product — localStorage is ~5MB shared with everything else
const PW_DEFAULT={products:[],logs:[],checkins:{},streak:{count:0,last:null},cfg:{pincode:"",remindAt:"19:00",remindOn:false,proxyUrl:""}};
function pwOf(data){const p=data&&data.priceWatch;if(!p||typeof p!=="object")return PW_DEFAULT;return{products:Array.isArray(p.products)?p.products:[],logs:Array.isArray(p.logs)?p.logs:[],checkins:p.checkins||{},streak:p.streak||{count:0,last:null},cfg:{...PW_DEFAULT.cfg,...(p.cfg||{})}}}
function pwDayKey(ts){const d=ts==null?new Date():new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")}
function pwTodayKey(){return pwDayKey()}
function pwProducts(data){return pwOf(data).products.filter(p=>p&&!p.archived)}
function pwStoreState(p,sid){const s=(p&&p.stores&&p.stores[sid])||null;return{q:(s&&s.q)||"",last:(s&&s.last)||null,hist:Array.isArray(s&&s.hist)?s.hist:[]}}
function pwFullName(p){const n=String((p&&p.name)||"").trim();const q=Number(p&&p.qty);const u=(p&&p.unit)||"";return (q>0&&u&&u!=="pc")?n+" "+(+q.toFixed(3))+u:n}
function pwQuery(p,sid){return (pwStoreState(p,sid).q||"").trim()||pwFullName(p)}
function pwTarget(p){const t=Number(p&&p.target);return isFinite(t)&&t>0?t:0}
function pwIsDrop(price,target){return isFinite(price)&&price>0&&isFinite(target)&&target>0&&price<target}
function pwLastPrice(p,sid){const l=pwStoreState(p,sid).last;const v=l&&Number(l.p);return isFinite(v)&&v>0?v:null}
function pwBest(p){let best=null;for(const s of PW_STORES){const v=pwLastPrice(p,s.id);if(v==null)continue;if(!best||v<best.price)best={store:s.id,price:v,at:(pwStoreState(p,s.id).last||{}).at||0}}return best}
// Stores cheapest-first; never-captured stores sink to the bottom so the medals read left-to-right.
function pwRank(p){return PW_STORES.map(s=>({id:s.id,price:pwLastPrice(p,s.id),at:(pwStoreState(p,s.id).last||{}).at||0})).sort((a,b)=>a.price==null&&b.price==null?0:a.price==null?1:b.price==null?-1:a.price-b.price)}
function pwDelta(p){const b=pwBest(p),tg=pwTarget(p);if(!b||!tg)return null;const diff=tg-b.price;return{abs:Math.abs(diff),pct:tg>0?Math.abs(diff)/tg*100:0,under:diff>0,store:b.store,price:b.price}}
function pwLastSeen(p){let at=0;for(const s of PW_STORES){const l=pwStoreState(p,s.id).last;if(l&&l.at>at)at=l.at}return at}
// Daily best-price series (oldest→newest) for the card sparkline. Days with no capture inherit the
// previous day's price so the line reads as a real price curve, not a dotted scatter.
function pwSeries(p,days){days=days||30;const start=new Date();start.setHours(0,0,0,0);start.setDate(start.getDate()-(days-1));const from=start.getTime();
  const low=new Map();
  for(const s of PW_STORES)for(const h of pwStoreState(p,s.id).hist){const v=Number(h&&h.p);if(!isFinite(v)||v<=0||!h.at||h.at<from)continue;const k=pwDayKey(h.at);const cur=low.get(k);if(cur==null||v<cur)low.set(k,v)}
  const out=[];let carry=null;
  for(let i=0;i<days;i++){const d=new Date(from);d.setDate(d.getDate()+i);const k=pwDayKey(d.getTime());if(low.has(k))carry=low.get(k);if(carry!=null)out.push({d:k,p:carry})}
  return out}
function pwCheckedToday(data,pid){const ck=pwOf(data).checkins[pwTodayKey()];return !!(ck&&Array.isArray(ck.done)&&ck.done.includes(pid))}
function pwSavedSince(data,ts){return pwOf(data).logs.reduce((s,l)=>(l&&l.at>=ts)?s+Math.max(0,Number(l.target||0)-Number(l.price||0)):s,0)}
function pwDropsOn(data,dayKey){return pwOf(data).logs.filter(l=>l&&pwDayKey(l.at)===dayKey)}
// Same day = no-op, yesterday = +1, anything older (or first ever) = restart at 1.
function pwStreakNext(streak,todayKey){const st=streak||{count:0,last:null};if(st.last===todayKey)return st;const y=new Date();y.setDate(y.getDate()-1);return{count:st.last===pwDayKey(y.getTime())?(st.count||0)+1:1,last:todayKey}}
// Write one capture into a product: updates last, appends to hist (capped), and returns the
// product plus a drop-log entry when the price came in under target. Pure — caller persists.
function pwApplyCapture(p,sid,price,src){
  const at=Date.now(),v=Math.round(Number(price)*100)/100;
  const st=pwStoreState(p,sid);
  const hist=[...st.hist,{p:v,at,src:src||"manual"}].slice(-PW_HIST_MAX);
  const next={...p,stores:{...(p.stores||{}),[sid]:{q:st.q,last:{p:v,at,src:src||"manual"},hist}}};
  const tg=pwTarget(p);
  const log=pwIsDrop(v,tg)?{id:uid(),productId:p.id,name:pwFullName(p),store:sid,price:v,target:tg,savedPct:(tg-v)/tg*100,src:src||"manual",at}:null;
  return{product:next,log};
}
// Pull candidate ₹ prices out of OCR'd or pasted text, best guess first. Quick-commerce prices are
// usually whole rupees ("₹33"), so unlike stmtFindAmountToken (statements, always 2dp) integers
// count too. Tesseract's "eng" model has no ₹ glyph and commonly renders it as a "3" glued onto the
// number (₹33 -> "333") — see the note at stmtFindAmountToken — so on lines with no real symbol a
// leading 3 is also offered as the stripped alternative rather than silently inflating the price.
function pwExtractPrice(text){
  const cands=[];
  const push=(v,score)=>{if(!isFinite(v)||v<=0||v>100000)return;const r=Math.round(v*100)/100;const ex=cands.find(x=>x.v===r);if(ex){ex.score=Math.max(ex.score,score);return}cands.push({v:r,score})};
  for(const raw of String(text||"").split(/[\n\r]+/)){
    const line=raw.trim();if(!line)continue;
    // Skip lines that are clearly about something other than the price the user wants.
    if(/(%|\boff\b|\bsave[ds]?\b|\bdiscount\b|\bdelivery\b|\bcashback\b|\bcoupon\b|\bmins?\b)/i.test(line)&&!/₹/.test(line))continue;
    // \d[\d,]* deliberately swallows the WHOLE digit run: capping it here instead would match the
    // first 6 digits of an order number and then come back for its tail as if that were a price.
    const re=/(₹|rs\.?|inr\b|mrp)?\s*(\d[\d,]*(?:\.\d{1,2})?)/gi;
    let m;
    while((m=re.exec(line))!==null){
      const marked=!!m[1],s=m[2].replace(/,/g,"").replace(/\.$/,""),int=s.split(".")[0];
      if(int.length>6||(!/\./.test(s)&&int.length>5))continue; // barcodes, pincodes, order ids
      push(parseFloat(s),marked?3:1);
      if(!marked&&!/₹/.test(line)&&/^3\d{2,4}(\.\d{1,2})?$/.test(s))push(parseFloat(s.slice(1)),2);
    }
  }
  return cands.sort((a,b)=>b.score-a.score||a.v-b.v).slice(0,6).map(x=>x.v);
}
// Body for the daily Price Watch reminder — names what's still unchecked so the nudge is actionable.
function pwNotifBody(d){
  const prods=pwProducts(d);
  if(!prods.length)return "Add a product to your watchlist to start tracking prices.";
  const left=prods.filter(p=>!pwCheckedToday(d,p.id));
  if(!left.length)return "All "+prods.length+" checked today — streak intact.";
  return left.length+" still to check: "+left.slice(0,3).map(p=>p.name).join(", ")+(left.length>3?" +"+(left.length-3)+" more":"");
}
// Optional live price fetch. Returns {ok:false} until the user points cfg.proxyUrl at a scraping
// proxy of their own — the browser cannot reach these stores directly (CORS + this page's CSP).
// The proxy contract is: GET <proxyUrl>/price?store=&q=&pin= -> {price:Number, title?:String}.
async function pwFetchLive(p,sid,cfg){
  const base=String((cfg&&cfg.proxyUrl)||"").trim();
  if(!base)return{ok:false,reason:"Live fetch is off — add a proxy URL in Price Watch settings."};
  let u;
  try{u=new URL(base.replace(/\/+$/,"")+"/price")}catch(e){return{ok:false,reason:"That proxy URL isn't valid."}}
  u.searchParams.set("store",sid);u.searchParams.set("q",pwQuery(p,sid));
  if(cfg.pincode)u.searchParams.set("pin",cfg.pincode);
  try{
    const r=await fetch(u.toString(),{headers:{Accept:"application/json"}});
    if(!r.ok)return{ok:false,reason:"Proxy replied "+r.status+"."};
    const j=await r.json();
    const v=Number(j&&j.price);
    if(!isFinite(v)||v<=0)return{ok:false,reason:"Proxy found no price for this product."};
    return{ok:true,price:v,title:(j&&j.title)||null};
  }catch(e){return{ok:false,reason:"Couldn't reach the proxy. If it isn't on workers.dev or vercel.app, this page's CSP blocks it."}}
}
// Load a File object for an expense's first attached photo (from IndexedDB or inline data).
async function grocPhotoFile(e){const ph=(e&&e.photos||[])[0];if(!ph)return null;try{if(ph.data){const r=await fetch(ph.data);return new File([await r.blob()],ph.name||"bill.jpg",{type:(await r.blob()).type||"image/jpeg"})}if(ph.id){const b=await idbGetFile(String(ph.id));if(b)return new File([b],ph.name||"bill.jpg",{type:b.type||"image/jpeg"})}}catch(err){}return null}
// AI bill parser: returns {store,date,items:[{name,qty,unit,mrp,final,discount}]}. Throws on failure.
function grocNormUnit(u){u=String(u||"").toLowerCase();if(/^(kg|kilo)/.test(u))return"kg";if(/^(gram|gm|g)$|^g/.test(u))return"g";if(/^(ltr|litre|liter|l)$|^l/.test(u))return"L";if(/^ml/.test(u))return"ml";if(/^doz/.test(u))return"dozen";if(/^box/.test(u))return"box";if(/^(pack|pkt|pk)/.test(u))return"pack";return"pc"}
// Downscale a phone photo before scanning: keeps the payload small so encoding/upload can't freeze the UI.
async function grocDownscale(file,maxDim=1600,quality=0.82){try{const url=URL.createObjectURL(file);const img=await new Promise((res,rej)=>{const im=new Image();im.onload=()=>res(im);im.onerror=()=>rej(new Error("bad image"));im.src=url});const w=img.naturalWidth||img.width,h=img.naturalHeight||img.height;URL.revokeObjectURL(url);if(!w||!h)throw new Error("bad image");const scale=Math.min(1,maxDim/Math.max(w,h));const cw=Math.max(1,Math.round(w*scale)),ch=Math.max(1,Math.round(h*scale));const cv=document.createElement("canvas");cv.width=cw;cv.height=ch;cv.getContext("2d").drawImage(img,0,0,cw,ch);return{dataUrl:cv.toDataURL("image/jpeg",quality),media:"image/jpeg"}}catch(e){const b64=await new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(file)});return{dataUrl:b64,media:file.type||"image/jpeg"}}}
async function grocScanBill(file,subs){
  const {dataUrl,media}=await grocDownscale(file);
  // The category's own subcategory list is injected verbatim so the model classifies
  // into the exact strings the app stores — no free-text drift to reconcile later.
  const subList=(subs||[]).filter(Boolean);
  const subRule=subList.length?` Also classify EACH item into exactly ONE subcategory, copied VERBATIM from this list: ${JSON.stringify(subList)}. Judge by what the product IS (tomato→produce, toothpaste→personal care, floor cleaner→household), not by which aisle printed it. If genuinely unsure use "${subList.includes("Other")?"Other":subList[subList.length-1]}". Never invent a subcategory outside the list.`:"";
  const sys=`You parse grocery/supermarket receipts. Extract ONLY purchased product line items. IGNORE HSN/SAC codes, tax rows (CGST/SGST/IGST/GST/VAT), subtotals, grand totals, round-off, total-savings summary lines, store address, GSTIN, phone, invoice/bill numbers, cashier and loyalty text. For EACH product return: name (clean product name, no codes), qty (number, default 1), unit (one of ${GROC_UNITS.join(",")}; infer from name/weight; default pc), mrp (printed MRP per unit for that line if shown, else null), final (net amount actually paid for that line after discount), discount (line discount amount if shown, else null).${subRule} Also extract store (store/merchant name), date (YYYY-MM-DD) and time (24-hour HH:MM) if visible; leave time empty when no time is printed — never guess. Return JSON ONLY: {"store":"","date":"","time":"","items":[{"name":"","qty":0,"unit":"pc","mrp":null,"final":0,"discount":null,"sub":""}]}. All numbers plain — no currency symbols, no commas. If nothing readable: {"items":[],"error":"reason"}.`;
  const call=cAPI({max_tokens:4000,system:sys,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:media,data:dataUrl.split(",")[1]}},{type:"text",text:"Extract the grocery line items from this bill."}]}]});
  const r=await Promise.race([call,new Promise((_,rej)=>setTimeout(()=>rej(new Error("The scan is taking too long — check your connection and try again.")),75000))]);
  const txt=r.content?.map(x=>x.text||"").join("")||"";
  // A long grocery receipt (30+ items) can push the response past the token budget and
  // get cut off mid-array; extractJSON then fails outright, so fall back to salvaging
  // whatever complete items came through before the truncation instead of losing the
  // whole scan (same fix as multi-photo Scan Receipt).
  let parsed=extractJSON(txt);
  if(!parsed||!Array.isArray(parsed.items)||parsed.items.length===0)parsed=salvageJSONItems(txt);
  if(!parsed||!Array.isArray(parsed.items)||parsed.items.length===0)throw new Error(parsed&&parsed.error?parsed.error:"Couldn't read any items from this bill — try a clearer photo.");
  return parsed;
}
// Local (no-AI) OCR helpers for the Statement Analyzer's Paste-CSV photo scan — runs entirely in the browser.
// Robust error text extraction — Worker/WASM failures often reject with things that
// aren't a plain Error (bare strings, ErrorEvents, DOMExceptions, {} objects), which is
// why a naive `e.message` fell back to a useless "unknown error".
function describeErr(e){
  try{
    if(e==null)return"no error details were provided by the browser";
    if(typeof e==="string")return e;
    if(e instanceof Error)return(e.name?e.name+": ":"")+(e.message||String(e));
    if(typeof ErrorEvent!=="undefined"&&e instanceof ErrorEvent)return"ErrorEvent: "+(e.message||(e.error&&describeErr(e.error))||e.type);
    if(typeof Event!=="undefined"&&e instanceof Event)return"event: "+e.type;
    if(typeof e==="object"){
      if(e.message)return String(e.message);
      try{const j=JSON.stringify(e);if(j&&j!=="{}")return j}catch(_){}
      return Object.prototype.toString.call(e);
    }
    return String(e);
  }catch(_){return"unrecognized error (see browser console)"}
}
