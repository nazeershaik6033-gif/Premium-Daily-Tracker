// === MONTHLY REPORT ===
function MReport({data,onClose}){const[mo,sMo]=useState(new Date().getMonth()),[yr,sYr]=useState(new Date().getFullYear());const{expenses,currency,monthStartDay=1}=data;const s=mss(yr,mo,monthStartDay),e=mse(yr,mo,monthStartDay);const monExp=expenses.filter(x=>x.date>=s&&x.date<e&&x.type==="expense"),monInc=expenses.filter(x=>x.date>=s&&x.date<e&&x.type==="income");const tExp=monExp.reduce((s,x)=>_ad(s,x.amount),0),tInc=monInc.reduce((s,x)=>_ad(s,x.amount),0),net=tInc-tExp;const cats={};for(const e2 of monExp){if(!cats[e2.category])cats[e2.category]={total:0,count:0};cats[e2.category].total+=e2.amount;cats[e2.category].count++}const catList=Object.entries(cats).map(([id,v])=>({id,...v,...co(id)})).sort((a,b)=>b.total-a.total);const top5=[...monExp].sort((a,b)=>b.amount-a.amount).slice(0,5);const monName=new Date(yr,mo).toLocaleDateString("en-US",{month:"long",year:"numeric"});
const doPrint=()=>{window.print()};const doShare=async()=>{const text=`${monName} — Spending Report\n\nIncome: ${fm(tInc,currency)}\nExpenses: ${fm(tExp,currency)}\nNet: ${fm(net,currency)}\n\nTop categories:\n${catList.slice(0,5).map(c2=>`${c2.emoji} ${c2.label}: ${fm(c2.total,currency)}`).join("\n")}`;try{if(navigator.share)await navigator.share({title:`${monName} Report`,text});else{await navigator.clipboard.writeText(text);alert("Copied to clipboard")}}catch{}};
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"prpg",children:[
  o("div",{className:"noprint",children:[t(SH,{title:t("em",{children:"Monthly Report"}),onBack:onClose}),o("div",{className:"f",style:{gap:8,marginBottom:16},children:[t(IB,{onClick:()=>{if(mo===0){sMo(11);sYr(yr-1)}else sMo(mo-1)},children:t(CL,{size:18,color:c.tx})}),t("div",{style:{flex:1,textAlign:"center",padding:"8px 0",background:c.sfg,borderRadius:11,border:`1px solid ${c.brs}`,fontSize:14,fontWeight:500},children:monName}),t(IB,{onClick:()=>{if(mo===11){sMo(0);sYr(yr+1)}else sMo(mo+1)},children:t(CR,{size:18,color:c.tx})})]}),o("div",{className:"g g2",style:{gap:8,marginBottom:24},children:[o("button",{onClick:doShare,className:"f ia jc act98 tr",style:{gap:6,padding:"12px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:[t(Share2,{size:14})," Share text"]}),o("button",{onClick:doPrint,className:"f ia jc act98 tr",style:{gap:6,padding:"12px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:13,border:"none"},children:[t(Printer,{size:14})," Print / PDF"]})]})]}),
  o("div",{style:{padding:"24px 20px",background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`},className:"prcd",children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:2,textAlign:"center",marginBottom:6},className:"prdm",children:"EXPENSE TRACKER PRO — MONTHLY REPORT"}),
    t("div",{style:{height:1,background:c.br,marginBottom:14}}),
    t("div",{style:{fontFamily:c.hf,fontSize:34,textAlign:"center",lineHeight:1},className:"prtx",children:monName}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,textAlign:"center",marginTop:6},className:"prdm",children:"FINANCIAL SUMMARY"}),
    t("div",{style:{height:1,background:c.br,marginTop:14,marginBottom:18}}),
    o("div",{className:"g g3",style:{gap:12,marginBottom:18},children:[
      o("div",{className:"tc",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},className:"prdm",children:"INCOME"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:24,fontWeight:400,color:c.mt,marginTop:4,lineHeight:1},className:"prtx",children:fm(tInc,currency)})]}),
      o("div",{className:"tc",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},className:"prdm",children:"EXPENSES"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:24,fontWeight:400,color:c.co,marginTop:4,lineHeight:1},className:"prtx",children:fm(tExp,currency)})]}),
      o("div",{className:"tc",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},className:"prdm",children:"NET"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:24,fontWeight:400,color:net>=0?c.gd:c.co,marginTop:4,lineHeight:1},className:"prtx",children:(net>=0?"+":"")+fm(net,currency)})]}),
    ]}),
    t("div",{style:{height:1,background:c.br,marginBottom:18}}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},className:"prdm",children:"BY CATEGORY"}),
    catList.length===0?t("div",{style:{textAlign:"center",color:c.tm,fontSize:13,padding:"16px 0"},children:"No expenses this month"}):t("div",{children:catList.map((c2,i)=>{const pct=tExp>0?(c2.total/tExp)*100:0;return o("div",{key:c2.id,className:"f ia",style:{gap:10,padding:"6px 0",fontSize:13},children:[t("span",{style:{fontSize:16,width:24},children:c2.emoji}),o("div",{className:"f1 minw0",children:[o("div",{className:"f jb",children:[t("span",{className:"prtx tru",children:c2.label}),o("span",{style:{fontFamily:'var(--nf)'},className:"prdm",children:[fm(c2.total,currency)," · ",pct.toFixed(0),"%"]})]}),t("div",{style:{marginTop:3,height:2,background:c.sf2,borderRadius:999},children:t("div",{style:{width:pct+"%",height:"100%",background:c2.color,borderRadius:999}})})]})]})})}),
    top5.length>0&&o(Fragment,{children:[t("div",{style:{height:1,background:c.br,marginTop:18,marginBottom:18}}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},className:"prdm",children:"TOP 5 LARGEST EXPENSES"}),t("div",{children:top5.map((e2,i)=>{const cat=co(e2.category);return o("div",{key:e2.id,className:"f ia",style:{gap:10,padding:"6px 0",fontSize:13},children:[t("div",{style:{width:22,height:22,borderRadius:7,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:10,color:c.tm,fontFamily:'var(--nf)',flexShrink:0},children:i+1}),t("span",{style:{fontSize:14},children:cat.emoji}),o("div",{className:"f1 minw0",children:[t("div",{className:"prtx tru",children:e2.merchant||e2.payee||cat.label}),o("div",{style:{fontSize:11,marginTop:1},className:"prdm",children:[new Date(e2.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})," · ",cat.label]})]}),t("div",{style:{fontFamily:'var(--nf)',fontWeight:500,flexShrink:0},className:"prtx",children:fm(e2.amount,currency)})]})})})]}),
    t("div",{style:{height:1,background:c.br,marginTop:20,marginBottom:12}}),
    o("div",{className:"f ia jb",style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},className:"prdm",children:[t("span",{children:`GENERATED ${new Date().toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"}).toUpperCase()}`}),t("span",{children:`${monExp.length+monInc.length} TRANSACTIONS`})]}),
  ]}),
]})}

