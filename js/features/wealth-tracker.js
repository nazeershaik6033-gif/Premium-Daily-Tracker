// === WEALTH TRACKER (Header → pie chart): Assets · Liabilities · Stats ===
let _wtTab=null;
// Everything the Stats tab and the AI check-up read, computed once.
function wtStats(data){
  const cur=data.currency,ln=LnSummary(data),pf=riPortfolio(data),zj=zjOf(data),zs=(zj.fills.length||zj.funds.length||zj.mf.length)?zjSummary(zj):null;
  const las=data.las||{},lasLoan=Math.max(0,+las.loan||0),lasRate=+las.rate||0,lasPledged=(las.holdings||[]).reduce((a,h)=>a+(+h.value||0),0);
  const loans=ln.owe.map(({L,st})=>{const rate=lnCurRate(L)||0,emi=st.next?st.next.emi:(st.monthlyInt||0),last=st.unpaid&&st.unpaid.length?st.unpaid[st.unpaid.length-1].due:null;
    return{id:L.id,name:(L.lender||"Loan")+(L.purpose?" · "+L.purpose:""),kind:L.kind,out:st.outstanding||0,rate,emi:_r2(emi),progress:st.progress||0,paid:st.paidAmt||0,intLeft:st.interestLeft||0,monthsLeft:st.remainingN||0,end:last,overdue:(st.overdue||[]).length}});
  if(lasLoan>0)loans.push({id:"las",name:"Loan against securities",kind:"las",out:lasLoan,rate:lasRate,emi:_r2(lasLoan*lasRate/1200),progress:0,paid:0,intLeft:0,monthsLeft:0,end:null,overdue:0,ltv:lasPledged>0?lasLoan/lasPledged*100:null,maxLtv:+las.ltv||45});
  const liab=_r2(loans.reduce((a,x)=>a+x.out,0));
  const zVal=zs?_r2(zs.value+zs.mfVal+Math.max(0,zs.cash)):0,rVal=_r2(pf.value||0),assets=_r2(zVal+rVal);
  const wRate=liab>0?loans.reduce((a,x)=>a+x.out*x.rate,0)/liab:0,yrCost=_r2(loans.reduce((a,x)=>a+x.out*x.rate/100,0)),emiMo=_r2(loans.reduce((a,x)=>a+x.emi,0));
  const since=Date.now()-90*864e5,exp=(data.expenses||[]).filter(e=>!e.archived&&e.date>=since);
  const incMo=_r2(exp.filter(e=>e.type==="income").reduce((a,e)=>a+(+e.amount||0),0)/3),spendMo=_r2(exp.filter(e=>e.type==="expense").reduce((a,e)=>a+(+e.amount||0),0)/3);
  const debtFree=loans.filter(x=>x.end).reduce((m,x)=>Math.max(m,x.end),0)||null;
  const shares=zjLoanShares(data),perLoan=loans.map(x=>{const g=(pf.groups||[]).find(g2=>g2.L&&g2.L.id===x.id),zsh=shares.get(x.id);const v=(g?(g.sm.value||0):0)+(zsh?zsh.value:0),inv=(g?(g.sm.P||0):0)+(zsh?zsh.invested:0);return{...x,assetVal:_r2(v),assetInv:_r2(inv),assetGain:_r2(v-inv),yrCost:_r2(x.out*x.rate/100)}});
  const zRet=zs&&zs.roc!=null?zs.roc:null,rRet=pf.P>0?(pf.ret||0)/pf.P*100:null;
  const flow=ffAll(data);
  return{cur,assets,zVal,rVal,liab,dups:riDupsOf(data).filter(x=>x.inv.loanId).length,net:_r2(assets-liab),debtRatio:assets>0?liab/assets*100:null,wRate,yrCost,emiMo,incMo,spendMo,emiInc:incMo>0?emiMo/incMo*100:null,debtFree,loans:perLoan,zs,pf,zRet,rRet,toReceive:ln.toReceive||0,overdue:ln.overdueN||0,flow,
    intLeft:_r2(loans.reduce((a,x)=>a+x.intLeft,0)),paid:_r2(loans.reduce((a,x)=>a+x.paid,0))};
}
function LasCard({data,onView}){
  const cur=data.currency,L=data.las||{},loan=+L.loan||0,pledged=(L.holdings||[]).reduce((a,h)=>a+(+h.value||0),0),ltv=pledged>0?loan/pledged*100:null,max=+L.ltv||45;
  return t("button",{onClick:()=>onView&&onView("las"),className:"w100 act98 trt",style:{display:"block",textAlign:"left",marginTop:14,padding:18,background:c.sfg,border:`1px solid ${ltv!=null&&ltv>=max?c.co+"88":c.brs}`,borderRadius:18,color:"inherit"},children:[
    o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:42,height:42,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:21},children:"🏛️"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Loan Against Securities"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Zerodha LAS · LTV, pledge & unpledge"})]})]}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]}),
    (loan>0||pledged>0)&&o("div",{className:"f",style:{gap:10,marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[giStat("Loan",giM(loan,cur),loan>0?c.co:null),giStat("Pledged",giM(pledged,cur)),giStat("LTV",ltv==null?"—":ltv.toFixed(1)+"%",ltv!=null&&ltv>=max?c.co:ltv!=null&&ltv>=max*0.85?c.gd:c.mt)]})]});
}
// === WEALTH STATEMENT — a bank-style ledger of the Wealth Tracker ===
// Every dated change across Assets and Liabilities becomes a row: credits raise net worth
// (funds added, profit booked, money invested, loan principal paid), debits lower it (loan taken,
// drawdowns, losses, withdrawals). The running balance is net worth for these sections. What no
// event records — market moves, accrued interest — lands in one "Revaluation" row dated today,
// so the closing balance equals the net worth shown above plus any manual entries. data.wealthStmt =
// {opening:{date,amount}|null, manual:[{id,date,desc,amount,kind:"cr"|"dr",note}]}.
function wtStmtRows(data){
  const rows=[],cur=data.currency;
  const add=(date,sec,secLbl,desc,amt,note)=>{amt=Number(amt);if(!date||!isFinite(amt)||Math.abs(amt)<0.005)return;rows.push({id:sec+"_"+rows.length,date,sec,secLbl,desc,amt:_r2(amt),note:note||""})};
  const zj=zjOf(data);
  for(const f of zj.funds||[])add(f.date,"zerodha","Zerodha",f.kind==="out"?"Funds withdrawn":"Funds added",(f.kind==="out"?-1:1)*(+f.amount||0),f.note);
  try{if(zj.fills.length){const zs=zjSummary(zj);for(const tr of zs.closed||[])add(tr.closeTs,"zerodha","Zerodha",(tr.net>=0?"Profit booked · ":"Loss booked · ")+tr.sym,tr.net,"after charges")}}catch(e){}
  for(const m of zj.mf||[]){const lg=m.log||[];if(lg.length)for(const x of lg)add(x.date,"zerodha","Zerodha","Mutual fund · "+m.name,+x.amount||0);else add(m.date,"zerodha","Zerodha","Mutual fund · "+m.name,+m.invested||0)}
  try{for(const x of (riPortfolio(data).items||[])){const inv=x.inv||{};add(inv.startDate||inv.createdAt,"reinvest","Reinvestments","Invested · "+(inv.name||"holding"),+inv.invested||0)}}catch(e){}
  for(const L of (data.loanTracker||[])){if(L.direction==="lent")continue;const nm=(L.lender||"Loan")+(L.purpose?" · "+L.purpose:""),sec="loan_"+L.id,P=+L.principal||0,rate=+L.rate||0;
    if(P>0&&L.kind!=="od"&&L.kind!=="flexi")add(L.sanction||L.emiStart||L.createdAt,sec,nm,"Loan taken",-P);
    let bal=P;const evs=[...(L.payments||[]).map(p=>({d:p.date,a:+p.amount||0,k:"emi",n:p.n})),...(L.prepayments||[]).map(p=>({d:p.date,a:+p.amount||0,k:"pre"}))].filter(x=>x.d).sort((a,b)=>a.d-b.d);
    for(const ev of evs){if(ev.k==="pre"){add(ev.d,sec,nm,"Prepayment",ev.a);bal=Math.max(0,bal-ev.a);continue}
      const int=Math.max(0,bal*rate/1200),prin=Math.max(0,Math.min(bal||ev.a,ev.a-int));bal=Math.max(0,bal-prin);add(ev.d,sec,nm,"EMI"+(ev.n?" #"+ev.n:"")+" · principal",prin,fm(ev.a,cur)+" paid · "+fm(int,cur)+" interest")}
    for(const x of (L.odTxns||[]))add(x.date,sec,nm,x.kind==="repay"?"Repaid":"Drawn",(x.kind==="repay"?1:-1)*(+x.amount||0),x.note)}
  const las=data.las||{},tx=las.txns||[];let draw=0,rep=0;
  for(const x of tx){if(x.type==="draw"){draw+=+x.amount||0;add(x.date,"las","LAS","Drawdown",-(+x.amount||0),x.note)}else if(x.type==="repay"){rep+=+x.amount||0;add(x.date,"las","LAS","Repayment",+x.amount||0,x.note)}}
  const lasOpen=(+las.loan||0)-draw+rep;if(lasOpen>0.005){const ds2=tx.map(x=>x.date).filter(Boolean);add(Math.min(...ds2,las.createdAt||Date.now())-1,"las","LAS","Loan against securities (opening)",-lasOpen)}
  for(const m of ((data.wealthStmt||{}).manual||[]))rows.push({id:"man_"+m.id,manId:m.id,date:m.date,sec:"manual",secLbl:"Manual",desc:m.desc||"Adjustment",amt:_r2((m.kind==="dr"?-1:1)*(+m.amount||0)),note:m.note||""});
  return rows.sort((a,b)=>a.date-b.date);
}
const WS_RANGES=[["month","This month"],["last","Last month"],["fy","This FY"],["all","All time"],["custom","Custom"]];
function wsRange(k,from,to){const n=new Date();if(k==="month")return[new Date(n.getFullYear(),n.getMonth(),1).getTime(),new Date(n.getFullYear(),n.getMonth()+1,1).getTime()];
  if(k==="last")return[new Date(n.getFullYear(),n.getMonth()-1,1).getTime(),new Date(n.getFullYear(),n.getMonth(),1).getTime()];
  if(k==="fy"){const y=n.getMonth()>=3?n.getFullYear():n.getFullYear()-1;return[new Date(y,3,1).getTime(),new Date(y+1,3,1).getTime()]}
  if(k==="custom"){const a=from?lnFromYMD(from):-Infinity,b=to?lnFromYMD(to)+864e5:Infinity;return[a,b]}
  return[-Infinity,Infinity]}
