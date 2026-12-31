// === GOALS ===
// === SAVINGS ===
// Savings rides on the existing transfer machinery instead of sitting beside it.
// Every deposit is an ordinary `transfer-out` row tagged with a `potId`; a pot
// linked to a real account also writes the matching `transfer-in`, exactly like
// the Transfer screen does. That means account balances (ab), transaction rows
// (TX/TxSht), deletion (dE unlinks pairs by transferId) and every report already
// handle savings correctly for free -- transfers have never counted as income or
// expense anywhere in the app, so nothing existing shifts by a rupee.
const SAV_KINDS=[
  {id:"sip",label:"SIP",emoji:"📈"},{id:"mutual",label:"Mutual funds",emoji:"📊"},
  {id:"fd",label:"Fixed deposit",emoji:"🏦"},{id:"rd",label:"Recurring deposit",emoji:"🔁"},
  {id:"emergency",label:"Emergency fund",emoji:"🛟"},{id:"ppf",label:"PPF / EPF",emoji:"🏛"},
  {id:"gold",label:"Gold",emoji:"🥇"},{id:"stocks",label:"Stocks",emoji:"🧾"},
  {id:"cash",label:"Cash aside",emoji:"💵"},{id:"other",label:"Other",emoji:"🎯"},
];
const savKind=id=>SAV_KINDS.find(k=>k.id===id)||SAV_KINDS[SAV_KINDS.length-1];
// One movement can be two rows (linked pots write a pair). Count it from the one
// leg that always exists, so linked and unlinked pots total identically.
const savIsLeg=e=>!!e&&!!e.potId&&!e.archived&&((e.savingsKind==="deposit"&&e.type==="transfer-out")||(e.savingsKind==="withdraw"&&e.type==="transfer-in"));
// Either leg. The counting leg is the only one savIsLeg() accepts, but tapping
// the *other* one in the transaction list must still open the savings editor
// rather than the expense editor, which would rewrite it into spending.
const savIsAnyLeg=e=>!!e&&!!e.potId&&!!e.savingsKind&&(e.type==="transfer-out"||e.type==="transfer-in");
// Given either leg, the one savIsLeg() counts -- the row an edit is keyed on.
const savPrimary=(exp,e)=>savIsLeg(e)?e:((exp||[]).find(x=>x.transferId&&x.transferId===e.transferId&&savIsLeg(x))||null);
const savSigned=e=>e.savingsKind==="withdraw"?-(e.amount||0):(e.amount||0);
const savMoves=(exp,potId)=>(exp||[]).filter(e=>savIsLeg(e)&&(!potId||e.potId===potId)).sort((a,b)=>b.date-a.date);
const savPotBal=(pot,exp)=>savMoves(exp,pot.id).reduce((s,e)=>s+savSigned(e),(pot.opening||0));
// The rows one savings movement writes, built from an explicit pot list so a pot created in the
// same step can be used straight away. Linked pots write both legs; standalone pots one.
function savBuildRows(d,pots,{potId,accountId,amount,date,note,kind,hasTime,key,extra}){
  const pot=(pots||[]).find(x=>x.id===potId);if(!pot||!(amount>0))return null;
  const linked=pot.accountId&&(d.accounts||[]).some(a=>a.id===pot.accountId)?pot.accountId:null;
  const cur=((d.accounts||[]).find(a=>a.id===accountId)||{}).currency||d.currency||"₹";
  const id=key||uid(),tid=linked?"sv_"+id:null;
  const base={...extra,amount,currency:cur,category:"other",date,note:note||null,source:"savings",potId,savingsKind:kind,...(hasTime?{hasTime:true}:{}),...(linked?{}:{potLabel:pot.name}),...(tid?{transferId:tid}:{})};
  const mer=(kind==="deposit"?"Savings · ":"Withdraw · ")+pot.name;const rows=[];
  if(kind==="deposit"){if(accountId)rows.push({...base,id:"svo_"+id,type:"transfer-out",accountId,merchant:mer});if(linked)rows.push({...base,id:"svi_"+id,type:"transfer-in",accountId:linked,merchant:mer});if(!accountId&&!linked)rows.push({...base,id:"svo_"+id,type:"transfer-out",accountId:null,merchant:mer})}
  else{if(linked)rows.push({...base,id:"svo_"+id,type:"transfer-out",accountId:linked,merchant:mer});rows.push({...base,id:"svi_"+id,type:"transfer-in",accountId,merchant:mer})}
  let goals=null;if(pot.goalId&&(d.goals||[]).some(g=>g.id===pot.goalId)){const delta=kind==="deposit"?amount:-amount;goals=(d.goals||[]).map(g=>g.id===pot.goalId?{...g,currentBalance:Math.max(0,(g.currentBalance||0)+delta)}:g)}
  return{rows,goals};
}
const savTotal=(pots,exp)=>(pots||[]).reduce((s,p)=>s+savPotBal(p,exp),0);
const savNetIn=(exp,from,to)=>savMoves(exp).filter(e=>e.date>=from&&(to==null||e.date<to)).reduce((s,e)=>s+savSigned(e),0);
// Deposits logged the old way: an *income* row under the built-in "Savings 🐖"
// category. Left exactly as they are -- shown for reference, never recounted.
const savLegacy=exp=>(exp||[]).filter(e=>e&&e.type==="income"&&e.category==="savings_deposit"&&!e.archived).sort((a,b)=>b.date-a.date);
// The month a scheduled pot is next due in, and whether it has been fed already.
const savDue=(pot,exp,msd)=>{
  if(!pot.schedule||!(pot.schedule.amount>0))return null;
  const mStart=ps(new Date(),msd||1);
  const fed=savMoves(exp,pot.id).some(e=>e.date>=mStart&&e.savingsKind==="deposit");
  if(fed)return null;
  const now=new Date(),day=Math.min(Math.max(1,pot.schedule.day||1),28);
  const dt=new Date(now.getFullYear(),now.getMonth(),day);
  return {day,amount:pot.schedule.amount,overdue:ds(dt)<=ds(now),label:dt.toLocaleDateString("en-US",{month:"short",day:"numeric"})};
};

