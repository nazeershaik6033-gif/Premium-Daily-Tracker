// === STATEMENT IMPORTS (everything logged from the Statement Analyzer) ===
function StmtImports({data,onClose,onTx}){
  const{expenses,accounts,currency}=data;const cards=data.cards||[];
  const[q,sQ]=useState("");
  const[fromD,sFromD]=useState("");
  const[toD,sToD]=useState("");
  const[impFromD,sImpFromD]=useState("");
  const[impToD,sImpToD]=useState("");
  const[amtMin,sAmtMin]=useState("");
  const[amtMax,sAmtMax]=useState("");
  const[srcFilter,sSrcFilter]=useState(null);
  const[monthFilter,sMonthFilter]=useState(null);
  const[showFilters,sShowFilters]=useState(false);
  const items=useMemo(()=>expenses.filter(e=>e.source==="statement").sort((a,b)=>b.date-a.date),[expenses]);
  const availMonths=useMemo(()=>{const seen=new Set();const arr=[];for(const e of items){const k=new Date(e.date).toLocaleDateString("en-US",{month:"long",year:"numeric"});if(!seen.has(k)){seen.add(k);arr.push(k)}}return arr},[items]);
  const filtered=useMemo(()=>{
    const ql=q.trim().toLowerCase();
    const minA=parseFloat(amtMin),maxA=parseFloat(amtMax);
    const fromTs=fromD?new Date(fromD+"T00:00:00").getTime():null;
    const toTs=toD?new Date(toD+"T23:59:59").getTime():null;
    const impFromTs=impFromD?new Date(impFromD+"T00:00:00").getTime():null;
    const impToTs=impToD?new Date(impToD+"T23:59:59").getTime():null;
    return items.filter(e=>{
      if(fromTs!=null&&e.date<fromTs)return false;
      if(toTs!=null&&e.date>toTs)return false;
      if(impFromTs!=null&&(e.createdAt==null||e.createdAt<impFromTs))return false;
      if(impToTs!=null&&(e.createdAt==null||e.createdAt>impToTs))return false;
      if(!isNaN(minA)&&e.amount<minA)return false;
      if(!isNaN(maxA)&&e.amount>maxA)return false;
      if(srcFilter){if(srcFilter.type==="card"&&e.cardId!==srcFilter.id)return false;if(srcFilter.type==="account"&&e.accountId!==srcFilter.id)return false}
      if(monthFilter){const k=new Date(e.date).toLocaleDateString("en-US",{month:"long",year:"numeric"});if(k!==monthFilter)return false}
      if(ql){const hay=((e.merchant||"")+" "+(e.note||"")).toLowerCase();if(!hay.includes(ql))return false}
      return true;
    });
  },[items,q,fromD,toD,impFromD,impToD,amtMin,amtMax,srcFilter,monthFilter]);
  const hasFilters=!!(q.trim()||fromD||toD||impFromD||impToD||amtMin||amtMax||srcFilter||monthFilter);
  const clearFilters=()=>{sQ("");sFromD("");sToD("");sImpFromD("");sImpToD("");sAmtMin("");sAmtMax("");sSrcFilter(null);sMonthFilter(null)};
  const total=filtered.reduce((s,e)=>s+(e.amount||0),0);
  const groups=useMemo(()=>{const m={};for(const e of filtered){const k=new Date(e.date).toLocaleDateString("en-US",{month:"long",year:"numeric"});(m[k]=m[k]||[]).push(e)}return Object.entries(m)},[filtered]);
  const exportTitle=`Statement Imports${hasFilters?" (filtered)":""}`;
  const Row=({e})=>{
    const cat=co(e.category);
    const acc=accounts?.find(a=>a.id===e.accountId);
    const card=cards.find(cr=>cr.id===e.cardId);
    const sub=card?`💳 ${card.name}`:acc?.name||"";
    const exactDate=new Date(e.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"});
    const loggedAt=e.createdAt?new Date(e.createdAt).toLocaleString("en-US",{day:"numeric",month:"short",year:"numeric",hour:"numeric",minute:"2-digit"}):null;
    return o("button",{onClick:()=>onTx(e),className:"w100 f ia trc",style:{padding:"14px 16px",gap:12,background:"transparent",border:"none",textAlign:"left"},children:[
      t("div",{style:{width:40,height:40,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:cat.emoji}),
      o("div",{className:"f1 tl minw0",children:[
        o("div",{className:"f ia minw0",style:{gap:6},children:[t("div",{className:"tru minw0",style:{fontSize:15,fontWeight:500},children:e.merchant||e.note||cat.label}),e.stmtChecked&&t(StmtTick,{key:"vt"})]}),
        t("div",{className:"tru",style:{color:c.tm,fontSize:12,marginTop:2},children:exactDate+(sub?" · "+sub:"")+(e.subcategory?" · "+e.subcategory:"")}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:loggedAt?c.td:c.tm,marginTop:3,fontStyle:loggedAt?"normal":"italic"},children:loggedAt?"Imported "+loggedAt:"Import time not recorded"}),
        e.stmtVerified&&t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.mt,marginTop:2,letterSpacing:.3},children:"✓ Checked against the statement photo"})
      ]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:500,color:c.tx,flexShrink:0},children:"−"+fm(e.amount,e.currency||currency)})
    ]})
  };
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Statement Imports"}),onBack:onClose}),
    items.length===0?t(ES,{title:t("em",{children:"no imports yet"}),subtitle:"Transactions you log from the Statement Analyzer appear here — tagged STMT — so you can review them even when they're backdated to an earlier month."}):o(Fragment,{children:[
      o("div",{style:{background:`linear-gradient(135deg,${c.ac}1f 0%,${c.sfg} 60%)`,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:hasFilters?"FILTERED TOTAL":"IMPORTED EXPENSES"}),
        t("div",{style:{fontFamily:"var(--nf)",fontSize:32,fontWeight:300,marginTop:4,color:c.tx,letterSpacing:-1,lineHeight:1},children:fm(total,currency)}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,marginTop:10},children:`${filtered.length} of ${items.length} transaction${items.length===1?"":"s"} logged from statements`})
      ]}),
      o("div",{style:{marginBottom:14},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          o("div",{className:"f1 f ia",style:{gap:8,background:c.sfg,border:`1px solid ${q?c.ac+"66":c.brs}`,borderRadius:12,padding:"11px 13px",minWidth:0},children:[t(Srch,{size:15,color:q?c.ac:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search merchant or note…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)',minWidth:0}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:13})})]}),
          t("button",{onClick:()=>sShowFilters(v=>!v),className:"act95 tr f ia jc",style:{gap:6,padding:"0 16px",flexShrink:0,background:showFilters||hasFilters?c.ac:c.sf2,color:showFilters||hasFilters?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${showFilters||hasFilters?c.ac:c.brs}`,borderRadius:12,fontSize:13,fontWeight:600},children:"Filters"+(hasFilters?" •":"")})
        ]}),
        showFilters&&o("div",{style:{marginTop:10,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:12},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"TRANSACTION DATE"}),
          o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"FROM"}),t("input",{type:"date",value:fromD,max:toD||undefined,onChange:e=>sFromD(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]}),
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"TO"}),t("input",{type:"date",value:toD,min:fromD||undefined,onChange:e=>sToD(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]})
          ]}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"IMPORT DATE (WHEN YOU LOGGED IT)"}),
          o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"FROM"}),t("input",{type:"date",value:impFromD,max:impToD||undefined,onChange:e=>sImpFromD(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]}),
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"TO"}),t("input",{type:"date",value:impToD,min:impFromD||undefined,onChange:e=>sImpToD(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]})
          ]}),
          (impFromD||impToD)&&t("div",{style:{fontSize:10.5,color:c.tm,marginBottom:10,lineHeight:1.4},children:"Imports logged before this feature shipped have no recorded import time, so they're excluded when this filter is set."}),
          availMonths.length>1&&o("div",{style:{marginBottom:12},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"MONTH"}),
            o("div",{className:"f sx",style:{gap:6,overflowX:"auto"},children:[
              t("button",{onClick:()=>sMonthFilter(null),className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:!monthFilter?c.ac:c.sf2,border:`1px solid ${!monthFilter?c.ac:c.brs}`,borderRadius:999,fontSize:11.5,color:!monthFilter?"#0a0a0a":c.td,fontWeight:!monthFilter?700:400,whiteSpace:"nowrap"},children:"All"}),
              ...availMonths.map(mk=>{const on=monthFilter===mk;return t("button",{key:mk,onClick:()=>sMonthFilter(on?null:mk),className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:on?c.mt+"26":c.sf2,border:`1px solid ${on?c.mt:c.brs}`,borderRadius:999,fontSize:11.5,color:on?c.mt:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:mk})})
            ]})
          ]}),
          o("div",{className:"f ia",style:{gap:8,marginBottom:12},children:[
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"MIN AMOUNT"}),t("input",{value:amtMin,inputMode:"decimal",onChange:e=>sAmtMin(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--nf)',boxSizing:"border-box"}})]}),
            o("div",{className:"f1",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:5},children:"MAX AMOUNT"}),t("input",{value:amtMax,inputMode:"decimal",onChange:e=>sAmtMax(e.target.value.replace(/[^\d.]/g,"")),placeholder:"Any",style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--nf)',boxSizing:"border-box"}})]})
          ]}),
          (accounts.length>0||cards.length>0)&&o("div",{style:{marginBottom:hasFilters?12:0},children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"ACCOUNT / CARD"}),
            o("div",{className:"f sx",style:{gap:6,overflowX:"auto"},children:[
              t("button",{onClick:()=>sSrcFilter(null),className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:!srcFilter?c.ac:c.sf2,border:`1px solid ${!srcFilter?c.ac:c.brs}`,borderRadius:999,fontSize:11.5,color:!srcFilter?"#0a0a0a":c.td,fontWeight:!srcFilter?700:400,whiteSpace:"nowrap"},children:"All"}),
              ...accounts.map(a=>{const on=srcFilter&&srcFilter.type==="account"&&srcFilter.id===a.id;return t("button",{key:a.id,onClick:()=>sSrcFilter(on?null:{type:"account",id:a.id}),className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:on?c.mt+"26":c.sf2,border:`1px solid ${on?c.mt:c.brs}`,borderRadius:999,fontSize:11.5,color:on?c.mt:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:(a.emoji?a.emoji+" ":"")+a.name})}),
              ...cards.map(cr=>{const on=srcFilter&&srcFilter.type==="card"&&srcFilter.id===cr.id;return t("button",{key:cr.id,onClick:()=>sSrcFilter(on?null:{type:"card",id:cr.id}),className:"act95 tr",style:{flexShrink:0,padding:"6px 12px",background:on?c.mt+"26":c.sf2,border:`1px solid ${on?c.mt:c.brs}`,borderRadius:999,fontSize:11.5,color:on?c.mt:c.td,fontWeight:on?600:400,whiteSpace:"nowrap"},children:"💳 "+cr.name})})
            ]})
          ]}),
          hasFilters&&t("button",{onClick:clearFilters,className:"w100 act95 tr",style:{padding:"9px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,color:c.co,fontSize:12,fontWeight:500},children:"Clear all filters"})
        ]})
      ]}),
      filtered.length>0&&o("div",{className:"f ia noprint",style:{gap:8,marginBottom:14},children:[
        t("button",{onClick:()=>exportTxnsPdf(exportTitle,filtered,accounts,currency),className:"act90 trt f ia jc f1",style:{gap:6,padding:"11px 0",background:c.ac,border:"none",borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:(c.onAc||"#0a0a0a"),fontWeight:600,letterSpacing:.5},children:[t(Dl,{size:13,color:"#0a0a0a"}),"PDF"]}),
        t("button",{onClick:()=>exportTxnsImage(exportTitle,filtered,accounts,currency),className:"act90 trt f ia jc f1",style:{gap:6,padding:"11px 0",background:c.sf3||c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:12,fontFamily:'var(--nf)',color:c.tx,fontWeight:600,letterSpacing:.5},children:[t(Dl,{size:13,color:c.tx}),"IMAGE"]})
      ]}),
      filtered.length===0?t("div",{style:{textAlign:"center",padding:"44px 20px",color:c.tm,fontSize:13},children:"No imports match these filters."}):groups.map(([label,arr])=>o("div",{key:label,style:{marginBottom:16},children:[
        o("div",{className:"f ia jb",style:{marginBottom:8},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:label.toUpperCase()}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(arr.reduce((s,e)=>s+(e.amount||0),0),currency)})
        ]}),
        o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,overflow:"hidden"},children:arr.map((e,i)=>o("div",{key:e.id,style:{borderBottom:i===arr.length-1?"none":`1px solid ${c.brs}`},children:t(Row,{e})}))})
      ]}))
    ]})
  ]})
}

