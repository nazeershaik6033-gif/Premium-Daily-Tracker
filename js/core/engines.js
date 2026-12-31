// === MY QUOTES (your own writing: unlimited length + optional author, in data.myQuotes) ===
const myQuotesOf=(d)=>Array.isArray(d&&d.myQuotes)?d.myQuotes:[];
const newQuote=(text,author)=>({id:"q_"+uid(),text:String(text||"").trim(),author:String(author||"").trim(),fav:false,createdAt:Date.now(),updatedAt:Date.now()});

// === MERCHANT MEMORY (learns category/account per merchant from history; data.merchantRules overrides) ===
const _mmNorm=s=>(s||"").trim().toLowerCase();
function buildMerchantMemory(expenses,rules){
  const tally={};
  const list=(expenses||[]).filter(e=>e&&e.type==="expense"&&e.merchant).slice(0,800);
  list.forEach((e,idx)=>{const k=_mmNorm(e.merchant);if(!k)return;const w=idx<100?2:1;const b=tally[k]||(tally[k]={n:0,cat:{},acc:{},card:{},sub:{},nw:{}});b.n++;
    if(e.category)b.cat[e.category]=(b.cat[e.category]||0)+w;
    if(e.cardId)b.card[e.cardId]=(b.card[e.cardId]||0)+w;else if(e.accountId)b.acc[e.accountId]=(b.acc[e.accountId]||0)+w;
    if(e.subcategory)b.sub[e.subcategory]=(b.sub[e.subcategory]||0)+w;
    if(e.needWant)b.nw[e.needWant]=(b.nw[e.needWant]||0)+w;});
  const top=o2=>{let bk=null,bv=0;for(const k in o2){if(o2[k]>bv){bv=o2[k];bk=k}}return bk};
  const lookup=(merchant)=>{
    const k=_mmNorm(merchant);if(!k)return null;
    const rule=(rules||{})[k];const b=tally[k];
    if(!rule&&(!b||b.n<2))return null;
    const learned=b?{category:top(b.cat),accountId:top(b.acc),cardId:top(b.card),subcategory:top(b.sub),needWant:top(b.nw),seen:b.n}:{seen:0};
    return{...learned,...(rule||{})};
  };
  lookup.known=()=>Object.entries(tally).filter(([,b])=>b.n>=2).sort((a,b)=>b[1].n-a[1].n).map(([k,b])=>({merchant:k,n:b.n,category:top(b.cat)}));
  return lookup;
}

