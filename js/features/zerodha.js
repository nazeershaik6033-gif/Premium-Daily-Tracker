// === ZERODHA PORTFOLIO (Calculators) — investing & positional trading ===
// Reverse-engineered from github.com/bsteps/zerodha-fno-trade-journal (Console tradebook → positions →
// Zerodha charges → stats), reworked for equity investing and positional (swing) trades, plus what
// it lacks: a funds log (money added to / taken out of Zerodha), capital, return on capital and
// mutual funds. Everything here is yours to enter; it never adds entries to your accounts.
// data.zjournal={fills:[{id,sym,ts,exch,side:"buy"|"sell",qty,price,oid,src}],
//   funds:[{id,date,amount,kind:"in"|"out",note,src}], mf:[{id,name,invested,current,date,note,log:[{id,date,amount}]}],
//   meta:{[SYM]:{type:"invest"|"swing",target,sl,plan}}, prices:{[SYM]:{ltp,at}}, notes:{[tripId]:{tags,mistakes,note}}}
const ZJ0={fills:[],funds:[],mf:[],meta:{},prices:{},notes:{}};
const zjOf=d=>({...ZJ0,...((d&&d.zjournal)||{})});
const ZJ_TAGS=["Breakout","Pullback","Trend follow","Swing","Long-term","Results play","Dividend","Value buy","Averaging"];
const ZJ_MISTAKES=["FOMO","No stop-loss","Moved SL","Sold too early","Held too long","Averaged a loser","Oversized","Ignored plan"];
const zjDays=(a,b)=>Math.max(0,Math.round(((b||Date.now())-a)/864e5));
// Zerodha equity charges for one order. Delivery: no brokerage, STT 0.1% both sides, stamp 0.015% on
// buys, DP ₹13.5 + GST per scrip on each day you sell. Intraday (bought and sold the same day):
// 0.03% or ₹20 brokerage, STT 0.025% on sells, stamp 0.003% on buys.
function zjCharges(buy,sell,exch,intraday,sellDay){
  const tot=buy+sell,nse=!/BSE/i.test(exch||"NSE");
  const brk=intraday?Math.min(tot*0.0003,20):0;
  const stt=intraday?sell*0.00025:tot*0.001,txn=tot*(nse?0.0000297:0.0000375),sebi=tot/1e7*10,stamp=buy*(intraday?0.00003:0.00015);
  const dp=!intraday&&sellDay?13.5:0,gst=(brk+txn+sebi+dp)*0.18;
  return{brk,stt,txn,sebi,stamp,dp,gst,total:brk+stt+txn+sebi+stamp+dp+gst};
}
const ZJ_CH_L={brk:"Brokerage",stt:"STT",txn:"Exchange txn",sebi:"SEBI fee",stamp:"Stamp duty",dp:"DP charges",gst:"GST"};
const zjAddCh=(a,b)=>{const o2={...a};for(const k in b)o2[k]=_r2((o2[k]||0)+b[k]);return o2};
// Fills → positions per stock, flat → holding → flat, matched first-in-first-out. A position that is
// still held carries what is left (qty, average cost) and what was booked on partial sells so far.
let _zjc={k:null,v:null};
function zjTrips(zj){
  if(_zjc.k===zj.fills&&_zjc.v)return _zjc.v;
  const by=new Map();for(const f of[...zj.fills].sort((a,b)=>a.ts-b.ts||(a.side==="buy"?-1:1)))(by.get(f.sym)||by.set(f.sym,[]).get(f.sym)).push(f);
  const out=[];
  for(const[sym,fs2]of by){
    let lots=[],rt=null;
    const close=open=>{
      const days=new Map();for(const f of rt.fills){const dk=new Date(f.ts).toDateString();const d=days.get(dk)||days.set(dk,{buy:0,sell:0,exch:f.exch}).get(dk);d[f.side]+=f.qty*f.price}
      let ch={};for(const d of days.values()){const intra=d.buy>0&&d.sell>0&&days.size===1;ch=zjAddCh(ch,zjCharges(d.buy,d.sell,d.exch,intra,d.sell>0))}
      const buys=rt.fills.filter(f=>f.side==="buy"),sells=rt.fills.filter(f=>f.side==="sell"),q=a=>a.reduce((s2,f)=>s2+f.qty,0),avg=a=>q(a)?a.reduce((s2,f)=>s2+f.qty*f.price,0)/q(a):null;
      const held=lots.reduce((s2,L)=>s2+L.qty,0),cost=lots.reduce((s2,L)=>s2+L.qty*L.price,0);
      const gross=_r2(rt.pnl),charges=_r2(ch.total||0),soldCost=_r2(rt.soldCost);
      out.push({id:sym+"|"+rt.openTs,sym,openTs:rt.openTs,closeTs:open?null:rt.closeTs,open,lastTs:rt.fills[rt.fills.length-1].ts,
        bought:q(buys),buyAvg:avg(buys),sold:q(sells),sellAvg:avg(sells),qty:open?held:q(buys),avg:open?(held?cost/held:0):avg(buys),cost:_r2(open?cost:q(buys)*avg(buys)),
        booked:gross,soldCost,ch,charges,net:_r2(gross-charges),fills:rt.fills.length,src:rt.fills.some(f=>f.src==="manual")?"manual":"tradebook"});
      rt=null};
    for(const f of fs2){
      if(!rt)rt={openTs:f.ts,fills:[],pnl:0,soldCost:0};
      rt.fills.push(f);
      if(f.side==="buy"){lots.push({qty:f.qty,price:f.price});continue}
      let q=f.qty;while(q>1e-9&&lots.length){const L=lots[0],m=Math.min(L.qty,q);rt.pnl+=m*(f.price-L.price);rt.soldCost+=m*L.price;L.qty-=m;q-=m;if(L.qty<=1e-9)lots.shift()}
      if(!lots.length){rt.closeTs=f.ts;close(false)}
    }
    if(rt)close(true);
  }
  out.sort((a,b)=>(b.closeTs||b.lastTs)-(a.closeTs||a.lastTs));
  _zjc={k:zj.fills,v:out};
  return out;
}
// Everything the overview needs, in one pass.
function zjSummary(zj){
  const trips=zjTrips(zj),open=trips.filter(t=>t.open),closed=trips.filter(t=>!t.open);
  const fin=zj.funds.filter(f=>f.kind!=="out").reduce((a,f)=>a+(+f.amount||0),0),fout=zj.funds.filter(f=>f.kind==="out").reduce((a,f)=>a+(+f.amount||0),0);
  const px=s=>zj.prices[s]&&zj.prices[s].ltp>0?+zj.prices[s].ltp:null;
  let invCost=0,invVal=0,swCost=0,swVal=0,priced=0;
  for(const t of open){const p=px(t.sym),v=p!=null?p*t.qty:t.cost;if(p!=null)priced++;if((zj.meta[t.sym]||{}).type==="swing"){swCost+=t.cost;swVal+=v}else{invCost+=t.cost;invVal+=v}}
  const mfInv=zj.mf.reduce((a,m)=>a+(+m.invested||0),0),mfVal=zj.mf.reduce((a,m)=>a+(m.current!=null&&m.current!==""?+m.current:+m.invested||0),0),mfZ=zj.mf.filter(m=>m.viaZ!==false).reduce((a,m)=>a+(+m.invested||0),0);
  const realized=_r2(trips.reduce((a,t)=>a+t.booked,0)),charges=_r2(trips.reduce((a,t)=>a+t.charges,0));
  const capital=_r2(fin-fout),cost=_r2(invCost+swCost),value=_r2(invVal+swVal),unreal=_r2(value-cost);
  const cash=_r2(capital+realized-charges-cost-mfZ);
  const total=_r2(realized-charges+unreal+(mfVal-mfInv));
  return{trips,open,closed,fin:_r2(fin),fout:_r2(fout),capital,invCost:_r2(invCost),invVal:_r2(invVal),swCost:_r2(swCost),swVal:_r2(swVal),cost,value,unreal,priced,mfInv:_r2(mfInv),mfVal:_r2(mfVal),realized,charges,netRealized:_r2(realized-charges),cash,total,roc:capital>0?total/capital*100:null};
}
function zjStats(closed){
  const w=closed.filter(t=>t.net>0),l=closed.filter(t=>t.net<0),sw=w.reduce((a,t)=>a+t.net,0),sl=l.reduce((a,t)=>a+t.net,0);
  const ret=t=>t.cost>0?t.net/t.cost*100:0;
  return{n:closed.length,wins:w.length,losses:l.length,winRate:closed.length?w.length/closed.length*100:0,net:_r2(sw+sl),avgWin:w.length?sw/w.length:0,avgLoss:l.length?sl/l.length:0,pf:sl?sw/Math.abs(sl):null,
    avgDays:closed.length?closed.reduce((a,t)=>a+zjDays(t.openTs,t.closeTs),0)/closed.length:0,avgRet:closed.length?closed.reduce((a,t)=>a+ret(t),0)/closed.length:0,ch:closed.reduce((a,t)=>zjAddCh(a,t.ch||{}),{})};
}
// Console → Reports → Tradebook (Equity) CSV/XLSX rows → fills. F&O rows are left out.
function zjParseTradebook(rows){
  rows=(rows||[]).map(r=>(r||[]).map(x=>String(x==null?"":x).trim()));
  const hI=rows.findIndex(r=>r.some(x=>/^symbol$/i.test(x))&&r.some(x=>/^trade[_ ]type$/i.test(x)));
  if(hI<0)return{err:"This isn't a Console tradebook. In Console open Reports → Tradebook, choose Equity and the dates, and download the CSV."};
  const h=rows[hI].map(x=>x.toLowerCase().replace(/\s+/g,"_")),ix=k=>h.indexOf(k);
  const I={sym:ix("symbol"),date:ix("trade_date"),exch:ix("exchange"),seg:ix("segment"),side:ix("trade_type"),qty:ix("quantity"),price:ix("price"),tid:ix("trade_id"),oid:ix("order_id"),time:ix("order_execution_time")};
  const fills=[];let bad=0,fno=0;
  for(const r of rows.slice(hI+1)){if(!r[I.sym])continue;
    if(I.seg>=0&&/^(FO|NFO|F&O|CDS|MCX|COM)/i.test(r[I.seg])){fno++;continue}
    const side=String(r[I.side]).toLowerCase(),qty=parseFloat(String(r[I.qty]).replace(/,/g,"")),price=parseFloat(String(r[I.price]).replace(/,/g,""));
    const tstr=I.time>=0&&r[I.time]?r[I.time]:r[I.date];let ts=Date.parse(String(tstr).replace(" ","T"));if(!isFinite(ts))ts=bsDate(tstr);
    if(!(side==="buy"||side==="sell")||!(qty>0)||!isFinite(price)||!ts){bad++;continue}
    fills.push({id:"tb|"+(r[I.tid]||"")+"|"+(r[I.oid]||"")+"|"+qty+"|"+price,sym:r[I.sym].toUpperCase().replace(/-(EQ|BE|BZ|SM)$/,""),ts,exch:r[I.exch]||"NSE",side,qty,price,oid:r[I.oid]||String(ts),src:"tradebook"});
  }
  return{fills,bad,fno};
}
// --- Bank Statement ↔ Zerodha funds link ---
// A bank line mentioning ZERODHA either links to a funds entry you already logged (same amount and
// direction, within 4 days) or adds a new one; both sides remember each other (fund.src/stmt ↔ row.ext.fid).
const ZJ_BANK_RE=/ZERODHA/i;
let _zjJump=null,_bsJump=null,_wtFrom=null,_lnBack=null;
function zjBankLines(data){const out=[];for(const s2 of data.bankStmts||[])for(const r of s2.rows||[])if(ZJ_BANK_RE.test(r.nar||"")||ZJ_BANK_RE.test(r.payee||""))out.push({s:s2,r});return out}
function zjFundCand(zj,r,skip){const k=r.dir==="dr"?"in":"out",W=4*864e5;return zj.funds.filter(f=>!f.src&&f.kind===k&&Math.abs((+f.amount||0)-r.amount)<0.011&&Math.abs(f.date-r.date)<=W&&!(skip&&skip.has(f.id))).sort((a,b)=>Math.abs(a.date-r.date)-Math.abs(b.date-r.date))[0]||null}
function zjApplyBank(data,items){
  const zj=zjOf(data),funds=[...zj.funds],used=new Set(),patch={};
  for(const{s:s2,r}of items){
    const cand=zjFundCand({...zj,funds},r,used);let fid;
    if(cand){used.add(cand.id);fid=cand.id;const i=funds.findIndex(f=>f.id===cand.id);funds[i]={...cand,src:r.id,stmt:s2.id}}
    else{const a=(data.accounts||[]).find(x=>x.id===s2.accountId);fid="zf_"+uid();funds.push({id:fid,kind:r.dir==="dr"?"in":"out",amount:r.amount,date:r.date,note:"From "+((a&&a.name)||"bank")+" statement",src:r.id,stmt:s2.id,auto:true})}
    (patch[s2.id]=patch[s2.id]||{})[r.id]={st:"done",how:"zfund",eid:null,ext:{fid,linked:!!cand}};
  }
  return{zjournal:{...zj,funds},bankStmts:(data.bankStmts||[]).map(s2=>patch[s2.id]?{...s2,rows:s2.rows.map(r=>patch[s2.id][r.id]?{...r,...patch[s2.id][r.id]}:r)}:s2)};
}
// Undo either side: unlink (keep a fund you logged yourself) or remove the one the bank line added.
function zjUnlinkBank(data,fid,rowId){
  const zj=zjOf(data),f=zj.funds.find(x=>x.id===fid);let funds=zj.funds;
  if(f){const added=!!f.auto;funds=added?zj.funds.filter(x=>x.id!==fid):zj.funds.map(x=>x.id===fid?{...x,src:null,stmt:null}:x)}
  return{zjournal:{...zj,funds},bankStmts:(data.bankStmts||[]).map(s2=>s2.rows.some(r=>r.id===rowId)?{...s2,rows:s2.rows.map(r=>r.id===rowId?{...r,st:"open",how:null,ext:null}:r)}:s2)};
}
// --- Zerodha ↔ loans (Reinvestments) ---
// Borrowed money can be tagged two ways: on money added to Zerodha (fund.loanId) and on a stock or
// mutual fund bought with it (meta[SYM].loanId, mf.loanId). Tagged holdings count exactly for their
// loan; loan money not tied to a holding takes its share of the rest of the account (untagged
// holdings, MF and free cash) in proportion to what was put in.
let _zjShC={z:null,v:null};
function zjLoanShares(data){
  const z0=data.zjournal,i0=data.investments;if(_zjShC.v&&_zjShC.z===z0&&_zjShC.i===i0)return _zjShC.v;
  const v=zjLoanShares0(data);_zjShC={z:z0,i:i0,v};return v;
}
// The loan a Zerodha holding was bought with: its own "Bought with", else the loan of the reinvestment that duplicates it.
function zjDupLoans(data){
  const sym=new Map(),mf=new Map(),acct=new Map();
  for(const{inv,m}of riDupsOf(data)){if(!inv.loanId)continue;
    if(m.sym&&!sym.has(m.sym))sym.set(m.sym,inv.loanId);else if(m.mf&&!mf.has(m.mf))mf.set(m.mf,inv.loanId);else if(m.acct)acct.set(inv.loanId,lnR2((acct.get(inv.loanId)||0)+(+inv.invested||0)))}
  return{sym,mf,acct};
}
function zjLoanShares0(data){
  const zj=zjOf(data);if(!zj.fills.length&&!zj.funds.length&&!zj.mf.length)return new Map();
  const D=zjDupLoans(data),symLoan=sym=>(zj.meta[sym]||{}).loanId||D.sym.get(sym)||null;
  const S=zjSummary(zj),px=sym=>zj.prices[sym]&&zj.prices[sym].ltp>0?+zj.prices[sym].ltp:null,by=new Map();
  const slot=id=>by.get(id)||by.set(id,{funds:0,dInv:0,dVal:0,booked:0,items:[],fdate:0}).get(id);
  for(const f of zj.funds)if(f.loanId){const x=slot(f.loanId);x.funds+=(f.kind==="out"?-1:1)*(+f.amount||0);if(f.kind!=="out"&&f.date&&(!x.fdate||f.date<x.fdate))x.fdate=f.date}
  // A reinvestment like "Zerodha ₹1L" under a loan stands for loan money sent to Zerodha, unless that loan's funds are tagged already.
  for(const[lid,amt]of D.acct)if(!zj.funds.some(f=>f.loanId===lid)){const x=slot(lid);x.funds+=amt}
  let tInv=0,tVal=0;
  for(const t2 of S.trips){const lid=symLoan(t2.sym);if(!lid)continue;const x=slot(lid);
    if(t2.open){const p=px(t2.sym),v=p!=null?p*t2.qty:t2.cost;x.dInv+=t2.cost;x.dVal+=v;tInv+=t2.cost;tVal+=v;x.items.push({name:t2.sym,sym:t2.sym,inv:t2.cost,val:v,date:t2.openTs||0})}
    x.booked+=t2.net}
  for(const m of zj.mf){const mlid=m.loanId||D.mf.get(m.id);if(!mlid)continue;const x=slot(mlid),v=m.current!=null&&m.current!==""?+m.current:+m.invested||0;x.dInv+=+m.invested||0;x.dVal+=v;tInv+=+m.invested||0;tVal+=v;x.items.push({name:m.name,mf:m.id,inv:+m.invested||0,val:v,date:m.date||m.createdAt||0})}
  const poolCap=S.capital-tInv,poolVal=S.value+S.mfVal+S.cash-tVal,ratio=poolCap>0?poolVal/poolCap:1;
  for(const[id,x]of by){const rest=Math.max(0,x.funds-x.dInv);x.rest=_r2(rest);x.restVal=_r2(rest*ratio);x.invested=_r2(x.dInv+rest);x.value=_r2(x.dVal+rest*ratio+x.booked);x.gain=_r2(x.value-x.invested);x.pct=x.invested>0?x.gain/x.invested*100:0}
  return by;
}
// On a holding bought with borrowed money: did it beat what the loan costs for the same days?
function ZjFundedBy({data,loanId,cost,value,since,onOpen}){
  if(!loanId)return null;
  const L=zjLoanOpts(data).find(x=>x.id===loanId);if(!L)return null;
  const cur=data.currency,days=Math.max(1,zjDays(since)),lc=_r2(cost*L.rate/100*days/365),gain=value!=null?_r2(value-cost):null,net=gain!=null?_r2(gain-lc):null;
  const cell=(k,v,col,sub)=>o("div",{className:"f1 minw0",children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1},children:k}),t("div",{className:"tru",style:{fontFamily:'var(--nf)',fontSize:14.5,color:col||c.tx,marginTop:3},children:v}),sub&&t("div",{style:{fontSize:10.5,color:c.tm,marginTop:1},children:sub})]});
  const good=net==null||net>=0;
  return o("div",{style:{marginTop:12,padding:14,borderRadius:14,background:(good?c.mt:c.co)+"14",border:`1px solid ${(good?c.mt:c.co)}40`},children:[
    o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{style:{fontSize:13,fontWeight:600,color:c.tx},children:"Funded by "+L.name}),onOpen&&t("button",{onClick:onOpen,className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:12.5,fontWeight:600,padding:0},children:loanId==="las"?"Open LAS ›":"Open in Reinvestments ›"})]}),
    o("div",{className:"f",style:{gap:10,marginTop:10},children:[cell("GAIN",gain==null?"add price":zjSign(gain,cur),gain==null?c.tm:zjCol(gain)),cell("LOAN COST",fs(lc,cur),c.gd,(L.rate?L.rate+"% · ":"")+days+" days"),cell("NET",net==null?"—":zjSign(net,cur),net==null?c.tm:zjCol(net),net==null?null:net>=0?"ahead of the loan":"behind the loan")]})]});
}
function ZjLoanCard({data,loanId,onOpen,onItem}){
  const cur=data.currency,sh=zjLoanShares(data),loans=zjLoanOpts(data).filter(L=>sh.has(L.id)&&(!loanId||L.id===loanId));
  if(!loans.length)return null;
  // One loan: every holding it paid for, each one tappable. All loans: one line per loan.
  if(loanId){const L=loans[0],x=sh.get(L.id);
    const row=(k,name,sub,val,pct,fn)=>o("button",{key:k,onClick:fn||undefined,disabled:!fn,className:"w100 f ia jb act98 trt",style:{padding:"11px 0",background:"transparent",border:"none",borderTop:`1px solid ${c.brs}`,color:"inherit",textAlign:"left",gap:10,cursor:fn?"pointer":"default"},children:[
      o("div",{className:"tl minw0",children:[o("div",{className:"f ia",style:{gap:6},children:[t("span",{className:"tru",style:{fontSize:14,fontWeight:600,color:c.tx},children:name}),t("span",{style:{fontSize:9.5,fontWeight:600,color:c.sk,background:c.sk+"1c",borderRadius:999,padding:"2px 7px",flexShrink:0},children:"Zerodha"})]}),t("div",{style:{fontSize:11.5,color:c.tm,marginTop:2},children:sub})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:c.tx},children:giM(val,cur)}),pct!=null&&t("div",{style:{fontSize:11,color:zjCol(pct)},children:(pct>=0?"+":"")+pct.toFixed(1)+"%"+(fn?" ›":"")})]})]});
    return o("div",{style:{padding:"16px 16px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,marginBottom:12},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.2},children:"IN ZERODHA FROM THIS LOAN"}),
      o("div",{className:"f ia jb",style:{margin:"6px 0 2px",gap:10},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:24,color:c.tx},children:giM(x.invested,cur)}),t("span",{style:{fontSize:13,fontWeight:600,color:zjCol(x.gain)},children:"worth "+giM(x.value,cur)})]}),
      t("div",{style:{fontSize:12,color:c.td,marginBottom:8},children:zjSign(x.gain,cur)+" ("+x.pct.toFixed(1)+"%)"+(L.rate?" · loan costs "+L.rate+"% a year":"")}),
      ...x.items.map(it=>row(it.sym||it.mf||it.name,it.name,"put in "+giM(it.inv,cur),it.val,it.inv>0?(it.val-it.inv)/it.inv*100:null,onItem?()=>onItem(it):null)),
      x.rest>0&&row("rest","Cash & untagged holdings","this loan's share of the rest of the account",x.restVal,null,null),
      t("div",{style:{fontSize:10.5,color:c.tm,padding:"8px 0 8px",lineHeight:1.45},children:"Set by “Bought with” on a holding or “Whose money was it?” on money added to Zerodha. These count as Invested in Where it went."})]});
  }
  return o("div",{style:{padding:16,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,marginBottom:12},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.2},children:"💹 IN ZERODHA (FROM LOANS)"}),onOpen&&t("button",{onClick:onOpen,className:"act95",style:{background:"transparent",border:"none",color:c.ac,fontSize:12},children:"Open ›"})]}),
    ...loans.map(L=>{const x=sh.get(L.id),rate=L.rate;return o("div",{key:L.id,style:{padding:"8px 0",borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"f ia jb",style:{gap:8},children:[t("span",{className:"tru",style:{fontSize:13.5,fontWeight:600,color:c.tx},children:L.name+(L.purpose?" · "+L.purpose:"")}),t("span",{style:{fontFamily:'var(--nf)',fontSize:13.5,color:zjCol(x.gain)},children:zjSign(x.gain,cur)+" ("+x.pct.toFixed(1)+"%)"})]}),
      t("div",{style:{fontSize:11.5,color:c.td,marginTop:3},children:"Put in "+giM(x.invested,cur)+" · worth "+giM(x.value,cur)+(rate?" · loan costs "+rate+"% a year":"")}),
      x.items.length>0&&t("div",{style:{fontSize:11,color:c.tm,marginTop:3},children:x.items.map(i=>i.name).join(", ")+(x.rest>0?" + "+giM(x.rest,cur)+" share of the rest":"")})]})})]});
}
// Start Zerodha Portfolio from scratch; bank lines linked to its funds go back to "To review".
function zjResetAll(data){
  return{zjournal:null,bankStmts:(data.bankStmts||[]).map(s2=>s2.rows.some(r=>r.how==="zfund")?{...s2,rows:s2.rows.map(r=>r.how==="zfund"?{...r,st:"open",how:null,ext:null}:r)}:s2)};
}