function savRows(pots,moves,currency){
  const pm=Object.fromEntries((pots||[]).map(p=>[p.id,p]));
  const out=[["Date","Pot","Type","Amount","Currency","Account","Note"]];
  for(const e of moves){
    const p=pm[e.potId];
    out.push([
      new Date(e.date).toLocaleDateString("en-US"),
      p?`${p.emoji||"🐖"} ${p.name}`:(e.potLabel||"—"),
      e.savingsKind==="withdraw"?"Withdrawal":"Deposit",
      savSigned(e),
      e.currency||currency||"",
      e.merchant||"",
      e.note||"",
    ]);
  }
  return out;
}
function exportSavXlsx(title,pots,moves,currency){
  const X=window.XLSX;if(!X){alert("Excel library isn't loaded — check your connection and reload.");return}
  const wb=X.utils.book_new();
  X.utils.book_append_sheet(wb,X.utils.aoa_to_sheet(savRows(pots,moves,currency)),"Movements");
  const summary=(pots||[]).map(p=>({Pot:p.name,Kind:savKind(p.kind).label,Balance:Math.round(savPotBal(p,moves)),Target:p.target||""}));
  X.utils.book_append_sheet(wb,X.utils.json_to_sheet(summary.length?summary:[{Pot:"—"}]),"Pots");
  X.writeFile(wb,_safeName(title)+".xlsx");
}
function exportSavPdf(title,pots,moves,currency){
  const cu=currency||"";
  const fmt=n=>cu+Number(n||0).toLocaleString(numLoc(cu),{minimumFractionDigits:2,maximumFractionDigits:2});
  const now=new Date().toLocaleString("en-US");
  const total=(pots||[]).reduce((s,p)=>s+savPotBal(p,moves),0);
  const potRows=(pots||[]).map(p=>{
    const bal=savPotBal(p,moves);
    return `<tr><td>${_htmlEsc((p.emoji||"🐖")+" "+p.name)}</td><td>${_htmlEsc(savKind(p.kind).label)}</td><td class="r">${fmt(bal)}</td><td class="r">${p.target?fmt(p.target):"—"}</td><td class="r">${p.target?Math.min(100,Math.round((bal/p.target)*100))+"%":"—"}</td></tr>`;
  }).join("");
  const pm=Object.fromEntries((pots||[]).map(p=>[p.id,p]));
  const mvRows=moves.map(e=>{
    const p=pm[e.potId],w=e.savingsKind==="withdraw";
    return `<tr><td>${_htmlEsc(new Date(e.date).toLocaleDateString("en-US"))}</td><td>${_htmlEsc(p?p.name:(e.potLabel||"—"))}</td><td>${w?"Withdrawal":"Deposit"}</td><td class="r ${w?"neg":"pos"}">${fmt(savSigned(e))}</td><td>${_htmlEsc(e.note||"")}</td></tr>`;
  }).join("");
  const html=`<!doctype html><html><head><meta charset="utf-8"><title>${_htmlEsc(title||"Savings")}</title><style>*{box-sizing:border-box}body{font-family:-apple-system,Segoe UI,Roboto,Helvetica,Arial,sans-serif;color:#111;margin:24px;font-size:12px}h1{font-size:20px;margin:0 0 2px}h2{font-size:13px;margin:20px 0 6px;text-transform:uppercase;letter-spacing:.5px;color:#333}.sub{color:#666;font-size:11px;margin-bottom:14px}.grid{display:flex;flex-wrap:wrap;gap:8px 26px;margin:10px 0 4px}.kv{min-width:150px}.kv span{color:#666;font-size:10px;text-transform:uppercase;letter-spacing:.5px;display:block}.kv b{font-size:16px}table{width:100%;border-collapse:collapse;margin-top:4px}th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e6e6e6}th{font-size:10px;text-transform:uppercase;letter-spacing:.5px;color:#555;border-bottom:2px solid #999}td.r,th.r{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}td.neg{color:#b3261e}td.pos{color:#1a7f37}tfoot td{font-weight:700;border-top:2px solid #999}@media print{body{margin:12mm}tr{break-inside:avoid}}</style></head><body><h1>${_htmlEsc(title||"Savings")}</h1><div class="sub">Exported ${_htmlEsc(now)} · Expense Tracker Pro</div><div class="grid"><div class="kv"><span>Total saved</span><b>${fmt(total)}</b></div><div class="kv"><span>Pots</span><b>${(pots||[]).length}</b></div><div class="kv"><span>Movements</span><b>${moves.length}</b></div></div><h2>Pots</h2><table><thead><tr><th>Pot</th><th>Kind</th><th class="r">Balance</th><th class="r">Target</th><th class="r">Progress</th></tr></thead><tbody>${potRows||'<tr><td colspan="5">No pots.</td></tr>'}</tbody><tfoot><tr><td colspan="2">Total</td><td class="r">${fmt(total)}</td><td></td><td></td></tr></tfoot></table><h2>Movements</h2><table><thead><tr><th>Date</th><th>Pot</th><th>Type</th><th class="r">Amount</th><th>Note</th></tr></thead><tbody>${mvRows||'<tr><td colspan="5">No movements yet.</td></tr>'}</tbody></table></body></html>`;
  _printHTML(html);
}

