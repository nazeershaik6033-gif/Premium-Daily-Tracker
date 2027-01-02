// === iPhone widget: numbers, layout and script ===
// Apple gives web apps no widget of their own, so the free app Scriptable shows one. The tracker hands it a
// small packet of numbers (wgPack) in a link that opens on the phone; nothing goes online.
// wgTree lays the widget out as plain data, and is used twice: by the preview in the tracker, and inside the
// script the user pastes into Scriptable (wgScript copies its source). So it must use only its own arguments.
// data.widget = { tools: null (by itself) | [keys], hero, med, off: [kinds not listed], sent, copied }
const WG_NAME="Tracker Widget";
const WG_HERO={safe:"Safe to spend today",left:"Left this month",spent:"Spent this month"};
const WG_MED={turn:"Takes turns",today:"Today",tools:"My tools"};
const WG_KINDS={loanTracker:"Loan EMIs",cards:"Card bills",bills:"Bills",recurring:"Recurring expenses",upcomingExp:"Planned expenses",investments:"SIPs",savings:"Recurring savings",stats:"Salary coming in"};
const wgOf=d=>{const w=d.widget||{};return{tools:null,hero:"safe",med:"turn",off:["stats"],sent:0,copied:false,...w}};

// Every tool a tile can show. f returns null when there is nothing to show, else
// { v: money | x: text, s: line below, d: day it is due, t: "bad" | "warn" | "good" }.
const WG_TOOLS={
  cards:{l:"Cards due",f:d=>{const L=(d.cards||[]).filter(x=>x.type==="credit"&&!x.isExternal).map(x=>cc(x,d.expenses||[])).filter(x=>x.outstanding>0).sort((a,b)=>a.dueDate-b.dueDate);
    return L.length?{v:L.reduce((a,x)=>a+x.outstanding,0),d:L[0].dueDate,t:"warn"}:(d.cards||[]).length?{v:0,s:"All paid",t:"good"}:null}},
  loans:{l:"Loan EMI",f:d=>{const L=(d.loanTracker||[]).filter(x=>x.direction!=="lent").map(x=>loanState(x)).filter(x=>!x.closed),late=L.flatMap(x=>x.overdue),next=L.map(x=>x.next).filter(Boolean).sort((a,b)=>a.due-b.due)[0];
    return late.length?{v:late.reduce((a,x)=>a+x.emi,0),s:late.length+" overdue",t:"bad"}:next?{v:next.emi,d:next.due,t:"warn"}:null}},
  diary:{l:"Owed to you",f:d=>{const L=(d.ledger||[]).map(p=>(p.entries||[]).reduce((s,e)=>s+(e.kind==="gave"||e.kind==="repaid"?1:-1)*(+e.amount||0),0)).filter(x=>x>.5);
    return L.length?{v:L.reduce((a,x)=>a+x,0),s:L.length+(L.length===1?" person":" people"),t:"good"}:null}},
  groceries:{l:"Groceries",f:d=>{const B=gsBudget(d,(d.expenses||[]).filter(e=>grocIsExp(e)),Date.now());
    return B.limit?B.left<0?{v:-B.left,s:"over budget",t:"bad"}:{v:B.left,s:"left"}:B.spent?{v:B.spent,s:"this month"}:null}},
  goals:{l:"Goals",f:d=>{const L=(d.goals||[]).filter(g=>g.target>0),n=L.filter(g=>(g.currentBalance||0)>=g.target).length;if(!L.length)return null;
    const has=L.reduce((a,g)=>a+Math.min(g.target,Math.max(0,g.currentBalance||0)),0),all=L.reduce((a,g)=>a+g.target,0);return{x:Math.floor(has/all*100)+"%",s:`${n} of ${L.length} done`}}},
  photos:{l:"To check",f:d=>{const n=phOf(d).items.length;return n?{x:String(n),s:n===1?"photo":"photos",t:"warn"}:null}},
  bank:{l:"Bank, cash",view:"accounts",I:()=>IcLandmark,f:d=>{const L=(d.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type));return L.length?{v:L.reduce((a,x)=>a+ab(x,d.expenses||[],d.openingBalances),0),s:L.length+(L.length===1?" account":" accounts")}:null}},
  summary:{l:"Spent",f:d=>{const r=sumRange(d,"month");return{v:sumSpend(d.expenses||[],r.s,Math.min(r.e,Date.now()+1)).spent,s:"this month"}}},
  budget:{l:"Left",f:d=>{const r=sumRange(d,"month"),s=safeTodayOf(d,r.s,r.e);return s?s.available<0?{v:-s.available,s:"over this month",t:"bad"}:{v:s.available,s:"this month"}:null}},
  bills:{l:"Bills",f:d=>{const L=sumUpcoming(d,30).filter(x=>x.view==="bills");return L.length?{v:L.reduce((a,x)=>a-x.amt,0),d:L[0].ts,t:"warn"}:null}},
  subs:{l:"Recurring",f:d=>{const L=(d.recurring||[]).filter(r=>!r.stopped);return L.length?{v:L.reduce((a,r)=>a+r.amount*(MX[r.frequency]||1),0),s:"a month"}:null}},
  savings:{l:"Savings",f:d=>{const n=(d.savingsPots||[]).length;return n?{v:savTotal(d.savingsPots,d.expenses||[]),s:n+(n===1?" pot":" pots")}:null}},
  netWorth:{l:"Net worth",f:d=>{const N=nwPrefill(d),sm=L=>L.reduce((a,x)=>a+(+x.amount||0),0);return N.assets.length||N.liabilities.length?{v:sm(N.assets)-sm(N.liabilities),s:"today"}:null}},
  salary:{l:"Salary",f:d=>{const s=psLive(psOf(d))[0];return s?{v:psTotals(s).net,s:psMon(s.ym)}:null}},
  refunds:{l:"Refunds",f:d=>{const L=(d.expenses||[]).filter(e=>e.type==="expense"&&e.refundPending&&!e.reimbursedBy);return L.length?{v:L.reduce((a,e)=>a+(e.refundPending.amount||0),0),s:L.length+" waiting"}:null}},
  reimb:{l:"Reimburse",f:d=>{const L=(d.expenses||[]).filter(e=>e.type==="expense"&&e.reimbursable&&!e.reimbursedBy);return L.length?{v:L.reduce((a,e)=>a+e.amount,0),s:L.length+" waiting"}:null}}
};
const wgIcon=k=>(WG_TOOLS[k].I||HOME_SC[k].I)();
const wgTool=(d,k)=>{try{return WG_TOOLS[k].f(d)}catch(e){return null}};
// How often each Home circle is opened on this phone: what "by itself" goes by.
const WG_USE_K="etp-wg-use",wgUse=()=>{try{return JSON.parse(localStorage.getItem(WG_USE_K))||{}}catch(e){return{}}};
const wgUsed=k=>{if(!WG_TOOLS[k])return;try{const u=wgUse();u[k]=(u[k]||0)+1;localStorage.setItem(WG_USE_K,JSON.stringify(u))}catch(e){}};
// The six tiles: your own pick, or overdue ones first, then the tools you open most.
function wgKeys(d){
  const W=wgOf(d);if(W.tools)return W.tools.filter(k=>WG_TOOLS[k]).slice(0,6);
  const u=wgUse(),all=Object.keys(WG_TOOLS).map((k,i)=>({k,i,r:wgTool(d,k),u:u[k]||0}));
  return all.filter(x=>x.r).sort((a,b)=>(b.r.t==="bad")-(a.r.t==="bad")||b.u-a.u||a.i-b.i).slice(0,6).map(x=>x.k);
}
// Short money for a tile or a line: whole rupees, and Cr only when it would not fit.
const wgMoney=(v,cu)=>{const n=Math.round(+v||0);return(n<0?"−":"")+(Math.abs(n)>=1e7?fs(Math.abs(n),cu):fm(Math.abs(n),cu))};
function wgPack(d){
  const W=wgOf(d),cu=d.currency||"₹",now=Date.now(),t0=ds(now),r=sumRange(d,"month"),s=sumTry(()=>safeTodayOf(d,r.s,r.e),null),X=d.expenses||[];
  const late=(d.loanTracker||[]).filter(L=>L.direction!=="lent").flatMap(L=>{const st=sumTry(()=>loanState(L),null);return st&&!st.closed?st.overdue.map(x=>({ts:lnDay(x.due),amt:-x.emi,label:(L.lender||"Loan")+" EMI",view:"loanTracker",late:1})):[]});
  const lateKey=new Set(late.map(x=>x.ts+x.label));
  const ev=[...late,...sumUpcoming(d,40).filter(x=>!lateKey.has(x.ts+x.label))].filter(x=>!W.off.includes(x.view)).slice(0,14);
  return{v:1,t:now,cu,loc:numLoc(cu),hero:W.hero,med:W.med,end:r.e,
    left:s?Math.round(s.available):null,inc:s?Math.round(s.income+s.special):0,spent:Math.round(sumSpend(X,r.s,now+1).spent),
    day:[[t0,Math.round(sumSpend(X,t0,now+1).spent)],[ds(t0-432e5),Math.round(sumSpend(X,ds(t0-432e5),t0).spent)]],
    ev:ev.map(x=>[x.ts,x.label.slice(0,26),Math.round(x.amt),x.late||0]),
    tools:wgKeys(d).map(k=>{const q=wgTool(d,k);return{l:WG_TOOLS[k].l,x:q?q.x||wgMoney(q.v,cu):"–",s:q?q.s||"":"Nothing yet",d:q&&q.d||0,c:q&&q.t||""}})};
}
const wgLink=d=>`scriptable:///run/${encodeURIComponent(WG_NAME)}?data=${encodeURIComponent(JSON.stringify(wgPack(d)))}`;

