// === PLANNER (Monthly Budget → PLANNER) ===
// Plan the month up front: recurring expenses due that month (Log / Skip), an amount per expense category, optional caps per budget group,
// and AI help built on the logged history. Stored in data.calculators.planner (so it is in backups):
//   {start:"YYYY-MM", skipped:{[recurringExpenseId]:true}, months:{"YYYY-MM":{lines:{budgetLineId:amount}, caps:{sectionId:amount}}}}  (older saves had cats:{categoryId:amount}; they are folded into lines)
// Recurring items keep adding themselves BEFORE `start`; from `start` on they only become expenses when you tap Log
// (pr() stops at planCut). Logging uses the same expense id pr() used, so nothing can be added twice.
const plData=d=>{const P=((d&&d.calculators)||{}).planner||{};return{start:P.start||PLAN_START_DEFAULT,months:P.months||{},skipped:P.skipped||{}}};
// The month's plan per BUDGET LINE (returned as `cats`, kept under that name so callers stay simple). Old per-category plans are summed into their lines.
const plMonthOf=(d,mk)=>{const m=plData(d).months[mk]||{};let lines=m.lines;if(!lines&&m.cats)lines=plByLine(plBudMap(d),m.cats);return{cats:lines||{},caps:m.caps||{}}};
const plRound=n=>n<=0?0:n<1000?Math.ceil(n/50)*50:Math.ceil(n/100)*100;
const plFreq={daily:"Daily",weekly:"Weekly",biweekly:"Every 2 weeks",monthly:"Monthly",quarterly:"Quarterly",yearly:"Yearly"};
const plShort=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"});
// Spend per expense category (net of reimbursed / lent parts) inside [from,to).
function plSpend(exps,from,to,loans){const lm=loans?plEmiLineOf(loans):null,m={};for(const e of exps||[]){if(e.type!=="expense"||e.archived||e.date<from||e.date>=to)continue;const k=lm&&e.source==="loan_emi"&&e.loanId&&lm[e.loanId]?"@line:"+lm[e.loanId]:e.category;m[k]=(m[k]||0)+netAmt(e)}return m}
// Loan EMIs live in their own budget lines (Home / Car / Personal / Other EMIs), not under the "bills" category they are logged with.
const plEmiLineKind={home:"homeloan",vehicle:"carloan",personal:"personalloan"};
function plEmiLineOf(loans){const m={};for(const L of loans||[])m[L.id]=plEmiLineKind[L.kind]||"otheremi";return m}
// EMIs of borrowed term loans that fall due in [from,to), with whether each is already recorded as paid on the loan.
function plEmiMonth(data,from,to){
  const out=[];
  for(const L of data.loanTracker||[]){
    if(L.direction==="lent"||L.kind==="flexi"||L.kind==="od"||L.closedAt||!(L.tenure>0))continue;
    let rows;try{rows=loanSchedule(L)}catch(e){continue}
    const pays=new Map((L.payments||[]).map(q=>[q.n,q]));
    for(const r of rows){const d=lnDay(r.due);if(d>=from&&d<to){const q=pays.get(r.n);out.push({id:"emi_"+L.id+"_"+r.n,L,n:r.n,total:rows.length,due:d,amount:r.emi,paid:!!q,paidOn:q?q.date:null,line:plEmiLineKind[L.kind]||"otheremi"})}}
  }
  return out.sort((a,b)=>a.due-b.due);
}
// What each category usually costs: the average of the last `n` earlier periods that had any spending.
function plBaseline(exps,from,n=3,loans){
  const sums=[],recs=[],rx=(exps||[]).filter(e=>e.source==="recurring"||e.source==="loan_emi");
  for(let k=1;k<=n+3&&sums.length<n;k++){const a=new Date(from),b=new Date(from);a.setMonth(a.getMonth()-k);b.setMonth(b.getMonth()-k+1);const s=plSpend(exps,a.getTime(),b.getTime(),loans);if(Object.keys(s).length){sums.push(s);recs.push(plSpend(rx,a.getTime(),b.getTime(),loans))}}
  const mean=arr=>{const o2={};for(const k of new Set(arr.flatMap(x=>Object.keys(x))))o2[k]=Math.round(arr.reduce((a,x)=>a+(x[k]||0),0)/(arr.length||1));return o2};
  return{avg:mean(sums),rec:mean(recs),months:sums.length};  // rec = the part of the average that came from recurring expenses and EMIs
}
// Income logged in a period, and the usual income (average of the last `n` earlier periods that had any).
function plIncomeSum(exps,from,to){let s=0;for(const e of exps||[]){if(e.type==="income"&&!e.archived&&e.date>=from&&e.date<to)s+=e.amount||0}return Math.round(s)}
function plIncomeAvg(exps,from,n=3){const v=[];for(let k=1;k<=n+3&&v.length<n;k++){const a=new Date(from),b=new Date(from);a.setMonth(a.getMonth()-k);b.setMonth(b.getMonth()-k+1);const s=plIncomeSum(exps,a.getTime(),b.getTime());if(s>0)v.push(s)}return{avg:v.length?Math.round(v.reduce((x,y)=>x+y,0)/v.length):0,months:v.length}}
// Recurring expenses for one period: what is already logged, what is still due, what was skipped. `auto` = before the planner start, so the app still adds it by itself.
function plRecMonth(data,from,to,cut){
  const exps=data.expenses||[],have=new Set(exps.map(e=>e.id)),sk=plData(data).skipped,recs=data.recurring||[],byId=new Map(recs.map(r=>[r.id,r])),rows=[];
  for(const e of exps){if(e.source==="recurring"&&e.recurringId&&e.type==="expense"&&e.date>=from&&e.date<to)rows.push({id:e.id,ts:e.date,r:byId.get(e.recurringId)||null,amount:e.amount,state:"done",e,auto:e.date<cut})}
  for(const r of recs){
    let nx=r.nextDate,g=0;const stopEnd=r.stopped?(r.stopDate||0)+86399999:null;
    while(nx&&nx<to&&g<800){
      if(stopEnd!==null&&nx>stopEnd)break;
      if(nx>=from){const id=`rec_${r.id}_${nx}`;if(!have.has(id))rows.push({id,ts:nx,r,amount:r.amount,state:sk[id]?"skipped":"due",auto:nx<cut})}
      nx=nrd(nx,r.frequency);g++;if(nx==null)break;
    }
  }
  // Skipped occurrences sit before the item's nextDate, so list them from the saved skip records (this is what lets a skip be undone).
  for(const id of Object.keys(sk)){
    if(rows.some(x=>x.id===id))continue;
    const m=id.match(/^rec_(.+)_(\d+)$/);if(!m)continue;
    const ts=+m[2],r=byId.get(m[1]);
    if(r&&ts>=from&&ts<to)rows.push({id,ts,r,amount:r.amount,state:"skipped",auto:ts<cut});
  }
  return rows.sort((a,b)=>a.ts-b.ts);
}
// From the planner start on, a recurring item's nextDate means "earliest occurrence not yet logged or skipped".
function plAdvance(recs,exps,skipped,cut){
  const have=new Set(exps.map(e=>e.id));
  return(recs||[]).map(r=>{
    if(!r.nextDate||r.nextDate<cut)return r;
    let nx=r.nextDate,g=0;
    while(nx&&g<800&&(have.has(`rec_${r.id}_${nx}`)||skipped[`rec_${r.id}_${nx}`])){const y=nrd(nx,r.frequency);if(y==null)return r;nx=y;g++}
    return nx&&nx!==r.nextDate?{...r,nextDate:nx}:r;
  });
}
// The Monthly Budget's own structure: sections (Essential, Lifestyle…) with their % limit, each holding lines (Groceries, Transportation…).
// A category belongs to the line it is linked to there (or the best match); anything else goes to "__other".
function plBudMap(data){
  const B=(data.calculators||{}).budget||{},links=B.links||{},groups=budLineGroups(data),cust=Object.fromEntries((((B.lineConfig||{}).customSections)||[]).map(x=>[x.id,x]));
  const secs=groups.expense.map((sc,i)=>{const def=BUD_SECTIONS.find(x=>x.id===sc.id),cs=cust[sc.id];return{id:sc.id,label:sc.label,emoji:sc.emoji,color:(def&&def.color)||(cs&&cs.color)||BUD_SECTION_PALETTE[i%BUD_SECTION_PALETTE.length],thresh:def?def.thresh:(cs&&cs.thresh!=null?cs.thresh:.2),neutral:sc.id==="invest",lines:sc.lines}});
  const lineSec={},lineLabel={__other:"Other"};secs.forEach(sc=>sc.lines.forEach(l=>{lineSec[l.id]=sc.id;lineLabel[l.id]=l.label}));
  const lineOf={};
  for(const[lid,cids]of Object.entries(links)){if(lineSec[lid])for(const cid of cids||[])if(!lineOf[cid])lineOf[cid]=lid}
  for(const cat of ceAll()){if(!lineOf[cat.id]){const lid=budSuggestLine(cat,"expense",groups);if(lid&&lineSec[lid])lineOf[cat.id]=lid}}
  return{secs,lineSec,lineLabel,lineOf};
}
const plLineKey=(bm,cid)=>String(cid).startsWith("@line:")?(bm.lineSec[String(cid).slice(6)]?String(cid).slice(6):"__other"):(bm.lineOf[cid]||"__other");
function plByLine(bm,byCat){const o2={};for(const[k,v]of Object.entries(byCat||{})){const l=plLineKey(bm,k);o2[l]=(o2[l]||0)+(Number(v)||0)}return o2}
const planRecLabel=x=>(x.r&&(x.r.merchant||x.r.payee||x.r.note))||(x.e&&(x.e.merchant||x.e.payee||x.e.note))||((co((x.r&&x.r.category)||(x.e&&x.e.category))||{}).label)||"Recurring";
// Budget lines running ahead of plan this period ("ahead" = ≥80% used and faster than the days gone by; "over" = past the plan).
function planWarnings(data,now=Date.now()){
  const{from,to}=(()=>{const f=ps(new Date(now),data.monthStartDay||1),d=new Date(f);d.setMonth(d.getMonth()+1);return{from:f,to:d.getTime()}})();
  if(from<planCut(data))return[];
  const bm=plBudMap(data),{cats}=plMonthOf(data,plKey(from)),spent=plByLine(bm,plSpend(data.expenses,from,to,data.loanTracker)),frac=Math.min(1,Math.max(.03,(now-from)/(to-from))),daysLeft=Math.max(0,Math.ceil((to-now)/864e5)),out=[];
  for(const[cid,plan]of Object.entries(cats)){
    if(!(plan>0))continue;
    const s=Math.round(spent[cid]||0),pct=s/plan,label=bm.lineLabel[cid]||"Other";
    if(s>plan)out.push({cid,label,spent:s,plan,pct,level:"over",daysLeft});
    else if(pct>=.8&&pct>frac+.15)out.push({cid,label,spent:s,plan,pct,level:"ahead",daysLeft});
  }
  return out.sort((a,b)=>b.pct-a.pct);
}
const planWarnText=(w,cur)=>{const nm=w.label||w.cid;return w.level==="over"?`${nm} is over plan by ${fm(w.spent-w.plan,cur)}.`:`${nm} is at ${Math.round(w.pct*100)}% of plan with ${w.daysLeft} day${w.daysLeft===1?"":"s"} left.`};
// ---- AI ----
function plContext(data,from,to,income,savePct){
  const base0=plBaseline(data.expenses,from,3,data.loanTracker),bm=plBudMap(data),avg=plByLine(bm,base0.avg),recH=plByLine(bm,base0.rec),months=base0.months,{cats,caps}=plMonthOf(data,plKey(from)),spent=plByLine(bm,plSpend(data.expenses,from,to,data.loanTracker));
  const rec=plRecMonth(data,from,to,planCut(data)).filter(x=>x.state!=="skipped"),recBy={};
  rec.forEach(x=>{const k=(x.r&&x.r.category)||(x.e&&x.e.category);if(k){const l=plLineKey(bm,k);recBy[l]=(recBy[l]||0)+(x.amount||0)}});
  plEmiMonth(data,from,to).forEach(e=>{const l=bm.lineSec[e.line]?e.line:"__other";recBy[l]=(recBy[l]||0)+e.amount});
  const ids=new Set([...Object.keys(avg),...Object.keys(cats),...Object.keys(recBy),...Object.keys(spent)]);
  const categories=[...ids].map(id=>({id,label:bm.lineLabel[id]||"Other",group:bm.lineSec[id]||"other",avgPerMonth:Math.round(avg[id]||0),recurringInThatAverage:Math.round(recH[id]||0),spentSoFar:Math.round(spent[id]||0),recurringThisMonth:Math.round(recBy[id]||0),plan:cats[id]||0})).sort((a,b)=>b.avgPerMonth-a.avgPerMonth).slice(0,45);
  return{currency:data.currency,month:new Date(from).toLocaleDateString("en-US",{month:"long",year:"numeric"}),monthlyIncome:Math.round(income||0)||null,savingsTargetPercent:savePct>0?savePct:null,historyMonthsUsed:months,groups:bm.secs.map(sc=>({id:sc.id,label:sc.label,limitPercentOfIncome:sc.thresh!=null?Math.round(sc.thresh*100):null,cap:caps[sc.id]||null})),categories,recurring:rec.map(x=>({what:planRecLabel(x),line:bm.lineLabel[plLineKey(bm,(x.r&&x.r.category)||(x.e&&x.e.category))]||"Other",amount:x.amount,date:new Date(x.ts).toISOString().slice(0,10),state:x.state}))};
}
function plLocalSuggest(ctx){
  const cats={};for(const r of ctx.categories){const v=Math.max(plRound(r.avgPerMonth-(r.recurringInThatAverage||0)+(r.recurringThisMonth||0)),Math.ceil(r.recurringThisMonth||0));if(v>0)cats[r.id]=v}
  return{cats,caps:{},ai:false,note:ctx.historyMonthsUsed?`Based on your usual spending over the last ${ctx.historyMonthsUsed} month${ctx.historyMonthsUsed===1?"":"s"}, and never below what is due from recurring expenses. Add an AI key in Settings for smarter suggestions.`:"There are no earlier months to learn from yet, so only your recurring expenses are filled in."};
}
function plParseJSON(txt){
  let s=String(txt||"").replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");
  const f=s.match(/```(?:json)?\s*([\s\S]*?)```/i);if(f)s=f[1];
  const m=s.match(/\{[\s\S]*\}/);if(!m)throw new Error("AI returned an unexpected format — try again.");
  try{return JSON.parse(m[0])}catch{throw new Error("AI returned an unexpected format — try again.")}
}
// Keep only known ids and positive whole numbers.
function plClean(o2,ctx){
  const okC=new Set(ctx.categories.map(r=>r.id)),okG=new Set(ctx.groups.map(g=>g.id)),cats={},caps={};
  for(const[k,v]of Object.entries((o2&&o2.cats)||{})){const n=Math.round(Number(v));if(okC.has(k)&&isFinite(n)&&n>0)cats[k]=n}
  for(const[k,v]of Object.entries((o2&&o2.caps)||{})){const n=Math.round(Number(v));if(okG.has(k)&&isFinite(n)&&n>0)caps[k]=n}
  return{cats,caps};
}
async function plAISuggest(ctx){
  const sys="You plan a household's monthly spending from their real history. Reply with ONLY one JSON object and no other text: {\"cats\":{\"<categoryId>\":<whole number>},\"caps\":{\"<groupId>\":<whole number>},\"note\":\"<2-3 plain sentences: what you based it on and what you trimmed or kept>\"}. Rules: each entry of \"categories\" is one budget line of the household's monthly budget (for example groceries or rent) and \"groups\" are its sections with a limit as a percent of income; use only the ids given, with the line ids as keys of \"cats\"; every amount is a whole number in the given currency; a line's plan is never below its recurringThisMonth; keep each group's total within its limitPercentOfIncome when monthlyIncome is known; base each plan on avgPerMonth minus recurringInThatAverage plus recurringThisMonth (and spentSoFar if the month has started), trim discretionary categories only gently (at most about 10-15 percent) and never invent spending; leave out categories that have no history and no recurring item; if monthlyIncome is given keep the total at or below monthlyIncome minus the savings target (savingsTargetPercent of income when given, otherwise about 10 percent); caps are optional and must be at least the total of that group's plans.";
  const r=await cAPI({system:sys,max_tokens:1500,messages:[{role:"user",content:"Plan this month:\n"+JSON.stringify(ctx)}]});
  const j=plParseJSON((r.content&&r.content[0]&&r.content[0].text)||"");
  return{...plClean(j,ctx),ai:true,note:String(j.note||"").slice(0,500)};
}
async function plAIChat(ctx,message){
  const sys="You adjust a household's monthly spending plan when asked. Reply with ONLY one JSON object and no other text: {\"reply\":\"<1-3 short plain sentences>\",\"cats\":{\"<categoryId>\":<whole number>},\"caps\":{\"<groupId>\":<whole number>}}. \"cats\" and \"caps\" contain ONLY the entries you change (use {} when the user just asks a question). Use only the ids given, whole numbers, never below a category's recurringThisMonth, and answer questions from the numbers provided.";
  const r=await cAPI({system:sys,max_tokens:1200,messages:[{role:"user",content:"Plan data:\n"+JSON.stringify(ctx)+"\n\nUser: "+message}]});
  const j=plParseJSON((r.content&&r.content[0]&&r.content[0].text)||"");
  return{...plClean(j,ctx),reply:String(j.reply||"").slice(0,600)};
}
// A small bottom sheet that sits above the full-screen Planner (the shared Sht is below it).
function PlSheet({onClose,children}){
  return createPortal(t("div",{style:{position:"fixed",inset:0,zIndex:90,display:"flex",alignItems:"flex-end",justifyContent:"center",background:"rgba(0,0,0,.6)"},onClick:onClose,children:t("div",{onClick:e=>e.stopPropagation(),style:{width:"100%",maxWidth:640,maxHeight:"88dvh",overflowY:"auto",background:c.bg,border:`1px solid ${c.brs}`,borderRadius:"22px 22px 0 0",padding:"18px 18px calc(18px + env(safe-area-inset-bottom,0px))"},children})}),document.body);
}
function BudgetPlanner({data,persist,cur,income,baseStart,onClose,onOpenLoan}){
  const[off,sOff]=useState(0);
  const from=useMemo(()=>{const d=new Date(baseStart);d.setMonth(d.getMonth()+off);return d.getTime()},[baseStart,off]);
  const to=useMemo(()=>{const d=new Date(from);d.setMonth(d.getMonth()+1);return d.getTime()},[from]);
  const mk=plKey(from),label=new Date(from).toLocaleDateString("en-US",{month:"long",year:"numeric"}),cut=planCut(data),active=from>=cut;
  const cals=data.calculators||{},PL=cals.planner||{},P=plData(data),mo=P.months[mk]||{},{cats,caps}=plMonthOf(data,mk);
  const now=Date.now(),isCur=now>=from&&now<to,today0=new Date(now).setHours(0,0,0,0),endToday=today0+86399999;
  const[openG,sOpenG]=useState({}),[gf,sGf]=useState(null),[rev,sRev]=useState(null),[sugg,sSugg]=useState(null),[busy,sBusy]=useState(""),[err,sErr]=useState(""),[chat,sChat]=useState(null),[ask,sAsk]=useState(""),[extra,sExtra]=useState([]),[det,sDet]=useState(null);
  useEffect(()=>{sExtra([]);sSugg(null);sChat(null);sErr("")},[mk]);
  useEffect(()=>{const k=e=>{if(e.key==="Escape")onClose()};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k)},[onClose]);
  const exps=data.expenses||[],bm=plBudMap(data),spent=plByLine(bm,plSpend(exps,from,to,data.loanTracker)),base0=plBaseline(exps,from,3,data.loanTracker),base={avg:plByLine(bm,base0.avg),rec:plByLine(bm,base0.rec),months:base0.months},rec=plRecMonth(data,from,to,cut);
  const savePL=patch=>persist({calculators:{...cals,planner:{...PL,start:PL.start||PLAN_START_DEFAULT,months:{...P.months,[mk]:{...mo,...patch}}}}});
  const setCat=(lid,n)=>{const nc={...cats};if(n==null||!(n>0))delete nc[lid];else nc[lid]=n;savePL({lines:nc,cats:undefined})};
  const setCap=(sid,n)=>{const nc={...caps};if(n==null||!(n>0))delete nc[sid];else nc[sid]=n;savePL({caps:nc})};
  // ---- recurring: log / skip / undo ----
  const nextBack=(recs,row)=>(recs||[]).map(r=>r.id===(row.r&&row.r.id)&&r.nextDate&&row.ts<r.nextDate&&row.ts>=cut?{...r,nextDate:row.ts}:r);
  const logRows=rows=>{
    const have=new Set(exps.map(e=>e.id)),add=rows.filter(x=>x.r&&!have.has(x.id)).map(x=>recMkExpense(x.r,x.ts));
    if(!add.length)return;
    const exps2=[...add,...exps].sort((a,b)=>b.date-a.date);
    persist({expenses:exps2,recurring:plAdvance(data.recurring,exps2,P.skipped,cut)});
  };
  const setSkip=(row,on)=>{
    const sk={...P.skipped};if(on)sk[row.id]=true;else delete sk[row.id];
    persist({calculators:{...cals,planner:{...PL,start:PL.start||PLAN_START_DEFAULT,skipped:sk}},recurring:on?plAdvance(data.recurring,exps,sk,cut):nextBack(data.recurring,row)});
  };
  const undoLog=row=>persist({expenses:exps.filter(e=>e.id!==row.id),recurring:nextBack(data.recurring,row)});
  // ---- totals ----
  const planned=Object.values(cats).reduce((a,v)=>a+(Number(v)||0),0),spentAll=Object.values(spent).reduce((a,v)=>a+v,0);
  const dueRows=rec.filter(x=>x.state==="due"&&!x.auto),dueNow=dueRows.filter(x=>x.ts<=endToday),toLog=dueRows.reduce((a,x)=>a+(x.amount||0),0);
  const recDue={};dueRows.forEach(x=>{const k=x.r&&x.r.category;if(k){const lk=plLineKey(bm,k);recDue[lk]=(recDue[lk]||0)+(x.amount||0)}});
  const warns=isCur&&active?planWarnings(data,now):[];
  // ---- fixed commitments: recurring expenses + loan EMIs for this month ----
  const emi=plEmiMonth(data,from,to),emiLn=e=>bm.lineSec[e.line]?e.line:"__other",fixedBy={};
  rec.filter(x=>x.state!=="skipped").forEach(x=>{const k=(x.r&&x.r.category)||(x.e&&x.e.category);if(k){const lk=plLineKey(bm,k);fixedBy[lk]=(fixedBy[lk]||0)+(x.amount||0)}});
  emi.forEach(e=>{const lk=emiLn(e);fixedBy[lk]=(fixedBy[lk]||0)+e.amount});
  const fixedRec=rec.filter(x=>x.state!=="skipped").reduce((a,x)=>a+(x.amount||0),0),fixedEmi=emi.reduce((a,e)=>_ad(a,e.amount),0),fixedTot=fixedRec+fixedEmi;
  const flexPlan=Object.keys(cats).reduce((a,l)=>a+Math.max(0,(cats[l]||0)-(fixedBy[l]||0)),0),shortfall=Object.keys(fixedBy).reduce((a,l)=>a+Math.max(0,(fixedBy[l]||0)-(cats[l]||0)),0);
  // ---- income & what is left ----
  const incHist=plIncomeAvg(exps,from),incNow=plIncomeSum(exps,from,to),incAuto=off===0&&income>0?income:incHist.avg,incSet=mo.income>0,inc=incSet?mo.income:incAuto;
  const incNote=incSet?"Set by you":(off===0&&income>0?"From your Monthly Budget":incHist.months?"Average of your last "+incHist.months+" month"+(incHist.months===1?"":"s"):"Not set yet");
  const goals=PL.goals||[],goalDone=mo.goalDone||{},goalsMonthly=goals.filter(g=>!((g.saved||0)>=g.target)).reduce((a,g)=>a+(g.monthly||0),0);
  const savePct=mo.savePct>0?mo.savePct:0,saveAmt=Math.round(inc*savePct/100),leftAlloc=inc-saveAmt-goalsMonthly-planned,usable=inc-saveAmt-goalsMonthly;
  const pf=new Date(from);pf.setMonth(pf.getMonth()-1);const prevPlan=plMonthOf(data,plKey(pf.getTime())),prevHas=Object.keys(prevPlan.cats).length>0,prevName=pf.toLocaleDateString("en-US",{month:"short"});
  // ---- budget lines under their sections, like the Monthly Budget ----
  const otherKey="__other",otherUsed=(cats[otherKey]>0)||(spent[otherKey]>0)||(base.avg[otherKey]>0)||(recDue[otherKey]>0)||(fixedBy[otherKey]>0);
  const secList=[...bm.secs,...(otherUsed?[{id:"other",label:"Other",emoji:"📌",color:c.td,thresh:null,neutral:true,lines:[{id:otherKey,label:"Other (not in a budget line)"}]}]:[])].filter(sc=>sc.lines.length);
  // ---- AI ----
  const nameOf=id=>bm.lineLabel[id]||"Other";
  const noKey=()=>{sErr("Add your AI key in Settings to use this. A plan from your own history still works.")};
  const suggest=async()=>{
    sBusy("suggest");sErr("");
    try{
      const ctx=plContext(data,from,to,inc,savePct);let r=null;
      if(gAK()){try{r=await plAISuggest(ctx);if(!Object.keys(r.cats).length)r=null}catch(e){if(!(e&&e.code==="NO_API_KEY"))sErr("AI could not answer ("+((e&&e.message)||e)+"), so this plan comes from your history instead.")}}
      sSugg(r||plLocalSuggest(ctx));
    }catch(e){sErr(String((e&&e.message)||e))}finally{sBusy("")}
  };
  const send=async()=>{
    const m=ask.trim();if(!m)return;
    if(!gAK()){noKey();return}
    sBusy("chat");sErr("");sChat(null);
    try{sChat(await plAIChat(plContext(data,from,to,inc,savePct),m))}
    catch(e){sErr(e&&e.code==="NO_API_KEY"?"Add your AI key in Settings to use this.":"AI could not answer: "+((e&&e.message)||e))}
    finally{sBusy("")}
  };
  const applyChat=()=>{savePL({lines:{...cats,...chat.cats},cats:undefined,caps:{...caps,...chat.caps}});sChat(null);sAsk("")};
  const applySugg=()=>{savePL({lines:{...cats,...sugg.cats},cats:undefined,caps:{...caps,...sugg.caps}});sSugg(null)};
  // ---- goals ----
  const saveTop=patch=>persist({calculators:{...cals,planner:{...PL,start:PL.start||PLAN_START_DEFAULT,...patch}}});
  const setGoal=(id,patch)=>saveTop({goals:goals.map(g=>g.id===id?{...g,...patch}:g)});
  const delGoal=id=>saveTop({goals:goals.filter(g=>g.id!==id)});
  const putAside=g=>{const amt=Math.round(Math.min(g.monthly||0,Math.max(0,g.target-(g.saved||0))));if(!(amt>0))return;saveTop({goals:goals.map(x=>x.id===g.id?{...x,saved:(x.saved||0)+amt}:x),months:{...P.months,[mk]:{...mo,goalDone:{...goalDone,[g.id]:amt}}}})};
  const undoAside=g=>{const amt=goalDone[g.id]||0,gd={...goalDone};delete gd[g.id];saveTop({goals:goals.map(x=>x.id===g.id?{...x,saved:Math.max(0,(x.saved||0)-amt)}:x),months:{...P.months,[mk]:{...mo,goalDone:gd}}})};
  const addGoal=()=>{const target=parseFloat(gf.target),monthly=parseFloat(gf.monthly)||0;if(!gf.name.trim()||!(target>0))return;saveTop({goals:[...goals,{id:"goal_"+uid(),name:gf.name.trim(),target,saved:0,monthly}]});sGf(null)};
  // ---- month-end review ----
  const nf=new Date(from);nf.setMonth(nf.getMonth()+1);const nk=plKey(nf.getTime()),nName=nf.toLocaleDateString("en-US",{month:"short"});
  const buildReview=()=>{
    const rows=[...new Set([...Object.keys(cats),...Object.keys(spent)])].map(id=>({id,label:bm.lineLabel[id]||"Other",plan:cats[id]||0,sp:Math.round(spent[id]||0)})).filter(r=>r.plan||r.sp).map(r=>({...r,diff:r.sp-r.plan}));
    const over=rows.filter(r=>r.plan>0&&r.diff>0).sort((a,b)=>b.diff-a.diff).slice(0,5),under=rows.filter(r=>r.plan>0&&r.diff<0).sort((a,b)=>a.diff-b.diff).slice(0,3),unplanned=rows.filter(r=>!r.plan&&r.sp>0).sort((a,b)=>b.sp-a.sp);
    const unplannedTotal=unplanned.reduce((a,r)=>a+r.sp,0),saved=incNow>0?incNow-spentAll:null,rate=incNow>0?Math.round(saved/incNow*100):null,lines=[];
    if(planned>0)lines.push(spentAll<=planned?"You spent "+fm(planned-spentAll,cur)+" less than planned.":"You spent "+fm(spentAll-planned,cur)+" more than planned.");
    if(over[0])lines.push(over[0].label+" went furthest over plan, by "+fm(over[0].diff,cur)+".");
    if(unplannedTotal>0)lines.push(fm(unplannedTotal,cur)+" went on lines you had not planned"+(unplanned[0]?", mostly "+unplanned[0].label:"")+".");
    if(rate!=null)lines.push("You kept "+fm(saved,cur)+" of "+fm(incNow,cur)+" received ("+rate+"%)"+(savePct>0?(rate>=savePct?", meeting your "+savePct+"% target.":", short of your "+savePct+"% target."):"."));
    if(!lines.length)lines.push("There is not enough in this month to review yet.");
    return{rows,over,under,unplanned,unplannedTotal,saved,rate,lines};
  };
  const openReview=()=>{sErr("");sRev({r:buildReview(),ai:null})};
  const reviewAI=async()=>{
    if(!gAK()){sErr("Add your AI key in Settings to use this.");return}
    sBusy("review");sErr("");
    try{
      const ctx=plContext(data,from,to,inc,savePct);
      const sys="You review a household's month and plan the next one. Reply with ONLY one JSON object and no other text: {\"note\":\"<3-5 short plain sentences: what went well, what went over and the likely reason, and one or two concrete changes>\",\"cats\":{\"<lineId>\":<whole number>}}. \"cats\" is a suggested plan for NEXT month using only the line ids in \"categories\", whole numbers, and only for lines you would set; a line's plan is never below its recurringThisMonth. Use only the numbers given.";
      const r=await cAPI({system:sys,max_tokens:1500,messages:[{role:"user",content:"Month to review:\n"+JSON.stringify({ctx,planVsActual:rev.r.rows.map(x=>({id:x.id,label:x.label,plan:x.plan,spent:x.sp})),incomeReceived:incNow})}]});
      const j=plParseJSON((r.content&&r.content[0]&&r.content[0].text)||"");
      sRev(v=>({...v,ai:{...plClean(j,ctx),note:String(j.note||"").slice(0,800)}}));
    }catch(e){sErr(e&&e.code==="NO_API_KEY"?"Add your AI key in Settings to use this.":"AI could not answer: "+((e&&e.message)||e))}
    finally{sBusy("")}
  };
  const applyNext=()=>{const nm=P.months[nk]||{},curN=plMonthOf(data,nk).cats;persist({calculators:{...cals,planner:{...PL,start:PL.start||PLAN_START_DEFAULT,months:{...P.months,[nk]:{...nm,lines:{...curN,...rev.ai.cats},cats:undefined}}}}});sRev(null)};
  // ---- UI pieces ----
  const tile=(k,v,sub,col,onClick,wrap)=>{
    const inner=[o("div",{key:"k",className:"f ia jb",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:k}),onClick&&t("span",{style:{fontSize:13,color:c.tm,lineHeight:1},children:"›"})]}),t("div",{key:"v",className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col,marginTop:3},children:v}),t("div",{key:"s",className:wrap?"":"tru",style:{fontSize:10,color:c.tm,marginTop:1,lineHeight:1.35},children:sub})];
    const st={flex:1,minWidth:0,background:c.sf2,borderRadius:10,padding:"9px 11px"};
    return onClick?t("button",{key:k,onClick,"aria-label":"Show what is counted in "+k,className:"act98 trt",style:{...st,border:"none",textAlign:"left",color:"inherit",display:"block"},children:inner}):o("div",{key:k,style:st,children:inner});
  };
  // ---- savings this month: money moved into savings pots, plus goal amounts put aside ----
  const savMv=savMoves(exps).filter(e=>e.date>=from&&e.date<to),savPots=data.savingsPots||[],savPotNet=Math.round(savMv.reduce((a,e)=>a+savSigned(e),0)),savTot=savPotNet,savPctDone=saveAmt>0?Math.max(0,Math.min(100,savTot/saveAmt*100)):0,savMet=saveAmt>0&&savTot>=saveAmt;
  const savCard=t("button",{key:"savcard",onClick:()=>sDet("save"),"aria-label":"Show savings details",className:"w100 act98 trt",style:{display:"block",textAlign:"left",background:"transparent",border:"none",padding:0,color:"inherit",marginTop:12},children:lnCard([
    o("div",{key:"h",className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"SAVINGS THIS MONTH"}),t("span",{style:{fontSize:13,color:c.tm},children:"›"})]}),
    o("div",{key:"n",className:"f ia jb",style:{marginTop:10,gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:600,color:savTot>0?c.mt:c.tx},children:fm(savTot,cur)}),t("span",{style:{fontSize:11.5,color:c.tm},children:saveAmt>0?"target "+fm(saveAmt,cur):"no target set"})]}),
    saveAmt>0&&t("div",{key:"b",style:{height:6,borderRadius:3,background:c.sf2,overflow:"hidden",marginTop:10},children:t("div",{style:{width:savPctDone+"%",height:"100%",background:savMet?c.mt:c.gd,borderRadius:3}})}),
    t("div",{key:"f",style:{fontSize:10.5,color:c.tm,marginTop:6,lineHeight:1.45},children:saveAmt>0?(savMet?"Target met"+(savTot>saveAmt?", "+fm(savTot-saveAmt,cur)+" extra":""):fm(saveAmt-savTot,cur)+" still to save")+" · "+savMv.length+" savings move"+(savMv.length===1?"":"s"):"Set “Save at least” above to track a target. "+savMv.length+" savings move"+(savMv.length===1?"":"s")+" this month."})
  ],{marginBottom:0})});
  // ---- "what is counted" sheet shared by the tiles ----
  const dRow=(k,l,sub,v,col)=>o("div",{key:k,className:"f ia jb",style:{padding:"8px 0",borderBottom:`1px solid ${c.brs}`,gap:10},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:l}),sub&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:sub})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:col||c.tx,flexShrink:0},children:v})]});
  const dHead=(k,x)=>t("div",{key:k,style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"14px 0 2px"},children:x});
  const dTot=(l,v)=>o("div",{key:"tot"+l,className:"f ia jb",style:{padding:"10px 0 2px",fontSize:13.5,fontWeight:600,color:c.tx},children:[t("span",{children:l}),t("span",{style:{fontFamily:'var(--nf)'},children:v})]});
  const dNone=x=>t("div",{key:"none"+x,style:{fontSize:12,color:c.tm,padding:"8px 0"},children:x});
  const recDetRows=rec.filter(x=>x.state!=="skipped").sort((a,b)=>a.ts-b.ts).map(x=>dRow("r"+x.id,planRecLabel(x),plShort(x.ts)+(x.state==="done"?" · logged":x.auto?" · adds itself":" · to log"),fm(x.amount||0,cur)));
  const emiDetRows=emi.map(e=>dRow(e.id,(e.L.lender||"Loan")+" EMI",plShort(e.due)+" · "+(e.paid?"paid":"to pay")+" · "+e.n+" of "+e.total,fm(e.amount,cur)));
  const detInfo=(()=>{
    if(!det)return null;
    const ent=obj=>Object.entries(obj).filter(([,v])=>v>0).sort((a,b)=>b[1]-a[1]);
    if(det==="planned")return{title:"Planned · "+label,sub:"Every budget line you have put an amount on.",body:[...(ent(cats).length?ent(cats).map(([id,v])=>dRow(id,nameOf(id),null,fm(v,cur))):[dNone("Nothing planned yet.")]),dTot("Total planned",fm(planned,cur))]};
    if(det==="spent")return{title:"Spent · "+label,sub:"Expenses logged in this month, by budget line, against the plan.",body:[...(ent(spent).length?ent(spent).map(([id,v])=>dRow(id,nameOf(id),cats[id]>0?"plan "+fm(cats[id],cur):"not planned",fm(v,cur),cats[id]>0&&v>cats[id]?c.co:c.tx)):[dNone("Nothing spent yet.")]),dTot("Total spent",fm(spentAll,cur))]};
    if(det==="tolog")return{title:(active?"To log":"Logged")+" · "+label,sub:active?"Recurring expenses that are due but not logged yet.":"Recurring expenses already logged this month.",body:(()=>{const rows=active?dueRows:rec.filter(x=>x.state==="done");const tot=rows.reduce((a,x)=>a+(x.amount||0),0);return[...(rows.length?rows.sort((a,b)=>a.ts-b.ts).map(x=>dRow("r"+x.id,planRecLabel(x),plShort(x.ts)+(x.auto?" · adds itself":""),fm(x.amount||0,cur))):[dNone(active?"Nothing waiting to be logged.":"Nothing logged.")]),dTot("Total",fm(tot,cur))]})()};
    if(det==="fixed")return{title:"Fixed · "+label,sub:"Recurring expenses (skipped ones are left out) plus loan EMIs falling in this month.",body:[dHead("h1","RECURRING · "+fm(fixedRec,cur)),...(recDetRows.length?recDetRows:[dNone("No recurring expenses this month.")]),dHead("h2","LOAN EMIs · "+fm(fixedEmi,cur)),...(emiDetRows.length?emiDetRows:[dNone("No EMIs this month.")]),dTot("Total fixed",fm(fixedTot,cur))]};
    if(det==="flex"){const fl=Object.keys(cats).map(l=>({l,v:Math.max(0,(cats[l]||0)-(fixedBy[l]||0))})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);return{title:"Flexible · "+label,sub:"What you planned on each line above its fixed items (plan minus recurring and EMIs).",body:[...(fl.length?fl.map(x=>dRow(x.l,nameOf(x.l),"plan "+fm(cats[x.l]||0,cur)+(fixedBy[x.l]>0?" − fixed "+fm(fixedBy[x.l],cur):""),fm(x.v,cur))):[dNone("Nothing flexible is planned.")]),dTot("Total flexible",fm(flexPlan,cur))]}}
    if(det==="left")return{title:leftAlloc>=0?"Left to allocate":"Over by",sub:"Income minus what is kept aside and planned.",body:[dRow("a","Expected income",incNote,fm(inc,cur)),dRow("b","Save at least"+(savePct>0?" ("+savePct+"%)":""),null,"− "+fm(saveAmt,cur)),goalsMonthly>0&&dRow("g","Savings goals","monthly amounts","− "+fm(goalsMonthly,cur)),dRow("p","Planned spending",Object.keys(cats).length+" budget lines","− "+fm(planned,cur)),dTot(leftAlloc>=0?"Left to allocate":"Over by",fm(Math.abs(leftAlloc),cur))].filter(Boolean)};
    if(det==="save"){const pn=id=>{const p=savPots.find(x=>x.id===id);return p?p.name:"Savings"};return{title:"Savings · "+label,sub:saveAmt>0?"Target "+fm(saveAmt,cur)+" ("+savePct+"% of "+fm(inc,cur)+"). Counts money moved into savings pots, less withdrawals.":"Counts money moved into savings pots, less withdrawals.",body:[dHead("h1","SAVINGS POTS · "+fm(savPotNet,cur)),...(savMv.length?savMv.map(e=>dRow(e.id,pn(e.potId),plShort(e.date)+" · "+(e.savingsKind==="withdraw"?"withdrawn":"deposited"),(e.savingsKind==="withdraw"?"− ":"")+fm(e.amount||0,cur),e.savingsKind==="withdraw"?c.co:c.mt)):[dNone("No savings moves this month.")]),dTot("Total saved",fm(savTot,cur)),saveAmt>0&&dRow("tg","Target",null,fm(saveAmt,cur))].filter(Boolean)}}
    return null;
  })();
  const detEl=detInfo&&t(PlSheet,{onClose:()=>sDet(null),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:700,color:c.tx},children:detInfo.title}),
    t("div",{style:{fontSize:12,color:c.td,margin:"4px 0 6px",lineHeight:1.45},children:detInfo.sub}),
    ...detInfo.body,
    o("div",{className:"f",style:{marginTop:16},children:[lnBtn("Close",()=>sDet(null))]})]})});
  const secLabel=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"18px 2px 8px"},children:x});
  const pill=(txt,col)=>t("span",{style:{fontSize:9.5,color:col,border:`1px solid ${col}66`,borderRadius:999,padding:"1px 7px",flexShrink:0},children:txt});
  const recRow=x=>{
    const cc=co((x.r&&x.r.category)||(x.e&&x.e.category)),overdue=x.state==="due"&&x.ts<today0;
    const right=x.state==="done"?o("div",{className:"f ia",style:{gap:10},children:[!x.auto&&x.r&&t("button",{onClick:()=>undoLog(x),className:"act95 trt","aria-label":"Undo log",style:{background:"transparent",border:"none",color:c.tm,fontSize:11,textDecoration:"underline",padding:0},children:"Undo"}),t("span",{style:{fontSize:11.5,color:c.mt,minWidth:56,textAlign:"right"},children:"✓ Logged"})]})
      :x.state==="skipped"?o("div",{className:"f ia",style:{gap:10},children:[t("button",{onClick:()=>setSkip(x,false),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:11,textDecoration:"underline",padding:0},children:"Undo"}),t("span",{style:{fontSize:11.5,color:c.tm,minWidth:56,textAlign:"right"},children:"Skipped"})]})
      :x.auto?t("span",{style:{fontSize:11,color:c.tm},children:"Adds itself"})
      :o("div",{className:"f ia",style:{gap:10},children:[t("button",{onClick:()=>setSkip(x,true),className:"act95 trt","aria-label":"Skip",style:{background:"transparent",border:"none",color:c.tm,fontSize:11,padding:0},children:"Skip"}),t("button",{onClick:()=>logRows([x]),className:"act95 tr",style:{padding:"7px 16px",borderRadius:10,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:13,fontWeight:600},children:"Log"})]});
    return o("div",{key:x.id,className:"f ia jb",style:{padding:"10px 0",borderBottom:`1px solid ${c.brs}`,gap:10,opacity:x.state==="due"?1:.7},children:[
      o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{fontSize:20,flexShrink:0},children:cc?cc.emoji:"🔁"}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:planRecLabel(x)}),o("div",{className:"f ia",style:{gap:6,marginTop:2,flexWrap:"wrap"},children:[t("span",{style:{fontSize:11,color:c.tm},children:plShort(x.ts)+(x.r?" · "+(plFreq[x.r.frequency]||""):"")}),overdue&&pill("Overdue",c.co)]})]})]}),
      o("div",{className:"f ia",style:{gap:12,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:fm(x.amount,cur)}),right]})]});
  };
  const fillSec=sec=>{const nl={...cats};sec.lines.forEach(l=>{if(!(nl[l.id]>0)){const v=Math.max(plRound((base.avg[l.id]||0)-(base.rec[l.id]||0)+(fixedBy[l.id]||0)),Math.ceil(fixedBy[l.id]||0));if(v>0)nl[l.id]=v}});savePL({lines:nl,cats:undefined})};
  const lineRow=l=>{
    const plan=cats[l.id]||0,sp=Math.round(spent[l.id]||0),left=plan-sp,pct=plan>0?sp/plan:0,col=sp>plan&&plan>0?c.co:pct>=.8?c.gd:c.mt,rd=recDue[l.id]||0,us=base.avg[l.id]||0,fx=fixedBy[l.id]||0,quiet=!plan&&!sp&&!us&&!rd&&!fx;
    return o("div",{key:l.id,style:{padding:quiet?"6px 0":"9px 0",borderBottom:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:12.5,color:quiet?c.td:c.tx},children:l.label}),t(ASNum,{value:plan>0?plan:null,placeholder:us>0?String(Math.round(us)):"0",prefix:cur,width:92,onSave:n=>setCat(l.id,n)})]}),
      plan>0&&t("div",{style:{height:5,borderRadius:3,background:c.sf2,overflow:"hidden",marginTop:7},children:t("div",{style:{width:Math.min(100,pct*100)+"%",height:"100%",background:col,borderRadius:3}})}),
      !quiet&&o("div",{className:"f jb",style:{fontSize:10.5,color:c.tm,marginTop:4,gap:8},children:[t("span",{children:fm(sp,cur)+" spent"+(rd>0?" · "+fm(rd,cur)+" recurring due":"")}),t("span",{style:{color:plan>0?(left<0?c.co:c.td):c.tm},children:plan>0?(left>=0?fm(left,cur)+" left":fm(-left,cur)+" over"):(us>0?"usually "+fm(us,cur):"not planned")})]}),
      fx>0&&plan>0&&plan<fx&&t("div",{style:{fontSize:10.5,color:c.gd,marginTop:3},children:"Plan is below its fixed items this month ("+fm(fx,cur)+")"})]});
  };
  const secBlock=sec=>{
    const gp=sec.lines.reduce((a,l)=>a+(cats[l.id]||0),0),cap=caps[sec.id]||0,overCap=cap>0&&gp>cap;
    const pctN=sec.thresh!=null?Math.round(sec.thresh*100):null,lim=inc>0&&pctN!=null?Math.round(inc*sec.thresh):0,ok=sec.neutral?gp>=lim:gp<=lim;
    const msg=pctN==null||!(inc>0)?"":gp>0?(sec.neutral?(ok?"Meets the "+pctN+"% aim ("+fm(lim,cur)+")":"Below the "+pctN+"% aim by "+fm(lim-gp,cur)):(ok?"Within the "+pctN+"% limit ("+fm(lim,cur)+")":"Over the "+pctN+"% limit by "+fm(gp-lim,cur))):(sec.neutral?"Aim for "+pctN+"% = ":"Limit "+pctN+"% = ")+fm(lim,cur);
    const col=gp>0&&inc>0&&pctN!=null?(ok?c.mt:sec.neutral?c.gd:c.co):c.td;
    return o("div",{key:sec.id,style:{marginTop:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"12px 14px"},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1,color:sec.color},children:sec.emoji+" "+sec.label.toUpperCase()}),o("div",{className:"f ia",style:{gap:8},children:[inc>0&&gp>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm},children:(Math.round(gp/inc*1000)/10)+"%"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:700,color:c.tx},children:fm(gp,cur)})]})]}),
      msg&&t("div",{style:{fontSize:11,color:col,marginTop:4},children:msg}),
      inc>0&&pctN!=null&&lim>0&&o("div",{style:{position:"relative",height:6,borderRadius:3,background:c.sf2,margin:"8px 0 2px"},children:[t("div",{key:"b",style:{width:Math.min(100,gp/(lim*2)*100)+"%",height:"100%",borderRadius:3,background:col==="c.td"?c.td:col}}),t("div",{key:"k",style:{position:"absolute",left:"50%",top:-2,width:2,height:10,background:c.tm,borderRadius:1}})]}),
      o("div",{className:"f ia jb",style:{marginTop:8},children:[t("button",{onClick:()=>fillSec(sec),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:11.5,padding:0},children:"✨ Fill from history"}),sec.id!=="other"&&o("div",{className:"f ia",style:{gap:4},children:[t("span",{style:{fontSize:10,color:c.tm},children:"cap"}),t(ASNum,{value:cap>0?cap:null,placeholder:"none",prefix:"",width:74,onSave:n=>setCap(sec.id,n)})]})]}),
      overCap&&t("div",{style:{fontSize:10.5,color:c.co,marginTop:4},children:"Lines in this section add up to "+fm(gp-cap,cur)+" more than its cap"}),
      ...sec.lines.map(lineRow)]});
  };
  const chgList=(o2,from2)=>[...Object.entries(o2.cats||{}).map(([id,v])=>({k:"c"+id,l:nameOf(id),a:from2.cats[id]||0,b:v})),...Object.entries(o2.caps||{}).map(([id,v])=>({k:"g"+id,l:"Cap · "+((bm.secs.find(sc=>sc.id===id)||{}).label||id),a:from2.caps[id]||0,b:v}))];
  // A daily / weekly item has many dates in a month: show it as one row (with its dates folded away) instead of one row per date.
  const recGroups=(()=>{const m=new Map();rec.forEach(x=>{const k=x.r?x.r.id:x.id;if(!m.has(k))m.set(k,[]);m.get(k).push(x)});return[...m.values()].sort((a,b)=>a[0].ts-b[0].ts)})();
  const recGroupRow=items=>{
    if(items.length===1)return recRow(items[0]);
    const f=items[0],gid=f.r?f.r.id:f.id,cc=co((f.r&&f.r.category)||(f.e&&f.e.category)),open=!!openG[gid];
    const live=items.filter(x=>x.state!=="skipped"),done=items.filter(x=>x.state==="done").length,due=items.filter(x=>x.state==="due"&&!x.auto),dueNowG=due.filter(x=>x.ts<=endToday),auto=items.some(x=>x.auto&&x.state==="due");
    const total=live.reduce((a,x)=>a+(x.amount||0),0);
    return o("div",{key:"g"+gid,style:{borderBottom:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{padding:"10px 0",gap:10},children:[
        o("button",{onClick:()=>sOpenG(v=>({...v,[gid]:!v[gid]})),"aria-expanded":open,"aria-label":(open?"Hide":"Show")+" dates of "+planRecLabel(f),className:"f ia minw0 act98 trt",style:{gap:10,background:"transparent",border:"none",color:"inherit",textAlign:"left",padding:0,flex:1},children:[t("span",{style:{fontSize:20,flexShrink:0},children:cc?cc.emoji:"🔁"}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:planRecLabel(f)}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:(f.r?(plFreq[f.r.frequency]||"")+" · ":"")+items.length+" times"+(done?" · "+done+" logged":"")+(due.length?" · "+due.length+" to log":"")}),t("span",{style:{fontSize:10.5,color:c.tm,display:"inline-block",transform:open?"rotate(90deg)":"none",transition:"transform .2s"},children:"›"})]})]}),
        o("div",{className:"f ia",style:{gap:12,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:fm(total,cur)}),dueNowG.length>0?t("button",{onClick:()=>logRows(dueNowG),className:"act95 tr",style:{padding:"7px 14px",borderRadius:10,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:13,fontWeight:600},children:"Log "+dueNowG.length}):t("span",{style:{fontSize:11.5,color:due.length||auto?c.tm:c.mt,minWidth:56,textAlign:"right"},children:auto?"Adds itself":due.length?"Not yet due":"✓ All logged"})]})]}),
      open&&o("div",{style:{paddingLeft:12,borderLeft:`2px solid ${c.brs}`,marginBottom:6},children:items.map(recRow)})]});
  };
  const suggEl=sugg&&t(PlSheet,{onClose:()=>sSugg(null),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:700,color:c.tx},children:"Suggested plan · "+label}),
    t("div",{style:{fontSize:12,color:c.td,margin:"4px 0 10px",lineHeight:1.45},children:(sugg.ai?"✨ ":"")+(sugg.note||"")}),
    !Object.keys(sugg.cats).length&&t("div",{style:{fontSize:12.5,color:c.tm,padding:"10px 0"},children:"Nothing to suggest yet — log some expenses or add recurring ones first."}),
    ...Object.entries(sugg.cats).sort((a,b)=>b[1]-a[1]).map(([cid,v])=>o("div",{key:cid,className:"f ia jb",style:{padding:"7px 0",borderBottom:`1px solid ${c.brs}`,gap:8},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:nameOf(cid)}),t("div",{style:{fontSize:10.5,color:c.tm},children:(cats[cid]>0?"Now "+fm(cats[cid],cur)+" · ":"")+(base.avg[cid]>0?"usually "+fm(base.avg[cid],cur):"no history")})]}),
      t(ASNum,{value:v,prefix:cur,width:92,onSave:n=>sSugg(s=>{const nc={...s.cats};if(n>0)nc[cid]=n;else delete nc[cid];return{...s,cats:nc}})})]})),
    ...Object.entries(sugg.caps||{}).map(([gid,v])=>o("div",{key:"g"+gid,className:"f ia jb",style:{padding:"7px 0",borderBottom:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,color:c.tx},children:"Cap · "+((bm.secs.find(sc=>sc.id===gid)||{}).label||gid)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(v,cur)})]})),
    o("div",{className:"f jb",style:{margin:"10px 0 0",fontSize:12,color:c.td},children:[t("span",{children:"Total"}),t("span",{style:{fontFamily:'var(--nf)',color:c.tx},children:fm(Object.values(sugg.cats).reduce((a,v)=>a+v,0),cur)})]}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",()=>sSugg(null)),lnBtn("Apply to plan",applySugg,true,Object.keys(sugg.cats).length?null:{opacity:.5})]}),
    t("div",{style:{fontSize:10.5,color:c.tm,textAlign:"center",marginTop:8},children:"This only fills the plan. You can still change any amount afterwards."})]})});
  const overlay=t("div",{style:{position:"fixed",inset:0,zIndex:80,background:c.bg||"#0a0a0a",overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"0 20px 90px"},children:o("div",{style:{maxWidth:640,margin:"0 auto"},children:[
    o("div",{className:"f ia jb",style:{position:"sticky",top:0,zIndex:2,background:c.bg||"#0a0a0a",padding:"calc(10px + max(env(safe-area-inset-top),var(--sat-fb,0px))) 0 10px",marginBottom:8,gap:8},children:[t("button",{onClick:onClose,"aria-label":"Close planner",className:"act95 trt",style:{height:38,padding:"0 14px",borderRadius:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:13,fontWeight:600},children:"✕ Close"}),t("div",{style:{fontFamily:c.hf,fontSize:20},children:t("em",{children:"Planner"})}),t("div",{style:{width:78}})]}),
    o("div",{className:"f ia jb",style:{marginBottom:12,gap:8},children:[t(IB,{onClick:()=>sOff(v=>v-1),size:32,children:t(CL,{size:16,color:c.tx})}),t("div",{className:"tc f1",style:{fontFamily:c.hf,fontSize:16,color:c.tx},children:label}),t(IB,{onClick:()=>sOff(v=>v+1),size:32,children:t(CR,{size:16,color:c.tx})})]}),
    !active&&lnCard([t("div",{key:"a",style:{fontSize:12.5,color:c.td,lineHeight:1.5},children:"Recurring expenses before "+new Date(cut).toLocaleDateString("en-US",{month:"long",year:"numeric"})+" still add themselves, so this month is left exactly as it is. You can still set amounts to compare against."})],{background:c.sf2}),
    o("div",{className:"f",style:{gap:8,marginBottom:6},children:[tile("PLANNED",fm(planned,cur),Object.keys(cats).length+" budget lines",c.tx,()=>sDet("planned")),tile("SPENT",fm(spentAll,cur),planned>0?Math.round(spentAll/planned*100)+"% of plan":"so far",spentAll>planned&&planned>0?c.co:c.tx,()=>sDet("spent")),tile(active?"TO LOG":"LOGGED",fm(active?toLog:rec.filter(x=>x.state==="done").reduce((a,x)=>a+(x.amount||0),0),cur),active?(dueRows.length+" recurring"):"recurring",c.gd,()=>sDet("tolog"))]}),
    lnCard([
      t("div",{key:"t",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"INCOME & LEFT TO ALLOCATE"}),
      o("div",{key:"i",className:"f ia jb",style:{gap:8},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:"Expected income"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2},children:incNote+(incNow>0?" · received so far "+fm(incNow,cur):"")})]}),o("div",{className:"f ia",style:{gap:6},children:[incSet&&t("button",{onClick:()=>savePL({income:undefined}),"aria-label":"Use the automatic income",title:"Use automatic",className:"act95 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:14,padding:2},children:"↺"}),t(ASNum,{value:incSet?mo.income:null,placeholder:String(incAuto||0),prefix:cur,width:104,onSave:n=>savePL({income:n>0?n:undefined})})]})]}),
      o("div",{key:"s",className:"f ia jb",style:{gap:8,marginTop:12},children:[o("div",{className:"minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:"Save at least"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2},children:savePct>0&&inc>0?"= "+fm(saveAmt,cur)+" kept aside":"% of income, kept out of the plan"})]}),o("div",{className:"f ia",style:{gap:6},children:[t(ASNum,{value:savePct>0?savePct:null,placeholder:"0",prefix:"",width:64,onSave:n=>savePL({savePct:n>0?Math.min(100,n):undefined})}),t("span",{style:{fontSize:12,color:c.tm},children:"%"})]})]}),
      inc>0?o("div",{key:"l",style:{marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia jb",children:[t("span",{style:{fontSize:12,color:c.td},children:"Planned spending"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(planned,cur)})]}),
        o("button",{onClick:()=>sDet("left"),"aria-label":"Show how left to allocate is worked out",className:"f ia jb w100 act98 trt",style:{marginTop:8,background:"transparent",border:"none",padding:0,color:"inherit"},children:[t("span",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:(leftAlloc>=0?"Left to allocate":"Over by")+" ›"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:20,fontWeight:600,color:leftAlloc>=0?c.mt:c.co},children:fm(Math.abs(leftAlloc),cur)})]}),
        t("div",{style:{height:6,borderRadius:3,background:c.sf2,overflow:"hidden",marginTop:10},children:t("div",{style:{width:Math.min(100,usable>0?planned/usable*100:100)+"%",height:"100%",background:leftAlloc<0?c.co:planned/Math.max(1,usable)>=.9?c.gd:c.mt,borderRadius:3}})}),
        t("div",{style:{fontSize:10.5,color:c.tm,marginTop:6,lineHeight:1.45},children:leftAlloc>=0?(planned>0?Math.round(planned/Math.max(1,inc)*100)+"% of income planned":"Nothing planned yet")+(saveAmt>0?" · "+fm(saveAmt,cur)+" set aside":""):"Plans and savings add up to more than your income. Trim a category or lower the savings target."})
      ]}):t("div",{key:"n",style:{fontSize:11.5,color:c.tm,marginTop:12,lineHeight:1.45},children:"Enter your expected income to see how much is left to allocate."}),
      prevHas&&o("div",{key:"c",className:"f",style:{marginTop:12},children:[lnBtn("Copy "+prevName+" plan into "+new Date(from).toLocaleDateString("en-US",{month:"short"}),()=>savePL({lines:{...prevPlan.cats,...cats},cats:undefined,caps:{...prevPlan.caps,...caps}}),false,{fontSize:12.5,padding:"10px 0"})]}),
      prevHas&&t("div",{key:"cn",style:{fontSize:10,color:c.tm,marginTop:6},children:"Only fills categories you haven't planned yet."})
    ],{marginTop:12}),
    savCard,
    warns.length>0&&lnCard([t("div",{key:"t",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"HEADS-UP"}),...warns.slice(0,4).map(w=>o("div",{key:w.cid,className:"f ia",style:{gap:8,padding:"4px 0"},children:[t("span",{style:{width:8,height:8,borderRadius:4,background:w.level==="over"?c.co:c.gd,flexShrink:0}}),t("span",{style:{fontSize:12.5,color:c.tx,lineHeight:1.4},children:planWarnText(w,cur)})]}))],{marginTop:12}),
    (fixedTot>0||planned>0)&&lnCard([
      o("div",{key:"h",className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"FIXED vs FLEXIBLE"}),inc>0&&fixedTot>0&&t("span",{style:{fontSize:10.5,color:c.tm},children:Math.round(fixedTot/inc*100)+"% of income is fixed"})]}),
      o("div",{key:"b",className:"f",style:{gap:8,marginTop:10},children:[tile("FIXED",fm(fixedTot,cur),fixedRec>0||fixedEmi>0?(fixedRec>0?"recurring "+fm(fixedRec,cur):"")+(fixedRec>0&&fixedEmi>0?" · ":"")+(fixedEmi>0?"EMIs "+fm(fixedEmi,cur):""):"nothing fixed",c.gd,()=>sDet("fixed"),true),tile("FLEXIBLE",fm(flexPlan,cur),"planned on top of fixed",c.tx,()=>sDet("flex"))]}),
      fixedTot+flexPlan>0&&o("div",{key:"p",style:{display:"flex",height:7,borderRadius:4,overflow:"hidden",background:c.sf2,marginTop:10},children:[t("div",{key:"f",style:{width:fixedTot/(fixedTot+flexPlan)*100+"%",background:c.gd}}),t("div",{key:"x",style:{flex:1,background:c.mt}})]}),
      shortfall>0&&t("div",{key:"s",style:{fontSize:11,color:c.co,marginTop:8,lineHeight:1.45},children:"Some lines are planned below their fixed items, "+fm(shortfall,cur)+" short in total. Raise those lines so the fixed items are covered."})
    ],{marginTop:12}),
    lnCard([
      o("div",{key:"h",className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"🎯 SAVINGS GOALS"}),goalsMonthly>0&&t("span",{style:{fontSize:10.5,color:c.tm},children:fm(goalsMonthly,cur)+" a month"})]}),
      goals.length===0&&!gf&&t("div",{key:"e",style:{fontSize:12,color:c.td,margin:"8px 0 4px",lineHeight:1.45},children:"Add a goal (a trip, an emergency fund…) and its monthly amount is set aside before you plan spending."}),
      ...goals.map(g=>{const sv=g.saved||0,done=sv>=g.target,pct=Math.min(100,g.target>0?sv/g.target*100:0),put=goalDone[g.id]>0,mleft=g.monthly>0&&!done?Math.ceil((g.target-sv)/g.monthly):null;
        return o("div",{key:g.id,style:{padding:"10px 0",borderTop:`1px solid ${c.brs}`,marginTop:8},children:[
          o("div",{className:"f ia jb",style:{gap:8},children:[o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:g.name}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2},children:fm(sv,cur)+" of "+fm(g.target,cur)+(done?" · reached 🎉":mleft?" · about "+mleft+" month"+(mleft===1?"":"s")+" to go":"")})]}),t("button",{onClick:()=>delGoal(g.id),"aria-label":"Remove goal "+g.name,className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16},children:"×"})]}),
          t("div",{style:{height:5,borderRadius:3,background:c.sf2,overflow:"hidden",marginTop:8},children:t("div",{style:{width:pct+"%",height:"100%",background:done?c.mt:c.ac,borderRadius:3}})}),
          !done&&o("div",{className:"f ia jb",style:{marginTop:8,gap:8},children:[o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontSize:11,color:c.tm},children:"a month"}),t(ASNum,{value:g.monthly>0?g.monthly:null,placeholder:"0",prefix:cur,width:88,onSave:n=>setGoal(g.id,{monthly:n>0?n:0})})]}),put?o("div",{className:"f ia",style:{gap:10},children:[t("button",{onClick:()=>undoAside(g),className:"act95 trt","aria-label":"Undo put aside "+g.name,style:{background:"transparent",border:"none",color:c.tm,fontSize:11,textDecoration:"underline",padding:0},children:"Undo"}),t("span",{style:{fontSize:11.5,color:c.mt},children:"✓ "+fm(goalDone[g.id],cur)+" put aside"})]}):(g.monthly>0&&t("button",{onClick:()=>putAside(g),className:"act95 tr",style:{padding:"7px 14px",borderRadius:10,border:`1px solid ${c.ac}66`,background:c.ac+"1f",color:c.ac,fontSize:12.5,fontWeight:600},children:"Put "+fm(Math.min(g.monthly,g.target-sv),cur)+" aside"}))]})]})}),
      gf?o("div",{key:"f",style:{marginTop:10},children:[
        t("input",{value:gf.name,onChange:e=>sGf(v=>({...v,name:e.target.value})),placeholder:"Goal name, e.g. Emergency fund",style:{...lnInp(),marginBottom:8}}),
        o("div",{className:"f",style:{gap:8},children:[t("input",{value:gf.target,inputMode:"decimal",onChange:e=>sGf(v=>({...v,target:e.target.value.replace(/[^\d.]/g,"")})),placeholder:"Target amount",style:{...lnInp(),flex:1,minWidth:0}}),t("input",{value:gf.monthly,inputMode:"decimal",onChange:e=>sGf(v=>({...v,monthly:e.target.value.replace(/[^\d.]/g,"")})),placeholder:"Per month",style:{...lnInp(),flex:1,minWidth:0}})]}),
        o("div",{className:"f",style:{gap:8,marginTop:10},children:[lnBtn("Cancel",()=>sGf(null),false,{fontSize:13,padding:"10px 0"}),lnBtn("Add goal",addGoal,true,{fontSize:13,padding:"10px 0",opacity:gf.name.trim()&&parseFloat(gf.target)>0?1:.5})]})]})
       :o("div",{key:"a",className:"f",style:{marginTop:10},children:[lnBtn("＋ Add a goal",()=>sGf({name:"",target:"",monthly:""}),false,{fontSize:13,padding:"10px 0"})]})
    ],{marginTop:12}),
    lnCard([
      t("div",{key:"t",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"✨ AI PLANNER"}),
      t("div",{key:"s",style:{fontSize:12,color:c.td,margin:"6px 0 12px",lineHeight:1.45},children:"Plans from the expenses you've logged, your recurring items and EMIs. You review everything before it is applied."}),
      o("div",{key:"b",className:"f",children:[lnBtn(busy==="suggest"?"Thinking…":"✨ Suggest my plan for "+new Date(from).toLocaleDateString("en-US",{month:"short"}),suggest,true,busy?{opacity:.6,pointerEvents:"none"}:null)]}),
      o("div",{key:"c",className:"f",style:{gap:8,marginTop:10},children:[t("input",{value:ask,onChange:e=>sAsk(e.target.value),onKeyDown:e=>{if(e.key==="Enter")send()},placeholder:"Ask AI: “cut lifestyle by 10%”",style:{...lnInp(),flex:1,minWidth:0}}),t("button",{onClick:send,disabled:!ask.trim()||!!busy,className:"act95 tr",style:{padding:"0 16px",borderRadius:10,border:`1px solid ${c.brs}`,background:"transparent",color:c.ac,fontSize:13,fontWeight:600,opacity:ask.trim()&&!busy?1:.5},children:busy==="chat"?"…":"Ask"})]}),
      from<=now&&o("div",{key:"rv",className:"f",style:{marginTop:10},children:[lnBtn("📋 Month-end review · "+new Date(from).toLocaleDateString("en-US",{month:"short"}),openReview,false,{fontSize:13,padding:"11px 0"})]}),
      err&&t("div",{key:"e",style:{fontSize:11.5,color:c.co,marginTop:8,lineHeight:1.45},children:err}),
      chat&&o("div",{key:"r",style:{marginTop:12,background:c.sf2,borderRadius:12,padding:"11px 13px"},children:[
        t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.5},children:chat.reply||"Done."}),
        ...chgList(chat,{cats,caps}).map(x=>o("div",{key:x.k,className:"f jb",style:{fontSize:12,color:c.td,marginTop:6},children:[t("span",{children:x.l}),t("span",{style:{fontFamily:'var(--nf)'},children:fm(x.a,cur)+" → "+fm(x.b,cur)})]})),
        o("div",{className:"f",style:{gap:8,marginTop:10},children:[lnBtn("Dismiss",()=>sChat(null),false,{fontSize:13,padding:"10px 0"}),(Object.keys(chat.cats).length+Object.keys(chat.caps).length)>0&&lnBtn("Apply changes",applyChat,true,{fontSize:13,padding:"10px 0"})]})]})
    ],{marginTop:12}),
    secLabel("RECURRING"+(active&&dueRows.length?" · "+dueRows.length+" TO LOG":"")),
    rec.length===0?t("div",{style:{fontSize:12.5,color:c.tm,lineHeight:1.5,padding:"2px 2px 6px"},children:"No recurring expenses fall in "+label+". Add them from Recurring and they will show up here with a Log button."}):o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"2px 14px"},children:[
      dueNow.length>1&&o("div",{className:"f ia jb",style:{padding:"10px 0",borderBottom:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:12,color:c.td},children:dueNow.length+" due on or before today"}),t("button",{onClick:()=>logRows(dueNow),className:"act95 tr",style:{padding:"7px 14px",borderRadius:10,border:`1px solid ${c.ac}66`,background:c.ac+"1f",color:c.ac,fontSize:12.5,fontWeight:600},children:"Log all due"})]}),
      ...recGroups.map(recGroupRow)]}),
    emi.length>0&&secLabel("LOAN EMIs · "+emi.filter(e=>!e.paid).length+" TO PAY"),
    emi.length>0&&o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"2px 14px"},children:emi.map(e=>{const od=!e.paid&&e.due<today0;
      return o("div",{key:e.id,className:"f ia jb",style:{padding:"10px 0",borderBottom:`1px solid ${c.brs}`,gap:10},children:[
        o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{fontSize:20,flexShrink:0},children:"🏦"}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:e.L.lender||"Loan"}),o("div",{className:"f ia",style:{gap:6,marginTop:2,flexWrap:"wrap"},children:[t("span",{style:{fontSize:11,color:c.tm},children:"EMI "+e.n+"/"+e.total+" · "+plShort(e.due)}),od&&pill("Overdue",c.co)]})]})]}),
        o("div",{className:"f ia",style:{gap:12,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:fm(e.amount,cur)}),e.paid?t("span",{style:{fontSize:11.5,color:c.mt,minWidth:56,textAlign:"right"},children:"✓ Paid"}):(onOpenLoan?t("button",{onClick:()=>onOpenLoan(e.L),"aria-label":"Pay EMI for "+(e.L.lender||"loan"),className:"act95 tr",style:{padding:"7px 14px",borderRadius:10,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:13,fontWeight:600},children:"Pay ›"}):t("span",{style:{fontSize:11,color:c.tm},children:"Due"}))]})]})})}),
    emi.length>0&&t("div",{style:{fontSize:10.5,color:c.tm,margin:"6px 2px 0",lineHeight:1.45},children:"Pay opens the loan so the payment is recorded properly (account, funding). Once paid it shows here."}),
    secLabel("PLAN BY BUDGET LINE"),
    ...secList.map(secBlock),
    t("div",{style:{fontSize:10.5,color:c.tm,marginTop:14,lineHeight:1.5},children:"Amounts are only a plan: change them any time and nothing you've logged is touched. “usually” is your average over the last "+(base.months||0)+" month"+(base.months===1?"":"s")+" with spending."})
  ]})});
  const revEl=rev&&t(PlSheet,{onClose:()=>sRev(null),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:700,color:c.tx},children:"Review · "+label}),
    o("div",{className:"f",style:{gap:8,margin:"12px 0 4px"},children:[tile("PLANNED",fm(planned,cur),"",c.tx),tile("SPENT",fm(spentAll,cur),"",spentAll>planned&&planned>0?c.co:c.mt),tile(spentAll<=planned?"UNDER":"OVER",fm(Math.abs(planned-spentAll),cur),"",spentAll<=planned?c.mt:c.co)]}),
    ...rev.r.lines.map((x,i)=>t("div",{key:"l"+i,style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginTop:6},children:"• "+x})),
    rev.r.over.length>0&&t("div",{key:"o",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"14px 0 4px"},children:"WENT OVER PLAN"}),
    ...rev.r.over.map(r=>o("div",{key:"o"+r.id,className:"f jb",style:{fontSize:12.5,padding:"4px 0"},children:[t("span",{style:{color:c.tx},children:r.label}),t("span",{style:{fontFamily:'var(--nf)',color:c.co},children:"+"+fm(r.diff,cur)+" ("+fm(r.sp,cur)+" of "+fm(r.plan,cur)+")"})]})),
    rev.r.under.length>0&&t("div",{key:"u",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"14px 0 4px"},children:"CAME IN UNDER PLAN"}),
    ...rev.r.under.map(r=>o("div",{key:"u"+r.id,className:"f jb",style:{fontSize:12.5,padding:"4px 0"},children:[t("span",{style:{color:c.tx},children:r.label}),t("span",{style:{fontFamily:'var(--nf)',color:c.mt},children:"−"+fm(-r.diff,cur)})]})),
    rev.r.unplanned.length>0&&t("div",{key:"p",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"14px 0 4px"},children:"NOT PLANNED"}),
    ...rev.r.unplanned.slice(0,4).map(r=>o("div",{key:"p"+r.id,className:"f jb",style:{fontSize:12.5,padding:"4px 0"},children:[t("span",{style:{color:c.tx},children:r.label}),t("span",{style:{fontFamily:'var(--nf)',color:c.gd},children:fm(r.sp,cur)})]})),
    rev.ai?o("div",{key:"ai",style:{marginTop:14,background:c.sf2,borderRadius:12,padding:"11px 13px"},children:[
      t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.5},children:"✨ "+(rev.ai.note||"Here is a plan for next month.")}),
      ...Object.entries(rev.ai.cats).sort((a,b)=>b[1]-a[1]).slice(0,8).map(([id,v])=>o("div",{key:"a"+id,className:"f jb",style:{fontSize:12,color:c.td,marginTop:5},children:[t("span",{children:nameOf(id)}),t("span",{style:{fontFamily:'var(--nf)'},children:fm(v,cur)})]})),
      Object.keys(rev.ai.cats).length>0&&o("div",{className:"f",style:{marginTop:10},children:[lnBtn("Use as "+nName+" plan",applyNext,true,{fontSize:13,padding:"10px 0"})]})]})
     :o("div",{key:"ab",className:"f",style:{marginTop:14},children:[lnBtn(busy==="review"?"Thinking…":"✨ Ask AI for advice & next month's plan",reviewAI,false,{fontSize:13,padding:"11px 0",...(busy?{opacity:.6,pointerEvents:"none"}:{})})]}),
    err&&t("div",{key:"er",style:{fontSize:11.5,color:c.co,marginTop:8,lineHeight:1.45},children:err}),
    o("div",{className:"f",style:{marginTop:14},children:[lnBtn("Close",()=>sRev(null))]})]})});
  return o(Fragment,{children:[createPortal(overlay,document.body),suggEl,revEl,detEl]});
}
function BudFoldBar({def,onDef,onAll}){
  const[open,sOpen]=useState(false);
  return o("div",{style:{margin:"2px 0 12px"},children:[
    o("div",{className:"f ia jb",style:{gap:8},children:[o("div",{className:"f",style:{gap:6},children:[t("button",{onClick:()=>onAll(false),className:"act95 trt",style:{padding:"7px 12px",borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:12},children:"▾ Expand all"}),t("button",{onClick:()=>onAll(true),className:"act95 trt",style:{padding:"7px 12px",borderRadius:999,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:12},children:"▸ Collapse all"})]}),t("button",{onClick:()=>sOpen(v=>!v),"aria-label":"Section settings",className:"act90 trt",style:{width:34,height:34,borderRadius:10,background:open?c.ac+"22":"transparent",border:`1px solid ${open?c.ac:c.brs}`,color:c.tx,fontSize:16},children:"⚙"})]}),
    open&&o("div",{style:{marginTop:8,padding:"12px 14px",background:c.sf2,borderRadius:12},children:[t("div",{style:{fontSize:12.5,color:c.tx,marginBottom:8},children:"When I open Monthly Budget, sections start…"}),o("div",{className:"f",style:{gap:8},children:[["expanded","Expanded"],["collapsed","Collapsed"]].map(([k,l])=>t("button",{key:k,onClick:()=>onDef(k),className:"act95 trt",style:{flex:1,padding:"9px 0",borderRadius:10,border:`1px solid ${def===k?c.ac:c.brs}`,background:def===k?c.ac+"22":"transparent",color:def===k?c.tx:c.td,fontSize:13,fontWeight:def===k?600:400},children:l}))}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:8,lineHeight:1.4},children:"Changing this resets every section to the new default. You can still fold any single section by tapping its header."})]})]});
}
function BudgetCalculator({data,persist,cur,spendFlt,onView,mode="card",onClose}){
  const cals=data.calculators||{};
  const B=cals.budget||{};
  const links=B.links||{};
  const monthsMap=B.months||{};
  const msd=data.monthStartDay||1;
  const cs0=ps(new Date(),msd);
  const[monOff,sMonOff]=useState(0);
  const periodStart=useMemo(()=>{const d=new Date(cs0);d.setMonth(d.getMonth()+monOff);return d.getTime()},[cs0,monOff]);
  const periodEnd=useMemo(()=>{const d=new Date(periodStart);d.setMonth(d.getMonth()+1);return d.getTime()},[periodStart]);
  const pKey=useMemo(()=>new Date(periodStart).toISOString().slice(0,10),[periodStart]);
  const monthLabel=new Date(periodStart).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const alignedMonthStart=useMemo(()=>{
    if(!spendFlt||!spendFlt.from||!spendFlt.to)return null;
    const fromD=new Date(spendFlt.from);fromD.setHours(0,0,0,0);
    const candidateStart=ps(fromD,msd);
    if(fromD.getTime()!==candidateStart)return null;
    const candidateEnd=new Date(candidateStart);candidateEnd.setMonth(candidateEnd.getMonth()+1);
    const toD=new Date(spendFlt.to);toD.setHours(0,0,0,0);
    if(toD.getTime()!==candidateEnd.getTime()-86400000)return null;
    return candidateStart;
  },[spendFlt,msd]);
  useEffect(()=>{if(alignedMonthStart==null)return;const a=new Date(cs0),b=new Date(alignedMonthStart);const diff=(b.getFullYear()-a.getFullYear())*12+(b.getMonth()-a.getMonth());sMonOff(diff)},[alignedMonthStart,cs0]);
  const synced=alignedMonthStart!=null&&alignedMonthStart===periodStart;
  const legacyValues=monOff===0&&!monthsMap[pKey]&&B.values?B.values:null;
  const values=(monthsMap[pKey]&&monthsMap[pKey].values)||legacyValues||{};
  const[showLinks,sShowLinks]=useState(false);
  const[showSummary,sShowSummary]=useState(false);
  const[showPlanner,sShowPlanner]=useState(false);
  const planWarn=planWarnings(data).length>0;
  useEffect(()=>{if(!showSummary)return;const k=e=>{if(e.key==="Escape")sShowSummary(false)};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k)},[showSummary]);const[showUnmap,sShowUnmap]=useState(false);const[unmapPick,sUnmapPick]=useState({});
  const[editId,sEditId]=useState(null);
  const[justRefreshed,sJustRefreshed]=useState(false);
  useEffect(()=>{if(!justRefreshed)return;const tm=setTimeout(()=>sJustRefreshed(false),1600);return()=>clearTimeout(tm)},[justRefreshed]);
  const[showManage,sShowManage]=useState(false);
  const[showStats,sShowStats]=useState(false);const[bTab,sBTab]=useState("overview");const[expSec,sExpSec]=useState(null);const[lineSheet,sLineSheet]=useState(null);
  const[renameId,sRenameId]=useState(null);
  const[renameVal,sRenameVal]=useState("");
  const[addSec,sAddSec]=useState(null);
  const[addVal,sAddVal]=useState("");
  const[dragSec,sDragSec]=useState(null);
  const[dragIdx,sDragIdx]=useState(null);
  const[overIdx,sOverIdx]=useState(null);
  const dragRef=useRef({active:false});
  const[showAddSec,sShowAddSec]=useState(false);
  const[newSecLabel,sNewSecLabel]=useState("");
  const[newSecEmoji,sNewSecEmoji]=useState("📌");
  const[newSecColor,sNewSecColor]=useState(BUD_SECTION_PALETTE[0]);
  const[newSecThresh,sNewSecThresh]=useState("20");
  const saveMonth=(newValues)=>persist({calculators:{...cals,budget:{...B,links,months:{...monthsMap,[pKey]:{...(monthsMap[pKey]||{}),values:newValues}}}}});
  const setVal=(id,n)=>saveMonth({...values,[id]:n});
  const saveLinks=(newLinks)=>persist({calculators:{...cals,budget:{...B,links:newLinks,months:monthsMap}}});
  const toggleLink=(id,cid)=>{const cl=links[id]||[];const nx=cl.includes(cid)?cl.filter(x=>x!==cid):[...cl,cid];saveLinks({...links,[id]:nx})};
  const exps=data.expenses||[];
  const autoFor=(id,kind)=>{const cids=links[id]||[];if(!cids.length)return null;let sum=0;for(const e of exps){if(kind==="income"?e.type!=="income":e.type!=="expense")continue;if(!cids.includes(e.category))continue;if(e.date>=periodStart&&e.date<periodEnd)sum+=kind==="income"?(e.amount||0):netAmt(e)}return Math.round(sum)};
  const autoForCat=(cid,kind)=>{let sum=0;for(const e of exps){if(kind==="income"?e.type!=="income":e.type!=="expense")continue;if(e.category!==cid)continue;if(e.date>=periodStart&&e.date<periodEnd)sum+=kind==="income"?(e.amount||0):netAmt(e)}return Math.round(sum)};
  const autoBySub=(cid,kind)=>{const m={};for(const e of exps){if(kind==="income"?e.type!=="income":e.type!=="expense")continue;if(e.category!==cid)continue;if(e.date>=periodStart&&e.date<periodEnd){const s=e.subcategory||"—";m[s]=(m[s]||0)+(kind==="income"?(e.amount||0):netAmt(e))}}return Object.entries(m).map(([sub,amt])=>({sub,amt:Math.round(amt)})).filter(x=>x.amt!==0).sort((a,b)=>b.amt-a.amt)};
  const[expandedId,sExpandedId]=useState(null);
  const[linkQ,sLinkQ]=useState("");
  const effVal=(id,kind)=>{const v=values[id];if(v!=null)return v;const a=autoFor(id,kind);return a!=null?a:0};
  const lineConfig=B.lineConfig||{hidden:[],labels:{},customLines:[],customSections:[],order:{},sectionOrder:[]};
  const saveLineConfig=(patch)=>persist({calculators:{...cals,budget:{...B,lineConfig:{hidden:lineConfig.hidden||[],labels:lineConfig.labels||{},customLines:lineConfig.customLines||[],customSections:lineConfig.customSections||[],order:lineConfig.order||{},sectionOrder:lineConfig.sectionOrder||[],...patch}}}});
  const renameLine=(id,label)=>saveLineConfig({labels:{...(lineConfig.labels||{}),[id]:label}});
  const hideLine=(id)=>saveLineConfig({hidden:[...new Set([...(lineConfig.hidden||[]),id])]});
  const unhideLine=(id)=>saveLineConfig({hidden:(lineConfig.hidden||[]).filter(x=>x!==id)});
  const addCustomLine=(label,section)=>{const id="custom_"+uid();saveLineConfig({customLines:[...(lineConfig.customLines||[]),{id,label,section}]});return id};
  const addSection=()=>{const label=newSecLabel.trim();if(!label)return;const id="sect_"+uid();const thresh=Math.max(0,Math.min(100,parseFloat(newSecThresh)||20))/100;saveLineConfig({customSections:[...(lineConfig.customSections||[]),{id,label,emoji:newSecEmoji||"📌",color:newSecColor,thresh}]});sShowAddSec(false);sNewSecLabel("");sNewSecEmoji("📌");sNewSecColor(BUD_SECTION_PALETTE[0]);sNewSecThresh("20")};
  const deleteCustomLine=(id)=>{const{[id]:_,...restLabels}=lineConfig.labels||{};saveLineConfig({customLines:(lineConfig.customLines||[]).filter(l=>l.id!==id),labels:restLabels,hidden:(lineConfig.hidden||[]).filter(x=>x!==id)})};
  const deleteCustomSection=(id)=>{const{[id]:_,...restLabels}=lineConfig.labels||{};saveLineConfig({customSections:(lineConfig.customSections||[]).filter(s=>s.id!==id),customLines:(lineConfig.customLines||[]).filter(l=>l.section!==id),labels:restLabels,hidden:(lineConfig.hidden||[]).filter(x=>x!==id)})};
  const[delTarget,sDelTarget]=useState(null);
  const rawLinesFor=(sectionId,defaultLines)=>{const customs=(lineConfig.customLines||[]).filter(l=>l.section===sectionId);return[...defaultLines.map(l=>({...l,custom:false})),...customs.map(l=>({...l,custom:true}))].map(l=>({...l,label:(lineConfig.labels||{})[l.id]||l.label}))};
  const hiddenSet=new Set(lineConfig.hidden||[]);
  const orderMap=lineConfig.order||{};
  const applyOrder=(sectionId,list)=>{const ord=orderMap[sectionId];if(!ord||!ord.length)return list;const idxOf=id=>{const i=ord.indexOf(id);return i===-1?999+list.findIndex(l=>l.id===id):i};return[...list].sort((x,y)=>idxOf(x.id)-idxOf(y.id))};
  const saveOrder=(sectionId,orderedIds)=>saveLineConfig({order:{...orderMap,[sectionId]:orderedIds}});
  const saveSectionOrder=(orderedIds)=>saveLineConfig({sectionOrder:orderedIds});
  const dragDrop=(scope,activeList)=>{const{startIdx,lastOver}=dragRef.current;dragRef.current={active:false};if(startIdx!=null&&lastOver!=null&&startIdx!==lastOver){const arr=[...activeList];const[itm]=arr.splice(startIdx,1);arr.splice(lastOver,0,itm);if(scope==="__sections__")saveSectionOrder(arr.map(s=>s.id));else saveOrder(scope,arr.map(l=>l.id))}sDragSec(null);sDragIdx(null);sOverIdx(null)};
  const customSectionDefs=(lineConfig.customSections||[]).map(s=>{const thresh=s.thresh!=null?s.thresh:0.20;const pct2=Math.round(thresh*100);return{id:s.id,label:(lineConfig.labels||{})[s.id]||s.label,emoji:s.emoji||"📌",color:s.color||BUD_SECTION_PALETTE[0],thresh,good:"Under your "+pct2+"% threshold",bad:"Over your "+pct2+"% threshold",lines:[],custom:true}});
  const builtinSectionDefs=BUD_SECTIONS.map(s=>({...s,label:(lineConfig.labels||{})[s.id]||s.label,custom:false}));
  const sectionOrderArr=lineConfig.sectionOrder||[];
  const orderSections=(list)=>{if(!sectionOrderArr.length)return list;const idxOf=id=>{const i=sectionOrderArr.indexOf(id);return i===-1?999+list.findIndex(s=>s.id===id):i};return[...list].sort((a,b)=>idxOf(a.id)-idxOf(b.id))};
  const allSectionDefs=orderSections([...builtinSectionDefs,...customSectionDefs]);
  const visibleSectionDefs=allSectionDefs.filter(sec=>!hiddenSet.has(sec.id));
  const hiddenSectionDefs=allSectionDefs.filter(sec=>hiddenSet.has(sec.id));
  const manageSections=[{id:"inflow",label:"Monthly Inflows",emoji:"💰",kind:"income",all:rawLinesFor("inflow",BUD_INFLOWS)},...visibleSectionDefs.map(sec=>({id:sec.id,label:sec.label,emoji:sec.emoji,kind:"expense",all:rawLinesFor(sec.id,sec.lines||[])}))];
  const effInflows=applyOrder("inflow",manageSections[0].all.filter(l=>!hiddenSet.has(l.id)));
  const effSections=visibleSectionDefs.map(sec=>({...sec,lines:applyOrder(sec.id,rawLinesFor(sec.id,sec.lines||[]).filter(l=>!hiddenSet.has(l.id)))}));
  const inflowTotal=effInflows.reduce((s,l)=>s+effVal(l.id,"income"),0);
  const secTotals={};effSections.forEach(sec=>{secTotals[sec.id]=sec.lines.reduce((s,l)=>s+effVal(l.id,"expense"),0)});
  const income=inflowTotal;
  const outTotal=effSections.reduce((s,sec)=>s+secTotals[sec.id],0);
  const leftout=income-outTotal;
  const pct=(n)=>income>0?n/income:0;
  const fp=(x)=>(x*100).toFixed(1)+"%";
  const lineRow=(l,kind)=>{const cids=links[l.id]||[];const linked=cids.length>0;const v=values[l.id];const a=linked?autoFor(l.id,kind):null;const overridden=linked&&v!=null;const expandable=cids.length>=1;const expanded=expandable&&expandedId===l.id;const multi=cids.length>1;return o("div",{key:l.id,style:{padding:"6px 0",borderBottom:`1px solid ${c.brs}`},children:[
    o("div",{className:"f ia jb",style:{gap:8},children:[
      o("div",{className:"f ia",style:{gap:6,minWidth:0},children:[l.id==="groceries"&&onView?t("button",{onClick:()=>onView("groceries"),"aria-label":"Open Groceries",title:"Open the Groceries screen",className:"tru act95 trt",style:{background:"transparent",border:"none",padding:0,fontSize:12.5,color:c.td,cursor:"pointer"},children:l.label}):t("span",{className:"tru",style:{fontSize:12.5,color:c.td},children:l.label}),expandable&&t("button",{onClick:()=>sExpandedId(expanded?null:l.id),"aria-label":"Toggle breakdown",title:"Show category & subcategory breakdown","aria-expanded":expanded,style:{background:"transparent",border:"none",display:"flex",padding:0,flexShrink:0,color:c.tm,fontSize:9,fontFamily:'var(--nf)',cursor:"pointer",transform:expanded?"rotate(90deg)":"none",transition:"transform .15s"},children:"▸"}),linked&&v==null&&t("span",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.mt,background:c.mt+"1a",borderRadius:5,padding:"2px 5px",letterSpacing:.5,flexShrink:0},children:"AUTO"}),overridden&&t("span",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.gd,background:c.gd+"1a",borderRadius:5,padding:"2px 5px",letterSpacing:.5,flexShrink:0},children:"MANUAL"})]}),
      o("div",{className:"f ia",style:{gap:6,flexShrink:0},children:[t(ASNum,{value:v==null?null:v,placeholder:linked?String(a):"0",prefix:cur,width:96,onSave:(n)=>setVal(l.id,n)}),overridden&&t("button",{onClick:()=>setVal(l.id,null),title:"Reset to auto",style:{background:"transparent",border:"none",color:c.tm,fontSize:14,padding:2,cursor:"pointer"},children:"↺"})]})
    ]}),
    overridden&&a!=null&&a!==v&&o("div",{style:{textAlign:"right",marginTop:2},children:t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm},children:"Linked categories total "+fm(a,cur)+" — tap ↺ to use that"})}),
    expanded&&o("div",{style:{marginTop:6,paddingLeft:2,display:"flex",flexDirection:"column",gap:6},children:cids.map(cid=>({cid,amt:autoForCat(cid,kind),subs:autoBySub(cid,kind)})).filter(x=>x.amt!==0).sort((x,y)=>y.amt-x.amt).map(({cid,amt,subs})=>{const cc2=co(cid);return o("div",{key:cid,style:{display:"flex",flexDirection:"column",gap:3},children:[
      o("div",{className:"f ia jb",style:{fontSize:11},children:[t("span",{style:{color:multi?c.td:c.tm,fontWeight:multi?600:400},children:cc2?cc2.emoji+" "+cc2.label:cid}),t("span",{style:{fontFamily:'var(--nf)',color:c.td},children:fm(amt,cur)})]}),
      subs.length>0?o("div",{style:{paddingLeft:12,display:"flex",flexDirection:"column",gap:2,borderLeft:`1px solid ${c.brs}`,marginLeft:2},children:subs.map(({sub,amt:sa})=>o("div",{key:sub,className:"f ia jb",style:{fontSize:10.5},children:[t("span",{style:{color:c.tm},children:sub}),t("span",{style:{fontFamily:'var(--nf)',color:c.tm},children:fm(sa,cur)})]}))}):t("div",{style:{paddingLeft:12,fontSize:10,color:c.tm,fontFamily:'var(--nf)'},children:"No tagged subcategories yet"}),
    ]})})})
  ]})};
  const secBlock=(sec)=>{const tot=secTotals[sec.id];return o("div",{key:sec.id,style:{marginTop:14},children:[
    o("div",{className:"f ia jb",style:{marginBottom:2},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1,color:sec.color},children:sec.emoji+" "+sec.label.toUpperCase()}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm},children:fp(pct(tot))}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:700,color:c.tx},children:fm(tot,cur)})]})]}),
    ...sec.lines.map(l=>lineRow(l,"expense"))
  ]})};
  const segs=[...effSections.map(s=>({col:s.color,v:secTotals[s.id]})),{col:c.mt,v:Math.max(0,leftout)}];
  const segTot=segs.reduce((s,x)=>s+x.v,0)||1;
  const statusRows=[...effSections.map(sec=>{const p=pct(secTotals[sec.id]);const ok=p<sec.thresh;const neutral=sec.id==="invest";return{label:sec.label,col:sec.color,val:secTotals[sec.id],p,ok,neutral,msg:ok?sec.good:sec.ro}}),(()=>{const p=pct(leftout);const ok=p>0.10;return{label:"Leftout for the month",col:c.mt,val:leftout,p,ok,neutral:true,msg:ok?"Move some funds to investment":"Fill the bucket of emergency fund"}})()];
  const linkGroups=[{id:"inflow",title:"INFLOWS",kind:"income",lines:effInflows},...effSections.map(s=>({id:s.id,title:s.label.toUpperCase(),kind:"expense",lines:s.lines}))];
  const overriddenIds=[...effInflows.map(l=>l.id),...effSections.flatMap(s=>s.lines.map(l=>l.id))].filter(id=>(links[id]||[]).length>0&&values[id]!=null);
  const resetAllOverrides=()=>{const nv={...values};overriddenIds.forEach(id=>{nv[id]=null});saveMonth(nv)};
  const monthNav=o("div",{className:"f ia jb",style:{marginTop:12,marginBottom:10,gap:8},children:[
      t(IB,{onClick:()=>sMonOff(v=>v-1),size:32,children:t(CL,{size:16,color:c.tx})}),
      o("div",{className:"tc f1 minw0",children:[
        o("div",{className:"f ia jc",style:{flexDirection:"column",gap:6},children:[t("span",{style:{fontFamily:c.hf,fontSize:15,color:c.tx},children:monthLabel}),o("div",{className:"f ia jc",style:{gap:8},children:[t("button",{onClick:()=>sShowSummary(true),className:"act95 trt",style:{background:c.ac+"1f",border:`1px solid ${c.ac}66`,borderRadius:999,padding:"3px 10px",color:c.ac,fontSize:10.5,fontFamily:'var(--nf)',letterSpacing:.5},children:"≣ SUMMARY"}),t("button",{onClick:()=>sShowPlanner(true),"aria-label":"Open the planner",className:"act95 trt",style:{background:c.ac+"1f",border:`1px solid ${c.ac}66`,borderRadius:999,padding:"3px 10px",color:c.ac,fontSize:10.5,fontFamily:'var(--nf)',letterSpacing:.5},children:["🗓 PLANNER",planWarn&&t("span",{key:"w",style:{color:c.co},children:" ●"})]})]})]}),
        synced&&t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.ac,marginTop:1,letterSpacing:.4},children:"🔒 SYNCED · FILTER SPENDING BY DATE"}),
        t("button",{onClick:()=>sJustRefreshed(true),className:"act95 trt",style:{marginTop:4,background:"transparent",border:"none",color:justRefreshed?c.mt:c.ac,fontSize:9,fontFamily:'var(--nf)',letterSpacing:.4,padding:0,display:"inline-flex",alignItems:"center",gap:4},children:justRefreshed?"✓ Updated":"🔄 Refresh AUTO values"})
      ]}),
      t(IB,{onClick:()=>sMonOff(v=>v+1),size:32,children:t(CR,{size:16,color:c.tx})}),
    ]});
  const overrideBanner=overriddenIds.length>0&&o("div",{className:"f ia jb",style:{marginBottom:10,padding:"8px 11px",background:c.gd+"14",border:`1px solid ${c.gd}44`,borderRadius:10,gap:8},children:[
      t("span",{style:{fontSize:11,color:c.tm},children:overriddenIds.length+" line"+(overriddenIds.length===1?"":"s")+" set to a manual number — ignoring linked categories"}),
      t("button",{onClick:resetAllOverrides,className:"act95 trt",style:{flexShrink:0,background:"transparent",border:`1px solid ${c.gd}66`,borderRadius:8,padding:"5px 10px",color:c.gd,fontSize:10.5,fontWeight:600},children:"↺ Reset all"})
    ]});
  const inflowsBlk=o("div",{style:{marginTop:8},children:[
      o("div",{className:"f ia jb",style:{marginBottom:2},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1,color:c.mt},children:"💰 MONTHLY INFLOWS"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,fontWeight:700,color:c.tx},children:fm(inflowTotal,cur)})]}),
      ...effInflows.map(l=>lineRow(l,"income"))
    ]});
  const secBlks=effSections.map(secBlock);
  const totalsCard=o("div",{style:{marginTop:16,padding:14,background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{padding:"3px 0"},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Total inflow"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx},children:fm(income,cur)})]}),
      o("div",{className:"f ia jb",style:{padding:"3px 0"},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Total outflow"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.co},children:fm(outTotal,cur)})]}),
      o("div",{className:"f ia jb",style:{padding:"6px 0 0",marginTop:4,borderTop:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,fontWeight:700,color:c.tx},children:"Leftout for the month"}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:fp(pct(leftout))}),t("span",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:leftout>=0?c.mt:c.co},children:fm(leftout,cur)})]})]}),
      t("div",{style:{display:"flex",height:10,borderRadius:999,overflow:"hidden",background:c.sf,marginTop:12},children:segs.map((s,i)=>s.v>0?t("div",{key:i,style:{width:(s.v/segTot*100)+"%",background:s.col}}):null)})
    ]});
  const manageBlk=o("div",{style:{marginTop:10,padding:14,background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`},children:[
      t("div",{style:{fontSize:11,color:c.tm,marginBottom:12,lineHeight:1.5},children:"Rename or hide any line — hidden lines keep their saved history and can be restored any time. Drag the grip to reorder within a section; the order shows up in the calculator too. Add new lines to any section, including Inflows."}),
      o("div",{style:{marginBottom:18,paddingBottom:16,borderBottom:`1px solid ${c.brs}`},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:c.tm,marginBottom:6},children:"SECTIONS · DRAG TO REORDER"}),
        o("div",{onPointerDown:e=>{const g=e.target.closest('[data-grip-idx]');if(!g)return;e.currentTarget.setPointerCapture(e.pointerId);const idx=parseInt(g.getAttribute('data-grip-idx'));dragRef.current={active:true,startIdx:idx,lastOver:idx};sDragSec("__sections__");sDragIdx(idx);sOverIdx(idx)},onPointerMove:e=>{if(!dragRef.current.active||dragSec!=="__sections__")return;const its=e.currentTarget.querySelectorAll('[data-item-idx]');for(let k=0;k<its.length;k++){const r=its[k].getBoundingClientRect();if(e.clientY>=r.top&&e.clientY<=r.bottom){if(dragRef.current.lastOver!==k){dragRef.current.lastOver=k;sOverIdx(k)}break}}},onPointerUp:()=>dragDrop("__sections__",visibleSectionDefs),onPointerCancel:()=>{dragRef.current={active:false};sDragSec(null);sDragIdx(null);sOverIdx(null)},children:visibleSectionDefs.map((sec,i)=>{const editing=renameId===sec.id;const dragging=dragSec==="__sections__";return o("div",{key:sec.id,"data-item-idx":i,className:"f ia jb",style:{gap:8,padding:"7px 0",borderBottom:`1px solid ${c.brs}`,opacity:dragging&&dragIdx===i?0.4:1,background:dragging&&overIdx===i&&dragIdx!==i?c.ac+"15":"transparent",transition:"background .15s"},children:editing?[
          t("input",{value:renameVal,onChange:e=>sRenameVal(e.target.value),autoFocus:true,style:{flex:1,background:c.sf,border:`1px solid ${c.ac}`,borderRadius:8,padding:"6px 9px",color:c.tx,fontSize:12.5,fontFamily:'var(--tf)',outline:"none"}}),
          t("button",{onClick:()=>{if(renameVal.trim())renameLine(sec.id,renameVal.trim());sRenameId(null)},style:{background:c.ac,border:"none",borderRadius:8,padding:"6px 10px",color:(c.onAc||"#0a0a0a"),fontSize:11,fontWeight:600},children:"Save"}),
          t("button",{onClick:()=>sRenameId(null),style:{background:"transparent",border:"none",color:c.tm,fontSize:11,padding:"6px 4px"},children:"Cancel"})
        ]:[
          t("div",{"data-grip-idx":i,style:{color:c.td,cursor:"grab",touchAction:"none",padding:"2px 6px 2px 0",display:"flex",flexShrink:0},children:t(GripV,{size:15})}),
          t("span",{style:{fontSize:14,flexShrink:0},children:sec.emoji}),
          t("span",{className:"tru",style:{fontSize:12.5,color:c.tx,flex:1,minWidth:0},children:sec.label}),
          o("div",{className:"f ia",style:{gap:4,flexShrink:0},children:[
            t("button",{onClick:()=>{sRenameId(sec.id);sRenameVal(sec.label)},"aria-label":"Rename",style:{background:c.sf,border:`1px solid ${c.brs}`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.td},children:t(Pencil,{size:12,color:c.td})}),
            t("button",{onClick:()=>hideLine(sec.id),"aria-label":"Hide section",style:{background:"transparent",border:`1px solid ${c.co}40`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.co},children:t(EyeOff,{size:12,color:c.co})}),
            sec.custom&&t("button",{onClick:()=>sDelTarget({kind:"section",id:sec.id,label:sec.label}),"aria-label":"Delete section",style:{background:"transparent",border:`1px solid ${c.ro}40`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.ro},children:t(Trash2,{size:12,color:c.ro})})
          ]})
        ]})})}),
        showAddSec?o("div",{style:{marginTop:10,padding:11,background:c.sf,borderRadius:10,border:`1px solid ${c.ac}55`},children:[
          t("input",{value:newSecLabel,onChange:e=>sNewSecLabel(e.target.value),autoFocus:true,placeholder:"Section name, e.g. Kids Expenses",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"8px 10px",color:c.tx,fontSize:12.5,fontFamily:'var(--tf)',outline:"none",marginBottom:8}}),
          o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[
            t("input",{value:newSecEmoji,onChange:e=>sNewSecEmoji(e.target.value.slice(0,4)),placeholder:"📌",style:{width:44,textAlign:"center",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"8px 0",color:c.tx,fontSize:16,fontFamily:'var(--tf)',outline:"none"}}),
            o("div",{className:"f ia",style:{gap:4,flex:1},children:[t("input",{value:newSecThresh,inputMode:"decimal",onChange:e=>sNewSecThresh(e.target.value.replace(/[^\d.]/g,"")),placeholder:"20",style:{width:52,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"8px 8px",color:c.tx,fontSize:12.5,fontFamily:'var(--nf)',outline:"none",textAlign:"center"}}),t("span",{style:{fontSize:10.5,color:c.tm},children:"% threshold"})]})
          ]}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.5,marginBottom:6},children:"COLOR"}),
          o("div",{className:"f",style:{gap:6,marginBottom:10},children:BUD_SECTION_PALETTE.map(col=>t("button",{key:col,onClick:()=>sNewSecColor(col),style:{width:24,height:24,borderRadius:999,background:col,border:newSecColor===col?`2px solid ${c.tx}`:"2px solid transparent",flexShrink:0}}))}),
          o("div",{className:"f ia",style:{gap:8},children:[
            t("button",{onClick:addSection,disabled:!newSecLabel.trim(),style:{flex:1,background:newSecLabel.trim()?c.ac:c.sf2,border:"none",borderRadius:8,padding:"9px 0",color:newSecLabel.trim()?(c.onAc||"#0a0a0a"):c.tm,fontSize:12,fontWeight:600},children:"Add section"}),
            t("button",{onClick:()=>sShowAddSec(false),style:{background:"transparent",border:"none",color:c.tm,fontSize:11,padding:"9px 10px"},children:"Cancel"})
          ]})
        ]}):t("button",{onClick:()=>sShowAddSec(true),className:"act95 trt f ia",style:{gap:6,marginTop:8,background:"transparent",border:"none",color:c.ac,fontSize:11.5,fontFamily:'var(--nf)',padding:0},children:[t(Plus,{size:12,color:c.ac}),"Add section"]}),
        hiddenSectionDefs.length>0&&o("div",{style:{marginTop:10},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.5,marginBottom:6},children:"HIDDEN SECTIONS"}),
          ...hiddenSectionDefs.map(sec=>o("div",{key:sec.id,className:"f ia jb",style:{gap:8,padding:"5px 0"},children:[t("span",{className:"tru",style:{fontSize:12,color:c.tm,flex:1,minWidth:0,textDecoration:"line-through"},children:sec.emoji+" "+sec.label}),t("button",{onClick:()=>unhideLine(sec.id),className:"act95 trt f ia",style:{gap:5,background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,padding:"4px 9px",color:c.td,fontSize:10.5},children:[t(Eye,{size:11,color:c.td}),"Restore"]})]}))
        ]})
      ]}),
      ...manageSections.map(ms=>{const active=applyOrder(ms.id,ms.all.filter(l=>!hiddenSet.has(l.id)));const hidden=ms.all.filter(l=>hiddenSet.has(l.id));const adding=addSec===ms.id;return o("div",{key:ms.id,style:{marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:ms.kind==="income"?c.mt:c.tm,marginBottom:6},children:ms.emoji+" "+ms.label.toUpperCase()}),
        o("div",{onPointerDown:e=>{const g=e.target.closest('[data-grip-idx]');if(!g)return;e.currentTarget.setPointerCapture(e.pointerId);const idx=parseInt(g.getAttribute('data-grip-idx'));dragRef.current={active:true,startIdx:idx,lastOver:idx};sDragSec(ms.id);sDragIdx(idx);sOverIdx(idx)},onPointerMove:e=>{if(!dragRef.current.active||dragSec!==ms.id)return;const its=e.currentTarget.querySelectorAll('[data-item-idx]');for(let k=0;k<its.length;k++){const r=its[k].getBoundingClientRect();if(e.clientY>=r.top&&e.clientY<=r.bottom){if(dragRef.current.lastOver!==k){dragRef.current.lastOver=k;sOverIdx(k)}break}}},onPointerUp:()=>dragDrop(ms.id,active),onPointerCancel:()=>{dragRef.current={active:false};sDragSec(null);sDragIdx(null);sOverIdx(null)},children:active.map((l,i)=>{const editing=renameId===l.id;const dragging=dragSec===ms.id;return o("div",{key:l.id,"data-item-idx":i,className:"f ia jb",style:{gap:8,padding:"7px 0",borderBottom:`1px solid ${c.brs}`,opacity:dragging&&dragIdx===i?0.4:1,background:dragging&&overIdx===i&&dragIdx!==i?c.ac+"15":"transparent",transition:"background .15s"},children:editing?[
          t("input",{value:renameVal,onChange:e=>sRenameVal(e.target.value),autoFocus:true,style:{flex:1,background:c.sf,border:`1px solid ${c.ac}`,borderRadius:8,padding:"6px 9px",color:c.tx,fontSize:12.5,fontFamily:'var(--tf)',outline:"none"}}),
          t("button",{onClick:()=>{if(renameVal.trim())renameLine(l.id,renameVal.trim());sRenameId(null)},style:{background:c.ac,border:"none",borderRadius:8,padding:"6px 10px",color:(c.onAc||"#0a0a0a"),fontSize:11,fontWeight:600},children:"Save"}),
          t("button",{onClick:()=>sRenameId(null),style:{background:"transparent",border:"none",color:c.tm,fontSize:11,padding:"6px 4px"},children:"Cancel"})
        ]:[
          t("div",{"data-grip-idx":i,style:{color:c.td,cursor:"grab",touchAction:"none",padding:"2px 6px 2px 0",display:"flex",flexShrink:0},children:t(GripV,{size:15})}),
          t("span",{className:"tru",style:{fontSize:12.5,color:c.tx,flex:1,minWidth:0},children:l.label}),
          o("div",{className:"f ia",style:{gap:4,flexShrink:0},children:[
            t("button",{onClick:()=>{sRenameId(l.id);sRenameVal(l.label)},"aria-label":"Rename",style:{background:c.sf,border:`1px solid ${c.brs}`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.td},children:t(Pencil,{size:12,color:c.td})}),
            t("button",{onClick:()=>hideLine(l.id),"aria-label":"Hide",style:{background:"transparent",border:`1px solid ${c.co}40`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.co},children:t(EyeOff,{size:12,color:c.co})}),
            l.custom&&t("button",{onClick:()=>sDelTarget({kind:"line",id:l.id,label:l.label}),"aria-label":"Delete line",style:{background:"transparent",border:`1px solid ${c.ro}40`,borderRadius:8,width:26,height:26,display:"flex",alignItems:"center",justifyContent:"center",color:c.ro},children:t(Trash2,{size:12,color:c.ro})})
          ]})
        ]})})}),
        adding?o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[
          t("input",{value:addVal,onChange:e=>sAddVal(e.target.value),autoFocus:true,placeholder:"New line name",style:{flex:1,background:c.sf,border:`1px solid ${c.ac}`,borderRadius:8,padding:"7px 10px",color:c.tx,fontSize:12.5,fontFamily:'var(--tf)',outline:"none"}}),
          t("button",{onClick:()=>{if(addVal.trim())addCustomLine(addVal.trim(),ms.id);sAddSec(null);sAddVal("")},style:{background:c.ac,border:"none",borderRadius:8,padding:"7px 12px",color:(c.onAc||"#0a0a0a"),fontSize:11,fontWeight:600},children:"Add"}),
          t("button",{onClick:()=>{sAddSec(null);sAddVal("")},style:{background:"transparent",border:"none",color:c.tm,fontSize:11,padding:"7px 4px"},children:"Cancel"})
        ]}):t("button",{onClick:()=>{sAddSec(ms.id);sAddVal("")},className:"act95 trt f ia",style:{gap:6,marginTop:8,background:"transparent",border:"none",color:c.ac,fontSize:11.5,fontFamily:'var(--nf)',padding:0},children:[t(Plus,{size:12,color:c.ac}),"Add line"]}),
        hidden.length>0&&o("div",{style:{marginTop:10},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.5,marginBottom:6},children:"HIDDEN"}),
          ...hidden.map(l=>o("div",{key:l.id,className:"f ia jb",style:{gap:8,padding:"5px 0"},children:[t("span",{className:"tru",style:{fontSize:12,color:c.tm,flex:1,minWidth:0,textDecoration:"line-through"},children:l.label}),t("button",{onClick:()=>unhideLine(l.id),className:"act95 trt f ia",style:{gap:5,background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,padding:"4px 9px",color:c.td,fontSize:10.5},children:[t(Eye,{size:11,color:c.td}),"Restore"]})]}))
        ]})
      ]})})
    ]});
  const linksBlk=o("div",{style:{marginTop:10,padding:14,background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`},children:[
      t("div",{style:{fontSize:11,color:c.tm,marginBottom:12,lineHeight:1.5},children:"Tap a line, then pick the categories that feed it. Its amount becomes the total of those categories for the month you're viewing. Typing a value overrides the auto amount — links apply to every month, manual overrides are saved per month."}),
      ...linkGroups.map(g=>o("div",{key:g.id,style:{marginBottom:12},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:g.kind==="income"?c.mt:c.tm,marginBottom:6},children:g.title}),
        ...g.lines.map(l=>{const linkedIds=links[l.id]||[];const open=editId===l.id;const cats=g.kind==="income"?ciAll():ceAll();return o("div",{key:l.id,style:{marginBottom:6,background:c.sf,borderRadius:10,border:`1px solid ${open?c.ac+"55":c.brs}`,padding:"9px 11px"},children:[
          o("button",{onClick:()=>{sLinkQ("");sEditId(open?null:l.id)},className:"w100 f ia jb act98 trt",style:{background:"transparent",border:"none",padding:0,textAlign:"left",cursor:"pointer"},children:[t("span",{style:{fontSize:12.5,color:c.tx},children:l.label}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:linkedIds.length?c.mt:c.ac},children:(linkedIds.length?linkedIds.length+" linked":"Link")+" ▾"})]}),
          linkedIds.length>0&&o("div",{className:"f",style:{flexWrap:"wrap",gap:4,marginTop:7},children:linkedIds.map(cid=>{const cc2=co(cid);return o("span",{key:cid,className:"f ia",style:{fontSize:10.5,color:c.td,background:c.sf2,borderRadius:999,padding:"3px 4px 3px 8px",gap:3},children:[t("span",{children:cc2?cc2.emoji+" "+cc2.label:cid}),t("button",{onClick:()=>toggleLink(l.id,cid),"aria-label":"Remove "+(cc2?cc2.label:cid),title:"Remove this category",style:{background:"transparent",border:"none",color:c.tm,fontSize:13,lineHeight:1,padding:"0 3px",cursor:"pointer",display:"flex",alignItems:"center"},children:"×"})]})})}),
          open&&o("div",{style:{marginTop:9},children:[
            cats.length>9&&t("input",{value:linkQ,onChange:e=>sLinkQ(e.target.value),placeholder:"Search category…",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,padding:"7px 12px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--nf)',marginBottom:8}}),
            t("div",{className:"g g3",style:{gap:6},children:cats.filter(cc2=>!linkQ.trim()||cc2.label.toLowerCase().includes(linkQ.trim().toLowerCase())).map(cc2=>{const on=linkedIds.includes(cc2.id);return o("button",{key:cc2.id,onClick:()=>toggleLink(l.id,cc2.id),className:"act95 tr f fc ia",style:{gap:3,padding:"9px 0",background:on?c.sf3:c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:10},children:[t("span",{style:{fontSize:17},children:cc2.emoji}),t("span",{style:{fontSize:9.5,color:on?c.tx:c.td,textAlign:"center",lineHeight:1.15},children:cc2.label})]})})}),
          ]})
        ]})})
      ]}))
    ]});
  const bKpi=(label,val,col,sub)=>o("div",{className:"f1 minw0",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"12px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:label}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:col||c.tx,marginTop:4},children:val}),sub&&t("div",{className:"tru",style:{fontSize:10.5,color:c.tm,marginTop:2},children:sub})]});
  const bKpiRow=o("div",{className:"f",style:{gap:8,marginBottom:12},children:[bKpi("INCOME",fm(income,cur),c.mt),bKpi("OUTFLOW",fm(outTotal,cur),c.co,fp(pct(outTotal))+" of income"),bKpi(leftout<0?"OVER":"LEFT",fm(Math.abs(leftout),cur),leftout>=0?c.mt:c.ro,fp(pct(leftout)))]});
  const bBar=o("div",{style:{marginBottom:14},children:[
    t("div",{style:{display:"flex",height:12,borderRadius:999,overflow:"hidden",background:c.sf2},children:segs.map((s,i)=>s.v>0?t("div",{key:i,style:{width:(s.v/segTot*100)+"%",background:s.col}}):null)}),
    t("div",{className:"f",style:{flexWrap:"wrap",gap:"4px 12px",marginTop:8},children:[...effSections.filter(sx=>secTotals[sx.id]>0).map(sx=>o("span",{key:sx.id,style:{fontSize:11,color:c.td},children:[t("span",{style:{color:sx.color},children:"● "}),sx.label+" "+fp(pct(secTotals[sx.id]))]})),leftout>0&&o("span",{key:"lo",style:{fontSize:11,color:c.td},children:[t("span",{style:{color:c.mt},children:"● "}),"Left "+fp(pct(leftout))]})]})
  ]});
  const bTabs=o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:14},children:[["overview","Overview"],["plan","Plan"],["setup","Setup"]].map(([k,l])=>t("button",{key:k,onClick:()=>sBTab(k),className:"act95 trt",style:{flex:1,padding:"9px 0",borderRadius:9,border:"none",fontSize:13.5,fontWeight:bTab===k?600:400,background:bTab===k?c.sf3:"transparent",color:bTab===k?c.tx:c.td},children:l}))});
  const bLbl=(x)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1.2,color:c.tm,margin:"16px 0 8px"},children:x});
  const sortedSecs=[...effSections].sort((a,b)=>secTotals[b.id]-secTotals[a.id]);
  const secRow=(sec,i)=>{const val=secTotals[sec.id],p=pct(val),neutral=sec.id==="invest",ok=neutral?p>=sec.thresh:p<sec.thresh,col=neutral?(ok?c.mt:c.gd):(ok?sec.color:c.ro),open=expSec===sec.id;
    const lns=sec.lines.map(l=>({l,v:effVal(l.id,"expense")})).filter(x=>x.v>0).sort((a,b)=>b.v-a.v);
    const note=neutral?(ok?"Meets the "+Math.round(sec.thresh*100)+"% target":"Below the "+Math.round(sec.thresh*100)+"% target"):(ok?"Within the "+Math.round(sec.thresh*100)+"% limit":"Over the "+Math.round(sec.thresh*100)+"% limit by "+fm(val-income*sec.thresh,cur));
    return o("div",{key:sec.id,style:{borderTop:i?`1px solid ${c.brs}`:"none"},children:[
      o("button",{onClick:()=>sExpSec(open?null:sec.id),className:"w100 act98 trt",style:{display:"block",textAlign:"left",background:"transparent",border:"none",color:"inherit",padding:"12px 0"},children:[
        o("div",{className:"f ia jb",style:{gap:8},children:[o("span",{className:"tru",style:{fontSize:14,color:c.tx},children:sec.emoji+" "+sec.label}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(val,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:col,minWidth:42,textAlign:"right"},children:fp(p)}),t("span",{style:{color:c.tm,fontSize:11,transform:open?"rotate(180deg)":"none"},children:"▾"})]})]}),
        o("div",{style:{position:"relative",height:6,borderRadius:3,background:c.sf2,margin:"8px 0 5px",overflow:"hidden"},children:[t("div",{style:{width:Math.min(100,p*100)+"%",height:"100%",background:col,borderRadius:3}}),t("div",{style:{position:"absolute",left:Math.min(100,sec.thresh*100)+"%",top:0,bottom:0,width:2,background:c.tx,opacity:.5}})]}),
        t("div",{style:{fontSize:11,color:ok?c.tm:col},children:note})]}),
      open&&o("div",{style:{padding:"0 0 12px 4px"},children:lns.length?lns.map(x=>o("div",{key:x.l.id,className:"f ia jb",style:{padding:"5px 0",fontSize:12.5},children:[t("span",{className:"tru",style:{color:c.td,flex:1,minWidth:0},children:x.l.label}),t("span",{style:{fontFamily:'var(--nf)',color:c.tx,flexShrink:0,marginLeft:8},children:fm(x.v,cur)}),t("span",{style:{fontFamily:'var(--nf)',color:c.tm,flexShrink:0,minWidth:44,textAlign:"right",fontSize:11},children:val>0?Math.round(x.v/val*100)+"%":""})]})):t("div",{style:{fontSize:12,color:c.tm},children:"Nothing recorded in this section yet."})})]})};
  const allLinesFlat=[...effInflows.map(l=>({l,kind:"income"})),...effSections.flatMap(sx=>sx.lines.map(l=>({l,kind:"expense"})))];
  const emptyLines=allLinesFlat.filter(x=>(links[x.l.id]||[]).length===0&&values[x.l.id]==null);
  const topSec=sortedSecs[0];const overSecs=effSections.filter(sx=>sx.id!=="invest"&&pct(secTotals[sx.id])>=sx.thresh&&secTotals[sx.id]>0);
  const insights=[
    income<=0&&["💰","No income yet for "+monthLabel+". Add or link your inflows in the Plan tab so percentages make sense."],
    topSec&&secTotals[topSec.id]>0&&["📊","Biggest outflow: "+topSec.label+" — "+fm(secTotals[topSec.id],cur)+" ("+fp(pct(secTotals[topSec.id]))+" of income)."],
    income>0&&(overSecs.length?["⚠️","Over limit: "+overSecs.map(x=>x.label).join(", ")+"."]:["✅","Every section is within its limit."]),
    income>0&&(leftout<0?["🔻","Planned outflow exceeds income by "+fm(-leftout,cur)+"."]:["💡","You keep "+fm(leftout,cur)+" ("+fp(pct(leftout))+") after everything."+(pct(leftout)<=0.10?" Aim for more than 10%.":"")]),
    emptyLines.length>0&&["🔗",emptyLines.length+" line"+(emptyLines.length===1?" has":"s have")+" no amount and no linked category: "+emptyLines.slice(0,4).map(x=>x.l.label).join(", ")+(emptyLines.length>4?"…":"")+". Link them in Setup or type amounts in Plan."]
  ].filter(Boolean);
  const overviewBlk=o(Fragment,{children:[
    bLbl("WHERE THE MONEY GOES · TAP A SECTION"),
    o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"2px 16px"},children:sortedSecs.length?sortedSecs.map(secRow):t("div",{style:{padding:14,fontSize:12.5,color:c.tm},children:"No sections yet. Add some in Setup."})}),
    bLbl("WHAT THIS MEANS"),
    o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:insights.map((x,i)=>o("div",{key:i,className:"f",style:{gap:10,padding:"11px 13px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12.5,color:c.td,lineHeight:1.45},children:[t("span",{style:{flexShrink:0},children:x[0]}),t("span",{children:x[1]})]}))})
  ]});
  const planBlk=o(Fragment,{children:[
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:6,lineHeight:1.5},children:"Tap any amount to type your own. Lines linked to categories fill in from your transactions automatically."}),
    overrideBanner,inflowsBlk,...secBlks,totalsCard
  ]});
  const setupBlk=o(Fragment,{children:[
    bLbl("LINES & SECTIONS"),manageBlk,
    bLbl("LINK CATEGORIES"),linksBlk
  ]});
  const bRow=(l,kind,i,secLabel)=>{const cids=links[l.id]||[],v=values[l.id],au=cids.length?autoFor(l.id,kind):null,eff=effVal(l.id,kind);
    const tag=v!=null?(au!=null&&au!==v?"Manual · linked total "+fm(au,cur):"Manual"):cids.length?"Auto · "+cids.length+" categor"+(cids.length===1?"y":"ies"):"Tap to set an amount";
    return o("button",{key:l.id,onClick:()=>sLineSheet({id:l.id,kind,secLabel}),className:"w100 f ia jb act98 trt",style:{padding:"11px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left",gap:10},children:[
      o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx},children:l.label}),t("div",{className:"tru",style:{fontSize:10.5,color:v!=null?c.gd:c.tm,marginTop:2},children:tag})]}),
      o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:eff>0?c.tx:c.tm},children:fm(eff,cur)}),t("span",{style:{color:c.tm,fontSize:16},children:"›"})]})]})};
  // Sections can be folded. The default (and per-section overrides) live in calculators.budUi so they survive reloads and backups.
  const budUi=(data.calculators||{}).budUi||{},bDef=budUi.def==="collapsed"?"collapsed":"expanded",bOver=budUi.over||{};
  const isFolded=k=>bOver[k]!==undefined?!!bOver[k]:bDef==="collapsed";
  const saveBudUi=p2=>persist({calculators:{...(data.calculators||{}),budUi:{def:bDef,over:bOver,...p2}}});
  const foldCard=(key,head,children)=>{const f=isFolded(key);return o("div",{key,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"14px 16px",marginBottom:12},children:[
    o("div",{role:"button",tabIndex:0,"aria-expanded":!f,onClick:()=>saveBudUi({over:{...bOver,[key]:!f}}),onKeyDown:e=>{if(e.key==="Enter"||e.key===" ")saveBudUi({over:{...bOver,[key]:!f}})},style:{cursor:"pointer"},children:[head,o("div",{className:"f ia jb",style:{marginTop:2,fontSize:11,color:c.td},children:[t("span",{children:(f?"Show ":"Hide ")+children.length+(children.length===1?" line":" lines")}),t("span",{style:{display:"inline-block",transform:f?"none":"rotate(180deg)",transition:"transform .25s cubic-bezier(.2,.9,.2,1)",fontSize:12},children:"▾"})]})]}),
    !f&&o("div",{style:{animation:"fu .3s cubic-bezier(.2,.9,.2,1)"},children})]})};
  const bCard=foldCard;
  const inflowCard=bCard("inflow",o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontSize:14,fontWeight:600,color:c.tx},children:"💰 Monthly inflows"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.mt},children:fm(income,cur)})]}),effInflows.length?effInflows.map((l,i)=>bRow(l,"income",i,"Monthly inflows")):[t("div",{key:"e",style:{fontSize:12,color:c.tm,padding:"8px 0"},children:"No inflow lines. Add some under Manage."})]);
  const secCard=(sec)=>{const val=secTotals[sec.id],p=pct(val),neutral=sec.id==="invest",ok=neutral?p>=sec.thresh:p<sec.thresh,col=neutral?(ok?c.mt:c.gd):(ok?sec.color:c.ro);
    const note=income<=0?"Add income to see how this compares":neutral?(ok?"Meets the "+Math.round(sec.thresh*100)+"% target":"Below the "+Math.round(sec.thresh*100)+"% target"):(ok?"Within the "+Math.round(sec.thresh*100)+"% limit":"Over the "+Math.round(sec.thresh*100)+"% limit by "+fm(val-income*sec.thresh,cur));
    return bCard(sec.id,o("div",{children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx},children:sec.emoji+" "+sec.label}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(val,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:col,minWidth:42,textAlign:"right"},children:fp(p)})]})]}),
      o("div",{style:{position:"relative",height:6,borderRadius:3,background:c.sf2,margin:"9px 0 5px",overflow:"hidden"},children:[t("div",{style:{width:Math.min(100,p*100)+"%",height:"100%",background:col,borderRadius:3}}),t("div",{style:{position:"absolute",left:Math.min(100,sec.thresh*100)+"%",top:0,bottom:0,width:2,background:c.tx,opacity:.5}})]}),
      t("div",{style:{fontSize:11,color:income<=0||ok?c.tm:col,marginBottom:4},children:note})]}),sec.lines.length?sec.lines.map((l,i)=>bRow(l,"expense",i,sec.label)):[t("div",{key:"e",style:{fontSize:12,color:c.tm,padding:"8px 0"},children:"No lines in this section. Add some under Manage."})])};
  const lineSheetEl=lineSheet&&(()=>{const f=allLinesFlat.find(x=>x.l.id===lineSheet.id);if(!f)return null;const cids=links[f.l.id]||[];return t(BudLineSheet,{key:f.l.id,line:f.l,kind:f.kind,secLabel:lineSheet.secLabel,cur,monthLabel,value:values[f.l.id]==null?null:values[f.l.id],auto:cids.length?autoFor(f.l.id,f.kind):null,linkedIds:cids,catAmt:cid=>autoForCat(cid,f.kind),onSetVal:n=>setVal(f.l.id,n),onToggleLink:cid=>toggleLink(f.l.id,cid),onClose:()=>sLineSheet(null)})})();
  // Categories that don't feed any budget line yet, each with a suggested line (editable) and a one-tap "map all".
  const unmapGroups=budLineGroups(data);
  const unmapped=["income","expense"].flatMap(kind=>budUnmapped(data,kind).map(cc=>({cc,kind})));
  const unmapPickOf=u=>unmapPick[u.cc.id]!==undefined?unmapPick[u.cc.id]:budSuggestLine(u.cc,u.kind,unmapGroups);
  const unmapPairs=unmapped.map(u=>[unmapPickOf(u),u.cc.id]).filter(pr=>pr[0]);
  const applyUnmap=()=>{if(!unmapPairs.length)return;persist(budLinkPatch(data,unmapPairs));sUnmapPick({})};
  const unmapBlk=unmapped.length>0&&o("div",{style:{marginTop:16,padding:"12px 14px",background:c.sf2,border:`1px solid ${showUnmap?c.ac+"55":c.brs}`,borderRadius:12},children:[
    o("button",{onClick:()=>sShowUnmap(v=>!v),className:"w100 act97 trt f ia jb",style:{background:"transparent",border:"none",padding:0,color:c.tx,fontSize:13.5,textAlign:"left"},children:[o("span",{children:"🔗  "+unmapped.length+" categor"+(unmapped.length===1?"y isn't":"ies aren't")+" in your budget"}),t("span",{style:{color:c.tm,fontSize:12,transform:showUnmap?"rotate(180deg)":"none"},children:"▾"})]}),
    showUnmap&&o("div",{style:{marginTop:10},children:[
      t("div",{style:{fontSize:11.5,color:c.tm,lineHeight:1.5,marginBottom:8},children:"These categories don't feed any budget line, so their spending isn't counted. Suggested lines are pre-picked — change any, then map them all at once."}),
      ...unmapped.map(u=>o("div",{key:u.cc.id,className:"f ia jb",style:{gap:8,padding:"7px 0",borderBottom:`1px solid ${c.brs}`},children:[
        t("span",{className:"tru",style:{fontSize:12.5,color:c.tx,flex:"0 0 40%",minWidth:0},children:u.cc.emoji+" "+u.cc.label+(u.kind==="income"?" ↓":"")}),
        t("div",{style:{flex:1,minWidth:0},children:t(BudLinePicker,{data,kind:u.kind,value:unmapPickOf(u),onChange:v=>sUnmapPick(m=>({...m,[u.cc.id]:v}))})})
      ]})),
      t("button",{onClick:applyUnmap,disabled:!unmapPairs.length,className:"w100 act95 trt",style:{marginTop:12,padding:"12px 0",background:unmapPairs.length?c.ac:c.sf,border:"none",borderRadius:12,color:unmapPairs.length?(c.onAc||"#0a0a0a"):c.tm,fontSize:13.5,fontWeight:600},children:unmapPairs.length?"Map "+unmapPairs.length+" categor"+(unmapPairs.length===1?"y":"ies")+" to the budget":"Pick a line for at least one category"}),
      unmapPairs.length<unmapped.length&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:6},children:(unmapped.length-unmapPairs.length)+" left as \"Don't add\" — no obvious match, pick a line if you want them counted."})
    ]})
  ]});
  // Summary: every budget line that has a value for the viewed month, grouped by section (no zero rows).
  const sumTag=l=>values[l.id]!=null?"Manual":((links[l.id]||[]).length?"Auto":"");
  const sumIn=effInflows.map(l=>({l,v:effVal(l.id,"income")})).filter(x=>x.v!==0);
  const sumSecs=effSections.map(sec=>({sec,rows:sec.lines.map(l=>({l,v:effVal(l.id,"expense")})).filter(x=>x.v!==0)})).filter(x=>x.rows.length);
  const printSummary=()=>{const f=n=>cur+Number(Math.round(n||0)).toLocaleString("en-US");const tg=l=>{const g=sumTag(l);return g?` <small>${g}</small>`:""};
    const rowsH=(arr)=>arr.map(x=>`<tr><td>${_htmlEsc(x.l.label)}${tg(x.l)}</td><td class="r">${f(x.v)}</td><td class="r">${income>0?(x.v/income*100).toFixed(1)+"%":""}</td></tr>`).join("");
    const body=`<h2>💰 Monthly inflows <span>${f(inflowTotal)}</span></h2><table>${sumIn.length?rowsH(sumIn):'<tr><td colspan="3">No inflows.</td></tr>'}</table>`+sumSecs.map(x=>`<h2>${_htmlEsc(x.sec.emoji+" "+x.sec.label)} <span>${f(secTotals[x.sec.id])} · ${fp(pct(secTotals[x.sec.id]))}</span></h2><table>${rowsH(x.rows)}</table>`).join("");
    _printHTML(`<!doctype html><html><head><meta charset="utf-8"><title>Budget summary — ${_htmlEsc(monthLabel)}</title><style>body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:20px;margin:0 0 2px}.sub{color:#666;margin-bottom:14px}h2{font-size:13px;margin:18px 0 4px;display:flex;justify-content:space-between;border-bottom:2px solid #999;padding-bottom:4px}h2 span{font-weight:600}table{width:100%;border-collapse:collapse}td{padding:5px 8px;border-bottom:1px solid #e6e6e6}td.r{text-align:right;white-space:nowrap}small{color:#888;font-size:9px;text-transform:uppercase;margin-left:4px}.tot{margin-top:18px;border-top:2px solid #111;padding-top:8px;display:flex;justify-content:space-between;font-weight:700;font-size:14px}@media print{body{margin:12mm}tr{break-inside:avoid}}</style></head><body><h1>Monthly budget summary</h1><div class="sub">${_htmlEsc(monthLabel)} · inflow ${f(income)} · outflow ${f(outTotal)}</div>${body}<div class="tot"><span>${leftout<0?"Over by":"Left for the month"}</span><span>${f(Math.abs(leftout))} (${fp(pct(leftout))})</span></div></body></html>`)};
  const sumRow=(x,i)=>o("div",{key:x.l.id,className:"f ia jb",style:{padding:"10px 0",borderTop:i?`1px solid ${c.brs}`:"none",gap:8},children:[
    o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:x.l.label}),sumTag(x.l)&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:.5,color:x.l.id&&values[x.l.id]!=null?c.gd:c.mt,marginTop:2},children:sumTag(x.l).toUpperCase()})]}),
    o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx},children:fm(x.v,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,minWidth:40,textAlign:"right"},children:income>0?fp(x.v/income):""})]})]});
  const sumCard=(key,head,arr,empty)=>o("div",{key,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"14px 16px",marginBottom:12},children:[head,...(arr.length?arr.map(sumRow):[t("div",{key:"e",style:{fontSize:12,color:c.tm,padding:"8px 0"},children:empty})])]});
  const plannerEl=showPlanner&&t(BudgetPlanner,{data,persist,cur,income,baseStart:periodStart,onClose:()=>sShowPlanner(false),onOpenLoan:onView?(L=>{sShowPlanner(false);_lnJump={id:L.id,tab:"details"};onView("loanTracker")}):null});
  const summaryEl=showSummary&&createPortal(t("div",{style:{position:"fixed",inset:0,zIndex:80,background:c.bg||"#0a0a0a",overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"0 20px 60px"},children:o("div",{style:{maxWidth:640,margin:"0 auto"},children:[
    o("div",{className:"f ia jb",style:{position:"sticky",top:0,zIndex:2,background:c.bg||"#0a0a0a",padding:"calc(10px + max(env(safe-area-inset-top),var(--sat-fb,0px))) 0 10px",marginBottom:8,gap:8},children:[t("button",{onClick:()=>sShowSummary(false),"aria-label":"Close summary",className:"act95 trt",style:{height:38,padding:"0 14px",borderRadius:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:13,fontWeight:600},children:"✕ Close"}),t("div",{style:{fontFamily:c.hf,fontSize:20},children:t("em",{children:"Summary"})}),t("button",{onClick:printSummary,"aria-label":"Print or save as PDF",className:"act95 trt",style:{height:38,padding:"0 12px",borderRadius:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:12},children:"PDF"})]}),
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[t("div",{style:{fontFamily:c.hf,fontSize:15,color:c.tx},children:monthLabel}),t("div",{style:{fontSize:11,color:c.tm},children:"Only lines with an amount"})]}),
    bKpiRow,
    sumCard("in",o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontSize:14,fontWeight:600,color:c.tx},children:"💰 Monthly inflows"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.mt},children:fm(inflowTotal,cur)})]}),sumIn,"No inflows this month."),
    ...sumSecs.map(x=>sumCard(x.sec.id,o("div",{className:"f ia jb",style:{marginBottom:4,gap:8},children:[t("span",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx},children:x.sec.emoji+" "+x.sec.label}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(secTotals[x.sec.id],cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm},children:fp(pct(secTotals[x.sec.id]))})]})]}),x.rows,"")),
    !sumSecs.length&&t("div",{style:{fontSize:12.5,color:c.tm,textAlign:"center",padding:"16px 0"},children:"No outflow lines have an amount for "+monthLabel+"."}),
    totalsCard
  ]})}),document.body);
  const bodyBlk=o(Fragment,{children:[monthNav,bKpiRow,bBar,overrideBanner,t(BudFoldBar,{def:bDef,onDef:v=>saveBudUi({def:v,over:{}}),onAll:fold=>saveBudUi({over:Object.fromEntries(["inflow",...effSections.map(x=>x.id)].map(k=>[k,fold]))})}),inflowCard,...effSections.map(secCard),
    bLbl("WHAT THIS MEANS"),
    o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:insights.map((x,i)=>o("div",{key:i,className:"f",style:{gap:10,padding:"11px 13px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12.5,color:c.td,lineHeight:1.45},children:[t("span",{style:{flexShrink:0},children:x[0]}),t("span",{children:x[1]})]}))}),
    unmapBlk,
    t("button",{onClick:()=>sShowManage(v=>!v),className:"w100 act97 trt f ia jb",style:{marginTop:16,padding:"12px 14px",background:showManage?c.sk+"14":c.sf2,border:`1px solid ${showManage?c.sk+"55":c.brs}`,borderRadius:12,color:c.tx,fontSize:13.5},children:[o("span",{children:"⚙️  Manage lines & sections"}),t("span",{style:{color:c.tm,fontSize:12,transform:showManage?"rotate(180deg)":"none"},children:"▾"})]}),
    showManage&&manageBlk,
    t("div",{style:{marginTop:14,fontSize:10,color:c.tm,lineHeight:1.5,fontStyle:"italic"},children:"Limits: essentials <40%, lifestyle <20%, EMIs <30% of income; investments should be ≥20% and the surplus >10%. Tap any line to set an amount or link categories."}),
    lineSheetEl,summaryEl,plannerEl]});
  return o(Fragment,{children:[t(BudgetShell,{mode,onOpen:()=>onView&&onView("budgetCalc"),onClose,cur,monthLabel,income,outTotal,leftout,children:o(Fragment,{children:[
    bodyBlk,
  ]})}),delTarget&&t(CSht,{title:`Delete "${delTarget.label}"?`,subtitle:delTarget.kind==="section"?"This permanently deletes the section and any custom lines inside it, including their saved monthly values. This can't be undone.":"This permanently deletes the line and its saved monthly values. This can't be undone.",onClose:()=>sDelTarget(null),onConfirm:()=>{if(delTarget.kind==="section")deleteCustomSection(delTarget.id);else deleteCustomLine(delTarget.id);sDelTarget(null)},confirmLabel:"Delete forever",danger:true})]});
}
