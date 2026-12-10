// === TRADING PROFIT FROM LOAN MONEY — added to reinvestment returns ===
// Settings live in data.calculators.riTrading:
//   {start:"YYYY-MM"|null, lossCat:expenseCategoryId|null, skip:[entryId],
//    months:{"YYYY-MM":{on?:false, override?:number, loanId?:id}}, adj:[{id,month,amount,note,loanId?}]}
// Profit = income entries in the "trading" category; losses = expense entries in `lossCat`.
// A month counts when it is on and not before `start`. Its amount is the override if set, else profit − loss,
// plus that month's manual adjustments. Money goes to the loan chosen for the month (or the shared pool).
const RI_TRADE_CAT="trading";
const riMk=ts=>{const d=new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
const riMonthLabel=mk=>{const p=String(mk).split("-");return new Date(+p[0],+p[1]-1,1).toLocaleDateString("en-GB",{month:"short",year:"numeric"})};
const RI_T0={start:null,lossCat:null,skip:[],months:{},adj:[]};
let _riTc={e:null,c:null,v:null};
function riTradeCalc(data,Tin){
  const cals=data.calculators||{};
  if(!Tin&&_riTc.v&&_riTc.e===data.expenses&&_riTc.c===cals)return _riTc.v;
  const T={...RI_T0,...(Tin||cals.riTrading||{})},skip=new Set(T.skip||[]),by=new Map();
  const slot=mk=>{let g=by.get(mk);if(!g){g={inc:[],loss:[]};by.set(mk,g)}return g};
  for(const e of data.expenses||[]){
    if(e.type==="income"&&e.category===RI_TRADE_CAT)slot(riMk(e.date)).inc.push(e);
    else if(T.lossCat&&e.type==="expense"&&e.category===T.lossCat)slot(riMk(e.date)).loss.push(e);
  }
  const keys=new Set([...by.keys(),...Object.keys(T.months||{}),...(T.adj||[]).map(a=>a.month)]);
  const loanIds=new Set((data.loanTracker||[]).filter(L=>L.direction!=="lent").map(L=>L.id)),byLoan=new Map();let pool=0,total=0;
  const months=[...keys].sort().reverse().map(mk=>{
    const g=by.get(mk)||{inc:[],loss:[]},mo=(T.months||{})[mk]||{};
    const incSum=lnR2(g.inc.filter(e=>!skip.has(e.id)).reduce((a,e)=>_ad(a,e.amount),0)),lossSum=lnR2(g.loss.filter(e=>!skip.has(e.id)).reduce((a,e)=>_ad(a,e.amount),0));
    const auto=lnR2(incSum-lossSum),hasOv=mo.override!=null&&mo.override!==""&&isFinite(Number(mo.override));
    const base=hasOv?Number(mo.override):auto,adjs=(T.adj||[]).filter(a=>a.month===mk),adjSum=lnR2(adjs.reduce((a,x)=>a+(Number(x.amount)||0),0));
    const before=!!T.start&&mk<T.start,on=mo.on!==false,counted=on&&!before,target=loanIds.has(mo.loanId)?mo.loanId:null;
    if(counted){
      const put=(lid,amt)=>{const id=loanIds.has(lid)?lid:null;if(id)byLoan.set(id,lnR2((byLoan.get(id)||0)+amt));else pool=lnR2(pool+amt)};
      put(target,base);adjs.forEach(a=>put(a.loanId||target,Number(a.amount)||0));total=lnR2(total+base+adjSum);
    }
    return{mk,inc:g.inc,loss:g.loss,incSum,lossSum,auto,override:hasOv?Number(mo.override):null,base,adjs,adjSum,on,before,counted,target,total:lnR2(base+adjSum)};
  });
  const v={T,months,byLoan,pool,total,counted:months.filter(m=>m.counted).length};
  if(!Tin)_riTc={e:data.expenses,c:cals,v};
  return v;
}
const riTradeFor=(data,loanId)=>riTradeCalc(data).byLoan.get(loanId)||0;

// --- manage which months of trading profit count, and where they go ---
function RiTradingSheet({data,onSave,onClose}){
  const cur=data.currency,loans=(data.loanTracker||[]).filter(L=>L.direction!=="lent"),saved=(data.calculators||{}).riTrading||{};
  const[T,sT]=useState(()=>({...RI_T0,...saved,months:{...(saved.months||{})},adj:[...(saved.adj||[])],skip:[...(saved.skip||[])]}));
  const[openM,sOpenM]=useState(null);const[addMk,sAddMk]=useState("");const[aAmt,sAAmt]=useState("");const[aNote,sANote]=useState("");
  const calc=riTradeCalc(data,T),cats=ceAll();
  const setMo=(mk,p)=>sT(x=>({...x,months:{...x.months,[mk]:{...(x.months[mk]||{}),...p}}}));
  const clearMo=(mk,keys)=>sT(x=>{const m={...(x.months[mk]||{})};keys.forEach(k=>delete m[k]);return{...x,months:{...x.months,[mk]:m}}});
  const toggleSkip=id=>sT(x=>({...x,skip:x.skip.includes(id)?x.skip.filter(q=>q!==id):[...x.skip,id]}));
  const setAll=on=>sT(x=>({...x,months:{...x.months,...Object.fromEntries(calc.months.map(m=>[m.mk,{...(x.months[m.mk]||{}),on}]))}}));
  const addAdj=mk=>{const a=parseFloat(aAmt);if(!isFinite(a)||a===0)return;sT(x=>({...x,adj:[...x.adj,{id:"ta_"+uid(),month:mk,amount:a,note:aNote.trim()}]}));sAAmt("");sANote("")};
  const inS={...lnInp(),padding:"10px 12px",fontSize:13.5};
  const chip=(on,l,fn,k)=>t("button",{key:k,onClick:fn,className:"act95 trt",style:{padding:"6px 11px",borderRadius:999,fontSize:11.5,background:on?c.ac+"26":c.sf2,border:`1px solid ${on?c.ac:c.brs}`,color:on?c.tx:c.td},children:l});
  const sw=(on,fn,label)=>t("button",{onClick:fn,role:"switch","aria-checked":on,"aria-label":label,className:"act90",style:{width:38,height:22,borderRadius:11,border:"none",background:on?c.mt:c.sf3,position:"relative",flexShrink:0,transition:"background .2s",padding:0},children:t("span",{style:{position:"absolute",top:2,left:on?18:2,width:18,height:18,borderRadius:9,background:"#fff",transition:"left .2s"}})});
  const sg=v=>(v<0?"−":"+")+fm(Math.abs(v),cur);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Trading profit","Money you made trading with loan funds. It's read from your “Trading profits” income entries and added to your reinvestment returns."),
    o("div",{style:{background:c.sf2,borderRadius:12,padding:"11px 13px",marginBottom:6},children:[
      o("div",{className:"f ia jb",children:[t("span",{style:{fontSize:12,color:c.td},children:"Counted"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:19,color:calc.total>=0?c.mt:c.co},children:sg(calc.total)})]}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:3,lineHeight:1.45},children:`${calc.counted} of ${calc.months.length} month${calc.months.length===1?"":"s"}`+(calc.pool?` · shared pool ${sg(calc.pool)}`:"")+loans.filter(L=>calc.byLoan.get(L.id)).map(L=>` · ${L.lender||"Loan"} ${sg(calc.byLoan.get(L.id))}`).join("")})]}),
    lnLbl("COUNT FROM MONTH"),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{type:"month",value:T.start||"",onChange:e=>sT(x=>({...x,start:e.target.value||null})),style:{...riDateInp(),flex:1}}),T.start&&chip(false,"From the start",()=>sT(x=>({...x,start:null})),"nostart")]}),
    t("div",{style:{fontSize:11,color:c.tm,marginTop:6,lineHeight:1.45},children:"Months before this are ignored. Below you can still switch any later month on or off."}),
    lnLbl("COUNT LOSSES FROM EXPENSES IN (OPTIONAL)"),
    o("select",{value:T.lossCat||"",onChange:e=>sT(x=>({...x,lossCat:e.target.value||null})),style:inS,children:[t("option",{key:"",value:"",children:"Don't count expenses"}),...cats.map(k=>t("option",{key:k.id,value:k.id,children:k.emoji+" "+k.label}))]}),
    o("div",{className:"f ia jb",style:{margin:"16px 0 4px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.2},children:"MONTHS"}),o("div",{className:"f",style:{gap:6},children:[chip(false,"All on",()=>setAll(true),"on"),chip(false,"All off",()=>setAll(false),"off")]})]}),
    !calc.months.length&&t("div",{style:{fontSize:12.5,color:c.tm,padding:"10px 0",lineHeight:1.5},children:"No trading profit entries yet. Log gains as income in the “Trading profits” category — or add a month manually below."}),
    ...calc.months.map(m=>{const isO=openM===m.mk,col=m.total>=0?c.mt:c.co;return o("div",{key:m.mk,style:{borderTop:`1px solid ${c.brs}`,padding:"10px 0",opacity:m.counted?1:.55},children:[
      o("div",{className:"f ia",style:{gap:10},children:[sw(m.on,()=>setMo(m.mk,{on:!m.on}),"Count "+riMonthLabel(m.mk)),
        o("button",{onClick:()=>sOpenM(isO?null:m.mk),className:"f1 minw0 f ia jb act98 trt",style:{gap:8,background:"transparent",border:"none",color:"inherit",textAlign:"left",padding:0},children:[
          o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13.5,color:c.tx,fontWeight:500},children:riMonthLabel(m.mk)}),t("div",{className:"tru",style:{fontSize:10.5,color:c.tm,marginTop:1},children:m.before?"before start month":[m.inc.length+" profit"+(m.loss.length?" · "+m.loss.length+" loss":""),m.override!=null?"edited":null,m.adjs.length?m.adjs.length+" adj":null,m.target?"→ "+((loans.find(L=>L.id===m.target)||{}).lender||"loan"):null].filter(Boolean).join(" · ")})]}),
          o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:col,textDecoration:m.counted?"none":"line-through"},children:sg(m.total)}),t("span",{style:{color:c.tm,transform:isO?"rotate(90deg)":"none",transition:"transform .2s"},children:"›"})]})]})]}),
      isO&&o("div",{className:"ri-in",style:{marginTop:10,paddingLeft:48},children:[
        o("div",{className:"f jb",style:{fontSize:12,color:c.td},children:[t("span",{children:"From entries"}),t("span",{style:{fontFamily:'var(--nf)'},children:`${fm(m.incSum,cur)}${m.lossSum?" − "+fm(m.lossSum,cur):""} = ${sg(m.auto)}`})]}),
        lnLbl("OVERRIDE THIS MONTH'S AMOUNT"),
        o("div",{className:"f ia",style:{gap:8},children:[t("input",{key:m.mk+"_o"+(m.override==null),defaultValue:m.override==null?"":String(m.override),inputMode:"decimal",placeholder:"Auto: "+sg(m.auto),onBlur:e=>{const v=e.target.value.replace(/[^\d.\-]/g,"");if(v===""||v==="-")clearMo(m.mk,["override"]);else if(isFinite(parseFloat(v)))setMo(m.mk,{override:parseFloat(v)})},style:{...inS,flex:1}}),m.override!=null&&chip(false,"Use entries",()=>clearMo(m.mk,["override"]),"ro")]}),
        lnLbl("ADD IT TO"),
        o("div",{className:"f fw",style:{gap:6},children:[chip(!m.target,"Shared pool",()=>clearMo(m.mk,["loanId"]),"pool"),...loans.map(L=>chip(m.target===L.id,(L.lender||"Loan"),()=>setMo(m.mk,{loanId:L.id}),L.id))]}),
        (m.inc.length+m.loss.length)>0&&o("div",{children:[lnLbl("ENTRIES · UNTICK TO IGNORE"),...[...m.inc.map(e=>({e,l:false})),...m.loss.map(e=>({e,l:true}))].map(({e,l})=>{const on=!T.skip.includes(e.id);return o("button",{key:e.id,onClick:()=>toggleSkip(e.id),className:"w100 f ia act99 trt",style:{gap:9,padding:"7px 0",background:"transparent",border:"none",color:"inherit",textAlign:"left",opacity:on?1:.5},children:[t("span",{style:{width:18,height:18,borderRadius:5,border:`1.5px solid ${on?c.ac:c.td}`,background:on?c.ac:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:on&&t(Check,{size:12,color:"#0a0a0a"})}),o("div",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:12.5,color:c.tx},children:e.merchant||e.payee||e.note||(l?"Loss":"Trading profit")}),t("div",{style:{fontSize:10.5,color:c.tm},children:lnFmtD(e.date)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:l?c.co:c.mt},children:(l?"−":"+")+fm(e.amount,cur)})]})})]}),
        lnLbl("ADJUSTMENTS (BROKERAGE, TAX, CORRECTIONS…)"),
        ...m.adjs.map(a=>o("div",{key:a.id,className:"f ia jb",style:{padding:"6px 0",gap:8},children:[t("span",{className:"tru",style:{fontSize:12.5,color:c.td},children:a.note||"Adjustment"}),o("div",{className:"f ia",style:{gap:8,flexShrink:0},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:a.amount<0?c.co:c.mt},children:sg(a.amount)}),t("button",{onClick:()=>sT(x=>({...x,adj:x.adj.filter(q=>q.id!==a.id)})),"aria-label":"Remove adjustment",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16},children:"×"})]})]})),
        o("div",{className:"f",style:{gap:8,marginTop:4},children:[t("input",{value:aAmt,inputMode:"decimal",placeholder:"± amount",onChange:e=>sAAmt(e.target.value.replace(/[^\d.\-]/g,"")),style:{...inS,width:110}}),t("input",{value:aNote,placeholder:"Note",onChange:e=>sANote(e.target.value),style:{...inS,flex:1,minWidth:0}}),lnBtn("Add",()=>addAdj(m.mk),true,{flex:"none",padding:"0 14px"})]}),
        !m.inc.length&&!m.loss.length&&!m.adjs.length&&t("button",{onClick:()=>{sT(x=>{const mm={...x.months};delete mm[m.mk];return{...x,months:mm}});sOpenM(null)},className:"act95 trt",style:{marginTop:10,background:"transparent",border:"none",color:c.ro,fontSize:12},children:"Remove this month"})]})]})}),
    lnLbl("ADD A MONTH MANUALLY"),
    o("div",{className:"f ia",style:{gap:8},children:[t("input",{type:"month",value:addMk,onChange:e=>sAddMk(e.target.value),style:{...riDateInp(),flex:1}}),lnBtn("Add",()=>{if(addMk&&!calc.months.some(m=>m.mk===addMk)){setMo(addMk,{override:0});sOpenM(addMk);sAddMk("")}},true,{flex:"none",padding:"0 18px",opacity:addMk?1:.5})]}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn("Save",()=>onSave(T),true)]})]})});
}

