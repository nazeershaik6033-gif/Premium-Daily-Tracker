// === SPENDING BREAKDOWN (Needs vs Wants · 50/30/20) — standalone, no app-wide effect ===
function Breakdown({data,persist,onClose,onTx}){const{expenses,currency,monthStartDay=1,financeProfile}=data;
  const st=ps(new Date(),monthStartDay),en=mse(new Date().getFullYear(),new Date().getMonth(),monthStartDay);
  const mE=useMemo(()=>expenses.filter(e=>e.type==="expense"&&e.date>=st&&e.date<en),[expenses,st,en]);
  const incTx=useMemo(()=>expenses.filter(e=>e.type==="income"&&e.date>=st&&e.date<en).reduce((s,e)=>_ad(s,e.amount),0),[expenses,st,en]);
  const income=incTx>0?incTx:((financeProfile&&financeProfile.monthlyIncome)||0);
  const needsItems=useMemo(()=>mE.filter(e=>nwOf(e)==="need").sort((a,b)=>b.date-a.date),[mE]);
  const wantsItems=useMemo(()=>mE.filter(e=>nwOf(e)==="want").sort((a,b)=>b.date-a.date),[mE]);
  const savingsItems=useMemo(()=>expenses.filter(e=>e.type==="income"&&e.category==="savings_deposit"&&e.date>=st&&e.date<en).sort((a,b)=>b.date-a.date),[expenses,st,en]);
  const needs=needsItems.reduce((s,e)=>s+netAmt(e),0);
  const wants=wantsItems.reduce((s,e)=>s+netAmt(e),0);
  const savings=savingsItems.reduce((s,e)=>_ad(s,e.amount),0),spent=needs+wants,pctOf=v=>income>0?Math.round(v/income*100):0;
  const monLbl=new Date(st).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const[sub,sSub]=useState(null);
  const toggleNW=e=>{const next=nwOf(e)==="need"?"want":"need";persist({expenses:data.expenses.map(x=>x.id===e.id?{...x,needWant:next}:x)});};
  if(sub){
    const isSav=sub==="savings";
    const subItems=sub==="needs"?needsItems:sub==="wants"?wantsItems:savingsItems;
    const subCol=sub==="needs"?NW_META.need.color:sub==="wants"?NW_META.want.color:c.gd;
    const subAmt=sub==="needs"?needs:sub==="wants"?wants:savings;
    const subLbl=sub==="needs"?"Needs":sub==="wants"?"Wants":"Income · Savings";
    return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
      t(SH,{title:t("em",{children:subLbl}),onBack:()=>sSub(null)}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:monLbl.toUpperCase()}),
      o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:"12px 16px",marginBottom:16,display:"flex",alignItems:"center",justifyContent:"space-between"},children:[
        o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{width:10,height:10,borderRadius:3,background:subCol,display:"inline-block"}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,letterSpacing:1},children:sub.toUpperCase()})]}),
        o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:600,color:c.tx},children:fm(subAmt,currency)}),income>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:pctOf(subAmt)+"% of income"})]})
      ]}),
      subItems.length===0
        ?t(ES,{title:t("em",{children:"nothing here"}),subtitle:`No ${sub} transactions this month`})
        :t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:subItems.map((e,i)=>{
          const acc=data.accounts.find(a=>a.id===e.accountId);const cat=co(e.category);const nw=nwOf(e);
          return o("div",{key:e.id,style:{borderBottom:i===subItems.length-1?"none":`1px solid ${c.brs}`,padding:"12px 16px"},children:[
            o("div",{className:"f ia jb",style:{gap:8},children:[
              o("div",{style:{flex:1,minWidth:0},children:[
                t("div",{style:{fontSize:13,fontWeight:500,color:c.tx,overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap"},children:e.merchant||e.payee||cat.label}),
                o("div",{className:"f ia",style:{gap:6,marginTop:3},children:[
                  t("span",{style:{fontSize:11,color:c.tm},children:new Date(e.date).toLocaleDateString("en-US",{month:"short",day:"numeric"})}),
                  acc&&t("span",{style:{fontSize:10,color:c.td,fontFamily:'var(--nf)'},children:"· "+acc.name}),
                ]}),
              ]}),
              o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[
                t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:isSav?c.mt:c.co},children:(isSav?"+":"−")+fm(e.amount,currency)}),
                !isSav&&t("button",{onClick:()=>toggleNW(e),title:"Tap to flip Need/Want",className:"act90 trt",style:{padding:"4px 9px",background:nw==="need"?NW_META.need.color+"25":NW_META.want.color+"25",border:`1px solid ${nw==="need"?NW_META.need.color:NW_META.want.color}50`,borderRadius:999,fontSize:9,fontFamily:'var(--nf)',color:nw==="need"?NW_META.need.color:NW_META.want.color,letterSpacing:.5},children:nw==="need"?"NEED":"WANT"}),
                onTx&&t("button",{onClick:()=>onTx(e),title:"View / edit",className:"act90 trt",style:{width:30,height:30,borderRadius:9,background:c.sf2,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Pencil,{size:12,color:c.td})}),
              ]})
            ]}),
          ]})
        })})
    ]})}
  const row=(label,amt,target,col,tag)=>o("div",{style:{marginBottom:14},children:[
    o("button",{onClick:()=>sSub(tag),className:"act95 trt",style:{width:"100%",background:"transparent",border:"none",padding:0,textAlign:"left",cursor:"pointer",display:"block"},children:[
      o("div",{className:"f ib jb",style:{marginBottom:6},children:[o("span",{style:{fontSize:13,color:c.tx,fontWeight:500},children:[label,"  ",t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:`target ${target}%`})]}),o("span",{className:"f ia",style:{gap:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(amt,currency)+(income>0?`  ·  ${pctOf(amt)}%`:"")}),t(CR,{size:14,color:c.tm})]})]}),
      t("div",{style:{height:8,background:c.sf2,borderRadius:999,overflow:"hidden",position:"relative"},children:[t("div",{style:{width:Math.min(100,income>0?pctOf(amt):0)+"%",height:"100%",background:col,borderRadius:999}}),income>0&&t("div",{style:{position:"absolute",top:-2,left:target+"%",width:2,height:12,background:c.tx,opacity:.6}})]}),
    ]}),
  ]});
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Spending Breakdown"}),onBack:onClose}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:monLbl.toUpperCase()}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      o("div",{className:"f ib jb",style:{marginBottom:14},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"50 / 30 / 20"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:income>0?("income "+fm(income,currency)):"income not set"})]}),
      income<=0?t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5},children:"Log this month's income, or set a monthly income in Settings → Financial Profile, to see the 50/30/20 split."}):o(Fragment,{children:[
        row("Needs",needs,50,NW_META.need.color,"needs"),
        row("Wants",wants,30,NW_META.want.color,"wants"),
        row("Savings",savings,20,c.gd,"savings"),
      ]}),
    ]}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"NEEDS vs WANTS · THIS MONTH"}),
      spent<=0?t("div",{style:{fontSize:12,color:c.tm},children:"No expenses logged yet this month."}):o(Fragment,{children:[
        t("div",{style:{display:"flex",height:12,borderRadius:999,overflow:"hidden",background:c.sf2,marginBottom:10},children:[t("div",{style:{width:(needs/spent*100)+"%",background:NW_META.need.color}}),t("div",{style:{width:(wants/spent*100)+"%",background:NW_META.want.color}})]}),
        o("div",{className:"f jb",children:[
          o("div",{children:[o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{width:8,height:8,borderRadius:2,background:NW_META.need.color,display:"inline-block"}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"NEEDS"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:fm(needs,currency)+"  "+Math.round(needs/spent*100)+"%"})]}),
          o("div",{className:"trg",children:[o("div",{className:"f ia jc",style:{gap:6},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"WANTS"}),t("span",{style:{width:8,height:8,borderRadius:2,background:NW_META.want.color,display:"inline-block"}})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:fm(wants,currency)+"  "+Math.round(wants/spent*100)+"%"})]}),
        ]}),
      ]}),
    ]}),
    t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.5},children:"Tap a row to see transactions. Tap the NEED / WANT tag to flip it without leaving the screen."}),
  ]})}

