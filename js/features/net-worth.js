// === WEALTH (Net Worth over time) ===
// === QUARTERLY NET WORTH TRACKER ===
// One saved snapshot per quarter. Rows arrive prefilled from accounts/investments/cards but are
// fully editable so outside assets and debts can be typed in. History is what makes the trend real,
// so nothing is ever recomputed after the fact — a saved quarter keeps the numbers it was saved with.
function NWDelta({from,to,currency,suffix}){
  if(from==null)return null;
  const d=Math.round((to-from)*100)/100,pct=from!==0?(d/Math.abs(from))*100:0;
  const flat=d===0,up=d>0,col=flat?c.tm:up?c.mt:c.co;
  return o("span",{className:"f ia",style:{gap:4,fontFamily:'var(--nf)',fontSize:11,color:col},children:[
    flat?null:up?t(TrendingUp,{size:11}):t(TrendingDown,{size:11}),
    t("span",{children:flat?("FLAT"+(suffix?" "+suffix:"")):(up?"+":"−")+fs(Math.abs(d),currency)+(from!==0?` · ${up?"+":"−"}${Math.abs(pct).toFixed(1)}%`:"")+(suffix?" "+suffix:"")}),
  ]});
}
function NetWorth({data,persist,onClose}){
  const cur=data.currency||"₹";
  const snaps=useMemo(()=>nwSorted(data.netWorthSnapshots||[]),[data.netWorthSnapshots]);
  const[edit,sEdit]=useState(null);
  const[delId,sDelId]=useState(null);
  const[openId,sOpenId]=useState(null);
  const curQ=nwCurQKey();
  const logged=useMemo(()=>new Set(snaps.map(s=>s.qKey)),[snaps]);
  const latest=snaps[0]||null;
  const prev=snaps[1]||null;
  const yearAgo=latest?snaps.find(s=>s.qKey===nwQStep(latest.qKey,-4)):null;
  const series=useMemo(()=>nwSeries(snaps),[snaps]);

  const openEditor=(qKey)=>{
    const existing=snaps.find(s=>s.qKey===qKey);
    if(existing){sEdit({...existing,assets:(existing.assets||[]).map(r=>({...r})),liabilities:(existing.liabilities||[]).map(r=>({...r})),_isNew:false});return}
    const pre=nwPrefill(data);
    const qe=nwQEndDate(qKey),now=new Date();
    sEdit({id:"nw_"+uid(),qKey,date:(qe&&qe<now?qe:now).getTime(),assets:pre.assets,liabilities:pre.liabilities,note:"",createdAt:Date.now(),_isNew:true});
  };
  const saveEdit=()=>{
    if(!edit)return;
    const clean=rows=>(rows||[]).filter(r=>String(r.label||"").trim()!==""||Number(r.amount)).map(r=>({id:r.id||"nwr_"+uid(),label:String(r.label||"").trim()||"Untitled",amount:Math.round((Number(r.amount)||0)*100)/100,source:r.source||"custom",refId:r.refId||null}));
    const rec={id:edit.id,qKey:edit.qKey,date:edit.date||Date.now(),assets:clean(edit.assets),liabilities:clean(edit.liabilities),note:String(edit.note||"").trim()||null,createdAt:edit.createdAt||Date.now(),updatedAt:Date.now()};
    const others=(data.netWorthSnapshots||[]).filter(s=>s.id!==rec.id&&s.qKey!==rec.qKey);
    persist({netWorthSnapshots:[...others,rec]});
    sOpenId(rec.id);sEdit(null);
  };
  const doDelete=(id)=>{persist({netWorthSnapshots:(data.netWorthSnapshots||[]).filter(s=>s.id!==id)});sDelId(null);sOpenId(null)};

  const lblSty={fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5};
  const cardSty={background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginTop:16};

  // --- EDITOR ---
  if(edit){
    const upd=(kind,i,patch)=>sEdit(e=>({...e,[kind]:e[kind].map((r,j)=>j===i?{...r,...patch}:r)}));
    const addRow=kind=>sEdit(e=>({...e,[kind]:[...e[kind],{id:"nwr_"+uid(),label:"",amount:"",source:"custom"}]}));
    const delRow=(kind,i)=>sEdit(e=>({...e,[kind]:e[kind].filter((_,j)=>j!==i)}));
    const refresh=()=>sEdit(e=>({...e,...nwRefreshRows(e,data)}));
    const total=nwTotal(edit);
    const qOpts=(()=>{const out=[];let k=curQ;for(let i=0;i<12;i++){out.push(k);k=nwQStep(k,-1)}if(!out.includes(edit.qKey))out.unshift(edit.qKey);return out})();
    const inpSty={background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box"};
    const section=(kind,title,emoji,col)=>{
      const rows=edit[kind]||[];
      return o("div",{style:cardSty,children:[
        o("div",{className:"f ia jb",style:{marginBottom:12},children:[
          t("div",{style:lblSty,children:emoji+" "+title}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:col},children:fm(nwSum(rows),cur)}),
        ]}),
        rows.length===0&&t("div",{style:{fontSize:12,color:c.tm,marginBottom:10},children:kind==="assets"?"Nothing yet — add what you own.":"Nothing yet — add what you owe."}),
        t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:rows.map((r,i)=>o("div",{key:r.id||i,className:"f ia",style:{gap:6},children:[
          t("input",{type:"text",value:r.label||"",placeholder:kind==="assets"?"e.g. Gold, Property":"e.g. Home loan",onChange:ev=>upd(kind,i,{label:ev.target.value}),style:{...inpSty,flex:1,minWidth:0}}),
          o("div",{className:"f ia",style:{gap:4,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",width:118,flexShrink:0,boxSizing:"border-box"},children:[
            t("span",{style:{color:c.tm,fontFamily:'var(--nf)',fontSize:12},children:cur}),
            t("input",{type:"text",inputMode:"decimal",value:r.amount===0||r.amount?String(r.amount):"",placeholder:"0",onChange:ev=>upd(kind,i,{amount:ev.target.value.replace(/[^\d.]/g,"")}),style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--nf)'}}),
          ]}),
          t("button",{onClick:()=>delRow(kind,i),"aria-label":"Remove row",className:"act95 tr",style:{padding:"9px 8px",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tm,flexShrink:0,display:"flex",alignItems:"center"},children:t(Trash2,{size:13})}),
        ]}))}),
        t("button",{onClick:()=>addRow(kind),className:"w100 act95 trt f ia jc",style:{gap:6,marginTop:10,padding:"10px 0",background:c.sf2,border:`1px dashed ${c.br}`,borderRadius:11,color:c.td,fontSize:12.5},children:[t(Plus,{size:13}),t("span",{children:kind==="assets"?"Add asset":"Add liability"})]}),
      ]});
    };
    return o("div",{style:{padding:`8px ${GUT}px 48px`},className:"st",children:[
      t(SH,{title:t("em",{children:edit._isNew?"New Snapshot":"Edit Snapshot"}),onBack:()=>sEdit(null)}),
      o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:[
        t("div",{style:{...lblSty,marginBottom:8},children:"QUARTER"}),
        t("select",{value:edit.qKey,onChange:ev=>sEdit(e=>({...e,qKey:ev.target.value})),style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:"11px",color:c.tx,fontSize:13,outline:"none",fontFamily:"var(--tf)",colorScheme:"dark"},children:qOpts.map(k=>t("option",{key:k,value:k,children:nwQLabel(k)+" ("+nwQMonths(k)+")"+(logged.has(k)&&k!==edit.qKey?" · already logged":"")}))}),
        logged.has(edit.qKey)&&edit._isNew&&t("div",{style:{fontSize:11.5,color:"#d97706",marginTop:8,lineHeight:1.4},children:"⚠ This quarter already has a snapshot — saving will replace it."}),
        t("div",{style:{...lblSty,margin:"14px 0 8px"},children:"AS OF DATE"}),
        t("input",{type:"date",value:new Date(edit.date||Date.now()).toISOString().slice(0,10),onChange:ev=>{const v=ev.target.value;if(v)sEdit(e=>({...e,date:parseAIDate(v).getTime()}))},style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:"11px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)',colorScheme:"dark"}}),
      ]}),
      o("div",{style:{...cardSty,background:total<0?c.co+"12":c.gd+"10",border:`1px solid ${total<0?c.co+"35":c.gd+"35"}`},children:[
        t("div",{style:{...lblSty,textAlign:"center"},children:"SNAPSHOT NET WORTH"}),
        t("div",{style:{fontFamily:"var(--nf)",fontSize:38,fontWeight:300,letterSpacing:-1,textAlign:"center",marginTop:6,color:total<0?c.co:c.gd},children:fm(total,cur)}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,textAlign:"center",marginTop:6},children:`${fs(nwSum(edit.assets),cur)} ASSETS − ${fs(nwSum(edit.liabilities),cur)} LIABILITIES`}),
      ]}),
      t("button",{onClick:refresh,className:"w100 act95 trt f ia jc",style:{gap:7,marginTop:12,padding:"11px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:12.5},children:[t(Rpt,{size:13}),t("span",{children:"Refresh app figures (keeps your manual rows)"})]}),
      section("assets","ASSETS","💰",c.mt),
      section("liabilities","LIABILITIES","🧾",c.co),
      o("div",{style:cardSty,children:[
        t("div",{style:{...lblSty,marginBottom:8},children:"NOTE"}),
        t("textarea",{value:edit.note||"",rows:2,placeholder:"Anything worth remembering about this quarter…",onChange:ev=>sEdit(e=>({...e,note:ev.target.value})),style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:11,padding:"10px 11px",color:c.tx,fontSize:13,outline:"none",fontFamily:"var(--tf)",resize:"none",lineHeight:1.45}}),
      ]}),
      o("div",{className:"g g2",style:{gap:8,marginTop:16},children:[
        t("button",{onClick:()=>sEdit(null),className:"act95 trt",style:{padding:"13px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14,fontWeight:500},children:"Cancel"}),
        t("button",{onClick:saveEdit,className:"act95 trt",style:{padding:"13px",background:c.ac,border:"none",borderRadius:12,color:(c.onAc||"#0a0a0a"),fontSize:14,fontWeight:600},children:"Save Snapshot"}),
      ]}),
    ]});
  }

  // --- OVERVIEW ---
  const latestTotal=latest?nwTotal(latest):0;
  const assetsT=latest?nwSum(latest.assets):0,liabT=latest?nwSum(latest.liabilities):0;
  const splitBase=assetsT+liabT;
  return o("div",{style:{padding:`8px ${GUT}px 48px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Net Worth"}),onBack:onClose}),
    !logged.has(curQ)&&o("button",{onClick:()=>openEditor(curQ),className:"w100 act98 trt",style:{display:"block",textAlign:"left",background:`linear-gradient(135deg,${c.gd}18 0%,${c.sfg} 100%)`,border:`1px solid ${c.gd}45`,borderRadius:18,padding:"15px 16px",marginBottom:16},children:o("div",{className:"f ia",style:{gap:12},children:[
      t("div",{style:{width:38,height:38,borderRadius:11,background:c.gd+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:"📈"}),
      o("div",{className:"f1 minw0",children:[
        t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:14,color:c.tx},children:`Log ${nwQLabel(curQ)}`}),
        t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2,lineHeight:1.35},children:snaps.length?`Last snapshot: ${nwQLabel(latest.qKey)}. Takes about a minute.`:"Assets minus liabilities, once every three months."}),
      ]}),
      t(CR,{size:18,color:c.gd}),
    ]})}),
    latest?o(Fragment,{children:[
      o("div",{style:{background:c.sfg,borderRadius:20,border:`1px solid ${c.brs}`,padding:"20px 18px"},children:[
        t("div",{style:{...lblSty,textAlign:"center"},children:`NET WORTH · ${nwQLabel(latest.qKey).toUpperCase()}`}),
        o("div",{className:"f ib jc",style:{gap:6,marginTop:10},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:cur}),
          t("span",{style:{fontFamily:"var(--nf)",fontSize:52,fontWeight:300,letterSpacing:-2,color:latestTotal<0?c.co:c.gd,lineHeight:1},children:fs(Math.abs(latestTotal),"").replace(cur,"")}),
        ]}),
        o("div",{className:"f ia jc",style:{gap:10,marginTop:12,flexWrap:"wrap"},children:[
          prev?t(NWDelta,{from:nwTotal(prev),to:latestTotal,currency:cur,suffix:"QoQ"}):t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm},children:"FIRST SNAPSHOT"}),
          yearAgo&&t("span",{style:{color:c.tm},children:"·"}),
          yearAgo&&t(NWDelta,{from:nwTotal(yearAgo),to:latestTotal,currency:cur,suffix:"YoY"}),
        ]}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,textAlign:"center",marginTop:10,letterSpacing:.5},children:`AS OF ${new Date(latest.date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}).toUpperCase()}`}),
      ]}),
      splitBase>0&&o("div",{style:cardSty,children:[
        o("div",{className:"f ia jb",style:{marginBottom:10},children:[
          t("div",{style:lblSty,children:"ASSETS VS LIABILITIES"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:liabT>0?`${((liabT/Math.max(assetsT,1))*100).toFixed(0)}% GEARED`:"DEBT FREE"}),
        ]}),
        o("div",{className:"f",style:{height:10,borderRadius:999,overflow:"hidden",background:c.sf2},children:[
          t("div",{style:{width:(assetsT/splitBase)*100+"%",background:c.mt}}),
          t("div",{style:{width:(liabT/splitBase)*100+"%",background:c.co}}),
        ]}),
        o("div",{className:"f ia jb",style:{marginTop:8,fontFamily:'var(--nf)',fontSize:11},children:[
          t("span",{style:{color:c.mt},children:"💰 "+fm(assetsT,cur)}),
          t("span",{style:{color:c.co},children:fm(liabT,cur)+" 🧾"}),
        ]}),
      ]}),
      series.length>=2&&o("div",{style:cardSty,children:[
        t("div",{style:{...lblSty,marginBottom:8},children:`QUARTERLY TREND · ${series.length} SNAPSHOTS`}),
        t(SvgArea,{data:series,height:200,lineCol:c.gd,fillCol:c.gd}),
      ]}),
      series.length===1&&t("div",{style:{...cardSty,fontSize:12.5,color:c.tm,lineHeight:1.45,textAlign:"center"},children:"Log one more quarter and the trend line appears here. The direction matters more than any single number."}),
    ]}):t(ES,{title:t("em",{children:"no snapshots yet"}),subtitle:"Record assets minus liabilities once a quarter — the trend is what tells you where you're headed.",cta:`Log ${nwQLabel(curQ)}`,onCta:()=>openEditor(curQ)}),
    snaps.length>0&&o("div",{style:{marginTop:24},children:[
      t("div",{style:{...lblSty,marginBottom:10},children:"HISTORY"}),
      t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:snaps.map((s,i)=>{
        const tot=nwTotal(s),older=snaps[i+1]||null,open=openId===s.id;
        return o("div",{key:s.id,style:{background:c.sfg,borderRadius:14,border:`1px solid ${open?c.ac+"55":c.brs}`,overflow:"hidden"},children:[
          o("button",{onClick:()=>sOpenId(open?null:s.id),className:"w100 act98 trt",style:{display:"flex",alignItems:"center",gap:12,padding:"13px 14px",background:"transparent",border:"none",textAlign:"left"},children:[
            o("div",{className:"f1 minw0",children:[
              t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:14,color:c.tx},children:nwQLabel(s.qKey)}),
              t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.6,marginTop:3},children:nwQMonths(s.qKey).toUpperCase()}),
            ]}),
            o("div",{style:{textAlign:"right",flexShrink:0},children:[
              t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:500,letterSpacing:-.5,color:tot<0?c.co:c.tx},children:fm(tot,cur)}),
              older?t("div",{style:{marginTop:3,display:"flex",justifyContent:"flex-end"},children:t(NWDelta,{from:nwTotal(older),to:tot,currency:cur})}):null,
            ]}),
          ]}),
          open&&o("div",{style:{padding:"0 14px 14px",borderTop:`1px solid ${c.brs}`},children:[
            o("div",{style:{marginTop:12},children:[
              t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.mt,letterSpacing:1,marginBottom:6},children:"ASSETS"}),
              (s.assets||[]).length?t("div",{children:(s.assets||[]).map(r=>o("div",{key:r.id,className:"f ia jb",style:{padding:"4px 0",fontSize:12.5,color:c.td,gap:10},children:[t("span",{style:{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:r.label}),t("span",{style:{fontFamily:'var(--nf)',flexShrink:0},children:fm(r.amount,cur)})]}))}):t("div",{style:{fontSize:12,color:c.tm},children:"None recorded"}),
            ]}),
            o("div",{style:{marginTop:12},children:[
              t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.co,letterSpacing:1,marginBottom:6},children:"LIABILITIES"}),
              (s.liabilities||[]).length?t("div",{children:(s.liabilities||[]).map(r=>o("div",{key:r.id,className:"f ia jb",style:{padding:"4px 0",fontSize:12.5,color:c.td,gap:10},children:[t("span",{style:{minWidth:0,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:r.label}),t("span",{style:{fontFamily:'var(--nf)',flexShrink:0},children:fm(r.amount,cur)})]}))}):t("div",{style:{fontSize:12,color:c.tm},children:"None recorded"}),
            ]}),
            s.note&&t("div",{style:{marginTop:12,padding:"10px 12px",background:c.sf2,borderRadius:10,fontSize:12.5,color:c.td,lineHeight:1.45},children:s.note}),
            o("div",{className:"g g2",style:{gap:8,marginTop:14},children:[
              o("button",{onClick:()=>openEditor(s.qKey),className:"act95 trt f ia jc",style:{gap:6,padding:"10px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:12.5},children:[t(Pencil,{size:12}),t("span",{children:"Edit"})]}),
              o("button",{onClick:()=>sDelId(s.id),className:"act95 trt f ia jc",style:{gap:6,padding:"10px 0",background:c.ro+"18",border:`1px solid ${c.ro}40`,borderRadius:11,color:c.ro,fontSize:12.5},children:[t(Trash2,{size:12}),t("span",{children:"Delete"})]}),
            ]}),
          ]}),
        ]});
      })}),
    ]}),
    t("div",{style:{marginTop:20,padding:"14px 16px",background:c.sf2,borderRadius:14,border:`1px solid ${c.brs}`,fontSize:12,color:c.tm,lineHeight:1.5},children:"Assets minus liabilities, checked every three months, tells you more about your trajectory than any single month's spending. Watching it trend up over years — even slowly — is the habit that compounds."}),
    delId&&t(CSht,{onClose:()=>sDelId(null),title:"Delete snapshot?",subtitle:"This quarter is removed from your net worth history. Other quarters are untouched.",onConfirm:()=>doDelete(delId),confirmLabel:"Delete"}),
  ]});
}
// Stats section: current net worth, quarter-on-quarter move, the assets/liabilities split, and a
// nudge when the quarter hasn't been logged. Tapping through opens the full history screen.
function NetWorthStatsCard({data,onView}){
  const snaps=nwSorted(data.netWorthSnapshots||[]);
  const cur=data.currency||"₹";
  const curQ=nwCurQKey();
  const latest=snaps[0]||null,prev=snaps[1]||null;
  const yearAgo=latest?snaps.find(s=>s.qKey===nwQStep(latest.qKey,-4)):null;
  const due=!snaps.some(s=>s.qKey===curQ);
  const lbl={fontFamily:'var(--nf)',fontSize:10,letterSpacing:1.5,color:c.tm};
  const box={marginTop:20,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18};
  if(!latest)return o("div",{id:"stsec-networth",style:box,children:[
    o("div",{className:"f ib jb",style:{marginBottom:10},children:[
      t("span",{style:lbl,children:"QUARTERLY NET WORTH"}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.gd},children:"NOT LOGGED"}),
    ]}),
    t("div",{style:{fontSize:12.5,color:c.tm,lineHeight:1.5,marginBottom:12},children:"Assets minus liabilities, recorded once every three months. The trend line matters more than any single number."}),
    o("button",{onClick:()=>onView("netWorth"),className:"w100 act95 trt f ia jc",style:{gap:7,padding:"11px 0",background:c.gd+"18",border:`1px solid ${c.gd}45`,borderRadius:12,color:c.gd,fontSize:13,fontWeight:600},children:[
      t("span",{style:{fontSize:14},children:"📈"}),
      t("span",{children:`Log ${nwQLabel(curQ)}`}),
    ]}),
  ]});
  const tot=nwTotal(latest);
  const assetsT=nwSum(latest.assets),liabT=nwSum(latest.liabilities),base=assetsT+liabT;
  return o("div",{id:"stsec-networth",style:box,children:[
    o("div",{className:"f ib jb",style:{marginBottom:10},children:[
      t("span",{style:lbl,children:"QUARTERLY NET WORTH"}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:nwQLabel(latest.qKey).toUpperCase()}),
    ]}),
    o("div",{className:"f ib",style:{gap:6},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.td},children:cur}),
      t("span",{style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:300,letterSpacing:-1.2,color:tot<0?c.co:c.gd,lineHeight:1},children:fs(Math.abs(tot),"").replace(cur,"")}),
    ]}),
    o("div",{className:"f ia",style:{gap:10,marginTop:9,flexWrap:"wrap"},children:[
      prev?t(NWDelta,{from:nwTotal(prev),to:tot,currency:cur,suffix:"QoQ"}):t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm},children:"FIRST SNAPSHOT"}),
      yearAgo&&t("span",{style:{color:c.tm},children:"·"}),
      yearAgo&&t(NWDelta,{from:nwTotal(yearAgo),to:tot,currency:cur,suffix:"YoY"}),
    ]}),
    base>0&&o("div",{style:{marginTop:14},children:[
      o("div",{className:"f",style:{height:8,borderRadius:999,overflow:"hidden",background:c.sf2},children:[
        t("div",{style:{width:(assetsT/base)*100+"%",background:c.mt}}),
        t("div",{style:{width:(liabT/base)*100+"%",background:c.co}}),
      ]}),
      o("div",{className:"f ia jb",style:{marginTop:7,fontFamily:'var(--nf)',fontSize:10.5},children:[
        t("span",{style:{color:c.mt},children:"💰 "+fs(assetsT,cur)}),
        t("span",{style:{color:c.co},children:fs(liabT,cur)+" 🧾"}),
      ]}),
    ]}),
    o("div",{className:"f ia",style:{gap:8,marginTop:14},children:[
      due&&o("button",{onClick:()=>onView("netWorth"),className:"f1 act95 trt f ia jc",style:{gap:6,padding:"10px 0",background:c.gd+"18",border:`1px solid ${c.gd}45`,borderRadius:11,color:c.gd,fontSize:12.5,fontWeight:600},children:[t("span",{children:`Log ${nwQLabel(curQ)}`})]}),
      o("button",{onClick:()=>onView("netWorth"),className:"f1 act95 trt f ia jc",style:{gap:6,padding:"10px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.td,fontSize:12.5},children:[
        t("span",{children:snaps.length>1?`History · ${snaps.length} quarters`:"Open net worth"}),
        t(CR,{size:12,color:c.tm}),
      ]}),
    ]}),
  ]});
}

function Wealth({data,onClose}){const{accounts,expenses,currency,investments=[]}=data;const series=useMemo(()=>nws(accounts,expenses,12,investments),[accounts,expenses,investments]);const series24=useMemo(()=>nws(accounts,expenses,24,investments),[accounts,expenses,investments]);const assetClasses=useMemo(()=>{const m={};for(const iv of investments){const k=iv.type||"other";m[k]=(m[k]||0)+invCurrent(iv)}return INV_TYPES.filter(tp=>m[tp.id]>0).map(tp=>({id:tp.id,label:tp.label,emoji:tp.emoji,color:tp.color,value:Math.round(m[tp.id])})).sort((a,b)=>b.value-a.value)},[investments]);const invTotal=assetClasses.reduce((s2,x)=>s2+x.value,0);const[range,sRange]=useState("12");const s=range==="24"?series24:series;const cur=s[s.length-1]?.value||0,prev=s[s.length-2]?.value||0;const delta=cur-prev,dPct=prev!==0?(delta/Math.abs(prev))*100:0;const yearAgo=s[0]?.value||0,yearDelta=cur-yearAgo,yPct=yearAgo!==0?(yearDelta/Math.abs(yearAgo))*100:0;
const accBal=accounts.map(a=>({...a,balance:ab(a,expenses)})).sort((a,b)=>b.balance-a.balance);
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Wealth"}),onBack:onClose}),
  o("div",{style:{marginTop:16,background:c.sfg,borderRadius:20,border:`1px solid ${c.brs}`,padding:"20px 18px"},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,textAlign:"center"},children:"TOTAL NET WORTH"}),
    o("div",{className:"f ib jc",style:{gap:6,marginTop:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:22,color:c.td},children:currency}),t("span",{style:{fontFamily:'var(--nf)',fontSize:64,fontWeight:300,letterSpacing:-2,color:cur<0?c.co:c.gd,lineHeight:1},children:fs(Math.abs(cur),"").replace(currency,"")})]}),
    o("div",{className:"f ia jc",style:{gap:12,marginTop:12,fontFamily:'var(--nf)',fontSize:11,letterSpacing:.5},children:[o("span",{style:{color:delta>=0?c.mt:c.co,display:"inline-flex",alignItems:"center",gap:3},children:[delta>=0?t(TrendingUp,{size:11}):t(TrendingDown,{size:11}),(delta>=0?"+":"")+fs(Math.abs(delta),currency)," MoM"]}),t("span",{style:{color:c.tm},children:"·"}),o("span",{style:{color:yearDelta>=0?c.mt:c.co},children:[(yPct>=0?"+":"")+yPct.toFixed(0),"% YoY"]})]}),
  ]}),
  t("div",{className:"f",style:{gap:4,padding:4,marginTop:16,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:["12","24"].map(r=>t("button",{key:r,onClick:()=>sRange(r),className:"f1 tr",style:{padding:"8px 0",background:range===r?c.sf3:"transparent",color:range===r?c.tx:c.td,borderRadius:9,fontSize:12,fontWeight:range===r?500:400,border:"none"},children:r+" months"}))}),
  o("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"NET WORTH TREND"}),
    t(SvgArea,{data:s,height:200,lineCol:c.gd,fillCol:c.gd}),
  ]}),
  assetClasses.length>0&&o("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:[
    o("div",{className:"f ib jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"BY ASSET CLASS"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.gd},children:fm(invTotal,currency)})]}),
    t("div",{children:assetClasses.map((a,i)=>{const pct=invTotal>0?(a.value/invTotal)*100:0;return o("div",{key:a.id,className:"f ia",style:{gap:12,padding:"10px 0",borderBottom:i===assetClasses.length-1?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:18},children:a.emoji}),o("div",{className:"f1 minw0",children:[o("div",{className:"f jb",style:{marginBottom:4,fontSize:13},children:[t("span",{children:a.label}),t("span",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,letterSpacing:-0.5},children:fm(a.value,currency)})]}),t("div",{style:{height:3,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:pct+"%",height:"100%",background:a.color,borderRadius:999}})})]})]})})}),
  ]}),
  o("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"BY ACCOUNT"}),
    t("div",{children:accBal.map((a,i)=>{const totN=accBal.reduce((s,x)=>s+Math.abs(x.balance),0)||1,pct=(Math.abs(a.balance)/totN)*100;return o("div",{key:a.id,className:"f ia",style:{gap:12,padding:"10px 0",borderBottom:i===accBal.length-1?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:18},children:a.emoji}),o("div",{className:"f1 minw0",children:[o("div",{className:"f jb",style:{marginBottom:4,fontSize:13},children:[t("span",{className:"tru",children:a.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:'var(--ns)',fontWeight:500,color:a.balance<0?c.co:c.tx,letterSpacing:-0.5},children:fm(a.balance,a.currency||currency)})]}),t("div",{style:{height:3,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:pct+"%",height:"100%",background:a.balance<0?c.co:c.gd,borderRadius:999}})})]})]})})}),
  ]}),
]})}

