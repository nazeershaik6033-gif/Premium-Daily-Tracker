// === CASHBACK RULES — per-card rates, exclusions, best card, billing cycles ===
// A card may carry, besides cashbackPct (default %) and cashbackCap (₹ per statement cycle):
//   cbOnline / cbOffline   % for online or in-store spends (null = use the default)
//   cbCats {catId: %}      a rate for a category (beats online/offline)
//   cbExcl [catId]         categories that earn nothing (fuel, rent, wallet loads…)
//   cbExclMerch [word]     merchants that earn nothing (matched as lower-case words)
// An expense may carry channel: "online" | "offline"; without it the merchant and category decide.

const CB_ONLINE_RE=new RegExp(["amazon","flipkart","myntra","swiggy","zomato","ajio","nykaa","meesho","bigbasket","blinkit","zepto",
  "instamart","uber","ola\\b","rapido","bookmyshow","makemytrip","goibibo","irctc","netflix","spotify","hotstar","prime","youtube","google",
  "apple","tata ?cliq","jiomart","cleartrip","airbnb","booking\\.com","agoda","udemy","coursera","firstcry","lenskart","pharmeasy","1mg","urban ?company"].join("|"),"i");
const cbChannelOf=x=>x.channel==="online"||x.channel==="offline"?x.channel:
  (CB_ONLINE_RE.test(x.merchant||"")||/online|subscription|ott/i.test(String(x.category||"")))?"online":"offline";
const cbNum=v=>Number(v)>0?Number(v):null;
const cbHasRules=card=>!!card&&(cbNum(card.cashbackPct)!=null||cbNum(card.cbOnline)!=null||cbNum(card.cbOffline)!=null||Object.keys(card.cbCats||{}).length>0);

// The % a card pays for one spend, and why (shown to you): exclusion › category › online/offline › default.
function cbRateFor(card,x){
  if(!card)return{pct:0,why:""};
  const cat=x.category,mer=String(x.merchant||"").toLowerCase(),ch=cbChannelOf(x);
  if((card.cbExcl||[]).includes(cat))return{pct:0,why:co(cat).label+" excluded",excl:true};
  const hit=(card.cbExclMerch||[]).find(w=>w&&mer.includes(String(w).toLowerCase()));
  if(hit)return{pct:0,why:hit+" excluded",excl:true};
  const cp=cbNum((card.cbCats||{})[cat]);if(cp!=null)return{pct:cp,why:co(cat).label+" rate"};
  const chp=cbNum(ch==="online"?card.cbOnline:card.cbOffline);if(chp!=null)return{pct:chp,why:(ch==="online"?"Online":"In-store")+" rate"};
  const d=cbNum(card.cashbackPct);return d!=null?{pct:d,why:"Default rate"}:{pct:0,why:"No cashback set"};
}
// ₹ of cap still free in the statement cycle that holds `ts` (null = no cap).
function cbCapLeft(card,expenses,ts){
  const cap=cbNum(card&&card.cashbackCap);if(cap==null)return null;
  const k=cbCalc(card,expenses||[]),s=cbCycleStart(card,ts);return Math.max(0,cbR2(cap-(k.used.get(s)||0)));
}
// Every card ranked by the cashback this spend would earn now (cap left counted), then by interest-free days.
function cbBest(data,x){
  const amt=Number(x.amount)||0,ts=x.date||Date.now();
  return (data.cards||[]).filter(cd=>!cd.archived).map(card=>{
    const r=cbRateFor(card,x),raw=cbAmt(amt,r.pct),left=cbCapLeft(card,data.expenses,ts);
    const get=left==null?raw:cbR2(Math.min(raw,left)),cy=card.type==="credit"?cbCycleInfo(card,data,ts):null;
    return{card,pct:r.pct,why:r.why,excl:!!r.excl,raw,get,capLeft:left,capped:get<raw-0.005,freeDays:cy?cy.freeDays:0,cy};
  }).sort((a,b)=>b.get-a.get||b.freeDays-a.freeDays);
}

