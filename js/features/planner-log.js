// === PLANNER: CHANGES LOG ===
// Every save in the app is compared with the data before it, so the Planner can say what changed, in which section, and undo it.
// group = {id,ts,f,name,verb,amt,was,n,auto,items:[{f,id,b,h}]}: b = the item before (null = it was added), h = hash of it after.
// Kept in window.storage under etp-log-<user>, apart from the backup.
const PLN_LOG_F=["expenses","loanTracker","recurring","bills","cards","accounts","goals","savingsPots","investments","ledger",
  "upcomingExpenses","customExpenseCategories","customIncomeCategories","profiles"];
const PLN_LOG_NM={expenses:"Expenses",loanTracker:"Loans",recurring:"Recurring",bills:"Bills",cards:"Cards",accounts:"Accounts",goals:"Goals",
  savingsPots:"Savings",investments:"Investments",ledger:"Lending",upcomingExpenses:"Planned once",customExpenseCategories:"Categories",
  customIncomeCategories:"Categories",profiles:"Quick profiles",savingsAuto:"Savings",plan:"Budget plan",cats:"Categories"};
// Whole objects that are put back as one piece.
const PLN_LOG_O={savingsAuto:d=>d.savingsAuto||null,cats:d=>d.categoryOverrides||{},
  plan:d=>{const P=(d.calculators||{}).planner||{};return{months:P.months||{},skipped:P.skipped||{},items:P.items||[]}}};
let _plnLog={u:null,list:[]};const _plnLogSubs=new Set();
const plnHash=x=>{const s=JSON.stringify(x===undefined?null:x)||"";let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))|0;return s.length+":"+h};
const plnLogName=(f,x)=>{if(!x)return"";
  if(f==="expenses")return x.merchant||x.payee||x.note||(co(x.category)||{}).label||"Entry";
  if(f==="loanTracker")return x.lender||"Loan";
  return x.name||x.title||x.label||x.merchant||x.payee||x.note||(x.category&&(co(x.category)||{}).label)||"Entry"};
const plnLogAmt=(f,x)=>!x?null:f==="loanTracker"?null:f==="goals"?x.target:f==="investments"?x.invested:f==="savingsPots"||f==="accounts"?null:x.amount;
// The part of the app an expense row really came from.
const plnLogSec=e=>({bill:"Bills",loan_emi:"Loans",savings:"Savings","card-payment":"Cards",recurring:"Recurring",investment:"Investments"})[e&&e.source]
  ||(e&&e.type==="income"?"Income":"Expenses");
function plnLogDiff(a,b,auto){
  const items=[];
  for(const f of PLN_LOG_F){const A=a[f]||[],B=b[f]||[];if(A===B)continue;
    const m=new Map(A.map(x=>[x.id,x])),seen=new Set();
    for(const x of B){if(!x||x.id==null)continue;seen.add(x.id);const y=m.get(x.id);if(y===x)continue;
      if(!y)items.push({f,id:x.id,b:null,h:plnHash(x),x});else{const h=plnHash(x);if(plnHash(y)!==h)items.push({f,id:x.id,b:y,h,x})}}
    for(const x of A)if(x&&x.id!=null&&!seen.has(x.id))items.push({f,id:x.id,b:x,h:null,x:null});
    if(items.length>400)return null}
  for(const f in PLN_LOG_O){const x=PLN_LOG_O[f](a),y=PLN_LOG_O[f](b);if(x===y)continue;const h=plnHash(y);if(plnHash(x)!==h)items.push({f,id:"*",b:x,h,x:y})}
  if(!items.length)return null;
  // What to call it: the first new or removed row, else the first edited one.
  const real=items.filter(i=>i.id!=="*"),pick=real.find(i=>i.f==="expenses"&&(!i.b||!i.x))||real.find(i=>!i.b||!i.x)||real[0]||items[0],one=pick.x||pick.b;
  const amt=pick.id==="*"?null:plnLogAmt(pick.f,one),was=pick.b&&pick.x?plnLogAmt(pick.f,pick.b):null;
  const same=real.filter(i=>i.f===pick.f&&!i.b===!pick.b&&!i.x===!pick.x&&!((i.x||i.b).type==="transfer-in"));
  return{id:uid(),ts:Date.now(),f:pick.f==="expenses"?plnLogSec(one):PLN_LOG_NM[pick.f],name:pick.id==="*"?PLN_LOG_NM[pick.f]:plnLogName(pick.f,one),
    em:pick.id==="*"?null:one.emoji||(one.category?(co(one.category)||{}).emoji:null)||null,k:pick.f,
    verb:pick.id==="*"?"changed":!pick.b?"added":!pick.x?"deleted":"changed",amt:amt!=null?+amt||0:null,was:was!=null&&was!==amt?+was||0:null,
    n:same.length,auto:!!auto,items:items.map(({f,id,b,h})=>({f,id,b,h}))};
}
const plnLogSave=()=>{const{u,list}=_plnLog;if(!u)return;let L=list.slice(0,40),s=JSON.stringify(L);
  while(s.length>4e5&&L.length>1){L=L.slice(0,-1);s=JSON.stringify(L)}
  try{const r=window.storage.set("etp-log-"+u,s);r&&r.catch&&r.catch(()=>{})}catch(e){}};