// The layout, as plain boxes: {k:"col"|"row", ch, gap, pad:[y,x], w, h, bg, r} · {k:"t", s, z, b, c} · {k:"sp", n}.
// D = packet, fam = small|medium|large, now = ms, W/H = the widget's size, mode = turn|today|tools.
function wgTree(D,fam,now,W,H,mode){
  const C={bg:"#161A2E",tile:"#232947",tx:"#F2F4FB",mut:"#AEB5CF",bad:"#FF9AA0",warn:"#FFC46B",good:"#5BD69A",on:"#FFFFFF",on2:"#FFFFFFE0",G:["#4E66E8","#6A4BE0","#9A3FBE"]};
  const T=(s,z,c,b)=>({k:"t",s:String(s),z,c,b:b||5}),sp=n=>({k:"sp",n}),row=(ch,p)=>({k:"row",ch,...p}),col=(ch,p)=>({k:"col",ch,...p});
  const d0=ts=>{const d=new Date(ts);d.setHours(0,0,0,0);return d.getTime()},t0=d0(now),days=ts=>Math.round((d0(ts)-t0)/864e5);
  const m=v=>{const n=Math.round(Math.abs(v));return(v<0?"−":"")+D.cu+(n>=1e7?(n/1e7).toFixed(1)+"Cr":n.toLocaleString(D.loc))};
  const when=ts=>{const n=days(ts);return n<0?-n+(n===-1?" day late":" days late"):n===0?"today":n===1?"tomorrow":"in "+n+" days"};
  const short=x=>x[3]?"late":days(x[0])===0?"today":days(x[0])+" d";
  const old=days(D.t),as=old<0?(old===-1?"Updated yesterday":`Updated ${-old} days ago`):"As of "+new Date(D.t).toLocaleTimeString("en-IN",{hour:"numeric",minute:"2-digit"});
  // Days pass by themselves: what was due and is now past drops out, unless it was already overdue.
  const ev=D.ev.filter(x=>x[3]||x[0]>=t0),over=now>=D.end,dl=Math.max(1,Math.ceil((D.end-now)/864e5));
  const has=D.left!=null&&!over,kind=has?D.hero:"spent",neg=has&&D.left<0;
  const big=over?"–":kind==="spent"?m(D.spent):kind==="left"?m(D.left):m(Math.max(0,D.left)/dl);
  const name=over?"New month":kind==="spent"?"Spent this month":kind==="left"?"Left this month":"Safe today";
  const used=has&&D.inc>0?Math.min(1,Math.max(0,(D.inc-D.left)/D.inc)):0;
  const yd=(D.day.find(x=>days(x[0])===-1)||[])[1],td=(D.day.find(x=>x[0]===t0)||[])[1];
  const bar=w=>row([...(used>0?[col([],{w:Math.max(6,Math.round(w*used)),h:6,bg:C.on,r:3})]:[]),sp()],{w,h:6,bg:"#FFFFFF4D",r:3});
  const facts=[over?"Tap Update widget":!has?`${dl} days to go`:neg?`Over by ${m(-D.left)}`:kind==="left"?`${m(D.left/dl)} a day · ${dl} d`:`${m(D.left)} left · ${dl} d`,
    !over&&kind!=="spent"&&`Spent ${m(D.spent)}`,yd!=null?`Yesterday ${m(yd)}`:td!=null&&`Today ${m(td)}`].filter(Boolean);
  const hero=w=>[T(name,13,C.on2,6),T(big,big.length>8?24:30,C.on,7),sp(4),...(has&&D.inc>0?[bar(w),sp(6)]:[])];
  const line=(x,w,a,b)=>row([T(x[1],13,a,6),sp(5),sp(),T((x[2]>0?"+":"")+m(Math.abs(x[2])),13,b,7),sp(5),T(short(x),12,x[3]?"#FFD2D6":a,5)],{w,h:20});
  const none=c=>T("Nothing due soon",13,c);
  const tiles=(w,h)=>{const g=8,tw=Math.floor((w-2*g)/3),L=D.tools,one=q=>{const s=q.d?when(q.d):q.s,bad=q.d&&days(q.d)<0;
      return col([sp(),T(q.l,12,C.mut),T(q.x,q.x.length>8?14:17,C.tx,7),T(s,12,bad?C.bad:C[q.c]||C.mut),sp()],{w:tw,h,bg:C.tile,r:12,pad:[3,10]})};
    const r=a=>row(a.flatMap((q,i)=>i?[sp(g),one(q)]:[one(q)]).concat(a.length<3?[sp()]:[]),{w});
    return L.length>3?[r(L.slice(0,3)),sp(g),r(L.slice(3,6))]:L.length?[r(L)]:[T("No tools chosen",13,C.mut)]};
  if(fam==="small"){const w=W-28,x=ev[0];return{bg:C.G,pad:[13,14],ch:[...hero(w),T(facts[0],12,C.on2),sp(),...(x?[T(x[1],13,C.on,7),T(`${m(Math.abs(x[2]))} · ${x[3]?"late":when(x[0])}`,12,C.on2)]:[T(facts[1]||as,12,C.on2)])]}}
  if(fam==="large"){const w=W-24,hw=w-28,H2=hero(hw),th=54,top=106,n=Math.max(1,Math.floor((H-24-top-10-(D.tools.length>3?2*th+8:th)-10-18)/20));
    return{bg:C.bg,pad:[12,12],ch:[
      col([row([T(name,13,C.on2,6),sp(),T(as,12,C.on2)],{w:hw}),row([H2[1],sp(),T(facts[2]||"",12,C.on2)],{w:hw}),...H2.slice(2),row([T(facts[0],12,C.on2),sp(),T(facts[1]||"",12,C.on2)],{w:hw}),sp()],{w,h:top,bg:C.G,r:16,pad:[12,14]}),
      sp(10),...tiles(w,th),sp(10),T("Coming up",13,C.mut,6),...(ev.length?ev.slice(0,n).map(x=>line(x,w,C.mut,x[3]?C.bad:x[2]>0?C.good:C.tx)):[none(C.tx)]),sp()]}}
  // Medium shows one of the two. Taking turns, it changes every hour.
  const tools=mode==="tools"||(mode!=="today"&&Math.floor(now/36e5)%2===1);
  if(tools){const w=W-28,f=old<0?18:0,h=Math.floor((H-26-f-8)/2);return{bg:C.bg,pad:[13,14],part:"tools",ch:[...(f?[T(as,12,C.warn),sp(3)]:[]),...tiles(w,h),sp()]}}
  const w=W-30,a=Math.floor(w*.44),b=w-a-24;
  return{bg:C.G,pad:[14,15],part:"today",ch:[row([col([...hero(a),...facts.map(x=>T(x,12,C.on2)),sp()],{w:a,h:H-28}),sp(12),col([],{w:1,h:H-28,bg:"#FFFFFF40"}),sp(11),
    col([T("Coming up",13,C.on2,6),sp(3),...(ev.length?ev.slice(0,4).map(x=>line(x,b,C.on,C.on)):[none(C.on)]),sp(),T(as,12,C.on2)],{w:b,h:H-28})])]};
}

