// === RECONCILE ===
const RECONCILABLE_TYPES=new Set(["savings","checking","cash","other"]);
const tsToIso=(ts)=>{const d=new Date(ts);const p=n=>String(n).padStart(2,"0");return d.getFullYear()+"-"+p(d.getMonth()+1)+"-"+p(d.getDate())};
const isoToTs=(iso)=>{const[y,m,dd]=(iso||"").split("-").map(Number);return new Date(y||1970,(m||1)-1,dd||1,23,59,59,999).getTime()};
// When the balance was true. "now": this moment. "end"/"start": the end or start of the chosen day.
const obWhen=(iso,w)=>{const end=isoToTs(iso);return w==="now"?{date:Date.now(),at:Date.now(),now:true}:w==="start"?{date:ds(new Date(end)),at:ds(new Date(end))-1}:{date:end,at:end}};
// The marker kept with it. For "now", entries dated later today that you had already added are part of the balance.
const obMark=(exp,accId,at,now)=>({at,now:!!now,had:now?(exp||[]).filter(e=>e.accountId===accId&&e.date>at&&e.date<ds(new Date(at))+864e5).map(e=>e.id):[]});
const obSay=ob=>ob.at==null||ob.date===obDay(ob)?"start of day":ob.now?new Date(ob.at).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}):"end of day";
function ObWhenPick({value,today,onChange}){
  return o("div",{role:"radiogroup","aria-label":"When was this the balance",className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12,marginTop:8},children:[["end",today?"Right now":"End of that day"],["start","Start of that day"]].map(([k,l])=>
    t("button",{key:k,role:"radio","aria-checked":value===k,onClick:()=>onChange(k),className:"f1 act95 trt",style:{minHeight:44,borderRadius:9,border:"none",fontSize:13,fontWeight:value===k?600:400,background:value===k?c.sfg:"transparent",color:value===k?c.tx:c.td},children:l}))});
}
function Reconcile({data,onClose,onReconcile,onEditEntry,onDeleteEntry}){
  const recon=(data.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type));
  const trackerAccts=recon.filter(a=>!a.isBank);
  const bankAccts=recon.filter(a=>a.isBank);
  const[bals,sBals]=useState(()=>Object.fromEntries(recon.map(a=>[a.id,""])));
  const todayIso=tsToIso(Date.now());
  const[dateIso,sDateIso]=useState(todayIso);
  const[editId,sEditId]=useState(null),[when,sWhen]=useState("end"),[eWhen,sEWhen]=useState("end");
  const[eAmt,sEAmt]=useState("");
  const[eDate,sEDate]=useState("");
  const monthLabel=new Date(isoToTs(dateIso)).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  const filled=a=>bals[a.id]!==''&&!isNaN(parseFloat(bals[a.id]));
  const trackerFilled=trackerAccts.every(filled);
  const canSubmit=recon.length>0&&(trackerAccts.length>0?trackerFilled:recon.some(filled));
  const handle=()=>{if(!canSubmit)return;const w=obWhen(dateIso,when==="end"&&dateIso===todayIso?"now":when);const entries=recon.filter(filled).map(a=>({accountId:a.id,amount:parseFloat(bals[a.id]),...w}));if(!entries.length)return;onReconcile(entries);};
  const accMap=Object.fromEntries((data.accounts||[]).map(a=>[a.id,a]));
  const log=[...(data.openingBalances||[])].sort((a,b)=>b.date-a.date);
  const startEdit=(ob)=>{sEditId(ob.id);sEAmt(String(ob.amount));sEDate(tsToIso(ob.date));sEWhen(ob.at==null||ob.date===obDay(ob)?"start":"end")};
  const saveEdit=()=>{const amt=parseFloat(eAmt);if(isNaN(amt)||!eDate)return;onEditEntry&&(()=>{const ob=(data.openingBalances||[]).find(x=>x.id===editId)||{},same=ob.now&&eWhen==="end"&&tsToIso(ob.date)===eDate;onEditEntry(editId,{amount:amt,...(same?{}:obWhen(eDate,eWhen==="end"&&eDate===todayIso?"now":eWhen))})})();sEditId(null)};
  const dateInpSty={width:"100%",boxSizing:"border-box",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"12px 14px",color:c.tx,fontSize:15,fontFamily:'var(--nf)',outline:"none",colorScheme:c.dk?"dark":"light"};
  const row=(a)=>{
    const curBal=ab(a,data.expenses,data.openingBalances);
    return o("div",{key:a.id,style:{marginBottom:14},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[
        o("div",{className:"f ia",style:{gap:8},children:[
          t("span",{style:{fontSize:20},children:a.emoji}),
          t("span",{style:{fontWeight:600,fontSize:15,color:c.tx},children:a.name})
        ]}),
        o("div",{className:"trg",children:[
          t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"App balance"}),
          t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.td,marginTop:1},children:fm(curBal,a.currency||data.currency)})
        ]})
      ]}),
      o("div",{className:"f ia",style:{background:c.sfg,border:`1px solid ${bals[a.id]?c.ac:c.brs}`,borderRadius:12,padding:"12px 14px",gap:8},children:[
        t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:a.currency||data.currency}),
        t("input",{type:"text",inputMode:"decimal",value:bals[a.id],onChange:e=>sBals(b=>({...b,[a.id]:e.target.value.replace(/[^\d.\-]/g,"")})),placeholder:"Actual balance",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)'}})
      ]})
    ]});
  };
  return o("div",{style:{padding:"8px 0 32px"},children:[
    t(SH,{title:t("em",{children:"Reconcile"}),onBack:onClose}),
    o("div",{style:{padding:"0 24px"},children:[
      o("div",{style:{background:c.ac+"18",border:`1px solid ${c.ac}40`,borderRadius:14,padding:"12px 14px",marginBottom:18},children:[
        t("div",{style:{fontFamily:c.hf,fontSize:14,fontWeight:600,color:c.tx},children:"Reconcile · "+monthLabel}),
        t("div",{style:{fontSize:12,color:c.td,marginTop:4,lineHeight:1.5},children:"Type the balance your bank app shows. Anything before that moment is already in it and is not counted again; only later entries change it."})
      ]}),
      o("div",{style:{marginBottom:18},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:6},children:"As of date"}),
        t("input",{type:"date",value:dateIso,max:todayIso,onChange:e=>sDateIso(e.target.value),style:dateInpSty}),
        t(ObWhenPick,{value:when,today:dateIso===todayIso,onChange:sWhen})
      ]}),
      recon.length===0&&t("div",{style:{padding:"32px 0",textAlign:"center",color:c.tm,fontSize:13},children:"No savings, checking, cash, or other accounts found."}),
      trackerAccts.length>0&&bankAccts.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Accounts to reset"}),
      ...trackerAccts.map(row),
      bankAccts.length>0&&o("div",{style:{marginTop:trackerAccts.length?18:0,marginBottom:10},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"🏦 Bank accounts · optional"}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:3,lineHeight:1.4},children:"Only fill these to correct a bank balance — they're not part of the monthly reset."})
      ]}),
      ...bankAccts.map(row),
      recon.length>0&&t("button",{disabled:!canSubmit,onClick:handle,className:"w100 act98 tr",style:{marginTop:10,padding:"16px 0",background:canSubmit?c.ac:c.sf2,color:canSubmit?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:canSubmit?"Set balance":(trackerAccts.length>0?"Fill in all accounts to reset":"Enter at least one balance")}),
      log.length>0&&o("div",{style:{marginTop:28},children:[
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Reconcile log · "+log.length}),
        t("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:log.map((ob,i)=>{
          const acc=accMap[ob.accountId];const cur=(acc&&acc.currency)||data.currency;const last=i===log.length-1;
          if(editId===ob.id)return o("div",{key:ob.id,style:{padding:"14px",borderBottom:last?"none":`1px solid ${c.brs}`,background:c.sf2},children:[
            t("div",{style:{fontSize:13,fontWeight:600,color:c.tx,marginBottom:10},children:acc?acc.emoji+" "+acc.name:"Unknown account"}),
            o("div",{className:"f ia",style:{background:c.sfg,border:`1px solid ${c.ac}`,borderRadius:10,padding:"10px 12px",gap:8,marginBottom:8},children:[
              t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:15},children:cur}),
              t("input",{type:"text",inputMode:"decimal",value:eAmt,onChange:e=>sEAmt(e.target.value.replace(/[^\d.\-]/g,"")),placeholder:"Amount",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--nf)'}})
            ]}),
            t("input",{type:"date",value:eDate,max:todayIso,onChange:e=>sEDate(e.target.value),style:{...dateInpSty,borderRadius:10,padding:"10px 12px",fontSize:14}}),
            t("div",{style:{marginBottom:10},children:t(ObWhenPick,{value:eWhen,today:eDate===todayIso,onChange:sEWhen})}),
            o("div",{className:"g g2",style:{gap:8},children:[
              t("button",{onClick:saveEdit,className:"act95 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontWeight:600,fontSize:13,border:"none"},children:"Save"}),
              t("button",{onClick:()=>sEditId(null),className:"act95 tr",style:{padding:"10px 0",background:c.sf2,color:c.td,borderRadius:10,fontSize:13,border:`1px solid ${c.brs}`},children:"Cancel"})
            ]}),
            t("button",{onClick:()=>{onDeleteEntry&&onDeleteEntry(ob.id);sEditId(null)},className:"w100 act98 tr",style:{marginTop:8,padding:"9px 0",background:"transparent",border:`1px solid ${c.ro}55`,borderRadius:10,color:c.ro,fontSize:12},children:"Delete this entry"})
          ]});
          return o("button",{key:ob.id,onClick:()=>startEdit(ob),className:"w100 f ia jb act95 trt",style:{padding:"12px 14px",gap:10,background:"transparent",border:"none",cursor:"pointer",borderBottom:last?"none":`1px solid ${c.brs}`},children:[
            o("div",{className:"f ia",style:{gap:10,minWidth:0},children:[
              t("span",{style:{fontSize:18},children:acc?acc.emoji:"💼"}),
              o("div",{className:"tl minw0",children:[
                t("div",{style:{fontSize:14,fontWeight:500,color:c.tx},children:acc?acc.name:"Unknown account"}),
                t("div",{style:{fontSize:12,color:c.tm,marginTop:1,fontFamily:'var(--nf)'},children:new Date(ob.date).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+", "+obSay(ob)})
              ]})
            ]}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:14,color:c.tx,fontWeight:500,flexShrink:0},children:fm(ob.amount,cur)})
          ]});
        })})
      ]})
    ]})
  ]});
}

