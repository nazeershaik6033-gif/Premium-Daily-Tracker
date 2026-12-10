function AdvancedStats({data,persist,onClose,onTx,onFlt,initialBasis}){
  const cur=data.currency||"₹";
  const exps=data.expenses||[];
  const now=new Date();const nowTs=Date.now();
  const AS=data.advStats||{};
  const inflationPct=AS.inflationPct??8;
  const autoTags=AS.autoTags||[];
  const catPlan=AS.catPlan||{};
  const periods=AS.periods||{};
  const saveAS=(patch)=>persist({advStats:{inflationPct,autoTags,catPlan,periods,...AS,...patch}});
  // "PLAN" is the year-preparation basis: same calendar-year window as CY, but it
  // swaps the reporting cards for the income/expenses/savings planner.
  const[basis,sBasis]=useState(initialBasis||"CY");
  const curFy=now.getMonth()>=AS_FY_START?now.getFullYear():now.getFullYear()-1;
  const[fyA,sFyA]=useState(curFy);
  const[cyY,sCyY]=useState(now.getFullYear());
  const[asTab,sAsTab]=useState("overview");
  const[spendIdx,sSpendIdx]=useState(null),[incIdx,sIncIdx]=useState(null);
  const[spendQ,sSpendQ]=useState(""),[incQ,sIncQ]=useState("");
  const[spendSO,sSpendSO]=useState(false),[incSO,sIncSO]=useState(false);
  const anchor=basis==="FY"?fyA:cyY;
  const[ps,pe]=basis==="FY"?asFyBounds(fyA):asCyBounds(cyY);
  const pKey=basis+":"+anchor;
  const pdata=periods[pKey]||{manualItems:[],deductions:[]};
  const savePeriod=(patch)=>saveAS({periods:{...periods,[pKey]:{manualItems:pdata.manualItems||[],deductions:pdata.deductions||[],...patch}}});
  const label=basis==="FY"?("FY "+fyA+"–"+String(fyA+1).slice(-2)):String(cyY);
  const subLabel=basis==="FY"?("Apr "+fyA+" – Mar "+(fyA+1)):("Jan – Dec "+cyY);
  const step=(d)=>{if(basis==="FY")sFyA(y=>y+d);else sCyY(y=>y+d);};
  const isCurrent=ps<=nowTs&&nowTs<pe;const isFuture=ps>nowTs;
  const effEnd=Math.min(pe,nowTs);const monthsElapsed=Math.max(1,Math.min(12,Math.round((effEnd-ps)/AS_MONTH_MS)));
  const inPeriod=useMemo(()=>exps.filter(e=>e.date>=ps&&e.date<pe),[exps,ps,pe]);
  const spendTxns=inPeriod.filter(e=>e.type==="expense");
  const incomeTxns=inPeriod.filter(e=>e.type==="income");
  const incNoSave=incomeTxns.filter(e=>e.category!=="savings_deposit");
  const saveTxns=incomeTxns.filter(e=>e.category==="savings_deposit");
  const totalSpend=spendTxns.reduce((s,e)=>s+netAmt(e),0);
  const savingsDep=saveTxns.reduce((s,e)=>_ad(s,e.amount),0);
  const txIncome=incNoSave.reduce((s,e)=>_ad(s,e.amount),0);
  const mi=pdata.manualItems||[];
  const miSum=(k)=>mi.filter(x=>x.kind===k).reduce((s,x)=>s+(+x.value||0),0);
  const grossIncome=txIncome+miSum("income");
  const grossExpense=totalSpend+miSum("expense");
  const netSavings=grossIncome-grossExpense;
  const savingsRate=grossIncome>0?(netSavings/grossIncome)*100:0;
  const investTotal=savingsDep+miSum("savings");
  const headMap=AS.headMap||{};
  const headOfTxn=e=>asHeadOf({id:e.category,label:(co(e.category)||{}).label},headMap);
  const excludedItems=incNoSave.filter(e=>headOfTxn(e)===AS_HEAD_EXCLUDED);const excludedTotal=excludedItems.reduce((s,e)=>_ad(s,e.amount),0);
  const heads=AS_ITR_HEADS.map(h=>{const items=incNoSave.filter(e=>headOfTxn(e)===h.id);const total=items.reduce((s,e)=>_ad(s,e.amount),0);return{...h,total,count:items.length,items};});
  const headTotal=heads.reduce((s,h)=>s+h.total,0);
  const byCat={};for(const e of spendTxns)byCat[e.category]=(byCat[e.category]||0)+netAmt(e);
  const catRows=Object.entries(byCat).map(([cid,amt])=>{const annualized=Math.round(amt/monthsElapsed*12);const projBase=Math.round(annualized*(1+inflationPct/100));const plan=catPlan[cid]!=null?catPlan[cid]:projBase;return{cid,amt,annualized,projBase,plan,...co(cid)};}).sort((a,b)=>b.amt-a.amt);
  const totalPlan=catRows.reduce((s,r)=>s+r.plan,0);
  const annualizedSpend=Math.round(totalSpend/monthsElapsed*12);
  const incByCat=useMemo(()=>{const m={};for(const e of incNoSave)m[e.category]=(m[e.category]||0)+e.amount;return Object.entries(m).map(([cid,amt])=>({cid,amt,...co(cid)})).sort((a,b)=>b.amt-a.amt);},[inPeriod]);
  const nwSplit=useMemo(()=>{const need=spendTxns.filter(e=>nwOf(e)==="need");const want=spendTxns.filter(e=>nwOf(e)==="want");return{need:{total:need.reduce((s,e)=>s+netAmt(e),0),items:need},want:{total:want.reduce((s,e)=>s+netAmt(e),0),items:want}};},[inPeriod]);
  const months=useMemo(()=>{const arr=[];let s=ps;while(s<pe){const dd=new Date(s);const e=new Date(dd.getFullYear(),dd.getMonth()+1,1).getTime();const mItems=inPeriod.filter(x=>x.date>=s&&x.date<e);const income=mItems.filter(x=>x.type==="income"&&x.category!=="savings_deposit").reduce((a,x)=>_ad(a,x.amount),0);const expense=mItems.filter(x=>x.type==="expense").reduce((a,x)=>a+netAmt(x),0);arr.push({label:dd.toLocaleDateString("en-US",{month:"short",year:"2-digit"}),s,e,income,expense,net:income-expense,items:mItems,hasData:mItems.length>0});s=e;}return arr;},[inPeriod,ps,pe]);
  const maxMo=Math.max(1,...months.map(m=>Math.max(m.income,m.expense)));
  const deds=pdata.deductions||[];
  const dedTotal=deds.reduce((s,d)=>s+(+d.amount||0),0);
  const tagAgg=autoTags.map(tg=>{const kw=(tg.keyword||"").toLowerCase();const ms=kw?inPeriod.filter(e=>{if(tg.kind==="income"&&e.type!=="income")return false;if(tg.kind==="expense"&&e.type!=="expense")return false;const hay=((e.merchant||"")+" "+(e.payee||"")+" "+(e.note||"")+" "+co(e.category).label).toLowerCase();return hay.includes(kw);}):[];const total=ms.reduce((s,e)=>s+(e.type==="expense"?netAmt(e):e.amount),0);return{...tg,total,count:ms.length,items:ms};});
  const[miL,sMiL]=useState("");const[miV,sMiV]=useState("");const[miK,sMiK]=useState("expense");
  const[tgL,sTgL]=useState("");const[tgKw,sTgKw]=useState("");const[tgK,sTgK]=useState("expense");
  const[dedL,sDedL]=useState("");const[dedLim,sDedLim]=useState("");
  const[copied,sCopied]=useState(false);
  const addMi=()=>{if(!miL.trim()&&!miV)return;savePeriod({manualItems:[...mi,{id:uid(),label:miL.trim()||"Item",value:Math.round(parseFloat(miV)||0),kind:miK}]});sMiL("");sMiV("");};
  const updMi=(id,patch)=>savePeriod({manualItems:mi.map(x=>x.id===id?{...x,...patch}:x)});
  const delMi=(id)=>savePeriod({manualItems:mi.filter(x=>x.id!==id)});
  const addTag=()=>{if(!tgL.trim()||!tgKw.trim())return;saveAS({autoTags:[...autoTags,{id:uid(),label:tgL.trim(),keyword:tgKw.trim(),kind:tgK}]});sTgL("");sTgKw("");};
  const delTag=(id)=>saveAS({autoTags:autoTags.filter(x=>x.id!==id)});
  const addDedPreset=(p)=>{if(deds.some(d=>d.section===p.section&&d.label===p.label))return;savePeriod({deductions:[...deds,{id:uid(),section:p.section,label:p.label,limit:p.limit,amount:0}]});};
  const addDedCustom=()=>{if(!dedL.trim())return;savePeriod({deductions:[...deds,{id:uid(),section:"Other",label:dedL.trim(),limit:Math.round(parseFloat(dedLim)||0),amount:0}]});sDedL("");sDedLim("");};
  const updDed=(id,patch)=>savePeriod({deductions:deds.map(x=>x.id===id?{...x,...patch}:x)});
  const delDed=(id)=>savePeriod({deductions:deds.filter(x=>x.id!==id)});
  const updCatPlan=(cid,val)=>saveAS({catPlan:{...catPlan,[cid]:val==null?undefined:val}});
  const drill=(title,items)=>{if(onFlt&&items&&items.length)onFlt({title:label+" · "+title,items});};
  const ctx={grossIncome,grossExpense,netSavings,savingsRate,investTotal,catRows,totalPlan,heads,headTotal,deds,dedTotal,months,inPeriod,accounts:data.accounts,currency:cur,label};
  const copySummary=()=>{const L=[];L.push(label+" — Income & tax summary ("+cur+")");L.push("");heads.forEach(h=>{if(h.total>0)L.push(h.label+": "+Math.round(h.total).toLocaleString("en-IN"));});L.push("Total income: "+Math.round(headTotal).toLocaleString("en-IN"));if(deds.length){L.push("");L.push("Deductions:");deds.forEach(d=>L.push(d.section+" — "+d.label+": "+Math.round(d.amount||0).toLocaleString("en-IN")));L.push("Total deductions: "+Math.round(dedTotal).toLocaleString("en-IN"));}L.push("");L.push("Total spending: "+Math.round(grossExpense).toLocaleString("en-IN"));L.push("Net savings: "+Math.round(netSavings).toLocaleString("en-IN")+" ("+savingsRate.toFixed(0)+"%)");const txt=L.join("\n");try{navigator.clipboard.writeText(txt);sCopied(true);setTimeout(()=>sCopied(false),1800);}catch(e){}};
  const tile=(lbl,val,col,sub,onClick)=>{const kids=[o("div",{className:"f ia jb",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:c.tm},children:lbl}),onClick&&t("span",{style:{color:c.tm,fontSize:13},children:"›"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,fontWeight:400,letterSpacing:-.5,color:col||c.tx,marginTop:4,lineHeight:1.1},children:val}),sub&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3},children:sub})];const st={background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`,padding:"13px 14px",textAlign:"left"};return onClick?o("button",{onClick,className:"act97 trt w100",style:{...st,cursor:"pointer"},children:kids}):o("div",{style:st,children:kids});};
  const secHead=(txt,extra)=>o("div",{className:"f ib jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:txt}),extra||null]});
  const card=(kids)=>o("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:kids});
  const ccard=(key,title,badge,summary,kids)=>t(Collapsible,{title,badge,summary,defaultOpen:false,children:kids},key);
  // Donut (pie) + searchable legend, mirroring the main Stats screen. rows carry
  // {cid,amt,label,emoji,color}; a magnifier toggles a label-only filter.
  const donutCard=(key,title,rows,total,q,sQ,so,sSO,idx,sIdx,txnsFor,noun)=>{
    const ql=q.trim().toLowerCase();
    const fr=ql?rows.filter(r=>(r.label||"").toLowerCase().includes(ql)):rows;
    const dd=fr.map(r=>({id:r.cid,value:r.amt,label:r.label,emoji:r.emoji,color:r.color||c.ac}));
    const ftot=dd.reduce((s,d)=>s+d.value,0);
    const ai=idx!=null&&idx<dd.length?idx:null;
    return ccard(key,title,null,fm(total,cur),[
      o("div",{className:"f ia",style:{gap:8,marginBottom:12},children:[
        so?t("input",{autoFocus:true,value:q,onChange:e=>sQ(e.target.value),placeholder:"Search "+noun+"…",style:{flex:1,background:c.sf2,border:`1px solid ${c.ac}66`,borderRadius:9,padding:"7px 11px",color:c.tx,fontSize:12.5,outline:"none"}}):t("div",{style:{flex:1}}),
        t("button",{onClick:()=>{if(so){sSO(false);sQ("")}else sSO(true)},className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:so?c.ac+"22":c.sf2,border:`1px solid ${so?c.ac:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:so?t("span",{style:{color:c.ac,fontSize:14},children:"✕"}):t(Srch,{size:14,color:c.tm})}),
      ]}),
      dd.length===0?t("div",{style:{padding:"20px 0",textAlign:"center",color:c.tm,fontSize:12.5},children:ql?`No match for "${q.trim()}"`:"No data"}):o(Fragment,{children:[
        o("div",{style:{height:200,position:"relative"},children:[
          t(SvgDonut,{data:dd,size:200,innerR:55,outerR:88,activeIdx:ai,onSegmentClick:(i,d)=>{if(idx===i){sIdx(null);drill(d.label+" "+noun,txnsFor(d.id))}else sIdx(i)}}),
          t("div",{style:{position:"absolute",inset:0,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",pointerEvents:"none"},children:ai!=null&&dd[ai]?o(Fragment,{children:[t("div",{style:{fontSize:18},children:dd[ai].emoji}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginTop:2},children:(dd[ai].label||"").toUpperCase()}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:500,marginTop:2},children:fm(dd[ai].value,cur)})]}):o(Fragment,{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"TOTAL"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:18,fontWeight:500},children:fm(ftot,cur)})]})}),
        ]}),
        ai!=null&&dd[ai]&&t("div",{style:{marginTop:8,textAlign:"center"},children:t("button",{onClick:()=>drill(dd[ai].label+" "+noun,txnsFor(dd[ai].id)),className:"act95 trt",style:{padding:"6px 16px",background:c.sf3,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:11,fontFamily:'var(--nf)',color:c.ac,letterSpacing:.5},children:"VIEW ALL TRANSACTIONS →"})}),
        t("div",{style:{marginTop:16},children:dd.map((r,i)=>{const pct=ftot>0?(r.value/ftot*100):0;const isAc=ai===i;return o("button",{key:r.id,onClick:()=>sIdx(isAc?null:i),className:"w100 act99 trt f ia",style:{gap:12,marginBottom:8,padding:"6px 4px",background:isAc?c.sf2:"transparent",borderRadius:8,border:"none",color:"inherit",textAlign:"left"},children:[t("span",{style:{fontSize:14},children:r.emoji}),o("div",{className:"f1 minw0",children:[o("div",{className:"f jb",style:{fontSize:12},children:[t("span",{children:r.label}),o("span",{style:{fontFamily:'var(--nf)',color:isAc?c.ac:c.td},children:[fm(r.value,cur)," · ",pct.toFixed(1),"%"]})]}),t("div",{style:{marginTop:4,height:3,background:c.sf2,borderRadius:999},children:t("div",{style:{width:pct+"%",height:"100%",background:r.color||c.ac,borderRadius:999}})})]})]})})}),
      ]}),
    ]);
  };
  const activeMonths=months.filter(m=>m.hasData);
  const inStyle={flex:1,minWidth:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)'};
  // section builders
  const overviewCard=card([
    secHead("BROAD OVERVIEW",t(Pl,{col:c.gd,children:label})),
    o("div",{className:"g g2",style:{gap:8},children:[
      tile("TOTAL INCOME",fs(grossIncome,cur),c.mt,miSum("income")>0?("incl. "+fs(miSum("income"),cur)+" manual"):(txIncome>0?"taxable sources":"—")),
      tile("TOTAL SPENDING",fs(grossExpense,cur),c.co,isCurrent?("~"+fs(annualizedSpend,cur)+" annualized"):"card bills excluded"),
      tile("NET SAVINGS",fs(netSavings,cur),netSavings>=0?c.mt:c.co,"income − spending"),
      tile("SAVINGS RATE",savingsRate.toFixed(0)+"%",savingsRate>=20?c.mt:c.gd,"of income kept"),
    ]}),
    investTotal>0&&o("div",{style:{marginTop:10,padding:"11px 14px",background:c.sf2,borderRadius:12,border:`1px solid ${c.brs}`},className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontSize:15},children:"🐖"}),t("span",{style:{fontSize:12.5,color:c.td},children:"Invested / saved (SIP, FD, PPF…)"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.mt},children:fm(investTotal,cur)})]}),
  ]);
  const exportCard=card([
    secHead("EXPORT REPORT",t(Pl,{col:c.sk,children:basis==="FY"?"ITR":"PERSONAL"})),
    o("div",{className:"f ia",style:{gap:8},children:[
      o("button",{onClick:()=>exportAdvXlsx(label,basis,ctx),className:"act95 trt f1 f ia jc",style:{gap:6,padding:"12px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontSize:12.5,fontWeight:600,border:"none"},children:[t("span",{children:"📊"}),"Excel"]}),
      o("button",{onClick:()=>exportAdvPdf(label,basis,ctx),className:"act95 trt f1 f ia jc",style:{gap:6,padding:"12px 0",background:c.sf3,color:c.tx,borderRadius:12,fontSize:12.5,fontWeight:600,border:`1px solid ${c.brs}`},children:[t("span",{children:"📄"}),"PDF"]}),
    ]}),
    t("div",{style:{fontSize:10.5,color:c.tm,marginTop:10,lineHeight:1.5},children:"Full "+label+" report — summary, "+(basis==="FY"?"tax heads, deductions":"monthly cashflow")+", categories & every transaction. Tap any summary below to open its entries with sort & export."}),
  ]);
  const itrCard=ccard("itr","INCOME BY TAX HEAD",null,fs(headTotal,cur),[
    o("div",{style:{marginBottom:12},children:t("button",{onClick:copySummary,className:"act95 trt w100",style:{fontFamily:'var(--nf)',fontSize:11,fontWeight:600,letterSpacing:.5,color:copied?"#0a0a0a":c.gd,background:copied?c.gd:c.gd+"1a",border:`1px solid ${c.gd}55`,borderRadius:10,padding:"10px 0"},children:copied?"✓ COPIED TO CLIPBOARD":"📋 COPY FOR ITR"})}),
    headTotal===0?t("div",{style:{padding:"20px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No income recorded in this period."}):o(Fragment,{children:[
      ...heads.filter(h=>h.total>0).map(h=>o("button",{key:h.id,onClick:()=>drill(h.label,h.items),className:"act98 trt w100 tl",style:{display:"block",padding:"11px 0",borderBottom:`1px solid ${c.brs}`,background:"transparent",border:"none",borderBottomStyle:"solid",textAlign:"left"},children:[
        o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"f ia",style:{gap:9},children:[t("span",{style:{fontSize:16},children:h.emoji}),o("div",{children:[t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:h.label}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:h.count+" "+(h.count===1?"entry":"entries")+" · tap to view"})]})]}),o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(h.total,cur)}),t("span",{style:{color:c.tm,fontSize:13},children:"›"})]})]}),
        t("div",{style:{fontSize:10.5,color:c.tm,marginTop:6,lineHeight:1.4},children:h.note}),
      ]})),
      excludedTotal>0&&o("button",{onClick:()=>drill("Not taxable / excluded",excludedItems),className:"act98 trt w100 f ia jb",style:{padding:"11px 0",background:"transparent",border:"none",textAlign:"left",gap:10},children:[o("div",{children:[t("div",{style:{fontSize:13,color:c.td},children:"🚫 Not taxable / excluded"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:"Reimbursements & refunds · not in gross income · tap to view"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tm},children:fm(excludedTotal,cur)})]}),
      o("div",{className:"f ia jb",style:{marginTop:12,paddingTop:12,borderTop:`2px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,fontWeight:700,color:c.tx},children:"Gross total income"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:c.gd},children:fm(headTotal,cur)})]}),
      t("div",{style:{fontSize:10.5,color:c.tm,marginTop:10,lineHeight:1.5,fontStyle:"italic"},children:"From your logged transactions — a planning aid, not tax advice. Reconcile with Form 16 / AIS / broker statements before filing."}),
    ]}),
  ]);
  const mapCats=ciAll().filter(cc=>cc.id!=="savings_deposit");
  const mapCard=ccard("hmap","TAX-HEAD MAPPING",null,mapCats.length+" categories",[
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:10,lineHeight:1.5},children:"Every income category feeds one tax head. Suggestions are pre-picked from the category name — change any. Reimbursements and refunds should stay on “Not taxable / excluded”."}),
    ...mapCats.map(cc=>o("div",{key:cc.id,className:"f ia jb",style:{gap:8,padding:"7px 0",borderBottom:`1px solid ${c.brs}`},children:[
      t("span",{className:"tru",style:{fontSize:12.5,color:c.tx,flex:"0 0 40%",minWidth:0},children:cc.emoji+" "+cc.label}),
      t("div",{style:{flex:1,minWidth:0},children:t(AsHeadPicker,{value:asHeadOf(cc,headMap),onChange:v=>saveAS({headMap:{...headMap,[cc.id]:v}})})})
    ]}))
  ]);
  const dedCard=ccard("ded","DEDUCTIONS TRACKER",null,fm(dedTotal,cur),[
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:12,lineHeight:1.5},children:"Manually track deductible spends toward their limits for "+label+"."}),
    deds.length>0&&o("div",{style:{marginBottom:12},children:deds.map(d=>{const pct=d.limit>0?Math.min(100,((+d.amount||0)/d.limit)*100):0;return o("div",{key:d.id,style:{padding:"11px 0",borderBottom:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"f ia minw0",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,fontWeight:700,color:c.gd,background:c.gd+"1a",borderRadius:6,padding:"3px 6px",flexShrink:0},children:d.section}),t("div",{className:"tru",style:{fontSize:12.5,color:c.tx},children:d.label})]}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t(ASNum,{value:d.amount,onSave:v=>updDed(d.id,{amount:v==null?0:v}),prefix:cur,width:92}),t("button",{onClick:()=>delDed(d.id),className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:2},children:"×"})]})]}),
      d.limit>0&&o("div",{style:{marginTop:8},children:[t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:pct+"%",height:"100%",background:pct>=100?c.mt:c.gd,borderRadius:999}})}),o("div",{className:"f jb",style:{marginTop:4,fontFamily:'var(--nf)',fontSize:9.5,color:c.tm},children:[t("span",{children:pct.toFixed(0)+"% of limit"}),t("span",{children:"limit "+fs(d.limit,cur)})]})]}),
    ]})})}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"QUICK ADD SECTION"}),
    t("div",{className:"f fw",style:{gap:6,marginBottom:12},children:AS_DED_PRESETS.map(p=>{const used=deds.some(d=>d.section===p.section&&d.label===p.label);return t("button",{key:p.section+p.label,disabled:used,onClick:()=>addDedPreset(p),className:"act95 trt",style:{padding:"7px 11px",background:used?c.sf:c.sf2,border:`1px solid ${used?c.brs:c.ac}44`,borderRadius:999,fontSize:11.5,color:used?c.tm:c.td,opacity:used?.55:1},children:(used?"✓ ":"+ ")+p.section})})}),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:dedL,onChange:e=>sDedL(e.target.value),placeholder:"Custom deduction…",style:inStyle}),t("input",{value:dedLim,inputMode:"decimal",onChange:e=>sDedLim(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Limit",style:{width:76,flexShrink:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 10px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)'}}),t("button",{onClick:addDedCustom,className:"act95 trt",style:{flexShrink:0,padding:"10px 14px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:13,fontWeight:600,border:"none"},children:"Add"})]}),
  ]);
  const cashflowCard=ccard("cash","MONTHLY CASHFLOW",null,activeMonths.length?(activeMonths.length+" mo"):null,[
    activeMonths.length?o("div",{children:activeMonths.map(m=>o("button",{key:m.s,onClick:()=>drill(m.label+" transactions",m.items),className:"act98 trt w100 tl",style:{display:"block",padding:"12px 0",borderBottom:`1px solid ${c.brs}`,background:"transparent",border:"none",textAlign:"left"},children:[
      o("div",{className:"f ia jb",style:{marginBottom:9},children:[t("span",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:m.label}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:700,color:m.net>=0?c.mt:c.co},children:(m.net>=0?"+":"−")+fs(Math.abs(m.net),cur)}),t("span",{style:{color:c.tm,fontSize:12},children:"›"})]})]}),
      o("div",{className:"f ia",style:{gap:14},children:[
        o("div",{className:"f1",children:[o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:"IN"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11.5,color:c.mt},children:"+"+fs(m.income,cur)})]}),t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:(m.income/maxMo*100)+"%",height:"100%",background:c.mt,borderRadius:999}})})]}),
        o("div",{className:"f1",children:[o("div",{className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:"OUT"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11.5,color:c.co},children:"−"+fs(m.expense,cur)})]}),t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:(m.expense/maxMo*100)+"%",height:"100%",background:c.co,borderRadius:999}})})]}),
      ]}),
    ]}))}):t("div",{style:{padding:"18px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No activity recorded in this period yet."}),
  ]);
  const incSrcCard=incByCat.length>0&&donutCard("inc","INCOME SOURCES",incByCat,txIncome,incQ,sIncQ,incSO,sIncSO,incIdx,sIncIdx,(cid)=>incNoSave.filter(e=>e.category===cid),"income");
  const spendCatCard=catRows.length>0&&donutCard("spend","SPENDING BY CATEGORY",catRows,totalSpend,spendQ,sSpendQ,spendSO,sSpendSO,spendIdx,sSpendIdx,(cid)=>spendTxns.filter(e=>e.category===cid),"spending");
  const nwCard=(nwSplit.need.total>0||nwSplit.want.total>0)&&card([
    secHead("NEEDS vs WANTS",null),
    o("div",{className:"g g2",style:{gap:8},children:[
      o("button",{onClick:()=>drill("Needs",nwSplit.need.items),className:"act97 trt w100 tl",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,padding:"13px 14px",textAlign:"left"},children:[o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:c.tm},children:"🧷 NEED"}),t("span",{style:{color:c.tm,fontSize:13},children:"›"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:20,color:NW_META.need.color,marginTop:4},children:fs(nwSplit.need.total,cur)}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3},children:totalSpend>0?((nwSplit.need.total/totalSpend*100).toFixed(0)+"% of spend"):""})]}),
      o("button",{onClick:()=>drill("Wants",nwSplit.want.items),className:"act97 trt w100 tl",style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:14,padding:"13px 14px",textAlign:"left"},children:[o("div",{className:"f ia jb",children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:c.tm},children:"✨ WANT"}),t("span",{style:{color:c.tm,fontSize:13},children:"›"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:20,color:NW_META.want.color,marginTop:4},children:fs(nwSplit.want.total,cur)}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3},children:totalSpend>0?((nwSplit.want.total/totalSpend*100).toFixed(0)+"% of spend"):""})]}),
    ]}),
  ]);
  const planCard=ccard("plan","EXPENSE PLANNING — NEXT YEAR",t(Pl,{col:c.ac,children:"EDITABLE"}),fm(totalPlan,cur),[
    o("div",{className:"f ia jb",style:{marginBottom:12,padding:"10px 14px",background:c.sf2,borderRadius:12,border:`1px solid ${c.brs}`,gap:10},children:[o("div",{children:[t("div",{style:{fontSize:12.5,color:c.td,fontWeight:600},children:"Inflation / buffer"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:"Applied to annualized spend as the default plan"})]}),t(ASNum,{value:inflationPct,onSave:v=>saveAS({inflationPct:v==null?0:v}),prefix:"+",width:64,accent:true})]}),
    catRows.length===0?t("div",{style:{padding:"18px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No spending recorded in this period yet."}):o(Fragment,{children:[
      o("div",{className:"f ia jb",style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5,padding:"0 2px 8px"},children:[t("span",{children:"CATEGORY"}),o("div",{className:"f ia",style:{gap:24},children:[t("span",{children:"THIS YR"}),t("span",{style:{width:96,textAlign:"right"},children:"PLAN NEXT YR"})]})]}),
      ...catRows.map(r=>o("div",{key:r.cid,className:"f ia jb",style:{gap:10,padding:"9px 0",borderBottom:`1px solid ${c.brs}`},children:[
        o("button",{onClick:()=>drill(r.label+" spending",spendTxns.filter(e=>e.category===r.cid)),className:"act98 trt f ia minw0 tl",style:{gap:9,background:"transparent",border:"none",textAlign:"left",flex:1},children:[t("span",{style:{fontSize:15,flexShrink:0},children:r.emoji}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,fontWeight:500,color:c.tx},children:r.label}),t("div",{style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)',marginTop:1},children:"~"+fs(r.annualized,cur)+"/yr · tap ›"})]})]}),
        o("div",{className:"f ia",style:{gap:16,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,width:60,textAlign:"right"},children:fs(r.amt,cur)}),t(ASNum,{value:r.plan,onSave:v=>updCatPlan(r.cid,v),prefix:cur,width:96})]}),
      ]})),
      o("div",{className:"f ia jb",style:{marginTop:12,paddingTop:12,borderTop:`2px solid ${c.brs}`},children:[o("div",{children:[t("div",{style:{fontSize:13,fontWeight:700,color:c.tx},children:"Planned budget · next year"}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:"≈ "+fm(totalPlan/12,cur)+" / month"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:c.ac},children:fm(totalPlan,cur)})]}),
      t("div",{style:{fontSize:10.5,color:c.tm,marginTop:10,lineHeight:1.5},children:"Each plan defaults to this year's run-rate + your buffer. Type any value to override — saved per category."}),
    ]}),
  ]);
  const manualCard=ccard("manual","CUSTOM FIELDS — MANUAL",t(Pl,{col:c.lv,children:label}),mi.length?(mi.length+" item"+(mi.length===1?"":"s")):null,[
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:12,lineHeight:1.5},children:"Add your own variable line-items (advance tax paid, rental TDS, one-off bonus…). Income & expense items adjust the totals above."}),
    mi.length>0&&o("div",{style:{marginBottom:12},children:mi.map(x=>{const kc=x.kind==="income"?c.mt:x.kind==="expense"?c.co:x.kind==="savings"?c.sk:c.tm;return o("div",{key:x.id,className:"f ia jb",style:{gap:10,padding:"10px 0",borderBottom:`1px solid ${c.brs}`},children:[o("div",{className:"f ia minw0",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,fontWeight:700,letterSpacing:.5,color:kc,background:kc+"1a",borderRadius:6,padding:"3px 6px",flexShrink:0,textTransform:"uppercase"},children:x.kind}),t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:x.label})]}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t(ASNum,{value:x.value,onSave:v=>updMi(x.id,{value:v==null?0:v}),prefix:cur,width:96}),t("button",{onClick:()=>delMi(x.id),className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:2},children:"×"})]})]})})}),
    t("div",{className:"f",style:{gap:4,padding:4,marginBottom:8,background:c.sf2,borderRadius:11,border:`1px solid ${c.brs}`},children:[["income","expense","savings","note"].map(k=>{const on=miK===k;return t("button",{key:k,onClick:()=>sMiK(k),className:"f1 tr",style:{padding:"7px 0",background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,borderRadius:8,fontSize:11,fontWeight:on?700:400,border:"none",textTransform:"capitalize"},children:k})})]}),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:miL,onChange:e=>sMiL(e.target.value),placeholder:"Label (e.g. Advance tax paid)",style:inStyle}),t("input",{value:miV,inputMode:"decimal",onChange:e=>sMiV(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Amount",style:{width:84,flexShrink:0,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 10px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)'}}),t("button",{onClick:addMi,className:"act95 trt",style:{flexShrink:0,padding:"10px 14px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:13,fontWeight:600,border:"none"},children:"Add"})]}),
  ]);
  const tagsCard=ccard("tags","CUSTOM FIELDS — AUTO-TAGS",t(Pl,{col:c.sk,children:"FROM TXNS"}),tagAgg.length?(tagAgg.length+" tag"+(tagAgg.length===1?"":"s")):null,[
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:12,lineHeight:1.5},children:"Define a keyword tag and it totals every matching transaction (merchant, note or category) for the period. Tap a tag to open its entries."}),
    tagAgg.length>0&&o("div",{style:{marginBottom:12},children:tagAgg.map(tg=>o("div",{key:tg.id,className:"f ia jb",style:{gap:10,padding:"10px 0",borderBottom:`1px solid ${c.brs}`},children:[
      o("button",{onClick:()=>drill(tg.label,tg.items),className:"act98 trt f1 minw0 tl",style:{background:"transparent",border:"none",textAlign:"left"},children:[o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,fontWeight:700,letterSpacing:.5,color:c.sk,background:c.sk+"1a",borderRadius:6,padding:"3px 6px"},children:"#"+(tg.kind||"all")}),t("span",{style:{fontSize:13,fontWeight:600,color:c.tx},children:tg.label})]}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3},children:'matches "'+tg.keyword+'" · '+tg.count+" txn"+(tg.count===1?"":"s")+" · tap ›"})]}),
      o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx},children:fm(tg.total,cur)}),t("button",{onClick:()=>delTag(tg.id),className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:2},children:"×"})]}),
    ]}))}),
    t("div",{className:"f",style:{gap:4,padding:4,marginBottom:8,background:c.sf2,borderRadius:11,border:`1px solid ${c.brs}`},children:[["expense","income","all"].map(k=>{const on=tgK===k;return t("button",{key:k,onClick:()=>sTgK(k),className:"f1 tr",style:{padding:"7px 0",background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,borderRadius:8,fontSize:11,fontWeight:on?700:400,border:"none",textTransform:"capitalize"},children:k})})]}),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:tgL,onChange:e=>sTgL(e.target.value),placeholder:"Tag name",style:inStyle}),t("input",{value:tgKw,onChange:e=>sTgKw(e.target.value),placeholder:"keyword",style:inStyle}),t("button",{onClick:addTag,className:"act95 trt",style:{flexShrink:0,padding:"10px 14px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:13,fontWeight:600,border:"none"},children:"Add"})]}),
  ]);
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Advanced"}),onBack:onClose,right:t("div",{style:{width:38}})}),
    o("div",{style:{marginTop:4},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,letterSpacing:1.5,color:c.gd},children:"HNI · PREMIUM STATISTICS"}),o("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:30,lineHeight:1.1,marginTop:2},children:["the ",t("span",{style:{color:c.gd},children:"big"})," picture"]}),t("div",{style:{fontSize:12.5,color:c.tm,marginTop:6,lineHeight:1.5},children:basis==="FY"?"Financial year — an ITR-oriented view of income, deductions & planning.":basis==="PLAN"?"Year plan — prepare the whole calendar year: income, expenses & savings in one place.":"Calendar year — a personal-finance view of cashflow, savings & spending."})]}),
    o("div",{style:{marginTop:18,background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14},children:[
      o("div",{style:{position:"relative"},children:[
        t("select",{value:basis,onChange:e=>sBasis(e.target.value),"aria-label":"Reporting basis",style:{width:"100%",boxSizing:"border-box",appearance:"none",WebkitAppearance:"none",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 40px 12px 14px",color:c.tx,fontSize:14,fontWeight:600,outline:"none",fontFamily:'var(--tf)'},children:[["CY","Calendar Year"],["FY","Financial Year"],["PLAN","Year Plan"]].map(([b,lbl])=>t("option",{key:b,value:b,children:lbl}))}),
        t("span",{style:{position:"absolute",right:14,top:"50%",transform:"translateY(-50%)",pointerEvents:"none",color:c.tm,fontSize:12},children:"▾"})
      ]}),
      t("div",{style:{textAlign:"center",fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:.5,marginTop:8},children:basis==="FY"?"ITR MODE · TAX HEADS & DEDUCTIONS":basis==="PLAN"?"PLANNING MODE · INCOME, SPENDING & SAVINGS":"PERSONAL FINANCE MODE · CASHFLOW & SAVINGS"}),
      o("div",{className:"f ia jb",style:{marginTop:10,gap:10},children:[
        t("button",{onClick:()=>step(-1),className:"act95 trt",style:{width:40,height:40,borderRadius:11,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:18,flexShrink:0},children:"‹"}),
        o("div",{className:"f1",style:{textAlign:"center"},children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:.5,marginTop:1},children:subLabel+(basis==="PLAN"?" · PLANNING":isCurrent?" · IN PROGRESS":isFuture?" · UPCOMING":" · COMPLETE")})]}),
        t("button",{onClick:()=>step(1),className:"act95 trt",style:{width:40,height:40,borderRadius:11,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:18,flexShrink:0},children:"›"}),
      ]}),
    ]}),
    basis!=="PLAN"&&o("div",{className:"f",style:{gap:4,padding:4,marginTop:12,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:[["overview","📊 Overview"],["salary","💸 Salary"]].map(([id,lbl])=>{const on=asTab===id;return t("button",{key:id,onClick:()=>sAsTab(id),className:"f1 act95 tr",style:{padding:"9px 0",background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,borderRadius:9,fontSize:12,fontWeight:on?700:500,border:"none"},children:lbl})})}),
    basis==="PLAN"&&t(YearPlanner,{data,persist,year:cyY,cur,onFlt}),
    basis!=="PLAN"&&asTab==="overview"&&o(Fragment,{children:[
      overviewCard,
      exportCard,
      ...(basis==="FY"?[itrCard,mapCard,dedCard]:[cashflowCard,incSrcCard,spendCatCard,nwCard]),
      planCard,
      manualCard,
      tagsCard,
      t("div",{style:{marginTop:20,textAlign:"center",fontSize:10.5,color:c.tm,lineHeight:1.5,fontStyle:"italic"},children:"Everything here is manual & editable. Not tax advice — a personal planning aid for ITR and next-year budgeting."}),
    ]}),
    basis!=="PLAN"&&asTab==="salary"&&t(SalaryTracker,{data,persist,basis,ps,pe,pKey,label,subLabel,cur}),
  ]});
}
