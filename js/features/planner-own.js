// === PLANNER: YOUR OWN AUTOMATIONS ===
// A rule with k:"own" runs in the same engine as the ready-made ones (planner-auto.js).
// p = {when:{k,…}, ifs:[{k,…}], steps:[{k,…}], limit:"each"|"week"|"month", keep:<amount or 0>}
// A step or condition is {k,…its settings}; OWN_WHEN / OWN_IF / OWN_DO describe them: {l,f:[[key,label,type,default,…]],…}
const ownNm=(L,id,f="name")=>((L||[]).find(x=>x.id===id)||{})[f]||"";
const ownLine=(d,id)=>(plBudMap(d).lineLabel[id])||"";
const ownCat=id=>(co(id)||{}).label||"anything";
const ownAcc=(d,id)=>ownNm(d.accounts,id)||"your account";
const ownLoan=(d,id)=>ownNm(d.loanTracker,id,"lender")||"your loan";
const OWN_DOW=[["1","Monday"],["2","Tuesday"],["3","Wednesday"],["4","Thursday"],["5","Friday"],["6","Saturday"],["0","Sunday"]];
const ownFirstLine=d=>{const L=Object.entries(plMonthOf(d,plKey(plnRange(d).from)).cats).filter(x=>x[1]>0).sort((a,b)=>b[1]-a[1])[0];return L?L[0]:((plBudMap(d).secs[0]||{}).lines||[{}])[0].id||""};
const ownDays=(x,f)=>{const out=[];let t0=plnDay0(Math.max(x.since,x.now-100*PLA_DAY)),g=0;while(t0<=x.now&&g++<110){if(f(new Date(t0)))out.push(t0);t0=plnAddDays(t0,1)}return out};
const ownPeriods=x=>{const out=[];for(let k=0;k<5;k++){const r=plnRange(x.d,-k,x.now);out.unshift(r);if(r.from<=x.since)break}return out};
// Entries these rules made themselves never start a rule, so one can't set itself off again and again.
const ownNew=(x,f)=>(x.d.expenses||[]).filter(e=>!e.archived&&!e.autoRule&&e.date>=x.since&&e.date<=x.now&&f(e)).sort((a,b)=>a.date-b.date);
const ownTx=e=>({key:e.id,ts:e.date,e,amt:e.amount,why:`${e.merchant||ownCat(e.category)}, ${plnD(e.date)}`});
// find(x,p) → [{key,ts,why,amt?,e?}]
const OWN_WHEN={
  line:{l:"A budget line passes a share of its plan",f:[["line","Budget line","line",ownFirstLine],["pct","Passes","num",80,"%"]],t:(d,p)=>`${ownLine(d,p.line)} passes ${p.pct}%`,
    find:(x,p)=>ownPeriods(x).map(r=>{const plan=plMonthOf(x.d,plKey(r.from)).cats[p.line]||0;if(!(plan>0))return null;const bm=plBudMap(x.d),loan=plEmiLineOf(x.d.loanTracker);let s=0;
      for(const e of(x.d.expenses||[]).filter(y=>y.type==="expense"&&!y.archived&&y.date>=r.from&&y.date<r.to&&y.date<=x.now).sort((a,b)=>a.date-b.date)){
        if(plLineKey(bm,e.source==="loan_emi"&&loan[e.loanId]?"@line:"+loan[e.loanId]:e.category)!==p.line)continue;s+=netAmt(e);if(s>=plan*p.pct/100)return e.date>=x.since?{key:plKey(r.from),ts:e.date,why:`${fm(Math.round(s),x.d.currency)} of ${fm(plan,x.d.currency)} used`}:null}
      return null})},
  spend:{l:"I spend more than an amount",f:[["cat","On","cat",""],["min","More than","money",1000]],t:(d,p,m)=>`You spend over ${m(p.min)}${p.cat?" on "+ownCat(p.cat):""}`,find:(x,p)=>ownNew(x,e=>e.type==="expense"&&e.amount>p.min&&(!p.cat||e.category===p.cat)).map(ownTx)},
  income:{l:"Money comes in",f:[["cat","From","icat",""],["min","More than","money",0]],t:(d,p,m)=>`${p.cat?ownCat(p.cat):"Money"} comes in${p.min>0?`, over ${m(p.min)}`:""}`,find:(x,p)=>ownNew(x,e=>e.type==="income"&&e.amount>p.min&&(!p.cat||e.category===p.cat)).map(ownTx)},
  shop:{l:"I pay a certain shop or person",f:[["name","Name has","text",""]],t:(d,p)=>`You pay ${p.name||"someone"}`,find:(x,p)=>{const q=_normM(p.name);return q?ownNew(x,e=>e.type==="expense"&&_normM(e.merchant||e.payee).includes(q)).map(ownTx):[]}},
  bal:{l:"An account goes below an amount",f:[["acc","Account","acc",d=>plaAcc(d)],["min","Below","money",5000]],t:(d,p,m)=>`${ownAcc(d,p.acc)} goes below ${m(p.min)}`,
    find:(x,p)=>{const a=(x.d.accounts||[]).find(y=>y.id===p.acc);if(!a)return[];const mine=(x.d.expenses||[]).filter(e=>e.accountId===a.id),at=ts=>abAsOf(a,mine,x.d.openingBalances,ts);
      const D=ownDays(x,()=>true);let was=D.length?at(D[0]-1)<p.min:false;const out=[];for(const t0 of D){const b=at(Math.min(x.now,plnAddDays(t0,1)-1)),low=b<p.min;if(low&&!was)out.push({key:tsToYMD(t0),ts:t0,why:`${fm(Math.round(b),x.d.currency)} left`});was=low}return out}},
  day:{l:"A day of the month comes",f:[["day","Day","day","1"]],t:(d,p)=>`The ${plnOrd(+p.day)} comes`,find:(x,p)=>ownDays(x,D=>D.getDate()===+p.day).map(ts=>({key:tsToYMD(ts),ts,why:plnD(ts)}))},
  dow:{l:"A day of the week comes",f:[["dow","Day","dow","1"]],t:(d,p)=>`Every ${(OWN_DOW.find(y=>y[0]===String(p.dow))||["","week"])[1]}`,find:(x,p)=>ownDays(x,D=>D.getDay()===+p.dow).map(ts=>({key:tsToYMD(ts),ts,why:plnD(ts)}))},
  end:{l:"A month ends",f:[],t:()=>"A month ends",find:x=>plaMonths(x).map(m=>({key:plKey(m.from),ts:m.to,why:`${plaMon(m.from)} is over`}))},
  card:{l:"A card's spending passes an amount",f:[["card","Card","card",d=>((d.cards||[]).find(y=>y.type==="credit")||{}).id||""],["min","Passes","money",10000]],
    t:(d,p,m)=>`${ownNm(d.cards,p.card)||"A card"} passes ${m(p.min)}`,find:(x,p)=>plaCredit(x.d).filter(z=>z.y.id===p.card).map(({y,cy})=>{let s=0;
      for(const e of(x.d.expenses||[]).filter(e=>e.cardId===y.id&&e.type==="expense"&&e.date>=cy.lastClose&&e.date<=x.now).sort((a,b)=>a.date-b.date)){s+=e.amount;
        if(s>=p.min)return e.date>=x.since&&{key:String(cy.lastClose),ts:e.date,why:`${fm(Math.round(s),x.d.currency)} since ${plnD(cy.lastClose)}`}}return null})}
};
// ok(x,p,ev) → true when it holds at the time of the event
const OWN_IF={
  before:{l:"Before a day of the month",f:[["day","Before the","day","20"]],t:(d,p)=>`Before the ${plnOrd(+p.day)}`,ok:(x,p,ev)=>new Date(ev.ts).getDate()<+p.day},
  after:{l:"After a day of the month",f:[["day","After the","day","10"]],t:(d,p)=>`After the ${plnOrd(+p.day)}`,ok:(x,p,ev)=>new Date(ev.ts).getDate()>+p.day},
  has:{l:"An account has at least",f:[["acc","Account","acc",d=>plaAcc(d)],["min","At least","money",10000]],t:(d,p,m)=>`${ownAcc(d,p.acc)} has ${m(p.min)}`,ok:(x,p,ev)=>{const a=(x.d.accounts||[]).find(y=>y.id===p.acc);return!!a&&abAsOf(a,x.d.expenses||[],x.d.openingBalances,ownAt(x,ev))>=p.min}},
  pot:{l:"A pot has less than",f:[["pot","Pot","pot",plaPot],["min","Less than","money",50000]],t:(d,p,m)=>`${ownNm(d.savingsPots,p.pot)||"Pot"} is under ${m(p.min)}`,ok:(x,p,ev)=>{const q=savPotOf(x.d,p.pot);return!!q&&savPotBal(q,(x.d.expenses||[]).filter(e=>e.date<=ownAt(x,ev)))<p.min}},
  left:{l:"A budget line has at least",f:[["line","Budget line","line",ownFirstLine],["min","Left","money",500]],t:(d,p,m)=>`${ownLine(d,p.line)} has ${m(p.min)} left`,
    ok:(x,p,ev)=>{const r=plnRange(x.d,0,ev.ts),s=plByLine(plBudMap(x.d),plSpend(x.d.expenses,r.from,Math.min(r.to,ownAt(x,ev)+1),x.d.loanTracker));
    return(plMonthOf(x.d,plKey(r.from)).cats[p.line]||0)-(s[p.line]||0)>=p.min}},
  week:{l:"Only on some days",f:[["set","Days","sel","end",[["work","Monday to Friday"],["end","Saturday and Sunday"]]]],t:(d,p)=>p.set==="end"?"On a weekend":"On a weekday",ok:(x,p,ev)=>[0,6].includes(new Date(ev.ts).getDay())===(p.set==="end")}
};
// An event of today counts with everything known now; an older one with what was known that day.
const ownAt=(x,ev)=>plnDay0(ev.ts)===plnDay0(x.now)?x.now:Math.max(ev.ts,plnDay0(ev.ts));
// All steps happen or none: if one can't (say, the money to keep would be touched), the run waits.
// go(d,p,ev,id) → patch|null; money = {acc,amt} it takes from an account, for the "Keep" rule
const ownAmt=(p,ev)=>p.how==="pct"?Math.round((ev.amt||0)*(+p.n||0)/100):+p.n||0;
const OWN_DO={
  warn:{l:"Tell me",f:[["text","Message","text",""]],t:(d,p)=>p.text?`Tell me: ${p.text}`:"Tell me"},
  save:{l:"Save into a pot",f:[["how","Amount","sel","fix",[["fix","Fixed"],["pct","% of the money"]]],["n","How much","amt",500],["pot","Pot","pot",plaPot],["acc","From","acc",d=>plaAcc(d,((d.savingsPots||[])[0]||{}).accountId)]],
    t:(d,p,m)=>`Save ${p.how==="pct"?p.n+"%":m(+p.n)} in ${ownNm(d.savingsPots,p.pot)||"a pot"}`,money:(p,ev)=>({acc:p.acc,amt:ownAmt(p,ev)}),go:(d,p,ev,id)=>plaDeposit(d,id,p.pot,p.acc,ownAmt(p,ev),ev.at,{autoRule:ev.rid})},
  budget:{l:"Move budget between lines",f:[["n","Amount","amt",500],["from","From","line",ownFirstLine],["to","To","line",ownFirstLine]],t:(d,p,m)=>`Move ${m(+p.n)} from ${ownLine(d,p.from)} to ${ownLine(d,p.to)}`,
    go:(d,p,ev)=>p.from!==p.to&&(plMonthOf(d,plKey(plnRange(d,0,ev.at).from)).cats[p.from]||0)>=+p.n?plaMoveLine(d,plKey(plnRange(d,0,ev.at).from),p.from,p.to,+p.n):null},
  spend:{l:"Add an expense",f:[["name","What for","text",""],["n","Amount","amt",100],["cat","Category","cat","other"],["acc","Paid from","acc",d=>plaAcc(d)]],t:(d,p,m)=>`Add ${p.name||ownCat(p.cat)} ${m(+p.n)}`,money:p=>({acc:p.acc,amt:+p.n}),
    go:(d,p,ev,id)=>{const eid="pla_"+id.replace(/[^\w-]/g,"_");
      return(d.expenses||[]).some(e=>e.id===eid)?null:{expenses:plnSort([{id:eid,type:"expense",amount:_r2(p.n),currency:d.currency,accountId:p.acc||null,cardId:null,payMode:"account",category:p.cat||"other",
      needWant:catNW(p.cat||"other"),merchant:p.name||null,note:null,date:ev.at,source:"planner",autoRule:ev.rid},...(d.expenses||[])])}}},
  goal:{l:"Add to a goal",f:[["goal","Goal","goal",d=>((d.goals||[])[0]||{}).id||""],["n","Amount","amt",500]],t:(d,p,m)=>`Add ${m(+p.n)} to ${ownNm(d.goals,p.goal)||"a goal"}`,
    go:(d,p)=>(d.goals||[]).some(g=>g.id===p.goal)?plnPut(d,"goals",p.goal,{currentBalance:_r2((d.goals.find(g=>g.id===p.goal).currentBalance||0)+ +p.n)}):null},
  loan:{l:"Pay extra on a loan",f:[["loan","Loan","loan",d=>((plnLoans(d).find(y=>!y.st.closed&&!y.st.od&&!y.st.flexi)||{}).L||{}).id||""],["n","Amount","amt",2000],["acc","Paid from","acc",d=>plaAcc(d)]],t:(d,p,m)=>`Pay ${m(+p.n)} extra on ${ownLoan(d,p.loan)}`,money:p=>({acc:p.acc,amt:+p.n}),
    go:(d,p,ev)=>{const y=plnLoans(d).find(z=>z.L.id===p.loan);return y&&!y.st.closed&&y.st.outstanding>+p.n?lnPrePatch(d,y.L,{id:"pp_"+uid(),date:ev.at,amount:+p.n,mode:"tenure"},p.acc?"acc:"+p.acc:null,null):null}},
  pause:{l:"Pause a recurring expense",f:[["rec","Which one","rec",d=>((d.recurring||[]).find(r=>!r.stopped)||{}).id||""]],t:(d,p)=>`Pause ${planRecLabel({r:(d.recurring||[]).find(r=>r.id===p.rec)||{}})||"it"}`,
    go:(d,p,ev)=>(d.recurring||[]).some(r=>r.id===p.rec&&!r.stopped)?plnPut(d,"recurring",p.rec,{stopped:true,stopDate:ev.at}):null}
};
const OWN_LIMIT=[["each","Every time"],["week","Once a week"],["month","Once a month"]];
const ownDefs=(T,d)=>Object.fromEntries(T.f.map(f=>[f[0],typeof f[3]==="function"?f[3](d):f[3]]));
const ownOne=(M,k,d)=>({k,...ownDefs(M[k],d)});
const ownTxt=(M,d,p)=>{const T=M[p.k];return T?T.t(d,ownNum(T,p),n=>fm(n,d.currency)):""};
const ownNum=(T,p)=>{const q={...p};for(const f of T.f)if(["num","money","amt"].includes(f[2]))q[f[0]]=+q[f[0]]||0;return q};
const ownDoes=p=>((p||{}).steps||[]).some(s=>s.k!=="warn");
const ownWhen=(d,r)=>ownTxt(OWN_WHEN,d,(r.p||{}).when||{k:"day",day:1});
const ownSay=(d,r)=>((r.p||{}).steps||[]).map(s=>ownTxt(OWN_DO,d,s)).join(", then ");
const ownFind=x=>{
  const p=x.p,W=OWN_WHEN[(p.when||{}).k];if(!W)return[];const d=x.d,steps=(p.steps||[]).filter(s=>OWN_DO[s.k]);if(!steps.length)return[];
  const ev=(W.find(x,ownNum(W,p.when))||[]).filter(Boolean).filter(e=>e.ts>=x.since&&e.ts<=x.now).filter(e=>(p.ifs||[]).every(i=>OWN_IF[i.k]&&OWN_IF[i.k].ok(x,ownNum(OWN_IF[i.k],i),e))).sort((a,b)=>a.ts-b.ts);
  const seen=new Set(),out=[],act=steps.filter(s=>s.k!=="warn"),msg=(steps.find(s=>s.k==="warn")||{}).text;
  for(const e of ev){const key=p.limit==="month"?plKey(plnRange(d,0,e.ts).from):p.limit==="week"?tsToYMD(plnAddDays(plnDay0(e.ts),-(new Date(e.ts).getDay()+6)%7)):e.key;if(seen.has(key))continue;seen.add(key);
    const say=act.map(s=>ownTxt(OWN_DO,d,s)).join(", then "),run=d0=>{let cur=d0;const patch={};let n=0;for(const[i,s]of act.entries()){const T=OWN_DO[s.k],q=ownNum(T,s),E={...e,at:e.ts>x.now-2*PLA_DAY?x.now:e.ts,rid:x.r.id};if(q.n!=null&&!(q.n>0))return null;
        if(T.money&&p.keep>0){const b=T.money(q,E);if(plaBal(cur,b.acc)-b.amt<p.keep)return null}
        const u=T.go(cur,q,E,x.r.id+key+"_"+i);if(!u)return null;Object.assign(patch,u);cur={...cur,...u};n++}return n?patch:null};
    if(act.length&&!x.test&&!run(d))continue;
    out.push({key,ts:e.ts,t:act.length?plnCap(say):msg||ownTxt(OWN_WHEN,d,p.when),s:[act.length?msg||ownTxt(OWN_WHEN,d,p.when):null,e.why].filter(Boolean).join(" · "),
      ...(act.length?{fixed:1,amt:0,sec:{save:"savings",budget:"budget",spend:"expenses",goal:"goals",loan:"loans",pause:"recurring"}[act[0].k],patch:run}:{sec:"expenses"})})}
  return out;
};
PLA.own={g:"own",l:"My automation",w:"",s:"",f:[],find:ownFind};
// Ideas to start from. Each is a whole rule built from what is in the app.
const OWN_IDEA=[
  ["Warn me at 80% of a budget",d=>({when:ownOne(OWN_WHEN,"line",d),ifs:[ownOne(OWN_IF,"before",d)],steps:[ownOne(OWN_DO,"warn",d)],limit:"month"})],
  ["Save 10% of money that comes in",d=>({when:{...ownOne(OWN_WHEN,"income",d),min:1000},ifs:[],steps:[{...ownOne(OWN_DO,"save",d),how:"pct",n:10}],limit:"each"})],
  ["Save ₹100 each time I eat out",d=>({when:{...ownOne(OWN_WHEN,"spend",d),cat:"food",min:300},ifs:[],steps:[{...ownOne(OWN_DO,"save",d),n:100}],limit:"each"})],
  ["Save every Sunday",d=>({when:{...ownOne(OWN_WHEN,"dow",d),dow:"0"},ifs:[],steps:[ownOne(OWN_DO,"save",d)],limit:"each"})]
];