// === MONEY AUTOPILOT (30-day cash-flow forecast — pure local math) ===
function stepFreq(ts,freq){const d=new Date(ts);if(freq==="daily")d.setDate(d.getDate()+1);else if(freq==="weekly")d.setDate(d.getDate()+7);else if(freq==="biweekly")d.setDate(d.getDate()+14);else if(freq==="quarterly")d.setMonth(d.getMonth()+3);else if(freq==="yearly")d.setFullYear(d.getFullYear()+1);else d.setMonth(d.getMonth()+1);return d.getTime()}
function buildForecast(data,days=30){
  const today=new Date();today.setHours(0,0,0,0);const start=today.getTime();const end=start+days*864e5;
  const exps=data.expenses||[];
  const liquid=(data.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type));
  const past=exps.filter(e=>e.date<=Date.now());
  const startBal=liquid.reduce((s,a)=>s+ab(a,past,data.openingBalances),0);
  const c30=start-30*864e5;let tot30=0;
  for(const e of exps){if(e.type==="expense"&&!e.cardId&&e.date>=c30&&e.date<start&&!String(e.id||"").startsWith("rec_"))tot30+=netAmt(e)}
  const burn=tot30/30;
  const events=[];
  for(const r of (data.recurring||[]).filter(x=>!x.stopped)){let nx=r.nextDate,g=0;while(nx&&nx<end&&g<120){if(nx>=start)events.push({ts:nx,amt:-(recAmt(r,nx)||0),label:r.merchant||r.note||(co(r.category)||{}).label||"Recurring",emoji:"🔁"});nx=stepFreq(nx,r.frequency);g++}}
  // Savings into a bank account that is already counted here stay in the balance, so only the rest go out.
  for(const x of savPlanEvents(data,end))if(x.ts>=start&&!liquid.some(a=>a.id===x.toAccount))events.push(x);
  try{for(const b of bdue(data.bills||[],exps,days)){if(b.nextDue>=start&&b.nextDue<end)events.push({ts:b.nextDue,amt:-(b.amount||0),label:b.name||"Bill",emoji:"🔔"})}}catch(e){}
  for(const u of data.upcomingExpenses||[]){if(u.date>=start&&u.date<end)events.push({ts:u.date,amt:-(u.amount||0),label:u.title||u.name||u.note||"Planned expense",emoji:"📅"})}
  for(const iv of data.investments||[]){const s2=iv.sip;if(s2&&s2.enabled&&s2.amount&&s2.day){for(let m2=0;m2<2;m2++){const dim=new Date(today.getFullYear(),today.getMonth()+m2+1,0).getDate();const ts=new Date(today.getFullYear(),today.getMonth()+m2,Math.min(s2.day,dim)).getTime();if(ts>=start&&ts<end)events.push({ts,amt:-(Number(s2.amount)||0),label:(iv.name||"SIP")+" SIP",emoji:"💼"})}}}
  for(const cr of (data.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal)){try{const cy=cc(cr,exps);if(cy.outstanding>0&&cy.dueDate>=start&&cy.dueDate<end)events.push({ts:cy.dueDate,amt:-cy.outstanding,label:(cr.name||"Card")+" bill due",emoji:"💳"})}catch(e){}}
  events.sort((a,b)=>a.ts-b.ts);
  const daysArr=[];let run=startBal,minBal=startBal,minTs=start;
  for(let i=0;i<days;i++){const ts=start+i*864e5;const dayEv=events.filter(ev=>ev.ts>=ts&&ev.ts<ts+864e5);for(const ev of dayEv)run+=ev.amt;if(i>0)run-=burn;if(run<minBal){minBal=run;minTs=ts}daysArr.push({ts,bal:run,events:dayEv})}
  const threshold=data.alertThreshold!=null?data.alertThreshold:0;
  const firstBelow=daysArr.find(d2=>d2.bal<threshold)||null;
  const endBal=daysArr.length?daysArr[daysArr.length-1].bal:startBal;
  const safePerDay=Math.max(0,(endBal-threshold)/days);
  return{startBal,days:daysArr,burn,minBal,minTs,firstBelow,threshold,safePerDay,endBal};
}

// === THRESHOLD RULES (per-card/account/category/overall spending alerts) ===
function currentPeriod(data){
  const now=new Date();const bp=data.budgetPeriod||"monthly",msd=data.monthStartDay||1;
  const st=bp==="weekly"?ws():bp==="yearly"?ys():ps(now,msd);
  const en=bp==="weekly"?st+7*864e5:bp==="yearly"?new Date(now.getFullYear()+1,0,1).getTime():mse(now.getFullYear(),now.getMonth(),msd);
  return{st,en,bp};
}
function computeThresholdAlerts(data){
  const rules=(data.thresholdRules||[]).filter(r=>r.enabled!==false);
  if(!rules.length)return[];
  const{st,en}=currentPeriod(data);
  const exps=(data.expenses||[]).filter(e=>e.type==="expense"&&e.date>=st&&e.date<en);
  const out=[];
  for(const r of rules){
    let spent=0,label=null;
    if(r.targetType==="overall"){spent=exps.reduce((s,e)=>s+netAmt(e),0);label="Overall spending"}
    else if(r.targetType==="card"){const card=(data.cards||[]).find(x=>x.id===r.targetId);if(!card)continue;spent=exps.filter(e=>e.cardId===r.targetId).reduce((s,e)=>s+netAmt(e),0);label=card.name||"Card"}
    else if(r.targetType==="account"){const acc=(data.accounts||[]).find(x=>x.id===r.targetId);if(!acc)continue;spent=exps.filter(e=>e.accountId===r.targetId&&!e.cardId).reduce((s,e)=>s+netAmt(e),0);label=acc.name||"Account"}
    else if(r.targetType==="category"){const cat=co(r.targetId);if(!cat)continue;spent=exps.filter(e=>e.category===r.targetId).reduce((s,e)=>s+netAmt(e),0);label=cat.label||r.targetId}
    if(label==null)continue;
    const crossed=r.op===">="?spent>=r.amount:spent>r.amount;
    if(crossed)out.push({rule:r,spent,label,over:spent-r.amount});
  }
  return out.sort((a,b)=>b.over-a.over);
}
function heuristicThresholdTip(a,currency){
  const pct=a.rule.amount>0?Math.round((a.spent/a.rule.amount)*100):0;
  return`You've spent ${fm(a.spent,currency)} on ${a.label} this period — ${pct}% of your ${fm(a.rule.amount,currency)} limit, ${fm(a.over,currency)} over. Consider slowing spend here for the rest of the period.`;
}
async function aiSuggestThresholdTip(a,currency){
  const sys="You are a concise personal-finance coach. Given a spending threshold that's been crossed, write ONE short, specific, actionable tip (max 2 sentences, no fluff, no markdown, plain text only).";
  const usr=`Target: "${a.label}" (${a.rule.targetType}). Spent ${fm(a.spent,currency)} this period against a threshold of ${fm(a.rule.amount,currency)} — ${fm(a.over,currency)} over.`;
  const r=await cAPI({system:sys,max_tokens:150,messages:[{role:"user",content:usr}]});
  const txt=(r.content&&r.content[0]&&r.content[0].text)||"";
  const clean=txt.replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"").trim();
  return clean.slice(0,400)||null;
}

