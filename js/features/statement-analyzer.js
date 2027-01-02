// === STATEMENT PARSING HELPERS ===
const STMT_MONTHS={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,oct:9,nov:10,dec:11};
// Day/month/year in any of the layouts banks use; returns a timestamp or 0.
function stmtDate(raw){
  const s=String(raw==null?"":raw).trim().replace(/\s+/g," ");if(!s)return 0;
  const iso=SNAP_ISO(s);if(iso){const p=iso.split("-");return new Date(+p[0],+p[1]-1,+p[2]).getTime()}
  const yy=v=>{v=+v;return v<100?v+2000:v};
  let m=s.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s\-\/.,]*([A-Za-z]{3,9})\.?[\s\-\/.,]*(\d{2,4})/);
  if(m){const mo=STMT_MONTHS[m[2].slice(0,3).toLowerCase()];if(mo!=null){const d=new Date(yy(m[3]),mo,+m[1]);if(d.getMonth()===mo)return d.getTime()}}
  m=s.match(/^([A-Za-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{2,4})/);
  if(m){const mo=STMT_MONTHS[m[1].slice(0,3).toLowerCase()];if(mo!=null){const d=new Date(yy(m[3]),mo,+m[2]);if(d.getMonth()===mo)return d.getTime()}}
  const pd=new Date(s);return isNaN(pd.getTime())?0:pd.getTime();
}
// True when a printed date carries its own year: "13 Nov 2026", "13/11/26", "13 Nov 26", "Nov '26".
function stmtHasYear(txt){
  const s=String(txt||"");
  if(/\b(19|20)\d{2}\b/.test(s)||/'\d{2}\b/.test(s))return true;
  if(/\b\d{1,2}[\/.\-]\d{1,2}[\/.\-]\d{2}\b/.test(s))return true;
  return /\b\d{1,2}(?:st|nd|rd|th)?[\s\-\/.,]*[A-Za-z]{3,9}\.?[\s\-\/.,]+\d{2}\b(?!\s*[:.]\d)/.test(s);
}
// Day and month from a date printed without a year ("13 Nov", "Nov 13", "13/11"); null if none.
function stmtDayMon(txt){
  const s=String(txt||""),ok=(mo,d)=>mo!=null&&mo>=0&&mo<=11&&d>=1&&d<=31?{mo,day:d}:null;
  let m=s.match(/\b(\d{1,2})(?:st|nd|rd|th)?[\s\-\/.,]*([A-Za-z]{3,9})\b/);
  if(m){const r=ok(STMT_MONTHS[m[2].slice(0,3).toLowerCase()],+m[1]);if(r)return r}
  m=s.match(/\b([A-Za-z]{3,9})\.?\s+(\d{1,2})\b/);
  if(m){const r=ok(STMT_MONTHS[m[1].slice(0,3).toLowerCase()],+m[2]);if(r)return r}
  m=s.match(/\b(\d{1,2})[\/.\-](\d{1,2})\b/);
  if(m){let d=+m[1],mo=+m[2];if(mo>12&&d<=12){const x=d;d=mo;mo=x}return ok(mo-1,d)}
  return null;
}
// The latest date with this day and month that isn't in the future (two days' grace for time zones).
function stmtLatestYear(mo,day,now){
  now=now||Date.now();const y=new Date(now).getFullYear();
  for(const yy of[y,y-1,y-2]){const d=new Date(yy,mo,day);if(d.getMonth()===mo&&d.getTime()<=now+2*864e5)return d.getTime()}
  return new Date(y-1,mo,day).getTime();
}
// A photo row's date. UPI screenshots print "13 Nov" or "Yesterday" with no year, and the AI then
// guesses one (it read 2026 screenshots as 2023). When the printed text has no year, set it here.
function stmtRowDate(iso,printed,now){
  now=now||Date.now();const txt=String(printed==null?"":printed).trim(),ts=stmtDate(iso);
  const day0=x=>{const d=new Date(x);d.setHours(0,0,0,0);return d.getTime()};
  if(/\btoday\b/i.test(txt))return{ts:day0(now),noYear:false};
  if(/\byesterday\b/i.test(txt))return{ts:day0(now-864e5),noYear:false};
  if(!txt||stmtHasYear(txt))return{ts,noYear:false};
  const dm=stmtDayMon(txt);
  if(dm)return{ts:stmtLatestYear(dm.mo,dm.day,now),noYear:true};
  const wd=txt.match(/\b(sun|mon|tue|wed|thu|fri|sat)(day|sday|nesday|rsday|urday)?\b/i);
  if(wd){const want=["sun","mon","tue","wed","thu","fri","sat"].indexOf(wd[1].toLowerCase());let d=day0(day0(now)-864e5/2);for(let i=0;i<7&&new Date(d).getDay()!==want;i++)d=day0(d-864e5/2);return{ts:d,noYear:false}}
  return{ts,noYear:false};
}
// First balanced {...} or [...] starting at index i, aware of strings; -1 if it never closes.
function stmtBalanced(s,i){
  const open=s[i],close=open==="{"?"}":"]";let depth=0,inStr=false,esc=false;
  for(let k=i;k<s.length;k++){const ch=s[k];
    if(inStr){if(esc)esc=false;else if(ch==="\\")esc=true;else if(ch==='"')inStr=false;continue}
    if(ch==='"'){inStr=true;continue}
    if(ch===open)depth++;else if(ch===close){depth--;if(depth===0)return k}}
  return -1;
}
// Reads transactions out of whatever the AI sent back: a JSON object, a bare array, fenced or
// chatty text, or a reply that was cut off part-way (long statements). Keeps every complete row.
function stmtAIRows(txt){
  let s=String(txt||"").replace(/<think(?:ing)?>[\s\S]*?<\/think(?:ing)?>/gi,"");
  const f=s.match(/```(?:json)?\s*([\s\S]*?)(?:```|$)/i);if(f&&/[\[{]/.test(f[1]))s=f[1];
  const fix=x=>x.replace(/,\s*([}\]])/g,"$1");
  const pick=v=>{if(Array.isArray(v))return v;if(v&&typeof v==="object"){if(Array.isArray(v.transactions))return v.transactions;for(const k in v)if(Array.isArray(v[k]))return v[k]}return null};
  for(let i=0;i<s.length;i++){
    if(s[i]!=="{"&&s[i]!=="[")continue;
    const e=stmtBalanced(s,i);if(e<0)continue;
    try{const arr=pick(JSON.parse(fix(s.slice(i,e+1))));if(arr&&arr.length)return{rows:arr,truncated:false}}catch(_){}
  }
  // Truncated or malformed: salvage each complete {...} that looks like a transaction.
  const rows=[];
  for(let i=0;i<s.length;i++){
    if(s[i]!=="{")continue;const e=stmtBalanced(s,i);if(e<0)continue;
    try{const o2=JSON.parse(fix(s.slice(i,e+1)));if(o2&&typeof o2==="object"&&("amount" in o2||"a" in o2)&&("date" in o2||"merchant" in o2||"d" in o2||"m" in o2)){rows.push(o2);i=e}}catch(_){}
  }
  return{rows,truncated:rows.length>0};
}
/* Reconciliation gap reasons. For a statement line with no logged entry ("tx") or a logged entry
   with no statement line ("ex"), look for the usual causes in order — bank fee, logged on another
   card, date off by a few days, amount off by a few percent (forex/fee/tip), duplicate, or posted in
   the next cycle — and say which, with the next step. Falls back to a plain "not found" line. */
const _gapDay=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
const _gapDays=(a,b)=>Math.round(Math.abs(ds(new Date(a))-ds(new Date(b)))/864e5);
const _gapTok=m=>String(m||"").toLowerCase().replace(/[^a-z0-9 ]/g," ").trim().split(/\s+/)[0]||"";
const _gapAmt=e=>e.splitId?(e.splitTotal??e.amount):(e.amount||0);
function gapWhy(kind,it,ctx){const{expenses=[],cardId,cards=[],accounts=[],free=[],openTx=[],stmtEnd,cu="₹"}=ctx;const f=n=>fm(n,cu);
 if(kind==="tx"){const amt=it.amount;
  if(/\b(fee|fees|charges?|chg|gst|igst|cgst|sgst|interest|finance|late|annual|surcharge|mark ?up|cess|penalty|tax)\b/i.test(it.merchant||""))return{tag:"BANK FEE",col:"gd",text:"A fee, tax or interest line — these usually aren't logged by hand. Add it with + Quick so totals match."};
  const other=expenses.find(e=>e.type==="expense"&&Math.abs(_gapAmt(e)-amt)<=0.01&&_gapDays(e.date,it.date)<=3&&(e.cardId||null)!==(cardId||null));
  if(other){const card=other.cardId&&cards.find(c2=>c2.id===other.cardId),acc=!other.cardId&&other.accountId&&accounts.find(a=>a.id===other.accountId);return{tag:"WRONG CARD?",col:"co",text:"Logged on "+(card?(card.name||"another card"):acc?(acc.name||"an account"):"cash / no card")+" on "+_gapDay(other.date)+" for the same amount. If it was paid with this card, open it and change the card.",exp:other}}
  const late=free.find(e=>e.type==="expense"&&Math.abs(_gapAmt(e)-amt)<=0.01&&_gapDays(e.date,it.date)>2&&_gapDays(e.date,it.date)<=10);
  if(late)return{tag:"DATE DIFFERS",col:"gd",text:"Logged on "+_gapDay(late.date)+" ("+_gapDays(late.date,it.date)+" days off) for the same amount. Tap Match to link it.",exp:late};
  const tok=_gapTok(it.merchant);const near=free.filter(e=>e.type==="expense"&&_gapDays(e.date,it.date)<=3&&Math.abs(_gapAmt(e)-amt)>0.01&&Math.abs(_gapAmt(e)-amt)<=Math.max(amt*0.06,1));
  const close=near.find(e=>tok&&_gapTok(e.merchant)===tok)||(near.length===1?near[0]:null);
  if(close){const d=_r2(amt-_gapAmt(close)),pc=Math.round((Math.abs(d)/(_gapAmt(close)||1))*1000)/10;return{tag:"AMOUNT DIFFERS",col:"gd",text:"Logged as "+f(_gapAmt(close))+" on "+_gapDay(close.date)+" — statement is "+f(Math.abs(d))+" ("+pc+"%) "+(d>0?"more":"less")+". Forex markup, a fee or a tip? Fix the amount, then Match.",exp:close}}
  return{tag:"NOT LOGGED",col:"co",text:"No entry in the app looks like this one — probably missed. Log it with + Quick."}}
 const amt=_gapAmt(it),mt=_gapTok(it.merchant||it.payee);
 const dup=expenses.find(e=>e.id!==it.id&&e.type==="expense"&&(e.cardId||null)===(it.cardId||null)&&Math.abs(_gapAmt(e)-amt)<=0.01&&_gapDays(e.date,it.date)<=1&&_gapTok(e.merchant||e.payee)===mt);
 if(dup)return{tag:"DUPLICATE?",col:"co",text:"Same amount and merchant as the "+_gapDay(dup.date)+" entry. If you only paid once, delete one of them.",exp:dup};
 const tok=mt;const near=openTx.filter(x=>_gapDays(x.date,it.date)<=3&&Math.abs(x.amount-amt)>0.01&&Math.abs(x.amount-amt)<=Math.max(amt*0.06,1));const close=near.find(x=>tok&&_gapTok(x.merchant)===tok)||(near.length===1?near[0]:null);
 if(close)return{tag:"AMOUNT DIFFERS",col:"gd",text:"Statement shows "+f(close.amount)+" on "+_gapDay(close.date)+" ("+(close.merchant||"no merchant")+"). If that's this spend, fix the amount here."};
 const sameAmt=openTx.find(x=>Math.abs(x.amount-amt)<=0.01&&_gapDays(x.date,it.date)>2&&_gapDays(x.date,it.date)<=10);
 if(sameAmt)return{tag:"DATE DIFFERS",col:"gd",text:"Statement has the same amount on "+_gapDay(sameAmt.date)+". Fix the date or Match it from that line."};
 if(stmtEnd&&it.date>=stmtEnd-3*864e5)return{tag:"NEXT STATEMENT",col:"mt",text:"Logged in the last days of this statement, so it may post on the next one (closing around "+_gapDay(stmtEnd+30*864e5)+"). Nothing to do yet."};
 return{tag:"CHECK",col:"co",text:"Not on this statement. It may be on another card, still pending, or reversed — open it to check."}}