// --- Billing cycle: read from your logged statements when they exist, then predicted forward ---
// Statement day = the most common day among the last 3 statements; else the card's own setting.
function cbStmtDay(card,data){
  const days=(data.cardStatements||[]).filter(s=>s.cardId===card.id&&s.period).sort((a,b)=>b.period-a.period).slice(0,3).map(s=>new Date(s.period).getDate());
  if(!days.length)return{day:card.statementDay||1,learned:false};
  const n={};for(const d of days)n[d]=(n[d]||0)+1;
  const day=+Object.keys(n).sort((a,b)=>n[b]-n[a]||b-a)[0];return{day,learned:day!==(card.statementDay||1)};
}
function cbCycleInfo(card,data,ts=Date.now()){
  const sd=cbStmtDay(card,data),cd={...card,statementDay:sd.day},now=cc(cd,data.expenses||[],ts);
  const len=Math.max(1,(now.nextClose-now.lastClose)/864e5),gone=Math.max(1,(ts-now.lastClose)/864e5);
  const nx=cc(cd,[],now.nextClose+36e5),nx2=cc(cd,[],nx.nextClose+36e5);
  return{start:now.lastClose,end:now.nextClose,stmtDay:sd.day,learned:sd.learned,spent:now.currentSpend,
    projected:Math.round(now.currentSpend/gone*len),daysToStmt:Math.max(0,Math.ceil((now.nextClose-ts)/864e5)),
    due:nx.dueDate,freeDays:Math.max(0,Math.round((nx.dueDate-ts)/864e5)),next:{start:nx.lastClose,end:nx.nextClose,due:nx2.dueDate}};
}
const cbD=ts=>new Date(ts).toLocaleDateString("en-GB",{day:"numeric",month:"short"});

// Spends in [from,to) where another card would have paid more (caps ignored: what you could have had).
function cbMissed(data,from,to){
  const out=[];
  for(const e of data.expenses||[]){
    if(e.type!=="expense"||!e.cardId||e.date<from||e.date>=to||e.refunded)continue;
    const mine=(data.cards||[]).find(cd=>cd.id===e.cardId);if(!mine)continue;
    const got=cbOn(e)?Number(e.cashback):cbAmt(e.amount,cbRateFor(mine,e).pct);
    let best=null;for(const cd of data.cards||[]){if(cd.archived||cd.id===e.cardId)continue;const v=cbAmt(e.amount,cbRateFor(cd,e).pct);if(!best||v>best.v)best={card:cd,v}}
    if(best&&best.v-got>=1)out.push({e,got,best:best.card,more:cbR2(best.v-got)});
  }
  return out.sort((a,b)=>b.more-a.more);
}

// --- AI: read pasted card terms and turn them into rules ---
async function cbAiRules(card,text){
  const cats=ceAll().map(x=>x.id+"="+x.label).join("; ");
  const sys="You read Indian credit/debit card cashback terms and return ONLY JSON, no prose: "+
    '{"default":number|null,"online":number|null,"offline":number|null,"capPerCycle":number|null,'+
    '"categories":[{"id":string,"pct":number}],"excludeCategories":[string],"excludeMerchants":[string],"note":string}. '+
    "Percentages as numbers (5 for 5%). Category ids must come from this list: "+cats+
    ". Put brand-specific rates you cannot map (e.g. 5% on Amazon) in note. Use null when the terms do not say.";
  const r=await cAPI({system:sys,max_tokens:900,messages:[{role:"user",content:`Card: ${card.name}\n\nTerms:\n${text.slice(0,12000)}`}]});
  let s=((r.content&&r.content[0]&&r.content[0].text)||"").replace(/<think>[\s\S]*?<\/think>/gi,"");
  const f=s.match(/```(?:json)?\s*([\s\S]*?)```/i);if(f)s=f[1];const m=s.match(/\{[\s\S]*\}/);if(!m)throw new Error("The AI didn't return rules. Try pasting less text.");
  const j=JSON.parse(m[0]),ok=id=>ceAll().some(x=>x.id===id),cbCats={};
  for(const x of j.categories||[])if(ok(x.id)&&Number(x.pct)>=0)cbCats[x.id]=Number(x.pct);
  return{cashbackPct:cbNum(j.default),cbOnline:cbNum(j.online),cbOffline:cbNum(j.offline),cashbackCap:cbNum(j.capPerCycle),cbCats,
    cbExcl:(j.excludeCategories||[]).filter(ok),cbExclMerch:(j.excludeMerchants||[]).map(w=>String(w).toLowerCase().trim()).filter(Boolean),note:j.note||""};
}