// === STREAKS & BADGES ===
function calcStreaks(expenses){
  const ds=new Set();for(const e of expenses||[]){const d=new Date(e.date);d.setHours(0,0,0,0);ds.add(d.getTime())}
  const day=864e5;const t0=new Date();t0.setHours(0,0,0,0);
  let cur=0,probe=t0.getTime();if(!ds.has(probe))probe-=day;
  while(ds.has(probe)){cur++;probe-=day}
  let longest=0,run=0,prev=null;for(const d2 of [...ds].sort((a,b)=>a-b)){run=(prev!=null&&d2-prev===day)?run+1:1;if(run>longest)longest=run;prev=d2}
  const now=new Date();let noSpend=0;for(let i=1;i<=now.getDate();i++){const dd=new Date(now.getFullYear(),now.getMonth(),i).getTime();if(!(expenses||[]).some(e=>e.type==="expense"&&e.date>=dd&&e.date<dd+day))noSpend++}
  return{current:cur,longest,noSpendThisMonth:noSpend};
}
function calcBadges(data){
  const ex=data.expenses||[];const st=calcStreaks(ex);const n=ex.length;
  let underBudget=false;try{if(data.budget){const now=new Date();const s=new Date(now.getFullYear(),now.getMonth()-1,1).getTime(),e2=new Date(now.getFullYear(),now.getMonth(),1).getTime();const sp=ex.filter(x=>x.type==="expense"&&x.date>=s&&x.date<e2).reduce((a,x)=>_ad(a,x.amount),0);underBudget=sp>0&&sp<=data.budget}}catch(e){}
  return[
    {id:"first",emoji:"🌱",title:"First Step",desc:"Log your first transaction",earned:n>=1},
    {id:"ten",emoji:"📒",title:"Getting Serious",desc:"Log 10 transactions",earned:n>=10},
    {id:"hundred",emoji:"📚",title:"Century Logger",desc:"Log 100 transactions",earned:n>=100},
    {id:"fivehundred",emoji:"🏛️",title:"Ledger Legend",desc:"Log 500 transactions",earned:n>=500},
    {id:"streak7",emoji:"🔥",title:"On Fire",desc:"7-day logging streak",earned:st.longest>=7},
    {id:"streak30",emoji:"⚡",title:"Habit Formed",desc:"30-day logging streak",earned:st.longest>=30},
    {id:"streak100",emoji:"💎",title:"Diamond Discipline",desc:"100-day logging streak",earned:st.longest>=100},
    {id:"nospend10",emoji:"🧊",title:"Cool Wallet",desc:"10 no-spend days in a month",earned:st.noSpendThisMonth>=10},
    {id:"budget",emoji:"🎯",title:"Budget Boss",desc:"Finish a month under budget",earned:underBudget},
    {id:"backup",emoji:"💾",title:"Safety First",desc:"Take a backup",earned:(data.lastBackupAt||0)>0},
    {id:"scholar",emoji:"🎓",title:"Money Scholar",desc:`Read all ${LESSONS.length} daily lessons`,earned:lessonsRead().length>=LESSONS.length},
    {id:"goals",emoji:"🚩",title:"Goal Setter",desc:"Create a savings goal",earned:(data.goals||[]).length>0},
    {id:"reconciled",emoji:"⚖️",title:"Balanced Books",desc:"Reconcile your accounts",earned:(data.openingBalances||[]).length>0},
  ];
}

