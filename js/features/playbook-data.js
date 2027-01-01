// === MONEY PLAYBOOK: the numbers ===
// Rules of thumb and calculators for personal finance, filled from your own entries. The ideas follow
// "The Money Guide" by Anushka Rathod; the wording is ours, and tax and scheme rates are today's, not the book's.
// Saved in data.calculators.guide = {v:{tool:{key:value}},          // only what you typed over the live value
//   goals:[{id,name,emoji,cost,years,by,y0,pri,infl,ret,have,span}], pol:[{id,kind,name,cover,premium,own,renew}], chk:{tool:{i:1}}}
const mgOf=d=>{const G=(((d||{}).calculators||{}).guide)||{};
  return{v:G.v||{},goals:Array.isArray(G.goals)?G.goals:[],pol:Array.isArray(G.pol)?G.pol:[],chk:G.chk||{}}};
const mgPatch=(d,p)=>({calculators:{...((d||{}).calculators||{}),guide:{...((((d||{}).calculators||{}).guide)||{}),...mgOf(d),...p}}});
const mgN=x=>{const n=Number(x);return isFinite(n)?n:0};

// ---- rates, with the date they were checked ----
const MG_ASOF="1 Jan 2027";
// Small savings rates for January to March 2027: id, name, rate, years, yearly limit (or total), who and lock-in.
const MG_SCH=[["ppf","PPF",7.1,15,150000,"15 years. Tax-free interest"],["ssy","Sukanya Samriddhi",8.2,21,150000,"For a girl under 10. Pay for 15 years"],
  ["scss","Senior Citizen scheme",8.2,5,3000000,"Age 60 and above. Interest paid every 3 months"],["nsc","NSC",7.7,5,0,"5 years. Counts for 80C"],
  ["kvp","Kisan Vikas Patra",7.5,9.58,0,"Doubles in 115 months"],["mis","Post office monthly income",7.4,5,900000,"Interest paid every month"],
  ["td5","Post office 5-year deposit",7.5,5,0,"Counts for 80C"]];
// Income tax for the year April 2026 to March 2027, for people resident in India.
const MG_TAX={fy:"2026-27",
  neu:{std:75000,slabs:[[4e5,0],[8e5,5],[12e5,10],[16e5,15],[20e5,20],[24e5,25],[Infinity,30]],reb:[12e5,60000]},
  old:{std:50000,reb:[5e5,12500],slabs:a=>[[a==="80"?5e5:a==="60"?3e5:25e4,0],...(a==="80"?[]:[[5e5,5]]),[10e5,20],[Infinity,30]]}};

// ---- plain maths ----
const mgFv=(P,r,y)=>P*Math.pow(1+r/100,y);
// Value of a monthly amount (paid at the start of each month) after n months.
const mgSipFv=(m,r,n)=>{const i=r/1200;return i?m*(Math.pow(1+i,n)-1)/i*(1+i):m*n};
const mgSipFor=(target,r,n)=>n>0?Math.max(0,target)/mgSipFv(1,r,n):Math.max(0,target);
// The loan a monthly EMI can carry.
const mgLoanFor=(emi,n,r)=>{const i=r/1200;return i?emi*(1-Math.pow(1+i,-n))/i:emi*n};
// Pay a loan off: a fixed EMI, plus `extra` once every 12 months.
function mgPayoff(P,rate,emi,extra=0){let b=P,n=0,int=0;const i=rate/1200;if(emi<=b*i)return null;
  while(b>0.5&&n<720){const x=b*i;int+=x;b=b+x-emi;n++;if(n%12===0)b-=extra}return{n,int}}
const mgYrs=n=>{const y=Math.floor(n/12),m=Math.round(n%12);return[y&&`${y} year${y===1?"":"s"}`,m&&`${m} month${m===1?"":"s"}`].filter(Boolean).join(" ")||"0 months"};
const mgPc=x=>{const v=Math.round(x*10)/10;return(Number.isInteger(v)?v:v.toFixed(1))+"%"};

