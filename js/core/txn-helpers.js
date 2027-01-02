// === DUPLICATE CHECK FOR SCANNED ENTRIES ===
// A scanned item is a possible duplicate of a saved expense when it falls on the same day, has the
// same amount and a similar merchant. Generic/blank merchants can't disprove a match, so date +
// amount decides in that case. Nothing is skipped silently: the user confirms each one.
const _normM=s=>String(s||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
const _GENERIC_M=/^(receipt|unknown|bill|store|shop|merchant|payee|na|n a|none)?$/;
function _lev(a,b){const m=a.length,n=b.length;if(!m)return n;if(!n)return m;let prev=Array.from({length:n+1},(_,j)=>j);for(let i=1;i<=m;i++){const cur=[i];for(let j=1;j<=n;j++)cur[j]=Math.min(prev[j]+1,cur[j-1]+1,prev[j-1]+(a[i-1]===b[j-1]?0:1));prev=cur}return prev[n]}
function merchantsSimilar(a,b){
  const x=_normM(a),y=_normM(b);
  if(_GENERIC_M.test(x)||_GENERIC_M.test(y))return true;
  if(x===y||x.includes(y)||y.includes(x))return true;
  const ty=new Set(y.split(" ").filter(w=>w.length>=3));
  if(x.split(" ").filter(w=>w.length>=3).some(w=>ty.has(w)))return true;
  return _lev(x,y)<=Math.max(1,Math.floor(Math.min(x.length,y.length)/5));
}
function findDupExpense(expenses,cand){
  if(!cand||!(cand.amount>0))return null;
  const day=tsToYMD(cand.date),cm=cand.merchant||cand.payee||"";
  const hits=(expenses||[]).filter(e=>e.type==="expense"&&Math.abs(e.amount-cand.amount)<0.005&&tsToYMD(e.date)===day&&merchantsSimilar(cm,e.merchant||e.payee||""));
  if(!hits.length)return null;
  // Prefer the one closest in time when both carry a time.
  return hits.sort((a,b)=>Math.abs(a.date-cand.date)-Math.abs(b.date-cand.date))[0];
}
const SRC_LABEL={receipt_scan:"Scan receipt",multi_photo_scan:"Multi-scan","bill-scan":"Bill scan",grocery:"Grocery receipt",manual:"Manual",sms:"SMS paste",split:"Split",statement:"Statement",loan_emi:"Loan EMI"};
// One-at-a-time confirm: shows the saved entry next to the scanned one; Add anyway / Skip this one.
// onDone gets an array of booleans (true = add) aligned with `pairs`; onCancel adds nothing.
function DupSheet({pairs,data,onDone,onCancel}){
  const[i,sI]=useState(0);const[flags,sFlags]=useState([]);
  const cur=pairs[i];if(!cur)return null;
  const pay=e=>{const cd=(data.cards||[]).find(x=>x.id===e.cardId),ac=(data.accounts||[]).find(x=>x.id===e.accountId);return cd?"💳 "+cd.name:ac?ac.name:""};
  const card=(label,e,col)=>o("div",{style:{background:c.sf2,border:`1px solid ${col}55`,borderRadius:12,padding:"10px 12px",marginBottom:10},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:col,marginBottom:5},children:label}),
    o("div",{className:"f ia jb",style:{gap:10},children:[t("div",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx,minWidth:0},children:(co(e.category).emoji||"")+" "+(e.merchant||e.payee||e.note||co(e.category).label)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx,flexShrink:0},children:fm(e.amount,e.currency||data.currency)})]}),
    t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:3},children:[rdt(e),pay(e)?" · "+pay(e):"",e.source?" · "+(SRC_LABEL[e.source]||e.source):""].join("")}),
    e.note&&t("div",{className:"tru",style:{fontSize:12,color:c.td,marginTop:2},children:e.note})
  ]});
  const answer=add=>{const nf=[...flags,add];if(i+1>=pairs.length)onDone(nf);else{sFlags(nf);sI(i+1)}};
  return t(Sht,{onClose:onCancel,footer:o("div",{className:"g g2",style:{gap:8},children:[
    t("button",{onClick:()=>answer(false),className:"act95 tr",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Skip this one"}),
    t("button",{onClick:()=>answer(true),className:"act95 tr",style:{padding:"13px 0",background:c.ac,border:"none",borderRadius:12,color:(c.onAc||"#0a0a0a"),fontSize:14,fontWeight:600},children:"Add anyway"})
  ]}),children:o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{marginBottom:6},children:[t("div",{style:{fontFamily:c.hf,fontSize:19,fontWeight:700,color:c.tx},children:"Possible duplicate"}),pairs.length>1&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:`${i+1} of ${pairs.length}`})]}),
    t("div",{style:{fontSize:12.5,color:c.td,marginBottom:12,lineHeight:1.45},children:"Same date, amount and a similar merchant is already saved. Add the scanned one anyway?"}),
    card("ALREADY SAVED",cur.exist,c.gd),
    card("JUST SCANNED",cur.cand,c.ac),
    t("button",{onClick:onCancel,className:"act95 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:12,textDecoration:"underline",padding:"4px 0",display:"block",margin:"2px auto 0"},children:"Cancel — add nothing yet"})
  ]})});
}
// === EXPENSE ↔ LENDING DIARY LINK ===
// An expense carries `lends:[{personId,entryId,amount}]`; each lend owns one "gave" entry on that
// person's diary page, tagged with `expenseId`. Re-applying with the expense's current lends is
// idempotent, so add, edit and delete all go through the one function.
function applyExpenseLends(ledger,exp,lends,newPeople){
  let L=(ledger||[]).map(p=>(p.entries||[]).some(en=>en.expenseId===exp.id)?{...p,entries:p.entries.filter(en=>en.expenseId!==exp.id)}:p);
  const idMap={};
  for(const np of (newPeople||[])){const id="ld_"+uid();idMap[np.tmpId]=id;L=[{id,name:(np.name||"").trim()||"Unnamed",note:"",dueDate:null,photo:null,createdAt:Date.now(),entries:[]},...L]}
  const out=[];
  for(const ln of (lends||[])){
    const pid=idMap[ln.personId]||ln.personId;const amt=Math.round((Number(ln.amount)||0)*100)/100;
    if(!amt||!L.some(p=>p.id===pid))continue;
    const entryId="le_"+uid();
    const note=("Expense"+(exp.merchant?" · "+exp.merchant:exp.note?" · "+exp.note:"")).slice(0,80);
    L=L.map(p=>p.id!==pid?p:{...p,entries:[{id:entryId,kind:"gave",amount:amt,date:exp.date||Date.now(),note,photos:[],expenseId:exp.id},...(p.entries||[])]});
    out.push({personId:pid,entryId,amount:amt});
  }
  return{ledger:L,lends:out};
}
// One lend from a quick form. A new name that is already in the diary goes to that person.
function applyLend(ledger,exp,ln){
  const nm=(ln.name||"").trim().toLowerCase(),has=ln.personId||((ledger||[]).find(p=>nm&&(p.name||"").trim().toLowerCase()===nm)||{}).id,amt=Math.min(exp.amount,Number(ln.amount)||0);
  return applyExpenseLends(ledger,exp,[{personId:has||"new",amount:amt}],has?[]:[{tmpId:"new",name:ln.name}])}