// ---- the editor ----
function OwnField({f,v,set,data}){
  const[,l,ty]=f,sel=L=>t("select",{value:v==null?"":String(v),"aria-label":l,onChange:e=>set(e.target.value),style:savInp(),children:L.map(([a,b])=>t("option",{key:a,value:a,children:b}))});
  if(ty==="text")return t("input",{value:v||"","aria-label":l,placeholder:"Type here",onChange:e=>set(e.target.value),style:savInp()});
  if(ty==="amt")return t("input",{value:v,inputMode:"decimal","aria-label":l,onChange:e=>set(savNum(e.target.value)),style:{...savInp(),fontFamily:"var(--nf)"}});
  if(ty==="line")return sel(plnLinesList(data));
  if(ty==="cat"||ty==="icat")return sel([["","Anything"],...(ty==="cat"?ceAll():ciAll()).map(x=>[x.id,(x.emoji||"")+" "+x.label])]);
  if(ty==="card")return sel((data.cards||[]).filter(x=>x.type==="credit").map(x=>[x.id,x.name]));
  if(ty==="rec")return sel((data.recurring||[]).filter(r=>!r.stopped).map(r=>[r.id,planRecLabel({r})]));
  if(ty==="goal")return sel((data.goals||[]).map(g=>[g.id,g.name]));
  if(ty==="loan")return sel(plnLoans(data).filter(y=>!y.st.closed&&!y.st.od&&!y.st.flexi).map(y=>[y.L.id,y.L.lender||"Loan"]));
  if(ty==="dow")return sel(OWN_DOW);
  return t(PlaField,{f,v,set,data});
}
const plnLinesList=d=>plBudMap(d).secs.flatMap(s=>s.lines.map(l=>[l.id,l.label]));
// Which choices make sense with what is in the app.
const ownHas=(d,T)=>T.f.every(f=>f[2]==="pot"?(d.savingsPots||[]).length:f[2]==="card"?(d.cards||[]).some(x=>x.type==="credit"):f[2]==="rec"?(d.recurring||[]).some(r=>!r.stopped):f[2]==="goal"?(d.goals||[]).length:f[2]==="loan"?plnLoans(d).some(y=>!y.st.closed&&!y.st.od&&!y.st.flexi):true);
const ownBad=(M,d,p)=>{const T=M[p.k];if(!T)return"Choose one";for(const f of T.f){const v=p[f[0]];if(["num","amt"].includes(f[2])&&!(+v>0))return"Enter: "+f[1].toLowerCase();if(f[2]==="money"&&(v===""||!(+v>=0)))return"Enter: "+f[1].toLowerCase();
    if(["line","pot","card","rec","goal","loan","acc"].includes(f[2])&&!v)return"Choose: "+f[1].toLowerCase();if(f[2]==="text"&&p.k==="shop"&&!String(v||"").trim())return"Enter a name"}
  if(p.k==="budget"&&p.from===p.to)return"Choose two different lines";if(p.k==="save"){const q=savPotOf(d,p.pot);if(q&&q.accountId&&q.accountId===p.acc)return"The pot is this same account"}return null};