// --- UI bits ---
const cbIn=(v,on,ph,lab,suf)=>o("div",{className:"f ia",style:{gap:6,background:c.sf2,borderRadius:12,height:48,padding:"0 12px"},children:[
  t("input",{value:v,inputMode:"decimal",placeholder:ph,"aria-label":lab,onChange:e=>on(cbPctClean(e.target.value)),style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:"var(--nf)"}}),
  t("span",{style:{fontSize:13,color:c.tm},children:suf||"%"})]});
const cbLab=(x,top)=>t("div",{style:{fontSize:13,fontWeight:500,color:c.td,margin:`${top==null?16:top}px 0 6px`},children:x});
const cbSel=(ph,ex,on,k)=>t("select",{"data-cbsel":k,value:"",onChange:e=>{if(e.target.value)on(e.target.value)},
  style:{width:"100%",height:44,borderRadius:12,border:`1px dashed ${c.brs}`,background:"transparent",color:c.ac,fontSize:13,padding:"0 10px"},
  children:[t("option",{value:"",children:ph}),...ceAll().filter(x=>!ex.includes(x.id)).map(x=>t("option",{key:x.id,value:x.id,children:x.emoji+" "+x.label}))]});
const cbX=(lab,on)=>t("button",{onClick:on,"aria-label":"Remove "+lab,className:"act90 trt",style:{width:32,height:32,borderRadius:10,border:"none",background:c.sf2,color:c.tm,fontSize:15,flexShrink:0},children:"×"});