// One-time review of savings logged the old way (income under "Savings 🐖"). Each becomes the
// transfer it really was — out of a bank account, into a savings place — and stops counting as income.
function SavConvertSht({data,onClose,onConvert}){
  const accs=data.accounts||[],pots=data.savingsPots||[],cur=data.currency||"₹";
  const legacy=useMemo(()=>savLegacy(data.expenses),[data.expenses]);
  const bank0=(accs.find(a=>a.type!=="cash")||accs[0]||{}).id||null;
  const[rows,sRows]=useState(()=>legacy.map(e=>({id:e.id,on:true,fromId:accs.some(a=>a.id===e.accountId)?e.accountId:bank0,potId:pots[0]?pots[0].id:"__new__"})));
  const[newName,sNewName]=useState("General savings");
  const set=(id,patch)=>sRows(r=>r.map(x=>x.id===id?{...x,...patch}:x));
  const setAll=patch=>sRows(r=>r.map(x=>x.on?{...x,...patch}:x));
  const on=rows.filter(x=>x.on);const total=on.reduce((a,x)=>{const e=legacy.find(y=>y.id===x.id);return a+(e?e.amount:0)},0);
  const sel={background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"7px 8px",color:c.tx,fontSize:12.5,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light",minWidth:0,flex:1};
  const potOpts=[...pots.map(p=>t("option",{key:p.id,value:p.id,children:"🐖 "+p.name})),t("option",{key:"__new__",value:"__new__",children:"＋ "+(newName.trim()||"New pot")})];
  const accOpts=accs.map(a=>t("option",{key:a.id,value:a.id,children:(a.emoji||"🏦")+" "+a.name}));
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Convert old savings",(legacy.length===1?"This entry was":"These "+legacy.length+" entries were")+" logged as income. Converting turns each into money moved from a bank into savings — your income goes down by "+fm(total,cur)+", the bank balance goes down and your savings go up."),
    o("div",{style:{padding:"10px 12px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,marginBottom:12},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Set all ticked"}),
      o("div",{className:"f ia",style:{gap:6},children:[t("select",{"aria-label":"From for all",defaultValue:"",onChange:e=>{if(e.target.value)setAll({fromId:e.target.value});e.target.value=""},style:sel,children:[t("option",{value:"",children:"From…"}),...accOpts]}),t("select",{"aria-label":"Into for all",defaultValue:"",onChange:e=>{if(e.target.value)setAll({potId:e.target.value});e.target.value=""},style:sel,children:[t("option",{value:"",children:"Into…"}),...potOpts]})]}),
      rows.some(x=>x.on&&x.potId==="__new__")&&t("input",{value:newName,onChange:e=>sNewName(e.target.value),"aria-label":"New pot name",placeholder:"New pot name",style:{...sel,width:"100%",boxSizing:"border-box",marginTop:8}})]}),
    t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,overflow:"hidden",maxHeight:"46vh",overflowY:"auto"},children:legacy.map((e,i)=>{const r=rows.find(x=>x.id===e.id)||{};return o("div",{key:e.id,style:{padding:"10px 12px",borderBottom:i===legacy.length-1?"none":`1px solid ${c.brs}`,opacity:r.on?1:.5},children:[
      o("div",{className:"f ia",style:{gap:10},children:[
        t("button",{onClick:()=>set(e.id,{on:!r.on}),role:"checkbox","aria-checked":!!r.on,"aria-label":"Include "+fm(e.amount,cur),style:{width:20,height:20,borderRadius:6,flexShrink:0,border:`1.5px solid ${r.on?c.mt:c.tm}`,background:r.on?c.mt:"transparent",display:"flex",alignItems:"center",justifyContent:"center",padding:0},children:r.on&&t(Check,{size:12,color:fgOn(c.mt)})}),
        o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:e.subcategory||e.merchant||e.note||"Savings"}),t("div",{style:{fontSize:12,color:c.tm},children:rdt(e)})]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:c.tx,flexShrink:0},children:fm(e.amount,e.currency||cur)})]}),
      r.on&&o("div",{className:"f ia",style:{gap:6,marginTop:8,paddingLeft:30},children:[t("select",{value:r.fromId||"","aria-label":"From",onChange:ev=>set(e.id,{fromId:ev.target.value}),style:sel,children:accOpts}),t("span",{style:{color:c.tm,fontSize:12},children:"→"}),t("select",{value:r.potId,"aria-label":"Into",onChange:ev=>set(e.id,{potId:ev.target.value}),style:sel,children:potOpts})]})]})})}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[lnBtn("Cancel",onClose),lnBtn(on.length?"Convert "+on.length:"Convert",()=>{if(on.length)onConvert(on,newName.trim()||"General savings")},on.length>0,on.length?null:{opacity:.5})]})]})});
}
function SavingsView({data,onClose,onMove,onAddPot,onUpdatePot,onDeletePot,onSetTarget,onTx,onMoveMoney,onConvertLegacy,onView}){
  const[convOpen,sConvOpen]=useState(false);
  const{savingsPots:pots=[],savingsTarget=null,expenses=[],accounts=[],goals=[],currency,monthStartDay}=data;
  const msd=monthStartDay||1;
  const[potSht,sPotSht]=useState(null);      // {editing} | {} for new
  const[moveSht,sMoveSht]=useState(null);    // {pot,kind,amount?}
  const[tgtSht,sTgtSht]=useState(false);
  const[detail,sDetail]=useState(null);      // pot being inspected
  const[delPot,sDelPot]=useState(null);
  const[expOpen,sExpOpen]=useState(false);

  const moves=useMemo(()=>savMoves(expenses),[expenses]);
  const total=useMemo(()=>savTotal(pots,expenses),[pots,expenses]);
  const mStart=ps(new Date(),msd);
  const thisMonth=useMemo(()=>savNetIn(expenses,mStart),[expenses,mStart]);
  const monInc=useMemo(()=>expenses.filter(e=>e.type==="income"&&e.category!=="savings_deposit"&&e.date>=mStart).reduce((s,e)=>_ad(s,e.amount),0),[expenses,mStart]);
  const legacy=useMemo(()=>savLegacy(expenses),[expenses]);
  const due=useMemo(()=>pots.map(p=>({pot:p,due:savDue(p,expenses,msd)})).filter(x=>x.due),[pots,expenses,msd]);

  const tgtAmt=savingsTarget?(savingsTarget.mode==="percent"?(monInc*(savingsTarget.value||0))/100:(savingsTarget.value||0)):0;
  const tgtPct=tgtAmt>0?Math.max(0,Math.min(100,(thisMonth/tgtAmt)*100)):0;
  const rate=monInc>0?(thisMonth/monInc)*100:0;

  // Twelve months of closing balance, plus six months of deposits.
  const series=useMemo(()=>{
    const out=[];const now=new Date();
    for(let i=11;i>=0;i--){
      const s=ps(new Date(now.getFullYear(),now.getMonth()-i,Math.min(msd,28)),msd);
      const e=ps(new Date(now.getFullYear(),now.getMonth()-i+1,Math.min(msd,28)),msd);
      const closing=(pots||[]).reduce((a,p)=>a+(p.opening||0),0)+moves.filter(m=>m.date<e).reduce((a,m)=>a+savSigned(m),0);
      const dep=moves.filter(m=>m.date>=s&&m.date<e&&m.savingsKind==="deposit").reduce((a,m)=>_ad(a,m.amount),0);
      out.push({label:new Date(s).toLocaleDateString("en-US",{month:"short"}),value:Math.round(closing),dep:Math.round(dep)});
    }
    return out;
  },[moves,pots,msd]);
  const hasHistory=moves.length>0;
  const bars=series.slice(-6).map(x=>({label:x.label,value:x.dep}));

  const lbl=(s)=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:12},children:s});
  const numS={fontFamily:'var(--nf)',fontWeight:300,letterSpacing:-1};

  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Savings"}),onBack:onClose,right:t("button",{onClick:()=>sPotSht({}),className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),

    legacy.length>0&&onConvertLegacy&&o("button",{onClick:()=>sConvOpen(true),className:"w100 act98 trc f ia jb",style:{gap:10,padding:"12px 14px",marginBottom:12,background:`linear-gradient(135deg,${c.gd}1f,${c.sfg})`,border:`1px solid ${c.gd}55`,borderRadius:14,textAlign:"left"},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:legacy.length+" old savings entr"+(legacy.length===1?"y counts":"ies count")+" as income"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Convert them into moves from your bank into savings"})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.gd,fontWeight:700,flexShrink:0},children:"Fix →"})]}),
    // --- hero ---
    o("div",{"data-hero":"saved",className:c.aurora?"au-hero":undefined,style:cardSt({padding:18,marginBottom:12}),children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Total saved"}),
      t("div",{style:{...numS,fontSize:38,color:c.mt,marginTop:4,lineHeight:1.05},children:fm(total,currency)}),
      o("div",{className:"f ia",style:{gap:8,marginTop:10,flexWrap:"wrap"},children:[
        t(Pl,{col:thisMonth>=0?c.mt:c.co,children:`${thisMonth>=0?"+":""}${fs(thisMonth,currency)} this month`}),
        monInc>0&&t(Pl,{col:c.sk,children:`${rate.toFixed(0)}% of income`}),
        t(Pl,{col:c.td,children:`${pots.length} pot${pots.length===1?"":"s"}`}),
      ]}),
      onMoveMoney&&o("div",{className:"f",style:{gap:8,marginTop:14},children:[
        t("button",{onClick:()=>onMoveMoney("save"),className:"f1 act95 tr",style:{padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:fgOn(c.mt),fontSize:13.5,fontWeight:700},children:"＋ Save money"}),
        t("button",{onClick:()=>onMoveMoney("withdraw"),className:"f1 act95 tr",style:{padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13.5,fontWeight:600},children:"↩ Withdraw"}),
      ]}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:12,lineHeight:1.5},children:"Deposits move money out of the source account, the way they do in real life. They are never counted as spending, so budgets and category charts are untouched."}),
    ]}),

    // --- monthly target ---
    o("button",{onClick:()=>sTgtSht(true),className:"w100 act98 trt tl",style:cardSt({padding:16,marginBottom:12,border:"none",display:"block"}),children:[
      o("div",{className:"f ia jb",style:{marginBottom:savingsTarget?10:0},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Monthly target"}),
        t("span",{style:{fontSize:12.5,color:savingsTarget?c.tx:c.ac,fontFamily:'var(--nf)'},children:savingsTarget?(savingsTarget.mode==="percent"?`${savingsTarget.value}% · ${fs(tgtAmt,currency)}`:fm(tgtAmt,currency)):"Set a target"}),
      ]}),
      savingsTarget&&o(Fragment,{children:[
        t("div",{style:{height:8,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:tgtPct+"%",height:"100%",background:`linear-gradient(90deg,${c.mt} 0%,${c.mt}cc 100%)`,transition:"width 600ms cubic-bezier(0.2,0.9,0.2,1)"}})}),
        o("div",{className:"f ia jb",style:{marginTop:6,fontFamily:'var(--nf)',fontSize:12,color:c.tm,letterSpacing:.3},children:[
          t("span",{children:`${fm(Math.max(0,thisMonth),currency)} saved`}),
          t("span",{style:{color:tgtPct>=100?c.mt:c.tm},children:tgtPct>=100?"Target met":`${fs(Math.max(0,tgtAmt-thisMonth),currency)} to go`}),
        ]}),
        savingsTarget.mode==="percent"&&monInc<=0&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"No income logged this month yet, so the % target has nothing to size against."}),
      ]}),
    ]}),

    // --- by itself: recurring savings and the salary split ---
    onView&&t("div",{style:cardSt({padding:"4px 16px",marginBottom:12}),children:savAutoLinks(data).map(([ic,l,sub,view],i)=>o("button",{key:view,onClick:()=>onView(view),className:"w100 f ia act98 trt tl",
      style:{gap:12,padding:"12px 0",background:"transparent",border:"none",borderBottom:i?"none":`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:20,width:28,textAlign:"center"},children:ic}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:sub})]}),t(CR,{size:16,color:c.tm})]}))}),

    // --- scheduled deposits due ---
    due.length>0&&o("div",{style:cardSt({padding:16,marginBottom:12}),children:[
      lbl("Due this month"),
      t("div",{style:{display:"flex",flexDirection:"column",gap:8},children:due.map(({pot,due:dd})=>o("div",{key:pot.id,className:"f ia jb",style:{gap:10,padding:"10px 12px",background:c.sf2,borderRadius:11,border:`1px solid ${dd.overdue?c.gd+"55":c.brs}`},children:[
        o("div",{className:"f ia minw0",style:{gap:9},children:[
          t("span",{style:{fontSize:18},children:pot.emoji||savKind(pot.kind).emoji}),
          o("div",{className:"minw0",children:[
            t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:pot.name}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:dd.overdue?c.gd:c.tm,letterSpacing:.3,marginTop:1},children:dd.overdue?`Due ${dd.label}`:`ON ${dd.label}`}),
          ]}),
        ]}),
        t("button",{onClick:()=>sMoveSht({pot,kind:"deposit",amount:String(dd.amount)}),className:"act95 trt",style:{flexShrink:0,padding:"8px 12px",background:c.mt+"1E",color:c.mt,border:`1px solid ${c.mt}45`,borderRadius:9,fontSize:12,fontWeight:500,fontFamily:'var(--nf)'},children:`Log ${fs(dd.amount,currency)}`}),
      ]}))}),
    ]}),

    // --- charts ---
    hasHistory&&o("div",{style:cardSt({padding:"16px 4px 8px",marginBottom:12}),children:[
      t("div",{style:{padding:"0 14px"},children:lbl("Balance over time")}),
      t("div",{style:{padding:"0 6px"},children:t(SvgArea,{data:series,height:120,lineCol:c.mt,fillCol:c.mt+"26"})}),
      t("div",{style:{padding:"14px 14px 0"},children:lbl("Deposits per month")}),
      t("div",{className:"sx",style:{overflowX:"auto",padding:"0 8px"},children:t("div",{style:{minWidth:bars.length*50},children:t(SvgBar,{data:bars,height:120,acCol:c.mt,baseCol:c.sf3})})}),
    ]}),

    // --- pots ---
    pots.length===0?t(ES,{title:t("em",{children:"No savings pots yet"}),subtitle:"A pot is where money you set aside lives — SIP, FD, emergency fund, gold. Link one to an account, or let it stand on its own.",cta:"+ Create first pot",onCta:()=>sPotSht({})}):o("div",{style:{marginBottom:16},children:[
      lbl("Pots"),
      t("div",{style:{display:"flex",flexDirection:"column",gap:12},children:pots.map(p=>t(SavPotCard,{key:p.id,pot:p,data,onDeposit:()=>sMoveSht({pot:p,kind:"deposit"}),onWithdraw:()=>sMoveSht({pot:p,kind:"withdraw"}),onEdit:()=>sPotSht({editing:p}),onDelete:()=>sDelPot(p),onOpen:()=>sDetail(p)}))}),
    ]}),

    // --- recent movements ---
    moves.length>0&&o("div",{style:cardSt({padding:"16px 0 4px",marginBottom:12}),children:[
      t("div",{style:{padding:"0 16px"},children:lbl("Recent movements")}),
      t("div",{children:moves.slice(0,8).map((e,i,arr)=>t(SavMoveRow,{key:e.id,mv:e,pots,currency,isLast:i===arr.length-1,onClick:()=>onTx&&onTx(e)}))}),
    ]}),

    // --- legacy ---
    legacy.length>0&&t(Collapsible,{title:"Logged the old way",badge:t(Pl,{col:c.gd,children:`${legacy.length} entr${legacy.length===1?"Y":"Ies"}`}),children:o(Fragment,{children:[
      t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginBottom:12},children:"These were logged as income under the built-in Savings 🐖 category, so they still count as income and add to the account they were logged on. Convert them to move each one from a bank into a savings pot instead."}),
      t("div",{style:{display:"flex",flexDirection:"column",gap:1},children:legacy.slice(0,40).map(e=>o("button",{key:e.id,onClick:()=>onTx&&onTx(e),className:"w100 f ia jb trc tl",style:{gap:10,padding:"10px 2px",background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`},children:[
        o("div",{className:"minw0",children:[
          t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:e.subcategory||e.merchant||e.note||"Savings"}),
          t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:rdt(e)}),
        ]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.td,flexShrink:0},children:fm(e.amount,e.currency||currency)}),
      ]}))}),
      legacy.length>40&&t("div",{style:{fontSize:12,color:c.tm,marginTop:10},children:`+ ${legacy.length-40} older entries`}),
      onConvertLegacy&&t("button",{onClick:()=>sConvOpen(true),className:"w100 act95 tr",style:{marginTop:12,padding:"12px 0",background:c.mt,border:"none",borderRadius:12,color:fgOn(c.mt),fontSize:13.5,fontWeight:700},children:"Review & convert "+legacy.length}),
    ]})}),

    convOpen&&t(SavConvertSht,{data,onClose:()=>sConvOpen(false),onConvert:(list,nm)=>{onConvertLegacy(list,nm);sConvOpen(false)}}),
    // --- exports ---
    (moves.length>0||pots.length>0)&&o("div",{className:"f",style:{gap:8,marginTop:16},children:[
      t("button",{onClick:()=>exportSavPdf("Savings",pots,moves,currency),className:"f1 act98 trt",style:{padding:"11px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:12.5},children:"Export PDF"}),
      t("button",{onClick:()=>exportSavXlsx("Savings",pots,moves,currency),className:"f1 act98 trt",style:{padding:"11px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:12.5},children:"Export Excel"}),
    ]}),

    potSht&&t(SavPotSht,{data,editing:potSht.editing,onClose:()=>sPotSht(null),onSave:p=>{potSht.editing?onUpdatePot(potSht.editing.id,p):onAddPot(p);sPotSht(null)}}),
    moveSht&&t(SavMoveSht,{data,pot:moveSht.pot,kind:moveSht.kind,preAmount:moveSht.amount,onClose:()=>sMoveSht(null),onSave:m=>{onMove(m);sMoveSht(null)}}),
    tgtSht&&t(SavTargetSht,{data,onClose:()=>sTgtSht(false),onSave:v=>{onSetTarget(v);sTgtSht(false)}}),
    detail&&t(SavPotDetail,{data,pot:detail,onClose:()=>sDetail(null),onTx,onDeposit:()=>{sMoveSht({pot:detail,kind:"deposit"});sDetail(null)},onWithdraw:()=>{sMoveSht({pot:detail,kind:"withdraw"});sDetail(null)}}),
    delPot&&t(CSht,{onClose:()=>sDelPot(null),title:"Delete this pot?",subtitle:`"${delPot.name}" is removed from Savings. Its ${savMoves(expenses,delPot.id).length} transfer${savMoves(expenses,delPot.id).length===1?"":"s"} stay in your transaction history and your account balances do not change.`,onConfirm:()=>{onDeletePot(delPot.id);sDelPot(null)},confirmLabel:"Delete pot"}),
  ]})
}

function SavMoveRow({mv,pots,currency,isLast,onClick}){
  const pot=(pots||[]).find(p=>p.id===mv.potId);
  const w=mv.savingsKind==="withdraw";
  return o("button",{onClick,className:"w100 f ia trc",style:{padding:"12px 16px",gap:12,borderBottom:isLast?"none":`1px solid ${c.brs}`,background:"transparent",border:"none"},children:[
    t("div",{style:{width:38,height:38,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:pot?(pot.emoji||savKind(pot.kind).emoji):"🐖"}),
    o("div",{className:"f1 tl minw0",children:[
      t("div",{className:"tru",style:{fontSize:14,fontWeight:500,color:c.tx},children:pot?pot.name:(mv.potLabel||"Savings")}),
      t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:2},children:`${rd(mv.date)} · ${w?"Withdrawal":"Deposit"}${mv.note?" · "+mv.note:""}`}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:14.5,fontWeight:500,color:w?c.co:c.mt,flexShrink:0},children:(w?"−":"+")+fm(mv.amount,mv.currency||currency).replace(/^-/,"")}),
  ]})
}

function SavPotCard({pot,data,onDeposit,onWithdraw,onEdit,onDelete,onOpen}){
  const{expenses=[],accounts=[],goals=[],currency}=data;
  const bal=savPotBal(pot,expenses);
  const kind=savKind(pot.kind);
  const linked=accounts.find(a=>a.id===pot.accountId)||null;
  const goal=(goals||[]).find(g=>g.id===pot.goalId)||null;
  const tar=pot.target||0;
  const pct=tar>0?Math.max(0,Math.min(100,(bal/tar)*100)):0;
  const done=tar>0&&bal>=tar;
  const ac=done?c.mt:c.gd;
  return o("div",{style:cardSt({padding:18,position:"relative",overflow:"hidden"}),children:[
    done&&t("div",{style:{position:"absolute",top:0,right:0,padding:"4px 10px",background:c.mt,color:"#0a0a0a",fontFamily:'var(--nf)',fontSize:12,fontWeight:700,borderBottomLeftRadius:10},children:"Target met"}),
    o("div",{className:"f ist jb",style:{marginBottom:12},children:[
      o("button",{onClick:onOpen,className:"f ia act98 trt tl",style:{gap:10,background:"transparent",border:"none",padding:0,minWidth:0,flex:1},children:[
        t("div",{style:{width:42,height:42,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:pot.emoji||kind.emoji}),
        o("div",{className:"minw0",children:[
          t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:pot.name}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,letterSpacing:.3,marginTop:2},children:kind.label+(linked?" · "+linked.name:"")}),
        ]}),
      ]}),
      o("div",{className:"f",style:{gap:4,flexShrink:0},children:[
        t("button",{onClick:onEdit,className:"act90 trt",style:{padding:6,background:"transparent",border:"none",color:c.tm},children:t(Pencil,{size:14})}),
        t("button",{onClick:onDelete,className:"act90 trt",style:{padding:6,background:"transparent",border:"none",color:c.tm},children:t(X,{size:15})}),
      ]}),
    ]}),
    o("div",{className:"f ib jb",style:{marginBottom:tar>0?6:10},children:[
      o("div",{children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:bal<0?c.co:c.mt,letterSpacing:-1},children:fm(bal,currency)}),
        tar>0&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginLeft:6},children:["/ ",fm(tar,currency)]}),
      ]}),
      tar>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:ac},children:pct.toFixed(0)+"%"}),
    ]}),
    tar>0&&t("div",{style:{height:8,background:c.sf2,borderRadius:999,overflow:"hidden",marginBottom:10},children:t("div",{style:{width:pct+"%",height:"100%",background:`linear-gradient(90deg,${ac} 0%,${ac}cc 100%)`,transition:"width 600ms cubic-bezier(0.2,0.9,0.2,1)"}})}),
    (goal||pot.schedule)&&o("div",{className:"f ia",style:{gap:6,marginBottom:10,flexWrap:"wrap"},children:[
      goal&&t(Pl,{col:c.lv,children:`🎯 ${goal.name}`}),
      pot.schedule&&pot.schedule.amount>0&&t(Pl,{col:c.sk,children:`${fs(pot.schedule.amount,currency)} on the ${pot.schedule.day||1}`}),
      !linked&&t(Pl,{col:c.td,children:"Not linked"}),
    ]}),
    o("div",{className:"f",style:{gap:8},children:[
      t("button",{onClick:onDeposit,className:"f1 act98 tr",style:{padding:"10px 0",background:c.mt+"1A",color:c.mt,border:`1px solid ${c.mt}40`,borderRadius:10,fontSize:13,fontWeight:500},children:"Deposit"}),
      t("button",{onClick:onWithdraw,disabled:bal<=0,className:"f1 act98 tr",style:{padding:"10px 0",background:c.sf2,color:bal>0?c.td:c.tm,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:13,fontWeight:500,opacity:bal>0?1:.5},children:"Withdraw"}),
    ]}),
  ]})
}