// === DEBT DESTROYER (avalanche vs snowball simulation) ===
function simulatePayoff(debts,monthly,method){
  const ds=(debts||[]).filter(d=>(Number(d.balance)||0)>0).map(d=>({...d,bal:Number(d.balance),apr:Number(d.apr)||0,min:Number(d.min)||Math.max(Math.round(Number(d.balance)*0.02),100),paidMonth:null}));
  if(!ds.length)return null;
  const minSum=ds.reduce((s,d)=>s+Math.min(d.min,d.bal),0);
  if(!(monthly>0)||monthly<minSum)return{infeasible:true,minSum};
  const orderIds=[...ds].sort((a,b)=>method==="snowball"?a.bal-b.bal:b.apr-a.apr).map(d=>d.id);
  let months=0,interest=0;const series=[ds.reduce((s,d)=>s+d.bal,0)];
  while(ds.some(d=>d.bal>0.5)&&months<600){
    months++;
    for(const d of ds){if(d.bal>0.5){const i2=d.bal*(d.apr/100)/12;d.bal+=i2;interest+=i2}}
    let budget=monthly;
    for(const d of ds){if(d.bal<=0.5)continue;const pay=Math.min(d.min,d.bal,budget);d.bal-=pay;budget-=pay}
    for(const id of orderIds){const d=ds.find(x=>x.id===id);if(!d||d.bal<=0.5)continue;const pay=Math.min(budget,d.bal);d.bal-=pay;budget-=pay;if(budget<=0)break}
    for(const d of ds){if(d.bal<=0.5&&d.paidMonth==null)d.paidMonth=months}
    series.push(ds.reduce((s,d)=>s+Math.max(0,d.bal),0));
  }
  return{months,interest,series,minSum,infeasible:months>=600,order:orderIds.map(id=>{const d=ds.find(x=>x.id===id);return{id,name:d.name,paidMonth:d.paidMonth}})};
}

// === MONTH STATS (local pre-compute for AI Coach) ===
function buildMonthStats(data,y,m){
  const s=new Date(y,m,1).getTime(),e2=new Date(y,m+1,1).getTime();
  const all=data.expenses||[];
  const ex=all.filter(x=>x.type==="expense"&&x.date>=s&&x.date<e2);
  const income=all.filter(x=>x.type==="income"&&x.date>=s&&x.date<e2).reduce((a,x)=>_ad(a,x.amount),0);
  const total=ex.reduce((a,x)=>a+netAmt(x),0);
  const byCat={};for(const x of ex){const l=(co(x.category)||{}).label||x.category;byCat[l]=(byCat[l]||0)+netAmt(x)}
  const p0=new Date(y,m-3,1).getTime();
  const priorBy={};for(const x of all){if(x.type!=="expense"||x.date<p0||x.date>=s)continue;const l=(co(x.category)||{}).label||x.category;priorBy[l]=(priorBy[l]||0)+netAmt(x)}
  const anomalies=Object.entries(byCat).map(([k,v])=>({cat:k,now:v,avg:(priorBy[k]||0)/3})).filter(a=>a.avg>0&&a.now>a.avg*1.3&&(a.now-a.avg)>=100).sort((a,b)=>(b.now-b.avg)-(a.now-a.avg));
  const byMerch={};for(const x of ex){if(x.merchant)byMerch[x.merchant]=(byMerch[x.merchant]||0)+x.amount}
  const topMerch=Object.entries(byMerch).sort((a,b)=>b[1]-a[1]).slice(0,5);
  const needs=ex.filter(x=>{try{return nwOf(x)==="need"}catch(e){return false}}).reduce((a,x)=>_ad(a,x.amount),0);
  const subs=(data.recurring||[]).filter(r=>!r.stopped).map(r=>({name:r.merchant||((co(r.category)||{}).label)||"sub",amt:r.amount,freq:r.frequency}));
  const cardSpend=ex.filter(x=>x.cardId).reduce((a,x)=>_ad(a,x.amount),0);
  return{y,m,total,income,count:ex.length,byCat,anomalies,topMerch,needs,wants:Math.max(0,total-needs),subs,cardSpend,budget:data.budget||null};
}

