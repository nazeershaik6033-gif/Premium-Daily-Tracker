// === ACCOUNTS ===
function Accts({data,onClose,onAdd,onSelect,onReconcile,onHistory}){
  const known=new Set(AT.map(x=>x.id));
  const accentOf=t2=>({cash:c.mt,checking:c.sk,savings:c.ac,credit:c.co,investment:c.lv,other:c.gd}[t2]||c.gd);
  const accts=data.accounts.map(a=>({a,bal:ab(a,data.expenses,data.openingBalances),cnt:data.expenses.filter(e=>e.accountId===a.id).length}));
  const curMonth=new Date().toISOString().slice(0,7);
  const trackerIds=new Set(data.accounts.filter(a=>RECONCILABLE_TYPES.has(a.type)&&!a.isBank).map(a=>a.id));
  const needsReconcile=onReconcile&&trackerIds.size>0&&!(data.openingBalances||[]).some(ob=>ob.month===curMonth&&trackerIds.has(ob.accountId));
  const cardLiab=(data.cards||[]).filter(x=>x.type==="credit").reduce((s,cr)=>s+cc(cr,data.expenses).outstanding,0);
  // Savings pots not tied to an account hold money that left an account but is still yours.
  const freePots=(data.savingsPots||[]).filter(p=>!(p.accountId&&data.accounts.some(a=>a.id===p.accountId))).map(p=>({p,bal:savPotBal(p,data.expenses)})).filter(x=>Math.abs(x.bal)>0.004);
  const assets=accts.reduce((s,x)=>s+Math.max(0,x.bal),0)+freePots.reduce((s,x)=>s+Math.max(0,x.bal),0);
  const liab=accts.reduce((s,x)=>s+Math.max(0,-x.bal),0)+cardLiab;
  const net=assets-liab,tot=assets+liab,aPct=tot>0?Math.round(assets/tot*100):50;
  const bankItems=accts.filter(x=>x.a.isBank);
  const typeGroups=AT.map(T=>({key:T.id,label:T.label.toUpperCase(),items:accts.filter(x=>!x.a.isBank&&(known.has(x.a.type)?x.a.type:"other")===T.id)})).filter(g=>g.items.length);
  const groups=[...(bankItems.length?[{key:"__bank",label:"🏦 BANK ACCOUNTS",items:bankItems}]:[]),...typeGroups];
  return o("div",{style:{padding:`8px ${GUT}px 40px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Accounts"}),onBack:onClose,right:t("button",{onClick:onAdd,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),
  o("div",{style:{marginBottom:20,background:`linear-gradient(135deg,${(net<0?c.co:c.mt)}1f 0%,${c.sfg} 58%)`,borderRadius:20,border:`1px solid ${c.brs}`,padding:18},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"NET WORTH"}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:36,fontWeight:300,marginTop:4,color:net<0?c.co:c.tx,letterSpacing:-1,lineHeight:1},children:fm(net,data.currency)}),
    o("div",{style:{display:"flex",height:6,borderRadius:999,overflow:"hidden",marginTop:16,background:c.sf2},children:[t("div",{style:{width:aPct+"%",background:c.mt}}),t("div",{style:{width:(100-aPct)+"%",background:c.co}})]}),
    o("div",{className:"f jb",style:{marginTop:10},children:[
      o("div",{children:[o("div",{className:"f ia",style:{gap:6},children:[t("span",{style:{width:8,height:8,borderRadius:2,background:c.mt,display:"inline-block"}}),t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"ASSETS"})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:fm(assets,data.currency)})]}),
      o("div",{className:"trg",children:[o("div",{className:"f ia jc",style:{gap:6},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"LIABILITIES"}),t("span",{style:{width:8,height:8,borderRadius:2,background:c.co,display:"inline-block"}})]}),t("div",{style:{fontFamily:'var(--nf)',fontSize:14,fontWeight:600,color:c.tx,marginTop:3},children:fm(liab,data.currency)})]}),
    ]}),
  ]}),
  needsReconcile&&o("button",{onClick:onReconcile,className:"w100 act97 trt",style:{display:"flex",alignItems:"center",gap:12,padding:"13px 14px",background:`linear-gradient(135deg,${c.gd}20 0%,${c.sfg} 60%)`,border:`1px solid ${c.gd}50`,borderRadius:14,textAlign:"left",marginBottom:16,width:"100%"},children:[t("span",{style:{fontSize:20},children:"⚖️"}),o("div",{className:"f1",children:[t("div",{style:{fontWeight:600,fontSize:14,color:c.tx},children:"Monthly Reconcile Due"}),t("div",{style:{fontSize:12,color:c.td,marginTop:2},children:"Tap to set opening balances for "+new Date().toLocaleDateString("en-US",{month:"long",year:"numeric"})})]})]}),
  (onReconcile||onHistory)&&o("div",{className:"g g2",style:{gap:8,marginBottom:16},children:[
    onReconcile&&t("button",{onClick:onReconcile,className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:[t("span",{style:{fontSize:15},children:"⚖️"})," Reconcile"]}),
    onHistory&&t("button",{onClick:onHistory,className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:[t("span",{style:{fontSize:15},children:"🗓️"})," Monthly History"]})
  ]}),
  ...groups.map(g=>o("div",{key:g.key,style:{marginBottom:18},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10,padding:"0 2px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:g.label}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td},children:fm(g.items.reduce((s,x)=>s+x.bal,0),data.currency)})]}),
    ...g.items.map(({a,bal,cnt})=>{const accent=accentOf(known.has(a.type)?a.type:"other");return o("button",{key:a.id,onClick:()=>onSelect&&onSelect(a),className:"w100 act98 trt",style:{display:"block",textAlign:"left",border:`1px solid ${accent}40`,borderRadius:18,padding:"15px 16px",background:`linear-gradient(135deg,${accent}1f 0%,${c.sfg} 62%)`,marginBottom:10},children:o("div",{className:"f ia jb",children:[
      o("div",{className:"f ia",style:{gap:13,minWidth:0},children:[t("div",{style:{width:46,height:46,borderRadius:14,background:accent+"26",display:"flex",alignItems:"center",justifyContent:"center",fontSize:23,flexShrink:0},children:a.emoji}),o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:16,fontWeight:600,color:c.tx},children:a.name}),o("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:`${cnt} txn`})]})]}),
      o("div",{className:"f ia",style:{gap:10,flexShrink:0},children:[o("div",{className:"trg",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:1},children:"BALANCE"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:bal<0?c.co:c.tx,marginTop:2},children:fm(bal,a.currency)})]}),t(CR,{size:16,color:accent})]}),
    ]})})}),
  ]})),
  freePots.length>0&&o("div",{key:"__pots",style:{marginBottom:18},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10,padding:"0 2px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"🐖 SAVINGS POTS"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.td},children:fm(freePots.reduce((s2,x)=>s2+x.bal,0),data.currency)})]}),
    ...freePots.map(({p,bal})=>o("div",{key:p.id,className:"f ia jb",style:{gap:12,border:`1px solid ${c.mt}40`,borderRadius:18,padding:"13px 16px",background:`linear-gradient(135deg,${c.mt}1a 0%,${c.sfg} 62%)`,marginBottom:10},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:(p.emoji||"🐖")+" "+p.name}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:"Savings pot · not tied to an account"})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:16,fontWeight:600,color:c.tx,flexShrink:0},children:fm(bal,data.currency)})]}))]}),
]})}

// === ACCOUNT LEDGER (running balance per transaction) ===
/* Delete-account sheet: says how many entries, recurring items and bills use the account and lets
   you pick which account they move to (they are never deleted with it). */
function AcctDelSht({data,acc,onClose,onConfirm}){const others=(data.accounts||[]).filter(a=>a.id!==acc.id);const[to,sTo]=useState(others[0]?.id||null);
const n=(arr)=>(arr||[]).filter(x=>x&&x.accountId===acc.id).length;const ne=n(data.expenses),nr=n(data.recurring),nb=n(data.bills);const parts=[ne&&ne+" transaction"+(ne===1?"":"s"),nr&&nr+" recurring item"+(nr===1?"":"s"),nb&&nb+" bill"+(nb===1?"":"s")].filter(Boolean);
return t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22},children:"Delete "+(acc.name||"account")+"?"}),
 others.length===0?t("div",{style:{fontSize:13,color:c.td,marginTop:8},children:"This is your only account. Add another account first, then delete this one."}):o(Fragment,{children:[
 t("div",{style:{fontSize:13,color:c.td,marginTop:8,lineHeight:1.45},children:parts.length?"This account is used by "+parts.join(", ")+". They won't be deleted — choose where they move:":"Nothing uses this account, so no entries need to move."}),
 parts.length>0&&t("div",{className:"f",style:{gap:6,flexWrap:"wrap",marginTop:12},children:others.map(a=>t("button",{key:a.id,onClick:()=>sTo(a.id),className:"act95 tr",style:{padding:"8px 12px",background:to===a.id?c.sf3:c.sf,border:`1px solid ${to===a.id?c.ac:c.brs}`,borderRadius:999,fontSize:12,color:to===a.id?c.tx:c.td},children:(a.emoji?a.emoji+" ":"")+(a.name||"Account")}))}),
 parts.length>0&&ne>0&&t("div",{style:{fontSize:11,color:c.tm,marginTop:10},children:"The chosen account's balance will include the moved transactions."})]}),
 o("div",{className:"g g2",style:{gap:8,marginTop:20},children:[t("button",{onClick:onClose,className:"act95 trt",style:{padding:"14px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontWeight:500,fontSize:14},children:"Cancel"}),
  t("button",{onClick:()=>others.length&&onConfirm(to),disabled:!others.length,className:"act95 trt",style:{padding:"14px 0",background:others.length?c.ro:c.sf2,color:others.length?"#fff":c.tm,borderRadius:12,fontWeight:600,fontSize:14,border:"none"},children:parts.length?"Move & delete":"Delete"})]})]})})}
function AcctDet({data,acctId,onClose,onEdit,onTx,onDelete,onRevertReconcile}){const acc=data.accounts.find(a=>a.id===acctId);
  const[del,sDel]=useState(false);
  const[rvConf,sRvConf]=useState(false);
  const chrono=useMemo(()=>{if(!acc)return[];const obs=(data.openingBalances||[]).filter(ob=>ob.accountId===acctId).sort((a,b)=>b.date-a.date);const baseDate=obs[0]?obs[0].date:0;return[...data.expenses.filter(e=>e.accountId===acctId&&e.date>baseDate)].sort((a,b)=>a.date-b.date||(a.id>b.id?1:-1))},[data.expenses,data.openingBalances,acctId,acc]);
  const balMap=useMemo(()=>{const m={};const obs=(data.openingBalances||[]).filter(ob=>ob.accountId===acctId).sort((a,b)=>b.date-a.date);let b=obs[0]?obs[0].amount:(acc?(acc.opening||0):0);for(const e of chrono){if(e.type==="card-payment")b-=e.amount;else if(e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement")b+=e.amount;else b-=e.amount;m[e.id]=b}return m},[chrono,acc,data.openingBalances,acctId]);
  const pairs=useMemo(()=>txPairs(data.expenses),[data.expenses]);
  const list=useMemo(()=>[...chrono].reverse().map(e=>enrichTx(e,pairs)),[chrono,pairs]);
  if(!acc)return null;
  const T2=AT.find(x=>x.id===acc.type)||AT[0];const bal=ab(acc,data.expenses,data.openingBalances);
  const latestOb=(data.openingBalances||[]).filter(ob=>ob.accountId===acctId).sort((a,b)=>b.date-a.date)[0]||null;
  const openingAmt=latestOb?latestOb.amount:(acc.opening||0);
  const openingLabel=latestOb?"RECONCILED":"OPENING";
  const credits=chrono.filter(e=>e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement").reduce((s,e)=>_ad(s,e.amount),0);
  const debits=chrono.filter(e=>!(e.type==="income"||e.type==="transfer-in"||e.type==="reimbursement")).reduce((s,e)=>_ad(s,e.amount),0);
  return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
    t(SH,{title:t("em",{children:acc.name}),onBack:onClose,right:t("button",{onClick:onEdit,className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:c.sfg,border:`1px solid ${c.brs}`,display:"flex",alignItems:"center",justifyContent:"center"},children:t(Pencil,{size:16,color:c.ac})})}),
    o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
      o("div",{className:"f ia jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"CURRENT BALANCE"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:11,color:c.td},children:`${acc.emoji} ${T2.label}`})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:300,color:bal<0?c.co:c.tx,lineHeight:1,letterSpacing:-1},children:fm(bal,acc.currency)}),
      t(Hr,{mt:"14px",mb:"12px"}),
      o("div",{className:"g g3",style:{gap:8,fontSize:11},children:[
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:openingLabel}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx,fontWeight:500,marginTop:2},children:fm(openingAmt,acc.currency)})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:"CREDITS"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.mt,fontWeight:500,marginTop:2},children:"+"+fm(credits,acc.currency)})]}),
        o("div",{children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.5},children:"DEBITS"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.co,fontWeight:500,marginTop:2},children:"−"+fm(debits,acc.currency)})]})
      ]})
    ]}),
    o("div",{className:"f ib jb",style:{marginBottom:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5},children:"TRANSACTIONS"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm},children:`${list.length} TOTAL`})]}),
    list.length===0?t("div",{style:{padding:"32px 16px",textAlign:"center",background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,color:c.tm,fontSize:13},children:"No transactions in this account yet"}):t("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`},children:list.slice(0,200).map((e,i)=>t(TX,{ctx:"list",key:e.id,expense:e,accounts:data.accounts,cards:data.cards||[],isLast:i===Math.min(list.length,200)-1,onClick:()=>onTx(e),ledger:"Bal: "+fm(balMap[e.id],acc.currency)}))}),
    o("div",{className:"g g2",style:{gap:8,marginTop:20},children:[
      t("button",{onClick:onEdit,className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:13},children:[t(Pencil,{size:14})," Edit account"]}),
      data.accounts.length>1&&t("button",{onClick:()=>sDel(true),className:"act95 trt f ia jc",style:{gap:6,padding:"12px 0",background:c.ro+"20",border:`1px solid ${c.ro}40`,borderRadius:11,color:c.ro,fontSize:13},children:[t(Trash2,{size:14})," Delete"]}),
    ]}),
    latestOb&&onRevertReconcile&&t("button",{onClick:()=>sRvConf(true),className:"w100 act98 tr",style:{marginTop:10,padding:"12px 0",background:"transparent",border:`1px solid ${c.co}55`,borderRadius:12,color:c.co,fontSize:13},children:"↩ Clear opening balance ("+new Date(latestOb.date).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})+")"}),
    del&&t(AcctDelSht,{data,acc,onClose:()=>sDel(false),onConfirm:toId=>{sDel(false);onDelete&&onDelete(toId)}}),
    rvConf&&t(CSht,{onClose:()=>sRvConf(false),title:"Clear opening balance?",subtitle:"The opening balance entry will be removed. Your transactions are unaffected.",onConfirm:()=>{sRvConf(false);onRevertReconcile(acctId)},confirmLabel:"Clear"}),
  ]})}