// Names seen on past expenses (payee) that aren't diary profiles yet — offered when linking a lend.
function pastEntryNames(data){
  const have=new Set((data.ledger||[]).map(p=>(p.name||"").trim().toLowerCase()));const seen=new Map();
  for(const e of (data.expenses||[])){const n=(e.payee||"").trim();if(!n||n.length>40)continue;const k=n.toLowerCase();if(have.has(k))continue;seen.set(k,{name:n,n:((seen.get(k)||{}).n||0)+1})}
  return[...seen.values()].sort((a,b)=>b.n-a.n).map(x=>x.name);
}
// Category caps (data.categoryBudgets[id].limit) measured over the app's own budget period.
function catCapUsage(data){
  const cb=data.categoryBudgets||{};const ids=Object.keys(cb).filter(k=>cb[k]&&cb[k].limit>0);
  if(!ids.length)return[];
  const{st,en}=currentPeriod(data);const sp={};
  for(const e of (data.expenses||[])){if(e.type!=="expense"||e.date<st||e.date>=en)continue;sp[e.category]=(sp[e.category]||0)+netAmt(e)}
  return ids.map(id=>({id,limit:cb[id].limit,spent:sp[id]||0,pct:((sp[id]||0)/cb[id].limit)*100})).sort((a,b)=>b.pct-a.pct);
}
// A credit-card bill payment: either a built-in card-payment settlement, or an
// expense the user logs under a card-bill category ("Credit card bill", "CC bill",
// "Card payment", "Cardpay"…). Excluded from Net
// expense so paying off a card isn't double-counted against the swipes.
const isCcBill=e=>{if(!e)return false;if(e.type==="card-payment")return true;if(e.type!=="expense")return false;const l=((co(e.category)||{}).label||"").toLowerCase();return /credit[\s-]*card[\s-]*bill/.test(l)||/\bcc[\s-]*(bill|pay(ment)?)\b/.test(l)||/\bcard[\s-]*(bill|pay(ment)?)\b/.test(l)||/\bcardpay\b/.test(l);};