function SavPotDetail({data,pot,onClose,onTx,onDeposit,onWithdraw}){
  const{expenses=[],accounts=[],goals=[],savingsPots=[],currency}=data;
  const mv=savMoves(expenses,pot.id);
  const bal=savPotBal(pot,expenses);
  const dep=mv.filter(e=>e.savingsKind==="deposit").reduce((s,e)=>_ad(s,e.amount),0);
  const wd=mv.filter(e=>e.savingsKind==="withdraw").reduce((s,e)=>_ad(s,e.amount),0);
  const linked=accounts.find(a=>a.id===pot.accountId)||null;
  const goal=(goals||[]).find(g=>g.id===pot.goalId)||null;
  const kv=(k,v,col)=>o("div",{style:{flex:"1 1 40%",minWidth:110},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:17,color:col||c.tx,marginTop:3},children:v}),
  ]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:11,marginBottom:16},children:[
      t("div",{style:{width:46,height:46,borderRadius:13,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:24,flexShrink:0},children:pot.emoji||savKind(pot.kind).emoji}),
      o("div",{className:"minw0",children:[
        t("div",{style:{fontFamily:c.hf,fontSize:21,color:c.tx},children:pot.name}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:savKind(pot.kind).label+(linked?` · linked to ${linked.name}`:" · standalone pot")}),
      ]}),
    ]}),
    o("div",{className:"f",style:{gap:12,flexWrap:"wrap",padding:"14px 16px",background:c.sf2,borderRadius:14,marginBottom:14},children:[
      kv("Balance",fm(bal,currency),bal<0?c.co:c.mt),
      pot.target>0&&kv("Target",fm(pot.target,currency)),
      kv("Deposited",fm(dep,currency)),
      kv("Withdrawn",fm(wd,currency),wd>0?c.co:null),
      pot.opening>0&&kv("Opening",fm(pot.opening,currency)),
      kv("Movements",String(mv.length)),
    ]}),
    goal&&t("div",{style:{fontSize:12,color:c.tm,marginBottom:14,lineHeight:1.5},children:`Deposits here also advance the goal “${goal.name}”.`}),
    o("div",{className:"f",style:{gap:8,marginBottom:16},children:[
      t("button",{onClick:onDeposit,className:"f1 act98 tr",style:{padding:"11px 0",background:c.mt+"1A",color:c.mt,border:`1px solid ${c.mt}40`,borderRadius:10,fontSize:13,fontWeight:500},children:"Deposit"}),
      t("button",{onClick:onWithdraw,disabled:bal<=0,className:"f1 act98 tr",style:{padding:"11px 0",background:c.sf2,color:bal>0?c.td:c.tm,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:13,fontWeight:500,opacity:bal>0?1:.5},children:"Withdraw"}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"History"}),
    mv.length===0?t("div",{style:{fontSize:12.5,color:c.tm,padding:"14px 0"},children:"Nothing moved in or out of this pot yet."}):t("div",{children:mv.map((e,i)=>t(SavMoveRow,{key:e.id,mv:e,pots:savingsPots,currency,isLast:i===mv.length-1,onClick:()=>{onClose();onTx&&onTx(e)}}))}),
    o("div",{className:"f",style:{gap:8,marginTop:14},children:[
      t("button",{onClick:()=>exportSavPdf("Savings · "+pot.name,[pot],mv,currency),className:"f1 act98 trt",style:{padding:"10px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:12.5},children:"Export PDF"}),
      t("button",{onClick:()=>exportSavXlsx("Savings_"+pot.name,[pot],mv,currency),className:"f1 act98 trt",style:{padding:"10px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:12.5},children:"Export Excel"}),
    ]}),
  ]})})
}

const SAV_EMOJI=["🐖","🛟","📈","🏦","🥇","🏛","🔁","💵","🎯","🏠","🚗","✈️","🎓","💍","🧾","📊"];

function SavPotSht({data,editing,onClose,onSave}){
  const{accounts=[],goals=[],currency}=data;
  const iE=!!editing;
  const[n,sN]=useState(iE?editing.name:"");
  const[em,sEm]=useState(iE?(editing.emoji||"🐖"):"🐖");
  const[kd,sKd]=useState(iE?(editing.kind||"other"):"sip");
  const[acc,sAcc]=useState(iE?(editing.accountId||null):null);
  const[gl,sGl]=useState(iE?(editing.goalId||null):null);
  const[tg,sTg]=useState(iE&&editing.target?String(editing.target):"");
  const[op,sOp]=useState(iE&&editing.opening?String(editing.opening):"");
  const[sch,sSch]=useState(iE?!!(editing.schedule&&editing.schedule.amount>0):false);
  const[schD,sSchD]=useState(iE&&editing.schedule?String(editing.schedule.day||1):"1");
  const[schA,sSchA]=useState(iE&&editing.schedule?String(editing.schedule.amount||""):"");
  const saveGoals=(goals||[]).filter(g=>g.kind==="save");
  const va=n.trim().length>0;
  const inpS={width:"100%",padding:"11px 13px",borderRadius:11,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};
  const lab=s=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:7},children:s});
  const chip=(active,onClick,children,key)=>t("button",{key,onClick,className:"act95 trt",style:{flexShrink:0,padding:"8px 12px",borderRadius:10,background:active?c.sf3:c.sf2,border:`1px solid ${active?c.ac:c.brs}`,color:active?c.tx:c.td,fontSize:12.5},children});
  const submit=()=>onSave({
    name:n.trim(),emoji:em,kind:kd,
    accountId:acc||null,goalId:gl||null,
    target:parseFloat(tg)>0?parseFloat(tg):null,
    opening:parseFloat(op)>0?parseFloat(op):0,
    schedule:sch&&parseFloat(schA)>0?{day:Math.min(28,Math.max(1,parseInt(schD,10)||1)),amount:parseFloat(schA)}:null,
  });
  return t(Sht,{onClose,footer:t("button",{disabled:!va,onClick:submit,className:"w100 act98 tr",style:{padding:"14px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:iE?"Save changes":"Create pot"}),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:16},children:iE?"Edit pot":"New savings pot"}),

    o("div",{style:{marginBottom:16},children:[lab("Name"),
      t("input",{value:n,onChange:e=>sN(e.target.value),placeholder:"Emergency fund",style:inpS}),
    ]}),

    o("div",{style:{marginBottom:16},children:[lab("Icon"),
      t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2},children:SAV_EMOJI.map(x=>t("button",{key:x,onClick:()=>sEm(x),className:"act95 trt",style:{flexShrink:0,width:40,height:40,borderRadius:11,fontSize:19,background:em===x?c.sf3:c.sf2,border:`1px solid ${em===x?c.ac:c.brs}`},children:x}))}),
    ]}),

    o("div",{style:{marginBottom:16},children:[lab("Kind"),
      t("div",{className:"f",style:{gap:6,flexWrap:"wrap"},children:SAV_KINDS.map(k=>chip(kd===k.id,()=>sKd(k.id),`${k.emoji} ${k.label}`,k.id))}),
    ]}),

    o("div",{style:{marginBottom:16},children:[lab("Linked account — optional"),
      t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2},children:[
        chip(!acc,()=>sAcc(null),"None","none"),
        ...accounts.map(a=>chip(acc===a.id,()=>sAcc(a.id),`${a.emoji||"🏦"} ${a.name}`,a.id)),
      ]}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:acc?"Deposits will move money out of the source account and into this account, so both balances stay right.":"Money leaves the source account and lives in the pot. Use this for SIPs, FDs and anything you don't track as an account — nothing gets double-counted."}),
    ]}),

    saveGoals.length>0&&o("div",{style:{marginBottom:16},children:[lab("Advance a goal — optional"),
      t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2},children:[
        chip(!gl,()=>sGl(null),"None","none"),
        ...saveGoals.map(g=>chip(gl===g.id,()=>sGl(g.id),`${g.emoji||"🎯"} ${g.name}`,g.id)),
      ]}),
      gl&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:"Depositing here also moves that goal's progress bar. Goals you don't link keep working exactly as they do now."}),
    ]}),

    o("div",{className:"f",style:{gap:10,marginBottom:16},children:[
      o("div",{className:"f1",children:[lab("Target — optional"),
        t("input",{inputMode:"decimal",value:tg,onChange:e=>sTg(e.target.value.replace(/[^\d.]/g,"")),placeholder:currency+"0",style:inpS}),
      ]}),
      o("div",{className:"f1",children:[lab(iE?"Opening":"Already saved"),
        t("input",{inputMode:"decimal",value:op,onChange:e=>sOp(e.target.value.replace(/[^\d.]/g,"")),placeholder:currency+"0",style:inpS}),
      ]}),
    ]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:-8,marginBottom:16,lineHeight:1.5},children:"“Already saved” seeds the pot with money you set aside before today. It's a starting figure only — it moves nothing between accounts."}),

    o("div",{style:{marginBottom:4},children:[
      t(TR,{label:"Monthly reminder",subtitle:"Remind me to deposit and pre-fill the amount",active:sch,onToggle:()=>sSch(v=>!v)}),
      sch&&o("div",{className:"f",style:{gap:10,marginTop:12},children:[
        o("div",{style:{width:110},children:[lab("Day"),
          t("input",{inputMode:"numeric",value:schD,onChange:e=>sSchD(e.target.value.replace(/[^\d]/g,"").slice(0,2)),placeholder:"1",style:inpS}),
        ]}),
        o("div",{className:"f1",children:[lab("Amount"),
          t("input",{inputMode:"decimal",value:schA,onChange:e=>sSchA(e.target.value.replace(/[^\d.]/g,"")),placeholder:currency+"0",style:inpS}),
        ]}),
      ]}),
      sch&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:"Nothing is logged automatically. The Savings screen shows it as due and you confirm with one tap. To have deposits added by themselves, use Recurring → Savings."}),
    ]}),
  ]})})
}

