// === UPI RECEIPT (iOS share-sheet Shortcut → clipboard → here) ===
// The "Add to Tracker Pro" Shortcut runs Apple's on-device "Extract Text from Image" on the
// receipt a UPI app shares (Kiwi, PhonePe, Google Pay…), puts UPI_MARK on the first line and
// copies the result. parseUPIReceipt turns that text into {amount, merchant, date, account hints}.
const UPI_MARK="#TRACKERPRO-UPI";
const UPI_BANKS=[["axis",/\baxis\b/i],["hdfc",/\bhdfc\b/i],["icici",/\bicici\b/i],["sbi",/\bsbi\b|state bank/i],["kotak",/\bkotak\b/i],["yes",/\byes\s*bank\b/i],["idfc",/\bidfc\b/i],["indusind",/\bindusind\b/i],["au",/\bau\s*(small|bank)\b/i],["federal",/\bfederal\b/i],["pnb",/\bpnb\b|punjab national/i],["bob",/\bbob\b|bank of baroda/i],["canara",/\bcanara\b/i],["union",/\bunion bank\b/i],["indian",/\bindian bank\b/i],["iob",/\biob\b|indian overseas/i],["rbl",/\brbl\b/i],["idbi",/\bidbi\b/i],["bandhan",/\bbandhan\b/i],["equitas",/\bequitas\b/i],["ujjivan",/\bujjivan\b/i],["dbs",/\bdbs\b/i],["hsbc",/\bhsbc\b/i],["sc",/standard chartered/i],["citi",/\bciti\b/i],["paytm",/paytm payments bank/i],["airtel",/airtel payments bank/i],["jupiter",/\bjupiter\b/i],["fi",/\bfederal\b/i]];
const UPI_MON={jan:0,feb:1,mar:2,apr:3,may:4,jun:5,jul:6,aug:7,sep:8,sept:8,oct:9,nov:10,dec:11};
const _upiNum=s=>{const v=parseFloat(String(s).replace(/,/g,""));return isFinite(v)?v:null};
// Lines that are UI chrome, never the payee name.
const UPI_CHROME=/^(paid to|to|from|send money|successful|success|completed|transaction successful|payment successful|paid successfully|need help\??|view history|share|done|upi id\b.*|upi transaction id|transaction id|google transaction id|utr\b.*|debited from|credited to|bank reference no.*|powered by.*|split expense|view details|check balance|transfer details|contact support)$/i;
function parseUPIReceipt(raw){
  if(!raw||typeof raw!=="string")return null;
  const marked=raw.includes(UPI_MARK);
  const txt=raw.replace(UPI_MARK,"").replace(/\r/g,"").replace(/[₹र₨]/g,"₹").replace(/(\d),[ \u00a0](\d{3})(?!\d)/g,"$1,$2");
  const lines=txt.split(/\n+/).map(l=>l.replace(/\s+/g," ").trim()).filter(Boolean);
  const flat=lines.join("\n");
  if(!lines.length)return null;
  const isUPI=marked||/\bupi\b|@[a-z]{2,}|phonepe|google pay|\bgpay\b|kiwi|paytm|bhim|paid to/i.test(flat);
  if(!isUPI)return null;
  let app=null;
  if(/phonepe/i.test(flat))app="PhonePe";else if(/google pay|\bgpay\b|google transaction id/i.test(flat))app="Google Pay";else if(/\bkiwi\b|@kiwi/i.test(flat))app="Kiwi";else if(/paytm/i.test(flat))app="Paytm";else if(/\bcred\b/i.test(flat))app="CRED";else if(/\bbhim\b/i.test(flat))app="BHIM";
  // ── Amount: prefer ₹/Rs-tagged numbers; else a line that's just a number (the big hero figure).
  let amount=null;
  const tagged=[...flat.matchAll(/(?:₹|\brs\.?|\binr)\s*(\d[\dOo,]*(?:\.[\dOo]{1,2})?)(?![\dOoA-Za-z])/gi)].map(m=>_upiNum(m[1].replace(/[Oo]/g,"0"))).filter(v=>v>0&&v<1e8);
  if(!tagged.length){const m=flat.match(/(?:^|\s)(\d[\d,]*(?:\.\d{1,2})?)\s*(?:₹|\brs\b\.?)/im);if(m){const v=_upiNum(m[1]);if(v>0&&v<1e8)tagged.push(v)}}
  if(tagged.length)amount=tagged[0];
  if(amount==null){for(const l of lines){const m=l.match(/^(?:[₹=*%&$#zZ]|rs\.?|inr)?\s*([\d]{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{1,7}(?:\.\d{1,2})?)\s*(?:\/-)?$/i);if(m){const v=_upiNum(m[1]);if(v>0&&v<1e8){amount=v;break}}}}
  // Still nothing: the figure sits right above "Send Money" / "Paid" / the status line on every layout.
  if(amount==null){for(let i=1;i<lines.length;i++){if(!/^(send money|paid|payment|completed|successful|success|received|transaction successful)/i.test(lines[i]))continue;const m=lines[i-1].match(/(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{1,7}(?:\.\d{1,2})?)\s*$/);if(m){const v=_upiNum(m[1]);if(v>0&&v<1e8){amount=v;break}}}}
  if(amount==null){const m=flat.match(/\bpaid\s+([\d,]+(?:\.\d{1,2})?)\b/i);if(m)amount=_upiNum(m[1])}
  // Big bold "50" is often read as "5O"; a stray symbol can stand in for ₹; or the figure shares a
  // line with "Send Money". Fix O→0 only inside a token that starts with a digit.
  const fixO=t2=>t2.replace(/[Oo]/g,"0");
  if(amount==null){for(const l of lines){const m=l.match(/^(?:[₹=*%&$#zZ€£¥<«~]|rs\.?|inr)?\s*(\d[\dOo]{0,6}(?:\.[\dOo]{1,2})?)\s*$/i);if(m){const v=_upiNum(fixO(m[1]));if(v>0&&v<1e8){amount=v;break}}}}
  if(amount==null){const m=flat.match(/(?:^|[\s₹=*%&$#zZ€£¥<«~])(\d[\dOo,]{0,9}(?:\.\d{1,2})?)\s+(?:send money|paid\b|payment successful|completed|successful)/im);if(m){const v=_upiNum(fixO(m[1]));if(v>0&&v<1e8)amount=v}}
  if(amount==null){const m=flat.match(/(?:^|\s)[₹*%&#$€£¥zZ<«~]\s?(\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|\d{1,7}(?:\.\d{1,2})?)(?=\s|$)/m);if(m){const v=_upiNum(m[1]);if(v>0&&v<1e8)amount=v}}
  // The big amount has no ₹ in the text: Apple's OCR often turns the ₹ into a digit glued to the
  // number (₹450 -> "7450" / "2450" / "3450"). That can't be told apart from a real ₹7,450 on one
  // line, so keep both readings: `alt` is the other one and the Add screen offers a one-tap switch.
  // Pick the shorter reading unless the receipt repeats the longer number somewhere else; a
  // stand-in symbol before the digits (* % = …) means the ₹ was read separately, so no doubt then.
  let alt=null;
  if(amount!=null&&!tagged.length){
    const ip=String(Math.trunc(amount)),dec=amount%1?String(amount.toFixed(2)).slice(-3):"";
    const pat=new RegExp("(^|[^\\d,.])("+ip.split("").join(",?")+"(?:\\.\\d{1,2})?)(?![\\d])","m");
    const hm=flat.match(pat),pre=hm?hm[1]:"";
    const stand=/[₹=*%&$#zZ€£¥<«~`{\[≥₺₽ƵFRT?]/.test(pre);
    if(hm&&!stand&&/^[237]\d{2,}$/.test(ip)&&ip[1]!=="0"&&hm[2][1]!==","){
      const a2=_upiNum(ip.slice(1)+dec);
      if(a2>0){
        const at=hm.index+hm[1].length,nums=[];
        for(const m of flat.matchAll(/\d[\d,]*(?:\.\d{1,2})?/g)){if(m.index===at)continue;const v=_upiNum(m[0]);if(v!=null)nums.push(v)}
        const seen=v=>nums.some(x=>Math.abs(x-v)<0.005);
        if(seen(amount)&&!seen(a2))alt=a2;
        else{alt=amount;amount=a2}
      }
    }
  }
  // ── Payee: inline "Paid to X" / "To X", else the line(s) after a "PAID TO"/"To" label.
  let merchant=null;
  const stop=l=>UPI_CHROME.test(l)||/@[a-z]/i.test(l)||/^[₹\d][\d,.\s]*$/.test(l)||/^(₹|rs\.?)\s*\d/i.test(l)||/\b(am|pm)\b/i.test(l)&&/\d/.test(l)||/^(upi|bank|savings|current|xx)/i.test(l)||/^\d{6,}$/.test(l.replace(/\s/g,""));
  for(let i=0;i<lines.length&&!merchant;i++){
    const l=lines[i];
    let m=l.match(/^(?:paid to|to|sent to|payment to|paying)\s*:?\s+(.+)$/i);
    if(m&&!/@/.test(m[1])&&!/^(you|self)$/i.test(m[1])){merchant=m[1].replace(/\s+[₹].*$/,"").trim();break}
    if(/^(paid to|to|sent to|payment to)\s*:?$/i.test(l)){const parts=[];for(let j=i+1;j<lines.length&&parts.length<4;j++){if(stop(lines[j]))break;parts.push(lines[j])}if(parts.length)merchant=parts.join(" ")}
  }
  if(!merchant){const m=flat.match(/paid\s+(?:₹|rs\.?)?\s*[\d,.]+\s+to\s+([^\n]+?)(?:\s+(?:using|via|on|from|with)\b|[\n.]|$)/i);if(m)merchant=m[1].trim()}
  if(merchant){merchant=merchant.replace(/\s*(✓|✔).*$/,"").replace(/[|•·]+$/,"").trim();if(merchant===merchant.toUpperCase()&&/[A-Z]/.test(merchant))merchant=merchant.toLowerCase().replace(/\b([a-z])/g,(x)=>x.toUpperCase());if(merchant.length>80)merchant=merchant.slice(0,80)}
  // ── Payee UPI ID: the first VPA that isn't under a "From"/"Debited" heading.
  let vpa=null;{let fromCtx=false;for(const l of lines){if(/^(from|debited from)\b/i.test(l))fromCtx=true;else if(/^(to|paid to)\b/i.test(l))fromCtx=false;const m=l.match(/([a-z0-9._\-]{2,}@[a-z][a-z0-9]{1,})/i);if(m&&!fromCtx){vpa=m[1].toLowerCase();break}}}
  // ── Date & time.
  let date=null,hasTime=false;
  {const tm=flat.match(/\b(\d{1,2})[:.](\d{2})\s*([ap])\.?\s*m\b/i)||flat.match(/\b([01]?\d|2[0-3]):([0-5]\d)\b(?!\s*[ap]m)/i);
   let y=null,mo=null,dd=null;
   let m=flat.match(/\b([a-z]{3,9})\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/i);
   if(m&&UPI_MON[m[1].slice(0,3).toLowerCase()]!=null){mo=UPI_MON[m[1].slice(0,3).toLowerCase()];dd=+m[2];y=+m[3]}
   if(y==null){m=flat.match(/\b(\d{1,2})(?:st|nd|rd|th)?\s+([a-z]{3,9})\.?,?\s+(\d{4})\b/i);if(m&&UPI_MON[m[2].slice(0,3).toLowerCase()]!=null){dd=+m[1];mo=UPI_MON[m[2].slice(0,3).toLowerCase()];y=+m[3]}}
   if(y==null){m=flat.match(/\b(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})\b/);if(m){dd=+m[1];mo=+m[2]-1;y=+m[3];if(y<100)y+=2000}}
   if(y!=null&&mo>=0&&mo<12&&dd>=1&&dd<=31){const dt=new Date(y,mo,dd,12,0,0,0);if(tm){let h=+tm[1];const mi=+tm[2];if(tm[3]){const pm=/p/i.test(tm[3]);if(h===12)h=pm?12:0;else if(pm)h+=12}if(h<24&&mi<60){dt.setHours(h,mi,0,0);hasTime=true}}date=dt.getTime();if(date>Date.now()+864e5)date=null}
  }
  // ── Paying account: bank name + trailing digits of the masked number.
  let bank=null,last4=null;
  {const acLines=lines.filter(l=>/bank|savings|current|account|a\/c|credit card|debit|xx|[•*·]{2,}|rupay|wallet/i.test(l));
   const scan=acLines.join("\n");
   for(const[k,re]of UPI_BANKS){if(re.test(scan)){bank=k;break}}
   const mm=scan.match(/(?:[xX•*·]{2,}|a\/c\s*(?:no\.?)?\s*)\s*(\d{3,})/i)||scan.match(/\b(?:bank|card)\b[^\n\d]{0,20}(\d{4})\b/i);
   if(mm)last4=mm[1].slice(-4);}
  const acTxt=lines.filter(l=>/bank|savings|current|account|a\/c|credit|debit|xx|[•*·]{2,}|rupay|wallet/i.test(l)).join("\n");
  const fromBank=/savings|current|a\/c|\baccount\b/i.test(acTxt)||(!!bank&&!/credit/i.test(acTxt)&&/bank/i.test(acTxt));
  const credit=!fromBank&&/credit\s*card|rupay\s*credit|\bcredit\b|\bcc\b/i.test(acTxt);
  const ref=(flat.match(/(?:upi\s*(?:transaction|txn|ref(?:erence)?)\s*(?:id|no\.?)?|utr(?:\s*(?:no\.?|number))?)\s*:?\s*\n?\s*([A-Z0-9]{9,})/i)||[])[1]||null;
  const status=/\bfailed\b|\bdeclined\b/i.test(flat)?"failed":/\bpending\b|\bprocessing\b/i.test(flat)?"pending":"ok";
  if(amount==null&&!merchant&&!(marked&&vpa))return null;
  return{amount,alt,merchant,vpa,date,hasTime,bank,last4,credit,fromBank,ref,app,status,marked,raw:txt.trim().slice(0,2000)};
}
// Where the payment came from: score cards & accounts on last-4 and bank name. Falls back to
// what you picked last time for this same bank+last4 (remembered on save).
const UPI_ACC_K="etp-upi-accmap";
function upiAccKey(r){return r&&(r.bank||r.last4)?(r.bank||"")+"|"+(r.last4||""):null}
function upiMatchAccount(r,accounts,cards,expenses){
  if(!r)return null;
  const noCards=!!r.fromBank;
  const k=upiAccKey(r);
  if(k){try{const mp=JSON.parse(localStorage.getItem(UPI_ACC_K)||"{}")[k];if(mp){if(mp.cardId&&!noCards&&(cards||[]).some(x=>x.id===mp.cardId))return{cardId:mp.cardId};if(mp.accountId&&!r.credit&&(accounts||[]).some(x=>x.id===mp.accountId))return{accountId:mp.accountId}}}catch(e){}}
  const bre=r.bank?(UPI_BANKS.find(b=>b[0]===r.bank)||[])[1]:null;
  const sc=(nm,l4)=>{let s=0;const n=String(nm||"");if(r.last4&&(l4===r.last4||n.includes(r.last4)))s+=10;if(bre&&bre.test(n))s+=4;return s};
  let best=null;
  if(!noCards)for(const cd of (cards||[])){let s=sc(cd.name+" "+(cd.bank||""),cd.last4);if(s>0&&r.credit&&cd.type==="credit")s+=3;if(s>0&&!r.credit&&cd.type==="credit")s-=3;if(s>=4&&(!best||s>best.s))best={s,cardId:cd.id}}
  const banks=(accounts||[]).filter(ac=>ac.type!=="cash");
  if(!r.credit)for(const ac of banks){let s=sc(ac.name+" "+(ac.bank||""),ac.last4);if(s>0)s+=2;if(s>=4&&(!best||s>best.s))best={s,accountId:ac.id}}
  if(best)return best.cardId?{cardId:best.cardId}:{accountId:best.accountId};
  if(noCards){
    if(banks.length===1)return{accountId:banks[0].id};
    let last=null;for(const e of (expenses||[])){if(e.source==="upi"&&e.accountId&&!e.cardId&&banks.some(a=>a.id===e.accountId)&&(!last||e.date>last.date))last=e}
    if(last)return{accountId:last.accountId};
    return{accountId:null};
  }
  return null;
}
function upiRememberAccount(r,sel){const k=upiAccKey(r);if(!k||!sel)return;if(r.fromBank&&sel.cardId)return;try{const all=JSON.parse(localStorage.getItem(UPI_ACC_K)||"{}");all[k]=sel;localStorage.setItem(UPI_ACC_K,JSON.stringify(all))}catch(e){}}
// A stable id for "have I logged this receipt already?": the UPI reference if the receipt has
// one, else amount + payee + minute.
function upiRefOf(r){if(!r)return null;if(r.ref)return"upi:"+r.ref;if(r.amount&&r.date&&r.hasTime)return"upi:"+r.amount+"|"+String(r.merchant||r.vpa||"").toLowerCase()+"|"+Math.floor(r.date/6e4);return null}

function ab(acc,exp,openingBalances){const obs=(openingBalances||[]).filter(ob=>ob.accountId===acc.id).sort((a,b)=>b.date-a.date);const latestOb=obs[0]||null;const baseDate=latestOb?ds(new Date(latestOb.date)):0;let b=latestOb?latestOb.amount:(acc.opening||0);for(const e of exp){if(e.accountId!==acc.id)continue;if(e.archived)continue;if(e.date<baseDate)continue;if(e.type==="card-payment"){b-=e.amount;continue}if(e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement")b+=e.amount;else b-=e.amount}return b}
// Balance for an account as of a point in time — same rule as ab(), but only counting transactions/reconciles known by cutoffTs.
function abAsOf(acc,allExp,openingBalances,cutoffTs){const past=(allExp||[]).filter(e=>e.date<=cutoffTs);const obs=(openingBalances||[]).filter(ob=>ob.date<=cutoffTs);return ab(acc,past,obs)}
// Returns outstanding balance for a reconciled credit card: reconciledAmount + new charges - new payments.
// Returns null if card has never been reconciled (caller falls back to cc() data).
function cardBal(card,expenses,cardOBs){const obs=(cardOBs||[]).filter(ob=>ob.cardId===card.id).sort((a,b)=>b.date-a.date);const ob=obs[0]||null;if(!ob)return null;let bal=ob.amount;for(const e of expenses){if(e.cardId!==card.id||e.archived||e.date<ob.cycleDate)continue;if(e.type==="card-payment"||e.type==="reimbursement")bal-=e.amount;else bal+=e.amount}return Math.max(0,bal)}
// Reimbursed portion of an expense — that money came back, so spending stats must not count it
const rbAmt=e=>e&&e.type==="expense"&&e.reimbursedBy?Math.min(e.amount,e.reimbursedAmount!=null?e.reimbursedAmount:e.amount):0;
// Portion of an expense lent to people in the Lending Diary — it comes back, so it isn't the user's own spending.
const lentAmt=e=>e&&e.type==="expense"&&Array.isArray(e.lends)?Math.min(e.amount,e.lends.reduce((s,l)=>s+(Number(l.amount)||0),0)):0;
const netAmt=e=>e&&e.type==="expense"?Math.max(0,e.amount-rbAmt(e)-lentAmt(e)):(e?e.amount:0);