// --- Trading tab: the profit (or loss) behind the trading figure, day by day ---
// Every entry that feeds the figure, newest first, each marked as counted or not and why.
function riTradeDays(tr){
  const skip=new Set((tr.T&&tr.T.skip)||[]);
  const months=tr.months.map(m=>{
    const over=m.override!=null,byDay=new Map();
    [...m.inc.map(e=>({e,loss:false})),...m.loss.map(e=>({e,loss:true}))].sort((a,b)=>b.e.date-a.e.date).forEach(x=>{
      const sk=skip.has(x.e.id),amt=x.loss?-x.e.amount:x.e.amount;
      const why=!m.on?"month is switched off":m.before?"before the start month":sk?"ignored":over?"month amount overridden":null;
      const row={...x,amt,counted:m.counted&&!sk&&!over,why},k=lnDay(x.e.date);
      let g=byDay.get(k);if(!g){g={day:k,ents:[],counted:0,all:0,n:0};byDay.set(k,g)}
      g.ents.push(row);g.all=lnR2(g.all+amt);if(row.counted){g.counted=lnR2(g.counted+amt);g.n++}
    });
    return{m,days:[...byDay.values()].sort((a,b)=>b.day-a.day)};
  });
  const live=months.flatMap(g=>g.days).filter(d=>d.n>0);
  return{months,live,
    best:live.reduce((a,d)=>!a||d.counted>a.counted?d:a,null),worst:live.reduce((a,d)=>!a||d.counted<a.counted?d:a,null),
    up:live.filter(d=>d.counted>0).length,down:live.filter(d=>d.counted<0).length,
    avg:live.length?lnR2(live.reduce((a,d)=>a+d.counted,0)/live.length):0};
}
function RiTradingDays({tr,loans,cur,onTx,onManage}){
  const[only,sOnly]=useState(false);
  const dd=riTradeDays(tr),sg=v=>(v<0?"−":"+")+fm(Math.abs(v),cur),yr=new Date().getFullYear();
  const dl=ts=>{const d=new Date(ts);return d.toLocaleDateString("en-GB",{weekday:"short",day:"numeric",month:"short",...(d.getFullYear()!==yr?{year:"numeric"}:{})})};
  const tile=(k,v,sub,col)=>o("div",{key:k,style:{flex:1,minWidth:0,background:c.sf2,borderRadius:10,padding:"9px 11px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col,marginTop:3},children:v}),t("div",{className:"tru",style:{fontSize:10,color:c.tm,marginTop:1},children:sub})]});
  if(!tr.months.length)return lnCard([
    t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:6},children:"📊 No trading profit logged yet"}),
    t("div",{key:"b",style:{fontSize:12.5,color:c.td,lineHeight:1.5},children:"Log what you make trading as income in the “Trading profits” category and each day shows up here with its amount. You choose the start month and which months count."}),
    t("button",{key:"m",onClick:onManage,className:"w100 act95 trt",style:{marginTop:12,padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.ac,fontSize:13},children:"Manage trading profit"})]);
  const blocks=dd.months.map(g=>{
    const m=g.m,days=g.days.map(d=>({...d,ents:only?d.ents.filter(x=>x.counted):d.ents})).filter(d=>d.ents.length);
    if(only&&!m.counted)return null;
    const chip=m.counted?["Counted",c.mt]:!m.on?["Off",c.tm]:["Before start",c.tm];
    const lender=m.target?((loans||[]).find(L=>L.id===m.target)||{}).lender:null;
    return{m,days,chip,lender};
  }).filter(Boolean);
  return o(Fragment,{children:[
    lnCard([
      t("div",{key:"t",style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1.5},children:"TRADING PROFIT · DAY BY DAY"}),
      o("div",{key:"v",style:{margin:"6px 0 12px"},children:[t(CountUp,{v:tr.total,fmt:v=>sg(v),style:{fontFamily:'var(--nf)',fontSize:28,fontWeight:300,color:tr.total>=0?c.mt:c.co}}),t("span",{style:{fontSize:12,color:c.td},children:"  counted"})]}),
      o("div",{key:"s",className:"f",style:{gap:8},children:[
        tile("TRADING DAYS",String(dd.live.length),dd.live.length?`${dd.up} up · ${dd.down} down`:"none counted",c.tx),
        tile("BEST DAY",dd.best?sg(dd.best.counted):"—",dd.best?dl(dd.best.day):"",dd.best&&dd.best.counted>=0?c.mt:c.co),
        tile("AVG / DAY",dd.live.length?sg(dd.avg):"—","per trading day",dd.avg>=0?c.mt:c.co)]}),
      dd.worst&&dd.worst.counted<0&&t("div",{key:"w",style:{fontSize:11,color:c.co,marginTop:8},children:"Worst day "+sg(dd.worst.counted)+" · "+dl(dd.worst.day)})
    ],{animation:RI_ANIM}),
    o("div",{className:"f ia jb",style:{margin:"2px 0 12px",gap:8},children:[
      o("div",{className:"f",style:{gap:6},children:[riChip(!only,"All entries",()=>sOnly(false),"all"),riChip(only,"Counted only",()=>sOnly(true),"cnt")]}),
      t("button",{onClick:onManage,className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"5px 11px",flexShrink:0},children:"Manage"})]}),
    !blocks.length&&t("div",{style:{textAlign:"center",color:c.tm,fontSize:13,padding:"26px 0"},children:"Nothing counted yet. Switch to All entries, or change the start month in Manage."}),
    ...blocks.map(({m,days,chip,lender},bi)=>o("div",{key:m.mk,className:"ri-in",style:{animationDelay:Math.min(bi,6)*60+"ms",marginBottom:16},children:[
      o("div",{className:"f ia jb",style:{margin:"0 2px 8px",gap:8},children:[
        o("div",{className:"f ia minw0",style:{gap:8},children:[t("span",{style:{fontFamily:c.hf,fontSize:15,fontWeight:600,color:c.tx},children:riMonthLabel(m.mk)}),t("span",{style:{fontSize:9.5,color:chip[1],border:`1px solid ${chip[1]}66`,borderRadius:999,padding:"1px 7px",flexShrink:0},children:chip[0]}),lender&&t("span",{className:"tru",style:{fontSize:10.5,color:c.tm},children:"→ "+lender})]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:m.counted?(m.total>=0?c.mt:c.co):c.tm,textDecoration:m.counted?"none":"line-through",flexShrink:0},children:sg(m.total)})]}),
      o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,overflow:"hidden",opacity:m.counted?1:.62},children:[
        m.override!=null&&o("div",{className:"f ia jb",style:{padding:"9px 14px",background:c.sf2,gap:10,fontSize:11.5,color:c.td},children:[t("span",{children:"✎ You set this month to "+sg(m.override)}),t("span",{style:{color:c.tm},children:"entries add up to "+sg(m.auto)})]}),
        ...days.map((d,i)=>{
          const dim=d.n===0,show=d.n>0?d.counted:d.all,col=show>=0?c.mt:c.co,one=d.ents.length===1;
          const entry=(x,solo)=>o("button",{key:x.e.id,onClick:()=>onTx&&onTx(x.e),className:"w100 f ia jb act98 trt",style:{background:"transparent",border:"none",color:"inherit",textAlign:"left",gap:10,padding:solo?"11px 14px":"5px 0",opacity:x.counted?1:.55},children:[
            o("div",{className:"tl minw0",children:[solo&&t("div",{style:{fontSize:13,color:c.tx,fontWeight:500},children:dl(d.day)}),t("div",{className:"tru",style:{fontSize:11.5,color:c.tm,marginTop:solo?2:0},children:(x.e.merchant||x.e.payee||x.e.note||(x.loss?"Trading loss":"Trading profit"))+(x.e.hasTime?" · "+new Date(x.e.date).toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"}):"")+(x.why?" · "+x.why:"")})]}),
            t("span",{style:{fontFamily:'var(--nf)',fontSize:solo?14:12.5,color:x.amt>=0?c.mt:c.co,flexShrink:0,textDecoration:x.counted?"none":"line-through"},children:sg(x.amt)})]});
          return o("div",{key:d.day,style:{borderTop:i||m.override!=null?`1px solid ${c.brs}`:"none"},children:one?entry(d.ents[0],true):o("div",{style:{padding:"11px 14px"},children:[
            o("div",{className:"f ia jb",style:{marginBottom:3},children:[t("span",{style:{fontSize:13,color:c.tx,fontWeight:500},children:dl(d.day)}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:col,opacity:dim?.55:1,textDecoration:dim?"line-through":"none"},children:sg(show)})]}),
            ...d.ents.map(x=>entry(x,false))]})});
        }),
        ...m.adjs.map((a,i)=>o("div",{key:a.id,className:"f ia jb",style:{padding:"10px 14px",gap:10,borderTop:days.length||m.override!=null||i?`1px solid ${c.brs}`:"none"},children:[o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:"± Adjustment"}),t("div",{className:"tru",style:{fontSize:11.5,color:c.tm,marginTop:2},children:a.note||"Added by you for "+riMonthLabel(m.mk)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:14,color:a.amount>=0?c.mt:c.co,flexShrink:0},children:sg(Number(a.amount)||0)})]})),
        !days.length&&!m.adjs.length&&m.override==null&&t("div",{style:{padding:"12px 14px",fontSize:12,color:c.tm},children:"No entries this month."})]})]}))]});
}