// Edit one card's cashback rules; "Read terms with AI" fills them from pasted text.
function CbRulesSheet({card,data,onSave,onClose,onPick}){
  const s0=v=>v!=null&&v!==""?String(v):"";
  const[def,sDef]=useState(s0(card.cashbackPct)),[on,sOn]=useState(s0(card.cbOnline)),[off,sOff]=useState(s0(card.cbOffline)),[cap,sCap]=useState(s0(card.cashbackCap));
  const[cats,sCats]=useState(()=>Object.entries(card.cbCats||{}).map(([id,p])=>({id,p:String(p)})));
  const[excl,sExcl]=useState(card.cbExcl||[]),[em,sEm]=useState(card.cbExclMerch||[]),[w,sW]=useState("");
  const[ai,sAi]=useState(false),[txt,sTxt]=useState(""),[busy,sBusy]=useState(false),[msg,sMsg]=useState("");
  const cy=card.type==="credit"?cbCycleInfo(card,data):null;
  const fill=r=>{sDef(s0(r.cashbackPct));sOn(s0(r.cbOnline));sOff(s0(r.cbOffline));if(r.cashbackCap!=null)sCap(s0(r.cashbackCap));
    sCats(Object.entries(r.cbCats).map(([id,p])=>({id,p:String(p)})));sExcl(r.cbExcl);sEm(r.cbExclMerch)};
  const read=async()=>{if(!txt.trim())return;if(!gAK()){sMsg("Add an AI key in Settings → AI assistant first.");return}
    sBusy(true);sMsg("");try{const r=await cbAiRules(card,txt);fill(r);sAi(false);sMsg("Filled from the terms. Check them, then save."+(r.note?" Note: "+r.note:""))}
    catch(e){sMsg(e.message||"Couldn't read the terms.")}sBusy(false)};
  const addW=()=>{const v=w.trim().toLowerCase();if(v&&!em.includes(v))sEm([...em,v]);sW("")};
  const save=()=>onSave({id:card.id,cashbackPct:cbNum(def),cbOnline:cbNum(on),cbOffline:cbNum(off),cashbackCap:cbNum(cap),
    ...(cy&&cy.learned?{statementDay:cy.stmtDay}:{}),cbCats:Object.fromEntries(cats.filter(x=>parseFloat(x.p)>=0&&x.p!=="").map(x=>[x.id,parseFloat(x.p)])),cbExcl:excl,cbExclMerch:em});
  return t(Sht,{onClose,children:o("div",{"data-cbrules":card.id,children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Cashback rules"}),
    onPick&&(data.cards||[]).length>1?t("div",{className:"f",style:{gap:6,overflowX:"auto",marginTop:8,paddingBottom:2},children:(data.cards||[]).map(cd=>cbChip(cd.id===card.id,"💳 "+cd.name,()=>onPick(cd),cd.id))})
      :t("div",{style:{fontSize:13,color:c.tm,marginTop:2},children:"💳 "+card.name+(card.last4?" ··"+card.last4:"")}),
    cy&&t("div",{"data-cbcycle":"1",style:{marginTop:12,background:c.sf2,borderRadius:12,padding:12,fontSize:13,color:c.td,lineHeight:1.5},children:
      `Cycle ${cbD(cy.start)} – ${cbD(cy.end-1)} · statement on the ${cy.stmtDay}${cy.learned?" (read from your statements)":""}. Next cycle ${cbD(cy.next.start)} – ${cbD(cy.next.end-1)}, due ${cbD(cy.next.due)}.`}),
    o("div",{style:{marginTop:12,border:`1px solid ${c.ac}40`,background:c.ac+"0f",borderRadius:14,padding:12},children:[
      t("button",{"data-cbai":"open",onClick:()=>sAi(v=>!v),className:"w100 f ia jb act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:15,fontWeight:600,padding:0},
        children:[t("span",{children:"✨ Read card terms with AI"}),t("span",{children:ai?"−":"+"})]}),
      ai&&o(Fragment,{children:[t("div",{style:{fontSize:12,color:c.tm,margin:"6px 0 8px"},children:"Paste the cashback section from the bank's site or welcome kit."}),
        t("textarea",{value:txt,onChange:e=>sTxt(e.target.value),rows:5,placeholder:"e.g. 5% cashback on online spends, 1% on others. Fuel, rent and wallet loads excluded. Max ₹1,500 per statement.",
          style:{width:"100%",boxSizing:"border-box",borderRadius:12,border:"none",background:c.sfg,color:c.tx,fontSize:13,padding:10,resize:"vertical"}}),
        t("button",{onClick:read,disabled:busy||!txt.trim(),className:"w100 act95 trt",style:{marginTop:8,height:44,borderRadius:999,border:"none",background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:13,fontWeight:600,opacity:busy||!txt.trim()?.5:1},
          children:busy?"Reading…":"Fill rules from terms"})]}),
      msg&&t("div",{style:{fontSize:12,color:c.td,marginTop:8,lineHeight:1.45},children:msg})]}),
    cbLab("Default rate"),cbIn(def,sDef,"e.g. 1","Default percent"),
    o("div",{className:"f",style:{gap:10},children:[o("div",{className:"f1 minw0",children:[cbLab("Online"),cbIn(on,sOn,"same","Online percent")]}),
      o("div",{className:"f1 minw0",children:[cbLab("In-store"),cbIn(off,sOff,"same","In-store percent")]})]}),
    cbLab("Cap per statement cycle"),cbIn(cap,v=>sCap(v.replace(/[^\d.]/g,"")),"no cap","Cap amount",data.currency||"₹"),
    cbLab("Category rates · beat online and in-store"),
    ...cats.map((x,i)=>o("div",{key:x.id,"data-cbcat":x.id,className:"f ia",style:{gap:8,marginBottom:8},children:[
      t("span",{className:"f1 tru",style:{fontSize:15,color:c.tx},children:co(x.id).emoji+" "+co(x.id).label}),
      o("div",{style:{width:110},children:cbIn(x.p,v=>sCats(cats.map((y,j)=>j===i?{...y,p:v}:y)),"0",co(x.id).label+" percent")}),
      cbX(co(x.id).label,()=>sCats(cats.filter((_,j)=>j!==i)))]})),
    cbSel("+ Add a category rate",cats.map(x=>x.id),id=>sCats([...cats,{id,p:""}]),"cat"),
    cbLab("Excluded · earn nothing"),
    excl.length>0&&t("div",{className:"f fw",style:{gap:6,marginBottom:8},children:excl.map(id=>t("button",{key:id,"data-cbexcl":id,onClick:()=>sExcl(excl.filter(z=>z!==id)),className:"act95 trt",
      style:{padding:"7px 12px",borderRadius:999,border:"none",background:c.ro+"1a",color:c.ro,fontSize:13},children:co(id).emoji+" "+co(id).label+" ×"}))}),
    cbSel("+ Exclude a category",excl,id=>sExcl([...excl,id]),"excl"),
    em.length>0&&t("div",{className:"f fw",style:{gap:6,marginTop:8},children:em.map(x=>t("button",{key:x,onClick:()=>sEm(em.filter(z=>z!==x)),className:"act95 trt",
      style:{padding:"7px 12px",borderRadius:999,border:"none",background:c.ro+"1a",color:c.ro,fontSize:13},children:x+" ×"}))}),
    o("div",{className:"f",style:{gap:8,marginTop:8},children:[t("input",{value:w,onChange:e=>sW(e.target.value),onKeyDown:e=>{if(e.key==="Enter")addW()},placeholder:"Exclude a merchant, e.g. paytm wallet","aria-label":"Excluded merchant",
      style:{flex:1,minWidth:0,height:44,borderRadius:12,border:"none",background:c.sf2,color:c.tx,fontSize:13,padding:"0 12px"}}),
      t("button",{onClick:addW,className:"act95 trt",style:{height:44,padding:"0 14px",borderRadius:12,border:"none",background:c.sf2,color:c.ac,fontSize:13,fontWeight:600},children:"Add"})]}),
    t("button",{"data-cbrules":"save",onClick:save,className:"w100 act98 tr",style:{marginTop:20,height:52,borderRadius:999,border:"none",color:"#fff",fontSize:15,fontWeight:600,
      background:c.aurora?`linear-gradient(135deg,${c.fab1},${c.fab2})`:c.ac},children:"Save rules"})]})});
}