// ---- your month, averaged over the last three full months ----
const _mgB=new WeakMap();
function mgBase(d){
  const day=new Date().toDateString(),hit=_mgB.get(d);if(hit&&hit.day===day)return hit;
  const all=(d.expenses||[]).filter(e=>!e.archived),first=all.reduce((m,e)=>Math.min(m,e.date),Infinity);
  const span=back=>{const r=sumRange(d,"month",back);if(r.e<=first)return null;let inc=0,fixed=0,vari=0,want=0;
    for(const e of all){if(e.date<r.s||e.date>=r.e)continue;
      if(e.type==="income"&&e.category!=="savings_deposit")inc+=+e.amount||0;
      else if(e.type==="expense"){const a=netAmt(e);
        if(e.recurringId||["recurring","loan_emi","bill"].includes(e.source)||/^(rent|emi|loan|insurance)/.test(e.category||""))fixed+=a;
        else if(sumTry(()=>nwOf(e)==="need",false))vari+=a;else want+=a}}
    return{inc,fixed,vari,want,spend:fixed+vari+want}};
  const avg=L=>{const o={inc:0,fixed:0,vari:0,want:0,spend:0};for(const x of L)for(const k in o)o[k]+=x[k]/L.length;return o};
  const some=x=>x&&(x.inc>0||x.spend>0);
  let L=[1,2,3].map(span).filter(some);const full=L.length;if(!full)L=[span(0)].filter(some);
  const A=avg(L.length?L:[]),prev=[4,5,6].map(span).filter(some),fp=d.financeProfile||{};
  const last=sumTry(()=>savLastPay(d),null);
  const inc=A.inc||+fp.monthlyIncome||(last?last.amount:0);
  const debts=sumTry(()=>lnDebts(d),[]),emi=debts.reduce((s,x)=>s+x.min,0);
  // Things only you know about, such as a house, come from your last saved net worth.
  const nw=sumTry(()=>{const s=nwSorted(d.netWorthSnapshots||[])[0];return s?nwRefreshRows(s,d):nwPrefill(d)},{assets:[],liabilities:[]}),sum=a=>a.reduce((s,x)=>s+(+x.amount||0),0);
  const own=sum(nw.assets),owe=sum(nw.liabilities),ef=sumTry(()=>sumEfund(d),{liquid:0,goal:6});
  const sip=(d.investments||[]).reduce((s,i)=>s+(i.sip&&i.sip.enabled?+i.sip.amount||0:0),0)+sumTry(()=>savPlanMonthly(d),0);
  const inv=(d.investments||[]).reduce((s,i)=>s+(invCurrent(i)||0),0);
  const now=Date.now(),late=(d.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal)
    .map(x=>sumTry(()=>({card:x,cy:cc(x,all,now)}),null)).filter(x=>x&&x.cy.outstanding>0&&x.cy.dueDate<now);
  const B={day,n:full,...A,inc,known:inc>0&&A.spend>0,prev:prev.length>=2&&full>=2?avg(prev):null,debts,emi,own,owe,nw:own-owe,liquid:ef.liquid,
    efGoal:ef.goal,sip,inv,late,free:Math.max(0,inc-A.spend)};
  _mgB.set(d,B);return B;
}
// The latest payslip as yearly figures, for the tax and raise tools.
function mgSlip(d){
  const S=sumTry(()=>psLive(psOf(d)),[]),s=S[0];if(!s)return null;const f=s.f||{},x=k=>+f[k]||0;
  const pay=psTotals(s).pay-x("bArr")-x("daArr")-x("hraArr");if(!(pay>0))return null;
  const before=S.find(p=>p!==s&&psTotals(p).net<psTotals(s).net*.995);
  return{ym:s.ym,gross:pay*12,basic:(x("basic")+x("da"))*12,hra:x("hra")*12,c80:(x("spf")+x("pension")+x("pli")+x("lic")+x("gis"))*12,ptax:x("ptax")*12,
    health:x("cghs")*12,itax:x("itax")*12,net:psTotals(s).net,was:before?psTotals(before).net:0};
}
// Home-loan interest that falls in this April-to-March year.
function mgHomeInt(d){const n=new Date(),y=n.getMonth()>=3?n.getFullYear():n.getFullYear()-1,a=new Date(y,3,1).getTime(),b=new Date(y+1,3,1).getTime();
  return(d.loanTracker||[]).filter(L=>L.kind==="home"&&L.direction!=="lent")
    .reduce((s,L)=>s+sumTry(()=>loanState(L).rows.filter(r=>r.due>=a&&r.due<b).reduce((q,r)=>q+r.interest,0),0),0)}