// === MONTHLY HISTORY (reset amounts + activity by month) ===
function MonthAcctDetail({data,mk,accountId,onBack}){
  const acc=(data.accounts||[]).find(a=>a.id===accountId);
  const isCredit=e=>e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement";
  const{start,end}=useMemo(()=>{const[y,mo]=mk.split("-").map(Number);return{start:new Date(y,mo-1,1,0,0,0,0).getTime(),end:new Date(y,mo,1,0,0,0,0).getTime()}},[mk]);
  const opening=useMemo(()=>acc?abAsOf(acc,data.expenses,data.openingBalances,start-1):0,[acc,data.expenses,data.openingBalances,start]);
  const closing=useMemo(()=>acc?abAsOf(acc,data.expenses,data.openingBalances,end-1):0,[acc,data.expenses,data.openingBalances,end]);
  const monthTx=useMemo(()=>acc?(data.expenses||[]).filter(e=>e.accountId===accountId&&e.date>=start&&e.date<end):[],[data.expenses,accountId,start,end,acc]);
  const totalIncome=useMemo(()=>monthTx.filter(isCredit).reduce((s,e)=>_ad(s,e.amount),0),[monthTx]);
  const totalExpense=useMemo(()=>monthTx.filter(e=>!isCredit(e)).reduce((s,e)=>_ad(s,e.amount),0),[monthTx]);
  const pairs=useMemo(()=>txPairs(data.expenses),[data.expenses]);
  const[sort,sSort]=useState("dateD");
  const SORTS=[["dateD","Date ↓"],["dateA","Date ↑"],["amtD","Amount ↓"],["amtA","Amount ↑"],["income","Income"],["expense","Expenses"]];
  const list=useMemo(()=>{let arr=[...monthTx];if(sort==="income")arr=arr.filter(isCredit);else if(sort==="expense")arr=arr.filter(e=>!isCredit(e));const cmp={dateD:(a,b)=>b.date-a.date||(a.id>b.id?1:-1),dateA:(a,b)=>a.date-b.date||(a.id>b.id?1:-1),amtD:(a,b)=>b.amount-a.amount||b.date-a.date,amtA:(a,b)=>a.amount-b.amount||b.date-a.date}[sort]||((a,b)=>b.date-a.date||(a.id>b.id?1:-1));return arr.sort(cmp).map(e=>enrichTx(e,pairs))},[monthTx,pairs,sort]);
  if(!acc)return null;
  const cur=acc.currency||data.currency;
  const monLabel=new Date(start).toLocaleDateString("en-US",{month:"long",year:"numeric"});
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:acc.name}),onBack}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:12},children:monLabel+(acc.isBank?" · Bank":"")}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:16,marginBottom:16},children:[
      o("div",{className:"g g2",style:{gap:12},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Opening balance"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:opening<0?c.co:c.tx,marginTop:3},children:fm(opening,cur)})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Closing balance"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:closing<0?c.co:c.tx,marginTop:3},children:fm(closing,cur)})]}),
      ]}),
      t(Hr,{mt:"14px",mb:"12px"}),
      o("div",{className:"g g2",style:{gap:12},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt},children:"Total income"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:c.mt,marginTop:3},children:"+"+fm(totalIncome,cur)})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co},children:"Total expenses"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:c.co,marginTop:3},children:"−"+fm(totalExpense,cur)})]}),
      ]}),
    ]}),
    o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Transactions"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:`${list.length} ${(sort==="income"||sort==="expense")?"Shown":"Total"}`})]}),
    t("div",{className:"f sx",style:{gap:6,overflowX:"auto",paddingBottom:8,marginBottom:4},children:SORTS.map(([k,l])=>t("button",{key:k,onClick:()=>sSort(k),className:"act95 tr",style:{flexShrink:0,padding:"6px 11px",background:sort===k?c.ac:c.sfg,color:sort===k?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${sort===k?c.ac:c.brs}`,borderRadius:999,fontSize:12,fontFamily:'var(--nf)',fontWeight:sort===k?700:400,whiteSpace:"nowrap"},children:l}))}),
    list.length===0?t("div",{style:{padding:"32px 16px",textAlign:"center",background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,color:c.tm,fontSize:13},children:"No transactions this month"}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`},children:list.map((e,i)=>t(TX,{ctx:"list",key:e.id,expense:e,accounts:data.accounts,cards:data.cards||[],isLast:i===list.length-1}))}),
  ]});
}
function MonthHist({data,onClose}){
  const[sel,setSel]=useState(null);
  const accMap=Object.fromEntries((data.accounts||[]).map(a=>[a.id,a]));
  const isCredit=e=>e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement";
  const months=useMemo(()=>{
    const m={};
    const ensure=(mk,id)=>{m[mk]=m[mk]||{};m[mk][id]=m[mk][id]||{spent:0,credited:0,reset:null,resetDate:0};return m[mk][id]};
    for(const e of (data.expenses||[])){
      if(e.archived||!e.accountId)continue;
      const cell=ensure(new Date(e.date).toISOString().slice(0,7),e.accountId);
      if(isCredit(e))cell.credited+=e.amount;else cell.spent+=e.amount;
    }
    for(const ob of (data.openingBalances||[])){
      const cell=ensure(ob.month||new Date(ob.date).toISOString().slice(0,7),ob.accountId);
      if(ob.date>=cell.resetDate){cell.reset=ob.amount;cell.resetDate=ob.date}
    }
    return Object.keys(m).sort((a,b)=>a<b?1:-1).map(mk=>({mk,accts:m[mk]}));
  },[data.expenses,data.openingBalances]);
  const monLabel=(mk)=>{const[y,mo]=mk.split("-").map(Number);return new Date(y,mo-1,1).toLocaleDateString("en-US",{month:"long",year:"numeric"})};
  if(sel)return t(MonthAcctDetail,{data,mk:sel.mk,accountId:sel.accountId,onBack:()=>setSel(null)});
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
    t(SH,{title:t("em",{children:"Monthly History"}),onBack:onClose}),
    months.length===0?t("div",{style:{padding:"48px 8px",textAlign:"center",color:c.tm,fontSize:13,lineHeight:1.6},children:"No history yet. Reconcile an account or log transactions and each month will show up here."})
    :o(Fragment,{children:months.map(({mk,accts})=>{
      const ids=Object.keys(accts).filter(id=>accMap[id]);
      if(!ids.length)return null;
      const net=ids.reduce((s,id)=>s+accts[id].credited-accts[id].spent,0);
      return o("div",{key:mk,style:{marginBottom:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:[
        o("div",{className:"f ia jb",style:{padding:"13px 16px",borderBottom:`1px solid ${c.brs}`,background:c.sf2},children:[
          t("div",{style:{fontFamily:c.hf,fontSize:14,fontWeight:600,color:c.tx},children:monLabel(mk)}),
          o("div",{className:"trg",children:[
            t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Net"}),
            t("div",{style:{fontFamily:'var(--nf)',fontSize:13,fontWeight:600,color:net<0?c.co:c.mt,marginTop:1},children:(net<0?"−":"+")+fm(Math.abs(net),data.currency)})
          ]})
        ]}),
        ...ids.map((id,i)=>{
          const a=accMap[id];const cell=accts[id];const cur=a.currency||data.currency;const last=i===ids.length-1;
          return o("button",{key:id,onClick:()=>setSel({mk,accountId:id}),className:"w100 act95 trt",style:{display:"block",textAlign:"left",padding:"12px 16px",background:"transparent",border:"none",borderBottom:last?"none":`1px solid ${c.brs}`},children:
            o("div",{className:"f ia jb",children:[
              o("div",{className:"f ia",style:{gap:9,minWidth:0},children:[
                t("span",{style:{fontSize:17},children:a.emoji}),
                o("div",{className:"tl minw0",children:[
                  t("div",{style:{fontSize:14,fontWeight:500,color:c.tx},children:a.name+(a.isBank?" · Bank":"")}),
                  cell.reset!=null&&t("div",{style:{fontSize:12,color:c.gd,marginTop:1,fontFamily:'var(--nf)'},children:"Reset → "+fm(cell.reset,cur)})
                ]})
              ]}),
              o("div",{className:"trg",style:{flexShrink:0},children:[
                cell.spent>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co},children:"−"+fm(cell.spent,cur)}),
                cell.credited>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,marginTop:1},children:"+"+fm(cell.credited,cur)}),
                cell.spent===0&&cell.credited===0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"No activity"})
              ]})
            ]})
          });
        })
      ]});
    })})
  ]});
}

