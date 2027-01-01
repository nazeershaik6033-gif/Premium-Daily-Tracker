// === MONEY PLAYBOOK: more calculators ===
// Added to MG_T (playbook-tools.js) and written the same way. Two extra box types: "tick" (a chip, value "y" or "")
// and a tool's todo may be a function of its values: v=>[heading,[steps],key], for step-by-step lists that change.
const mgYes=(k,l,def="n")=>[k,l,"sel",def,[["n","No"],["y","Yes"]]];
// A tool with quiz:true is an example until you answer it; quiz:false is never one.
// Yearly payments at the start of each year.
const mgAnn=(p,r,n)=>{const i=r/100;return i?p*(Math.pow(1+i,n)-1)/i*(1+i):p*n};
// The yearly return of paying p a year for n years and getting `end`.
function mgIrr(p,n,end){let lo=-50,hi=60;if(!(p>0&&n>0&&end>0))return 0;for(let k=0;k<60;k++){const m=(lo+hi)/2;mgAnn(p,m,n)<end?lo=m:hi=m}return(lo+hi)/2}
// Two things side by side, one point for each check passed.
function mgPairs(v,T){
  const val=(k,s)=>v[k+s]===""||v[k+s]==null?null:mgN(v[k+s]),sc={A:0,B:0};let any=0;
  const rows=T.map(([k,l,f])=>[l,...["A","B"].map(s=>{const x=val(k,s),y=val(k,s==="A"?"B":"A");if(x==null)return["—"];any++;const ok=f(x,y==null?x:y);if(ok)sc[s]++;return[x.toLocaleString("en-IN"),ok]})]);
  return{rows,sc,any,two:["A","B"].every(s=>T.some(([k])=>val(k,s)!=null))};
}
const mgHomeLoan=(B,d)=>{const H=new Set((d.loanTracker||[]).filter(L=>L.kind==="home").map(L=>L.id));return B.debts.find(x=>H.has(x.loanId))||null};
// What went into each kind of investment since 1 April: logged contributions, plus SIPs for the months so far.
function mgPutIn(d){
  const n=new Date(),y=n.getMonth()>=3?n.getFullYear():n.getFullYear()-1,from=new Date(y,3,1).getTime(),out={eq:0,safe:0,gold:0,ret:0},K={fd:"safe",mf:"eq",stock:"eq",gold:"gold",nps:"ret"},I={};
  for(const i of d.investments||[]){I[i.id]=K[i.type]||"safe";
    if(i.sip&&i.sip.enabled){const s=Math.max(from,i.startDate||from),m=Math.max(0,(n.getFullYear()-new Date(s).getFullYear())*12+n.getMonth()-new Date(s).getMonth()+(n.getDate()>=(+i.sip.day||1)?1:0));out[I[i.id]]+=(+i.sip.amount||0)*m}}
  for(const e of d.expenses||[])if(e.source==="investment"&&!e.archived&&e.date>=from)out[e.zfundId?"eq":I[e.invId]||"safe"]+=+e.amount||0;
  return{...out,left:12-((n.getMonth()+9)%12),fy:`${y}-${String(y+1).slice(2)}`};
}
// Bank money by bank: accounts and deposits whose names start with the same word are taken as one bank.
function mgBanks(d){
  const m={},add=(nm,x,e)=>{const w=String(nm||"").trim().split(/[\s\-_(]+/)[0]||"Bank",k=w.toUpperCase();if(!(x>0))return;(m[k]=m[k]||{n:w,x:0,e}).x+=x};
  for(const a of d.accounts||[])if(!a.archived&&["savings","checking"].includes(a.type))add(a.name,sumTry(()=>ab(a,d.expenses||[],d.openingBalances),0));
  for(const i of d.investments||[])if(i.type==="fd")add(i.name,invCurrent(i)||0);
  return Object.values(m).sort((a,b)=>b.x-a.x);
}
// What you put on cards (or spend at all) in 90 days, by the kind of card that pays back for it.
const MG_CARD=[["shop",/shop|apparel|online|electron|gift/,"Online shopping","A shopping cashback card, 5% on big shopping apps"],["food",/food|dining|grocer|milk|egg/,"Food and groceries","A card with cashback on food delivery and supermarkets"],
  ["fuel",/transport|bike|fuel|car|petrol/,"Fuel and travel in town","A fuel card: points plus no fuel surcharge"],["trip",/travel|trip|hotel|flight/,"Trips","A travel card: air miles, lounges, a low foreign fee"],
  ["bill",/bill|recurring|util|phone|entertain|subscr/,"Bills and subscriptions","A card with cashback on bills and recharges"],["oth",/./,"Everything else","A flat cashback card, 1% to 2% on everything"]];
function mgCardFit(d){
  const s=Date.now()-90*864e5,m={};for(const e of d.expenses||[]){if(e.type!=="expense"||e.archived||e.date<s||/^(rent|emi|loan|insurance)/.test(e.category||"")||["loan_emi","card_bill"].includes(e.source))continue;
    const K=MG_CARD.find(x=>x[1].test(e.category||"other"));m[K[0]]=(m[K[0]]||0)+netAmt(e)/3}
  return MG_CARD.filter(k=>m[k[0]]>0).map(k=>({k:k[0],l:k[2],card:k[3],x:m[k[0]]})).sort((a,b)=>b.x-a.x);
}
// Which step-by-step claim list to show.
const MG_CLAIM={
  plan:["Planned treatment, cashless",["Check that the hospital is on your insurer's list today","Tell the insurer 2 to 3 days before","Fill the pre-approval form at the hospital's insurance desk","Keep the approval message. It may be for a part of the bill",
    "On the last day, ask for an itemised bill and read every line","Pay only what the policy does not cover, and keep that receipt","Claim the tests and medicines from before and after the stay separately"]],
  emer:["Emergency",["Go to the nearest good hospital first","Call the insurer within 24 hours","Show the health card at the insurance desk and ask for cashless","Not on the list? Pay, and keep every bill and report",
    "Write down the claim number","Before leaving, take the discharge summary and all reports"]],
  pay:["You paid, claim it back",["Tell the insurer as soon as you can","Claim form, filled and signed","Discharge summary","Itemised hospital bill and payment receipts","Doctor's prescriptions, test reports, medicine bills","Identity proof, policy number and a cancelled cheque",
    "Police report, if it was an accident","Keep copies of everything and send it within 15 to 30 days of leaving"]],
  no:["The claim was refused",["Ask for the reason in writing, with the policy line it is based on","Answer it with the missing paper or a doctor's letter","Write to the insurer's grievance officer",
    "No good answer in 15 days? Complain on IRDAI's Bima Bharosa site","Then go to the Insurance Ombudsman. It is free and needs no lawyer"]],
  life:["A death claim",["Tell the insurer, online or at a branch","Claim form from the nominee","Death certificate from the municipality","The policy paper or number","Nominee's identity proof and bank details",
    "Medical papers, and a police report if it was an accident","Write down the claim number and the date you gave the last paper"]]};
const MG_IFTAX=[["hraY","Rent, and HRA in my pay","HRA","Part or all of your HRA",{tool:"hra"}],["rent","Rent, but no HRA","80GG","Up to ₹5,000 a month",{tool:"rentno"}],["home","Home loan","24(b) and 80C","₹2,00,000 of interest. Principal and stamp duty count in 80C",{tool:"tax"}],
  ["kids","Children in school","80C and allowances","Tuition fees for 2 children in 80C. School allowance up to ₹3,000 and hostel allowance up to ₹9,000 a month for each child, if your pay has them"],["edu","Education loan","80E","All the interest, for 8 years"],
  ["par","I pay my parents' health cover","80D","₹25,000, or ₹50,000 if they are 60 or older. If they are old and have no policy, their medical bills count"],["self","Health cover for my family","80D","₹25,000, with ₹5,000 of check-ups inside it"],
  ["dis","A disabled family member","80DD","₹75,000, or ₹1,25,000 if severe"],["ill","Treatment of a serious illness","80DDB","₹40,000, or ₹1,00,000 for a person of 60 or older"],["nps","My own NPS","80CCD(1B)","₹50,000 on top of 80C"],
  ["give","Donations","80G","50% or 100% of it. Not cash above ₹2,000"],["lta","Travel allowance in my pay","LTA","Tickets in India, 2 trips in 4 years"],["sold","I sold a house, land or shares","54, 54F, 54EC","Buy a home or the right bonds in time",{tool:"sale"}],
  ["ev","Loan for an electric car","80EEB","₹1,50,000 of interest, only for loans approved before April 2023"],["int","Savings account interest","80TTA","₹10,000. At 60 or older ₹50,000, deposits too"]];

Object.assign(MG_T,{
  // ---------- everyday ----------
  target:{tab:"check",e:"🏹",l:"This year's target",q:"Are you on track to invest enough?",
    why:"Give each kind of investment a yearly amount, then look at it every three months. One big goal for the year is easier to keep than a vague plan.",
    in:[["eq","Shares and equity funds","₹",B=>Math.round(B.inc*12*.1/1000)*1000],["eqD","Done so far","₹",(B,d)=>mgPutIn(d).eq],["safe","Deposits and safe money","₹",B=>Math.round(B.inc*12*.06/1000)*1000],["safeD","Done so far","₹",(B,d)=>mgPutIn(d).safe],
      ["ret","Retirement: NPS, PPF","₹",B=>Math.round(B.inc*12*.03/1000)*1000],["retD","Done so far","₹",(B,d)=>mgPutIn(d).ret],["gold","Gold","₹",B=>Math.round(B.inc*12*.01/1000)*1000],["goldD","Done so far","₹",(B,d)=>mgPutIn(d).gold]],
    calc:(v,M,d)=>{const P=mgPutIn(d),L=[["Equity","eq","sk"],["Safe","safe","mt"],["Retirement","ret","lv"],["Gold","gold","gd"]].map(([l,k,col])=>({l,t:v[k],x:v[k+"D"],col})),T=L.reduce((s,x)=>s+x.t,0),D=L.reduce((s,x)=>s+Math.min(x.x,x.t),0),
      pc=T?D/T*100:0,due=(12-P.left)/12*100,left=Math.max(0,T-D);
      return{lab:`Done for ${P.fy}`,val:mgPc(pc),pct:pc,st:pc>=due-5?"good":pc>=due-25?"warn":"bad",say:!T?"Type a target to begin.":left<=0?"The whole year is done.":`${M(left)} left, ${M(left/Math.max(1,P.left))} a month until March.`,
        table:{head:["Kind","Done","Left"],rows:L.filter(x=>x.t>0).map(x=>[x.l,[M(x.x),x.x>=x.t||undefined],[M(Math.max(0,x.t-x.x))]])},rows:[["The year so far",mgPc(due),"April to March"]],acts:[["Log a contribution",{view:"investments"}]]}}},
  // ---------- protect ----------
  claim:{tab:"protect",quiz:false,e:"📋",l:"How to claim",q:"What to do, step by step",
    why:"A claim goes wrong mostly because of a late call or a missing paper. Pick what happened and tick each step.",
    in:[["kind","What happened","sel","plan",[["plan","Planned treatment"],["emer","Emergency"],["pay","I paid the bill"],["no","Claim refused"],["life","A death claim"]]]],
    calc:(v,M,d)=>{const P=mgPol(d,v.kind==="life"?"life":"health"),
      T={plan:[["Cashless approval","1 hour","After the hospital sends the papers"],["Approval to leave","3 hours"]],emer:[["Tell the insurer","Within 24 hours"],["Cashless approval","1 hour"]],
      pay:[["Send the papers","15 to 30 days","Your policy has the exact number"]],
      no:[["The insurer must answer","15 days"],["Go to the Ombudsman","Within 1 year of the refusal"]],life:[["Claim paid","15 days","After the last paper"],["If they look into it","45 days"]]}[v.kind];
      return{lab:MG_CLAIM[v.kind][0],val:`${MG_CLAIM[v.kind][1].length} steps`,st:"good",say:P.length?`You have ${P.map(p=>p.name).join(", ")} in the app.`:"Add your policy to the app, so the family can find it.",rows:T,acts:[["Your policies",{tab:"protect"}]]}},
    todo:v=>[MG_CLAIM[v.kind][0],MG_CLAIM[v.kind][1],v.kind]},
  floater:{tab:"protect",e:"👨‍👩‍👧",l:"One policy or many",q:"Share one cover, or one each?",
    why:"A family floater is one cover that everyone shares. It is cheaper while all are young. Old parents need their own policy, or they push up the price for all.",
    in:[["n","People to cover","n",4,"people"],["old","Is anyone over 55?","sel","n",[["n","No"],["y","Yes"]]],["fc","Floater cover","₹",1500000],["fp","Floater premium a year","₹",26000],
      ["sc","Cover for each person","₹",500000],["sp","All separate premiums","₹",34000],["bill","One big bill in a year","₹",1000000],["b2","And a second person's bill","₹",300000]],
    calc:(v,M)=>{const fy=Math.max(0,v.bill+v.b2-v.fc),sy=Math.max(0,v.bill-v.sc)+Math.max(0,v.b2-v.sc),old=v.old==="y",pick=old?"Split it in two":fy<=sy&&v.fp<=v.sp||fy<sy?"One floater":"One each";
      return{lab:"Better for you",val:pick,st:old?"warn":"good",
        say:old?"A floater for you, your partner and children. Separate policies for those over 55.":pick==="One floater"?`It costs ${M(Math.max(0,
        v.sp-v.fp))} less a year and one big bill can use all of it.`:"Separate covers leave you less to pay here.",
        table:{head:["","Floater","One each"],rows:[["Premium a year",[M(v.fp),v.fp<=v.sp],[M(v.sp),v.sp<=v.fp]],["Most for one person",[M(v.fc),v.fc>=v.sc],[M(v.sc),v.sc>=v.fc]],["You pay yourself",[M(fy),fy<=sy],[M(sy),sy<=fy]]]},
        rows:[["Children","Until about 25","Then they need their own policy"],["If one floater is used up","Nothing left for the others that year","Look for a policy that refills the cover"]]}}},
  polcmp:{tab:"protect",e:"🔬",l:"Compare two policies",q:"Which health policy is better?",pn:"Policy",
    why:"The cheapest policy often has the most limits. Look at the rules first and the premium last.",
    in:[["cov","Cover, in lakh","pair"],["co","Part of each bill you pay, %","pair"],["room","Room rent limit a day, ₹ (0 = none)","pair"],["ped","Wait for old illnesses, years","pair"],
      ["spec","Wait for listed treatments, years","pair"],["pre","Days covered before and after","pair"],["hos","Cashless hospitals near you","pair"],["paid","Claims paid in 3 months, %","pair"],
      ["prem","Premium a year, ₹","pair"]],
    calc:v=>{const R=mgPairs(v,[["cov","10 lakh or more",x=>x>=10],["co","You pay no part",x=>x<=0],["room","No room rent limit",x=>x<=0],["ped","Short wait, old illness",(x,y)=>x<=Math.min(3,y)],
      ["spec","Short wait, listed",(x,y)=>x<=y],["pre","More days covered",(x,y)=>x>=y],["hos","More hospitals",(x,y)=>x>=y&&x>0],["paid","90% or more paid",x=>x>=90],["prem","Lower premium",(x,y)=>x<=y]]),{sc}=R;
      return{lab:R.any?"Checks passed":"Type the numbers",val:R.any?R.two?`A ${sc.A}, B ${sc.B}`:`${Math.max(sc.A,sc.B)} of 9`:"A and B",st:"good",
        say:!R.any?"They are in the policy brochure. Empty boxes are skipped.":!R.two?"Add the other policy to compare.":sc.A===sc.B?"Equal. Take the one with more hospitals near you.":`Policy ${sc.A>sc.B?"A":"B"} passes more checks.`,
        table:{head:["Check","Policy A","Policy B"],rows:R.rows},rows:[["Why room rent matters","The whole bill is cut","A ₹10,000 room on a ₹5,000 limit can halve what they pay on everything"],["Longest wait for old illnesses","3 years","The rule for all insurers"]]}},
    todo:["Tell them every past illness. Hiding one is the top reason claims fail","Ask for the list of treatments with their own limits","Check that day surgery and home treatment are covered",
      "Ask if the premium drops when you don't claim","You get 30 days to read it and give it back","Look again every year: new child, new city, new illness"]},
  endow:{tab:"protect",e:"🧾",l:"LIC plan or term plan",q:"Should insurance also be savings?",
    why:"Endowment, money-back and ULIP plans mix cover with savings. You often get a small cover and a small return. A term plan plus your own investing does both jobs better.",
    in:[["prem","Premium a year","₹",50000],["yrs","You pay for","n",20,"years"],["cov","Cover it gives","₹",1000000],["end","You get at the end","₹",1900000],["tp","Term plan premium a year","₹",14000],["tc","Term plan cover","₹",10000000],["ret","Your own investing earns","%",10]],
    calc:(v,M)=>{const r=mgIrr(v.prem,v.yrs,v.end),put=Math.max(0,v.prem-v.tp),f=mgAnn(put,v.ret,v.yrs),A=Array.from({length:Math.min(40,Math.round(v.yrs))+1},(_,k)=>k);
      return{lab:"The plan earns you",val:mgPc(r)+" a year",st:r>=v.ret-1?"good":r>=6?"warn":"bad",say:f>v.end?`Term plan and your own investing could leave ${M(f-v.end)} more, with ${M(v.tc)} of cover.`:"This plan does well. Check that the end amount is promised, not an example.",
        line:{a:A.map(k=>mgAnn(put,v.ret,k)),b:A.map(k=>mgAnn(v.prem,r,k)),la:"Term plus investing",lb:"This plan",x:"years"},
        table:{head:["","This plan","Term and invest"],rows:[["Cover",[M(v.cov),v.cov>=v.tc],[M(v.tc),v.tc>=v.cov]],["At the end",[M(v.end),v.end>=f],[M(f),f>=v.end]]]},
          rows:[["You pay in both",M(v.prem)+" a year"],["Left to invest yourself",M(put)+" a year"]],acts:[["How much life cover",{tool:"life"}]]}},
    todo:["Already have one? Ask for the surrender value in writing","Compare three ways: keep it, stop paying but keep a smaller cover, or close it","Get the term plan first, and only then close the old one"],
      note:"Growth of your own investing is a guess and can be lower in some years. A plan's bonus is also not promised."},
  rider:{tab:"protect",e:"🧷",l:"Extras on a term plan",q:"Which riders are worth it?",
    why:"Life cover pays only on death. An accident or a serious illness can stop your income too. These small extras are for that.",
    in:[["cov","Your life cover","₹",(B,d)=>mgOr(mgPol(d,"life").reduce((s,p)=>s+mgN(p.cover),0),10000000)],["pct","Disability pays a month","%",1],["exp","Spending and EMIs a month","₹",mgSpend],["ci","Serious illness cover","₹",2500000],["off","Months away from work","n",24,"months"]],
    calc:(v,M)=>{const di=v.cov*v.pct/100,need=v.exp*v.off,ok=di>=v.exp&&v.ci>=need;
      return{lab:"If you can't work, it pays",val:M(di)+" a month",st:ok?"good":"warn",
      say:v.exp>0?di>=v.exp?"That covers your month.":`Your month costs ${M(v.exp)}. You would be ${M(v.exp-di)} short.`:"Type what a month costs you.",
      rules:[[di>=v.exp,"Disability income covers the month",`${M(di)} against ${M(v.exp)}`],[v.ci>=need,"Illness cover lasts until you work again",`${M(v.ci)} against ${M(need)}`]],
      rows:[["Waiver of premium","Take it","It is cheap. If you are disabled the policy goes on without payments"],["Accident or disability income","Take it if others live on your pay"],["Serious illness","Compare first","A separate policy often covers more illnesses than a rider"]]}},
    todo:["Read the list of illnesses and how severe each must be","Ask if the rider's price can go up later","Check that the rider lasts as long as the plan"]},
  // ---------- decide ----------
  borrow:{tab:"decide",quiz:true,e:"🚦",l:"Good loan or bad loan",q:"Should you borrow for this at all?",
    why:"A good loan helps you earn more, or costs clearly less than your money earns elsewhere. A loan for a holiday or for trading is a bad one at any rate.",
    in:[["kind","The money is for","sel","use",[["earn","Study or business"],["home","Home to live in"],["use","Something I need"],["want","Holiday, phone, wedding"],["bet","Shares or trading"]]],
      ["amt","Price","₹",300000],["rate","Loan rate","%",11],["yrs","Loan years","n",3,"years"],["ret","Your investments earn","%",10],["inc","Income a month","₹",mgInc],["emis","EMIs you pay now","₹",B=>Math.round(B.emi)],
      ["have","Money you have for it","₹",B=>Math.round(Math.max(0,B.liquid-B.spend*B.efGoal))]],
    calc:(v,M)=>{const n=Math.max(1,v.yrs*12),e=lnEmi(v.amt,n,v.rate),int=e*n-v.amt,pc=v.inc?(v.emis+e)/v.inc*100:100,a=["earn","home","use"].includes(v.kind),b=v.rate<=v.ret||v.kind==="home"&&v.rate<=v.ret+1,k=pc<=30,bad=!a||(!b+!k)===2,A=mgFv(v.amt,v.ret,v.yrs),P=mgSipFv(e,v.ret,n);
      return{lab:"This loan is",val:bad?"A bad one":b&&k?"A good one":"Borderline",st:bad?"bad":b&&k?"good":"warn",
        say:!a?v.kind==="bet"?"Never borrow to trade. The EMI is certain, the profit is not.":`Save ${M(v.amt/Math.max(6,n/2))} a month and buy it in ${Math.round(Math.max(6,
          n/2))} months, with no interest.`:v.have>=v.amt&&v.rate>v.ret?"You have the money. Paying cash costs less than the loan.":k?"It fits your income. Keep it as short as you can.":"The EMI is too big for your pay. Wait, or buy a cheaper one.",
        rules:[[a,"It is a need or it helps you earn",v.kind==="bet"?"Trading is neither":a?"Yes":"It can wait"],[b,"Costs no more than your money earns",`${mgPc(v.rate)} against ${mgPc(v.ret)}`],[k,"All EMIs up to 30% of income",v.inc?mgPc(pc):"Add your income"]],
        table:{head:["After "+v.yrs+" years","Take the loan","Pay cash"],rows:[["Interest you pay",[M(int),false],["₹0",true]],["If you invest the rest",[M(A),A>=P],[M(P),P>=A]]]},
          rows:[["EMI",M(e)+" a month"],["How the last line works","","Loan: your cash stays invested. Cash: you invest the EMI amount every month instead."]],
          acts:[["Check it as a car",{tool:"car"}],["Check it as a home",{tool:"home"}]]}}},
  ratio:{tab:"decide",e:"⚖️",l:"Is your debt safe?",q:"Debt against what you own",
    why:"Divide what you owe by what would be left if you sold everything and paid it off. It shows if debt is a tool or a weight.",
    in:[["own","All you own","₹",B=>Math.round(B.own)],["owe","All you owe","₹",B=>Math.round(B.owe)],["home","Is a home loan in it?","sel",(B,d)=>mgHomeLoan(B,d)?"y":"n",[["n","No"],["y","Yes"]]]],
    calc:(v,M)=>{const nw=v.own-v.owe,x=nw>0?v.owe/nw*100:null,lim=v.home==="y"?70:40,B2=[[20,"Very safe","good"],[40,"Safe","good"],[80,"Getting heavy","warn"],[100,"Heavy","bad"],[1e9,"Too much","bad"]],b=x==null?B2[4]:B2.find(q=>x<=q[0]),cut=Math.max(0,v.owe-lim/100*Math.max(0,nw));
      return{lab:v.owe>0?"Debt against net worth":"Debt",val:v.owe<=0?"None":x==null?"More than you own":mgPc(x),pct:v.owe<=0?0:x==null?100:Math.min(100,x),st:v.owe<=0?"good":x!=null&&x<=lim?"good":b[2],
        say:v.owe<=0?"Nothing owed.":x!=null&&x<=lim?`${b[1]}. ${v.home==="y"?"With a home loan, up to 70% is fine.":"Keep it under 40%."}`:`${b[1]}. Pay ${M(cut)} from your savings or sales to come down to ${lim}%.`,
        bars:[["Yours",Math.max(0,nw),"mt"],["Owed",v.owe,"cr"]],rows:[["Under 20%","Very safe"],["20% to 40%","Safe"],["40% to 80%","Take no new loan"],["80% and above","Clear the costliest first"]],acts:[["Which loan first",{tool:"debt"}],["Update what you own",{view:"netWorth"}]]}}},
  prepay:{tab:"decide",e:"⏩",l:"Finish a home loan early",q:"One extra EMI, 10% a year, or a lower rate?",
    why:"In the first years most of each EMI is interest. A small extra payment early saves far more than a big one late. Asking your bank for a lower rate is often just one letter.",
    in:[["bal","Loan left","₹",(B,d)=>mgOr(Math.round((mgHomeLoan(B,d)||{}).balance||0),3000000)],["rate","Rate now","%",(B,d)=>mgOr((mgHomeLoan(B,d)||{}).apr,8.75)],
      ["emi","EMI","₹",(B,d)=>mgOr(Math.round((mgHomeLoan(B,d)||{}).min||0),27000)],["ten","Extra a year, part of the loan","%",10],["low","Lower rate you could get","%",8.25],["fee","Cost of switching","₹",10000]],
    calc:(v,M)=>{const r=(P,x,extra)=>mgPayoff(P,x,v.emi,extra),z=r(v.bal,v.rate,0),L=[["As it is",z,0],["One extra EMI a year",r(v.bal,v.rate,v.emi),0],[`${mgPc(v.ten)} of the loan a year`,r(v.bal,v.rate,v.bal*v.ten/100),0],[`Rate of ${v.low}%`,r(v.bal+v.fee,v.low,0),v.fee]];
      if(!z)return{lab:"The EMI is too small",val:M(v.bal*v.rate/1200)+" a month",st:"bad",say:"This is only the interest. The EMI must be higher than this.",rows:[]};
      const one=L[1][1],cheap=L[3][1];return{lab:"One extra EMI a year saves",val:M(z.int-one.int),st:"good",say:`The loan ends ${mgYrs(z.n-one.n)} sooner.${cheap&&z.int-cheap.int-v.fee>0?` The lower rate alone saves ${M(z.int-cheap.int-v.fee)}.`:" The lower rate does not pay back its cost."}`,
        table:{head:["","Ends in","Interest"],rows:L.map(([l,x,f],i)=>[l,[x?mgYrs(x.n):"—"],[x?M(x.int+f):"—",i?x&&x.int+f<z.int:undefined]])},
          rows:[["Floating rate loans","No fee to pay early","For loans in your own name"]],acts:[["Your loans",{view:"loanTracker"}],["If rates go up",{tool:"rise"}]]}},
    todo:["Look up your bank's rate for new customers","Ask your bank in writing for that rate","Compare the fee with what you save","No luck? Ask another bank for a transfer","Keep the EMI the same after the rate falls","Keep the emergency fund. Don't empty it to prepay"]},
  rise:{tab:"decide",e:"🎢",l:"If loan rates go up",q:"How much longer, or how much more?",
    why:"On a floating loan the bank mostly keeps the EMI and quietly adds months. Know both numbers before you choose.",
    in:[["bal","Loan left","₹",(B,d)=>mgOr(Math.round((mgHomeLoan(B,d)||{}).balance||0),3000000)],["rate","Rate now","%",(B,d)=>mgOr((mgHomeLoan(B,d)||{}).apr,8.5)],
      ["left","Years left","n",(B,d)=>{const h=mgHomeLoan(B,d),x=h&&mgPayoff(h.balance,h.apr,h.min);return x?Math.round(x.n/12*10)/10:20},"years"],["up","Rate goes up by","%",1]],
    calc:(v,M)=>{const n=Math.max(1,Math.round(v.left*12)),e=lnEmi(v.bal,n,v.rate),x=mgPayoff(v.bal,v.rate+v.up,e),e2=lnEmi(v.bal,n,v.rate+v.up),i0=e*n-v.bal;
      return{lab:"Same EMI, longer by",val:x?mgYrs(Math.max(0,x.n-n)):"It never ends",st:x&&x.n-n<=24?"warn":"bad",say:x?`Or pay ${M(e2-e)} more a month and end on time.`:`The EMI no longer covers the interest. It must go up by at least ${M(v.bal*(v.rate+v.up)/1200-e)}.`,
        table:{head:["","EMI","Extra interest"],rows:[["Keep the EMI",[M(e)],[x?M(x.int-i0):"—",false]],["Keep the end date",[M(e2)],[M(e2*n-v.bal-i0),true]]]},rows:[["EMI now",M(e)]],acts:[["Pay it off faster",{tool:"prepay"}]]}}},
  joint:{tab:"decide",e:"👫",l:"Home loan together",q:"How much more can two people borrow?",
    why:"A joint loan counts both incomes, and both can claim tax if both own the home and pay. Both are also fully responsible for it.",
    in:[["a","Your income a month","₹",mgInc],["b","Partner's income","₹",50000],["emis","EMIs you both pay now","₹",B=>Math.round(B.emi)],["rate","Loan rate","%",8.5],["yrs","Loan years","n",20,"years"],["cap","EMIs up to this part of income","%",35]],
    calc:(v,M)=>{const L=(i,c2)=>Math.max(0,mgLoanFor(Math.max(0,i*c2/100-v.emis),v.yrs*12,v.rate)),one=L(v.a,v.cap),two=L(v.a+v.b,v.cap);
      return{lab:"Together you can borrow",val:M(two),st:two>0?"good":"bad",say:`Alone it is ${M(one)}. Keep it safe: one pay should still cover the EMI for some months.`,bars:[["You alone",one,"sk"],["Together",two,"mt"]],
      sep:true,
      rows:[["EMI for that loan",M(Math.max(0,(v.a+v.b)*v.cap/100-v.emis))],["The bank may offer",M(L(v.a+v.b,50)),"Banks go up to about half your income. Don't take it all"],["Tax, old regime","₹2,00,000 each","Interest. And ₹1,50,000 each for principal in 80C"]]}},
    todo:["Both names on the home papers, or only one can claim tax","Life cover for each person's share","Agree now who pays if one stops working"]},
  reward:{tab:"decide",e:"🎁",l:"Points or cashback",q:"Which card really gives more?",
    why:"Points look big but are often worth 20 to 50 paise each. Turn them into rupees before you compare.",
    in:[["sp","You spend a month","₹",15000],["cb","Cashback card gives","%",1.5],["cf","Its yearly fee","₹",499],["pt","Points for every ₹100","n",4,"points"],["val","One point is worth","₹",.25],["pf","Its yearly fee","₹",999]],
    calc:(v,M)=>{const a=v.sp*12*v.cb/100-v.cf,p=v.pt*v.val,b=v.sp*12*p/100-v.pf;
      return{lab:a>=b?"Cashback wins by":"Points win by",val:M(Math.abs(a-b))+" a year",st:Math.max(a,b)>0?"good":"warn",
      say:`The points card gives ${mgPc(p)} back. ${Math.max(a,b)<=0?"Neither pays for its fee. Take a free card.":"Points also expire, cashback does not."}`,
      bars:[["Cashback card",Math.max(0,a),"mt"],["Points card",Math.max(0,b),"lv"]],sep:true,
        rows:[["Cashback card, after fee",M(a)+" a year"],["Points card, after fee",M(b)+" a year"],["A point must be worth","₹"+(v.pt?Math.max(0,((a+v.pf)/(v.sp*12||1)*100/v.pt)).toFixed(2):"—"),"For both to be equal"]],
        acts:[["Is the fee worth it?",{tool:"card"}]]}}},
  cardfit:{tab:"decide",e:"🧩",l:"The right card for you",q:"Which kind matches your spending?",
    why:"Pick the card for where your money already goes. A card should never change what you buy.",in:[],
    calc:(v,M,d)=>{const L=mgCardFit(d),T=L.reduce((s,x)=>s+x.x,0);if(!L.length)return{lab:"Your spending",val:"Nothing yet",st:"good",say:"Add a few weeks of spending and your top groups show here.",rows:[]};
      return{lab:"Most of it goes to",val:L[0].l,st:"good",say:L[0].card+".",bars:L.slice(0,5).map((x,i)=>[x.l,x.x,["sk","mt","gd","lv","cr"][i]]),rows:L.slice(0,3).map(x=>[x.l,mgPc(x.x/T*100),x.card]),acts:[["Is the fee worth it?",{tool:"card"}],["Your cards",{view:"cards"}]]}},
    todo:["One or two cards are enough","No card because of a low credit score? A card against a fixed deposit gives about 75% to 80% of it as the limit","Turn off foreign use until you travel","Never share the OTP, with anyone"]},
  cardcost:{tab:"decide",e:"🏧",l:"Cash or foreign use",q:"What does the card charge you?",
    why:"Two card uses cost money even if you pay the bill in full: taking cash out, and paying in another currency.",
    in:[["kind","What you do","sel","cash",[["cash","Take cash out"],["fx","Pay in another currency"]]],["amt","Amount","₹",10000],["fee","Fee","%",3],["days","Days until you pay","n",30,"days"],["rate","Interest a month","%",3.5]],show:v=>v.kind==="fx"?["days","rate"]:null,
    calc:(v,M)=>{const cash=v.kind==="cash",f=(cash?Math.max(500,v.amt*v.fee/100):v.amt*v.fee/100)*1.18,i=cash?v.amt*v.rate/100*v.days/30*1.18:0;
      return{lab:"It costs you",val:M(f+i),st:cash?"bad":v.fee<=2?"good":"warn",
      say:`That is ${mgPc(v.amt?(f+i)/v.amt*100:0)} of the money.${cash?" Use your debit card, which is free.":" A card made for travel charges 0% to 2%."}`,
      rows:[["Fee",M(f),cash?"Often at least ₹500, plus 18% GST":"Plus 18% GST"],cash&&["Interest",M(i),"From the first day. There are no free days on cash"],!cash&&["Pay in the local currency","Always","If a shop offers to charge in rupees, say no"]].filter(Boolean)}}},
  fxloan:{tab:"decide",e:"🛫",l:"Study abroad: which loan",q:"A loan in dollars or in rupees?",
    why:"A foreign loan can look cheaper. But if you earn in rupees later, a falling rupee makes every EMI bigger.",
    in:[["amt","Loan you need","₹",3000000],["ri","Indian loan rate","%",10.5],["rf","Foreign loan rate","%",9.5],["fall","Rupee falls a year","%",3],["course","Course length","n",24,"months"],["ten","Pay it back in","n",10,"years"],["own","Your own money sent abroad","₹",1000000]],
    calc:(v,M)=>{const w=(v.course+6)/12,n=Math.max(1,v.ten*12),e=r=>lnEmi(v.amt*(1+r/100*w),n,r),ei=e(v.ri),ef=e(v.rf),g=1+v.fall/100;let tf=0;for(let k=1;k<=n;k++)tf+=ef*Math.pow(g,w+k/12);const ti=ei*n,d2=tf-ti,f0=ef*Math.pow(g,w),f1=ef*Math.pow(g,w+v.ten),tcs=Math.max(0,v.own-1000000)*.02;
      return{lab:d2>0?"The Indian loan costs less by":"The foreign loan costs less by",val:M(Math.abs(d2)),st:"good",say:d2>0?`With the rupee falling, the foreign loan really costs about ${mgPc(((1+v.rf/100)*g-1)*100)} a year.`:"If you will earn in that country, the rupee does not matter to you.",
        table:{head:["In rupees","Indian","Foreign"],rows:[["First EMI",[M(ei),ei<=f0],[M(f0),f0<=ei]],["Last EMI",[M(ei),ei<=f1],[M(f1),f1<=ei]],["Total paid",[M(ti),ti<=tf],[M(tf),tf<=ti]]]},
        rows:[["Tax taken when you send it",M(tcs),"2% of your own money above ₹10 lakh a year. Nothing on money from a bank loan. You get it back with your return"]],acts:[["Is the course worth it?",{tool:"study"}]]}},
    todo:["Look for five kinds of scholarship: the college's, for marks, for need, the government's, and a trust or company's","Ask a government bank first, then a private bank, then a finance company",
      "Ask what they want as security, and who must sign with you","Ask when EMIs start: most wait for the course and 6 to 12 months more","Pay the interest during the course if you can",
      "Claim the interest under 80E for 8 years"]},
  estate:{tab:"decide",e:"🗺️",l:"Flat, plot or REIT",q:"Three ways to own property",
    why:"The home you live in is not an investment, it is a place to live. For investing, compare what each one earns, costs and how fast you can sell it.",
    in:[["amt","Money to invest","₹",5000000],["yrs","Keep it for","n",10,"years"],["fg","Flat price goes up","%",4],["fr","Flat rent after costs","%",2.5],["pg","Plot price goes up","%",7],
      ["pc","Plot costs a year","%",.5],["rg","REIT price goes up","%",4],["rr","REIT pays out","%",6],["fee","Stamp duty and broker","%",8]],
    calc:(v,M)=>{const net=v.amt/(1+v.fee/100),L=[["Flat",mgFv(net,v.fg+v.fr,v.yrs),"sk"],["Plot",mgFv(net,v.pg-v.pc,v.yrs),"gd"],["REIT",mgFv(v.amt,v.rg+v.rr,v.yrs),"mt"]],b=L.reduce((a,x)=>x[1]>a[1]?x:a);
      return{lab:`After ${v.yrs} years, most in`,val:b[0],st:"good",say:`${M(b[1])} with these numbers. Change them: growth is the biggest guess here.`,bars:L,sep:true,
        table:{head:["","Flat","Plot","REIT"],rows:[["Start with",["Lakhs"],["Lakhs"],["₹500"]],["Pays you",["Rent"],["Nothing"],["Every 3 months"]],["Time to sell",["Months"],["Months"],["A day"]]]},
          rows:[["A flat gets old","The land under it does not"],["A plot","Can be taken over by others","Visit it, fence it, keep papers and tax up to date"],
          ["A REIT","Moves up and down like a share","It must pay out at least 90% of its cash"]],acts:[["What does a flat's rent earn?",{tool:"yield"}]]}},
    todo:["Is the title clear? Ask a lawyer, not the seller","Is the project on the state's RERA site?","Who will rent it, and how long do flats nearby stay empty?","Keep all property under half of what you own, your home aside"]},
  goldform:{tab:"decide",e:"🥇",l:"Ways to hold gold",q:"Coins, digital, ETF or jewellery?",
    why:"Gold is there to steady your money when shares fall, not to make you rich. Choose the form that loses least when you buy and sell.",
    in:[["amt","Money to put in","₹",100000],["yrs","Keep it for","n",5,"years"],["up","Gold goes up a year","%",8],["mk","Jewellery making charge","%",15],["cm","Coin making charge","%",4],["sp","Digital gold, buy and sell gap","%",4],["ter","ETF cost a year","%",.6]],
    calc:(v,M)=>{const g=(m,cut)=>mgFv(v.amt/1.03/(1+m/100),v.up,v.yrs)*(1-cut/100),L=[["Gold ETF",mgFv(v.amt,v.up-v.ter,v.yrs),"mt"],["Digital gold",g(0,v.sp),"sk"],["Coin or bar",g(v.cm,2),"gd"],["Jewellery",g(v.mk,3),"cr"]].sort((a,b)=>b[1]-a[1]);
      return{lab:"Leaves you the most",val:L[0][0],st:"good",say:`${M(L[0][1]-L[L.length-1][1])} more than ${L[L.length-1][0].toLowerCase()} after ${v.yrs} years.`,bars:L,sep:true,
        rows:[["Gold ETF","Best for investing","Needs a demat account. A gold fund works without one"],["Digital gold","Small amounts only","3% GST, and no regulator watches the seller"],
          ["Coin or bar","Buy from a bank or jeweller with a hallmark","You need a safe place"],["Jewellery","To wear","The making charge never comes back"]],acts:[["Jewellery against ETF",{tool:"gold"}]]}}},
  // ---------- tax ----------
  find:{tab:"tax",quiz:false,e:"🔦",l:"What applies to me",q:"Tick what is true, see every saving",
    why:"Most people miss savings because they don't know the name of the rule. Tick your life, not the law.",
    in:MG_IFTAX.map(x=>[x[0],x[1],"tick",""]),
    calc:v=>{const L=MG_IFTAX.filter(x=>v[x[0]]==="y");return{lab:L.length?"You can look at":"Tick what fits you",val:L.length?`${L.length} saving${L.length===1?"":"s"}`:"15 to check",st:"good",
      say:"These count in the old regime only. In the new one you still get ₹75,000 off your salary and your employer's NPS.",
      rows:L.map(x=>[x[1],x[2],x[3]]),acts:[...L.filter(x=>x[4]).map(x=>[x[1]==="Home loan"?"Home loan in the sums":x[2]+" sums",x[4]]),["Old or new regime",{tool:"tax"}]].filter((a,i,A)=>A.findIndex(b=>JSON.stringify(b[1])===JSON.stringify(a[1]))===i).slice(0,4)}},
    todo:["Keep rent receipts and the owner's PAN","Ask the bank for the yearly loan interest paper","Pay health premiums by card or bank, not cash","Give proofs to your office by January","Check your tax statement (Form 26AS) before you file"],
    note:"These are the names people know, from the old Act. From April 2026 the new Act uses new numbers: 80C is now section 123 and 80D is section 126. The limits are the same."},
  rentno:{tab:"tax",e:"🔑",l:"Rent without HRA",q:"What can you claim under 80GG?",
    why:"If your pay has no HRA, or you work for yourself, you can still claim rent. The smallest of three amounts counts. Old regime only.",
    in:[["inc","Income a month","₹",mgInc],["rent","Rent a month","₹",12000],["slab","Your top tax rate","sel","20",[["5","5%"],["20","20%"],["30","30%"]]]],
    calc:(v,M)=>{const L=[["A fixed limit",5000],["25% of income",v.inc*.25],["Rent above 10% of income",Math.max(0,v.rent-v.inc*.1)]],x=Math.min(...L.map(q=>q[1]));
      return{lab:"You can claim",val:M(x)+" a month",st:x>0?"good":"warn",say:x>0?`It saves about ${M(x*12*v.slab/100*1.04)} of tax a year.`:"Your rent is under 10% of your income, so nothing counts.",
      rows:L.map(q=>[q[0],M(q[1]),q[1]===x?"The smallest one counts":null,q[1]===x?"mt":null]),acts:[["I do get HRA",{tool:"hra"}]]}},
    todo:["You, your partner or child own no home in the city where you work","You got no HRA at any time in the year","Fill Form 10BA online before the return"]},
  sale:{tab:"tax",e:"🏚️",l:"Sold a house or land",q:"How do you save tax on the profit?",
    why:"Put the profit in another home or in special bonds within the time limit and the tax can go to zero. This one works in both regimes.",
    in:[["kind","You sold","sel","house",[["house","House or flat"],["land","Land or shop"],["sh","Shares or funds"]]],["sell","You got, after fees","₹",8000000],["buy","You paid","₹",4500000],["home","Into a new home","₹",0],["bond","Into 54EC bonds","₹",0]],show:v=>v.kind==="sh"?["bond"]:null,
    calc:(v,M)=>{const g=Math.max(0,v.sell-v.buy),hm=Math.min(v.home,1e8),h=v.kind==="house"?Math.min(g,hm):v.sell>0?Math.min(g,g*hm/v.sell):0,b=v.kind==="sh"?0:Math.min(5e6,v.bond,g-h),left=g-h-b,tx=x=>x*.125*1.04,full=v.kind==="house"?g:v.sell;
      return{lab:"Tax to pay",val:M(tx(left)),st:left<=0?"good":"warn",
        say:g<=0?"No profit, no tax.":left<=0?"Nothing. Keep the papers for both deals.":`Without these steps it is ${M(tx(g))}. A new home of ${M(full)} makes it zero.`,
        rows:[["Profit",M(g)],["Freed by the new home",M(h),v.kind==="house"?"Section 54: the profit is enough":"Section 54F: the whole amount you got must go in","mt"],
        v.kind!=="sh"&&["Freed by bonds",M(b),"Section 54EC: up to ₹50 lakh, locked for 5 years","mt"],["Still taxed",M(left),null,left?"co":"mt"]].filter(Boolean)}},
    todo:["Buy a home up to 1 year before or 2 years after the sale","Or build one within 3 years","Bonds: within 6 months of the sale","Not spent by the return date? Park it in a capital gains account at a bank",
      "Don't sell the new home for 3 years","Talk to a tax adviser before the sale, not after"],
      note:"For things held long enough to be long-term: more than 2 years for a house or land, 1 year for shares. The first ₹1,25,000 of share profit each year is free and is not taken off here."},
  // ---------- grow ----------
  before:{tab:"grow",quiz:true,e:"✋",l:"Before you invest",q:"Is it a plan, or a fear of missing out?",
    why:"Most bad investments start with a friend's story and end with a hurry. Tick only what is true.",
    in:[["what","I can say how it makes money","tick",""],["when","I know when I need this money","tick",""],["ef","My emergency fund is ready","tick",(B)=>B.spend>0&&B.liquid>=B.spend*B.efGoal?"y":""],
      ["lose","I can live with a 30% fall","tick",""],["past","I looked at its bad years, not only the good ones","tick",""],["who","I know who earns a fee if I buy","tick",""],["wait","I waited one week","tick",""],
      ["own","No loan money is used","tick",""]],
    calc:v=>{const K=["what","when","ef","lose","past","who","wait","own"],n=K.filter(k=>v[k]==="y").length,must=["what","ef","own"].filter(k=>v[k]!=="y");
      return{lab:"True for you",val:`${n} of 8`,pct:n/8*100,st:n>=7&&!must.length?"good":n>=5&&!must.length?"warn":"bad",
      say:n>=7&&!must.length?"This is a plan. Start small and add every month.":must.length?{what:"Don't buy what you can't explain in one sentence.",ef:"Fill the emergency fund first.",
      own:"Never invest borrowed money."}[must[0]]:"Wait. Good investments are still there next month.",
      rows:[["Said to be sure, or double soon","Walk away","No honest investment promises this"],["Everyone talks about it","The easy part is over"],["Only today","It is a sale, not an investment"]],acts:[["Where should it go?",{tool:"where"}]]}}},
  wait:{tab:"grow",e:"⏳",l:"The cost of waiting",q:"Start now or a few years later?",
    why:"The first years matter most, because that money has the longest time to grow. A small start today beats a big start later.",
    in:[["sip","Save a month","₹",B=>mgOr(Math.round(B.inc*.1/500)*500,5000)],["yrs","Until the money is needed","n",25,"years"],["late","Start late by","n",5,"years"],["ret","Growth a year","%",11]],
    calc:(v,M)=>{const N=Math.min(50,Math.max(1,Math.round(v.yrs))),S=y=>mgSipFv(v.sip,v.ret,Math.max(0,y)*12),a=S(N),b=S(N-v.late),need=N>v.late?mgSipFor(a,v.ret,(N-v.late)*12):0;
      return{lab:`Waiting ${v.late} years costs`,val:M(a-b),st:"warn",say:need?`You skip ${M(v.sip*v.late*12)}, but lose ${M(a-b)}. To catch up you would need ${M(need)} a month.`:"Waiting that long leaves no time at all.",
      line:{a:Array.from({length:N+1},(_,y)=>S(y)),b:Array.from({length:N+1},(_,y)=>S(y-v.late)),la:"Start now",lb:"Start later",x:"years"},rows:[["Start now",M(a),null,"mt"],["Start later",M(b)]],acts:[["Save it every month",{save:{name:"Start now",amount:v.sip,emoji:"🌱"}}]]}}},
  risk:{tab:"grow",e:"🎚️",l:"How much risk fits you",q:"Six questions, one mix",
    why:"Two things decide it: how much risk your life can take, and how much you can watch without selling. The smaller one wins.",
    in:[["yrs","Years until you need it","n",10,"years"],["pay","Your income is","sel","s",[["s","Steady"],["v","Up and down"]]],
      ["ef","Months of spending saved","n",B=>B.spend>0?Math.round(B.liquid/B.spend*10)/10:0,"months"],["emi","EMIs, part of income","%",B=>B.inc>0?Math.round(B.emi/B.inc*100):0],
      ["fall","It falls 30%. You","sel","b",[["a","Sell all"],["b","Worry a lot"],["c","Wait"],["d","Buy more"]]],["know","You have invested in shares or funds","sel","1",[["0","Never"],["1","1 to 3 years"],["2","Longer"]]]],
    calc:v=>{const base=v.yrs<=3?0:v.yrs<=5?15:v.yrs<=7?30:v.yrs<=10?60:80,can=Math.max(0,Math.min(base,base-(v.pay==="v"?10:0)-(v.ef<3?20:v.ef<6?10:0)-(v.emi>40?15:v.emi>30?10:0))),feel=Math.max(0,{a:15,b:40,c:70,d:85}[v.fall]-(v.know==="0"?15:v.know==="1"?5:0)),eq=Math.min(can,feel),au=eq>0?10:0;
      return{lab:"Your mix",val:eq<=0?"Keep it all safe":eq<=20?"Careful":eq<=45?"Balanced":eq<=65?"Growth":"High growth",st:"good",
        say:can<feel?"Your situation sets the limit, not your courage. More time, or a full emergency fund, would allow more.":feel<can?"Your life could take more risk, but you would sell in a fall. Stay here and go up slowly.":"Your life and your nerves agree.",
        bars:[["Equity",eq,"sk"],["Gold",au,"gd"],["Safe",100-eq-au,"mt"]].filter(x=>x[1]>0),pctBars:true,
          rows:[["Your life can take",mgPc(can)+" equity","Time, income, savings and EMIs"],["You can watch",mgPc(feel)+" equity","How you react to a fall"],["Step 1: a base","Deposits, PPF, emergency fund"],
          ["Step 2: growth","An index fund and a little gold"],["Step 3: only if you study it","Single shares, property","Anything unusual stays under 5% to 10%"]],
          acts:[["See your mix now",{tool:"mix"}],["Which funds",{tool:"kind"}]]}}},
  kind:{tab:"grow",e:"🗂️",l:"Which kind of fund",q:"Match the fund to your years",
    why:"There are over 1,500 funds, but only a few kinds. Your years and your nerves cut the list to two or three.",
    in:[["yrs","Years until you need it","n",5,"years"],["nerv","When it falls, you","sel","m",[["l","Lose sleep"],["m","Can wait"],["h","Don't mind"]]]],
    calc:v=>{const y=v.yrs,r=v.nerv,K=y<1?["Parking money",[["Liquid fund","Money for weeks or months"],["Arbitrage fund","Taxed like equity. Good in a high tax rate"]]]:y<=3?["Short debt funds",[["Money market or short duration","Small ups and downs"],["Arbitrage fund","Taxed like equity"]]]:
      y<=5?r==="h"?["Debt with a little equity",[["Banking and PSU debt fund","Lends to banks and government companies"],["Conservative hybrid","Up to a quarter in shares"],
        ["Multi-asset fund","Shares, debt and gold in one"]]]:["Good quality debt",[["Banking and PSU debt fund","Lends to banks and government companies"],["Corporate bond fund","At least 80% in top-rated bonds"]]]:
      y<=7?r==="l"?["Careful hybrid",[["Conservative hybrid","Up to a quarter in shares"],["Corporate bond fund","At least 80% in top-rated bonds"]]]:["Hybrid funds",
        [["Balanced advantage","Moves between shares and debt by itself"],["Multi-asset fund","Shares, debt and gold in one"],r==="h"&&["Aggressive hybrid","About two thirds in shares"]].filter(Boolean)]:
      r==="l"?["Index and hybrid",[["Nifty 50 index fund","The 50 biggest companies, lowest cost"],["Balanced advantage","Falls less in bad years"]]]:r==="m"?["Index and flexi cap",
        [["Nifty 50 index fund","The base"],["Flexi cap fund","The manager picks any size"]]]:["Equity of all sizes",
        [["Nifty 50 index fund","The base, about half"],["Flexi cap fund","The manager picks any size"],["Mid and small cap","A small part. They can halve in a bad year"]]];
      return{lab:`For ${y} year${y===1?"":"s"}`,val:K[0],st:"good",say:"Two or three funds are enough. Check each one before you buy.",rows:K[1].map(x=>[x[0],"",x[1]]),acts:[["Compare two funds",{tool:"fund"}],["Where should it go?",{tool:"where"}]]}},
    todo:["Skip funds of one single sector or theme","Skip last year's winner. It rarely wins again","Equity tax saver (ELSS) only if you need 80C. It locks for 3 years","Take growth, not payout (IDCW)"]},
  log:{tab:"grow",e:"📒",l:"My fund notebook",q:"Five years of each fund on one page",
    why:"Once a year, copy a few numbers from the fund's factsheet. After two or three years you can see a fund getting weaker long before the news does.",in:[],custom:"MgFundLog",
    calc:(v,M,d)=>{const L=mgFunds(d),S=L.map(f=>mgFundSig(f)),bad=S.filter(x=>x.st!=="good").length;
      return{lab:"Funds you follow",val:L.length?String(L.length):"None yet",st:bad?"warn":"good",
      say:!L.length?"Add a fund, then one line for each year.":bad?`${bad} need${bad===1?"s":""} a closer look.`:"Nothing to worry about.",rows:[],acts:[]}},
    todo:["Fund manager still the same?","Returns above the benchmark?","Turnover still low?","Top 10 holdings still up to 40%?","Cost not going up?"]},
  adv:{tab:"grow",quiz:true,e:"🧑‍💼",l:"Choosing an adviser",q:"Is this person worth the fee?",
    why:"A good adviser earns from you, not from what they sell you. Ask these questions before you share any numbers.",
    in:[["exp","Years of work","n",8,"years"],["fee","Yearly cost","%",1],["amt","Money they will manage","₹",B=>mgOr(Math.round(B.inv),500000)],mgYes("reg","Registered with SEBI?"),
      mgYes("fix","You pay a fee, not a commission?"),mgYes("beat","Shows results against a benchmark?"),mgYes("proc","Explains how they choose?"),mgYes("nfo","Pushes new funds often?")],
    calc:(v,M)=>{const R=[[v.reg==="y","On SEBI's list",v.reg==="y"?"Yes":"Look up the number on SEBI's site"],[v.exp>=8,"8 years or more",v.exp+" years"],[v.fee<=1,"Costs up to 1% a year",mgPc(v.fee)],
      [v.fix==="y","Paid by you only",v.fix==="y"?"Yes":"A commission pulls them to what pays most"],[v.beat==="y","Results against a benchmark",v.beat==="y"?"Yes":"Ask for 5 years"],
      [v.proc==="y","Clear way of choosing",v.proc==="y"?"Yes":"Ask for it in writing"],[v.nfo!=="y","Does not push new funds",v.nfo==="y"?"New funds pay sellers more":"Good"]],n=R.filter(x=>x[0]).length;
      return{lab:"Checks passed",val:`${n} of 7`,st:n>=6&&v.reg==="y"?"good":n>=4&&v.reg==="y"?"warn":"bad",
        say:v.reg!=="y"?"Stop here until you see the registration.":n>=6?"Looks good. Start with a small part.":"Ask about the ones that failed.",rules:R,rows:[["You pay a year",M(v.amt*v.fee/100)]]}}},
  sweep:{tab:"grow",e:"🧹",l:"Auto-sweep savings",q:"What is your idle bank money losing?",
    why:"A sweep-in account moves money above a limit into a deposit by itself, and brings it back when you need it. You keep the freedom and get the better rate.",
    in:[["bal","Money in savings accounts","₹",(B,d)=>Math.round((d.accounts||[]).filter(a=>!a.archived&&["savings","checking"].includes(a.type)).reduce((s,a)=>s+Math.max(0,
      sumTry(()=>ab(a,d.expenses||[],d.openingBalances),0)),0))],["keep","Kept as it is","₹",50000],["sav","Savings account rate","%",2.75],["fd","Deposit rate","%",6.5]],
    calc:(v,M)=>{const x=Math.max(0,v.bal-v.keep),g=x*(v.fd-v.sav)/100;
      return{lab:"You could earn more by",val:M(g)+" a year",st:g>1000?"warn":"good",say:x>0?`${M(x)} is above the limit and can move to the deposit rate.`:"You are under the limit. Nothing to move.",
      rows:[["Now",M(v.bal*v.sav/100)+" a year"],["With sweep",M(x*v.fd/100+(v.bal-x)*v.sav/100)+" a year"],["When you take money out","The newest deposit breaks first","You lose a little interest on that part only"]],
      acts:[["Is it enough for an emergency?",{tool:"efund"}]]}},
    todo:["Ask your bank for a sweep-in or flexi deposit","Ask from what amount it starts","Ask for how long each deposit is made"]},
  banks:{tab:"grow",e:"🏛️",l:"Is my bank money insured",q:"Up to ₹5 lakh in each bank",
    why:"If a bank fails, you get back at most ₹5 lakh from that bank, interest included. Savings and deposits are added together.",in:[],
    calc:(v,M,d)=>{const L=mgBanks(d),over=L.filter(x=>x.x>5e5),x=over.reduce((s,b)=>s+b.x-5e5,0);
      return{lab:"Not insured",val:L.length?M(x):"No bank money yet",st:x>0?"warn":"good",
      say:!L.length?"Add your bank accounts to see this.":x>0?`Move it from ${over.map(b=>b.n).join(", ")} to another bank, or to a government scheme.`:"All your bank money is inside the limit.",
      rows:[...L.map(b=>[b.n,M(b.x),b.x>5e5?`${M(b.x-5e5)} above the limit`:"Inside the limit",b.x>5e5?"co":"mt"]),["Small finance banks","Insured","Higher rates. Stay under ₹5 lakh in each"],
        ["Company deposits","Not insured","Only AAA companies, and a small part"],["Cooperative banks","Most are insured","Check the bank on DICGC's list"]]}},
    note:"Accounts and deposits whose names begin with the same word are counted as one bank. The ₹5 lakh limit was checked on "+MG_ASOF+"."},
  trade:{tab:"grow",e:"🎰",l:"Trading or investing",q:"Is trading paying you for your time?",
    why:"Trading tries to guess the next days. Investing owns a business for years. SEBI found that about 9 in 10 people who trade futures and options lose money.",
    in:[["cap","Money you use","₹",(B,d)=>{const z=zjOf(d);return z.fills.length?Math.max(0,Math.round(zjSummary(z).capital)):0}],
      ["net","Profit after all charges","₹",(B,d)=>{const z=zjOf(d);return z.fills.length?Math.round(zjSummary(z).netRealized):0}],["mon","Over how many months","n",12,"months"],["hrs","Hours a month","n",20,"hours"],
      ["idx","An index fund gives a year","%",11]],
    calc:(v,M)=>{const y=v.cap>0&&v.mon>0?v.net/v.cap*12/v.mon*100:0,i=v.cap*(Math.pow(1+v.idx/100,v.mon/12)-1),x=v.net-i,h=v.hrs*v.mon;
      return{lab:"Trading gave you",val:mgPc(y)+" a year",st:!v.cap||x>0?"good":v.net>0?"warn":"bad",
      say:!v.cap?"Type the money you use and what you made.":x>0?h?`${M(x)} more than an index fund, or ${M(x/h)} for each hour. Is it luck? Look again after 3 years.`:"More than an index fund.":`An index fund would have given ${M(-x)} more, with no work.`,
      bars:[["Trading",Math.max(0,v.net),"cr"],["Index fund",i,"mt"]],sep:true,rows:[["Lost money in futures and options","88 of 100","Year to March 2026, SEBI"],["Your time",h+" hours"]],acts:[["Your trades",{view:"zerodha"}]]}},
    todo:["Never trade with borrowed or emergency money","Set the most you can lose in a month, and stop there","Write down why you bought, before you buy","No time to study companies? Use funds"]}
});
// ---------- the yearly fund notebook ----------
// Saved in calculators.guide.funds = [{id,name,rows:[{y,aum,ret,ben,top,turn,cost,mgr}]}]
const mgFunds=d=>{const L=((((d||{}).calculators||{}).guide)||{}).funds;return Array.isArray(L)?L:[]};
function mgFundSig(f){
  const R=[...(f.rows||[])].sort((a,b)=>a.y-b.y),n=R.length,L=R[n-1],P=R[n-2],out=[];if(!L)return{st:"good",out:["Add the first year"]};
  const behind=R.slice(-3).filter(r=>r.ret!=null&&r.ben!=null&&r.ret<r.ben).length,lastB=L.ret!=null&&L.ben!=null&&L.ret<L.ben;
  if(behind>=2&&lastB)out.push(["bad",`Behind its benchmark in ${behind} of the last ${Math.min(3,n)} years`]);else if(lastB)out.push(["good","Behind this year. One weak year is normal"]);
  if(P&&L.mgr&&P.mgr&&L.mgr.trim().toLowerCase()!==P.mgr.trim().toLowerCase())out.push(["warn","New fund manager. Watch it for a year"]);
  if(L.turn>100)out.push(["warn","Turnover above 100%: buys and sells too much"]);if(L.top>50)out.push(["warn","More than half in 10 holdings"]);
  if(P&&L.cost>0&&P.cost>0&&L.cost>P.cost+.1)out.push(["warn","The cost went up"]);if(L.aum>0&&L.aum<1000)out.push(["warn","Small fund, under 1,000 crore"]);
  const st=out.some(x=>x[0]==="bad")?"bad":out.some(x=>x[0]==="warn")?"warn":"good";return{st,out:out.length?out.map(x=>x[1]):["Steady"]};
}
// Tools of a tab under small headings, so a long tab is easy to scan.
const MG_GRP={
  check:[["Use your pay well",["payday","raise","target"]]],
  protect:[["Savings and life",["efund","life","endow","rider"]],["Health",["health","topup","floater","polcmp"]],["When you need it",["claim"]]],
  decide:[["Loans",["borrow","ratio","debt"]],["Home",["home","rentbuy","joint","prepay","rise"]],["Car",["car","ev","cab"]],["Cards",["cardfit","card","reward","cardcost","mindue"]],["Studies",["study","fxloan"]],["Gold and property",["gold","goldform","yield","estate"]]],
  tax:[["Pay only what you owe",["find","tax","save","hra","rentno"]],["When you sell",["gain","sale"]]],
  grow:[["Start here",["before","risk","where","wait","mix"]],["Mutual funds",["kind","fund","log","ter","keep","dur","adv"]],["Deposits and safe money",["fd","ladder","sweep","banks","scheme"]],["Shares",["trade"]]]};