// `editing` is an existing movement's primary leg. In edit mode this sheet is the
// ONLY way to change a savings movement: the generic Editor knows nothing but
// "income" and "expense", so routing a deposit through it rewrote the row's type
// to "expense" and the deposit silently stopped being savings at all.
function SavMoveSht({data,pot,kind,preAmount,editing,onClose,onSave}){
  const{accounts=[],expenses=[],currency}=data;
  const dep=kind!=="withdraw";
  const bal=savPotBal(pot,expenses);
  const linked=accounts.find(a=>a.id===pot.accountId)||null;
  // A linked pot's own account can't be both sides of the transfer.
  const opts=accounts.filter(a=>!linked||a.id!==linked.id);
  // The primary leg always sits on the account the user picked: the transfer-out
  // for a deposit, the transfer-in for a withdrawal.
  const edAcc=editing&&opts.some(a=>a.id===editing.accountId)?editing.accountId:null;
  const[am,sAm]=useState(editing?String(editing.amount):(preAmount||""));
  const[aId,sAId]=useState(edAcc||(opts[0]?opts[0].id:null));
  const[dt,sDt]=useState(editing?editing.date:ds());
  const[nt,sNt]=useState(editing&&editing.note||"");
  const amt=parseFloat(am);
  // The pot balance already includes the movement being edited, so an unchanged
  // withdrawal would otherwise read as "more than the pot holds". Back it out.
  const headroom=editing?bal-savSigned(editing):bal;
  const over=!dep&&amt>0&&amt>headroom;
  const va=amt>0&&(!!aId||(dep&&!linked&&opts.length===0))&&!over;
  const inpS={width:"100%",padding:"11px 13px",borderRadius:11,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};
  const lab=s=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:7},children:s});
  const acc=accounts.find(a=>a.id===aId)||null;
  return t(Sht,{onClose,footer:t("button",{disabled:!va,onClick:()=>onSave({rowId:editing?editing.id:null,potId:pot.id,accountId:aId,amount:amt,date:dt,note:nt.trim()||null,kind:dep?"deposit":"withdraw"}),className:"w100 act98 tr",style:{padding:"14px 0",background:va?(dep?c.mt:c.ac):c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:over?"More than the pot holds":va?(editing?`Save changes · ${fm(amt,currency)}`:`${dep?"Save":"Withdraw"} ${fm(amt,currency)}`):"Enter an amount"}),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:editing?(dep?"Edit deposit":"Edit withdrawal"):(dep?"Add to savings":"Withdraw from savings")}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`${pot.emoji||savKind(pot.kind).emoji} ${pot.name} · ${fm(bal,currency)} in the pot`}),

    o("div",{style:{marginBottom:18,textAlign:"center"},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Amount"}),
      o("div",{className:"f ib jc",style:{gap:4},children:[
        t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:currency}),
        t("input",{type:"text",inputMode:"decimal",value:am,onChange:e=>sAm(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:{fontFamily:'var(--nf)',fontSize:40,fontWeight:300,background:"transparent",border:"none",outline:"none",color:over?c.co:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}}),
      ]}),
      over&&t("div",{style:{fontSize:12,color:c.co,marginTop:6},children:`This pot only holds ${fm(headroom,currency)}.`}),
    ]}),

    o("div",{style:{marginBottom:16},children:[lab(dep?"Money comes from":"Money goes to"),
      opts.length===0?t("div",{style:{fontSize:12.5,color:c.tm},children:"Add an account first — a deposit has to come out of somewhere."}):
      t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:2},children:opts.map(a=>{
        const on=aId===a.id;
        return o("button",{key:a.id,onClick:()=>sAId(a.id),className:"act95 trt f ia",style:{flexShrink:0,gap:6,padding:"10px 12px",borderRadius:11,background:on?c.sf3:c.sf2,border:`1px solid ${on?c.ac:c.brs}`,color:on?c.tx:c.td,fontSize:13},children:[t("span",{children:a.emoji||"🏦"}),t("span",{children:a.name})]});
      })}),
      acc&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:8},children:`Balance ${fm(ab(acc,expenses,data.openingBalances),acc.currency||currency)}`}),
    ]}),

    o("div",{style:{marginBottom:16},children:[lab("Date"),
      t("input",{type:"date",value:new Date(dt).toISOString().slice(0,10),onChange:e=>{const v=parseAIDate(e.target.value);if(!isNaN(v))sDt(v.getTime())},style:inpS}),
    ]}),

    o("div",{style:{marginBottom:14},children:[lab("Note — optional"),
      t("input",{value:nt,onChange:e=>sNt(e.target.value),placeholder:dep?"March SIP":"Broke it for the car repair",style:inpS}),
    ]}),

    t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:dep
      ?(linked?`Recorded as a transfer: ${acc?acc.name:"the account"} → ${linked.name}. It is not spending, so your budget and category charts don't move.`:"Recorded as money leaving the account, not as spending — your budget and category charts don't move.")
      :(linked?`Recorded as a transfer: ${linked.name} → ${acc?acc.name:"the account"}. It is not income, so your income figures don't move.`:"Recorded as money returning to the account, not as income — your income figures don't move.")}),
  ]})})
}