// "Which card?" — type a spend and see every card ranked.
function CbWhichSheet({data,onClose,onRules}){
  const cur=data.currency||"₹",[am,sAm]=useState("1000"),[cat,sCat]=useState("shopping"),[mer,sMer]=useState(""),[ch,sCh]=useState("auto");
  const x={amount:parseFloat(am)||0,category:cat,merchant:mer,channel:ch==="auto"?null:ch},list=cbBest(data,x),top=list[0];
  const seg=(k,l)=>t("button",{onClick:()=>sCh(k),"aria-pressed":ch===k,className:"act95 trt",style:{flex:1,height:40,borderRadius:999,border:"none",fontSize:13,fontWeight:600,background:ch===k?c.ac:c.sf2,color:ch===k?(c.onAc||fgOn(c.ac)):c.td},children:l});
  return t(Sht,{onClose,children:o("div",{"data-cbwhich":"1",children:[
    t("div",{style:{fontFamily:c.hf,fontSize:22,fontWeight:700,color:c.tx},children:"Which card?"}),
    t("div",{style:{fontSize:13,color:c.tm,margin:"2px 0 4px"},children:"Cards ranked by cashback for this spend right now, counting what's left of each cap."}),
    o("div",{className:"f",style:{gap:10},children:[o("div",{style:{width:130},children:[cbLab("Amount"),cbIn(am,v=>sAm(v.replace(/[^\d.]/g,"")),"0","Amount",cur)]}),
      o("div",{className:"f1 minw0",children:[cbLab("Category"),t("select",{"data-cbsel":"which",value:cat,onChange:e=>sCat(e.target.value),style:{width:"100%",height:48,borderRadius:12,border:"none",background:c.sf2,color:c.tx,fontSize:15,padding:"0 10px"},
        children:ceAll().map(z=>t("option",{key:z.id,value:z.id,children:z.emoji+" "+z.label}))})]})]}),
    cbLab("Merchant · optional"),t("input",{value:mer,onChange:e=>sMer(e.target.value),placeholder:"e.g. Amazon","aria-label":"Merchant",style:{width:"100%",boxSizing:"border-box",height:48,borderRadius:12,border:"none",background:c.sf2,color:c.tx,fontSize:15,padding:"0 12px"}}),
    o("div",{className:"f",style:{gap:8,marginTop:12},children:[seg("auto","Auto · "+(cbChannelOf(x)==="online"?"online":"in-store")),seg("online","Online"),seg("offline","In-store")]}),
    !list.length&&t("div",{style:{fontSize:13,color:c.tm,marginTop:16},children:"Add a card first."}),
    ...list.map((r,i)=>o("div",{key:r.card.id,"data-cbrank":r.card.id,style:{marginTop:i?8:16,padding:"12px 14px",borderRadius:14,background:i===0&&r.get>0?c.mt+"14":c.sf2,border:`1px solid ${i===0&&r.get>0?c.mt+"55":"transparent"}`},children:[
      o("div",{className:"f ia jb",style:{gap:10},children:[o("div",{className:"minw0",children:[
        t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:(i===0&&r.get>0?"🏆 ":"💳 ")+r.card.name}),
        t("div",{style:{fontSize:12,color:r.excl?c.ro:c.tm,marginTop:2},children:r.why+(r.pct>0?" · "+r.pct+"%":"")})]}),
        o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:"var(--nf)",fontSize:17,fontWeight:600,color:r.get>0?c.mt:c.tm},children:fm(r.get,cur)}),
          r.capped&&t("div",{style:{fontSize:12,color:c.gd},children:"cap leaves "+fm(r.capLeft,cur)})]})]}),
      o("div",{className:"f ia jb",style:{marginTop:6,gap:8},children:[t("span",{style:{fontSize:12,color:c.tm},children:r.cy?`${r.freeDays} interest-free days · statement in ${r.cy.daysToStmt}d`:"Debit / prepaid"}),
        onRules&&t("button",{onClick:()=>onRules(r.card),className:"act95 trt",style:{background:"transparent",border:"none",color:c.ac,fontSize:12,padding:0},children:"Rules ›"})]})]})),
    top&&top.get>0&&list[1]&&t("div",{style:{fontSize:12,color:c.td,marginTop:12,lineHeight:1.5},children:`${top.card.name} pays ${fm(cbR2(top.get-list[1].get),cur)} more than ${list[1].card.name} on this.`})]})});
}

