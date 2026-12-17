// === ENTRY ROW DISPLAY PREFERENCES (Settings → Entry rows) ===
let _rowPrefs=null;
const ROW_ITEMS=[
  {id:"stmt",l:"Statement tick & STMT/REIMB tags",line:1,on:true,fixed:true},
  {id:"time",l:"Time / relative date",line:2,on:true},{id:"account",l:"Account or card name",line:2,on:true},{id:"last4",l:"Card last 4 digits",line:2,on:true},
  {id:"fulldate",l:"Full date (7 Nov 2026)",line:2,on:false},{id:"weekday",l:"Day of week",line:2,on:false},{id:"source",l:"Entry source (manual, scan, statement…)",line:2,on:false},
  {id:"category",l:"Category",line:3,on:true},{id:"subcategory",l:"Sub-category",line:3,on:true},{id:"recurring",l:"Recurring / EMI",line:3,on:true},{id:"split",l:"Split",line:3,on:true},
  {id:"reimb",l:"Reimbursed / reimbursable",line:3,on:true},{id:"lent",l:"Lent",line:3,on:true},{id:"thread",l:"Thread",line:3,on:true},{id:"needwant",l:"Need / want",line:3,on:true},
  {id:"cashback",l:"Cashback",line:3,on:true},{id:"photos",l:"Photos",line:3,on:true},{id:"note",l:"Note preview",line:3,on:true}];
const ROW_PRESETS={
  minimal:{l:"Minimal",on:["stmt","time","account"]},
  balanced:{l:"Balanced",on:null},
  everything:{l:"Everything",on:ROW_ITEMS.map(x=>x.id)}};
