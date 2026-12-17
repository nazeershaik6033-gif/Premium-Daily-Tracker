// === PAYOFF ADVISOR (Loans hub) ===
// Lump sum: which loan a spare amount should go to, and whether investing it could do better.
// Refinance: whether moving a loan to a lower rate pays for the fees, and when.

// Loans with interest worth saving: owed, open, rate above zero.
function advLoans(data){
  return (data.loanTracker||[]).filter(L=>{if(L.direction==="lent"||!(lnCurRate(L)>0))return false;try{return !loanState(L).closed}catch(e){return false}});
}
// One loan, one lump sum `amt`, investments assumed to earn `ret` % a year.
// fvPay / fvInv: what the money is worth at the end of the loan (12 months for loans without EMIs)
// if it prepays the loan (the EMIs it frees are invested) or is invested straight away.
function advLump(L,amt,ret,now){
  const st=loanState(L),i=(ret||0)/1200,noE=L.kind==="od"||L.kind==="flexi",rate=lnCurRate(L);
  if(noE){
    const bal=L.kind==="flexi"?st.fx.P:st.outstanding,a=Math.min(amt,bal),m=12;
    let fvPay=a;for(let k=1;k<=m;k++)fvPay+=a*rate/1200*Math.pow(1+i,m-k);
    return{L,rate,a,capped:a<amt,noE:true,saved:lnR2(a*rate/100),m,fvPay:lnR2(fvPay),fvInv:lnR2(a*Math.pow(1+i,m)),charge:0,locked:false};
  }
  const pc=lnPartCheck(L,amt,now);let a=Math.min(amt,st.outstanding);if(pc.left!=null)a=Math.min(a,pc.left);
  if(pc.locked||!(a>0))return{L,rate,a:0,blocked:pc.locked?"locked":"cap",lockEnd:pc.lockEnd,saved:0,fvPay:0,fvInv:0};
  const charge=lnR2(a*(Number(L.partPct)||0)/100*(1+LN_GST));
  const s2=loanState({...L,prepayments:[...(L.prepayments||[]),{id:"adv",date:now,amount:a,mode:"tenure"}]});
  const nw=new Map(s2.unpaid.map(r=>[r.n,r.emi])),m=st.unpaid.length;
  let fvPay=-charge*Math.pow(1+i,m);
  st.unpaid.forEach((r,k)=>{fvPay+=(r.emi-(nw.get(r.n)||0))*Math.pow(1+i,m-k-1)});
  const lastB=st.unpaid[m-1],lastN=s2.unpaid[s2.unpaid.length-1];
  return{L,rate,a,capped:a<amt,charge,saved:lnR2(st.interestLeft-s2.interestLeft-charge),monthsSaved:st.remainingN-s2.remainingN,m,
    fvPay:lnR2(fvPay),fvInv:lnR2(a*Math.pow(1+i,m)),closeOld:lastB?lastB.due:null,closeNew:lastN?lastN.due:null,s2};
}
// Total balance of EMI loans month by month, optionally with one loan's state replaced.
function advSeries(loans,swap){
  const lists=loans.filter(L=>L.kind!=="od"&&L.kind!=="flexi").map(L=>{const st=swap&&swap.get(L.id)||loanState(L);return{start:st.outstanding,rows:st.unpaid}});
  const n=Math.max(0,...lists.map(x=>x.rows.length)),out=[];
  for(let k=0;k<=n;k++)out.push(lnR2(lists.reduce((a,x)=>a+(k===0?x.start:k<=x.rows.length?x.rows[k-1].balance:0),0)));
  return out;
}
function AdvChart({base,alt}){
  const W=320,H=110,n=Math.max(base.length,alt.length,2),mx=Math.max(1,...base,...alt);
  const pts=s=>s.map((v,k)=>`${(k/(n-1)*W).toFixed(1)},${(H-v/mx*H).toFixed(1)}`).join(" ");
  return t("svg",{viewBox:`0 0 ${W} ${H+2}`,width:"100%",height:H+2,"aria-label":"Balance over time, now and after prepaying",style:{display:"block"},children:[
    t("polyline",{key:"b",points:pts(base),fill:"none",stroke:c.tm,strokeWidth:2,strokeDasharray:"5 4"}),
    t("polyline",{key:"a",points:pts(alt),fill:"none",stroke:c.ac,strokeWidth:2.5})]});
}
function LnAdvisorSheet({data,onClose,onOpen}){
  const cur=data.currency,loans=advLoans(data),emiLoans=loans.filter(L=>L.kind!=="od"&&L.kind!=="flexi");
  const[tab,sTab]=useState("lump");const[amt,sAmt]=useState("");const[ret,sRet]=useState("12");
  const[rid,sRid]=useState(emiLoans[0]?emiLoans[0].id:null);const[nr,sNr]=useState("");const[nf,sNf]=useState("1");
  const now=Date.now(),A=parseFloat(amt)||0,R=parseFloat(ret)||0;
  const res=A>0?loans.map(L=>advLump(L,A,R,now)).sort((a,b)=>(!!a.blocked-!!b.blocked)||b.rate-a.rate):[];
  // Split the amount down the ranking: each loan takes what it can, the rest goes to the next one.
  const plan=new Map();let left=A;
  for(const x of res){if(x.blocked||left<=0.5)continue;const y=x.a>=left-0.005?advLump(x.L,left,R,now):x;plan.set(x.L.id,y);left=lnR2(left-y.a)}
  const steps=[...plan.values()],best=steps[0];
  const fr=v=>fm(Math.round(v),cur),fs=v=>(v<-0.5?"−":"")+fm(Math.abs(Math.round(v)),cur);
  const num=(v,set,ph,k)=>t("input",{value:v,inputMode:"decimal",placeholder:ph,"data-adv":k,onChange:e=>set(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()});
  const box=(children,extra)=>o("div",{style:{background:c.sf2,borderRadius:14,padding:"12px 14px",marginTop:12,...extra},children});
  const kv=(k,l,v,col)=>o("div",{key:k,className:"f ia jb",style:{marginTop:6,gap:10},children:[t("span",{style:{fontSize:13,color:c.td},children:l}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:col||c.tx,textAlign:"right"},children:v})]});
  const mon=ts=>ts?new Date(ts).toLocaleDateString("en-GB",{month:"short",year:"numeric"}):"—";
  const row=(r,i)=>{const x=plan.get(r.L.id)||r,inP=plan.has(r.L.id),K=LOAN_KINDS[x.L.kind]||{},top=best&&x===best;
    const sub=x.blocked==="locked"?`Lock-in until ${lnFmtD(x.lockEnd)}`:x.blocked?"Yearly part-payment limit used up":!inP?"Nothing left to put here":
      `Put ${fr(x.a)} · saves ${fr(x.saved)}${x.noE?" a year":` · ${x.monthsSaved} EMI${x.monthsSaved===1?"":"s"} fewer`}`+(x.charge>0?` after ${fr(x.charge)} charge`:"");
    return t("button",{key:x.L.id,onClick:()=>onOpen&&onOpen(x.L.id),"data-adv":"row","data-id":x.L.id,className:"w100 f ia act98 trt",style:{gap:12,padding:"11px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
      t("span",{"aria-hidden":true,className:"f ia jc",style:{width:36,height:36,borderRadius:11,background:top?c.ac+"26":c.sfg,fontSize:17,flexShrink:0},children:K.e||"🏦"}),
      o("div",{className:"f1 minw0",children:[o("div",{className:"f ia",style:{gap:6},children:[
        t("span",{className:"tru",style:{fontSize:15,fontWeight:600,color:x.blocked?c.tm:c.tx},children:x.L.lender||K.l}),
        top&&t("span",{style:{fontSize:12,fontWeight:600,color:c.ac,background:c.ac+"1f",borderRadius:999,padding:"2px 8px",flexShrink:0},children:"Best pick"})]}),
        t("div",{style:{fontSize:12,color:x.blocked?c.gd:c.tm,marginTop:2},children:sub})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:x.blocked?c.tm:c.tx,flexShrink:0},children:(Math.round(x.rate*100)/100)+"%"})]})};
  // Lump sum: ranking, prepay vs invest for the best pick, and the debt-free chart.
  const lump=o(Fragment,{children:[
    lnLbl("Spare amount ("+cur+")"),num(amt,sAmt,"e.g., 50000","amt"),
    lnLbl("If invested instead, yearly return after tax (%)"),num(ret,sRet,"12","ret"),
    !loans.length&&t("div",{style:{fontSize:13,color:c.tm,textAlign:"center",padding:"18px 0"},children:"No open loans with interest. Add a loan to use the advisor."}),
    loans.length>0&&!(A>0)&&t("div",{style:{fontSize:13,color:c.tm,marginTop:12,lineHeight:1.45},children:"Enter an amount to see which loan it should go to. Highest rate first saves the most for each rupee."}),
    res.length>0&&box(res.map(row),{padding:"2px 14px"}),
    steps.length>1&&t("div",{"data-adv":"plan",style:{fontSize:13,color:c.td,marginTop:10,lineHeight:1.45},children:"Plan: "+steps.map(x=>`${fr(x.a)} to ${x.L.lender||"loan"}`).join(", ")+"."}),
    A>0&&left>0.5&&t("div",{style:{fontSize:13,color:c.gd,marginTop:8,lineHeight:1.45},children:`${fr(left)} left over: the other loans are locked, at their yearly limit or paid off.`}),
    best&&(()=>{const win=best.fvPay>=best.fvInv,diff=Math.abs(lnR2(best.fvPay-best.fvInv)),by=best.noE?"in 12 months":"by "+mon(best.closeOld);
      return box([
        t("div",{key:"h",style:{fontSize:15,fontWeight:600,color:c.tx},children:"Prepay or invest?"}),
        t("div",{key:"s",style:{fontSize:12,color:c.tm,marginTop:2},children:`For the ${fr(best.a)} going to ${best.L.lender||"the loan"}, value ${by}`}),
        kv("p","Prepay, then invest the freed EMIs",fr(best.fvPay),win?c.mt:null),
        kv("i",`Invest it at ${R}%`,fr(best.fvInv),win?null:c.mt),
        t("div",{key:"v","data-adv":"verdict",style:{fontSize:13,color:win?c.mt:c.gd,marginTop:8,lineHeight:1.45,fontWeight:600},children:win?`Prepaying wins by ${fr(diff)}, and it's guaranteed.`:`Investing could earn ${fr(diff)} more, if a ${R}% return holds. Prepaying is the sure option.`})
      ],{})})(),
    steps.some(x=>x.s2)&&(()=>{const base=advSeries(loans),alt=advSeries(loans,new Map(steps.filter(x=>x.s2).map(x=>[x.L.id,x.s2])));
      const end=s=>{const k=s.findIndex((v,i)=>i>0&&v<=0.5);return k<0?null:lnAddM(Date.now(),k)};
      return box([
        o("div",{key:"h",className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Debt-free date"}),t("span",{"data-adv":"debtfree",style:{fontSize:13,color:c.td},children:`${mon(end(base))} → ${mon(end(alt))}`})]}),
        t(AdvChart,{key:"c",base,alt}),
        o("div",{key:"l",className:"f ia",style:{gap:14,marginTop:6,fontSize:12,color:c.tm},children:[t("span",{children:"Dashed: now"}),t("span",{style:{color:c.ac},children:"Solid: after prepaying"})]})
      ])})()
  ]});
  // Refinance: same tenure at a new rate; fees and the foreclosure charge (with GST) count against it.
  const L=emiLoans.find(x=>x.id===rid),st=L?loanState(L):null,NR=parseFloat(nr),NF=parseFloat(nf)||0;
  let rf=null;
  if(L&&st.remainingN>0&&NR>=0&&nr!==""){
    const P=st.outstanding,n=st.remainingN,oldEmi=st.next?st.next.emi:0,newEmi=lnEmi(P,n,NR),newInt=lnR2(newEmi*n-P);
    const fees=lnR2(P*NF/100*(1+LN_GST)),fore=lnR2(P*(Number(L.forePct)||0)/100*(1+LN_GST)),costs=lnR2(fees+fore),monthly=lnR2(oldEmi-newEmi);
    rf={oldEmi,newEmi,oldInt:st.interestLeft,newInt,fees,fore,costs,monthly,net:lnR2(st.interestLeft-newInt-costs),be:monthly>0.005?Math.ceil(costs/monthly):null,n,locked:lnLocked(L)};
  }
  const refi=o(Fragment,{children:[
    !emiLoans.length&&t("div",{style:{fontSize:13,color:c.tm,textAlign:"center",padding:"18px 0"},children:"No open EMI loans to compare."}),
    emiLoans.length>0&&o(Fragment,{children:[
      lnLbl("Loan"),o("div",{className:"f fw",style:{gap:6},children:emiLoans.map(x=>t("button",{key:x.id,onClick:()=>sRid(x.id),"aria-pressed":rid===x.id,
        className:"act95 trt",style:{padding:"8px 12px",borderRadius:999,border:`1px solid ${rid===x.id?c.ac:c.brs}`,background:rid===x.id?c.ac+"22":c.sf2,color:rid===x.id?c.tx:c.td,fontSize:13,fontWeight:600},children:`${x.lender||"Loan"} · ${Math.round(lnCurRate(x)*100)/100}%`}))}),
      lnLbl("New rate % (yearly)"),num(nr,sNr,"e.g., 10.5","nr"),
      lnLbl("New lender's processing fee (% of balance, GST added)"),num(nf,sNf,"1","nf"),
      rf&&rf.locked&&t("div",{style:{fontSize:13,color:c.ro,marginTop:10,lineHeight:1.45},children:`Lock-in until ${lnFmtD(lnLockEnd(L))}. The current lender may refuse to close the loan before then.`}),
      rf&&box([
        kv("e","EMI",`${fr(rf.oldEmi)} → ${fr(rf.newEmi)}`),
        kv("i","Interest still to pay",`${fr(rf.oldInt)} → ${fr(rf.newInt)}`),
        kv("f","New lender's fee + GST",fr(rf.fees)),
        rf.fore>0&&kv("c","Foreclosure charge + GST",fr(rf.fore)),
        kv("n","Net saving",fs(rf.net),rf.net>0?c.mt:c.co),
        t("div",{key:"v","data-adv":"refi",style:{fontSize:13,fontWeight:600,marginTop:8,lineHeight:1.45,color:rf.net>0&&rf.be!=null&&rf.be<=rf.n?c.mt:c.co},
          children:rf.net>0&&rf.be!=null&&rf.be<=rf.n?`Worth switching. The costs pay back in ${rf.be} month${rf.be===1?"":"s"}.`:"Not worth switching at this rate: the costs eat the saving."})
      ].filter(Boolean))
    ]})
  ]});
  return t(Sht,{onClose,children:o("div",{"data-adv":"sheet",children:[
    lnSheetTitle("Payoff advisor","Where spare money does the most good, and whether a cheaper loan pays off."),
    o("div",{className:"f",role:"tablist",style:{gap:4,padding:4,background:c.sf2,borderRadius:12},
      children:[["lump","Lump sum"],["refi","Refinance"]].map(([k,l])=>t("button",{key:k,role:"tab","aria-selected":tab===k,onClick:()=>sTab(k),className:"act95 tr",
        style:{flex:1,padding:"10px 0",borderRadius:9,border:"none",fontSize:13,fontWeight:tab===k?600:400,background:tab===k?c.sfg:"transparent",color:tab===k?c.tx:c.td},children:l}))}),
    tab==="lump"?lump:refi,
    t("div",{style:{fontSize:12,color:c.tm,marginTop:14,lineHeight:1.45},children:"Estimates from your loan details. Lock-ins, limits and charges come from each loan's lender rules."})
  ]})});
}
