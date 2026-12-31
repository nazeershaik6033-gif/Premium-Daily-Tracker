// === STATEMENT FILE STORAGE (IndexedDB — keeps large PDFs out of localStorage) ===
const _IDB="etp-files",_IST="stmtFiles";
function _idb(){return new Promise((res,rej)=>{try{const r=indexedDB.open(_IDB,1);r.onupgradeneeded=()=>{if(!r.result.objectStoreNames.contains(_IST))r.result.createObjectStore(_IST)};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)}catch(e){rej(e)}})}
async function idbPutFile(k,blob){const db=await _idb();return new Promise((res,rej)=>{const tx=db.transaction(_IST,"readwrite");tx.objectStore(_IST).put(blob,k);tx.oncomplete=()=>res(k);tx.onerror=()=>rej(tx.error)})}
async function idbGetFile(k){const db=await _idb();return new Promise((res,rej)=>{const tx=db.transaction(_IST,"readonly");const rq=tx.objectStore(_IST).get(k);rq.onsuccess=()=>res(rq.result);rq.onerror=()=>rej(rq.error)})}
async function idbDelFile(k){try{const db=await _idb();return new Promise((res,rej)=>{const tx=db.transaction(_IST,"readwrite");tx.objectStore(_IST).delete(k);tx.oncomplete=()=>res();tx.onerror=()=>rej(tx.error)})}catch(e){}}
async function idbOpenFile(k){try{const b=await idbGetFile(k);if(!b)return false;const u=URL.createObjectURL(b);window.open(u,"_blank");setTimeout(()=>URL.revokeObjectURL(u),60000);return true}catch(e){return false}}

