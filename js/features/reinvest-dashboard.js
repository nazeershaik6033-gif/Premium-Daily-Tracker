// === REINVESTMENT DASHBOARD (all loan-funded holdings in one place) ===
let _lnJump=null;      // {id,tab}: lets another screen open the Loan Tracker straight on a loan
let _rvOrigin=null;    // where the dashboard was entered from, so Back survives a trip into a loan
const RI_FREQ=[[0,"None"],[1,"Monthly"],[3,"Quarterly"],[6,"Half-yearly"],[12,"Yearly"]];
// Totals across every borrowed loan that has at least one reinvestment.
function riPortfolio(data){
  const loans=(data.loanTracker||[]).filter(L=>L.direction!=="lent"),tr=riTradeCalc(data);
  const groups=loans.map(L=>({L,sm:riLoanSummary(data,L)})).filter(g=>g.sm.items.length||g.sm.trade!==0);
  const sum=f=>lnR2(groups.reduce((a,g)=>a+f(g.sm),0));
  const items=groups.flatMap(g=>g.sm.items.map(x=>({...x,L:g.L})));
  // Trading profit kept in the shared pool belongs to no single loan, so it joins the portfolio totals here.
  const net=lnR2(sum(m=>m.net)+tr.pool),ret=lnR2(sum(m=>m.ret)+tr.pool);
  return{loans,groups,items,P:sum(m=>m.P),value:sum(m=>m.value),payouts:sum(m=>m.payouts),ret,cost:sum(m=>m.cost),net,
    tr,trade:tr.total,has:items.length>0||groups.length>0||tr.months.length>0,events:riEvents(items)};
}
// Payouts to expect (from the holding's payout frequency) and maturities, soonest first.
function riEvents(items,now){
  const today=now||Date.now(),out=[];
  for(const x of items){
    const h=x.inv;if(riExited(h)||riMarket(h.type))continue;
    const start=h.startDate||h.createdAt||today;
    if(h.payFreq>0){const last=(h.payouts||[]).reduce((m,p)=>Math.max(m,p.date||0),start);out.push({inv:h,L:x.L,kind:"payout",date:lnAddM(last,h.payFreq)})}
    if(h.maturityDate)out.push({inv:h,L:x.L,kind:"maturity",date:h.maturityDate});
  }
  return out.sort((a,b)=>a.date-b.date);
}
// Invested vs worth (value + payouts received) at evenly spaced dates, from the first holding to today.
function riTimeline(items){
  const now=Date.now();if(!items.length)return[];
  const t0=Math.min(...items.map(x=>x.inv.startDate||x.inv.createdAt||now));
  const months=Math.max(1,Math.min(48,Math.ceil((now-t0)/(30.44*864e5)))),step=(now-t0)/months,pts=[];
  for(let i=0;i<=months;i++){
    const d=i===months?now:t0+step*i;let inv=0,worth=0;
    for(const{inv:h}of items){
      const st=h.startDate||h.createdAt||now;if(st>d)continue;
      const P=Number(h.invested)||0,closed=riExited(h);inv+=P;let v;
      if(i===months)v=closed?(Number(h.exitValue)||0):invCurrent(h);
      else if(closed&&(h.exitDate||now)<=d)v=Number(h.exitValue)||0;
      else{const vl=(h.valueLog||[]).filter(q=>q.date<=d).sort((a,b)=>b.date-a.date)[0];v=vl?Number(vl.value)||0:P}
      worth+=v+(h.payouts||[]).filter(q=>q.date<=d).reduce((a,q)=>a+(Number(q.amount)||0),0);
    }
    pts.push({d,inv,worth});
  }
  return pts;
}
// === REINVESTMENT HUB — data helpers (categories, filters, AI operations) ===
// Category definitions live in data.calculators.riCats=[{id,name,emoji,color}]; a holding carries inv.cats=[ids].
const RI_CAT_COLORS=["#6BD9B5","#7FB8FF","#C9A6FF","#FFC857","#FF9F6B","#5EC8C8","#F49BD0","#A8E6CF"];
const riCatList=data=>((data.calculators||{}).riCats)||[];
const riDays=(a,b)=>Math.round((lnDay(b)-lnDay(a))/864e5);
const riDur=d=>{d=Math.abs(Math.round(d));if(d<31)return d+" day"+(d===1?"":"s");const m=Math.round(d/30.44);if(m<12)return m+" mo";const y=Math.floor(m/12),r=m%12;return y+"y"+(r?" "+r+"m":"")};
const riStatus=(inv,now)=>riExited(inv)?"exited":(inv.maturityDate&&lnDay(inv.maturityDate)<=lnDay(now||Date.now())?"matured":"active");
// Every reinvestment of every borrowed loan, with its stats, categories and dates worked out once.
function riRows(data,now){
  const cats=riCatList(data),today=now||Date.now();
  return (data.loanTracker||[]).filter(L=>L.direction!=="lent").flatMap(L=>riOf(data,L.id).map(inv=>{
    const s=riStats(inv,lnCurRate(L),today),start=inv.startDate||inv.createdAt||today,mat=!riMarket(inv.type)&&inv.maturityDate?inv.maturityDate:null;
    const last=(inv.payouts||[]).reduce((m,p)=>Math.max(m,p.date||0),0)||null;
    const next=!s.closed&&!riMarket(inv.type)&&inv.payFreq>0?lnAddM(last||start,inv.payFreq):null;
    return{inv,L,s,tp:invType(inv.type),start,mat,last,next,status:riStatus(inv,today),
      cats:(inv.cats||[]).map(id=>cats.find(k=>k.id===id)).filter(Boolean),
      held:riDays(start,s.closed?s.end:today),
      toMat:mat&&!s.closed?riDays(today,mat):null,
      prog:mat&&!s.closed&&mat>start?Math.max(0,Math.min(100,(today-start)/(mat-start)*100)):null};
  }));
}
const RI_F0={q:"",loans:[],types:[],cats:[],status:"all",perf:"all",from:"",to:"",mFrom:"",mTo:"",amin:"",amax:"",sort:"value",group:"none"};
const riFActive=f=>(f.q.trim()?1:0)+(f.loans.length?1:0)+(f.types.length?1:0)+(f.cats.length?1:0)+(f.status!=="all"?1:0)+(f.perf!=="all"?1:0)+((f.from||f.to)?1:0)+((f.mFrom||f.mTo)?1:0)+((f.amin!==""||f.amax!=="")?1:0);
function riMatch(r,f){
  if(f.loans.length&&!f.loans.includes(r.L.id))return false;
  if(f.types.length&&!f.types.includes(r.inv.type))return false;
  if(f.cats.length){const ids=r.cats.map(k=>k.id);if(!f.cats.some(k=>k==="none"?!ids.length:ids.includes(k)))return false}
  if(f.status!=="all"&&r.status!==f.status)return false;
  if(f.perf==="ahead"&&r.s.net<0)return false;
  if(f.perf==="behind"&&r.s.net>=0)return false;
  const d0=x=>{const v=lnFromYMD(x);return v},a=d0(f.from),b=f.to?d0(f.to)+864e5:null,ma=d0(f.mFrom),mb=f.mTo?d0(f.mTo)+864e5:null;
  if(a&&r.start<a)return false;if(b&&r.start>=b)return false;
  if(ma||mb){if(!r.mat)return false;if(ma&&r.mat<ma)return false;if(mb&&r.mat>=mb)return false}
  if(f.amin!==""&&r.s.P<parseFloat(f.amin))return false;if(f.amax!==""&&r.s.P>parseFloat(f.amax))return false;
  const q=f.q.trim().toLowerCase();
  if(q&&!((r.inv.name||"")+" "+(r.inv.note||"")+" "+(r.L.lender||"")+" "+r.tp.label+" "+r.cats.map(k=>k.name).join(" ")).toLowerCase().includes(q))return false;
  return true;
}
const RI_SORTS={value:["Value",(a,b)=>b.s.value-a.s.value],ret:["Return ₹",(a,b)=>b.s.ret-a.s.ret],pct:["Return %",(a,b)=>(b.s.pnlPct==null?-1e9:b.s.pnlPct)-(a.s.pnlPct==null?-1e9:a.s.pnlPct)],net:["Vs loan",(a,b)=>b.s.net-a.s.net],date:["Newest",(a,b)=>b.start-a.start],old:["Oldest",(a,b)=>a.start-b.start],mat:["Maturity",(a,b)=>(a.mat||9e15)-(b.mat||9e15)],name:["Name",(a,b)=>String(a.inv.name).localeCompare(String(b.inv.name))]};
// Groups for the list and the allocation donut: by category (a holding in two categories counts in both), type or loan.
function riGroups(rows,by,cur){
  const m=new Map(),add=(key,label,emoji,color,r)=>{let g=m.get(key);if(!g){g={key,label,emoji,color,rows:[],P:0,value:0,ret:0};m.set(key,g)}g.rows.push(r);g.P+=r.s.P;g.value+=r.s.value;g.ret+=r.s.ret};
  rows.forEach(r=>{
    if(by==="cat"){if(r.cats.length)r.cats.forEach(k=>add(k.id,k.name,k.emoji,k.color,r));else add("none","Uncategorised","🗂️","#8a8a8a",r)}
    else if(by==="type")add(r.inv.type,r.tp.label,r.tp.emoji,r.tp.color,r);
    else if(by==="loan")add(r.L.id,r.L.lender||"Loan",(LOAN_KINDS[r.L.kind]||{}).e||"🏦",RI_CAT_COLORS[0],r);
    else add("all","","","",r)});
  const gs=[...m.values()].sort((a,b)=>b.value-a.value);
  if(by==="loan")gs.forEach((g,i)=>{g.color=RI_CAT_COLORS[i%RI_CAT_COLORS.length]});
  return gs;
}
// --- AI / bulk operations ---------------------------------------------------------------
const RI_OPS={addCategory:"Add to category",setCategory:"Set category",removeCategory:"Remove from category",moveLoan:"Move to loan",markExited:"Mark exited",logPayout:"Log payout",unlink:"Unlink from loan",delete:"Delete"};
// Applies operations to the investments list; unknown categories named by an op are created. Pure: returns the new data.
function riApplyOps(data,ops){
  let invs=(data.investments||[]).map(x=>({...x}));const cats=[...riCatList(data)],idx=new Map(invs.map((x,i)=>[x.id,i])),drop=new Set();
  const catId=name=>{const n=String(name||"").trim();if(!n)return null;let k=cats.find(x=>x.name.toLowerCase()===n.toLowerCase());if(!k){k={id:"rc_"+uid(),name:n,emoji:"🏷️",color:RI_CAT_COLORS[cats.length%RI_CAT_COLORS.length]};cats.push(k)}return k.id};
  for(const op of ops)for(const id of op.ids||[]){
    const i=idx.get(id);if(i==null)continue;const h=invs[i];
    if(op.op==="addCategory"||op.op==="setCategory"){const k=catId(op.category);if(!k)continue;h.cats=op.op==="setCategory"?[k]:((h.cats||[]).includes(k)?h.cats:[...(h.cats||[]),k])}
    else if(op.op==="removeCategory"){const n=String(op.category||"").trim().toLowerCase(),k=cats.find(x=>x.name.toLowerCase()===n);if(k)h.cats=(h.cats||[]).filter(q=>q!==k.id)}
    else if(op.op==="moveLoan"){if(op.loanId)h.loanId=op.loanId}
    else if(op.op==="markExited"){const v=op.value!=null&&op.value!==""&&isFinite(Number(op.value))?Number(op.value):invCurrent(h);h.exitValue=v;h.current=v;h.exitDate=(op.date&&lnFromYMD(op.date))||Date.now()}
    else if(op.op==="logPayout"){const a=Number(op.amount);if(a>0)h.payouts=[...(h.payouts||[]),{id:"rp_"+uid(),date:(op.date&&lnFromYMD(op.date))||Date.now(),amount:a,note:op.note||""}]}
    else if(op.op==="unlink")h.loanId=null;
    else if(op.op==="delete")drop.add(id);
  }
  invs=invs.filter(x=>!drop.has(x.id));
  return{investments:invs,calculators:{...(data.calculators||{}),riCats:cats}};
}
// Never trust model output: keep only known operations, on ids inside the scope, with valid arguments.
function riSanitizeOps(raw,scopeIds,loanIds){
  const scope=new Set(scopeIds),out=[];
  for(const o0 of Array.isArray(raw)?raw:[]){
    if(!o0||!RI_OPS[o0.op])continue;
    const ids=[...new Set((Array.isArray(o0.ids)?o0.ids:[]).map(String).filter(x=>scope.has(x)))];if(!ids.length)continue;
    const op={op:o0.op,ids,why:String(o0.why||"").slice(0,160)};
    if(/Category$/.test(o0.op)){op.category=String(o0.category||"").trim().slice(0,40);if(!op.category)continue}
    if(o0.op==="moveLoan"){if(!loanIds.includes(o0.loanId))continue;op.loanId=o0.loanId}
    if(o0.op==="markExited"){if(o0.date&&!lnFromYMD(o0.date))continue;op.date=o0.date||lnYMD(Date.now());if(o0.value!=null&&o0.value!==""){if(!isFinite(Number(o0.value))||Number(o0.value)<0)continue;op.value=Number(o0.value)}}
    if(o0.op==="logPayout"){if(!(Number(o0.amount)>0))continue;op.amount=Number(o0.amount);if(o0.date&&!lnFromYMD(o0.date))continue;op.date=o0.date||lnYMD(Date.now());op.note=String(o0.note||"").slice(0,80)}
    out.push(op);
  }
  return out;
}
function riParseAi(txt){
  let s=String(txt||"").replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");
  const fence=s.match(/```(?:json)?\s*([\s\S]*?)```/i);if(fence)s=fence[1];
  const m=s.match(/\{[\s\S]*\}/);
  try{const j=JSON.parse(m?m[0]:s);return{answer:String(j.answer||""),ops:Array.isArray(j.ops)?j.ops:[]}}catch{return null}
}