// ---- income tax ----
const mgSlabTax=(inc,slabs)=>{let tax=0,lo=0;for(const[hi,r]of slabs){if(inc>lo)tax+=(Math.min(inc,hi)-lo)*r/100;lo=hi}return tax};
function mgTaxOn(inc,slabs,reb,isOld){
  inc=Math.max(0,Math.round(inc/10)*10);let tax=mgSlabTax(inc,slabs);
  if(inc<=reb[0])tax=Math.max(0,tax-reb[1]);
  else if(!isOld)tax=Math.min(tax,inc-reb[0]);                       // just over the limit: never pay more than you earned over it
  const S=[[50e5,10],[1e7,15],[2e7,25],...(isOld?[[5e7,37]]:[])];let sur=0;
  for(let k=S.length-1;k>=0;k--)if(inc>S[k][0]){
    sur=tax*S[k][1]/100;const at=mgSlabTax(S[k][0],slabs),cap=at+at*(k?S[k-1][1]:0)/100+(inc-S[k][0]);sur=Math.min(sur,Math.max(0,cap-tax));break}
  return Math.round((tax+sur)*1.04);
}
const mgHra=v=>{const r=12*mgN(v.rent),b=mgN(v.basic);return r>0?Math.max(0,Math.min(mgN(v.hra),b*(v.city==="50"?.5:.4),r-b*.1)):0};
function mgTax(v){
  const g=mgN(v.gross),oth=mgN(v.other),hra=mgHra(v),cap=(x,m)=>Math.min(Math.max(0,mgN(x)),m),npsE=cap(v.npsE,mgN(v.basic)*.14);
  const D=[["Standard deduction",Math.min(g,MG_TAX.old.std)],["House rent allowance",hra],["Professional tax",cap(v.ptax,2500)],["80C savings",cap(v.c80,150000)],
    ["Extra NPS, 80CCD(1B)",cap(v.nps,50000)],["Your employer's NPS",npsE],["Health insurance, 80D",cap(v.d80,v.age==="u"?25000:50000)+cap(v.d80p,v.par==="y"?50000:25000)],
    ["Home loan interest",cap(v.hl,200000)],["Education loan interest, 80E",Math.max(0,mgN(v.e80))],[v.age==="u"?"Savings interest, 80TTA":"Deposit interest, 80TTB",cap(v.tta,v.age==="u"?10000:50000)],
    ["Donations, 80G",Math.max(0,mgN(v.g80))]].filter(x=>x[1]>0);
  const ded=D.reduce((s,x)=>s+x[1],0),incO=Math.max(0,g+oth-ded),incN=Math.max(0,g+oth-Math.min(g,MG_TAX.neu.std)-npsE);
  const O=MG_TAX.old,N=MG_TAX.neu,slO=O.slabs(v.age),oldT=mgTaxOn(incO,slO,O.reb,true),newT=mgTaxOn(incN,N.slabs,N.reb);
  // How much more deduction the old regime needs before it wins.
  let need=0;if(oldT>newT){let lo=0,hi=incO;for(let k=0;k<40;k++){const m=(lo+hi)/2;mgTaxOn(incO-m,slO,O.reb,true)<=newT?hi=m:lo=m}need=Math.ceil(hi/1000)*1000}
  return{D,ded,incO,incN,oldT,newT,best:newT<=oldT?"new":"old",save:Math.abs(oldT-newT),need,hra,left80c:150000-cap(v.c80,150000)};
}
// Tax on a sale. Equity up to 12 months 20%; long-term 12.5% (first Rs 1.25 lakh a year of equity gains is free).
function mgGain(v){
  const g=mgN(v.sell)-mgN(v.buy)-mgN(v.cost),m=mgN(v.months),s=mgN(v.slab),need={eq:12,getf:12,gold:24,prop:24,debt:Infinity}[v.kind],long=m>need;
  const free=long&&v.kind==="eq"?Math.max(0,125000-mgN(v.used)):0,rate=long?12.5:v.kind==="eq"?20:s,base=Math.max(0,g-free);
  return{g,long,free:Math.min(free,Math.max(0,g)),rate,tax:Math.round(base*rate/100*1.04),need,wait:long||need===Infinity?0:need-m+1};
}

// ---- goals ----
const MG_BUCKET=[
  [3,"Up to 3 years","Keep it safe",[["Safe",100,"mt"]],["Fixed deposit or recurring deposit","Sweep-in deposit","Liquid or arbitrage fund"],6.5],
  [7,"3 to 7 years","Mostly safe, a little growth",[["Safe",80,"mt"],["Equity",10,"sk"],["Gold",10,"gd"]],["Banking and PSU debt fund","Balanced advantage fund","NSC or 5-year deposit","Small part in an index fund"],8],
  [99,"Over 7 years","Let it grow",[["Safe",20,"mt"],["Equity",70,"sk"],["Gold",10,"gd"]],["Nifty 50 index fund","Flexi cap fund","Small part in mid and small cap","PPF or NPS for the safe part"],11]];