function WsEntrySheet({data,entry,onSave,onDelete,onClose}){
  const iE=!!entry;const[f,sF]=useState({kind:iE?entry.kind:"cr",amount:iE?String(entry.amount):"",date:lnYMD(iE?entry.date:Date.now()),desc:iE?entry.desc:"",note:iE?(entry.note||""):""});
  const set=(k,v)=>sF(p=>({...p,[k]:v}));const ok=parseFloat(f.amount)>0&&f.desc.trim()&&!!lnFromYMD(f.date);
  const inp={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"};
  return t(Sht,{onClose,children:o(Fragment,{children:[lnSheetTitle(iE?"Edit entry":"Manual entry","For changes the app can't see: gold, property value, bonus units, a correction."),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12,marginBottom:12},children:[["cr","＋ Credit"],["dr","− Debit"]].map(([k,l])=>t("button",{key:k,onClick:()=>set("kind",k),className:"f1 act95 tr",style:{padding:"10px 0",borderRadius:9,border:"none",background:f.kind===k?c.sfg:"transparent",color:f.kind===k?(k==="dr"?c.co:c.mt):c.td,fontWeight:600,fontSize:13.5},children:l}))}),
    t("input",{value:f.desc,onChange:e=>set("desc",e.target.value),placeholder:"Description, e.g. Gold coins revalued","aria-label":"Description",style:inp}),
    o("div",{className:"f",style:{gap:10,marginTop:10},children:[t("input",{value:f.amount,inputMode:"decimal",onChange:e=>set("amount",e.target.value.replace(/[^\d.]/g,"")),placeholder:"Amount","aria-label":"Amount",style:{...inp,flex:1}}),t("input",{type:"date",value:f.date,onChange:e=>set("date",e.target.value),"aria-label":"Date",style:{...inp,flex:1}})]}),
    t("input",{value:f.note,onChange:e=>set("note",e.target.value),placeholder:"Note (optional)","aria-label":"Note",style:{...inp,marginTop:10}}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>ok&&onSave({kind:f.kind,amount:_r2(parseFloat(f.amount)),date:lnFromYMD(f.date),desc:f.desc.trim(),note:f.note.trim()}),true,ok?null:{opacity:.5})]}),
    iE&&t("button",{onClick:onDelete,className:"w100 act95 tr",style:{marginTop:12,padding:"12px 0",background:"transparent",border:`1px solid ${c.co}44`,borderRadius:12,color:c.co,fontSize:13},children:"Delete entry"})]})});
}
function WsOpeningSheet({data,ws,onSave,onClose}){
  const op=ws.opening||null;const[amt,sAmt]=useState(op?String(op.amount):"");const[dt,sDt]=useState(lnYMD(op?op.date:Date.now()));
  const inp={width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"};
  const ok=amt!==""&&isFinite(parseFloat(amt))&&!!lnFromYMD(dt);
  return t(Sht,{onClose,children:o(Fragment,{children:[lnSheetTitle("Opening balance","Your net worth for these sections on a date. Everything before it is folded into this figure; the statement runs from here."),
    o("div",{className:"f",style:{gap:10},children:[t("input",{value:amt,inputMode:"decimal",onChange:e=>sAmt(e.target.value.replace(/[^\d.\-]/g,"")),placeholder:"e.g. 25000 or -40000","aria-label":"Opening amount",style:{...inp,flex:1}}),t("input",{type:"date",value:dt,onChange:e=>sDt(e.target.value),"aria-label":"Opening date",style:{...inp,flex:1}})]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"Negative if loans were bigger than investments then."}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>ok&&onSave({amount:_r2(parseFloat(amt)),date:lnFromYMD(dt)}),true,ok?null:{opacity:.5})]}),
    op&&t("button",{onClick:()=>onSave(null),className:"w100 act95 tr",style:{marginTop:12,padding:"12px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:13},children:"Remove opening balance"})]})});
}
function WealthStatement({data,persist,W}){
  const cur=W.cur||data.currency,ws=data.wealthStmt||{};
  const[rk,sRk]=useState("all"),[from,sFrom]=useState(""),[to,sTo]=useState("");
  const[sec,sSec]=useState("all"),[dir,sDir]=useState("all"),[q,sQ]=useState(""),[amin,sAmin]=useState(""),[amax,sAmax]=useState("");
  const[fOpen,sFOpen]=useState(false),[entrySh,sEntrySh]=useState(null),[openSh,sOpenSh]=useState(false);
  const raw=useMemo(()=>wtStmtRows(data),[data]);
  const op=ws.opening&&isFinite(+ws.opening.amount)?ws.opening:null;
  // Everything up to today, reconciled to the live net worth.
  const all=useMemo(()=>{let rows=op?raw.filter(r=>r.date>=op.date):raw;const start=op?+op.amount:0;
    // Manual rows are things the Wealth Tracker can't see (gold, property…), so they sit on top of its net worth.
    const sum=start+rows.reduce((a,r)=>a+(r.sec==="manual"?0:r.amt),0),gap=_r2(W.net-sum);
    if(Math.abs(gap)>=0.5)rows=[...rows,{id:"reval",date:Date.now(),sec:"reval",secLbl:"Revaluation",desc:"Market value & interest not itemised",amt:gap,note:"Brings the closing balance to today's net worth"}];
    return{rows,start}},[raw,op,W.net]);
  const secs=useMemo(()=>{const m=new Map();for(const r of all.rows)if(!m.has(r.sec))m.set(r.sec,r.secLbl);return[...m.entries()]},[all]);
  const secOk=sec==="all"||secs.some(x=>x[0]===sec)?sec:"all";
  const base=secOk==="all"?all.rows:all.rows.filter(r=>r.sec===secOk);
  let bal=secOk==="all"?all.start:0;const withBal=base.map(r=>{bal=_r2(bal+r.amt);return{...r,bal}});
  const[ps,pe]=wsRange(rk,from,to);
  const startBal=secOk==="all"?all.start:0;
  const opening=_r2(startBal+withBal.filter(r=>r.date<ps).reduce((a,r)=>a+r.amt,0));
  const inP=withBal.filter(r=>r.date>=ps&&r.date<pe);
  const closing=_r2(opening+inP.reduce((a,r)=>a+r.amt,0));
  const ql=q.trim().toLowerCase();
  const shown=inP.filter(r=>(dir==="all"||(dir==="cr"?r.amt>0:r.amt<0))&&(!ql||(r.desc+" "+r.note+" "+r.secLbl).toLowerCase().includes(ql))&&(amin===""||Math.abs(r.amt)>=parseFloat(amin))&&(amax===""||Math.abs(r.amt)<=parseFloat(amax))).reverse();
  const cr=_r2(shown.filter(r=>r.amt>0).reduce((a,r)=>a+r.amt,0)),dr=_r2(shown.filter(r=>r.amt<0).reduce((a,r)=>a-r.amt,0));
  const nF=(dir!=="all"?1:0)+((amin!==""||amax!=="")?1:0);
  const put=patch=>persist({wealthStmt:{...ws,...patch}});
  const saveManual=m=>{const list=ws.manual||[];put({manual:entrySh.entry?list.map(x=>x.id===entrySh.entry.id?{...x,...m}:x):[...list,{id:uid(),...m}]});sEntrySh(null)};
  const exportCsv=()=>dlCSV(_safeName("Wealth statement")+".csv",[["Date","Section","Description","Note","Debit","Credit","Balance"],...[...shown].reverse().map(r=>[new Date(r.date).toLocaleDateString("en-CA"),r.secLbl,r.desc,r.note,r.amt<0?-r.amt:"",r.amt>0?r.amt:"",r.bal])]);
  const tile=(k,v,col)=>o("div",{className:"f1 minw0",style:{padding:"10px 10px",background:c.sf2,borderRadius:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:600,color:col||c.tx,marginTop:3},children:v})]});
  const fmtS=v=>(v<0?"−":"")+fm(Math.abs(v),cur);
  const pill=(on,l,fn,k)=>thrChip(on,l,fn,k,c.ac);
  return o(Fragment,{children:[
    o("div",{style:{marginTop:12,padding:16,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16},children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Statement"+(secOk!=="all"?" · "+String((secs.find(x=>x[0]===secOk)||[])[1]||""):"")}),
        t("button",{onClick:exportCsv,"aria-label":"Export statement",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,display:"flex",alignItems:"center",gap:4},children:[t(Dl,{size:13}),"CSV"]})]}),
      o("div",{className:"f",style:{gap:6},children:[tile("Opening",(opening<0?"−":"")+fs(Math.abs(opening),cur)),tile("Credits",fs(cr,cur),c.mt),tile("Debits",fs(dr,cur),c.co),tile("Closing",(closing<0?"−":"")+fs(Math.abs(closing),cur),closing<0?c.co:c.tx)]}),
      o("div",{"data-closing":String(closing),style:{display:"none"}}),
      op&&secOk==="all"&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"Opening balance "+fmtS(op.amount)+" set on "+lnFmtD(op.date)})]}),
    o("div",{className:"f sx",style:{gap:6,overflowX:"auto",margin:"12px 0 8px"},children:WS_RANGES.map(([k,l])=>pill(rk===k,l,()=>{sRk(k);if(k==="custom")sFOpen(true)},"r"+k))}),
    o("div",{className:"f sx",style:{gap:6,overflowX:"auto",marginBottom:8},children:[pill(secOk==="all","All sections",()=>sSec("all"),"s-all"),...secs.map(([k,l])=>pill(secOk===k,l,()=>sSec(k),"s"+k))]}),
    o("div",{className:"f ia",style:{gap:8,marginBottom:10},children:[
      o("div",{className:"f1 f ia",style:{gap:8,minWidth:0,background:c.sfg,border:`1px solid ${q?c.ac+"88":c.brs}`,borderRadius:12,padding:"10px 12px"},children:[t(Srch,{size:15,color:q?c.ac:c.tm}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search description or note…","aria-label":"Search statement",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)'}}),q&&t("button",{onClick:()=>sQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:0},children:t(X,{size:14})})]}),
      o("button",{onClick:()=>sFOpen(true),"aria-label":"Statement filters",className:"act90 trt",style:{position:"relative",width:44,height:44,borderRadius:12,background:nF?c.ac+"22":c.sfg,border:`1px solid ${nF?c.ac:c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:[t(FunnelI,{size:16,color:nF?c.ac:c.tx}),nF>0&&t("span",{style:{position:"absolute",top:-5,right:-5,minWidth:17,height:17,borderRadius:999,background:c.ac,color:c.onAc||"#0a0a0a",fontFamily:'var(--nf)',fontSize:12,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"},children:nF})]})]}),
    o("div",{className:"f",style:{gap:6,marginBottom:10},children:[["all","All"],["cr","Credits"],["dr","Debits"]].map(([k,l])=>pill(dir===k,l,()=>sDir(k),"d"+k))}),
    shown.length===0?t("div",{style:{padding:"26px 16px",textAlign:"center",color:c.tm,fontSize:12.5,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14},children:all.rows.length?"No entries match these filters.":"Nothing recorded yet. Add Zerodha funds, reinvestments or loans — or a manual entry."})
    :t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,overflow:"hidden"},children:shown.map((r,i)=>o("button",{key:r.id,"data-stmt":r.sec,onClick:()=>r.manId&&sEntrySh({entry:(ws.manual||[]).find(x=>x.id===r.manId)}),className:"w100 f act99 trt",style:{gap:10,padding:"11px 13px",background:"transparent",border:"none",borderBottom:i===shown.length-1?"none":`1px solid ${c.brs}`,textAlign:"left",color:"inherit",cursor:r.manId?"pointer":"default"},children:[
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx,fontStyle:r.sec==="reval"?"italic":"normal"},children:r.desc}),
        t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:[lnFmtD(r.date),r.secLbl,r.note].filter(Boolean).join(" · ")})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,fontWeight:600,color:r.amt>0?c.mt:c.co},children:(r.amt>0?"+":"−")+fm(Math.abs(r.amt),cur)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginTop:2},children:"Bal "+fmtS(r.bal)})]})]}))}),
    o("div",{className:"f",style:{gap:8,marginTop:12},children:[lnBtn("＋ Manual entry",()=>sEntrySh({entry:null}),true),lnBtn(op?"Opening balance":"Set opening",()=>sOpenSh(true))]}),
    t("div",{style:{fontSize:12,color:c.tm,marginTop:10,lineHeight:1.5},children:"Credits raise net worth (funds added, money invested, profit booked, loan principal paid); debits lower it (loans taken, drawdowns, losses, withdrawals). EMI interest isn't a debit here — it's paid from your bank — so only the principal part counts."}),
    fOpen&&t(Sht,{onClose:()=>sFOpen(false),children:o(Fragment,{children:[lnSheetTitle("Filter statement",null),
      thrLbl("Period",true),o("div",{className:"f fw",style:{gap:6},children:WS_RANGES.map(([k,l])=>pill(rk===k,l,()=>sRk(k),"fr"+k))}),
      rk==="custom"&&o("div",{className:"f",style:{gap:8,marginTop:8},children:[t("input",{type:"date",value:from,onChange:e=>sFrom(e.target.value),"aria-label":"From date",style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:13.5,colorScheme:c.dk?"dark":"light"}}),t("input",{type:"date",value:to,onChange:e=>sTo(e.target.value),"aria-label":"To date",style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px",color:c.tx,fontSize:13.5,colorScheme:c.dk?"dark":"light"}})]}),
      thrLbl("Show"),o("div",{className:"f fw",style:{gap:6},children:[["all","Credits & debits"],["cr","Credits only"],["dr","Debits only"]].map(([k,l])=>pill(dir===k,l,()=>sDir(k),"fd"+k))}),
      thrLbl("Amount"),o("div",{className:"f",style:{gap:8},children:[t("input",{value:amin,inputMode:"decimal",placeholder:"Min","aria-label":"Min amount",onChange:e=>sAmin(e.target.value.replace(/[^\d.]/g,"")),style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none"}}),t("input",{value:amax,inputMode:"decimal",placeholder:"Max","aria-label":"Max amount",onChange:e=>sAmax(e.target.value.replace(/[^\d.]/g,"")),style:{flex:1,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none"}})]}),
      o("div",{className:"f",style:{gap:10,marginTop:20},children:[lnBtn("Reset",()=>{sDir("all");sAmin("");sAmax("");sRk("all");sFrom("");sTo("")}),lnBtn("Done",()=>sFOpen(false),true)]})]})}),
    entrySh&&t(WsEntrySheet,{data,entry:entrySh.entry,onClose:()=>sEntrySh(null),onSave:saveManual,onDelete:()=>{put({manual:(ws.manual||[]).filter(x=>x.id!==entrySh.entry.id)});sEntrySh(null)}}),
    openSh&&t(WsOpeningSheet,{data,ws,onClose:()=>sOpenSh(false),onSave:v=>{put({opening:v});sOpenSh(false)}})]});
}
function WealthTracker({data,onClose,onView,persist}){
  const[tab,sTab]=useState(()=>{const j=_wtTab;return j||"assets"});
  const[sub,sSub]=useState(()=>{try{const v=localStorage.getItem("etp-wt-sub");return v==="statement"||v==="flow"?v:"statistics"}catch(e){return"statistics"}});
  const setSub=v=>{sSub(v);try{localStorage.setItem("etp-wt-sub",v)}catch(e){}};
  useEffect(()=>{_wtTab=tab},[tab]);
  const[ai,sAi]=useState(false);
  const W=useMemo(()=>wtStats(data),[data]),cur=W.cur;
  const tabBtn=(k,l)=>t("button",{key:k,onClick:()=>sTab(k),className:"act95 tr",style:{flex:1,padding:"9px 0",borderRadius:10,fontSize:13,fontWeight:600,border:"none",background:tab===k?c.sf3:"transparent",color:tab===k?c.tx:c.td},children:l});
  const card=(ch,extra)=>t("div",{style:{padding:16,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,marginTop:12,...extra},children:ch});
  const lbl=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:x});
  const kv=(k,v,col,hint)=>o("div",{style:{padding:"7px 0",borderTop:`1px solid ${c.brs}`},children:[o("div",{className:"f ia jb",style:{fontSize:13},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{fontFamily:'var(--nf)',color:col||c.tx},children:v})]}),hint&&t("div",{style:{fontSize:12,color:c.tm,marginTop:2,lineHeight:1.4},children:hint})]});
  const pc=x=>x==null?"—":x.toFixed(1)+"%";
  const verdictCol=(v,good,bad)=>v==null?c.tx:v<=good?c.mt:v>=bad?c.co:c.gd;
  const stats=()=>{const beat=W.wRate>0?[W.zRet,W.rRet].filter(x=>x!=null):[];
    return o(Fragment,{children:[
      t("button",{onClick:()=>sAi(true),className:"w100 act98 tr",style:{marginTop:12,padding:"14px 16px",background:`linear-gradient(135deg,${c.ac}26 0%,${c.sfg} 70%)`,border:`1px solid ${c.ac}55`,borderRadius:16,textAlign:"left",color:"inherit"},children:o("div",{className:"f ia jb",children:[o("div",{children:[t("div",{style:{fontSize:15,fontWeight:700,color:c.tx},children:"✨ How am I doing?"}),t("div",{style:{fontSize:12,color:c.td,marginTop:3,lineHeight:1.4},children:"AI check-up of your assets, loans and cash flow: a score, what's going well, risks and what to do next."})]}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]})}),
      card([lbl("Net worth (these sections)"),t("div",{style:{fontFamily:c.hf,fontSize:28,fontWeight:700,color:zjCol(W.net)},children:zjSign(W.net,cur)}),
        t("div",{style:{fontSize:12,color:c.tm,margin:"2px 0 10px"},children:"Assets (Zerodha + reinvestments) minus all loans you owe, LAS included"}),
        t("div",{className:"f",style:{height:10,borderRadius:999,overflow:"hidden",background:c.sf2,marginBottom:8},children:[W.assets>0&&t("div",{key:"a",style:{width:W.assets/(W.assets+W.liab||1)*100+"%",background:c.mt}}),W.liab>0&&t("div",{key:"l",style:{width:W.liab/(W.assets+W.liab||1)*100+"%",background:c.co}})]}),
        o("div",{className:"f",style:{gap:10},children:[giStat("Assets",giM(W.assets,cur),c.mt),giStat("Liabilities",giM(W.liab,cur),W.liab?c.co:null),giStat("Debt / assets",pc(W.debtRatio),verdictCol(W.debtRatio,50,100))]})]),
      card([lbl("Loans"),
        kv("Monthly EMIs & interest",giM(W.emiMo,cur)),
        kv("EMIs as % of income",pc(W.emiInc),verdictCol(W.emiInc,30,45),W.incMo>0?"Income averages "+giM(W.incMo,cur)+"/month over the last 3 months. Under 30% is comfortable; over 45% is stretched.":"Log your income to see this."),
        kv("Average interest rate",W.wRate?W.wRate.toFixed(2)+"%":"—",null,"Weighted by what you still owe on each loan."),
        kv("Interest cost per year",giM(W.yrCost,cur),W.yrCost?c.gd:null,"About "+giM(_r2(W.yrCost/12),cur)+" a month at today's balances."),
        kv("Interest still to pay",giM(W.intLeft,cur),null,"On EMI loans if paid as scheduled."),
        kv("Paid so far",giM(W.paid,cur)),
        kv("Debt-free by",W.debtFree?lnFmtD(W.debtFree):"—",null,W.debtFree?"Last scheduled EMI across your loans.":null),
        W.overdue>0&&kv("Overdue EMIs",String(W.overdue),c.co),
        W.toReceive>0&&kv("Owed to you (lent)",giM(W.toReceive,cur),c.mt)]),
      card([lbl("Assets vs what the loans cost"),
        kv("Zerodha return on capital",pc(W.zRet),W.zRet==null?null:W.zRet>=W.wRate?c.mt:c.co,W.zs&&W.zs.capital<=0?"Add money you put in under Zerodha → Funds to see this.":null),
        kv("Reinvestments return",pc(W.rRet),W.rRet==null?null:W.rRet>=W.wRate?c.mt:c.co),
        kv("Loans cost",W.wRate?W.wRate.toFixed(2)+"% a year":"—"),
        beat.length>0&&t("div",{style:{fontSize:12,lineHeight:1.5,marginTop:8,color:beat.every(x=>x>=W.wRate)?c.mt:c.gd},children:beat.every(x=>x>=W.wRate)?"✓ Your investments are earning more than your loans cost.":"Some of your investments earn less than the loans cost. Returns here are total, not yearly, so compare over time."})]),
      W.loans.length>0&&card([lbl("Each loan"),...W.loans.map(x=>o("div",{key:x.id,style:{padding:"9px 0",borderTop:`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:13.5,fontWeight:600,color:c.tx},children:x.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.co},children:giM(x.out,cur)})]}),
        t("div",{style:{fontSize:12,color:c.td,marginTop:3},children:[x.rate?x.rate+"%":"",x.emi?"EMI "+giM(x.emi,cur):"",x.monthsLeft?x.monthsLeft+" EMIs left":"",x.ltv!=null?"LTV "+x.ltv.toFixed(1)+"% of "+x.maxLtv+"%":""].filter(Boolean).join(" · ")}),
        x.kind!=="las"&&t("div",{style:{height:4,borderRadius:999,background:c.sf2,marginTop:6,overflow:"hidden"},children:t("div",{style:{width:Math.min(100,x.progress)+"%",height:"100%",background:c.mt}})}),
        x.assetVal>0&&t("div",{style:{fontSize:12,color:x.assetGain>=x.yrCost?c.mt:c.td,marginTop:5},children:"Invested from it: "+giM(x.assetInv,cur)+" → "+giM(x.assetVal,cur)+" ("+zjSign(x.assetGain,cur)+") · loan costs "+giM(x.yrCost,cur)+"/yr"})]}))]),
      card([lbl("How to read this"),t("div",{style:{fontSize:12,color:c.td,lineHeight:1.6},children:["Debt / assets under 50% means your investments comfortably cover your loans.","EMIs under 30% of income leave room for savings and emergencies.","Borrowing to invest only pays when investments earn more than the loan's rate after tax. Watch “Assets vs what the loans cost”.","Keep LAS LTV well below the limit; a market fall can trigger a margin call."].map((x,i)=>t("div",{key:i,style:{marginBottom:4},children:"• "+x}))})])
    ]})};
  return o("div",{style:{padding:`8px ${GUT}px 120px`},children:[
    o("div",{className:"f ia jb",style:{marginBottom:6},children:[t(BB,{onClick:onClose}),t("div",{style:{fontFamily:c.hf,fontSize:24},children:t("em",{children:"Wealth Tracker"})}),t("div",{style:{width:38}})]}),
    o("div",{"data-hero":"wealth",className:"f"+(c.aurora?" au-hero":""),style:{gap:10,padding:16,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,marginTop:10},children:[giStat("Assets",giM(Math.round(W.assets),cur),c.mt),giStat("Liabilities",giM(Math.round(W.liab),cur),W.liab?c.co:null),giStat("Net",zjSign(Math.round(W.net),cur),zjCol(W.net))]}),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,marginTop:12},children:[tabBtn("assets","Assets"),tabBtn("liab","Liabilities"),tabBtn("stats","Stats")]}),
    tab==="assets"&&o(Fragment,{children:[t(ZerodhaCard,{data,onView}),t(ReinvestCard,{data,onView}),
      W.dups>0&&t("div",{style:{fontSize:12,color:c.tm,margin:"10px 4px 0",lineHeight:1.45},children:`${W.dups} reinvestment${W.dups===1?" is":"s are"} also in Zerodha Portfolio, so ${W.dups===1?"it is":"they are"} counted once (in Zerodha). See Reinvestments to change that.`})]}),
    tab==="liab"&&o(Fragment,{children:[t(LoanTrackerCard,{data,onView}),t(LasCard,{data,onView})]}),
    tab==="stats"&&o("div",{role:"tablist",className:"f",style:{gap:4,padding:3,background:c.sf2,borderRadius:11,marginTop:12},children:[["statistics","Statistics"],["flow","Where it went"],["statement","Statement"]].map(([k,l])=>t("button",{key:k,role:"tab","aria-selected":sub===k,onClick:()=>setSub(k),className:"f1 act95 tr",style:{padding:"8px 0",borderRadius:9,border:"none",background:sub===k?c.sfg:"transparent",color:sub===k?c.tx:c.td,fontSize:13,fontWeight:600,whiteSpace:"nowrap"},children:l}))}),
    tab==="stats"&&sub==="statistics"&&stats(),
    tab==="stats"&&sub==="flow"&&t(FlowDash,{data,persist,onView,embedded:true}),
    tab==="stats"&&sub==="statement"&&(persist?t(WealthStatement,{data,persist,W}):null),
    ai&&t(WtAiSheet,{data,W,onClose:()=>sAi(false)})
  ]});
}
// AI wealth check-up: a score, what's going well, risks, next steps — then follow-up questions.
function WtAiSheet({data,W,onClose}){
  const cur=W.cur;
  const[rep,sRep]=useState(()=>{try{return JSON.parse(localStorage.getItem("etp-wealth-ai")||"null")}catch(e){return null}});
  const[busy,sBusy]=useState(false),[err,sErr]=useState(""),[q,sQ]=useState(""),[chat,sChat]=useState([]);
  const ctx=()=>({today:lnYMD(Date.now()),currency:cur,netWorth:W.net,assets:{total:W.assets,zerodha:W.zVal,reinvestments:W.rVal},liabilities:W.liab,debtToAssetsPct:W.debtRatio==null?null:+W.debtRatio.toFixed(1),
    monthly:{income:W.incMo,spending:W.spendMo,emisAndInterest:W.emiMo,emiToIncomePct:W.emiInc==null?null:+W.emiInc.toFixed(1)},avgLoanRatePct:+W.wRate.toFixed(2),interestCostPerYear:W.yrCost,interestStillToPay:W.intLeft,debtFreeBy:W.debtFree?lnYMD(W.debtFree):null,overdueEmis:W.overdue,
    loans:W.loans.map(x=>({name:x.name,outstanding:x.out,ratePct:x.rate,emi:x.emi,emisLeft:x.monthsLeft,progressPct:+x.progress.toFixed(0),investedFromIt:x.assetInv,worthNow:x.assetVal,ltvPct:x.ltv==null?undefined:+x.ltv.toFixed(1),maxLtvPct:x.maxLtv})),
    zerodha:W.zs?{capital:W.zs.capital,investedNow:_r2(W.zs.cost+W.zs.mfInv),valueNow:_r2(W.zs.value+W.zs.mfVal),bookedNet:W.zs.netRealized,unrealised:W.zs.unreal,freeCash:W.zs.cash,returnOnCapitalPct:W.zRet==null?null:+W.zRet.toFixed(1),closed:zjStats(W.zs.closed)}:null,
    reinvestments:{invested:W.pf.P||0,value:W.rVal,returnPct:W.rRet==null?null:+W.rRet.toFixed(1),vsLoanCost:W.pf.net||0},
    loanMoney:{borrowed:W.flow.base,working:W.flow.g&&W.flow.g.earn,toInterest:W.flow.intAmt,unused:W.flow.idle}});
  const run=async()=>{if(!gAK()){sErr("Add an AI API key in Settings first.");return}sBusy(true);sErr("");
    try{const r=await cAPI({max_tokens:3000,system:"You are a careful personal-finance coach for an Indian retail investor who has borrowed money and invests some of it (stocks, mutual funds, reinvestments). Judge only from the numbers given; say when data is missing. Be specific, use ₹ amounts and percentages from the data, and keep each point to one or two short sentences. This is guidance, not regulated investment advice.",
      messages:[{role:"user",content:"DATA:\n"+JSON.stringify(ctx())+'\n\nReply with ONLY a JSON object: {"score":0-100,"verdict":"one sentence","good":["what is going well"],"risks":["biggest risks, most serious first"],"actions":[{"title":"short action","why":"reason with numbers","impact":"high|medium|low"}],"howToAnalyze":["how to read and track these numbers each month"],"missing":["data that would sharpen this"]}'}]});
      const txt=(r.content||[]).map(x=>x.text||"").join("");const m=txt.match(/\{[\s\S]*\}/);const j=m?JSON.parse(m[0]):null;if(!j)throw new Error("The AI didn't return a usable report.");
      j.at=Date.now();sRep(j);sChat([]);try{localStorage.setItem("etp-wealth-ai",JSON.stringify(j))}catch(e){}}catch(e){sErr(describeErr?describeErr(e):String(e&&e.message||e))}sBusy(false)};
  const ask=async()=>{const qq=q.trim();if(!qq||busy)return;if(!gAK()){sErr("Add an AI API key in Settings first.");return}sQ("");const hist=[...chat,{role:"user",content:qq}];sChat(hist);sBusy(true);sErr("");
    try{const r=await cAPI({max_tokens:1200,system:"You are a careful personal-finance coach for an Indian retail investor. Answer briefly (under 120 words) from the data given; use ₹ figures; say when data is missing. Guidance, not regulated advice.",messages:[{role:"user",content:"DATA:\n"+JSON.stringify(ctx())+(rep?"\n\nEARLIER CHECK-UP:\n"+JSON.stringify({score:rep.score,verdict:rep.verdict,risks:rep.risks,actions:rep.actions}):"")},{role:"assistant",content:"Understood. Ask me anything about these numbers."},...hist]});
      const txt=(r.content||[]).map(x=>x.text||"").join("").trim();sChat([...hist,{role:"assistant",content:txt||"(no answer)"}])}catch(e){sErr(describeErr?describeErr(e):String(e&&e.message||e))}sBusy(false)};
  const list=(title,arr,col)=>arr&&arr.length?o("div",{style:{marginTop:12},children:[lnLbl(title),...arr.map((x,i)=>t("div",{key:i,style:{fontSize:13,color:col||c.tx,lineHeight:1.5,marginBottom:5},children:"• "+x}))]}):null;
  const sc=rep&&+rep.score,scCol=sc>=70?c.mt:sc>=45?c.gd:c.co;
  return t(Sht,{onClose,children:o(Fragment,{children:[lnSheetTitle("✨ How am I doing?","Reads your Wealth Tracker numbers, income and spending. Sent to your AI provider."),
    !rep&&!busy&&lnBtn("Run my check-up",run,true,{flex:"none",width:"100%"}),
    busy&&!chat.length&&t("div",{style:{fontSize:13,color:c.td,padding:"10px 0"},children:"⏳ Looking at your numbers…"}),
    err&&t("div",{style:{marginTop:10,fontSize:12.5,color:c.co},children:err}),
    rep&&o(Fragment,{children:[
      o("div",{className:"f ia",style:{gap:14,padding:14,background:c.sf2,borderRadius:14},children:[o("div",{style:{width:64,height:64,borderRadius:32,border:`4px solid ${scCol}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t("span",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:scCol},children:isFinite(sc)?Math.round(sc):"—"})}),
        o("div",{className:"minw0",children:[t("div",{style:{fontSize:14,fontWeight:600,color:c.tx,lineHeight:1.4},children:rep.verdict||""}),t("div",{style:{fontSize:12,color:c.tm,marginTop:4},children:"Checked "+lnFmtD(rep.at||Date.now())})]})]}),
      list("What's going well",rep.good,c.mt),list("Risks",rep.risks,c.co),
      rep.actions&&rep.actions.length>0&&o("div",{style:{marginTop:12},children:[lnLbl("What to do next"),...rep.actions.map((a2,i)=>o("div",{key:i,style:{padding:"9px 11px",background:c.sf2,borderRadius:11,marginBottom:6},children:[o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:a2.title}),t("span",{style:{fontSize:12,padding:"2px 7px",borderRadius:999,background:(a2.impact==="high"?c.co:a2.impact==="medium"?c.gd:c.tm)+"26",color:a2.impact==="high"?c.co:a2.impact==="medium"?c.gd:c.td,flexShrink:0},children:a2.impact||""})]}),t("div",{style:{fontSize:12,color:c.td,marginTop:3,lineHeight:1.45},children:a2.why})]}))]}),
      list("How to track this",rep.howToAnalyze,c.td),list("Would help to add",rep.missing,c.tm),
      o("div",{style:{marginTop:14},children:[lnLbl("Ask a follow-up"),...chat.map((m2,i)=>t("div",{key:i,style:{margin:"6px 0",padding:"9px 11px",borderRadius:12,fontSize:13,lineHeight:1.5,whiteSpace:"pre-wrap",background:m2.role==="user"?c.ac+"1f":c.sf2,color:c.tx,marginLeft:m2.role==="user"?40:0,marginRight:m2.role==="user"?0:40},children:m2.content})),
        busy&&chat.length>0&&t("div",{style:{fontSize:12,color:c.tm},children:"⏳ Thinking…"}),
        t("div",{className:"f fw",style:{gap:6,margin:"8px 0"},children:["Should I prepay a loan or keep investing?","Which loan should I close first?","Is my LAS safe if markets fall 20%?","How much can I safely invest each month?"].map(h=>riChip(false,h,()=>sQ(h),h))}),
        o("div",{className:"f ia",style:{gap:8},children:[t("input",{value:q,onChange:e=>sQ(e.target.value),onKeyDown:e=>{if(e.key==="Enter")ask()},placeholder:"Ask about your money…",style:{...lnInp(),flex:1}}),lnBtn("Ask",ask,true,{flex:"0 0 70px"})]})]}),
      o("div",{className:"f",style:{marginTop:14},children:lnBtn(busy?"…":"↻ Run a fresh check-up",()=>!busy&&run())})]})
  ]})});
}
// --- Zerodha Portfolio screens ---
const zjMoney=(n,cu)=>giM(n,cu);
const zjSign=(n,cu)=>(n>0?"+":n<0?"−":"")+giM(Math.abs(n),cu);
const zjCol=n=>n>0?c.mt:n<0?c.co:c.td;
