// === YEAR PLAN (calendar-year preparation — income, expenses & savings in one place) ===
// Lives as the third basis tab inside Advanced (beside Financial Year / Calendar Year).
// Each plan item stores 12 monthly amounts, so a flat "per month" figure and a
// month-by-month override are the same shape.
const AVE_MONTHS=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
const YP_KEYS={income:"varIncomePlans",expense:"varExpensePlans",savings:"varSavingsPlans"};
const YP_SECS=[
  {k:"income",e:"💰",l:"Income",ph:"Income source (e.g. Salary)",add:"income source",empty:"Add salary, rent received, freelance or interest and set what you expect each month."},
  {k:"expense",e:"💳",l:"Expenses",ph:"Expense name (e.g. Groceries)",add:"expense",empty:"Add items like groceries, fuel, dining out or subscriptions and set what you expect to spend each month."},
  {k:"savings",e:"🏦",l:"Savings",ph:"Savings / investment (e.g. SIP)",add:"savings goal",empty:"Earmark SIPs, RDs, PPF or an emergency fund so you can see what's left after saving."},
];
const YP_SAV_CATS=[{id:"sip",label:"SIP",emoji:"📈"},{id:"mutual",label:"Mutual funds",emoji:"📊"},{id:"fd",label:"Fixed deposit",emoji:"🏦"},{id:"rd",label:"Recurring deposit",emoji:"🔁"},{id:"emergency",label:"Emergency fund",emoji:"🛟"},{id:"ppf",label:"PPF / EPF",emoji:"🏛"},{id:"gold",label:"Gold",emoji:"🥇"},{id:"stocks",label:"Stocks",emoji:"🧾"},{id:"insurance",label:"Insurance",emoji:"🛡"},{id:"other",label:"Other",emoji:"🎯"}];
const ypNorm=(it)=>(it&&Array.isArray(it.months)&&it.months.length===12)?it.months.map(v=>+v||0):Array(12).fill(0);
function YearPlanner({data,persist,year,cur,onFlt}){
  const exps=data.expenses||[];
  const[sec,sSec]=useState("expense");
  const[expandedId,sExpandedId]=useState(null);
  const[openMo,sOpenMo]=useState(null);
  const store={income:data.varIncomePlans||{},expense:data.varExpensePlans||{},savings:data.varSavingsPlans||{}};
  const itemsOf=(k)=>store[k][year]||[];
  const save=(k,next)=>persist({[YP_KEYS[k]]:{...store[k],[year]:next}});
  const addItem=(k)=>{const it={id:"yp_"+uid(),name:"",category:k==="income"?"salary":k==="savings"?"sip":"other",months:Array(12).fill(0)};save(k,[...itemsOf(k),it]);sSec(k);sExpandedId(null);};
  const updItem=(k,id,patch)=>save(k,itemsOf(k).map(it=>it.id===id?{...it,...patch}:it));
  const delItem=(k,id)=>{if(expandedId===id)sExpandedId(null);save(k,itemsOf(k).filter(it=>it.id!==id));};
  const setFlat=(k,id,val)=>{const n=val===""?0:parseFloat(val)||0;updItem(k,id,{months:Array(12).fill(n)});};
  const setMonth=(k,id,mi,val)=>{const it=itemsOf(k).find(x=>x.id===id);if(!it)return;const m=ypNorm(it);m[mi]=val===""?0:parseFloat(val)||0;updItem(k,id,{months:m});};
  const prevItems=(k)=>store[k][year-1]||[];
  const copyPrev=(k)=>{const p=prevItems(k);if(!p.length)return;save(k,p.map(it=>({...it,id:"yp_"+uid(),months:ypNorm(it)})));};
  const isVaried=(it)=>{const m=ypNorm(it);return !m.every(v=>v===m[0]);};
  const flatVal=(it)=>{const m=ypNorm(it);if(isVaried(it))return"";return m[0]?String(m[0]):"";};
  const itemTotal=(it)=>ypNorm(it).reduce((s,v)=>s+v,0);
  const monthly=(k)=>AVE_MONTHS.map((_,mi)=>itemsOf(k).reduce((s,it)=>s+ypNorm(it)[mi],0));
  const mInc=monthly("income"),mExp=monthly("expense"),mSav=monthly("savings");
  const sum=(a)=>a.reduce((s,v)=>s+v,0);
  const tInc=sum(mInc),tExp=sum(mExp),tSav=sum(mSav);
  const tNet=tInc-tExp,rate=tInc>0?(tNet/tInc)*100:0,unalloc=tNet-tSav;
  const totOf=(k)=>k==="income"?tInc:k==="expense"?tExp:tSav;
  const maxFlow=Math.max(1,...mInc,...mExp);
  // Actual logged transactions for the same calendar year, to compare against the plan.
  const yStart=new Date(year,0,1).getTime(),yEnd=new Date(year+1,0,1).getTime();
  const inYear=useMemo(()=>exps.filter(e=>e.date>=yStart&&e.date<yEnd),[exps,yStart,yEnd]);
  const aExpT=inYear.filter(e=>e.type==="expense");
  const aInAll=inYear.filter(e=>e.type==="income");
  const aSavT=aInAll.filter(e=>e.category==="savings_deposit");
  const aIncT=aInAll.filter(e=>e.category!=="savings_deposit");
  const actExp=aExpT.reduce((s,e)=>s+netAmt(e),0);
  const actInc=aIncT.reduce((s,e)=>_ad(s,e.amount),0);
  const actSav=aSavT.reduce((s,e)=>_ad(s,e.amount),0);
  const secCol={income:c.mt,expense:c.co,savings:c.sk};
  const inpS={padding:"9px 11px",borderRadius:9,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};
  const catOpts=(k)=>k==="income"?ciAll().filter(x=>x.id!=="savings_deposit"):k==="savings"?YP_SAV_CATS:ceAll();
  const drill=(title,items)=>{if(onFlt&&items&&items.length)onFlt({title:year+" · "+title,items});};
  const tile=(lbl,val,col,sub)=>o("div",{style:{background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`,padding:"13px 14px"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:1,color:c.tm},children:lbl}),
    t("div",{style:{fontFamily:"var(--nf)",fontSize:22,fontWeight:400,letterSpacing:-.5,color:col||c.tx,marginTop:4,lineHeight:1.1},children:val}),
    sub?t("div",{style:{fontSize:10.5,color:c.tm,marginTop:3,lineHeight:1.3},children:sub}):null,
  ]});
  // --- the big picture: four tiles + earmarked-savings strip -------------------
  const heroCard=o("div",{style:{marginTop:14,background:`linear-gradient(135deg,${c.ac}12 0%,${c.sfg} 65%)`,borderRadius:18,border:`1px solid ${c.brs}`,padding:16},children:[
    o("div",{className:"f ia jb",style:{marginBottom:12,gap:10},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1.5,color:c.tm},children:"THE WHOLE YEAR · "+year}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:9,letterSpacing:.5,color:c.gd,background:c.gd+"1a",borderRadius:7,padding:"3px 8px",flexShrink:0},children:"EDITABLE"}),
    ]}),
    o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10},children:[
      tile("PLANNED INCOME",fs(tInc,cur),c.mt,tInc>0?"~"+fs(tInc/12,cur)+" / month":"nothing planned yet"),
      tile("PLANNED SPENDING",fs(tExp,cur),c.co,tExp>0?"~"+fs(tExp/12,cur)+" / month":"nothing planned yet"),
      tile("PLANNED SAVINGS",fs(tNet,cur),tNet<0?c.co:c.mt,"income − spending"),
      tile("SAVINGS RATE",tInc>0?Math.round(rate)+"%":"—",tNet<0?c.co:c.gd,"of income kept"),
    ]}),
    (tSav>0||tNet!==0)&&o("div",{className:"f ia jb",style:{marginTop:12,padding:"11px 13px",background:c.sf2,borderRadius:12,border:`1px solid ${c.brs}`,gap:10},children:[
      o("div",{className:"minw0",children:[
        t("div",{style:{fontSize:12.5,color:c.td,fontWeight:600},children:"Earmarked into savings"}),
        t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2,lineHeight:1.35},children:tSav<=0?"Nothing earmarked — add SIPs, RDs or a fund below.":unalloc>=0?fs(unalloc,cur)+" of your planned savings is still unallocated":fs(-unalloc,cur)+" more than the plan actually leaves over"}),
      ]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:tSav>0&&unalloc<0?c.co:c.sk,flexShrink:0},children:fs(tSav,cur)}),
    ]}),
  ]});
  // --- month-by-month mirrored bars (income up, spending down) -----------------
  const legend=(col,lbl)=>o("span",{key:lbl,className:"f ia",style:{gap:4,fontSize:9,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.5},children:[t("span",{style:{width:8,height:8,borderRadius:3,background:col,display:"inline-block"}},"d"),lbl]});
  const moRow=(lbl,val,col)=>o("div",{key:lbl,children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:lbl},"l"),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:col,fontWeight:600,marginTop:2},children:fs(val,cur)},"v"),
  ]});
  const flowCard=o("div",{style:{marginTop:14,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"16px 14px"},children:[
    o("div",{className:"f ia jb",style:{padding:"0 2px",gap:10},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1.5,color:c.tm},children:"MONTH BY MONTH"}),
      o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[legend(c.mt,"IN"),legend(c.co,"OUT")]}),
    ]}),
    t("div",{style:{fontSize:10.5,color:c.tm,margin:"6px 2px 12px",lineHeight:1.4},children:"Tap any month for its planned income, spending and savings."}),
    o("div",{className:"f",style:{gap:3},children:AVE_MONTHS.map((mo,mi)=>{
      const on=openMo===mi;
      const ih=mInc[mi]>0?Math.max(3,Math.round(mInc[mi]/maxFlow*38)):1;
      const eh=mExp[mi]>0?Math.max(3,Math.round(mExp[mi]/maxFlow*38)):1;
      return o("button",{key:mo,onClick:()=>sOpenMo(on?null:mi),className:"f1 act95 trt f fc",style:{alignItems:"center",background:on?c.sf2:"transparent",border:`1px solid ${on?c.ac+"55":"transparent"}`,borderRadius:9,padding:"6px 0 4px"},children:[
        o("div",{className:"f fc",style:{justifyContent:"flex-end",alignItems:"center",height:40,width:"100%"},children:[t("div",{style:{width:"62%",height:ih,background:mInc[mi]>0?c.mt:c.brs,borderRadius:"3px 3px 0 0"}})]}),
        t("div",{style:{width:"78%",height:1,background:c.br}}),
        o("div",{className:"f fc",style:{justifyContent:"flex-start",alignItems:"center",height:40,width:"100%"},children:[t("div",{style:{width:"62%",height:eh,background:mExp[mi]>0?c.co:c.brs,borderRadius:"0 0 3px 3px"}})]}),
        t("div",{style:{fontSize:8.5,color:on?c.tx:c.tm,marginTop:4,fontFamily:'var(--nf)'},children:mo[0]}),
      ]});
    })}),
    openMo!=null&&o("div",{style:{marginTop:12,padding:"12px 14px",background:c.sf2,borderRadius:13,border:`1px solid ${c.brs}`},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1,color:c.tm,marginBottom:10},children:AVE_MONTHS[openMo].toUpperCase()+" "+year},"h"),
      o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",rowGap:12,columnGap:12},children:[
        moRow("INCOME",mInc[openMo],c.mt),
        moRow("SPENDING",mExp[openMo],c.co),
        moRow("SAVED",mSav[openMo],c.sk),
        moRow("LEFT OVER",mInc[openMo]-mExp[openMo]-mSav[openMo],(mInc[openMo]-mExp[openMo]-mSav[openMo])<0?c.co:c.tx),
      ]},"g"),
    ]}),
  ]});
  // --- plan vs what has actually been logged this year -------------------------
  const pvaRow=(lbl,plan,act,col,badOver,items)=>{
    const pct=plan>0?Math.round(act/plan*100):0;
    const over=plan>0&&act>plan;
    const bar=over&&badOver?c.co:col;
    const kids=[
      o("div",{className:"f ia jb",style:{marginBottom:6,gap:8},children:[
        o("span",{className:"f ia",style:{gap:6,fontSize:12.5,color:c.td,fontWeight:500},children:[lbl,items&&items.length&&onFlt?t("span",{style:{color:c.tm,fontSize:11},children:"›"}):null]}),
        o("span",{style:{fontFamily:'var(--nf)',fontSize:12,flexShrink:0},children:[t("span",{style:{color:over&&badOver?c.co:c.tx},children:fs(act,cur)}),t("span",{style:{color:c.tm},children:" / "+fs(plan,cur)})]}),
      ]},"t"),
      t("div",{style:{height:6,borderRadius:4,background:c.sf2,overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.min(100,Math.max(plan>0&&act>0?2:0,pct))+"%",background:bar,borderRadius:4,transition:"width .3s"}})},"b"),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,marginTop:5,letterSpacing:.3},children:plan>0?(pct+"% OF PLAN LOGGED"+(over&&badOver?" · OVER BY "+fs(act-plan,cur):"")):"NO PLAN SET YET"},"c"),
    ];
    const st={padding:"11px 0",borderBottom:`1px solid ${c.brs}`,textAlign:"left"};
    return items&&items.length&&onFlt
      ?o("button",{key:lbl,onClick:()=>drill(lbl.toLowerCase()+" logged",items),className:"act98 trt w100",style:{...st,background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`},children:kids})
      :o("div",{key:lbl,style:st,children:kids});
  };
  const pvaCard=o("div",{style:{marginTop:14,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"16px 18px"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,letterSpacing:1.5,color:c.tm,marginBottom:2},children:"PLAN vs ACTUALLY LOGGED · "+year},"h"),
    o("div",{children:[
      pvaRow("Income",tInc,actInc,c.mt,false,aIncT),
      pvaRow("Spending",tExp,actExp,c.co,true,aExpT),
      pvaRow("Savings",tSav,actSav,c.sk,false,aSavT),
    ]},"r"),
    t("div",{style:{fontSize:10.5,color:c.tm,marginTop:10,lineHeight:1.45},children:"Logged figures come straight from your transactions. Tap a row to open the entries behind it."},"f"),
  ]});
  // --- editor: income / expenses / savings ------------------------------------
  const secTabs=o("div",{className:"f",style:{gap:4,padding:4,marginTop:18,background:c.sfg,borderRadius:13,border:`1px solid ${c.brs}`},children:YP_SECS.map(s=>{
    const on=sec===s.k;const col=secCol[s.k];
    return o("button",{key:s.k,onClick:()=>{sSec(s.k);sExpandedId(null);},className:"f1 act95 trt f fc",style:{alignItems:"center",gap:2,padding:"8px 0",background:on?col+"22":"transparent",border:`1px solid ${on?col+"66":"transparent"}`,borderRadius:9},children:[
      t("div",{style:{fontSize:11.5,fontWeight:on?700:500,color:on?col:c.td},children:s.e+" "+s.l}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:on?col:c.tm,opacity:on?.85:1},children:fs(totOf(s.k),cur)}),
    ]});
  })});
  const meta=YP_SECS.find(s=>s.k===sec);
  const items=itemsOf(sec);
  const col=secCol[sec];
  const opts=catOpts(sec);
  const itemCard=(it)=>{
    const exp=expandedId===it.id;
    const mv=ypNorm(it);
    return o("div",{key:it.id,style:{background:c.sfg,borderRadius:14,border:`1px solid ${exp?col+"55":c.brs}`,padding:14,marginBottom:10},children:[
      o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
        t("input",{value:it.name||"",placeholder:meta.ph,onChange:e=>updItem(sec,it.id,{name:e.target.value}),style:{...inpS,flex:1,fontFamily:"var(--tf)"}}),
        t("button",{onClick:()=>delItem(sec,it.id),className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tm,fontSize:16,lineHeight:1,flexShrink:0},children:"×"}),
      ]},"a"),
      o("div",{className:"f ia",style:{gap:8,marginBottom:10,flexWrap:"wrap"},children:[
        t("select",{value:it.category||"other",onChange:e=>updItem(sec,it.id,{category:e.target.value}),style:{...inpS,fontFamily:"var(--tf)",flex:"1 1 130px",appearance:"none",cursor:"pointer"},children:opts.map(cat=>t("option",{key:cat.id,value:cat.id,children:`${cat.emoji} ${cat.label}`}))}),
        o("div",{className:"f ia",style:{gap:4},children:[
          t("span",{style:{color:c.tm,fontFamily:'var(--nf)',fontSize:13},children:cur}),
          t("input",{inputMode:"decimal",value:flatVal(it),placeholder:isVaried(it)?"varies":"0",onChange:e=>setFlat(sec,it.id,e.target.value.replace(/[^\d.]/g,"")),style:{...inpS,width:88,textAlign:"right"}}),
          t("span",{style:{color:c.tm,fontSize:11},children:"/mo"}),
        ]}),
      ]},"b"),
      o("div",{className:"f ia jb",style:{gap:8},children:[
        t("button",{onClick:()=>sExpandedId(exp?null:it.id),className:"act95 trt",style:{padding:"6px 12px",background:exp?col+"22":"transparent",color:exp?col:c.td,borderRadius:9,border:`1px solid ${exp?col+"55":c.brs}`,fontSize:11.5},children:exp?"Done":"Vary by month"}),
        o("div",{style:{textAlign:"right"},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:8,color:c.tm,letterSpacing:1},children:"YEAR"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:col,fontWeight:600},children:fm(itemTotal(it),cur)}),
        ]}),
      ]},"c"),
      exp&&o("div",{style:{marginTop:12,display:"grid",gridTemplateColumns:"repeat(3,1fr)",gap:8},children:AVE_MONTHS.map((mo,mi)=>o("div",{key:mo,children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,marginBottom:3,letterSpacing:.5},children:mo}),
        t("input",{inputMode:"decimal",value:mv[mi]?String(mv[mi]):"",placeholder:"0",onChange:e=>setMonth(sec,it.id,mi,e.target.value.replace(/[^\d.]/g,"")),style:{...inpS,width:"100%",padding:"7px 8px",textAlign:"right",fontSize:12}}),
      ]}))},"d"),
    ]});
  };
  const canCopy=items.length===0&&prevItems(sec).length>0;
  const editor=o("div",{style:{marginTop:12},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10,gap:10,padding:"0 2px"},children:[
      o("div",{className:"minw0",children:[
        t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:"Planned "+meta.l.toLowerCase()+" · "+year}),
        t("div",{style:{fontSize:10.5,color:c.tm,marginTop:2},children:items.length?items.length+" item"+(items.length===1?"":"s")+" · ~"+fs(totOf(sec)/12,cur)+" / month":"nothing planned yet"}),
      ]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:700,color:col,flexShrink:0},children:fs(totOf(sec),cur)}),
    ]},"h"),
    items.length===0
      ?o("div",{style:{background:c.sfg,borderRadius:16,border:`1px dashed ${c.brs}`,padding:"26px 20px",textAlign:"center",marginBottom:12},children:[
        t("div",{style:{fontSize:28,marginBottom:8},children:meta.e}),
        t("div",{style:{fontSize:14,color:c.tx,fontWeight:500,marginBottom:5},children:"No "+meta.l.toLowerCase()+" planned yet"}),
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:meta.empty}),
      ]},"e")
      :o("div",{children:items.map(itemCard)},"l"),
    canCopy&&t("button",{onClick:()=>copyPrev(sec),className:"w100 act98 trt",style:{padding:"11px 0",background:"transparent",color:c.td,borderRadius:12,fontSize:12.5,border:`1px solid ${c.brs}`,marginBottom:8},children:"Copy "+meta.l.toLowerCase()+" from "+(year-1)},"cp"),
    t("button",{onClick:()=>addItem(sec),className:"w100 act98 trt",style:{padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:"+ Add "+meta.add},"ad"),
  ]});
  return o(Fragment,{children:[
    t("div",{style:{fontSize:12.5,color:c.tm,marginTop:14,lineHeight:1.5},children:"Plan the whole calendar year in one place — what comes in, what goes out and what you keep. Set one amount per month for each item, or tap “Vary by month” to fine-tune. Totals update as you type."},"i"),
    heroCard,
    flowCard,
    pvaCard,
    secTabs,
    editor,
    t("div",{style:{marginTop:20,textAlign:"center",fontSize:10.5,color:c.tm,lineHeight:1.5,fontStyle:"italic"},children:"Everything here is a plan you write yourself — it never changes your logged transactions."},"z"),
  ]});
}