const rowDefault=()=>({items:ROW_ITEMS.map(x=>({id:x.id,on:x.on,line:x.line})),amount:"full"});
// Merge a saved layout with the current item list so items added later still appear.
function rowNorm(p){
  const base=rowDefault();if(!p||!Array.isArray(p.items))return base;
  const seen=new Set(),items=[];
  for(const it of p.items){const d=ROW_ITEMS.find(x=>x.id===it.id);if(!d||seen.has(it.id))continue;seen.add(it.id);items.push({id:it.id,on:!!it.on,line:d.fixed?1:(it.line===3?3:2)})}
  for(const it of base.items)if(!seen.has(it.id))items.push(it);
  return{items,amount:["full","net","both"].includes(p.amount)?p.amount:"full"};
}
function rowResolve(ctx,override){
  if(override)return rowNorm(override);
  const rp=_rowPrefs||{};
  return rowNorm((ctx&&rp.ov&&rp.ov[ctx])||rp.base||null);
}
// Builds the details line and the tag line of an entry row from the chosen layout.
function rowLines(e,P,x){
  const{cat,subLabel,card,tf,cp,rb,cu}=x,on=id=>{const it=P.items.find(z=>z.id===id);return !!(it&&it.on)};
  const ch=(k,txt,col)=>t("span",{key:k,style:{flexShrink:0,fontSize:12,color:col||c.td,background:(col||c.td)+"1f",borderRadius:6,padding:"1px 6px",whiteSpace:"nowrap"},children:txt});
  const ntRaw=e.note&&e.merchant&&e.note!==e.merchant&&e.note!=="Credit card bill payment"&&e.note!=="From statement"?e.note:"";
  const SRC={manual:"manual",statement:"statement",recurring:"recurring",loan_emi:"EMI",savings:"savings",scan:"scan",snap:"scan",voice:"voice",sms:"SMS",paste:"pasted"};
  const piece={
    time:()=>rdt(e),
    account:()=>subLabel||null,
    last4:()=>card&&card.last4?"··"+card.last4:null,
    fulldate:()=>new Date(e.date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}),
    weekday:()=>new Date(e.date).toLocaleDateString("en-GB",{weekday:"long"}),
    source:()=>e.source?(SRC[e.source]||e.source):"manual"};
  const chip={
    category:()=>(!tf&&!cp&&!rb)?ch("cat",cat.label,c.ac):null,
    subcategory:()=>(!tf&&!cp&&!rb&&e.subcategory)?ch("sub","› "+e.subcategory,c.ac):null,
    recurring:()=>e.source==="recurring"?ch("rec","🔁 recurring"):e.source==="loan_emi"?ch("emi","🏦 EMI"):null,
    split:()=>e.splitId?ch("spl","✂ split"):null,
    reimb:()=>(e.type==="expense"&&e.refunded&&rbAmt(e)>0)?ch("rf","↩ Refunded "+fm(rbAmt(e),cu),c.mt):
      (e.type==="expense"&&e.refundPending&&!e.reimbursedBy)?ch("rfp","⏳ Refund pending "+fm(e.refundPending.amount,cu),c.gd):
      (e.type==="expense"&&rbAmt(e)>0)?ch("rb","↩ "+fm(rbAmt(e),cu)+" back",c.mt):(e.reimbursable&&e.type==="expense")?ch("rbp","↩ reimbursable",c.gd):null,
    lent:()=>lentAmt(e)>0?ch("ln","🤝 lent "+fm(lentAmt(e),cu),c.gd):null,
    thread:()=>e.threadId?ch("th","🧵 thread"):null,
    needwant:()=>e.needWant?ch("nw",e.needWant==="need"?"need":"want"):null,
    cashback:()=>e.cashback>0?ch("cb","💸 "+fm(e.cashback,cu),c.mt):null,
    photos:()=>(e.photos&&e.photos.length)?ch("ph","📎 "+e.photos.length):null,
    note:()=>ntRaw?t("span",{key:"nt",className:"tru",style:{fontSize:12,color:c.td,minWidth:0},children:ntRaw}):null};
  const l2=[],l3=[];
  for(const it of P.items){
    if(!it.on||it.line===1)continue;
    if(piece[it.id]){const v=piece[it.id]();if(v)(it.line===3?l3:l2).push({id:it.id,t:v})}
    else if(chip[it.id]){const v=chip[it.id]();if(v)(it.line===3?l3:l2).push({id:it.id,n:v})}
  }
  // Text pieces on the tag line become small chips; chips on the details line become plain text.
  const toChip=(a)=>a.n||ch("p"+a.id,a.t);
  const toText=(a)=>a.t||(a.n&&a.n.props&&a.n.props.children)||"";
  const line2=l2.length?t("div",{className:"tru",style:{color:c.tm,fontSize:12,marginTop:2},children:l2.map(toText).filter(Boolean).join(" · ")}):null;
  const line3=l3.length?o("div",{className:"f ia",style:{gap:5,rowGap:4,marginTop:5,minWidth:0,flexWrap:"wrap"},children:l3.map(a=>a.n||toChip(a))}):null;
  return[line2,line3];
}
function TX({expense:e,accounts,cards,isLast,onClick,ledger,ctx,rp}){const P=rowResolve(ctx,rp),onI=id=>{const it=P.items.find(z=>z.id===id);return !!(it&&it.on)};const bs=useBsel(),bsOn=bs.has(e.id),bsMode=bs.size>0,bsOk=bselOk(e);const cat = co(e.category),
  acc = accounts?.find(a => a.id === e.accountId),
  card = (cards || []).find(cr => cr.id === e.cardId),
  tf = e.type === "transfer-out" || e.type === "transfer-in",
  cp = e.type === "card-payment",
  rb = e.type === "reimbursement",
  sg = e.type === "income" || e.type === "transfer-in" || rb ? "+" : "−",
  col = e.type === "income" || e.type === "transfer-in" || rb ? c.mt : cp ? c.gd : c.tx;let subLabel=card?`💳 ${card.name}`:acc?acc.name:"";if (tf) {
  const fa = accounts?.find(
      a => a.id === (e.fromId != null ? e.fromId : e.type === "transfer-out" ? e.accountId : null)
    ),
    ta = accounts?.find(
      a => a.id === (e.toId != null ? e.toId : e.type === "transfer-in" ? e.accountId : null)
    );
  if (e.potLabel)
    subLabel =
      e.savingsKind === "withdraw"
        ? `${e.potLabel} → ${ta?.name || "?"}`
        : `${fa?.name || "?"} → ${e.potLabel}`;
  else if (fa || ta) subLabel = `${fa?.name || "?"} → ${ta?.name || "?"}`;
}return o("button",{onClick:()=>{if(_bsel.fired){_bsel.fired=false;return}if(bsMode){if(bsOk)bselToggle(e.id);return}onClick&&onClick()},onPointerDown:()=>{_bsel.fired=false;clearTimeout(_bsel.timer);if(bsMode||!bsOk)return;_bsel.timer=setTimeout(()=>{_bsel.fired=true;try{navigator.vibrate&&navigator.vibrate(12)}catch{}bselToggle(e.id)},450)},onPointerUp:()=>clearTimeout(_bsel.timer),onPointerLeave:()=>clearTimeout(_bsel.timer),onPointerCancel:()=>clearTimeout(_bsel.timer),onContextMenu:ev=>{if(bsOk)ev.preventDefault()},className:"w100 f ia trc",style:{padding:"14px 16px",gap:12,borderBottom:isLast?"none":`1px solid ${c.brs}`,background:bsOn?c.ac+"1a":undefined,WebkitUserSelect:bsMode?"none":undefined,userSelect:bsMode?"none":undefined,WebkitTouchCallout:"none"},children:[t("div", {
  style: {
    width: 40,
    height: 40,
    borderRadius: 12,
    background: bsMode && bsOk ? (bsOn ? c.ac : "transparent") : c.sf2,
    border: bsMode && bsOk ? `1.5px solid ${bsOn ? c.ac : c.td}` : "none",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    fontSize: 18,
    flexShrink: 0,
    position: "relative"
  },
  children:
    bsMode && bsOk
      ? bsOn
        ? t(Check, { size: 18, color: "#0a0a0a" })
        : null
      : tf
        ? e.potId
          ? "🐖"
          : "↔"
        : cp
          ? "🪙"
          : rb
            ? "↩️"
            : cat.emoji
}),o("div",{className:"f1 tl minw0",children:[o("div", {
  className: "f ia",
  style: { gap: 6, minWidth: 0 },
  children: [
    t("div", {
      className: "tru",
      style: { fontSize: 15, fontWeight: 500, minWidth: 0 },
      children: e.merchant || e.payee || e.note || cat.label
    }),
    onI("stmt") && e.stmtChecked && t(StmtTick, { key: "vt" }),
    onI("stmt") &&
      e.source === "statement" &&
      t("span", {
        style: {
          flexShrink: 0,
          fontFamily: "var(--nf)",
          fontSize: 12,
          color: c.ac,
          background: c.ac + "22",
          borderRadius: 5,
          padding: "1px 5px"
        },
        children: "Stmt"
      }),
    onI("stmt") &&
      rb &&
      t("span", {
        style: {
          flexShrink: 0,
          fontFamily: "var(--nf)",
          fontSize: 12,
          color: c.mt,
          background: c.mt + "22",
          borderRadius: 5,
          padding: "1px 5px"
        },
        children: e.refund ? "Refund" : "Reimb"
      })
  ]
}),...rowLines(e,P,{cat,subLabel,card,tf,cp,rb,cu:e.currency||"₹"}),
    ledger&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,marginTop:3,letterSpacing:.3},children:ledger})]}),(()=>{const cu2=e.currency||acc?.currency||"₹",isEx=e.type==="expense",nt2=isEx?netAmt(e):e.amount,shown=P.amount==="net"&&isEx?nt2:e.amount;
    return o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:500,color:col},children:[sg,fm(shown,cu2)]}),P.amount==="both"&&isEx&&Math.abs(nt2-e.amount)>.005&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginTop:2},children:"you bear "+fm(nt2,cu2)})]})})()]})}