// Overview card: what trading added, month by month.
function RiTradingCard({tr,loans,cur,onManage,onDays}){
  const m=RiMounted(),shown=[...tr.months].filter(x=>x.counted).reverse().slice(-12),mx=Math.max(1,...shown.map(x=>Math.abs(x.total))),sg=v=>(v<0?"−":"+")+fm(Math.abs(v),cur);
  return lnCard([
    o("div",{key:"h",className:"f ia jb",children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"📊 Trading profit"}),o("div",{className:"f ia",style:{gap:6},children:[tr.months.length>0&&onDays&&t("button",{onClick:onDays,className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"Day by day ›"}),t("button",{onClick:onManage,className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px"},children:"Manage"})]})]}),
    tr.months.length?o("div",{key:"b",children:[
      o("div",{style:{margin:"8px 0 4px"},children:[t(CountUp,{v:tr.total,fmt:v=>sg(v),style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:tr.total>=0?c.mt:c.co}}),t("span",{style:{fontSize:12,color:c.td},children:"  added to returns"})]}),
      t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.45},children:`${tr.counted} of ${tr.months.length} month${tr.months.length===1?"":"s"} counted`+(tr.T.start?" · from "+riMonthLabel(tr.T.start):" · from the start")+(tr.pool&&loans.some(L=>tr.byLoan.get(L.id))?` · pool ${sg(tr.pool)}`:"")}),
      shown.length>0&&o("div",{className:"f",style:{gap:4,alignItems:"flex-end",height:62,marginTop:12},children:shown.map(x=>t("div",{key:x.mk,title:riMonthLabel(x.mk)+" "+sg(x.total),style:{flex:1,height:m?Math.max(3,Math.abs(x.total)/mx*58):3,background:x.total>=0?c.mt:c.co,borderRadius:3,transition:"height .8s cubic-bezier(.2,.8,.2,1)",opacity:.9}}))}),
      shown.length>1&&o("div",{className:"f jb",style:{fontSize:9.5,color:c.tm,marginTop:4,fontFamily:'var(--nf)'},children:[t("span",{children:riMonthLabel(shown[0].mk)}),t("span",{children:riMonthLabel(shown[shown.length-1].mk)})]})]})
    :t("div",{key:"e",style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginTop:6},children:"Made money trading with your loan funds? Log it as income in the “Trading profits” category, then choose the month it starts and which months count. It's added to your reinvestment returns."})
  ],{animation:RI_ANIM});
}