// === TRANSFERS: collapse the out/in pair into one combined line for lists ===
// Maps a transferId to its source (fromId) and destination (toId) accounts.
function txPairs(exp){const p={};for(const e of(exp||[])){if(!e.transferId)continue;if(!p[e.transferId])p[e.transferId]={};if(e.type==="transfer-out")p[e.transferId].fromId=e.accountId;else if(e.type==="transfer-in")p[e.transferId].toId=e.accountId}return p}
// Returns the entry annotated with fromId/toId so a single row can show "From → To".
function enrichTx(e,pairs){if((e.type==="transfer-out"||e.type==="transfer-in")&&e.transferId&&pairs&&pairs[e.transferId]){const p=pairs[e.transferId];return{...e,fromId:p.fromId??(e.type==="transfer-out"?e.accountId:undefined),toId:p.toId??(e.type==="transfer-in"?e.accountId:undefined)}}return e}

// === CARD BILL PAYMENT DETECTION ===
// Flags expenses that look like a credit-card bill payment mislogged as a normal
// expense (paid from a bank account), which double-counts: the purchases were
// already counted at swipe time. Returns {match:boolean, cardId:string|null}.
function cardBillGuess(e,cards){
  if(!e||e.type==="card-payment"||e.cardId||e.ccFixIgnore)return{match:false,cardId:null};
  const txt=`${e.merchant||""} ${e.payee||""} ${e.note||""}`.toLowerCase();
  const cc=(cards||[]).filter(x=>x.type==="credit");
  let cardId=null;
  for(const cr of cc){const nm=(cr.name||"").toLowerCase();if(nm&&txt.includes(nm)){cardId=cr.id;break}if(cr.last4&&txt.includes(cr.last4)){cardId=cr.id;break}}
  const kw=/credit\s*card|card\s*(payment|bill)|cc\s*(payment|bill)|statement|card\s*due|bill\s*pay/i.test(txt);
  const billCat=e.category==="bills"&&!!cardId;
  const match=!!cardId||kw||billCat;
  if(match&&!cardId&&cc.length)cardId=cc[0].id;
  return{match,cardId};
}
function isCardBillPayment(e,cards){return cardBillGuess(e,cards).match}

