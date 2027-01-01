// === MONEY PLAYBOOK: the calculators and the check-up ===
// Each tool is data: in = its boxes [key,label,type,default,extra], calc = what it answers.
//   type "₹" money, "%" percent, "n" number (extra = unit), "sel" choice (extra = [[value,label]]), "pair" two numbers side by side
//   default: a value or (base,data)=>value; a value from your entries is shown with "from your app".
//   show:(v)=>keys hides boxes that don't apply. calc(v,M,d,B) returns
//   {lab,val,st,say, rows:[[label,value,more,colour]], rules:[[ok,text,detail]], bars:[[label,amount,colour]],
//    line:{a,b,la,lb,x}, table:{head,rows}, acts:[[label,action]]}   st: good | warn | bad
const MG_TABS=[["check","Check","pulse"],["learn","Learn","book"],["protect","Cover","shield"],["goals","Goals","target"],["decide","Decide","sliders"],["tax","Tax","receipt"],["grow","Grow","trend"]];
const mgEx=n=>({ex:n}),mgOr=(x,n)=>x>0?x:mgEx(n);
const mgInc=B=>Math.round(B.inc),mgSpend=B=>Math.round(B.spend);
const MG_T={
  // ---------- everyday money ----------
  payday:{tab:"check",e:"💰",l:"Pay-day plan",q:"Where should this month's money go?",
    why:"Decide on the day money arrives, not with what is left at the end. Put savings first, then bills, then wants.",
    in:[["inc","Money you get a month","₹",mgInc],["fix","Fixed bills and EMIs","₹",B=>Math.round(B.fixed)],["need","Food, travel, other needs","₹",B=>Math.round(B.vari)],["inv","Invest first","%",20],["goal","For goals","%",10]],
    calc:(v,M)=>{const a=v.inc*v.inv/100,g=v.inc*v.goal/100,w=v.inc-a-g-v.fix-v.need,ok=w>=0;
      return{lab:ok?"Left for wants":"Short by",val:M(Math.abs(w)),st:ok?(w>v.inc*.3?"warn":"good"):"bad",
        say:!v.inc?"Type what you earn.":ok?w>v.inc*.3?"More than 30% is left for wants. Move some of it to goals.":"Everything fits. Move the first two on pay day itself.":"The plan is bigger than your pay. Lower the savings part or cut a bill.",
        bars:[["Invest",a,"mt"],["Goals",g,"lv"],["Fixed",v.fix,"sk"],["Needs",v.need,"cr"],["Wants",Math.max(0,w),"gd"]],
        rows:[["Fixed bills","Pay by bank autopay"],["Daily needs","Pay by UPI, so you see each one"],["Wants","Keep to one card with a limit"]],
        acts:[["Split every salary by itself",{view:"recurring"}]]}}},
  raise:{tab:"check",e:"📈",l:"Got a raise?",q:"How much of it should you keep?",
    why:"When pay goes up, spending quietly goes up with it. Enjoy a small part of the raise and save the rest.",
    in:[["was","Pay before","₹",(B,d)=>{const s=mgSlip(d);return s&&s.was?s.was:mgInc(B)}],["now","Pay now","₹",(B,d)=>{const s=mgSlip(d);return s&&s.was?s.net:Math.round(B.inc*1.1)}],
      ["life","Part you enjoy","%",25],["ret","Growth a year","%",10],["yrs","For how long","n",10,"years"]],
    calc:(v,M)=>{const up=Math.max(0,v.now-v.was),k=up*(1-v.life/100),f=mgSipFv(k,v.ret,v.yrs*12);
      return{lab:"Save from the raise",val:M(k)+" a month",st:v.life<=30?"good":v.life<=60?"warn":"bad",say:up?`Enjoy ${M(up-k)} more a month. The rest could be ${M(f)} in ${v.yrs} years.`:"Pay now should be more than pay before.",
        rows:[["Raise",M(up)+" a month"],["If you spend all of it","₹0 more in "+v.yrs+" years",null,"co"],["If you save this part",M(f),null,"mt"]],acts:[["Save it every month",{save:{name:"From my raise",amount:k,emoji:"📈"}}]]}}},
  // ---------- protect ----------
  efund:{tab:"protect",e:"🛟",l:"Emergency fund",q:"How many months could you live without pay?",
    why:"Keep 6 months of spending where you can reach it in a day. If your income goes up and down, keep up to 12.",
    in:[["exp","Spending a month","₹",mgSpend],["mon","Months to cover","n",B=>mgOr(B.efGoal,6),"months"],["have","Ready money now","₹",B=>Math.round(B.liquid)],["in","Fill it in","n",12,"months"]],
    calc:(v,M)=>{const need=v.exp*v.mon,m=v.exp?v.have/v.exp:0,gap=Math.max(0,need-v.have),per=v.in>0?gap/v.in:gap;
      return{lab:"You are covered for",val:v.exp?`${Math.floor(m*10)/10} months`:"—",st:gap<=0?"good":m>=v.mon/2?"warn":"bad",pct:need?v.have/need*100:0,
        say:gap<=0?"Your emergency fund is full. Extra money can go to goals.":`Save ${M(per)} a month and it is full in ${v.in} months.`,
        rows:[["Full fund",M(need),`${v.mon} months of spending`],["You have",M(v.have),"Bank, cash and savings pots"],["Still to save",M(gap),null,gap?"co":"mt"]],
        acts:gap>0?[["Save this every month",{save:{name:"Emergency fund",amount:per,target:need,emoji:"🛟"}}]]:[]}},
    todo:["One month in a savings account","The rest in a sweep-in deposit or liquid fund","Not in shares or a long lock-in","Your family knows where it is"]},
  life:{tab:"protect",e:"☂️",l:"Life cover",q:"Would your family manage without your pay?",
    why:"Cover should pay for about 20 years of family spending, the loans you leave and big goals. A plain term plan does this for the least money.",
    in:[["exp","Family spending a month","₹",mgSpend],["mult","Years to cover","n",20,"years"],["goals","Big goals to pay for","₹",(B,d)=>Math.round(mgOf(d).goals.reduce((s,g)=>s+mgN(g.cost)*Math.max(1,mgN(g.span)||1),0))],["debt","Loans left","₹",B=>Math.round(B.owe)],
      ["assets","Savings they could use","₹",B=>Math.round(Math.max(0,B.liquid)+B.inv)],["cover","Life cover you have","₹",(B,d)=>mgPol(d,"life").reduce((s,p)=>s+mgN(p.cover),0)]],
    calc:(v,M)=>{const r=mgLife(v);return{lab:r.gap?"Extra cover to buy":"You are covered",val:M(r.gap||r.have),st:r.gap<=0?"good":r.have>=r.need/2?"warn":"bad",pct:r.need?r.have/r.need*100:0,
      say:r.gap?"Look at a term plan for about this much. The cover should last until you retire.":"Check it again after a child, a home loan or a big raise.",
      rows:[["Family spending",M(v.exp*12*v.mult),`${v.mult} years`],["Goals and loans",M(v.goals+v.debt)],["Needed",M(r.need)],["Savings and cover you have",M(r.have)]],acts:[["Add a policy you have",{policy:"life"}]]}},
    todo:["Term plan only, not mixed with investing","Tell the insurer about smoking and illness","Nominee name is right","Family has the policy number","Claim: tell the insurer within about 30 days, with the death certificate and policy"]},
  health:{tab:"protect",e:"🏥",l:"Health cover",q:"Is one hospital stay already paid for?",
    why:"An employer's cover ends with the job. Treatment costs in India have been rising by about 14% a year, so a cover that is fine now can be small later.",
    in:[["bill","A big hospital bill today","₹",1000000],["infl","Rises a year","%",14],["yrs","Check after","n",10,"years"],["own","Your own cover","₹",(B,d)=>mgPol(d,"health").filter(p=>p.own!=="emp").reduce((s,p)=>s+mgN(p.cover),0)],
      ["emp","Employer's cover","₹",(B,d)=>mgPol(d,"health").filter(p=>p.own==="emp").reduce((s,p)=>s+mgN(p.cover),0)],["room","Room your policy allows a day","₹",5000],["took","Room you take a day","₹",7000]],
    calc:(v,M)=>{const f=mgFv(v.bill,v.infl,v.yrs),h=v.own+v.emp,cut=v.took>v.room&&v.took>0&&v.room>0?v.room/v.took:1;
      return{lab:"You would pay yourself",val:M(Math.max(0,v.bill-h)),st:v.own>=v.bill?"good":h>=v.bill?"warn":"bad",
        say:v.own>=v.bill?"Your own cover is enough for this bill.":h>=v.bill?"You are fine only while you have this job. Add your own cover.":"Raise the cover. A super top-up is the cheapest way.",
        rows:[["This bill after "+v.yrs+" years",M(f)],["Cover today",M(h)],
          ["If you take the bigger room",`Only ${Math.round(cut*100)}% is paid`,cut<1?`On a ${M(v.bill)} bill you pay ${M(v.bill*(1-cut))}`:"Within the limit",cut<1?"co":"mt"]],
          acts:[["Add a policy you have",{policy:"health"}],["Try a top-up",{tool:"topup"}]]}},
    todo:["No co-pay, or a very small one","No room rent limit","Waiting time for old illnesses is short","Covers 30 days before and 60 or more after the stay","Covers day-care treatment",
      "Good hospitals near you are on the cashless list","Emergency: tell the insurer within 24 hours","Keep every bill, and claim within 7 days of going home"]},
  topup:{tab:"protect",e:"➕",l:"Top-up or super top-up",q:"What if there are three bills in one year?",
    why:"A top-up looks at each bill alone. A super top-up adds up the year's bills, so it helps when many smaller bills come.",
    in:[["base","Main cover","₹",1000000],["top","Top-up cover","₹",2000000],["ded","Top-up starts after","₹",1000000],["c1","Bill 1","₹",600000],["c2","Bill 2","₹",500000],["c3","Bill 3","₹",1100000]],
    calc:(v,M)=>{const r=mgClaims(v),d=r.topup.you-r.sup.you;return{lab:"Super top-up saves you",val:M(d),st:r.sup.you>0?"warn":"good",say:d>0?"Choose a super top-up. Start it where your main cover ends.":"For these bills both pay the same.",
      table:{head:["","Top-up","Super"],rows:[["It pays",[M(r.topup.top)],[M(r.sup.top)]],["You pay",[M(r.topup.you),r.topup.you<=0],[M(r.sup.you),r.sup.you<=0]]]},rows:[["All three bills",M(r.bills)],["Main cover pays",M(Math.min(v.base,r.bills))]]}}},
  // ---------- decide ----------
  home:{tab:"decide",e:"🏠",l:"Buy a home",q:"How much home can you afford?",
    why:"The 3-30-30-20 rule: price up to 3 times yearly income, 30% paid by you, EMIs up to 30% of income, and a loan of 20 years or less.",
    in:[["price","Home price","₹",B=>mgOr(Math.floor(B.inc*36/1e5)*1e5,5000000)],["inc","Income a month","₹",mgInc],["down","You pay first","%",30],["rate","Loan rate","%",8.5],["ten","Loan for","n",20,"years"],
      ["emis","EMIs you pay now","₹",B=>Math.round(B.emi)],["have","Saved for it","₹",B=>Math.round(B.liquid+B.inv)]],
    calc:(v,M)=>{const L=v.price*(1-v.down/100),n=v.ten*12,emi=lnEmi(L,n,v.rate),tot=emi*n-L,room=Math.max(0,v.inc*.3-v.emis),byE=v.down<100?mgLoanFor(room,n,v.rate)/(1-v.down/100):v.price,max=Math.min(v.inc*36,byE);
      const bank=mgLoanFor(Math.max(0,v.inc*.5-v.emis),n,v.rate),x=mgPayoff(L,v.rate,emi,emi),hi=lnEmi(L,n,v.rate+1.5),dn=v.price*v.down/100,share=v.inc?(emi+v.emis)/v.inc*100:0;
      const R=[[v.price<=v.inc*36,"Price up to 3 years of income",`${M(v.price)} against ${M(v.inc*36)}`],[v.down>=30,"You pay 30% or more",M(dn)+(v.have<dn?`, you have ${M(v.have)}`:"")],
        [share<=30,"All EMIs up to 30% of income",mgPc(share)],[v.ten<=20,"Loan of 20 years or less",v.ten+" years"]],ok=R.filter(r=>r[0]).length;
      return{lab:"A safe price for you",val:M(Math.floor(max/1e5)*1e5),st:ok===4?"good":ok>=3?"warn":"bad",say:ok===4?"This home passes all four rules.":`This home passes ${ok} of 4 rules.`,rules:R,
        rows:[["EMI",M(emi)],["Interest over the loan",M(tot),`${Math.round(L?tot/L*100:0)}% of the loan`],x&&["One extra EMI a year",`Ends ${mgYrs(n-x.n)} early`,`Saves ${M(Math.max(0,tot-x.int))}`,"mt"],["If the rate goes up 1.5%",M(hi),`${M(hi-emi)} more a month`,"co"],
          ["A bank may offer",M(bank),"Banks stop near 50% of income. Don't take it all"],["Keep for stamp duty and fees",M(v.price*.08),"About 8%"]].filter(Boolean),
        acts:[["Save for the first payment",{goal:{name:"Home, first payment",emoji:"🏠",cost:dn,years:5,have:0}}],["Compare with renting",{tool:"rentbuy"}]]}},
    todo:["Floating-rate home loans have no charge for early payment","Ask for a lower rate when your credit score goes up","Ownership papers checked by a lawyer","Ask for occupancy certificate","Look at 3 banks, not one"]},
  rentbuy:{tab:"decide",e:"🔑",l:"Rent or buy",q:"Which one leaves you richer?",
    why:"If you rent, the first payment and the money you save each month can grow elsewhere. This puts both sides next to each other.",
    in:[["price","Home price","₹",6000000],["rent","Rent for the same home","₹",18000],["down","First payment","%",30],["rate","Loan rate","%",8.5],["ten","Loan for","n",20,"years"],["years","Look ahead","n",15,"years"],
      ["rise","Rent goes up a year","%",5],["grow","Home price goes up a year","%",6],["ret","Your investments grow","%",10],["up","Upkeep and tax a year","%",1],["fees","Stamp duty and fees","%",8]],
    calc:(v,M)=>{const r=mgRentBuy(v),w=r.b>=r.r;return{lab:w?"Buying is ahead by":"Renting is ahead by",val:M(Math.abs(r.b-r.r)),st:"good",
      say:(r.even?`Buying moves ahead after ${r.even} years. `:`Buying does not catch up within ${r.yrs} years. `)+"Renting wins only if you really invest the difference.",
      line:{a:r.buy,b:r.ren,la:"Buy",lb:"Rent",x:"years"},rows:[["EMI",M(r.emi),`Rent now ${M(v.rent)}`],["Rent against price",mgPc(v.price?v.rent*12/v.price*100:0)+" a year","Under 3% usually favours renting"],["First payment and fees",M(r.start)]]}}},
  car:{tab:"decide",e:"🚗",l:"Buy a car",q:"Which price is safe?",
    why:"The 20-4-10 rule: pay 20% yourself, take a loan of 4 years or less, and keep the EMI within 10% of your income.",
    in:[["price","On-road price","₹",B=>mgOr(Math.round(B.inc*6/5e4)*5e4,800000)],["inc","Income a month","₹",mgInc],["down","You pay first","%",20],["rate","Loan rate","%",9.5],["ten","Loan for","n",4,"years"],
      ["run","Fuel, service, insurance a month","₹",8000],["keep","Keep it for","n",7,"years"]],
    calc:(v,M)=>{const L=v.price*(1-v.down/100),n=v.ten*12,emi=lnEmi(L,n,v.rate),sh=v.inc?emi/v.inc*100:0,max=mgLoanFor(v.inc*.1,48,v.rate)/.8,
      R=[[v.down>=20,"You pay 20% or more",mgPc(v.down)],[v.ten<=4,"Loan of 4 years or less",v.ten+" years"],[sh<=10,"EMI up to 10% of income",mgPc(sh)]],ok=R.filter(r=>r[0]).length;
      const left=v.price*(1-mgIdv(v.keep)/100),all=v.price*v.down/100+emi*n+v.run*12*v.keep-left;
      return{lab:"A safe price for you",val:M(Math.floor(max/1e4)*1e4),st:ok===3?"good":sh<=25?"warn":"bad",say:ok===3?"This car passes all three rules.":sh>25?"This EMI is above 25% of income. Look at a cheaper or used car.":"Only go above the rule if you have no other EMIs.",rules:R,
        rows:[["EMI",M(emi)],["Interest you pay",M(Math.max(0,emi*n-L))],["Car's worth after "+v.keep+" years","About "+M(left),`Insurers take off ${mgIdv(v.keep)}%`],
          ["Real cost a month",M(v.keep?all/(v.keep*12):0),"Everything, less what the car is still worth"]],
          acts:[["Save for the first payment",{goal:{name:"Car, first payment",emoji:"🚗",cost:v.price*v.down/100,years:2,have:0}}],["Or use cabs?",{tool:"cab"}]]}},
    todo:["Comprehensive insurance, not only third-party","Zero-depreciation for the first 5 years","Engine cover if your area floods","Ask about processing fee and early closing charge"]},
  ev:{tab:"decide",e:"🔌",l:"Petrol or electric",q:"When does electric start to save?",
    why:"An electric car costs more to buy and less to run. It pays back only if you drive enough.",
    in:[["p","Petrol car price","₹",1100000],["e","Electric car price","₹",1450000],["km","You drive a month","n",1000,"km"],["kpl","Petrol car runs","n",15,"km a litre"],["fuel","Petrol price","₹",105],
      ["kwh","Electric runs","n",7,"km a unit"],["unit","Charging price a unit","₹",9],["sp","Petrol service a year","₹",9000],["se","Electric service a year","₹",4500]],
    calc:(v,M)=>{const pm=v.kpl?v.km/v.kpl*v.fuel:0,em=v.kwh?v.km/v.kwh*v.unit:0,s=pm-em+(v.sp-v.se)/12,x=v.e-v.p,mo=x<=0?0:s>0?x/s:null;
      return{lab:"Electric pays back in",val:mo==null?"Never":mo===0?"Right away":mgYrs(mo),st:mo!=null&&mo<=60?"good":mo!=null&&mo<=96?"warn":"bad",say:mo!=null&&mo<=96?"That is within the usual battery warranty of 8 years.":"For this much driving, petrol costs less.",
        line:{a:Array.from({length:11},(_,y)=>v.p+(pm*12+v.sp)*y),b:Array.from({length:11},(_,y)=>v.e+(em*12+v.se)*y),la:"Petrol",lb:"Electric",x:"years"},rows:[["Petrol a month",M(pm)],["Charging a month",M(em)],["You save a month",M(s),null,s>0?"mt":"co"]]}}},
  cab:{tab:"decide",e:"🚕",l:"Own car or cabs",q:"Do you drive enough to own one?",
    why:"A parked car still costs money. Below a certain distance, cabs and the odd rental cost less.",
    in:[["price","Car price","₹",800000],["keep","Keep it for","n",7,"years"],["fix","Insurance and service a year","₹",35000],["run","Fuel for 1 km","₹",7],["km","You travel a month","n",500,"km"],["fare","Cab for 1 km","₹",18],["ret","Your money could earn","%",7]],
    calc:(v,M)=>{const m=v.keep*12,f=m?(v.price*mgIdv(v.keep)/100)/m+v.fix/12+v.price*v.ret/1200:0,own=f+v.run*v.km,cab=v.fare*v.km,even=v.fare>v.run?f/(v.fare-v.run):null;
      return{lab:own<cab?"Owning saves a month":"Cabs save a month",val:M(Math.abs(own-cab)),st:"good",
        say:even?`Owning makes sense above ${Math.round(even).toLocaleString("en-IN")} km a month.`:"Cabs cost less at any distance.",bars:[["Own car",own,"ac"],["Cabs",cab,"gd"]],sep:true,
        rows:[["Own car a month",M(own),"Falls in value, insurance, fuel, and what the money could earn"],["Cabs a month",M(cab)]]}}},
  study:{tab:"decide",e:"🎓",l:"Higher studies",q:"How soon does the degree pay back?",
    why:"Count the loan interest and the pay you give up, not only the fee. Then see how long the higher pay takes to cover it.",
    in:[["loan","Education loan","₹",2000000],["own","Your own money","₹",200000],["rate","Loan rate","%",10.5],["course","Course","n",18,"months"],["grace","Wait after course","n",6,"months"],
      ["ten","Pay back in","n",5,"years"],["pay","Pay a month now","₹",B=>mgOr(mgInc(B),50000)],["next","Pay a month after","₹",B=>mgOr(Math.round(B.inc*2),100000)]],
    calc:(v,M)=>{const r=mgStudy(v),ok=r.back!=null&&r.back<=60;
      return{lab:"Pays back in",val:r.back==null?"Never":mgYrs(r.back)+" of work",st:ok?"good":r.back!=null&&r.back<=120?"warn":"bad",
      say:r.gain<=0?"The new pay must be higher than today's.":ok?"A good deal if you are sure of the new pay.":"Long wait. Look for a scholarship, a cheaper college or a part-time course.",
      rows:[["EMI after the course",M(r.emi),`${mgPc(v.next?r.emi/v.next*100:0)} of the new pay`],["Interest while studying",M(r.course)],["Interest while waiting",M(r.grace)],["Pay you give up",M(r.lost)],
        ["Everything it costs",M(r.out)],["Extra pay a month",M(Math.max(0,r.gain)),null,"mt"]],acts:[["Interest lowers tax, see 80E",{tool:"tax"}]]}},
    todo:["Ask for the average pay, not the highest","Talk to 3 people who did the course","Loan interest can be taken off income for 8 years (old regime)"]},
  card:{tab:"decide",e:"💳",l:"Is this card worth it?",q:"Does the cashback beat the fee?",
    why:"A card is worth it only if it pays you more than its fee, on things you buy anyway, and you pay the full bill every month.",
    in:[["sp","Spend a month on it","₹",(B,d)=>{const s=Date.now()-90*864e5;return Math.round((d.expenses||[]).filter(e=>e.cardId&&e.type==="expense"&&!e.archived&&e.date>=s).reduce((a,e)=>a+netAmt(e),0)/3)||mgEx(5000)}],
      ["pct","Cashback","%",5],["cap","Most it gives a month","₹",1000],["fee","Yearly fee","₹",499],["waive","Fee is free after spending a year","₹",0],["late","Months you don't pay in full","n",0,"months"]],
    calc:(v,M)=>{const m=Math.min(v.sp*v.pct/100,v.cap>0?v.cap:Infinity),y=m*12,fee=v.waive>0&&v.sp*12>=v.waive?0:v.fee,bad=v.late*v.sp*.035*1.18,n=y-fee-bad,need=v.pct?v.fee/12/(v.pct/100):0;
      return{lab:n>=0?"You gain a year":"You lose a year",val:M(Math.abs(n)),st:n>0?"good":"bad",say:n>0?v.cap>0&&v.sp*v.pct/100>v.cap?`You are over the limit. Spending above ${M(v.cap/(v.pct/100))} earns nothing here.`:"Worth keeping.":"Close it or ask for the fee to be removed.",
        rows:[["Cashback a year",M(y)],["Fee a year",M(fee)],v.late>0&&["Interest from unpaid bills",M(bad),null,"co"],["Spend to cover the fee",M(need)+" a month"]].filter(Boolean),acts:[["Which card for what",{view:"cashback"}],["Cost of paying the minimum",{tool:"mindue"}]]}},
    todo:["Autopay set to the full bill","Never take cash from a credit card (2% to 3.5% fee, interest from day one)","Check the foreign spend fee before you travel (2.5% to 4%)","Use less than 30% of the limit"]},
  mindue:{tab:"decide",e:"🧯",l:"Paying only the minimum",q:"What does a card bill really cost?",
    why:"Card interest is about 35% to 45% a year, the costliest loan most people ever take. Paying the minimum hardly lowers the bill.",
    in:[["bal","Unpaid bill","₹",B=>mgOr(Math.round(B.late.reduce((s,x)=>s+x.cy.outstanding,0)),50000)],["rate","Interest a month","%",3.5],["min","Minimum payment","%",5],["pl","Personal loan rate instead","%",14]],
    calc:(v,M)=>{const r=mgMinDue(v),e=lnEmi(v.bal,12,v.pl);return{lab:"Time to clear it",val:r.stuck?"50 years or more":mgYrs(r.n),st:"bad",
      say:`Pay it in full, even with a cheaper loan. That would cost ${M(e*12-v.bal)} in interest, not ${M(r.int)}.`,
      rows:[["Interest you would pay",M(r.int),"With 18% GST on the interest","co"],["With a 12-month loan",M(e)+" a month",`${M(e*12-v.bal)} interest`,"mt"]],acts:[["See your cards",{view:"cards"}]]}}},
  debt:{tab:"decide",e:"⚔️",l:"Clear your loans",q:"Which loan first?",
    why:"Close one small loan first to feel the win, then put every extra rupee on the highest interest. When one ends, move its EMI to the next.",
    in:[["extra","Extra you can pay a month","₹",B=>Math.round(B.free*.5/500)*500],["ret","Your investments earn","%",11]],
    calc:(v,M,d,B)=>{const L=B.debts;if(!L.length)return{lab:"Loans",val:"None",st:"good",say:"You have no loans in the app.",rows:[],acts:[["Add a loan",{view:"loanTracker"}]]};
      const pay=B.emi+v.extra,a=simulatePayoff(L,pay,"avalanche"),s=simulatePayoff(L,pay,"snowball"),z=simulatePayoff(L,B.emi,"avalanche"),ok=a&&!a.infeasible,bad=L.filter(x=>x.apr>v.ret);
      return{lab:"Free of loans in",val:ok?mgYrs(a.months):"—",st:bad.length?"warn":"good",say:ok?`Highest interest first costs ${M(a.interest)}.${z&&!z.infeasible&&v.extra?` The extra saves ${M(Math.max(0,z.interest-a.interest))}.`:""}`:"Your EMIs don't cover the interest. Pay a little more.",
        table:ok&&s&&!s.infeasible?{head:["","Smallest first","Costliest first"],rows:[["Time",[mgYrs(s.months)],[mgYrs(a.months)]],["Interest",[M(s.interest),s.interest<=a.interest+1],[M(a.interest),a.interest<=s.interest+1]]]}:null,
        rows:[...L].sort((p,q)=>q.apr-p.apr).map(x=>[x.name,mgPc(x.apr),`${M(x.balance)} left. ${x.apr>v.ret?"Costs more than investing earns: pay it early":"Cheaper than investing earns: no hurry"}`,x.apr>v.ret?"co":"mt"]),acts:[["Full payoff plan",{view:"debtPlan"}]]}}},
  gold:{tab:"decide",e:"🪙",l:"Gold: jewellery or ETF",q:"How much is lost the day you buy?",
    why:"Making charges and GST never come back when you sell jewellery. To invest in gold, a gold ETF holds the same gold without them.",
    in:[["amt","Money to spend","₹",100000],["mk","Making charge","%",15],["gst","GST","%",3],["cut","Taken off when you sell","%",3],["up","Gold goes up a year","%",8],["yrs","Keep it for","n",5,"years"],["ter","Gold ETF cost a year","%",.6]],
    calc:(v,M)=>{const g=v.amt/(1+v.gst/100)/(1+v.mk/100),j=mgFv(g,v.up,v.yrs)*(1-v.cut/100),e=mgFv(v.amt,v.up-v.ter,v.yrs),need=(v.amt/(g*(1-v.cut/100))-1)*100;
      return{lab:"ETF leaves you more by",val:M(e-j),st:"good",say:`Gold must go up ${mgPc(need)} before jewellery gets your money back.`,bars:[["Jewellery",j,"gd"],["Gold ETF",e,"mt"]],sep:true,
      rows:[["Real gold in the jewellery",M(g),"On the first day"],["Jewellery after "+v.yrs+" years",M(j)],["ETF after "+v.yrs+" years",M(e)]]}},
    todo:["Buy jewellery to wear, not to invest","Hallmark number on every piece","Keep gold near 5% to 10% of your investments","New Sovereign Gold Bonds are not being sold now. Old ones trade on the exchange, and since April 2026 those buyers pay tax at maturity"]},
  yield:{tab:"decide",e:"🏢",l:"Flat to rent out",q:"Is the rent worth the price?",
    why:"Rent, less upkeep, divided by the price shows what a flat really earns. Homes in Indian cities often earn just 2% to 3%.",
    in:[["price","Flat price","₹",6000000],["rent","Rent a month","₹",18000],["main","Upkeep and tax a month","₹",3000],["empty","Empty months a year","n",1,"months"],["fd","A fixed deposit gives","%",7],["grow","Price goes up a year","%",5]],
    calc:(v,M)=>{const n=v.rent*(12-v.empty)-v.main*12,y=v.price?n/v.price*100:0;
      return{lab:"It earns a year",val:mgPc(y),st:y+v.grow>=v.fd+3?"good":y+v.grow>=v.fd?"warn":"bad",
      say:y+v.grow>=v.fd?"Most of the gain depends on the price going up, and a flat is slow to sell.":"A fixed deposit does better with less work.",
      rows:[["Rent you keep a year",M(n)],["The same money in a deposit",M(v.price*v.fd/100)+" a year"],["Rent and price rise together",mgPc(y+v.grow)+" a year"],["Easier way","REIT units","Own a small part of offices. They pay out at least 90% of their cash"]]}}},
  // ---------- tax ----------
  tax:{tab:"tax",e:"🧾",l:"Old or new tax regime",q:"Which one costs you less?",
    why:`For April 2026 to March 2027. The new regime has lower rates and few deductions. The old one helps only if you have many.`,
    in:[["gross","Salary a year, before tax","₹",(B,d)=>{const s=mgSlip(d);return Math.round(s?s.gross:B.inc*12)}],["other","Interest and other income","₹",0],
      ["age","Your age","sel","u",[["u","Under 60"],["60","60 to 79"],["80","80 and above"]]],["basic","Basic pay and D.A. a year","₹",(B,d)=>{const s=mgSlip(d);return Math.round(s?s.basic:B.inc*6)}],
      ["hra","HRA you get a year","₹",(B,d)=>Math.round((mgSlip(d)||{}).hra||0)],["rent","Rent you pay a month","₹",0],["city","Your city","sel","40",[["50","8 big cities"],["40","Other"]]],
        ["c80","80C: PF, PPF, LIC, ELSS","₹",(B,d)=>Math.round((mgSlip(d)||{}).c80||0)],["nps","Extra NPS of your own","₹",0],["npsE","Employer's NPS","₹",0],
      ["d80","Health insurance, family","₹",(B,d)=>Math.round((mgSlip(d)||{}).health||0)],["d80p","Health insurance, parents","₹",0],["par","Parents 60 or older","sel","n",[["n","No"],["y","Yes"]]],
        ["hl","Home loan interest a year","₹",(B,d)=>Math.round(mgHomeInt(d))],["e80","Education loan interest","₹",0],["tta","Savings account interest","₹",0],["g80","Donations that count","₹",0],
        ["ptax","Professional tax a year","₹",(B,d)=>Math.round((mgSlip(d)||{}).ptax||0)]],
    calc:(v,M,d)=>{const r=mgTax(v),s=mgSlip(d),best=Math.min(r.oldT,r.newT);return{lab:r.save?`${r.best==="new"?"New":"Old"} regime saves you`:"Both are the same",val:M(r.save),st:"good",
      say:r.save?r.best==="new"?`The old one would need ${M(r.need)} more in deductions to win.`:"Tell your employer you choose the old regime, and keep the proofs.":"Pick the new one. It needs no proofs.",
      bars:[["Old",r.oldT,"gd"],["New",r.newT,"ac"]],sep:true,table:{head:["","Old","New"],rows:[["Income taxed",[M(r.incO)],[M(r.incN)]],["Tax a year",[M(r.oldT),r.oldT<=r.newT],[M(r.newT),r.newT<=r.oldT]],["Tax a month",[M(r.oldT/12)],[M(r.newT/12)]]]},
      rows:[...r.D.map(x=>[x[0],M(x[1]),"Old regime"]),s&&s.itax>0&&["Your payslip takes",M(s.itax/12)+" a month",s.itax>best*1.05?`More than needed by about ${M((s.itax-best)/12)}`:"Close to this","ac"]].filter(Boolean),
      acts:[["What can I still claim?",{tool:"save"}]]}},
    note:"HRA of 50% is for Mumbai, Delhi, Kolkata, Chennai, Bengaluru, Hyderabad, Pune and Ahmedabad. Income taxed at special rates, such as share profits, is not included. Ask a tax adviser before you file."},
  save:{tab:"tax",e:"✂️",l:"Deductions left",q:"What can you still claim this year?",
    why:"These lower tax only in the old regime. Save for the goal first and for tax second.",
    in:[["c80","80C used so far","₹",(B,d)=>Math.round((mgSlip(d)||{}).c80||0)],["nps","Extra NPS so far","₹",0],["d80","Health insurance, family","₹",(B,d)=>Math.round((mgSlip(d)||{}).health||0)],
      ["d80p","Health insurance, parents","₹",0],["par","Parents 60 or older","sel","n",[["n","No"],["y","Yes"]]],["slab","Your top tax rate","sel","20",[["5","5%"],["20","20%"],["30","30%"]]]],
    calc:(v,M)=>{const P=v.par==="y"?50000:25000,L=[["80C",150000,v.c80,"PF, PPF, ELSS, LIC, tuition fees, home loan principal"],["80CCD(1B), NPS",50000,v.nps,"On top of 80C"],
      ["80D, family",25000,v.d80,"Includes ₹5,000 for check-ups"],["80D, parents",P,v.d80p,"More if they are 60 or older"]].map(x=>[...x,Math.max(0,x[1]-x[2])]),left=L.reduce((s,x)=>s+x[4],0);
      return{lab:"Tax you could still save",val:M(left*v.slab/100*1.04),st:left?"warn":"good",say:left?"Before 31 March, and only if you use the old regime.":"Every limit here is used.",
        rows:[...L.map(x=>[x[0],x[4]?M(x[4])+" left":"Full",x[3],x[4]?null:"mt"]),["80E","No limit","Education loan interest, for 8 years"],["24(b)","₹2,00,000","Home loan interest"],
        ["80DD and 80DDB","Up to ₹1,25,000","Care of a disabled or seriously ill family member"]],acts:[["Compare the two regimes",{tool:"tax"}]]}}},
  hra:{tab:"tax",e:"🏘️",l:"HRA and rent",q:"How much of your HRA is tax-free?",
    why:"The smallest of three amounts is tax-free: the HRA you get, a part of your basic pay, or rent above 10% of basic pay. Old regime only.",
    in:[["basic","Basic pay and D.A. a month","₹",(B,d)=>{const s=mgSlip(d);return Math.round(s?s.basic/12:B.inc/2)}],["hra","HRA a month","₹",(B,d)=>Math.round(((mgSlip(d)||{}).hra||0)/12)],["rent","Rent a month","₹",0],["city","Your city","sel","40",[["50","8 big cities"],["40","Other"]]]],
    calc:(v,M)=>{const x=mgHra({basic:v.basic*12,hra:v.hra*12,rent:v.rent,city:v.city})/12,b=v.basic*(v.city==="50"?.5:.4),top=Math.min(v.hra,b),best=top+v.basic*.1,noHra=v.hra<=0?Math.min(5000,v.basic*.25,Math.max(0,v.rent-v.basic*.1)):0;
      return{lab:"Tax-free a month",val:M(x||noHra),st:x>=top&&top>0?"good":"warn",
        say:v.hra<=0?"No HRA in your pay? Section 80GG allows up to ₹5,000 a month instead.":!v.rent?"You need to pay rent to claim HRA. Rent paid to parents counts if it is real and in writing.":x>=top?"You claim all you can.":`Rent of ${M(best)} would free the most.`,
        rows:[["HRA you get",M(v.hra)],[(v.city==="50"?"50%":"40%")+" of basic pay",M(b)],["Rent above 10% of basic",M(Math.max(0,v.rent-v.basic*.1))],["Taxed part of HRA",M(Math.max(0,v.hra-x)),null,"co"]]}}},
  gain:{tab:"tax",e:"💹",l:"Tax when you sell",q:"What is left after tax?",
    why:"Waiting a little longer can lower the tax a lot. The time you hold it decides the rate.",
    in:[["kind","What you sell","sel","eq",[["eq","Shares or equity fund"],["getf","Gold ETF"],["gold","Gold or jewellery"],["prop","Land or house"],["debt","Debt fund"]]],["buy","You paid","₹",300000],
      ["sell","You get","₹",500000],["cost","Brokerage and fees","₹",0],["months","Held for","n",14,"months"],["used","Equity profit already booked this year","₹",0],["slab","Your top tax rate","%",20]],
      show:v=>v.kind==="eq"?null:["used"],
    calc:(v,M)=>{const r=mgGain(v);return{lab:"Tax to pay",val:M(r.tax),st:r.long||!r.wait?"good":"warn",
      say:r.g<=0?"A loss. You can set it against other gains for 8 years if you file on time.":r.wait?`Wait ${r.wait} more month${r.wait===1?"":"s"} and the rate becomes 12.5%.`
        :v.kind==="debt"?"Debt funds bought after March 2023 are taxed at your own rate, however long you hold them.":"Long-term rate.",
      rows:[["Profit",M(r.g),null,r.g>=0?"mt":"co"],r.free>0&&["Free this year",M(r.free),"First ₹1,25,000 of long-term equity profit"],["Rate",mgPc(r.rate),"Plus 4% cess"],["You keep",M(v.sell-v.cost-r.tax)]].filter(Boolean)}},
    todo:["Sell a little equity each year to use the free ₹1,25,000","House sold: buy or build another to save tax (section 54)","Land or house sold: up to ₹50 lakh in 54EC bonds within 6 months, locked for 5 years",
      "Land or house bought before 23 July 2024: you may choose 20% with indexation if it is lower"],note:"Section numbers are from the old Act. The Income-tax Act 2025 renumbers them, the limits are the same."},
  // ---------- grow ----------
  where:{tab:"grow",e:"🧭",l:"Where to put it",q:"When do you need the money?",
    why:"Time decides the place, not the best return of last year. Money needed soon must not fall; money for later must beat prices.",
    in:[["amt","Money to invest","₹",100000],["sip","And every month","₹",B=>Math.round(B.free*.3/500)*500],["yrs","Needed after","n",5,"years"],["infl","Prices rise a year","%",6]],
    calc:(v,M)=>{const b=mgBucket(v.yrs),n=v.yrs*12,f=v.amt*Math.pow(1+b[5]/1200,n)+mgSipFv(v.sip,b[5],n);return{lab:b[1],val:b[2],st:"good",say:`At about ${b[5]}% a year this may become ${M(f)}. In today's money that is ${M(f/Math.pow(1+v.infl/100,v.yrs))}.`,
      bars:b[3].map(x=>[x[0],x[1],x[2]]),pctBars:true,rows:b[4].map(x=>[x,""]),acts:[["Make it a goal",{goal:{name:"",emoji:"🎯",cost:v.amt,years:v.yrs,have:0}}]]}}},
  mix:{tab:"grow",e:"🥧",l:"Your mix now",q:"Is too much in one place?",
    why:"First safe money, then an index fund and some gold, then single shares. Keep anything unusual under 10%.",in:[],
    calc:(v,M,d,B)=>{const g={Safe:Math.max(0,B.liquid),Equity:0,Gold:0,Retirement:0,Other:0},K={fd:"Safe",mf:"Equity",stock:"Equity",gold:"Gold",nps:"Retirement"};let big=null,mf=0;
      for(const i of d.investments||[]){const x=invCurrent(i)||0;g[K[i.type]||"Other"]+=x;if(i.type==="mf"&&x>0)mf++;if(!big||x>big.x)big={n:i.name||"One holding",x,t:i.type}}
      const T=Object.values(g).reduce((a,b2)=>a+b2,0),p=x=>T?x/T*100:0,ef=B.spend?B.liquid/B.spend:0,stage=ef<(B.efGoal||6)?1:g.Equity<=0?2:3,
        say=["First fill the emergency fund. Equity can wait or stay small.","Your base is ready. Start an index fund SIP and add a little gold.",
        "You are past the first two steps. Single shares only if you have time to study them."][stage-1];
      return{lab:"You are at step",val:stage+" of 3",st:stage===1?"warn":"good",say:T?say:"Add your accounts and investments to see your mix.",bars:Object.entries(g).filter(x=>x[1]>0).map(([k,x])=>[k,x,{Safe:"mt",Equity:"sk",Gold:"gd",Retirement:"lv",Other:"cr"}[k]]),
        rules:T?[[p(g.Other)<=10,"Unusual investments under 10%",mgPc(p(g.Other))],[p(g.Gold)<=15,"Gold under 15%",mgPc(p(g.Gold))],[mf<=5,"5 funds or fewer",mf+" fund"+(mf===1?"":"s")],
          [!big||big.t==="mf"||big.t==="nps"||p(big.x)<=40,"No single thing above 40%",big?`${big.n}, ${mgPc(p(big.x))}`:"—"]]:[],rows:[],acts:[["Your investments",{view:"investments"}]]}}},
  fd:{tab:"grow",e:"🏦",l:"Fixed or recurring deposit",q:"What is left after tax and prices?",
    why:"Bank interest is taxed at your own rate. Deposits keep money safe, but may grow slower than prices.",
    in:[["mode","Kind","sel","fd",[["fd","Fixed, once"],["rd","Recurring, monthly"],["pay","Pays me monthly"]]],["amt","Amount","₹",200000],["rate","Interest rate","%",7],["yrs","For","n",3,"years"],["slab","Your top tax rate","%",20],["infl","Prices rise a year","%",5]],
    calc:(v,M)=>{const q=v.rate/400,n=Math.round(v.yrs*12),put=v.mode==="rd"?v.amt*n:v.amt;let end=0;if(v.mode==="fd")end=v.amt*Math.pow(1+q,v.yrs*4);else if(v.mode==="rd"){for(let k=1;k<=n;k++)end+=v.amt*Math.pow(1+q,k/3)}else end=v.amt*(1+v.rate/100*v.yrs);
      const int=end-put,tax=int*v.slab/100*1.04,net=v.rate*(1-v.slab/100*1.04),real=net-v.infl;
        return{lab:v.mode==="pay"?"You get a month":"You get at the end",val:M(v.mode==="pay"?v.amt*v.rate/1200:end),st:real>=0?"good":"warn",
        say:real>=0?`After tax it beats prices by ${mgPc(real)} a year.`:`After tax it loses ${mgPc(-real)} a year to rising prices. Fine for safety, not for long goals.`,
        rows:[["You put in",M(put)],["Interest",M(int),null,"mt"],["Tax on it",M(tax),"At your rate, plus cess","co"],["After tax",mgPc(net)+" a year"],
          put>500000&&["Above ₹5,00,000","Use two banks","Only ₹5,00,000 a bank is insured, interest included","co"]].filter(Boolean),acts:[["Spread it over years",{tool:"ladder"}]]}}},
  ladder:{tab:"grow",e:"🪜",l:"Deposit ladder",q:"How do you get good rates and still reach your money?",
    why:"Split one big deposit into parts that end one year apart. Renew each for the longest time. Soon every part earns the long rate and one is free each year.",
    in:[["amt","Money to put in","₹",300000],["n","Parts","n",3,"parts"],["r1","1-year rate","%",6.5],["r2","Rate for the longest part","%",7.2],["slab","Your top tax rate","%",20]],
    calc:(v,M)=>{const n=Math.max(2,Math.min(7,Math.round(v.n)||3)),p=v.amt/n,y=new Date().getFullYear(),R=Array.from({length:n},(_,k)=>v.r1+(v.r2-v.r1)*k/(n-1)),f=(r,t2)=>p*Math.pow(1+r/400,4*t2);
      const all=R.reduce((s,r,k)=>s+f(r,k+1)*Math.pow(1+v.r2/400,4*(n-k-1)),0);return{lab:"One part is free every year",val:M(p),st:"good",say:`After ${n} years all ${n} parts together are about ${M(all)}, and each one earns ${mgPc(v.r2)}.`,
        table:{head:["Part","Ends in","You get"],rows:R.map((r,k)=>[`${k+1}, for ${k+1} year${k?"s":""} at ${mgPc(r)}`,[String(y+k+1)],[M(f(r,k+1))]])},rows:[["Then renew each part",`For ${n} years`]],acts:[["Open Upcoming expenses",{view:"upcomingExp"}]]}}},
  scheme:{tab:"grow",e:"🏛️",l:"Government schemes",q:"Which one, and what will it become?",
    why:`Rates for January to March 2027. They are looked at again every 3 months. The government stands behind all of them.`,
    in:[["id","Scheme","sel","ppf",MG_SCH.map(s=>[s[0],s[1]])],["amt","You put in","₹",50000],["rate","Rate","%",null]],
    calc:(v,M)=>{const S=MG_SCH.find(s=>s[0]===v.id)||MG_SCH[0],r=v.rate||S[2],yr=S[0]==="ppf"||S[0]==="ssy",pay=S[0]==="scss"||S[0]==="mis",over=S[4]&&v.amt>S[4],a=S[4]?Math.min(v.amt,S[4]):v.amt;
      let end=0;if(yr)for(let k=0;k<15;k++)end+=mgFv(a,r,S[3]-k);else end=pay?a*(1+r/100*S[3]):S[0]==="td5"?a*Math.pow(1+r/400,20):mgFv(a,r,S[3]);
      return{lab:pay?S[0]==="scss"?"It pays every 3 months":"It pays every month":`After ${S[3]} years`,val:M(pay?a*r/(S[0]==="scss"?400:1200):end),st:over?"warn":"good",
        say:over?`The limit is ${M(S[4])}${yr?" a year":""}. The sum uses that.`:S[5]+".",
        rows:[["You put in",M(yr?a*15:a),yr?M(a)+" a year for 15 years":"Once"],["Interest",M(end-(yr?a*15:a)),yr?"Free of tax":"Taxed at your rate","mt"]],
        table:{head:["Scheme","Rate","Limit"],rows:MG_SCH.map(s=>[s[1],[mgPc(s[2])],[s[4]?M(s[4]):"No limit"]])}}}},
  fund:{tab:"grow",e:"🔎",l:"Compare two funds",q:"Which fund passes more checks?",
    why:"Look at size, age, cost and how steady it is, not at last year's winner. You find all these numbers in the fund's monthly factsheet.",
    in:[["kind","Kind of fund","sel","act",[["act","Active equity"],["idx","Index or ETF"],["debt","Debt"]]],["aum","Size, in crore","pair"],["age","Years running","pair"],["ter","Cost a year, %","pair"],
      ["ret","Return over 5 years, %","pair"],["ben","Its benchmark, 5 years, %","pair"],["turn","Turnover, %","pair"],["top","Top 10 holdings, %","pair"],["td","Gap from the index, %","pair"],
      ["vol","Units traded a day","pair"],["aaa","AAA and government, %","pair"],["dur","Modified duration, years","pair"]],
    show:v=>({act:["td","vol","aaa","dur"],idx:["ret","ben","turn","top","aaa","dur"],debt:["ben","turn","top","td","vol"]})[v.kind],
    calc:(v)=>{const T={act:[["aum","Over 1,000 crore",x=>x>1000],["age","10 years or more",x=>x>=10],["ter","Cost up to 1%",x=>x<=1],["ret","Beats its benchmark",(x,s)=>v["ben"+s]!==""&&x>mgN(v["ben"+s])],["turn","Turnover under 50%",x=>x<50],["top","Top 10 up to 40%",x=>x<=40]],
        idx:[["aum","Bigger is better",(x,s,y)=>x>=y],["td","Smaller gap",(x,s,y)=>Math.abs(x)<=Math.abs(y)],["ter","Lower cost",(x,s,y)=>x<=y],["vol","Easier to sell (ETF)",(x,s,y)=>x>=y],["age","3 years or more",x=>x>=3]],
        debt:[["aum","Over 1,000 crore",x=>x>1000],["age","10 years or more",x=>x>=10],["aaa","90% or more top-rated",x=>x>=90],["dur","Shorter duration",(x,s,y)=>x<=y],["ter","Lower cost",(x,s,y)=>x<=y],["ret","Better 5 years",(x,s,y)=>x>=y]]}[v.kind];
      const val=(k,s)=>v[k+s]===""||v[k+s]==null?null:mgN(v[k+s]),sc={A:0,B:0};let any=0;const rows=T.map(([k,l,f])=>[l,...["A","B"].map(s=>{const x=val(k,s),y=val(k,s==="A"?"B":"A");if(x==null)return["—"];any++;const ok=f(x,s,y==null?x:y);if(ok)sc[s]++;return[x.toLocaleString("en-IN"),ok]})]);
      const two=["A","B"].every(s=>T.some(([k])=>val(k,s)!=null));
        return{lab:any?"Checks passed":"Type the numbers",val:any?two?`A ${sc.A}, B ${sc.B}`:`${sc[val("aum","B")!=null&&val("aum","A")==null?"B":"A"]} of ${T.length}`:"A and B",st:"good",
        say:!any?"Fill what you have. Empty boxes are skipped.":two?sc.A===sc.B?"Both are equal. Take the one with the lower cost.":`Fund ${sc.A>sc.B?"A":"B"} passes more checks.`:"Add fund B to compare.",
        table:{head:["Check","Fund A","Fund B"],rows},rows:[]}},
    todo:["Direct plan, not regular","Growth option for long goals","4 or 5 funds are enough","Skip new fund offers: there is no past to check","Skip single-sector funds unless you know the sector","Look at the factsheet once a year, and when the manager changes"]},
  ter:{tab:"grow",e:"✂️",l:"Direct or regular plan",q:"What does 1% cost you?",
    why:"The same fund has two prices. The regular plan pays a seller every year from your money. The direct plan does not.",
    in:[["sip","You invest a month","₹",B=>mgOr(Math.round(B.sip),5000)],["yrs","For","n",20,"years"],["ret","Fund earns before cost","%",12],["d","Direct plan cost","%",.8],["r","Regular plan cost","%",1.8]],
    calc:(v,M)=>{const n=v.yrs*12,S=x=>Array.from({length:v.yrs+1},(_,y)=>mgSipFv(v.sip,x,y*12)),a=mgSipFv(v.sip,v.ret-v.d,n),b=mgSipFv(v.sip,v.ret-v.r,n);
      return{lab:"Direct gives you more by",val:M(a-b),st:"good",say:`That is ${mgPc(b?(a-b)/b*100:0)} more, for the same fund.`,line:v.yrs>0&&v.yrs<=50?{a:S(v.ret-v.d),b:S(v.ret-v.r),la:"Direct",lb:"Regular",x:"years"}:null,
      rows:[["You put in",M(v.sip*n)],["Direct plan",M(a)],["Regular plan",M(b)]]}}},
  keep:{tab:"grow",e:"⚖️",l:"Keep or sell a fund",q:"Is it time to leave?",
    why:"Don't sell because the market fell. Sell when the goal is near, or when the fund has been behind for more than two years.",
    in:[["mine","Your fund, 3 years","%",11],["ben","Its benchmark, 3 years","%",13],["beh","Years behind","n",1,"years"],["cat","Similar funds also behind","%",50],["left","Goal is in","n",6,"years"],["eq","Goal money in equity","%",70]],
    calc:(v)=>{const near=v.left<=3&&v.eq>20,bad=v.mine<v.ben&&v.beh>=2,
      out=near?["Move to safe","bad","The goal is 3 years away or less. Move it to deposits or a liquid fund, a part every month."]:bad&&v.cat>75?["Switch to index","warn",
      "Most similar funds are behind too. An index fund costs less and does the same job."]:bad?["Switch fund","warn","Others in the same group do better. Move to one that passes the checks."]:v.mine<v.ben?["Wait and watch",
      "good","One weak year is normal. Look again in 6 months."]:["Keep it","good","It beats its benchmark."];
      return{lab:"What to do",val:out[0],st:out[1],say:out[2],
        rules:[[v.mine>=v.ben,"Ahead of its benchmark",`${mgPc(v.mine)} against ${mgPc(v.ben)}`],[v.beh<2,"Behind for less than 2 years",v.beh+" years"],[!near,"Enough time, or already safe",v.left+" years left"]],rows:[],
        acts:[["Tax when you sell",{tool:"gain"}],["Compare two funds",{tool:"fund"}]]}}},
  dur:{tab:"grow",e:"🌡️",l:"Debt fund and interest rates",q:"How much can it fall?",
    why:"When interest rates go up, debt funds go down. The factsheet's modified duration tells you by how much.",
    in:[["amt","Money in the fund","₹",100000],["dur","Modified duration","n",2.4,"years"],["ch","Rates change by","%",1]],
    calc:(v,M)=>{const p=v.dur*v.ch;return{lab:"Value changes by about",val:mgPc(p),st:p<=3?"good":p<=6?"warn":"bad",say:"Pick a duration shorter than the time you can wait.",rows:[["If rates go up",M(-v.amt*p/100),null,"co"],["If rates go down","+"+M(v.amt*p/100),null,"mt"]]}}}
};
const mgTools=tab=>Object.keys(MG_T).filter(k=>MG_T[k].tab===tab);
// A tool's boxes: your typed value if there is one, else the live value from the app.
function mgVals(id,d,draft){
  const T=MG_T[id],B=mgBase(d),S=draft||mgOf(d).v[id]||{},v={},live={};
  for(const[k,,ty,def]of T.in){
    if(ty==="pair"){for(const s of["A","B"])v[k+s]=S[k+s]??"";continue}
    const fx=typeof def==="function",D=fx?sumTry(()=>def(B,d),0):def,has=S[k]!=null&&(S[k]!==""||ty==="tick");
    if(D&&D.ex!=null){v[k]=has?mgN(S[k]):D.ex;live[k]=false;continue}   // mgEx(n): nothing of yours found, a sample
    if(ty==="tick"){v[k]=has?S[k]:D||"";continue}
    v[k]=ty==="sel"?(has?S[k]:D):has?mgN(S[k]):mgN(D);live[k]=!has&&fx&&mgN(D)>0;}
  return{v,live};
}
function mgRun(id,d,draft){const{v,live}=mgVals(id,d,draft),cu=d.currency||"₹",M=x=>{const n=Math.round(isFinite(x)?x:0);return(n<0?"−":"")+fm(Math.abs(n),cu)};
  // No number of yours in it yet: the answer is only an example.
  const typed=Object.keys(draft||mgOf(d).v[id]||{}).length>0,quiz=MG_T[id].quiz,ex=quiz!=null?quiz&&!typed:MG_T[id].in.length>0&&!Object.values(live).some(Boolean)&&!typed;
  return{v,live,ex,...MG_T[id].calc(v,M,d,mgBase(d))}}