// === BACKUP HELPERS (embed statement PDFs into the JSON backup) ===
function _blobToDataUrl(b){return new Promise((res,rej)=>{const r=new FileReader();r.onload=()=>res(r.result);r.onerror=()=>rej(r.error);r.readAsDataURL(b)})}
function _dataUrlToBlob(u){const i=u.indexOf(",");const head=u.slice(0,i),b64=u.slice(i+1);const mime=(head.match(/:(.*?);/)||[])[1]||"application/pdf";const bin=atob(b64),arr=new Uint8Array(bin.length);for(let j=0;j<bin.length;j++)arr[j]=bin.charCodeAt(j);return new Blob([arr],{type:mime})}
async function collectStmtFiles(stmts){const out={};for(const s of (stmts||[])){if(s&&s.fileId&&!out[s.fileId]){try{const b=await idbGetFile(s.fileId);if(b)out[s.fileId]={name:s.fileName||"statement.pdf",type:b.type||"application/pdf",dataUrl:await _blobToDataUrl(b)}}catch(e){}}}return out}
// Runs `fn` over `items` with at most `limit` in flight at once. A large
// backup can carry hundreds of embedded files; writing them to IndexedDB one
// at a time made restore slow. Unbounded Promise.all instead would open
// hundreds of IndexedDB connections at once, so cap it.
async function _pAll(items,limit,fn){let i=0;const workers=Array.from({length:Math.min(limit,items.length)},async()=>{while(i<items.length){const idx=i++;await fn(items[idx],idx)}});await Promise.all(workers)}
async function restoreStmtFiles(map){if(!map)return;const keys=Object.keys(map);await _pAll(keys,8,async k=>{try{const f=map[k];if(f&&f.dataUrl)await idbPutFile(k,_dataUrlToBlob(f.dataUrl))}catch(e){}})}
// === EXPENSE PHOTO STORAGE (IndexedDB — keeps receipt images out of the localStorage quota) ===
async function collectPhotoFiles(expenses){const out={};for(const e of (expenses||[])){for(const p of ((e&&e.photos)||[])){if(p&&p.id&&!p.data&&!out[p.id]){try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"photo.jpg",type:b.type||"image/jpeg",dataUrl:await _blobToDataUrl(b)}}catch(err){}}}}return out}
async function collectLedgerPhotoFiles(ledger){const out={};for(const p2 of (ledger||[])){const refs=[...(p2.photo?[p2.photo]:[]),...((p2.entries||[]).flatMap(en=>en.photos||[]))];for(const p of refs){if(p&&p.id&&!p.data&&!out[p.id]){try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"photo.jpg",type:b.type||"image/jpeg",dataUrl:await _blobToDataUrl(b)}}catch(err){}}}}return out}
async function collectThreadNoteFiles(threads){const out={};for(const th of (threads||[])){for(const n of ((th&&th.notes)||[])){for(const p of [...((n&&n.photos)||[]),...((n&&n.files)||[])]){if(p&&p.id&&!p.data&&!out[p.id]){try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"file",type:b.type||"application/octet-stream",dataUrl:await _blobToDataUrl(b)}}catch(err){}}}}}return out}
async function collectLasPhotoFiles(las){const out={};for(const p of ((las&&las.docs)||[])){if(p&&p.id&&!p.data&&!out[p.id]){try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"doc.jpg",type:b.type||"image/jpeg",dataUrl:await _blobToDataUrl(b)}}catch(err){}}}return out}
// Loan documents (Loan > Documents tab) live in IndexedDB as "lndoc_" files; the loan only keeps {id,name,size,type}.
async function collectLoanDocFiles(loans){const out={};for(const L of (loans||[])){for(const p of ((L&&L.docs)||[])){if(p&&p.id&&!p.data&&!out[p.id]){try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"document",type:b.type||p.type||"application/octet-stream",dataUrl:await _blobToDataUrl(b)}}catch(err){}}}}return out}
async function collectPayslipFiles(ps){
  const out={};
  for(const s of ((ps&&ps.slips)||[]))for(const p of [s.photo,s.file]){if(!p||!p.id||p.data)continue;
    try{const b=await idbGetFile(String(p.id));if(b)out[p.id]={name:p.name||"payslip",type:b.type||p.type,dataUrl:await _blobToDataUrl(b)}}catch(err){}}
  return out;
}
// Small choices kept in localStorage outside the main data (theme, saved searches, lesson progress, loan interest toggle). Raw strings, so nothing is reinterpreted.
const BK_PREF_KEYS={theme:"etp-theme",searchSaved:"etp-search-saved",lessonsRead:"etp-lessons-read",lnIncInt:"etp-ln-incint"};
function backupPrefs(){const o={};for(const[k,key]of Object.entries(BK_PREF_KEYS)){try{const v=localStorage.getItem(key);if(v!=null)o[k]=v}catch(e){}}return o}
function restorePrefs(p){if(!p||typeof p!=="object")return;for(const[k,key]of Object.entries(BK_PREF_KEYS)){if(typeof p[k]==="string"){try{localStorage.setItem(key,p[k])}catch(e){}}}}
// Data fields that older backups did not carry: restored only when the file has them, so an old backup never blanks them.
const BK_LATE_KEYS=["openingBalances","financeProfile","upcomingExpenses","alertThreshold","expensePlans","investmentPlans","reminderEnabled","reminderTime","incomeTracker","payslips"];
function usePhotoSrc(photos){const[map,sMap]=useState({});useEffect(()=>{let live=true;(async()=>{const need=(photos||[]).filter(p=>p&&p.id&&!p.data&&!map[p.id]);if(!need.length)return;const m={};for(const p of need){try{const b=await idbGetFile(String(p.id));if(b)m[p.id]=await _blobToDataUrl(b)}catch(e){}}if(live&&Object.keys(m).length)sMap(mm=>({...mm,...m}))})();return()=>{live=false}},[photos]);return p=>(p&&p.data)||map[p&&p.id]||null}
function buildBackupObj(dd) {
  let sidebarOrder = null;
  try {
    const s = localStorage.getItem(SB_ORDER_KEY);
    if (s) sidebarOrder = JSON.parse(s);
  } catch (e) {}
  return {
    version: "v3.2",
    exportedAt: new Date().toISOString(),
    expenses: dd.expenses,
    recurring: dd.recurring,
    accounts: dd.accounts,
    profiles: dd.profiles,
    cards: dd.cards || [],
    cardStatements: dd.cardStatements || [],
    bills: dd.bills || [],
    goals: dd.goals || [],
    budgetLoans: dd.budgetLoans || [],
    ledger: dd.ledger || [],
    categoryBudgets: dd.categoryBudgets || {},
    monthlyRestrictionLogs: dd.monthlyRestrictionLogs || [],
    investments: dd.investments || [],
    planThreshold: dd.planThreshold ?? null,
    monthEndRule: dd.monthEndRule || null,
    customExpenseCategories: dd.customExpenseCategories || [],
    customIncomeCategories: dd.customIncomeCategories || [],
    categoryOverrides: dd.categoryOverrides || {},
    categoryOrder: dd.categoryOrder || { expense: [], income: [] },
    sidebarOrder,
    myQuotes: dd.myQuotes || [],
    favLessons: dd.favLessons || [],
    summary: dd.summary || {},
    budget: dd.budget,
    budgetPeriod: dd.budgetPeriod,
    morningEnabled: dd.morningEnabled || false,
    morningTime: dd.morningTime || "08:00",
    eveningEnabled: dd.eveningEnabled || false,
    eveningTime: dd.eveningTime || "21:00",
    currency: dd.currency,
    monthStartDay: dd.monthStartDay,
    fontSize: dd.fontSize || "medium",
    fontPrefs: dd.fontPrefs || null,
    aiProvider: gProv(),
    aiModel: gMdl() || null,
    merchantRules: dd.merchantRules || {},
    debtPlan: dd.debtPlan || null,
    homeShortcuts: dd.homeShortcuts || null,
    homeGroups: dd.homeGroups || null,
    las: dd.las || null,
    varExpensePlans: dd.varExpensePlans || {},
    varIncomePlans: dd.varIncomePlans || {},
    varSavingsPlans: dd.varSavingsPlans || {},
    advStats: dd.advStats || {},
    calculators: dd.calculators || {},
    groceryCategories: dd.groceryCategories || GROC_CATS_DEFAULT,
    grocerySubDefaults: dd.grocerySubDefaults || {},
    groceryStores: dd.groceryStores || [],
    groceryDefaultStore: dd.groceryDefaultStore || "",
    priceWatch: dd.priceWatch || PW_DEFAULT,
    threads: dd.threads || [],
    threadGroups: dd.threadGroups || [],
    wealthStmt: dd.wealthStmt || {},
    groceryPlan: dd.groceryPlan || { staples: [], lists: {} },
    loanTracker: dd.loanTracker || [],
    goalInvest: dd.goalInvest || [],
    bankStmts: dd.bankStmts || [],
    zjournal: dd.zjournal || null,
    thresholdRules: dd.thresholdRules || [],
    netWorthSnapshots: dd.netWorthSnapshots || [],
    savingsPots: dd.savingsPots || [],
    savingsAuto: dd.savingsAuto || null,
    savingsTarget: dd.savingsTarget ?? null,
    openingBalances: dd.openingBalances || [],
    financeProfile: dd.financeProfile || null,
    upcomingExpenses: dd.upcomingExpenses || [],
    alertThreshold: dd.alertThreshold ?? null,
    expensePlans: dd.expensePlans || [],
    investmentPlans: dd.investmentPlans || [],
    reminderEnabled: dd.reminderEnabled || false,
    reminderTime: dd.reminderTime || "21:00",
    incomeTracker: dd.incomeTracker || {},
    payslips: dd.payslips || PS0,
    prefs: backupPrefs()
  };
}
async function buildBackupJSON(dd,withFiles=true){const j=buildBackupObj(dd);if(withFiles){try{j.statementFiles=await collectStmtFiles(j.cardStatements)}catch(e){j.statementFiles={}}try{j.expensePhotos=await collectPhotoFiles(j.expenses)}catch(e){j.expensePhotos={}}try{j.ledgerPhotos=await collectLedgerPhotoFiles(j.ledger)}catch(e){j.ledgerPhotos={}}try{j.lasPhotos=await collectLasPhotoFiles(j.las)}catch(e){j.lasPhotos={}}try{j.threadFiles=await collectThreadNoteFiles(j.threads)}catch(e){j.threadFiles={}}try{j.loanDocFiles=await collectLoanDocFiles(j.loanTracker)}catch(e){j.loanDocFiles={}}
  try{j.payslipFiles=await collectPayslipFiles(j.payslips)}catch(e){j.payslipFiles={}}}return JSON.stringify(j,null,2)}