function riLoanSummary(data,L){
  const items=riOf(data,L.id).map(inv=>({inv,s:riStats(inv,lnCurRate(L))}));
  const sum=f=>lnR2(items.reduce((a,x)=>a+f(x.s),0));
  // Trading capital recorded in "Where it went" is money at work too, so it counts in the yearly return.
  const nowT=Date.now(),tYrs=ffTradingCapital(data,L.id).reduce((a,e)=>a+ffNum(e.amount)*Math.max(0,(nowT-e.date)/RI_YR),0);
  const trade=riTradeFor(data,L.id),P=sum(s=>s.P),ret=lnR2(sum(s=>s.ret)+trade),cost=riLoanCost(L),moneyYrs=items.reduce((a,x)=>a+x.s.P*x.s.yrs,0)+tYrs;
  const base=L.kind==="od"?(L.limit||L.principal||0):L.kind==="flexi"?loanFlexi(L).borrowed:(L.principal||0);
  return{items,trade,P,value:sum(s=>s.value),payouts:sum(s=>s.payouts),ret,cost,net:lnR2(ret-cost),hurdleNet:sum(s=>s.net),
    annual:(items.some(x=>x.s.annual!=null)||tYrs>0)&&moneyYrs>0?ret/moneyYrs*100:null,rate:lnCurRate(L),base,deployed:base>0?Math.min(100,P/base*100):0};
}
// Earning vs paying, as two bars.
function riRateBars(annual,rate){
  const mx=Math.max(Math.abs(annual||0),rate||0,1),good=annual!=null&&annual>=rate;
  const bar=(l,v,col)=>o("div",{key:l,style:{marginBottom:8},children:[o("div",{className:"f jb",style:{fontSize:12,color:c.td,marginBottom:4},children:[t("span",{children:l}),t("span",{style:{fontFamily:'var(--nf)',color:col},children:v==null?"too early":riPct(v)+" / yr"})]}),t("div",{style:{height:8,borderRadius:4,background:c.sf2,overflow:"hidden"},children:t("div",{style:{width:(v==null?0:Math.min(100,Math.abs(v)/mx*100))+"%",height:"100%",background:col,borderRadius:4}})})]});
  return o("div",{children:[bar("Reinvestment earns",annual,annual==null?c.tm:good?c.mt:c.co),bar("Loan charges",rate,c.gd)]});
}
const riDateInp=()=>({...lnInp(),display:"block",minWidth:0,maxWidth:"100%",minHeight:50,textAlign:"left",WebkitAppearance:"none",appearance:"none"});
function RiFormSheet({L,data,inv,onClose,onSave}){
  const iE=!!inv;
  const[f,sF]=useState({type:iE?(inv.type||"other"):"other",name:iE?(inv.name||""):"",invested:iE?String(inv.invested??""):"",date:lnYMD(iE&&inv.startDate?inv.startDate:Date.now()),rate:iE&&inv.rate!=null?String(inv.rate):"",current:iE&&inv.current!=null?String(inv.current):"",maturity:iE&&inv.maturityDate?lnYMD(inv.maturityDate):"",freq:iE&&inv.payFreq>0?inv.payFreq:0,exit:iE&&riExited(inv)?String(inv.exitValue):"",exitDate:iE&&inv.exitDate?lnYMD(inv.exitDate):lnYMD(Date.now()),note:iE?(inv.note||""):""});
  const set=(k,v)=>sF(p=>({...p,[k]:v}));
  const num=(k,ph)=>t("input",{value:f[k],inputMode:"decimal",placeholder:ph||"",onChange:e=>set(k,e.target.value.replace(/[^\d.]/g,"")),style:lnInp()});
  const mkt=riMarket(f.type),hasExit=f.exit!=="";
  // The expected return can be negative (an investment expected to lose money); nothing typed, a lone "-" or "." means "not set".
  const rv=mkt?null:sgnVal(f.rate),rateBad=rv!=null&&rv<SGN_MIN;
  const ok=!!(f.name.trim()&&parseFloat(f.invested)>0&&lnFromYMD(f.date)&&(!hasExit||lnFromYMD(f.exitDate))&&!rateBad);
  // What is typed so far, as a gain or loss in words (value + payouts − invested).
  const P0=parseFloat(f.invested)||0,paid0=iE?(inv.payouts||[]).reduce((a,p)=>a+(Number(p.amount)||0),0):0,cv0=f.current!==""?(parseFloat(f.current)||0):null,ev0=parseFloat(f.exit)||0;
  const pnl=P0>0&&(hasExit||cv0!=null||paid0>0||(f.type==="fd"&&rv))?riPnlNote(P0,hasExit?ev0:invCurrent({type:f.type,invested:P0,startDate:lnFromYMD(f.date),rate:rv,current:cv0}),paid0,hasExit,mkt,data.currency):null;
  const hint=x=>t("div",{style:{fontSize:11,color:c.tm,marginTop:5,lineHeight:1.4},children:x});
  const save=()=>{if(!ok)return;let cv=f.current!==""?parseFloat(f.current)||0:null;
    // Selling sets the holding's value to the exit value so My Investments shows the realised figure; clearing the exit restores the last known value.
    const ev=hasExit?parseFloat(f.exit)||0:null;
    if(hasExit)cv=ev;else if(iE&&riExited(inv)){const vl=[...(inv.valueLog||[])].sort((a,b)=>b.date-a.date)[0];cv=vl?vl.value:null}
    const patch={type:f.type,name:f.name.trim(),emoji:iE&&inv.type===f.type&&inv.emoji?inv.emoji:invType(f.type).emoji,invested:parseFloat(f.invested),startDate:lnFromYMD(f.date),rate:rv,current:cv,maturityDate:!mkt&&f.maturity?lnFromYMD(f.maturity):null,payFreq:mkt?0:f.freq,exitValue:ev,exitDate:hasExit?lnFromYMD(f.exitDate):null,note:f.note.trim()};
    // A changed current value is also kept in the value history.
    if(!hasExit&&cv!=null&&(!iE||cv!==inv.current))patch.valueLog=[...((iE&&inv.valueLog)||[]),{id:"rv_"+uid(),date:Date.now(),value:cv}];
    onSave(patch)};
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(iE?"Edit reinvestment":"Add reinvestment",`Money from ${L.lender||"this loan"} put into an investment. It also shows in My Investments.`),
    lnLbl("TYPE"),t("div",{className:"f fw",style:{gap:6},children:INV_TYPES.map(x=>t("button",{key:x.id,onClick:()=>set("type",x.id),className:"act95 tr",style:{padding:"7px 12px",borderRadius:999,fontSize:12,background:f.type===x.id?c.sf3:"transparent",border:`1px solid ${f.type===x.id?x.color:c.brs}`,color:f.type===x.id?c.tx:c.td},children:x.emoji+" "+x.label}))}),
    lnLbl("NAME (E.G., SGB 2026 SERIES I, BANK FD)"),t("input",{value:f.name,autoFocus:!iE,onChange:e=>set("name",e.target.value),style:lnInp()}),
    lnLbl("AMOUNT INVESTED ("+data.currency+")"),num("invested","0"),
    lnLbl(mkt?"BUY DATE":"DATE INVESTED"),t("input",{type:"date",value:f.date,onChange:e=>set("date",e.target.value),style:riDateInp()}),
    !mkt&&lnLbl("EXPECTED RETURN % YEARLY (OPTIONAL)"),!mkt&&t(SgnInp,{value:f.rate,onChange:v=>set("rate",v),placeholder:"e.g. 8",style:lnInp()}),
    !mkt&&(rateBad?t("div",{style:{fontSize:11.5,color:c.ro,marginTop:5,lineHeight:1.4},children:"A yearly return can't be below −100%."}):hint(rv!=null&&rv<0?`Recorded as losing ${Math.abs(rv)}% a year. Tap “− Loss” to switch it back to a gain.`:`${L.lender||"The loan"} charges ${riPct(lnCurRate(L))} a year. Losing money on this one? Tap “+ Gain” to switch it to a loss.`)),
    !hasExit&&lnLbl(mkt?"CURRENT MARKET VALUE (OPTIONAL)":"CURRENT VALUE (OPTIONAL)"),!hasExit&&num("current",f.type==="fd"?"Leave empty to grow at the expected rate":"Leave empty if unchanged"),
    !hasExit&&(pnl||hint("Worth less than you invested? Enter the lower value and it's recorded as a loss.")),
    !mkt&&lnLbl("MATURITY DATE (OPTIONAL)"),!mkt&&t("input",{type:"date",value:f.maturity,onChange:e=>set("maturity",e.target.value),style:riDateInp()}),
    !mkt&&lnLbl("PAYOUT FREQUENCY (FOR REMINDERS)"),!mkt&&t("div",{className:"f fw",style:{gap:6},children:RI_FREQ.map(([k,l])=>t("button",{key:k,onClick:()=>set("freq",k),className:"act95 tr",style:{padding:"7px 12px",borderRadius:999,fontSize:12,background:f.freq===k?c.sf3:"transparent",border:`1px solid ${f.freq===k?c.ac:c.brs}`,color:f.freq===k?c.tx:c.td},children:l}))}),
    lnLbl(mkt?"SOLD FOR / EXIT VALUE (OPTIONAL)":"EXIT / REDEEMED VALUE (OPTIONAL)"),num("exit","Fill in once you sell to lock in the P&L"),
    hasExit&&pnl,
    hasExit&&lnLbl(mkt?"SELL DATE":"EXIT DATE"),hasExit&&t("input",{type:"date",value:f.exitDate,onChange:e=>set("exitDate",e.target.value),style:riDateInp()}),
    lnLbl("NOTE (OPTIONAL)"),t("input",{value:f.note,onChange:e=>set("note",e.target.value),style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[lnBtn("Cancel",onClose),lnBtn(iE?"Save":"Add",save,true,ok?null:{opacity:.5})]})
  ]})});
}
// One sheet for a payout received or a value update (add or edit).
function RiEntrySheet({data,inv,kind,entry,onClose,onSave,onDelete}){
  const pay=kind==="pay";
  const[amt,sAmt]=useState(entry?String(pay?entry.amount:entry.value):"");const[date,sDate]=useState(lnYMD(entry?entry.date:Date.now()));const[note,sNote]=useState(entry&&entry.note||"");
  const ok=parseFloat(amt)>=(pay?0.01:0)&&amt!==""&&lnFromYMD(date);
  // A value below what was invested is a loss: say so as it's typed (value + payouts − invested).
  const P=Number(inv.invested)||0,paid=(inv.payouts||[]).reduce((a,p)=>a+(Number(p.amount)||0),0),av=parseFloat(amt);
  const gl=!pay&&(amt!==""&&isFinite(av)?riPnlNote(P,av,paid,false,riMarket(inv.type),data.currency):t("div",{style:{fontSize:11,color:c.tm,marginTop:5,lineHeight:1.4},children:`Worth less than the ${fm(P,data.currency)} you invested? Enter the lower value and it's recorded as a loss.`}));
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(pay?(entry?"Edit payout":"Payout received"):(entry?"Edit value update":"Update value"),pay?"Interest, dividend, coupon or part redemption you received from "+inv.name+".":"What "+inv.name+" is worth on this date. The latest update is used as its current value."),
    lnLbl((pay?"AMOUNT RECEIVED":"VALUE")+" ("+data.currency+")"),t("input",{value:amt,inputMode:"decimal",autoFocus:true,onChange:e=>sAmt(e.target.value.replace(/[^\d.]/g,"")),style:lnInp()}),
    gl,
    lnLbl("DATE"),t("input",{type:"date",value:date,onChange:e=>sDate(e.target.value),style:riDateInp()}),
    pay&&lnLbl("NOTE (OPTIONAL)"),pay&&t("input",{value:note,placeholder:"e.g., Half-yearly interest",onChange:e=>sNote(e.target.value),style:lnInp()}),
    o("div",{className:"f",style:{gap:10,marginTop:18},children:[entry?lnBtn("Delete",onDelete,false,{color:c.ro}):lnBtn("Cancel",onClose),lnBtn("Save",()=>{if(!ok)return;const d=lnFromYMD(date),a=parseFloat(amt);onSave(pay?{id:entry?entry.id:"rp_"+uid(),date:d,amount:a,note:note.trim()}:{id:entry?entry.id:"rv_"+uid(),date:d,value:a})},true,ok?null:{opacity:.5})]})
  ]})});
}
// Details of one reinvestment: numbers vs the loan, full history, and every action.
// Reinvestments that are also Zerodha holdings: listed, but counted once (in Zerodha).
function RiDupCard({data,loanId,onOpen,onNotSame}){
  const list=riDupsOf(data,loanId),cur=data.currency;if(!list.length)return null;
  return o("div",{style:{padding:"14px 16px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,marginBottom:12},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.2},children:"ALSO IN ZERODHA · COUNTED ONCE"}),
    t("div",{style:{fontSize:11.5,color:c.td,margin:"4px 0 4px",lineHeight:1.45},children:`${list.length===1?"This holding is":"These holdings are"} in Zerodha Portfolio too, so ${list.length===1?"it is":"they are"} counted there, not added again.`}),
    ...list.map(({inv,m})=>o("div",{key:inv.id,className:"f ia jb",style:{gap:10,padding:"10px 0",borderTop:`1px solid ${c.brs}`},children:[
      o("button",{onClick:onOpen?()=>onOpen(inv):undefined,className:"tl minw0 act98",style:{flex:1,background:"transparent",border:"none",padding:0,color:"inherit",textAlign:"left"},children:[t("div",{className:"tru",style:{fontSize:13.5,fontWeight:600,color:c.tx},children:inv.name}),t("div",{className:"tru",style:{fontSize:11,color:c.tm,marginTop:2},children:fs(+inv.invested||0,cur)+" · same as "+m.label+(m.how==="hand"?" (linked by you)":"")})]}),
      onNotSame&&t("button",{onClick:()=>onNotSame(inv),className:"act95 trt",style:{flexShrink:0,padding:"6px 10px",borderRadius:999,background:"transparent",border:`1px solid ${c.brs}`,color:c.td,fontSize:11.5},children:"Not the same"})]}))]});
}
// On a reinvestment: link it to (or unlink it from) the same holding in Zerodha.
function RiZjLink({data,inv,onSet}){
  const zj=zjOf(data);if(!onSet||!(zj.fills.length||zj.mf.length)||inv.type==="fd"||inv.type==="nps")return null;
  const m=riZjDups(data).get(inv.id),[pick,sPick]=useState(false);
  const syms=[...new Set(zj.fills.map(f=>f.sym))].sort(),mfs=zj.mf;
  if(m)return o("div",{style:{marginTop:12,padding:"10px 12px",borderRadius:12,background:c.sk+"14",border:`1px solid ${c.sk}33`,fontSize:12.5,color:c.td,lineHeight:1.45},children:[
    "💹 Same as ",t("b",{style:{color:c.tx},children:m.label})," in Zerodha — counted there once, not added again. ",
    t("button",{onClick:()=>onSet({zjSame:false}),className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:12.5,fontWeight:600,padding:0},children:"Not the same"})]});
  return o("div",{style:{marginTop:12},children:[
    t("button",{onClick:()=>sPick(!pick),className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:12.5,fontWeight:600,padding:0},children:pick?"Cancel":"💹 Also in Zerodha? Link it so it's counted once ›"}),
    pick&&t("div",{className:"f fw",style:{gap:6,marginTop:8},children:[...syms.map(x=>[{sym:x},x]),...mfs.map(x=>[{mf:x.id},x.name])].map(([v,l])=>t("button",{key:l,onClick:()=>{onSet({zjSame:v});sPick(false)},className:"act95 trt",style:{padding:"6px 11px",borderRadius:999,fontSize:12,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx},children:l}))})]});
}
function RiDetailSheet({L,data,inv,onClose,onAct,onSet}){
  const cur=data.currency,s=riStats(inv,lnCurRate(L)),tp=invType(inv.type),good=s.net>=0,mkt=riMarket(inv.type),pl=s.closed?"Realised P&L":mkt?"Unrealised P&L":"Total return";
  const hist=[{k:"start",date:inv.startDate||inv.createdAt,l:mkt?"Bought":"Invested",v:"−"+fm(s.P,cur),col:c.tx},
    ...(s.closed?[{k:"exit",date:s.end,l:mkt?"Sold":"Exited",v:"+"+fm(s.value,cur),col:c.mt}]:[]),
    ...(inv.payouts||[]).map(p=>({k:"pay",e:p,date:p.date,l:(mkt?"Dividend":"Payout")+(p.note?" · "+p.note:""),v:"+"+fm(p.amount,cur),col:c.mt})),
    ...(inv.valueLog||[]).map(v=>({k:"val",e:v,date:v.date,l:"Value updated",v:fm(v.value,cur),col:c.td}))].sort((a,b)=>b.date-a.date);
  const kv=(k,v,col)=>o("div",{key:k,className:"f jb",style:{padding:"7px 0",borderBottom:`1px solid ${c.brs}`,gap:12,fontSize:13},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{color:col||c.tx,fontFamily:'var(--nf)',textAlign:"right"},children:v})]});
  const act=(l,f,primary)=>lnBtn(l,f,primary,{fontSize:13,padding:"11px 0"});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(tp.emoji+" "+inv.name,`${tp.label} · ${mkt?"bought":"since"} ${lnFmtD(inv.startDate||inv.createdAt)}${s.closed?" · "+(mkt?"sold ":"exited ")+lnFmtD(s.end):inv.maturityDate?" · matures "+lnFmtD(inv.maturityDate):""}`),
    o("div",{style:{background:(good?c.mt:c.co)+"18",border:`1px solid ${(good?c.mt:c.co)}55`,borderRadius:12,padding:"12px 14px",marginBottom:12},children:[
      t("div",{style:{fontSize:12,color:c.td},children:good?"Ahead of the loan by":"Behind the loan by"}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:24,color:good?c.mt:c.co,marginTop:2},children:fm(Math.abs(s.net),cur)}),
      t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:`${pl} ${riSigned(s.ret,cur)}${s.pnlPct!=null?" ("+(s.pnlPct>=0?"+":"−")+Math.abs(s.pnlPct).toFixed(1)+"%)":""} minus ${fm(s.cost,cur)} the loan charges for ${fm(s.P,cur)} over ${s.yrs<1?Math.max(0,Math.round(s.yrs*12))+" mo":s.yrs.toFixed(1)+" yrs"}`})]}),
    riRateBars(s.annual,lnCurRate(L)),
    !mkt&&inv.rate!=null&&t("div",{style:{fontSize:11.5,color:c.tm,margin:"-2px 0 8px"},children:`Expected ${riPct(inv.rate)} / yr`+(s.annual!=null?` · actual ${riPct(s.annual)}`:"")}),
    kv(mkt?"Buy value":"Invested",fm(s.P,cur)),kv(s.closed?(mkt?"Exit (sell) value":"Exit value"):"Current value",fm(s.value,cur)),kv(mkt?"Dividends received":"Payouts received",fm(s.payouts,cur),c.mt),kv(pl,riSigned(s.ret,cur)+(s.pnlPct!=null?" · "+(s.pnlPct>=0?"+":"−")+Math.abs(s.pnlPct).toFixed(1)+"%":""),s.ret>=0?c.mt:c.co),kv("Loan cost for this money",fm(s.cost,cur),c.gd),
    o("div",{className:"f",style:{gap:8,marginTop:14},children:[act(mkt?"+ Dividend":"+ Payout",()=>onAct("pay"),true),!s.closed&&act("Update value",()=>onAct("val"))]}),
    o("div",{className:"f",style:{gap:8,marginTop:8},children:[act("✏️ Edit",()=>onAct("edit")),act("Remove",()=>onAct("del"),false)]}),
    t(RiZjLink,{data,inv,onSet}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9.5,color:c.tm,letterSpacing:1,margin:"18px 0 4px"},children:"HISTORY · TAP AN ENTRY TO EDIT"}),
    ...hist.map((h,i)=>t("button",{key:h.k+(h.e?h.e.id:i),onClick:()=>h.e&&onAct(h.k==="pay"?"pay":"val",h.e),className:"w100 f ia jb act99 trt",style:{padding:"9px 0",background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:h.l}),t("div",{style:{fontSize:11,color:c.tm},children:lnFmtD(h.date)})]}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:h.col,flexShrink:0},children:h.v})]}))
  ]})});
}
function RiLinkSheet({L,data,onClose,onLink}){
  const free=(data.investments||[]).filter(i=>!i.loanId);
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle("Link an existing holding",`Pick an investment from My Investments that was funded by ${L.lender||"this loan"}.`),
    free.length===0&&t("div",{style:{fontSize:12.5,color:c.tm,padding:"8px 0"},children:"Every holding in My Investments is already linked to a loan."}),
    ...free.map(i=>{const tp=invType(i.type);return t("button",{key:i.id,onClick:()=>onLink(i.id),className:"w100 f ia jb act99 trt",style:{padding:"11px 0",background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",gap:10},children:[t("span",{className:"tru",style:{fontSize:14,color:c.tx},children:(i.emoji||tp.emoji)+" "+i.name}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.td,flexShrink:0},children:fm(Number(i.invested)||0,data.currency)})]})})
  ]})});
}
// Summary for one loan: deployed, value, payouts, interest so far, net, earning vs paying.
function riSummaryCard(sm,cur,onTap,onFlow){
  const good=sm.net>=0;
  const kv=(k,v,col)=>o("div",{key:k,className:"f jb",style:{padding:"7px 0",borderTop:`1px solid ${c.brs}`,gap:12,fontSize:13},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{color:col||c.tx,fontFamily:'var(--nf)',textAlign:"right"},children:v})]});
  return lnCard([
    t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:2},children:"Is the reinvestment beating the loan?"}),
    o("div",{key:"v",style:{margin:"6px 0 12px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:good?c.mt:c.co},children:riSigned(sm.net,cur)}),t("span",{style:{fontSize:12.5,color:c.td},children:good?" ahead so far":" behind so far"})]}),
    o("div",{key:"b",children:[riRateBars(sm.annual,sm.rate)]}),
    o("div",{key:"d",style:{marginTop:6},children:[
      o("div",{className:"f jb",style:{fontSize:12,color:c.td,marginBottom:4},children:[t("span",{children:"Reinvested"}),t("span",{style:{fontFamily:'var(--nf)'},children:`${fs(sm.P,cur)} of ${fs(sm.base,cur)} · ${Math.round(sm.deployed)}%`})]}),
      t("div",{style:{height:6,borderRadius:3,background:c.sf2,overflow:"hidden",marginBottom:8},children:t("div",{style:{width:sm.deployed+"%",height:"100%",background:c.ac}})}),
      onFlow&&sm.deployed<99.5&&t("button",{onClick:onFlow,className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,padding:"0 0 8px"},children:`Where did the other ${Math.max(0,100-Math.round(sm.deployed))}% go? ›`})]}),
    kv("Current value",fm(sm.value,cur)),kv("Payouts received",fm(sm.payouts,cur),c.mt),sm.trade!==0&&kv("Trading profit",riSigned(sm.trade,cur),sm.trade>=0?c.mt:c.co),kv("Total return",riSigned(sm.ret,cur),sm.ret>=0?c.mt:c.co),kv("Loan interest so far",fm(sm.cost,cur),c.gd),
    t("div",{key:"n",style:{fontSize:10.5,color:c.tm,marginTop:8,lineHeight:1.45},children:"Return = current value + payouts + trading profit − invested. Loan interest = interest on EMIs due up to today plus charges."}),
    onTap&&t("button",{key:"go",onClick:onTap,className:"w100 act95 trt",style:{marginTop:10,background:"transparent",border:"none",color:c.ac,fontSize:13,padding:"4px 0"},children:"See each reinvestment ›"})
  ]);
}

