// === SEARCH ===
function SrchS({data,onClose,onTx,onView}){
  const[q,sQ]=useState("");const[dFrom,sDFrom]=useState("");const[dTo,sDTo]=useState("");const[tFrom,sTFrom]=useState("");const[tTo,sTTo]=useState("");const[txType,sTxType]=useState("all");
  const[fCats,sFCats]=useState(()=>new Set());const[fSubs,sFSubs]=useState(()=>new Set());
  const[fAcct,sFAcct]=useState("");const[fCard,sFCard]=useState("");const[payMode,sPayMode]=useState("all");
  const[fNW,sFNW]=useState("all");const[fReimb,sFReimb]=useState("all");const[fVerified,sFVerified]=useState("all");
  const[amin,sAmin]=useState("");const[amax,sAmax]=useState("");const[sort,sSort]=useState("date-desc");
  const[sheetOpen,sSheetOpen]=useState(false);const[subQ,sSubQ]=useState("");const[saveName,sSaveName]=useState("");
  const[saved,sSaved]=useState(()=>{try{return JSON.parse(localStorage.getItem("etp-search-saved")||"[]")}catch{return[]}});
  const persistSaved=(list)=>{sSaved(list);try{localStorage.setItem("etp-search-saved",JSON.stringify(list))}catch{}};
  const r=useRef(null);useEffect(()=>{setTimeout(()=>r.current?.focus(),100)},[]);
  const inpS={background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:"var(--tf)",boxSizing:"border-box",minWidth:0,width:"100%"};
  const toggleSet=(setter,cur,v)=>{const n=new Set(cur);n.has(v)?n.delete(v):n.add(v);setter(n);};
  const catOpts=useMemo(()=>{const m=new Map();for(const e of data.expenses){if(!e.category)continue;m.set(e.category,(m.get(e.category)||0)+1)}return[...m.entries()].sort((a,b)=>b[1]-a[1]).map(x=>x[0])},[data.expenses]);
  const subOpts=useMemo(()=>{if(fCats.size){const s=new Set();fCats.forEach(cid=>{(co(cid).subs||[]).forEach(x=>s.add(x))});return[...s]}const s=new Set();for(const e of data.expenses){if(e.subcategory)s.add(e.subcategory)}return[...s].sort()},[fCats,data.expenses]);
  const hasFilters=!!(q.trim()||dFrom||dTo||tFrom||tTo||txType!=="all"||fCats.size||fSubs.size||fAcct||fCard||payMode!=="all"||fNW!=="all"||fReimb!=="all"||fVerified!=="all"||amin!==""||amax!=="");
  const activeFilters=(dFrom||dTo?1:0)+(tFrom||tTo?1:0)+(fCats.size?1:0)+(fSubs.size?1:0)+(fAcct?1:0)+(fCard?1:0)+(payMode!=="all"?1:0)+(fNW!=="all"?1:0)+(fReimb!=="all"?1:0)+(fVerified!=="all"?1:0)+((amin!==""||amax!=="")?1:0)+(sort!=="date-desc"?1:0);
  const res=useMemo(()=>{if(!hasFilters)return[];const p=q.trim().toLowerCase();const fs=dFrom?new Date(dFrom).getTime():0;const fe=dTo?new Date(dTo).getTime()+864e5:Infinity;const amn=amin!==""?parseFloat(amin):null,amx=amax!==""?parseFloat(amax):null;const amtOf=e=>e.type==="expense"?netAmt(e):(e.amount||0);const list=data.expenses.filter(e=>{
    if(e.date<fs||e.date>=fe)return false;
    if(tFrom||tTo){if(!e.hasTime)return false;const m=new Date(e.date).getHours()*60+new Date(e.date).getMinutes();const toM=h=>{const[a,b]=h.split(":").map(Number);return a*60+b};const a=tFrom?toM(tFrom):0,b=tTo?toM(tTo):1439;if(a<=b?(m<a||m>b):(m<a&&m>b))return false}
    if(txType==="expense"&&e.type!=="expense")return false;
    if(txType==="income"&&e.type!=="income")return false;
    if(fCats.size&&!fCats.has(e.category))return false;
    if(fSubs.size&&!fSubs.has(e.subcategory||""))return false;
    if(fAcct&&e.accountId!==fAcct)return false;
    if(fCard&&e.cardId!==fCard)return false;
    if(payMode==="card"&&!e.cardId)return false;
    if(payMode==="account"&&e.cardId)return false;
    if(fNW!=="all"){if(e.type!=="expense")return false;if(nwOf(e)!==fNW)return false}
    if(fReimb!=="all"){const isExp=e.type==="expense";if(fReimb==="pending"&&!(isExp&&e.reimbursable&&!e.reimbursedBy))return false;if(fReimb==="done"&&!(isExp&&e.reimbursable&&e.reimbursedBy))return false;if(fReimb==="none"&&(!isExp||e.reimbursable))return false;
      if(fReimb==="refunded"&&!(isExp&&e.refunded))return false;if(fReimb==="refundPending"&&!(isExp&&e.refundPending&&!e.reimbursedBy))return false}
    if(fVerified==="yes"&&!e.stmtChecked)return false;
    const amt=amtOf(e);if(amn!=null&&amt<amn)return false;if(amx!=null&&amt>amx)return false;
    if(p&&!((e.merchant||"").toLowerCase().includes(p)||(e.payee||"").toLowerCase().includes(p)||(e.note||"").toLowerCase().includes(p)||(e.subcategory||"").toLowerCase().includes(p)||(co(e.category).label||"").toLowerCase().includes(p)||(e.bank||"").toLowerCase().includes(p)||String(e.amount).includes(p)))return false;
    return true;
  });list.sort((a,b)=>sort==="date-asc"?a.date-b.date:sort==="amt-desc"?amtOf(b)-amtOf(a):sort==="amt-asc"?amtOf(a)-amtOf(b):b.date-a.date);return list.slice(0,200)},[q,data.expenses,dFrom,dTo,tFrom,tTo,txType,fCats,fSubs,fAcct,fCard,payMode,fNW,fReimb,fVerified,amin,amax,sort,hasFilters]);
  const invRes=useMemo(()=>{if(!q.trim())return[];const p=q.toLowerCase();return (data.investments||[]).filter(iv=>(iv.name||"").toLowerCase().includes(p)||(invType(iv.type).label||"").toLowerCase().includes(p)||(iv.note||"").toLowerCase().includes(p))},[q,data.investments]);
  const totals=useMemo(()=>res.reduce((s,e)=>({sum:s.sum+(e.type==="expense"?netAmt(e):(e.amount||0)),count:s.count+1}),{sum:0,count:0}),[res]);
  const clearFilters=()=>{sDFrom("");sDTo("");sTFrom("");sTTo("");sTxType("all");sFCats(new Set());sFSubs(new Set());sFAcct("");sFCard("");sPayMode("all");sFNW("all");sFReimb("all");sFVerified("all");sAmin("");sAmax("");sSort("date-desc")};
  const now=new Date(),mStart=new Date(now.getFullYear(),now.getMonth(),1),mEnd=new Date(now.getFullYear(),now.getMonth()+1,0);const ymd=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`;
  const snapshot=()=>({q,txType,dFrom,dTo,tFrom,tTo,fCats:[...fCats],fSubs:[...fSubs],fAcct,fCard,payMode,fNW,fReimb,fVerified,amin,amax,sort});
  const applySnap=(f)=>{sQ(f.q||"");sTxType(f.txType||"all");sDFrom(f.dFrom||"");sDTo(f.dTo||"");sTFrom(f.tFrom||"");sTTo(f.tTo||"");sFCats(new Set(f.fCats||[]));sFSubs(new Set(f.fSubs||[]));sFAcct(f.fAcct||"");sFCard(f.fCard||"");sPayMode(f.payMode||"all");sFNW(f.fNW||"all");sFReimb(f.fReimb||"all");sFVerified(f.fVerified||"all");sAmin(f.amin||"");sAmax(f.amax||"");sSort(f.sort||"date-desc")};
  const saveCurrent=()=>{const nm=saveName.trim();if(!nm||!hasFilters)return;persistSaved([{id:"s_"+Date.now(),name:nm,filters:snapshot()},...saved.filter(s=>s.name!==nm)]);sSaveName("")};
  const cards=data.cards||[],accounts=data.accounts||[];
  const chip=(label,on,onClick,accent)=>t("button",{key:label,onClick,className:"act95 tr",style:{padding:"5px 10px",background:on?(accent||c.ac)+"25":c.sf2,border:`1px solid ${on?(accent||c.ac):c.brs}`,borderRadius:999,fontSize:12,color:on?(accent||c.ac):c.td,whiteSpace:"nowrap"},children:label});
  const TYPE_OPTS=[{id:"all",l:"All"},{id:"expense",l:"Expense"},{id:"income",l:"Income"}];
  const seg=(opts,val,setter)=>o("div",{className:"f",style:{gap:6},children:opts.map(op=>t("button",{key:op.id,onClick:()=>setter(op.id),className:"f1 act95 tr",style:{padding:"7px 0",background:val===op.id?c.ac:c.sf2,color:val===op.id?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:9,fontSize:12,fontWeight:val===op.id?600:500,whiteSpace:"nowrap"},children:op.l}))});
  const secLbl=(txt)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:7},children:txt});
  const presets=[{l:"📅 This month",fn:()=>{sDFrom(ymd(mStart));sDTo(ymd(mEnd))}},{l:"🕓 To be reimbursed",fn:()=>{sFReimb("pending");sTxType("expense")}},{l:"✨ Wants this month",fn:()=>{sDFrom(ymd(mStart));sDTo(ymd(mEnd));sFNW("want");sTxType("expense")}},{l:"💰 Large ≥ "+fm(5000,data.currency),fn:()=>sAmin("5000")}];
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Search"}),onBack:onClose}),
    o("div",{className:"f ia",style:{gap:8},children:[
      o("div",{className:"f1 f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",minWidth:0},children:[t(Srch,{size:16,color:c.tm}),t("input",{ref:r,value:q,onChange:e=>sQ(e.target.value),placeholder:"Merchant, amount, category…",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--tf)'}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:14})})]}),
      o("button",{onClick:()=>sSheetOpen(true),className:"act95 tr f ia jc",style:{flexShrink:0,padding:"0 14px",height:46,background:activeFilters?c.ac+"1f":c.sfg,border:`1px solid ${activeFilters?c.ac:c.brs}`,borderRadius:12,color:activeFilters?c.ac:c.td,fontSize:12.5,fontWeight:600,gap:6},children:["⚙ Filters",activeFilters?t("span",{style:{fontFamily:'var(--nf)',fontSize:12,background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:999,padding:"1px 6px"},children:activeFilters}):null]}),
    ]}),
    o("div",{className:"f",style:{gap:4,padding:4,marginTop:12,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:TYPE_OPTS.map(op=>t("button",{key:op.id,onClick:()=>sTxType(op.id),className:"act95 tr f ia jc",style:{flex:1,padding:"9px 0",background:txType===op.id?(c.aurora?c.ac+"24":c.ac):"transparent",color:txType===op.id?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td,borderRadius:9,fontSize:12,fontWeight:txType===op.id?700:400,border:"none"},children:op.l}))}),
    o("div",{className:"f sx",style:{gap:6,marginTop:12,overflowX:"auto",paddingBottom:2},children:[
      ...presets.map(pr=>t("button",{key:pr.l,onClick:pr.fn,className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,color:c.td,whiteSpace:"nowrap"},children:pr.l})),
      ...saved.map(s=>o("div",{key:s.id,className:"f ia",style:{flexShrink:0,gap:2,padding:"6px 6px 6px 12px",background:c.ac+"1a",border:`1px solid ${c.ac}55`,borderRadius:999},children:[t("button",{onClick:()=>applySnap(s.filters),style:{background:"transparent",border:"none",color:c.ac,fontSize:12,fontWeight:600,whiteSpace:"nowrap",cursor:"pointer"},children:"⭑ "+s.name}),t("button",{onClick:()=>persistSaved(saved.filter(x=>x.id!==s.id)),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:"0 2px",cursor:"pointer"},children:t(X,{size:11})})]})),
    ]}),
    activeFilters>0&&o("div",{className:"f ia jb",style:{marginTop:10,gap:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:activeFilters+" filter"+(activeFilters===1?"":"s")+" active"}),t("button",{onClick:clearFilters,style:{background:"transparent",border:"none",color:c.ac,fontSize:12,fontFamily:'var(--nf)',fontWeight:600,cursor:"pointer"},children:"Clear all"})]}),
    sheetOpen&&createPortal(t("div",{className:"fx f iend",style:{inset:0,top:"var(--hdr-h)",background:"rgba(0,0,0,.6)",color:c.tx,zIndex:45,zoom:"var(--fz)"},onClick:()=>sSheetOpen(false),children:
      o("div",{onClick:e=>e.stopPropagation(),className:"w100",style:{maxWidth:AW,margin:"0 auto",maxHeight:"88vh",display:"flex",flexDirection:"column",background:c.sfg,borderTopLeftRadius:24,borderTopRightRadius:24,borderTop:`1px solid ${c.br}`,boxSizing:"border-box",overflow:"hidden"},children:[
        t("div",{style:{width:40,height:4,margin:"12px auto 2px",borderRadius:999,background:c.br,flexShrink:0}}),
        o("div",{className:"f ia jb",style:{padding:"10px 20px 12px",flexShrink:0},children:[t("div",{style:{fontFamily:c.hf,fontSize:19,color:c.tx},children:"Filters"}),t("button",{onClick:()=>sSheetOpen(false),className:"act90 trt",style:{width:32,height:32,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(X,{size:14,color:c.tx})})]}),
        o("div",{style:{flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch",padding:"0 20px"},children:[
          o("div",{children:[secLbl("Period"),o("div",{className:"f ia",style:{gap:8},children:[o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"From"}),t("input",{type:"date",value:dFrom,max:dTo||undefined,onChange:e=>sDFrom(e.target.value),style:{...inpS,width:"100%",colorScheme:c.dk?"dark":"light"}})]}),o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"TO"}),t("input",{type:"date",value:dTo,min:dFrom||undefined,onChange:e=>sDTo(e.target.value),style:{...inpS,width:"100%",colorScheme:c.dk?"dark":"light"}})]})]})]}),
          o("div",{children:[secLbl("Time of day"),o("div",{className:"f ia",style:{gap:8},children:[o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"From"}),t(TimeField,{value:tFrom,onChange:v=>sTFrom(v)})]}),o("label",{style:{flex:1,minWidth:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},children:"TO"}),t(TimeField,{value:tTo,onChange:v=>sTTo(v)})]})]}),(tFrom||tTo)&&t("div",{style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.4},children:(tFrom&&tTo&&tFrom>tTo?"Overnight range. ":"")+"Only entries that have a time are matched."})]}),
          o("div",{style:{marginTop:12},children:[secLbl("Type"),seg(TYPE_OPTS,txType,sTxType)]}),
          catOpts.length>0&&o("div",{style:{marginTop:12},children:[secLbl("Category"),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:catOpts.map(id=>{const ct=co(id)||{};return chip((ct.emoji||"•")+" "+(ct.label||id),fCats.has(id),()=>toggleSet(sFCats,fCats,id))})})]}),
          subOpts.length>0&&o("div",{style:{marginTop:12},children:[secLbl(fCats.size?"Subcategory":"Subcategory (all)"),subOpts.length>12&&t("input",{value:subQ,onChange:e=>sSubQ(e.target.value),placeholder:"Search subcategory…",style:{...inpS,width:"100%",marginBottom:7,fontFamily:'var(--nf)',fontSize:12}}),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:subOpts.filter(s=>!subQ.trim()||s.toLowerCase().includes(subQ.trim().toLowerCase())).map(s=>chip(s,fSubs.has(s),()=>toggleSet(sFSubs,fSubs,s)))})]}),
          o("div",{style:{marginTop:12},children:[secLbl("Payment mode"),seg([{id:"all",l:"Any"},{id:"account",l:"Account"},{id:"card",l:"Card"}],payMode,sPayMode)]}),
          accounts.length>0&&o("div",{style:{marginTop:12},children:[secLbl("Account"),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:accounts.map(ac=>chip((ac.emoji||"🏦")+" "+ac.name,fAcct===ac.id,()=>sFAcct(fAcct===ac.id?"":ac.id)))})]}),
          cards.length>0&&o("div",{style:{marginTop:12},children:[secLbl("Card"),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:cards.map(cd=>chip(cd.name+(cd.last4?" ····"+cd.last4:""),fCard===cd.id,()=>sFCard(fCard===cd.id?"":cd.id),c.gd))})]}),
          o("div",{style:{marginTop:12},children:[secLbl("Need / want"),seg([{id:"all",l:"Any"},{id:"need",l:"Need"},{id:"want",l:"Want"}],fNW,sFNW)]}),
          o("div",{style:{marginTop:12},children:[secLbl("Reimbursable · refunds"),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:[{id:"all",l:"Any"},{id:"pending",l:"To be reimbursed"},{id:"done",l:"Reimbursed"},{id:"none",l:"Not reimbursable"},{id:"refunded",l:"Refunded"},{id:"refundPending",l:"Refund pending"}].map(op=>chip(op.l,fReimb===op.id,()=>sFReimb(op.id)))})]}),
          o("div",{style:{marginTop:12},children:[secLbl("Statement verified"),seg([{id:"all",l:"Any"},{id:"yes",l:"Verified only"}],fVerified,sFVerified)]}),
          o("div",{style:{marginTop:12},children:[secLbl("Amount range"),o("div",{className:"f ia",style:{gap:8},children:[t("input",{type:"number",inputMode:"decimal",value:amin,onChange:e=>sAmin(e.target.value),placeholder:"Min",style:{...inpS,flex:1}}),t("span",{style:{color:c.tm,fontSize:12},children:"–"}),t("input",{type:"number",inputMode:"decimal",value:amax,onChange:e=>sAmax(e.target.value),placeholder:"Max",style:{...inpS,flex:1}})]})]}),
          o("div",{style:{marginTop:12},children:[secLbl("Sort by"),o("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:[{id:"date-desc",l:"Newest"},{id:"date-asc",l:"Oldest"},{id:"amt-desc",l:"Highest"},{id:"amt-asc",l:"Lowest"}].map(so=>chip(so.l,sort===so.id,()=>sSort(so.id)))})]}),
          o("div",{style:{marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[secLbl("Save this search"),o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:saveName,onChange:e=>sSaveName(e.target.value),placeholder:"Name…",style:{...inpS,flex:1}}),t("button",{onClick:saveCurrent,disabled:!saveName.trim()||!hasFilters,className:"act95 tr",style:{padding:"9px 14px",background:saveName.trim()&&hasFilters?c.ac:c.sf2,color:saveName.trim()&&hasFilters?(c.onAc||"#0a0a0a"):c.tm,border:"none",borderRadius:10,fontSize:12,fontWeight:600},children:"Save"})]})]}),
          activeFilters>0&&t("button",{onClick:clearFilters,className:"act95 tr",style:{marginTop:12,marginBottom:16,width:"100%",padding:"8px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:12},children:"Clear filters"}),
        ]}),
        o("div",{style:{padding:"10px 20px",paddingBottom:"max(env(safe-area-inset-bottom),14px)",flexShrink:0,borderTop:`1px solid ${c.brs}`},children:t("button",{onClick:()=>sSheetOpen(false),className:"w100 act98 tr",style:{padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:res.length+" result"+(res.length===1?"":"s")+" — Done"})}),
      ]})
    }),document.body),
    t("div", {
      style: { marginTop: 16 },
      children: hasFilters
        ? res.length === 0 && invRes.length === 0
          ? o("div", {
              style: { textAlign: "center", padding: "48px 0", color: c.tm, fontSize: 13 },
              children: q.trim() ? ['No matches for "', q, '"'] : "No transactions match these filters"
            })
          : o(Fragment, {
              children: [
                res.length > 0 &&
                  o(Fragment, {
                    children: [
                      o("div", {
                        style: {
                          position: "sticky",
                          top: 0,
                          zIndex: 3,
                          marginBottom: 12,
                          paddingTop: 2,
                          paddingBottom: 8,
                          background: c.bg
                        },
                        children: o("div", {
                          className: "f ia jb",
                          style: {
                            padding: "10px 14px",
                            background: c.sfg,
                            border: `1px solid ${c.brs}`,
                            borderRadius: 12
                          },
                          children: [
                            t("div", {
                              style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm, letterSpacing: 0.5 },
                              children:
                                totals.count +
                                " " +
                                (totals.count === 1 ? "Txn" : "Txns") +
                                (res.length >= 200 ? "+" : "")
                            }),
                            t("div", {
                              style: { fontFamily: "var(--nf)", fontSize: 13, fontWeight: 700, color: c.tx },
                              children: "Total " + fm(totals.sum, data.currency)
                            })
                          ]
                        })
                      }),
                      o("div", {
                        className: "f ia noprint",
                        style: { gap: 8, marginBottom: 12 },
                        children: [
                          t("button", {
                            onClick: () =>
                              exportTxnsXlsx(
                                "Search" + (q.trim() ? " " + q.trim() : ""),
                                res,
                                data.accounts,
                                data.currency
                              ),
                            className: "act90 trt f ia jc f1",
                            style: {
                              gap: 6,
                              padding: "11px 0",
                              background: c.ac,
                              border: "none",
                              borderRadius: 12,
                              fontSize: 12,
                              fontFamily: "var(--nf)",
                              color: c.onAc || "#0a0a0a",
                              fontWeight: 600,
                              letterSpacing: 0.5
                            },
                            children: [t(Dl, { size: 13, color: "#0a0a0a" }), "EXCEL"]
                          }),
                          t("button", {
                            onClick: () =>
                              exportTxnsPdf(
                                "Search" + (q.trim() ? " " + q.trim() : ""),
                                res,
                                data.accounts,
                                data.currency
                              ),
                            className: "act90 trt f ia jc f1",
                            style: {
                              gap: 6,
                              padding: "11px 0",
                              background: c.sf3,
                              border: `1px solid ${c.brs}`,
                              borderRadius: 12,
                              fontSize: 12,
                              fontFamily: "var(--nf)",
                              color: c.tx,
                              fontWeight: 600,
                              letterSpacing: 0.5
                            },
                            children: [t(Dl, { size: 13, color: c.tx }), "PDF"]
                          })
                        ]
                      }),
                      t("div", {
                        style: { background: c.sfg, borderRadius: 18, border: `1px solid ${c.brs}` },
                        children: res.map((e, i) =>
                          t(TX, {
                            ctx: "search",
                            key: e.id,
                            expense: e,
                            accounts: data.accounts,
                            cards: data.cards || [],
                            isLast: i === res.length - 1,
                            onClick: () => onTx(e)
                          })
                        )
                      })
                    ]
                  }),
                invRes.length > 0 &&
                  o("div", {
                    style: { marginTop: res.length > 0 ? 20 : 0 },
                    children: [
                      o("div", {
                        style: {
                          marginBottom: 12,
                          fontFamily: "var(--nf)",
                          fontSize: 12,
                          color: c.tm,
                          letterSpacing: 1
                        },
                        children: ["INVESTMENTS · ", invRes.length]
                      }),
                      t("div", {
                        style: {
                          background: c.sfg,
                          borderRadius: 18,
                          border: `1px solid ${c.brs}`,
                          overflow: "hidden"
                        },
                        children: invRes.map((iv, i) => {
                          const cur = invCurrent(iv),
                            pct = invGainPct(iv),
                            tp = invType(iv.type);
                          return o("button", {
                            key: iv.id,
                            onClick: () => {
                              onView && onView("investments");
                            },
                            className: "w100 f ia jb act95 trt",
                            style: {
                              padding: "12px 16px",
                              borderBottom: i === invRes.length - 1 ? "none" : `1px solid ${c.brs}`,
                              gap: 12
                            },
                            children: [
                              o("div", {
                                className: "f ia",
                                style: { gap: 12, minWidth: 0 },
                                children: [
                                  t("div", {
                                    style: {
                                      width: 38,
                                      height: 38,
                                      borderRadius: 11,
                                      background: c.sf2,
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontSize: 18,
                                      flexShrink: 0
                                    },
                                    children: iv.emoji || tp.emoji
                                  }),
                                  o("div", {
                                    className: "tl minw0",
                                    children: [
                                      t("div", {
                                        className: "tru",
                                        style: { fontSize: 14, fontWeight: 500 },
                                        children: iv.name
                                      }),
                                      t("div", {
                                        style: {
                                          fontSize: 12,
                                          color: c.tm,
                                          marginTop: 1,
                                          fontFamily: "var(--nf)"
                                        },
                                        children: tp.label
                                      })
                                    ]
                                  })
                                ]
                              }),
                              o("div", {
                                className: "trg",
                                style: { flexShrink: 0 },
                                children: [
                                  t("div", {
                                    style: { fontFamily: "var(--nf)", fontSize: 13, fontWeight: 500 },
                                    children: fm(cur, data.currency)
                                  }),
                                  t("div", {
                                    style: {
                                      fontFamily: "var(--nf)",
                                      fontSize: 12,
                                      color: pct >= 0 ? c.mt : c.co,
                                      marginTop: 1
                                    },
                                    children: (pct >= 0 ? "+" : "") + pct.toFixed(1) + "%"
                                  })
                                ]
                              })
                            ]
                          });
                        })
                      })
                    ]
                  })
              ]
            })
        : t("div", {
            style: { textAlign: "center", padding: "48px 0", color: c.tm, fontSize: 13 },
            children: "Type to search or set filters above"
          })
    })
  ]})}