function SavTargetSht({data,onClose,onSave}){
  const{savingsTarget=null,currency,expenses=[],monthStartDay}=data;
  const mStart=ps(new Date(),monthStartDay||1);
  const monInc=expenses.filter(e=>e.type==="income"&&e.category!=="savings_deposit"&&e.date>=mStart).reduce((s,e)=>_ad(s,e.amount),0);
  const[mode,sMode]=useState(savingsTarget?savingsTarget.mode:"amount");
  const[val,sVal]=useState(savingsTarget?String(savingsTarget.value):"");
  const v=parseFloat(val);
  const va=v>0&&(mode!=="percent"||v<=100);
  const inpS={width:"100%",padding:"11px 13px",borderRadius:11,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',outline:"none",boxSizing:"border-box"};
  const chip=(active,onClick,children,key)=>t("button",{key,onClick,className:"f1 act95 trt",style:{padding:"10px 0",borderRadius:10,background:active?c.sf3:c.sf2,border:`1px solid ${active?c.ac:c.brs}`,color:active?c.tx:c.td,fontSize:13},children});
  return t(Sht,{onClose,footer:o("div",{className:"f",style:{gap:8},children:[
    savingsTarget&&t("button",{onClick:()=>onSave(null),className:"act98 tr",style:{padding:"14px 18px",background:c.sf2,color:c.td,borderRadius:12,fontSize:14,border:`1px solid ${c.brs}`},children:"Clear"}),
    t("button",{disabled:!va,onClick:()=>onSave({mode,value:v}),className:"f1 act98 tr",style:{padding:"14px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:"Save target"}),
  ]}),children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:"Monthly savings target"}),
    t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:"How much you mean to set aside each month. This only drives the progress bar on this screen — nothing else in the app changes."}),
    o("div",{className:"f",style:{gap:8,marginBottom:16},children:[
      chip(mode==="amount",()=>sMode("amount"),"Fixed amount","a"),
      chip(mode==="percent",()=>sMode("percent"),"% of income","p"),
    ]}),
    o("div",{style:{marginBottom:12},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:7},children:mode==="percent"?"Percent of monthly income":"Amount per month"}),
      t("input",{inputMode:"decimal",value:val,onChange:e=>sVal(e.target.value.replace(/[^\d.]/g,"")),placeholder:mode==="percent"?"20":currency+"10000",style:inpS}),
    ]}),
    mode==="percent"&&t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:monInc>0?`At this month's income of ${fm(monInc,currency)}, ${v>0?v:20}% is ${fm((monInc*(v>0?v:20))/100,currency)}.`:"Sized against the income you log each month, so it moves with your earnings."}),
    mode==="percent"&&v>100&&t("div",{style:{fontSize:12,color:c.co,marginTop:8},children:"That's more than 100% of income."}),
  ]})})
}

