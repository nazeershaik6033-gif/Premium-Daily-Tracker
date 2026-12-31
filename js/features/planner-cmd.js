// === PLANNER: TYPED COMMANDS ===
// "gym is now 2,000 a month" → what it would save, shown for you to confirm. Works offline, no AI.
// plnCmd(d,S,text) returns [{t,s,ic,col,patch}]: one entry when the meaning is clear, several to choose from.
// Every patch is made by the same forms (PLN_KIND) and helpers the Planner's buttons use.
const PLN_CMD_EX=["gym is now 2,000 a month","paid electricity","spent 250 on lunch","save 5,000 to emergency fund","move 500 from shopping to food","skip netflix","pause gym","bike insurance 3,200 on 27th",
  "rent 18,000 every month on 3rd","gave Ravi 4,000","got 500 back from Ravi","food budget 6,000"];
const PLN_PERIOD={day:"daily",week:"weekly",fortnight:"biweekly",month:"monthly",quarter:"quarterly",year:"yearly"};
const plnCap=s=>String(s||"").trim().replace(/^./,x=>x.toUpperCase());
// A date in the sentence, and the sentence without it. A bare day number means this month.
function plnCmdDate(s,now){
  const t0=plnDay0(now),y=new Date(now).getFullYear(),m0=new Date(now).getMonth(),noon=ts=>ts+12*36e5;let m;
  const cut=x=>s.replace(x,x.startsWith(" ")?" ":"").replace(/\s+/g," ").trim();
  if((m=s.match(/(?:^| )(day before yesterday|yesterday|last night|tomorrow|today)\b/))){const k={"day before yesterday":-2,yesterday:-1,"last night":-1,tomorrow:1,today:0}[m[1]];return{ts:noon(plnAddDays(t0,k)),rest:cut(m[0]),k}}
  const mon="(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*",mk=(day,mo)=>{const x=new Date(y,mo,Math.min(day,new Date(y,mo+1,0).getDate()),12);if(mo-m0<-6)x.setFullYear(y+1);if(mo-m0>6)x.setFullYear(y-1);return x.getTime()};
  if((m=s.match(new RegExp("(?:^| )(?:on |by )?(?:the )?(\\d{1,2})(?:st|nd|rd|th)? (?:of )?"+mon+"\\b"))))return{ts:mk(+m[1],txnMonth(m[2])),rest:cut(m[0]),day:+m[1]};
  if((m=s.match(new RegExp("(?:^| )(?:on |by )?"+mon+" (\\d{1,2})(?:st|nd|rd|th)?\\b"))))return{ts:mk(+m[2],txnMonth(m[1])),rest:cut(m[0]),day:+m[2]};
  if((m=s.match(/(?:^| )(?:on |by )?(?:the )?(\d{1,2})(?:st|nd|rd|th)\b/))||(m=s.match(/ on (?:the )?(\d{1,2})$/)))if(+m[1]>=1&&+m[1]<=31)return{ts:mk(+m[1],m0),rest:cut(m[0]),day:+m[1],bare:1};
  return{ts:null,rest:s};
}
// Things in the app whose name fits the words, best match first.
function plnFindBy(name,list,min=1){
  const q=_normM(String(name).replace(/^(?:my|the|a|an) /,""));if(!q)return[];const S=list.map(x=>{const n=_normM(x.name),w=n.split(" ");
    return{x,p:n===q?4:w.includes(q)||n.startsWith(q+" ")||q.startsWith(n+" ")||q.endsWith(" "+n)?3:q.length>2&&n.includes(q)?2:q.length>3&&merchantsSimilar(q,n)?1:0}}).filter(y=>y.p>=min),top=Math.max(0,...S.map(y=>y.p));
  return S.filter(y=>y.p===top).map(y=>y.x);
}
function plnCmdThings(d,S){
  const T=(k,L,nm,more)=>(L||[]).map(raw=>({k,raw,name:nm(raw),...(more?more(raw):{})}));
  return{rec:T("rec",d.recurring,r=>planRecLabel({r})),bill:T("bill",d.bills,b=>b.name),pot:T("pot",d.savingsPots,p=>p.name),goal:T("goal",d.goals,g=>g.name),acc:T("acc",d.accounts,a=>a.name),card:T("card",(d.cards||[]).filter(x=>x.type==="credit"),x=>x.name),
    plan:T("plan",savAutoOf(d).plans,p=>(savPotOf(d,p.potId)||{}).name||"Saving"),person:T("person",d.ledger,p=>p.name),inv:T("inv",(d.investments||[]).filter(x=>x.sip&&x.sip.enabled),x=>x.name),
    line:plnLines(d,S.F).rows.map(l=>({k:"line",raw:l,name:l.label}))};
}
// A budget line by its own name, or by the name of a category inside it ("shopping", "food").
function plnFindLine(d,S,T,name){
  const q=name.replace(/ (?:budget|plan)$/,""),a=plnFindBy(q,T.line);if(a.length)return a.slice(0,1);
  const cs=plnFindBy(q,ceAll().map(x=>({id:x.id,name:x.label})));let id=cs.length?cs[0].id:null;if(!id)for(const[cid,kw]of VOICE_KW)if(kw.includes(q)){id=cid;break}
  const l=id&&T.line.find(x=>x.raw.id===plLineKey(S.C.bm,id));return l?[l]:[];
}
function plnCmd(d,S,text,now=Date.now()){
  const cu=d.currency,m=n=>fm(n,cu),out=[],raw0=String(text||"").trim(),T=plnCmdThings(d,S),mk=S.C.mk,E=d.expenses||[];
  let s=_vFold(raw0.replace(/(\d),(?=\d)/g,"$1").replace(/[₹]|\brs\.?\s*(?=\d)/gi," ")).toLowerCase().replace(/[.!?]+$/,"").replace(/\s+/g," ").trim();
  s=s.replace(/(\d+(?:\.\d+)?) ?k\b/g,(_,n)=>String(n*1e3)).replace(/(\d+(?:\.\d+)?) ?(?:l|lakhs?|lac)\b/g,(_,n)=>String(n*1e5)).replace(/^(?:please|i|i've|have) /,"").replace(/ rupees?\b/g,"");
  if(!s)return out;
  const put=(t0,s0,ic,col,patch)=>out.push({t:t0,s:s0,ic,col,patch}),no=x=>out.push({no:x}),spec=x=>PLN_KIND[x.k](d,x.raw,{S}),N="(\\d+(?:\\.\\d+)?)";let x;
  const L={rec:["Recurring","repeat","lv"],bill:["Bills","zap","gd"],pot:["Savings","piggy","mt"],plan:["Automatic saving","piggy","mt"],goal:["Goals","target","lv"],inv:["Investments","trend","mt"],
    card:["Cards","card","co"],acc:["Accounts","wallet","ac"],line:["Budget","chart","gd"],person:["Lending","handshake","gd"]};
  const find=(name,ks)=>{for(const k of ks){const r=plnFindBy(name,T[k]);if(r.length)return r}return[]},all=(name,ks,min)=>plnFindBy(name,ks.flatMap(k=>T[k]),min);
  // a note for the board
  if((x=raw0.match(/^(?:note|remind me)[:,]?\s+(?:to\s+)?(.+)$/i))){put("Note: "+plnCap(x[1]),"On the Dashboard whiteboard","pencil","gd",()=>plnNotePut(d,plnNoteNew(plnCap(x[1]))));return out}
  // rename a to b
  if((x=raw0.match(/^(?:rename|call)\s+(.+?)\s+(?:to|as)\s+(.+)$/i))){const nm=x[2].trim();
    for(const y of all(x[1],["rec","bill","pot","goal","acc","person"]))put(`Rename ${y.name} to ${nm}`,L[y.k][0],L[y.k][1],L[y.k][2],()=>plnPut(d,PLN_RAWF[y.k],y.raw.id,y.k==="rec"?{merchant:nm}:{name:nm}));return out}
  // skip, pause, start again, stop
  if((x=s.match(/^(?:skip|leave out) (.+?)(?: this month| this time| once| bill)*$/))){
    for(const r of plnFindBy(x[1],S.F.due.filter(r=>r.kind==="rec"&&r.src.r||r.kind==="bill"||r.item)).slice(0,1))put(`Skip ${r.name} on ${plnD(r.ts)}`,`${m(r.amount)} stays with you`,"skip","gd",()=>plnSkip(d,r,true,mk));
    if(!out.length)for(const y of plnFindBy(x[1],T.rec).slice(0,1)){const a=spec(y).acts.find(z=>z.l.startsWith("Skip "));if(a)put(`Skip ${y.name} on ${plnD(y.raw.nextDate)}`,`${m(y.raw.amount)} stays with you`,"skip","gd",()=>a.patch())}
    if(!out.length)no("Nothing with that name is due.");return out}
  if((x=s.match(/^(pause|hold|resume|restart|unpause|start again|stop|cancel|delete|remove) (.+?)(?: bill| from now on)?$/))){const v=x[1],want=/^(pause|hold)$/.test(v)?"Pause":/^(resume|restart|unpause|start again)$/.test(v)?"Start again":null;
    for(const y of all(x[2],want?["rec","plan"]:["rec","bill","plan","goal","inv"])){const sp=spec(y),a=want?sp.acts.find(z=>z.l===want):sp.dels[0];if(!a)continue;
      put(want?`${want==="Pause"?"Pause":"Start"} ${y.name}${want==="Pause"?"":" again"}`:y.k==="rec"||y.k==="plan"?`Stop ${y.name}`:`Delete ${y.name}`,a.sub||`${L[y.k][0]}, ${m(y.raw.amount||0)}`,want==="Pause"?"pause":want?"repeat":"bin",want?"gd":"co",()=>a.patch())}
    return out}
  // move between budget lines, pots and accounts
  if((x=s.match(new RegExp(`^(?:move|transfer|shift) ${N} from (.+?) to (.+)$`)))){const a=+x[1],P=q=>find(q,["pot"])[0],A=q=>find(q,["acc"])[0],pf=P(x[2]),pt=P(x[3]),af=A(x[2]),at=A(x[3]);
    const dep=(pot,acc,kind)=>put(kind==="deposit"?`Move ${m(a)} to ${pot.name}`:`Take ${m(a)} out of ${pot.name}`,kind==="deposit"?`From ${acc.name}`:`Into ${acc.name}`,"piggy","mt",()=>plnPotMove(d,{potId:pot.raw.id,accountId:acc.raw.id,amount:a,date:now,note:null,kind}));
    if(af&&pt)dep(pt,af,"deposit");else if(pf&&at)dep(pf,at,"withdraw");
    else if(af&&at&&af.raw.id!==at.raw.id)put(`Move ${m(a)} to ${at.name}`,`From ${af.name}`,"wallet","ac",()=>{const tid=uid(),b={amount:_r2(a),currency:cu,category:"other",date:now,source:"planner",transferId:tid};
      return{expenses:plnSort([{...b,id:"to_"+tid,type:"transfer-out",accountId:af.raw.id,merchant:"To "+at.raw.name},{...b,id:"ti_"+tid,type:"transfer-in",accountId:at.raw.id,merchant:"From "+af.raw.name},...E])}});
    else{const f=plnFindLine(d,S,T,x[2])[0],g=plnFindLine(d,S,T,x[3])[0];if(f&&g&&f.raw.id!==g.raw.id&&f.raw.plan<a)no(`${f.name} has only ${m(f.raw.plan)} planned this month.`);
      else if(f&&g&&f.raw.id!==g.raw.id)put(`Move ${m(a)} of budget to ${g.name}`,`${f.name}: ${m(f.raw.plan)} → ${m(f.raw.plan-a)}`,"chart","gd",()=>plaMoveLine(d,mk,f.raw.id,g.raw.id,a))}
    return out}
  // lending
  const who=n=>{const p=find(n,["person"])[0];return{personId:p?p.raw.id:"",name:plnCap(p?p.name:n)}},
    lend=(n,kind,a,D)=>{const w=who(n),lab={gave:`You gave ${w.name} ${m(a)}`,got:`${w.name} gave you back ${m(a)}`,borrow:`You borrowed ${m(a)} from ${w.name}`,repaid:`You paid back ${w.name} ${m(a)}`}[kind];
    const sp=PLN_KIND.lent(d,null,{});put(lab,w.personId?"Lending":"Lending, new person","handshake","gd",()=>sp.save({...sp.init,...w,kind,amount:a,date:tsToYMD(D.ts||now),note:""}))};
  const D0=plnCmdDate(s,now),r0=D0.rest;
  if((x=r0.match(new RegExp(`^(?:gave|lent|given) ${N} to (.+)$`)))){lend(x[2],"gave",+x[1],D0);return out}
  if((x=r0.match(new RegExp(`^(?:gave|lent) ([a-z][a-z ]*?) ${N}$`)))){lend(x[1],"gave",+x[2],D0);return out}
  if((x=r0.match(new RegExp(`^(?:borrowed|took) ${N} from (.+)$`)))&&(!find(x[2],["pot"]).length)){lend(x[2],"borrow",+x[1],D0);return out}
  if((x=r0.match(new RegExp(`^(?:got|received) (?:back )?${N} (?:back )?from (.+)$`)))&&(/ back /.test(" "+r0+" ")||find(x[2],["person"]).length)){lend(x[2],"got",+x[1],D0);return out}
  if((x=r0.match(new RegExp(`^(?:paid|gave) back ${N} to (.+)$`)))||(x=r0.match(new RegExp(`^returned ${N} to (.+)$`)))){lend(x[2],"repaid",+x[1],D0);return out}
  // into and out of a pot or a goal
  if((x=r0.match(new RegExp(`^(?:save|put|add|deposit|saved) ${N} (?:to|in|into|for|towards) (.+?)(?: pot| goal| savings)?$`)))||(x=r0.match(new RegExp(`^(?:take|withdraw|took|use) ${N} (?:out )?(?:from|of) (.+?)(?: pot| savings)?$`)))){
    const inn=/^(save|put|add|deposit|saved)/.test(r0),a=+x[1],p=find(x[2],["pot"])[0],g=inn&&find(x[2],["goal"])[0];
    if(p){const acc=plaAcc(d,p.raw.accountId);put(inn?`Save ${m(a)} to ${p.name}`:`Take ${m(a)} out of ${p.name}`,`${inn?"From":"Into"} ${((d.accounts||[]).find(y=>y.id===acc)||{}).name||"your account"}`,"piggy","mt",
      ()=>plnPotMove(d,{potId:p.raw.id,accountId:acc,amount:a,date:D0.ts||now,note:null,kind:inn?"deposit":"withdraw"}));return out}
    if(g){put(`Add ${m(a)} to ${g.name}`,`${m(g.raw.currentBalance||0)} → ${m((g.raw.currentBalance||0)+a)}`,"target","lv",()=>plnPut(d,"goals",g.raw.id,{currentBalance:_r2((g.raw.currentBalance||0)+a)}));return out}}
  // paid something that is due
  const KD={bill:"Bill",emi:"Loan EMI",card:"Card bill",rec:"Recurring",ue:"Planned expense"},dueOf=q=>plnFindBy(q,S.F.due.filter(r=>!r.est&&(["bill","ue","emi","card"].includes(r.kind)||(r.kind==="rec"&&r.src.r))).map(r=>({...r,name:r.name.replace(/ (EMI|bill)$/,"")})),2)[0];
  const paid=(r,n)=>{const a=n||r.amount,date=D0.ts||now,acc=plaAcc(d);put(`${r.name} paid, ${m(a)}`,`${KD[r.kind]} due ${plnD(r.ts)}`,"check","mt",()=>r.kind==="emi"?lnPayPatch(d,r.src.L,{n:r.src.n,date,amount:a},plaLoanAcc(d,r.src.L,{acc}),null)
    :r.kind==="card"?plnCardPay(d,{cardId:r.src.id,accountId:acc,amount:a,date}):plnDone(d,{...r},{amount:a,date}))};
  if((x=r0.match(new RegExp(`^(?:paid|pay|done|mark|clear|cleared) (?:the |my )?(.+?)(?: bill| emi)?(?: (?:as )?(?:paid|done))?(?: ${N})?$`)))){const r=dueOf(x[1]);if(r){paid(r,+x[2]||0);return out}
    const y=!x[2]&&!/\d/.test(x[1])&&all(x[1],["rec","bill"],2)[0];if(y){no(`${y.name} has nothing left to pay this month.`);return out}}
  // a new amount for something you already have
  const per=(r0.match(/ (?:a|per|every|each) (day|week|fortnight|month|quarter|year)\b/)||[])[1],once=/ (?:only )?(?:this time|just once|this once)$/.test(r0),
    r1=r0.replace(/ (?:a|per|every|each) (?:day|week|fortnight|month|quarter|year)\b/,"").replace(/ (?:only )?(?:this time|just once|this once|from now on|from now)$/,"").trim();
  if((x=r1.match(new RegExp(`^(?:change |set |make |update |increase |reduce |raise )?(?:my |the )?(.+?) (?:is now|is|to|now|=|costs|becomes|went up to|came down to|will be) ${N}$`)))||(once&&(x=r1.match(new RegExp(`^(.+?) ${N}$`))))||(x=r1.match(new RegExp(`^(?:set |change |plan )?(?:my |the )?(.+? (?:budget|plan)) ${N}$`)))){const a=+x[2],
    nm=x[1].replace(/ (?:bill|sip|saving|savings)$/,""),bud=/ (?:budget|plan)$/.test(x[1]);
    const go=y=>{const sp=spec(y),was=y.k==="line"?y.raw.plan:y.k==="inv"?y.raw.sip.amount:y.k==="goal"?y.raw.target:y.raw.amount,
      v={...sp.init,...(y.k==="inv"?{sipAmt:a}:y.k==="goal"?{target:a}:{amount:a}),...(y.k==="rec"?{scope:once?"one":"all"}:{}),...(per&&y.k==="rec"?{frequency:PLN_PERIOD[per]}:{}),
      ...(per&&y.k==="plan"?{freq:PLN_PERIOD[per]}:{})};
      const w=y.k==="line"?`${plaMon(S.from)} budget`:y.k==="goal"?"Goal":y.k==="inv"?"SIP each month":L[y.k][0];put(`${y.name}: ${was?m(was):"no plan"} → ${m(a)}`,once&&y.k==="rec"?`Only for ${plnD(y.raw.nextDate)}`:w,L[y.k][1],L[y.k][2],()=>sp.save(v))};
    const hit=bud?plnFindLine(d,S,T,x[1]):all(nm,["rec","bill","plan","inv"]);(hit.length?hit:all(nm,["goal"])).forEach(go);if(!hit.length&&!bud&&!out.length)plnFindLine(d,S,T,nm).forEach(go);if(out.length)return out}
  // "rent 18,000 every month" or "electricity 1,800" when you already have one: offer to change it too
  if((x=!/^(?:add|new|spent|paid|bought|got|received)\b/.test(r1)&&!(D0.ts&&!D0.bare)&&r1.match(new RegExp(`^(.+?) ${N}$`)))){const a=+x[2],r=!per&&dueOf(x[1]);if(r)paid(r,a);
    for(const y of all(x[1],["rec","bill"],3)){const sp=spec(y);if(a!==y.raw.amount)put(`${y.name}: ${m(y.raw.amount)} → ${m(a)}`,L[y.k][0]+", from now on",L[y.k][1],L[y.k][2],()=>sp.save({...sp.init,amount:a}))}}
  // new repeating expense or bill
  const isBill=/^(?:add |new )?bill | bill\b/.test(r1)&&!/^(?:spent|paid|bought)/.test(r1);
  if((per||isBill)&&(x=r1.match(new RegExp(`^(?:add |new |start )?(?:bill )?(.+?)(?: bill)?(?: of| for| is|:)? ${N}$`)))&&!/^(?:spent|paid|bought|got|received)\b/.test(r1)){const name=plnCap(x[1]),a=+x[2],
    g=(parseVoiceSeg(r1,now)||{}).category||"other",k=isBill&&(!per||per==="month")?"bill":"rec",sp=PLN_KIND[k](d,null,{S});
    let ts=D0.ts||now;if(plnDay0(ts)<plnDay0(now)&&k==="rec")ts=savNext(plnDay0(ts),PLN_PERIOD[per],D0.day);const f=k==="rec"?(FQ.find(y=>y.id===PLN_PERIOD[per])||{}).label:"Every month";
    put(`Add ${name}, ${m(a)}`,k==="bill"?`Bill, due on the ${plnOrd(Math.min(28,new Date(ts).getDate()))}`:`${f}, from ${plnD(ts)}`,L[k][1],L[k][2],
      ()=>sp.save({...sp.init,name,amount:a,category:g,...(k==="rec"?{frequency:PLN_PERIOD[per],date:tsToYMD(ts)}:{dueDay:String(new Date(ts).getDate())})}));return out}
  // something planned for a later day
  if(D0.ts&&plnDay0(D0.ts)>plnDay0(now)&&!/^(?:spent|bought)\b/.test(r0)&&(x=r1.match(new RegExp(`^(?:add |plan |pay )?(.+?)(?: of| for)? ${N}$`))||(r1.match(new RegExp(`^(?:add |plan |pay )?${N} (?:for |on )?(.+)$`))||[]).length&&r1.match(new RegExp(`^(?:add |plan |pay )?${N} (?:for |on )?(.+)$`)))){
    const num=/^\d/.test(x[1]),a=+(num?x[1]:x[2]),name=plnCap(num?x[2]:x[1]),g=parseVoiceSeg(r1,now)||{},inc=g.kind==="income"||/\b(bonus|salary|refund|income|interest)\b/.test(name.toLowerCase()),sp=PLN_KIND.once(d,null,{once:inc?"income":"ue"});
    put(`Plan ${name}, ${m(a)}`,`${inc?"Expected":"Planned"} on ${plnD(D0.ts)}`,"cal","ac",()=>sp.save({...sp.init,name,amount:a,date:tsToYMD(D0.ts),category:inc&&g.kind!=="income"?"salary":g.category||(inc?"salary":"other")}));return out}
  // spending or income, one or several
  const V=parseVoiceLocal(raw0.replace(/(\d),(?=\d)/g,"$1").replace(/(\d+(?:\.\d+)?) ?k\b/gi,(_,n)=>String(n*1e3))).filter(v=>v.amount>0);
  if(V.length&&/[a-z]/i.test(raw0.replace(/\brs\b/gi,""))){const nm=v=>{if(v.merchant){const i=raw0.toLowerCase().indexOf(v.merchant.toLowerCase());
    return i<0?v.merchant:plnCap(raw0.slice(i,i+v.merchant.length))}const w=V.length===1&&r0.replace(new RegExp(N),"").replace(/^(?:spent|paid|bought|add|got|received|earned)\b/,
    "").replace(/\b(?:on|for|in|at|from|of|the|my|a)\b/g," ").replace(/\s+/g," ").trim();return w?plnCap(w):(co(v.category)||{}).label||""};
    const a0=plaAcc(d);let cur=null;const sum=V.reduce((q,v)=>q+(v.kind==="income"?v.amount:-v.amount),0);
    put(V.length===1?`${V[0].kind==="income"?"Income":"Spent"} ${m(V[0].amount)}: ${nm(V[0])}`:`${V.length} entries, ${m(Math.abs(sum))}`,
      V.map(v=>`${(co(v.category)||{}).label||"Other"}${V.length>1?" "+m(v.amount):""}`).join(", ")+` · ${plnD(D0.ts||V[0].date)}`,V[0].kind==="income"?"briefcase":"receipt",V[0].kind==="income"?"mt":"cr",
      ()=>{cur=d;let p=null;for(const v of V){const sp=plnTxSpec(cur,null,{},v.kind==="income");p=sp.save({...sp.init,name:nm(v),amount:v.amount,category:v.category,date:tsToYMD(D0.ts||v.date),pay:"acc:"+a0});cur={...cur,...p}}return p})}
  return out;
}
// Type it, check what it would do, save it.
function PlnCmdSheet({S,data,persist,onClose,q0}){
  const[q,sQ]=useState(q0||""),[done,sDone]=useState([]),cu=data.currency,R=useMemo(()=>{try{return plnCmd(data,S,q)}catch(e){return[]}},[q,data,S]);
  const eff=useMemo(()=>R.slice(0,6).map(x=>{if(x.no)return null;try{const p=x.patch();if(!p)return null;return{p,end:plnFlow({...data,...p},S.from,S.to).end}}catch(e){return null}}),[R]),a=S.F.end,ok=R.slice(0,6).map((x,i)=>({x,e:eff[i]})).filter(y=>y.e);
  const mon=plaMon(S.from),save=y=>{persist(y.e.p);sDone(l=>[y.x.t,...l].slice(0,5));sQ("")};
  return t(Sht,{onClose,children:o(Fragment,{children:[t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,marginBottom:12},children:"Tell the planner"}),
    t("input",{value:q,autoFocus:true,"aria-label":"Command",enterKeyHint:"done",placeholder:"gym is now 2,000 a month",onChange:e=>sQ(e.target.value),onKeyDown:e=>{if(e.key==="Enter"&&ok.length===1)save(ok[0])},style:{...savInp(),fontSize:17,minHeight:54}}),
    ...ok.map(y=>o("div",{key:y.x.t+y.x.s,"data-cmd":"1",style:{border:`1px solid ${c.ac}66`,background:c.ac+"14",borderRadius:16,padding:14,marginTop:12},children:[
      o("div",{className:"f ia",style:{gap:12},children:[t(PlnIcon,{v:{ic:y.x.ic,col:y.x.col},size:40}),o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,lineHeight:1.3},children:y.x.t}),t("div",{style:{fontSize:13,color:c.td,marginTop:2},children:y.x.s})]})]}),
      Math.abs(y.e.end-a)>=1&&t("div",{style:{fontSize:13,color:c.td,marginTop:10},children:`${mon} ends with ${fm(Math.round(a),cu)} → ${fm(Math.round(y.e.end),cu)}`}),
      t("button",{onClick:()=>save(y),className:"w100 act98 tr",style:{marginTop:12,minHeight:46,borderRadius:12,border:"none",fontSize:15,fontWeight:600,background:c.ac,color:c.onAc||fgOn(c.ac)},children:"Yes, save it"})]})),
    q.trim().length>3&&!ok.length&&plaSay((R.find(x=>x.no)||{}).no||"I don't understand that yet. Try one of the examples below."),
    done.length>0&&!q&&o("div",{style:{marginTop:14},children:done.map((x,i)=>o("div",{key:i,className:"f ia",style:{gap:8,fontSize:15,padding:"6px 0",color:c.tx},children:[t(PLN_IC.check.I,{size:18,color:c.mt}),"Saved: "+x]}))}),
    !ok.length&&o(Fragment,{children:[savLab("You can type"),t("div",{className:"f fw",style:{gap:8},children:PLN_CMD_EX.map(x=>t("button",{key:x,onClick:()=>sQ(x),className:"act95 tr tl",
      style:{minHeight:40,padding:"9px 13px",borderRadius:12,border:"none",background:c.sf2,color:c.tx,fontSize:13},children:x}))})]}),
    t("div",{style:{fontSize:13,color:c.tm,marginTop:14},children:"Nothing is saved until you tap Yes. You can undo it from Changes."})]})});
}