const mgBucket=y=>MG_BUCKET.find(b=>y<=b[0]);
// One goal: what it will cost then, and what to put in every month. span > 1 = money needed every year for that many years.
function mgGoal(g){
  const y=Math.max(0,mgN(g.years)),n=Math.round(y*12),b=mgBucket(y),infl=g.infl==null||g.infl===""?6:mgN(g.infl),ret=g.ret==null||g.ret===""?b[5]:mgN(g.ret);
  const span=Math.max(1,Math.round(mgN(g.span)||1));let fv=0;
  for(let k=0;k<span;k++)fv+=mgFv(mgN(g.cost),infl,y+k)/Math.pow(1.07,k);      // what is not used yet keeps earning 7%
  const grown=mgN(g.have)*Math.pow(1+ret/1200,n),left=Math.max(0,fv-grown);
  return{fv,left,sip:mgSipFor(left,ret,n),n,b,infl,ret,span,grown,done:left<=0};
}
// What is saved already: the linked pot, goal or goal-investing entry when there is one, else what you typed.
function mgHave(d,g){const[k,id]=String(g.link||"").split(":");if(!id)return mgN(g.have);const f=L=>(L||[]).find(x=>x.id===id);
  const x=k==="pot"?f(d.savingsPots):k==="goal"?f(d.goals):f(d.goalInvest);if(!x)return mgN(g.have);
  return k==="pot"?sumTry(()=>savPotBal(x,d.expenses||[]),0):k==="goal"?mgN(x.currentBalance):giSum(x).invested}
// A goal's date is kept as `by`, so the years left go down as time passes. y0 = years it had at the start.
const mgBy=y=>Date.now()+mgN(y)*3.15576e10,mgLeftY=g=>g.by?Math.max(0,Math.round((g.by-Date.now())/3.15576e10*12)/12):mgN(g.years);
// Time to move a goal to safe places: it is close, or the money is already enough.
const mgShift=(g,r)=>r.done&&g.years>3?"You have enough already. Move it to safe places, so a fall can't undo it.":g.years<=3&&mgN(g.y0)>3?"Under 3 years left. Move it to safe places, a part every month.":null;
// Must-have goals first, then by date. x.fits = the free money still reaches this one.
function mgGoalsSum(d){
  const B=mgBase(d),L=mgOf(d).goals.map(g=>{const q={...g,years:mgLeftY(g)};return{g:q,r:mgGoal({...q,have:mgHave(d,q)})}}).sort((a,b)=>(a.g.pri||2)-(b.g.pri||2)||a.g.years-b.g.years),sip=L.reduce((s,x)=>s+x.r.sip,0);let run=0;for(const x of L){run+=x.r.sip;x.fits=run<=B.free+1}
  return{L,sip,free:B.free,ok:sip<=B.free+1,short:Math.max(0,sip-B.free)};
}

// Goals you already track elsewhere in the app that are not in the playbook yet.
function mgFound(d){const used=new Set(mgOf(d).goals.map(g=>g.link)),y=ts=>ts?Math.max(.5,Math.round((ts-Date.now())/3.15576e10*2)/2):3;
  return[...(d.goals||[]).filter(g=>g.kind!=="debt"&&g.target>0&&(g.currentBalance||0)<g.target).map(g=>({link:"goal:"+g.id,name:g.name,emoji:g.emoji||"🎯",cost:g.target,years:y(g.deadline)})),
    ...(d.goalInvest||[]).filter(g=>!giSum(g).done&&g.target>0).map(g=>({link:"gi:"+g.id,name:g.name,emoji:g.emoji||"🎯",cost:g.target,years:y(g.targetDate)}))].filter(x=>!used.has(x.link))}
