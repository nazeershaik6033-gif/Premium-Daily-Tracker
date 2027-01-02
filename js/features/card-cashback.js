// === CARD CASHBACK ===
// An expense paid by card can carry a cashback:
//   e.cashbackPct    the rate typed (null when only a rupee amount was typed)
//   e.cashback       rupees earned = amount × pct / 100, unless typed by hand (then e.cashbackManual is true)
//   e.cashbackStatus "pending" until the bank credits it, then "received"
// A card can carry card.cashbackPct (default rate that pre-fills the expense form) and card.cashbackCap
// (the most that can be earned in one statement cycle; debit cards use calendar months).
const cbR2=x=>Math.round((Number(x)||0)*100)/100;
const cbPctClean=v=>{v=String(v).replace(/[^\d.]/g,"");return parseFloat(v)>100?"100":v};
const cbAmt=(amount,pct)=>cbR2((Number(amount)||0)*(Number(pct)||0)/100);
const cbOn=e=>!!e&&e.type==="expense"&&!!e.cardId&&Number(e.cashback)>0;
const cbDim=(y,m)=>new Date(y,m+1,0).getDate();
const cbSD=card=>card&&card.type==="credit"?Math.min(31,Math.max(1,card.statementDay||1)):1;
const cbNextDay=ts=>{const d=new Date(ts);return new Date(d.getFullYear(),d.getMonth(),d.getDate()+1).getTime()};
// Cycles run from one statement date to the next, exactly like the card screen's statement logic.
function cbCycleStart(card,ts){
  const sD=cbSD(card),d=new Date(ts);let y=d.getFullYear(),m=d.getMonth();
  if(d.getDate()<Math.min(sD,cbDim(y,m))){m-=1;if(m<0){m=11;y-=1}}
  return new Date(y,m,Math.min(sD,cbDim(y,m))).getTime();
}
function cbCycleEnd(card,start){
  const sD=cbSD(card),d=new Date(start);let y=d.getFullYear(),m=d.getMonth()+1;
  if(m>11){m=0;y+=1}
  return new Date(y,m,Math.min(sD,cbDim(y,m))).getTime();
}
// Walks the card's cashback oldest-first; inside each cycle the cap (if any) is used up first-come-first-served,
// so a range that covers only part of a cycle still gets the right figure.
function cbCalc(card,expenses){
  const cap=Number(card&&card.cashbackCap)>0?Number(card.cashbackCap):null;
  const list=(expenses||[]).filter(e=>e.cardId===card.id&&cbOn(e)).sort((a,b)=>a.date-b.date||(a.id>b.id?1:-1));
  const eff=new Map(),used=new Map(),raw=new Map();
  for(const e of list){
    const k=cbCycleStart(card,e.date),r=cbR2(e.cashback),left=cap==null?r:Math.max(0,cap-(used.get(k)||0)),take=cbR2(Math.min(r,left));
    used.set(k,cbR2((used.get(k)||0)+take));raw.set(k,cbR2((raw.get(k)||0)+r));eff.set(e.id,{raw:r,eff:take});
  }
  return{list,eff,used,raw,cap};
}
// Cashback earned by one card between `from` (inclusive) and `to` (exclusive).
function cbSummary(card,expenses,from,to){
  const k=cbCalc(card,expenses),rows=k.list.filter(e=>e.date>=from&&e.date<to).map(e=>({e,...k.eff.get(e.id)}));
  let total=0,raw=0,pending=0,received=0,spend=0;
  for(const r of rows){raw+=r.raw;total+=r.eff;spend+=Number(r.e.amount)||0;if(r.e.cashbackStatus==="received")received+=r.eff;else pending+=r.eff}
  const cycles=[];
  if(rows.length){
    let s=cbCycleStart(card,rows[0].e.date);const last=rows[rows.length-1].e.date;
    for(let n=0;s<=last&&n<240;n++){const nx=cbCycleEnd(card,s);if(k.raw.has(s))cycles.push({start:s,end:nx,used:k.used.get(s)||0,raw:k.raw.get(s)||0});s=nx}
  }
  const missing=(expenses||[]).filter(e=>e.cardId===card.id&&e.type==="expense"&&!cbOn(e)&&e.date>=from&&e.date<to);
  return{rows,total:cbR2(total),raw:cbR2(raw),capped:cbR2(raw-total),pending:cbR2(pending),received:cbR2(received),count:rows.length,spend:cbR2(spend),
    avgPct:spend>0?total/spend*100:0,cap:k.cap,cycles,missing};
}
// Ranges: this/last statement cycle, this/last calendar month, everything, or a typed From → To (both days included).
function cbRange(mode,card,now,cFrom,cTo){
  now=now||Date.now();
  if(mode==="cycle"){const s=cbCycleStart(card,now);return{s,e:cbCycleEnd(card,s)}}
  if(mode==="last"){const cs=cbCycleStart(card,now);return{s:cbCycleStart(card,cs-1),e:cs}}
  const d=new Date(now);
  if(mode==="month")return{s:new Date(d.getFullYear(),d.getMonth(),1).getTime(),e:new Date(d.getFullYear(),d.getMonth()+1,1).getTime()};
  if(mode==="lastmonth")return{s:new Date(d.getFullYear(),d.getMonth()-1,1).getTime(),e:new Date(d.getFullYear(),d.getMonth(),1).getTime()};
  if(mode==="all")return{s:0,e:Infinity};
  if(mode==="custom"){let a=lnFromYMD(cFrom),b=lnFromYMD(cTo);if(!a||!b)return null;if(b<a){const x=a;a=b;b=x}return{s:a,e:cbNextDay(b)}}
  return null;
}
const cbLabel=r=>!r?"":r.e===Infinity?"All time":(()=>{const a=lnFmtD(r.s),b=lnFmtD(r.e-1);return a===b?a:a+" – "+b})();

