// === AI INSIGHTS ===
function AiInsights({data,onClose}){
  const{expenses,currency}=data;
  const[period,sPeriod]=useState(3);
  const[loading,sLoading]=useState(false);
  const[result,sResult]=useState(null);
  const[err,sErr]=useState(null);
  const[fetchedAt,sFetchedAt]=useState(null);
  const generate=async()=>{
    if(!gAK()){sErr("Add an AI API key in Settings first.");return}
    sLoading(true);sErr(null);
    try{
      const cutoff=Date.now()-period*30*864e5;
      const prev=cutoff-period*30*864e5;
      const curExps=expenses.filter(e=>e.type==="expense"&&e.date>=cutoff);
      const prevExps=expenses.filter(e=>e.type==="expense"&&e.date>=prev&&e.date<cutoff);
      const byCat={};for(const e of curExps){const l=(co(e.category)||{}).label||e.category;byCat[l]=(byCat[l]||0)+netAmt(e)}
      const prevByCat={};for(const e of prevExps){const l=(co(e.category)||{}).label||e.category;prevByCat[l]=(prevByCat[l]||0)+netAmt(e)}
      const total=curExps.reduce((s,e)=>s+netAmt(e),0);
      const prevTotal=prevExps.reduce((s,e)=>s+netAmt(e),0);
      const sys="You are a personal finance advisor. Give practical, specific, actionable insights. Keep response concise.";
      const u=`Analyze my last ${period} months of spending.\nCurrency: ${currency}\nTotal: ${total.toFixed(0)} (prev ${period}mo: ${prevTotal.toFixed(0)}, ${prevTotal>0?((total-prevTotal)/prevTotal*100).toFixed(1):0}% change)\n\nBy category:\n${Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>`${k}: ${v.toFixed(0)} (prev: ${(prevByCat[k]||0).toFixed(0)})`).join("\n")}\n\nGive me:\n1. Top 3 spending observations\n2. 2 specific savings opportunities\n3. One positive thing I'm doing well\n4. One-line forecast for next month\n\nReturn JSON only:\n{"observations":["...","...","..."],"savings":["...","..."],"positive":"...","forecast":"..."}`;
      const r=await cAPI({max_tokens:2000,system:sys,messages:[{role:"user",content:u}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);if(!parsed)throw new Error("Could not parse AI response — try again or switch model");
      sResult(parsed);sFetchedAt(Date.now());
    }catch(e2){sErr("Failed: "+e2.message)}
    sLoading(false);
  };
  const spendCtx=()=>{
    const cutoff=Date.now()-period*30*864e5;
    const cur=expenses.filter(e=>e.type==="expense"&&e.date>=cutoff);
    const byCat={};for(const e of cur){const l=(co(e.category)||{}).label||e.category;byCat[l]=(byCat[l]||0)+netAmt(e)}
    const total=cur.reduce((s,e)=>s+netAmt(e),0);
    return `You are a personal finance advisor. The user's spending over the last ${period} month(s), currency ${currency}: total ${total.toFixed(0)} across ${cur.length} expenses. By category: ${Object.entries(byCat).sort((a,b)=>b[1]-a[1]).map(([k,v])=>k+": "+v.toFixed(0)).join(", ")||"none"}. Answer the user's questions concisely and give specific, actionable advice.`;
  };
  const[coachMonth,sCoachMonth]=useState(0);
  const now2=new Date();
  const cd2=new Date(now2.getFullYear(),now2.getMonth()-coachMonth,1);
  const stats=useMemo(()=>buildMonthStats(data,cd2.getFullYear(),cd2.getMonth()),[data,coachMonth]);
  const coachKey=`etp-coach-${cd2.getFullYear()}-${cd2.getMonth()}`;
  const[coach,sCoach]=useState(()=>{try{return JSON.parse(localStorage.getItem(coachKey))}catch{return null}});
  useEffect(()=>{try{sCoach(JSON.parse(localStorage.getItem(coachKey)))}catch{sCoach(null)}},[coachKey]);
  const[coachLoading,sCoachLoading]=useState(false);
  const[coachErr,sCoachErr]=useState(null);
  const generateCoach=async()=>{
    if(!gAK())return;
    sCoachLoading(true);sCoachErr(null);
    try{
      const sys='You are a personal finance coach. Reply JSON only: {"grade":"A|B|C|D|F","headline":"one sentence","wins":["..." (max 3)],"leaks":["specific, with numbers" (max 3)],"actions":["3 concrete actions"]}. Keep every string short — this must fit in one compact response.';
      const u=`Here is my month's finance snapshot as JSON: ${JSON.stringify(sanitizeObj(stats))}. Grade my month and give wins, leaks (specific numbers), and 3 concrete actions.`;
      // Unbounded "wins"/"leaks" arrays could run past the old 900-token cap and get cut
      // off mid-JSON, which extractJSON can't parse at all -- the report would then just
      // fail with an opaque "Could not parse coach response" every time it happened.
      const r=await cAPI({max_tokens:1400,system:sys,messages:[{role:"user",content:u}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);if(!parsed)throw new Error("Could not parse coach response — try again");
      sCoach(parsed);try{localStorage.setItem(coachKey,JSON.stringify(parsed))}catch{}
    }catch(e2){sCoachErr("Failed: "+e2.message)}
    sCoachLoading(false);
  };
  const coachPrompt=()=>`You are my personal finance coach. Here is my month's finance snapshot as JSON: ${JSON.stringify(stats)}. Grade my month (A-F), list 2-3 wins, 2-3 leaks with numbers, and 3 concrete actions I should take.`;
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"AI Insights"}),onBack:onClose}),
    c.aurora?t(AiHero,{title:"Your money, explained",sub:"AI-powered analysis of your spending patterns, trends, and savings opportunities."}):t("div",{style:{fontSize:13,color:c.td,marginBottom:20,lineHeight:1.5},children:"AI-powered analysis of your spending patterns, trends, and savings opportunities."}),
    o("div",{style:{marginBottom:20},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Month report card"}),o("div",{className:"f ia",style:{gap:6},children:[0,1].map(mIdx=>t("button",{key:mIdx,onClick:()=>sCoachMonth(mIdx),className:"act95 tr",style:{padding:"5px 11px",background:coachMonth===mIdx?c.ac:c.sf2,color:coachMonth===mIdx?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${coachMonth===mIdx?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)'},children:mIdx===0?"This month":"Last month"}))})]}),
      o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:16,marginBottom:10},children:[
        o("div",{className:"f ia jb",children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:cd2.toLocaleDateString("en-US",{month:"long",year:"numeric"})}),t("div",{style:{fontSize:13,color:c.tx,marginTop:2},children:`${fm(stats.total,currency)} spent · ${stats.count} expenses`})]}),coach&&coach.grade&&t("div",{style:{fontFamily:"var(--nf)",fontSize:32,fontWeight:700,color:c.ac},children:coach.grade})]}),
      ]}),
      stats.anomalies.length>0&&o("div",{style:{marginBottom:10},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginBottom:6},children:"⚠ Anomalies (computed locally, no AI needed)"}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:stats.anomalies.map((a,i)=>t("div",{key:i,style:{background:c.co+"12",border:`1px solid ${c.co}30`,borderRadius:10,padding:"9px 12px",fontSize:12.5,color:c.tx,lineHeight:1.5},children:`${a.cat} is ${fm(a.now,currency)} this month vs its ~${fm(Math.round(a.avg),currency)} average — up ${Math.round((a.now/a.avg-1)*100)}%.`}))}),
      ]}),
      coachErr&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:12,padding:"10px 14px",marginBottom:10,fontSize:13,color:c.co,lineHeight:1.5},children:coachErr}),
      coach&&o(Fragment,{children:[
        coach.headline&&t("div",{style:{fontSize:14,color:c.tx,lineHeight:1.5,marginBottom:10,fontStyle:"italic"},children:coach.headline}),
        (coach.wins||[]).length>0&&o("div",{style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginBottom:6},children:"Wins"}),t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:coach.wins.map((w,i)=>t("div",{key:i,style:{background:c.mt+"12",border:`1px solid ${c.mt}30`,borderRadius:10,padding:"9px 12px",fontSize:12.5,color:c.tx},children:"✓ "+w}))})]}),
        (coach.leaks||[]).length>0&&o("div",{style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,marginBottom:6},children:"Leaks"}),t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:coach.leaks.map((l,i)=>t("div",{key:i,style:{background:c.co+"12",border:`1px solid ${c.co}30`,borderRadius:10,padding:"9px 12px",fontSize:12.5,color:c.tx},children:"⚠ "+l}))})]}),
        (coach.actions||[]).length>0&&o("div",{style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:6},children:"Do next"}),t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:coach.actions.map((a,i)=>o("div",{key:i,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 12px",fontSize:12.5,color:c.tx},children:[t("span",{style:{color:c.ac,fontWeight:600,marginRight:6},children:(i+1)+"."}),a]}))})]}),
      ]}),
      gAK()?t("button",{disabled:coachLoading,onClick:generateCoach,className:"w100 act98 tr",style:{padding:"12px 0",background:coachLoading?c.sf2:c.sf3,color:coachLoading?c.tm:c.tx,borderRadius:12,fontWeight:600,fontSize:13,border:`1px solid ${c.brs}`},children:coachLoading?"Grading your month…":(coach?"↻ Regenerate report":"✨ Generate AI report card")}):t("button",{onClick:()=>openInClaude(coachPrompt()),className:"w100 act98 tr",style:{padding:"12px 0",background:c.sf3,color:c.tx,borderRadius:12,fontWeight:600,fontSize:13,border:`1px solid ${c.brs}`},children:"💬 Get my report card in Claude (no API key needed)"}),
    ]}),
    o("div",{style:{marginBottom:20},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Analyze period"}),
      o("div",{className:"f ia",style:{gap:8},children:[1,3,6].map(mo=>t("button",{key:mo,onClick:()=>sPeriod(mo),className:"act95 tr",style:{flex:1,padding:"9px 0",background:period===mo?c.ac:c.sf2,color:period===mo?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${period===mo?c.ac:c.brs}`,borderRadius:10,fontSize:12,fontFamily:'var(--nf)'},children:mo===1?"1 month":mo+" months"}))})
    ]}),
    err&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:12,padding:"10px 14px",marginBottom:16,fontSize:13,color:c.co,lineHeight:1.5},children:err}),
    t("button",{disabled:loading||!gAK(),onClick:generate,className:"w100 act98 tr",style:{padding:"14px 0",background:loading||!gAK()?c.sf2:c.ac,color:loading||!gAK()?c.tm:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:15,border:"none",marginBottom:12},children:loading?"Analyzing your spending…":!gAK()?"Add API key in Settings to use AI":"Generate insights"}),
    fetchedAt&&!loading&&t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:16},children:"Generated "+new Date(fetchedAt).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})}),
    result&&o(Fragment,{children:[
      result.positive&&o("div",{style:{background:`linear-gradient(135deg,${c.mt}15 0%,${c.sfg} 70%)`,borderRadius:16,border:`1px solid ${c.mt}40`,padding:16,marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginBottom:6},children:"Doing well ✓"}),
        t("div",{style:{fontSize:14,color:c.tx,lineHeight:1.5},children:result.positive})
      ]}),
      (result.observations||[]).length>0&&o("div",{style:{marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Observations"}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:(result.observations||[]).map((obs,i)=>o("div",{key:i,style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"12px 14px",fontSize:13,color:c.tx,lineHeight:1.5},children:[t("span",{style:{color:c.ac,fontWeight:600,marginRight:8},children:String(i+1)+"."}),obs]}))})
      ]}),
      (result.savings||[]).length>0&&o("div",{style:{marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Savings opportunities"}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:6},children:(result.savings||[]).map((sv,i)=>o("div",{key:i,style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.gd}30`,padding:"12px 14px",fontSize:13,color:c.tx,lineHeight:1.5},children:[t("span",{style:{color:c.gd,marginRight:8},children:"💰"}),sv]}))})
      ]}),
      result.forecast&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:"14px 16px",marginBottom:16},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Forecast"}),
        t("div",{style:{fontSize:13,color:c.tx,lineHeight:1.5},children:result.forecast})
      ]}),
      t("button",{onClick:generate,disabled:loading,className:"w100 act98 tr",style:{padding:"12px 0",background:c.sf2,color:c.td,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:13},children:"Refresh"})
    ]}),
    t(AiChatBox,{getContext:spendCtx,label:"Ask about your spending",intro:"Ask the AI anything about your spending — e.g. \"Where can I cut back?\", \"Why did food go up?\", or \"How much do subscriptions cost me?\"",suggestions:["Where can I cut back?","Biggest category?","How to save more?"]})
  ]})
}