async function gdUpload(json){const token=localStorage.getItem("gd_token");if(!token)throw new Error("Not connected to Google Drive");const fname=`expense-backup-${new Date().toISOString().slice(0,10)}.json`;const meta=JSON.stringify({name:fname,mimeType:"application/json"});const form=new FormData();form.append("metadata",new Blob([meta],{type:"application/json"}));form.append("file",new Blob([json],{type:"application/json"}));const res=await fetch("https://www.googleapis.com/upload/drive/v3/files?uploadType=multipart",{method:"POST",headers:{Authorization:"Bearer "+token},body:form});if(!res.ok){const txt=await res.text().catch(()=>res.status);throw new Error("Upload failed ("+res.status+"): "+txt)}}

// === CSV EXPORT (card transactions) ===
function _csvEsc(v){v=v==null?"":String(v);return /[",\n\r]/.test(v)?'"'+v.replace(/"/g,'""')+'"':v}
function dlCSV(filename,rows){const csv=rows.map(r=>r.map(_csvEsc).join(",")).join("\r\n");const blob=new Blob(["﻿"+csv],{type:"text/csv;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
function dlTxt(filename,text){const blob=new Blob([text],{type:"text/plain;charset=utf-8"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000)}
// === Shared transaction export (Excel + PDF) ===
function _htmlEsc(s){return String(s==null?"":s).replace(/[&<>]/g,ch=>({"&":"&amp;","<":"&lt;",">":"&gt;"}[ch]))}
function _safeName(s){return String(s||"transactions").replace(/[^a-zA-Z0-9]+/g,"_").replace(/^_+|_+$/g,"")||"transactions"}
function _txnExportRows(items,accounts,currency){return (items||[]).map(e=>{const cat=co(e.category);const acc=(accounts||[]).find(a=>a.id===e.accountId);const isCredit=e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement";const isPay=e.type==="card-payment";const amt=isCredit?e.amount:-e.amount;return{date:new Date(e.date).toLocaleDateString("en-CA"),time:e.hasTime?fmT(e.date):"",type:isPay?"payment":(e.type||"expense"),merchant:e.merchant||e.payee||cat.label||"",category:cat.label||e.category||"",account:acc?acc.name:"",amount:amt,currency:e.currency||currency,note:e.note||""}})}
function exportTxnsXlsx(title,items,accounts,currency){const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}const rows=_txnExportRows(items,accounts,currency).map(r=>({Date:r.date,Time:r.time,Type:r.type,"Merchant / Payee":r.merchant,Category:r.category,Account:r.account,Amount:r.amount,Currency:r.currency,Note:r.note}));const ws=X.utils.json_to_sheet(rows),wb=X.utils.book_new();X.utils.book_append_sheet(wb,ws,"Transactions");X.writeFile(wb,_safeName(title)+".xlsx")}
function _printHTML(html){try{const ifr=document.createElement("iframe");ifr.setAttribute("aria-hidden","true");ifr.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0;opacity:0;";document.body.appendChild(ifr);const doc=ifr.contentWindow.document;doc.open();doc.write(html);doc.close();const cleanup=()=>{setTimeout(()=>{try{ifr.remove()}catch(e){}},2000)};try{ifr.contentWindow.onafterprint=cleanup}catch(e){}setTimeout(()=>{try{ifr.contentWindow.focus();ifr.contentWindow.print()}catch(e){}cleanup()},400)}catch(e){alert("Couldn't open the print view: "+(e&&e.message||e))}}
function exportTxnsPdf(title, items, accounts, currency) {
  const rows = _txnExportRows(items, accounts, currency);
  let total = 0;
  for (const r of rows) total += r.amount;
  const fmt = n =>
    (currency || "") +
    Number(n || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const now = new Date().toLocaleString("en-US");
  const body = rows
    .map(
      r =>
        `<tr><td>${_htmlEsc(r.date + (r.time ? " " + r.time : ""))}</td><td>${_htmlEsc(r.merchant)}</td><td>${_htmlEsc(r.category)}</td><td>${_htmlEsc(r.type)}</td><td>${_htmlEsc(r.account)}</td><td class="r ${r.amount < 0 ? "neg" : "pos"}">${fmt(r.amount)}</td><td>${_htmlEsc(r.note)}</td></tr>`
    )
    .join("");
  const html = `<!doctype html><html><head><meta charset="utf-8"><title>${_htmlEsc(title || "Transactions")}</title><style>*{box-sizing:border-box}body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:18px;margin:0 0 2px}.sub{color:#666;font-size:11px;margin-bottom:14px}.summary{display:flex;gap:26px;margin-bottom:14px;font-size:12px}.summary b{font-size:14px}table{width:100%;border-collapse:collapse}th,td{text-align:left;padding:7px 8px;border-bottom:1px solid #e6e6e6;vertical-align:top}th{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#555;border-bottom:2px solid #999}td.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td.neg{color:#b3261e}td.pos{color:#1a7f37}tfoot td{font-weight:700;border-top:2px solid #999}@media print{body{margin:12mm}tr{break-inside:avoid}}</style></head><body><h1>${_htmlEsc(title || "Transactions")}</h1><div class="sub">Exported ${_htmlEsc(now)} · Expense Tracker Pro</div><div class="summary"><div>Transactions <b>${rows.length}</b></div><div>Net total <b>${fmt(total)}</b></div></div><table><thead><tr><th>Date</th><th>Merchant / Payee</th><th>Category</th><th>Type</th><th>Account</th><th class="r">Amount</th><th>Note</th></tr></thead><tbody>${body || '<tr><td colspan="7">No transactions.</td></tr>'}</tbody><tfoot><tr><td colspan="5">Net total</td><td class="r ${total < 0 ? "neg" : "pos"}">${fmt(total)}</td><td></td></tr></tfoot></table></body></html>`;
  _printHTML(html);
}
function _dlBlob(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000)}
// Renders a receipt-style statement as a PNG (canvas-drawn, no external libs) and shares/downloads it.
function exportTxnsImage(title,items,accounts,currency){
  const rows=_txnExportRows(items,accounts,currency);
  let total=0;for(const r of rows)total+=r.amount;
  const fmt=n=>(currency||"")+Number(n||0).toLocaleString(numLoc(currency),{minimumFractionDigits:2,maximumFractionDigits:2});
  const W=720,PAD=28,ROWH=42,HEADH=124,FOOTH=56;
  const H=HEADH+Math.max(rows.length,1)*ROWH+FOOTH;
  const dpr=Math.min(2,window.devicePixelRatio||1);
  const cv=document.createElement("canvas");cv.width=W*dpr;cv.height=H*dpr;
  const x=cv.getContext("2d");x.scale(dpr,dpr);
  x.fillStyle="#ffffff";x.fillRect(0,0,W,H);
  x.fillStyle="#111111";x.font="700 22px -apple-system,Segoe UI,Roboto,Helvetica,Arial";
  x.fillText(title||"Transactions",PAD,40);
  x.fillStyle="#666666";x.font="12px -apple-system,Segoe UI,Roboto,Helvetica,Arial";
  x.fillText(`Exported ${new Date().toLocaleString("en-US")} · Expense Tracker Pro`,PAD,60);
  x.font="600 13px -apple-system,Segoe UI,Roboto,Helvetica,Arial";x.fillStyle="#111";
  x.fillText(`${rows.length} transaction${rows.length===1?"":"s"}`,PAD,86);
  x.textAlign="right";x.fillStyle=total<0?"#b3261e":"#1a7f37";
  x.fillText("Net total "+fmt(total),W-PAD,86);x.textAlign="left";
  let y=HEADH;
  x.strokeStyle="#999";x.lineWidth=1;x.beginPath();x.moveTo(PAD,y-16);x.lineTo(W-PAD,y-16);x.stroke();
  x.font="700 10px -apple-system,Segoe UI,Roboto,Helvetica,Arial";x.fillStyle="#555";
  x.fillText("DATE",PAD,y);x.fillText("MERCHANT / CATEGORY",PAD+72,y);
  x.textAlign="right";x.fillText("AMOUNT",W-PAD,y);x.textAlign="left";
  y+=12;x.strokeStyle="#ccc";x.beginPath();x.moveTo(PAD,y);x.lineTo(W-PAD,y);x.stroke();y+=24;
  if(!rows.length){x.font="13px -apple-system,Segoe UI,Roboto,Helvetica,Arial";x.fillStyle="#999";x.fillText("No transactions.",PAD,y);y+=ROWH;}
  rows.forEach((r,i)=>{
    if(i%2===1){x.fillStyle="#f7f7f7";x.fillRect(PAD-8,y-18,W-2*(PAD-8),ROWH-4);}
    x.fillStyle="#111";x.font="12px -apple-system,Segoe UI,Roboto,Helvetica,Arial";
    x.fillText(r.date,PAD,y);
    x.fillText((r.merchant||r.category||"—").slice(0,28),PAD+72,y);
    x.fillStyle="#888";x.font="10px -apple-system,Segoe UI,Roboto,Helvetica,Arial";
    x.fillText((r.category||"").slice(0,26),PAD+72,y+13);
    x.font="600 12px -apple-system,Segoe UI,Roboto,Helvetica,Arial";
    x.fillStyle=r.amount<0?"#b3261e":"#1a7f37";
    x.textAlign="right";x.fillText(fmt(r.amount),W-PAD,y);x.textAlign="left";
    y+=ROWH;
  });
  x.strokeStyle="#999";x.beginPath();x.moveTo(PAD,y-8);x.lineTo(W-PAD,y-8);x.stroke();
  x.font="700 14px -apple-system,Segoe UI,Roboto,Helvetica,Arial";x.fillStyle=total<0?"#b3261e":"#1a7f37";
  x.textAlign="right";x.fillText("Net "+fmt(total),W-PAD,y+18);x.textAlign="left";
  cv.toBlob(blob=>{
    if(!blob){alert("Couldn't render the image.");return}
    const fname=_safeName(title)+".png";
    const file=new File([blob],fname,{type:"image/png"});
    if(navigator.share&&navigator.canShare&&navigator.canShare({files:[file]})){
      navigator.share({files:[file],title:title||"Transactions"}).catch(e=>{if(e&&e.name!=="AbortError")_dlBlob(blob,fname)});
    }else{_dlBlob(blob,fname)}
  },"image/png");
}
function resizeImg(file,maxDim=1200,quality=0.72){return new Promise((res,rej)=>{const rd=new FileReader();rd.onload=()=>{const img=new Image();img.onload=()=>{try{let w=img.width,h=img.height;if(w>h&&w>maxDim){h=Math.round(h*maxDim/w);w=maxDim}else if(h>=w&&h>maxDim){w=Math.round(w*maxDim/h);h=maxDim}const cv=document.createElement("canvas");cv.width=w;cv.height=h;cv.getContext("2d").drawImage(img,0,0,w,h);res(cv.toDataURL("image/jpeg",quality))}catch(e){res(rd.result)}};img.onerror=()=>res(rd.result);img.src=rd.result};rd.onerror=rej;rd.readAsDataURL(file)})}
function cpTxt(text){try{navigator.clipboard.writeText(text)}catch(e){try{const ta=document.createElement("textarea");ta.value=text;document.body.appendChild(ta);ta.select();document.execCommand("copy");document.body.removeChild(ta)}catch(e2){}}}
// Copy / download actions shown under an AI response
function MsgActions({text}){
  const[done,sDone]=useState(false);
  const copy=()=>{cpTxt(text);sDone(true);setTimeout(()=>sDone(false),1400)};
  const dl=()=>dlTxt("ai-response-"+new Date().toISOString().slice(0,19).replace(/[:T]/g,"-")+".txt",text);
  const bs={background:"transparent",border:"none",color:c.tm,display:"flex",alignItems:"center",gap:4,padding:"2px 4px",fontSize:12,fontFamily:'var(--nf)',letterSpacing:.3,cursor:"pointer"};
  return o("div",{className:"f ia",style:{gap:10,marginTop:2,marginLeft:2},children:[
    t("button",{onClick:copy,style:{...bs,color:done?c.mt:c.tm},children:done?"✓ COPIED":"COPY"}),
    t("button",{onClick:dl,style:bs,children:"Download"})
  ]})
}
function exportCardTxns(card,txns,currency,label){const header=["Date","Merchant / Payee","Category","Type","Amount","Currency","Note"];const rows=[header];let spend=0,pay=0;for(const e of txns){const cat=co(e.category);const isPay=e.type==="card-payment"||e.type==="reimbursement";if(isPay)pay+=e.amount;else spend+=e.amount;rows.push([new Date(e.date).toLocaleDateString("en-CA")+(e.hasTime?" "+fmT(e.date):""),e.merchant||e.payee||cat.label||"",cat.label||e.category||"",e.type==="card-payment"?"payment":(e.type||"expense"),(isPay?-e.amount:e.amount).toFixed(2),e.currency||currency,e.note||""])}rows.push([]);rows.push(["","","","Total spend",spend.toFixed(2),currency,""]);rows.push(["","","","Total payments",(-pay).toFixed(2),currency,""]);const safe=(card.name||"card").replace(/[^a-zA-Z0-9]+/g,"_")+(label?"_"+label.replace(/[^a-zA-Z0-9]+/g,"_"):"");dlCSV(safe+".csv",rows)}

function bdue(bills,exp,days=30,today=Date.now()){return bills.map(b=>{const lp=b.lastPaidDate||0;const n=new Date(today);const dD=Math.min(28,Math.max(1,b.dueDay||1));let du=new Date(n);if(n.getDate()>dD)du.setMonth(du.getMonth()+1);du.setDate(dD);du.setHours(0,0,0,0);const cs=new Date(du);cs.setMonth(cs.getMonth()-1);if(lp>=cs.getTime())du.setMonth(du.getMonth()+1);const dl=Math.ceil((du.getTime()-today)/864e5);return{...b,nextDue:du.getTime(),daysLeft:dl}}).filter(b=>b.daysLeft<=days).sort((a,b)=>a.daysLeft-b.daysLeft)}

function insights(exp,sd=1,cu="₹"){const n=Date.now(),tt=new Date(),ms=ps(tt,sd),me=mse(tt.getFullYear(),tt.getMonth(),sd);const me2=exp.filter(e=>e.type==="expense"&&e.date>=ms&&e.date<me),mt=me2.reduce((s,e)=>s+netAmt(e),0);const el=n-ms,tl=me-ms,er=Math.max(.01,Math.min(1,el/tl)),remR=Math.max(0,1-er);const hb=new Map();for(const e of exp){if(e.type!=="expense")continue;const bs=ps(new Date(e.date),sd);if(bs>=ms)continue;hb.set(bs,(hb.get(bs)||0)+netAmt(e))}const ha=[...hb.entries()].sort((a,b)=>b[0]-a[0]).slice(0,2).map(x=>x[1]);const havg=ha.length?ha.reduce((s,v)=>s+v,0)/ha.length:0;const fcNaive=mt/er;const fc=havg>0?((1-er)*(mt+havg*remR)+er*fcNaive):fcNaive;const lys=new Date(ms);lys.setFullYear(lys.getFullYear()-1);const lye=new Date(me);lye.setFullYear(lye.getFullYear()-1);const ly=exp.filter(e=>e.type==="expense"&&e.date>=lys.getTime()&&e.date<lye.getTime());const lt=ly.reduce((s,e)=>s+netAmt(e),0),yo=lt>0?((mt-lt)/lt)*100:null;let st=0;const bd=new Map();for(const e of exp){if(e.type!=="expense")continue;const k=ds(new Date(e.date));bd.set(k,(bd.get(k)||0)+1)}let d=ds();while(!bd.has(d)&&st<365){st++;d-=864e5}const bc=new Map();for(const e of me2){if(!bc.has(e.category))bc.set(e.category,[]);bc.get(e.category).push(e)}let ol=null;for(const[cat,ls]of bc){if(ls.length<3)continue;const sr=[...ls].sort((a,b)=>a.amount-b.amount),md=sr[Math.floor(sr.length/2)].amount;for(const e of ls)if(e.amount>md*2.5&&(!ol||e.amount>ol.amount))ol={...e,median:md}}return{monthTotal:mt,forecast:fc,lastYearTotal:lt,yoyDelta:yo,streak:st,outlier:ol,elapsedRatio:er}}

function nws(acc,exp,months=12,inv=[]){const s=[],tt=new Date();const invTot=(inv||[]).reduce((s2,x)=>s2+invCurrent(x),0);for(let i=months-1;i>=0;i--){const d=new Date(tt.getFullYear(),tt.getMonth()-i,1),cf=new Date(d.getFullYear(),d.getMonth()+1,1).getTime();let to=0;for(const a of acc){let b=a.opening||0;for(const e of exp){if(e.date>=cf)continue;if(e.accountId!==a.id)continue;if(e.type==="card-payment"){b-=e.amount;continue}if(e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement")b+=e.amount;else b-=e.amount}to+=b}to+=invTot;s.push({label:d.toLocaleDateString("en-US",{month:"short"}),full:d.toLocaleDateString("en-US",{month:"long",year:"numeric"}),value:Math.round(to*100)/100,isCurrent:i===0})}return s}

const INV_TYPES=[{id:"nps",label:"NPS",emoji:"🏛️",color:"#A8E6CF"},{id:"mf",label:"Mutual Fund",emoji:"📈",color:"#7FDBFF"},{id:"fd",label:"Fixed Deposit",emoji:"🏦",color:"#C8A465"},{id:"stock",label:"Stocks",emoji:"📊",color:"#FF8C5A"},{id:"gold",label:"Gold",emoji:"🪙",color:"#FDE047"},{id:"other",label:"Other",emoji:"💼",color:"#C8B6FF"}];
const invType=id=>INV_TYPES.find(x=>x.id===id)||INV_TYPES[INV_TYPES.length-1];
const invCurrent=inv=>{if(inv.current!=null&&inv.current!=="")return Number(inv.current)||0;if(inv.type==="fd"&&inv.rate&&inv.startDate){const yrs=Math.max(0,(Date.now()-inv.startDate)/(365*864e5));return Math.round((Number(inv.invested)||0)*Math.pow(Math.max(0,1+(Number(inv.rate)||0)/100),yrs))}return Number(inv.invested)||0};
const invGainPct=inv=>{const iv=Number(inv.invested)||0;if(iv<=0)return 0;return ((invCurrent(inv)-iv)/iv)*100};
