// === UTILS ===
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
/* Money: amounts are JS numbers. Every save rounds entry amounts to 2 decimals (paise), and the
   common totals add with rounding so 0.1+0.2 style drift can't show up as ₹0.30000000000000004. */
const _r2=x=>Math.round((+x||0)*100)/100;
const _ad=(s,v)=>Math.round((s+(+v||0))*100)/100;
const _rAmt=a=>{let ch=false;const o=a.map(e=>{if(!e||typeof e.amount!=="number"||!isFinite(e.amount))return e;const r=Math.round(e.amount*100)/100;if(r===e.amount)return e;ch=true;return{...e,amount:r}});return ch?o:a};
/* "Needs a look": entries created from AI or OCR reads (scans, UPI, SMS paste, statements, chat,
   voice) get rv:0 when first saved, and show in Home → Review until you tap "Looks right" (rv:1).
   Editing the amount, merchant, category or date, or checking it against the photo, also counts. */
const _AI_SRC=new Set(["statement","bill-scan","receipt_scan","multi_photo_scan","grocery","sms","upi","chat","voice","payslip-scan"]);
const _rvMark=(prev,next)=>{if(!Array.isArray(next)||next===prev)return next;const old=new Map();for(const e of prev||[])if(e&&e.id!=null)old.set(e.id,e);let ch=false;
 const out=next.map(e=>{if(!e||e.id==null)return e;const o2=old.get(e.id);
  if(!o2){if(e.rv==null&&_AI_SRC.has(e.source)){ch=true;return{...e,rv:0}}return e}
  if(e.rv===0&&o2!==e&&(e.stmtVerified&&!o2.stmtVerified||e.amount!==o2.amount||e.merchant!==o2.merchant||e.category!==o2.category||e.date!==o2.date)){ch=true;return{...e,rv:1}}
  return e});return ch?out:next};