// === FULL FINANCIAL CONTEXT (for the global money assistant) ===
function buildFullFinanceCtx(d){
  const cu=d.currency||"₹";const now=new Date();const msd=d.monthStartDay||1;const mst=ps(now,msd);
  const exps=(d.expenses||[]).filter(e=>!e.archived);
  const N=n=>Math.round(n||0).toLocaleString("en-IN");
  const L=[];
  const accts=(d.accounts||[]);
  if(accts.length){const tot=accts.reduce((s,a)=>s+ab(a,exps,d.openingBalances),0);L.push("Bank/cash accounts: "+accts.map(a=>`${a.name} ${cu}${N(ab(a,exps,d.openingBalances))}`).join(", ")+` — total ${cu}${N(tot)}`)}
  const crs=(d.cards||[]).filter(x=>x.type==="credit");
  if(crs.length){L.push("Credit cards: "+crs.map(x=>{const y=cc(x,exps);return `${x.name} outstanding ${cu}${N(y.outstanding)}${y.outstanding>0?`, due ${new Date(y.dueDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`:""}, spent this cycle ${cu}${N(y.currentSpend)}`}).join("; "))}
  const mSp=exps.filter(e=>e.type==="expense"&&e.date>=mst).reduce((s,e)=>s+netAmt(e),0);
  const mInc=exps.filter(e=>e.type==="income"&&e.date>=mst).reduce((s,e)=>_ad(s,e.amount),0);
  const byCat={};for(const e of exps){if(e.type!=="expense"||e.date<mst)continue;const l2=(co(e.category)||{}).label||e.category;byCat[l2]=(byCat[l2]||0)+netAmt(e)}
  const topC=Object.entries(byCat).sort((a,b)=>b[1]-a[1]).slice(0,6).map(([k,v])=>`${k} ${cu}${N(v)}`).join(", ");
  L.push(`This month (from ${new Date(mst).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}): spent ${cu}${N(mSp)}, income ${cu}${N(mInc)}${topC?". Top categories: "+topC:""}`);
  const lmStart=ps(new Date(mst-2*864e5),msd);
  const lmSp=exps.filter(e=>e.type==="expense"&&e.date>=lmStart&&e.date<mst).reduce((s,e)=>s+netAmt(e),0);
  L.push(`Last month: spent ${cu}${N(lmSp)}`);
  if(d.budget)L.push(`Monthly budget ${cu}${N(d.budget)} (${d.budgetPeriod||"monthly"}), spent so far ${cu}${N(mSp)}, left ${cu}${N(d.budget-mSp)}`);
  const cb=d.categoryBudgets||{};const cbs=Object.entries(cb).filter(([,v])=>v&&v.limit>0).map(([id,v])=>`${(co(id)||{}).label||id} ${cu}${N((()=>{const l2=(co(id)||{}).label||id;return byCat[l2]||0})())}/${cu}${N(v.limit)}`);
  if(cbs.length)L.push("Category budgets (spent/limit): "+cbs.join(", "));
  const bd=bdue(d.bills||[],exps,30);
  if(bd.length)L.push("Bills due in 30 days: "+bd.map(b=>`${b.name||b.payee||"bill"} ${cu}${N(b.amount)} in ${b.daysLeft}d`).join(", "));
  const rec=(d.recurring||[]).filter(r=>!r.stopped);
  if(rec.length){const tr=rec.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);L.push(`Recurring commitments ≈ ${cu}${N(tr)}/month: `+rec.slice(0,10).map(r=>`${r.name||r.merchant||"item"} ${cu}${N(r.amount)} ${r.frequency}`).join(", "))}
  const gl=(d.goals||[]);
  if(gl.length)L.push("Savings goals: "+gl.map(g=>`${g.name} ${cu}${N(g.currentBalance||0)}/${cu}${N(g.target||0)}`).join(", "));
  const bl=(d.budgetLoans||[]).filter(l2=>l2.status!=="paid");
  if(bl.length)L.push("Budget loans to repay: "+bl.map(l2=>{const paid=(l2.payments||[]).reduce((s,p)=>_ad(s,p.amount),0);return `${l2.name||"loan"} remaining ${cu}${N(Math.max(0,(l2.principal||0)-paid))}`}).join(", "));
  const led=(d.ledger||[]);
  if(led.length){const ppl=led.map(p=>{let oy=0,yo=0;for(const en of(p.entries||[])){if(en.kind==="gave")oy+=en.amount;else if(en.kind==="received")oy-=en.amount;else if(en.kind==="borrow")yo+=en.amount;else if(en.kind==="repaid")yo-=en.amount}return{n:p.name,net:oy-yo}}).filter(x=>Math.abs(x.net)>0.5);
    if(ppl.length){const owedYou=ppl.filter(x=>x.net>0),youOwe=ppl.filter(x=>x.net<0);L.push("Lending diary: "+[...owedYou.map(x=>`${x.n} owes you ${cu}${N(x.net)}`),...youOwe.map(x=>`you owe ${x.n} ${cu}${N(-x.net)}`)].join(", "))}}
  const inv=(d.investments||[]);
  if(inv.length){const ti=inv.reduce((s,x)=>s+(Number(x.invested)||0),0),tc=inv.reduce((s,x)=>s+invCurrent(x),0);L.push(`Investments: invested ${cu}${N(ti)}, current value ${cu}${N(tc)} across ${inv.length} holdings (`+inv.slice(0,8).map(x=>`${x.name} ${cu}${N(invCurrent(x))}`).join(", ")+")")}
  const ue=(d.upcomingExpenses||[]).filter(e=>e.date>=Date.now()&&e.date<=Date.now()+60*864e5);
  if(ue.length)L.push("Planned upcoming expenses (60d): "+ue.map(e=>`${e.name||e.note||"item"} ${cu}${N(e.amount)} on ${new Date(e.date).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`).join(", "));
  if(d.las)L.push("A Loan Against Securities (LAS) facility is set up in the app.");
  return `You are the user's personal finance assistant inside their expense tracker app. Today is ${now.toLocaleDateString("en-IN",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}. Currency: ${cu} (Indian context).\nAnswer questions using ONLY the data below — quote real numbers, do the arithmetic, and be direct (e.g. for "can I afford X", compare against balances, upcoming bills and budget, then give a clear yes/no with reasoning). If something isn't in the data, say so briefly. Keep answers short and practical.\n\nFINANCIAL SNAPSHOT:\n- ${L.join("\n- ")}`;
}

// === GLOBAL MONEY ASSISTANT ===
function MoneyChat({data,onClose}){
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Ask Your Money"}),onBack:onClose}),
    c.aurora?t(AiHero,{title:"Ask your money anything",sub:"This assistant sees your whole picture — accounts, cards, bills, budgets, goals, loans, lending diary and investments — and answers with your real numbers."}):t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"This assistant sees your whole picture — accounts, cards, bills, budgets, goals, loans, lending diary and investments — and answers with your real numbers."}),
    t(AiChatBox,{getContext:()=>buildFullFinanceCtx(data),maxTok:1500,label:"Ask anything",intro:"Try: \"Can I afford a ₹80,000 trip next month?\", \"When's my next big bill and will my balance cover it?\", \"Who owes me money?\", \"Food spend vs last month?\"",suggestions:["Can I afford a ₹80,000 trip?","When's my next big bill?","Who owes me money?","Food vs last month?"]}),
    !gAK()&&t("button",{onClick:()=>openInClaude(buildFullFinanceCtx(data)+"\n\nBe my finance assistant for this conversation."),className:"w100 act98 tr",style:{marginTop:14,padding:"12px 0",background:c.sf3,color:c.tx,borderRadius:12,fontWeight:600,fontSize:13,border:`1px solid ${c.brs}`},children:"💬 No API key? Ask in Claude instead"})
  ]})
}