// === MARQUEE ===
function Pulse({data}){const items=useMemo(()=>{const tt=Date.now(),tds=ds(),mst=ps(new Date(),data.monthStartDay||1);const td=data.expenses.filter(e=>e.type==="expense"&&e.date>=tds).reduce((s,e)=>s+netAmt(e),0),me=data.expenses.filter(e=>e.type==="expense"&&e.date>=mst).reduce((s,e)=>s+netAmt(e),0),mi=data.expenses.filter(e=>e.type==="income"&&e.date>=mst).reduce((s,e)=>_ad(s,e.amount),0),nw=data.accounts.reduce((s,a)=>s+ab(a,data.expenses),0)-(data.cards||[]).filter(x=>x.type==="credit").reduce((s,cr)=>s+cc(cr,data.expenses).outstanding,0);const cards=data.cards||[];let cd=0;for(const cr of cards){if(cr.type!=="credit")continue;cd+=cc(cr,data.expenses).outstanding}const cu=data.currency||"$";const arr=[["TODAY",fs(td,cu)],["MONTH",fs(me,cu)],["INCOME",fs(mi,cu)],["NET WORTH",fs(nw,cu)]];if(cards.length)arr.push(["CARDS DUE",fs(cd,cu)]);return arr},[data]);const it=(l,v,k)=>o("span",{key:k,style:{display:"inline-flex",alignItems:"baseline",gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:l}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,fontWeight:500},children:v}),t("span",{style:{color:c.gd,fontSize:14},children:"·"})]});return t("div",{style:{overflow:"hidden",padding:"10px 0",borderTop:`1px solid ${c.brs}`,borderBottom:`1px solid ${c.brs}`,background:`linear-gradient(180deg,${c.sf} 0%,${c.bg} 100%)`},children:t("div",{className:"mqt",children:[...items,...items,...items].map((x,i)=>it(x[0],x[1],i))})})}

