// === LOAN-FUNDED REINVESTMENTS ===
// A reinvestment is an ordinary holding in data.investments tagged with loanId, so it also shows in My Investments.
// Extra fields: payouts:[{id,date,amount,note}] (interest/dividends/coupons received), valueLog:[{id,date,value}] (value updates).
// Returns = current value + payouts − invested. They are compared with what the loan charges for the same money.
const RI_YR=365*864e5;
// A reinvestment that is the same holding as something in Zerodha Portfolio is counted once, in Zerodha
// (its tradebook and price are the better record). See riZjDups.
const riOf=(data,loanId)=>{const d=riZjDups(data);return(data.investments||[]).filter(i=>i.loanId===loanId&&!d.has(i.id))};
const riDupsOf=(data,loanId)=>{const d=riZjDups(data);return(data.investments||[]).filter(i=>(loanId===undefined?!!i.loanId:i.loanId===loanId)&&d.has(i.id)).map(inv=>({inv,m:d.get(inv.id)}))};
// --- Reinvestments that duplicate Zerodha holdings ---
// Matched by the stock symbol (stocks, gold, ETFs), by the fund name (mutual funds), or a reinvestment that is the
// Zerodha account itself ("Zerodha", "Kite"). inv.zjSame: false = "not the same", {sym}|{mf} = linked by hand.
const zjSymN=x=>String(x||"").toUpperCase().replace(/-(EQ|BE|BZ|SM|ST)$/,"").replace(/[^A-Z0-9&]/g,"");
const zjMfN=x=>String(x||"").toLowerCase().replace(/\b(fund|direct|regular|plan|growth|option|idcw|dividend|scheme|the|of|mf)\b/g," ").replace(/[^a-z0-9]+/g," ").trim();
let _riDupC={i:null,z:null,v:null};
function riZjDups(data){
  const inv=data.investments,z0=data.zjournal;
  if(_riDupC.v&&_riDupC.i===inv&&_riDupC.z===z0)return _riDupC.v;
  const out=new Map(),zj=zjOf(data);
  if(inv&&inv.length&&(zj.fills.length||zj.mf.length||zj.funds.length)){
    const syms=new Map();for(const f of zj.fills){const k=zjSymN(f.sym);if(k.length>=3&&!syms.has(k))syms.set(k,f.sym)}
    const mfs=zj.mf.map(m=>({m,k:zjMfN(m.name)})).filter(x=>x.k.length>=4);
    for(const h of inv){
      const z=h.zjSame;if(z===false)continue;
      if(z&&z.sym&&syms.has(zjSymN(z.sym))){out.set(h.id,{sym:syms.get(zjSymN(z.sym)),label:z.sym,how:"hand"});continue}
      if(z&&z.mf){const m=zj.mf.find(x=>x.id===z.mf);if(m){out.set(h.id,{mf:m.id,label:m.name,how:"hand"});continue}}
      const name=String(h.name||""),tp=h.type;if(tp==="fd"||tp==="nps")continue;
      if(/\b(zerodha|kite)\b/i.test(name)&&zj.funds.length){out.set(h.id,{acct:true,label:"your Zerodha account"});continue}
      if(tp==="stock"||tp==="gold"||tp==="other"){
        const toks=name.toUpperCase().split(/[^A-Z0-9&]+/).filter(Boolean);
        const hit=syms.get(zjSymN(name))||(tp!=="other"?toks.map(x=>syms.get(zjSymN(x))).find(Boolean):null);
        if(hit){out.set(h.id,{sym:hit,label:hit});continue}
      }
      if(tp==="mf"||tp==="other"){const k=zjMfN(name),m=k.length>=4&&mfs.find(x=>x.k===k||x.k.includes(k)||k.includes(x.k));if(m)out.set(h.id,{mf:m.m.id,label:m.m.name})}
    }
  }
  _riDupC={i:inv,z:z0,v:out};return out;
}
const riPct=x=>x==null?"—":(x>=0?"":"−")+Math.abs(x).toFixed(2)+"%";
const riSigned=(x,cur)=>(x>=0?"+":"−")+fm(Math.abs(x),cur);
// Stocks and mutual funds don't pay interest: they take a sell (exit) value instead of an expected rate.
const riMarket=tp=>tp==="stock"||tp==="mf";
const riExited=inv=>inv.exitValue!=null&&inv.exitValue!=="";
function riStats(inv,rate,now){
  const P=Number(inv.invested)||0,start=inv.startDate||inv.createdAt||Date.now();
  const closed=riExited(inv),end=closed?(inv.exitDate||now||Date.now()):(now||Date.now());
  const yrs=Math.max(0,(end-start)/RI_YR);
  const value=closed?(Number(inv.exitValue)||0):invCurrent(inv),payouts=lnR2((inv.payouts||[]).reduce((a,p)=>a+(Number(p.amount)||0),0));
  const ret=lnR2(value+payouts-P);
  const annual=P>0&&yrs>=1/12?ret/P/yrs*100:null;
  // What the loan charges for this much money over the same time (simple interest at the loan rate).
  const cost=lnR2(P*(rate||0)/100*yrs);
  return{P,yrs,value,payouts,ret,annual,cost,closed,end,pnlPct:P>0?ret/P*100:null,net:lnR2(ret-cost),spread:annual==null?null:annual-(rate||0)};
}
// Interest the loan has charged up to today: schedule interest of EMIs already due, plus extra charges.
function riLoanCost(L,now){
  const today=lnDay(now||Date.now());
  if(L.kind==="od")return lnR2((L.principal||0)*(L.rate||0)/100*Math.max(0,(today-(L.sanction||today))/RI_YR)+(L.charges||0));
  if(L.kind==="flexi")return lnR2(loanFlexi(L,now).interestTotal+(L.charges||0));
  return lnR2(loanSchedule(L).filter(r=>lnDay(r.due)<=today).reduce((a,r)=>a+r.interest,0)+(L.charges||0));
}
// Gain or loss in words, from what is being typed ("Down ₹1,000.00 (−10.0%) so far", "Sold at a loss of …"), so a loss is visible as it's entered.
function riPnlNote(P,value,payouts,closed,mkt,cur){
  if(!(P>0)||!isFinite(value))return null;
  const ret=lnR2(value+(payouts||0)-P),loss=ret<0,col=loss?c.co:ret>0?c.mt:c.td,pc=(loss?"−":"+")+Math.abs(ret/P*100).toFixed(1)+"%",amt=fm(Math.abs(ret),cur);
  const msg=ret===0?(closed?"Sold at break-even":"Break-even so far"):closed?`${mkt?"Sold":"Exited"} at a ${loss?"loss":"profit"} of ${amt} (${pc})`:`${loss?"Down":"Up"} ${amt} (${pc}) so far`;
  return t("div",{style:{marginTop:8,padding:"8px 12px",borderRadius:10,background:col+"18",border:`1px solid ${col}44`,fontSize:12.5,color:col,fontFamily:'var(--nf)',lineHeight:1.4},children:msg});
}
