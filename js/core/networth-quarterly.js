// === SIGNED % FIELDS (a return can be a loss) ===
// iPhone's decimal keypad has no minus key, so a signed field gets a "+ Gain / − Loss" button beside it.
// The text is the single source of truth: "-4.5" is a loss. A typed - − or – also works (hardware keyboard, paste).
const SGN_MIN=-100; // a yearly return can't go below losing everything
const sgnTxt=s=>{s=String(s==null?"":s);const neg=/^\s*[-−–]/.test(s),d=s.replace(/[^\d.]/g,""),i=d.indexOf(".");return(neg?"-":"")+(i<0?d:d.slice(0,i+1)+d.slice(i+1).replace(/\./g,""))};
const sgnVal=s=>{const n=parseFloat(s);return isFinite(n)?(n===0?0:n):null}; // "", "-" and "." mean nothing was entered
function SgnBtn({value,onChange,inputRef}){
  // Neutral grey until a number or a minus is entered, so an empty field doesn't read as "gain".
  const v=String(value==null?"":value),neg=v.startsWith("-"),set=neg||sgnVal(v)!=null,col=neg?c.co:set?c.mt:c.td;
  return t("button",{type:"button","aria-label":neg?"Loss. Tap to switch to a gain":"Gain. Tap to switch to a loss",
    onMouseDown:e=>e.preventDefault(),
    onClick:()=>{onChange(neg?v.slice(1):"-"+v);if(inputRef&&inputRef.current)inputRef.current.focus()},
    className:"act90 trt",style:{flexShrink:0,minWidth:88,padding:"0 12px",borderRadius:10,border:`1px solid ${set?col:c.brs}`,background:set?col+"22":c.sf2,color:col,fontSize:13,fontWeight:600,fontFamily:'var(--nf)',whiteSpace:"nowrap"},children:neg?"− Loss":"+ Gain"});
}
// A plain input row with the Gain / Loss button beside it.
function SgnInp({value,onChange,placeholder,style}){
  const ref=useRef(null);
  return o("div",{className:"f",style:{gap:8,alignItems:"stretch"},children:[
    t("input",{ref,value,inputMode:"decimal",placeholder,onChange:e=>onChange(sgnTxt(e.target.value)),style:{...style,flex:1,minWidth:0,width:"auto"}}),
    t(SgnBtn,{value,onChange,inputRef:ref})]});
}

