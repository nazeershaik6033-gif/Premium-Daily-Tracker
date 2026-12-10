// === MY INVESTMENTS (UI) ===
function Investments({data,onClose,onAdd,onEdit,onDelete,onUpdate,onAddExpense,onView}){
  const{investments=[],currency}=data;
  const[delId,sDelId]=useState(null);
  const[logTarget,sLogTarget]=useState(null);
  const[logAmt,sLogAmt]=useState("");
  const[logTx,sLogTx]=useState(false);const[logAcc,sLogAcc]=useState(()=>((data.accounts||[]).find(a=>a.type!=="cash")||(data.accounts||[])[0]||{}).id||null);
  const totInv=investments.reduce((s,i)=>s+(Number(i.invested)||0),0);
  const totCur=investments.reduce((s,i)=>s+invCurrent(i),0);
  const totGain=totCur-totInv,totPct=totInv>0?(totGain/totInv)*100:0;
  const alloc=useMemo(()=>{const m={};for(const i of investments){const k=i.type||"other";m[k]=(m[k]||0)+invCurrent(i)}return INV_TYPES.filter(tp=>m[tp.id]>0).map(tp=>({id:tp.id,label:tp.label,emoji:tp.emoji,color:tp.color,value:Math.round(m[tp.id])}))},[investments]);
  const groups=useMemo(()=>INV_TYPES.map(tp=>({tp,items:investments.filter(i=>(i.type||"other")===tp.id)})).filter(g=>g.items.length),[investments]);
  const doLog=()=>{const amt=parseFloat(logAmt)||0;if(amt<=0||!logTarget)return;const inv=logTarget,overridden=inv.current!=null&&inv.current!=="";const patch={invested:(Number(inv.invested)||0)+amt};if(overridden)patch.current=(Number(inv.current)||0)+amt;onUpdate({...inv,...patch});if(logTx&&onAddExpense&&logAcc){const tp=invType(inv.type);/* money moved into an investment is a transfer out of the account, never spending */onAddExpense({type:"transfer-out",amount:amt,currency,accountId:logAcc,category:"other",merchant:inv.name+" ("+tp.label+") · invest",note:"Investment contribution",date:Date.now(),source:"investment",invId:inv.id})}sLogTarget(null);sLogAmt("");sLogTx(false)};
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:"My Investments"}),onBack:onClose,right:t("button",{onClick:onAdd,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),
    investments.length===0
      ?t(ES,{title:t("em",{children:"no investments yet"}),subtitle:"Track NPS, mutual funds, FDs and more — invested vs current value, returns & maturity",cta:"+ Add first holding",onCta:onAdd})
      :o(Fragment,{children:[
        o("div",{style:{background:c.sf,borderRadius:20,border:`1px solid ${c.brs}`,padding:"18px",marginBottom:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,textAlign:"center"},children:"TOTAL CURRENT VALUE"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:44,fontWeight:300,letterSpacing:-1.5,color:totCur<0?c.co:c.gd,textAlign:"center",lineHeight:1.1,marginTop:6},children:fm(totCur,currency)}),
          o("div",{className:"f ia jc fw",style:{gap:12,marginTop:12,fontFamily:'var(--nf)',fontSize:11},children:[
            o("span",{style:{color:c.td},children:["Invested ",fs(totInv,currency)]}),
            t("span",{style:{color:c.tm},children:"·"}),
            o("span",{style:{color:totGain>=0?c.mt:c.co,display:"inline-flex",alignItems:"center",gap:3},children:[totGain>=0?t(TrendingUp,{size:12}):t(TrendingDown,{size:12}),(totGain>=0?"+":"")+fs(totGain,currency)," (",(totPct>=0?"+":"")+totPct.toFixed(1),"%)"]}),
          ]}),
        ]}),
        alloc.length>0&&o("div",{style:{background:c.sf,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"ASSET ALLOCATION"}),
          o("div",{className:"f ia",style:{gap:16},children:[
            t("div",{style:{width:120,flexShrink:0},children:t(SvgDonut,{data:alloc,size:120,innerR:34,outerR:54})}),
            o("div",{className:"f1 minw0",children:alloc.map(a=>{const pct=totCur>0?(a.value/totCur)*100:0;return o("div",{key:a.id,className:"f ia jb",style:{marginBottom:6,fontSize:12},children:[o("span",{className:"f ia",style:{gap:6},children:[t("span",{style:{width:9,height:9,borderRadius:3,background:a.color,display:"inline-block",flexShrink:0}}),t("span",{children:a.emoji+" "+a.label})]}),o("span",{style:{fontFamily:'var(--nf)',color:c.td,flexShrink:0},children:[fs(a.value,currency)," · ",pct.toFixed(0),"%"]})]})})}),
          ]}),
        ]}),
        groups.map(g=>o("div",{key:g.tp.id,style:{marginBottom:18},children:[
          o("div",{className:"f ib jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:(g.tp.emoji+" "+g.tp.label).toUpperCase()}),t(Pl,{col:g.tp.color,children:`${g.items.length}`})]}),
          t("div",{style:{display:"flex",flexDirection:"column",gap:12},children:g.items.map(inv=>t(InvCard,{key:inv.id,inv,currency,loan:inv.loanId?(data.loanTracker||[]).find(l=>l.id===inv.loanId):null,onEdit:()=>onEdit(inv),onDelete:()=>sDelId(inv.id),onLog:()=>{sLogTarget(inv);sLogAmt("");sLogTx(false)}}))}),
        ]})),
      ]}),
    delId&&t(CSht,{onClose:()=>sDelId(null),title:"Delete holding?",subtitle:"This investment will be removed from your portfolio.",onConfirm:()=>{onDelete(delId);sDelId(null)},confirmLabel:"Delete"}),
    logTarget&&t(Sht,{onClose:()=>sLogTarget(null),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:'var(--tf)',fontSize:22,fontStyle:"italic",marginBottom:4},children:"Log contribution"}),
      t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`${logTarget.emoji||invType(logTarget.type).emoji} ${logTarget.name}`}),
      o("div",{style:{marginBottom:16,textAlign:"center"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"AMOUNT"}),o("div",{className:"f ib jc",style:{gap:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:currency}),t("input",{type:"text",inputMode:"decimal",value:logAmt,onChange:e=>sLogAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",autoFocus:true,style:{fontFamily:'var(--nf)',fontSize:40,fontWeight:300,background:"transparent",border:"none",outline:"none",color:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}})]})]}),
      t("div",{style:{marginBottom:14},children:t(TR,{label:"Take it from an account",subtitle:"Recorded as a transfer out of the account — not spending",active:logTx,onToggle:()=>sLogTx(!logTx)})}),
      logTx&&t("div",{style:{marginBottom:14},children:t("select",{value:logAcc||"","aria-label":"From account",onChange:e=>sLogAcc(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"},children:(data.accounts||[]).map(a=>t("option",{key:a.id,value:a.id,children:(a.emoji||"🏦")+" "+a.name}))})}),
      t("button",{disabled:!(parseFloat(logAmt)>0),onClick:doLog,className:"w100 act98 tr",style:{padding:"14px 0",background:parseFloat(logAmt)>0?c.ac:c.sf2,color:parseFloat(logAmt)>0?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(logAmt)>0?`Add ${fm(parseFloat(logAmt),currency)}`:"Enter an amount"}),
    ]})}),
  ]});
}
function InvCard({inv,currency,loan,onEdit,onDelete,onLog}){
  const cur=invCurrent(inv),iv=Number(inv.invested)||0,gain=cur-iv,pct=invGainPct(inv),r=xirr(inv),dl=fdDaysLeft(inv),ac=gain>=0?c.mt:c.co,tp=invType(inv.type);
  return o("div",{style:{background:c.sf,borderRadius:18,border:`1px solid ${c.brs}`,padding:16},children:[
    o("div",{className:"f ist jb",style:{marginBottom:12},children:[
      o("div",{className:"f ia",style:{gap:10},children:[t("div",{style:{width:42,height:42,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22},children:inv.emoji||tp.emoji}),o("div",{children:[t("div",{style:{fontSize:15,fontWeight:600},children:inv.name}),o("div",{className:"f ia",style:{gap:6,marginTop:2},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:.3},children:tp.label.toUpperCase()}),inv.rate?t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td},children:"· "+inv.rate+"%"}):null]})]})]}),
      o("div",{className:"f",style:{gap:2},children:[t("button",{onClick:onLog,className:"act90 trt",style:{padding:"6px",background:"transparent",border:"none",color:c.ac,display:"flex"},title:"Log contribution",children:t(Plus,{size:16})}),t("button",{onClick:onEdit,className:"act90 trt",style:{padding:"6px",background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(Pencil,{size:14})}),t("button",{onClick:onDelete,className:"act90 trt",style:{padding:"6px",background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:15})})]}),
    ]}),
    o("div",{className:"f ib jb",children:[
      o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:c.tx,letterSpacing:-0.5},children:fm(cur,currency)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,marginTop:2},children:"invested "+fm(iv,currency)})]}),
      o("div",{style:{textAlign:"right"},children:[o("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:ac},children:[(pct>=0?"+":"")+pct.toFixed(1),"%"]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:ac,marginTop:2},children:(gain>=0?"+":"")+fm(gain,currency)})]}),
    ]}),
    (r!=null||dl!=null||loan||inv.exitValue!=null)&&o("div",{className:"f ia fw",style:{gap:8,marginTop:12,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
      inv.exitValue!=null&&inv.exitValue!==""&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td,background:c.sf2,borderRadius:999,padding:"4px 10px"},children:"Exited"+(inv.exitDate?" · "+new Date(inv.exitDate).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"}):"")}),
      loan&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.ac,background:c.ac+"18",borderRadius:999,padding:"4px 10px"},children:"🏦 Funded by "+(loan.lender||"loan")}),
      (inv.payouts||[]).length>0&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.mt,background:c.mt+"15",borderRadius:999,padding:"4px 10px"},children:"+"+fm((inv.payouts||[]).reduce((a,p)=>a+(Number(p.amount)||0),0),currency)+" paid out"}),
      r!=null&&o("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td,background:c.sf2,borderRadius:999,padding:"4px 10px"},children:["XIRR ",(r>=0?"+":"")+r.toFixed(1),"%"]}),
      dl!=null&&t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:dl<=30?c.co:c.td,background:(dl<=30?c.co:c.gd)+"15",borderRadius:999,padding:"4px 10px"},children:dl<0?"Matured":dl===0?"Matures today":"Matures in "+dl+"d"}),
    ]}),
  ]});
}
function NewInvestment({data,editing,onSave,onCancel}){
  const iE=!!editing;
  const[tp,sTp]=useState(iE?(editing.type||"mf"):"mf");
  const[nm,sNm]=useState(iE?editing.name:"");
  const[em,sEm]=useState(iE?(editing.emoji||""):"");
  const[invd,sInvd]=useState(iE?String(editing.invested??""):"");
  const[curv,sCurv]=useState(iE&&editing.current!=null?String(editing.current):"");
  const[sd,sSd]=useState(iE&&editing.startDate?new Date(editing.startDate).toISOString().slice(0,10):"");
  const[md,sMd]=useState(iE&&editing.maturityDate?new Date(editing.maturityDate).toISOString().slice(0,10):"");
  const[rate,sRate]=useState(iE&&editing.rate!=null?String(editing.rate):"");
  const[sipOn,sSipOn]=useState(iE?!!(editing.sip&&editing.sip.enabled):false);
  const[sipAmt,sSipAmt]=useState(iE&&editing.sip?String(editing.sip.amount||""):"");
  const[sipDay,sSipDay]=useState(iE&&editing.sip?String(editing.sip.day||1):"1");
  const[note,sNote]=useState(iE&&editing.note||"");
  const rateRef=useRef(null);
  const rv=sgnVal(rate),rateBad=rv!=null&&rv<SGN_MIN; // a return can be negative (a loss); a lone "-" means not set
  const isFd=tp==="fd",va=nm.trim()&&parseFloat(invd)>0&&!rateBad;
  const save=()=>{const sip=sipOn&&parseFloat(sipAmt)>0?{enabled:true,amount:parseFloat(sipAmt),day:Math.min(28,Math.max(1,parseInt(sipDay)||1)),lastPosted:(iE&&editing.sip&&editing.sip.lastPosted)?editing.sip.lastPosted:Date.now()}:null;onSave({type:tp,name:nm.trim(),emoji:em||invType(tp).emoji,invested:parseFloat(invd)||0,current:curv!==""?parseFloat(curv)||0:null,startDate:sd?new Date(sd).getTime():null,maturityDate:md?new Date(md).getTime():null,rate:rv,sip,note:note.trim()||null})};
  return o("div",{style:{padding:"8px 0 32px"},className:"st",children:[
    t(SH,{title:t("em",{children:iE?"Edit investment":"New investment"}),onBack:onCancel}),
    o("div",{style:{padding:"0 24px"},children:[
      t("div",{style:{marginBottom:16},children:t("div",{className:"f fw",style:{gap:6},children:INV_TYPES.map(x=>o("button",{key:x.id,onClick:()=>sTp(x.id),className:"act95 tr f ia",style:{gap:6,padding:"8px 12px",background:tp===x.id?c.sf3:c.sf,border:`1px solid ${tp===x.id?x.color:c.brs}`,borderRadius:999,fontSize:12,color:tp===x.id?c.tx:c.td},children:[t("span",{children:x.emoji}),t("span",{children:x.label})]}))})}),
      o("div",{className:"f",style:{gap:12,marginBottom:16},children:[
        o("div",{style:{flexShrink:0},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"ICON"}),t("input",{value:em,onChange:e=>sEm(e.target.value.slice(0,2)),placeholder:invType(tp).emoji,style:{width:56,height:56,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:14,padding:0,color:c.tx,fontSize:26,outline:"none",fontFamily:'var(--tf)',textAlign:"center"}})]}),
        o("div",{style:{flex:1},children:[t(FI,{label:"Name",value:nm,onChange:sNm,placeholder:isFd?"e.g., HDFC FD":tp==="nps"?"e.g., NPS Tier 1":"e.g., Nifty 50 Index Fund"})]}),
      ]}),
      o("div",{className:"g g2",style:{gap:12,marginBottom:14},children:[
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"INVESTED"}),o("div",{className:"f ia",style:{gap:6,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:invd,onChange:e=>sInvd(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:isFd?"CURRENT (AUTO IF BLANK)":"CURRENT VALUE"}),o("div",{className:"f ia",style:{gap:6,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:curv,onChange:e=>sCurv(e.target.value.replace(/[^\d.]/g,"")),placeholder:invd||"0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
      ]}),
      o("div",{className:"g g2",style:{gap:12,marginBottom:14},children:[
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"START DATE"}),t("input",{type:"date",value:sd,onChange:e=>sSd(e.target.value),style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark"}})]}),
        o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:isFd?"MATURITY DATE":"MATURITY (OPTIONAL)"}),t("input",{type:"date",value:md,onChange:e=>sMd(e.target.value),style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark"}})]}),
      ]}),
      o("div",{style:{marginBottom:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:isFd?"INTEREST RATE %":"EXPECTED RETURN % (OPTIONAL)"}),o("div",{className:"f",style:{gap:8,alignItems:"stretch"},children:[
        o("div",{className:"f ia",style:{flex:1,minWidth:0,gap:6,background:c.sf,border:`1px solid ${rateBad?c.ro:c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("input",{ref:rateRef,type:"text",inputMode:"decimal",value:rate,onChange:e=>sRate(sgnTxt(e.target.value)),placeholder:"0.0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)',fontWeight:500}}),t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:"%"})]}),
        t(SgnBtn,{value:rate,onChange:sRate,inputRef:rateRef})]}),rateBad&&t("div",{style:{fontSize:11.5,color:c.ro,marginTop:6},children:"A yearly return can't be below −100%."})]}),
      o("div",{style:{marginBottom:14},children:[
        t(TR,{icon:t(Rpt,{size:16}),label:"Recurring SIP",subtitle:"Auto-log a monthly contribution",active:sipOn,onToggle:()=>sSipOn(!sipOn)}),
        sipOn&&o("div",{className:"g g2",style:{gap:12,marginTop:12},children:[
          o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"MONTHLY AMOUNT"}),o("div",{className:"f ia",style:{gap:6,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:data.currency}),t("input",{type:"text",inputMode:"decimal",value:sipAmt,onChange:e=>sSipAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
          o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"DAY OF MONTH"}),t("input",{type:"number",min:"1",max:"28",value:sipDay,onChange:e=>sSipDay(e.target.value),style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--nf)',textAlign:"center"}})]}),
        ]}),
      ]}),
      o("div",{style:{marginBottom:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"NOTE (OPTIONAL)"}),t("textarea",{value:note,onChange:e=>sNote(e.target.value),placeholder:"Any details…",rows:2,style:{width:"100%",boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",color:c.tx,fontSize:14,outline:"none",resize:"vertical",fontFamily:'var(--tf)'}})]}),
      t("button",{disabled:!va,onClick:save,className:"w100 act98 tr",style:{marginTop:10,padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(iE?"Save changes":"Add investment"):(rateBad?"Fix the return %":"Enter name & amount")}),
    ]}),
  ]});
}