// A monthly saving into a pot: makes the pot if needed and a recurring saving from the chosen account.
function mgAutoSave(d,f){
  const nm=f.name.trim(),old=(d.savingsPots||[]).find(p=>p.name.toLowerCase()===nm.toLowerCase()),pot=old||{...savNewPot(nm),emoji:f.emoji||"🎯",...(f.target>0?{target:_r2(f.target)}:{})};
  const t0=new Date(),at=k=>{const y=t0.getFullYear(),m=t0.getMonth()+k;return new Date(y,m,Math.min(f.day,new Date(y,m+1,0).getDate())).getTime()},next=at(0)>=savDay0(Date.now())?at(0):at(1);
  const savingsPots=old?d.savingsPots:[...(d.savingsPots||[]),pot],plan={id:"sp_"+uid(),potId:pot.id,accountId:f.accountId,amount:_r2(f.amount),freq:"monthly",day:f.day,nextDate:next,note:null,createdAt:Date.now()};
  return{patch:{savingsPots,...savPlansPatch({...d,savingsPots},[...savAutoOf(d).plans,plan])},pot,plan};
}

// ---- protection ----
const mgPol=(d,k)=>mgOf(d).pol.filter(p=>p.kind===k);
const mgLife=v=>{const need=mgN(v.exp)*12*mgN(v.mult)+mgN(v.goals)+mgN(v.debt),have=mgN(v.cover)+mgN(v.assets);return{need,have,gap:Math.max(0,need-have)}};
// Several hospital bills in one year against a base policy plus a top-up (looks at each bill) or a super top-up (adds bills up).
function mgClaims(v){
  const run=sup=>{let base=mgN(v.base),top=mgN(v.top),cum=0,you=0,tp=0;const ded=mgN(v.ded);
    for(const k of["c1","c2","c3"]){const q=mgN(v[k]);if(!(q>0))continue;const before=cum;cum+=q;
      const b=Math.min(base,q);base-=b;const due=sup?Math.max(0,cum-ded)-Math.max(0,before-ded):Math.max(0,q-ded),p=Math.min(top,due,q-b);top-=p;tp+=p;you+=q-b-p}
    return{you,top:tp}};
  return{topup:run(false),sup:run(true),bills:mgN(v.c1)+mgN(v.c2)+mgN(v.c3)};
}

// ---- big decisions ----
// Buy a home, or rent and invest the difference. Returns what each side is worth after every year.
function mgRentBuy(v){
  const P=mgN(v.price),dn=P*mgN(v.down)/100,stamp=P*mgN(v.fees)/100,n=mgN(v.ten)*12,emi=lnEmi(P-dn,n,mgN(v.rate)),yrs=Math.max(1,Math.min(40,Math.round(mgN(v.years)))),ri=mgN(v.ret)/1200,i=mgN(v.rate)/1200;
  let owe=P-dn,rent=mgN(v.rent),keep=P*mgN(v.up)/1200,rp=dn+stamp,bp=0;const buy=[0],ren=[0];buy[0]=P-owe;ren[0]=rp;let even=null;
  for(let m=1;m<=yrs*12;m++){const e=m<=n?emi:0;owe=m<=n?Math.max(0,owe*(1+i)-emi):0;const out=e+keep;
    rp*=1+ri;bp*=1+ri;if(out>rent)rp+=out-rent;else bp+=rent-out;
    if(m%12===0){const y=m/12,b=mgFv(P,mgN(v.grow),y)-owe+bp;buy.push(b);ren.push(rp);if(even==null&&b>=rp)even=y;if(b<rp)even=null;rent*=1+mgN(v.rise)/100;keep*=1.05}}
  return{emi,buy,ren,even,b:buy[yrs],r:ren[yrs],yrs,start:dn+stamp};
}
// A car's insured value falls with age (the usual insurer's table).
const mgIdv=y=>y<=.5?0:y<=1?5:y<=2?10:y<=3?15:y<=4?25:y<=5?35:y<=10?40:50;
function mgStudy(v){
  const L=mgN(v.loan),r=mgN(v.rate)/100,course=L*r*mgN(v.course)/12,grace=L*r*mgN(v.grace)/12,P=L+course+grace,n=mgN(v.ten)*12,emi=lnEmi(P,n,mgN(v.rate));
  const lost=mgN(v.pay)*mgN(v.course),out=emi*n+mgN(v.own)+lost,gain=mgN(v.next)-mgN(v.pay);
  return{course,grace,P,emi,int:emi*n-L,out,gain,back:gain>0?out/gain:null,lost};
}
// Paying only the minimum (5% of the bill, at least Rs 200) on a card.
function mgMinDue(v){let b=mgN(v.bal),n=0,int=0;const i=mgN(v.rate)/100*1.18;
  while(b>1&&n<600){const x=b*i;int+=x;b+=x;b-=Math.min(b,Math.max(200,b*mgN(v.min)/100));n++}return{n,int,stuck:n>=600}}
