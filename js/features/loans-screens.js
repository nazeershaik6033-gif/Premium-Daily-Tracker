// --- Loan detail page ---
function LnDetail({L,data,persist,onBack,initTab,initSheet,onView}){
  const cur=data.currency,st=loanState(L),isOD=L.kind==="od",isFx=L.kind==="flexi",noEmi=isOD||isFx,fx=st.fx,lent=L.direction==="lent",K=LOAN_KINDS[L.kind];
  const tabOf=x=>({details:"overview",flow:"trail",reinvest:"trail",history:"payments",docs:"files"}[x]||x);const[tab,sTab0]=useState(tabOf(initTab||"details"));const sTab=x=>{const k=tabOf(x);if(k==="schedule")sBrk(true);sTab0(k)};const[open,sOpen]=useState(false);useNavAction("Manage loan",()=>sOpen(true));const[sheet,sSheet]=useState(initSheet||null);const[yr,sYr]=useState(new Date().getFullYear());
  const[brk,sBrk]=useState(false);const[del,sDel]=useState(false);const[tip,sTip]=useState(true);const docRef=useRef(null);
  const list=data.loanTracker||[];
  const upd=(patch,extra)=>persist({loanTracker:list.map(x=>x.id===L.id?{...x,...patch}:x),...(extra||{})});
  const addExp=(exp)=>exp?{expenses:[exp,...(data.expenses||[])].sort((a,b)=>b.date-a.date)}:{};
  const pays=new Map((L.payments||[]).map(p=>[p.n,p]));
  const words=lent?{paid:"received till date",rem:"Left to receive",next:"Next instalment",none:"No payments received yet."}:{paid:"paid till date",rem:"Remaining Amount",next:"Next EMI",none:"No payments made for this loan yet."};
  const doPay=(p,pw,fund)=>{const r0=st.rows.find(x=>x.n===p.n),extra=r0&&p.amount>r0.emi+0.005?lnR2(p.amount-r0.emi):0,pay=extra?{...p,amount:r0.emi}:p,ppId="pp_"+uid();const exp=lnMakeExpense(data,L,p.amount,pw,p.date,`EMI ${p.n}/${st.rows.length} · ${L.purpose||K.l}`);
    const emiPart=lnR2(p.amount-extra),sc=r0&&r0.emi>0?Math.min(1,emiPart/r0.emi):0,ff=fund?ffFromPay(data,L,fund,p.amount,p.date,{int:r0?lnR2(r0.interest*sc):0,prin:r0?lnR2(emiPart-r0.interest*sc):emiPart},{k:"pay",lid:L.id,n:p.n},extra?{amt:extra,ref:{k:"pre",lid:L.id,id:ppId}}:null):null;
    upd({payments:[...(L.payments||[]),{...pay,expenseId:exp?exp.id:null}],...(extra?{prepayments:[...(L.prepayments||[]),{id:ppId,date:p.date,amount:extra,mode:"tenure"}]}:{})},{...addExp(exp),...(ff||{})});sSheet(null)};
  const undo=(n)=>{const p=pays.get(n);if(!p)return;const extra=p.expenseId?{expenses:(data.expenses||[]).filter(e=>e.id!==p.expenseId)}:{};upd({payments:(L.payments||[]).filter(x=>x.n!==n),closedAt:null,foreclosure:null},{...extra,...ffDropRefs(data,r=>r.k==="pay"&&r.lid===L.id&&r.n===n)})};
  const doPre=(p,pw,fund)=>{const exp=lnMakeExpense(data,L,lnR2(p.amount+(p.charge||0)),pw,p.date,"Part payment · "+(L.purpose||K.l));const ff=fund?ffFromPay(data,L,fund,p.amount,p.date,{prin:p.amount},{k:"pre",lid:L.id,id:p.id}):null;upd({prepayments:[...(L.prepayments||[]),{...p,expenseId:exp?exp.id:null}]},{...addExp(exp),...(ff||{})});sSheet(null)};
  const doFore=(f,pw,fund)=>{const exp=lnMakeExpense(data,L,f.total,pw,f.date,"Foreclosure · "+(L.purpose||K.l)),ppId="pp_"+uid();const ff=fund?ffFromPay(data,L,fund,f.total,f.date,{prin:f.outstanding,int:f.interest||0,fee:f.charge},{k:"pre",lid:L.id,id:ppId}):null;upd({prepayments:[...(L.prepayments||[]),{id:ppId,date:f.date,amount:f.outstanding,mode:"tenure",foreclosure:true,expenseId:exp?exp.id:null}],closedAt:f.date,foreclosure:f},{...addExp(exp),...(ff||{})});sSheet(null)};
  const doFx=(tx,pw,fund)=>{const exp=tx.kind==="repay"&&!lent?lnMakeExpense(data,L,tx.amount,pw,tx.date,(tx.settle?"Loan settled · ":"Repayment · ")+(L.purpose||K.l)):null;
    let ff=null;if(fund&&tx.kind==="repay"&&!lent){let parts;if(tx.settle){const at=loanFlexi(L,Math.max(lnDay(tx.date),lnDay(L.sanction||tx.date)));parts={int:lnR2(at.U+at.accruing),prin:at.P}}else parts={int:tx.toInt||0,prin:tx.toPrin||0};ff=ffFromPay(data,L,fund,tx.amount,tx.date,parts,{k:"fx",lid:L.id,id:tx.id})}
    upd({fxTxns:[...(L.fxTxns||[]),{...tx,expenseId:exp?exp.id:null}],...(tx.settle?{closedAt:tx.date}:{})},{...addExp(exp),...(ff||{})});sSheet(null)};
  const delFx=(id)=>{const x=(L.fxTxns||[]).find(q=>q.id===id);if(!x)return;upd({fxTxns:(L.fxTxns||[]).filter(q=>q.id!==id),...(x.settle?{closedAt:null}:{})},{...(x.expenseId?{expenses:(data.expenses||[]).filter(e=>e.id!==x.expenseId)}:{}),...ffDropRefs(data,r=>r.k==="fx"&&r.lid===L.id&&r.id===id)})};
  const doOd=(tx,fund)=>{const ff=fund&&tx.kind==="repay"?ffFromPay(data,L,fund,tx.amount,tx.date,{int:tx.interest||0,prin:tx.prin!=null?tx.prin:lnR2(tx.amount-(tx.interest||0))},{k:"od",lid:L.id,id:tx.id}):null;upd({odTxns:[tx,...(L.odTxns||[])],principal:Math.max(0,lnR2((L.principal||0)+(tx.kind==="draw"?tx.amount:-(tx.prin!=null?tx.prin:tx.amount))))},ff||undefined);sSheet(null)};
  const doRate=(ch)=>{upd({rateChanges:[...(L.rateChanges||[]).filter(x=>lnDay(x.date)!==lnDay(ch.date)),ch]});sSheet(null)};
  const delRate=(id)=>upd({rateChanges:(L.rateChanges||[]).filter(x=>x.id!==id)});
  const delPre=(id)=>{const p=(L.prepayments||[]).find(x=>x.id===id);upd({prepayments:(L.prepayments||[]).filter(x=>x.id!==id)},{...(p&&p.expenseId?{expenses:(data.expenses||[]).filter(e=>e.id!==p.expenseId)}:{}),...ffDropRefs(data,r=>r.k==="pre"&&r.lid===L.id&&r.id===id)})};
  const kv=(k,v,key)=>o("div",{key:key||k,className:"f jb",style:{padding:"9px 0",borderBottom:`1px solid ${c.brs}`,gap:12},children:[t("span",{style:{fontSize:13,color:c.td},children:k}),t("span",{style:{fontSize:13,color:c.tx,textAlign:"right"},children:v})]});
  const tabs=[["overview","Overview"],["schedule","Schedule"],["trail","Money trail"],["payments","Payments"],["files","Files"],["activity","Activity"]].filter(([k])=>!(isOD&&k==="payments")&&!(lent&&k==="trail"));
  // ---- reinvestments (holdings in data.investments with loanId === L.id) ----
  const ri=riLoanSummary(data,L);
  const invs=data.investments||[];
  const updInv=(id,patch)=>persist({investments:invs.map(x=>x.id===id?{...x,...patch}:x)});
  const riFind=id=>invs.find(x=>x.id===id);
  // Latest value update becomes the holding's current value; with none left it falls back to invested.
  const withLog=(inv,log)=>{const last=[...log].sort((a,b)=>b.date-a.date)[0];return{valueLog:log,current:last?last.value:null}};
  const riSaveEntry=(inv,kind,e)=>{if(kind==="pay"){const ps=inv.payouts||[];updInv(inv.id,{payouts:ps.some(x=>x.id===e.id)?ps.map(x=>x.id===e.id?e:x):[...ps,e]})}else{const vs=inv.valueLog||[];updInv(inv.id,withLog(inv,vs.some(x=>x.id===e.id)?vs.map(x=>x.id===e.id?e:x):[...vs,e]))}sSheet({k:"ri",id:inv.id})};
  const riDelEntry=(inv,kind,e)=>{if(kind==="pay")updInv(inv.id,{payouts:(inv.payouts||[]).filter(x=>x.id!==e.id)});else updInv(inv.id,withLog(inv,(inv.valueLog||[]).filter(x=>x.id!==e.id)));sSheet({k:"ri",id:inv.id})};
  const riRow=({inv,s},i)=>{const tp=invType(inv.type),good=s.net>=0;return t("button",{key:inv.id,onClick:()=>sSheet({k:"ri",id:inv.id}),className:"w100 act98 trt",style:{display:"block",padding:"12px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
    o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{width:36,height:36,borderRadius:10,background:tp.color+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0},children:inv.emoji||tp.emoji}),o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontSize:14,color:c.tx,fontWeight:500},children:inv.name}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:`${tp.label} · ${fs(s.P,cur)} on ${lnFmtD(inv.startDate||inv.createdAt)}`})]})]}),
      o("div",{className:"tr",style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx},children:fm(s.value,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:s.payouts>0?"+ "+fm(s.payouts,cur)+" paid out":s.closed?"exit value":"value"})]})]}),
    o("div",{className:"f ia fw",style:{gap:6,marginTop:8},children:[riMarket(inv.type)?t(LnPill,{col:s.ret>=0?c.mt:c.co,children:`${s.closed?"Realised":"Unrealised"} ${riSigned(s.ret,cur)}${s.pnlPct!=null?" · "+(s.pnlPct>=0?"+":"−")+Math.abs(s.pnlPct).toFixed(1)+"%":""}`}):t(LnPill,{col:s.annual==null?c.tm:s.annual>=lnCurRate(L)?c.mt:c.co,children:s.annual==null?"Too early for a yearly %":`${riPct(s.annual)} vs ${riPct(L.rate||0)} / yr`}),t(LnPill,{col:good?c.mt:c.co,children:(good?"Ahead ":"Behind ")+fm(Math.abs(s.net),cur)})]})]})};
  const riTab=o(Fragment,{children:[
    t(ZjLoanCard,{data,loanId:L.id,onItem:onView&&(it=>ffGoAuto({src:"zj",zj:{sym:it.sym||null}},onView))}),
    t(RiDupCard,{data,loanId:L.id,onOpen:inv=>sSheet({k:"ri",id:inv.id}),onNotSame:inv=>updInv(inv.id,{zjSame:false})}),
    (ri.items.length>0||ri.trade!==0)&&riSummaryCard(ri,cur,null,()=>sTab("flow")),
    lnCard([
      o("div",{key:"h",className:"f ia jb",style:{marginBottom:6},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Reinvestments"}),t("button",{onClick:()=>sSheet({k:"riAdd"}),"aria-label":"Add reinvestment",className:"act90 trt",style:{width:30,height:30,borderRadius:15,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:18,lineHeight:1},children:"+"})]}),
      ri.items.length===0&&o("div",{key:"e",style:{textAlign:"center",color:c.td,fontSize:12.5,lineHeight:1.5,padding:"6px 0 10px"},children:[t("div",{style:{color:c.tx,fontWeight:600,marginBottom:4},children:"Reinvested this loan?"}),"Add where the money went (bonds, SGB, FD, funds, stocks…). Log payouts and value updates over time and see if it earns more than the "+riPct(lnCurRate(L))+" this loan charges."]}),
      ...ri.items.map(riRow),
      o("div",{key:"b",className:"f",style:{gap:8,marginTop:12},children:[lnBtn("+ Add reinvestment",()=>sSheet({k:"riAdd"}),ri.items.length===0,{fontSize:13,padding:"11px 0"}),invs.some(i=>!i.loanId)&&lnBtn("🔗 Link existing",()=>sSheet({k:"riLink"}),false,{fontSize:13,padding:"11px 0"})]}),
      t("div",{key:"s",style:{fontSize:12,color:c.tm,textAlign:"center",marginTop:8},children:"These also appear in My Investments. Edits on either screen stay in sync."})
    ])
  ]});
  // ---- where the loan's money went (its own tab; the Reinvestments tab opens from the entries) ----
  const flowPool=lent?null:ffPools(data).find(p=>p.id===L.id);
  const flowTab=flowPool?t(FfPanel,{data,persist,pool:flowPool,onView,onOpenInvest:r=>{sTab("reinvest");sSheet({k:"ri",id:r.h.id})}}):null;
  const last=st.rows[st.rows.length-1];
  // ---- tab bodies ----
  const detailsTab=lnCard([
    kv("Description",L.desc||"N/A"),kv("Other charges",fm(L.charges||0,cur)),
    kv("Loan type",K.l),kv("Sanction / first disbursal",lnFmtD(L.sanction)),
    !noEmi&&kv("First EMI date",lnFmtD(L.emiStart)),
    !noEmi&&kv("Last installment",last?lnFmtD(last.due):"—"),
    !noEmi&&kv("Monthly EMI",fm((st.next||st.rows[0]||{emi:0}).emi,cur)),
    !noEmi&&kv("Total interest",fm(st.interestTotal,cur)),
    !noEmi&&kv("Total payable",fm(st.totalPayable,cur)),
    isFx&&kv("Interest method","Simple · charged monthly"),isFx&&kv("Repayment style",lnStyleName(L.repayMode)+(L.repayMode&&L.repayMode!=="int"&&L.repayPrin>0?" · "+fm(L.repayPrin,cur)+" principal / month":"")),isFx&&kv("Total borrowed",fm(fx.borrowed,cur)),isFx&&kv("Interest charged so far",fm(fx.interestTotal,cur)),isFx&&kv("Repaid so far",fm(fx.paidAmt,cur)),
    isOD&&kv("OD limit",fm(L.limit||0,cur)),isOD&&kv("Interest this month (est.)",fm(st.monthlyInt,cur)),
    kv("Reminder",noEmi||lent?"—":(L.remindDays>0?L.remindDays+" day(s) before":"Off"))
  ].filter(Boolean));
  const histTab=isFx?(()=>{
    const cyc=fx.cycles,MN=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
    const stc=x=>x==="partial"?c.sk:x==="none"?c.tm:LN_ST[x].c(),stl=x=>x==="partial"?"Partly paid":x==="none"?"No interest":LN_ST[x].l;
    const months=Array.from({length:12},(_,m)=>{const r=cyc.find(q=>{const d=new Date(q.to);return d.getFullYear()===yr&&d.getMonth()===m});return r?{r,s:r.st}:null});
    const yrRows=cyc.filter(q=>new Date(q.to).getFullYear()===yr);
    const charged=lnR2(cyc.filter(q=>!q.pending).reduce((a,q)=>a+q.interest,0)),paidI=lnR2(cyc.filter(q=>!q.pending).reduce((a,q)=>a+q.ipaid,0));
    return o(Fragment,{children:[
      lnCard([
        o("div",{key:"s",className:"f jb",style:{gap:8},children:[
          o("div",{className:"tl",children:[t("div",{style:{fontSize:12,color:c.tm},children:"Interest charged"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.tx,marginTop:2},children:fm(charged,cur)})]}),
          o("div",{className:"tl",children:[t("div",{style:{fontSize:12,color:c.tm},children:"Interest paid"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.mt,marginTop:2},children:fm(paidI,cur)})]}),
          o("div",{className:"tr",style:{textAlign:"right"},children:[t("div",{style:{fontSize:12,color:c.tm},children:"Interest unpaid"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:fx.U>0.005?c.ro:c.tx,marginTop:2},children:fm(fx.U,cur)})]})
        ]})
      ]),
      lnCard([
        o("div",{key:"h",className:"f ia jb",style:{marginBottom:14},children:[t("button",{onClick:()=>sYr(y=>y-1),className:"act90 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:18,padding:"0 10px"},children:"‹"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx},children:String(yr)}),t("button",{onClick:()=>sYr(y=>y+1),className:"act90 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:18,padding:"0 10px"},children:"›"})]}),
        t("div",{key:"g",style:{display:"grid",gridTemplateColumns:"repeat(6,minmax(0,1fr))",gap:"14px 4px",textAlign:"center"},children:months.map((m,i)=>o("div",{key:i,children:[t("div",{style:{width:16,height:16,borderRadius:8,margin:"0 auto 4px",background:m&&(m.s==="ontime"||m.s==="delayed"||m.s==="partial")?stc(m.s):"transparent",border:m?`2px solid ${stc(m.s)}`:`2px solid ${c.brs}`,opacity:m?1:.5}}),t("div",{style:{fontSize:12,color:c.td},children:MN[i]})]}))}),
        o("div",{key:"l",className:"f ia jc fw",style:{gap:12,marginTop:16,fontSize:12,color:c.tm},children:["ontime","delayed","partial","overdue"].map(k=>o("span",{key:k,className:"f ia",style:{gap:5},children:[t("span",{style:{width:9,height:9,borderRadius:5,background:k==="overdue"?"transparent":stc(k),border:`2px solid ${stc(k)}`}}),stl(k)]}))})
      ]),
      yrRows.length>0&&lnCard(yrRows.map((q,i)=>{const pend=q.pending,rem=lnR2(q.interest-q.ipaid),per=new Date(q.to-864e5);
        return o("div",{key:q.n,className:"f ia jb",style:{padding:"9px 0",borderBottom:i===yrRows.length-1?"none":`1px solid ${c.brs}`,gap:8},children:[
          o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:`${MN[per.getMonth()]} ${per.getFullYear()} · ${pend?"charges on":"due"} ${lnFmtD(q.to)}`}),t("div",{style:{fontSize:12,color:pend?c.td:stc(q.st)},children:(pend?"Accruing":stl(q.st))+(q.st==="partial"?` · ${fm(q.ipaid,cur)} paid`:"")+(q.draw>0?` · +${fm(q.draw,cur)} drawn`:"")}),t("div",{style:{fontSize:12,color:c.tm},children:`Principal ${fm(q.open,cur)} → ${fm(q.close,cur)}`+(q.paid>0?` · repaid ${fm(q.paid,cur)}`:"")})]}),
          o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:pend?c.gd:c.tx},children:fm(q.interest,cur)}),
            !pend&&!st.closed&&rem>0.005&&t("button",{onClick:()=>sSheet({k:"fx",kind:"repay",cycle:q}),className:"act95 trt",style:{background:c.ac+"22",border:`1px solid ${c.ac}`,borderRadius:8,color:c.tx,fontSize:12,padding:"4px 8px"},children:lent?"Received":(L.repayMode&&L.repayMode!=="int"?"Record":"Mark paid")})]})]})})),
      yrRows.length===0&&t("div",{style:{textAlign:"center",color:c.tm,fontSize:12.5,padding:"8px 0"},children:"No interest cycles fall in "+yr}),
      t("div",{style:{fontSize:12,color:c.tm,textAlign:"center",marginBottom:8,lineHeight:1.45},children:"Interest = principal owed × rate ÷ 12, weighted by days, charged at the end of each monthly cycle and never added to the principal. Tap Mark paid / Record to enter what you actually paid and split it between interest and principal."})
    ]});
  })():(()=>{
    const months=Array.from({length:12},(_,m)=>{const r=st.rows.find(x=>{const d=new Date(x.due);return d.getFullYear()===yr&&d.getMonth()===m});return r?{r,s:lnPayStatus(L,r,pays.get(r.n))}:null});
    const yrRows=st.rows.filter(x=>new Date(x.due).getFullYear()===yr);
    return o(Fragment,{children:[
      lnCard([
        o("div",{key:"h",className:"f ia jb",style:{marginBottom:14},children:[t("button",{onClick:()=>sYr(y=>y-1),className:"act90 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:18,padding:"0 10px"},children:"‹"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx},children:String(yr)}),t("button",{onClick:()=>sYr(y=>y+1),className:"act90 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:18,padding:"0 10px"},children:"›"})]}),
        t("div",{key:"g",style:{display:"grid",gridTemplateColumns:"repeat(6,minmax(0,1fr))",gap:"14px 4px",textAlign:"center"},children:months.map((m,i)=>o("div",{key:i,children:[t("div",{style:{width:16,height:16,borderRadius:8,margin:"0 auto 4px",background:m&&m.s!=="overdue"?LN_ST[m.s].c():"transparent",border:m?`2px solid ${LN_ST[m.s].c()}`:`2px solid ${c.brs}`,opacity:m?1:.5}}),t("div",{style:{fontSize:12,color:c.td},children:["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"][i]})]}))}),
        o("div",{key:"l",className:"f ia jc",style:{gap:14,marginTop:16,fontSize:12,color:c.tm},children:["ontime","delayed","overdue"].map(k=>o("span",{key:k,className:"f ia",style:{gap:5},children:[t("span",{style:{width:9,height:9,borderRadius:5,background:k==="overdue"?"transparent":LN_ST[k].c(),border:`2px solid ${LN_ST[k].c()}`}}),LN_ST[k].l]}))})
      ]),
      yrRows.length>0&&lnCard(yrRows.map((r,i)=>{const p=pays.get(r.n),s=lnPayStatus(L,r,p);return o("div",{key:r.n,className:"f ia jb",style:{padding:"9px 0",borderBottom:i===yrRows.length-1?"none":`1px solid ${c.brs}`,gap:8},children:[
        o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:`#${r.n} · ${lnFmtD(r.due)}`}),t("div",{style:{fontSize:12,color:LN_ST[s].c()},children:LN_ST[s].l+(p?` · ${p.auto?"auto":lnFmtD(p.date)}`:"")})]}),
        o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(p?p.amount:r.emi,cur)}),
          p?t("button",{onClick:()=>undo(r.n),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.tm,fontSize:12,padding:"4px 8px"},children:"Undo"}):t("button",{onClick:()=>sSheet({k:"pay",row:r}),className:"act95 trt",style:{background:c.ac+"22",border:`1px solid ${c.ac}`,borderRadius:8,color:c.tx,fontSize:12,padding:"4px 8px"},children:lent?"Received":"Mark paid"})]})]})})),
      yrRows.length===0&&t("div",{style:{textAlign:"center",color:c.tm,fontSize:12.5,padding:"8px 0"},children:"No EMIs fall in "+yr})
    ]});
  })();
  const addDoc=async(file)=>{if(!file)return;if(file.size>10*1024*1024){alert("File is larger than 10 MB.");return}const id="lndoc_"+uid();try{await idbPutFile(id,file);upd({docs:[...(L.docs||[]),{id,name:file.name,size:file.size,type:file.type}]})}catch(e){alert("Couldn't save the file: "+(e&&e.message||e))}};
  const docsTab=lnCard([
    (L.docs||[]).length===0&&o("div",{key:"e",style:{textAlign:"center",color:c.td,fontSize:12.5,lineHeight:1.5,padding:"6px 0 12px"},children:[t("div",{style:{color:c.tx,fontWeight:600,marginBottom:4},children:"No documents for this loan"}),"Upload sanction letters, statements or agreements. Avoid sensitive IDs like Aadhaar or PAN."]}),
    ...(L.docs||[]).map(d=>o("div",{key:d.id,className:"f ia jb",style:{padding:"9px 0",borderBottom:`1px solid ${c.brs}`,gap:8},children:[t("button",{onClick:()=>idbOpenFile(d.id),className:"f1 tl tru act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:13,padding:0,minWidth:0},children:"📄 "+d.name}),t("button",{onClick:()=>{idbDelFile(d.id);upd({docs:(L.docs||[]).filter(x=>x.id!==d.id)})},"aria-label":"Delete document",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16},children:"×"})]})),
    t("input",{key:"f",ref:docRef,type:"file",style:{display:"none"},accept:".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png,.txt",onChange:e=>{const f=e.target.files&&e.target.files[0];e.target.value="";addDoc(f)}}),
    t("button",{key:"u",onClick:()=>docRef.current&&docRef.current.click(),className:"w100 act95 trt",style:{marginTop:12,padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:10,color:c.tx,fontSize:13},children:"⬆ Upload"}),
    t("div",{key:"s",style:{fontSize:12,color:c.tm,textAlign:"center",marginTop:8},children:"PDF, DOC, XLS, JPG, PNG, TXT · up to 10 MB · stored on this device (not included in backups)"})
  ].filter(Boolean));
  const actTab=o(Fragment,{children:[
    lnCard([
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:8},children:isOD?"Withdrawals & repayments":isFx?"Drawdowns & repayments":"Disbursements"}),
      !isOD&&o("div",{key:"d",className:"f ia jb",style:{padding:"8px 0"},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:lnFmtD(L.sanction)}),t("div",{style:{fontSize:12,color:c.tm},children:"Initial disbursement created automatically"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(L.principal,cur)})]}),
      ...(isOD?(L.odTxns||[]):[]).map(x=>o("div",{key:x.id,className:"f ia jb",style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:(x.kind==="draw"?"Withdrawal · ":"Repayment · ")+lnFmtD(x.date)}),lnTxNote(x,cur)&&t("div",{style:{fontSize:12,color:c.tm},children:lnTxNote(x,cur)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:x.kind==="draw"?c.ro:c.mt},children:(x.kind==="draw"?"+":"−")+fm(x.amount,cur)})]})),
      ...(isFx?[...(L.fxTxns||[])].sort((a,b)=>b.date-a.date):[]).map(x=>o("div",{key:x.id,className:"f ia jb",style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`,gap:8},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:(x.settle?"Settled & closed · ":x.kind==="draw"?"Drawdown · ":"Repayment · ")+lnFmtD(x.date)}),lnTxNote(x,cur)&&t("div",{style:{fontSize:12,color:c.tm},children:lnTxNote(x,cur)})]}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:x.kind==="draw"?c.ro:c.mt},children:(x.kind==="draw"?"+":"−")+fm(x.amount,cur)}),t("button",{onClick:()=>delFx(x.id),"aria-label":"Delete entry",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:14},children:"🗑"})]})]})),
      isOD&&!(L.odTxns||[]).length&&t("div",{key:"n",style:{fontSize:12,color:c.tm,padding:"6px 0"},children:"No activity yet."}),
      !isOD&&o("div",{key:"tt",className:"f ia jb",style:{paddingTop:8,borderTop:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:13,color:c.td},children:"Total Disbursed"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(isFx?fx.borrowed:L.principal,cur)})]})
    ]),
    lnCard([
      o("div",{key:"h",className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Interest Rate"}),!st.closed&&t("button",{onClick:()=>sSheet({k:"rate"}),"aria-label":"Change interest rate",className:"act90 trt",style:{width:30,height:30,borderRadius:15,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:18,lineHeight:1},children:"+"})]}),
      o("div",{key:"o",className:"f ia jb",style:{padding:"8px 0"},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:lnFmtD(L.sanction)}),t("div",{style:{fontSize:12,color:c.tm},children:"Opening rate"})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:(L.rate||0).toFixed(2)+"%"})]}),
      ...(()=>{let prev=L.rate||0;return lnRateList(L).map(x=>{const up=x.rate>prev,dn=x.rate<prev;prev=x.rate;return o("div",{key:x.id,className:"f ia jb",style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`,gap:8},children:[o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:lnFmtD(x.date)+(lnDay(x.date)>lnDay(Date.now())?" · upcoming":"")}),t("div",{className:"tru",style:{fontSize:12,color:c.tm},children:(noEmi?"Rate change":x.mode==="emi"?"Kept tenure, EMI changed":"Kept EMI, tenure changed")+(x.note?" · "+x.note:"")})]}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:up?c.ro:dn?c.mt:c.tx},children:(up?"▲ ":dn?"▼ ":"")+Number(x.rate).toFixed(2)+"%"}),t("button",{onClick:()=>delRate(x.id),"aria-label":"Remove rate change",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16},children:"×"})]})]})})})(),
      !(L.rateChanges||[]).length&&t("div",{key:"n",style:{textAlign:"center",color:c.tm,fontSize:12,lineHeight:1.45,padding:"8px 0"},children:"Floating rate? Tap + whenever your lender resets it and the loan is recalculated from that date."})
    ]),
    !noEmi&&lnCard([
      o("div",{key:"h",className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Part Payments"}),!st.closed&&t("button",{onClick:()=>sSheet({k:"pre"}),"aria-label":"Add part payment",className:"act90 trt",style:{width:30,height:30,borderRadius:15,border:"none",background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:18,lineHeight:1},children:"+"})]}),
      ...(L.prepayments||[]).map(p=>o("div",{key:p.id,className:"f ia jb",style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`,gap:8},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.tx},children:(p.foreclosure?"Foreclosure · ":"")+lnFmtD(p.date)}),t("div",{style:{fontSize:12,color:c.tm},children:p.foreclosure?"Loan closed":(p.mode==="emi"?"Reduced EMI":"Reduced tenure")})]}),o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.mt},children:fm(p.amount,cur)}),t("button",{onClick:()=>delPre(p.id),"aria-label":"Remove",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16},children:"×"})]})]})),
      !(L.prepayments||[]).length&&t("div",{key:"n",style:{textAlign:"center",color:c.tm,fontSize:12,lineHeight:1.45,padding:"8px 0"},children:"No part payments. Extra payments made toward this loan will appear here."})
    ])
  ]});
  // ---- amortization table (inside Loan Breakdown) ----
  const breakdown=lnCard([
    t("button",{key:"b",onClick:()=>sBrk(v=>!v),className:"w100 f ia jb act99 trt",style:{background:"transparent",border:"none",color:"inherit",padding:0},children:[o("span",{className:"f ia",style:{gap:10,fontSize:14,color:c.tx},children:["▦","Loan Breakdown"]}),t("span",{style:{color:c.tm,transform:brk?"rotate(180deg)":"none",transition:"transform .2s"},children:"▾"})]}),
    brk&&!noEmi&&o("div",{key:"x",style:{marginTop:12},children:[
      (()=>{const pi=st.rows.reduce((a,r)=>a+r.principal,0),it=st.interestTotal,tot=pi+it||1;return o("div",{children:[o("div",{className:"f",style:{height:10,borderRadius:5,overflow:"hidden",marginBottom:8},children:[t("div",{style:{width:pi/tot*100+"%",background:c.mt}}),t("div",{style:{flex:1,background:c.gd}})]}),o("div",{className:"f jb",style:{fontSize:12,color:c.td,marginBottom:12},children:[o("span",{children:[t("span",{style:{color:c.mt},children:"● "}),"Principal "+fm(pi,cur)]}),o("span",{children:[t("span",{style:{color:c.gd},children:"● "}),"Interest "+fm(it,cur)]})]})]})})(),
      t("div",{style:{overflowX:"auto",WebkitOverflowScrolling:"touch"},children:o("table",{style:{width:"100%",minWidth:440,borderCollapse:"collapse",fontSize:12},children:[
        t("thead",{children:o("tr",{children:["#","Due","EMI","Principal","Interest","Balance"].map((h,i)=>t("th",{key:h,style:{textAlign:i>1?"right":"left",padding:"6px 6px",color:c.tm,fontWeight:500,fontFamily:'var(--nf)',fontSize:12,borderBottom:`1px solid ${c.brs}`},children:h}))})}),
        t("tbody",{children:st.rows.map(r=>{const p=pays.get(r.n),s=lnPayStatus(L,r,p);return o("tr",{key:r.n,onClick:()=>{if(!p&&!st.closed)sSheet({k:"pay",row:r})},style:{cursor:p?"default":"pointer",background:s==="overdue"?c.ro+"14":"transparent"},children:[
          o("td",{style:{padding:"7px 6px",color:LN_ST[s].c()},children:[p?"✓ ":"",r.n]}),t("td",{style:{padding:"7px 6px",color:c.td},children:lnFmtD(r.due)}),
          t("td",{style:{padding:"7px 6px",textAlign:"right",color:c.tx},children:fm(r.emi,cur).replace(cur,"")}),t("td",{style:{padding:"7px 6px",textAlign:"right",color:c.td},children:fm(r.principal,cur).replace(cur,"")}),t("td",{style:{padding:"7px 6px",textAlign:"right",color:c.td},children:fm(r.interest,cur).replace(cur,"")}),t("td",{style:{padding:"7px 6px",textAlign:"right",color:c.td},children:fm(r.balance,cur).replace(cur,"")})]})})})
      ]})}),
      t("div",{style:{fontSize:12,color:c.tm,marginTop:8},children:"Tap an unpaid row to record that EMI. Amounts in "+cur+"."})
    ]}),
    brk&&isFx&&t("div",{key:"y2",style:{marginTop:12,fontSize:12.5,color:c.td,lineHeight:1.5},children:`At today's principal of ${fm(fx.P,cur)}, about ${fm(fx.monthlyInt,cur)} of interest is charged each month. Repaying early cuts the next charge straight away.`}),
    brk&&isOD&&t("div",{key:"y",style:{marginTop:12,fontSize:12.5,color:c.td,lineHeight:1.5},children:`Interest is charged only on the amount you use — about ${fm(st.monthlyInt,cur)} a month at today's balance.`})
  ].filter(Boolean));
  // ---- manage actions ----
  const actions=[
    !noEmi&&!st.closed&&{e:"✅",l:lent?"Record payment received":"Record EMI payment",s:"Mark an installment as paid",f:()=>sSheet({k:"pay"})},
    !st.closed&&{e:"📈",l:"Change interest rate",q:"Rate",s:"Floating rate reset — recalculates from a date you pick",f:()=>sSheet({k:"rate"})},
    !noEmi&&!st.closed&&{e:"💰",l:"Part payment",q:"Prepay",s:"See interest saved before you commit",f:()=>sSheet({k:"pre"})},
    !noEmi&&!st.closed&&{e:"🏁",l:"Foreclose loan",q:"Close",s:"Close it today with one payment",f:()=>sSheet({k:"fore"})},
    isFx&&!st.closed&&{e:"⬆️",l:lent?"Record payment received":"Add repayment",s:"Edit the amount and split it between interest and principal",f:()=>sSheet({k:"fx",kind:"repay"})},
    isFx&&!st.closed&&{e:"⬇️",l:"Add drawdown",q:"Draw more",s:"Borrow more on this loan",f:()=>sSheet({k:"fx",kind:"draw"})},
    isFx&&!st.closed&&{e:"🏁",l:"Settle & close",q:"Settle",s:"Pay everything due and close the loan",f:()=>sSheet({k:"fx",kind:"settle"})},
    isOD&&{e:"⬇️",l:"Add withdrawal",q:"Withdraw",s:"Money you drew from the limit",f:()=>sSheet({k:"od",kind:"draw"})},
    isOD&&{e:"⬆️",l:"Add repayment",q:"Repay",s:"Money you put back",f:()=>sSheet({k:"od",kind:"repay"})},
    !lent&&{e:"📈",l:"Add reinvestment",s:"Track where this loan's money is invested",f:()=>sSheet({k:"riAdd"})},
    !noEmi&&!lent&&{e:"🔔",l:"EMI reminders",q:"Remind",s:L.remindDays>0?L.remindDays+" day(s) before due date":"Off",f:()=>sSheet({k:"remind"})},
    {e:"📄",l:"Export PDF",s:"Summary and full schedule",f:()=>exportLoanPdf([L],cur,(L.lender||"Loan")+" loan")},
    {e:"📊",l:"Export Excel",s:"Schedule and payment history",f:()=>exportLoanXlsx([L],cur,(L.lender||"Loan")+" loan")},
    {e:"✏️",l:"Edit loan details",s:"Name, purpose, charges, EMI",f:()=>sSheet({k:"edit"})},
    {e:"🗑️",l:"Delete loan",s:"Removes the loan and its schedule",f:()=>sDel(true),danger:true}
  ].filter(Boolean);
  return o("div",{style:{padding:"8px 20px 140px"},children:[
    o("div",{className:"f ia",style:{gap:12,marginBottom:14},children:[t(BB,{onClick:onBack}),o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:21,fontWeight:600,color:c.tx},children:(K.e)+" "+(L.lender||K.l)}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:`${L.loanNo||""} (${lent?"Given":"Taken"})${L.purpose?" · "+L.purpose:""}`})]}),t("button",{onClick:()=>sOpen(true),"aria-label":"Manage loan",className:"act90 trt",style:{marginLeft:"auto",flexShrink:0,height:34,padding:"0 12px",borderRadius:17,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:12.5},children:"⋯ Manage"})]}),
    tip&&t("div",{className:"f ia jb",style:{background:c.sk+"18",border:`1px solid ${c.sk}40`,borderRadius:10,padding:"8px 12px",fontSize:12,color:c.td,marginBottom:12,gap:10},children:[t("span",{children:"Please refer to official bank statements for precise figures."}),t("button",{onClick:()=>sTip(false),className:"act90 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,flexShrink:0},children:"Got it ✕"})]}),
    st.closed&&t("div",{style:{background:c.mt+"22",border:`1px solid ${c.mt}`,borderRadius:10,padding:"9px 12px",fontSize:13,color:c.tx,marginBottom:12,textAlign:"center"},children:"🎉 This loan is closed"+(L.closedAt?" on "+lnFmtD(L.closedAt):"")}),
    // Summary for EMI loans: what's left, how much is paid, and the next EMI with Pay now.
    !noEmi&&o("div",{"data-hero":"loan",className:c.aurora?"au-hero":undefined,style:{background:c.aurora?undefined:`linear-gradient(135deg,${c.ac}1f 0%,${c.sfg} 60%)`,border:c.aurora?undefined:`1px solid ${c.brs}`,borderRadius:22,padding:18,marginBottom:12},children:[
      t("div",{style:{fontSize:13,fontWeight:600,color:c.td},children:`${K.l} · ${lnCurRate(L).toFixed(2)}%${(L.rateChanges||[]).length?" floating":""}`}),
      o("div",{className:"f ib",style:{gap:6,flexWrap:"wrap",marginTop:4},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,letterSpacing:-1,lineHeight:1.15,color:c.tx},children:t(Amt,{v:st.remaining,cu:cur})}),t("span",{style:{fontSize:15,fontWeight:600,color:c.td},children:lent?"to receive":"left to pay"})]}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:`Principal ${fm(st.outstanding,cur)} + interest ${fm(st.interestLeft,cur)} · ${st.remainingN} ${lent?"instalment":"EMI"}${st.remainingN===1?"":"s"} to go`}),
      t("div",{style:{height:6,borderRadius:9,background:c.aurora?"rgba(255,255,255,.22)":c.sf2,marginTop:12,overflow:"hidden"},children:t("div",{style:{width:Math.max(st.progress>0?2:0,st.progress)+"%",height:"100%",borderRadius:9,background:c.aurora?"#fff":c.mt}})}),
      t("div",{style:{fontSize:12,color:c.td,marginTop:6},children:st.paidAmt>0?`${fm(st.paidAmt,cur)} ${words.paid} · ${Math.round(st.progress)}% of ${fm(st.totalPayable,cur)}`:words.none}),
      st.next&&o("div",{className:"f ia jb",style:{marginTop:12,gap:10,padding:"10px 12px",borderRadius:14,background:c.aurora?"rgba(255,255,255,.16)":c.sf2,border:c.aurora?"1px solid rgba(255,255,255,.24)":"none"},children:[
        o("div",{className:"minw0",children:[t("div",{style:{fontSize:12,color:st.overdue.length?c.ro:c.td},children:words.next+" · "+lnFmtD(st.next.due)+(st.overdue.length?` · ${st.overdue.length} overdue`:"")}),t("div",{style:{fontFamily:'var(--nf)',fontSize:17,fontWeight:700,color:c.tx,marginTop:2},children:fm(st.next.emi,cur)})]}),
        t("button",{onClick:()=>sSheet({k:"pay"}),"data-ln":"paynow",className:"act95 trt",style:{flexShrink:0,padding:"9px 16px",borderRadius:999,border:"none",fontSize:13,fontWeight:700,background:c.aurora?"#fff":c.ac,color:c.aurora?"#5B4FE0":(c.onAc||"#0a0a0a")},children:lent?"Mark received":"Pay now"})]})
    ]}),
    noEmi&&o("div",{"data-hero":"loan",className:c.aurora?"au-hero":undefined,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:22,padding:16,marginBottom:12},children:[
      isFx?o(Fragment,{children:[
        t("div",{style:{fontSize:13,color:c.td},children:st.closed?"Settled":"Total due today"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:c.tx,marginTop:2},children:fm(st.outstanding,cur)}),
        !st.closed&&o("div",{style:{marginTop:12,paddingTop:10,borderTop:`1px solid ${c.brs}`},children:[
          kv("Principal owed",fm(fx.P,cur),"fp"),kv("Interest charged, unpaid",fm(fx.U,cur),"fu"),
          kv("Accruing this month",fm(fx.accruing,cur),"fa"),
          fx.nextCharge&&t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.4},children:`Next interest charge on ${lnFmtD(fx.nextCharge)} · about ${fm(fx.monthlyInt,cur)} a month at today's principal.`})
        ]}),
        !st.closed&&o("div",{className:"f",style:{gap:8,marginTop:12},children:[lnBtn(lent?"Received":"Repay",()=>sSheet({k:"fx",kind:"repay"}),true,{padding:"11px 0",fontSize:13}),lnBtn("Draw more",()=>sSheet({k:"fx",kind:"draw"}),false,{padding:"11px 0",fontSize:13})]})
      ]}):isOD?o(Fragment,{children:[t("div",{style:{fontSize:13,color:c.td},children:"Amount used"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:c.tx,marginTop:2},children:fm(st.outstanding,cur)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:`of ${fm(L.limit||0,cur)} limit · ≈ ${fm(st.monthlyInt,cur)} interest / month`})]})
      :o(Fragment,{children:[
        t("div",{style:{fontSize:13,color:c.td},children:words.rem}),t("div",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:c.tx,marginTop:2},children:fm(st.remaining,cur)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Including principal and interest."}),
        st.next&&o("div",{className:"f ia jb",style:{marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[o("div",{className:"tl",children:[t("div",{style:{fontSize:13,color:c.td},children:words.next}),t("div",{style:{fontFamily:'var(--nf)',fontSize:20,color:st.overdue.length?c.ro:c.tx,marginTop:2},children:fm(st.next.emi,cur)})]}),o("div",{className:"tr",style:{textAlign:"right"},children:[t("div",{style:{fontSize:12.5,color:st.overdue.length?c.ro:c.td},children:"📅 "+lnFmtD(st.next.due)}),st.overdue.length>0&&t("div",{style:{fontSize:12,color:c.ro,marginTop:2},children:st.overdue.length+" overdue"})]})]})
      ]})
    ]}),
    // Quick actions; everything else stays in Manage.
    !st.closed&&o("div",{className:"g",style:{gridTemplateColumns:`repeat(${Math.min(5,actions.filter(a=>a.q).slice(0,4).length+1)},minmax(0,1fr))`,gap:6,margin:"4px 0 6px"},children:[...actions.filter(a=>a.q).slice(0,4),{e:"⋯",q:"More",f:()=>sOpen(true)}].map(a=>t("button",{key:a.q,onClick:a.f,"data-ln":"act-"+a.q,className:"act95 trt f fc ia",style:{gap:5,background:"transparent",border:"none",padding:"4px 0",minWidth:0},children:o(Fragment,{children:[t("span",{"aria-hidden":true,className:"f ia jc",style:{width:46,height:46,borderRadius:16,background:c.sfg,boxShadow:cardSh(),fontSize:19},children:a.e}),t("span",{className:"tru",style:{fontSize:12,fontWeight:600,color:c.td,maxWidth:"100%"},children:a.q})]})}))}),
    o("div",{className:"f sx","data-ln":"tabs",style:{gap:4,borderBottom:`1px solid ${c.brs}`,margin:"10px 0 12px",overflowX:"auto"},children:tabs.map(([k,l])=>t("button",{key:k,onClick:()=>sTab(k),"aria-selected":tab===k,role:"tab",className:"act95 trt",style:{flexShrink:0,padding:"10px 12px",background:"transparent",border:"none",borderBottom:`2px solid ${tab===k?c.ac:"transparent"}`,color:tab===k?c.tx:c.td,fontSize:15,fontWeight:600,whiteSpace:"nowrap"},children:l}))}),
    tab==="overview"&&o(Fragment,{children:[
    lnCard([
      o("div",{key:"t",className:"f ia jb",style:{marginBottom:4},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Loan Health"}),o("div",{className:"f ia",style:{gap:6},children:[!st.closed&&t("button",{onClick:()=>sSheet({k:"rate"}),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"📈 Change rate"}),t("button",{onClick:()=>sSheet({k:"edit"}),className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"✏️ Edit"})]})]}),
      kv(isOD?"Amount Used":"Principal Outstanding",fm(isFx?fx.P:st.outstanding,cur)),kv("Interest Rate",lnCurRate(L).toFixed(2)+"% Yearly"),(L.rateChanges||[]).length>0&&kv("Opening Rate",(L.rate||0).toFixed(2)+"% Yearly"),!noEmi&&kv("Remaining Tenure",st.remainingN+" month"+(st.remainingN===1?"":"s"))
    ].filter(Boolean)),
      flowPool&&t(FfLoanLink,{data,pool:flowPool,onTap:()=>sTab("flow")}),
      !lent&&(ri.items.length>0||ri.trade!==0)&&t("button",{onClick:()=>sTab("reinvest"),className:"w100 f ia jb act98 trt",style:{padding:"12px 16px",marginBottom:12,background:c.sfg,border:`1px solid ${(ri.net>=0?c.mt:c.co)}55`,borderRadius:16,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:`📈 ${fm(ri.P,cur)} reinvested`}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:`Earning ${riPct(ri.annual)} vs paying ${riPct(ri.rate)} / yr`})]}),o("div",{className:"tr",style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:ri.net>=0?c.mt:c.co},children:riSigned(ri.net,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:ri.net>=0?"ahead ›":"behind ›"})]})]}),
      !lent&&L.kind!=="friends"&&t(LnCostCard,{L,cur,onEdit:()=>sSheet({k:"edit"})}),
      detailsTab]}),
    tab==="schedule"&&breakdown,
    tab==="trail"&&!lent&&o(Fragment,{children:[flowTab||lnCard([t("div",{key:"n",style:{fontSize:13,color:c.td},children:"Nothing to trace yet for this loan."})]),riTab]}),
    tab==="payments"&&!isOD&&histTab,tab==="files"&&docsTab,tab==="activity"&&actTab,
    open&&t(Sht,{onClose:()=>sOpen(false),children:o(Fragment,{children:[lnSheetTitle("Manage Loan"),...actions.map(a=>t("button",{key:a.l,onClick:()=>{sOpen(false);a.f()},className:"w100 f ia act99 trt",style:{padding:"12px 4px",gap:12,background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left"},children:[t("span",{style:{fontSize:20,width:28,textAlign:"center"},children:a.e}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14,color:a.danger?c.ro:c.tx},children:a.l}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:a.s})]})]}))]})}),
    sheet&&sheet.k==="pay"&&t(LnPaySheet,{L,data,row:sheet.row,onClose:()=>sSheet(null),onSave:doPay}),
    sheet&&sheet.k==="pre"&&t(LnPrepaySheet,{L,data,onClose:()=>sSheet(null),onSave:doPre}),
    sheet&&sheet.k==="rate"&&t(LnRateSheet,{L,data,onClose:()=>sSheet(null),onSave:doRate}),
    sheet&&sheet.k==="fore"&&t(LnForeSheet,{L,data,onClose:()=>sSheet(null),onSave:doFore}),
    sheet&&sheet.k==="remind"&&t(LnRemindSheet,{L,onClose:()=>sSheet(null),onSave:d=>{upd({remindDays:d});sSheet(null)}}),
    sheet&&sheet.k==="edit"&&t(LnEditSheet,{L,data,onClose:()=>sSheet(null),onSave:p=>{upd(p);sSheet(null)}}),
    sheet&&sheet.k==="fx"&&t(LnFxSheet,{L,data,kind:sheet.kind,cycle:sheet.cycle,onClose:()=>sSheet(null),onSave:doFx}),
    sheet&&sheet.k==="od"&&t(LnOdSheet,{L,data,kind:sheet.kind,onClose:()=>sSheet(null),onSave:doOd}),
    sheet&&sheet.k==="riAdd"&&t(RiFormSheet,{L,data,onClose:()=>sSheet(null),onSave:p=>{const id="inv_"+uid();persist({investments:[...invs,{...p,id,loanId:L.id,payouts:[],valueLog:p.valueLog||[],createdAt:Date.now()}]});sTab("reinvest");sSheet({k:"ri",id})}}),
    sheet&&sheet.k==="riLink"&&t(RiLinkSheet,{L,data,onClose:()=>sSheet(null),onLink:id=>{updInv(id,{loanId:L.id});sTab("reinvest");sSheet({k:"ri",id})}}),
    sheet&&sheet.k==="ri"&&riFind(sheet.id)&&t(RiDetailSheet,{L,data,inv:riFind(sheet.id),onClose:()=>sSheet(null),onAct:(a,e)=>sSheet({k:"ri_"+a,id:sheet.id,e}),onSet:p=>updInv(sheet.id,p)}),
    sheet&&sheet.k==="ri_edit"&&riFind(sheet.id)&&t(RiFormSheet,{L,data,inv:riFind(sheet.id),onClose:()=>sSheet({k:"ri",id:sheet.id}),onSave:p=>{updInv(sheet.id,p);sSheet({k:"ri",id:sheet.id})}}),
    sheet&&(sheet.k==="ri_pay"||sheet.k==="ri_val")&&riFind(sheet.id)&&t(RiEntrySheet,{data,inv:riFind(sheet.id),kind:sheet.k==="ri_pay"?"pay":"val",entry:sheet.e,onClose:()=>sSheet({k:"ri",id:sheet.id}),onSave:e=>riSaveEntry(riFind(sheet.id),sheet.k==="ri_pay"?"pay":"val",e),onDelete:()=>riDelEntry(riFind(sheet.id),sheet.k==="ri_pay"?"pay":"val",sheet.e)}),
    sheet&&sheet.k==="ri_del"&&riFind(sheet.id)&&t(Sht,{onClose:()=>sSheet({k:"ri",id:sheet.id}),children:o(Fragment,{children:[lnSheetTitle("Remove this reinvestment?","Unlink keeps it in My Investments but stops comparing it with this loan. Delete removes the holding everywhere, including its payout and value history."),
      o("div",{className:"f fc",style:{gap:8,marginTop:8},children:[lnBtn("Unlink only",()=>{updInv(sheet.id,{loanId:null});sSheet(null)},true),lnBtn("Delete everywhere",()=>{persist({investments:invs.filter(x=>x.id!==sheet.id)});sSheet(null)},false,{color:c.ro}),lnBtn("Cancel",()=>sSheet({k:"ri",id:sheet.id}),false,{border:"none"})]})]})}),
    del&&t(CSht,{onClose:()=>sDel(false),title:"Delete this loan?",subtitle:"The loan, its schedule and payment history are removed. Expenses already logged stay in your spending, and reinvestments stay in My Investments.",onConfirm:()=>{(L.docs||[]).forEach(d=>idbDelFile(d.id));persist({loanTracker:list.filter(x=>x.id!==L.id),...(ri.items.length?{investments:invs.map(x=>x.loanId===L.id?{...x,loanId:null}:x)}:{}),...ffOnLoanDelete(data,L)});sDel(false);onBack()},confirmLabel:"Delete"})
  ]});
}

// --- Loan Tracker home (overview + list + add cards) ---
// True cost of one loan: quoted vs effective rate, one-time costs, and the lender's rules.
function LnCostCard({L,cur,onEdit}){
  const tc=lnTrueCost(L),noE=L.kind==="od"||L.kind==="flexi",has=lnHasRules(L)||L.charges>0,lock=lnLockEnd(L);
  const row=(k,l,v,col,bold)=>o("div",{key:k,className:"f ia jb",style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`,gap:12},children:[
    t("span",{style:{fontSize:13,color:bold?c.tx:c.td,fontWeight:bold?600:400},children:l}),t("span",{style:{fontFamily:'var(--nf)',fontSize:bold?15:13,fontWeight:bold?700:500,color:col||c.tx,textAlign:"right"},children:v})]});
  const pc=x=>(Math.round(x*100)/100)+"%";
  return lnCard([
    o("div",{key:"h",className:"f ia jb",style:{marginBottom:6},children:[t("span",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"True cost"}),
      has&&t("button",{onClick:onEdit,className:"act95 trt",style:{background:"none",border:"none",padding:"4px 0",fontSize:13,fontWeight:600,color:c.ac},children:"Edit"})]}),
    !noE&&row("q","Quoted rate",pc(tc.rate)),
    !noE&&tc.eff!=null&&row("e","Effective rate",pc(tc.eff),tc.eff>tc.rate+0.05?c.gd:null),
    row("i","Interest over the loan",fm(tc.interest,cur)),
    tc.fee>0&&row("f","Processing fee"+(L.feeGst===false?"":" + GST"),fm(tc.fee,cur)),
    tc.insurance>0&&row("n","Insurance",fm(tc.insurance,cur)),
    tc.other>0&&row("o","Other charges",fm(tc.other,cur)),
    row("t","Total cost of borrowing",fm(tc.total,cur),c.co,true),
    lock&&row("l","Lock-in",lnLocked(L)?"until "+lnFmtD(lock):"over",lnLocked(L)?c.gd:c.mt),
    L.forePct>0&&row("fc","Foreclosure charge",pc(L.forePct)+" + GST"),
    L.partPct>0&&row("pp","Part-payment charge",pc(L.partPct)+" + GST"),
    L.partCap>0&&row("cap","Part payments a year",`up to ${pc(L.partCap)} (${fm(L.principal*L.partCap/100,cur)})`),
    !has&&o("div",{key:"x",style:{paddingTop:10,borderTop:`1px solid ${c.brs}`},children:[t("div",{style:{fontSize:13,color:c.td,lineHeight:1.45},children:"Add the processing fee, insurance and lender rules to see what this loan really costs."}),
      t("button",{onClick:onEdit,"data-ln":"addfees",className:"act95 trt",style:{marginTop:10,padding:"9px 14px",borderRadius:999,border:"none",background:c.sf2,color:c.tx,fontSize:13,fontWeight:600},children:"Add fees and rules"})]})
  ].filter(Boolean),{padding:"14px 16px 8px"});
}
function LnSummary(data){
  const loans=data.loanTracker||[],today=lnDay(Date.now());
  const act=loans.map(L=>({L,st:loanState(L)})).filter(x=>!x.st.closed);
  const owe=act.filter(x=>x.L.direction!=="lent"),recv=act.filter(x=>x.L.direction==="lent");
  const sum=(a,f)=>lnR2(a.reduce((s,x)=>s+f(x),0));
  const las=Math.max(0,Number(data.las&&data.las.loan)||0),lasN=las>0?1:0;
  const soon=act.filter(x=>x.st.next&&x.L.direction!=="lent"&&lnDay(x.st.next.due)-today<=30*864e5);
  return{act,owe,recv,las,lasN,totalLoan:lnR2(las+sum(owe,x=>x.L.kind==="od"?(x.L.limit||0):x.L.kind==="flexi"?x.st.fx.borrowed:x.L.principal)),outstanding:lnR2(las+sum(owe,x=>x.st.outstanding)),toReceive:sum(recv,x=>x.st.outstanding),
    upcoming:sum(soon,x=>x.st.next.emi),upcomingN:soon.length,overdueN:act.reduce((s,x)=>s+(x.L.direction==="lent"?0:x.st.overdue.length),0),
    nextAll:act.filter(x=>x.st.next&&x.L.direction!=="lent").sort((a,b)=>a.st.next.due-b.st.next.due)[0]||null};
}
// --- Loan Tracker: dashboard home (Overview) + Loans list + floating Add ---
const lnDur=(months)=>{if(!(months>0))return"0m";const y=Math.floor(months/12),m=months%12;return(y?y+"y":"")+(y&&m?" ":"")+(m?m+"m":"")};
function LnPill({children,col}){return t("span",{style:{fontSize:12,color:col||c.td,background:c.sf2,borderRadius:999,padding:"4px 10px",flexShrink:0},children})}
function LnIncomeSheet({data,persist,onClose}){
  const fp=data.financeProfile||{};const[v,sV]=useState(fp.monthlyIncome?String(fp.monthlyIncome):"");
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Monthly income","Used for your debt-to-income ratio. It's the same income figure as in your finance profile."),
    lnLbl("Monthly take-home ("+data.currency+")"),t("input",{value:v,inputMode:"decimal",autoFocus:true,onChange:e=>sV(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>{const n=parseFloat(v);if(n>0){persist({financeProfile:{...fp,monthlyIncome:n}});onClose()}},parseFloat(v)>0)]})
  ]})});
}
function LnOverview({data,persist,onOpen,onAdd,onView}){
  const cur=data.currency,loans=data.loanTracker||[],sm=LnSummary(data),today=lnDay(Date.now());const[seg,sSeg]=useState("b");
  const[inc,sInc]=useState(()=>{try{return localStorage.getItem("etp-ln-incint")!=="0"}catch{return true}});
  const[sched,sSched]=useState(false);const[incSheet,sIncSheet]=useState(false);const[adv,sAdv]=useState(false);
  const setInc=v=>{sInc(v);try{localStorage.setItem("etp-ln-incint",v?"1":"0")}catch{}};
  const act=sm.act;
  const owe=sm.owe,recv=sm.recv;
  const val=x=>inc?x.st.remaining:x.st.outstanding;
  const youPay=lnR2(sm.las+owe.reduce((a,x)=>a+val(x),0)),youRecv=lnR2(recv.reduce((a,x)=>a+val(x),0));
  // debt-free ETA + progress across loans you owe
  const lastDue=owe.reduce((m,x)=>{const r=x.st.unpaid[x.st.unpaid.length-1];return r&&r.due>m?r.due:m},0);
  const months=lastDue?Math.max(0,Math.round((lastDue-today)/(30.44*864e5))):0;
  const paidAll=owe.reduce((a,x)=>a+x.st.paidAmt,0),totAll=owe.reduce((a,x)=>a+(x.L.kind==="od"?x.st.outstanding:x.st.totalPayable),0);
  const pctDone=totAll>0?Math.round(Math.min(100,paidAll/totAll*100)):0;
  // debt-to-income
  const fp=data.financeProfile||{};
  const emiNow=lnR2(owe.reduce((a,x)=>a+(x.L.kind==="od"?x.st.monthlyInt:(x.st.next?x.st.next.emi:0)),0));
  const income=fp.monthlyIncome>0?fp.monthlyIncome:0;
  const dti=income>0?emiNow/income*100:null;
  const band=dti==null?null:dti<=20?{l:"Healthy",c:c.mt}:dti<=35?{l:"Manageable",c:c.gd}:{l:"High — consider prepaying",c:c.ro};
  // upcoming payments grouped by date
  const rows=[];for(const x of act){if(x.L.kind==="od")continue;const lent=x.L.direction==="lent";for(const r of x.st.unpaid.slice(0,24))rows.push({due:lnDay(r.due),emi:r.emi,lent,id:x.L.id,lender:x.L.lender,n:r.n})}
  const groups=[];for(const r of rows.sort((a,b)=>a.due-b.due)){const key=r.due+(r.lent?"r":"p");let g=groups.find(x=>x.key===key);if(!g){g={key,due:r.due,lent:r.lent,total:0,items:[]};groups.push(g)}g.total+=r.emi;g.items.push(r)}
  groups.sort((a,b)=>a.due-b.due);
  const grpRow=(g,i)=>t("button",{key:g.key+i,onClick:()=>g.items.length===1?onOpen(g.items[0].id):null,className:"w100 f ia jb act98 trt",style:{padding:"11px 0",background:"transparent",border:"none",color:"inherit",textAlign:"left"},children:[o("span",{className:"f ia",style:{gap:10,fontSize:13.5,color:g.due<today?c.ro:c.tx},children:[t("span",{style:{color:g.lent?c.mt:c.co,fontSize:16},children:g.lent?"↙":"↗"}),`${lnFmtD(g.due)} · ${g.items.length} ${g.lent?"Receivable":"Payable"}${g.due<today?" · overdue":""}`]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:fm(g.total,cur)})]});
  // upcoming expenses (recurring, next 30 days)
  const upExp=(data.recurring||[]).filter(r=>r.nextDate&&r.nextDate>=today&&r.nextDate-today<=30*864e5&&!r.stopped).sort((a,b)=>a.nextDate-b.nextDate).slice(0,5);
  // loan mix
  const mixG={Secured:{v:0,col:"#4F8DFD"},Unsecured:{v:0,col:"#F59E0B"},Informal:{v:0,col:"#A78BFA"}},mixK={};
  for(const x of owe){const K=LOAN_KINDS[x.L.kind];mixG[K.g].v+=x.st.outstanding;mixK[x.L.kind]=(mixK[x.L.kind]||0)+x.st.outstanding}
  const mixTot=Object.values(mixG).reduce((a,g)=>a+g.v,0);
  const KCOL={home:"#4F8DFD",vehicle:"#60A5FA",personal:"#F59E0B",cc_emi:"#F97316",od:"#EF4444",friends:"#A78BFA"};
  const card=(children,extra)=>lnCard(children,extra);
  const sect=(x,right)=>o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:x}),right]});
  const pct=v=>mixTot>0?Math.round(v/mixTot*100):0;
  const riAll=loans.filter(L=>L.direction!=="lent").map(L=>({L,sm:riLoanSummary(data,L)})).filter(x=>x.sm.items.length);
  const riTot=f=>lnR2(riAll.reduce((a,x)=>a+f(x.sm),0)),riNet=riTot(x=>x.net);
  if(!loans.length&&!sm.lasN)return o("div",{children:[
    o("div",{style:{textAlign:"center",margin:"26px 0 22px"},children:[t("div",{style:{fontSize:34,marginBottom:8},children:"🏦"}),t("div",{style:{fontFamily:c.hf,fontSize:21,fontWeight:600,color:c.tx},children:"You're all set to begin"}),t("div",{style:{fontSize:12.5,color:c.td,marginTop:6,lineHeight:1.5},children:"Add your existing loan or expense to get started. Tap + Add below."})]}),
    ...[["🏦","Bank Loan","Loans taken from banks",()=>onAdd("pick"),"#4F8DFD"],["🤝","Friends / Family Loan","Track loans with friends & family",()=>onAdd("friends"),"#F0735A"],["🔁","Recurring Expense","Track recurring payments",()=>onView&&onView("recurring"),"#7B8CFF"]].map(([e,tt,s,f,col])=>t("button",{key:tt,onClick:f,className:"w100 f ia jb act98 trt",style:{padding:"14px 16px",marginBottom:10,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,textAlign:"left",color:"inherit"},children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:40,height:40,borderRadius:11,background:col+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:19},children:e}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14.5,color:c.tx,fontWeight:500},children:tt}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:s})]})]}),t("span",{style:{color:c.tm,fontSize:20},children:"+"})]}))
  ]});
  // ---- one hub: hero, due soon, your loans (borrowed / lent / closed), tools, insights ----
  const intLeft=lnR2(owe.reduce((a,x)=>a+(x.st.interestLeft||0),0));
  // Budget loans (money borrowed from future months' budgets) live in Monthly Budget; they're listed here too.
  const bls=(data.budgetLoans||[]).filter(l=>l.status!=="paid").map(l=>Math.max(0,(Number(l.principal)||0)-(l.payments||[]).reduce((a,p)=>a+(Number(p.amount)||0),0))).filter(v=>v>0.5);
  const blTot=lnR2(bls.reduce((a,v)=>a+v,0));
  const segN={b:owe.length+sm.lasN+(bls.length?1:0),l:recv.length,c:loans.filter(L=>loanState(L).closed).length};
  const due=[],seen={};for(const g of groups){if(g.due>today+31*864e5)break;for(const it of g.items){const late=g.due<today;if(seen[it.id]){if(late)seen[it.id].late++;continue}seen[it.id]={...it,due:g.due,late:late?1:0};due.push(seen[it.id])}}
  const ends=st=>st.lastRow&&st.lastRow.due?new Date(st.lastRow.due).toLocaleDateString("en-US",{month:"short",year:"numeric"}):null;
  const shown=loans.filter(L=>{const st=loanState(L);return seg==="c"?st.closed:!st.closed&&(seg==="l"?L.direction==="lent":L.direction!=="lent")}).sort((a,b)=>(b.createdAt||0)-(a.createdAt||0));
  const AU=!!c.aurora,soft=AU?"rgba(255,255,255,.18)":c.sf2,fro=AU?"1px solid rgba(255,255,255,.24)":`1px solid ${c.brs}`;
  const heroTile=(k,l,v,on)=>t("button",{key:k,onClick:on,"data-ln":"tile-"+k,className:"tl act95 trt",style:{minWidth:0,background:soft,border:fro,borderRadius:12,padding:"8px 10px",cursor:on?"pointer":"default"},children:o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:12,color:c.td},children:l}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:c.tx,marginTop:2},children:v})]})});
  const ring=(pc,em)=>t("div",{"aria-hidden":true,className:"f ia jc",style:{width:44,height:44,borderRadius:99,background:pc==null?c.sf2:`conic-gradient(${c.ac} ${Math.min(100,pc)}%,${c.sf2} 0)`,flexShrink:0},children:t("div",{className:"f ia jc",style:{width:34,height:34,borderRadius:99,background:c.sfg,fontSize:pc==null?17:12,fontWeight:700,color:c.tx},children:pc==null?em:Math.round(pc)+"%"})});
  const panel=(children,extra)=>o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${AU?"transparent":c.brs}`,boxShadow:cardSh(),padding:"2px 14px",marginBottom:12,...extra},children});
  const hd=(x,right)=>o("div",{className:"f ia jb",style:{margin:"18px 2px 8px",gap:10},children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:700,color:c.tx},children:x}),right]});
  const link=(x,f)=>t("button",{onClick:f,className:"act95 trt",style:{background:"none",border:"none",padding:"4px 0",fontSize:13,fontWeight:600,color:c.ac,flexShrink:0},children:x});
  const loanRow=(L,i)=>{const st=loanState(L),K=LOAN_KINDS[L.kind],lent=L.direction==="lent",noE=L.kind==="od"||L.kind==="flexi",rate=lnCurRate(L);
    const sub=[L.purpose?K.l.replace(/ \(OD\)/,"")+" · "+L.purpose:K.l,rate?rate.toFixed(2)+"%":null,st.closed?"closed":(!noE&&ends(st)?"ends "+ends(st):null)].filter(Boolean).join(" · ");
    const nx=st.closed?null:st.next?`${lent?"Next":"Next EMI"} ${fm(st.next.emi,cur)} · ${lnFmtD(st.next.due)}`:L.kind==="od"?`Used of ${fm(L.limit||0,cur)} limit`:L.kind==="flexi"?`Interest ${fm((st.fx.U||0)+(st.fx.accruing||0),cur)} so far`:null;
    return t("button",{key:L.id,onClick:()=>onOpen(L.id),"data-ln":"loan","data-id":L.id,className:"w100 f ia act98 trt",style:{gap:12,padding:"12px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:o(Fragment,{children:[
      ring(noE||st.closed?null:st.progress,st.closed?"✅":K.e),
      o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:L.lender||K.l}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:sub}),nx&&t("div",{className:"tru",style:{fontSize:12,color:st.overdue.length?c.ro:c.td,marginTop:1},children:nx+(st.overdue.length?` · ${st.overdue.length} overdue`:"")})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:lent?c.mt:c.tx},children:fm(st.closed?st.paidAmt:st.outstanding,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:st.closed?"paid":lent?"to receive":L.kind==="od"?"used":"left"})]})]})})};
  return o("div",{children:[
    o("div",{"data-hero":"loans",className:AU?"au-hero":undefined,style:{background:AU?undefined:`linear-gradient(135deg,${c.co}1f 0%,${c.sfg} 60%)`,border:AU?undefined:`1px solid ${c.brs}`,borderRadius:22,padding:18,marginBottom:12},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{style:{fontSize:13,fontWeight:600,color:c.td},children:"You owe"}),t("button",{onClick:()=>setInc(!inc),"aria-pressed":inc,"aria-label":"Include interest","data-ln":"incint",className:"act95 trt",style:{flexShrink:0,fontSize:12,fontWeight:600,padding:"4px 10px",borderRadius:999,border:"none",background:soft,color:c.td},children:inc?"With interest":"Principal only"})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:700,letterSpacing:-1,lineHeight:1.15,marginTop:4,color:c.tx},children:t(Amt,{v:youPay,cu:cur})}),
      t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:owe.length||sm.lasN?[emiNow>0&&`EMIs ${fm(emiNow,cur)} a month`,owe.length&&months>0&&`debt-free in ${lnDur(months)}`].filter(Boolean).join(" · ")||"Nothing due yet":"No loans you owe"}),
      owe.length>0&&o(Fragment,{children:[t("div",{style:{height:6,borderRadius:9,background:soft,marginTop:12,overflow:"hidden"},children:t("div",{style:{width:Math.max(pctDone>0?2:0,pctDone)+"%",height:"100%",borderRadius:9,background:AU?"#fff":c.mt}})}),t("div",{style:{fontSize:12,color:c.td,marginTop:5},children:pctDone+"% repaid"})]}),
      o("div",{className:"g",style:{gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8,marginTop:12},children:[heroTile("int","Interest left",sumK(intLeft,cur)),heroTile("recv","To receive",sumK(youRecv,cur),recv.length?()=>sSeg("l"):null),heroTile("dti","EMI / income",dti!=null?Math.round(dti)+"%":"Set",()=>sIncSheet(true))]}),
      dti!=null&&t("div",{style:{fontSize:12,color:c.td,marginTop:8},children:`${band.l} · ${fm(emiNow,cur)} of EMIs ÷ ${fm(income,cur)} income`})
    ]}),
    o("div",{className:"f",role:"tablist",style:{gap:4,padding:4,background:c.sfg,borderRadius:14,border:`1px solid ${AU?"transparent":c.brs}`,boxShadow:cardSh()},children:[["b","Borrowed"],["l","Lent"],["c","Closed"]].map(([k,l])=>t("button",{key:k,role:"tab","aria-selected":seg===k,onClick:()=>sSeg(k),className:"act95 tr",style:{flex:1,minWidth:0,padding:"9px 0",borderRadius:10,border:"none",fontSize:13,fontWeight:600,background:seg===k?c.sf2:"transparent",color:seg===k?c.tx:c.td},children:`${l} · ${segN[k]}`}))}),
    seg!=="c"&&due.filter(d=>seg==="l"?d.lent:!d.lent).length>0&&o(Fragment,{children:[
      hd("Due soon",groups.length>0&&link("Full schedule",()=>sSched(true))),
      panel(due.filter(d=>seg==="l"?d.lent:!d.lent).slice(0,4).map((d,i)=>{const L=loans.find(x=>x.id===d.id),K=L&&LOAN_KINDS[L.kind],late=d.due<today;return o("div",{key:d.id+"-"+d.n,"data-ln":"due",className:"f ia",style:{gap:12,padding:"11px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
        t("span",{"aria-hidden":true,className:"f ia jc",style:{width:36,height:36,borderRadius:11,background:c.sf2,fontSize:17,flexShrink:0},children:K?K.e:"🏦"}),
        o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:(d.lender||"Loan")+(d.lent?" pays you":" EMI")}),t("div",{style:{fontSize:12,color:late?c.ro:c.tm,marginTop:1},children:`${fm(d.emi,cur)} · ${late?(d.late>1?`${d.late} overdue since `:"was due "):""}${lnFmtD(d.due)}`})]}),
        t("button",{onClick:()=>onOpen(d.id,"details",{k:"pay"}),"data-ln":"pay",className:"act95 trt",style:{flexShrink:0,padding:"7px 13px",borderRadius:999,border:"none",fontSize:13,fontWeight:700,background:d.lent?c.sf2:c.ac,color:d.lent?c.tx:(c.onAc||"#0a0a0a")},children:d.lent?"Got it":"Pay"})]})}))]}),
    hd(seg==="c"?"Closed loans":seg==="l"?"Money you lent":"Your loans"),
    (()=>{const las=data.las||{},lasLoan=Math.max(0,Number(las.loan)||0),lasPl=(las.holdings||[]).reduce((q,h)=>q+(Number(h.value)||0),0);
      const lasRow=seg==="b"&&lasLoan>0?t("button",{key:"las",onClick:()=>onView&&onView("las"),"data-ln":"loan","data-id":"las",className:"w100 f ia act98 trt",style:{gap:12,padding:"12px 0",background:"transparent",border:"none",color:"inherit",textAlign:"left"},children:o(Fragment,{children:[ring(null,"🏛️"),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:"Loan against securities"}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:lasPl>0?`${Math.round(lasLoan/lasPl*100)}% of pledged ${fm(lasPl,cur)}`:"Zerodha LAS"})]}),o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:c.tx},children:fm(lasLoan,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:"left"})]})]})}):null;
      const blRow=seg==="b"&&bls.length?t("button",{key:"bl",onClick:()=>onView&&onView("budgetLoans"),"data-ln":"loan","data-id":"budgetLoans",
        className:"w100 f ia act98 trt",style:{gap:12,padding:"12px 0",background:"transparent",border:"none",borderTop:lasRow?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:o(Fragment,{children:[ring(null,"🧾"),
        o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:"Budget loans"}),t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:`Borrowed from future months · ${bls.length} open`})]}),
        o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:c.tx},children:fm(blTot,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:"to repay"})]})]})}):null;
      const pre=[lasRow,blRow].filter(Boolean),rows=[...pre,...shown.map((L,i)=>loanRow(L,i+pre.length))];
      return rows.length?panel(rows):t("div",{style:{fontSize:13,color:c.tm,textAlign:"center",padding:"14px 0"},children:seg==="c"?"No closed loans yet.":seg==="l"?"No money lent. Add a friends / family loan with +.":"No active loans. Tap + to add one."})})(),
    seg==="b"&&owe.some(x=>lnCurRate(x.L)>0)&&t("button",{onClick:()=>sAdv(true),"data-ln":"advisor",className:"w100 f ia jb act98 trt",style:{gap:10,padding:"12px 14px",marginBottom:12,background:c.sfg,border:"none",borderRadius:18,boxShadow:cardSh(),color:"inherit",textAlign:"left"},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Got spare money?"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"See which loan to prepay, or if investing wins"})]}),t(CR,{size:16,color:c.tm})]}),
    t("div",{className:"sx f",style:{gap:6,overflowX:"auto",margin:"4px 0 14px"},children:[["🧮","Payoff advisor","advisor"],["🧭","Where it went","loanFlow"],["📈","Reinvest","reinvest"],["⚔️","Debt plan","debtPlan"],["🏛️","LAS","las"],["🔁","Recurring","recurring"]].map(([e,l,v])=>t("button",{key:v,"data-ln":"tool-"+v,onClick:()=>v==="advisor"?sAdv(true):onView&&onView(v),className:"act95 trt",style:{flexShrink:0,padding:"8px 13px",borderRadius:999,border:"none",background:c.sf2,color:c.td,fontSize:13,fontWeight:600,whiteSpace:"nowrap"},children:e+" "+l}))}),
    // Where all the borrowed money went
    t(FfOverviewCard,{data,onOpen:()=>onView&&onView("loanFlow")}),
    // Loan-funded investments across all loans
    riAll.length>0&&card([
      sect("Loan-funded Investments"),
      o("div",{key:"v",style:{margin:"2px 0 10px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:24,fontWeight:300,color:riNet>=0?c.mt:c.co},children:riSigned(riNet,cur)}),t("span",{style:{fontSize:12.5,color:c.td},children:riNet>=0?" ahead of loan interest":" behind loan interest"})]}),
      o("div",{key:"k",className:"f",style:{gap:10,marginBottom:6},children:[["INVESTED",riTot(x=>x.P)],["RETURN",riTot(x=>x.ret)],["INTEREST",riTot(x=>x.cost)]].map(([l,v])=>o("div",{key:l,className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:l}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx,marginTop:3},children:fs(v,cur)})]}))}),
      ...riAll.map(({L,sm},i)=>t("button",{key:L.id,onClick:()=>onOpen(L.id,"reinvest"),className:"w100 f ia jb act98 trt",style:{padding:"10px 0",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:(LOAN_KINDS[L.kind].e)+" "+(L.lender||LOAN_KINDS[L.kind].l)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:`${sm.items.length} holding${sm.items.length===1?"":"s"} · ${riPct(sm.annual)} vs ${riPct(sm.rate)} / yr`})]}),o("div",{className:"tr",style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:sm.net>=0?c.mt:c.co},children:riSigned(sm.net,cur)}),t("div",{style:{fontSize:12,color:c.tm},children:fm(sm.P,cur)+" in ›"})]})]})),
      t("div",{key:"n",style:{fontSize:12,color:c.tm,marginTop:6,lineHeight:1.45},children:"Return = value + payouts − invested. Interest = what each loan has charged up to today."})
    ]),
    // Loan mix
    owe.length>0&&card([
      sect("Loan mix"),
      o("div",{key:"m",className:"f ia",style:{gap:16},children:[t("div",{style:{width:104,flexShrink:0},children:t(SvgDonut,{data:Object.values(mixG).filter(g=>g.v>0).map(g=>({value:g.v,color:g.col})),size:104,innerR:30,outerR:48})}),o("div",{className:"f1 minw0",style:{display:"flex",flexDirection:"column",gap:8},children:Object.entries(mixG).map(([k,g])=>o("div",{key:k,className:"f ia jb",children:[o("span",{className:"f ia",style:{gap:7,fontSize:12.5,color:c.td},children:[t("span",{style:{width:9,height:9,borderRadius:5,background:g.col}}),k]}),o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tx},children:[fm(g.v,cur)," ",t("span",{style:{color:c.tm},children:pct(g.v)+"%"})]})]}))})]}),
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:15,fontWeight:600,color:c.tx,margin:"16px 0 8px"},children:"By loan type"}),
      o("div",{key:"b",className:"f",style:{height:12,borderRadius:6,overflow:"hidden",marginBottom:10},children:Object.entries(mixK).map(([k,v])=>t("div",{key:k,style:{width:pct(v)+"%",background:KCOL[k]}}))}),
      ...Object.entries(mixK).sort((a,b)=>b[1]-a[1]).map(([k,v])=>o("div",{key:k,className:"f ia jb",style:{padding:"5px 0"},children:[o("span",{className:"f ia",style:{gap:8,fontSize:12.5,color:c.td},children:[t("span",{style:{width:10,height:10,borderRadius:3,background:KCOL[k]}}),LOAN_KINDS[k].l]}),o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tx},children:[fm(v,cur)," ",t("span",{style:{color:c.tm},children:pct(v)+"%"})]})]}))
    ]),
    // Upcoming expenses
    card([
      sect("Other bills · next 30 days",t("button",{onClick:()=>onView&&onView("recurring"),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Recurring ›"})),
      upExp.length===0?t("div",{key:"e",style:{fontSize:12.5,color:c.tm,padding:"4px 0"},children:"No upcoming expenses this month"}):o("div",{key:"l",children:upExp.map((r,i)=>o("div",{key:r.id||i,className:"f ia jb",style:{padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[o("span",{style:{fontSize:13,color:c.tx},children:[((co(r.category)||{}).emoji||"")+" ",r.merchant||r.payee||co(r.category).label,t("span",{style:{color:c.tm,fontSize:12},children:" · "+lnFmtD(r.nextDate)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:fm(r.amount,cur)})]}))})
    ]),
    sched&&t(Sht,{onClose:()=>sSched(false),children:o(Fragment,{children:[lnSheetTitle("Full schedule","Every upcoming EMI across your loans."),...groups.slice(0,60).map((g,i)=>o("div",{key:g.key+i,children:[grpRow({...g,items:[g.items[0]]&&g.items.length===1?g.items:g.items},i),g.items.length>1&&o("div",{style:{paddingLeft:26,marginTop:-4,marginBottom:6},children:g.items.map(it=>t("button",{key:it.id+it.n,onClick:()=>{sSched(false);onOpen(it.id)},className:"w100 f ia jb act95 trt",style:{background:"transparent",border:"none",color:c.td,fontSize:12,padding:"4px 0",textAlign:"left"},children:[o("span",{children:it.lender||"Loan"}),t("span",{style:{fontFamily:'var(--nf)'},children:fm(it.emi,cur)})]}))})]}))]})}),
    incSheet&&t(LnIncomeSheet,{data,persist,onClose:()=>sIncSheet(false)}),
    adv&&t(LnAdvisorSheet,{data,onClose:()=>sAdv(false),onOpen:id=>{sAdv(false);onOpen(id)}})
  ]});
}
// Floating "+ Add" sheet: every way to add something to the tracker.
function LnAddSheet({onClose,onAdd,onView,onIncome}){
  const row=(e,title,sub,f,col)=>t("button",{key:title,onClick:()=>{onClose();f()},className:"w100 f ia act99 trt",style:{padding:"11px 4px",gap:12,background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left"},children:[t("span",{style:{width:36,height:36,borderRadius:10,background:(col||c.sf2)+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:e}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14,color:c.tx},children:title}),t("div",{style:{fontSize:12,color:c.tm},children:sub})]})]});
  const hdr=x=>t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"12px 0 2px"},children:x});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Add"),
    hdr("Bank loan · secured"),...["home","vehicle"].map(k=>row(LOAN_KINDS[k].e,LOAN_KINDS[k].l,LOAN_KINDS[k].s,()=>onAdd(k))),row("📈","Loan Against Securities","Shares & mutual funds pledged for credit",()=>onView&&onView("las")),
    hdr("Bank loan · unsecured"),...["personal","cc_emi","od","flexi"].map(k=>row(LOAN_KINDS[k].e,LOAN_KINDS[k].l,LOAN_KINDS[k].s,()=>onAdd(k))),
    hdr("People"),row("🤝","Friends / Family Loan","Money you borrowed or lent",()=>onAdd("friends"),"#F0735A"),
    hdr("Other"),row("🔁","Recurring Expense","Track recurring payments",()=>onView&&onView("recurring"),"#7B8CFF"),row("💼","Monthly income","For your debt-to-income ratio",onIncome,"#2FC59B")
  ]})});
}
// --- Container: Overview (default) / Loans list → wizard / detail, with a floating + Add ---
function LoanTracker({data,persist,onClose,onView}){
  const[v,sV]=useState(()=>{const j=_lnJump;_lnJump=null;return j?{n:"detail",id:j.id,tab:j.tab}:{n:"home"}});const[add,sAdd]=useState(false);const[inc,sInc]=useState(false);useNavAction(v.n==="home"?"Add to Loan Tracker":null,()=>sAdd(true));
  const loans=data.loanTracker||[];
  const L=v.n==="detail"?loans.find(x=>x.id===v.id):null;
  const save=(loan)=>{persist({loanTracker:[loan,...loans]});sV({n:"detail",id:loan.id})};
  const onAdd=k=>k==="pick"?sAdd(true):sV({n:"wizard",kind:k});
  if(v.n==="wizard")return t(LnWizard,{key:v.kind,kind:v.kind,data,onSave:save,onCancel:()=>sV({n:"home"})});
  if(v.n==="detail"&&L)return t(LnDetail,{key:L.id,L,data,persist,initTab:v.tab,initSheet:v.sheet,onBack:()=>sV({n:"home"}),onView:onView&&(id=>{_lnBack={id:L.id,tab:"reinvest"};onView(id)})});
  const open=(id,tb,sheet)=>sV({n:"detail",id,tab:tb,sheet});
  return o("div",{style:{padding:"8px 20px 150px"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:14},children:[t(BB,{onClick:onClose}),t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Loans"}),
      o("div",{className:"f ia",style:{gap:8},children:[loans.length>0&&t("button",{onClick:()=>sV({n:"home",exp:true}),"aria-label":"Export",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:15},children:"⤓"}),t("button",{onClick:()=>sAdd(true),"aria-label":"Add loan",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),fontSize:20,lineHeight:1},children:"+"})]})]}),
    t(LnOverview,{data,persist,onOpen:open,onAdd,onView}),
    add&&t(LnAddSheet,{onClose:()=>sAdd(false),onAdd:k=>{sAdd(false);onAdd(k)},onView,onIncome:()=>sInc(true)}),
    inc&&t(LnIncomeSheet,{data,persist,onClose:()=>sInc(false)}),
    v.exp&&t(Sht,{onClose:()=>sV({n:"home"}),children:o(Fragment,{children:[lnSheetTitle("Export all loans","Summary plus the full repayment schedule and payment history for each loan."),
      o("div",{className:"f",style:{gap:10},children:[lnBtn("📄 PDF",()=>{exportLoanPdf(loans,data.currency,"My loans");sV({n:"home"})},true),lnBtn("📊 Excel",()=>{exportLoanXlsx(loans,data.currency,"My loans");sV({n:"home"})})]})]})})
  ]});
}
// --- Home card: an EMI that is overdue or due within a week ---
function LnHomeCard({data,onView}){
  const today=lnDay(Date.now()),soon=today+7*864e5,items=[];
  for(const L of data.loanTracker||[]){if(L.direction==="lent")continue;let st;try{st=loanState(L)}catch(e){continue}
    if(st.closed||!st.next)continue;const late=st.overdue.length,due=lnDay(st.next.due);
    if(late||due<=soon)items.push({L,late,due,amt:late?lnR2(st.overdue.reduce((a,r)=>a+r.emi,0)):st.next.emi})}
  if(!items.length)return null;
  items.sort((a,b)=>(b.late>0)-(a.late>0)||a.due-b.due);
  const x=items[0],late=items.some(i=>i.late),col=late?c.ro:c.ac,days=Math.round((x.due-today)/864e5);
  const when=x.late?`${x.late} overdue`:days<=0?"due today":days===1?"due tomorrow":`due in ${days} days`;
  const open=()=>{if(items.length===1)_lnJump={id:x.L.id,tab:"details"};onView&&onView("loanTracker")};
  const box={display:"block",width:"100%",marginTop:12,padding:"16px 18px",background:c.sfg,border:`1px solid ${col}55`,borderRadius:18,textAlign:"left",color:"inherit"};
  return t("button",{onClick:open,"data-home":"emi",className:"act99 trt",style:box,children:o("div",{className:"f ia jb",style:{gap:10},children:[
    o("div",{className:"f ia minw0",style:{gap:10},children:[t("div",{style:{width:36,height:36,borderRadius:11,background:col+"22",display:"flex",alignItems:"center",justifyContent:"center",fontSize:16,flexShrink:0},children:(LOAN_KINDS[x.L.kind]||{}).e||"🏦"}),
      o("div",{className:"minw0",children:[t("div",{style:{fontFamily:c.hf,fontWeight:600,fontSize:15,color:c.tx},children:late?"Loan EMI overdue":"Loan EMI due soon"}),
        t("div",{className:"tru",style:{fontSize:12,color:late?c.ro:c.tm,marginTop:2},children:`${x.L.lender||"Loan"} · ${when}${items.length>1?` · +${items.length-1} more`:""}`})]})]}),
    o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:15,fontWeight:700,color:col},children:fm(x.amt,data.currency)}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Tap to pay"})]})]})});
}
// --- Calculators-tab entry card ---
function LoanTrackerCard({data,onView}){
  const cur=data.currency,sm=LnSummary(data),n=(data.loanTracker||[]).length;
  return t("button",{onClick:()=>onView&&onView("loanTracker"),className:"w100 act98 trt",style:{display:"block",textAlign:"left",marginTop:14,padding:18,background:c.sfg,border:`1px solid ${sm.overdueN?c.ro+"66":c.brs}`,borderRadius:18,color:"inherit"},children:[
    o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:42,height:42,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:21},children:"🏦"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Loan Tracker"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:n?`${sm.act.length} active loan${sm.act.length===1?"":"s"}`:"EMIs, balances & reminders in one place"})]})]}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]}),
    n>0&&o("div",{className:"f",style:{gap:10,marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Outstanding"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:15,color:c.tx,marginTop:3},children:fm(sm.outstanding,cur)})]}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:sm.overdueN?"Overdue":"Next EMI"}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,color:sm.overdueN?c.ro:c.tx,marginTop:3},children:sm.overdueN?sm.overdueN+" EMI"+(sm.overdueN>1?"s":""):(sm.nextAll?fm(sm.nextAll.st.next.emi,cur)+" · "+new Date(sm.nextAll.st.next.due).toLocaleDateString("en-GB",{day:"numeric",month:"short"}):"—")})]})
    ]})
  ]});
}