// ---- the check-up: rules of thumb on your own numbers ----
// st: good | warn | bad | todo (not enough in the app yet). go = where to fix it.
const MG_ST={good:["Good","mt"],warn:["Watch","gd"],bad:["Fix","ro"],todo:["Add","tm"]};
function mgCheck(d){
  const B=mgBase(d),G=mgOf(d),cu=d.currency||"₹",M=n=>fs(n,cu),K=B.known,p=x=>B.inc>0?x/B.inc*100:0,lv=(x,a,b)=>x<=a?"good":x<=b?"warn":"bad",out=[];
  const add=(id,e,l,st,val,rule,say,go)=>out.push({id,e,l,st,val,rule,say,go});
  const none=["todo","—"],rate=p(B.inc-B.spend);
  add("save","🐖","You save",...(K?[rate>=20?"good":rate>=10?"warn":"bad",mgPc(rate)]:none),"20% or more of income",K?rate>=20?"Keep this going.":`Aim for ${M(B.inc*.2)} a month. You keep ${M(Math.max(0,B.inc-B.spend))}.`:"Add a full month of income and spending.",{tool:"payday"});
  add("card","💳","Card bills",!(d.cards||[]).some(x=>x.type==="credit")?"good":B.late.length?"bad":"good",
    B.late.length?M(B.late.reduce((s,x)=>s+x.cy.outstanding,0))+" late":(d.cards||[]).some(x=>x.type==="credit")?"On time":"No cards","Always pay the full bill",
    B.late.length?"Card interest is about 42% a year. Pay this before anything else.":"No overdue bill.",B.late.length?{view:"cards"}:{tool:"card"});
  const em=B.spend>0?B.liquid/B.spend:null;
  add("ef","🛟","Emergency fund",em==null?"todo":em>=B.efGoal?"good":em>=B.efGoal/2?"warn":"bad",em==null?"—":`${Math.floor(em*10)/10} months`,`${B.efGoal} months of spending`,em==null?"Add a month of spending.":em>=B.efGoal?"Full.":`${M(B.spend*B.efGoal-B.liquid)} more to go.`,{tool:"efund"});
  add("emi","🏦","EMIs",!B.debts.length?"good":B.inc>0?lv(p(B.emi),30,40):"todo",B.debts.length?B.inc>0?mgPc(p(B.emi)):"—":"None","Up to 30% of income",B.debts.length?`${M(B.emi)} a month on ${B.debts.length} loan${B.debts.length===1?"":"s"}.`:"No EMIs to pay.",{tool:"debt"});
  const nd=B.own>0?B.owe/Math.max(1,B.nw)*100:null,under=B.owe>0&&B.nw<=0;
  add("debt","⚖️","Debt against what you own",B.owe<=0?"good":under?"bad":lv(nd,40,80),B.owe<=0?"No debt":under?"More than you own":mgPc(nd),"Under 40% of net worth. Up to 70% with a home loan",
    B.owe<=0?"Nothing owed.":`You owe ${M(B.owe)} and own ${M(B.own)}.${(d.loanTracker||[]).some(x=>/home|vehicle/.test(x.kind)&&!x.closedAt)?" Add your house or car in Net worth if it is missing.":""}`,{view:"netWorth"});
  const cost=B.debts.filter(x=>x.apr>12);
  add("cost","🔥","Costly loans",!cost.length?"good":cost.some(x=>x.apr>=18)?"bad":"warn",cost.length?`${cost.length} above 12%`:"None","No loan above 12% interest",
    cost.length?`Start with ${cost.slice().sort((a,b)=>b.apr-a.apr)[0].name}, ${mgPc(Math.max(...cost.map(x=>x.apr)))}.`:"Your loans are not costly.",{tool:"debt"});
  const life=mgPol(d,"life"),L=mgRun("life",d),lg=mgLife(L.v),deps=G.chk.noDeps;
  add("life","☂️","Life cover",deps?"good":!life.length?"todo":lg.gap<=0?"good":lg.have>=lg.need/2?"warn":"bad",deps?"Not needed":life.length?lg.gap<=0?"Enough":M(lg.gap)+" short":"Not added",
    "About 20 years of spending, plus loans",deps?"You said no one depends on your pay.":life.length?lg.gap<=0?"Your family is covered.":"A term plan can fill this.":"Add the policy you have, or see how much you need.",
    {tool:"life"});
  const hp=mgPol(d,"health"),own=hp.filter(x=>x.own!=="emp").reduce((s,x)=>s+mgN(x.cover),0);
  add("health","🏥","Health cover",!hp.length?"todo":own>=1e6?"good":"warn",!hp.length?"Not added":own?M(own)+" of your own":"Only from work","Your own cover of 10 lakh or more",
    !hp.length?"Add the policy you have.":own>=1e6?"Good. Check it every 2 years.":own?"A super top-up can raise it cheaply.":"Work cover ends with the job. Add your own.",{tool:own&&own<1e6?"topup":"health"});
  add("inv","🌱","You invest",B.inc>0?p(B.sip)>=10?"good":B.sip>0?"warn":"bad":"todo",B.sip>0?M(B.sip)+" a month":"Nothing set","10% or more of income, by itself",
    B.sip>0?`${mgPc(p(B.sip))} of income goes by itself.`:"Set one monthly saving or SIP, even a small one.",p(B.sip)>=10?{tool:"where"}:{view:"recurring"});
  if(B.prev&&B.prev.inc>0){const di=B.inc-B.prev.inc,ds=B.spend-B.prev.spend,up=di>B.prev.inc*.03,sh=up?ds/di*100:0;
    add("life2","🎈","Spending after a raise",up?lv(sh,30,60):ds>B.prev.spend*.1?"warn":"good",up?ds>0?mgPc(Math.min(999,sh))+" of it spent":"None spent":`${ds>=0?"+":"−"}${M(Math.abs(ds))} a month`,
      "Enjoy up to 30% of a raise",up?`Income is up ${M(di)} a month, spending ${ds>=0?"up":"down"} ${M(Math.abs(ds))}.`:"Last 3 months against the 3 before.",{tool:"raise"})}
  const S=mgGoalsSum(d);
  add("goals","🎯","Goals",!S.L.length?"todo":S.ok?"good":"warn",S.L.length?M(S.sip)+" a month":"None yet","Every goal has a date and a monthly amount",
    !S.L.length?"Write down what you are saving for.":S.ok?"Your monthly surplus can pay for all of them.":`${M(S.short)} a month more than you have free.`,{tab:"goals"});
  return{items:out,B,good:out.filter(x=>x.st==="good").length,n:out.filter(x=>x.st!=="todo").length,todo:out.filter(x=>x.st==="todo").length};
}
// What to do first. The order matters: each step makes the next one safer.
function mgSteps(d,C){
  const x=Object.fromEntries(C.items.map(i=>[i.id,i])),B=C.B,ok=(...k)=>k.every(i=>x[i]&&x[i].st==="good"),em=B.spend?B.liquid/B.spend:0;
  const L=[["Pay late card bills",x.card.st!=="bad",x.card.go],["Keep one month of spending ready",em>=1,{tool:"efund"}],["Clear loans above 12%",ok("cost"),{tool:"debt"}],["Get health and life cover",ok("health","life"),{tab:"protect"}],
    [`Fill the emergency fund, ${B.efGoal} months`,ok("ef"),{tool:"efund"}],["Invest 10% of income every month",ok("inv"),x.inv.go],["Put a monthly amount on each goal",ok("goals"),{tab:"goals"}]];
  const now=L.findIndex(s=>!s[1]);return L.map(([l,done,go],i)=>({l,done,go,now:i===now}));
}
function mgHomeSub(d){const C=sumTry(()=>mgCheck(d),null);if(!C)return{s:"Check-up"};const bad=C.items.filter(x=>x.st==="bad").length;
  return bad?{s:`${bad} to fix`,warn:true}:{s:C.n?`${C.good} of ${C.n} good`:"Check-up"}}
