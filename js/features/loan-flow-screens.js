// === LOAN MONEY FLOW — screens ===
// The sheets and what each one saves, shared by the loan tab and the all-loans page.
// Jump to a holding in Zerodha Portfolio, or to the LAS tracker, from anywhere that has onView.
let _zjOpenSym=null;
function ffGoAuto(r,onView){
  if(!onView||!r)return;
  if(r.src==="las"){onView("las");return}
  _zjJump="holdings";_zjOpenSym=r.zj&&r.zj.sym||null;onView("zerodha");
}
// A row the app filled in by itself: what it is, where it came from, and the way to change it.
function FfAutoSheet({r,pools,cur,onClose,onGo,onSkip}){
  const p=pools.find(x=>x.id===r.loanId)||{name:"this loan"},z=r.src==="zj",val=z&&r.zj?r.zj.val:null,gain=val!=null?_r2(val-r.amount):null;
  const kv=(k,v,col)=>o("div",{key:k,className:"f ia jb",style:{padding:"10px 0",borderTop:`1px solid ${c.brs}`,fontSize:13.5},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{fontFamily:'var(--nf)',color:col||c.tx},children:v})]});
  return t(Sht,{onClose,children:o(Fragment,{children:[
    lnSheetTitle(r.h.name,z?`${p.name}'s money in Zerodha. It counts as Invested by itself.`:`From the LAS tracker. It counts as ${r.type==="own_int"?"LAS interest paid from LAS money":"LAS money that was repaid"} by itself.`),
    kv(z?"Put in":"Amount",fm(r.amount,cur)),val!=null&&!r.zj.rest&&kv("Worth now",fm(val,cur)),gain!=null&&!r.zj.rest&&kv("Gain",(gain>=0?"+":"−")+fm(Math.abs(gain),cur),gain>=0?c.mt:c.co),r.date?kv("Date",lnFmtD(r.date)):null,
    t("div",{style:{fontSize:11.5,color:c.tm,lineHeight:1.5,marginTop:8},children:z?"To change which loan paid for it, change “Bought with” on the holding in Zerodha Portfolio.":"Paid it from your own pocket instead? Tap “Not from LAS money” and it stops counting here."}),
    o("div",{className:"f",style:{gap:10,marginTop:16},children:[!z&&lnBtn("Not from LAS money",onSkip),lnBtn(z?"Open in Zerodha ›":"Open LAS tracker ›",onGo,true)]})
  ].filter(Boolean)})});
}
function useFfSheets({data,persist,fixedLoan,onOpenInvest,onView}){
  const[sh,sSh]=useState(null);
  const{commit,snack}=useFfUndo(data,persist);
  const pools=ffPools(data),tm=ffTypeMap(data),cur=data.currency,done=()=>sSh(null);
  const el=!sh?null
    :sh.k==="entry"?t(FfEntrySheet,{data,pools,tm,entry:sh.e,init:sh.init,fixedLoan,onClose:done,
      onSave:(en,isNew)=>{commit(isNew?ffPatch(data,{add:[en]}):ffPatch(data,{upd:[en]}),isNew?"Added":"Saved");done()},
      onDelete:en=>en.inv?sSh({k:"del",e:en}):(commit(ffPatch(data,{del:[en.id]}),"Deleted"),done()),
      onSplit:en=>sSh({k:"split",e:en}),
      onMoveBack:en=>{const p=ffMoveBack(data,en.id);if(p)commit(p,"Moved back to Reinvestments");done()}})
    :sh.k==="split"?t(FfSplitSheet,{entry:sh.e,pools,tm,cur,onClose:done,onSave:(upd,add)=>{commit(ffPatch(data,{upd,add}),"Split into two");done()}})
    :sh.k==="ai"?t(FfAiSheet,{data,scopeId:fixedLoan,initMode:sh.mode,onClose:done,onApply:(patch,label)=>{commit(patch,label);done()}})
    :sh.k==="inv"?t(FfInvSheet,{r:sh.r,pools,tm,cur,onClose:done,onOpen:()=>{done();onOpenInvest&&onOpenInvest(sh.r)},onMove:it=>{commit(ffMoveOut(data,[it]),"Moved out of Reinvestments");done()}})
    :sh.k==="auto"?t(FfAutoSheet,{r:sh.r,pools,cur,onClose:done,onGo:()=>{done();ffGoAuto(sh.r,onView)},onSkip:()=>{const r=sh.r;commit(ffPatch(data,{add:[{id:"ff_"+uid(),loanId:r.loanId,type:r.type,amount:r.amount,date:r.date,toId:null,toName:"",note:"Paid from my own money",src:"manual",lock:true,off:true,ref:r.ref}]}),"Not counted");done()}})
    :sh.k==="types"?t(FfTypesSheet,{data,onClose:done,onSave:list=>{commit(ffPatch(data,{types:list}),"Types saved");done()}})
    :sh.k==="del"?t(CSht,{onClose:done,title:"Delete for good?",subtitle:"This entry was moved out of Reinvestments. Deleting it removes the original holding completely. To keep the holding, use “Move back to Reinvestments” instead.",onConfirm:()=>{commit(ffPatch(data,{del:[sh.e.id]}),"Deleted");done()},confirmLabel:"Delete"})
    :null;
  return{open:sSh,el,snack,commit,pools,tm};
}
// The split in five plain groups (plus idle), for the hero and the loan cards.
const FF_HG=[["earn","Invested","#3FAE86"],["int","Interest","#E0A030"],["loans","Other loans","#E07A4A"],["spend","Spent","#B48AD6"],["lend","Lent out","#4FB8C4"]];
function ffHero(by,idle,tm){
  const v={earn:0,int:0,loans:0,spend:0,lend:0};
  by.forEach((amt,k)=>{const g=k==="own_int"||k==="other_int"?"int":k==="own_prin"||k==="other_emi"?"loans":ffTy(tm,k).g;v[g in v?g:"spend"]=lnR2(v[g in v?g:"spend"]+amt)});
  const segs=FF_HG.filter(([k])=>v[k]>0).map(([k,l,col])=>({key:k,label:l,col,v:v[k]}));
  if(idle>0)segs.push({key:"idle",label:"Idle",idle:true,v:idle});
  return segs;
}
// A ring split the same way, with the share working in the middle.
function FfRing({segs,total,size=58,label}){
  const tot=Math.max(total||0,segs.reduce((a,x)=>a+x.v,0));let at=0;
  return o("svg",{width:size,height:size,viewBox:"0 0 36 36",role:"img","aria-label":label||"split",style:{flexShrink:0,display:"block"},children:[
    t("circle",{cx:18,cy:18,r:15.9,fill:"none",stroke:c.sf2,strokeWidth:3.6}),
    ...(tot>0?segs.filter(x=>!x.idle&&x.v>0).map(x=>{const len=x.v/tot*100,el=t("circle",{key:x.key,cx:18,cy:18,r:15.9,fill:"none",stroke:x.col,strokeWidth:3.6,strokeDasharray:`${Math.max(.6,len-.6)} ${100-Math.max(.6,len-.6)}`,strokeDashoffset:25-at});at+=len;return el}):[]),
    t("text",{x:18,y:20.6,textAnchor:"middle",style:{fontFamily:'var(--nf)',fontSize:7.6,fill:c.tx},children:label||"—"})]});
}
const ffDot=(col,idle)=>t("span",{style:{width:8,height:8,borderRadius:3,flexShrink:0,background:idle?`repeating-linear-gradient(135deg,${c.sf3} 0 2px,${c.sf2} 2px 4px)`:col,border:idle?`1px solid ${c.br}`:"none"}});
// The top of Where it went: one number, one bar, the split, and the one thing worth acting on.
function FfHeroCard({cur,base,n,segs,earn,note,good}){
  const pct=base>0?Math.round(earn/base*100):0,tot=Math.max(base,segs.reduce((a,x)=>a+x.v,0))||1;
  return o("div",{className:"ri-in",style:{background:`linear-gradient(150deg,${c.mt}1c 0%,${c.sfg} 62%)`,border:`1px solid ${c.brs}`,borderRadius:22,padding:20,marginBottom:14},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.4},children:`${fs(base,cur)} BORROWED · ${n} LOAN${n===1?"":"S"}`}),
    o("div",{className:"f ia",style:{gap:12,margin:"8px 0 14px"},children:[t(CountUp,{v:pct,fmt:v=>Math.round(v)+"%",style:{fontFamily:'var(--nf)',fontSize:46,fontWeight:300,letterSpacing:-2,lineHeight:1,color:pct>=70?c.mt:pct>=30?c.gd:c.co}}),t("span",{style:{fontSize:14,color:c.td,lineHeight:1.25},children:["is working",t("br"),"for you"]})]}),
    t(FfBar,{segs,total:base,h:14}),
    t("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:"9px 16px",marginTop:14},children:segs.map(x=>o("div",{key:x.key,className:"f ia jb",style:{gap:6,fontSize:12.5,minWidth:0},children:[o("span",{className:"f ia minw0",style:{gap:7,color:c.td},children:[ffDot(x.col,x.idle),t("span",{className:"tru",children:x.label})]}),t("span",{style:{fontFamily:'var(--nf)',color:c.tx,flexShrink:0},title:Math.round(x.v/tot*100)+"%",children:fs(x.v,cur)})]}))}),
    note&&t("div",{style:{marginTop:14,padding:"10px 12px",borderRadius:12,background:(good?c.mt:c.gd)+"1a",fontSize:12.5,color:good?c.mt:c.gd,lineHeight:1.45},children:note})]});
}
const ffOpenRow=(hub,r)=>hub.open(r.derived?(r.src==="inv"?{k:"inv",r}:{k:"auto",r}):{k:"entry",e:r});
const ffTile=(k,v,sub,col)=>o("div",{key:k,style:{flex:1,minWidth:0,background:c.sf2,borderRadius:10,padding:"9px 11px"},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:8.5,color:c.tm,letterSpacing:.8},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14,color:col||c.tx,marginTop:3},children:v}),sub&&t("div",{className:"tru",style:{fontSize:10,color:c.tm,marginTop:1},children:sub})]});
// The sentences, in a soft box.
function FfWords({words}){
  return t("div",{style:{background:c.sf2,borderRadius:12,padding:"4px 12px",marginTop:12},children:words.map((w,i)=>o("div",{key:i,className:"f",style:{gap:9,padding:"9px 0",borderTop:i?`1px solid ${c.brs}`:"none",alignItems:"flex-start"},children:[t("span",{style:{fontSize:15,flexShrink:0,lineHeight:1.35},children:w.e}),t("span",{style:{fontSize:12.5,color:w.warn?c.gd:c.td,lineHeight:1.5},children:w.t})]}))});
}
// Is it worth it? The invested part against the loan's rate, the whole loan's result, and what borrowed-money interest costs.
function FfVerdict({data,pool,sm}){
  const cur=data.currency;
  const kv=(k,v,col,sub)=>o("div",{key:k,style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`},children:[o("div",{className:"f jb",style:{gap:12,fontSize:13},children:[t("span",{style:{color:c.td},children:k}),t("span",{style:{color:col||c.tx,fontFamily:'var(--nf)',textAlign:"right"},children:v})]}),sub&&t("div",{style:{fontSize:11,color:c.tm,marginTop:2,lineHeight:1.4},children:sub})]});
  const carry=sm.intAmt>0&&kv("Interest paid with borrowed money",fm(sm.intAmt,cur),c.gd,`Costs about ${fm(sm.carryYr,cur)} a year in extra interest (${fm(sm.carrySoFar,cur)} so far).`);
  const idle=sm.idle>0&&kv("Not used yet",fm(sm.idle,cur),c.tx,`Costs about ${fm(sm.idleYr,cur)} a year while it sits unused.`);
  if(!pool.L){
    const paid=ffLasInterest(data);
    return lnCard([
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:6},children:"What it costs"}),
      t("div",{key:"s",style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginBottom:4},children:`LAS charges ${pool.rate.toFixed(2)}% a year on what you have drawn.`}),
      paid>0&&kv("LAS interest recorded so far",fm(paid,cur)),carry,idle
    ].filter(Boolean),{animation:RI_ANIM});
  }
  const ri=riLoanSummary(data,pool.L),has=ri.items.length>0||ri.trade!==0,good=ri.net>=0;
  const line=!has?"Nothing is invested yet, so there is no return to compare with the interest."
    :ri.annual==null?"It is too early to compare the invested part's yearly return with the loan's rate."
    :`The invested part earns ${riPct(ri.annual)} a year and the loan charges ${riPct(ri.rate)} — ${ri.annual>=ri.rate?"the investments are ahead of the loan's rate":"the investments are behind the loan's rate"}.`
      +(sm.intAmt>0?` But ${fs(sm.intAmt,cur)} of the loan went to paying interest, which earns nothing, so the loan as a whole is ${good?"ahead":"behind"} by ${fs(Math.abs(ri.net),cur)}.`:` The loan as a whole is ${good?"ahead":"behind"} by ${fs(Math.abs(ri.net),cur)} so far.`);
  return lnCard([
    t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:2},children:"Is it worth it?"}),
    has&&o("div",{key:"v",style:{margin:"6px 0 10px"},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:26,fontWeight:300,color:good?c.mt:c.co},children:riSigned(ri.net,cur)}),t("span",{style:{fontSize:12.5,color:c.td},children:good?" ahead so far":" behind so far"})]}),
    has&&o("div",{key:"b",children:[riRateBars(ri.annual,ri.rate)]}),
    t("div",{key:"s",style:{fontSize:12.5,color:c.td,lineHeight:1.55,marginBottom:6},children:line}),
    has&&kv("Returns so far",riSigned(ri.ret,cur),ri.ret>=0?c.mt:c.co,"Value + payouts + trading profit − invested"),
    kv("Interest this loan has charged",fm(ri.cost,cur),c.gd),
    has&&kv("Net so far",riSigned(ri.net,cur),good?c.mt:c.co,"Returns minus the interest the loan has charged"),
    carry,idle
  ].filter(Boolean),{animation:RI_ANIM,animationDelay:"60ms"});
}
const ffLasInterest=data=>((data.las&&data.las.txns)||[]).filter(x=>x.type==="interest").reduce((a,x)=>a+ffNum(x.amount),0);

// --- one loan (or LAS): the tab inside a loan, and the focused view on the all-loans page ---
function FfPanel({data,persist,pool,what,onOpenLoan,onOpenInvest,onView}){
  const cur=data.currency,tm=ffTypeMap(data),rows=ffRows(data),sm=ffSummary(data,pool,rows,tm);
  const hub=useFfSheets({data,persist,fixedLoan:pool.id,onOpenInvest,onView}),pools=hub.pools;
  const[flt,sFlt]=useState(null);
  // Only the lines that cost money or need a decision; the legend already shows the split.
  const segs=ffSegs(sm,tm),words=ffWords(sm,cur,what||"this loan").filter(w=>w.warn||w.e==="💤"),earnPct=sm.base>0?Math.round(sm.g.earn/sm.base*100):0;
  const flags=ffInvFlags(data,pools).filter(f=>f.h.loanId===pool.id);
  const mine=rows.filter(r=>r.loanId===pool.id),shown=mine.filter(r=>!flt||r.type===flt);
  const used=[...new Set(mine.map(r=>r.type))];
  const act=o("div",{className:"f",style:{gap:8,marginBottom:12},children:[lnBtn("✨ Find with AI",()=>hub.open({k:"ai",mode:"find"}),true,{fontSize:13,padding:"11px 0"}),lnBtn("✍️ Describe",()=>hub.open({k:"ai",mode:"say"}),false,{fontSize:13,padding:"11px 0"}),lnBtn("+ Add",()=>hub.open({k:"entry",e:null,init:{loanId:pool.id}}),false,{fontSize:13,padding:"11px 0"})]});
  const las=pool.las?data.las||{}:null,lasPl=las?(las.holdings||[]).reduce((a,h)=>a+(+h.value||0),0):0;
  return o("div",{children:[
    t("style",{children:RI_CSS}),
    las&&o("div",{className:"f",style:{gap:8,marginBottom:12,padding:"12px 14px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16},children:[
      ffTile("OWED NOW",fs(+las.loan||0,cur)),ffTile("PLEDGED",fs(lasPl,cur)),ffTile("LTV",lasPl>0?((+las.loan||0)/lasPl*100).toFixed(0)+"%":"—"),ffTile("INTEREST",fs(ffLasInterest(data),cur),null,c.gd)]}),
    las&&t("div",{style:{fontSize:11,color:c.tm,margin:"-6px 4px 12px",lineHeight:1.45},children:["Filled in from the LAS tracker and the Zerodha holdings you bought with LAS. ",onView&&t("button",{onClick:()=>onView("las"),className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:11,fontWeight:600,padding:0},children:"Open LAS tracker ›"})]}),
    flags.length>0&&t("button",{onClick:()=>hub.open({k:"ai",mode:"inv"}),className:"w100 f ia jb act98 trt",style:{padding:"12px 14px",marginBottom:12,background:c.gd+"18",border:`1px solid ${c.gd}66`,borderRadius:14,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:`⚠️ ${flags.length} reinvestment${flags.length===1?"":"s"} look${flags.length===1?"s":""} like a payment`}),t("div",{style:{fontSize:11.5,color:c.td,marginTop:2,lineHeight:1.4},children:"These may be interest or EMI, not investments. They distort the returns until you review them."})]}),t("span",{style:{color:c.ac,fontSize:13,flexShrink:0},children:"Review ›"})]}),
    sm.n===0?o(Fragment,{children:[lnCard([
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx,marginBottom:6},children:"Where did "+(what||"this loan")+"'s money go?"}),
      t("div",{key:"b",style:{fontSize:13,color:c.td,lineHeight:1.55},children:`Not everything you take from a loan is an investment. Some pays this loan's own interest, some pays other loans, some is spent. Record where ${what||"this loan"}'s ${fm(sm.base,cur)} went and see what it really earns and costs.`}),
      o("div",{key:"a",style:{marginTop:14},children:act})
    ],{animation:RI_ANIM}),pool.las&&ffLasInterest(data)>0&&t(FfVerdict,{data,pool,sm})]}):o(Fragment,{children:[
      lnCard([
        o("div",{key:"h",className:"f ia jb",children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Where "+(what?what+"'s":"this loan's")+" money went"}),o("div",{className:"f ia",style:{gap:6},children:[onOpenLoan&&t("button",{onClick:onOpenLoan,className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px",whiteSpace:"nowrap"},children:pool.las?"LAS ›":"Open loan ›"}),t("button",{onClick:()=>hub.open({k:"types"}),"aria-label":"Types of use",className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,color:c.ac,fontSize:12,padding:"4px 10px",whiteSpace:"nowrap"},children:"⚙ Types"})]})]}),
        sm.base>0&&o("div",{key:"v",style:{margin:"8px 0 12px"},children:[t(CountUp,{v:earnPct,fmt:v=>Math.round(v)+"%",style:{fontFamily:'var(--nf)',fontSize:34,fontWeight:300,color:earnPct>=70?c.mt:earnPct>=30?c.gd:c.co}}),t("span",{style:{fontSize:12.5,color:c.td},children:"  working for you"}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:`${fm(sm.g.earn,cur)} of ${fm(sm.base,cur)} borrowed is invested or traded`})]}),
        t("div",{key:"b",children:t(FfBar,{segs,total:sm.base})}),
        o("div",{key:"l",style:{marginTop:8},children:[t(FfLegend,{segs,base:sm.base,cur,sel:flt,onSel:sFlt})]}),
        words.length>0&&t(FfWords,{key:"w",words})
      ],{animation:RI_ANIM}),
      t(FfVerdict,{data,pool,sm}),
      act
    ]}),
    mine.length>0&&lnCard([
      o("div",{key:"h",className:"f ia jb",style:{marginBottom:6},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"Entries · "+shown.length}),flt&&t("button",{onClick:()=>sFlt(null),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Show all"})]}),
      used.length>1&&o("div",{key:"f",className:"f",style:{gap:6,overflowX:"auto",paddingBottom:6},children:[riChip(!flt,"All",()=>sFlt(null),"all"),...used.map(id=>{const ty=ffTy(tm,id);return riChip(flt===id,ty.e+" "+ty.l,()=>sFlt(flt===id?null:id),id,ty.col)})]}),
      ...shown.map(r=>t(FfRowItem,{key:r.id,r,pools,tm,cur,showPool:false,onOpen:()=>ffOpenRow(hub,r)})),
      t("div",{key:"n",style:{fontSize:10.5,color:c.tm,marginTop:8,lineHeight:1.45},children:"Reinvestments and Zerodha holdings bought with this loan count as Invested automatically"+(pool.las?"; LAS interest and repayments come from the LAS tracker":"")+". Tap any entry to change it."})
    ],{animation:RI_ANIM,animationDelay:"120ms"}),
    hub.el,hub.snack
  ]});
}

// --- all loans together ---
const ffMonthBar=(g,mx)=>o("div",{className:"f",style:{height:8,borderRadius:4,overflow:"hidden",background:c.sf2,width:Math.max(6,g.total/mx*100)+"%",gap:1},children:FF_GROUPS.map(([k,,col])=>g[k]>0&&t("div",{key:k,style:{width:(g[k]/g.total*100)+"%",background:col}}))});
function ffMonths(rows,tm){
  const m=new Map();
  for(const r of rows){
    if(r.off)continue;
    const k=riMk(r.date);let g=m.get(k);if(!g){g={mk:k,earn:0,debt:0,spend:0,lend:0,total:0,rows:[]};m.set(k,g)}
    const gk=ffTy(tm,r.type).g;g[gk]=lnR2(g[gk]+r.amount);g.total=lnR2(g.total+r.amount);g.rows.push(r);
  }
  return[...m.values()].sort((a,b)=>a.mk<b.mk?1:-1).slice(0,12);
}
// A→B→C paths: money one loan gave to a second that then gave to a third.
function ffChains(moves){
  const out=new Map(),inc=new Set(moves.map(m=>m.to)),paths=[];
  moves.forEach(m=>{if(!out.has(m.from))out.set(m.from,[]);out.get(m.from).push(m.to)});
  const walk=path=>{const nx=(out.get(path[path.length-1])||[]).filter(x=>!path.includes(x));if(!nx.length){if(path.length>=3)paths.push(path);return}nx.forEach(x=>walk([...path,x]))};
  [...out.keys()].filter(k=>!inc.has(k)).forEach(k=>walk([k]));
  return paths.slice(0,3);
}
// Two loans paying each other: the same money going round in a circle.
function ffLoops(moves){return moves.filter(m=>m.from<m.to&&moves.some(x=>x.from===m.to&&x.to===m.from)).map(m=>[m.from,m.to])}
// One loan on Where it went: a ring, the amount, and the two or three facts that matter.
function FfLoanTile({data,s,tm,cur,i,onTap}){
  const p=s.pool,segs=ffHero(s.by,s.idle,tm),pct=s.base>0?Math.round(s.g.earn/s.base*100):0,none=s.n===0;
  const las=p.las?data.las||{}:null,pl=las?(las.holdings||[]).reduce((a,h)=>a+(+h.value||0),0):0,ltv=las&&pl>0?(+las.loan||0)/pl*100:null;
  const facts=[...segs].sort((a,b)=>b.v-a.v).slice(0,3);
  return t("button",{onClick:onTap,className:"act98 trt ri-in",style:{display:"block",textAlign:"left",padding:14,minWidth:0,background:c.sfg,border:`1px ${none?"dashed":"solid"} ${none?c.br:c.brs}`,borderRadius:18,color:"inherit",animation:RI_ANIM,animationDelay:(40+i*40)+"ms"},children:[
    o("div",{className:"f jb",style:{alignItems:"flex-start",gap:6},children:[t(FfRing,{segs,total:s.base,label:none?"—":pct+"%"}),p.las?t("span",{style:{fontSize:9.5,fontWeight:600,color:c.mt,background:c.mt+"1c",borderRadius:999,padding:"3px 7px"},children:"Auto"}):p.closed?t("span",{style:{fontSize:9.5,color:c.tm},children:"closed"}):t("span",{style:{color:c.tm,fontSize:16},children:"›"})]}),
    t("div",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx,marginTop:10},children:p.name}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12.5,color:c.td,marginTop:1},children:fs(s.base,cur)+(p.rate?" · "+(+p.rate).toFixed(p.rate%1?1:0)+"%":"")}),
    none?t("div",{style:{fontSize:11.5,color:c.ac,fontWeight:600,marginTop:8},children:"Tag where it went ›"})
    :t("div",{style:{marginTop:8,display:"grid",gap:3},children:facts.map(x=>o("div",{key:x.key,className:"f ia jb",style:{gap:6,fontSize:11},children:[o("span",{className:"f ia minw0",style:{gap:5,color:c.tm},children:[ffDot(x.col,x.idle),t("span",{className:"tru",children:x.label})]}),t("span",{style:{fontFamily:'var(--nf)',color:c.td,flexShrink:0},children:fs(x.v,cur)})]}))}),
    ltv!=null&&t("div",{style:{fontSize:10.5,color:ltv>=(+las.ltv||45)?c.co:c.tm,marginTop:6},children:"LTV "+ltv.toFixed(0)+"% · from LAS tracker"})]});
}
let _ffFocus=null;   // a pool id: open Where it went straight on that loan
// On the LAS tracker: where the LAS money went, in one line.
function FfLasLink({data,onTap}){
  const pool=ffPools(data).find(p=>p.id==="las");if(!pool)return null;
  const cur=data.currency,tm=ffTypeMap(data),sm=ffSummary(data,pool,ffRows(data),tm),earn=sm.base>0?Math.round(sm.g.earn/sm.base*100):0;
  return t("button",{onClick:onTap,className:"w100 act98 trt",style:{display:"block",textAlign:"left",padding:"12px 16px",marginBottom:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,color:"inherit"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontSize:13,color:c.tx,fontWeight:600},children:"🧭 Where the LAS money went"}),t("span",{style:{color:c.ac,fontSize:12.5},children:"See ›"})]}),
    t(FfBar,{segs:ffSegs(sm,tm),total:sm.base,h:8}),
    t("div",{style:{fontSize:11.5,color:c.tm,marginTop:6},children:`${earn}% working`+(sm.intAmt>0?` · ${fs(sm.intAmt,cur)} interest`:"")+(sm.idle>0?` · ${fs(sm.idle,cur)} not tagged`:"")})]});
}
function FlowDash({data,persist,onClose,onView}){
  const cur=data.currency,A=ffAll(data),pools=A.pools,tm=A.tm;
  const[focus,sFocus]=useState(()=>{const f=_ffFocus;_ffFocus=null;return f&&pools.some(p=>p.id===f)?f:null});const[flt,sFlt]=useState(null);const[loanFlt,sLoanFlt]=useState(null);const[openM,sOpenM]=useState(null);
  const jump=(L,tb)=>{_lnJump={id:L.id,tab:tb||"details"};onView("loanTracker")};
  const goInvest=r=>{const L=(data.loanTracker||[]).find(x=>x.id===r.loanId);if(L){_lnJump={id:L.id,tab:"reinvest"};onView("loanTracker")}};
  const hub=useFfSheets({data,persist,onOpenInvest:goInvest,onView});
  const fp=pools.find(p=>p.id===focus);
  const earnPct=A.base>0?Math.round(A.g.earn/A.base*100):0,segs=ffSegs({by:A.by,idle:A.idle},tm);
  const agg={pool:{rate:0},base:A.base,idle:A.idle,over:0,n:A.sums.reduce((a,s)=>a+s.n,0),g:A.g,by:A.by,intAmt:A.intAmt,carryYr:A.carryYr,idleYr:A.idleYr};
  const hseg=ffHero(A.by,A.idle,tm),empty=A.sums.filter(x=>x.base>0&&x.n===0).map(x=>x.pool.name);
  const heroNote=(A.idle>0?`Idle ${fs(A.idle,cur)} still costs ≈ ${fs(A.idleYr,cur)} a year.`:A.intAmt>0?`${fs(A.intAmt,cur)} of borrowed money paid interest — it earns nothing.`:"Every rupee borrowed is accounted for.")+(empty.length?` ${empty.join(", ")} ${empty.length===1?"has":"have"} nothing tagged yet.`:"");
  const[allOpen,sAllOpen]=useState(false);
  const flags=ffInvFlags(data,pools),name=id=>(pools.find(p=>p.id===id)||{}).name||"a loan";
  const months=ffMonths(A.rows,tm),mx=Math.max(1,...months.map(g=>g.total)),chains=ffChains(A.moves),loops=ffLoops(A.moves);
  const total=A.moves.reduce((a,m)=>a+m.amt,0),totInt=A.moves.reduce((a,m)=>a+m.int,0),totEmi=A.moves.reduce((a,m)=>a+m.emi,0);
  const listRows=A.rows.filter(r=>(!flt||r.type===flt)&&(!loanFlt||r.loanId===loanFlt));
  const usedTypes=[...new Set(A.rows.map(r=>r.type))];
  const header=o("div",{className:"f ia jb",style:{marginBottom:14},children:[t(BB,{onClick:()=>fp?sFocus(null):onClose()}),t("div",{className:"tru",style:{fontFamily:c.hf,fontSize:fp?20:24,maxWidth:"60%"},children:t("em",{children:fp?fp.name:"Where it went"})}),
    o("div",{className:"f ia",style:{gap:8},children:[t("button",{onClick:()=>hub.open({k:"ai",mode:"find"}),"aria-label":"Sort with AI",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.sf2,border:`1px solid ${c.brs}`,color:c.tx,fontSize:16},children:"✨"}),pools.length>0&&t("button",{onClick:()=>hub.open({k:"entry",e:null,init:fp?{loanId:fp.id}:{}}),"aria-label":"Add an entry",className:"act90 trt",style:{width:38,height:38,borderRadius:19,background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),fontSize:20,lineHeight:1},children:"+"})]})]});
  if(!pools.length)return o("div",{style:{padding:"8px 20px 150px"},children:[header,lnCard([
    t("div",{key:"t",style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx,marginBottom:6},children:"Where does your loan money go?"}),
    t("div",{key:"b",style:{fontSize:13,color:c.td,lineHeight:1.55},children:"Add a loan you borrowed in the Loan Tracker. Then you can see how much of it is invested, how much paid interest, how much paid other loans, and how much is still unused."}),
    t("div",{key:"c",className:"f",style:{marginTop:14},children:lnBtn("Open Loan Tracker",()=>onView("loanTracker"),true,{fontSize:13,padding:"11px 0"})})
  ])]});
  if(fp)return o("div",{style:{padding:"8px 20px 150px"},children:[header,t(FfPanel,{key:fp.id,data,persist,pool:fp,what:fp.name,onOpenLoan:fp.L?()=>jump(fp.L,"details"):fp.las?()=>onView("las"):null,onOpenInvest:goInvest,onView}),hub.el,hub.snack]});
  return o("div",{style:{padding:"8px 20px 150px"},children:[
    t("style",{children:RI_CSS}),header,
    flags.length>0&&t("button",{onClick:()=>hub.open({k:"ai",mode:"inv"}),className:"w100 f ia jb act98 trt",style:{padding:"12px 14px",marginBottom:12,background:c.gd+"18",border:`1px solid ${c.gd}66`,borderRadius:14,color:"inherit",textAlign:"left",gap:10},children:[o("div",{className:"tl minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:`⚠️ ${flags.length} reinvestment${flags.length===1?"":"s"} look${flags.length===1?"s":""} like a payment`}),t("div",{style:{fontSize:11.5,color:c.td,marginTop:2,lineHeight:1.4},children:"These may be interest or EMI, not investments. Review them so the returns are right."})]}),t("span",{style:{color:c.ac,fontSize:13,flexShrink:0},children:"Review ›"})]}),
    t(FfHeroCard,{cur,base:A.base,n:pools.length,segs:hseg,earn:A.g.earn,note:heroNote,good:A.idle<=0&&A.intAmt<=0}),
    t("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:14},children:[...A.sums].sort((a,b)=>b.base-a.base).map((s2,i)=>t(FfLoanTile,{key:s2.pool.id,data,s:s2,tm,cur,i,onTap:()=>sFocus(s2.pool.id)}))}),
    A.moves.length>0&&lnCard([
      t("div",{key:"t",style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.4,marginBottom:4},children:"BETWEEN YOUR LOANS"}),
      ...A.moves.map(m=>o("div",{key:m.from+m.to,className:"f ia jb",style:{padding:"9px 0",borderTop:`1px solid ${c.brs}`,gap:10},children:[
        o("div",{className:"tl minw0",children:[o("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:[name(m.from)," ",t("span",{style:{color:c.ac},children:"→"})," ",name(m.to)]}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:[m.int>0?"interest "+fs(m.int,cur):null,m.emi>0?"EMI "+fs(m.emi,cur):null,m.other>0?"other "+fs(m.other,cur):null].filter(Boolean).join(" · ")})]}),
        t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx,flexShrink:0},children:fs(m.amt,cur)})]})),
      (chains.length>0||loops.length>0)&&t("div",{key:"w",style:{fontSize:11.5,color:c.gd,lineHeight:1.45,paddingTop:8,borderTop:`1px solid ${c.brs}`},children:loops.length?"🔄 "+loops.map(([x,y])=>name(x)+" and "+name(y)).join("; ")+" pay each other — you pay interest on the same money twice.":"⛓️ Borrowed money is being passed along: "+chains.map(p=>p.map(name).join(" → ")).join(" · ")})
    ],{animation:RI_ANIM,animationDelay:"60ms"}),
    months.length>0&&lnCard([
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:2},children:"Month by month"}),
      o("div",{key:"k",className:"f fw",style:{gap:10,fontSize:10.5,color:c.tm,margin:"4px 0 6px"},children:FF_GROUPS.map(([k,l,col])=>o("span",{key:k,className:"f ia",style:{gap:5},children:[t("span",{style:{width:8,height:8,borderRadius:2,background:col}}),l]}))}),
      ...months.map(g=>o("div",{key:g.mk,style:{borderTop:`1px solid ${c.brs}`,padding:"9px 0"},children:[
        o("button",{onClick:()=>sOpenM(openM===g.mk?null:g.mk),className:"w100 act98 trt",style:{display:"block",background:"transparent",border:"none",color:"inherit",textAlign:"left",padding:0},children:[o("div",{className:"f ia jb",style:{marginBottom:6},children:[t("span",{style:{fontSize:13,color:c.tx},children:riMonthLabel(g.mk)}),o("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:c.tx},children:[fm(g.total,cur),t("span",{style:{color:c.tm,marginLeft:6,display:"inline-block",transform:openM===g.mk?"rotate(90deg)":"none",transition:"transform .2s"},children:"›"})]})]}),ffMonthBar(g,mx)]}),
        openM===g.mk&&o("div",{className:"ri-in",style:{marginTop:6},children:g.rows.sort((a,b)=>b.date-a.date).map(r=>t(FfRowItem,{key:r.id,r,pools,tm,cur,showPool:true,onOpen:()=>ffOpenRow(hub,r)}))})]}))
    ],{animation:RI_ANIM,animationDelay:"180ms"}),
    A.rows.length>0&&lnCard([
      o("div",{key:"h",className:"f ia jb",style:{marginBottom:6},children:[t("span",{style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx},children:"All entries · "+listRows.length}),(flt||loanFlt)?t("button",{onClick:()=>{sFlt(null);sLoanFlt(null)},className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Clear filters"}):t("button",{onClick:()=>sAllOpen(!allOpen),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12.5,fontWeight:600},children:allOpen?"Less":"Filter & see all ›"})]}),
      allOpen&&o("div",{key:"f",className:"f",style:{gap:6,overflowX:"auto",paddingBottom:6},children:[riChip(!flt,"All types",()=>sFlt(null),"all"),...usedTypes.map(id=>{const ty=ffTy(tm,id);return riChip(flt===id,ty.e+" "+ty.l,()=>sFlt(flt===id?null:id),id,ty.col)})]}),
      allOpen&&pools.length>1&&o("div",{key:"p",className:"f",style:{gap:6,overflowX:"auto",paddingBottom:6},children:[riChip(!loanFlt,"All loans",()=>sLoanFlt(null),"allp"),...pools.map(p=>riChip(loanFlt===p.id,p.e+" "+p.name,()=>sLoanFlt(loanFlt===p.id?null:p.id),p.id))]}),
      ...listRows.slice(0,allOpen||flt||loanFlt?60:5).map(r=>t(FfRowItem,{key:r.id,r,pools,tm,cur,showPool:true,onOpen:()=>ffOpenRow(hub,r)})),
      !allOpen&&!flt&&!loanFlt&&listRows.length>5&&t("button",{key:"more",onClick:()=>sAllOpen(true),className:"w100 act98 trt",style:{marginTop:6,padding:"10px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:12.5},children:`Show all ${listRows.length}`}),
      allOpen&&listRows.length>60&&t("div",{key:"m",style:{fontSize:11,color:c.tm,textAlign:"center",padding:"10px 0 2px"},children:`Showing the newest 60 of ${listRows.length}. Use the filters to narrow down.`}),
      !listRows.length&&t("div",{key:"z",style:{fontSize:12.5,color:c.tm,textAlign:"center",padding:"14px 0"},children:"Nothing matches these filters."})
    ],{animation:RI_ANIM,animationDelay:"240ms"}),
    A.rows.length===0&&lnCard([
      t("div",{key:"t",style:{fontFamily:c.hf,fontSize:16,fontWeight:600,color:c.tx,marginBottom:6},children:"Nothing recorded yet"}),
      t("div",{key:"b",style:{fontSize:12.5,color:c.td,lineHeight:1.55},children:"Let AI read your loan payments and expenses and work out whose money paid them, or add an entry yourself."}),
      o("div",{key:"a",className:"f",style:{gap:8,marginTop:12},children:[lnBtn("✨ Find with AI",()=>hub.open({k:"ai",mode:"find"}),true,{fontSize:13,padding:"11px 0"}),lnBtn("+ Add",()=>hub.open({k:"entry",e:null,init:{}}),false,{fontSize:13,padding:"11px 0"})]})
    ]),
    t("button",{onClick:()=>hub.open({k:"types"}),className:"w100 act95 trt",style:{padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13,marginTop:2},children:"⚙ Types of use"}),
    hub.el,hub.snack
  ]});
}

// --- cards that lead to the page ---
function FlowCard({data,onView}){
  const cur=data.currency,A=ffAll(data),n=A.pools.length,earn=A.base>0?Math.round(A.g.earn/A.base*100):0;
  return t("button",{onClick:()=>onView&&onView("loanFlow"),className:"w100 act98 trt",style:{display:"block",textAlign:"left",marginTop:14,padding:18,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,color:"inherit"},children:[
    o("div",{className:"f ia jb",children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{width:42,height:42,borderRadius:12,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:21},children:"🧭"}),o("div",{className:"tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Where loan money went"}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:n?`${n} loan${n===1?"":"s"} · ${fs(A.base,cur)} borrowed`:"Invested, paid interest, paid other loans…"})]})]}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]}),
    n>0&&o("div",{className:"f",style:{gap:10,marginTop:14,paddingTop:12,borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"WORKING"}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,color:earn>=70?c.mt:earn>=30?c.gd:c.co,marginTop:3},children:earn+"%"})]}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"TO INTEREST"}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,color:A.intAmt>0?c.gd:c.tx,marginTop:3},children:fs(A.intAmt,cur)})]}),
      o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:"UNUSED"}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:15,color:c.tx,marginTop:3},children:fs(A.idle,cur)})]})]})
  ]});
}
// On the Loan Tracker overview.
function FfOverviewCard({data,onOpen}){
  const cur=data.currency,A=ffAll(data);
  if(!A.pools.length)return null;
  const segs=ffHero(A.by,A.idle,A.tm),earn=A.base>0?Math.round(A.g.earn/A.base*100):0,none=A.rows.length===0;
  return t("button",{onClick:onOpen,className:"w100 act98 trt",style:{display:"block",textAlign:"left",padding:16,marginBottom:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,color:"inherit"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.tx},children:"Where your loan money went"}),t("span",{style:{color:c.tm,fontSize:20},children:"›"})]}),
    none?t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.5},children:`You've borrowed ${fm(A.base,cur)}. Tell the app where it went — invested, interest, other loans — and let AI do the sorting.`})
    :o(Fragment,{children:[t(FfBar,{segs,total:A.base,h:10}),
      t("div",{style:{fontSize:12,color:c.td,marginTop:8,lineHeight:1.45},children:`${earn}% is working for you`+(A.intAmt>0?` · ${fs(A.intAmt,cur)} went to interest`:"")+(A.idle>0?` · ${fs(A.idle,cur)} unused`:"")})]})
  ]});
}
// On a loan's Details tab: a short summary that opens the "Where it went" tab.
function FfLoanLink({data,pool,onTap}){
  const cur=data.currency,tm=ffTypeMap(data),sm=ffSummary(data,pool,ffRows(data),tm),segs=ffSegs(sm,tm),earn=sm.base>0?Math.round(sm.g.earn/sm.base*100):0;
  return t("button",{onClick:onTap,className:"w100 act98 trt",style:{display:"block",textAlign:"left",padding:"12px 16px",marginBottom:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,color:"inherit"},children:[
    o("div",{className:"f ia jb",style:{marginBottom:sm.n?8:0},children:[t("span",{style:{fontSize:13,color:c.tx},children:"🧭 Where this loan's money went"}),t("span",{style:{color:c.ac,fontSize:12.5},children:sm.n?"See all ›":"Add ›"})]}),
    sm.n?o(Fragment,{children:[t(FfBar,{segs,total:sm.base,h:8}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:6},children:`${earn}% working`+(sm.intAmt>0?` · ${fs(sm.intAmt,cur)} to interest`:"")+(sm.idle>0?` · ${fs(sm.idle,cur)} unused`:"")})]})
    :t("div",{style:{fontSize:11.5,color:c.tm,marginTop:4,lineHeight:1.45},children:"Invested it? Paid interest or another loan? Record it and see what this loan really earns and costs."})
  ]});
}
