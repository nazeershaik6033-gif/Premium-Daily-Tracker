// === GROCERIES — itemised lens over grocery-category expenses ===
// A grocery trip is any (non-archived) expense tagged category "groceries" OR flagged grocery:true.
// Items carry {n:name, q:qty, u:unit, mrp:MRP per unit, p:final price per unit, disc:line discount ₹}.
// p (per-unit final) drives line totals and stays backward-compatible with older {n,q,p} items.
const GROC_UNITS=["pc","kg","g","L","ml","pack","dozen","box"];
const GROC_CATS_DEFAULT=["groceries","milk_curd","eggs","household_sam"];
let _grocCats=GROC_CATS_DEFAULT;
function grocIsExp(e){return !!e&&!e.archived&&e.type==="expense"&&(_grocCats.includes(e.category)||e.grocery===true)}
function grocItemsOf(e){return Array.isArray(e&&e.groceryItems)?e.groceryItems:[]}
function grocQty(it){const q=Number(it&&it.q);return isFinite(q)&&q>0?q:(it&&it.q==null?1:0)}
function grocUnitPrice(it){const p=Number(it&&it.p);return isFinite(p)&&p>=0?p:0}
function grocUnitMrp(it){const m=Number(it&&it.mrp);return isFinite(m)&&m>0?m:grocUnitPrice(it)}
function grocUnit(it){return (it&&it.u)?String(it.u):"pc"}
function grocLine(it){return grocQty(it)*grocUnitPrice(it)}
function grocLineMrp(it){return grocQty(it)*grocUnitMrp(it)}
function grocLineSaved(it){const d=it&&it.disc;if(d!=null&&isFinite(Number(d)))return Math.max(0,Number(d));return Math.max(0,grocLineMrp(it)-grocLine(it))}
function grocSum(items){return (items||[]).reduce((s,it)=>s+grocLine(it),0)}
// --- Item-level subcategories -------------------------------------------------
// Every grocery item carries `s` — one subcategory name drawn from its parent
// category's own `subs` list (Grocery ships 13, Milk & Curd 7, Eggs 6, Household 11),
// so the taxonomy the Categories manager already edits is the taxonomy items classify
// into. Items saved before this feature have no `s` and fall back to the trip-level
// subcategory, then to "Uncategorised" — nothing needs migrating.
function grocSubsFor(catId){const cc=co(catId);return Array.isArray(cc&&cc.subs)?cc.subs:[]}
// The per-category default: user-nominated if it still exists, else "Other", else last.
function grocDefSub(data,catId){const subs=grocSubsFor(catId);if(!subs.length)return"";const pick=((data&&data.grocerySubDefaults)||{})[catId];if(pick&&subs.includes(pick))return pick;return subs.includes("Other")?"Other":subs[subs.length-1]}
function grocItemSub(it,e){const s=String((it&&it.s)||"").trim();if(s)return s;const ts=String((e&&e.subcategory)||"").trim();return ts||"Uncategorised"}
// Snap a free-text / AI-supplied label onto the category's list, ignoring case and
// punctuation and connector words ("fruits and vegetables" → "Fruits & Vegetables"),
// else fall back to the category default.
function grocSnapSub(raw,catId,data){const subs=grocSubsFor(catId);const want=String(raw||"").trim();if(!subs.length)return"";if(!want)return grocDefSub(data,catId);const nm=x=>String(x).toLowerCase().replace(/&/g," and ").replace(/\b(?:and|or|the|of)\b/g," ").replace(/[^a-z0-9]+/g,"");const w=nm(want);const hit=subs.find(x=>nm(x)===w)||(w.length>=3?subs.find(x=>nm(x).startsWith(w)||w.startsWith(nm(x))):null);return hit||grocDefSub(data,catId)}
// Split a trip across its items' subcategories. When a trip total was manually
// overridden the item lines no longer sum to it, so scale them to keep every
// subcategory breakdown reconciling exactly with the headline spend.
function grocFlatLine(sub,amt){return{n:sub,q:1,u:"pc",mrp:null,p:Math.round((Number(amt)||0)*100)/100,disc:null,s:sub}}
function grocIsFlatSub(it){return !!it&&!!it.s&&it.n===it.s&&grocQty(it)===1&&!it.mrp&&(it.disc==null||it.disc==="")}
function grocFlatOnly(items){return Array.isArray(items)&&items.length>0&&items.every(grocIsFlatSub)}
const GROC_UNLISTED="Unlisted / charges";
// Split a bill across its items' subcategories. Items count at face value; what they don't
// cover (delivery, rounding, things not listed) is its own "Unlisted / charges" bucket — or a
// "Bill discount" when items add up to more — so every breakdown reconciles with the bill.
function grocSubSplit(e){const items=grocItemsOf(e);const amt=Number(e&&e.amount)||0;if(!items.length)return[{sub:grocItemSub(null,e),amt,items:0}];const out=items.map(it=>({sub:grocItemSub(it,e),amt:grocLine(it),items:1}));const gap=Math.round((amt-grocSum(items))*100)/100;if(Math.abs(gap)>=0.01)out.push({sub:gap>0?GROC_UNLISTED:"Bill discount",amt:gap,items:0});return out}
function grocSumMrp(items){return (items||[]).reduce((s,it)=>s+grocLineMrp(it),0)}
function grocSumSaved(items){return (items||[]).reduce((s,it)=>s+grocLineSaved(it),0)}