function Goals({data,onClose,onAdd,onEdit,onDelete,onContribute}){const{goals=[],currency}=data;const save=goals.filter(g=>g.kind==="save"),debt=goals.filter(g=>g.kind==="debt");const[contrib,sContrib]=useState(null);const[contribAmt,sCA]=useState("");const[delId,sDelId]=useState(null);
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Goals"}),onBack:onClose,right:t("button",{onClick:onAdd,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),
  goals.length===0?t(ES,{title:t("em",{children:"No goals yet"}),subtitle:"Track savings targets and debt payoff progress",cta:"+ Create first goal",onCta:onAdd}):o(Fragment,{children:[
    save.length>0&&o("div",{style:{marginBottom:24},children:[o("div",{className:"f ib jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Savings"}),t(Pl,{col:c.gd,children:`${save.length} active`})]}),t("div",{style:{display:"flex",flexDirection:"column",gap:12},children:save.map(g=>t(GoalCard,{key:g.id,goal:g,currency,onContribute:()=>{sContrib(g);sCA("")},onEdit:()=>onEdit(g),onDelete:()=>sDelId(g.id)}))})]}),
    debt.length>0&&o("div",{children:[o("div",{className:"f ib jb",style:{marginBottom:12},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Debt payoff"}),t(Pl,{col:c.co,children:`${debt.length} active`})]}),t("div",{style:{display:"flex",flexDirection:"column",gap:12},children:debt.map(g=>t(GoalCard,{key:g.id,goal:g,currency,onContribute:()=>{sContrib(g);sCA("")},onEdit:()=>onEdit(g),onDelete:()=>sDelId(g.id),debt:true}))})]}),
  ]}),
  contrib&&t(Sht,{onClose:()=>sContrib(null),children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:contrib.kind==="debt"?"Make a payment":"Add to savings"}),t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`${contrib.emoji||"🎯"} ${contrib.name}`}),o("div",{style:{marginBottom:16,textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"Amount"}),o("div",{className:"f ib jc",style:{gap:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:currency}),t("input",{type:"text",inputMode:"decimal",value:contribAmt,onChange:e=>sCA(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:{fontFamily:'var(--nf)',fontSize:40,fontWeight:300,background:"transparent",border:"none",outline:"none",color:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}})]})]}),t("button",{disabled:!parseFloat(contribAmt)||parseFloat(contribAmt)<=0,onClick:()=>{onContribute(contrib,parseFloat(contribAmt));sContrib(null)},className:"w100 act98 tr",style:{padding:"14px 0",background:parseFloat(contribAmt)?c.ac:c.sf2,color:parseFloat(contribAmt)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(contribAmt)?`Add ${fm(parseFloat(contribAmt),currency)}`:"Enter an amount"})]})}),
  delId&&t(CSht,{onClose:()=>sDelId(null),title:"Delete goal?",subtitle:"All progress for this goal is removed.",onConfirm:()=>{onDelete(delId);sDelId(null)},confirmLabel:"Delete"}),
]})}