// What runs inside Scriptable. Never called in the tracker; only its source is copied, with wgTree's.
async function wgRun(NAME,tree){
  const files=FileManager.local(),file=files.joinPath(files.documentsDirectory(),"tracker-widget.json"),inW=config.runsInWidget;
  const say=async(a,b)=>{const x=new Alert();x.title=a;x.message=b;x.addAction("OK");await x.present()};
  const raw=(args.queryParameters||{}).data;
  if(raw){let D=null;for(const f of [x=>x,decodeURIComponent])if(!D)try{D=JSON.parse(f(raw))}catch(e){}
    if(!D||D.v!==1){await say("Not updated",D?"Copy the new script from your tracker into this one.":"The numbers did not arrive whole. Tap Update widget again.");return Script.complete()}
    files.writeString(file,JSON.stringify(D))}
  const D=files.fileExists(file)?JSON.parse(files.readString(file)):null;
  const hex=s=>new Color(s.slice(0,7),s.length>7?parseInt(s.slice(7),16)/255:1),now=Date.now(),w=new ListWidget();
  const fill=(x,bg)=>{if(Array.isArray(bg)){const g=new LinearGradient();g.colors=bg.map(hex);g.locations=bg.map((_,i)=>i/(bg.length-1));g.startPoint=new Point(0,0);g.endPoint=new Point(1,1);x.backgroundGradient=g}else if(bg)x.backgroundColor=hex(bg)};
  const text=(x,n)=>{const q=x.addText(n.s);q.font=n.b>6?Font.boldSystemFont(n.z):n.b>5?Font.semiboldSystemFont(n.z):Font.mediumSystemFont(n.z);q.textColor=hex(n.c);q.lineLimit=1;q.minimumScaleFactor=.6};
  const put=(x,n,wide)=>{
    if(n.k==="sp")return n.n==null?x.addSpacer():x.addSpacer(n.n);
    // A box of a set width centres what is narrower, so a text in a column gets a spacer after it.
    if(n.k==="t"){if(!wide)return text(x,n);const r=x.addStack();r.layoutHorizontally();text(r,n);r.addSpacer();return}
    const s=x.addStack();if(n.k==="row"){s.layoutHorizontally();s.centerAlignContent()}else s.layoutVertically();
    if(n.w||n.h)s.size=new Size(n.w||0,n.h||0);if(n.pad)s.setPadding(n.pad[0],n.pad[1],n.pad[0],n.pad[1]);
    if(n.r)s.cornerRadius=n.r;fill(s,n.bg);for(const y of n.ch)put(s,y,n.k==="col");
  };
  const show=fam=>{
    if(!D){fill(w,"#161A2E");text(w,{s:"Open your tracker",z:15,b:7,c:"#FFFFFF"});text(w,{s:"Tap Update widget",z:13,b:5,c:"#AEB5CF"});return}
    const sw=Math.min(Device.screenSize().width,Device.screenSize().height),sh=Math.max(Device.screenSize().width,Device.screenSize().height);
    const Z={320:[292,141,311],375:sh<700?[321,148,324]:[329,155,345],390:[338,158,354],393:[338,158,354],414:sh<800?[348,157,351]:[360,169,379],428:[364,170,382],430:[364,170,382]}[sw]||[Math.round(sw*.845),Math.round(sw*.39),Math.round(sw*.88)];
    const p=String(args.widgetParameter||"").trim().toLowerCase(),mode=p==="today"||p==="tools"||p==="turn"?p:D.med;
    const R=tree(D,fam,now,fam==="small"?Z[1]:Z[0],fam==="large"?Z[2]:Z[1],mode);
    fill(w,R.bg);w.setPadding(R.pad[0],R.pad[1],R.pad[0],R.pad[1]);for(const n of R.ch)put(w,n,true);
  };
  const fam=inW?config.widgetFamily:"large";
  if(/^accessory/.test(fam||""))text(w,{s:"Use a Home Screen widget",z:12,b:5,c:"#FFFFFF"});else show(fam==="small"||fam==="medium"?fam:"large");
  // Ask iOS for the next turn at the top of the hour; iOS decides the exact moment.
  w.refreshAfterDate=new Date(Math.floor(now/36e5)*36e5+36e5+3e4);
  if(inW)Script.setWidget(w);
  else{if(Script.name()!==NAME)await say("Rename this script",`Name it exactly "${NAME}", so your tracker can find it.`);if(D)await w.presentLarge();else await say("Script is ready","Now go back to your tracker and tap Update widget.")}
  Script.complete();
}
const wgScript=()=>`// ${WG_NAME}: made by your expense tracker. Keep the name "${WG_NAME}".\n${wgTree.toString()}\n${wgRun.toString()}\nawait wgRun(${JSON.stringify(WG_NAME)}, wgTree);\n`;