// === QUARTERLY NET WORTH ===
// A snapshot is a manual point-in-time record: {id,qKey:"2026-Q3",date,assets:[],liabilities:[],note}.
// Rows are auto-prefilled from accounts/investments/cards but always editable, so outside assets
// (property, gold) and outside debts (home loan) can be typed in by hand.
const nwQOf=dt=>Math.floor(dt.getMonth()/3);
const nwQKey=(y,q)=>`${y}-Q${q+1}`;
const nwCurQKey=(dt=new Date())=>nwQKey(dt.getFullYear(),nwQOf(dt));
const nwParseQ=key=>{const m=String(key||"").match(/^(\d{4})-Q([1-4])$/);return m?{y:+m[1],q:+m[2]-1}:null};
const nwQLabel=key=>{const p=nwParseQ(key);return p?`Q${p.q+1} ${p.y}`:String(key||"")};
const nwQShort=key=>{const p=nwParseQ(key);return p?`Q${p.q+1} '${String(p.y).slice(2)}`:String(key||"")};
const nwQMonths=key=>{const p=nwParseQ(key);if(!p)return"";const ms=["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];return `${ms[p.q*3]}–${ms[p.q*3+2]} ${p.y}`};
const nwQEndDate=key=>{const p=nwParseQ(key);return p?new Date(p.y,p.q*3+3,0):null};
const nwQIndex=key=>{const p=nwParseQ(key);return p?p.y*4+p.q:0};
const nwQStep=(key,n)=>{const p=nwParseQ(key);if(!p)return key;const i=p.y*4+p.q+n;return nwQKey(Math.floor(i/4),((i%4)+4)%4)};
const nwSum=rows=>(rows||[]).reduce((s,r)=>s+(Number(r.amount)||0),0);
const nwTotal=s=>nwSum(s&&s.assets)-nwSum(s&&s.liabilities);
// Quarters that already have a saved snapshot, newest first.
const nwSorted=snaps=>[...(snaps||[])].sort((a,b)=>nwQIndex(b.qKey)-nwQIndex(a.qKey));
const nwLatest=snaps=>nwSorted(snaps)[0]||null;
// Build editable rows from live app data. Anything the app can't see is left for the user to add.
function nwPrefill(data){
  const exp=data.expenses||[],obs=data.openingBalances||[];
  const assets=[];
  for(const a of (data.accounts||[])){
    const bal=Math.round((ab(a,exp,obs)||0)*100)/100;
    if(!bal)continue;
    assets.push({id:"nwa_acc_"+a.id,label:((a.emoji||"🏦")+" "+a.name).trim(),amount:bal,source:"account",refId:a.id});
  }
  for(const iv of (data.investments||[])){
    const val=Math.round((invCurrent(iv)||0)*100)/100;
    if(!val)continue;
    const tp=invType(iv.type);
    assets.push({id:"nwa_inv_"+iv.id,label:((tp&&tp.emoji||"💼")+" "+(iv.name||tp&&tp.label||"Investment")).trim(),amount:val,source:"investment",refId:iv.id});
  }
  const liabilities=[];
  for(const cr of (data.cards||[])){
    if(cr.type!=="credit")continue;
    const out=Math.round(((cc(cr,exp)||{}).outstanding||0)*100)/100;
    if(out<=0)continue;
    liabilities.push({id:"nwl_card_"+cr.id,label:"💳 "+(cr.name||"Card")+(cr.last4?" ··"+cr.last4:""),amount:out,source:"card",refId:cr.id});
  }
  for(const l of (data.budgetLoans||[])){
    if(l.status==="paid")continue;
    const paid=(l.payments||[]).reduce((s,p)=>s+(Number(p.amount)||0),0);
    const bal=Math.round(Math.max(0,(Number(l.principal)||0)-paid)*100)/100;
    if(bal<=0.5)continue;
    liabilities.push({id:"nwl_loan_"+l.id,label:"🧾 Budget loan · "+(l.monthLabel||""),amount:bal,source:"budgetLoan",refId:l.id});
  }
  // Loan Tracker: what you owe is a liability, money you lent and will get back is an asset.
  try{
    for(const d of lnDebts(data))liabilities.push({id:"nwl_"+d.id,label:d.e+" "+d.name,amount:d.balance,source:"loan",refId:d.loanId||d.id});
    for(const L of (data.loanTracker||[]).filter(x=>x.direction==="lent")){const st=loanState(L);if(st.closed||!(st.outstanding>0.5))continue;
      assets.push({id:"nwa_lent_"+L.id,label:"🤝 Lent to "+(L.lender||"someone"),amount:Math.round(st.outstanding),source:"loan",refId:L.id})}
  }catch(e){}
  return{assets,liabilities};
}
// Merge a fresh prefill into an existing snapshot's rows: refresh auto rows, keep manual ones.
function nwRefreshRows(snap,data){
  const fresh=nwPrefill(data);
  const keepManual=rows=>(rows||[]).filter(r=>!r.source||r.source==="custom");
  return{assets:[...fresh.assets,...keepManual(snap.assets)],liabilities:[...fresh.liabilities,...keepManual(snap.liabilities)]};
}
// Chart/history series across every quarter between the first and last snapshot (gaps included as null-free carry).
function nwSeries(snaps){
  const s=nwSorted(snaps);
  if(!s.length)return[];
  const asc=[...s].reverse();
  return asc.map((sn,i)=>({label:nwQShort(sn.qKey),full:nwQLabel(sn.qKey),value:Math.round(nwTotal(sn)*100)/100,isCurrent:i===asc.length-1,qKey:sn.qKey}));
}
const xirr=inv=>{const iv=Number(inv.invested)||0,cv=invCurrent(inv);if(iv<=0||!inv.startDate)return null;const days=(Date.now()-inv.startDate)/864e5;if(days<30||cv<=0)return null;const r=(Math.pow(cv/iv,365/days)-1)*100;return isFinite(r)?r:null};
const fdDaysLeft=inv=>{if(inv.type!=="fd"||!inv.maturityDate)return null;return Math.ceil((inv.maturityDate-Date.now())/864e5)};
function psip(investments){const n=Date.now();let any=false;const up=(investments||[]).map(inv=>{if(!inv.sip||!inv.sip.enabled||!inv.sip.amount)return inv;let invested=Number(inv.invested)||0,current=(inv.current!=null&&inv.current!=="")?Number(inv.current)||0:null,last=inv.sip.lastPosted||inv.createdAt||n,st=0,local=false,nx=new Date(last);nx.setMonth(nx.getMonth()+1);while(nx.getTime()<=n&&st<200){invested+=Number(inv.sip.amount)||0;if(current!=null)current+=Number(inv.sip.amount)||0;last=nx.getTime();nx=new Date(last);nx.setMonth(nx.getMonth()+1);st++;local=true}if(!local)return inv;any=true;return{...inv,invested,...(current!=null?{current}:{}),sip:{...inv.sip,lastPosted:last}}});return{changed:any,investments:up}}

const AI_PROV_K="etp-ai-provider",AI_MDL_K="etp-ai-model";
function friendlyAPIError(e,providerName){
  const p=providerName||(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).name;
  if(e.code==="NO_API_KEY")return`No API key set — add one in Settings → AI Assistant.`;
  if(e.code==="INVALID_KEY"||e.status===401)return`Invalid API key for ${p} — double-check it in Settings → AI Assistant.`;
  if(e.status===403)return`Access denied (${p}). Make sure the API is enabled and the key has the right permissions.`;
  if(e.status===429)return`Rate limit reached on ${p}. Free tier allows ~15 requests/min — wait 30 seconds and try again.`;
  if(e.status===503||e.status===502||e.status===504)return`${p} is temporarily unavailable — try again in a moment.`;
  if(e.status===400)return`Bad request to ${p}: ${e.message}`;
  if(e.code==="TIMEOUT")return`${p} took too long to respond (45s) and the request was cancelled — try again, or use fewer/smaller photos.`;
  if(e.code==="NETWORK")return`Couldn't reach ${p} — check your internet connection and try again.`;
  return e.message||`Unexpected error from ${p}`;
}
function sanitizeForPrompt(v){if(v==null)return"";const s=String(v).slice(0,500);return s.replace(/[\x00-\x1F\x7F]/g," ").replace(/[<>]/g," ");}
function sanitizeObj(obj){if(!obj||typeof obj!=="object")return obj;if(Array.isArray(obj))return obj.map(sanitizeObj);const r={};for(const k of Object.keys(obj))r[k]=typeof obj[k]==="string"?sanitizeForPrompt(obj[k]):sanitizeObj(obj[k]);return r;}
function extractJSON(txt){let s=txt.replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");const f=s.match(/```(?:json)?\s*([\s\S]*?)```/i);if(f)s=f[1];const m=s.match(/\{[\s\S]*\}/);if(m){try{return JSON.parse(m[0])}catch{}}const all=(txt.match(/\{[\s\S]*?\}/g)||[]);for(const c2 of all){try{return JSON.parse(c2)}catch{}}return null}
// A vision model's response can get cut off mid-array when a page has more line
// items than fit in the token budget (a busy diary page for multi-scan, easily
// 30+ lines). extractJSON then fails outright on the truncated JSON. Recover
// whatever complete "items" objects came through before the cutoff instead of
// throwing the whole scan away.
function salvageJSONItems(txt){
  const s=txt.replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");
  const ai=s.indexOf('"items"');if(ai===-1)return null;
  const ab=s.indexOf("[",ai);if(ab===-1)return null;
  const items=[];let depth=0,objStart=-1;
  for(let i=ab+1;i<s.length;i++){
    const ch=s[i];
    if(ch==="{"){if(depth===0)objStart=i;depth++}
    else if(ch==="}"){depth--;if(depth===0&&objStart!==-1){try{items.push(JSON.parse(s.slice(objStart,i+1)))}catch{}objStart=-1}}
    else if(ch==="]"&&depth===0)break;
  }
  return items.length?{items}:null;
}
const AI_PROVIDERS={
  anthropic:{name:"Anthropic",ph:"sk-ant-…",url:"https://api.anthropic.com/v1/messages",def:"claude-haiku-4-5-20251001",fmt:"anthropic",vision:true,visionModel:"claude-haiku-4-5-20251001"},
  deepseek:{name:"DeepSeek",ph:"sk-…",url:"https://api.deepseek.com/v1/chat/completions",def:"deepseek-chat",fmt:"openai",vision:true,visionModel:"deepseek-chat"},
  openai:{name:"OpenAI",ph:"sk-…",url:"https://api.openai.com/v1/chat/completions",def:"gpt-4o-mini",fmt:"openai",vision:true,visionModel:"gpt-4o-mini"},
  openrouter:{name:"OpenRouter",ph:"sk-or-…",url:"https://openrouter.ai/api/v1/chat/completions",def:"stealth/ox-alpha",fmt:"openai",vision:false,visionModel:null},
  gemini:{name:"Gemini",ph:"AIza…",url:"https://generativelanguage.googleapis.com/v1beta/openai/chat/completions",def:"gemini-2.0-flash",fmt:"openai",vision:true,visionModel:"gemini-2.0-flash"}
};
function gAK(){try{return localStorage.getItem("etp-ai-apikey")||localStorage.getItem(KK)||null}catch{return null}}
function sAK(k){try{if(k){localStorage.setItem("etp-ai-apikey",k);localStorage.removeItem(KK)}else{localStorage.removeItem("etp-ai-apikey");localStorage.removeItem(KK)}}catch{}}
function gProv(){try{return localStorage.getItem(AI_PROV_K)||"anthropic"}catch{return"anthropic"}}
function sProv(p){try{p?localStorage.setItem(AI_PROV_K,p):localStorage.removeItem(AI_PROV_K)}catch{}}
function gMdl(){try{return localStorage.getItem(AI_MDL_K)||null}catch{return null}}
function sMdl(m){try{m?localStorage.setItem(AI_MDL_K,m):localStorage.removeItem(AI_MDL_K)}catch{}}
const AI_RETRY_STATUSES=new Set([429,500,502,503,504]);
async function cAPI(p){
  const k=gAK();if(!k){const e=new Error("NO_API_KEY");e.code="NO_API_KEY";throw e}
  const prov=gProv(),pc=AI_PROVIDERS[prov]||AI_PROVIDERS.anthropic;
  const hasImage=(p.messages||[]).some(m=>Array.isArray(m.content)&&m.content.some(x=>x&&x.type==="image"));
  // Image requests need a vision-capable model; the configured text model (e.g. DeepSeek R1) may not support vision.
  const model=hasImage?(gMdl()||pc.visionModel||pc.def||p.model):(gMdl()||pc.def||p.model);
  const attempt=async()=>{
    const ac=new AbortController();
    // Without a timeout, a stalled request (common on free/shared model tiers) just
    // leaves the "scanning…"/"thinking…" UI spinning forever with no error to react to.
    const to=setTimeout(()=>ac.abort(),45000);
    try{
      if(pc.fmt==="anthropic"){
        const r=await fetch(pc.url,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":k,"anthropic-version":"2023-06-01","anthropic-dangerous-direct-browser-access":"true"},body:JSON.stringify({...p,model}),signal:ac.signal});
        if(!r.ok){const tx=await r.text();let m=`API error ${r.status}`;try{const j=JSON.parse(tx);if(j?.error?.message)m=j.error.message}catch{m+=": "+tx.slice(0,200)}const e=new Error(m);e.status=r.status;if(r.status===401)e.code="INVALID_KEY";if(r.status===429)e.code="RATE_LIMITED";if(r.status===403)e.code="Forbidden";throw e}
        return r.json();
      }
      const msgs=[];
      if(p.system)msgs.push({role:"system",content:p.system});
      for(const m2 of p.messages||[]){
        if(Array.isArray(m2.content)){msgs.push({role:m2.role,content:m2.content.map(c=>c.type==="image"?{type:"image_url",image_url:{url:`data:${c.source.media_type};base64,${c.source.data}`}}:{type:"text",text:c.text||""})});}
        else{msgs.push({role:m2.role,content:m2.content});}
      }
      const hdrs={"Content-Type":"application/json","Authorization":`Bearer ${k}`};
      if(prov==="openrouter"){hdrs["HTTP-Referer"]=location.origin;hdrs["X-Title"]="Expense Tracker Pro";}
      const isReasoner=/(^|\/)deepseek-r|r1|reason|o[134]-|qwq/i.test(model);
      const maxTok=isReasoner?Math.max(p.max_tokens||1024,6000):p.max_tokens;
      const r=await fetch(pc.url,{method:"POST",headers:hdrs,body:JSON.stringify({model,max_tokens:maxTok,messages:msgs}),signal:ac.signal});
      if(!r.ok){const tx=await r.text();let m=`API error ${r.status}`;try{const j=JSON.parse(tx);if(j?.error?.message)m=j.error.message}catch{m+=": "+tx.slice(0,200)}if(/no endpoints|not a valid model|does not exist|model_not_found|no allowed providers/i.test(m))m+=` — set a different model for ${pc.name} in Settings → AI Assistant.`;const e=new Error(m);e.status=r.status;if(r.status===401)e.code="INVALID_KEY";if(r.status===429)e.code="RATE_LIMITED";if(r.status===403)e.code="Forbidden";throw e}
      const j=await r.json();
      return{content:[{type:"text",text:j.choices?.[0]?.message?.content||""}]};
    }catch(err){
      if(err.name==="AbortError"){const e=new Error("Request timed out");e.code="TIMEOUT";throw e}
      if(!err.status&&!err.code)err.code="NETWORK";
      throw err;
    }finally{clearTimeout(to)}
  };
  // Transient failures (a rate limit, a momentary 5xx, a dropped connection) are common
  // on free/shared model tiers and account for a lot of the "sometimes it just fails"
  // feel -- retry once with a short backoff before surfacing an error to the user.
  try{return await attempt()}
  catch(e){
    if(!AI_RETRY_STATUSES.has(e.status)&&e.code!=="NETWORK")throw e;
    await new Promise(res=>setTimeout(res,1500));
    return await attempt();
  }
}
// AI-generate a world-class subcategory list for a category (reuses the provider-agnostic cAPI).
async function aiSuggestSubs(label,existing){
  const sys="You are a personal-finance taxonomy expert. For the given expense/income category, return a world-class list of subcategories a user realistically picks when logging a transaction, India/INR context. Return ONLY a JSON array of 6-14 short Title Case strings, most common first, always ending with \"Other\". No duplicates, no prose.";
  const usr=`Category: "${label}". Current subcategories: ${JSON.stringify(existing||[])}. Improve & expand.`;
  const r=await cAPI({system:sys,max_tokens:400,messages:[{role:"user",content:usr}]});
  const txt=(r.content&&r.content[0]&&r.content[0].text)||"";
  let s=txt.replace(/<think>[\s\S]*?<\/think>/gi,"").replace(/<thinking>[\s\S]*?<\/thinking>/gi,"");
  const fence=s.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if(fence)s=fence[1];
  const m=s.match(/\[[\s\S]*\]/);
  let arr;
  try{arr=JSON.parse(m?m[0]:s)}catch{throw new Error("AI returned an unexpected format — try again.")}
  if(!Array.isArray(arr))throw new Error("AI returned an unexpected format.");
  return[...new Set(arr.map(s=>String(s).trim()).filter(Boolean))];
}
// Merge AI suggestions into an existing list: keep the user's order first, append new ones, force "Other" last.
function mergeSubs(existing,suggested){
  const seen=new Set(),out=[];
  for(const s of[...(existing||[]),...(suggested||[])]){const v=String(s).trim();if(!v)continue;const k=v.toLowerCase();if(k==="other"||seen.has(k))continue;seen.add(k);out.push(v);}
  out.push("Other");
  return out;
}