// === CATEGORY BUDGETS ===
// === CATEGORY BUDGETS ===
function CatBud({data,persist,onClose}){
  const{categoryBudgets={},currency,expenses,monthStartDay=1}=data;
  const[draft,sDraft]=useState({...categoryBudgets});
  const monStart=ps(new Date(),monthStartDay);
  const sps={};
  const per=currentPeriod(data);
  for(const e of expenses){if(e.type!=="expense"||e.date<per.st||e.date>=per.en)continue;sps[e.category]=(sps[e.category]||0)+netAmt(e)}
  const setLim=(catId,val)=>{const n={...draft};if(!val||parseFloat(val)<=0)delete n[catId];else n[catId]={limit:parseFloat(val)};sDraft(n)};
  const save=()=>{persist({categoryBudgets:draft});onClose()};
  const[gen,sGen]=useState(null);const[genBusy,sGenBusy]=useState(false);const[genErr,sGenErr]=useState(null);
  const histAvg=()=>{
    const d2=new Date();const m={};let months=0;
    for(let i=1;i<=3;i++){
      const s=mss(d2.getFullYear(),d2.getMonth()-i,monthStartDay),e2=mss(d2.getFullYear(),d2.getMonth()-i+1,monthStartDay);
      let any=false;
      for(const e of expenses){if(e.type!=="expense"||e.date<s||e.date>=e2)continue;m[e.category]=(m[e.category]||0)+netAmt(e);any=true}
      if(any)months++;
    }
    const n2=Math.max(1,months);
    const inc=expenses.filter(e=>e.type==="income"&&e.date>=mss(d2.getFullYear(),d2.getMonth()-3,monthStartDay)&&e.date<monStart).reduce((s,e)=>_ad(s,e.amount),0)/n2;
    return{avg:Object.fromEntries(Object.entries(m).map(([k,v])=>[k,v/n2])),months,incomeAvg:inc};
  };
  const localProposal=(h)=>{
    const cats={};let tot=0;
    for(const cat of CE){const a=h.avg[cat.id]||0;if(a<100)continue;const v=Math.max(50,Math.round(a*0.95/50)*50);cats[cat.id]=v;tot+=v}
    return{monthlyBudget:Math.round(tot*1.05/100)*100,categories:cats,note:h.months?`Based on your last ${h.months} month${h.months>1?"s":""} of spending, trimmed ~5%.`:"Not enough history yet — log a month of expenses first."};
  };
  const generate=async()=>{
    sGenBusy(true);sGenErr(null);
    const h=histAvg();
    if(!Object.keys(h.avg).length){sGenErr("No spending history yet — log some expenses first.");sGenBusy(false);return}
    if(!gAK()){sGen(localProposal(h));sGenBusy(false);return}
    try{
      const payload={currency,avgMonthlyIncome:Math.round(h.incomeAvg),monthsOfHistory:h.months,categories:CE.filter(cat=>h.avg[cat.id]>0).map(cat=>({id:cat.id,label:cat.label,avgMonthlySpend:Math.round(h.avg[cat.id]),currentLimit:draft[cat.id]?.limit||0}))};
      const sys='You set realistic personal budgets. Given average monthly spend per category and income (INR context), propose a slightly-trimmed but achievable monthly limit per category (never below 60% of average, round to 50s) and an overall monthly budget. Reply JSON only: {"monthlyBudget":0,"categories":{"<id>":0},"note":"one sentence on the biggest trim"} using ONLY the given category ids.';
      const r=await cAPI({max_tokens:900,system:sys,messages:[{role:"user",content:JSON.stringify(sanitizeObj(payload))}]});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      const parsed=extractJSON(txt);
      if(!parsed||!parsed.categories)throw new Error("Could not parse AI response");
      const valid={};for(const[k2,v]of Object.entries(parsed.categories)){if(CE.some(cat=>cat.id===k2)&&Number(v)>0)valid[k2]=Math.round(Number(v))}
      if(!Object.keys(valid).length)throw new Error("AI returned no usable limits");
      sGen({monthlyBudget:Math.round(Number(parsed.monthlyBudget)||Object.values(valid).reduce((s,v)=>s+v,0)),categories:valid,note:parsed.note||""});
    }catch(e2){sGenErr("AI failed ("+e2.message+") — showing history-based suggestion instead.");sGen(localProposal(h))}
    sGenBusy(false);
  };
  const applyGen=()=>{
    if(!gen)return;
    const n={...draft};for(const[k2,v]of Object.entries(gen.categories))n[k2]={limit:v};
    sDraft(n);
    if(gen.monthlyBudget>0)persist({budget:gen.monthlyBudget,budgetPeriod:"monthly"});
    sGen(null);
  };
  const rows=CE.map((cat,i)=>{
    const lim=draft[cat.id]?.limit||"";
    const sp=sps[cat.id]||0;
    const pct=lim?(sp/lim)*100:0;
    const ov=lim&&sp>lim;
    const usage=lim?`${fs(sp,currency)} of ${fs(lim,currency)} · ${Math.min(999,pct).toFixed(0)}%`:"";
    return t("div",{key:cat.id,style:{padding:"14px 16px",borderBottom:i===CE.length-1?"none":`1px solid ${c.brs}`},children:o(Fragment,{children:[
      o("div",{className:"f ia",style:{gap:10},children:[
        t("div",{style:{width:36,height:36,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18},children:cat.emoji}),
        o("div",{className:"f1 minw0",children:[
          t("div",{style:{fontSize:14,fontWeight:500},children:cat.label}),
          lim?t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:ov?c.co:c.tm,marginTop:2,letterSpacing:.3},children:usage}):null,
        ]}),
        o("div",{className:"f ia",style:{gap:4},children:[
          t("span",{style:{color:c.tm,fontFamily:'var(--nf)',fontSize:13},children:currency}),
          t("input",{type:"text",inputMode:"decimal",value:lim,onChange:e=>setLim(cat.id,e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{width:84,padding:"8px 10px",background:c.sf2,border:`1px solid ${lim?c.ac:c.brs}`,borderRadius:9,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",textAlign:"right"}}),
        ]}),
      ]}),
      lim?t("div",{style:{marginTop:8,height:3,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,pct)+"%",height:"100%",background:ov?c.co:cat.color}})}):null,
    ]})});
  });
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Category budgets"}),onBack:onClose,right:t("button",{onClick:save,className:"act95 trt",style:{padding:"8px 14px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:12,fontWeight:600,border:"none"},children:"Save"})}),
    t("div",{style:{marginBottom:16,padding:"12px 14px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,color:c.td},children:"Set a soft monthly limit per category. You'll see usage bars on the Stats screen."}),
    o("div",{style:{marginBottom:16},children:[
      genErr&&t("div",{style:{background:c.co+"18",border:`1px solid ${c.co}40`,borderRadius:12,padding:"9px 12px",marginBottom:10,fontSize:12.5,color:c.co,lineHeight:1.45},children:genErr}),
      !gen&&t("button",{disabled:genBusy,onClick:generate,className:"w100 act98 tr",style:{padding:"13px 0",background:genBusy?c.sf2:c.ac,color:genBusy?c.tm:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:genBusy?"Studying your history…":(gAK()?"✨ Suggest budgets from my history (AI)":"✨ Suggest budgets from my history")}),
      gen&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.ac}50`,padding:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.ac,letterSpacing:1.5,marginBottom:8},children:"PROPOSED BUDGETS"}),
        gen.note&&t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginBottom:10},children:gen.note}),
        o("div",{className:"f jb",style:{fontSize:13.5,marginBottom:10,fontWeight:600},children:[t("span",{children:"Monthly budget"}),t("span",{style:{color:c.ac},children:fm(gen.monthlyBudget,currency)})]}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:5,marginBottom:12},children:Object.entries(gen.categories).sort((a,b)=>b[1]-a[1]).map(([id,v])=>{const cat=co(id);const cur=draft[id]?.limit;return o("div",{key:id,className:"f ia jb",style:{fontSize:12.5},children:[o("span",{className:"f ia",style:{gap:6},children:[t("span",{children:cat.emoji}),t("span",{children:cat.label})]}),o("span",{style:{fontFamily:'var(--nf)'},children:[cur?t("span",{style:{color:c.tm,textDecoration:"line-through",marginRight:6},children:fs(cur,currency)}):null,t("span",{style:{color:c.tx},children:fs(v,currency)})]})]})})}),
        o("div",{className:"f",style:{gap:8},children:[
          t("button",{onClick:applyGen,className:"f1 act98 tr",style:{padding:"11px 0",background:c.mt,color:"#0a0a0a",borderRadius:10,fontWeight:700,fontSize:13,border:"none"},children:"Apply (then Save)"}),
          t("button",{onClick:()=>sGen(null),className:"act98 tr",style:{padding:"11px 16px",background:c.sf2,color:c.td,borderRadius:10,fontSize:13,border:`1px solid ${c.brs}`},children:"Dismiss"}),
        ]}),
      ]}),
    ]}),
    t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:rows}),
  ]})
}