async function plnLogLoad(u){_plnLog={u,list:[]};try{const g=await window.storage.get("etp-log-"+u);
  if(g&&_plnLog.u===u){const old=JSON.parse(g.value);_plnLog.list=[..._plnLog.list,...(Array.isArray(old)?old:[])].slice(0,40)}}catch(e){}_plnLogSubs.forEach(f=>f())}
// undone = id of the change being undone: it leaves the list and the undo itself is not listed.
function plnLogAdd(a,b,auto,undone){
  try{const g=undone?null:plnLogDiff(a,b,auto);if(!g&&!undone)return;_plnLog.list=[...(g?[g]:[]),..._plnLog.list.filter(x=>x.id!==undone)].slice(0,40);plnLogSave();_plnLogSubs.forEach(f=>f())}catch(e){}
}
const plnLogNow=(d,i)=>PLN_LOG_O[i.f]?PLN_LOG_O[i.f](d):(d[i.f]||[]).find(x=>x.id===i.id);
// A change can be undone while everything it touched is still as it left it.
const plnLogCan=(d,g)=>g.items.length<=400&&g.items.every(i=>{const x=plnLogNow(d,i);return i.h===null?x===undefined:x!==undefined&&plnHash(x)===i.h});
function plnLogUndo(d,g){
  if(!plnLogCan(d,g))return null;const p={};
  for(const i of g.items){
    if(i.f==="savingsAuto"){p.savingsAuto=i.b;continue}
    if(i.f==="cats"){p.categoryOverrides=i.b;continue}
    if(i.f==="plan"){const cals=d.calculators||{};p.calculators={...cals,planner:{...(cals.planner||{}),...i.b}};continue}
    const L=p[i.f]||d[i.f]||[];
    p[i.f]=!i.b?L.filter(x=>x.id!==i.id):L.some(x=>x.id===i.id)?L.map(x=>x.id===i.id?i.b:x):i.f==="expenses"?[i.b,...L]:[...L,i.b]}
  if(p.expenses)p.expenses=[...p.expenses].sort((x,y)=>y.date-x.date);
  return p;
}
const plnLogText=(g,cur)=>g.n>1&&g.verb!=="changed"?`${g.n} entries ${g.verb}`:
  g.name+(g.was!=null?` ${fm(g.was,cur)} → ${fm(g.amt,cur)}`:(g.amt?" "+fm(g.amt,cur):"")+" "+g.verb);
const plnAgo=ts=>{const m=Math.floor((Date.now()-ts)/6e4);return m<1?"Just now":m<60?m+" min ago":m<1440?Math.floor(m/60)+(m<120?" hour ago":" hours ago"):
  new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"})};
function usePlnLog(){const[,f]=useState(0);useEffect(()=>{const g=()=>f(x=>x+1);_plnLogSubs.add(g);return()=>{_plnLogSubs.delete(g)}},[]);return _plnLog.list}