// === BUDGET TRACKER (standalone over/under record — does NOT affect any budget elsewhere) ===
function BudgetTrack({data,onClose,onRepay,onOpenLoans,onCardPay}){const{expenses,budget,budgetPeriod,currency,monthStartDay=1,budgetLoans=[],accounts=[],cards=[]}=data;
  const[ccPay,sCcPay]=useState(null);
  const loanByMonth=useMemo(()=>{const m={};for(const l of budgetLoans)m[l.sourceMonth]=l;return m},[budgetLoans]);
  const accName=id=>{const a=accounts.find(x=>x.id===id);return a?((a.emoji?a.emoji+" ":"")+a.name):"Unassigned"};
  const cardName=id=>{const cd=cards.find(x=>x.id===id);return cd?("💳 "+cd.name+(cd.last4?" ··"+cd.last4:"")):"💳 Card"};
  const monthly=budgetPeriod==="monthly"&&!!budget;
  const series=useMemo(()=>{
    if(!monthly)return{months:[],cum:0,overCount:0,underCount:0};
    const exps=expenses.filter(e=>e.type==="expense");
    if(!exps.length)return{months:[],cum:0,overCount:0,underCount:0};
    const starts=[];let g=ps(new Date(Math.min(...exps.map(e=>e.date))),monthStartDay);const curStart=ps(new Date(),monthStartDay);let guard=0;
    while(g<=curStart&&guard++<600){starts.push(g);const d=new Date(g);d.setMonth(d.getMonth()+1);g=ps(d,monthStartDay)}
    let cum=0,overCount=0,underCount=0;const months=starts.map((s,i)=>{const e=i+1<starts.length?starts[i+1]:mse(new Date(s).getFullYear(),new Date(s).getMonth(),monthStartDay);const me2=exps.filter(x=>x.date>=s&&x.date<e);const spent=me2.reduce((a,b)=>a+netAmt(b),0);const accMap={},cardMap={};for(const x of me2){if(x.cardId)cardMap[x.cardId]=(cardMap[x.cardId]||0)+netAmt(x);else{const k=x.accountId||"";accMap[k]=(accMap[k]||0)+netAmt(x)}}const isCurrent=i===starts.length-1;const delta=budget-spent;if(!isCurrent){cum+=delta;if(delta<0)overCount++;else underCount++}return{start:s,spent,delta,isCurrent,cum:isCurrent?null:cum,accMap,cardMap}});
    return{months,cum,overCount,underCount};
  },[expenses,budget,budgetPeriod,monthStartDay,monthly]);
  const rows=[...series.months].reverse();
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Budget Tracker"}),onBack:onClose}),
    !monthly?t("div",{style:{padding:"40px 8px",textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.6},children:budget?"This tracker works with a monthly budget. Switch your budget period to Monthly in Settings.":"Set a monthly budget in Settings to start tracking each month's over/under here."}):o(Fragment,{children:[
      o("div",{style:{background:`linear-gradient(135deg,${(series.cum<0?c.co:c.mt)}1f 0%,${c.sfg} 58%)`,borderRadius:20,border:`1px solid ${c.brs}`,padding:18,marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"CUMULATIVE OVER / UNDER"}),
        t("div",{style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:300,marginTop:4,color:series.cum<0?c.co:c.mt,letterSpacing:-1,lineHeight:1},children:(series.cum<0?"−":"+")+fm(Math.abs(series.cum),currency)}),
        o("div",{className:"f ia",style:{gap:14,marginTop:12},children:[
          o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{width:8,height:8,borderRadius:2,background:c.co,display:"inline-block"}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td},children:`${series.overCount} over`})]}),
          o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{width:8,height:8,borderRadius:2,background:c.mt,display:"inline-block"}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td},children:`${series.underCount} under`})]}),
        ]}),
      ]}),
      t("div",{style:{fontSize:11,color:c.tm,marginBottom:12,lineHeight:1.5},children:"A record only — this does not change your budget anywhere else in the app."}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"BY MONTH"}),
      rows.length===0?t("div",{style:{padding:"32px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No months tracked yet."}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:rows.map((m,i)=>{const over=m.delta<0;const pct=budget?Math.min(100,Math.round((m.spent/budget)*100)):0;const lbl=new Date(m.start).toLocaleDateString("en-US",{month:"short",year:"numeric"});return o("div",{key:m.start,style:{padding:"13px 16px",borderBottom:i===rows.length-1?"none":`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia jb",style:{gap:12,marginBottom:8},children:[
          o("div",{className:"minw0",children:[t("div",{style:{fontSize:14,fontWeight:600,color:c.tx},children:lbl+(m.isCurrent?" · now":"")}),t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.tm,marginTop:2},children:`${fm(m.spent,currency)} / ${fm(budget,currency)}`})]}),
          m.isCurrent?t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,flexShrink:0},children:"in progress"}):o("div",{className:"trg",style:{flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:over?c.co:c.mt},children:(over?"−":"+")+fm(Math.abs(m.delta),currency)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginTop:2},children:over?"OVER":"UNDER"})]}),
        ]}),
        t("div",{style:{height:5,background:c.sf2,borderRadius:999,overflow:"hidden"},children:t("div",{style:{width:pct+"%",height:"100%",background:over?c.co:c.ac,borderRadius:999}})}),
        over&&(()=>{const cardItems=Object.entries(m.cardMap||{}).map(([id,v])=>{const cd=cards.find(x=>x.id===id);return{id,label:cardName(id),v,isCredit:cd?.type==="credit"};}).filter(x=>x.v>0);const accItems=Object.entries(m.accMap||{}).map(([id,v])=>{const a=accounts.find(x=>x.id===id);const bal=a?ab(a,expenses):null;return{id,label:accName(id),v,negBal:bal!=null&&bal<0};}).filter(x=>x.v>0);const allItems=[...cardItems,...accItems].sort((a,b)=>b.v-a.v);if(!allItems.length)return null;return o("div",{style:{marginTop:10,background:c.sf2,borderRadius:10,padding:"10px 12px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1.2,marginBottom:8},children:"SPENT VIA"}),...allItems.map((it,k)=>{if(it.isCredit)return t("button",{key:k,onClick:()=>sCcPay({cardId:it.id,amount:it.v,monthLabel:lbl}),className:"w100 act95 trt f ia jb",style:{gap:8,marginTop:k?6:0,background:"transparent",border:"none",padding:"2px 0"},children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.td,minWidth:0},children:it.label}),o("div",{className:"f ia",style:{gap:6},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.tx,flexShrink:0},children:fm(it.v,currency)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.ac},children:"Pay →"})]})]});return o("div",{key:k,className:"f ia jb",style:{gap:8,marginTop:k?6:0},children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.td,minWidth:0},children:it.label}),o("div",{className:"f ia",style:{gap:6},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:it.negBal?c.co:c.tx,flexShrink:0},children:fm(it.v,currency)}),it.negBal&&t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.co,background:c.co+"20",borderRadius:4,padding:"1px 5px"},children:"−ve"})]})]})})]})})(),
        over&&!m.isCurrent&&(()=>{const ln=loanByMonth[m.start];if(ln){const paid=(ln.payments||[]).reduce((s,p)=>s+(p.amount||0),0);const done=ln.status==="paid";return t("button",{onClick:onOpenLoans,className:"w100 act98 tr",style:{marginTop:10,padding:"8px 0",background:"transparent",color:done?c.mt:c.gd,border:`1px solid ${(done?c.mt:c.gd)}40`,borderRadius:9,fontSize:11.5,fontFamily:'var(--nf)',letterSpacing:.3},children:done?"✓ Repaid · view loan":`In repayment · ${fm(paid,currency)} of ${fm(ln.principal,currency)} →`})}return t("button",{onClick:()=>onRepay&&onRepay(m),className:"w100 act98 tr",style:{marginTop:10,padding:"8px 0",background:c.sf2,color:c.co,border:`1px solid ${c.co}40`,borderRadius:9,fontSize:12,fontWeight:500},children:"Repay this overspend"})})(),
      ]})})}),
    ]}),
    ccPay&&t(CardBillPaySheet,{data,cardId:ccPay.cardId,amount:ccPay.amount,monthLabel:ccPay.monthLabel,onSave:p=>{onCardPay&&onCardPay(p);sCcPay(null)},onCancel:()=>sCcPay(null)})
  ]})}

function CardBillPaySheet({data,cardId,amount,monthLabel,onSave,onCancel}){
  const{accounts=[],cards=[],currency}=data;
  const card=cards.find(x=>x.id===cardId);
  const[amt,sAmt]=useState(amount?(Math.round(amount*100)/100).toFixed(2):"");
  const[dt,sDt]=useState(new Date().toISOString().slice(0,10));
  const[accId,sAccId]=useState(accounts[0]?.id||"");
  return t(Sht,{onClose:onCancel,children:o("div",{style:{padding:"20px 24px 36px"},children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:20},children:[
      t("div",{style:{width:44,height:44,borderRadius:14,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:22,flexShrink:0},children:"💳"}),
      o("div",{children:[t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:17,color:c.tx},children:card?.name||(card?.last4?"Card ··"+card.last4:"Card payment")}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:monthLabel+" bill"})]})
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"AMOUNT"}),
    t("input",{type:"number",value:amt,onChange:e=>sAmt(e.target.value),placeholder:"0.00",autoFocus:true,style:{width:"100%",fontSize:22,fontWeight:600,fontFamily:"var(--nf)",background:c.sf2,border:`1.5px solid ${c.ac}`,borderRadius:12,padding:"12px 14px",color:c.tx,boxSizing:"border-box",marginBottom:16}}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"PAYMENT DATE"}),
    t("input",{type:"date",value:dt,onChange:e=>sDt(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 14px",color:c.tx,fontSize:14,boxSizing:"border-box",marginBottom:16}}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"PAY FROM"}),
    t("select",{value:accId,onChange:e=>sAccId(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 14px",color:c.tx,fontSize:14,boxSizing:"border-box",marginBottom:24},children:accounts.map(a=>t("option",{key:a.id,value:a.id,children:(a.emoji?a.emoji+" ":"")+a.name}))}),
    t("button",{onClick:()=>{const a=parseFloat(amt);if(!a||!accId)return;onSave({cardId,accountId:accId,amount:a,date:new Date(dt).getTime()})},className:"w100 act95 trt",style:{padding:"14px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:12,fontSize:15,fontWeight:700,border:"none"},children:"Log Payment"})
  ]})});
}

// === BUDGET LOANS (repay past overspends, interest-free, record-only) ===
function BudgetLoans({data,onClose,onPay,onDelete,onDeletePay,onEditPay,onUpdate,onOpenTracker}){
  const{budgetLoans=[],currency,expenses=[]}=data;
  const[payT,sPayT]=useState(null);const[payAmt,sPayAmt]=useState("");const[payNote,sPayNote]=useState("");const[payDate,sPayDate]=useState("");
  const[linkedExpId,sLinkedExpId]=useState(null);const[lnkSrch,sLnkSrch]=useState("");
  const[editPay,sEditPay]=useState(null);const[editLnk,sEditLnk]=useState(null);const[editLnkSrch,sEditLnkSrch]=useState("");const[editNote,sEditNote]=useState("");
  const[exp,sExp]=useState(null);const[delId,sDelId]=useState(null);
  const[edT,sEdT]=useState(null);const[edName,sEdName]=useState("");const[edAmt,sEdAmt]=useState("");const[edDue,sEdDue]=useState("");
  const today=()=>new Date().toISOString().slice(0,10);
  const loanName=l=>l.name||l.monthLabel+" overspend";
  const paidOf=l=>(l.payments||[]).reduce((s,p)=>s+(p.amount||0),0);
  const closePaySheet=()=>{sPayT(null);sLinkedExpId(null);sLnkSrch("")};
  const loans=[...budgetLoans].sort((a,b)=>b.sourceMonth-a.sourceMonth);
  const active=loans.filter(l=>l.status!=="paid"),settled=loans.filter(l=>l.status==="paid");
  const totRemain=active.reduce((s,l)=>s+Math.max(0,(l.principal||0)-paidOf(l)),0);
  const totPrincipal=active.reduce((s,l)=>s+(l.principal||0),0);
  const card=(l)=>{const paid=paidOf(l);const remain=Math.max(0,(l.principal||0)-paid);const pct=l.principal?Math.min(100,Math.round((paid/l.principal)*100)):100;const done=l.status==="paid";const ac=done?c.mt:c.gd;const isExp=exp===l.id;
    let planLine=null;
    if(!done&&l.dueDate){const md=Math.ceil((l.dueDate-Date.now())/(86400000*30));planLine=(md>0?`target · ${md} ${md===1?"month":"months"} away`:md===0?"target · this month":`${Math.abs(md)} ${Math.abs(md)===1?"month":"months"} past target`);}
    return o("div",{key:l.id,style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:16,marginBottom:12},children:[
      o("div",{className:"f ia jb",style:{gap:10,marginBottom:10},children:[
        o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[
          t("div",{style:{width:40,height:40,borderRadius:11,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:20,flexShrink:0},children:done?"✅":"🧾"}),
          o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:loanName(l)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.tm,marginTop:2,letterSpacing:.3},children:done?"FULLY REPAID":`${fm(remain,currency)} left of ${fm(l.principal,currency)}`})]})
        ]}),
        t(Pl,{col:ac,children:done?"PAID":pct+"%"})
      ]}),
      t("div",{style:{height:6,background:c.sf2,borderRadius:999,overflow:"hidden",marginBottom:planLine?8:12},children:t("div",{style:{width:pct+"%",height:"100%",background:ac,borderRadius:999}})}),
      planLine&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10.5,color:c.td,letterSpacing:.3,marginBottom:12},children:planLine.toUpperCase()}),
      !done&&t("button",{onClick:()=>{sPayT(l);sPayAmt("");sPayNote("");sPayDate(today());sLinkedExpId(null);sLnkSrch("")},className:"w100 act98 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:10,fontSize:13,fontWeight:600},children:"Log payment"}),
      o("div",{className:"f ia jb",style:{marginTop:12},children:[
        t("button",{onClick:()=>sExp(isExp?null:l.id),style:{background:"transparent",border:"none",color:c.tm,fontFamily:'var(--nf)',fontSize:10.5,letterSpacing:.5,padding:0},children:`${(l.payments||[]).length} payment${(l.payments||[]).length===1?"":"s"} ${isExp?"▴":"▾"}`}),
        o("div",{className:"f ia",style:{gap:4},children:[
          t("button",{onClick:()=>{sEdT(l);sEdName(l.name||"");sEdAmt(String(l.principal||""));sEdDue(l.dueDate?new Date(l.dueDate).toISOString().slice(0,10):"")},style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4},children:t(Pencil,{size:13})}),
          t("button",{onClick:()=>sDelId(l.id),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4},children:t(Trash2,{size:14})})
        ]})
      ]}),
      isExp&&((l.payments||[]).length?t("div",{style:{marginTop:10,borderTop:`1px solid ${c.brs}`,paddingTop:10,display:"flex",flexDirection:"column",gap:8},children:[...(l.payments||[])].sort((a,b)=>b.date-a.date).map(p=>o("div",{key:p.id,className:"f ia jb",style:{gap:8,alignItems:"flex-start"},children:[
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(p.amount,currency)}),t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:new Date(p.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"})+(p.note?" · "+p.note:"")}),p.linkedExpenseId&&t("div",{style:{fontSize:10,color:c.ac,marginTop:3,fontFamily:'var(--nf)',letterSpacing:.2},children:"↩ "+(()=>{const ex=expenses.find(x=>x.id===p.linkedExpenseId);return ex?ex.merchant||ex.payee||ex.note||(co(ex.category)||{}).label||"expense":"expense"})()})]}),
        o("div",{className:"f ia",style:{gap:2,flexShrink:0},children:[
          t("button",{onClick:()=>{sEditPay({loanId:l.id,payment:p});sEditLnk(p.linkedExpenseId||null);sEditNote(p.note||"");sEditLnkSrch("")},style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4},children:t(Pencil,{size:12})}),
          t("button",{onClick:()=>onDeletePay(l.id,p.id),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4},children:t(X,{size:13})})
        ]})
      ]}))}):t("div",{style:{marginTop:10,fontSize:12,color:c.tm,textAlign:"center",padding:"8px 0"},children:"No payments logged yet."}))
    ]})};
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Budget Loans"}),onBack:onClose}),
    loans.length===0?t(ES,{title:t("em",{children:"no budget loans"}),subtitle:"Turn a month's overspend into an interest-free loan to yourself, then track repayments here.",cta:"Open Budget Tracker",onCta:onOpenTracker}):o(Fragment,{children:[
      o("div",{style:{background:`linear-gradient(135deg,${c.gd}1f 0%,${c.sfg} 58%)`,borderRadius:20,border:`1px solid ${c.brs}`,padding:18,marginBottom:14},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"OUTSTANDING TO REPAY"}),
        t("div",{style:{fontFamily:"var(--nf)",fontSize:34,fontWeight:300,marginTop:4,color:totRemain>0?c.gd:c.mt,letterSpacing:-1,lineHeight:1},children:fm(totRemain,currency)}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,marginTop:10},children:`${active.length} active · ${fm(totPrincipal,currency)} borrowed`})
      ]}),
      t("div",{style:{fontSize:11,color:c.tm,marginBottom:14,lineHeight:1.5},children:"Interest-free, and a record only — pay any amount whenever you have spare cash. It tracks your progress but doesn't change your budget elsewhere in the app."}),
      active.length>0&&o(Fragment,{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"ACTIVE"}),...active.map(card)]}),
      settled.length>0&&o(Fragment,{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,margin:"6px 0 10px"},children:"REPAID"}),...settled.map(card)]})
    ]}),
    payT&&t(Sht,{onClose:closePaySheet,children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:"Log a payment"}),
      t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:`🧾 ${loanName(payT)} · ${fm(Math.max(0,(payT.principal||0)-paidOf(payT)),currency)} left`}),
      o("div",{style:{marginBottom:16,textAlign:"center"},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:6},children:"AMOUNT"}),
        o("div",{className:"f ib jc",style:{gap:4},children:[
          t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:currency}),
          t("input",{type:"text",inputMode:"decimal",value:payAmt,onChange:e=>sPayAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0.00",style:{fontFamily:'var(--nf)',fontSize:40,fontWeight:300,background:"transparent",border:"none",outline:"none",color:c.tx,textAlign:"center",width:"60%",letterSpacing:-1,caretColor:c.ac}})
        ]})
      ]}),
      o("div",{className:"f ia jc",style:{gap:8,marginBottom:8,flexWrap:"wrap"},children:(()=>{const rem=Math.max(0,(payT.principal||0)-paidOf(payT));const chips=[10,25,50,75].map(p=>({k:p+"%",v:Math.round(rem*p/100)}));chips.push({k:"Remaining",v:Math.round(rem*100)/100});return chips.map(ch=>t("button",{key:ch.k,onClick:()=>sPayAmt(String(ch.v)),className:"act95 tr",style:{padding:"7px 14px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)',letterSpacing:.3},children:ch.k}))})()}),
      (parseFloat(payAmt)>Math.max(0,(payT.principal||0)-paidOf(payT)))&&t("div",{style:{fontSize:11,color:c.gd,textAlign:"center",marginBottom:10},children:`Will be capped to the ${fm(Math.max(0,(payT.principal||0)-paidOf(payT)),currency)} remaining.`}),
      o("div",{style:{marginBottom:14},children:t(FI,{label:"Note (optional)",value:payNote,onChange:sPayNote,placeholder:"e.g., bonus, spare cash"})}),
      o("div",{style:{marginBottom:16},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"PAYMENT DATE"}),t("input",{type:"date",value:payDate,max:today(),onChange:e=>sPayDate(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark"}})]}),
      o("div",{style:{marginBottom:16},children:[
        t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"LINK TO EXPENSE (OPTIONAL)"}),
        linkedExpId
          ?o("div",{className:"f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px"},children:[
              o("div",{className:"f1 minw0",children:[
                t("div",{className:"tru",style:{fontSize:13,color:c.tx,fontWeight:500},children:(()=>{const ex=expenses.find(x=>x.id===linkedExpId);return ex?ex.merchant||ex.payee||ex.note||(co(ex.category)||{}).label||"Expense":"Unknown"})()}),
                t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:(()=>{const ex=expenses.find(x=>x.id===linkedExpId);return ex?fm(ex.amount,ex.currency||currency)+" · "+new Date(ex.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"}):""})()})
              ]}),
              t("button",{onClick:()=>sLinkedExpId(null),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4,flexShrink:0},children:t(X,{size:14})})
            ]})
          :o("div",{children:[
              t("input",{type:"search",value:lnkSrch,onChange:e=>sLnkSrch(e.target.value),placeholder:"Search recent expenses…",style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box"}}),
              o("div",{style:{maxHeight:150,overflowY:"auto",marginTop:6,display:"flex",flexDirection:"column",gap:3},children:(()=>{
                const q=lnkSrch.toLowerCase();
                const allLinked=new Set(budgetLoans.flatMap(l=>(l.payments||[]).map(p=>p.linkedExpenseId).filter(Boolean)));
                const list=expenses.filter(e=>(e.type==="expense"||e.type==="card-payment")&&!allLinked.has(e.id)&&(!q||(e.merchant||e.payee||e.note||"").toLowerCase().includes(q))).sort((a,b)=>b.date-a.date).slice(0,15);
                if(!list.length)return[t("div",{style:{fontSize:12,color:c.tm,padding:"8px 0",textAlign:"center"},children:q?"No matches":"No recent expenses"})];
                return list.map(e=>o("button",{key:e.id,onClick:()=>{sLinkedExpId(e.id);sLnkSrch("");if(!parseFloat(payAmt))sPayAmt(String(e.amount))},className:"w100 f ia act95 trc",style:{padding:"8px 10px",background:c.sf2,borderRadius:10,border:`1px solid ${c.brs}`,gap:8,textAlign:"left"},children:[
                  t("div",{style:{width:28,height:28,borderRadius:7,background:c.sfg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0},children:(co(e.category)||{}).emoji||"💳"}),
                  o("div",{className:"f1 minw0",children:[
                    t("div",{className:"tru",style:{fontSize:12,color:c.tx},children:e.merchant||e.payee||e.note||(co(e.category)||{}).label||"Expense"}),
                    t("div",{style:{fontSize:10,color:c.tm},children:new Date(e.date).toLocaleDateString("en-US",{day:"numeric",month:"short"})})
                  ]}),
                  t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,flexShrink:0},children:fm(e.amount,e.currency||currency)})
                ]}));
              })()})
            ]})
      ]}),
      t("button",{disabled:!parseFloat(payAmt)||parseFloat(payAmt)<=0,onClick:()=>{const rem=Math.max(0,(payT.principal||0)-paidOf(payT));const amt=Math.min(parseFloat(payAmt),rem);onPay(payT.id,amt,payNote,payDate?new Date(payDate).getTime():Date.now(),linkedExpId);closePaySheet()},className:"w100 act98 tr",style:{padding:"14px 0",background:parseFloat(payAmt)?c.ac:c.sf2,color:parseFloat(payAmt)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(payAmt)?`Log ${fm(Math.min(parseFloat(payAmt),Math.max(0,(payT.principal||0)-paidOf(payT))),currency)}`:"Enter an amount"})
    ]})}),
    editPay&&t(Sht,{onClose:()=>{sEditPay(null);sEditLnkSrch("")},children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:"Edit payment"}),
      t("div",{style:{fontSize:13,color:c.td,marginBottom:18},children:editPay?fm(editPay.payment.amount,currency)+" · "+new Date(editPay.payment.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"}):""}),
      o("div",{style:{marginBottom:16},children:t(FI,{label:"Note",value:editNote,onChange:sEditNote,placeholder:"e.g., credit card bill"})}),
      o("div",{style:{marginBottom:20},children:[
        t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"LINK TO EXPENSE"}),
        editLnk
          ?o("div",{className:"f ia jb",style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px"},children:[
              o("div",{className:"f1 minw0",children:[
                t("div",{className:"tru",style:{fontSize:13,color:c.tx,fontWeight:500},children:(()=>{const ex=expenses.find(x=>x.id===editLnk);return ex?ex.merchant||ex.payee||ex.note||(co(ex.category)||{}).label||"Expense":"Unknown"})()}),
                t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:(()=>{const ex=expenses.find(x=>x.id===editLnk);return ex?fm(ex.amount,ex.currency||currency)+" · "+new Date(ex.date).toLocaleDateString("en-US",{day:"numeric",month:"short",year:"numeric"}):""})()})
              ]}),
              t("button",{onClick:()=>sEditLnk(null),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4,flexShrink:0},children:t(X,{size:14})})
            ]})
          :o("div",{children:[
              t("input",{type:"search",value:editLnkSrch,onChange:e=>sEditLnkSrch(e.target.value),placeholder:"Search expenses…",style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 12px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--tf)',boxSizing:"border-box"}}),
              o("div",{style:{maxHeight:150,overflowY:"auto",marginTop:6,display:"flex",flexDirection:"column",gap:3},children:(()=>{
                const q=editLnkSrch.toLowerCase();
                const allLinked=new Set(budgetLoans.flatMap(l=>(l.payments||[]).filter(p=>p.id!==editPay?.payment?.id).map(p=>p.linkedExpenseId).filter(Boolean)));
                const list=expenses.filter(e=>(e.type==="expense"||e.type==="card-payment")&&!allLinked.has(e.id)&&(!q||(e.merchant||e.payee||e.note||"").toLowerCase().includes(q))).sort((a,b)=>b.date-a.date).slice(0,15);
                if(!list.length)return[t("div",{style:{fontSize:12,color:c.tm,padding:"8px 0",textAlign:"center"},children:q?"No matches":"No recent expenses"})];
                return list.map(e=>o("button",{key:e.id,onClick:()=>{sEditLnk(e.id);sEditLnkSrch("")},className:"w100 f ia act95 trc",style:{padding:"8px 10px",background:c.sf2,borderRadius:10,border:`1px solid ${c.brs}`,gap:8,textAlign:"left"},children:[
                  t("div",{style:{width:28,height:28,borderRadius:7,background:c.sfg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:13,flexShrink:0},children:(co(e.category)||{}).emoji||"💳"}),
                  o("div",{className:"f1 minw0",children:[
                    t("div",{className:"tru",style:{fontSize:12,color:c.tx},children:e.merchant||e.payee||e.note||(co(e.category)||{}).label||"Expense"}),
                    t("div",{style:{fontSize:10,color:c.tm},children:new Date(e.date).toLocaleDateString("en-US",{day:"numeric",month:"short"})})
                  ]}),
                  t("div",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td,flexShrink:0},children:fm(e.amount,e.currency||currency)})
                ]}));
              })()})
            ]})
      ]}),
      o("div",{className:"f",style:{gap:10},children:[
        t("button",{onClick:()=>{sEditPay(null);sEditLnkSrch("")},className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),
        t("button",{onClick:()=>{onEditPay(editPay.loanId,editPay.payment.id,{linkedExpenseId:editLnk||null,note:editNote.trim()||""});sEditPay(null);sEditLnkSrch("")},className:"f1 act98 tr",style:{padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:"Save"})
      ]})
    ]})}),
    edT&&t(Sht,{onClose:()=>sEdT(null),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:4},children:"Edit loan"}),
      t("div",{style:{fontSize:13,color:c.td,marginBottom:18,lineHeight:1.5},children:`From ${edT.monthLabel} · ${(edT.payments||[]).length} payment${(edT.payments||[]).length===1?"":"s"} logged. Everything here is yours to adjust.`}),
      o("div",{style:{marginBottom:14},children:t(FI,{label:"Name",value:edName,onChange:sEdName,placeholder:edT.monthLabel+" overspend"})}),
      o("div",{children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"AMOUNT OWED"}),o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px"},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:18},children:currency}),t("input",{type:"text",inputMode:"decimal",value:edAmt,onChange:e=>sEdAmt(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:18,fontFamily:'var(--nf)',fontWeight:500}})]})]}),
      t("div",{style:{fontSize:11,color:c.tm,margin:"8px 2px 0",lineHeight:1.5},children:`Originally ${fm(edT.principal||0,currency)} from the Budget Tracker. ${fm(paidOf(edT),currency)} repaid so far.`}),
      o("div",{style:{marginTop:14},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"PAY OFF BY (OPTIONAL)"}),t("input",{type:"date",value:edDue,onChange:e=>sEdDue(e.target.value),style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)',colorScheme:"dark"}})]}),
      t("button",{disabled:!parseFloat(edAmt)||parseFloat(edAmt)<=0,onClick:()=>{onUpdate({id:edT.id,name:edName.trim()||null,principal:parseFloat(edAmt),dueDate:edDue?new Date(edDue).getTime():null});sEdT(null)},className:"w100 act98 tr",style:{marginTop:24,padding:"14px 0",background:parseFloat(edAmt)?c.ac:c.sf2,color:parseFloat(edAmt)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:15,border:"none"},children:parseFloat(edAmt)?"Save changes":"Enter the amount owed"})
    ]})}),
    delId&&t(Sht,{onClose:()=>sDelId(null),children:o(Fragment,{children:[
      t("div",{style:{fontFamily:c.hf,fontSize:22,marginBottom:8},children:"Delete this loan?"}),
      t("div",{style:{fontSize:13,color:c.td,marginBottom:20,lineHeight:1.5},children:"This removes the loan and its payment history. The original overspend stays in your Budget Tracker, so you can recreate it later."}),
      o("div",{className:"f",style:{gap:10},children:[
        t("button",{onClick:()=>sDelId(null),className:"f1 act98 tr",style:{padding:"13px 0",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:12,fontSize:14,fontWeight:500},children:"Cancel"}),
        t("button",{onClick:()=>{onDelete(delId);sDelId(null);sExp(null)},className:"f1 act98 tr",style:{padding:"13px 0",background:c.co,color:"#0a0a0a",border:"none",borderRadius:12,fontSize:14,fontWeight:600},children:"Delete"})
      ]})
    ]})})
  ]})
}