// What stops a saved rule from working (a pot or budget line that is gone).
const ownProblem=(d,p)=>{const gone=(M,x)=>{const T=M[x.k];if(!T)return"choose a step";
  for(const f of T.f){const v=x[f[0]],L={pot:d.savingsPots,acc:d.accounts,card:d.cards,rec:d.recurring,goal:d.goals,loan:d.loanTracker}[f[2]];
  if(L&&v&&!L.some(y=>y.id===v))return"choose "+f[1].toLowerCase()+" again"}return ownBad(M,d,x)};
  return gone(OWN_WHEN,p.when)||(p.ifs||[]).map(i=>gone(OWN_IF,i)).find(Boolean)||(p.steps||[]).map(x=>gone(OWN_DO,x)).find(Boolean)||null};
function OwnBox({M,p,set,data,onDel,onUp,n,skip}){
  const T=M[p.k],F=T.f.filter(f=>!(skip&&skip(f))),wide=f=>["text","sel"].includes(f[2]);
  return o("div",{style:{background:c.sf2,borderRadius:16,padding:"6px 14px 14px",marginBottom:10},children:[
    o("div",{className:"f ia",style:{gap:6},children:[n&&t("span",{style:{fontSize:15,fontWeight:700,color:c.ac,width:18},children:n+"."}),
      t("select",{value:p.k,"aria-label":n?"Step "+n:"When",onChange:e=>set(ownOne(M,e.target.value,data)),style:{...savInp(),background:"transparent",border:"none",padding:"12px 0",fontWeight:600,flex:1,minWidth:0},
        children:Object.entries(M).filter(([k,x])=>k===p.k||ownHas(data,x)).map(([k,x])=>t("option",{key:k,value:k,children:x.l}))}),
      onUp&&plnIBtn("Move up",PLN_IC.up.I,onUp,c.td,{width:34}),onDel&&plnIBtn("Remove",Trash2,onDel,c.ro,{width:34})]}),
    F.length>0&&t("div",{className:"g",style:{gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:10},children:F.map((f,i)=>o("div",{key:f[0],className:"minw0",style:{gridColumn:wide(f)||(F.filter(x=>!wide(x)).length%2&&i===F.length-1)?"1/-1":undefined},children:[
      t("div",{style:{fontSize:13,color:c.td,marginBottom:5},children:f[1]}),t(OwnField,{f,v:p[f[0]],set:v=>set({...p,[f[0]]:v}),data})]}))})]});
}
function OwnEdit({rule,data,persist,onClose,onDone}){
  const d=data,[p,sP]=useState(()=>rule?rule.p:{when:ownOne(OWN_WHEN,"spend",d),ifs:[],steps:[ownOne(OWN_DO,"warn",d)],limit:"each",keep:0}),[ask,sAsk]=useState(rule?!!rule.ask:true),[name,sName]=useState((rule||{}).name||""),[pickIf,sPickIf]=useState(false),[keepOn,sKeepOn]=useState(!!(p.keep>0));
  const put=q=>sP(s=>({...s,...q})),amtEv=["spend","income","shop"].includes(p.when.k),skip=f=>f[0]==="how"&&!amtEv,steps=p.steps.map(s=>s.how==="pct"&&!amtEv?{...s,how:"fix"}:s),q={...p,steps,keep:keepOn?+p.keep||0:0};
  const bad=ownBad(OWN_WHEN,d,q.when)||q.ifs.map(i=>ownBad(OWN_IF,d,i)).find(Boolean)||(q.steps.length?q.steps.map(s=>ownBad(OWN_DO,d,s)).find(Boolean):"Add a step")||(keepOn&&!(q.keep>0)?"Enter how much to keep":null),does=ownDoes(q);
  const draft={...(rule||{id:"test",since:0}),k:"own",on:true,ask,p:q},n=useMemo(()=>bad?null:plaTestRows(d,draft),[JSON.stringify(q),d]);
  const save=()=>{const x={p:q,ask:does&&ask,name:name.trim()||ownWhen(d,{p:q})};if(rule)persist(plaRulePatch(d,rule.id,x));else{const r={id:"au_"+uid(),k:"own",on:true,since:plnDay0(Date.now()),until:0,...x};persist(plaAdd(d,[r]));onDone&&onDone(r)}onClose()};
  const mons=n&&[...new Set(n.map(e=>plaMon(e.ts)))].reverse(),chip=(on,l,f,k)=>savChip(on,l,f,k);
  return t(Sht,{onClose,footer:t("button",{disabled:!!bad,onClick:save,className:"w100 act98 tr",style:{padding:"15px 0",borderRadius:14,border:"none",fontSize:15,fontWeight:600,background:bad?c.sf2:c.ac,color:bad?c.tm:c.onAc||fgOn(c.ac)},children:bad||(rule?"Save change":"Switch it on")}),
    children:o("div",{"data-pln":"own-edit",children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700},children:rule?"Edit automation":"New automation"}),
      !rule&&t("div",{className:"f",style:{gap:8,overflowX:"auto",padding:"12px 0 2px"},children:OWN_IDEA.filter(([,f])=>{try{return!f(d).steps.some(s=>ownBad(OWN_DO,d,s))}catch(e){return false}}).map(([l,f])=>chip(false,l,()=>{sP({keep:0,...f(d)});sKeepOn(false)},l))}),
      savLab("When"),t(OwnBox,{M:OWN_WHEN,p:p.when,set:when=>put({when}),data:d}),
      savLab("Only if (add as many as you like)"),...p.ifs.map((x,i)=>t(OwnBox,{key:"i"+i,M:OWN_IF,p:x,set:v=>put({ifs:p.ifs.map((y,j)=>j===i?v:y)}),data:d,onDel:()=>put({ifs:p.ifs.filter((_,j)=>j!==i)})})),
      pickIf?t("div",{className:"f fw",style:{gap:8},children:Object.entries(OWN_IF).filter(([,T])=>ownHas(d,T)).map(([k,T])=>chip(false,T.l,()=>{put({ifs:[...p.ifs,ownOne(OWN_IF,k,d)]});sPickIf(false)},k))}):chip(false,"+ Condition",()=>sPickIf(true),"addif"),
      savLab("Then, in this order"),...steps.map((x,i)=>t(OwnBox,{key:"s"+i,n:i+1,M:OWN_DO,p:x,skip,set:v=>put({steps:steps.map((y,j)=>j===i?v:y)}),data:d,onDel:steps.length>1?()=>put({steps:steps.filter((_,j)=>j!==i)}):null,
        onUp:i>0?()=>{const a=[...steps];[a[i-1],a[i]]=[a[i],a[i-1]];put({steps:a})}:null})),
      steps.length<5&&chip(false,"+ Step",()=>put({steps:[...steps,ownOne(OWN_DO,(d.savingsPots||[]).length&&!steps.some(s=>s.k==="save")?"save":"warn",d)]}),"addstep"),
      savLab("Safety"),o("div",{className:"f fw",style:{gap:8},children:[does&&chip(ask,"Ask me first",()=>sAsk(v=>!v),"ask"),...OWN_LIMIT.map(([k,l])=>chip(p.limit===k,l,()=>put({limit:k}),k)),does&&chip(keepOn,"Keep some money",()=>{sKeepOn(v=>!v);if(!(p.keep>0))put({keep:5000})},"keep")]}),
      does&&keepOn&&o("div",{style:{marginTop:10},children:[t("div",{style:{fontSize:13,color:c.td,marginBottom:5},children:"Never take the account below"}),t(OwnField,{f:["keep","Never below","amt"],v:p.keep,set:v=>put({keep:v}),data:d})]}),
      savLab("Name"),t("input",{value:name,"aria-label":"Name",placeholder:bad?"Optional":ownWhen(d,{p:q}),onChange:e=>sName(e.target.value),style:savInp()}),
      n&&o("div",{"data-pln":"tested",style:{border:`1px solid ${c.ac}66`,background:c.ac+"14",borderRadius:14,padding:"11px 14px",marginTop:16},children:[t("div",{style:{fontSize:15,fontWeight:600},children:"Tested on your last 3 months"}),
        t("div",{style:{fontSize:13,color:c.td,marginTop:3,lineHeight:1.4},children:n.length?`It would have run ${n.length===1?"once":n.length+" times"}, in ${mons.length>1?mons.slice(0,-1).join(", ")+" and "+mons[mons.length-1]:mons[0]}`:"It would not have run"})]})]})});
}
