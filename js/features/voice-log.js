// === VOICE LOG (speech → transactions) ===
const _SRec=()=>window.SpeechRecognition||window.webkitSpeechRecognition||null;
const _VW={zero:0,one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10,eleven:11,twelve:12,thirteen:13,fourteen:14,fifteen:15,sixteen:16,seventeen:17,eighteen:18,nineteen:19,twenty:20,thirty:30,forty:40,fifty:50,sixty:60,seventy:70,eighty:80,ninety:90};
// Fold spoken numbers ("five hundred and fifty","1.5 k","2 lakh") into plain digits so the amount regexes can find them
function _vFold(s){
  const toks=s.split(/\s+/),out=[];let cur=null,used=false;
  const flush=()=>{if(cur!=null&&used)out.push(String(cur));cur=null;used=false};
  for(let i=0;i<toks.length;i++){
    const raw=toks[i],w=raw.toLowerCase().replace(/[^a-z0-9.]/g,"");
    const nxt=(toks[i+1]||"").toLowerCase().replace(/[^a-z0-9.]/g,"");
    if(/^\d+(\.\d+)?$/.test(w)){flush();cur=parseFloat(w);used=true}
    else if(w in _VW){if(cur==null)cur=0;cur+=_VW[w];used=true}
    else if(w==="hundred"){cur=(cur==null?1:cur)*100;used=true}
    else if(w==="thousand"||w==="grand"||(w==="k"&&cur!=null)){cur=(cur==null?1:cur)*1000;used=true}
    else if(w==="lakh"||w==="lakhs"||w==="lac"){cur=(cur==null?1:cur)*1e5;used=true}
    else if(w==="crore"||w==="crores"){cur=(cur==null?1:cur)*1e7;used=true}
    else if(w==="half"&&cur!=null){cur+=0.5;used=true}
    else if(w==="and"&&used&&(nxt in _VW||nxt==="a"||nxt==="half")){/* keep folding: "five hundred and fifty" */}
    else if(w==="a"&&used&&nxt==="half"){/* "one and a half k" */}
    else{flush();out.push(raw)}
  }
  flush();return out.join(" ");
}
function parseVoiceAmount(s){
  s=String(s||"").replace(/(\d),(?=\d)/g,"$1"); // "1,200" / "1,00,000" → digits only
  let m=s.match(/(?:₹|rs\.?|rupees?|inr|\$|usd|dollars?|€|£)\s*(\d+(?:\.\d+)?)\s*(k\b)?/i);
  if(!m)m=s.match(/(\d+(?:\.\d+)?)\s*(k)?\s*(?:₹|rs\.?|rupees?|inr|bucks|dollars?)/i);
  if(m)return parseFloat(m[1])*(m[2]?1000:1);
  m=s.match(/(\d+(?:\.\d+)?)\s*k\b/i);if(m)return parseFloat(m[1])*1000;
  const nums=(s.match(/\d+(?:\.\d+)?/g)||[]).map(parseFloat).filter(n=>n>0);
  if(!nums.length)return null;
  return Math.max(...nums);
}
const _VDAYS=["sunday","monday","tuesday","wednesday","thursday","friday","saturday"];
const _VMON=["january","february","march","april","may","june","july","august","september","october","november","december"];
function parseVoiceDate(low){
  const t0=new Date();t0.setHours(12,0,0,0);
  let m=low.match(/day before yesterday/);if(m)return{ts:t0.getTime()-2*864e5,txt:m[0]};
  m=low.match(/yesterday|last night/);if(m)return{ts:t0.getTime()-864e5,txt:m[0]};
  m=low.match(/\b(?:last |this |on )?(sunday|monday|tuesday|wednesday|thursday|friday|saturday)\b/);
  if(m){const want=_VDAYS.indexOf(m[1]);let diff=(t0.getDay()-want+7)%7;if(diff===0&&/last/.test(m[0]))diff=7;return{ts:t0.getTime()-diff*864e5,txt:m[0]}}
  m=low.match(/\b(\d{1,2})(?:st|nd|rd|th)\b(?:\s+(?:of\s+)?(january|february|march|april|may|june|july|august|september|october|november|december))?/);
  if(m){const day=+m[1];if(day>=1&&day<=31){const mo=m[2]?_VMON.indexOf(m[2]):t0.getMonth();let d2=new Date(t0.getFullYear(),mo,day,12);if(d2.getTime()>t0.getTime())d2=m[2]?new Date(t0.getFullYear()-1,mo,day,12):new Date(t0.getFullYear(),mo-1,day,12);return{ts:d2.getTime(),txt:m[0]}}}
  m=low.match(/last week/);if(m)return{ts:t0.getTime()-7*864e5,txt:m[0]};
  m=low.match(/this morning|tonight|today|just now/);if(m)return{ts:Date.now(),txt:m[0]};
  return null;
}
// Keyword → category maps (most-specific first; only built-in ids, validated against visible categories at parse time)
const VOICE_KW=[
  ["milk_curd",["milk","curd","paneer","dahi","buttermilk"]],
  ["eggs",["egg","eggs"]],
  ["groceries",["grocery","groceries","vegetable","vegetables","fruits","chicken","mutton","fish","meat","supermarket","bigbasket","blinkit","zepto","instamart","dmart","kirana","ration"]],
  ["subscriptions",["netflix","spotify","hotstar","prime video","youtube premium","subscription","icloud"]],
  ["transport",["uber","ola","rapido","auto","cab","taxi","bus","train","metro","petrol","fuel","diesel","parking","toll","rickshaw"]],
  ["travel_outstation",["flight","airport","trip","irctc","ticket to"]],
  ["bike",["bike","scooter","puncture","bike service"]],
  ["gym",["gym","protein","whey"]],
  ["health",["medicine","medicines","doctor","pharmacy","hospital","clinic","tablets","apollo","dentist"]],
  ["bills",["electricity","water bill","gas","cylinder","wifi","broadband","recharge","mobile bill","phone bill","rent","maintenance","emi","bill"]],
  ["entertainment",["movie","cinema","pvr","concert","game","gaming","outing"]],
  ["online_purchases",["amazon","flipkart","myntra","ajio","online order"]],
  ["apparel_offline",["clothes","shirt","t-shirt","tshirt","jeans","shoes","dress","saree","kurta"]],
  ["household_sam",["household","cleaning","detergent","soap","utensils"]],
  ["donation",["donation","charity","temple","church","mosque","gurudwara"]],
  ["food",["food","lunch","dinner","breakfast","snack","snacks","coffee","tea","chai","restaurant","hotel","swiggy","zomato","pizza","burger","biryani","juice","cafe","canteen","tiffin","ice cream","bakery","sweets"]],
  ["shopping",["shopping","mall","gift"]]
];
const VOICE_KW_INC=[
  ["salary",["salary","payday","pay day"]],
  ["cashback",["cashback","reward"]],
  ["interest",["interest"]],
  ["arrears",["refund","reimbursement","arrears"]],
  ["trading",["profit","stocks","trading","mutual fund"]],
  ["rental",["rent received","rental"]],
  ["business",["freelance","client","invoice paid","business"]],
  ["gift",["gift"]]
];
function parseVoiceSeg(s,ts){
  const amount=parseVoiceAmount(s);
  if(amount==null||!(amount>0))return null;
  const income=/\b(got|received|earned|credited|salary|refund|cashback|income|profit|won)\b/.test(s)&&!/\b(spent|paid|bought|purchased|gave)\b/.test(s);
  let cat=null;
  const table=income?VOICE_KW_INC:VOICE_KW;
  outer:for(const[id,kws]of table){for(const kw of kws){if(s.includes(kw)){cat=id;break outer}}}
  const okIds=new Set((income?ciAll():ceAll()).map(x=>x.id));
  if(cat&&!okIds.has(cat))cat=null;
  let mer=null;
  const mm=s.match(/\b(?:at|from)\s+(?:the\s+)?([a-z][a-z0-9&'. ]{1,40})/);
  if(mm){
    mer=mm[1].split(/\s+/).slice(0,3).join(" ")
      .replace(/\b(yesterday|today|tomorrow|last|this|morning|night|for|and|rs|rupees?|on)\b[\s\S]*$/,"").trim();
    if(mer.length<2)mer=null;
    if(mer)mer=mer.split(" ").map(w=>w?w[0].toUpperCase()+w.slice(1):w).join(" ");
  }
  return{kind:income?"income":"expense",amount,category:cat||(income?"income_other":"other"),merchant:mer,note:null,date:ts,accountId:null,cardId:null};
}
function parseVoiceLocal(raw){
  let low=_vFold(String(raw||"").trim()).toLowerCase();
  const dt=parseVoiceDate(low);
  const baseTs=dt?dt.ts:Date.now();
  let body=dt?low.replace(dt.txt," "):low;
  body=body.replace(/\b\d{1,2}(:\d{2})?\s*(am|pm)\b/g," ");
  const parts=body.split(/\s*(?:,|;|\band\b|\balso\b|\bthen\b|\bplus\b)\s*/).map(x=>x.trim()).filter(Boolean);
  const segs=[];
  for(const p of parts){if(/\d/.test(p)||!segs.length)segs.push(p);else segs[segs.length-1]+=" "+p}
  const drafts=[];
  for(const s of segs){const d0=parseVoiceSeg(s,baseTs);if(d0)drafts.push(d0)}
  if(!drafts.length){const d0=parseVoiceSeg(body,baseTs);if(d0)drafts.push(d0)}
  return drafts;
}
async function voiceAiParse(text,data){
  const eIds=ceAll().map(x=>x.id),iIds=ciAll().map(x=>x.id);
  const sys=`You convert a spoken phrase into personal-finance transactions. Today is ${new Date().toISOString().slice(0,10)} (${_VDAYS[new Date().getDay()]}). Currency: ${sanitizeForPrompt(data.currency)}. Expense category ids: ${eIds.join(",")}. Income category ids: ${iIds.join(",")}. Accounts: ${data.accounts.map(a=>`${a.id}=${sanitizeForPrompt(a.name)}`).join("; ")}${(data.cards||[]).length?". Cards: "+(data.cards||[]).map(cr=>`${cr.id}=${sanitizeForPrompt(cr.name)}`).join("; "):""}. Reply with ONLY JSON: {"transactions":[{"kind":"expense"|"income","amount":N,"category":"<id>","merchant":"Name"|null,"note":"short"|null,"date":"YYYY-MM-DD","accountId":"<id>"|null,"cardId":"<id>"|null}]}. Rules: split distinct purchases into separate transactions; resolve spoken numbers ("one and a half k" = 1500) and relative dates ("yesterday","last friday"); pick the closest category id from the lists; only set accountId/cardId when the speech names one; never invent an amount — skip items without one.`;
  const r=await cAPI({max_tokens:900,system:sys,messages:[{role:"user",content:sanitizeForPrompt(text)}]});
  const txt=r.content?.map(x=>x.text||"").join("")||"";
  const j=extractJSON(txt);
  const arr=j&&Array.isArray(j.transactions)?j.transactions:null;
  if(!arr)return null;
  const okE=new Set(eIds),okI=new Set(iIds);
  const out=[];
  for(const x of arr){
    const amt=Number(x.amount);if(!(amt>0))continue;
    const kind=x.kind==="income"?"income":"expense";
    let cat=String(x.category||"");
    if(kind==="income"){if(!okI.has(cat))cat="income_other"}else if(!okE.has(cat))cat="other";
    let ts=Date.now();
    if(x.date&&/^\d{4}-\d{2}-\d{2}$/.test(x.date)){const[y2,m2,d2]=x.date.split("-").map(Number);const dd=new Date(y2,m2-1,d2,12);if(!isNaN(dd.getTime()))ts=Math.min(dd.getTime(),Date.now()+864e5)}
    const acc=data.accounts.find(a=>a.id===x.accountId);
    const card=(data.cards||[]).find(cr=>cr.id===x.cardId);
    out.push({kind,amount:amt,category:cat,merchant:x.merchant?String(x.merchant).slice(0,40):null,note:x.note?String(x.note).slice(0,80):null,date:ts,accountId:acc?acc.id:null,cardId:kind==="expense"&&card?card.id:null});
  }
  return out;
}
function VoiceDraft({v,data,onChange,onRemove}){
  const inc=v.kind==="income";
  const[catQ,sCatQ]=useState("");
  let cats=inc?ciAll():ceAll();
  const q=catQ.trim().toLowerCase();
  if(q)cats=cats.filter(x=>x.label.toLowerCase().includes(q)||x.id.toLowerCase().includes(q)||(x.subs||[]).some(sb=>sb.toLowerCase().includes(q)));
  else{const selCat=cats.find(x=>x.id===v.category)||co(v.category);if(selCat)cats=[selCat,...cats.filter(x=>x.id!==selCat.id)]}
  const accs=data.accounts||[],cards=inc?[]:(data.cards||[]);
  const chip=(on,label,onClick,key)=>t("button",{key,onClick,className:"act95 trt fs",style:{padding:"6px 11px",borderRadius:999,background:on?c.ac:c.sf2,color:on?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${on?c.ac:c.brs}`,fontSize:12,whiteSpace:"nowrap",flexShrink:0},children:label});
  const bad=!(Number(v.amount)>0);
  return o("div",{style:{background:c.sfg,border:`1px solid ${bad?c.ro+"66":c.brs}`,borderRadius:16,padding:14,marginBottom:10},children:[
    o("div",{className:"f ia jb",style:{marginBottom:10},children:[
      o("div",{className:"f ia",style:{gap:6},children:[
        chip(!inc,"Expense",()=>inc&&onChange({...v,kind:"expense",category:"other"}),"ke"),
        chip(inc,"Income",()=>!inc&&onChange({...v,kind:"income",category:"income_other"}),"ki"),
        v.mm?t("span",{title:"Prefilled from your history for this merchant",style:{fontFamily:'var(--nf)',fontSize:9,color:c.lv,letterSpacing:.5},children:"🧠 MEMORY"}):null
      ]}),
      t("button",{onClick:onRemove,"aria-label":"remove",className:"act90 trt",style:{color:c.tm,display:"flex",padding:4},children:t(X,{size:16})})
    ]}),
    o("div",{className:"f ib",style:{gap:8,marginBottom:10},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:20,color:c.td},children:data.currency}),
      t("input",{value:v.amount,inputMode:"decimal",placeholder:"0",onChange:e=>onChange({...v,amount:e.target.value.replace(/[^\d.]/g,"")}),style:{flex:1,background:"transparent",border:"none",borderBottom:`1px solid ${bad?c.ro:c.brs}`,color:c.tx,fontSize:26,fontFamily:'var(--nf)',padding:"2px 0",minWidth:0}})
    ]}),
    o("div",{className:"g g2",style:{gap:8,marginBottom:10},children:[
      t("input",{value:v.merchant||"",placeholder:"Merchant (optional)",onChange:e=>onChange({...v,merchant:e.target.value||null}),style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,minWidth:0}}),
      t("input",{type:"date",value:tsToIso(v.date||Date.now()),onChange:e=>onChange({...v,date:e.target.value?isoToTs(e.target.value):Date.now()}),style:{background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",color:c.tx,fontSize:13,minWidth:0,colorScheme:c.dk?"dark":"light"}})
    ]}),
    o("div",{className:"f ia",style:{gap:6,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:9,padding:"6px 10px",marginBottom:8},children:[
      t(Srch,{size:12,color:c.tm,style:{flexShrink:0}}),
      t("input",{value:catQ,onChange:e=>sCatQ(e.target.value),placeholder:"Search categories…",style:{flex:1,background:"transparent",border:"none",color:c.tx,fontSize:12,minWidth:0}}),
      catQ?t("button",{onClick:()=>sCatQ(""),"aria-label":"clear search",className:"act90",style:{color:c.tm,display:"flex",padding:2,flexShrink:0},children:t(X,{size:13})}):null
    ]}),
    cats.length?t("div",{className:"f sx",style:{gap:6,overflowX:"auto",marginBottom:(accs.length+cards.length)>1?8:0},children:cats.map(ct=>chip(v.category===ct.id,`${ct.emoji} ${ct.label}`,()=>onChange({...v,category:ct.id}),ct.id))}):t("div",{style:{fontSize:11,color:c.tm,fontStyle:"italic",marginBottom:(accs.length+cards.length)>1?8:0},children:`No category matches "${catQ.trim()}"`}),
    (accs.length+cards.length)>1?t("div",{className:"f sx",style:{gap:6,overflowX:"auto"},children:[
      ...accs.map(a=>chip(!v.cardId&&v.accountId===a.id,`${a.emoji||"🏦"} ${a.name}`,()=>onChange({...v,accountId:a.id,cardId:null}),a.id)),
      ...cards.map(cr=>chip(v.cardId===cr.id,`💳 ${cr.name}`,()=>onChange({...v,cardId:cr.id,accountId:null}),cr.id))
    ]}):null
  ]});
}
function VoiceAdd({data,onAddMany,onClose}){
  const supported=!!_SRec();
  const[phase,sPhase]=useState("idle");// idle | listen | busy | review | saved
  const[txt,sTxt]=useState("");
  const[interim,sInterim]=useState("");
  const[typed,sTyped]=useState("");
  const[err,sErr]=useState(null);
  const[drafts,sDrafts]=useState([]);
  const[savedN,sSavedN]=useState(0);
  const[usedAI,sUsedAI]=useState(false);
  const[parsedTxt,sParsedTxt]=useState("");
  const recRef=useRef(null),finalRef=useRef(""),cancelRef=useRef(false),editRef=useRef(null);
  useEffect(()=>()=>{try{cancelRef.current=true;recRef.current&&recRef.current.abort()}catch{}},[]);
  const enrich=drs=>{
    const mm=buildMerchantMemory(data.expenses,data.merchantRules);
    return drs.map(d0=>{
      const hit=d0.merchant?mm(d0.merchant):null;
      if(!hit||d0.kind!=="expense")return d0;
      const out={...d0};
      if(hit.category&&out.category==="other")out.category=hit.category;
      if(!out.cardId&&!out.accountId){if(hit.cardId&&(data.cards||[]).some(cr=>cr.id===hit.cardId))out.cardId=hit.cardId;else if(hit.accountId&&data.accounts.some(a=>a.id===hit.accountId))out.accountId=hit.accountId}
      if(hit.needWant)out.needWant=hit.needWant;
      if(hit.subcategory)out.subcategory=hit.subcategory;
      out.mm=true;return out;
    });
  };
  const parse=async text=>{
    text=String(text||"").trim();if(!text)return;
    sTxt(text);sParsedTxt(text);sErr(null);sPhase("busy");
    let drs=null,ai=false;
    if(gAK()){try{drs=await voiceAiParse(text,data);ai=!!(drs&&drs.length)}catch(e){sErr(friendlyAPIError(e)+" — used on-device parsing instead.")}}
    if(!drs||!drs.length)drs=parseVoiceLocal(text);
    drs=enrich(drs).map(d0=>({...d0,_id:uid(),amount:String(d0.amount)}));
    if(!drs.length){
      sErr('Couldn\'t find an amount in that — try "Spent 450 at Swiggy yesterday".');
      sPhase("idle");return;
    }
    sUsedAI(ai);sDrafts(drs);sPhase("review");
  };
  const startListen=()=>{
    sErr(null);
    const SR=_SRec();
    if(!SR){sErr("Voice input isn't supported in this browser — type it below instead (Chrome, Edge or Safari work best).");return}
    let rec;try{rec=new SR()}catch(e){sErr("Couldn't start the microphone: "+e.message);return}
    rec.lang=navigator.language||"en-IN";rec.interimResults=true;rec.continuous=true;rec.maxAlternatives=1;
    finalRef.current="";cancelRef.current=false;
    rec.onresult=ev=>{
      let fin="",inter="";
      for(let i=ev.resultIndex;i<ev.results.length;i++){const r2=ev.results[i];if(r2.isFinal)fin+=r2[0].transcript+" ";else inter+=r2[0].transcript}
      if(fin)finalRef.current=(finalRef.current+" "+fin).replace(/\s+/g," ").trim();
      sInterim(inter);sTxt(finalRef.current);
    };
    rec.onerror=ev=>{
      const er=ev.error;
      if(er==="not-allowed"||er==="service-not-allowed")sErr("Microphone permission denied — allow mic access for this site (on iPhone, also check Settings → Siri & Dictation).");
      else if(er!=="no-speech"&&er!=="aborted")sErr("Mic error: "+er);
    };
    rec.onend=()=>{
      recRef.current=null;sInterim("");
      const heard=finalRef.current.trim();
      if(cancelRef.current)return;
      if(heard)parse(heard);
      else{sPhase("idle");sErr(e0=>e0||"Didn't catch anything — tap the mic and try again.")}
    };
    recRef.current=rec;
    try{rec.start();sTxt("");sDrafts([]);sPhase("listen")}catch(e){sErr("Couldn't start the microphone.")}
  };
  const stopListen=()=>{try{recRef.current&&recRef.current.stop()}catch{}};
  const cancelListen=()=>{cancelRef.current=true;stopListen();sInterim("");sTxt("");sPhase("idle")};
  const saveAll=()=>{
    const ok=drafts.filter(v=>Number(v.amount)>0);
    if(!ok.length)return;
    onAddMany(ok.map(v=>({
      type:v.kind==="income"?"income":"expense",
      amount:Number(v.amount),
      accountId:v.cardId?null:(v.accountId||data.accounts[0]?.id||null),
      cardId:v.cardId||null,
      category:v.category||(v.kind==="income"?"income_other":"other"),
      subcategory:v.subcategory||null,
      merchant:v.merchant||null,
      note:v.note||null,
      needWant:v.kind==="expense"?(v.needWant||null):null,
      date:v.date||Date.now(),
      currency:data.currency,
      source:"voice"
    })));
    sSavedN(ok.length);sDrafts([]);sTxt("");finalRef.current="";sPhase("saved");
  };
  const micBtn=t("button",{
    onClick:phase==="listen"?stopListen:startListen,
    "aria-label":phase==="listen"?"stop listening":"start listening",
    className:"act95 trt"+(phase==="listen"?" vpulse":""),
    style:{width:96,height:96,borderRadius:999,background:phase==="listen"?c.ro:c.sfg,border:`1px solid ${phase==="listen"?c.ro:c.brs}`,color:phase==="listen"?"#fff":c.ac,display:"flex",alignItems:"center",justifyContent:"center",margin:"0 auto"},
    children:t(Mic,{size:38})
  });
  const provName=(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).name;
  const smartLine=t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:.5,textAlign:"center",marginTop:14},children:gAK()?`✨ SMART PARSE · ${provName.toUpperCase()} + MERCHANT MEMORY`:"⚡ ON-DEVICE PARSE — ADD AN AI KEY IN SETTINGS FOR SMARTER RESULTS"});
  const idleView=o(Fragment,{children:[
    t("div",{style:{marginTop:24},children:micBtn}),
    t("div",{style:{textAlign:"center",fontSize:13,color:c.td,marginTop:14},children:supported?"Tap the mic and just say it":"Voice needs Chrome, Edge or Safari — you can still type below"}),
    smartLine,
    o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:16,marginTop:22},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1,marginBottom:10},children:"TRY SAYING"}),
      ...['"Spent 450 at Swiggy yesterday"','"Coffee 60 and auto 120"','"Got 50k salary today"','"Petrol 1.5k last Friday on credit card"'].map((s,i)=>t("div",{key:i,style:{fontSize:13,color:c.td,fontStyle:"italic",marginBottom:i<3?7:0},children:s}))
    ]}),
    o("div",{className:"f ia",style:{gap:6,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"8px 10px",marginTop:14},children:[
      t("input",{value:typed,onChange:e=>sTyped(e.target.value),onKeyDown:e=>{if(e.key==="Enter"&&typed.trim()){parse(typed);sTyped("")}},placeholder:"…or type it here",style:{flex:1,background:"transparent",border:"none",color:c.tx,fontSize:14,minWidth:0}}),
      t("button",{onClick:()=>{if(typed.trim()){parse(typed);sTyped("")}},disabled:!typed.trim(),className:"act95 trt",style:{width:34,height:34,borderRadius:9,background:typed.trim()?c.ac:c.sf2,color:typed.trim()?(c.onAc||"#0a0a0a"):c.tm,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Send,{size:14})})
    ]})
  ]});
  const listenView=o(Fragment,{children:[
    t("div",{style:{marginTop:24},children:micBtn}),
    t("div",{style:{textAlign:"center",fontSize:13,color:c.ro,marginTop:14,fontWeight:600},children:"Listening… tap the mic when done"}),
    (txt||interim)?o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:16,marginTop:20,fontSize:15,lineHeight:1.5},children:[
      t("span",{style:{color:c.tx},children:txt+(txt&&interim?" ":"")}),
      t("span",{style:{color:c.tm},children:interim})
    ]}):t("div",{style:{textAlign:"center",fontSize:12,color:c.tm,marginTop:20,fontStyle:"italic"},children:'e.g. "Groceries 800 at BigBasket and coffee 60"'}),
    t("div",{className:"f jc",style:{marginTop:18},children:t("button",{onClick:cancelListen,className:"act95 trt",style:{padding:"10px 22px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.td,fontSize:13},children:"Cancel"})})
  ]});
  const busyView=o(Fragment,{children:[
    txt?t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:16,marginTop:20,fontSize:15,color:c.td,fontStyle:"italic"},children:"🎙️ "+txt}):null,
    t("div",{style:{padding:28,textAlign:"center",color:c.td},children:gAK()?"✨ Parsing with AI…":"⚡ Parsing…"})
  ]});
  const txtEdited=txt.trim()!==parsedTxt.trim();
  const reviewView=o(Fragment,{children:[
    o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${txtEdited?c.ac+"66":c.brs}`,borderRadius:14,padding:"10px 12px",marginTop:4},children:[
      t("span",{style:{flexShrink:0},children:"🎙️"}),
      t("input",{ref:editRef,value:txt,onChange:e=>sTxt(e.target.value),onKeyDown:e=>{if(e.key==="Enter"&&txtEdited)parse(txt)},placeholder:"What you said…",style:{flex:1,background:"transparent",border:"none",color:c.tx,fontSize:13,minWidth:0}}),
      t("button",{onClick:()=>{const el=editRef.current;if(el){el.focus();try{el.setSelectionRange(el.value.length,el.value.length)}catch{}}},title:"Edit text","aria-label":"edit text",className:"act90 trt",style:{width:30,height:30,borderRadius:8,background:c.sf2,color:c.td,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Pencil,{size:13})}),
      t("button",{onClick:()=>parse(txt),title:"Re-parse",disabled:!txt.trim(),"aria-label":"re-parse",className:"act90 trt",style:{width:30,height:30,borderRadius:8,background:txtEdited?c.ac:c.sf2,color:txtEdited?(c.onAc||"#0a0a0a"):c.td,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Rpt,{size:14})})
    ]}),
    t("div",{style:{fontSize:10,color:txtEdited?c.ac:c.tm,margin:"6px 2px 14px"},children:txtEdited?"Text edited — tap ⟳ to re-parse it":"Misheard? Tap ✎ to fix the text, then ⟳ to re-parse"}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.ac,letterSpacing:1,marginBottom:10},children:`✓ ${drafts.length} TRANSACTION${drafts.length>1?"S":""} FOUND${usedAI?" · AI":""}`}),
    ...drafts.map(v=>t(VoiceDraft,{key:v._id,v,data,onChange:nv=>sDrafts(ds2=>ds2.map(x=>x._id===v._id?nv:x)),onRemove:()=>sDrafts(ds2=>ds2.filter(x=>x._id!==v._id))})),
    o("div",{className:"g g2",style:{gap:8,marginTop:6},children:[
      t("button",{onClick:()=>{sDrafts([]);sTxt("");sPhase("idle")},className:"act98 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:13},children:"Discard"}),
      t("button",{onClick:saveAll,disabled:!drafts.some(v=>Number(v.amount)>0),className:"act98 trt",style:{padding:"13px 0",background:drafts.some(v=>Number(v.amount)>0)?c.ac:c.sf2,color:drafts.some(v=>Number(v.amount)>0)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:11,fontWeight:600,fontSize:13,border:"none"},children:`Save ${drafts.filter(v=>Number(v.amount)>0).length||""}`})
    ]})
  ]});
  const savedView=o(Fragment,{children:[
    t("div",{style:{textAlign:"center",fontSize:44,marginTop:34},children:"✅"}),
    t("div",{style:{textAlign:"center",fontFamily:c.hf,fontSize:22,marginTop:10},children:`Added ${savedN} transaction${savedN>1?"s":""}`}),
    o("div",{className:"g g2",style:{gap:8,marginTop:26},children:[
      t("button",{onClick:onClose,className:"act98 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:13},children:"Done"}),
      o("button",{onClick:startListen,className:"act98 trt f ia jc",style:{gap:8,padding:"13px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:11,fontWeight:600,fontSize:13,border:"none"},children:[t(Mic,{size:15}),"Speak next"]})
    ]})
  ]});
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
    t(SH,{title:t("em",{children:"Voice log"}),onBack:onClose}),
    err?t("div",{style:{padding:"10px 14px",background:c.ro+"20",border:`1px solid ${c.ro}40`,borderRadius:11,fontSize:13,color:c.ro,marginBottom:12},children:err}):null,
    phase==="idle"?idleView:phase==="listen"?listenView:phase==="busy"?busyView:phase==="review"?reviewView:savedView
  ]});
}