// === SUBSCRIPTION & RECURRING CHARGE AUDITOR ===
function detectRecurringCharges(exps){
  const list=exps.filter(e=>e.type==="expense"&&!e.archived&&(e.merchant||e.payee));
  const g={};
  for(const e of list){const k=(e.merchant||e.payee).trim().toLowerCase().replace(/\s+/g," ");if(!g[k])g[k]=[];g[k].push(e)}
  const med=a2=>{const s2=[...a2].sort((x,y)=>x-y);return s2[Math.floor(s2.length/2)]};
  const out=[];const now=Date.now();
  for(const k of Object.keys(g)){
    const arr=g[k].sort((a,b)=>a.date-b.date);
    if(arr.length<2)continue;
    const iv=[];for(let i=1;i<arr.length;i++)iv.push((arr[i].date-arr[i-1].date)/864e5);
    const mIv=med(iv);
    let cad=null,per=0;
    if(mIv>=5.5&&mIv<=8.5&&arr.length>=4){cad="weekly";per=7}
    else if(mIv>=26&&mIv<=35){cad="monthly";per=30.4}
    else if(mIv>=80&&mIv<=100){cad="quarterly";per=91}
    else if(mIv>=330&&mIv<=400){cad="yearly";per=365}
    if(!cad)continue;
    const okI=iv.filter(v=>Math.abs(v-mIv)<=Math.max(4,mIv*0.25)).length;
    if(okI/iv.length<0.5)continue;
    const amts=arr.map(e=>e.amount);const lastA=amts[amts.length-1];const prevA=amts.length>=2?amts[amts.length-2]:lastA;const mAmt=med(amts);
    const okA=amts.filter(a3=>Math.abs(a3-mAmt)<=Math.max(20,mAmt*0.35)).length;
    if(okA/amts.length<0.5)continue;
    const last=arr[arr.length-1];
    const active=(now-last.date)/864e5<=per*1.7;
    const monthly=cad==="weekly"?lastA*4.345:cad==="monthly"?lastA:cad==="quarterly"?lastA/3:lastA/12;
    const hike=prevA>0&&lastA>prevA*1.05;
    out.push({key:k,name:last.merchant||last.payee,category:last.category,cad,count:arr.length,lastAmount:lastA,prevAmount:prevA,monthly,annual:monthly*12,lastDate:last.date,nextDate:last.date+per*864e5,active,hike,hikePct:hike?Math.round((lastA/prevA-1)*100):0,items:arr});
  }
  return out.sort((a,b)=>b.monthly-a.monthly);
}
function SubAudit({data,onClose,onFlt}){
  const{expenses,currency}=data;const recurring=(data.recurring||[]).filter(r=>!r.stopped);
  const detected=useMemo(()=>detectRecurringCharges(expenses),[expenses]);
  const active=detected.filter(x=>x.active),lapsed=detected.filter(x=>!x.active);
  const[showLapsed,sShowLapsed]=useState(false);
  const trackedMo=recurring.reduce((s,r)=>s+r.amount*(MX[r.frequency]||1),0);
  const detMo=active.reduce((s,x)=>s+x.monthly,0);
  const[verdicts,sVerdicts]=useState(null);const[vBusy,sVBusy]=useState(false);const[vErr,sVErr]=useState(null);
  const auditPayload=()=>({currency,detected:active.map(x=>({name:x.name,cadence:x.cad,charges:x.count,lastAmount:x.lastAmount,monthlyCost:Math.round(x.monthly),annualCost:Math.round(x.annual),priceHikePct:x.hikePct||0,category:(co(x.category)||{}).label||x.category})),tracked:recurring.map(r=>({name:r.name||r.merchant,amount:r.amount,frequency:r.frequency}))});
  const review=async()=>{
    sVBusy(true);sVErr(null);
    try{
      const sys='You audit recurring charges. For each item judge if it looks essential (rent, utilities, insurance, EMI, school), or a discretionary subscription worth reviewing/cancelling (duplicate streaming, unused gym, price-hiked plan). Reply JSON only: {"verdicts":[{"name":"...","verdict":"keep|review|cancel","reason":"short, specific, mention money saved per year if cancel"}]}';
      const r=await cAPI({max_tokens:1600,system:sys,messages:[{role:"user",content:"My recurring charges (INR context): "+JSON.stringify(sanitizeObj(auditPayload()))}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);if(!parsed||!Array.isArray(parsed.verdicts))throw new Error("Could not parse AI response — try again");
      const m={};for(const v of parsed.verdicts)m[(v.name||"").trim().toLowerCase()]=v;sVerdicts(m);
    }catch(e2){sVErr("Failed: "+e2.message)}
    sVBusy(false);
  };
  const vOf=x=>verdicts?(verdicts[(x.name||"").trim().toLowerCase()]||null):null;
  const vCol={keep:c.mt,review:c.gd,cancel:c.co};
  const row=(x,i,arr2)=>{const cat=co(x.category);const v=vOf(x);return o("button",{key:x.key,onClick:()=>onFlt&&onFlt({title:x.name,items:[...x.items].sort((a,b)=>b.date-a.date)}),className:"w100 trc tl",style:{padding:"13px 16px",display:"flex",gap:12,alignItems:"flex-start",background:"transparent",color:"inherit",borderBottom:i===arr2.length-1?"none":`1px solid ${c.brs}`},children:[
    t("div",{style:{width:38,height:38,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:cat.emoji}),
    o("div",{className:"f1 minw0",children:[
      o("div",{className:"f ia",style:{gap:6,flexWrap:"wrap"},children:[
        t("div",{className:"tru",style:{fontSize:14.5,fontWeight:500},children:x.name}),
        x.hike&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,background:c.co+"22",borderRadius:5,padding:"1px 5px",flexShrink:0},children:`▲ ${x.hikePct}% hike`}),
        v&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:vCol[v.verdict]||c.td,background:(vCol[v.verdict]||c.td)+"22",borderRadius:5,padding:"1px 5px",flexShrink:0},children:v.verdict}),
      ]}),
      o("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[x.cad," · ",x.count,"×",x.active?` · next ~${new Date(x.nextDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`:` · last ${new Date(x.lastDate).toLocaleDateString("en-IN",{day:"numeric",month:"short"})}`]}),
      v&&v.reason&&t("div",{style:{fontSize:12,color:c.td,marginTop:4,lineHeight:1.45},children:v.reason}),
    ]}),
    o("div",{className:"trg",style:{flexShrink:0},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:500},children:fm(x.lastAmount,currency)}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:`≈${fm(Math.round(x.monthly),currency)}/mo`}),
    ]})
  ]})};
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Subscription Auditor"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"Recurring charges detected from your actual history — forgotten subscriptions, price hikes, and what they cost you per year."}),
    o("div",{className:"g g2",style:{gap:10,marginBottom:16},children:[
      o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:14},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Detected / month"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,marginTop:4},children:fm(Math.round(detMo),currency)})]}),
      o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:14},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Per year"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,marginTop:4,color:c.gd},children:fm(Math.round(detMo*12),currency)})]}),
    ]}),
    trackedMo>0&&t("div",{style:{fontSize:12,color:c.tm,marginBottom:14},children:`Plus ${fm(Math.round(trackedMo),currency)}/month in your explicitly tracked Recurring list.`}),
    vErr&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:12,padding:"10px 14px",marginBottom:12,fontSize:13,color:c.co},children:vErr}),
    active.length>0&&(gAK()?t("button",{disabled:vBusy,onClick:review,className:"w100 act98 tr",style:{padding:"13px 0",background:vBusy?c.sf2:c.ac,color:vBusy?c.tm:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:14,border:"none",marginBottom:16},children:vBusy?"Reviewing your charges…":(verdicts?"↻ Re-run AI review":"✨ AI review: what can I cancel?")}):t("button",{onClick:()=>openInClaude("Audit my recurring charges and tell me what to cancel, keep, or renegotiate, with yearly savings. Data: "+JSON.stringify(auditPayload())),className:"w100 act98 tr",style:{padding:"13px 0",background:c.sf3,color:c.tx,borderRadius:12,fontWeight:600,fontSize:13,border:`1px solid ${c.brs}`,marginBottom:16},children:"💬 Review in Claude (no API key needed)"})),
    active.length===0?o("div",{style:{textAlign:"center",padding:"40px 0",color:c.tm,fontSize:13,lineHeight:1.6},children:["No recurring charges detected yet.",t("br",{}),"They appear once the same merchant is charged 2-3 times at a regular interval."]}):o(Fragment,{children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:`Active · ${active.length}`}),
      t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:active.map((x,i)=>row(x,i,active))}),
    ]}),
    lapsed.length>0&&o(Fragment,{children:[
      t("button",{onClick:()=>sShowLapsed(v=>!v),style:{background:"transparent",border:"none",color:c.tm,fontFamily:'var(--nf)',fontSize:12,margin:"18px 0 8px",padding:0},children:`Possibly stopped · ${lapsed.length} ${showLapsed?"▼":"▶"}`}),
      showLapsed&&t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden",opacity:.75},children:lapsed.map((x,i)=>row(x,i,lapsed))}),
    ]}),
  ]})
}