// === iOS ADD-TO-HOME-SCREEN TIP ===
function IOSTip(){
  const[show,sShow]=useState(()=>{try{const ua=navigator.userAgent||"";const isIOS=/iPhone|iPad|iPod/.test(ua)||(/Macintosh/.test(ua)&&navigator.maxTouchPoints>1);const installed=(window.matchMedia&&window.matchMedia("(display-mode: standalone)").matches)||window.navigator.standalone===true;return isIOS&&!installed&&!localStorage.getItem("etp-ios-tip")}catch{return false}});
  if(!show)return null;
  const dismiss=()=>{try{localStorage.setItem("etp-ios-tip","1")}catch{}sShow(false)};
  const inSafari=/Safari\//.test(navigator.userAgent)&&!/CriOS|FxiOS|EdgiOS|OPiOS/.test(navigator.userAgent);
  return o("div",{style:{margin:"10px 16px 0",padding:"13px 14px",background:`linear-gradient(135deg,${c.ac}1f 0%,${c.sfg} 60%)`,border:`1px solid ${c.ac}40`,borderRadius:14,display:"flex",alignItems:"flex-start",gap:10,width:"calc(100% - 32px)",maxWidth:408,boxSizing:"border-box"},children:[
    t("span",{style:{fontSize:20,flexShrink:0},children:"📲"}),
    o("div",{className:"f1 minw0",children:[
      t("div",{style:{fontSize:13,fontWeight:600,color:c.tx,marginBottom:2},children:"Install this app on your iPhone"}),
      t("div",{style:{fontSize:12,color:c.td,lineHeight:1.5},children:inSafari?"Tap the Share button (square with ↑) in Safari's toolbar, then scroll and tap \"Add to Home Screen\". You'll get an app icon that opens full-screen and works offline-first, like a native app.":"Open this page in Safari, tap the Share button (square with ↑), then \"Add to Home Screen\" to install it as an app."})
    ]}),
    t("button",{onClick:dismiss,style:{background:"transparent",border:"none",color:c.tm,flexShrink:0,padding:2,display:"flex"},children:t(X,{size:15})})
  ]})
}