function GoalCard({goal,currency,onContribute,onEdit,onDelete,debt}){const cur=goal.currentBalance||0,tar=goal.target||1;const pct=debt?Math.max(0,Math.min(100,(cur/tar)*100)):Math.max(0,Math.min(100,(cur/tar)*100));const remain=Math.max(0,tar-cur);const done=cur>=tar;const ac=done?c.mt:(debt?c.co:c.gd);let timeLeft=null;if(goal.deadline){const dl=Math.ceil((goal.deadline-Date.now())/(86400000*30));timeLeft=dl>0?`${dl} ${dl===1?"month":"months"} left`:dl===0?"This month":`${Math.abs(dl)}mo overdue`}let velocity=null;if(goal.monthlyContribution&&goal.monthlyContribution>0){const monthsNeeded=Math.ceil(remain/goal.monthlyContribution);velocity=`${monthsNeeded} months at ${fm(goal.monthlyContribution,currency)}/mo`}
return o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${done?ac+"40":c.brs}`,padding:18,position:"relative",overflow:"hidden"},children:[
  done&&t("div",{style:{position:"absolute",top:0,right:0,padding:"4px 10px",background:ac,color:"#0a0a0a",fontFamily:'var(--nf)',fontSize:12,fontWeight:700,borderBottomLeftRadius:10},children:"Complete"}),
  o("div",{className:"f ist jb",style:{marginBottom:14},children:[
    o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:42,height:42,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22},children:goal.emoji||(debt?"💳":"🎯")}),o("div",{children:[t("div",{style:{fontSize:15,fontWeight:600},children:goal.name}),timeLeft&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2,fontFamily:'var(--nf)',letterSpacing:.3},children:timeLeft})]})]}),
    o("div",{className:"f",style:{gap:4},children:[t("button",{onClick:onEdit,className:"act90 trt",style:{padding:"6px",background:"transparent",border:"none",color:c.tm},children:t(Pencil,{size:14})}),t("button",{onClick:onDelete,className:"act90 trt",style:{padding:"6px",background:"transparent",border:"none",color:c.tm},children:t(X,{size:15})})]}),
  ]}),
  o("div",{className:"f ib jb",style:{marginBottom:6},children:[o("div",{children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:ac,letterSpacing:-1},children:fm(cur,currency)}),o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginLeft:6},children:["/ ",fm(tar,currency)]})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:ac},children:pct.toFixed(0)+"%"})]}),
  t("div",{style:{height:8,background:c.sf2,borderRadius:999,overflow:"hidden",marginBottom:12},children:t("div",{style:{width:pct+"%",height:"100%",background:`linear-gradient(90deg,${ac} 0%,${ac}cc 100%)`,transition:"width 600ms cubic-bezier(0.2,0.9,0.2,1)"}})}),
  o("div",{className:"f ia jb",style:{fontSize:12,color:c.tm,fontFamily:'var(--nf)',letterSpacing:.3},children:[t("span",{children:done?"Goal reached":`${fm(remain,currency)} to go`}),velocity&&!done&&t("span",{children:velocity})]}),
  !done&&t("button",{onClick:onContribute,className:"w100 act98 tr",style:{marginTop:12,padding:"10px 0",background:c.sf2,color:ac,border:`1px solid ${ac}40`,borderRadius:10,fontSize:13,fontWeight:500},children:debt?"Log payment":"Add contribution"}),
]})}

function NewGoal({data,editing,onSave,onCancel}){const iE=!!editing;const[k,sK]=useState(iE?editing.kind:"save");const[n,sN]=useState(iE?editing.name:"");const[em,sEm]=useState(iE?(editing.emoji||"🎯"):"🎯");const[tg,sTg]=useState(iE?String(editing.target):"");const[cu,sCu]=useState(iE?String(editing.currentBalance||0):"0");const[mc,sMc]=useState(iE?String(editing.monthlyContribution||""):"");const[dl,sDl]=useState(iE&&editing.deadline?new Date(editing.deadline).toISOString().slice(0,10):"");const va=n.trim()&&parseFloat(tg)>0;
return o("div",{style:{padding:"8px 0 32px"},className:"st",children:[
  t(SH,{title:t("em",{children:iE?"Edit goal":"New goal"}),onBack:onCancel}),
  o("div",{style:{padding:"0 24px"},children:[
    !iE&&t("div",{style:{marginBottom:16},children:o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`},children:[o("button",{onClick:()=>{sK("save");sEm("🎯")},className:"f1 tr f ia jc",style:{padding:"10px 0",gap:6,background:k==="save"?c.sf3:"transparent",color:k==="save"?c.gd:c.td,border:k==="save"?`1px solid ${c.gd}50`:"1px solid transparent",borderRadius:9,fontSize:13,fontWeight:k==="save"?600:400},children:[t(Target,{size:14})," Savings"]}),o("button",{onClick:()=>{sK("debt");sEm("💳")},className:"f1 tr f ia jc",style:{padding:"10px 0",gap:6,background:k==="debt"?c.sf3:"transparent",color:k==="debt"?c.co:c.td,border:k==="debt"?`1px solid ${c.co}50`:"1px solid transparent",borderRadius:9,fontSize:13,fontWeight:k==="debt"?600:400},children:[t(TrendingDown,{size:14})," Debt payoff"]})]})}),
    o("div",{className:"f",style:{gap:12,marginBottom:16},children:[
      o("div",{style:{flexShrink:0},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Icon"}),t("input",{value:em,onChange:e=>sEm(e.target.value.slice(0,2)),style:{width:56,height:56,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:0,color:c.tx,fontSize:26,outline:"none",fontFamily:'var(--tf)',textAlign:"center"}})]}),
      o("div",{style:{flex:1},children:[t(FI,{label:k==="save"?"Goal name":"Debt name",value:n,onChange:sN,placeholder:k==="save"?"e.g., Emergency Fund, Goa trip":"e.g., Credit card debt, Home loan"})]}),
    ]}),
    o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:k==="save"?"Target amount":"Total owed"}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:tg,onChange:e=>sTg(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:k==="save"?"Current savings":"Current paid"}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:cu,onChange:e=>sCu(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:k==="save"?"Monthly target (optional)":"Monthly payment (optional)"}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:mc,onChange:e=>sMc(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
    o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Deadline (optional)"}),t("input",{type:"date",value:dl,onChange:e=>sDl(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})]}),
    t("button",{disabled:!va,onClick:()=>onSave({kind:k,name:n.trim(),emoji:em,target:parseFloat(tg),currentBalance:parseFloat(cu)||0,monthlyContribution:parseFloat(mc)||null,deadline:dl?new Date(dl).getTime():null}),className:"w100 act98 tr",style:{marginTop:24,padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(iE?"Save changes":"Create goal"):"Fill name & amount"}),
  ]}),
]})}