// Under each card on the Cashback screen: cycle forecast, cap warning, mark pending as received, rules.
function CbCardBar({card,sm,data,onRules,onRecv}){
  const cur=data.currency||"₹",cy=card.type==="credit"?cbCycleInfo(card,data):null,cap=cbNum(card.cashbackCap),left=cap!=null?cbCapLeft(card,data.expenses,Date.now()):null;
  const used=cap!=null?cap-left:0,near=cap!=null&&used/cap>=0.8,pend=sm.rows.filter(r=>r.e.cashbackStatus!=="received"&&r.eff>0);
  const btn=(l,f,col,k)=>t("button",{onClick:f,"data-cbbar":k,className:"act95 trt",style:{padding:"7px 12px",borderRadius:999,border:"none",background:(col||c.ac)+"1a",color:col||c.ac,fontSize:12,fontWeight:600,flexShrink:0},children:l});
  return o("div",{style:{margin:"-6px 0 0",padding:"12px 16px 10px",background:c.sf2,borderRadius:"0 0 16px 16px",fontSize:12,color:c.td,lineHeight:1.5},children:[
    cy&&t("div",{"data-cbnext":card.id,children:`Statement in ${cy.daysToStmt}d (${cbD(cy.end)}) · due ${cbD(cy.due)} · ${fm(cy.spent,cur)} so far, about ${fm(cy.projected,cur)} by then`}),
    near&&t("div",{"data-cbcap":card.id,style:{color:left<=0?c.ro:c.gd,marginTop:2},children:left<=0?`⚠ Cap reached: no more cashback until ${cy?cbD(cy.end):"next cycle"}`:`⚠ ${Math.round(used/cap*100)}% of the ${fm(cap,cur)} cap used · ${fm(left,cur)} left`}),
    !cbHasRules(card)&&t("div",{style:{color:c.tm,marginTop:2},children:"No rules yet: set them so cashback fills in by itself."}),
    o("div",{className:"f",style:{gap:6,marginTop:8,flexWrap:"wrap"},children:[
      pend.length>0&&onRecv&&btn("✓ Mark "+fm(cbR2(pend.reduce((a,r)=>a+r.eff,0)),cur)+" received",()=>onRecv(pend.map(r=>r.e.id)),c.mt,"recv"),
      onRules&&btn(cbHasRules(card)?"Rules ›":"Set rules ›",onRules,c.ac,"rules")]})]});
}
// Spends that would have earned more on another card (this month, or the chosen shared range).
function CbMissed({data,mode,cards,now,cFrom,cTo}){
  const cur=data.currency||"₹",shared=["month","lastmonth","all","custom"].includes(mode),r=shared?cbRange(mode,cards[0]||{},now,cFrom,cTo):cbRange("month",{},now);
  if(!r||(data.cards||[]).length<2)return null;
  const m=cbMissed(data,r.s,r.e);if(!m.length)return null;const tot=cbR2(m.reduce((a,x)=>a+x.more,0));
  return o("div",{"data-cbmissed":"1",style:{marginTop:16,background:c.sfg,borderRadius:16,padding:16,boxShadow:c.aurora?cardSh():undefined,border:c.aurora?"none":`1px solid ${c.brs}`},children:[
    o("div",{className:"f ia jb",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:"Missed cashback"}),t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:c.gd},children:fm(tot,cur)})]}),
    t("div",{style:{fontSize:12,color:c.tm,margin:"2px 0 6px"},children:`You could have earned ${fm(tot,cur)} more ${shared?"in "+cbLabel(r):"this month"} by using another card (before caps).`}),
    ...m.slice(0,4).map(x=>o("div",{key:x.e.id,className:"f ia jb",style:{gap:8,padding:"8px 0",borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"minw0",children:[t("div",{className:"tru",style:{fontSize:13,color:c.tx},children:(x.e.merchant||co(x.e.category).label)+" · "+fm(x.e.amount,cur)}),
        t("div",{className:"tru",style:{fontSize:12,color:c.tm},children:"Better on "+x.best.name})]}),
      t("span",{style:{fontSize:13,color:c.gd,flexShrink:0,fontFamily:"var(--nf)"},children:"+"+fm(x.more,cur)})]})),
    m.length>4&&t("div",{style:{fontSize:12,color:c.tm,marginTop:4},children:`and ${m.length-4} more`})]});
}
