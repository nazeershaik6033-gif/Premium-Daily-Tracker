// === CALENDAR ===
let _calState={};
function MonthTools({data,yr,mo,onTx,onFlt,onClose}){
  const{expenses,currency,cards,accounts}=data;const cur=currency;
  const[tab,sTab]=useState("search");
  const monthLabel=new Date(yr,mo).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const monthShort=new Date(yr,mo).toLocaleDateString("en-US",{month:"short",year:"numeric"});
  const monthStart=useMemo(()=>new Date(yr,mo,1).getTime(),[yr,mo]);
  const monthEnd=useMemo(()=>new Date(yr,mo+1,0,23,59,59,999).getTime(),[yr,mo]);
  // ---- Period: the viewed calendar month, or a custom date range ----
  const[dateMode,sDateMode]=useState("month");
  const[custFrom,sCustFrom]=useState("");
  const[custTo,sCustTo]=useState("");
  useEffect(()=>{sDateMode("month");sCustFrom("");sCustTo("")},[yr,mo]);
  const useCustomRange=()=>{
    if(!custFrom)sCustFrom(new Date(monthStart).toISOString().slice(0,10));
    if(!custTo)sCustTo(new Date(monthEnd).toISOString().slice(0,10));
    sDateMode("custom");
  };
  const rng=useMemo(()=>{
    if(dateMode==="custom"&&custFrom&&custTo){
      const s=new Date(custFrom+"T00:00:00").getTime(),e=new Date(custTo+"T23:59:59").getTime();
      if(!isNaN(s)&&!isNaN(e)&&s<=e){const lbl=custFrom+" → "+custTo;return{start:s,end:e,label:lbl,short:lbl};}
    }
    return{start:monthStart,end:monthEnd,label:monthLabel,short:monthShort};
  },[dateMode,custFrom,custTo,monthStart,monthEnd,monthLabel,monthShort]);
  // Non-transfer transactions inside the active period
  const monthTx=useMemo(()=>(expenses||[]).filter(e=>{
    if(e.type==="transfer-in"||e.type==="transfer-out")return false;
    return e.date>=rng.start&&e.date<=rng.end;
  }),[expenses,rng]);
  // Deterministic analytics (always available, no API/network needed)
  const stats=useMemo(()=>{
    let spend=0,income=0;const catMap={},merchMap={},cardMap={},acctMap={},days=new Set();let biggest=null;
    for(const e of monthTx){
      days.add(new Date(e.date).toDateString());
      if(e.type==="expense"){const n=netAmt(e);spend+=n;const cs=e.category||"other";catMap[cs]=(catMap[cs]||0)+n;const mr=(e.merchant||e.payee||"").trim();if(mr)merchMap[mr]=(merchMap[mr]||0)+n;if(e.cardId)cardMap[e.cardId]=(cardMap[e.cardId]||0)+n;else if(e.accountId)acctMap[e.accountId]=(acctMap[e.accountId]||0)+n;if(!biggest||n>netAmt(biggest))biggest=e;}
      else if(e.type==="income")income+=e.amount;
      else if(e.type==="card-payment"){if(e.cardId)cardMap[e.cardId]=(cardMap[e.cardId]||0)+e.amount;}
    }
    const cats=Object.entries(catMap).sort((a,b)=>b[1]-a[1]);
    const merch=Object.entries(merchMap).sort((a,b)=>b[1]-a[1]);
    const daysElapsed=Math.max(1,Math.round((Math.min(Date.now(),rng.end)-rng.start)/864e5)+1);
    return{spend,income,cats,merch,cardMap,acctMap,activeDays:days.size,biggest,dailyAvg:daysElapsed>0?spend/daysElapsed:0,savings:income>0?Math.max(0,(income-spend)/income):0,count:monthTx.length};
  },[monthTx,rng]);
  // ---- Search + filters ----
  const[q,sQ]=useState("");
  const[fCats,sFCats]=useState(()=>new Set());
  const[amin,sAmin]=useState("");const[amax,sAmax]=useState("");
  const[fCard,sFCard]=useState("");const[fAcct,sFAcct]=useState("");
  const[typ,sTyp]=useState("all");const[sort,sSort]=useState("date-desc");
  const[showFilters,sShowFilters]=useState(false);
  const toggleCat=id=>{const n=new Set(fCats);n.has(id)?n.delete(id):n.add(id);sFCats(n);};
  const clearFilters=()=>{sFCats(new Set());sAmin("");sAmax("");sFCard("");sFAcct("");sTyp("all");sSort("date-desc");sDateMode("month");};
  const amtOf=e=>e.type==="expense"?netAmt(e):e.amount;
  const results=useMemo(()=>{
    const ql=q.trim().toLowerCase(),lo=parseFloat(amin),hi=parseFloat(amax);
    const list=monthTx.filter(e=>{
      if(typ==="expense"&&!(e.type==="expense"||e.type==="card-payment"))return false;
      if(typ==="income"&&e.type!=="income")return false;
      if(fCats.size&&!fCats.has(e.category||"other"))return false;
      if(fCard&&e.cardId!==fCard)return false;
      if(fAcct&&e.accountId!==fAcct)return false;
      const a=amtOf(e);if(!isNaN(lo)&&a<lo)return false;if(!isNaN(hi)&&a>hi)return false;
      if(ql){const hay=((e.merchant||"")+" "+(e.payee||"")+" "+(e.note||"")+" "+((co(e.category)||{}).label||"")).toLowerCase();if(!hay.includes(ql))return false;}
      return true;
    });
    list.sort((a,b)=>sort==="date-asc"?a.date-b.date:sort==="amt-desc"?amtOf(b)-amtOf(a):sort==="amt-asc"?amtOf(a)-amtOf(b):b.date-a.date);
    return list;
  },[monthTx,q,fCats,amin,amax,fCard,fAcct,typ,sort]);
  const resSum=useMemo(()=>{let s=0,i=0;for(const e of results){if(e.type==="income")i+=e.amount;else s+=amtOf(e);}return{spend:s,income:i};},[results]);
  const activeFilters=(fCats.size?1:0)+(amin?1:0)+(amax?1:0)+(fCard?1:0)+(fAcct?1:0)+(typ!=="all"?1:0)+(dateMode==="custom"?1:0);
  // ---- AI chat (scoped to the month) ----
  const SUGG=["Where did most of my money go?","What was my biggest expense?","How does spending compare to income?","Any unusual transactions?"];
  const[msgs,sMsgs]=useState([]);const[input,sInput]=useState("");const[busy,sBusy]=useState(false);const[aiErr,sAiErr]=useState("");
  const scrollRef=useRef(null);
  const buildContext=()=>{
    const L=[];L.push(`Period: ${rng.label}. Currency symbol: ${cur}.`);
    L.push(`Total spend ${fm(stats.spend,cur)}; total income ${fm(stats.income,cur)}; net ${fm(stats.income-stats.spend,cur)}; ${stats.count} transactions across ${stats.activeDays} active days; daily average spend ${fm(stats.dailyAvg,cur)}; savings rate ${Math.round(stats.savings*100)}%.`);
    if(stats.cats.length){L.push("Spending by category:");stats.cats.slice(0,15).forEach(([id,v])=>L.push(`  - ${(co(id)||{}).label||id}: ${fm(v,cur)}`));}
    const cl=Object.entries(stats.cardMap).sort((a,b)=>b[1]-a[1]).map(([id,v])=>`  - ${((cards||[]).find(x=>x.id===id)||{}).name||"Card"}: ${fm(v,cur)}`);
    if(cl.length){L.push("Spending by card:");L.push(...cl);}
    const al=Object.entries(stats.acctMap).sort((a,b)=>b[1]-a[1]).map(([id,v])=>`  - ${((accounts||[]).find(x=>x.id===id)||{}).name||"Account"}: ${fm(v,cur)}`);
    if(al.length){L.push("Spending by account:");L.push(...al);}
    const top=monthTx.filter(e=>e.type==="expense").sort((a,b)=>netAmt(b)-netAmt(a)).slice(0,20);
    if(top.length){L.push("Largest expenses:");top.forEach(e=>L.push(`  - ${new Date(e.date).toLocaleDateString("en-US",{day:"numeric",month:"short"})} ${(e.merchant||e.payee||e.note||(co(e.category)||{}).label||"Expense")}: ${fm(netAmt(e),cur)} [${(co(e.category)||{}).label||e.category||"other"}]`));}
    return L.join("\n");
  };
  const ask=async text=>{
    const qy=(text||input).trim();if(!qy||busy)return;
    sAiErr("");sInput("");const hist=[...msgs,{role:"user",text:qy}];sMsgs(hist);sBusy(true);
    try{
      const sys=`You are a concise personal-finance assistant inside an expense tracker. Answer ONLY from the ${rng.label} data below. All amounts are in ${cur}. Be brief and specific — a single number or a few short bullets. If the data can't answer it, say so plainly.\n\n=== ${rng.label} DATA ===\n${buildContext()}`;
      const res=await cAPI({system:sys,max_tokens:700,messages:hist.map(m=>({role:m.role,content:m.text}))});
      const ans=(res&&res.content&&res.content[0]&&res.content[0].text)||"(no answer)";
      sMsgs([...hist,{role:"assistant",text:ans}]);
    }catch(err){
      if(err&&err.code==="NO_API_KEY")sAiErr("Add an AI API key in Settings → AI to chat. The Insights tab works without one.");
      else sAiErr((err&&err.message)||"Something went wrong. Try again.");
    }finally{sBusy(false);}
  };
  useEffect(()=>{const el=scrollRef.current;if(el)el.scrollTop=el.scrollHeight;},[msgs,busy]);
  useEffect(()=>{if(!showFilters)return;_shtOpen++;document.body.classList.add("sheet-open");return()=>{_shtOpen=Math.max(0,_shtOpen-1);if(_shtOpen===0)document.body.classList.remove("sheet-open")}},[showFilters]);
  // ---- small render helpers ----
  const tile=(label,val,col)=>o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:col,marginTop:4},children:val})]});
  const section=(title,body)=>o("div",{style:{marginTop:16},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.2,marginBottom:9},children:title.toUpperCase()}),body]});
  const empty=txt=>t("div",{style:{padding:"18px 0",textAlign:"center",color:c.tm,fontSize:12.5,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:txt});
  const bubble=(m,i)=>m.role==="user"
    ?t("div",{key:i,style:{alignSelf:"flex-end",maxWidth:"85%",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:"14px 14px 4px 14px",padding:"9px 12px",fontSize:13,lineHeight:1.45,whiteSpace:"pre-wrap"},children:m.text})
    :t("div",{key:i,style:{alignSelf:"flex-start",maxWidth:"90%",background:c.sfg,border:`1px solid ${c.brs}`,color:c.tx,borderRadius:"14px 14px 14px 4px",padding:"9px 12px",fontSize:13,lineHeight:1.5,whiteSpace:"pre-wrap"},children:m.text});
  const cardRows=Object.entries(stats.cardMap).sort((a,b)=>b[1]-a[1]);
  const acctRows=Object.entries(stats.acctMap).sort((a,b)=>b[1]-a[1]);
  const inp={background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:"var(--tf)",boxSizing:"border-box"};

  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Explore "+rng.short}),onBack:onClose}),
    t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,letterSpacing:.5,textAlign:"center",marginBottom:16},children:"Search · filters · insights · ask AI"}),
    o("div",{children:[
      o("div",{className:"f",style:{gap:6},children:[{id:"search",l:"🔍 Search"},{id:"insights",l:"📊 Insights"},{id:"ai",l:"🤖 Ask AI"}].map(tb=>t("button",{key:tb.id,onClick:()=>sTab(tb.id),className:"f1 act95 tr",style:{padding:"8px 0",background:tab===tb.id?c.ac:c.sf,color:tab===tb.id?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:10,fontSize:12,fontWeight:tab===tb.id?600:500},children:tb.l}))}),

      tab==="search"&&o("div",{style:{marginTop:12},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          t("input",{type:"search",value:q,onChange:e=>sQ(e.target.value),placeholder:"Search "+rng.short+"…",style:{...inp,flex:1}}),
          o("button",{onClick:()=>sShowFilters(!showFilters),className:"act95 tr f ia jc",style:{padding:"0 12px",height:38,background:showFilters||activeFilters?c.ac+"1f":c.sf,border:`1px solid ${activeFilters?c.ac:c.brs}`,borderRadius:10,color:activeFilters?c.ac:c.td,fontSize:12,fontWeight:600,gap:6,flexShrink:0},children:["Filters",activeFilters?t("span",{style:{fontFamily:'var(--nf)',fontSize:10,background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:999,padding:"1px 6px"},children:activeFilters}):null]})
        ]}),
        showFilters&&createPortal(t("div",{className:"fx f iend",style:{inset:0,top:"var(--hdr-h)",background:"rgba(0,0,0,.6)",color:c.tx,zIndex:45,zoom:"var(--fz)"},onClick:()=>sShowFilters(false),children:
          o("div",{onClick:e=>e.stopPropagation(),className:"w100",style:{maxWidth:AW,margin:"0 auto",maxHeight:"85vh",display:"flex",flexDirection:"column",background:c.sfg,borderTopLeftRadius:24,borderTopRightRadius:24,borderTop:`1px solid ${c.br}`,boxSizing:"border-box",overflow:"hidden"},children:[
            t("div",{style:{width:40,height:4,margin:"12px auto 2px",borderRadius:999,background:c.br,flexShrink:0}}),
            o("div",{className:"f ia jb",style:{padding:"10px 20px 12px",flexShrink:0},children:[
              t("div",{style:{fontFamily:c.hf,fontSize:19,color:c.tx},children:"Filters"}),
              t("button",{onClick:()=>sShowFilters(false),className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(X,{size:14,color:c.tx})}),
            ]}),
            o("div",{style:{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"0 20px"},children:[
              o("div",{children:[
                t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"PERIOD"}),
                o("div",{className:"f",style:{gap:6},children:[
                  t("button",{onClick:()=>sDateMode("month"),className:"f1 act95 tr",style:{padding:"7px 0",background:dateMode==="month"?c.ac:c.sf2,color:dateMode==="month"?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:9,fontSize:11.5,fontWeight:dateMode==="month"?600:500},children:monthShort}),
                  t("button",{onClick:useCustomRange,className:"f1 act95 tr",style:{padding:"7px 0",background:dateMode==="custom"?c.ac:c.sf2,color:dateMode==="custom"?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:9,fontSize:11.5,fontWeight:dateMode==="custom"?600:500},children:"Custom range"})
                ]}),
                dateMode==="custom"&&o("div",{style:{marginTop:8},children:[
                  o("div",{className:"f ia",style:{gap:8},children:[
                    o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"FROM"}),t("input",{type:"date",value:custFrom,max:custTo||undefined,onChange:e=>sCustFrom(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px",color:c.tx,fontSize:12.5,fontFamily:"var(--tf)",outline:"none",boxSizing:"border-box",colorScheme:c.dk?"dark":"light"}})]}),
                    o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"TO"}),t("input",{type:"date",value:custTo,min:custFrom||undefined,onChange:e=>sCustTo(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px",color:c.tx,fontSize:12.5,fontFamily:"var(--tf)",outline:"none",boxSizing:"border-box",colorScheme:c.dk?"dark":"light"}})]})
                  ]}),
                  custFrom&&custTo&&new Date(custFrom)>new Date(custTo)&&t("div",{style:{fontSize:11,color:c.co,marginTop:7},children:"Start date must be on or before the end date."})
                ]})
              ]}),
              o("div",{className:"f",style:{gap:6,marginTop:10},children:[{id:"all",l:"All"},{id:"expense",l:"Expense"},{id:"income",l:"Income"}].map(tp=>t("button",{key:tp.id,onClick:()=>sTyp(tp.id),className:"f1 act95 tr",style:{padding:"7px 0",background:typ===tp.id?c.ac:c.sf2,color:typ===tp.id?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:9,fontSize:11.5,fontWeight:typ===tp.id?600:500},children:tp.l}))}),
              stats.cats.length>0&&o("div",{style:{marginTop:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"CATEGORY"}),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:stats.cats.map(([id])=>{const ct=co(id)||{},on=fCats.has(id);return t("button",{key:id,onClick:()=>toggleCat(id),className:"act95 tr",style:{padding:"5px 10px",background:on?c.ac+"25":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:999,fontSize:11,color:on?c.ac:c.td,whiteSpace:"nowrap"},children:(ct.emoji||"•")+" "+(ct.label||id)})})})]}),
              o("div",{style:{marginTop:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"AMOUNT RANGE"}),o("div",{className:"f ia",style:{gap:8},children:[t("input",{type:"number",inputMode:"decimal",value:amin,onChange:e=>sAmin(e.target.value),placeholder:"Min",style:{...inp,flex:1,padding:"8px 10px"}}),t("span",{style:{color:c.tm,fontSize:12},children:"–"}),t("input",{type:"number",inputMode:"decimal",value:amax,onChange:e=>sAmax(e.target.value),placeholder:"Max",style:{...inp,flex:1,padding:"8px 10px"}})]})]}),
              (cards||[]).length>0&&o("div",{style:{marginTop:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"CARD"}),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:(cards||[]).map(cd=>{const on=fCard===cd.id;return t("button",{key:cd.id,onClick:()=>sFCard(on?"":cd.id),className:"act95 tr",style:{padding:"5px 10px",background:on?c.gd+"30":c.sf2,border:`1px solid ${on?c.gd:c.brs}`,borderRadius:999,fontSize:11,color:on?c.gd:c.td,whiteSpace:"nowrap"},children:cd.name+(cd.last4?" ····"+cd.last4:"")})})})]}),
              (accounts||[]).length>0&&o("div",{style:{marginTop:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"ACCOUNT"}),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:(accounts||[]).map(ac=>{const on=fAcct===ac.id;return t("button",{key:ac.id,onClick:()=>sFAcct(on?"":ac.id),className:"act95 tr",style:{padding:"5px 10px",background:on?c.ac+"25":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:999,fontSize:11,color:on?c.ac:c.td,whiteSpace:"nowrap"},children:(ac.emoji||"🏦")+" "+ac.name})})})]}),
              o("div",{style:{marginTop:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:7},children:"SORT BY"}),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:[{id:"date-desc",l:"Newest"},{id:"date-asc",l:"Oldest"},{id:"amt-desc",l:"Highest"},{id:"amt-asc",l:"Lowest"}].map(so=>t("button",{key:so.id,onClick:()=>sSort(so.id),className:"act95 tr",style:{padding:"5px 12px",background:sort===so.id?c.ac+"25":c.sf2,border:`1px solid ${sort===so.id?c.ac:c.brs}`,borderRadius:999,fontSize:11,color:sort===so.id?c.ac:c.td},children:so.l}))})]}),
              activeFilters>0&&t("button",{onClick:clearFilters,className:"act95 tr",style:{marginTop:12,marginBottom:16,width:"100%",padding:"8px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:12},children:"Clear filters"})
            ]}),
            o("div",{style:{padding:"10px 20px",paddingBottom:"max(env(safe-area-inset-bottom),14px)",flexShrink:0,borderTop:`1px solid ${c.brs}`},children:
              t("button",{onClick:()=>sShowFilters(false),className:"w100 act98 tr",style:{padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:results.length+" result"+(results.length===1?"":"s")+" — Done"})
            }),
          ]})
        }),document.body),
        o("div",{className:"f ia jb",style:{marginTop:14,marginBottom:8},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:results.length+" RESULT"+(results.length===1?"":"S")}),
          o("div",{className:"f ia",style:{gap:8},children:[resSum.spend>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co},children:"−"+fs(resSum.spend,cur)}),resSum.income>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt},children:"+"+fs(resSum.income,cur)})]})
        ]}),
        results.length===0
          ?t("div",{style:{padding:"28px 0",textAlign:"center",background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,color:c.tm,fontSize:13},children:monthTx.length?"No matching transactions":"No transactions in this period"})
          :t("button",{onClick:()=>onFlt&&onFlt({title:rng.label+(activeFilters>0?" (filtered)":""),items:results}),className:"w100 act98 tr f ia jb",style:{padding:"13px 14px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,gap:10},children:o("div",{className:"f ia jb",style:{width:"100%",gap:10},children:[
              o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[
                t("div",{style:{width:32,height:32,borderRadius:9,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Srch,{size:14,color:c.ac})}),
                o("div",{style:{textAlign:"left",minWidth:0},children:[t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:"View "+results.length+" transaction"+(results.length===1?"":"s")}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,marginTop:1},children:"Tap to browse, sort & export"})]})
              ]}),
              t(CR,{size:16,color:c.tm})
            ]})})
      ]}),

      tab==="insights"&&o("div",{style:{marginTop:12},children:[
        o("div",{className:"g g2",style:{gap:8},children:[
          tile("SPENT",fm(stats.spend,cur),c.co),
          tile("INCOME",fm(stats.income,cur),c.mt),
          tile("NET",(stats.income-stats.spend>=0?"+":"−")+fm(Math.abs(stats.income-stats.spend),cur),stats.income-stats.spend>=0?c.mt:c.co),
          tile("DAILY AVG",fm(stats.dailyAvg,cur),c.tx)
        ]}),
        stats.income>0&&o("div",{style:{marginTop:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px"},className:"f ia jb",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"SAVINGS RATE"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:stats.savings>0?c.mt:c.co},children:Math.round(stats.savings*100)+"%"})]}),
        section("Where it went",stats.cats.length===0?empty("No spending yet"):o("div",{style:{display:"flex",flexDirection:"column",gap:8},children:stats.cats.slice(0,8).map(([id,v])=>{const ct=co(id)||{},pct=stats.spend>0?v/stats.spend:0;return o("div",{key:id,children:[o("div",{className:"f ia jb",style:{marginBottom:4},children:[o("div",{className:"f ia",style:{gap:7,minWidth:0},children:[t("span",{style:{fontSize:14},children:ct.emoji||"•"}),t("span",{className:"tru",style:{fontSize:12.5,color:c.tx},children:ct.label||id})]}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(v,cur)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:Math.round(pct*100)+"%"})]})]}),t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:Math.max(3,pct*100)+"%",height:"100%",background:c.ac,borderRadius:999}})})]})})})),
        section("By card",cardRows.length===0?empty("No card spending"):o("div",{style:{display:"flex",flexDirection:"column",gap:6},children:cardRows.map(([id,v])=>{const cd=(cards||[]).find(x=>x.id===id)||{};return o("div",{key:id,className:"f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px"},children:[o("div",{className:"f ia",style:{gap:8,minWidth:0},children:[t(Wallet,{size:14,color:c.gd}),t("span",{className:"tru",style:{fontSize:12.5,color:c.tx},children:(cd.name||"Card")+(cd.last4?" ····"+cd.last4:"")})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx,flexShrink:0},children:fm(v,cur)})]})})})),
        section("By account",acctRows.length===0?empty("No account spending"):o("div",{style:{display:"flex",flexDirection:"column",gap:6},children:acctRows.map(([id,v])=>{const ac=(accounts||[]).find(x=>x.id===id)||{};return o("div",{key:id,className:"f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px"},children:[o("div",{className:"f ia",style:{gap:8,minWidth:0},children:[t("span",{style:{fontSize:15},children:ac.emoji||"🏦"}),t("span",{className:"tru",style:{fontSize:12.5,color:c.tx},children:ac.name||"Account"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx,flexShrink:0},children:fm(v,cur)})]})})})),
        stats.biggest&&section("Biggest expense",t("button",{onClick:()=>onTx(stats.biggest),className:"w100 act98 tr f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"11px 12px",gap:8,textAlign:"left"},children:[o("div",{className:"f ia",style:{gap:9,minWidth:0},children:[t("span",{style:{fontSize:16},children:(co(stats.biggest.category)||{}).emoji||"💸"}),o("div",{style:{minWidth:0},children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:stats.biggest.merchant||stats.biggest.payee||stats.biggest.note||(co(stats.biggest.category)||{}).label||"Expense"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,marginTop:2},children:new Date(stats.biggest.date).toLocaleDateString("en-US",{day:"numeric",month:"short"})})]})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.co,flexShrink:0},children:"−"+fm(netAmt(stats.biggest),cur)})]}))
      ]}),

      tab==="ai"&&o("div",{style:{marginTop:12},children:[
        msgs.length>0&&o("div",{className:"f ia jb",style:{marginBottom:8},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:msgs.length+" MESSAGE"+(msgs.length===1?"":"S")}),
          t("button",{onClick:()=>{sMsgs([]);sAiErr("")},className:"act95 tr f ia jc",style:{gap:4,padding:"4px 10px",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:999,fontSize:11,color:c.tm},children:[t(Trash2,{size:11,color:c.tm}),"Clear chat"]})
        ]}),
        o("div",{ref:scrollRef,style:{maxHeight:300,overflowY:"auto",display:"flex",flexDirection:"column",gap:10,padding:"2px 2px"},children:[
          msgs.length===0&&o("div",{style:{padding:"4px 2px"},children:[
            o("div",{className:"f ia",style:{gap:8,marginBottom:12},children:[t("div",{style:{width:30,height:30,borderRadius:9,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Sparkles,{size:15,color:c.ac})}),t("div",{style:{fontSize:13,color:c.td,lineHeight:1.4},children:"Ask anything about "+rng.short+"'s money."})]}),
            o("div",{className:"f",style:{flexWrap:"wrap",gap:6},children:SUGG.map(sg=>t("button",{key:sg,onClick:()=>ask(sg),className:"act95 tr",style:{padding:"7px 11px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:11.5,color:c.td,textAlign:"left"},children:sg}))})
          ]}),
          ...msgs.map((m,i)=>bubble(m,i)),
          busy&&t("div",{style:{alignSelf:"flex-start",fontFamily:'var(--nf)',fontSize:11,color:c.tm,padding:"2px 4px"},children:"thinking…"})
        ]}),
        aiErr&&t("div",{style:{marginTop:8,fontSize:12,color:c.co,background:c.co+"14",border:`1px solid ${c.co}30`,borderRadius:10,padding:"9px 11px",lineHeight:1.4},children:aiErr}),
        o("form",{onSubmit:e=>{e.preventDefault();ask();},className:"f ia",style:{gap:8,marginTop:10},children:[
          t("input",{value:input,onChange:e=>sInput(e.target.value),placeholder:"Ask about "+rng.short+"…",style:{...inp,flex:1,padding:"11px 12px"}}),
          t("button",{type:"submit",disabled:busy||!input.trim(),className:"act95 tr f ia jc",style:{width:40,height:40,background:input.trim()&&!busy?c.ac:c.sf2,border:"none",borderRadius:10,color:input.trim()&&!busy?(c.onAc||"#0a0a0a"):c.tm,flexShrink:0},children:t(Send,{size:16})})
        ]}),
        msgs.length===0&&t("div",{style:{marginTop:8,fontSize:10.5,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.3,lineHeight:1.4},children:"Uses your AI key from Settings. Answers cover the selected period only."})
      ]})
    ]})
  ]});
}
