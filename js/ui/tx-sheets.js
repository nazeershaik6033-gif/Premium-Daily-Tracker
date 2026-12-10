// === EDIT REIMBURSEMENT DATE SHEET ===
function EditReimbDateSht({expense:e,accounts,cards,currency,onSave,onClose}){const cat=co(e.category);const acc=accounts.find(a=>a.id===e.accountId);const card=(cards||[]).find(x=>x.id===e.cardId);const[dt,sDt]=useState(e.reimbursedAt||Date.now());const dStr=ts=>{const d=new Date(ts);return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};const k=nwOf(e);return t(Sht,{onClose,children:o(Fragment,{children:[
  o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t("div",{style:{width:56,height:56,borderRadius:14,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26},children:cat.emoji}),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:18,fontWeight:600},children:e.merchant||e.payee||cat.label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,marginTop:2,letterSpacing:.3},children:rdt(e).toUpperCase()+" · "+cat.label.toUpperCase()})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:c.tx,letterSpacing:-1,flexShrink:0},children:"−"+fm(e.amount,e.currency||currency)})]}),
  o("div",{style:{background:c.sf2,borderRadius:12,padding:14,marginBottom:16,fontSize:13},children:[card&&o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Card"}),t("span",{children:"💳 "+card.name+(card.last4?" ····"+card.last4:"")})]}),!card&&acc&&o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Account"}),t("span",{children:acc.emoji+" "+acc.name})]}),o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Need / Want"}),t("span",{style:{color:NW_META[k]?.color,fontWeight:600},children:NW_META[k]?.label})]}),o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Reimbursable"}),t("span",{style:{color:c.mt,fontWeight:600},children:"✓ Reimbursed"})]}),o("div",{style:{padding:"8px 0 4px"},children:[t("div",{style:{color:c.tm,marginBottom:6,fontSize:12},children:"Reimbursed Date"}),t("input",{type:"date",value:dStr(dt),onChange:ev=>{const[y,mo,d]=ev.target.value.split("-").map(Number);const x=new Date(dt);x.setFullYear(y,mo-1,d);sDt(x.getTime())},style:{width:"100%",background:c.sfg,border:`1px solid ${c.ac}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark",boxSizing:"border-box"}})]}),o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Expense Date"}),t("span",{children:new Date(e.date).toLocaleString("en-US",{month:"short",day:"numeric",year:"numeric",...(e.hasTime?{hour:"numeric",minute:"2-digit"}:{})})})]}),e.source&&o("div",{className:"f jb",style:{padding:"4px 0"},children:[t("span",{style:{color:c.tm},children:"Source"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11},children:e.source.toUpperCase()})]})]}),
  t("button",{onClick:()=>onSave(dt),className:"w100 act98 tr",style:{padding:"16px 0",background:c.mt,color:"#0a0a0a",borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:"Save Reimbursement Date"})
]})});}

// === REIMBURSE SHEET ===
function ReimburseSht({expense:e,currency,onConfirm,onClose}){const cat=co(e.category);const[am,sAm]=useState(String(e.amount));const[dt,sDt]=useState(Date.now());const dStr=ts=>{const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};const amt=parseFloat(am)||0;const va=amt>0;const partial=va&&amt<e.amount-0.005;return t(Sht,{onClose,children:o(Fragment,{children:[
  o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t("div",{style:{width:48,height:48,borderRadius:14,background:c.mt+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0},children:"↩️"}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Reimburse"}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:3},children:(e.merchant||e.payee||cat.label)+" · "+fm(e.amount,e.currency||currency)})]})]}),
  t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5,marginBottom:16,background:c.sf2,borderRadius:12,padding:"12px 14px"},children:e.cardId?"Recorded as money returned — it lowers this card's outstanding balance and reduces your budget spent. It is not counted as income.":"Recorded as money returned — it's credited back to the account and reduces your budget spent. It is not counted as income."}),
  o("div",{style:{marginBottom:14},children:[o("div",{className:"f ia jb",style:{marginBottom:6},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:"AMOUNT RECEIVED"}),partial&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.ac,letterSpacing:.3},children:"partial"})]}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${!va?c.ac+"66":c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:e.currency||currency}),t("input",{type:"text",inputMode:"decimal",value:am,onChange:ev=>sAm(ev.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:22,fontFamily:'var(--nf)',fontWeight:600}})]})]}),
  o("div",{style:{marginBottom:4},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"REIMBURSED ON"}),t("input",{type:"date",value:dStr(dt),onChange:ev=>{const[y,m,d]=ev.target.value.split("-").map(Number);const x=new Date(dt);x.setFullYear(y,m-1,d);sDt(x.getTime())},style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark",boxSizing:"border-box"}})]}),
  t("button",{disabled:!va,onClick:()=>{if(va)onConfirm(amt,dt)},className:"w100 act98 tr",style:{marginTop:20,padding:"16px 0",background:va?c.mt:c.sf2,color:va?"#0a0a0a":c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?"Mark reimbursed":"Enter an amount"})
]})})}

// === TRANSACTION DETAIL SHEET ===
function TxSht({expense:e,accounts,cards,threads,ledger,onClose,onDelete,onEdit,onDeletePhoto,onChangeCategory,onChangeThread,onView,onToggleStmtChecked,onCashbackStatus,onAddItems}){const cat=co(e.category),acc=accounts.find(a=>a.id===e.accountId),card=cards.find(x=>x.id===e.cardId);const inc=e.type==="income",isPay=e.type==="card-payment",isTr=e.type==="transfer-out"||e.type==="transfer-in",rb=e.type==="reimbursement",isCardExp=!!card&&e.type==="expense";const canChangeCat=!isTr&&!isPay&&!!onChangeCategory;const canChangeThread=!isTr&&!isPay&&!!onChangeThread;const[del,sDel]=useState(false);const[noteExp,sNoteExp]=useState(false);const[viewPhoto,sViewPhoto]=useState(null);const[pZoom,sPZoom]=useState(1);const[catPickOpen,sCatPickOpen]=useState(false);const[catQ,sCatQ]=useState("");const[thPickOpen,sThPickOpen]=useState(false);const openPhoto=src=>{sViewPhoto(src);sPZoom(1)};const closePhoto=()=>{sViewPhoto(null);sPZoom(1)};const phSrc=usePhotoSrc(e.photos);const pvRef=useRef(null),pvPend=useRef(null),pinchRef=useRef(null),tapRef=useRef(0),tapStartRef=useRef(null),dragRef=useRef(null);useEffect(()=>{const el=pvRef.current;if(el&&pvPend.current){el.scrollLeft=pvPend.current.l;el.scrollTop=pvPend.current.t;pvPend.current=null}},[pZoom]);
  const catList=inc?ciAll():ceAll();
  const fCats=(()=>{const cq=catQ.trim().toLowerCase();return cq?catList.filter(x=>x.label.toLowerCase().includes(cq)||x.emoji.includes(catQ.trim())):catList})();
  const pickCategory=(id)=>{onChangeCategory(e.id,id);sCatPickOpen(false);sCatQ("")};
  const currentThread=(threads||[]).find(x=>x.id===e.threadId);
  const pickThread=(id)=>{onChangeThread(e.id,id);sThPickOpen(false)};
  if(thPickOpen)return t(Sht,{onClose:()=>sThPickOpen(false),children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t("div",{style:{width:46,height:46,borderRadius:13,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:"🧵"}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Add to thread"}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:2},children:e.merchant||e.payee||cat.label})]})]}),
    t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:16},children:o(Fragment,{children:[
      t("button",{onClick:()=>pickThread(null),className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:(threads&&threads.length)?`1px solid ${c.brs}`:"none",background:!e.threadId?c.sf3:"transparent",border:"none",color:"inherit",gap:12,textAlign:"left",width:"100%"},children:[t("span",{style:{fontSize:18,flexShrink:0},children:"🚫"}),t("span",{className:"f1",style:{fontSize:13.5,fontWeight:!e.threadId?600:400},children:"No thread"}),!e.threadId&&t(Check,{size:15,color:c.ac})]}),
      ...(threads||[]).map((th,i)=>{const on=e.threadId===th.id;return t("button",{key:th.id,onClick:()=>pickThread(th.id),className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:i===threads.length-1?"none":`1px solid ${c.brs}`,background:on?c.sf3:"transparent",border:"none",color:"inherit",gap:12,textAlign:"left",width:"100%"},children:[t("span",{style:{fontSize:18,flexShrink:0},children:th.emoji||"🧵"}),t("span",{className:"f1 tru",style:{fontSize:13.5,fontWeight:on?600:400},children:th.name}),on&&t(Check,{size:15,color:c.ac})]})})
    ]})}),
    (!threads||threads.length===0)&&t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:16},children:"No threads yet — create one from Threads (🧵 at the top)."}),
    t("button",{onClick:()=>sThPickOpen(false),className:"w100 act95 tr",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13,fontWeight:500},children:"Cancel"})
  ]})});
  if(catPickOpen)return t(Sht,{onClose:()=>{sCatPickOpen(false);sCatQ("")},children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[t("div",{style:{width:46,height:46,borderRadius:13,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:cat.emoji}),o("div",{className:"minw0",children:[t("div",{style:{fontSize:17,fontWeight:700,color:c.tx},children:"Change category"}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:2},children:e.merchant||e.payee||cat.label})]})]}),
    catList.length>1&&o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${catQ?c.ac+"66":c.brs}`,borderRadius:10,padding:"9px 12px",marginBottom:12},children:[t(Srch,{size:14,color:catQ?c.ac:c.tm}),t("input",{value:catQ,onChange:ev=>sCatQ(ev.target.value),placeholder:"Search categories…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)',minWidth:0}}),catQ&&t("button",{onClick:()=>sCatQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0},children:t(X,{size:13})})]}),
    fCats.length===0?t("div",{style:{padding:"20px 0",textAlign:"center",color:c.tm,fontSize:12.5},children:`No categories match "${catQ.trim()}"`}):t("div",{className:"g g3",style:{gap:8,maxHeight:"52vh",overflowY:"auto"},children:fCats.map(x=>{const on=x.id===e.category;return o("button",{key:x.id,onClick:()=>pickCategory(x.id),className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:12},children:[t("span",{style:{fontSize:20},children:x.emoji}),t("span",{style:{fontSize:10.5,color:on?c.tx:c.td,fontWeight:on?600:400,textAlign:"center",lineHeight:1.2},children:x.label})]})})}),
    t("button",{onClick:()=>{sCatPickOpen(false);sCatQ("")},className:"w100 act95 tr",style:{marginTop:16,padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13,fontWeight:500},children:"Cancel"})
  ]})});
  return o(Fragment,{children:[
  t(Sht,{onClose,children:o(Fragment,{children:[
  o("div",{className:"f ia",style:{gap:12,marginBottom:16},children:[canChangeCat?t("button",{onClick:()=>sCatPickOpen(true),"aria-label":"Change category",title:"Change category",className:"act95 tr",style:{width:56,height:56,borderRadius:14,background:c.sf2,border:`1px dashed ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0,padding:0},children:cat.emoji}):t("div",{style:{width:56,height:56,borderRadius:14,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,flexShrink:0},children:isTr?"↔":isPay?"🪙":cat.emoji}),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:18,fontWeight:600},children:e.merchant||e.payee||cat.label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,marginTop:2,letterSpacing:.3},children:rdt(e).toUpperCase()+" · "+cat.label.toUpperCase()})]}),o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:inc||rb?c.mt:isPay?c.gd:c.tx,letterSpacing:-1},children:((inc||rb)?"+":"−")+fm(e.amount,e.currency||acc?.currency||"₹")})]})]}),
  e.splitId&&o("div",{className:"f ia",style:{gap:10,marginBottom:16,padding:"10px 12px",background:c.ac+"12",border:`1px solid ${c.ac}33`,borderRadius:12},children:[t("span",{style:{fontSize:16,flexShrink:0},children:"🧩"}),o("div",{className:"minw0 f1",children:[t("div",{style:{fontSize:12.5,color:c.tx,fontWeight:600},children:"Part of a split payment"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:1},children:`${e.splitTotal?fm(e.splitTotal,e.currency||acc?.currency||"₹")+" ":""}paid once, split across ${e.splitCount||"several"} categories`})]})]}),
  o("div", {
    style: { background: c.sf2, borderRadius: 12, padding: 14, marginBottom: 16, fontSize: 13 },
    children: [
      (e.lends || []).length > 0 &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "📒 Lending diary" }),
            t("span", {
              style: { color: c.tx, textAlign: "right" },
              children: (e.lends || [])
                .map(l => {
                  const p = (ledger || []).find(x => x.id === l.personId);
                  return (p ? p.name : "Removed profile") + " · " + fm(l.amount, e.currency);
                })
                .join(", ")
            })
          ]
        }),
      !isCardExp &&
        acc &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: isPay ? "Paid from" : isTr ? "From" : "Account" }),
            t("span", { children: `${acc.emoji} ${acc.name}` })
          ]
        }),
      isTr &&
        e.toId &&
        (() => {
          const ta = accounts.find(a => a.id === e.toId);
          return ta
            ? o("div", {
                className: "f jb",
                style: { padding: "4px 0" },
                children: [
                  t("span", { style: { color: c.tm }, children: "To" }),
                  t("span", { children: `${ta.emoji} ${ta.name}` })
                ]
              })
            : null;
        })(),
      card &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: isPay ? "Paid to" : "Card" }),
            t("span", { children: `💳 ${card.name}${card.last4 ? " ····" + card.last4 : ""}` })
          ]
        }),
      cbOn(e) &&
        o("div", {
          className: "f jb ia",
          style: { padding: "4px 0", gap: 10 },
          children: [
            t("span", { style: { color: c.tm }, children: "💸 Cashback" }),
            o("span", {
              className: "f ia",
              style: { gap: 8, textAlign: "right" },
              children: [
                t("span", {
                  style: { color: c.mt, fontFamily: "var(--nf)" },
                  children:
                    fm(e.cashback, e.currency) +
                    (e.cashbackPct > 0 && !e.cashbackManual ? " · " + e.cashbackPct + "%" : "")
                }),
                cbPill(
                  e.cashbackStatus === "received",
                  onCashbackStatus
                    ? () => onCashbackStatus(e.id, e.cashbackStatus === "received" ? "pending" : "received")
                    : null
                )
              ]
            })
          ]
        }),
      e.subcategory &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "Type" }),
            t("span", { children: e.subcategory })
          ]
        }),
      !inc &&
        !isTr &&
        !isPay &&
        !rb &&
        (() => {
          const k = nwOf(e);
          return o("div", {
            className: "f jb",
            style: { padding: "4px 0" },
            children: [
              t("span", { style: { color: c.tm }, children: "Need / Want" }),
              t("span", { style: { color: NW_META[k].color, fontWeight: 600 }, children: NW_META[k].label })
            ]
          });
        })(),
      !inc &&
        !isTr &&
        !isPay &&
        !rb &&
        e.reimbursable &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "Reimbursable" }),
            e.reimbursedBy
              ? t("span", { style: { color: c.mt, fontWeight: 600 }, children: "✓ Reimbursed" })
              : t("span", { style: { color: c.co, fontWeight: 600 }, children: "⏳ Pending" })
          ]
        }),
      !inc &&
        !isTr &&
        !isPay &&
        !rb &&
        e.reimbursedBy &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "Reimbursed" }),
            o("span", {
              style: { color: c.mt, fontWeight: 600 },
              children: [
                "as on ",
                e.reimbursedAt
                  ? new Date(e.reimbursedAt).toLocaleDateString("en-US", {
                      month: "short",
                      day: "numeric",
                      year: "numeric"
                    })
                  : "—",
                "  +",
                fm(e.reimbursedAmount ?? e.amount, e.currency || acc?.currency || "₹")
              ]
            })
          ]
        }),
      e.bank &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [t("span", { style: { color: c.tm }, children: "Bank" }), t("span", { children: e.bank })]
        }),
      canChangeThread &&
        o("div", {
          className: "f jb ia",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "Thread" }),
            t("button", {
              onClick: () => sThPickOpen(true),
              className: "act95 trt",
              style: {
                background: "transparent",
                border: "none",
                padding: 0,
                display: "flex",
                alignItems: "center",
                gap: 4,
                color: currentThread ? c.ac : c.tm,
                fontWeight: currentThread ? 600 : 400,
                fontSize: 13
              },
              children: currentThread
                ? `${currentThread.emoji || "🧵"} ${currentThread.name}`
                : "+ Add to thread"
            })
          ]
        }),
      e.note &&
        o("div", {
          style: { padding: "4px 0" },
          children: [
            t("div", { style: { color: c.tm, marginBottom: 2 }, children: "Note" }),
            t("div", {
              style: {
                overflow: "hidden",
                maxHeight: noteExp ? "none" : "80px",
                lineHeight: 1.5,
                wordBreak: "break-word"
              },
              children: e.note
            }),
            e.note.length > 120 &&
              t("button", {
                onClick: () => sNoteExp(x => !x),
                style: {
                  background: "transparent",
                  border: "none",
                  color: c.ac,
                  fontFamily: "var(--nf)",
                  fontSize: 11,
                  padding: "4px 0 0",
                  cursor: "pointer",
                  letterSpacing: 0.3,
                  display: "block"
                },
                children: noteExp ? "show less ▲" : "show more ▼"
              })
          ]
        }),
      o("div", {
        className: "f jb",
        style: { padding: "4px 0" },
        children: [
          t("span", { style: { color: c.tm }, children: "Date" }),
          t("span", {
            children: new Date(e.date).toLocaleString("en-US", {
              month: "short",
              day: "numeric",
              year: "numeric",
              ...(e.hasTime ? { hour: "numeric", minute: "2-digit" } : {})
            })
          })
        ]
      }),
      e.source &&
        o("div", {
          className: "f jb",
          style: { padding: "4px 0" },
          children: [
            t("span", { style: { color: c.tm }, children: "Source" }),
            t("span", { style: { fontFamily: "var(--nf)", fontSize: 11 }, children: e.source.toUpperCase() })
          ]
        }),
      e.stmtChecked &&
        o("div", {
          className: "f jb ia",
          style: { padding: "4px 0" },
          children: [
            o("span", {
              className: "f ia",
              style: { gap: 6, color: c.tm },
              children: [t(StmtTick, { size: 14 }), "Verified"]
            }),
            onToggleStmtChecked
              ? t("button", {
                  onClick: () => onToggleStmtChecked(e.id),
                  className: "act95 trt",
                  style: {
                    background: "transparent",
                    border: "none",
                    padding: 0,
                    color: c.tm,
                    fontSize: 11,
                    textDecoration: "underline",
                    cursor: "pointer"
                  },
                  children: "Wrong match? Remove"
                })
              : t("span", {
                  style: { color: STMT_TICK_BLUE, fontWeight: 600, fontSize: 12 },
                  children: "Matched to statement"
                })
          ]
        })
    ]
  }),
  e.photos&&e.photos.length>0&&t("div",{className:"f sx",style:{gap:8,paddingBottom:4,marginBottom:16,overflowX:"auto"},children:e.photos.map(p=>{const src=phSrc(p);return o("div",{key:p.id,style:{position:"relative",flexShrink:0},children:[src?t("img",{src,alt:"",onClick:()=>openPhoto(src),style:{height:120,borderRadius:10,border:`1px solid ${c.brs}`,cursor:"pointer",display:"block"}}):t("div",{style:{height:120,width:90,borderRadius:10,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",background:c.sf2,fontSize:22},children:"📷"}),onDeletePhoto&&t("button",{onClick:ev=>{ev.stopPropagation();onDeletePhoto(p.id)},style:{position:"absolute",top:5,right:5,width:22,height:22,borderRadius:7,background:"rgba(0,0,0,.7)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff",cursor:"pointer"},children:t(X,{size:12})})]})})}),
  (grocIsExp(e)||grocItemsOf(e).length>0)&&onAddItems&&(()=>{const its=grocItemsOf(e),gap=grocBillGap(e);return t("button",{onClick:()=>onAddItems(e),"aria-label":its.length?"Edit grocery items":"Add grocery items",className:"w100 act95 trt f ia jb",style:{gap:10,marginBottom:8,padding:"11px 13px",background:c.mt+"12",border:`1px ${its.length?"solid":"dashed"} ${c.mt}55`,borderRadius:11},children:o("div",{className:"f ia jb w100",style:{gap:10},children:[o("div",{className:"f ia minw0",style:{gap:9},children:[t("span",{style:{fontSize:15},children:"🧺"}),o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:12.5,fontWeight:600,color:c.tx},children:its.length?its.length+" grocery item"+(its.length===1?"":"s"):"Add the items on this bill"}),t("div",{className:"tru",style:{fontSize:10.5,color:c.tm,marginTop:1},children:its.length?its.slice(0,3).map(x=>x.n).join(", ")+(its.length>3?"…":"")+(gap>0.005?" · "+fm(gap,e.currency)+" unlisted":""):"Scan, paste or type — counts toward your monthly groceries"})]})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.mt,fontWeight:600,flexShrink:0},children:its.length?"EDIT":"＋ ADD"})]})})})(),
  o("div",{className:"g g2",style:{gap:8},children:[t("button",{onClick:onEdit,className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:13},children:[t(Pencil,{size:14})," Edit"]}),t("button",{onClick:()=>sDel(true),className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.ro+"20",border:`1px solid ${c.ro}40`,borderRadius:11,color:c.ro,fontSize:13},children:[t(Trash2,{size:14})," Delete"]})]}),
  del&&t(CSht,{onClose:()=>sDel(false),title:"Delete this?",subtitle:isTr?"This will delete BOTH sides of the transfer.":"Cannot be undone.",onConfirm:onDelete,confirmLabel:"Delete"}),
]})}),viewPhoto &&
(() => {
  const clampZ = z => Math.max(1, Math.min(5, z));
  const applyZoom = (nz, ax, ay) => {
    nz = clampZ(+(+nz).toFixed(3));
    if (nz === pZoom) return;
    const el = pvRef.current;
    if (el) {
      const r = el.getBoundingClientRect();
      const cx = ax != null ? ax - r.left : r.width / 2,
        cy = ay != null ? ay - r.top : r.height / 2;
      const k = nz / pZoom;
      pvPend.current = { l: (el.scrollLeft + cx) * k - cx, t: (el.scrollTop + cy) * k - cy };
    }
    sPZoom(nz);
  };
  const dblTap = (x, y) => applyZoom(pZoom > 1.05 ? 1 : 2.5, x, y);
  return o("div", {
    onClick: closePhoto,
    className: "fx f",
    style: { inset: 0, background: "rgba(0,0,0,.97)", zIndex: 200, flexDirection: "column" },
    children: [
      o("div", {
        onClick: ev => ev.stopPropagation(),
        className: "f ia jb",
        style: {
          width: "100%",
          paddingTop: "calc(env(safe-area-inset-top, 0px) + 10px)",
          paddingBottom: 10,
          paddingLeft: 14,
          paddingRight: 14,
          flexShrink: 0
        },
        children: [
          t("button", {
            onClick: closePhoto,
            style: {
              background: "rgba(255,255,255,.15)",
              border: "none",
              borderRadius: 999,
              width: 36,
              height: 36,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              color: "#fff",
              cursor: "pointer"
            },
            children: t(X, { size: 20 })
          }),
          o("div", {
            className: "f ia",
            style: { gap: 8 },
            children: [
              t("button", {
                onClick: () => applyZoom(pZoom - 0.25),
                style: {
                  background: "rgba(255,255,255,.15)",
                  border: "none",
                  borderRadius: 999,
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 22,
                  lineHeight: 1,
                  cursor: "pointer"
                },
                children: t("span", { style: { marginTop: -2 }, children: "−" })
              }),
              t("span", {
                style: {
                  color: "rgba(255,255,255,.85)",
                  fontFamily: "var(--nf)",
                  fontSize: 12,
                  minWidth: 40,
                  textAlign: "center"
                },
                children: Math.round(pZoom * 100) + "%"
              }),
              t("button", {
                onClick: () => applyZoom(pZoom + 0.25),
                style: {
                  background: "rgba(255,255,255,.15)",
                  border: "none",
                  borderRadius: 999,
                  width: 36,
                  height: 36,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff",
                  fontSize: 22,
                  lineHeight: 1,
                  cursor: "pointer"
                },
                children: t("span", { style: { marginTop: -2 }, children: "+" })
              })
            ]
          }),
          t("div", { style: { width: 36 } })
        ]
      }),
      t("div", {
        ref: pvRef,
        onClick: ev => ev.stopPropagation(),
        onTouchStart: ev => {
          if (ev.touches.length === 2) {
            const a = ev.touches[0],
              b = ev.touches[1];
            pinchRef.current = {
              d: Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
              z: pZoom,
              moved: false
            };
          } else if (ev.touches.length === 1) {
            tapStartRef.current = { x: ev.touches[0].clientX, y: ev.touches[0].clientY };
          }
        },
        onTouchMove: ev => {
          const pc = pinchRef.current;
          if (pc && ev.touches.length === 2) {
            const a = ev.touches[0],
              b = ev.touches[1];
            const dd = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
            if (Math.abs(dd - pc.d) > 4) pc.moved = true;
            if (pc.moved)
              applyZoom((pc.z * dd) / pc.d, (a.clientX + b.clientX) / 2, (a.clientY + b.clientY) / 2);
          }
        },
        onTouchEnd: ev => {
          if (ev.touches.length > 0) return;
          const wasPinch = pinchRef.current && pinchRef.current.moved;
          pinchRef.current = null;
          if (wasPinch) {
            tapRef.current = 0;
            return;
          }
          const t0 = ev.changedTouches[0],
            st = tapStartRef.current;
          if (!t0 || !st || Math.hypot(t0.clientX - st.x, t0.clientY - st.y) > 12) {
            tapRef.current = 0;
            return;
          }
          const now = Date.now();
          if (now - tapRef.current < 320) {
            tapRef.current = 0;
            dblTap(t0.clientX, t0.clientY);
          } else tapRef.current = now;
        },
        onMouseDown: ev => {
          const el = pvRef.current;
          if (el && pZoom > 1) {
            dragRef.current = { x: ev.clientX, y: ev.clientY, l: el.scrollLeft, t: el.scrollTop };
            ev.preventDefault();
          }
        },
        onMouseMove: ev => {
          const dr = dragRef.current,
            el = pvRef.current;
          if (dr && el) {
            el.scrollLeft = dr.l - (ev.clientX - dr.x);
            el.scrollTop = dr.t - (ev.clientY - dr.y);
          }
        },
        onMouseUp: () => {
          dragRef.current = null;
        },
        onMouseLeave: () => {
          dragRef.current = null;
        },
        onDoubleClick: ev => dblTap(ev.clientX, ev.clientY),
        style: {
          flex: 1,
          overflow: "auto",
          width: "100%",
          WebkitOverflowScrolling: "touch",
          touchAction: pZoom > 1 ? "pan-x pan-y" : "none",
          overscrollBehavior: "contain",
          cursor: pZoom > 1 ? "grab" : "zoom-in"
        },
        children: t("div", {
          style: {
            width: "max-content",
            minWidth: "100%",
            minHeight: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          },
          children: t("img", {
            src: viewPhoto,
            alt: "",
            draggable: false,
            style:
              pZoom === 1
                ? {
                    display: "block",
                    maxWidth: "100vw",
                    maxHeight: "calc(100dvh - 140px)",
                    objectFit: "contain",
                    pointerEvents: "none",
                    userSelect: "none"
                  }
                : {
                    display: "block",
                    width: Math.round(pZoom * 100) + "vw",
                    height: "auto",
                    pointerEvents: "none",
                    userSelect: "none"
                  }
          })
        })
      }),
      t("div", {
        onClick: ev => ev.stopPropagation(),
        style: {
          textAlign: "center",
          fontSize: 9.5,
          fontFamily: "var(--nf)",
          letterSpacing: 1,
          color: "rgba(255,255,255,.45)",
          padding: "8px 0 calc(env(safe-area-inset-bottom, 0px) + 10px)",
          flexShrink: 0
        },
        children: "PINCH OR DOUBLE-TAP TO ZOOM · DRAG TO MOVE"
      })
    ]
  });
})()]})}


// === FIX CARD BILL PAYMENTS ===
function CardPayFix({data,onConvert,onIgnore,onClose}){const cards=(data.cards||[]).filter(x=>x.type==="credit");const items=(data.expenses||[]).filter(e=>isCardBillPayment(e,data.cards)).sort((a,b)=>b.date-a.date);const total=items.reduce((s,e)=>_ad(s,e.amount),0);return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
  t(SH,{title:t("em",{children:"Fix card bill payments"}),onBack:onClose}),
  t("div",{style:{marginTop:8,padding:"14px 16px",background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,fontSize:12.5,color:c.td,lineHeight:1.5},children:"A credit-card bill payment isn't a new expense — the purchases were already counted when you swiped. Converting these moves them off your spending totals and onto the card's balance. Your bank balance won't change."}),
  cards.length===0
    ?t("div",{style:{textAlign:"center",padding:"40px 0",color:c.tm,fontSize:13},children:"Add a credit card first (More → Cards), then come back here."})
    :items.length===0
      ?t("div",{style:{textAlign:"center",padding:"48px 0",color:c.tm,fontSize:13},children:"No suspected card bill payments found — you're all set. ✅"})
      :o(Fragment,{children:[
          o("div",{className:"f ib jb",style:{margin:"20px 0 10px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1},children:`${items.length} SUSPECTED`}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.co},children:fm(total,data.currency)+" DOUBLE-COUNTED"})]}),
          ...items.map(e=>t(CardFixRow,{key:e.id,e,cards,currency:data.currency,onConvert,onIgnore}))
        ]}),
]})}
function CardFixRow({e,cards,currency,onConvert,onIgnore}){const guess=cardBillGuess(e,cards);const[cardId,sCardId]=useState(guess.cardId||(cards[0]&&cards[0].id)||null);return o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:14,marginBottom:10},children:[
  o("div",{className:"f ia jb",style:{gap:12,marginBottom:10},children:[
    o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:14,fontWeight:600},children:e.merchant||e.payee||e.note||co(e.category).label}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:rdt(e)})]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:c.tx,flexShrink:0},children:"−"+fm(e.amount,e.currency||currency)}),
  ]}),
  t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"PAYS OFF"}),
  t("div",{className:"f sx",style:{gap:8,overflowX:"auto",marginBottom:12},children:cards.map(cr=>{const ac2=cardId===cr.id;return o("button",{key:cr.id,onClick:()=>sCardId(cr.id),className:"act95 tr f ia",style:{gap:6,padding:"8px 11px",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:10,flexShrink:0,fontSize:12.5,color:ac2?c.tx:c.td},children:[t("span",{children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:["··",cr.last4]})]})})}),
  o("div",{className:"g g2",style:{gap:8},children:[
    t("button",{disabled:!cardId,onClick:()=>onConvert(e.id,cardId),className:"act95 trt",style:{padding:"11px 0",background:cardId?c.ac:c.sf2,color:cardId?(c.onAc||"#0a0a0a"):c.tm,borderRadius:11,fontSize:13,fontWeight:600,border:"none"},children:"Convert to payment"}),
    t("button",{onClick:()=>onIgnore(e.id),className:"act95 trt",style:{padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:11,fontSize:13,color:c.td},children:"Not a card payment"}),
  ]}),
]})}