function StmtAnalyze({data,onClose,onAddExpenses,onViewImports,onMarkChecked,onPatchExpense,fixedCardId,embedded,onReconcile,reconDone,onTx,onSaveHist,initial}){
  const{expenses,currency,accounts}=data;
  const cards=data.cards||[];
  const rupeeMode=currency==="₹";
  const mm=useMemo(()=>buildMerchantMemory(expenses,data.merchantRules),[expenses,data.merchantRules]);
  const guessCat=(merchant)=>{const g=mm(merchant);return(g&&g.category)?g.category:"other"};
  const draftKey=fixedCardId||"standalone",D0=initial?null:(_stmtDraft[draftKey]||null);
  const[cmpCardId,sCmpCardId]=useState((initial&&initial.cardId)||(D0&&D0.cmpCardId!==undefined?D0.cmpCardId:fixedCardId)||null),[cardQ,sCardQ]=useState("");
  const[links,sLinks]=useState(()=>(initial&&initial.links)||(D0&&D0.links)||{}),[pick,sPick]=useState(null);
  const txKey=tx=>tx.date+"|"+tx.amount+"|"+(tx.merchant||"");
  const firstFix=useRef(true);
  // Only react when the tab's card changes later; on first mount keep the card that was restored or chosen.
  useEffect(()=>{if(firstFix.current){firstFix.current=false;return}if(fixedCardId)sCmpCardId(fixedCardId);sLinks({})},[fixedCardId]);
  const[man,sMan]=useState(null);
  const[quick,sQuick]=useState(null);
  const[photos,sPhotos]=useState([]);
  const[file,sFile]=useState(()=>initial?{name:(initial.name||"Saved statement")+" · from history"}:(D0?D0.file:null));
  const[parsed,sParsed]=useState(()=>initial&&initial.rows?initial.rows.map(r=>({date:r.d,amount:r.a,merchant:r.m||"Unknown",category:guessCat(r.m||"Unknown")})):(D0?D0.parsed:null));
  const[analyzing,sAnalyzing]=useState(false);
  const[result,sResult]=useState(null);
  const[err,sErr]=useState(null);
  const[period,sPeriod]=useState(D0&&D0.period!=null?D0.period:3);
  const[useCustom,sUseCustom]=useState(!!(initial&&initial.from&&initial.to)||!!(D0&&D0.useCustom));
  const[fromD,sFromD]=useState(initial&&initial.from?tsToYMD(initial.from):(D0?D0.fromD:""));
  const[toD,sToD]=useState(initial&&initial.to?tsToYMD(initial.to):(D0?D0.toD:""));
  const win=useMemo(()=>{
    if(useCustom&&fromD&&toD){const s=new Date(fromD+"T00:00:00").getTime(),e=new Date(toD+"T23:59:59").getTime();if(!isNaN(s)&&!isNaN(e)&&s<=e)return{startTs:s,endTs:e,label:fromD+" → "+toD};}
    const st=new Date();st.setMonth(st.getMonth()-period);st.setHours(0,0,0,0);
    return{startTs:st.getTime(),endTs:Infinity,label:period===1?"the last month":"the last "+period+" months"};
  },[useCustom,fromD,toD,period]);
  const[filter,sFilter]=useState(D0&&D0.filter||"unlogged");
  const[sortDir,sSortDir]=useState(D0&&D0.sortDir||"desc");
  const[mode,sMode]=useState(D0&&D0.mode||"photo");
  const[csvText,sCsvText]=useState(D0&&D0.csvText||"");
  const[photoPrompt,sPhotoPrompt]=useState("");const[hintOpen,sHintOpen]=useState(false);
  const[note,sNote]=useState(null);
  const fileRef=useRef(null);const photoRef=useRef(null);const camRef=useRef(null);
  // --- Photo verification -------------------------------------------------
  // OCR and vision models both misread rupee amounts (see stmtFindAmountToken): the ₹ can be read
  // as a stray leading "3", or dropped along with the amount's own first digit. Neither is
  // detectable from the text alone, so every parsed transaction remembers which uploaded photo it
  // came from and the user can open that photo side-by-side with the row to confirm or correct it.
  const[srcPhotos,sSrcPhotos]=useState([]);        // [{id,preview,label}] — source images for `parsed`
  const[verify,sVerify]=useState(null);            // {tx, match, draft:{merchant,amount,date}}
  const csvSrcRef=useRef({});                      // srcKey -> {photoId,alt,amtFix,rawLine} for the OCR→CSV path
  const srcKey=(ts,amount)=>new Date(ts).toLocaleDateString("en-CA")+"|"+Number(amount).toFixed(2);
  const photoFor=(tx)=>{
    if(!tx||!srcPhotos.length)return null;
    const byId=tx.photoId&&srcPhotos.find(p=>p.id===tx.photoId);
    if(byId)return byId;
    // A row can lose its photoId if its line was edited in the CSV box. With a single-photo
    // scan there's only one thing it could have come from — but only if this parse really did
    // come off that photo, not from a CSV pasted in afterwards.
    const fromPhotos=(parsed||[]).some(x=>x.photoId);
    return(srcPhotos.length===1&&fromPhotos)?srcPhotos[0]:null;
  };
  const rowsToTxns=(rows)=>{
    if(!rows||rows.length<2)return{err:"No data found."};
    const low=r=>(r||[]).map(h=>String(h==null?"":h).toLowerCase().trim());
    // Header words. Short ones (dr, cr) must be a whole word so "description" doesn't count as one.
    const has=(h,n)=>n.length<=3?new RegExp("(^|[^a-z])"+n+"([^a-z]|$)").test(h):h.includes(n);
    const A_N=["amount","amt","debit","withdrawal","charge","credit","dr","cr"],D_N=["transaction date","txn date","value date","posting date","post date","trans date","date"],M_N=["merchant","description","narration","particulars","details","remarks","transaction details","desc","name","transaction"];
    const find=(hs,names,skipDate)=>{for(const n of names){const i=hs.findIndex(h=>has(h,n)&&!(skipDate&&h.includes("date")));if(i>=0)return i}return -1};
    // Bank files often start with account details and end with totals or disclaimers, so look for the
    // real header row instead of assuming it is the first line.
    let hRow=-1,hs=null;
    for(let i=0;i<Math.min(rows.length,60);i++){const h=low(rows[i]);if(find(h,A_N)>=0&&find(h,D_N)>=0){hRow=i;hs=h;break}}
    if(hRow<0){const first=low(rows.find(r=>r&&r.some(x=>x))||[]).filter(Boolean);return{err:"Could not find a header row with Date and Amount columns"+(first.length?" (first line: "+first.slice(0,6).join(" | ")+")":"")+". Add a header line like: Date,Description,Amount"}}
    const dI=find(hs,D_N),aI=find(hs,A_N),mI=find(hs,M_N,true);
    const tI=hs.findIndex(h=>/^(dr\/cr|cr\/dr|type|txn type|transaction type|dr or cr|debit\/credit)$/.test(h));
    const crI=hs.findIndex((h,i)=>i!==aI&&/^credit(s| amount)?$/.test(h)),hasSplit=hs.some(h=>/^(debit|withdrawal)/.test(h))&&crI>=0;
    const txns=[];let lost=0,credits=0,lostEx="";
    for(let i=hRow+1;i<rows.length;i++){
      const row=rows[i];if(!row||row.every(x=>!x))continue;
      const cell=String(row[aI]==null?"":row[aI]);
      const ts=stmtDate(row[dI]);
      const isCr=(tI>=0&&/^(cr|credit)/i.test(String(row[tI]||"").trim()))||/(\bcr\b|\bcredit\b)\.?\s*$/i.test(cell.trim());
      const amt=parseFloat(cell.replace(/[^0-9.]/g,""));
      const goodAmt=amt&&!isNaN(amt)&&amt>0;
      if(!ts||!goodAmt){
        // A line with a date but no amount in the spend column is usually a credit/payment row; one with an amount but no readable date is a real loss.
        if(goodAmt&&!ts&&!/\b(total|balance|page \d|end of statement|opening|closing|summary|amount due|minimum|statement date|credit limit|available)\b/i.test(row.join(" "))){lost++;if(!lostEx)lostEx=String(row[dI]||"").slice(0,24)||"(blank date)"}
        else if(ts&&hasSplit&&parseFloat(String(row[crI]||"").replace(/[^0-9.]/g,""))>0)credits++;
        continue;
      }
      if(isCr){credits++;continue}
      const merchant=mI>=0?String(row[mI]||"").replace(/\s*\[[^\]]*\]\s*$/,"").trim().slice(0,60):"";
      // Rows that came from the photo→OCR→CSV path carry their photo + ambiguity flags across,
      // matched on date+amount (the description is editable in the CSV box, the numbers aren't).
      const src=csvSrcRef.current[srcKey(ts,amt)]||null;
      txns.push({date:ts,amount:amt,merchant:merchant||"Unknown",category:guessCat(merchant||"Unknown"),...(src?{photoId:src.photoId,alt:src.alt,amtFix:src.amtFix,rawLine:src.rawLine}:{})});
    }
    if(!txns.length)return{err:"No valid transactions found under the header (row "+(hRow+1)+"). Check that the Date and Amount columns have data."+(lost?" "+lost+" row(s) had an amount but a date I couldn't read, e.g. \""+lostEx+"\".":"")};
    txns.sort((a,b)=>b.date-a.date);
    const bits=[];if(hRow>0)bits.push("Skipped "+hRow+" line"+(hRow===1?"":"s")+" above the header");if(credits)bits.push(credits+" credit/payment row"+(credits===1?"":"s")+" left out");if(lost)bits.push(lost+" row"+(lost===1?"":"s")+" skipped — unreadable date (e.g. \""+lostEx+"\")");
    return{txns,info:bits.join(" · ")};
  };
  const parseFile=async(f)=>{
    sErr(null);sResult(null);sSrcPhotos([]);csvSrcRef.current={};
    try{
      const X=window.XLSX||XLSX;const isText=/\.(csv|txt|tsv)$/i.test(f.name||"")||/^text\//.test(f.type||"");
      // Plain-text files are read exactly as written, otherwise 07/10/2026 or 8-Oct-26 get re-read as US dates.
      const wb=isText?X.read(await f.text(),{type:"string",raw:true}):X.read(await f.arrayBuffer());const ws=wb.Sheets[wb.SheetNames[0]];
      const rows=X.utils.sheet_to_json(ws,{header:1,raw:false,defval:""});
      const{txns,err,info}=rowsToTxns(rows);if(err){sErr(err);return}
      autoFit.current=true;sParsed(txns);sFile(f);sNote(info||null);
    }catch(e2){sErr("Parse error: "+e2.message)}
  };
  const parsePaste=()=>{
    sErr(null);sResult(null);
    try{
      const txt=csvText.trim();if(!txt){sErr("Paste some CSV text first.");return}
      const X=window.XLSX||XLSX;const wb=X.read(txt,{type:"string",raw:true});const ws=wb.Sheets[wb.SheetNames[0]];
      const rows=X.utils.sheet_to_json(ws,{header:1,raw:false,defval:""});
      const{txns,err,info}=rowsToTxns(rows);if(err){sErr(err);return}
      autoFit.current=true;sParsed(txns);sFile({name:`Pasted CSV · ${txns.length} rows`});sNote(info||null);
    }catch(e2){sErr("Parse error: "+e2.message)}
  };
  // --- Photo reading ----------------------------------------------------------
  // Each photo starts reading the moment it is picked, up to three at once, and its rows join the
  // list as soon as it finishes. Smaller images and a short reply format keep each read quick.
  const runRef=useRef({active:0,queue:[],gen:0,gone:new Set()});
  const autoFit=useRef(false);
  const setPh=(id,patch)=>sPhotos(p=>p.map(x=>x.id===id?{...x,...patch}:x));
  const photoBusy=photos.some(p=>p.st==="queued"||p.st==="reading");
  // Read on the phone. ph.ai = the user tapped "Read with AI" for this photo.
  const readPhoto=async(ph)=>{
    if(!ph.ai){
      const L=await prLines(ph.file),year=new Date().getFullYear(),rows=[];
      for(const it of prStmt(L.lines,null,currency)){if(!(it.amount>0))continue;
        const iso=`${it.year||year}-${String(it.month).padStart(2,"0")}-${String(it.day).padStart(2,"0")}`,{ts,noYear}=stmtRowDate(iso,it.year?iso:`${it.day} ${["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][it.month-1]}`,Date.now());if(!ts)continue;
        const merchant=String(it.name||"Unknown").slice(0,60);
        rows.push({date:ts,amount:it.amount,merchant,category:guessCat(merchant),photoId:ph.id,rawLine:it.rawLine||null,alt:it.alt||null,amtFix:it.amtFix||null,...(noYear?{noYear:true}:{})})}
      if(!rows.length){const e=new Error("No transactions found on your phone.");e.off=true;throw e}
      return{rows,cut:false}}
    const now=Date.now(),today=new Date(now).toLocaleDateString("en-CA");
    const sys="You extract transactions from a bank or credit card statement image, or a payments-app screenshot. Be thorough and accurate.";
    const ask=(photoPrompt.trim()?photoPrompt.trim()+"\n\n":"")+`Today is ${today}. Extract ALL spending transactions visible. Respond with ONLY one JSON object — no markdown, no explanation — in this exact shape: {"t":[{"d":"YYYY-MM-DD","p":"the date exactly as printed","a":N,"m":"merchant","x":"the amount exactly as printed, with any currency symbol"}]}.\nDates: copy the printed date into p as-is (e.g. "13 Nov", "Yesterday"). If it shows no year, give d the latest such date on or before today.\nIf the image is blurry or shows no transactions, return {"t":[]} — never prose alone.\nAmount rules — the most common source of error:\n• A ₹ flush against the number is NOT a 3.\n• Never drop the amount's own leading digit. ₹350.00 is 350.00, not 50.00.\n• Copy every digit exactly; do not round or infer.\n• a is a positive plain number: no symbol, commas or spaces.`;
    const u=[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:ph.preview.split(",")[1]}},{type:"text",text:ask}];
    const r=await cAPI({max_tokens:4096,system:sys,messages:[{role:"user",content:u}]});
    const txt=r.content?.map(x=>x.text||"").join("")||"";
    const got=stmtAIRows(txt);
    if(!got.rows.length&&!/"t"\s*:\s*\[\s*\]/.test(txt)){const hint=txt.trim().slice(0,150);throw new Error(hint?`Couldn't find transactions in the AI's reply: "${hint}${txt.trim().length>150?"…":""}"`:"The AI returned an empty reply.")}
    const rows=[];
    for(const it of got.rows){
      const amt=parseFloat(String(it.a??it.amount).replace(/[^0-9.]/g,""));if(!amt||isNaN(amt)||amt<=0)continue;
      const{ts,noYear}=stmtRowDate(it.d??it.date,it.p??it.dateText,now);if(!ts)continue;
      // ₹-as-3: with no currency symbol in the printed text and a leading 3, keep the other reading.
      const raw=String(it.x??it.amountText??"");let alt=null,amtFix=null;
      if(rupeeMode&&!/[₹$€£]|rs\.?|inr/i.test(raw)&&/^-?3\d/.test(String(amt))){const s2=parseFloat(String(amt).replace(/^3/,""));if(!isNaN(s2)&&s2>0){alt=s2;amtFix="maybe3"}}
      const merchant=String(it.m??it.merchant??"Unknown").slice(0,60)||"Unknown";
      rows.push({date:ts,amount:amt,merchant,category:guessCat(merchant),photoId:ph.id,rawLine:raw||null,alt,amtFix,...(noYear?{noYear:true}:{})});
    }
    return{rows,cut:got.truncated||r.stop_reason==="max_tokens"};
  };
  // Overlapping screenshots repeat rows: drop one that another photo already gave (same day, amount, name).
  const rowSig=x=>tsToYMD(x.date)+"|"+Number(x.amount).toFixed(2)+"|"+String(x.merchant||"").toLowerCase().replace(/[^a-z0-9]/g,"").slice(0,12);
  const addRows=(rows,ph)=>sParsed(prev=>{
    const cur=prev||[],seen=new Map(cur.map(x=>[rowSig(x),x.photoId]));let dup=0;
    const fresh=rows.filter(x=>{const o2=seen.get(rowSig(x));if(o2&&o2!==ph.id){dup++;return false}return true});
    if(dup)setPh(ph.id,{dup});
    return[...cur,...fresh].sort((a,b)=>b.date-a.date);
  });
  const pump=()=>{
    const R=runRef.current;
    while(R.active<3&&R.queue.length){
      const ph=R.queue.shift();if(R.gone.has(ph.id))continue;
      R.active++;const gen=R.gen,t0=Date.now();setPh(ph.id,{st:"reading"});
      readPhoto(ph).then(({rows,cut})=>{if(gen!==R.gen||R.gone.has(ph.id))return;setPh(ph.id,{st:"done",n:rows.length,ms:Date.now()-t0,cut});addRows(rows,ph)})
        .catch(e2=>{if(gen!==R.gen||R.gone.has(ph.id))return;setPh(ph.id,{st:"err",err:describeErr?describeErr(e2):(e2&&e2.message)||"Could not read this photo"})})
        .finally(()=>{if(gen!==R.gen)return;R.active--;pump()});
    }
  };
  const pickPhotos=async(files)=>{
    const arr=Array.from(files||[]).filter(Boolean);if(!arr.length)return;sErr(null);
    const tooBig=arr.find(f=>f.size>2.5e7);if(tooBig){sErr(`"${tooBig.name||"One photo"}" is too large to read.`);return}
    // First photo of a new check: start a fresh list and fit the compare dates to the statement.
    if(!photos.length){sParsed([]);sResult(null);sSrcPhotos([]);csvSrcRef.current={};autoFit.current=true}
    const n0=photos.length;
    const loaded=await Promise.all(arr.map(async(f,i)=>{try{const{b64}=await normalizePhotoForAI(f,1600,0.82);return{id:uid(),file:f,preview:b64,st:"queued",label:`Photo #${n0+i+1}`}}catch(e2){sErr(`Could not open "${f.name||"one photo"}" — ${describeErr(e2)||"try a different photo"}.`);return null}}));
    const ok=loaded.filter(Boolean);if(!ok.length)return;
    sPhotos(p=>[...p,...ok]);sSrcPhotos(p=>[...p,...ok.map(x=>({id:x.id,preview:x.preview,label:x.label}))]);
    runRef.current.queue.push(...ok);pump();
  };
  const retryPhoto=(ph)=>{setPh(ph.id,{st:"queued",err:null});runRef.current.queue.push(ph);pump()};
  const aiPhotos=()=>{const L=photos.filter(p=>!p.ai&&(p.st==="done"||p.st==="err"));for(const p of L){const q={...p,ai:true};setPh(p.id,{ai:true,st:"queued",err:null,n:0,dup:0});
    runRef.current.queue.push(q)}sParsed(prev=>(prev||[]).filter(x=>!L.some(p=>p.id===x.photoId)));pump()};
  const removePhoto=(id)=>{runRef.current.gone.add(id);sPhotos(p=>p.filter(x=>x.id!==id));sSrcPhotos(p=>p.filter(x=>x.id!==id));sParsed(prev=>prev?prev.filter(x=>x.photoId!==id):prev)};
  const resetPhotos=()=>{const R=runRef.current;R.gen++;R.active=0;R.queue=[];R.gone=new Set();sPhotos([])};
  // Name the check once every photo is read, for history ("2 photos · 7 txns").
  useEffect(()=>{if(photos.length&&!photoBusy&&parsed&&parsed.some(x=>x.photoId))sFile({name:`${photos.length} photo${photos.length===1?"":"s"} · ${parsed.length} txns`})},[photoBusy,photos.length,parsed&&parsed.length]);
  // A new statement is compared over its own dates, not a rolling period from today.
  useEffect(()=>{if(!autoFit.current||!parsed||!parsed.length)return;let mn=Infinity,mx=-Infinity;for(const x of parsed){if(x.date<mn)mn=x.date;if(x.date>mx)mx=x.date}sFromD(tsToYMD(mn));sToD(tsToYMD(mx));sUseCustom(true)},[parsed]);
  // Rows whose printed date had no year: move them all by whole years in one go.
  const noYearRows=useMemo(()=>(parsed||[]).filter(x=>x.noYear),[parsed]);
  const[yearSht,sYearSht]=useState(false);
  const shiftYears=(dy)=>{if(!dy)return;autoFit.current=true;sParsed(prev=>(prev||[]).map(x=>{if(!x.noYear)return x;const d=new Date(x.date);d.setFullYear(d.getFullYear()+dy);return{...x,date:d.getTime()}}))};
  const[csvPhotos,sCsvPhotos]=useState([]);
  const[csvPhotoProgress,sCsvPhotoProgress]=useState(null);
  const[csvPhotoBusy,sCsvPhotoBusy]=useState(false);
  const[csvPhotoErr,sCsvPhotoErr]=useState(null);
  const[csvYear,sCsvYear]=useState(String(new Date().getFullYear()));
  const[csvPhotoOpen,sCsvPhotoOpen]=useState(false);
  const pickCsvPhotos=async(files)=>{const arr=Array.from(files||[]).filter(Boolean);if(!arr.length)return;sCsvPhotoErr(null);const tooBig=arr.find(f=>f.size>4.5e6);if(tooBig){sCsvPhotoErr(`Each image must be under 4.5MB — "${tooBig.name||"one photo"}" is too large.`);return}const loaded=[];for(const f of arr){try{const b64=await new Promise(r=>{const rd=new FileReader();rd.onload=()=>r(rd.result);rd.readAsDataURL(f)});loaded.push({id:uid(),file:f,preview:b64})}catch(e2){}}sCsvPhotos(p=>[...p,...loaded])};
  const removeCsvPhoto=(id)=>sCsvPhotos(p=>p.filter(x=>x.id!==id));
  const csvPhotoRef=useRef(null);
  const extractPhotosToCsv=async()=>{
    if(!csvPhotos.length){sCsvPhotoErr("Pick at least one statement photo first.");return}sCsvPhotoErr(null);sNote(null);
    const fallbackYear=parseInt(csvYear,10)||new Date().getFullYear();
    sCsvPhotoBusy(true);sCsvPhotoProgress({done:0,total:csvPhotos.length,pct:0,stage:"loading"});
    let Tesseract;
    try{Tesseract=await ensureTesseract()}catch(e2){console.error("ensureTesseract failed:",e2);sCsvPhotoErr(describeErr(e2)||"Could not load the OCR engine.");sCsvPhotoBusy(false);sCsvPhotoProgress(null);return}
    let worker=null,curIdx=0;
    try{
      worker=await Tesseract.createWorker("eng",1,{logger:msg=>{if(msg.status==="recognizing text")sCsvPhotoProgress({done:curIdx,total:csvPhotos.length,pct:Math.round((msg.progress||0)*100),stage:"reading"})}});
      await worker.setParameters({tessedit_pageseg_mode:"4"});
    }catch(e2){console.error("Tesseract createWorker/setParameters failed:",e2);sCsvPhotoErr("Could not start the OCR engine: "+describeErr(e2));try{await worker?.terminate()}catch(_){}sCsvPhotoBusy(false);sCsvPhotoProgress(null);return}
    const all=[];let firstErr=null;
    for(let i=0;i<csvPhotos.length;i++){
      curIdx=i;
      const ph=csvPhotos[i];
      try{
        sCsvPhotoProgress({done:i,total:csvPhotos.length,pct:0,stage:"reading"});
        const canvas=await preprocessImageForOCR(ph.file);
        const{data}=await worker.recognize(canvas);
        const rows=stmtParseOCRText(data&&data.text,fallbackYear,currency);
        for(const it of rows){
          if(!(it.amount>0))continue;
          const day=Math.min(Math.max(it.day||1,1),31);
          const month=Math.min(Math.max(it.month||1,1),12);
          const year=it.year||fallbackYear;
          const pd=new Date(year,month-1,day);const ts=isNaN(pd.getTime())?Date.now():pd.getTime();
          all.push({date:ts,amount:it.amount,merchant:String(it.name||"Unknown").slice(0,60)||"Unknown",photoId:ph.id,alt:it.alt!=null?it.alt:null,amtFix:it.amtFix||null,rawLine:it.rawLine||null});
        }
      }catch(e2){console.error(`Photo ${i+1} OCR failed:`,e2);if(!firstErr)firstErr=`Photo ${i+1}: ${describeErr(e2)}`}
      sCsvPhotoProgress({done:i+1,total:csvPhotos.length,pct:100,stage:"reading"});
    }
    try{await worker.terminate()}catch(e2){}
    if(!all.length){sCsvPhotoErr(firstErr||"Couldn't find any date+amount rows in the photo(s) — try a clearer or closer photo, or fall back to Paste CSV by hand.");sCsvPhotoBusy(false);sCsvPhotoProgress(null);return}
    const seen=new Set();const marked=[];let dupCount=0;
    for(const tx of all){const key=Math.round(tx.date/864e5)+"|"+tx.amount.toFixed(2)+"|"+String(tx.merchant||"").trim().toLowerCase();const isDup=seen.has(key);if(isDup)dupCount++;else seen.add(key);marked.push({...tx,dup:isDup})}
    marked.sort((a,b)=>a.date-b.date);
    const csvLines=["Date,Description,Amount",...marked.map(tx=>{const desc=String(tx.merchant||"Unknown")+(tx.dup?" [Possible duplicate]":"");return `${new Date(tx.date).toLocaleDateString("en-CA")},${desc.replace(/,/g,";")},${tx.amount.toFixed(2)}`})];
    sCsvText(csvLines.join("\n"));
    // Remember which photo each row was read off, plus the alternate ₹-misread amount, so the
    // rows survive the round-trip through the editable CSV box and stay verifiable against the photo.
    const srcMap={};for(const tx of marked)srcMap[srcKey(tx.date,tx.amount)]={photoId:tx.photoId,alt:tx.alt,amtFix:tx.amtFix,rawLine:tx.rawLine};
    csvSrcRef.current=srcMap;
    sSrcPhotos(csvPhotos.map((p,pi)=>({id:p.id,preview:p.preview,label:`Photo #${pi+1}`})));
    const flagged=marked.filter(tx=>tx.amtFix).length;
    const notes=[];if(dupCount>0)notes.push(`Flagged ${dupCount} likely-duplicate row${dupCount===1?"":"s"} (same date, amount & merchant appeared on more than one photo) — look for "[POSSIBLE DUPLICATE]" below and delete any rows you don't want before tapping Parse CSV text.`);
    if(flagged>0)notes.push(`${flagged} amount${flagged===1?"":"s"} could be misread — the ₹ symbol and a leading "3" look identical to OCR. After parsing, tap "Photo" on any flagged row to check it against the original.`);
    if(firstErr)notes.push(firstErr+" — other photos were still processed.");
    sNote(notes.length?notes.join(" "):`Read ${marked.length} transaction${marked.length===1?"":"s"} from ${csvPhotos.length} photo${csvPhotos.length===1?"":"s"}. Review below, then tap Parse CSV text.`);
    sCsvPhotoBusy(false);sCsvPhotoProgress(null);
  };
  const csvPhotoStatusText=()=>{if(!csvPhotoProgress)return"Reading the statement…";if(csvPhotoProgress.stage==="loading")return"Loading OCR engine…";return`Reading photo ${Math.min(csvPhotoProgress.done+1,csvPhotoProgress.total)}/${csvPhotoProgress.total} · ${csvPhotoProgress.pct||0}%…`};
  // Local deterministic reconciliation: match statement txns to app expenses by amount + date
  const recon=useMemo(()=>{
    if(!parsed)return[];
    const{startTs,endTs}=win;
    const txns=parsed.filter(x=>x.date>=startTs&&x.date<=endTs);
    const pool=expenses.filter(e=>(e.type==="expense"||e.type==="card-payment")&&e.date>=startTs-7*864e5&&(endTs===Infinity||e.date<=endTs+7*864e5)&&(!cmpCardId||e.cardId===cmpCardId)).map(e=>({e,used:false}));
    const forced=new Map();
    // Manual links first, so the automatic pass can't hand their expense to another row.
    txns.forEach(tx=>{const id=links[txKey(tx)];if(id&&id!=="none"){const hit=pool.find(p=>p.e.id===id)||{e:expenses.find(x=>x.id===id),used:false};if(hit.e&&!hit.used){hit.used=true;forced.set(tx,hit.e)}}});
    const out=txns.map(tx=>{
      if(forced.has(tx))return{tx,match:forced.get(tx),manual:true};
      let match=null;
      if(links[txKey(tx)]==="none")return{tx,match:null};
      for(const p of pool){
        if(p.used)continue;
        const cmpAmt=p.e.splitId?(p.e.splitTotal??p.e.amount):p.e.amount;
        const amtOk=Math.abs(cmpAmt-tx.amount)<=0.01;
        const dayDiff=Math.abs(ds(new Date(p.e.date))-ds(new Date(tx.date)))/864e5;
        if(amtOk&&dayDiff<=2){
          match=p.e;
          if(p.e.splitId)for(const p2 of pool){if(p2.e.splitId===p.e.splitId)p2.used=true}
          else p.used=true;
          break;
        }
      }
      return{tx,match};
    });
    // Logged on this card inside the statement's own dates, but not on the statement.
    const lo=Math.min(...txns.map(x=>x.date)),hi=Math.max(...txns.map(x=>x.date))+864e5-1;
    out.extras=cmpCardId&&txns.length?pool.filter(p=>!p.used&&p.e.type==="expense"&&p.e.date>=lo-864e5&&p.e.date<=hi).map(p=>p.e):[];
    out.free=pool.filter(p=>!p.used).map(p=>p.e);
    return out;
  },[parsed,expenses,win,cmpCardId,links]);
  const logged=recon.filter(r=>r.match);
  const gapCtx=useMemo(()=>{const txs=recon.map(r=>r.tx);return{expenses,cardId:cmpCardId,cards,accounts,free:recon.free||[],openTx:recon.filter(r=>!r.match).map(r=>r.tx),stmtEnd:txs.length?Math.max(...txs.map(x=>x.date)):null,cu:currency}},[recon,expenses,cmpCardId,cards,accounts,currency]);
  const gapLine=(g)=>g&&o("div",{style:{marginTop:6,fontSize:12,lineHeight:1.4,color:c.td},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c[g.col]||c.co,marginRight:6},children:g.tag}),g.text,g.exp&&onTx&&t("button",{onClick:ev=>{ev.stopPropagation();onTx(g.exp)},className:"act95",style:{marginLeft:6,padding:"1px 8px",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,color:c.td},children:"Open entry"})]});
  // Every statement you check is remembered on its card, so it can be reopened later without
  // uploading or re-matching it. The same statement (same rows) always updates the same entry.
  const histSig=useMemo(()=>{if(!parsed||!parsed.length)return null;let h=5381;const str=parsed.map(x=>x.date+":"+x.amount).sort().join("|");for(let i=0;i<str.length;i++)h=((h<<5)+h+str.charCodeAt(i))|0;return"sh_"+(h>>>0).toString(36)+"_"+parsed.length},[parsed]);
  useEffect(()=>{_stmtDraft[draftKey]={parsed,file,links,cmpCardId,mode,csvText,useCustom,fromD,toD,period,filter,sortDir}},[parsed,file,links,cmpCardId,mode,csvText,useCustom,fromD,toD,period,filter,sortDir]);
  const saveHistRef=useRef(null);saveHistRef.current=onSaveHist;
  useEffect(()=>{
    // Wait until every photo is read, so one check makes one history entry.
    if(photoBusy||!saveHistRef.current||!cmpCardId||!histSig||!parsed||!parsed.length||!recon.length)return;
    const tmr=setTimeout(()=>{
      const aOf=e=>e.splitId?(e.splitTotal??e.amount):(e.amount||0),stmtTot=recon.reduce((a,r)=>a+r.tx.amount,0),extras=recon.extras||[];
      const appTot=logged.reduce((a,r)=>a+aOf(r.match),0)+extras.reduce((a,e)=>a+(e.amount||0),0);
      const ds2=parsed.map(x=>x.date);
      saveHistRef.current&&saveHistRef.current({id:histSig,cardId:cmpCardId,at:Date.now(),name:(file&&file.name)||"Statement",from:Math.min(...ds2),to:Math.max(...ds2),rows:parsed.slice(0,400).map(x=>({d:x.date,a:x.amount,m:String(x.merchant||"").slice(0,40)})),links,stmtTotal:Math.round(stmtTot*100)/100,appTotal:Math.round(appTot*100)/100,verified:logged.length,missing:recon.length-logged.length,extra:extras.length});
    },700);
    return()=>clearTimeout(tmr);
  },[histSig,recon,links,cmpCardId,photoBusy]);
  const unlogged=recon.filter(r=>!r.match);
  // A recon match against an already-logged expense is proof it's in the statement, so tick it
  // the same as a freshly-logged row -- automatic, no extra confirm tap. The write only fires for
  // ids not already ticked, so re-running the same compare (or comparing again later) is a no-op:
  // once true, stmtChecked never flips back on its own, matching how "once verified, always
  // verified" is supposed to work even across repeat comparisons.
  useEffect(()=>{
    if(!onMarkChecked)return;
    const ids=logged.filter(r=>r.match&&!r.match.stmtChecked).map(r=>r.match.id);
    if(ids.length)onMarkChecked(ids);
  },[logged,onMarkChecked]);
  // The compare window is a rolling period counted back from today, but a statement covers a past
  // billing cycle — so rows can sit entirely outside it. That used to hide the whole comparison
  // with no explanation; keep the statement's own span so the UI can say so and offer a fix.
  const stmtSpan=useMemo(()=>{
    if(!parsed||!parsed.length)return null;
    let mn=Infinity,mx=-Infinity;
    for(const x of parsed){const d=Number(x.date);if(!isFinite(d))continue;if(d<mn)mn=d;if(d>mx)mx=d}
    return isFinite(mn)&&isFinite(mx)?{mn,mx}:null;
  },[parsed]);
  const dropped=(parsed?parsed.length:0)-recon.length;
  const spanLabel=stmtSpan?(()=>{const f=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"});return f(stmtSpan.mn)===f(stmtSpan.mx)?f(stmtSpan.mn):f(stmtSpan.mn)+" → "+f(stmtSpan.mx)})():null;
  const spanToCustom=()=>{if(!stmtSpan)return;sFromD(tsToYMD(stmtSpan.mn));sToD(tsToYMD(stmtSpan.mx));sUseCustom(true)};
  // stmtChecked marks an expense as matched against a bank/card statement -- distinct from
  // stmtVerified (a human hand-checked the OCR-read amount against the photo). Logging a row
  // straight out of the statement counts as a match by construction, so it's ticked immediately.
  const mkExp=(tx)=>{const cid=tx.cardId!==undefined?tx.cardId:(cmpCardId||null);return{type:"expense",amount:tx.amount,currency,accountId:cid?null:(tx.accountId||(accounts&&accounts[0]&&accounts[0].id)||null),cardId:cid||null,category:tx.category||guessCat(tx.merchant),...(tx.subcategory?{subcategory:tx.subcategory}:{}),merchant:tx.merchant||null,note:"From statement",date:tx.date,source:"statement",stmtChecked:true,...(tx.lend?{lend:tx.lend}:{}),...(tx.verified?{stmtVerified:true}:{})}};
  const logOne=(tx)=>onAddExpenses&&onAddExpenses([mkExp(tx)]);
  // Replace one row in the parsed list in place — recon recomputes off `parsed`, so a corrected
  // amount immediately re-runs the logged/not-logged match.
  const patchTx=(orig,patch)=>{const next={...orig,...patch};sParsed(prev=>(prev||[]).map(x=>x===orig?next:x));return next};
  const flagged=useMemo(()=>(parsed||[]).filter(tx=>tx.amtFix&&!tx.verified),[parsed]);
  // Swap every unverified flagged row to its alternate reading in one go — for when the photo shows
  // the parser guessed the wrong way on all of them (a whole statement's ₹ read as 3, or vice versa).
  const swapAllFlagged=()=>sParsed(prev=>(prev||[]).map(tx=>(tx.amtFix&&!tx.verified&&tx.alt!=null)?{...tx,amount:tx.alt,alt:tx.amount}:tx));
  const openVerify=(r)=>sVerify({tx:r.tx,match:r.match||null,merchant:r.tx.merchant||"",amount:String(r.tx.amount),date:tsToYMD(r.tx.date),zoom:1});
  // Write the checked values back onto the parsed row and mark it confirmed, so the warning badge
  // clears and "Use the other reading for all" stops touching it.
  const saveVerify=(alsoLog)=>{
    if(!verify)return;
    const amt=parseFloat(verify.amount);if(!amt||amt<=0)return;
    const d=verify.date?parseAIDate(verify.date):null;
    const next=patchTx(verify.tx,{amount:amt,merchant:(verify.merchant||"").trim()||"Unknown",date:(d&&!isNaN(d.getTime()))?d.getTime():verify.tx.date,verified:true,amtFix:null});
    sVerify(null);
    if(alsoLog)logOne(next);
  };
  const openManual=(tx)=>sMan({merchant:tx.merchant||"",amount:String(tx.amount),date:tsToYMD(tx.date),category:tx.category||guessCat(tx.merchant),via:cmpCardId?"card":"account",accountId:(accounts&&accounts[0]&&accounts[0].id)||null,cardId:cmpCardId||(cards[0]&&cards[0].id)||null,note:"From statement"});
  const saveManual=()=>{const amt=parseFloat(man.amount);if(!amt||amt<=0||!lendOk(man.lend,amt))return;const viaCard=man.via==="card";onAddExpenses&&onAddExpenses([{...(man.lend?{lend:lendOf(man.lend,amt)}:{}),type:"expense",amount:amt,currency,accountId:viaCard?null:(man.accountId||null),cardId:viaCard?(man.cardId||null):null,category:man.category||"other",...(man.subcategory?{subcategory:man.subcategory}:{}),merchant:(man.merchant||"").trim()||null,note:(man.note||"").trim()||null,date:man.date?parseAIDate(man.date).getTime():Date.now(),source:"statement"}]);sMan(null)};
  // Rows read from a photo whose amount may be misread (amtFix) and that nobody has checked yet are
  // held back from "Log all" — tap 🔍 Photo on each to confirm, then log it.
  const unsure=r=>!!r.tx.amtFix&&!r.tx.verified;
  // Unlogged rows that look like an entry you already have (another card, a few days off, a slightly
  // different amount) "differ": logging them again would count them twice, so they need a look first.
  const gapOf=useMemo(()=>{const m=new Map();for(const r of recon)if(!r.match&&links[txKey(r.tx)]!=="none")m.set(r,gapWhy("tx",r.tx,gapCtx));return m},[recon,gapCtx,links]);
  const differs=unlogged.filter(r=>{const g=gapOf.get(r);return!!(g&&g.exp)});
  const missing=unlogged.filter(r=>!differs.includes(r));
  const okMissing=missing.filter(r=>!unsure(r));
  const logAll=()=>{if(okMissing.length&&onAddExpenses)onAddExpenses(okMissing.map(r=>mkExp(r.tx)))};
  useNavAction(okMissing.length&&!photoBusy&&!verify&&!yearSht?`Log ${okMissing.length} missing`:null,logAll,{icon:Check});
  // Make a logged entry agree with the statement line, then pair the two.
  const fixEntry=(g,amt,ts)=>{
    const e=g.exp,next=patchTx(verify.tx,{amount:amt,date:ts,merchant:(verify.merchant||"").trim()||verify.tx.merchant,verified:true,amtFix:null});
    let patch={stmtChecked:true};
    if(g.tag==="AMOUNT DIFFERS")patch.amount=amt;
    else if(g.tag==="DATE DIFFERS"){const d=new Date(ts),o2=new Date(e.date);d.setHours(o2.getHours(),o2.getMinutes(),0,0);patch.date=d.getTime()}
    else if(g.tag==="WRONG CARD?"&&cmpCardId)patch={...patch,cardId:cmpCardId,accountId:null};
    onPatchExpense(e.id,patch);sLinks(l=>({...l,[txKey(next)]:e.id}));sVerify(null);
  };
  const analyze=async()=>{
    if(!recon.length){sErr("Upload a statement first.");return}
    if(!gAK()){sErr("Add an AI API key in Settings first.");return}
    sAnalyzing(true);sErr(null);
    try{
      const sys="You are a financial analyst. Give concise, actionable observations about spending shown in a statement. No preamble.";
      const u=`A statement was reconciled against the user's expense tracker.\nTotal: ${recon.length} statement transactions over ${win.label}.\nAlready logged in app: ${logged.length}. NOT logged: ${unlogged.length}.\n\nUnlogged transactions:\n${JSON.stringify(sanitizeObj(unlogged.slice(0,50).map(r=>({date:new Date(r.tx.date).toLocaleDateString("en-CA"),amount:r.tx.amount,merchant:r.tx.merchant}))))}\n\nReturn JSON only:\n{"observations":["insight 1","insight 2","insight 3"],"summary":"2-sentence overall assessment of spending and reconciliation"}`;
      const r=await cAPI({max_tokens:1500,system:sys,messages:[{role:"user",content:u}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);if(!parsed)throw new Error("Could not parse AI response — try again or switch model");
      sResult(parsed);
    }catch(e2){sErr("Analysis failed: "+e2.message)}
    sAnalyzing(false);
  };
  const stmtCtx=()=>{
    const ctx=recon.slice(0,80).map(r=>({date:new Date(r.tx.date).toLocaleDateString("en-CA"),amount:r.tx.amount,merchant:r.tx.merchant,logged:!!r.match}));
    return `You are a financial assistant. The user uploaded a statement (currency ${sanitizeForPrompt(currency)}) reconciled against their expense app. ${logged.length} of ${recon.length} transactions are already logged; ${unlogged.length} are not. Transactions: ${JSON.stringify(sanitizeObj(ctx))}. Answer the user's questions concisely and helpfully.`;
  };
  const shown=filter==="logged"?logged:filter==="unlogged"?missing:filter==="differs"?differs:recon;
  const shownSorted=useMemo(()=>[...shown].sort((a,b)=>sortDir==="asc"?a.tx.date-b.tx.date:b.tx.date-a.tx.date),[shown,sortDir]);
  const removeParsedTx=(tx)=>sParsed(prev=>(prev||[]).filter(x=>x!==tx));
  // --- Snap & check: photo panel, top card, year strip ---------------------------------------
  const cmpCard=cmpCardId?cards.find(x=>x.id===cmpCardId)||null:null;
  const AU=!!c.aurora,hTx=AU?"#FFFFFF":c.tx,hSub=AU?"rgba(255,255,255,.84)":c.tm;
  const heroBox={borderRadius:22,padding:"18px 18px 16px",marginBottom:12,...(AU?{background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,boxShadow:"0 14px 34px rgba(106,82,230,.30)"}:{background:c.sfg,border:`1px solid ${c.brs}`})};
  const hPill=(k,txt)=>t("span",{key:k,style:{display:"inline-flex",alignItems:"center",borderRadius:999,padding:"6px 11px",fontSize:12,fontWeight:500,color:hTx,background:AU?"rgba(255,255,255,.16)":c.sf2},children:txt});
  const secs=ms=>ms<1e4?(ms/1e3).toFixed(1)+" s":Math.round(ms/1e3)+" s";
  const phName=ph=>ph.label.replace("Photo #","Photo ");
  const phLine=ph=>ph.st==="done"?`✓ ${phName(ph)} · ${ph.n} row${ph.n===1?"":"s"} · ${secs(ph.ms)}`:ph.st==="err"?`⚠ ${phName(ph)} couldn't be read`:ph.st==="reading"?`${phName(ph)} reading…`:`${phName(ph)} waiting`;
  const amtOf=l=>l.reduce((a,x)=>a+(x.tx?x.tx.amount:x.amount),0);
  const fmD=(ts,yr)=>new Date(ts).toLocaleDateString("en-GB",yr?{day:"numeric",month:"short",year:"numeric"}:{day:"numeric",month:"short"});
  const spin=t("span",{"aria-hidden":"true",className:"stspin",style:{width:10,height:10,borderRadius:999,border:"2px solid currentColor",borderTopColor:"transparent",display:"inline-block",marginRight:5,verticalAlign:"-1px"}});
  const hero=(photoBusy||recon.length>0)?o("div",{"data-hero":"stmt",style:heroBox,children:photoBusy?[
    t("div",{key:"l",style:{fontSize:13,color:hSub},children:parsed&&parsed.length?"Read so far":`Reading ${photos.length} photo${photos.length===1?"":"s"}…`}),
    t("div",{key:"n",style:{fontSize:34,fontWeight:700,color:hTx,marginTop:2,lineHeight:1.15},children:t(Amt,{v:amtOf(parsed||[]),cu:currency})}),
    o("div",{key:"p",className:"f",style:{gap:8,marginTop:10,flexWrap:"wrap"},children:photos.map(ph=>hPill(ph.id,phLine(ph)))})
  ]:[
    t("div",{key:"l",style:{fontSize:13,color:hSub},children:unlogged.length?"Not logged yet":"Everything is logged"}),
    t("div",{key:"n",style:{fontSize:34,fontWeight:700,color:hTx,marginTop:2,lineHeight:1.15},children:t(Amt,{v:amtOf(unlogged),cu:currency})}),
    o("div",{key:"m",className:"f",style:{gap:6,marginTop:14},children:[["logged","Logged",logged.length],["unlogged","Missing",missing.length],["differs","Differs",differs.length]].map(([k,l,v])=>o("button",{key:k,onClick:()=>sFilter(k),"aria-pressed":filter===k,className:"f1 act98 tr",style:{textAlign:"left",background:AU?(filter===k?"rgba(255,255,255,.26)":"rgba(255,255,255,.14)"):(filter===k?c.sf3:c.sf2),border:"none",borderRadius:12,padding:"8px 10px",color:hTx,minWidth:0},children:[t("div",{style:{fontSize:17,fontWeight:700},children:String(v)}),t("div",{style:{fontSize:12,color:hSub},children:l})]}))}),
    stmtSpan&&t("div",{key:"s",style:{fontSize:12,color:hSub,marginTop:10},children:[spanLabel,cmpCard&&cmpCard.name,file&&file.name&&/photo/.test(file.name)&&photos.some(p=>p.ms)?"read in "+secs(Math.max(...photos.map(p=>p.ms||0))):null].filter(Boolean).join(" · ")})
  ]}):null;
  const yrs=noYearRows.length?[...new Set(noYearRows.map(x=>new Date(x.date).getFullYear()))].sort():[];
  const yearStrip=yrs.length>0&&o("div",{className:"f ia",style:{gap:10,background:(c.gd||c.ac)+"1A",borderRadius:12,padding:"8px 8px 8px 12px",marginBottom:12,fontSize:13,color:c.td},children:[
    t("span",{key:"i","aria-hidden":"true",children:"📅"}),
    o("div",{key:"t",className:"f1",style:{lineHeight:1.4},children:["Dates had no year, read as ",t("b",{style:{color:c.tx,fontWeight:600},children:yrs.length>1?yrs[0]+"–"+yrs[yrs.length-1]:String(yrs[0])})]}),
    t("button",{key:"b",onClick:()=>sYearSht(true),className:"act95 tr",style:{background:"none",border:"none",color:c.ac,fontWeight:600,fontSize:13,padding:"8px 6px",minHeight:44},children:"Change"})]});
  const badge={position:"absolute",left:5,right:5,bottom:5,borderRadius:999,fontSize:12,fontWeight:600,textAlign:"center",padding:"3px 0",border:"none"};
  const thumb=ph=>o("div",{key:ph.id,style:{position:"relative",width:74,height:98,borderRadius:12,overflow:"hidden",flex:"none",background:c.sf2},children:[
    t("img",{src:ph.preview,alt:ph.label,style:{width:"100%",height:"100%",objectFit:"cover",objectPosition:"top",display:"block"}}),
    t("button",{onClick:()=>removePhoto(ph.id),"aria-label":"Remove "+phName(ph),className:"act90 trt",style:{position:"absolute",top:4,right:4,width:24,height:24,borderRadius:999,background:"rgba(0,0,0,.6)",color:"#fff",border:"none",display:"flex",alignItems:"center",justifyContent:"center",padding:0},children:t(X,{size:12})}),
    ph.st==="err"?t("button",{onClick:()=>retryPhoto(ph),className:"act95",style:{...badge,background:"#C2333D",color:"#fff"},children:"Retry"})
    :t("div",{style:{...badge,background:ph.st==="done"?"rgba(6,40,26,.9)":"rgba(16,20,48,.9)",color:ph.st==="done"?"#4ADE94":"#BCD0FF"},children:ph.st==="done"?`✓ ${ph.n} row${ph.n===1?"":"s"}`:ph.st==="reading"?[spin,"Reading"]:"Waiting"})]});
  const phErrs=photos.filter(p=>p.st==="err"),phCut=photos.filter(p=>p.cut),phDup=photos.reduce((a,p)=>a+(p.dup||0),0);
  const pickBtn=(label,onClick,primary)=>t("button",{onClick,className:"f1 act98 tr",style:{height:46,borderRadius:999,border:"none",fontSize:14,fontWeight:600,background:primary?(AU?`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`:c.ac):c.sf2,color:primary?(AU?"#FFFFFF":(c.onAc||"#0a0a0a")):c.tx},children:label});
  const photoPanel=o("div",{style:{marginBottom:16},children:[
    photos.length===0?o("div",{key:"d",style:{border:`1.5px dashed ${c.br}`,borderRadius:18,padding:"22px 16px",textAlign:"center",background:c.ac+"0D"},children:[
      t("div",{style:{fontSize:34},"aria-hidden":"true",children:"📸"}),
      t("div",{style:{fontSize:17,fontWeight:600,color:c.tx,marginTop:8},children:"Add screenshots or photos"}),
      t("div",{style:{fontSize:13,color:c.tm,marginTop:4,lineHeight:1.45},children:"UPI app history, card app or a paper statement. Each photo starts reading the moment you pick it."}),
      o("div",{className:"f",style:{gap:8,marginTop:16},children:[pickBtn("🖼️ Photo library",()=>photoRef.current&&photoRef.current.click(),true),pickBtn("📷 Camera",()=>camRef.current&&camRef.current.click(),false)]})
    ]}):o("div",{key:"t",className:"f",style:{gap:10,overflowX:"auto",paddingBottom:2},children:[...photos.map(thumb),
      t("button",{key:"add",onClick:()=>photoRef.current&&photoRef.current.click(),"aria-label":"Add more photos",className:"act95 tr",style:{width:74,height:98,flex:"none",borderRadius:12,background:c.sf2,border:`1.5px dashed ${c.br}`,color:c.ac,fontSize:26},children:"+"})]}),
    !photoBusy&&photos.some(p=>p.st==="done"||p.st==="err")&&(()=>{const off=photos.filter(p=>!p.ai),rows=(parsed||[]).filter(x=>x.photoId).length;
      return t("div",{key:"pr",style:{marginTop:12},children:t(PrNote,{whole:off.length>0,msg:!off.length?"Read by AI":rows?`${rows} row${rows===1?"":"s"} read on your phone. Missing some?`:"Your phone could not read this",onAI:off.length?aiPhotos:null})})})(),
    phErrs.map(p=>t("div",{key:"e"+p.id,style:{fontSize:12,color:c.co,marginTop:8,lineHeight:1.4},children:`${phName(p)}: ${p.err}`})),
    phCut.length>0&&t("div",{key:"cut",style:{fontSize:12,color:c.gd||c.tm,marginTop:8,lineHeight:1.4},children:`${phCut.map(phName).join(", ")} ${phCut.length===1?"was":"were"} cut off part-way, so rows at the bottom may be missing. Add a photo of the lower part.`}),
    phDup>0&&t("div",{key:"dup",style:{fontSize:12,color:c.tm,marginTop:8},children:`Skipped ${phDup} row${phDup===1?"":"s"} that appeared on two photos.`}),
    o("div",{key:"h",className:"f ia",style:{gap:8,marginTop:12,flexWrap:"wrap"},children:[
      t("button",{onClick:()=>sHintOpen(v=>!v),className:"act95 tr",style:{padding:"8px 13px",borderRadius:999,fontSize:13,background:hintOpen||photoPrompt.trim()?c.sf3:c.sf2,color:c.td,border:"none"},children:"✏️ Hint for AI"+(photoPrompt.trim()&&!hintOpen?" · on":"")}),
      photos.length>0&&!photoBusy&&t("button",{onClick:()=>camRef.current&&camRef.current.click(),className:"act95 tr",style:{padding:"8px 13px",borderRadius:999,fontSize:13,background:c.sf2,color:c.td,border:"none"},children:"📷 Camera"})]}),
    hintOpen&&t("input",{key:"hi",value:photoPrompt,onChange:e=>sPhotoPrompt(e.target.value),placeholder:"e.g. only debit transactions · used for the next photos",style:{width:"100%",marginTop:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",boxSizing:"border-box"}}),
    t("input",{key:"pi",ref:photoRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:async e=>{const fs2=e.target.files;await pickPhotos(fs2);e.target.value=""}}),
    t("input",{key:"ci",ref:camRef,type:"file",accept:"image/*",capture:"environment",style:{display:"none"},onChange:async e=>{const fs2=e.target.files;await pickPhotos(fs2);e.target.value=""}})
  ]});
  const yearSheet=yearSht&&noYearRows.length>0&&(()=>{
    const mn=Math.min(...noYearRows.map(x=>x.date)),mx=Math.max(...noYearRows.map(x=>x.date)),y0=new Date(mx).getFullYear();
    const sh=(ts,dy)=>{const d=new Date(ts);d.setFullYear(d.getFullYear()+dy);return d.getTime()};
    const opts=[1,0,-1,-2].filter(dy=>sh(mx,dy)<=Date.now()+2*864e5);
    return t(Sht,{onClose:()=>sYearSht(false),children:o(Fragment,{children:[
      t("div",{style:{fontSize:17,fontWeight:600,color:c.tx},children:"Which year are these from?"}),
      t("div",{style:{fontSize:13,color:c.tm,marginTop:4,marginBottom:6,lineHeight:1.45},children:`Your photos show “${fmD(mn)}” to “${fmD(mx)}” but no year. ${noYearRows.length} row${noYearRows.length===1?"":"s"} will move.`}),
      ...opts.map(dy=>{const on=dy===0;return o("button",{key:dy,onClick:()=>{shiftYears(dy);sYearSht(false)},className:"w100 f ia act98 tr",style:{gap:12,padding:14,marginTop:8,borderRadius:14,textAlign:"left",background:on?c.ac+"1F":c.sf2,border:`${on?2:1}px solid ${on?c.ac:c.brs}`,color:c.tx},children:[
        o("div",{className:"f1",children:[t("div",{style:{fontSize:15,fontWeight:600},children:String(y0+dy)}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:fmD(sh(mn,dy),1)+(mn===mx?"":" → "+fmD(sh(mx,dy),1))+(on?" · now":"")})]}),
        on&&t(Check,{size:18,color:c.ac})]})}),
      t("div",{style:{height:8}})]})});
  })();
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    embedded?null:t(SH,{title:t("em",{children:"Statement Analyzer"}),onBack:onClose,right:t("button",{onClick:onViewImports,className:"act95 trt",style:{padding:"8px 12px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:12,fontWeight:600,fontFamily:'var(--nf)'},children:"Imports"})}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:14,lineHeight:1.5},children:"Snap or upload your statement. Every line is matched against what you logged, so you can log what's missing. Tap a row to check it against its photo."}),
    o("div",{className:"f ia",style:{gap:6,marginBottom:14},children:[{id:"file",l:"📄 File"},{id:"paste",l:"📋 Paste CSV"},{id:"photo",l:"📷 Photo"}].map(mm=>t("button",{key:mm.id,onClick:()=>{sMode(mm.id);sErr(null)},className:"act95 tr",style:{flex:1,padding:"9px 0",background:mode===mm.id?c.ac:c.sf2,color:mode===mm.id?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${mode===mm.id?c.ac:c.brs}`,borderRadius:10,fontSize:12,fontFamily:'var(--nf)'},children:mm.l}))}),
    mode==="file"&&o("div",{style:{background:c.sfg,borderRadius:16,border:`2px dashed ${file?c.mt:c.brs}`,padding:20,textAlign:"center",marginBottom:16,cursor:"pointer"},onClick:()=>fileRef.current?.click(),children:[
      t("div",{style:{fontSize:28,marginBottom:8},children:file?"✅":"📄"}),
      t("div",{style:{fontSize:14,color:c.tx,fontWeight:500},children:file?file.name:"Tap to upload bank statement"}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:4},children:file?`${parsed?.length||0} transactions detected`:"CSV or Excel · exported from your bank or credit card app"}),
      t("input",{ref:fileRef,type:"file",accept:".csv,.xlsx,.xls",style:{display:"none"},onChange:async e=>{const f=e.target.files?.[0];if(f)await parseFile(f);e.target.value=""}})
    ]}),
    mode==="paste"&&o("div",{style:{marginBottom:16},children:[
      t("button",{onClick:()=>{sCsvPhotoOpen(v=>!v);sCsvPhotoErr(null)},className:"w100 act95 tr f ia jc",style:{gap:6,padding:"10px 0",background:csvPhotoOpen?c.sf3:c.sfg,border:`1px solid ${csvPhotoOpen?c.ac:c.brs}`,borderRadius:10,color:c.tx,fontSize:12.5,fontWeight:500,marginBottom:10},children:[t("span",{style:{fontSize:14},children:"📷"}),csvPhotoOpen?"Hide photo scan":"Or scan photo(s) into this box"]}),
      csvPhotoOpen&&o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:12,marginBottom:12},children:[
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginBottom:10},children:"Reads the photo(s) on your device using local OCR — no AI, no API key, nothing leaves your phone. Works best on clear, well-lit photos; always review the text below before parsing."}),
        csvPhotos.length>0&&o("div",{style:{display:"grid",gridTemplateColumns:"repeat(auto-fill,minmax(90px,1fr))",gap:8,marginBottom:12},children:csvPhotos.map((ph,i)=>o("div",{key:ph.id,style:{position:"relative",borderRadius:10,overflow:"hidden",border:`1px solid ${c.brs}`,aspectRatio:"1"},children:[
          t("img",{src:ph.preview,alt:"",style:{width:"100%",height:"100%",objectFit:"cover",display:"block"}}),
          t("div",{style:{position:"absolute",bottom:0,left:0,right:0,background:"linear-gradient(transparent,rgba(0,0,0,.6))",color:"#fff",fontSize:12,fontFamily:'var(--nf)',padding:"8px 6px 4px",textAlign:"left"},children:"#"+(i+1)}),
          !csvPhotoBusy&&t("button",{onClick:()=>removeCsvPhoto(ph.id),className:"act90 trt",style:{position:"absolute",top:4,right:4,width:22,height:22,borderRadius:999,background:"rgba(0,0,0,.6)",color:"#fff",border:"none",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,lineHeight:1,padding:0},children:"×"})
        ]}))}),
        o("div",{style:{background:c.sf2,borderRadius:14,border:`2px dashed ${csvPhotos.length?c.mt:c.brs}`,padding:csvPhotos.length?12:18,textAlign:"center",cursor:csvPhotoBusy?"default":"pointer",marginBottom:10},onClick:()=>{if(!csvPhotoBusy)csvPhotoRef.current?.click()},children:csvPhotoBusy?[
          t("div",{key:"p",style:{fontSize:12.5,color:c.tm},children:csvPhotoStatusText()})
        ]:[
          t("div",{key:"e",style:{fontSize:24,marginBottom:6},children:csvPhotos.length?"➕":"📷"}),
          t("div",{key:"t",style:{fontSize:13,color:c.tx,fontWeight:500},children:csvPhotos.length?`Add more photos (${csvPhotos.length} added)`:"Tap to snap or upload statement photos"}),
          t("div",{key:"s",style:{fontSize:12,color:c.tm,marginTop:3},children:"Choose one or more from gallery or camera"})
        ]}),
        t("input",{ref:csvPhotoRef,type:"file",accept:"image/*",multiple:true,style:{display:"none"},onChange:async e=>{await pickCsvPhotos(e.target.files);e.target.value=""}}),
        csvPhotos.length>0&&o(Fragment,{children:[
          o("div",{style:{marginBottom:10},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"YEAR (if dates on the statement don't show one)"}),
            t("input",{value:csvYear,inputMode:"numeric",onChange:e=>sCsvYear(e.target.value.replace(/[^\d]/g,"").slice(0,4)),placeholder:String(new Date().getFullYear()),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"}})
          ]}),
          csvPhotoErr&&t("div",{style:{fontSize:12,color:c.co,marginBottom:10,lineHeight:1.4},children:csvPhotoErr}),
          t("button",{disabled:!csvPhotos.length||csvPhotoBusy||String(csvYear).length!==4,onClick:async()=>{await extractPhotosToCsv();sCsvPhotoOpen(false)},className:"w100 act98 tr f ia jc",style:{gap:8,padding:"13px 0",background:csvPhotos.length&&!csvPhotoBusy&&String(csvYear).length===4?c.ac:c.sf2,color:csvPhotos.length&&!csvPhotoBusy&&String(csvYear).length===4?(c.onAc||"#0a0a0a"):c.tm,borderRadius:11,fontWeight:600,fontSize:14,border:"none"},children:csvPhotoBusy?csvPhotoStatusText():[t(Send,{key:"i",size:15}),csvPhotos.length>1?`▶ Start — read ${csvPhotos.length} photos`:"▶ Start"]})
        ]})
      ]}),
      !csvPhotoOpen&&csvPhotoErr&&t("div",{style:{fontSize:12,color:c.co,marginBottom:10,lineHeight:1.4},children:csvPhotoErr}),
      note&&t("div",{style:{background:c.mt+"15",border:`1px solid ${c.mt}40`,borderRadius:12,padding:"10px 14px",marginBottom:10,fontSize:12,color:c.mt,lineHeight:1.5},children:note}),
      t("textarea",{value:csvText,onChange:e=>sCsvText(e.target.value),placeholder:"Date,Description,Amount\n2026-06-01,Swiggy,450\n2026-06-02,Amazon,1299",rows:6,style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box",resize:"vertical",lineHeight:1.5}}),
      t("div",{style:{fontSize:12,color:c.tm,margin:"6px 2px 10px"},children:"Paste rows with a header line — needs a Date column and an Amount column (a Description/Merchant column is optional)."}),
      t("button",{onClick:parsePaste,disabled:!csvText.trim(),className:"w100 act98 tr",style:{padding:"12px 0",background:csvText.trim()?c.ac:c.sf2,color:csvText.trim()?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:"Parse CSV text"})
    ]}),
    mode==="photo"&&photoPanel,
    hero,
    yearStrip,
    photoBusy&&!(parsed&&parsed.length)&&o("div",{key:"sk",children:[0,1,2].map(i=>t("div",{key:i,className:"stskel",style:{height:52,borderRadius:12,background:c.sf2,marginBottom:8}}))}),
    parsed&&o("div",{style:{marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Compare period"}),
      o("div",{className:"f ia",style:{gap:6,flexWrap:"wrap"},children:[
        ...[1,3,6,12].map(mo=>t("button",{key:mo,onClick:()=>{autoFit.current=false;sUseCustom(false);sPeriod(mo)},className:"act95 tr",style:{padding:"7px 14px",background:!useCustom&&period===mo?c.ac:c.sf2,color:!useCustom&&period===mo?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${!useCustom&&period===mo?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:mo===1?"1 month":mo+" months"})),
        t("button",{key:"custom",onClick:()=>{autoFit.current=false;sUseCustom(true)},className:"act95 tr",style:{padding:"7px 14px",background:useCustom?c.ac:c.sf2,color:useCustom?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${useCustom?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:"Custom"})
      ]}),
      useCustom&&o("div",{style:{marginTop:10},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"From"}),t("input",{type:"date",value:fromD,max:toD||undefined,onChange:e=>{autoFit.current=false;sFromD(e.target.value)},style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,fontFamily:'var(--tf)',outline:"none",boxSizing:"border-box",colorScheme:c.dk?"dark":"light"}})]}),
          o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"TO"}),t("input",{type:"date",value:toD,min:fromD||undefined,onChange:e=>{autoFit.current=false;sToD(e.target.value)},style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,fontFamily:'var(--tf)',outline:"none",boxSizing:"border-box",colorScheme:c.dk?"dark":"light"}})]})
        ]}),
        (!fromD||!toD)&&t("div",{style:{fontSize:12,color:c.tm,marginTop:7},children:"Pick a start and end date to match against that exact range."}),
        fromD&&toD&&new Date(fromD)>new Date(toD)&&t("div",{style:{fontSize:12,color:c.co,marginTop:7},children:"Start date must be on or before the end date."})
      ]})
    ]}),
    parsed&&cards.length>0&&o("div",{style:{marginBottom:16},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Compare against"}),cmpCardId&&t("span",{className:"tru",style:{fontSize:12,color:c.ac,maxWidth:"55%"},children:"💳 "+((cards.find(x=>x.id===cmpCardId)||{}).name||"")})]}),
      cards.length>2&&o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${cardQ?c.ac+"66":c.brs}`,borderRadius:12,padding:"8px 12px",marginBottom:8},children:[t(Srch,{size:14,color:cardQ?c.ac:c.tm}),t("input",{value:cardQ,onChange:e=>sCardQ(e.target.value),placeholder:"Search a card by name, bank, last 4…","aria-label":"Search cards",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--tf)'}}),cardQ&&t("button",{onClick:()=>sCardQ(""),"aria-label":"Clear search",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:0},children:"×"})]}),
      cardQ.trim()?(()=>{const k=cardQ.trim().toLowerCase(),hits=cards.filter(cd=>[cd.name,cd.bankName,cd.last4,cd.network,cd.type].filter(Boolean).join(" ").toLowerCase().includes(k));
        return o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"2px 12px"},children:hits.length?hits.map((cd,i)=>o("button",{key:cd.id,onClick:()=>{sCmpCardId(cd.id);sCardQ("")},className:"w100 f ia jb act98 trt",style:{padding:"10px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left",gap:8},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:"💳 "+cd.name}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:[cd.bankName,cd.last4?"··"+cd.last4:"",cd.type].filter(Boolean).join(" · ")})]}),cmpCardId===cd.id&&t("span",{style:{color:c.ac},children:"✓"})]})):[t("div",{key:"no",style:{padding:"12px 0",fontSize:12.5,color:c.tm},children:"No card matches “"+cardQ.trim()+"”."})]})})()
      :o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:[
        t("button",{key:"all",onClick:()=>sCmpCardId(null),className:"act95 tr",style:{padding:"7px 14px",background:!cmpCardId?c.ac:c.sf2,color:!cmpCardId?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${!cmpCardId?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:"All expenses"}),
        ...cards.map(cd=>t("button",{key:cd.id,onClick:()=>sCmpCardId(cd.id),className:"act95 tr",style:{padding:"7px 14px",background:cmpCardId===cd.id?c.ac:c.sf2,color:cmpCardId===cd.id?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${cmpCardId===cd.id?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:"💳 "+cd.name+(cd.last4?" ··"+cd.last4:"")}))
      ]}),
      cmpCardId&&!cardQ.trim()&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:"Matching only this card's transactions. Anything you log will be assigned to this card."})
    ]}),
    err&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:12,padding:"10px 14px",marginBottom:16,fontSize:13,color:c.co,lineHeight:1.5},children:err}),
    // Every statement row fell outside the compare window. Previously this rendered nothing at
    // all below the period chips — the comparison simply vanished with no reason given.
    parsed&&parsed.length>0&&recon.length===0&&o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"14px 16px",marginBottom:16},children:[
      t("div",{key:"h",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Nothing to compare"}),
      t("div",{key:"b",style:{fontSize:13,color:c.tx,lineHeight:1.55},children:`Read ${parsed.length} transaction${parsed.length===1?"":"s"} from the statement, but none of them fall inside ${win.label}.`}),
      spanLabel&&t("div",{key:"s",style:{fontSize:12.5,color:c.tm,lineHeight:1.55,marginTop:6},children:`The statement covers ${spanLabel}.`}),
      stmtSpan&&t("button",{key:"w",onClick:spanToCustom,className:"act95 tr",style:{marginTop:12,padding:"9px 16px",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:999,fontSize:12.5,fontWeight:600,fontFamily:'var(--nf)'},children:"Compare across the statement's dates"}),
      !stmtSpan&&t("div",{key:"n",style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:"None of the rows carried a readable date — check the Date column, or re-scan the statement."})
    ]}),
    // Some rows matched and some fell outside — say how many rather than quietly shrinking the list.
    recon.length>0&&dropped>0&&o("div",{style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"10px 14px",marginBottom:12},children:[
      t("div",{key:"b",style:{fontSize:12.5,color:c.tm,lineHeight:1.5},children:`${dropped} of ${parsed.length} statement transaction${parsed.length===1?"":"s"} fall outside ${win.label} and aren't compared.`}),
      stmtSpan&&t("button",{key:"w",onClick:spanToCustom,className:"act95 tr",style:{marginTop:9,padding:"7px 14px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:"Include them"})
    ]}),
    recon.length>0&&o(Fragment,{children:[
      (()=>{
        const rFrom=Math.min(...recon.map(r=>r.tx.date)),rTo=Math.max(...recon.map(r=>r.tx.date)),reconDoneNow=(reconDone||[]).some(x=>Math.abs(x.from-rFrom)<864e5&&Math.abs(x.to-rTo)<864e5);
        const aOf=e=>e.splitId?(e.splitTotal??e.amount):(e.amount||0),stmtTot=recon.reduce((a,r)=>a+r.tx.amount,0),extras=recon.extras||[],appTot=logged.reduce((a,r)=>a+aOf(r.match),0)+extras.reduce((a,e)=>a+(e.amount||0),0),diff=stmtTot-appTot,ok=Math.abs(diff)<1&&!unlogged.length&&!extras.length;
        const stat=(k2,v,col)=>o("div",{key:k2,className:"f1",style:{background:c.sf2,borderRadius:10,padding:"9px 10px",minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k2}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:13,color:col||c.tx,marginTop:3},children:v})]});
        return o("div",{key:"rc",style:{background:c.sfg,borderRadius:16,border:`1px solid ${ok?c.mt+"66":c.brs}`,padding:"14px 16px",marginBottom:14},children:[
          o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Reconciliation"}),t("span",{style:{fontSize:12,fontWeight:700,color:ok?c.mt:Math.abs(diff)<1?c.gd:c.co,fontFamily:'var(--nf)'},children:ok?"✓ Matches":Math.abs(diff)<1?"Totals match":"Difference "+fm(Math.abs(diff),currency)})]}),
          o("div",{className:"f",style:{gap:8},children:[stat("STATEMENT",fm(stmtTot,currency)),stat("IN YOUR APP",fm(appTot,currency)),stat("DIFFERENCE",(diff>0?"+":diff<0?"−":"")+fm(Math.abs(diff),currency),Math.abs(diff)<1?c.mt:c.co)]}),
          o("div",{className:"f",style:{gap:8,marginTop:8},children:[stat("VERIFIED",String(logged.length),c.mt),stat("NOT LOGGED",String(unlogged.length),unlogged.length?c.co:c.tx),stat(cmpCardId?"NOT ON STMT":"—",cmpCardId?String(extras.length):"pick a card",extras.length?c.gd:c.tx)]}),
          onReconcile&&cmpCardId&&o("div",{className:"f ia jb",style:{marginTop:12,gap:8},children:[t("span",{style:{fontSize:12,color:c.tm,lineHeight:1.4},children:reconDoneNow?"✓ Already marked reconciled for this period.":ok?"Everything lines up.":"You can still mark it reconciled, with the differences noted."}),t("button",{onClick:()=>onReconcile({id:"rc_"+uid(),histId:histSig,cardId:cmpCardId,at:Date.now(),from:Math.min(...recon.map(r=>r.tx.date)),to:Math.max(...recon.map(r=>r.tx.date)),stmtTotal:Math.round(stmtTot*100)/100,appTotal:Math.round(appTot*100)/100,verified:logged.length,missing:unlogged.length,extra:extras.length}),disabled:reconDoneNow,className:"act95 trt",style:{padding:"8px 14px",borderRadius:10,border:"none",background:reconDoneNow?c.sf2:c.ac,color:reconDoneNow?c.tm:(c.onAc||"#0a0a0a"),fontSize:12.5,fontWeight:600,flexShrink:0},children:reconDoneNow?"Reconciled":"Mark reconciled"})]})]})})(),
      o("div",{style:{marginBottom:16},children:t(AiChatBox,{getContext:stmtCtx,label:"Ask about this statement",intro:"Ask anything about these transactions — e.g. \"What's my biggest unlogged expense?\", \"Group the unlogged ones by merchant\", or \"Any subscriptions I forgot?\"",suggestions:["Biggest unlogged?","Group by merchant","Spot subscriptions"]})}),
      missing.length>0&&(()=>{const held=missing.length-okMissing.length,ok=okMissing.length,tot=okMissing.reduce((x,r)=>x+r.tx.amount,0);return o(Fragment,{children:[ok>0&&t("button",{onClick:logAll,className:"w100 act98 tr",style:{padding:"13px 0",background:c.aurora?`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`:c.ac,color:c.aurora?"#FFFFFF":(c.onAc||"#0a0a0a"),borderRadius:999,fontWeight:600,fontSize:15,border:"none",marginBottom:held?6:14},children:`Log ${ok} missing${cmpCard?" to "+cmpCard.name:""} · ${fm(tot,currency)}`}),
        held>0&&t("div",{style:{fontSize:12,color:c.gd||c.co,marginBottom:14,lineHeight:1.4},children:`${held} row${held===1?"":"s"} with a possibly misread amount ${held===1?"is":"are"} held back. Tap the row to check it against the photo, then log.`}),
        differs.length>0&&t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.4},children:`${differs.length} row${differs.length===1?" looks":"s look"} like something you already logged, so ${differs.length===1?"it isn't":"they aren't"} included. See Differs.`})]})})(),
      o("div",{className:"f ia jb",style:{gap:6,marginBottom:10},children:[
        o("div",{className:"f ia",style:{gap:6,flexWrap:"wrap"},children:[{id:"unlogged",l:"Missing",n:missing.length},...(differs.length?[{id:"differs",l:"Differs",n:differs.length}]:[]),{id:"logged",l:"Logged",n:logged.length},{id:"all",l:"All",n:recon.length}].map(f=>t("button",{key:f.id,onClick:()=>sFilter(f.id),className:"act95 tr",style:{whiteSpace:"nowrap",padding:"6px 13px",background:filter===f.id?c.ac:c.sf2,color:filter===f.id?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${filter===f.id?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:f.l+" "+f.n}))}),
        t("button",{onClick:()=>sSortDir(d=>d==="desc"?"asc":"desc"),className:"act95 tr f ia jc",style:{gap:4,padding:"6px 11px",flexShrink:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)',color:c.td},children:[sortDir==="desc"?"↓":"↑",sortDir==="desc"?"Newest":"Oldest"]})
      ]}),
      srcPhotos.length>0&&flagged.length>0&&o("div",{style:{background:c.co+"14",border:`1px solid ${c.co}40`,borderRadius:12,padding:"11px 14px",marginBottom:12},children:[
        t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.5},children:`${flagged.length} amount${flagged.length===1?"":"s"} could be misread — a ₹ pressed against the digits looks exactly like a leading "3". Tap Photo on a flagged row to compare it with the original.`}),
        t("button",{onClick:swapAllFlagged,className:"act95 tr",style:{marginTop:9,padding:"7px 13px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,color:c.td,fontFamily:'var(--nf)'},children:"Use the other reading for all "+flagged.length})
      ]}),
      t("div",{style:{display:"flex",flexDirection:"column",gap:8,marginBottom:18},children:shownSorted.length===0?[t("div",{key:"e",style:{fontSize:12,color:c.tm,textAlign:"center",padding:"16px 0"},children:"Nothing here."})]:shownSorted.map((r,i)=>{
        const ph=photoFor(r.tx);const susp=!!r.tx.amtFix&&!r.tx.verified;
        return o("div",{key:i,style:{background:c.sfg,borderRadius:12,border:`1px solid ${susp?c.gd||c.co:r.match?c.brs:c.co+"40"}`,padding:"12px 14px"},children:[
        o("div",{className:"f ia jb",style:{gap:8},children:[
          o("div",{className:"f1 minw0",role:"button",tabIndex:0,onClick:()=>openVerify(r),style:{cursor:"pointer"},children:[
            o("div",{className:"f ia minw0",style:{gap:6},children:[t("div",{className:"tru minw0",style:{fontSize:15,color:c.tx,fontWeight:500},children:r.tx.merchant||"Unknown"}),r.match&&r.match.stmtChecked&&t(StmtTick,{key:"vt",size:12})]}),
            t("div",{style:{fontSize:12,color:c.tm,marginTop:3},children:new Date(r.tx.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})}),
            !r.match&&t("div",{style:{fontSize:12,color:c.td,marginTop:3,fontFamily:'var(--nf)'},children:co(r.tx.category||guessCat(r.tx.merchant)).emoji+" "+co(r.tx.category||guessCat(r.tx.merchant)).label}),
            !r.match&&links[txKey(r.tx)]!=="none"&&gapLine(gapWhy("tx",r.tx,gapCtx)),
            susp&&t("div",{style:{fontSize:12,color:c.gd||c.co,marginTop:4,fontFamily:'var(--nf)',letterSpacing:.3},children:r.tx.amtFix==="stripped3"?"⚠ ₹ Removed from amount — check photo":"⚠ Amount May start with a misread ₹"}),
            r.tx.verified&&t("div",{style:{fontSize:12,color:c.mt,marginTop:4,fontFamily:'var(--nf)',letterSpacing:.3},children:"✓ Checked against photo"})
          ]}),
          o("div",{style:{textAlign:"right",flexShrink:0},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:r.match?c.tx:c.co},children:"−"+fm(r.tx.amount,currency)}),
            r.match?o("div",{children:[t("div",{style:{fontSize:12,color:c.mt,marginTop:3,fontFamily:'var(--nf)',letterSpacing:.3},children:r.manual?"✓ Matched by you":"✓ Logged"}),o("div",{className:"f ia",style:{gap:6,marginTop:6,justifyContent:"flex-end"},children:[onTx&&t("button",{onClick:()=>onTx(r.match),className:"act95 tr",style:{padding:"4px 9px",background:"transparent",color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12},children:"Open"}),t("button",{onClick:()=>sLinks(l=>({...l,[txKey(r.tx)]:"none"})),className:"act95 tr",style:{padding:"4px 9px",background:"transparent",color:c.co,border:`1px solid ${c.co}55`,borderRadius:999,fontSize:12},children:"Unmatch"})]})]}):o("div",{className:"f ia",style:{gap:6,marginTop:6,justifyContent:"flex-end"},children:[
              t("button",{onClick:()=>sPick(r.tx),className:"act95 tr",style:{padding:"5px 11px",background:"transparent",color:c.ac,border:`1px solid ${c.ac}66`,borderRadius:999,fontSize:12,fontWeight:600},children:"Match"}),
              t("button",{onClick:()=>sQuick({...r.tx,category:r.tx.category||guessCat(r.tx.merchant),amtS:String(r.tx.amount),cardId:cmpCardId||null,accountId:(accounts&&accounts[0]&&accounts[0].id)||null}),className:"act95 tr",style:{padding:"5px 11px",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:999,fontSize:12,fontWeight:600},children:"+ Quick"}),
              t("button",{onClick:()=>openManual(r.tx),className:"act95 tr",style:{padding:"5px 11px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,fontWeight:600},children:"Edit"})
            ]}),
            ph&&t("button",{onClick:()=>openVerify(r),className:"act95 tr",style:{marginTop:6,marginLeft:"auto",padding:"5px 11px",background:susp?(c.gd||c.ac):c.sf2,color:susp?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${susp?(c.gd||c.ac):c.brs}`,borderRadius:999,fontSize:12,fontWeight:600,display:"block"},children:"🔍 Photo"}),
            t("button",{onClick:()=>removeParsedTx(r.tx),"aria-label":"Remove this parsed row",title:"Remove this row from the parsed list (e.g. duplicate or misread)",className:"act95 tr",style:{marginTop:6,padding:"4px 8px",background:"transparent",border:"none",color:c.co,display:"flex",alignItems:"center",gap:4,fontSize:12,fontFamily:'var(--nf)',marginLeft:"auto"},children:[t(Trash2,{size:11,color:c.co}),"Remove"]})
          ]})
        ]})
      ]})})}),
      !result&&t("button",{disabled:analyzing||!gAK(),onClick:analyze,className:"w100 act98 tr",style:{padding:"13px 0",background:analyzing||!gAK()?c.sf2:c.sf3,color:analyzing||!gAK()?c.tm:c.tx,borderRadius:12,fontWeight:600,fontSize:14,border:`1px solid ${c.brs}`,marginBottom:18},children:analyzing?"Analyzing…":!gAK()?"Add API key in Settings for AI analysis":"✨ Analyze with AI"}),
      result&&o(Fragment,{children:[
        result.summary&&o("div",{style:{background:`linear-gradient(135deg,${c.ac}15 0%,${c.sfg} 70%)`,borderRadius:16,border:`1px solid ${c.brs}`,padding:16,marginBottom:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"AI summary"}),
          t("div",{style:{fontSize:14,color:c.tx,lineHeight:1.6},children:result.summary})
        ]}),
        (result.observations||[]).length>0&&o("div",{style:{marginBottom:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Observations"}),
          t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:(result.observations||[]).map((obs,i)=>o("div",{key:i,style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"12px 14px",fontSize:13,color:c.tx,lineHeight:1.5},children:[t("span",{style:{color:c.ac,marginRight:8},children:"→"}),obs]}))})
        ]})
      ]}),
      t("button",{onClick:()=>{sResult(null);sParsed(null);sFile(null);resetPhotos();sSrcPhotos([]);sVerify(null);sCsvPhotos([]);csvSrcRef.current={}},className:"w100 act98 tr",style:{padding:"12px 0",background:c.sf2,color:c.td,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:13,marginTop:10},children:"Upload another statement"})
    ]}),
    recon.length>0&&cmpCardId&&(recon.extras||[]).length>0&&o("div",{key:"ex",style:{marginBottom:18},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.gd,marginBottom:4},children:"In your app, not on the statement · "+recon.extras.length}),
      t("div",{style:{fontSize:12,color:c.tm,marginBottom:8,lineHeight:1.4},children:"Logged on this card inside the statement's dates, but no statement line matched. A wrong amount or date, a duplicate, or a spend from another cycle."}),
      t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"2px 14px"},children:recon.extras.map((e,i)=>o("div",{key:e.id,style:{padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[o("button",{onClick:()=>onTx&&onTx(e),className:"w100 f ia jb act98 trt",style:{padding:0,background:"transparent",border:"none",color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:co(e.category).emoji+" "+(e.merchant||e.payee||co(e.category).label)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:new Date(e.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(e.amount,currency)})]}),gapLine(gapWhy("ex",e,gapCtx))]}))})]}),
    yearSheet,
    pick&&t(Sht,{onClose:()=>sPick(null),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Match to a logged expense"}),
      t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 12px"},children:(pick.merchant||"Statement line")+" · "+fm(pick.amount,currency)+" · "+new Date(pick.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})}),
      ...((recon.free||[]).filter(e=>e.type==="expense").sort((a,b)=>Math.abs(a.amount-pick.amount)-Math.abs(b.amount-pick.amount)||Math.abs(a.date-pick.date)-Math.abs(b.date-pick.date)).slice(0,12).map((e,i)=>o("button",{key:e.id,onClick:()=>{sLinks(l=>({...l,[txKey(pick)]:e.id}));sPick(null)},className:"w100 f ia jb act98 trt",style:{padding:"11px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:co(e.category).emoji+" "+(e.merchant||e.payee||co(e.category).label)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:new Date(e.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"})+(Math.abs(e.amount-pick.amount)<.01?" · same amount":" · "+(e.amount>pick.amount?"+":"−")+fm(Math.abs(e.amount-pick.amount),currency)+" off")})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(e.amount,currency)})]}))),
      !(recon.free||[]).length&&t("div",{style:{fontSize:12.5,color:c.tm,padding:"10px 0"},children:"No unmatched logged expenses nearby. Use Quick or Edit to log this line instead."}),
      o("div",{className:"f",style:{marginTop:14},children:[lnBtn("Cancel",()=>sPick(null))]})]})}),
    quick&&(()=>{const q0=quick,amt0=parseFloat(q0.amtS),ok0=amt0>0&&lendOk(q0.lend,amt0);return t(Sht,{onClose:()=>sQuick(null),footer:o("div",{className:"f",style:{gap:10},children:[t("button",{onClick:()=>sQuick(null),className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),t("button",{disabled:!ok0,onClick:()=>{logOne({...q0,lend:lendOf(q0.lend,amt0),amount:amt0,merchant:(q0.merchant||"").trim()||"Unknown"});sQuick(null)},className:"f1 act98 tr",style:{padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:12,fontSize:14,fontWeight:600,opacity:ok0?1:.5},children:ok0?"Add "+fm(amt0,currency):"Add"})]}),children:(()=>{
      const q=quick,up=p2=>sQuick({...q,...p2}),viaCard=!!q.cardId,amt=parseFloat(q.amtS),okAmt=amt>0;
      const cd=q.cardId&&cards.find(x=>x.id===q.cardId),ac=!viaCard&&(accounts||[]).find(x=>x.id===q.accountId);
      const lbl=x=>t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",margin:"12px 0 6px"},children:x});
      const sel={width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'};
      return o(Fragment,{children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Log this transaction"}),
        t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 2px",lineHeight:1.5},children:"Will be added to "+(cd?"💳 "+cd.name+(cd.last4?" ··"+cd.last4:""):ac?"🏦 "+ac.name:"your expenses")+". Change anything below first."}),
        lbl("Merchant / description"),t("input",{value:q.merchant||"",onChange:e=>up({merchant:e.target.value}),style:{...sel,fontSize:15}}),
        o("div",{className:"f",style:{gap:10},children:[o("div",{className:"f1",children:[lbl("AMOUNT"),t("input",{value:q.amtS,inputMode:"decimal",onChange:e=>up({amtS:e.target.value.replace(/[^\d.]/g,"")}),style:{...sel,fontFamily:'var(--nf)'}})]}),o("div",{className:"f1",children:[lbl("DATE"),t("input",{type:"date",value:tsToYMD(q.date),onChange:e=>{const ts=lnFromYMD(e.target.value);if(ts)up({date:ts+12*36e5})},style:sel})]})]}),
        lbl("Category"),t(CatField,{value:q.category||"other",sub:q.subcategory,merchant:q.merchant,data,onChange:v=>up({category:v.category,subcategory:v.subcategory||undefined})}),
        lbl("Paid with"),
        o("div",{className:"f",style:{gap:6,background:c.sf2,borderRadius:12,padding:4},children:[["card","💳 Card"],["acc","🏦 Account"]].map(([k,l])=>{const on=(k==="card")===viaCard;return t("button",{key:k,onClick:()=>up(k==="card"?{cardId:q.cardId||cmpCardId||(cards[0]&&cards[0].id)||null}:{cardId:null}),disabled:k==="card"&&!cards.length||k==="acc"&&!(accounts||[]).length,className:"f1 act95 trt",style:{padding:"9px 0",borderRadius:9,border:"none",fontSize:13,fontWeight:on?600:400,background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td},children:l})})}),
        t("select",{value:viaCard?(q.cardId||""):(q.accountId||""),onChange:e=>up(viaCard?{cardId:e.target.value}:{accountId:e.target.value}),"aria-label":viaCard?"Card":"Account",style:{...sel,marginTop:8},children:viaCard?cards.map(x=>t("option",{key:x.id,value:x.id,children:"💳 "+x.name+(x.last4?" ··"+x.last4:"")})):(accounts||[]).map(x=>t("option",{key:x.id,value:x.id,children:"🏦 "+x.name}))}),
        t(LendPick,{data,total:amt||0,value:q.lend||null,onChange:lend=>up({lend})}),
        t("div",{style:{height:6}})]})})()})})(),
    man&&t(Sht,{onClose:()=>sMan(null),children:o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{marginBottom:14},children:[
        t("div",{style:{fontFamily:c.hf,fontSize:22},children:"Log transaction"}),
        t("button",{onClick:()=>sMan(null),style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",color:c.td},children:t(X,{size:16})})
      ]}),
      o("div",{style:{marginBottom:12},children:t(FI,{label:"Merchant / description",value:man.merchant,onChange:v=>sMan({...man,merchant:v}),placeholder:"e.g., Amazon"})}),
      o("div",{className:"g g2",style:{gap:10,marginBottom:12},children:[
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Amount"}),o("div",{className:"f ia",style:{gap:6,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:15},children:currency}),t("input",{type:"text",inputMode:"decimal",value:man.amount,onChange:e=>sMan({...man,amount:e.target.value.replace(/[^\d.]/g,"")}),style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--nf)'}})]})]}),
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Date"}),t("input",{type:"date",value:man.date,onChange:e=>sMan({...man,date:e.target.value}),style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]})
      ]}),
      o("div",{style:{marginBottom:12},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Category"}),t(CatField,{value:man.category,sub:man.subcategory,merchant:man.merchant,data,onChange:v=>sMan({...man,category:v.category,subcategory:v.subcategory||undefined})})]}),
      o("div",{style:{marginBottom:12},children:[
        t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Paid via"}),
        cards.length>0&&o("div",{className:"g g2",style:{gap:8,marginBottom:8},children:[
          t("button",{onClick:()=>sMan({...man,via:"account"}),className:"act95 tr",style:{padding:"9px 0",background:man.via==="account"?c.ac:c.sf2,color:man.via==="account"?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${man.via==="account"?c.ac:c.brs}`,borderRadius:10,fontSize:12,fontFamily:'var(--nf)'},children:"🏦 Account"}),
          t("button",{onClick:()=>sMan({...man,via:"card",cardId:man.cardId||(cards[0]&&cards[0].id)||null}),className:"act95 tr",style:{padding:"9px 0",background:man.via==="card"?c.ac:c.sf2,color:man.via==="card"?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${man.via==="card"?c.ac:c.brs}`,borderRadius:10,fontSize:12,fontFamily:'var(--nf)'},children:"💳 Card"})
        ]}),
        man.via==="card"?t("select",{value:man.cardId||"",onChange:e=>sMan({...man,cardId:e.target.value||null}),style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'},children:cards.map(cd=>t("option",{key:cd.id,value:cd.id,children:"💳 "+cd.name+(cd.last4?" ··"+cd.last4:"")}))}):t("select",{value:man.accountId||"",onChange:e=>sMan({...man,accountId:e.target.value||null}),style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'},children:(accounts||[]).map(a=>t("option",{key:a.id,value:a.id,children:(a.emoji?a.emoji+" ":"")+a.name}))})
      ]}),
      o("div",{style:{marginBottom:14},children:t(LendPick,{data,total:parseFloat(man.amount)||0,value:man.lend||null,onChange:lend=>sMan({...man,lend})})}),
      o("div",{style:{marginBottom:18},children:t(FI,{label:"Note (optional)",value:man.note,onChange:v=>sMan({...man,note:v}),placeholder:"e.g., from statement"})}),
      t("button",{disabled:!parseFloat(man.amount)||parseFloat(man.amount)<=0,onClick:saveManual,className:"w100 act98 tr",style:{padding:"14px 0",background:parseFloat(man.amount)?c.ac:c.sf2,color:parseFloat(man.amount)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(man.amount)?`Log ${fm(parseFloat(man.amount),currency)}`:"Enter an amount"})
    ]})}),
    verify&&(()=>{
      const ph=photoFor(verify.tx);
      const amt=parseFloat(verify.amount);
      const alt=verify.tx.alt;
      const zoom=verify.zoom||1;
      const setZoom=z=>sVerify(v=>({...v,zoom:Math.min(4,Math.max(1,+z.toFixed(2)))}));
      return t(Sht,{onClose:()=>sVerify(null),children:o(Fragment,{children:[
        o("div",{className:"f ia jb",style:{marginBottom:6},children:[
          t("div",{style:{fontFamily:c.hf,fontSize:22},children:"Check against the photo"}),
          t("button",{onClick:()=>sVerify(null),style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,width:30,height:30,display:"flex",alignItems:"center",justifyContent:"center",color:c.td},children:t(X,{size:16})})
        ]}),
        t("div",{style:{fontSize:12.5,color:c.td,marginBottom:14,lineHeight:1.5},children:verify.match?"This row already matches a logged expense. Compare it with the original to be sure the statement was read correctly.":"Zoom into the amount on the original and correct anything the reader got wrong before logging it."}),
        ph?o("div",{style:{marginBottom:14},children:[
          o("div",{className:"f ia jb",style:{marginBottom:6},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:(ph.label||"Source photo")}),
            o("div",{className:"f ia",style:{gap:6},children:[
              t("button",{onClick:()=>setZoom(zoom-0.5),disabled:zoom<=1,className:"act90 trt",style:{width:28,height:28,borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:zoom<=1?c.tm:c.tx,fontSize:15,lineHeight:1,padding:0},children:"−"}),
              t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,minWidth:34,textAlign:"center"},children:Math.round(zoom*100)+"%"}),
              t("button",{onClick:()=>setZoom(zoom+0.5),disabled:zoom>=4,className:"act90 trt",style:{width:28,height:28,borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:zoom>=4?c.tm:c.tx,fontSize:15,lineHeight:1,padding:0},children:"+"})
            ]})
          ]}),
          t("div",{style:{maxHeight:"42vh",overflow:"auto",borderRadius:12,border:`1px solid ${c.brs}`,background:"#000",WebkitOverflowScrolling:"touch"},children:t("img",{src:ph.preview,alt:"Statement photo",style:{width:100*zoom+"%",minWidth:"100%",display:"block"}})}),
          zoom===1&&t("div",{style:{fontSize:12,color:c.tm,marginTop:5},children:"Tap + to magnify, then scroll the image to find this row."})
        ]}):t("div",{style:{fontSize:12,color:c.tm,marginBottom:14},children:"No source photo is attached to this row."}),
        verify.tx.rawLine&&o("div",{style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",marginBottom:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Read as"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,wordBreak:"break-word"},children:verify.tx.rawLine})
        ]}),
        alt!=null&&o("div",{style:{marginBottom:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Which amount is on the photo?"}),
          o("div",{className:"g g2",style:{gap:8},children:[
            t("button",{onClick:()=>sVerify(v=>({...v,amount:String(verify.tx.amount)})),className:"act95 tr",style:{padding:"11px 6px",background:amt===verify.tx.amount?c.ac:c.sf2,color:amt===verify.tx.amount?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${amt===verify.tx.amount?c.ac:c.brs}`,borderRadius:11,fontSize:13.5,fontFamily:'var(--nf)',fontWeight:600},children:fm(verify.tx.amount,currency)}),
            t("button",{onClick:()=>sVerify(v=>({...v,amount:String(alt)})),className:"act95 tr",style:{padding:"11px 6px",background:amt===alt?c.ac:c.sf2,color:amt===alt?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${amt===alt?c.ac:c.brs}`,borderRadius:11,fontSize:13.5,fontFamily:'var(--nf)',fontWeight:600},children:fm(alt,currency)})
          ]}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.45},children:verify.tx.amtFix==="stripped3"?"A leading \"3\" was treated as the ₹ symbol and dropped. Pick the right-hand figure if that 3 is really part of the amount.":"The amount starts with a 3, which may actually be the ₹ symbol misread. Pick the right-hand figure if the 3 isn't part of the amount."})
        ]}),
        o("div",{style:{marginBottom:12},children:t(FI,{label:"Merchant / description",value:verify.merchant,onChange:v=>sVerify(x=>({...x,merchant:v})),placeholder:"e.g., Amazon"})}),
        o("div",{className:"g g2",style:{gap:10,marginBottom:14},children:[
          o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Amount"}),o("div",{className:"f ia",style:{gap:6,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:15},children:currency}),t("input",{type:"text",inputMode:"decimal",value:verify.amount,onChange:e=>sVerify(x=>({...x,amount:e.target.value.replace(/[^\d.]/g,"")})),style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--nf)'}})]})]}),
          o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Date"}),t("input",{type:"date",value:verify.date,onChange:e=>sVerify(x=>({...x,date:e.target.value})),style:{width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]})
        ]}),
        // Looks like an entry you already have: offer to make that entry agree with the statement.
        !verify.match&&(()=>{const r0=recon.find(r=>r.tx===verify.tx),g=r0&&gapOf.get(r0);if(!g||!g.exp)return null;
          const e=g.exp,a2=amt>0?amt:verify.tx.amount,d0=verify.date?parseAIDate(verify.date):null,ts=d0&&!isNaN(d0.getTime())?d0.getTime():verify.tx.date;
          const can=onPatchExpense&&!e.splitId&&(g.tag!=="WRONG CARD?"||cmpCardId);
          const lbl=g.tag==="AMOUNT DIFFERS"?`Update my entry to ${fm(a2,currency)}`:g.tag==="DATE DIFFERS"?`Move my entry to ${fmD(ts)}`:`Move my entry to ${cmpCard?cmpCard.name:"this card"}`;
          return o("div",{style:{background:(c.gd||c.co)+"1A",border:`1px solid ${(c.gd||c.co)}55`,borderRadius:14,padding:"12px 14px",marginBottom:14},children:[
            t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:g.tag.charAt(0)+g.tag.slice(1).toLowerCase().replace("?","")}),
            t("div",{style:{fontSize:13,color:c.td,marginTop:4,lineHeight:1.45},children:g.text}),
            o("div",{className:"f",style:{gap:8,marginTop:10,flexWrap:"wrap"},children:[
              can&&t("button",{onClick:()=>fixEntry(g,a2,ts),className:"act98 tr",style:{padding:"10px 14px",borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:AU?`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`:c.ac,color:AU?"#FFFFFF":(c.onAc||"#0a0a0a")},children:lbl}),
              onTx&&t("button",{onClick:()=>onTx(e),className:"act98 tr",style:{padding:"10px 14px",borderRadius:999,border:`1px solid ${c.brs}`,fontSize:13,fontWeight:500,background:c.sf2,color:c.td},children:"Open my entry"})]})]})})(),
        verify.match&&o("div",{style:{background:c.mt+"14",border:`1px solid ${c.mt}40`,borderRadius:12,padding:"10px 13px",marginBottom:14},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginBottom:4},children:"Matched logged expense"}),
          t("div",{style:{fontSize:12.5,color:c.tx},children:(verify.match.merchant||verify.match.note||co(verify.match.category).label)+" · "+fm(verify.match.amount,verify.match.currency||currency)}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:new Date(verify.match.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})}),
          amt>0&&Math.abs(amt-verify.match.amount)>0.01&&t("div",{style:{fontSize:12,color:c.co,marginTop:6,lineHeight:1.45},children:"Saving this amount will no longer match that expense — it will move back to Not logged so you can fix whichever one is wrong."})
        ]}),
        o("div",{className:"f",style:{gap:10},children:[
          t("button",{onClick:()=>sVerify(null),className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),
          t("button",{disabled:!(amt>0),onClick:()=>saveVerify(false),className:"f1 act98 tr",style:{padding:"13px 0",background:amt>0?c.ac:c.sf2,color:amt>0?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:"Mark checked"})
        ]}),
        !verify.match&&t("button",{disabled:!(amt>0),onClick:()=>saveVerify(true),className:"w100 act98 tr",style:{marginTop:10,padding:"13px 0",background:"transparent",color:amt>0?c.mt:c.tm,border:`1px solid ${amt>0?c.mt:c.brs}`,borderRadius:12,fontSize:14,fontWeight:600},children:amt>0?`Mark checked & log ${fm(amt,currency)}`:"Enter an amount"}),
        t("button",{onClick:()=>{removeParsedTx(verify.tx);sVerify(null)},className:"w100 act98 tr",style:{marginTop:10,padding:"12px 0",background:"transparent",color:c.co,border:"none",fontSize:14,fontWeight:500},children:"Remove this row from the check"})
      ]})});
    })()
  ]})
}