// === CARD CYCLE LOGIC ===
function cc(card,exp,today=Date.now()){
  const sD=Math.min(31,Math.max(1,card.statementDay||1));
  const dD=Math.min(31,Math.max(1,card.dueDay||15));
  const _dim=(y,m)=>new Date(y,m+1,0).getDate();
  const _set=(d2,day)=>{d2.setDate(1);d2.setDate(Math.min(day,_dim(d2.getFullYear(),d2.getMonth())));return d2};
  const _addM=(d2,k,day)=>{d2.setDate(1);d2.setMonth(d2.getMonth()+k);d2.setDate(Math.min(day,_dim(d2.getFullYear(),d2.getMonth())));return d2};
  const n=new Date(today);
  const effSD=Math.min(sD,_dim(n.getFullYear(),n.getMonth()));
  let lc=new Date(n);
  if(n.getDate()>=effSD)_set(lc,sD);else _addM(lc,-1,sD);
  lc.setHours(0,0,0,0);
  let nc=_addM(new Date(lc),1,sD);nc.setHours(0,0,0,0);
  let du=new Date(lc);_set(du,dD);
  if(du.getTime()<=lc.getTime())_addM(du,1,dD);
  du.setHours(0,0,0,0);
  const ce=exp.filter(e=>e.cardId===card.id);
  const pc=_addM(new Date(lc),-1,sD);
  const se=ce.filter(e=>e.type!=="card-payment"&&e.type!=="reimbursement"&&e.date>=pc.getTime()&&e.date<lc.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  const sp=ce.filter(e=>(e.type==="card-payment"||e.type==="reimbursement")&&e.date>=pc.getTime()&&e.date<lc.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  const ls=Math.max(0,se-sp);
  const pa=ce.filter(e=>(e.type==="card-payment"||e.type==="reimbursement")&&e.date>=lc.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  const ou=Math.max(0,ls-pa);
  const ip=ls>0&&pa>=ls;
  const cs=ce.filter(e=>e.type!=="card-payment"&&e.type!=="reimbursement"&&e.date>=lc.getTime()&&e.date<nc.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  const du2=Math.ceil((du.getTime()-today)/864e5);
  return{lastClose:lc.getTime(),nextClose:nc.getTime(),dueDate:du.getTime(),lastStmt:ls,paidSinceClose:pa,outstanding:ou,isPaid:ip,currentSpend:cs,daysUntilDue:du2,overdue:!ip&&ou>0&&today>du.getTime()}
}

// === STATEMENT PERIOD (for cross-verifying an uploaded statement) ===
function ccPeriod(card,exp,closeTs){
  const sD=Math.min(31,Math.max(1,card.statementDay||1));
  const _dim=(y,m)=>new Date(y,m+1,0).getDate();
  const c2=new Date(closeTs);c2.setHours(0,0,0,0);
  const p0=new Date(c2);p0.setDate(1);p0.setMonth(p0.getMonth()-1);p0.setDate(Math.min(sD,_dim(p0.getFullYear(),p0.getMonth())));p0.setHours(0,0,0,0);
  const ce=exp.filter(e=>e.cardId===card.id);
  const spend=ce.filter(e=>e.type!=="card-payment"&&e.type!=="reimbursement"&&e.date>=p0.getTime()&&e.date<c2.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  const pays=ce.filter(e=>(e.type==="card-payment"||e.type==="reimbursement")&&e.date>=p0.getTime()&&e.date<c2.getTime()).reduce((s,e)=>_ad(s,e.amount),0);
  return{start:p0.getTime(),end:c2.getTime(),spend,pays,computed:Math.max(0,spend-pays)};
}

// persist() patch that removes one transaction and tidies what it was linked to:
// the other half of a transfer, a reimbursement, a lending entry, Zerodha funds, an investment.
function txDelPatch(d,id){
  const X=d.expenses||[],e=X.find(x=>x.id===id);if(!e)return{expenses:X};
  let L=X.filter(x=>x.id!==id);
  if(e.transferId)L=X.filter(x=>x.transferId!==e.transferId);
  else if(e.type==="reimbursement")L=L.map(x=>{if(x.id!==e.reimbFor)return x;
    const cb=e.refund&&x.cashbackOrig!=null?{cashback:x.cashbackOrig,cashbackOrig:null}:{};
    return{...x,reimbursedBy:null,reimbursedAt:null,reimbursedAmount:null,...(e.refund?{refunded:false,...cb}:{})}});
  else if(e.reimbursedBy)L=L.filter(x=>x.id!==e.reimbursedBy);
  const p={expenses:L};
  if((e.lends||[]).length)p.ledger=applyExpenseLends(d.ledger,e,[]).ledger;
  if(e.zfundId){const z=zjOf(d);p.zjournal={...z,funds:(z.funds||[]).filter(f=>f.id!==e.zfundId)}}
  if(e.invId&&e.source==="investment")p.investments=(d.investments||[]).map(x=>
    x.id===e.invId?{...x,invested:Math.max(0,_r2((Number(x.invested)||0)-(e.amount||0)))}:x);
  return p;
}