// === DOCUMENT SCAN (payslip → income · holdings statement → investments) ===
function DocScan({data,onClose,onAddEntry,onAddInvestment,onPayslips}){
  const[mode,sMode]=useState("payslip");
  const[busy,sBusy]=useState(false);const[err,sErr]=useState(null);
  const[slip,sSlip]=useState(null);const[holds,sHolds]=useState(null);const[sel,sSel]=useState({});const[done,sDone]=useState(null);
  const fileRef=useRef(null);
  const[off,sOff]=useState(null);
  // Salary slips are read on the phone. AI is asked only if the user taps for it.
  const scan=async(f,byAI)=>{
    if(!f)return;
    if(mode==="payslip"&&!byAI){
      sBusy(true);sErr(null);sSlip(null);sHolds(null);sDone(null);sOff(null);
      try{const{slip:s}=await psReadFile(f),T=psTotals(s),net=(s.tot&&s.tot.net)||T.net;if(!(net>0))throw 0;
        sSlip({employer:s.org||"",period:s.ym||"",payDate:null,gross:(s.tot&&s.tot.pay)||T.pay,totalDeductions:(s.tot&&s.tot.ded)||T.ded,net});sOff({ok:true})}
      catch(e){sOff({f})}
      sBusy(false);return}
    if(!byAI){
      sBusy(true);sErr(null);sSlip(null);sHolds(null);sDone(null);sOff(null);let h=[];
      try{h=prHoldings((await prLines(f)).lines).map((x,i)=>({name:x.name,type:/fund|\bmf\b|growth|direct/i.test(x.name)?"mf":"stock",invested:x.invested,current:x.value,_id:i}))}catch(e){}
      if(h.length){sHolds(h);sSel(Object.fromEntries(h.map(x=>[x._id,true])))}
      sOff(h.length?{f,n:h.length}:{f});sBusy(false);return}
    sOff(null);
    if(!gAK()){sErr("Add an AI API key in Settings first.");return}
    const pv=AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic;
    if(!pv.vision){sErr(`${pv.name} doesn't support photo scanning — switch provider in Settings.`);return}
    sBusy(true);sErr(null);sSlip(null);sHolds(null);sDone(null);
    try{
      const dataUrl=await resizeImg(f,1600,0.8);
      const b64=dataUrl.split(",")[1];const mt=dataUrl.slice(5,dataUrl.indexOf(";"));
      const sys=mode==="payslip"
        ?'Extract from this salary slip. JSON only: {"employer":"...","period":"YYYY-MM","payDate":"YYYY-MM-DD or null","gross":0,"totalDeductions":0,"net":0}. net = actual take-home credited. If unreadable: {"error":"reason"}'
        :'Extract every holding from this investment/portfolio/holdings statement (mutual funds, stocks, FD, NPS, gold). JSON only: {"items":[{"name":"...","type":"mf|stock|fd|nps|gold|other","invested":0,"current":0}]}. invested = amount put in (use current if not shown). If unreadable: {"items":[],"error":"reason"}';
      const r=await cAPI({max_tokens:1500,system:sys,messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:mt,data:b64}},{type:"text",text:mode==="payslip"?"Extract the salary details.":"Extract all holdings."}]}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);
      if(!parsed)throw new Error("Could not read the document — try a clearer photo");
      if(mode==="payslip"){
        if(parsed.error||!parsed.net)throw new Error(parsed.error||"Couldn't find the net pay on this slip");
        sSlip(parsed);
      }else{
        const items=(parsed.items||[]).map((x,i)=>({...x,invested:Number(x.invested)||Number(x.current)||0,current:Number(x.current)||Number(x.invested)||0,_id:i})).filter(x=>x.current>0||x.invested>0);
        if(!items.length)throw new Error(parsed.error||"No holdings found — try a clearer photo");
        sHolds(items);const s2={};items.forEach((_,i)=>{s2[i]=true});sSel(s2);
      }
    }catch(e2){sErr(e2.message)}
    sBusy(false);
  };
  const addSlip=()=>{
    if(!slip)return;
    let ts=Date.now();if(slip.payDate){const p=new Date(slip.payDate).getTime();if(!isNaN(p))ts=p}
    onAddEntry({type:"income",amount:Number(slip.net)||0,currency:data.currency,accountId:null,category:"salary",subcategory:"Monthly",merchant:slip.employer||"Salary",note:`Salary${slip.period?" "+slip.period:""}${slip.gross?` · gross ${fm(slip.gross,data.currency)}, deductions ${fm(slip.totalDeductions||0,data.currency)}`:""}`,date:ts,source:"payslip-scan"});
    sDone(`Logged ${fm(slip.net,data.currency)} salary income${slip.employer?" from "+slip.employer:""}.`);sSlip(null);
  };
  const addHolds=()=>{
    if(!holds)return;
    const chosen=holds.filter(x=>sel[x._id]);
    for(const h of chosen)onAddInvestment({name:h.name,type:["mf","stock","fd","nps","gold"].includes(h.type)?h.type:"other",invested:h.invested,current:h.current});
    sDone(`Added ${chosen.length} holding${chosen.length===1?"":"s"} to My Investments.`);sHolds(null);
  };
  const inBtn={padding:"9px 0",borderRadius:10,fontSize:12,fontFamily:'var(--nf)',border:"none",flex:1};
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Scan a Document"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:16,lineHeight:1.5},children:"Photograph a salary slip to log income, or a holdings statement to fill My Investments — both are read on your phone."}),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:16},children:[["payslip","📄 Salary slip"],["holdings","📊 Holdings stmt"]].map(([id,l2])=>t("button",{key:id,onClick:()=>{sMode(id);sErr(null);sSlip(null);sHolds(null);sDone(null);sOff(null)},className:"f1 tr",style:{padding:"9px 0",background:mode===id?(c.aurora?c.ac+"24":c.ac):"transparent",color:mode===id?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:12.5,fontWeight:mode===id?700:400,border:"none"},children:l2}))}),
    mode==="payslip"&&onPayslips&&o("button",{onClick:onPayslips,className:"w100 f ia jb act98 tr",style:{gap:10,padding:"13px 14px",marginBottom:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,color:"inherit",textAlign:"left"},children:[
      o("div",{children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Read it offline in Payslips"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Every field, no AI key needed, keeps the image"})]}),t("span",{style:{color:c.ac,fontSize:17},children:"›"})]}),
    t("input",{ref:fileRef,type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{scan(e.target.files&&e.target.files[0]);e.target.value=""}}),
    t("button",{disabled:busy,onClick:()=>fileRef.current&&fileRef.current.click(),className:"w100 act98 tr",style:{padding:"15px 0",background:busy?c.sf2:c.ac,color:busy?c.tm:(c.onAc||"#0a0a0a"),borderRadius:14,fontWeight:600,fontSize:15,border:"none"},children:busy?"Reading the document…":(mode==="payslip"?"📸 Snap / upload salary slip":"📸 Snap / upload holdings statement")}),
    off&&!done&&t("div",{style:{marginTop:12},children:t(PrNote,off.ok?{}:{whole:true,msg:off.n?`${off.n} holding${off.n===1?"":"s"} read on your phone. Missing some?`:"Your phone could not read this",busy,onAI:()=>scan(off.f,true)})}),
    err&&t("div",{style:{background:c.co+"20",border:`1px solid ${c.co}40`,borderRadius:12,padding:"10px 14px",marginTop:12,fontSize:13,color:c.co,lineHeight:1.5},children:err}),
    done&&t("div",{style:{background:c.mt+"15",border:`1px solid ${c.mt}40`,borderRadius:12,padding:"12px 14px",marginTop:12,fontSize:13.5,color:c.tx},children:"✓ "+done}),
    slip&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:16,marginTop:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Payslip found"}),
      o("div",{style:{display:"flex",flexDirection:"column",gap:6,fontSize:13.5},children:[
        o("div",{className:"f jb",children:[t("span",{style:{color:c.td},children:"Employer"}),t("span",{children:slip.employer||"—"})]}),
        o("div",{className:"f jb",children:[t("span",{style:{color:c.td},children:"Period"}),t("span",{children:slip.period||"—"})]}),
        slip.gross?o("div",{className:"f jb",children:[t("span",{style:{color:c.td},children:"Gross"}),t("span",{children:fm(slip.gross,data.currency)})]}):null,
        slip.totalDeductions?o("div",{className:"f jb",children:[t("span",{style:{color:c.td},children:"Deductions"}),t("span",{style:{color:c.co},children:"−"+fm(slip.totalDeductions,data.currency)})]}):null,
        o("div",{className:"f jb",style:{fontWeight:700,fontSize:15},children:[t("span",{children:"Net pay"}),t("span",{style:{color:c.mt},children:fm(slip.net,data.currency)})]}),
      ]}),
      t("button",{onClick:addSlip,className:"w100 act98 tr",style:{marginTop:14,padding:"13px 0",background:c.mt,color:"#0a0a0a",borderRadius:12,fontWeight:700,fontSize:14,border:"none"},children:"Log as income"}),
    ]}),
    holds&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:16,marginTop:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:`Holdings found · ${holds.length}`}),
      t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:holds.map(h=>o("button",{key:h._id,onClick:()=>sSel(s2=>({...s2,[h._id]:!s2[h._id]})),className:"w100 f ia tl",style:{gap:10,background:"transparent",border:"none",color:"inherit",padding:0},children:[
        t("div",{style:{width:20,height:20,borderRadius:6,flexShrink:0,border:`2px solid ${sel[h._id]?c.ac:c.brs}`,background:sel[h._id]?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",fontSize:12,color:(c.onAc||"#0a0a0a"),fontWeight:700},children:sel[h._id]?"✓":""}),
        o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13.5},children:h.name}),t("div",{style:{fontSize:12,color:c.tm},children:invType(h.type).label})]}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:13,flexShrink:0},children:fm(h.current,data.currency)}),
      ]}))}),
      t("button",{onClick:addHolds,disabled:!holds.some(h=>sel[h._id]),className:"w100 act98 tr",style:{marginTop:14,padding:"13px 0",background:holds.some(h=>sel[h._id])?c.mt:c.sf2,color:holds.some(h=>sel[h._id])?"#0a0a0a":c.tm,borderRadius:12,fontWeight:700,fontSize:14,border:"none"},children:"Add to My Investments"}),
    ]}),
  ]})
}