const _normMoney=n=>{let out=n;for(const k of ["expenses","recurring","bills","upcomingExpenses"]){const a=n&&n[k];if(Array.isArray(a)){const r=_rAmt(a);if(r!==a){if(out===n)out={...n};out[k]=r}}}return out};
// Aurora number rules: lakh grouping for ₹, and paise only when they aren't zero.
const numLoc=cu=>cu==="₹"?"en-IN":"en-US";
const fm=(n,cu="₹")=>{const v=Number(n||0),d=Math.abs(v-Math.round(v))<0.005?0:2;return cu+v.toLocaleString(numLoc(cu),{minimumFractionDigits:d,maximumFractionDigits:d})};
const fs=(n,cu="₹")=>{const i=Math.round(Number(n||0));if(Math.abs(i)>=1e7)return cu+(i/1e7).toFixed(1)+"Cr";if(Math.abs(i)>=1e5)return cu+(i/1e5).toFixed(1)+"L";if(Math.abs(i)>=1e3)return cu+(i/1e3).toFixed(1)+"k";return cu+i};
const ds=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);return x.getTime()};
const ps=(d=new Date(),sd=1)=>{const x=new Date(d);if(x.getDate()<sd)x.setMonth(x.getMonth()-1);x.setDate(sd);x.setHours(0,0,0,0);return x.getTime()};
const mss=(y,m,sd=1)=>new Date(y,m,sd,0,0,0,0).getTime();
const mse=(y,m,sd=1)=>new Date(y,m+1,sd,0,0,0,0).getTime();
const ws=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);x.setDate(x.getDate()-x.getDay());return x.getTime()};
// Monday-start week (calendar-safe). getDay(): 0=Sun..6=Sat.
const wsMon=(d=new Date())=>{const x=new Date(d);x.setHours(0,0,0,0);const dow=x.getDay();x.setDate(x.getDate()-(dow===0?6:dow-1));return x.getTime()};
// Split [start,end) into Monday–Sunday weeks, clamped to the range (partial weeks at month edges kept).
function monthWeeks(start,end){const out=[];let s=start,wk=1;while(s<end){const d=new Date(s);const dow=d.getDay();const daysToSun=dow===0?0:7-dow;const sun=new Date(d);sun.setDate(d.getDate()+daysToSun);sun.setHours(0,0,0,0);let e=sun.getTime()+864e5;if(e>end)e=end;out.push({wk,s,e});s=e;wk++}return out}
const ys=(d=new Date())=>new Date(d.getFullYear(),0,1).getTime();
// Per-section minimise/maximise defaults (true = maximised/open). Controlled from Settings → Sections.
const SEC_META=[{id:"budget",label:"Monthly Budget",grp:"Home"},{id:"safe",label:"Safe to Spend",grp:"Home"},{id:"statsReimb",label:"Reimbursement expenses",grp:"Stats"},{id:"ldSettled",label:"Settled up",grp:"Lending diary"},{id:"lasCharges",label:"Charges breakdown",grp:"LAS Tracker"}];
// Per-section "maximised by default" overrides — anything not listed here defaults to minimised (false).
const SEC_DEFAULTS={budget:true};
const SEC_KEY="etp-section-prefs";
let _secPrefs=(()=>{try{return JSON.parse(localStorage.getItem(SEC_KEY))||{}}catch{return{}}})();
const gSec=(id,def=false)=>_secPrefs[id]!=null?!!_secPrefs[id]:def;
const sSec=(id,val)=>{_secPrefs={..._secPrefs,[id]:!!val};try{localStorage.setItem(SEC_KEY,JSON.stringify(_secPrefs))}catch{}};
const rd=ts=>{const d=new Date(ts),tt=ds(),tx=ds(new Date(ts)),df=(tt-tx)/864e5;if(df===0)return"Today";if(df===1)return"Yesterday";if(df===-1)return"Tomorrow";if(df>0&&df<7)return d.toLocaleDateString("en-US",{weekday:"long",month:"short",day:"numeric"});return d.toLocaleDateString("en-US",{month:"short",day:"numeric"})};
// === TIME OF DAY ===
// An expense's `date` is a ms timestamp, but only entries flagged `hasTime:true` carry a meaningful
// clock time. Everything older (or scanned without a printed time) stays date-only — no fake times.
const fmT=ts=>new Date(ts).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"});
const rdt=e=>rd(e.date)+(e&&e.hasTime?" · "+fmT(e.date):"");
const tmStr=ts=>{const d=new Date(ts);return String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0")};
// Same calendar day as `ts`, at "HH:MM" local time.
const tsWithTime=(ts,hm)=>{const m=String(hm||"").match(/^(\d{1,2}):(\d{2})$/);if(!m)return ts;const d=new Date(ts);d.setHours(+m[1],+m[2],0,0);return d.getTime()};
// Normalise a scanned time ("14:35", "2:35 PM", "14:35:10") to "HH:MM", or null when absent/unusable.
function SNAP_TIME(v){
  const s=String(v==null?"":v).trim();if(!s||/^(null|none|n\/?a|unknown|-)$/i.test(s))return null;
  const m=s.match(/(\d{1,2})[:.](\d{2})(?:[:.]\d{2})?\s*([ap])?\.?m?\.?/i);if(!m)return null;
  let h=+m[1];const mi=+m[2];if(mi>59)return null;
  if(m[3]){const pm=m[3].toLowerCase()==="p";if(h<1||h>12)return null;h=h%12+(pm?12:0)}else if(h>23)return null;
  return String(h).padStart(2,"0")+":"+String(mi).padStart(2,"0");
}
// Entries logged live (their date is "right now") get a real time; anything with an explicit flag keeps it.
const stampTime=e=>(!e||e.hasTime!==undefined||typeof e.date!=="number"||Math.abs(e.date-Date.now())>15000)?e:{...e,hasTime:true};
// Time-of-day bucket for the Stats insight.
const todBucket=ts=>{const h=new Date(ts).getHours();return h>=5&&h<12?"morning":h>=12&&h<17?"afternoon":h>=17&&h<21?"evening":"night"};
// AI vision/OCR (and native <input type=date>) hand back bare "YYYY-MM-DD" strings. `new Date(str)`
// parses those as UTC midnight per spec, which then shows hours off in any non-UTC timezone (e.g.
// renders as "5:30 AM" for IST). Parse the components directly so it lands on local midnight instead.
function parseAIDate(s){const m=String(s||"").match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return new Date(+m[1],+m[2]-1,+m[3]);const iso=SNAP_ISO(s);if(!iso)return new Date(NaN);const p=iso.split("-");return new Date(+p[0],+p[1]-1,+p[2])}
// Normalise a scanned date to YYYY-MM-DD, or null when the photo had no usable date.
// Day-first is assumed for slash/dot formats, matching how dates are written in Indian diaries.
const SNAP_DATE_RE=/^\d{4}-\d{2}-\d{2}$/;
function SNAP_ISO(v){
  const s=String(v==null?"":v).trim();
  if(!s||/^(null|none|n\/?a|unknown|-)$/i.test(s))return null;
  const pad=n=>String(n).padStart(2,"0");
  const ok=(y,m,d)=>{if(!(y>=1970&&y<=2100&&m>=1&&m<=12&&d>=1&&d<=31))return null;const dt=new Date(y,m-1,d);return(dt.getFullYear()===y&&dt.getMonth()===m-1&&dt.getDate()===d)?`${y}-${pad(m)}-${pad(d)}`:null};
  let m=s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if(m)return ok(+m[1],+m[2],+m[3]);
  m=s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if(m){let y=+m[3];if(y<100)y+=2000;let d=+m[1],mo=+m[2];if(d>12&&mo<=12){}else if(mo>12&&d<=12){const tmp=d;d=mo;mo=tmp}return ok(y,mo,d)}
  m=s.match(/^(\d{1,2})[-/.](\d{1,2})$/);
  if(m){const y=new Date().getFullYear();let d=+m[1],mo=+m[2];if(mo>12&&d<=12){const tmp=d;d=mo;mo=tmp}return ok(y,mo,d)}
  return null;
}
function tsToYMD(ts){const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`}
function agoStr(ts){const diff=Date.now()-ts;const m=Math.floor(diff/6e4),h=Math.floor(diff/36e5),dd=Math.floor(diff/864e5);if(m<1)return"Just now";if(m<60)return`${m}m ago`;if(h<24)return`${h}h ago`;if(dd<7)return`${dd}d ago`;return new Date(ts).toLocaleDateString("en-US",{month:"short",day:"numeric"})}
const gt=()=>{const h=new Date().getHours();if(h<5)return"Still up";if(h<12)return"Good morning";if(h<17)return"Good afternoon";if(h<21)return"Good evening";return"Good night"};
const dq=()=>{const dy=Math.floor((new Date()-new Date(new Date().getFullYear(),0,0))/864e5);return QQ[dy%QQ.length]};
const ev=s=>{if(!s)return null;const k=String(s).replace(/×/g,"*").replace(/÷/g,"/").replace(/,/g,".").trim();if(!/^[\d.+\-*/() ]+$/.test(k))return null;if(!/[+\-*/]/.test(k)){const n=parseFloat(k);return isNaN(n)?null:n}try{let pos=0;const peek=()=>k[pos];const consume=()=>k[pos++];const skipWs=()=>{while(k[pos]===" ")pos++};const parseNum=()=>{skipWs();let neg=false;if(peek()==="-"){neg=true;pos++}skipWs();let num="";while(pos<k.length&&/[\d.]/.test(k[pos]))num+=consume();const val=parseFloat(num);return isNaN(val)?null:(neg?-val:val)};const parseExpr=()=>parsePlusMinus();const parsePlusMinus=()=>{let l=parseMulDiv();if(l==null)return null;skipWs();while(peek()==="+"||(peek()==="-"&&k[pos+1]&&/[\d.(]/.test(k[pos+1]))){const op=consume();const r=parseMulDiv();if(r==null)return null;l=op==="+"?l+r:l-r;skipWs()}return l};const parseMulDiv=()=>{let l=parsePrimary();if(l==null)return null;skipWs();while(peek()==="*"||peek()==="/"){const op=consume();const r=parsePrimary();if(r==null||( op==="/"&&r===0))return null;l=op==="*"?l*r:l/r;skipWs()}return l};const parsePrimary=()=>{skipWs();if(peek()==="("){pos++;const v=parseExpr();skipWs();if(peek()!==")")return null;pos++;return v}return parseNum()};const r=parseExpr();if(r==null||!isFinite(r)||pos<k.replace(/ /g,"").length)return null;return Math.round(r*100)/100}catch{}return null};
const nrd=(d,f)=>{const x=new Date(d);switch(f){case"daily":x.setDate(x.getDate()+1);break;case"weekly":x.setDate(x.getDate()+7);break;case"biweekly":x.setDate(x.getDate()+14);break;case"monthly":x.setMonth(x.getMonth()+1);break;case"quarterly":x.setMonth(x.getMonth()+3);break;case"yearly":x.setFullYear(x.getFullYear()+1);break;default:return null}return x.getTime()};

// === PLANNER: planning tools start this month. Recurring expenses add themselves on their due date again (Skip is in the Planner) ===
// Earlier months are never touched. The month can be changed in calculators.planner.start ("YYYY-MM").
const PLAN_START_DEFAULT="2026-11";
let _recCut=Infinity;   // recurring items always add themselves on their due date
let _recSkip={};        // Planner skips (rec_<id>_<date>), kept current by the loader and persist(); read by pr()
const planMonthTs=k=>{const m=String(k||"").match(/^(\d{4})-(\d{2})$/);return m?new Date(+m[1],+m[2]-1,1).getTime():null};
const planCut=d=>planMonthTs((((d||{}).calculators||{}).planner||{}).start||PLAN_START_DEFAULT)||Infinity;
const plKey=ts=>{const x=new Date(ts);return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")};
// The expense a recurring item creates for one due date. The id is fixed per item+date, so it can never be added twice.
// A changed amount for one date only is kept in r.once = {<date>:amount}.
const recAmt=(r,ts)=>r.once&&r.once[ts]!=null?r.once[ts]:r.amount;
function recMkExpense(r,nx){return{id:`rec_${r.id}_${nx}`,type:"expense",amount:recAmt(r,nx),currency:r.currency,accountId:r.accountId,cardId:r.cardId||null,category:r.category,subcategory:r.subcategory,merchant:r.merchant||null,payee:r.payee||null,note:r.note||null,bank:r.bank||null,cardType:r.cardType||null,cardLast4:r.cardLast4||null,needWant:r.needWant||catNW(r.category),payMode:r.cardId?"card":"account",date:nx,source:"recurring",recurringId:r.id}}
const recSkips=d=>(((d||{}).calculators||{}).planner||{}).skipped||{};
// One-time catch-up when auto-adding came back: occurrences from the planner start up to Dec 2026 that were never logged are NOT back-filled.
// They are marked skipped (undoable in the Planner) so only December on gets added by itself.
const REC_AUTO_FROM=new Date(2026,11,1).getTime();
function recMigrateAuto(d){
  if(!d||!Array.isArray(d.recurring))return d;
  const P=(d.calculators||{}).planner||{};if(P.autoFrom)return d;
  const sk={...(P.skipped||{})},have=new Set((d.expenses||[]).map(e=>e.id)),lo=planCut(d);
  for(const r of d.recurring){let nx=r.nextDate,g=0;const stopEnd=r.stopped?(r.stopDate||0)+86399999:null;
    while(nx&&nx<REC_AUTO_FROM&&g<200&&(stopEnd===null||nx<=stopEnd)){const id=`rec_${r.id}_${nx}`;if(nx>=lo&&!have.has(id))sk[id]=true;nx=nrd(nx,r.frequency);g++}}
  d.calculators={...(d.calculators||{}),planner:{...P,skipped:sk,autoFrom:"2026-12"}};
  return d;
}
/* Drop repeated copies of the same recurring occurrence (same rec_ id), e.g. left by an old restore. */
function _dedupeRec(exp){if(!Array.isArray(exp))return exp;const seen=new Set();let drop=0;const out=exp.filter(e=>{if(!e||typeof e.id!=="string"||e.id.indexOf("rec_")!==0)return true;if(seen.has(e.id)){drop++;return false}seen.add(e.id);return true});return drop?out:exp}
function pr(rec,exp){const n=Date.now(),sn=new Set(exp.map(e=>e.id)),nw=[];const up=rec.map(r=>{let nx=r.nextDate,s=0;const stopEnd=r.stopped?(r.stopDate||0)+86399999:null;while(nx&&new Date(nx).setHours(0,0,0,0)<=n&&nx<_recCut&&(stopEnd===null||nx<=stopEnd)&&s<200){const id=`rec_${r.id}_${nx}`;if(!sn.has(id)&&!_recSkip[id]){nw.push(recMkExpense(r,nx));sn.add(id)}nx=nrd(nx,r.frequency);s++}return{...r,nextDate:nx}});return{newExpenses:nw,updatedRecurring:up}}

// Date and time written in a bank SMS or receipt. `date` is local midnight (or null), `time` is "HH:MM"
// (or ""). Day comes first in numeric dates. A payment already made can't be in the future, so later
// dates and "due by / valid till" dates are skipped; a date with no year means the latest such day.
const TXN_MONTHS=["january","february","march","april","may","june","july","august","september","october","november","december"];
const txnMonth=w=>{const s=String(w||"").toLowerCase();return s.length<3?-1:TXN_MONTHS.findIndex(m=>m.startsWith(s)||(s==="sept"&&m==="september"))};
const TXN_NOT_PAID=/\b(due|valid|expir\w*|before|till|until|by|next)\b[\s\w]{0,8}[:\-]?\s*$/i;
function txnWhen(text,now){
  let x=String(text||"");
  const today=new Date(now||Date.now());today.setHours(0,0,0,0);
  const found=[];
  const add=(m,d,mo,y)=>{
    const at=m.index+m[1].length,hasY=y!=null;
    let yy=hasY?+y:today.getFullYear();if(yy<100)yy+=2000;
    let dt=new Date(yy,mo,+d);
    if(mo<0||mo>11||dt.getMonth()!==mo||dt.getDate()!==+d||yy<2000)return false;
    if(!hasY&&dt>today)dt=new Date(yy-1,mo,+d);
    found.push({at,hasY,ts:dt.getTime(),skip:dt>today||TXN_NOT_PAID.test(x.slice(0,at))});
    return true;
  };
  // Each pattern blanks what it matched, so a later one (or the time) can't read it again.
  const scan=(re,fn)=>{let m;re.lastIndex=0;while((m=re.exec(x))){
    if(fn(m)){const a=m.index+m[1].length,b=m.index+m[0].length;x=x.slice(0,a)+" ".repeat(b-a)+x.slice(b)}
    re.lastIndex=m.index+m[1].length+1}};
  scan(/(^|[^\d])(20\d\d)([-\/.])(\d{1,2})\3(\d{1,2})(?!\d)/g,m=>add(m,m[5],+m[4]-1,m[2]));
  scan(/(^|[^\d.\/\-])(\d{1,2})([-\/.])(\d{1,2})\3(\d{4}|\d\d)(?!\d)/g,m=>{let d=+m[2],mo=+m[4];if(mo>12&&d<=12){const k=d;d=mo;mo=k}return add(m,d,mo-1,m[5])});
  scan(/(^|[^\d])(\d{1,2})(?:st|nd|rd|th)?[\s\-\/]*([A-Za-z]{3,9})\.?(?:[\s\-\/,']*(\d{4}|\d\d)(?![\d:]|\.\d|\s*[ap]\.?m))?(?![A-Za-z])/gi,m=>add(m,m[2],txnMonth(m[3]),m[4]));
  scan(/(^|[^A-Za-z])([A-Za-z]{3,9})\.?[\s\-]*(\d{1,2})(?:st|nd|rd|th)?(?![\d%:])(?:[\s,'\-]*(\d{4}|\d\d)(?![\d:]|\.\d|\s*[ap]\.?m))?/g,m=>add(m,m[3],txnMonth(m[2]),m[4]));
  const ok=found.filter(f=>!f.skip).sort((a,b)=>(b.hasY-a.hasY)||(a.at-b.at));
  let time="";
  const two=n=>String(n).padStart(2,"0");
  const ap=x.match(/(^|[^\d])(\d{1,2})(?:[:.](\d{2}))?(?:[:.]\d{2})?\s*([ap])\.?\s?m\b/i);
  if(ap&&+ap[2]>=1&&+ap[2]<=12&&+(ap[3]||0)<60){time=two(+ap[2]%12+(/p/i.test(ap[4])?12:0))+":"+two(+(ap[3]||0))}
  else{const re=/(^|[^\d])(\d{1,2}):(\d{2})(?!\d)/g;let m;while((m=re.exec(x))){if(+m[2]<24&&+m[3]<60){time=two(+m[2])+":"+m[3];break}re.lastIndex=m.index+m[1].length+1}}
  return{date:ok.length?ok[0].ts:null,time};
}

function sms(s) {
  if (!s || s.trim().length < 4) return null;
  const x = s.replace(/\s+/g, " ").trim();
  let a = null,
    cu = "₹";
  const ps = [
    { re: /(?:rs\.?|inr|₹)\s*([\d,]+(?:\.\d{1,2})?)/i, c: "₹" },
    { re: /\$\s*([\d,]+(?:\.\d{1,2})?)/, c: "$" },
    { re: /(?:usd)\s*([\d,]+(?:\.\d{1,2})?)/i, c: "$" },
    { re: /(?:eur|€)\s*([\d,]+(?:\.\d{1,2})?)/i, c: "€" },
    { re: /(?:gbp|£)\s*([\d,]+(?:\.\d{1,2})?)/i, c: "£" },
    { re: /([\d,]+(?:\.\d{1,2})?)\s*(rs\.?|inr|usd|eur|gbp)/i, c: null }
  ];
  for (const { re, c: cc } of ps) {
    const m = x.match(re);
    if (m) {
      a = parseFloat(m[1].replace(/,/g, ""));
      if (cc) cu = cc;
      else {
        const t = (m[2] || "").toLowerCase();
        cu =
          t.includes("rs") || t.includes("inr")
            ? "₹"
            : t.includes("eur")
              ? "€"
              : t.includes("gbp")
                ? "£"
                : "$";
      }
      break;
    }
  }
  let ct = null;
  if (/credit\s*card/i.test(x)) ct = "Credit Card";
  else if (/debit\s*card/i.test(x)) ct = "Debit Card";
  else if (/\bcard\b/i.test(x)) ct = "Card";
  for (const [r, n] of [
    [/\bvisa\b/i, "Visa"],
    [/master\s*card/i, "Mastercard"],
    [/\bamex\b|american\s*express/i, "Amex"],
    [/rupay/i, "RuPay"],
    [/discover/i, "Discover"]
  ])
    if (r.test(x)) {
      ct = ct ? `${n} ${ct}` : n;
      break;
    }
  let l4 = null;
  const mL = x.match(/(?:x{2,}|\*{2,}|ending\s+(?:in\s+)?|xx)\s*(\d{4})/i);
  if (mL) l4 = mL[1];
  const bks = [
    "HDFC",
    "ICICI",
    "SBI",
    "State Bank",
    "Axis",
    "Kotak",
    "Yes Bank",
    "IndusInd",
    "PNB",
    "BoB",
    "Bank of Baroda",
    "Canara",
    "IDFC",
    "Federal",
    "Chase",
    "Wells Fargo",
    "Bank of America",
    "Citi",
    "Citibank",
    "Capital One",
    "Amex",
    "Discover",
    "US Bank",
    "PNC",
    "Ally",
    "Synchrony",
    "TD Bank",
    "Barclays",
    "HSBC",
    "Standard Chartered",
    "Lloyds",
    "NatWest",
    "Santander",
    "Monzo",
    "Revolut",
    "Starling",
    "BMO",
    "Scotiabank",
    "RBC",
    "CIBC",
    "DBS",
    "OCBC",
    "UOB",
    "Maybank",
    "CIMB"
  ];
  let bk = null;
  for (const b of bks)
    if (new RegExp("\\b" + b.replace(/\s+/g, "\\s+") + "\\b", "i").test(x)) {
      bk = b;
      break;
    }
  const when = txnWhen(s);
  let mch = null;
  const mM = x.match(
    /\bat\s+([A-Za-z0-9][A-Za-z0-9\s&.\-'*]{1,32}?)(?=\s+on\s|\s+\.|\s+ref|\s+txn|\s+avl|\s+bal|\s+for\s|$)/i
  );
  if (mM) {
    mch = mM[1].trim().replace(/[*]/g, "").replace(/\s+/g, " ");
    if (mch.length > 28) mch = mch.slice(0, 28);
  }
  let cat = "other";
  const h = x.toLowerCase();
  if (/uber|ola|lyft|taxi|metro|fuel|petrol|gas\s|parking/.test(h)) cat = "transport";
  else if (
    /zomato|swiggy|doordash|ubereats|restaurant|cafe|coffee|starbucks|mcdonald|kfc|pizza|dominos/.test(h)
  )
    cat = "food";
  else if (/amazon|flipkart|myntra|target|walmart|costco|ikea/.test(h)) cat = "shopping";
  else if (/whole\s*foods|kroger|safeway|trader|grocery|big\s*basket|blinkit|instacart/.test(h))
    cat = "groceries";
  else if (/netflix|spotify|cinema|movie|prime|hbo|disney|hulu/.test(h)) cat = "entertainment";
  else if (/electric|water|gas\s+bill|broadband|wifi|airtel|jio|verizon|att|comcast/.test(h)) cat = "bills";
  else if (/pharmacy|hospital|clinic|medical|cvs|walgreens|apollo/.test(h)) cat = "health";
  else if (/airlines|airways|hotel|airbnb|booking|expedia|flight/.test(h)) cat = "travel_outstation";
  return {
    amount: a,
    currency: cu,
    cardType: ct,
    cardLast4: l4,
    bank: bk,
    date: when.date,
    time: when.time,
    merchant: mch,
    category: cat
  };
}