const ACC_EMOJIS=["💰","💵","💴","💶","💷","💳","🏦","🏧","💎","📈","📉","📊","🐖","💼","🏠","🏡","🚗","✈️","🎯","⚡","🌟","💡","🔑","🏆","🎁","💊","🛒","📱","💻","🎮","🎵","☕","🍜","🛍️","📦","💫","✨","🔧","🌐","🏅"];
function NewAcc({onSave,onCancel,editing}){const iE=!!editing;const[n,sN]=useState(iE?editing.name:""),[ty,sTy]=useState(iE?editing.type:"checking"),[cu,sCu]=useState(iE?editing.currency:"₹"),[op2,sOp]=useState(iE?String(editing.opening||""):"");const T2=AT.find(x=>x.id===ty)||AT[0];const[em,sEm]=useState(iE?(editing.emoji||T2.emoji):T2.emoji);const[manEm,sManEm]=useState(false);const[showEP,sShowEP]=useState(false);const[isBank,sIsBank]=useState(iE?!!editing.isBank:false);const va=n.trim().length>0;return o("div",{style:{padding:"8px 0 32px"},children:[t(SH,{title:t("em",{children:iE?"Edit account":"New account"}),onBack:onCancel}),o("div",{style:{padding:"0 24px"},children:[
  t(FI,{label:"Name",value:n,onChange:sN,placeholder:"e.g., Chase Checking"}),
  o("div",{style:{marginTop:16},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"TYPE"}),t("div",{className:"g g3",style:{gap:8},children:AT.map(x=>{const ac2=ty===x.id;return o("button",{key:x.id,onClick:()=>{sTy(x.id);if(!manEm)sEm(AT.find(a=>a.id===x.id)?.emoji||em)},className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:12},children:[t("span",{style:{fontSize:20},children:x.emoji}),t("span",{style:{fontSize:11,color:ac2?c.tx:c.td},children:x.label})]})})})]}),
  o("div",{style:{marginTop:16},children:[
    t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:8},children:"ICON"}),
    o("div",{className:"f ia",style:{gap:12},children:[
      t("button",{onClick:()=>sShowEP(!showEP),className:"act90 trt",style:{width:52,height:52,borderRadius:14,background:c.sfg,border:`1px solid ${showEP?c.ac:c.brs}`,fontSize:28,flexShrink:0},children:em}),
      o("div",{children:[t("div",{style:{fontSize:13,color:c.tx},children:"Tap to choose icon"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:showEP?"Tap an emoji to select":"Changes automatically with account type"})]}),
    ]}),
    showEP&&t("div",{style:{marginTop:10,background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:10},children:t("div",{className:"f fw",style:{gap:6},children:ACC_EMOJIS.map(e=>t("button",{key:e,onClick:()=>{sEm(e);sManEm(true);sShowEP(false)},className:"act90 trt",style:{width:38,height:38,borderRadius:10,fontSize:20,background:em===e?c.sf3:c.sf2,border:`1px solid ${em===e?c.ac:c.brs}`},children:e}))})}),
  ]}),
  o("div",{style:{marginTop:16},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,display:"block",marginBottom:6},children:"CURRENCY"}),t("div",{className:"g g5",style:{gap:6},children:CUR.map(x=>t("button",{key:x,onClick:()=>sCu(x),style:{padding:"10px 0",background:cu===x?c.sf3:c.sf,border:`1px solid ${cu===x?c.ac:c.brs}`,borderRadius:10,color:c.tx,fontFamily:'var(--nf)',fontSize:14,fontWeight:500},children:x}))})]}),
  o("div",{style:{marginTop:16},children:[t(FI,{label:"Opening balance (optional)",value:op2,onChange:v=>sOp(v.replace(/[^\d.\-]/g,"")),placeholder:"0.00",mono:true})]}),
  o("div",{style:{marginTop:16},children:t(TR,{icon:t("span",{style:{fontSize:16},children:"🏦"}),label:"Bank account",subtitle:isBank?"Kept in its own section · left out of the monthly reset":"Turn on to keep this account separate from your monthly reset",active:isBank,onToggle:()=>sIsBank(v=>!v)})}),
  t("div",{style:{marginTop:24},children:t("button",{disabled:!va,onClick:()=>onSave({name:n.trim(),type:ty,currency:cu,emoji:em,opening:parseFloat(op2)||0,isBank}),className:"w100 act98 tr",style:{padding:"16px 0",background:va?c.ac:c.sf2,color:va?(c.onAc||"#0a0a0a"):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:"none"},children:va?(iE?"Save changes":"Add account"):"Enter a name"})}),
]})]})}