// --- cashback on the card screen and the all-cards summary ---
const cbChip=(on,label,onClick,key,col)=>t("button",{key,onClick,className:"act95 trt",style:{flexShrink:0,padding:"6px 12px",borderRadius:999,fontSize:12,whiteSpace:"nowrap",background:on?(col||c.ac)+"26":c.sf2,border:`1px solid ${on?(col||c.ac):c.brs}`,color:on?c.tx:c.td,fontWeight:on?600:400},children:label});
const cbPill=(received,onClick)=>t(onClick?"button":"span",{onClick,className:onClick?"act95 trt":undefined,style:{flexShrink:0,fontSize:12,padding:"3px 9px",borderRadius:999,background:(received?c.mt:c.gd)+"22",border:`1px solid ${(received?c.mt:c.gd)}66`,color:received?c.mt:c.gd,whiteSpace:"nowrap"},children:received?"✓ Received":"⏳ Pending"});
const CB_CREDIT_MODES=[["cycle","This cycle"],["last","Last cycle"],["custom","Custom dates"],["month","This month"],["all","All time"]];
const CB_DEBIT_MODES=[["month","This month"],["lastmonth","Last month"],["custom","Custom dates"],["all","All time"]];
// hero: inside the Aurora gradient hero, where every text is white, so the tile is frosted glass, not a light fill.
const cbTile=(k,v,col,hero)=>o("div",{key:k,"data-cbtile":k,style:{flex:1,minWidth:0,background:hero?"rgba(255,255,255,.16)":c.sf2,border:hero?"1px solid rgba(255,255,255,.28)":"none",borderRadius:12,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col,marginTop:3},children:v})]});
// Cap use per statement cycle: "₹1,000 of ₹1,000" with a bar, and what went over.
function CbCapRows({sm,cur}){
  if(!sm.cap||!sm.cycles.length)return null;
  return o("div",{style:{marginTop:12,paddingTop:10,borderTop:`1px solid ${c.brs}`},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Cap · "+fm(sm.cap,cur)+" Per cycle"}),
    ...sm.cycles.slice(-3).map(cy=>{const full=cy.used>=sm.cap-0.005,over=cbR2(cy.raw-cy.used);return o("div",{key:cy.start,style:{marginBottom:8},children:[
      o("div",{className:"f jb",style:{fontSize:12,color:c.td,marginBottom:3},children:[t("span",{children:cbLabel({s:cy.start,e:cy.end})}),t("span",{style:{fontFamily:'var(--nf)',color:full?c.gd:c.tx},children:fm(cy.used,cur)+" of "+fm(sm.cap,cur)})]}),
      t("div",{style:{height:6,borderRadius:3,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,cy.used/sm.cap*100)+"%",height:"100%",background:full?c.gd:c.mt,borderRadius:3,transition:"width .8s cubic-bezier(.2,.8,.2,1)"}})}),
      over>0.005&&t("div",{style:{fontSize:12,color:c.gd,marginTop:3},children:fm(over,cur)+" earned over the cap isn't counted"})]})})]});
}
// Set one % on a card's expenses in a date range.
function CbApplySheet({card,data,range,onClose,onApply}){
  const cur=data.currency;
  const[pct,sPct]=useState(card.cashbackPct>0?String(card.cashbackPct):"");const[only,sOnly]=useState(true);
  const inRange=(data.expenses||[]).filter(e=>e.cardId===card.id&&e.type==="expense"&&e.date>=range.s&&e.date<range.e);
  const target=only?inRange.filter(e=>!cbOn(e)):inRange,p=parseFloat(pct),total=p>0?target.reduce((a,e)=>a+cbAmt(e.amount,p),0):0,over=!only?inRange.filter(cbOn).length:0;
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Set cashback %",`${card.name} · ${cbLabel(range)}`),
    lnLbl("Cashback %"),t("input",{value:pct,autoFocus:true,inputMode:"decimal",placeholder:"e.g., 5",onChange:e=>sPct(cbPctClean(e.target.value)),style:lnInp()}),
    o("div",{className:"f fw",style:{gap:6,marginTop:10},children:[1,2,5,10].map(v=>cbChip(parseFloat(pct)===v,v+"%",()=>sPct(String(v)),"q"+v))}),
    lnLbl("Apply to"),
    o("div",{className:"f",style:{gap:8},children:[cbChip(only,"Only without cashback",()=>sOnly(true),"m"),cbChip(!only,"All in range",()=>sOnly(false),"a")]}),
    o("div",{style:{background:c.sf2,borderRadius:12,padding:"11px 13px",marginTop:14,fontSize:12.5,color:c.td,lineHeight:1.55},children:[
      t("b",{style:{color:c.tx},children:target.length+" expense"+(target.length===1?"":"s")}),p>0?[" → ",t("b",{key:"t",style:{color:c.mt,fontFamily:'var(--nf)'},children:fm(total,cur)}),t("span",{key:"s",children:" cashback, marked pending"})]:" — enter a % to see the total",
      over>0&&t("div",{style:{color:c.gd,marginTop:4,fontSize:12},children:over+" existing cashback figure"+(over===1?"":"s")+" will be replaced."})]}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",onClose),lnBtn("Apply",()=>{if(p>0&&target.length)onApply(target.map(e=>e.id),p)},true,{opacity:p>0&&target.length?1:.5})]})]})});
}
// The card screen's cashback summary: pick any From → To (or a cycle) and get the total.
function CardCashback({card,data,onTx,onBulkEdit,onSaveCard}){
  const[rules,sRules]=useState(false);
  const cur=data.currency,credit=card.type==="credit",modes=credit?CB_CREDIT_MODES:CB_DEBIT_MODES;
  const[mode,sMode]=useState(credit?"cycle":"month");const[cFrom,sCFrom]=useState("");const[cTo,sCTo]=useState("");
  const[list,sList]=useState(false);const[sheet,sSheet]=useState(null);
  const range=cbRange(mode,card,Date.now(),cFrom,cTo),sm=range?cbSummary(card,data.expenses,range.s,range.e):null;
  const anyEver=(data.expenses||[]).some(e=>e.cardId===card.id&&cbOn(e));
  const pendRows=sm?sm.rows.filter(r=>r.e.cashbackStatus!=="received"&&r.eff>0):[];
  const apply=(ids,pct)=>{onBulkEdit&&onBulkEdit(ids,{__cashback:{pct}});sSheet(null)};
  return o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${anyEver?c.mt+"40":c.brs}`,padding:18,marginBottom:16},children:[
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"💸 Cashback"}),
      o("div",{className:"f",style:{gap:6},children:[onSaveCard&&t("button",{"data-cb":"cardrules",onClick:()=>sRules(true),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"Rules ›"}),
      range&&onBulkEdit&&t("button",{onClick:()=>sSheet({k:"apply"}),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"Set % ›"})]})]}),
    rules&&t(CbRulesSheet,{card,data,onClose:()=>sRules(false),onSave:x=>{onSaveCard(x);sRules(false)}}),
    o("div",{className:"f",style:{gap:6,overflowX:"auto",paddingBottom:2},children:modes.map(([k,l])=>cbChip(mode===k,l,()=>sMode(k),k))}),
    mode==="custom"&&o("div",{className:"f ia",style:{gap:8,marginTop:10},children:[
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"From"}),t("input",{type:"date",value:cFrom,onChange:e=>sCFrom(e.target.value),style:riDateInp()})]}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"To"}),t("input",{type:"date",value:cTo,onChange:e=>sCTo(e.target.value),style:riDateInp()})]})]}),
    !sm?t("div",{style:{fontSize:12.5,color:c.tm,padding:"16px 0 4px"},children:"Pick a start and end date."}):o(Fragment,{children:[
      t("div",{style:{fontSize:12,color:c.tm,margin:"12px 0 2px"},children:cbLabel(range)}),
      o("div",{className:"f ib",style:{gap:8,flexWrap:"wrap"},children:[t(CountUp,{v:sm.total,fmt:v=>fm(v,cur),style:{fontFamily:'var(--nf)',fontSize:32,fontWeight:300,color:sm.total>0?c.mt:c.tx,letterSpacing:-1}}),t("span",{style:{fontSize:12,color:c.td},children:"earned"})]}),
      t("div",{style:{fontSize:12,color:c.td,marginTop:4,lineHeight:1.45},children:sm.count?`${sm.count} expense${sm.count===1?"":"s"} · ${fm(sm.spend,cur)} spent · ${sm.avgPct.toFixed(sm.avgPct%1?2:0)}% on average`:anyEver?"No cashback in this range.":"No cashback logged on this card yet. Add a % when you log an expense, or set one for past expenses."}),
      sm.count>0&&o("div",{className:"f",style:{gap:8,marginTop:12},children:[cbTile("⏳ Pending",fm(sm.pending,cur),c.gd),cbTile("✓ Received",fm(sm.received,cur),c.mt)]}),
      sm.count>0&&pendRows.length>0&&onBulkEdit&&t("button",{onClick:()=>sSheet({k:"recv"}),className:"w100 act95 trt",style:{marginTop:8,padding:"9px 0",background:"transparent",border:`1px solid ${c.mt}55`,borderRadius:10,color:c.mt,fontSize:12.5},children:`Mark ${pendRows.length} pending as received`}),
      t(CbCapRows,{sm,cur}),
      sm.missing.length>0&&onBulkEdit&&o("div",{className:"f ia jb",style:{marginTop:12,padding:"9px 12px",background:c.sf2,borderRadius:10,gap:10},children:[t("span",{style:{fontSize:12,color:c.td,lineHeight:1.4},children:`${sm.missing.length} card expense${sm.missing.length===1?"":"s"} in this range ${sm.missing.length===1?"has":"have"} no cashback set`}),t("button",{onClick:()=>sSheet({k:"apply"}),className:"act95 trt",style:{flexShrink:0,background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Set % ›"})]}),
      sm.count>0&&t("button",{onClick:()=>sList(v=>!v),className:"w100 f ia jb act95 trt",style:{marginTop:12,padding:"8px 0",background:"transparent",border:"none",color:c.td,fontSize:12.5,borderTop:`1px solid ${c.brs}`},children:[t("span",{children:(list?"Hide":"Show")+" entries · "+sm.count}),t("span",{style:{transform:list?"rotate(90deg)":"none",transition:"transform .2s"},children:"›"})]}),
      list&&o("div",{children:sm.rows.slice().reverse().map(r=>{const e=r.e,capped=r.eff<r.raw-0.005;return o("div",{key:e.id,className:"f ia jb",style:{gap:8,padding:"8px 0",borderTop:`1px solid ${c.brs}`},children:[
        o("button",{onClick:()=>onTx&&onTx(e),className:"f1 minw0 tl act98 trt",style:{background:"transparent",border:"none",color:"inherit",padding:0,textAlign:"left"},children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:e.merchant||e.payee||e.note||co(e.category).label}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:lnFmtD(e.date)+" · "+fm(e.amount,e.currency||cur)+(e.cashbackPct>0&&!e.cashbackManual?" · "+e.cashbackPct+"%":"")})]}),
        o("div",{className:"tr",style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.mt},children:fm(r.eff,cur)}),capped&&t("div",{style:{fontSize:12,color:c.gd},children:"of "+fm(r.raw,cur)+" (cap)"})]}),
        cbPill(e.cashbackStatus==="received",onBulkEdit?()=>onBulkEdit([e.id],{__cbStatus:e.cashbackStatus==="received"?"pending":"received"}):null)]})})})]}),
    sheet&&sheet.k==="apply"&&range&&t(CbApplySheet,{card,data,range,onClose:()=>sSheet(null),onApply:apply}),
    sheet&&sheet.k==="recv"&&sm&&t(CSht,{onClose:()=>sSheet(null),title:"Mark as received?",subtitle:`${pendRows.length} pending cashback${pendRows.length===1?"":"s"} worth ${fm(pendRows.reduce((a,r)=>a+r.eff,0),cur)} in ${cbLabel(range)} will be marked as credited by the bank.`,confirmLabel:"Mark received",danger:false,onConfirm:()=>{onBulkEdit(pendRows.map(r=>r.e.id),{__cbStatus:"received"});sSheet(null)}})
  ]});
}
// All cards in one place: each card's own cycle (or one shared range) and a grand total.
const CBS_MODES=[["cycle","Each card's cycle"],["last","Last cycle"],["month","This month"],["lastmonth","Last month"],["all","All time"],["custom","Custom dates"]];
function CashbackSummary({data,onClose,onSelectCard,onSaveCard,onBulkEdit}){
  const cur=data.currency,cards=data.cards||[];
  const[which,sWhich]=useState(false),[rules,sRules]=useState(null);
  const[mode,sMode]=useState("cycle");const[cFrom,sCFrom]=useState("");const[cTo,sCTo]=useState("");
  const now=Date.now();
  const per=cards.map(card=>{const r=cbRange(mode,card,now,cFrom,cTo);return{card,range:r,sm:r?cbSummary(card,data.expenses,r.s,r.e):null}});
  const earn=per.filter(x=>x.sm&&x.sm.count>0).sort((a,b)=>b.sm.total-a.sm.total),idle=per.filter(x=>!(x.sm&&x.sm.count>0));
  const sum=f=>cbR2(earn.reduce((a,x)=>a+f(x.sm),0)),total=sum(m=>m.total),pend=sum(m=>m.pending),recv=sum(m=>m.received),n=earn.reduce((a,x)=>a+x.sm.count,0),spend=sum(m=>m.spend);
  const same=mode==="month"||mode==="lastmonth"||mode==="all"||mode==="custom";
  // On the gradient hero the bar needs bright colours to read; elsewhere the theme's.
  const PAL=[c.mt,"#7FB8FF","#C9A6FF",c.gd,"#FF9F6B","#5EC8C8","#F49BD0"],PALH=["#FFFFFF","#FFD166","#7CF0C0","#FFB4C8","#A5D8FF","#FFC48A","#D6C2FF"];
  const ix=id=>Math.max(0,earn.findIndex(x=>x.card.id===id)),colList=id=>PAL[ix(id)%PAL.length],colOf=id=>(c.aurora?PALH:PAL)[ix(id)%PAL.length];
  const ready=mode!=="custom"||(cFrom&&cTo);
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t("style",{children:RI_CSS}),
    t(SH,{title:t("em",{children:"Cashback"}),onBack:onClose}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:14,lineHeight:1.5},children:"Cashback you've logged on your cards. Cards have different billing cycles, so each one uses its own dates unless you pick a shared range."}),
    o("div",{className:"f",style:{gap:8,marginBottom:12},children:[
      t("button",{"data-cb":"which",onClick:()=>sWhich(true),className:"f1 act95 trt",style:{height:44,borderRadius:999,border:"none",background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:13,fontWeight:600},children:"🏆 Which card?"}),
      cards.length>0&&onSaveCard&&t("button",{"data-cb":"rules",onClick:()=>sRules(cards[0]),className:"f1 act95 trt",style:{height:44,borderRadius:999,border:"none",background:c.sf2,color:c.tx,fontSize:13,fontWeight:600},children:"⚙️ Card rules"})]}),
    o("div",{className:"f",style:{gap:6,overflowX:"auto",paddingBottom:2},children:CBS_MODES.map(([k,l])=>cbChip(mode===k,l,()=>sMode(k),k))}),
    mode==="custom"&&o("div",{className:"f ia",style:{gap:8,marginTop:10},children:[
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"From"}),t("input",{type:"date",value:cFrom,onChange:e=>sCFrom(e.target.value),style:riDateInp()})]}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"To"}),t("input",{type:"date",value:cTo,onChange:e=>sCTo(e.target.value),style:riDateInp()})]})]}),
    !ready?t("div",{style:{fontSize:12.5,color:c.tm,padding:"22px 0"},children:"Pick a start and end date."}):o(Fragment,{children:[
      o("div",{"data-hero":"cashback",className:"ri-in"+(c.aurora?" au-hero":""),style:{marginTop:14,background:`linear-gradient(135deg,${c.mt}1f 0%,${c.sfg} 70%)`,border:`1px solid ${c.mt}40`,borderRadius:20,padding:18},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Total cashback"+(same&&cbRange(mode,cards[0]||{},now,cFrom,cTo)?" · "+cbLabel(cbRange(mode,cards[0]||{},now,cFrom,cTo)):"")}),
        o("div",{style:{margin:"6px 0 4px"},children:t(CountUp,{v:total,fmt:v=>fm(v,cur),style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:300,color:total>0?c.mt:c.tx,letterSpacing:-1}})}),
        t("div",{style:{fontSize:12,color:c.td},children:n?`${n} expense${n===1?"":"s"} on ${earn.length} card${earn.length===1?"":"s"} · ${fm(spend,cur)} spent`:"Nothing logged in this range yet."}),
        n>0&&o("div",{className:"f",style:{gap:8,marginTop:12},children:[cbTile("⏳ Pending",fm(pend,cur),c.gd,c.aurora),cbTile("✓ Received",fm(recv,cur),c.mt,c.aurora)]}),
        n>0&&total>0&&o(Fragment,{children:[
          t("div",{"data-cbbar":"1",className:"f",style:{height:8,borderRadius:4,overflow:"hidden",marginTop:14,gap:2,background:c.aurora?"rgba(255,255,255,.22)":c.sf2},
            children:earn.map(x=>t("div",{key:x.card.id,title:x.card.name+" "+fm(x.sm.total,cur),style:{width:x.sm.total/total*100+"%",background:colOf(x.card.id),borderRadius:4}}))}),
          t("div",{className:"f fw",style:{gap:"4px 12px",marginTop:8},children:earn.map(x=>o("span",{key:x.card.id,className:"f ia",style:{gap:5,fontSize:12},children:[
            t("span",{style:{width:8,height:8,borderRadius:4,background:colOf(x.card.id),flexShrink:0}}),x.card.name+" "+fm(x.sm.total,cur)]}))})]})]}),
      ...earn.map((x,i)=>{const{card,sm,range}=x;return o("div",{key:card.id,"data-cbcard":card.id,children:[o("button",{onClick:()=>onSelectCard(card),className:"ri-in w100 act98 trt",style:{animationDelay:Math.min(i,8)*45+"ms",display:"block",textAlign:"left",marginTop:12,padding:"14px 16px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,color:"inherit",borderLeft:`4px solid ${colList(card.id)}`},children:[
        o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontSize:15,color:c.tx,fontWeight:600},children:"💳 "+card.name+(card.last4?" ····"+card.last4:"")}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:cbLabel(range)+" · "+sm.count+" expense"+(sm.count===1?"":"s")})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:19,color:c.mt,flexShrink:0},children:fm(sm.total,cur)})]}),
        o("div",{className:"f jb",style:{marginTop:8,fontSize:12},children:[t("span",{style:{color:c.gd},children:"⏳ "+fm(sm.pending,cur)}),t("span",{style:{color:c.mt},children:"✓ "+fm(sm.received,cur)}),t("span",{style:{color:c.tm},children:sm.avgPct.toFixed(sm.avgPct%1?2:0)+"% avg"})]}),
        sm.cap&&sm.cycles.length>0&&(()=>{const cy=sm.cycles[sm.cycles.length-1];return o("div",{style:{marginTop:8},children:[t("div",{style:{height:5,borderRadius:3,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,cy.used/sm.cap*100)+"%",height:"100%",background:cy.used>=sm.cap-0.005?c.gd:c.mt}})}),t("div",{style:{fontSize:12,color:c.tm,marginTop:3},children:"Cap "+fm(cy.used,cur)+" of "+fm(sm.cap,cur)+" in "+cbLabel({s:cy.start,e:cy.end})})]})})()]}),t(CbCardBar,{card,sm,data,onRules:onSaveCard?()=>sRules(card):null,onRecv:onBulkEdit?ids=>onBulkEdit(ids,{__cbStatus:"received"}):null})]})}),
      t(CbMissed,{data,mode,cards,now,cFrom,cTo}),
      idle.length>0&&n>0&&o("div",{style:{marginTop:14,fontSize:12,color:c.tm,lineHeight:1.6},children:["No cashback in this range: ",...idle.map((x,i)=>t("button",{key:x.card.id,onClick:()=>onSelectCard(x.card),className:"act95 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:12,padding:0,textDecoration:"underline"},children:x.card.name+(i<idle.length-1?", ":"")}))]}),
      n===0&&o("div",{style:{marginTop:14,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:16,fontSize:13,color:c.td,lineHeight:1.55},children:["Pick a card when you add an expense and a ",t("b",{style:{color:c.tx},children:"Cashback %"})," field appears — the rupee amount is worked out for you. You can also set a default % and a cap on each card, or open a card to add a % to past expenses.",cards.length>0&&o("div",{className:"f fw",style:{gap:6,marginTop:12},children:cards.map(cd=>cbChip(false,"💳 "+cd.name,()=>onSelectCard(cd),cd.id))})]})]}),
    which&&t(CbWhichSheet,{data,onClose:()=>sWhich(false),onRules:onSaveCard?cd=>{sWhich(false);sRules(cd)}:null}),
    rules&&t(CbRulesSheet,{key:rules.id,card:rules,data,onPick:sRules,onClose:()=>sRules(null),onSave:x=>{onSaveCard(x);sRules(null)}}),
  ]});
}

function CardDet({data,cardId,onClose,onEdit,onPay,onEditPay,onDeletePay,onDelete,onTx,onAddStmt,onUpdStmt,onDelStmt,onCardReconcile,onRevertCardReconcile,onBulkEdit,onSaveCard}){const card=(data.cards||[]).find(x=>x.id===cardId);const[pO,sPO]=useState(false);const[cD,sCD]=useState(false);const[rcO,sRcO]=useState(false);const[rvConf,sRvConf]=useState(false);const[tab,sTab]=useState("overview");const[fMode,sFMode]=useState("all");const[cFrom,sCFrom]=useState("");const[cTo,sCTo]=useState("");if(!card)return null;
  const cy=card.type==="credit"?cc(card,data.expenses):null;
  const cE=useMemo(()=>data.expenses.filter(e=>e.cardId===cardId).sort((a,b)=>b.date-a.date),[data.expenses,cardId]);
  const _ymd2=ts=>{const d2=new Date(ts);return d2.getFullYear()+"-"+String(d2.getMonth()+1).padStart(2,"0")+"-"+String(d2.getDate()).padStart(2,"0")};
  const range=useMemo(()=>{
    if(fMode==="cycle"&&cy)return{s:cy.lastClose,e:cy.nextClose,lbl:"this_cycle"};
    if(fMode==="last"&&cy){const p=ccPeriod(card,data.expenses,cy.lastClose);return{s:p.start,e:p.end,lbl:"last_cycle"}}
    if(fMode==="custom"&&cFrom&&cTo){const s=new Date(cFrom+"T00:00:00").getTime(),e=new Date(cTo+"T00:00:00").getTime()+864e5;return{s,e,lbl:cFrom+"_"+cTo}}
    return null;
  },[fMode,cy,cFrom,cTo,card,data.expenses]);
  const fE=useMemo(()=>range?cE.filter(e=>e.date>=range.s&&e.date<range.e):cE,[cE,range]);
  // Running available-credit (limit − used) after each transaction, computed over full history.
  const availMap=useMemo(()=>{const m={};const chrono=[...data.expenses.filter(e=>e.cardId===cardId)].sort((a,b)=>a.date-b.date||(a.id>b.id?1:-1));let used=0;for(const e of chrono){if(e.type==="card-payment"||e.type==="reimbursement")used-=e.amount;else used+=e.amount;m[e.id]=card.limit!=null?card.limit-used:used}return m},[data.expenses,cardId,card.limit]);
  const mE=Math.max(0,cE.filter(e=>e.date>=ps(new Date(),data.monthStartDay)&&e.type!=="card-payment").reduce((s,e)=>s+(e.type==="reimbursement"?-e.amount:e.amount),0));
  const aE=Math.max(0,cE.filter(e=>e.type!=="card-payment").reduce((s,e)=>s+(e.type==="reimbursement"?-e.amount:e.amount),0));
  const g=gr(card.gradient||"ink"),nw=NW.find(x=>x.id===card.network)||NW[5];
  const recBal=cardBal(card,data.expenses,data.cardOpeningBalances||[]);
  const cardOBs=(data.cardOpeningBalances||[]).filter(ob=>ob.cardId===cardId).sort((a,b)=>b.date-a.date);
  const lastRec=cardOBs[0]||null;
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:card.name}),onBack:onClose,right:t("button",{onClick:onEdit,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.sfg,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Pencil,{size:16,color:c.ac})})}),
  o("div",{style:{borderRadius:20,padding:24,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,position:"relative",overflow:"hidden",boxShadow:"0 12px 36px rgba(0,0,0,0.5)",marginBottom:20},children:[
    t("div",{style:{position:"absolute",top:-60,right:-40,width:200,height:200,borderRadius:"50%",background:"rgba(255,255,255,0.06)"}}),
    o("div",{className:"f ist jb",style:{position:"relative",marginBottom:32},children:[o("div",{children:[t("div",{style:{fontSize:12,color:"rgba(255,255,255,0.7)",fontFamily:'var(--nf)',fontWeight:500},children:(card.bankName||"Bank").toUpperCase()}),t("div",{style:{fontSize:18,color:"#fff",fontWeight:600,marginTop:4},children:card.name})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:"#fff",fontWeight:700},children:nw.label})]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:18,color:"#fff",position:"relative",marginBottom:24,fontWeight:500},children:card.last4?`•••• •••• •••• ${card.last4}`:"•••• •••• •••• ····"}),
    o("div",{className:"f ia jb",style:{position:"relative"},children:[o("div",{children:[t("div",{style:{fontSize:12,color:"rgba(255,255,255,0.6)",fontFamily:'var(--nf)'},children:"Cardholder"}),t("div",{style:{fontSize:13,color:"#fff",marginTop:3,fontWeight:600},children:(card.cardholderName||"You").toUpperCase()})]}),o("div",{className:"trg",children:[t("div",{style:{fontSize:12,color:"rgba(255,255,255,0.6)",fontFamily:'var(--nf)'},children:"Type"}),t("div",{style:{fontSize:13,color:"#fff",marginTop:3,fontWeight:600},children:card.type})]})]}),
  ]}),
  card.type==="credit"&&o("div",{className:"f ia",style:{gap:6,marginBottom:16,background:c.sf2,borderRadius:12,padding:4},children:[{k:"overview",l:"Overview"},{k:"stmts",l:"Statements"}].map(tb=>t("button",{key:tb.k,onClick:()=>sTab(tb.k),className:"act95 tr",style:{flex:1,padding:"9px 0",borderRadius:9,border:"none",fontSize:13,fontWeight:tab===tb.k?600:400,background:tab===tb.k?(c.aurora?c.ac+"24":c.ac):"transparent",color:tab===tb.k?(c.aurora?c.ac:(c.onAc||"#0a0a0a")):c.td},children:tb.l}))}),
  card.type==="credit"&&tab==="stmts"&&t(CardStmts,{card,data,onAddStmt,onUpdStmt,onDelStmt,onTx}),
  (card.type!=="credit"||tab==="overview")&&o(Fragment,{children:[
  recBal!==null&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${recBal>0?c.co+"55":c.mt+"55"}`,padding:18,marginBottom:16},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Reconciled balance"}),
      t(Pl,{col:recBal>0?c.co:c.mt,children:recBal>0?"Outstanding":"Clear"}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:300,color:recBal>0?c.tx:c.mt,lineHeight:1,letterSpacing:-1,marginBottom:10},children:fm(recBal,data.currency)}),
    lastRec&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Reconciled on "+new Date(lastRec.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})+" · "+fm(lastRec.amount,data.currency)+" opening"}),
  ]}),
  cy&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    o("div",{className:"f ia jb",style:{marginBottom:14},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Current statement"}),cy.outstanding>0?t(Pl,{col:cy.overdue?c.ro:c.co,children:cy.overdue?"Overdue":`${cy.daysUntilDue}d LEFT`}):t(Pl,{col:c.mt,children:"Paid"})]}),
    o("div",{className:"g g2",style:{gap:16,marginBottom:14},children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Outstanding"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:cy.outstanding>0?(cy.overdue?c.ro:c.tx):c.mt,marginTop:4,lineHeight:1,letterSpacing:-1},children:fm(cy.outstanding,data.currency)})]}),o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Due by"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:18,color:c.tx,marginTop:6,fontWeight:500},children:new Date(cy.dueDate).toLocaleDateString("en-US",{month:"short",day:"numeric"})}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:cy.daysUntilDue>0?`in ${cy.daysUntilDue} days`:`${Math.abs(cy.daysUntilDue)} days overdue`})]})]}),
    t(Hr,{mt:"4px",mb:"14px"}),
    o("div",{className:"g g3",style:{gap:8,fontSize:12},children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Stmt total"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,fontWeight:500,marginTop:2},children:fm(cy.lastStmt,data.currency)})]}),o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Paid"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.mt,fontWeight:500,marginTop:2},children:fm(cy.paidSinceClose,data.currency)})]}),o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Next cycle"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.gd,fontWeight:500,marginTop:2},children:fm(cy.currentSpend,data.currency)})]})]}),
    cy.outstanding>0&&t("button",{onClick:()=>sPO(true),className:"w100 act98 tr",style:{marginTop:14,padding:"14px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontWeight:600,fontSize:15,border:"none",letterSpacing:.3},children:"Pay statement"}),
  ]}),
  t(CardCashback,{card,data,onTx,onBulkEdit,onSaveCard}),
  o("div",{className:"g g2",style:{gap:8,marginBottom:16},children:[o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"14px 16px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"This month"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:18,fontWeight:500,color:c.co,marginTop:4},children:fm(mE,data.currency)})]}),o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"14px 16px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"All-time"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:18,fontWeight:500,marginTop:4},children:fm(aE,data.currency)})]})]}),
  o("div",{className:"f ib jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Transactions"}),o("div",{className:"f ia",style:{gap:6},children:[t("button",{onClick:()=>{if(!fE.length){alert("No transactions to export for this range.");return}exportCardTxns(card,fE,data.currency,range?range.lbl:"all")},disabled:!fE.length,className:"act95 tr f ia",style:{gap:5,padding:"6px 11px",background:fE.length?c.sf2:c.sfg,border:`1px solid ${c.brs}`,borderRadius:9,color:fE.length?c.tx:c.tm,fontSize:12,fontWeight:500},children:[t(Dl,{size:13}),t("span",{children:"CSV"})]}),t("button",{onClick:()=>{if(!fE.length){alert("No transactions to export for this range.");return}exportTxnsPdf((card.name||"Card")+(range?" "+range.lbl:" all"),fE,data.accounts,data.currency)},disabled:!fE.length,className:"act95 tr f ia",style:{gap:5,padding:"6px 11px",background:fE.length?c.sf2:c.sfg,border:`1px solid ${c.brs}`,borderRadius:9,color:fE.length?c.tx:c.tm,fontSize:12,fontWeight:500},children:[t(Dl,{size:13}),t("span",{children:"PDF"})]})]})]}),
  o("div",{className:"f ia",style:{gap:6,marginBottom:cFrom||cTo||fMode==="custom"?8:12,overflowX:"auto",paddingBottom:2},children:[{k:"all",l:"All"},...(cy?[{k:"cycle",l:"This cycle"},{k:"last",l:"Last cycle"}]:[]),{k:"custom",l:"Custom"}].map(o2=>t("button",{key:o2.k,onClick:()=>sFMode(o2.k),className:"act95 tr",style:{flexShrink:0,padding:"7px 13px",borderRadius:999,fontSize:12,whiteSpace:"nowrap",border:`1px solid ${fMode===o2.k?c.ac:c.brs}`,background:fMode===o2.k?c.ac:c.sf2,color:fMode===o2.k?(c.onAc||"#0a0a0a"):c.td,fontWeight:fMode===o2.k?600:400},children:o2.l}))}),
  fMode==="custom"&&o("div",{className:"g g2",style:{gap:8,marginBottom:12},children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"From"}),t("input",{type:"date",value:cFrom,max:cTo||undefined,onChange:e=>sCFrom(e.target.value),style:{width:"100%",padding:"9px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]}),o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"To"}),t("input",{type:"date",value:cTo,min:cFrom||undefined,onChange:e=>sCTo(e.target.value),style:{width:"100%",padding:"9px 10px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:13,fontFamily:'var(--nf)',outline:"none",colorScheme:c.dk?"dark":"light",boxSizing:"border-box"}})]})]}),
  o("div",{className:"f ib jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:`${fE.length} ${range?"In range":"Total"}`}),range?t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(Math.max(0,fE.filter(e=>e.type!=="card-payment").reduce((s,e)=>s+(e.type==="reimbursement"?-e.amount:e.amount),0)),data.currency)}):null]}),
  fE.length===0?t("div",{style:{padding:"32px 16px",textAlign:"center",background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,color:c.tm,fontSize:13},children:fMode==="custom"&&(!cFrom||!cTo)?"Pick a start and end date.":(range?"No transactions in this range":"No transactions on this card yet")}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`},children:fE.slice(0,100).map((e,i)=>t(TX,{ctx:"cards",key:e.id,expense:e,accounts:data.accounts,cards:data.cards||[],isLast:i===Math.min(fE.length,100)-1,onClick:()=>onTx(e),ledger:(card.limit!=null?"Avail: ":"Used: ")+fm(availMap[e.id]||0,data.currency)}))}),
  onCardReconcile&&t("button",{onClick:()=>sRcO(true),className:"w100 act98 tr",style:{marginTop:12,padding:"12px 0",background:"transparent",border:`1px solid ${c.ac}55`,borderRadius:12,color:c.ac,fontSize:13,fontWeight:500},children:"⚖️ Reconcile cycle"}),
  lastRec&&onRevertCardReconcile&&t("button",{onClick:()=>sRvConf(true),className:"w100 act98 tr",style:{marginTop:8,padding:"12px 0",background:"transparent",border:`1px solid ${c.co}55`,borderRadius:12,color:c.co,fontSize:13},children:"↩ Revert last reconcile ("+new Date(lastRec.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})+")"}),
  t("button",{onClick:()=>sCD(true),className:"w100 act98 tr",style:{marginTop:10,padding:"12px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.ro,fontSize:13},children:"Delete this card"}),
  ]}),
  pO&&t(PaySht,{card,cycle:cy,data,onClose:()=>sPO(false),onConfirm:({accountId,amount})=>{onPay({accountId,amount});sPO(false)},onEditPay,onDeletePay}),
  cD&&t(CSht,{onClose:()=>sCD(false),title:"Delete card?",subtitle:"Existing transactions stay; their card link is cleared.",onConfirm:onDelete,confirmLabel:"Delete"}),
  rcO&&t(CardReconcile,{card,data,onClose:()=>sRcO(false),onConfirm:(entry)=>{if(onCardReconcile)onCardReconcile(entry);sRcO(false)}}),
  rvConf&&t(CSht,{onClose:()=>sRvConf(false),title:"Revert card reconcile?",subtitle:"Archived transactions will be restored and the opening balance entry will be removed.",onConfirm:()=>{sRvConf(false);if(onRevertCardReconcile)onRevertCardReconcile(cardId)},confirmLabel:"Revert"}),
]})}

function CardStmts({card,data,onAddStmt,onUpdStmt,onDelStmt,onTx}){
  const[add,sAdd]=useState(false);
  const[ed,sEd]=useState(null);
  const[exp,sExp]=useState(null);
  const sts=(data.cardStatements||[]).filter(x=>x.cardId===card.id).sort((a,b)=>b.period-a.period);
  return o(Fragment,{children:[
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Statement history"}),
      t("button",{onClick:()=>{sEd(null);sAdd(true)},className:"act95 tr f ia",style:{gap:5,padding:"7px 12px",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:12,fontWeight:600},children:[t(Plus,{size:14}),t("span",{children:"Add"})]})
    ]}),
    t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.5},children:"Log each month's statement from your bank PDF. The app cross-checks the amount against the spending it tracked for that billing period and flags any mismatch."}),
    sts.length===0?t("div",{style:{padding:"32px 16px",textAlign:"center",background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,color:c.tm,fontSize:13},children:"No statements logged yet. Tap Add to record one and attach its PDF."}):o("div",{style:{display:"flex",flexDirection:"column",gap:10},children:sts.map(st=>{
      const per=ccPeriod(card,data.expenses,st.period);
      const diff=Number(st.total||0)-per.computed;
      const match=Math.abs(diff)<1;
      const stTx=data.expenses.filter(e=>e.cardId===card.id&&e.date>=per.start&&e.date<per.end).sort((a,b)=>b.date-a.date);
      const open=exp===st.id;
      return o("div",{key:st.id,style:{background:c.sfg,borderRadius:16,border:`1px solid ${!match?c.ro+"55":c.brs}`,padding:16},children:[
        o("div",{className:"f ia jb",style:{marginBottom:12},children:[
          o("div",{children:[
            t("div",{style:{fontSize:15,color:c.tx,fontWeight:600},children:new Date(st.period).toLocaleDateString("en-US",{month:"long",year:"numeric"})}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:`Due ${new Date(st.dueDate).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}`})
          ]}),
          t(Pl,{col:st.paid?c.mt:c.co,children:st.paid?"Paid":"Unpaid"})
        ]}),
        o("div",{className:"g g2",style:{gap:12,marginBottom:12},children:[
          o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Statement (PDF)"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,fontWeight:300,color:c.tx,marginTop:2},children:fm(st.total,data.currency)})]}),
          o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"App tracked"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:22,fontWeight:300,color:c.td,marginTop:2},children:fm(per.computed,data.currency)})]})
        ]}),
        o("div",{className:"f ia",style:{gap:7,marginBottom:(st.minDue||st.notes||st.fileId)?12:0,padding:"8px 10px",borderRadius:10,background:(match?c.mt:c.ro)+"18"},children:[
          t(match?Check:AlertCircle,{size:15,color:match?c.mt:c.ro}),
          t("span",{style:{fontSize:12,color:match?c.mt:c.ro,fontWeight:500},children:match?"Matches tracked spend":`Off by ${fm(Math.abs(diff),data.currency)} ${diff>0?"· more on statement":"· more tracked in app"}`})
        ]}),
        st.minDue?t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:(st.notes||st.fileId)?10:0},children:`Min due ${fm(st.minDue,data.currency)}`}):null,
        st.notes?t("div",{style:{fontSize:12,color:c.td,marginBottom:st.fileId?10:0},children:st.notes}):null,
        o("div",{className:"f ia",style:{gap:8},children:[
          st.fileId?t("button",{onClick:()=>idbOpenFile(st.fileId).then(ok=>{if(!ok)alert("This PDF isn't available on this device. Files are stored locally per device and aren't included in JSON backups.")}),className:"act95 tr f ia",style:{gap:5,padding:"8px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:12,maxWidth:160,overflow:"hidden"},children:[t(Eye,{size:14}),t("span",{style:{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis"},children:st.fileName||"View PDF"})]}):t("span",{style:{fontSize:12,color:c.tm,fontStyle:"italic"},children:"No PDF attached"}),
          t("div",{style:{flex:1}}),
          t("button",{onClick:()=>onUpdStmt(st.id,{paid:!st.paid}),className:"act95 tr",style:{padding:"8px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:12},children:st.paid?"Unpay":"Mark paid"}),
          t("button",{onClick:()=>{sEd(st);sAdd(true)},"aria-label":"edit statement",className:"act90 trt",style:{width:34,height:34,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,color:c.td,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Pencil,{size:14})}),
          t("button",{onClick:()=>{if(confirm("Delete this statement record? The attached PDF will also be removed.")){if(st.fileId)idbDelFile(st.fileId);onDelStmt(st.id)}},"aria-label":"delete statement",className:"act90 trt",style:{width:34,height:34,borderRadius:9,background:c.sf2,border:`1px solid ${c.ro}40`,color:c.ro,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Trash2,{size:14})})
        ]}),
        t(Hr,{mt:"12px",mb:"10px"}),
        o("div",{className:"f ia jb",style:{gap:8},children:[
          t("button",{onClick:()=>sExp(open?null:st.id),className:"act95 tr",style:{flex:1,textAlign:"left",background:"none",border:"none",color:c.td,fontSize:12,fontFamily:'var(--nf)',padding:0,cursor:"pointer"},children:`${open?"▾":"▸"} ${stTx.length} transaction${stTx.length===1?"":"s"} this period`}),
          stTx.length?o("div",{className:"f ia",style:{gap:6},children:[t("button",{onClick:()=>exportCardTxns(card,stTx,data.currency,new Date(st.period).toLocaleDateString("en-CA")),className:"act95 tr f ia",style:{gap:5,padding:"6px 11px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,color:c.tx,fontSize:12,fontWeight:500},children:[t(Dl,{size:13}),t("span",{children:"CSV"})]}),t("button",{onClick:()=>exportTxnsPdf((card.name||"Card")+" "+new Date(st.period).toLocaleDateString("en-CA"),stTx,data.accounts,data.currency),className:"act95 tr f ia",style:{gap:5,padding:"6px 11px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,color:c.tx,fontSize:12,fontWeight:500},children:[t(Dl,{size:13}),t("span",{children:"PDF"})]})]}):null
        ]}),
        open?(stTx.length?t("div",{style:{marginTop:10,background:c.bg,borderRadius:12,border:`1px solid ${c.brs}`,overflow:"hidden"},children:stTx.map((e,i)=>t(TX,{ctx:"cards",key:e.id,expense:e,accounts:data.accounts,cards:data.cards||[],isLast:i===stTx.length-1,onClick:onTx?()=>onTx(e):undefined}))}):t("div",{style:{marginTop:10,padding:"16px",textAlign:"center",color:c.tm,fontSize:12},children:"No transactions tracked in this billing period."})):null
      ]})
    })}),
    add&&t(NewStmt,{card,data,editing:ed,onClose:()=>{sAdd(false);sEd(null)},onSave:(rec)=>{if(ed)onUpdStmt(ed.id,rec);else onAddStmt(rec);sAdd(false);sEd(null)}})
  ]})
}

function NewStmt({card,data,editing,onClose,onSave}){
  const _ymd=ts=>{const d2=new Date(ts);return d2.getFullYear()+"-"+String(d2.getMonth()+1).padStart(2,"0")+"-"+String(d2.getDate()).padStart(2,"0")};
  const cy=card.type==="credit"?cc(card,data.expenses):null;
  const[per,sPer]=useState(_ymd(editing?editing.period:(cy?cy.lastClose:Date.now())));
  const[due,sDue]=useState(_ymd(editing?editing.dueDate:(cy?cy.dueDate:Date.now())));
  const[tot,sTot]=useState(editing?String(editing.total):"");
  const[min,sMin]=useState(editing&&editing.minDue?String(editing.minDue):"");
  const[paid,sPaid]=useState(editing?!!editing.paid:false);
  const[note,sNote]=useState(editing&&editing.notes?editing.notes:"");
  const[fileId,sFileId]=useState(editing?editing.fileId||null:null);
  const[fileName,sFileName]=useState(editing?editing.fileName||"":"");
  const[busy,sBusy]=useState(false);
  const per2=useMemo(()=>{const ts=new Date(per+"T00:00:00").getTime();return ccPeriod(card,data.expenses,ts)},[per]);
  const onFile=async e=>{const f=e.target.files&&e.target.files[0];if(!f)return;const isPdf=(f.type&&f.type.indexOf("pdf")>=0)||f.name.toLowerCase().endsWith(".pdf");if(!isPdf){alert("Please choose a PDF file.");return}if(f.size>15e6){alert(`"${f.name}" is over 15MB.`);return}sBusy(true);try{const id=fileId||("stmtf_"+uid());await idbPutFile(id,f);sFileId(id);sFileName(f.name)}catch(err){alert("Could not store the file: "+(err&&err.message||err))}sBusy(false)};
  const dv=Math.abs((parseFloat(tot)||0)-per2.computed);
  const valid=tot!==""&&parseFloat(tot)>=0&&per&&due;
  const save=()=>{const rec={id:editing?editing.id:"st_"+uid(),cardId:card.id,period:new Date(per+"T00:00:00").getTime(),dueDate:new Date(due+"T00:00:00").getTime(),total:parseFloat(tot)||0,minDue:parseFloat(min)||null,paid,notes:note.trim()||null,fileId:fileId||null,fileName:fileName||null,createdAt:editing?editing.createdAt:Date.now()};onSave(rec)};
  const Lbl=txt=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:txt});
  const inp={width:"100%",padding:"12px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:15,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:24,marginBottom:4},children:editing?"Edit statement":"Add statement"}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`${card.name} · enter the figures from your bank statement`}),
    o("div",{className:"g g2",style:{gap:10,marginBottom:16},children:[
      o("div",{children:[Lbl("Closing date"),t("input",{type:"date",value:per,onChange:e=>sPer(e.target.value),style:inp})]}),
      o("div",{children:[Lbl("Due date"),t("input",{type:"date",value:due,onChange:e=>sDue(e.target.value),style:inp})]})
    ]}),
    o("div",{className:"g g2",style:{gap:10,marginBottom:14},children:[
      o("div",{children:[Lbl("Statement total"),t("input",{type:"text",inputMode:"decimal",value:tot,onChange:e=>sTot(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:inp})]}),
      o("div",{children:[Lbl("Min due (opt)"),t("input",{type:"text",inputMode:"decimal",value:min,onChange:e=>sMin(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:inp})]})
    ]}),
    o("div",{style:{marginBottom:16,padding:"10px 12px",background:c.sf2,borderRadius:11,border:`1px solid ${c.brs}`},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"App tracked this period: "}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,fontWeight:600},children:fm(per2.computed,data.currency)}),tot!==""?t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:dv<1?c.mt:c.ro,marginLeft:8},children:dv<1?"· matches":`· off by ${fm(dv,data.currency)}`}):null]}),
    o("div",{style:{marginBottom:16},children:[Lbl("Statement PDF (optional)"),o("label",{className:"act95 tr f ia jc",style:{gap:8,padding:"14px 0",background:c.sf2,border:`1px dashed ${c.brs}`,borderRadius:11,color:c.td,fontSize:13,cursor:"pointer"},children:[t(Plus,{size:16}),t("span",{style:{whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",maxWidth:"80%"},children:busy?"Storing…":(fileName||"Choose PDF (password-protected OK)")}),t("input",{type:"file",accept:"application/pdf,.pdf",onChange:onFile,style:{display:"none"}})]}),fileId&&!busy?t("button",{onClick:()=>{if(fileId&&(!editing||fileId!==editing.fileId))idbDelFile(fileId);sFileId(null);sFileName("")},className:"tr",style:{marginTop:8,background:"none",border:"none",color:c.ro,fontSize:12,padding:0,cursor:"pointer"},children:"Remove PDF"}):null]}),
    o("div",{style:{marginBottom:16},children:[Lbl("Notes (optional)"),t("input",{type:"text",value:note,onChange:e=>sNote(e.target.value),placeholder:"e.g. disputed charge, EMI conversion…",style:inp})]}),
    o("label",{className:"f ia",style:{gap:10,marginBottom:18,cursor:"pointer"},children:[t("input",{type:"checkbox",checked:paid,onChange:e=>sPaid(e.target.checked),style:{width:18,height:18,accentColor:c.ac}}),t("span",{style:{fontSize:14,color:c.tx},children:"Statement fully paid"})]}),
    t("button",{disabled:!valid||busy,onClick:save,className:"w100 act98 tr",style:{padding:"14px 0",background:valid&&!busy?c.ac:c.sf2,color:valid&&!busy?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:editing?"Save changes":"Add statement"})
  ]})})
}

function PaySht({card,cycle,data,onClose,onConfirm,onEditPay,onDeletePay}){const[am,sAm]=useState(String(cycle.outstanding.toFixed(2)));const[aId,sAId]=useState(data.accounts[0].id);const v=parseFloat(am)>0;const[edId,sEdId]=useState(null);const[eAm,sEAm]=useState("");const[eAcc,sEAcc]=useState(null);const pays=data.expenses.filter(e=>e.cardId===card.id&&e.type==="card-payment"&&e.date>=cycle.lastClose).sort((a,b)=>b.date-a.date);return t(Sht,{onClose,children:o(Fragment,{children:[
  t("div",{style:{fontFamily:c.hf,fontSize:24,marginBottom:4},children:"Pay statement"}),
  t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`${card.name} · Outstanding ${fm(cycle.outstanding,data.currency)}`}),
  o("div",{style:{marginBottom:16,textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Amount"}),o("div",{className:"f ib jc",style:{gap:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:am,onChange:e=>sAm(e.target.value.replace(/[^\d.]/g,"")),style:{fontFamily:'var(--nf)',fontSize:40,fontWeight:300,background:"transparent",border:"none",outline:"none",color:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}})]})]}),
  o("div",{className:"g g3",style:{gap:6,marginBottom:16},children:[...[{l:"Minimum",v:Math.max(1,cycle.lastStmt*0.05).toFixed(2)},{l:"Full",v:cycle.outstanding.toFixed(2)}].map(b=>t("button",{key:b.l,onClick:()=>{sAm(b.v)},className:"act95 tr",style:{padding:"8px 0",background:am===b.v?c.sf3:c.sf2,border:`1px solid ${am===b.v?c.ac:c.brs}`,borderRadius:9,color:c.tx,fontSize:12},children:b.l})),t("button",{key:"custom",onClick:()=>{sAm("")},className:"act95 tr",style:{padding:"8px 0",background:am!==""&&am!==cycle.outstanding.toFixed(2)&&am!==Math.max(1,cycle.lastStmt*0.05).toFixed(2)?c.sf3:c.sf2,border:`1px solid ${am!==""&&am!==cycle.outstanding.toFixed(2)&&am!==Math.max(1,cycle.lastStmt*0.05).toFixed(2)?c.ac:c.brs}`,borderRadius:9,color:c.tx,fontSize:12},children:"Custom"})]}),
  o("div",{style:{marginBottom:16},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:8},children:"Pay from"}),t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:data.accounts.map(a=>{const ac2=aId===a.id;return o("button",{key:a.id,onClick:()=>sAId(a.id),className:"act95 tr f ia",style:{gap:6,padding:"10px 12px",background:ac2?c.sf3:c.sf2,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:ac2?c.tx:c.td},children:[t("span",{children:a.emoji}),t("span",{children:a.name})]})})})]}),
  t("button",{disabled:!v,onClick:()=>onConfirm({accountId:aId,amount:parseFloat(am)}),className:"w100 act98 tr",style:{padding:"14px 0",background:v?c.ac:c.sf2,color:v?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:v?`Pay ${fm(parseFloat(am),data.currency)}`:"Enter an amount"}),
  pays.length > 0 &&
  onEditPay &&
  o("div", {
    style: { marginTop: 22 },
    children: [
      t("div", {
        style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm, marginBottom: 10 },
        children: "Payments made this statement"
      }),
      o("div", {
        style: { display: "flex", flexDirection: "column", gap: 8 },
        children: pays.map(p => {
          const acc = data.accounts.find(a => a.id === p.accountId);
          const isEd = edId === p.id;
          return isEd
            ? o("div", {
                key: p.id,
                style: {
                  background: c.sf2,
                  border: `1px solid ${c.ac}55`,
                  borderRadius: 12,
                  padding: "12px"
                },
                children: [
                  o("div", {
                    className: "f ia",
                    style: { gap: 6, marginBottom: 10 },
                    children: [
                      t("span", {
                        style: { fontFamily: "var(--nf)", fontSize: 13, color: c.td },
                        children: data.currency
                      }),
                      t("input", {
                        type: "text",
                        inputMode: "decimal",
                        value: eAm,
                        onChange: e => sEAm(e.target.value.replace(/[^\d.]/g, "")),
                        autoFocus: true,
                        style: {
                          flex: 1,
                          fontFamily: "var(--nf)",
                          fontSize: 22,
                          fontWeight: 300,
                          background: "transparent",
                          border: "none",
                          outline: "none",
                          color: c.tx,
                          borderBottom: `1px solid ${c.brs}`,
                          caretColor: c.ac
                        }
                      })
                    ]
                  }),
                  t("div", {
                    className: "f sx",
                    style: { gap: 6, overflowX: "auto", marginBottom: 12 },
                    children: data.accounts.map(a => {
                      const s = eAcc === a.id;
                      return o("button", {
                        key: a.id,
                        onClick: () => sEAcc(a.id),
                        className: "act95 tr f ia",
                        style: {
                          gap: 4,
                          padding: "7px 10px",
                          background: s ? c.sf3 : c.sf,
                          border: `1px solid ${s ? c.ac : c.brs}`,
                          borderRadius: 999,
                          flexShrink: 0,
                          fontSize: 12,
                          color: s ? c.tx : c.td
                        },
                        children: [t("span", { children: a.emoji }), t("span", { children: a.name })]
                      });
                    })
                  }),
                  o("div", {
                    className: "g g2",
                    style: { gap: 8 },
                    children: [
                      t("button", {
                        onClick: () => sEdId(null),
                        className: "act95 tr",
                        style: {
                          padding: "10px 0",
                          background: c.sf,
                          border: `1px solid ${c.brs}`,
                          borderRadius: 10,
                          color: c.td,
                          fontSize: 13
                        },
                        children: "Cancel"
                      }),
                      t("button", {
                        onClick: () => {
                          const v2 = parseFloat(eAm);
                          if (v2 > 0) {
                            onEditPay(p.id, { amount: v2, accountId: eAcc });
                            sEdId(null);
                          }
                        },
                        className: "act95 tr",
                        style: {
                          padding: "10px 0",
                          background: c.ac,
                          border: "none",
                          borderRadius: 10,
                          color: c.onAc || "#0a0a0a",
                          fontWeight: 600,
                          fontSize: 13
                        },
                        children: "Save"
                      })
                    ]
                  })
                ]
              })
            : o("div", {
                key: p.id,
                className: "f ia jb",
                style: {
                  background: c.sf2,
                  border: `1px solid ${c.brs}`,
                  borderRadius: 12,
                  padding: "10px 12px"
                },
                children: [
                  o("div", {
                    className: "tl minw0",
                    children: [
                      t("div", {
                        style: { fontFamily: "var(--nf)", fontSize: 14, color: c.tx, fontWeight: 500 },
                        children: fm(p.amount, data.currency)
                      }),
                      t("div", {
                        style: { fontSize: 12, color: c.tm, marginTop: 2 },
                        children: `${rd(p.date)}${acc ? " · " + acc.name : ""}`
                      })
                    ]
                  }),
                  o("div", {
                    className: "f ia",
                    style: { gap: 6 },
                    children: [
                      t("button", {
                        onClick: () => {
                          sEdId(p.id);
                          sEAm(String(p.amount));
                          sEAcc(p.accountId || data.accounts[0].id);
                        },
                        "aria-label": "edit payment",
                        className: "act90 trt",
                        style: {
                          width: 32,
                          height: 32,
                          borderRadius: 9,
                          background: c.sf,
                          border: `1px solid ${c.brs}`,
                          color: c.td,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        },
                        children: t(Pencil, { size: 14 })
                      }),
                      t("button", {
                        onClick: () => onDeletePay(p.id),
                        "aria-label": "delete payment",
                        className: "act90 trt",
                        style: {
                          width: 32,
                          height: 32,
                          borderRadius: 9,
                          background: c.sf,
                          border: `1px solid ${c.ro}40`,
                          color: c.ro,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center"
                        },
                        children: t(Trash2, { size: 14 })
                      })
                    ]
                  })
                ]
              });
        })
      })
    ]
  }),
]})})}

function NewCard({onSave,onCancel,editing}){const iE=!!editing;const[cbP,sCbP]=useState(iE&&editing.cashbackPct>0?String(editing.cashbackPct):"");const[cbC,sCbC]=useState(iE&&editing.cashbackCap>0?String(editing.cashbackCap):"");const[n,sN]=useState(iE?editing.name:"");const[bN,sBN]=useState(iE?(editing.bankName||""):"");const[ty,sTy]=useState(iE?editing.type:"credit");const[nw,sNw]=useState(iE?editing.network:"visa");const[l4,sL4]=useState(iE?(editing.last4||""):"");const[ch,sCh]=useState(iE?(editing.cardholderName||""):"");const[gI,sGI]=useState(iE?(editing.gradient||"ink"):"ink");const[sD,sSD]=useState(iE?String(editing.statementDay||5):"5");const[dD,sDD]=useState(iE?String(editing.dueDay||25):"25");const[lim,sLim]=useState(iE?String(editing.limit||""):"");const[exp,sExp]=useState(iE?(editing.expiry||""):"");const[iss,sIss]=useState(iE?(editing.issueDate||""):"");const[no,sNo]=useState(iE?(editing.notes||""):"");const va=n.trim().length>0;const g=gr(gI);
return o("div",{style:{padding:"8px 0 32px"},className:"st",children:[
  t(SH,{title:t("em",{children:iE?"Edit card":"New card"}),onBack:onCancel}),
  o("div",{style:{padding:"0 24px"},children:[
    o("div",{style:{borderRadius:18,padding:18,background:`linear-gradient(135deg,${g.from} 0%,${g.to} 100%)`,position:"relative",overflow:"hidden",marginBottom:20,boxShadow:"0 8px 24px rgba(0,0,0,0.45)"},children:[
      o("div",{className:"f ist jb",style:{marginBottom:18},children:[o("div",{children:[t("div",{style:{fontSize:12,color:"rgba(255,255,255,0.7)",fontFamily:'var(--nf)',fontWeight:500},children:(bN||"Bank").toUpperCase()}),t("div",{style:{fontSize:16,color:"#fff",fontWeight:600,marginTop:2},children:n||"Card name"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:"#fff",fontWeight:700},children:(NW.find(x=>x.id===nw)||NW[5]).label})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:"rgba(255,255,255,0.85)",marginBottom:14},children:l4?`•••• •••• •••• ${l4}`:"•••• •••• •••• ····"}),
      o("div",{className:"f ia jb",children:[t("div",{style:{fontSize:12,color:"#fff",fontWeight:600},children:(ch||"You").toUpperCase()}),t("div",{style:{fontSize:12,color:"rgba(255,255,255,0.7)",fontFamily:'var(--nf)',fontWeight:600},children:ty})]}),
    ]}),
    t(FI,{label:"Card name",value:n,onChange:sN,placeholder:"e.g., SBI Card"}),
    o("div",{style:{marginTop:14},children:t(FI,{label:"Bank name",value:bN,onChange:sBN,placeholder:"e.g., HDFC, SBI, Chase"})}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Type"}),o("div",{className:"g g2",style:{gap:8},children:[t("button",{onClick:()=>sTy("credit"),className:"act95 tr",style:{padding:"12px 0",background:ty==="credit"?c.sf3:c.sf,border:`1px solid ${ty==="credit"?c.ac:c.brs}`,borderRadius:11,fontSize:13,color:ty==="credit"?c.tx:c.td},children:"Credit"}),t("button",{onClick:()=>sTy("debit"),className:"act95 tr",style:{padding:"12px 0",background:ty==="debit"?c.sf3:c.sf,border:`1px solid ${ty==="debit"?c.ac:c.brs}`,borderRadius:11,fontSize:13,color:ty==="debit"?c.tx:c.td},children:"Debit"})]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Network"}),t("div",{className:"f fw",style:{gap:6},children:NW.map(x=>t("button",{key:x.id,onClick:()=>sNw(x.id),className:"act95 tr",style:{padding:"8px 14px",background:nw===x.id?c.sf3:c.sf,border:`1px solid ${nw===x.id?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:nw===x.id?c.tx:c.td},children:x.label}))})]}),
    o("div",{style:{marginTop:14},children:t(FI,{label:"Last 4 digits (optional)",value:l4,onChange:v=>sL4(v.replace(/\D/g,"").slice(0,4)),placeholder:"1234",mono:true,icon:t(CC,{size:14})})}),
    o("div",{style:{marginTop:14},children:t(FI,{label:"Cardholder name (optional)",value:ch,onChange:sCh,placeholder:"As printed on card"})}),
    ty==="credit"&&o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Billing cycle"}),o("div",{className:"g g2",style:{gap:8},children:[o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Statement day"}),t("input",{type:"number",min:"1",max:"31",value:sD,onChange:e=>sSD(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--nf)',textAlign:"center"}})]}),o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Due day"}),t("input",{type:"number",min:"1",max:"31",value:dD,onChange:e=>sDD(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--nf)',textAlign:"center"}})]})]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Color"}),t("div",{className:"g g4",style:{gap:8},children:GR.map(x=>t("button",{key:x.id,onClick:()=>sGI(x.id),className:"act95 tr",style:{aspectRatio:"1.6",borderRadius:10,background:`linear-gradient(135deg,${x.from} 0%,${x.to} 100%)`,border:`2px solid ${gI===x.id?c.ac:"transparent"}`,padding:0}}))})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Card details"}),o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"12px 14px",display:"flex",flexDirection:"column",gap:12},children:[
      o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Credit limit (optional)"}),o("div",{className:"f ia",style:{gap:6,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"₹"}),t("input",{type:"text",inputMode:"decimal",value:lim,onChange:e=>sLim(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--nf)'}})]})]}),
      o("div",{className:"g g2",style:{gap:8},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Issue date (MM/YY)"}),t("input",{type:"text",inputMode:"numeric",value:iss,onChange:e=>{let v=e.target.value.replace(/[^\d]/g,"");if(v.length>2)v=v.slice(0,2)+"/"+v.slice(2,4);sIss(v)},placeholder:"MM/YY",maxLength:5,style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px",color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",textAlign:"center",boxSizing:"border-box"}})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Expiry date (MM/YY)"}),t("input",{type:"text",inputMode:"numeric",value:exp,onChange:e=>{let v=e.target.value.replace(/[^\d]/g,"");if(v.length>2)v=v.slice(0,2)+"/"+v.slice(2,4);sExp(v)},placeholder:"MM/YY",maxLength:5,style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px",color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",textAlign:"center",boxSizing:"border-box"}})]}),
      ]}),
    ]})]
    }),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"💸 Cashback (optional)"}),o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:"12px 14px",display:"flex",flexDirection:"column",gap:10},children:[
      o("div",{className:"g g2",style:{gap:8},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:"Default rate"}),o("div",{className:"f ia",style:{gap:6,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px"},children:[t("input",{type:"text",inputMode:"decimal",value:cbP,onChange:e=>sCbP(cbPctClean(e.target.value)),placeholder:"0","aria-label":"Default cashback percent",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--nf)'}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"%"})]})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:4},children:ty==="credit"?"Cap per statement":"Cap per month"}),o("div",{className:"f ia",style:{gap:6,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"8px 10px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"₹"}),t("input",{type:"text",inputMode:"decimal",value:cbC,onChange:e=>sCbC(e.target.value.replace(/[^\d.]/g,"")),placeholder:"No cap","aria-label":"Cashback cap",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--nf)'}})]})]}),
      ]}),
      t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.45},children:"The default rate pre-fills the cashback field when you pick this card on an expense. The cap is the most this card pays back in one "+(ty==="credit"?"statement cycle":"month")+" — cashback totals stop counting at it."})
    ]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Notes (optional)"}),t("textarea",{value:no,onChange:e=>sNo(e.target.value),placeholder:"Card-specific notes, reward details, usage tips…",rows:3,style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",color:c.tx,fontSize:14,outline:"none",resize:"vertical",fontFamily:'var(--tf)',boxSizing:"border-box"}})]}),
    t("button",{disabled:!va,onClick:()=>onSave({name:n.trim(),bankName:bN.trim()||null,type:ty,network:nw,last4:l4||null,cardholderName:ch.trim()||null,gradient:gI,statementDay:parseInt(sD)||5,dueDay:parseInt(dD)||25,limit:parseFloat(lim)||null,expiry:exp.trim()||null,issueDate:iss.trim()||null,notes:no.trim()||null,cashbackPct:parseFloat(cbP)>0?parseFloat(cbP):null,cashbackCap:parseFloat(cbC)>0?parseFloat(cbC):null}),className:"w100 act98 tr",style:{marginTop:24,padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(iE?"Save changes":"Add card"):"Enter a name"}),
  ]}),
]})}

