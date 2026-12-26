// === EDITOR ===
// 12-hour time picker (hour · minute · AM/PM). Value in/out is 24-hour "HH:MM" or "" when unset.
function TimeField({value,onChange,style,disabled,tight}){
  const m=String(value||"").match(/^(\d{1,2}):(\d{2})$/);
  const h24=m?+m[1]:null,mi=m?+m[2]:null;
  const h12=h24==null?"":(h24%12===0?12:h24%12),ap=h24==null?"":(h24>=12?"PM":"AM");
  const emit=(h,mn,a)=>{const hh=h===""?12:+h,mm=mn===""?0:+mn,aa=a===""?"AM":a;onChange(String((hh%12)+(aa==="PM"?12:0)).padStart(2,"0")+":"+String(mm).padStart(2,"0"))};
  const sel={flex:1,minWidth:0,background:"transparent",color:value?c.tx:c.tm,border:`1px solid ${c.brs}`,borderRadius:8,padding:tight?"7px 0":"7px 4px",fontSize:14,fontFamily:'var(--nf)',outline:"none",textAlign:"center",textAlignLast:"center",colorScheme:c.dk?"dark":"light"};
  const opt=(v,l)=>t("option",{key:v,value:v,style:{color:"#111",background:"#fff"},children:l});
  return o("div",{className:"f ia fw",style:{gap:tight?3:6,rowGap:8,...style},children:[
    t("select",{"aria-label":"Hour",disabled,value:h12,onChange:e=>emit(e.target.value,mi==null?"":mi,ap),style:sel,children:[opt("","--"),...Array.from({length:12},(_,i)=>opt(String(i+1),String(i+1)))]}),
    t("span",{style:{color:c.tm},children:":"}),
    t("select",{"aria-label":"Minute",disabled,value:mi==null?"":String(mi),onChange:e=>emit(h12,e.target.value,ap),style:sel,children:[opt("","--"),...Array.from({length:60},(_,i)=>opt(String(i),String(i).padStart(2,"0")))]}),
    t("select",{"aria-label":"AM or PM",disabled,value:ap,onChange:e=>emit(h12,mi==null?"":mi,e.target.value),style:sel,children:[opt("","--"),opt("AM","AM"),opt("PM","PM")]})
  ]});
}
// Own calculator keypad for the amount, so the phone keyboard never opens or covers the operators.
function AmountPad({am,sAm,onOp,onDone}){
  const seg=()=>am.split(/[+\-*/×÷]/).pop();
  const press=k=>{
    if(k==="⌫")return sAm(am.slice(0,-1));
    if("+−×÷".includes(k))return onOp(k==="−"?"-":k);
    const n=seg();
    if(k==="."){if(!n.includes("."))sAm(am+(n?".":"0."));return}
    if(/\.\d\d$/.test(n))return;
    sAm(n==="0"?am.slice(0,-1)+k:am+k);
  };
  const names={"+":"Plus","−":"Minus","×":"Times","÷":"Divide","⌫":"Delete digit",".":"Decimal point"};
  return o("div",{"data-amtpad":"1",style:{padding:"0 24px",marginBottom:12},children:[
    t("div",{className:"g",style:{gridTemplateColumns:"repeat(4,1fr)",gap:6},children:["7","8","9","÷","4","5","6","×","1","2","3","−",".","0","⌫","+"].map(k=>{const isOp="÷×−+".includes(k);
      return t("button",{key:k,onClick:()=>press(k),"aria-label":names[k]||k,className:"act90 trt",style:{height:46,background:isOp?c.sf2:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,color:isOp?c.ac:c.tx,fontFamily:'var(--nf)',fontSize:22,fontWeight:600,touchAction:"manipulation"},children:k},k)})}),
    t("button",{onClick:onDone,"aria-label":"Done",className:"w100 act98 trt",style:{marginTop:6,height:44,background:c.ac,border:"none",borderRadius:12,color:c.onAc||"#0a0a0a",fontSize:15,fontWeight:600},children:/[+\-*/×÷]/.test(am)?"= Done":"Done"}),
  ]});
}
// One tappable line that stands for a whole section until opened.
function EdRow({label,icon,value,open,onClick}){
  return t("div",{style:{padding:"0 24px",marginBottom:10},children:o("button",{onClick,"aria-expanded":open,"data-edrow":label,className:"w100 f ia act99 trt",style:{gap:10,minHeight:52,padding:"8px 14px",background:c.sfg,border:`1px solid ${open?c.ac:c.brs}`,borderRadius:14,color:"inherit",textAlign:"left"},children:[
    icon&&t("span",{style:{fontSize:18},children:icon}),
    o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:12,color:c.tm},children:label}),t("div",{className:"tru",style:{fontSize:15,fontWeight:600,color:c.tx},children:value})]}),
    t("span",{style:{color:c.tm,fontSize:12,transform:open?"rotate(180deg)":"none",transition:"transform .2s"},children:"▾"})]})});
}
function Editor({onUpi,data,onSave,onSaveMany,onCancel,onCardPayment,presetDate,presetType,presetMode,clearPreset,editing,persist,onView}){
  const { accounts, currency, cards = [] } = data;
  const iE = !!editing;
  const [tp, sTp] = useState(
    iE ? (editing.type === "income" ? "income" : "expense") : presetType === "income" ? "income" : "expense"
  );
  const iI = tp === "income";
  const [md, sMd] = useState(presetMode || "manual");
  const [am, sAm] = useState(iE ? String(editing.amount) : "");
  const [ct, sCt] = useState(iE ? editing.category : presetType === "income" ? "salary" : "food");
  const [sb, sSb] = useState((iE && editing.subcategory) || null);
  const [mc, sMc] = useState((iE && editing.merchant) || "");
  const [py, sPy] = useState((iE && editing.payee) || "");
  const [nt, sNt] = useState((iE && editing.note) || "");
  const [ph, sPh] = useState(iE ? editing.photos || [] : []);
  const [aId, sAId] = useState(iE ? editing.accountId : null);
  const [cId, sCId] = useState((iE && editing.cardId) || null);
  const [mop, sMop] = useState(iE ? (editing.cardId ? "card" : "account") : "account");
  const [bk, sBk] = useState((iE && editing.bank) || "");
  const [ct2, sCt2] = useState((iE && editing.cardType) || "");
  const [c4, sC4] = useState((iE && editing.cardLast4) || "");
  const [dt, sDt] = useState(iE ? editing.date : presetDate || Date.now());
  const [smsT, sSms] = useState("");
  const [ex, sEx] = useState(null);
  const [rc, sRc] = useState(false);
  const [fq, sFq] = useState("monthly");
  const [pf, sPf] = useState(false);
  const phR = useRef(null);
  const [payCardId, sPayCardId] = useState(null);
  const [nw, sNw] = useState(
    iE ? editing.needWant || catNW(editing.category) : catNW(presetType === "income" ? "salary" : "food")
  );
  const [catQ, sCatQ] = useState("");
  const [cardQ, sCardQ] = useState("");
  const [catGrp, sCatGrp] = useState(() => (iI ? "all" : catGroupId(iE ? editing.category : "food")));
  const [catReo, sCatReo] = useState(false);
  const [catOrd, sCatOrd] = useState(null);
  const [catMove, sCatMove] = useState(false);
  const [reimb, sReimb] = useState(iE ? !!editing.reimbursable : false);
  const [isCardBill, sIsCardBill] = useState(iE ? editing.type === "card-payment" : false);
  const [billTargetCard, sBillTargetCard] = useState(
    iE && editing.type === "card-payment" ? editing.cardId || null : null
  );
  const [ccTouched, sCcTouched] = useState(false);
  const [cbPct, sCbPct] = useState(() => (iE && editing.cashbackPct > 0 ? String(editing.cashbackPct) : ""));
  const [cbAmtS, sCbAmtS] = useState(() =>
    iE && editing.cashbackManual && editing.cashback > 0 ? String(editing.cashback) : null
  );
  const [cbSt, sCbSt] = useState(iE && editing.cashbackStatus === "received" ? "received" : "pending");
  const [cbTouched, sCbTouched] = useState(false);
  // Online / in-store for card cashback rules; null = guessed from merchant and category.
  const [chn, sChn] = useState(iE && editing.channel ? editing.channel : null);
  const [expThread, sExpThread] = useState(iE ? editing.threadId || null : null);
  const [threadPickOpen, sThreadPickOpen] = useState(false);
  const [tm, sTm] = useState(() => (iE ? (editing.hasTime ? tmStr(editing.date) : "") : tmStr(Date.now())));
  const [lendOpen, sLendOpen] = useState(false);
  const [lendQ, sLendQ] = useState("");const [lendMode, sLendMode] = useState(() => {
  const L = iE ? editing.lends || [] : [];
  return L.length === 1 && Math.abs(L[0].amount - editing.amount) < 0.005
    ? "full"
    : L.length
      ? "split"
      : "full";
});
const[lendRows,sLendRows]=useState(()=>{if(!iE)return[];const led=data.ledger||[];return(editing.lends||[]).map(l=>{const p=led.find(x=>x.id===l.personId&&(x.entries||[]).some(en=>en.id===l.entryId));return p?{pid:p.id,name:p.name,amt:String(l.amount)}:null}).filter(Boolean)});
useEffect(()=>{if(presetDate&&clearPreset)clearPreset()},[]);
const acc=accounts.find(a=>a.id===aId)||null,ev0=ev(am),ev2=ev0==null?ev0:Math.round(ev0*100)/100,iX=/[+\-*/×÷]/.test(am),va=ev2!=null&&ev2>0&&(mop==="card"?!!cId:!!aId);
const[split,sSplit]=useState(false);
// Compact layout: the keypad, category and account open on tap; rarely used fields sit under More.
const[kp,sKp]=useState(!iE);
const[catOpen,sCatOpen]=useState(false);
const[accOpen,sAccOpen]=useState(false);
const[more,sMore]=useState(()=>iE&&!!(editing.note||editing.payee||editing.reimbursable||editing.threadId||(editing.lends||[]).length||(editing.photos||[]).length||editing.type==="card-payment"));
const[lines,sLines]=useState([]);
// Grocery subcategory logger. Only offered when the expense has no detailed itemisation
// (or only flat lines this logger itself produced) so it can never flatten a scanned bill.
// Grocery items for this expense. They're added through the same item editor Groceries uses
// (scan / paste / type); anything the items don't cover shows as "Unlisted / charges".
const gsExisting=iE?grocItemsOf(editing):[];
const[gItems,sGItems]=useState(()=>gsExisting.length?gsExisting:null);
const[gEdOpen,sGEdOpen]=useState(false);
const[splitPickFor,sSplitPickFor]=useState(null);
const[splitCatQ,sSplitCatQ]=useState("");
  const[newCat,sNewCat]=useState(null);
  const[newThreadSheet,sNewThreadSheet]=useState(false);
const r2=x=>Math.round((Number(x)||0)*100)/100;
const linesSum=r2(lines.reduce((s,x)=>s+(parseFloat(x.amt)||0),0));
const remaining=r2((ev2||0)-linesSum);
const splitValid=split&&ev2>0&&lines.length>=2&&lines.every(x=>parseFloat(x.amt)>0&&x.cat)&&Math.abs(remaining)<0.005;
const gsAvail=!iI&&!split&&!isCardBill&&(_grocCats.includes(ct)||!!(gItems&&gItems.length));
const gsOver=false;

const lendActive=!iI&&!isCardBill&&!split;
const lendOutRows=!lendActive?[]:(lendMode==="full"?lendRows.slice(0,1).map(r=>({...r,v:r2(ev2||0)})):lendRows.map(r=>({...r,v:r2(parseFloat(r.amt)||0)})));
const lendSum=r2(lendOutRows.reduce((a,x)=>a+x.v,0));
const lendOk=!lendOutRows.length||(ev2>0&&lendOutRows.every(x=>x.v>0)&&lendSum<=r2(ev2)+0.005);
const lendSig=l=>(l||[]).map(x=>x.personId+":"+x.amount).sort().join("|");
const lendNew=lendOutRows.filter(r=>String(r.pid).startsWith("new_")).map(r=>({tmpId:r.pid,name:r.name}));
const lendOut=lendOutRows.map(r=>({personId:r.pid,amount:r.v}));
const lendChanged=!iE||lendSig(lendOut)!==lendSig(editing.lends);
const lendPayload=lendChanged?{lends:lendOut,newPeople:lendNew}:{};
const canSave=va&&(!split||splitValid)&&!gsOver&&lendOk;
const lendAddRow=(pid,name)=>{if(lendRows.some(r=>r.pid===pid||r.name.trim().toLowerCase()===name.trim().toLowerCase()))return;sLendRows(a=>lendMode==="full"?[{pid,name,amt:""}]:[...a,{pid,name,amt:""}]);sLendQ("")};
const lendEqualize=()=>{const n=lendRows.length+1;if(!ev2||n<2)return;const each=Math.floor((ev2/n)*100)/100;sLendRows(a=>a.map(r=>({...r,amt:String(each)})))};
// Category cap for the chosen category: what the period has already spent (this expense excluded) vs the cap.
const capInfo=(()=>{if(iI||isCardBill||split)return null;const cb=(data.categoryBudgets||{})[ct];if(!cb||!(cb.limit>0))return null;const{st:pst0,en:pen0}=currentPeriod(data);let sp=0;for(const e of (data.expenses||[])){if(e.type!=="expense"||e.category!==ct||e.date<pst0||e.date>=pen0||(iE&&e.id===editing.id))continue;sp+=netAmt(e)}const after=sp+(ev2||0);return{limit:cb.limit,spent:sp,after,pct:(after/cb.limit)*100,inPeriod:dt>=pst0&&dt<pen0}})();
const addLine=(cat)=>sLines(l=>[...l,{id:uid(),cat:cat||"food",amt:remaining>0?String(r2(remaining)):"",note:""}]);
const updLine=(id,patch)=>sLines(l=>l.map(x=>x.id===id?{...x,...patch}:x));
const delLine=(id)=>sLines(l=>l.filter(x=>x.id!==id));
const toggleSplit=()=>{const ns=!split;sSplit(ns);if(ns){sIsCardBill(false);if(lines.length===0)sLines([{id:uid(),cat:ct||"food",amt:"",note:""},{id:uid(),cat:"food",amt:"",note:""}])}};
const dStr=ts=>{const d=new Date(ts);return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const sDStr=s=>{if(!s)return;const[y,m,d]=s.split("-").map(Number);const dd=new Date(dt);dd.setFullYear(y,m-1,d);sDt(dd.getTime())};
const merchMem=useMemo(()=>buildMerchantMemory(data.expenses,data.merchantRules),[data.expenses,data.merchantRules]);
const[mcHint,sMcHint]=useState(false);
const[subQ,sSubQ]=useState("");
const[subGuess,sSubGuess]=useState(null);
const[aiPickBusy,sAiPickBusy]=useState(false);
const aiPickSub=async()=>{const subs=(mp[ct]?.subs||[]).filter(s=>s!=="Other");if(!subs.length)return;if(!gAK()){sSubGuess("Add an AI API key in Settings → AI Assistant first.");return}const ctx=`${mc||""} ${nt||""}`.trim();if(!ctx){sSubGuess("Add a merchant or note first.");return}sAiPickBusy(true);sSubGuess(null);try{const cat=mp[ct]?.label||ct;const r=await cAPI({system:`You classify a transaction into exactly one subcategory. Reply with ONLY the single best matching option, verbatim, from this list: ${JSON.stringify(subs)}. No punctuation, no extra words.`,max_tokens:20,messages:[{role:"user",content:`Category: ${cat}. Transaction: "${ctx}". Best subcategory:`}]});const txt=((r.content&&r.content[0]&&r.content[0].text)||"").trim();const hit=subs.find(s=>s.toLowerCase()===txt.toLowerCase())||subs.find(s=>txt.toLowerCase().includes(s.toLowerCase()));if(hit){sSb(hit)}else{sSubGuess("Couldn't confidently pick one.")}}catch(e){sSubGuess(friendlyAPIError(e))}sAiPickBusy(false)};
const applyMerchantMemory=(name)=>{if(iE)return;const guess=merchMem(name);if(!guess)return;let applied=false;if(guess.category){sCt(guess.category);sCatGrp(catGroupId(guess.category));applied=true}if(guess.subcategory)sSb(guess.subcategory);if(guess.needWant)sNw(guess.needWant);if(guess.cardId){sMop("card");sCId(guess.cardId);sAId(null);applied=true}else if(guess.accountId){sMop("account");sAId(guess.accountId);sCId(null);applied=true}if(applied)sMcHint(true)};
// The time read from the text; without one, "now" only makes sense if the entry is for today.
const timeFor=(date,time)=>time||(date&&dStr(date)!==dStr(Date.now())?"":tmStr(Date.now()));
const tSms=s=>{if(s&&s.includes(UPI_MARK)){const u=parseUPIReceipt(s);if(u){sSms(s);sEx(null);applyUPI(u);return}}sSms(s);if(s.trim().length>4){const e=sms(s);sEx(e);if(e){if(e.amount)sAm(String(e.amount));if(e.category)sCt(e.category);if(e.merchant){sMc(e.merchant);if(!iE)applyMerchantMemory(e.merchant)}if(e.bank)sBk(e.bank);if(e.cardType)sCt2(e.cardType);if(e.cardLast4)sC4(e.cardLast4);sDt(e.date||presetDate||Date.now());sTm(timeFor(e.date,e.time));if(e.amount)sKp(false)}}else sEx(null)};
const[upiR,sUpiR]=useState(null);
// Fill the form from a parsed UPI receipt. Merchant memory decides category (and maybe the
// account); the receipt's own bank/last-4 wins for the account because it's what was paid from.
const applyUPI=r=>{if(!r)return;sUpiR(r);if(r.amount)sAm(String(r.amount));if(r.merchant){sMc(r.merchant);applyMerchantMemory(r.merchant);const g=merchMem(r.merchant);if(!g||!g.category){const s2=sms(`Rs ${r.amount||1} spent at ${r.merchant} on`);if(s2&&s2.category&&s2.category!=="other"&&mp[s2.category]){sCt(s2.category);sCatGrp(catGroupId(s2.category));sNw(catNW(s2.category))}}}if(r.amount)sKp(false);if(r.date){sDt(r.date);sTm(timeFor(r.date,r.time))}else if(r.time)sTm(r.time);const m=upiMatchAccount(r,accounts,cards,data.expenses);if(m&&m.cardId){sMop("card");sCId(m.cardId);sAId(null)}else if(m&&m.accountId){sMop("account");sAId(m.accountId);sCId(null)}else if(m){sMop("account");sCId(null);sAId(a0=>(accounts.find(x=>x.id===a0&&x.type!=="cash")?a0:null))}};
useEffect(()=>{if(iE)return;const r=window.__upi;window.__upi=null;if(r)applyUPI(r)},[]);
const upiApRef=useRef(null);upiApRef.current=applyUPI;useEffect(()=>{if(iE)return;const h=()=>{const r=window.__upi;window.__upi=null;if(r&&upiApRef.current)upiApRef.current(r)};window.addEventListener("etp-upi",h);return()=>window.removeEventListener("etp-upi",h)},[]);
const pCl=async()=>{try{tSms(await navigator.clipboard.readText())}catch{alert("Clipboard blocked. Paste into the box.")}};
const padDone=()=>{if(iX&&ev2!=null)sAm(String(ev2));sKp(false)};
const op=s=>{if(!am)return;const l=am.slice(-1);if("+-*/×÷".includes(l))sAm(am.slice(0,-1)+s);else sAm(am+s)};
const oPh=async fs2=>{const ls=[];for(const f of fs2){if(!f.type.startsWith("image/"))continue;let d2;if(f.size>2.5e6){d2=await resizeImg(f,1200,0.75);if(d2.length>3.35e6)d2=await resizeImg(f,900,0.6);if(d2.length>3.35e6)d2=await resizeImg(f,700,0.5);if(d2.length>3.35e6)d2=await resizeImg(f,500,0.4);}else{d2=await new Promise(r=>{const rd2=new FileReader();rd2.onload=()=>r(rd2.result);rd2.readAsDataURL(f)})}const pid="pht_"+uid();let stored=false;try{await idbPutFile(pid,_dataUrlToBlob(d2));stored=true}catch(e3){}ls.push({id:pid,data:d2,name:f.name,_idb:stored})}sPh([...ph,...ls])};
const phSrc=usePhotoSrc(ph);
const cbFields=(amt,total)=>{const ch0=mop==="card"&&cId&&!iI?{channel:chn||cbChannelOf({merchant:mc,category:ct})}:{};const blank={...(iE&&(editing.cashback||editing.cashbackPct)?{cashback:0,cashbackPct:null,cashbackManual:false,cashbackStatus:null}:{}),...ch0};if(iI||mop!=="card"||!cId||isCardBill)return blank;const p=parseFloat(cbPct),mh=cbAmtS!=null&&parseFloat(cbAmtS)>0,v=mh?cbR2(parseFloat(cbAmtS)*(total>0?amt/total:1)):(p>0?cbAmt(amt,p):0);if(!(v>0))return blank;return{...ch0,cashback:v,cashbackPct:p>0?p:null,cashbackManual:mh,cashbackStatus:cbSt==="received"?"received":"pending"}};
const sv=()=>{if(!va)return;if(upiR&&!iE)upiRememberAccount(upiR,mop==="card"?(cId?{cardId:cId}:null):(aId?{accountId:aId}:null));try{((iE&&editing.photos)||[]).forEach(op=>{if(op&&op.id&&!ph.some(p2=>p2.id===op.id))idbDelFile(String(op.id))})}catch(e){}const isCB=!iI&&isCardBill;const photosOut=ph.length?ph.map(p=>(p._idb||!p.data)?{id:p.id,name:p.name||null}:{id:p.id,name:p.name||null,data:p.data}):null;onSave({expense:{type:isCB?"card-payment":tp,amount:ev2,accountId:aId,cardId:isCB?(billTargetCard||null):(!iI&&mop==="card"?cId||null:null),payMode:isCB?"account":(iI?"account":mop),category:ct,subcategory:sb||null,needWant:isCB?null:(iI?null:nw),merchant:mc.trim()||(isCB?"Credit card bill":null),payee:py.trim()||null,note:nt.trim()||null,photos:photosOut,bank:bk.trim()||null,cardType:ct2.trim()||null,cardLast4:c4||null,date:tm?tsWithTime(dt,tm):dt,hasTime:!!tm,currency:ex?.currency||acc?.currency||currency,source:isCB?"card-payment":(upiR&&!iE?"upi":md==="paste"?"sms":(iE?editing.source:"manual")),upiRef:iE?(editing.upiRef||undefined):(upiR?(upiRefOf(upiR)||undefined):undefined),upiVpa:iE?(editing.upiVpa||undefined):(upiR&&upiR.vpa||undefined),reimbursable:!iI&&!isCB&&reimb?true:undefined,cardBill:isCB?true:undefined,threadId:isCB?null:(expThread||null),...cbFields(ev2,ev2),...(gsAvail&&gItems&&gItems.length?{groceryItems:gItems,grocery:true}:/* items removed in the item editor */(iE&&gsExisting.length&&!(gItems&&gItems.length)?{groceryItems:null}:{}))},makeRecurring:isCB?false:rc,frequency:(!isCB&&rc)?fq:null,makeProfile:isCB?false:pf,...(lendActive?lendPayload:(iE&&(editing.lends||[]).length?{lends:[],newPeople:[]}:{}))})};
const svSplit=()=>{if(!splitValid)return;const isCardMop=mop==="card";const sid="spl_"+uid();const base={type:"expense",accountId:aId,cardId:isCardMop?(cId||null):null,payMode:mop,merchant:mc.trim()||null,payee:py.trim()||null,bank:bk.trim()||null,cardType:ct2.trim()||null,cardLast4:c4||null,date:tm?tsWithTime(dt,tm):dt,hasTime:!!tm,currency:acc?.currency||currency,source:"split",upiRef:upiR?(upiRefOf(upiR)||undefined):undefined,reimbursable:reimb?true:undefined,threadId:expThread||null,splitId:sid,splitTotal:r2(ev2),splitCount:lines.length};const arr=lines.map((ln,i)=>({...base,amount:r2(parseFloat(ln.amt)||0),...cbFields(r2(parseFloat(ln.amt)||0),ev2),category:ln.cat,subcategory:null,needWant:catNW(ln.cat),note:(ln.note||"").trim()||nt.trim()||null,splitIndex:i}));if(ph.length){arr[0].photos=ph.map(p=>(p._idb||!p.data)?{id:p.id,name:p.name||null}:{id:p.id,name:p.name||null,data:p.data})}onSaveMany&&onSaveMany(arr)};
const cs=iI?ciAll().filter(x=>x.id!=="savings_deposit"||ct==="savings_deposit"):ceAll(),mp=(()=>{const base=iI?{...MI,...Object.fromEntries(_custCI.map(x=>[x.id,x]))}:{...ME,...Object.fromEntries(_custCE.map(x=>[x.id,x]))};/* categoryOverrides carry renamed and added subcategories; without merging them here the add-expense chips silently disagree with Settings → Categories and the Groceries manager. */const out={};for(const k in base){const ov=_catOv[k];out[k]=ov?{...base[k],...ov}:base[k]}return out})(),ucr=cards.filter(c2=>!c2.isExternal);
const moveCatToGroup=(id,grp)=>{if(!persist)return;if((data.customExpenseCategories||[]).some(x=>x.id===id)){persist({customExpenseCategories:(data.customExpenseCategories||[]).map(x=>x.id===id?{...x,grp}:x)})}else{const ov=data.categoryOverrides||{};persist({categoryOverrides:{...ov,[id]:{...(ov[id]||{}),grp}}})}};
const ccCards=cards.filter(x=>x.type==="credit");
const bGuess=(!iI)?cardBillGuess({type:"expense",merchant:mc,payee:py,note:nt,category:ct},cards):{match:false,cardId:null};
useEffect(()=>{if(cbTouched||iI||mop!=="card"||!cId)return;if(iE&&editing.cardId===cId&&editing.category===ct&&(editing.merchant||"")===mc&&(editing.channel||null)===chn)return;const cr0=cards.find(x=>x.id===cId);const r=cbRateFor(cr0,{category:ct,merchant:mc,channel:chn});sCbPct(r.pct>0?String(r.pct):"");sCbAmtS(null)},[cId,mop,iI,ct,mc,chn]);
useEffect(()=>{if(iE||iI||ccTouched)return;if(bGuess.match){sIsCardBill(true);sMore(true);if(bGuess.cardId)sBillTargetCard(p=>p||bGuess.cardId)}else sIsCardBill(false)},[bGuess.match,bGuess.cardId,iE,iI,ccTouched]);
const billGuess=(!iI&&mop==="account"&&onCardPayment)?cardBillGuess({type:"expense",merchant:mc,payee:py,note:nt,category:ct},cards):{match:false,cardId:null};
const billLikely=billGuess.match&&ccCards.length>0&&!isCardBill&&!split;
const effPayCard=payCardId||billGuess.cardId||(ccCards[0]&&ccCards[0].id)||null;
const recAsPay=()=>{if(!effPayCard||!aId||!(ev2>0))return;onCardPayment({cardId:effPayCard,accountId:aId,amount:ev2,date:dt})};
return o(Fragment,{children:[o("div",{className:"fi",onFocus:e=>{const el=e.target;if(el.matches("input,textarea,select")&&el.getAttribute("aria-label")!=="Amount")sKp(false)},style:{paddingTop:16,paddingBottom:32},children:[
  t(SH,{title:t("em",{children:iE?(iI?"Edit income":"Edit expense"):(iI?"New income":"New expense")}),onBack:onCancel}),
  !iE&&t("div",{style:{padding:"0 24px",marginBottom:10},children:o("div",{className:"f",style:{gap:4,padding:4,background:c.aurora?c.sf2:c.sfg,borderRadius:c.aurora?14:12,border:c.aurora?"none":`1px solid ${c.brs}`},children:[
    o("button",{onClick:()=>{sTp("expense");sCt("food");sSb(null)},className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:iI?"transparent":(c.aurora?c.sfg:c.sf3),boxShadow:!iI&&c.aurora?cardSh():undefined,color:iI?c.td:c.co,border:iI||c.aurora?"1px solid transparent":`1px solid ${c.co}50`,borderRadius:c.aurora?11:9,minHeight:c.aurora?40:undefined,fontSize:13,fontWeight:iI?400:600},children:[t(ADR,{size:14})," Expense"]}),
    o("button",{onClick:()=>{sTp("income");sCt("salary");sSb(null);sSplit(false)},className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:iI?(c.aurora?c.sfg:c.sf3):"transparent",boxShadow:iI&&c.aurora?cardSh():undefined,color:iI?c.mt:c.td,border:iI&&!c.aurora?`1px solid ${c.mt}50`:"1px solid transparent",borderRadius:c.aurora?11:9,minHeight:c.aurora?40:undefined,fontSize:13,fontWeight:iI?600:400},children:[t(TrendingUp,{size:14})," Income"]}),
  ]})}),
  iI&&!iE&&onView&&t("div",{style:{padding:"0 24px",marginBottom:12},children:t("button",{onClick:()=>onView("transfer:save"),className:"w100 act95 tr f ia",style:{gap:10,padding:"10px 12px",background:c.mt+"12",border:`1px dashed ${c.mt}66`,borderRadius:12,textAlign:"left",color:c.td,fontSize:12,lineHeight:1.4},children:[t("span",{style:{fontSize:16},children:"🐖"}),t("span",{children:"Saving money or moving it between your accounts? That isn't income — use Move money."})]})}),
  !iE&&o("div",{className:"f fw",style:{gap:8,padding:"0 24px",marginBottom:10},children:[
    o("button",{onClick:()=>sMd(md==="paste"?"manual":"paste"),"aria-pressed":md==="paste",className:"act95 trt f ia",style:{gap:6,minHeight:34,background:md==="paste"?c.ac:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,padding:"6px 12px",color:md==="paste"?(c.onAc||"#0a0a0a"):c.td,fontSize:12,fontWeight:600},children:[t(Sparkles,{size:14})," Smart paste"]}),
    !upiR&&onUpi&&(()=>{try{return localStorage.getItem("etp-upi-pill")!=="off"}catch(e){return true}})()&&o("button",{onClick:onUpi,className:"act95 trt f ia",style:{gap:6,minHeight:34,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,padding:"6px 12px",color:c.td,fontSize:12,fontWeight:600},children:[t("span",{children:"📲"}),"From UPI receipt"]}),
  ]}),
  upiR&&!iE&&(()=>{const mAcc=mop==="card"?(cards.find(x=>x.id===cId)):(accounts.find(x=>x.id===aId));const acLbl=(upiR.bank?upiR.bank.toUpperCase()+" ":"")+(upiR.last4?"••"+upiR.last4:"");const warn=upiR.status==="failed"?"This receipt says the payment FAILED. You were probably not charged.":upiR.status==="pending"?"This payment is still pending. Save it only if the money has left your account.":null;return o("div",{style:{margin:"0 24px 16px",padding:"11px 13px",background:warn?"#7f1d1d33":`linear-gradient(135deg,${c.ac}1c 0%,${c.sfg} 65%)`,border:`1px solid ${warn?"#ef4444aa":c.ac+"40"}`,borderRadius:14,fontSize:12,color:c.td,lineHeight:1.5},children:[
    t("div",{style:{fontSize:13,fontWeight:650,color:c.tx,marginBottom:2},children:"📲 From your UPI receipt"+(upiR.app?" · "+upiR.app:"")}),
    warn?t("div",{style:{color:"#fca5a5",fontWeight:600},children:"⚠️ "+warn}):null,
    upiR.alt!=null&&upiR.amount!=null&&(()=>{const cur=parseFloat(am),other=Math.abs(cur-upiR.amount)<0.005?upiR.alt:upiR.amount,shown=Math.abs(cur-upiR.amount)<0.005?upiR.amount:upiR.alt;return o("div",{className:"f ia",style:{gap:8,flexWrap:"wrap",margin:"4px 0 6px",padding:"8px 10px",background:c.sf2,borderRadius:10,border:`1px solid ${c.cr}66`},children:[t("span",{style:{flex:"1 1 160px",color:c.tx},children:"The ₹ sign may have been read as a digit. Using "+fm(shown,currency)+"."}),t("button",{onClick:()=>sAm(String(other)),className:"act95 trt",style:{background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:999,padding:"6px 12px",fontSize:12,fontWeight:700},children:"Use "+fm(other,currency)})]})})(),
    t("div",{children:!upiR.amount?"Couldn’t read the amount. Type it in below.":!upiR.date?"No date on the receipt, so it’s set to now.":acLbl?(mAcc?`Paid from ${acLbl}, matched to ${mAcc.name}${mAcc.last4?" ··"+mAcc.last4:""}. Change it below if that’s wrong.`:`Paid from ${acLbl}. Pick that account below and it’ll be remembered next time.`):"Check the details below and tap Save."}),upiR.raw?t("details",{style:{marginTop:6},children:[t("summary",{style:{fontSize:12,color:c.tm,cursor:"pointer"},children:"What the shortcut copied"}),t("pre",{style:{margin:"6px 0 0",maxHeight:180,overflow:"auto",whiteSpace:"pre-wrap",fontSize:12,lineHeight:1.4,color:c.td,fontFamily:"ui-monospace,Menlo,monospace",background:c.sf2,borderRadius:8,padding:8},children:upiR.raw})]}):null]})})(),
  !iE&&md==="paste"&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Paste bank SMS / notification"}),o("button",{onClick:pCl,className:"act95 trt f ia",style:{gap:4,fontFamily:'var(--nf)',fontSize:12,color:c.ac,background:"transparent",border:"none",padding:"4px 8px"},children:[t(Clp,{size:13})," Paste"]})]}),
    t("textarea",{value:smsT,onChange:e=>tSms(e.target.value),placeholder:"e.g., Rs.1,250.00 spent on HDFC Credit Card xx4321 at SWIGGY on 15-Apr-26",rows:4,style:{width:"100%",background:c.sfg,border:`1px solid ${ex?c.ac:c.brs}`,borderRadius:14,padding:14,color:c.tx,fontSize:14,outline:"none",resize:"none",fontFamily:'var(--tf)'}}),
    ex&&o("div",{style:{marginTop:12,background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,overflow:"hidden"},children:[
      o("div",{className:"f ia",style:{gap:8,padding:"10px 14px",background:"rgba(219,255,77,0.06)",borderBottom:`1px solid ${c.brs}`},children:[t(Check,{size:12,color:c.ac}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac},children:"Extracted · review"})]}),
      o("div",{className:"g g2",style:{padding:16,gap:16,fontSize:13},children:[
        t(KV,{label:"Amount",value:ex.amount?`${ex.currency}${ex.amount}`:"—"}),
        t(KV,{label:"Date",full:true,value:ex.date?new Date(ex.date).toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+(ex.time?" · "+fmT(tsWithTime(ex.date,ex.time)):""):(ex.time?fmT(tsWithTime(Date.now(),ex.time)):"—")}),
        t(KV,{label:"Bank",value:ex.bank||"—"}),
        t(KV,{label:"Card",value:ex.cardType?`${ex.cardType}${ex.cardLast4?` ····${ex.cardLast4}`:""}`:"—"}),
        t(KV,{label:"Merchant",value:ex.merchant||"—",full:true}),
      ]}),
    ]}),
  ]}),
  o("div",{"data-hero":"amount",className:c.aurora?"amt-hero":undefined,style:c.aurora?{margin:"0 24px 10px",padding:"12px 16px 8px",textAlign:"center",borderRadius:22,background:`linear-gradient(135deg,${c.g1} 0%,${c.g2} 55%,${c.g3} 100%)`,boxShadow:"0 14px 34px rgba(106,82,230,.30)",color:"#FFFFFF"}:{padding:"0 24px",marginBottom:12,textAlign:"center"},children:[
    t("div",{style:{fontSize:13,fontWeight:600,color:c.aurora?"rgba(255,255,255,.86)":c.tm,marginBottom:2},children:iI?"Amount received":"Amount"}),
    o("div",{className:"f ia jc",style:{gap:4,minHeight:54},children:[
      t("span",{style:{fontFamily:'var(--nf)',fontSize:28,color:c.aurora?"rgba(255,255,255,.86)":am?c.td:c.tm,fontWeight:c.aurora?600:400},children:ex?.currency||acc?.currency||currency}),
      t("input",{type:"text",inputMode:"none",value:am,onFocus:()=>sKp(true),onClick:()=>sKp(true),onKeyDown:e=>{if(e.key==="Enter")padDone()},onChange:e=>{const v=e.target.value.replace(/[^\d.+\-*/×÷() ]/g,"");sAm(v)},placeholder:"0","aria-label":"Amount",style:{fontFamily:'var(--nf)',fontSize:am.length<=9?44:am.length<=14?34:26,fontWeight:c.aurora?700:300,background:"transparent",border:"none",outline:"none",color:c.aurora?"#FFFFFF":c.tx,textAlign:"center",width:`${Math.max(1,am.length)*0.64+0.2}em`,maxWidth:"calc(100% - 56px)",minWidth:0,letterSpacing:-1.5,caretColor:c.aurora?"#FFFFFF":c.ac}}),
      t("span",{"aria-hidden":"true",style:{fontSize:28,visibility:"hidden"},children:ex?.currency||acc?.currency||currency}),
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:13,color:iX?(c.aurora?"#FFFFFF":c.ac):"transparent",height:18,marginTop:2},children:iX&&ev2!=null?`= ${fm(ev2,acc?.currency||currency)}`:"\u00A0"}),
  ]}),
  kp&&t(AmountPad,{am,sAm,onOp:op,onDone:padDone}),
  !split&&t(EdRow,{label:iI?"Income source":"Category",icon:co(ct)?.emoji,value:(co(ct)?.label||"Choose")+(sb?" · "+sb:""),open:catOpen,onClick:()=>{sKp(false);sAccOpen(false);sCatOpen(v=>!v)}}),
  catOpen&&!split&&o(Fragment,{children:[
  !split&&o("div",{style:{marginBottom:20},children:[
    o("div",{style:{padding:"0 24px",marginBottom:8,display:"flex",alignItems:"center",gap:10},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,flexShrink:0},children:iI?"Income source":"Category"}),o("div",{className:"f ia",style:{flex:1,background:c.sfg,border:`1px solid ${catQ?c.ac+"66":c.brs}`,borderRadius:8,padding:"5px 9px",gap:5},children:[t(Srch,{size:12,color:catQ?c.ac:c.tm}),t("input",{value:catQ,onChange:e=>sCatQ(e.target.value),placeholder:"search across all groups…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:12,fontFamily:'var(--tf)'}}),catQ&&t("button",{onClick:()=>sCatQ(""),style:{background:"transparent",border:"none",color:c.tm,padding:0,display:"flex"},children:t(X,{size:11})})]})]}),
    o("div",{style:{display:"flex",height:260},children:[
      !iI&&!catReo&&!catMove&&t("div",{style:{display:"flex",flexDirection:"column",gap:4,overflowY:"auto",paddingLeft:24,paddingRight:6,flexShrink:0},children:CE_GROUPS.filter(g=>g.id!=="more"||cs.some(x=>catGroupId(x.id)==="more")).map(g=>{const on=!catQ&&catGrp===g.id;return t("button",{key:g.id,onClick:()=>sCatGrp(g.id),className:"act95 tr",style:{display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"7px 4px",width:54,background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:10,gap:2,flexShrink:0},children:[t("span",{style:{fontSize:14},children:g.emoji}),t("span",{style:{fontSize:12,fontFamily:'var(--nf)',color:on?c.tx:c.td,lineHeight:1.2,textAlign:"center"},children:g.label})]})})}),
      catReo&&!iI
        ?o("div",{style:{flex:1,overflowY:"auto",paddingLeft:24,paddingRight:24},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:10,textAlign:"center"},children:"↑ ↓ To reorder · hit save order below"}),o("div",{style:{display:"flex",flexDirection:"column",gap:4},children:(catOrd||cs.map(x=>x.id)).map((id,i,arr)=>{const cat2=cs.find(x=>x.id===id);if(!cat2)return null;return o("div",{key:id,className:"f ia",style:{gap:8,padding:"8px 10px",background:c.sf,borderRadius:10,border:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:16},children:cat2.emoji}),t("div",{className:"f1",style:{fontSize:12,color:c.tx,fontWeight:500},children:cat2.label}),o("div",{className:"f",style:{gap:2},children:[t("button",{onClick:()=>{if(i>0){const n=[...arr];[n[i-1],n[i]]=[n[i],n[i-1]];sCatOrd(n)}},disabled:i===0,style:{background:c.sf,border:`1px solid ${c.brs}`,borderRadius:6,color:i===0?c.brs:c.td,padding:"2px 7px",fontSize:13,opacity:i===0?0.3:1},children:"↑"}),t("button",{onClick:()=>{if(i<arr.length-1){const n=[...arr];[n[i],n[i+1]]=[n[i+1],n[i]];sCatOrd(n)}},disabled:i===arr.length-1,style:{background:c.sf,border:`1px solid ${c.brs}`,borderRadius:6,color:i===arr.length-1?c.brs:c.td,padding:"2px 7px",fontSize:13,opacity:i===arr.length-1?0.3:1},children:"↓"})]})]})})})]})
        :catMove&&!iI
        ?o("div",{style:{flex:1,overflowY:"auto",paddingLeft:24,paddingRight:24},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:10,textAlign:"center"},children:"Tap a group to move the category into IT"}),o("div",{style:{display:"flex",flexDirection:"column",gap:6},children:cs.map(cat2=>{const curG=catGroupId(cat2.id);return o("div",{key:cat2.id,style:{padding:"8px 10px",background:c.sf,borderRadius:10,border:`1px solid ${c.brs}`},children:[o("div",{className:"f ia",style:{gap:8,marginBottom:6},children:[t("span",{style:{fontSize:15},children:cat2.emoji}),t("div",{className:"f1",style:{fontSize:12,color:c.tx,fontWeight:500},children:cat2.label})]}),o("div",{className:"f fw",style:{gap:4},children:CE_GROUPS.filter(g=>g.id!=="all").map(g=>{const on=curG===g.id;return t("button",{key:g.id,onClick:()=>moveCatToGroup(cat2.id,g.id),style:{padding:"4px 9px",fontSize:12,fontFamily:'var(--nf)',background:on?c.ac:c.sf2,color:on?(c.onAc||"#0a0a0a"):c.td,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:999,fontWeight:on?700:400,cursor:"pointer"},children:g.emoji+" "+g.label})})})]})})})]})
        :(()=>{const fcs=catQ?cs.filter(cc2=>cc2.label.toLowerCase().includes(catQ.toLowerCase())||cc2.emoji.includes(catQ)):catGrp==="all"||iI?cs:cs.filter(x=>catGroupId(x.id)===catGrp);const pl=(!iI&&!catQ)?8:24;const co2=iI?c.mt:c.ac;
        // A category can be created right where you notice it's missing: a "＋ New" tile at the
        // end of the grid, and — when a search finds nothing — the same tile prefilled with what
        // you typed. Income sources still go through Categories, which is where they're managed.
        const canMake=!iI&&!!persist;
        const tiles=fcs.map(cc2=>{const ac2=ct===cc2.id;return o("button",{key:cc2.id,onClick:()=>{sCatOpen(false);sCt(cc2.id);sSb(null);sSubQ("");sSubGuess(null);sMcHint(false);if(!iI)sNw(catNW(cc2.id));sGItems(a=>a?a.map(x=>({...x,s:grocSnapSub(x.s,cc2.id,data)})):a)},className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?co2:c.brs}`,borderRadius:12},children:[t("span",{style:{fontSize:20},children:cc2.emoji}),t("span",{style:{fontSize:12,color:ac2?c.tx:c.td,fontWeight:ac2?500:400,textAlign:"center",lineHeight:1.2},children:cc2.label})]})});
        if(canMake)tiles.push(t(QuickCatTile,{key:"__newcat",label:catQ.trim()?`Create “${catQ.trim()}”`:"New category",onClick:()=>sNewCat({label:catQ.trim(),group:catQ.trim()?"all":catGrp,onPick:id=>{sCt(id);sSb(null);sSubQ("");sSubGuess(null);sMcHint(false);sNw(catNW(id));sCatQ("");sCatGrp(catGroupId(id))}})}));
        return o("div",{style:{flex:1,overflowY:"auto",paddingLeft:pl,paddingRight:24},children:(fcs.length>0||canMake)?t("div",{className:"g g3",style:{gap:8},children:tiles}):t("div",{style:{padding:"16px 0",color:c.tm,fontSize:12,textAlign:"center"},children:`No match for "${catQ}"`})});})(),
    ]}),
    !iI&&t("div",{style:{padding:`4px ${GUT}px 0`,display:"flex",justifyContent:"flex-end",gap:14},children:catReo?o("div",{className:"f ia",style:{gap:10},children:[t("button",{onClick:()=>{sCatReo(false);sCatOrd(null)},style:{background:"transparent",border:"none",color:c.tm,fontSize:12,fontFamily:'var(--nf)',cursor:"pointer"},children:"Cancel"}),persist&&t("button",{onClick:()=>{const ord=catOrd||cs.map(x=>x.id);persist({categoryOrder:{...(data.categoryOrder||{}),expense:ord}});sCatReo(false);sCatOrd(null)},style:{background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),fontSize:12,fontFamily:'var(--nf)',borderRadius:8,padding:"4px 12px",cursor:"pointer",fontWeight:600},children:"Save order"})]}):catMove?t("button",{onClick:()=>sCatMove(false),style:{background:c.ac,border:"none",color:(c.onAc||"#0a0a0a"),fontSize:12,fontFamily:'var(--nf)',borderRadius:8,padding:"4px 12px",cursor:"pointer",fontWeight:600},children:"Done"}):o("div",{className:"f ia",style:{gap:14},children:[persist&&t("button",{onClick:()=>sCatMove(true),style:{background:"transparent",border:"none",color:c.ac,fontSize:12,fontFamily:'var(--nf)',cursor:"pointer"},children:"↔ Move groups"}),t("button",{onClick:()=>{sCatReo(true);sCatOrd(cs.map(x=>x.id))},style:{background:"transparent",border:"none",color:c.ac,fontSize:12,fontFamily:'var(--nf)',cursor:"pointer"},children:"⇅ Reorder"})]})}),
  ]}),
  ]}),
  capInfo&&capInfo.inPeriod&&(capInfo.pct>=80||capInfo.spent>0)&&(()=>{const over=capInfo.after>capInfo.limit,warn=capInfo.pct>=80;const col=over?c.ro:warn?c.gd:c.mt;const cat0=co(ct)||{};return o("div",{style:{margin:"0 24px 14px",padding:"10px 14px",background:col+"18",border:`1px solid ${col}55`,borderRadius:12},children:[
    t("div",{style:{fontSize:12.5,color:c.tx,lineHeight:1.45},children:over?`This puts ${cat0.label||"this category"} ${fm(capInfo.after-capInfo.limit,currency)} over its ${fm(capInfo.limit,currency)} cap.`:warn?`${Math.round(capInfo.pct)}% of your ${cat0.label||"category"} cap used after this — ${fm(capInfo.limit-capInfo.after,currency)} left.`:`${fm(capInfo.limit-capInfo.after,currency)} left in your ${cat0.label||"category"} cap.`}),
    t("div",{style:{height:5,borderRadius:3,background:c.sf2,marginTop:8,overflow:"hidden"},children:t("div",{style:{height:"100%",width:Math.min(100,capInfo.pct)+"%",background:col,borderRadius:3}})})
  ]})})(),
  !split&&(()=>{const allSubs=mp[ct]?.subs||[];const q=subQ.trim().toLowerCase();const fSubs=q?allSubs.filter(s=>s.toLowerCase().includes(q)):allSubs;const noMatch=!!q&&!allSubs.some(s=>s.toLowerCase()===q);const accCol=iI?c.mt:c.ac;return o("div",{style:{marginBottom:20},children:[
  // --- Grocery subcategory logger -------------------------------------------
  // Break a single grocery expense into subcategory + amount lines. They save as this
  // expense's grocery items, so it stays ONE trip in Groceries while feeding the
  // subcategory breakdown, its filters and the exports.
  gsAvail&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    gItems&&gItems.length?o("div",{style:{background:`linear-gradient(135deg,${c.mt}12,${c.sfg})`,border:`1px solid ${c.mt}44`,borderRadius:12,padding:"12px 14px"},children:[
      o("div",{className:"f ia jb",style:{gap:10},children:[
        o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{fontSize:16},children:"🧺"}),o("div",{className:"tl minw0",children:[
          t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:gItems.length+" item"+(gItems.length===1?"":"s")+" on this bill"}),
          t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:1},children:gItems.slice(0,4).map(x=>x.n).filter(Boolean).join(", ")+(gItems.length>4?"…":"")})]})]}),
        t("button",{onClick:()=>sGEdOpen(true),"aria-label":"Edit items",className:"act95 tr",style:{flexShrink:0,padding:"7px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:12,color:c.ac,fontWeight:600},children:"Edit"})]}),
      (()=>{const sum=r2(grocSum(gItems)),gap=r2((ev2||0)-sum);return o("div",{className:"f ia jb",style:{marginTop:10,fontFamily:'var(--nf)',fontSize:12,color:c.td,gap:8},children:[t("span",{children:"Items "+fm(sum,currency)}),ev2>0&&Math.abs(gap)>=0.01&&t("span",{style:{color:gap>0?c.td:c.mt},children:(gap>0?GROC_UNLISTED+" ":"Bill discount −")+fm(Math.abs(gap),currency)})]})})()]})
    :t("button",{onClick:()=>sGEdOpen(true),"aria-label":"Add items",className:"w100 act95 tr f ia jb",style:{gap:10,background:`linear-gradient(135deg,${c.mt}12,${c.sfg})`,border:`1px dashed ${c.mt}77`,borderRadius:12,padding:"12px 14px",textAlign:"left"},children:[
      o("div",{className:"f ia minw0",style:{gap:10},children:[t("span",{style:{fontSize:16},children:"🧺"}),o("div",{className:"tl minw0",children:[
        t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:"Add items"}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:1,lineHeight:1.4},children:"Scan the bill, paste a list or type what you bought — it feeds your monthly grocery plan"})]})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.mt,fontWeight:600,flexShrink:0},children:"＋ Add"})]}),
    gEdOpen&&t(GroceryEditor,{data,itemsOnly:true,editing:{...(iE?editing:{}),category:ct,amount:ev2||0,groceryItems:gItems||[],merchant:mc,date:dt,photos:ph||[]},
      onSave:pl=>{sGItems(pl.groceryItems&&pl.groceryItems.length?pl.groceryItems:null);if(!(ev2>0)&&pl.amount>0)sAm(String(pl.amount));sGEdOpen(false)},
      onDelete:()=>{sGItems(null);sGEdOpen(false)},onClose:()=>sGEdOpen(false)})]}),
    o("div",{className:"f jb ia",style:{padding:"0 24px",marginBottom:8},children:[
      o("div",{className:"f ia",style:{gap:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:"Subcategory"}),sb&&mcHint&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:accCol,letterSpacing:.3},children:"✨ From history"})]}),
      t("button",{onClick:aiPickSub,disabled:aiPickBusy,style:{background:"transparent",border:"none",padding:0,fontFamily:'var(--nf)',fontSize:12,letterSpacing:.3,color:aiPickBusy?c.tm:accCol,cursor:aiPickBusy?"default":"pointer"},children:aiPickBusy?"Picking…":"✨ Suggest"}),
    ]}),
    t("div",{className:"f sx","data-subrow":"1",style:{padding:"0 24px",gap:6,overflowX:"auto",alignItems:"center"},children:[
      allSubs.length>8&&t("input",{key:"__q",value:subQ,onChange:e=>sSubQ(e.target.value),placeholder:"Search…","aria-label":"Search subcategory",style:{width:96,flexShrink:0,boxSizing:"border-box",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:999,padding:"6px 12px",color:c.tx,fontSize:12,outline:"none",fontFamily:'var(--nf)'}}),
      ...fSubs.map(s=>{const ac2=sb===s,co2=accCol;return t("button",{key:s,onClick:()=>sSb(ac2?null:s),className:"act95 tr",style:{padding:"6px 12px",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?co2:c.brs}`,borderRadius:999,fontSize:12,color:ac2?c.tx:c.td,flexShrink:0,whiteSpace:"nowrap"},children:s})}),
      noMatch&&t("button",{key:"__use",onClick:()=>{sSb(subQ.trim());sSubQ("")},className:"act95 tr",style:{padding:"6px 12px",background:c.sf,border:`1px dashed ${accCol}`,borderRadius:999,fontSize:12,color:accCol,flexShrink:0,whiteSpace:"nowrap"},children:"＋ Use \""+subQ.trim()+"\""}),
    ]}),
    subGuess&&t("div",{style:{padding:`6px ${GUT}px 0`,fontSize:12,color:c.co,lineHeight:1.4},children:subGuess}),
  ]})})(),
  t(EdRow,{label:iI?"Received in":"Account or card",icon:!iI&&mop==="card"?"💳":(acc?.emoji||"🏦"),value:!iI&&mop==="card"?(cards.find(x=>x.id===cId)?.name||"Choose a card"):(acc?.name||"Choose an account"),open:accOpen,onClick:()=>{sKp(false);sCatOpen(false);sAccOpen(v=>!v)}}),
  accOpen&&o(Fragment,{children:[
  !iI&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Mode of payment"}),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.aurora?c.sf2:c.sfg,borderRadius:c.aurora?14:12,border:c.aurora?"none":`1px solid ${c.brs}`},children:[
      o("button",{onClick:()=>{sMop("account");sCId(null)},className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:mop==="account"?(c.aurora?c.sfg:c.ac):"transparent",boxShadow:mop==="account"&&c.aurora?cardSh():undefined,color:mop==="account"?(c.aurora?c.tx:(c.onAc||"#0a0a0a")):c.td,borderRadius:c.aurora?11:9,minHeight:c.aurora?40:undefined,fontSize:13,fontWeight:mop==="account"?700:400,border:"none"},children:"🏦 Account"}),
      o("button",{onClick:()=>sMop("card"),className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:mop==="card"?(c.aurora?c.sfg:c.ac):"transparent",boxShadow:mop==="card"&&c.aurora?cardSh():undefined,color:mop==="card"?(c.aurora?c.tx:(c.onAc||"#0a0a0a")):c.td,borderRadius:c.aurora?11:9,minHeight:c.aurora?40:undefined,fontSize:13,fontWeight:mop==="card"?700:400,border:"none"},children:"💳 Card"}),
    ]}),
  ]}),
  (iI||mop==="account")&&o("div",{style:{marginBottom:20},children:[
    t("div",{style:{padding:"0 24px",marginBottom:12,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Account"}),
    t("div",{className:"f sx",style:{padding:"0 24px",gap:8,overflowX:"auto"},children:accounts.map(a=>{const ac2=aId===a.id;return o("button",{key:a.id,onClick:()=>{sAId(a.id);sAccOpen(false)},className:"act95 tr f ia",style:{gap:8,padding:"10px 12px",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:ac2?c.tx:c.td,fontWeight:ac2?500:400},children:[t("span",{children:a.emoji}),t("span",{children:a.name})]})})}),
  ]}),
  !iI&&mop==="card"&&(()=>{const cq=cardQ.trim().toLowerCase();const fcards=cq?ucr.filter(cr=>(cr.name||"").toLowerCase().includes(cq)||String(cr.last4||"").includes(cq)||(cr.network||"").toLowerCase().includes(cq)):ucr;return o("div",{style:{marginBottom:20},children:[
    o("div",{className:"f jb",style:{padding:"0 24px",marginBottom:12,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:[t("span",{children:"Credit / debit card"}),t("span",{children:"Select card"})]}),
    ucr.length===0
      ?t("div",{style:{margin:"0 24px",padding:"14px 16px",background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,fontSize:12,color:c.tm,textAlign:"center"},children:"No cards added yet. Go to Cards section to add one."})
      :o(Fragment,{children:[
          ucr.length>1&&o("div",{className:"f ia",style:{margin:"0 24px 10px",gap:8,background:c.sfg,border:`1px solid ${cardQ?c.ac+"66":c.brs}`,borderRadius:10,padding:"8px 11px"},children:[t(Srch,{size:13,color:cardQ?c.ac:c.tm}),t("input",{value:cardQ,onChange:e=>sCardQ(e.target.value),placeholder:"Search cards by name, last 4, or network…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--tf)',minWidth:0}}),cardQ&&t("button",{onClick:()=>sCardQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0},children:t(X,{size:12})})]}),
          fcards.length===0
            ?t("div",{style:{margin:"0 24px",padding:"12px 16px",fontSize:12,color:c.tm,textAlign:"center"},children:`No cards match "${cardQ}"`})
            :o("div",{className:"f sx",style:{padding:"0 24px",gap:8,overflowX:"auto"},children:[
                ...fcards.map(cr=>{const ac2=cId===cr.id;return o("button",{key:cr.id,onClick:()=>{sCId(cr.id);sAccOpen(false)},className:"act95 tr f ia",style:{gap:8,padding:"10px 12px",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:ac2?c.tx:c.td,fontWeight:ac2?500:400},children:[t("span",{style:{fontSize:14},children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["··",cr.last4]})]})})
              ]}),
        ]}),
  ]})})(),
  ]}),
  !aId&&!cId&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.co,padding:"10px 14px",background:c.co+"12",borderRadius:10,border:`1px solid ${c.co}30`},children:"⚠ Select an account or card above to enable saving"}),
  ]}),
  // Best card for this spend, from every card's cashback rules and cap left; one tap switches to it.
  !iI&&!isCardBill&&ev2>0&&cards.length>0&&(()=>{
    const x={amount:ev2,category:ct,merchant:mc,channel:chn,date:dt},rk=cbBest(data,x),b=rk[0];
    if(!b||!(b.get>0))return null;const mine=mop==="card"?rk.find(r=>r.card.id===cId):null;
    if(mine&&b.get-mine.get<0.5)return null;
    return t("button",{"data-cbbest":b.card.id,onClick:()=>{sMop("card");sCId(b.card.id);sCbTouched(false)},className:"act98 trt",style:{display:"block",width:"calc(100% - 48px)",margin:"0 24px 14px",textAlign:"left",
      padding:"11px 14px",borderRadius:14,border:`1px solid ${c.mt}55`,background:c.mt+"12",color:"inherit"},children:o("div",{className:"f ia jb",style:{gap:10},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:13,fontWeight:600,color:c.tx},children:"🏆 Best card: "+b.card.name}),
        t("div",{className:"tru",style:{fontSize:12,color:c.tm,marginTop:2},children:`${b.why} · ${b.pct}%`+(mine?` · ${fm(cbR2(b.get-mine.get),currency)} more than ${mine.card.name}`:"")+(b.cy?` · ${b.freeDays} interest-free days`:"")})]}),
      o("div",{style:{textAlign:"right",flexShrink:0},children:[t("div",{style:{fontFamily:"var(--nf)",fontSize:15,fontWeight:600,color:c.mt},children:fm(b.get,currency)}),t("div",{style:{fontSize:12,color:c.ac},children:"Use"})]})]})})})(),
  !iI&&mop==="card"&&!!cId&&!isCardBill&&(()=>{
    const cr=cards.find(x=>x.id===cId)||{},rule=cbRateFor(cr,{category:ct,merchant:mc,channel:chn}),chG=cbChannelOf({category:ct,merchant:mc,channel:chn}),pN=parseFloat(cbPct),auto=pN>0&&ev2>0?cbAmt(ev2,pN):0,man=cbAmtS!=null,shown=man?cbAmtS:(auto>0?String(auto):""),amtN=parseFloat(shown)||0;
    const quick=[...new Set([cr.cashbackPct>0?Number(cr.cashbackPct):null,1,2,5,10].filter(x=>x!=null))];
    const lb={fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:5},bx={background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 11px",gap:6},ip={flex:1,minWidth:0,width:"100%",background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)'},sf={fontFamily:'var(--nf)',fontSize:13,color:c.tm};
    return o("div",{style:{padding:"0 24px",marginBottom:20},children:[
      o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"💸 Cashback · optional"}),cbHasRules(cr)&&t("span",{"data-cbwhy":"1",style:{fontSize:12,color:rule.excl?c.ro:c.tm},children:rule.why+(rule.pct>0?" · "+rule.pct+"%":"")})]}),
      o("div",{className:"f ia",style:{gap:6,marginBottom:8},children:[t("span",{style:{fontSize:12,color:c.tm,marginRight:2},children:"Bought"}),
        cbChip(chG==="online","🌐 Online",()=>{sChn("online");sCbTouched(false)},"on"),cbChip(chG==="offline","🏬 In-store",()=>{sChn("offline");sCbTouched(false)},"off"),
        !chn&&t("span",{style:{fontSize:12,color:c.tm},children:"· guessed"})]}),
      o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${amtN>0?c.mt+"66":c.brs}`,padding:"12px 14px"},children:[
        o("div",{className:"f",style:{gap:10,alignItems:"flex-end"},children:[
          o("div",{className:"f1 minw0",children:[t("div",{style:lb,children:"Rate"}),o("div",{className:"f ia",style:bx,children:[t("input",{value:cbPct,inputMode:"decimal",placeholder:"0","aria-label":"Cashback percent",onChange:e=>{sCbTouched(true);sCbPct(cbPctClean(e.target.value));sCbAmtS(null)},style:ip}),t("span",{style:sf,children:"%"})]})]}),
          t("span",{style:{color:c.tm,fontSize:18,paddingBottom:9},children:"="}),
          o("div",{className:"f1 minw0",children:[t("div",{style:lb,children:"Cashback"}),o("div",{className:"f ia",style:bx,children:[t("span",{style:sf,children:currency}),t("input",{value:shown,inputMode:"decimal",placeholder:"0","aria-label":"Cashback amount",onChange:e=>{const v=e.target.value.replace(/[^\d.]/g,"");sCbTouched(true);sCbAmtS(v===""?null:v);if(v!==""&&ev2>0)sCbPct(String(cbR2(parseFloat(v)/ev2*100)))},style:ip})]})]})]}),
        o("div",{className:"f fw",style:{gap:6,marginTop:10},children:quick.map(v=>cbChip(pN===v&&!man,v+"%",()=>{sCbTouched(true);sCbPct(String(v));sCbAmtS(null)},"q"+v))}),
        amtN>0&&o("div",{children:[
          t("div",{style:{fontSize:12,color:c.mt,marginTop:10,lineHeight:1.4},children:man?`${fm(amtN,currency)} typed by hand${ev2>0?` · about ${cbR2(amtN/ev2*100)}% of ${fm(ev2,currency)}`:""}`:`${pN}% of ${fm(ev2,currency)} = ${fm(amtN,currency)}`}),
          o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[t("span",{style:{fontSize:12,color:c.tm},children:"Status"}),cbChip(cbSt==="pending","⏳ Pending",()=>sCbSt("pending"),"p",c.gd),cbChip(cbSt==="received","✓ Received",()=>sCbSt("received"),"r",c.mt)]})]})
      ]})
    ]})
  })(),
  o("div",{style:{display:"grid",gridTemplateColumns:"minmax(0,2fr) minmax(0,3fr)",gap:8,padding:"0 24px",marginBottom:12},children:[
    o("div",{className:"minw0",children:[
      o("div",{className:"f ia jb",style:{marginBottom:6,minHeight:18},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Date"}),t("span",{style:{fontSize:12,color:c.tm},children:rd(dt)})]}),
      t("div",{className:"f ia",style:{height:48,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"0 10px"},children:t("input",{type:"date","aria-label":"Date",value:dStr(dt),onChange:e=>sDStr(e.target.value),style:{width:"100%",minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)',colorScheme:c.dk?"dark":"light"}})}),
    ]}),
    o("div",{className:"minw0",children:[
      o("div",{className:"f ia",style:{gap:12,marginBottom:6,minHeight:18},children:[t("label",{style:{flex:1,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Time"}),
        t("button",{onClick:()=>sTm(tmStr(Date.now())),style:{background:"transparent",border:"none",padding:0,color:c.ac,fontSize:12},children:"Now"}),
        tm&&t("button",{onClick:()=>sTm(""),"aria-label":"Clear time",style:{background:"transparent",border:"none",padding:0,color:c.tm,fontSize:12},children:"Clear"})]}),
      t("div",{className:"f ia jc",style:{height:48,background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"0 6px"},children:t(TimeField,{tight:true,value:tm,onChange:v=>sTm(v),style:{width:"100%",flexWrap:"nowrap"}})}),
    ]}),
  ]}),
  o("div",{style:{padding:"0 24px",marginBottom:12},children:[
      o("div",{className:"f ia jb",style:{marginBottom:6},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Merchant"}),mcHint&&t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,letterSpacing:.3},children:"✨ From history"})]}),
      o("div",{className:"f ia",style:{background:c.sfg,borderRadius:12,border:`1px solid ${c.brs}`,padding:"12px 14px",gap:8},children:[t("input",{type:"text",value:mc,onChange:e=>{sMc(e.target.value);sMcHint(false)},onBlur:()=>applyMerchantMemory(mc),placeholder:"e.g., Starbucks",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}})]}),
  ]}),
  t(EdRow,{label:"More options",value:[nt&&"note",py&&"payee",ph.length&&"photos",reimb&&"reimbursable",lendRows.length&&"lending",expThread&&"thread",isCardBill&&"card bill",rc&&"recurring",pf&&"quick-add"].filter(Boolean).join(", ")||"Need or want, split, note, photos…",open:more,onClick:()=>{sKp(false);sMore(v=>!v)}}),
  more&&o(Fragment,{children:[
  !iI&&!split&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Need or want"}),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.aurora?c.sf2:c.sfg,borderRadius:c.aurora?14:12,border:c.aurora?"none":`1px solid ${c.brs}`},children:[["need","want"].map(k=>{const on=nw===k,col=NW_META[k].color;return o("button",{key:k,onClick:()=>sNw(k),className:"act95 tr f ia jc",style:{flex:1,padding:"10px 0",gap:6,background:on?col+"26":"transparent",color:on?c.tx:c.td,border:on?`1px solid ${col}`:"1px solid transparent",borderRadius:9,fontSize:13,fontWeight:on?600:400},children:[(k==="need"?"🧷 ":"✨ ")+NW_META[k].label]})})]}),
  ]}),
  !iI&&!iE&&!isCardBill&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t(TR,{icon:t("span",{style:{fontSize:16},children:"🧩"}),label:"Split across categories",subtitle:split?`One payment · ${lines.length} categories`:"One card/account payment, many categories",active:split,onToggle:toggleSplit}),
    split&&t("div",{style:{marginTop:8,fontSize:12,color:c.tm,lineHeight:1.5},children:"Enter the total above, then break it into categories below. Each piece is logged separately so category totals stay exact — and they stay linked as one payment."})
  ]}),
  !iI&&split&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Split into categories"}),
    ...lines.map(ln=>o("div",{key:ln.id,style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 12px",marginBottom:8},children:[
      o("div",{className:"f ia minw0",style:{gap:8},children:[
        o("button",{onClick:()=>sSplitPickFor(ln.id),className:"act95 trt f ia minw0",style:{gap:6,padding:"9px 10px",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,flex:"0 1 132px",textAlign:"left"},children:[t("span",{style:{fontSize:15,flexShrink:0},children:co(ln.cat).emoji}),t("span",{className:"tru f1",style:{fontSize:12,color:c.tx},children:co(ln.cat).label}),t("span",{style:{color:c.tm,fontSize:12,flexShrink:0},children:"▾"})]}),
        o("div",{className:"f ia f1 minw0",style:{gap:3,background:c.sf,border:`1px solid ${c.brs}`,borderRadius:10,padding:"9px 10px"},children:[t("span",{style:{fontSize:12,color:c.tm,fontFamily:'var(--nf)',flexShrink:0},children:acc?.currency||currency}),t("input",{type:"text",inputMode:"decimal",size:1,value:ln.amt,onChange:e=>updLine(ln.id,{amt:e.target.value.replace(/[^\d.]/g,"")}),placeholder:"0",style:{flex:1,minWidth:0,width:"100%",background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--nf)',textAlign:"right"}})]}),
        lines.length>2&&t("button",{onClick:()=>delLine(ln.id),className:"act90 trt",style:{flexShrink:0,padding:5,background:"transparent",border:"none",color:c.tm,display:"flex"},children:t(X,{size:15})})
      ]}),
      o("div",{className:"f ia",style:{gap:8,marginTop:8},children:[
        t("input",{value:ln.note,onChange:e=>updLine(ln.id,{note:e.target.value}),placeholder:"item note (optional)",style:{flex:1,minWidth:0,background:"transparent",border:"none",borderBottom:`1px solid ${c.brs}`,outline:"none",color:c.td,fontSize:12,padding:"3px 0",fontFamily:'var(--tf)'}}),
        remaining>0.005&&t("button",{onClick:()=>updLine(ln.id,{amt:String(r2((parseFloat(ln.amt)||0)+remaining))}),className:"act95 trt",style:{flexShrink:0,fontFamily:'var(--nf)',fontSize:12,color:c.ac,background:"transparent",border:`1px solid ${c.ac}55`,borderRadius:999,padding:"3px 9px",letterSpacing:.3},children:"Assign rest"})
      ]})
    ]})),
    t("button",{onClick:()=>addLine(),className:"w100 act95 trt f ia jc",style:{gap:6,marginBottom:10,padding:"11px 0",border:`1px dashed ${c.br}`,borderRadius:12,color:c.td,fontSize:13,background:"transparent"},children:[t(Plus,{size:14})," Add category"]}),
    o("div",{className:"f ia jb",style:{padding:"10px 14px",background:c.sfg,borderRadius:12,border:`1px solid ${Math.abs(remaining)<0.005?c.ac+"66":c.co+"55"}`},children:[
      o("div",{className:"f fc",style:{gap:2},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"Allocated"}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:`${fm(linesSum,acc?.currency||currency)} / ${fm(ev2||0,acc?.currency||currency)}`})]}),
      t("span",{style:{fontFamily:'var(--nf)',fontSize:12,fontWeight:600,color:Math.abs(remaining)<0.005?c.ac:(remaining<0?c.co:c.gd)},children:Math.abs(remaining)<0.005?"✓ Balanced":(remaining<0?`Over ${fm(Math.abs(remaining),acc?.currency||currency)}`:`${fm(remaining,acc?.currency||currency)} left`)})
    ]})
  ]}),
  !iI&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t(TR,{icon:t(Rpt,{size:16}),label:"Reimbursable expense",subtitle:reimb?"Expecting to be paid back for this":null,active:reimb,onToggle:()=>sReimb(r=>!r)})
  ]}),
  lendActive&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t("button",{onClick:()=>sLendOpen(v=>!v),className:"w100 f ia jb act99 trt",style:{background:c.sfg,border:`1px solid ${lendRows.length||lendOpen?c.ac:c.brs}`,borderRadius:12,padding:"12px 16px"},children:[
      o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{fontSize:16},children:"📒"}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14,color:c.tx},children:"Link to Lending Diary"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:lendOutRows.length?(lendOutRows.length===1?`${fm(lendSum,currency)} lent to ${lendOutRows[0].name}`:`${fm(lendSum,currency)} split across ${lendOutRows.length} people`):"Lent money, or paid for someone else?"})]})]}),
      t("span",{style:{color:c.tm,fontSize:12,fontFamily:'var(--nf)',display:"inline-block",transform:lendOpen?"rotate(180deg)":"none",transition:"transform .2s"},children:"▾"})
    ]}),
    lendOpen&&(()=>{
      const q=lendQ.trim().toLowerCase();const led=data.ledger||[];const picked=new Set(lendRows.map(r=>r.pid));
      const mine=led.filter(p=>!picked.has(p.id)&&(!q||(p.name||"").toLowerCase().includes(q))).slice(0,6);
      const past=pastEntryNames(data).filter(n=>!lendRows.some(r=>r.name.trim().toLowerCase()===n.toLowerCase())&&(!q||n.toLowerCase().includes(q))).slice(0,q?4:3);
      const exact=q&&(led.some(p=>(p.name||"").trim().toLowerCase()===q)||lendRows.some(r=>r.name.trim().toLowerCase()===q));
      const rowBtn={className:"w100 f ia act99 trt",style:{padding:"10px 14px",borderTop:`1px solid ${c.brs}`,background:"transparent",border:"none",borderTopWidth:1,borderTopStyle:"solid",borderTopColor:c.brs,color:"inherit",gap:10,textAlign:"left",width:"100%"}};
      const eachShare=lendMode==="split"&&lendRows.length?r2((ev2||0)-lendSum):0;
      return o("div",{style:{marginTop:8,background:c.sfg,borderRadius:14,border:`1px solid ${c.ac}55`,padding:12},children:[
        o("div",{className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:10,marginBottom:10},children:[["full","Lent in full"],["split","Split with people"]].map(([k,l])=>t("button",{key:k,onClick:()=>{sLendMode(k);if(k==="full")sLendRows(a=>a.slice(0,1))},className:"act95 tr f1",style:{padding:"8px 0",borderRadius:8,border:"none",fontSize:12.5,fontWeight:lendMode===k?600:400,background:lendMode===k?c.sf3:"transparent",color:lendMode===k?c.tx:c.td},children:l}))}),
        lendRows.length>0&&o("div",{style:{marginBottom:10},children:[
          ...lendRows.map(r=>o("div",{key:r.pid,className:"f ia",style:{gap:8,marginBottom:6},children:[
            t("span",{className:"f1 tru",style:{fontSize:13.5,color:c.tx},children:(String(r.pid).startsWith("new_")?"✨ ":"👤 ")+r.name}),
            lendMode==="full"?t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td},children:fm(ev2||0,currency)}):t("input",{value:r.amt,inputMode:"decimal",placeholder:"Amount",onChange:e=>{const v=e.target.value;sLendRows(a=>a.map(x=>x.pid===r.pid?{...x,amt:v}:x))},style:{width:96,boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"7px 10px",color:c.tx,fontSize:13,outline:"none",fontFamily:'var(--nf)',textAlign:"right"}}),
            t("button",{onClick:()=>sLendRows(a=>a.filter(x=>x.pid!==r.pid)),"aria-label":"Remove",className:"act90 trt",style:{background:"transparent",border:"none",color:c.tm,fontSize:16,padding:"2px 6px"},children:"×"})
          ]})),
          lendMode==="split"&&o("div",{className:"f ia jb",style:{marginTop:4},children:[
            t("button",{onClick:lendEqualize,className:"act95 trt",style:{background:"transparent",border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",color:c.ac,fontSize:12},children:"Split equally (incl. you)"}),
            t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:lendOk?c.td:c.ro},children:lendOk?`Your share ${fm(eachShare,currency)}`:"Shares exceed the expense"})
          ]})
        ]}),
        t("input",{value:lendQ,onChange:e=>sLendQ(e.target.value),placeholder:lendMode==="full"&&lendRows.length?"Change person…":"Search or type a name…",style:{width:"100%",boxSizing:"border-box",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--tf)'}}),
        o("div",{style:{marginTop:8,borderRadius:10,overflow:"hidden"},children:[
          q&&!exact&&t("button",{...rowBtn,key:"__add",onClick:()=>lendAddRow("new_"+uid(),lendQ.trim()),children:[t(Plus,{size:15,color:c.ac}),t("span",{className:"f1 tru",style:{fontSize:13.5,fontWeight:600,color:c.ac},children:`Add “${lendQ.trim()}” as new profile`})]}),
          ...mine.map(p=>t("button",{...rowBtn,key:p.id,onClick:()=>lendAddRow(p.id,p.name),children:[t("span",{style:{fontSize:15},children:"👤"}),t("span",{className:"f1 tru",style:{fontSize:13.5},children:p.name})]})),
          ...(past.length?[t("div",{key:"__ph",style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,padding:"8px 14px 4px"},children:"From your past entries"}),...past.map(n=>t("button",{...rowBtn,key:"p_"+n,onClick:()=>lendAddRow("new_"+uid(),n),children:[t("span",{style:{fontSize:15},children:"🕘"}),t("span",{className:"f1 tru",style:{fontSize:13.5},children:n}),t("span",{style:{fontSize:12,color:c.tm},children:"+ add"})]}))]:[]),
          !q&&!mine.length&&!past.length&&t("div",{style:{padding:"10px 4px",fontSize:12,color:c.tm},children:"Type a name to add a new profile."})
        ]}),
        t("div",{style:{fontSize:12,color:c.tm,marginTop:8,lineHeight:1.5},children:"Adds a “Lent” entry on their diary page. Editing or deleting this expense keeps it in sync."})
      ]})})()
  ]}),
  !isCardBill&&o("div",{style:{padding:"0 24px",marginBottom:20,position:"relative",zIndex:threadPickOpen?45:1},children:[
    threadPickOpen&&t("div",{onClick:()=>sThreadPickOpen(false),style:{position:"fixed",inset:0,background:"rgba(0,0,0,.45)",zIndex:0}}),
    t("button",{onClick:()=>sThreadPickOpen(v=>!v),className:"w100 f ia jb act99 trt",style:{position:"relative",zIndex:1,background:c.sfg,border:`1px solid ${expThread||threadPickOpen?c.ac:c.brs}`,borderRadius:12,padding:"12px 16px"},children:[
      o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{fontSize:16},children:"🧵"}),o("div",{className:"tl",children:[t("div",{style:{fontSize:14,color:c.tx},children:"Add to thread"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:(()=>{const th2=(data.threads||[]).find(x=>x.id===expThread);return th2?`${th2.emoji||"🧵"} ${th2.name}`:"Group with related entries"})()})]})]}),
      t("span",{style:{color:c.tm,fontSize:12,fontFamily:'var(--nf)',display:"inline-block",transform:threadPickOpen?"rotate(180deg)":"none",transition:"transform .2s"},children:"▾"})
    ]}),
    threadPickOpen&&o("div",{style:{position:"relative",zIndex:1,marginTop:8,background:c.sfg,borderRadius:14,border:`1px solid ${c.ac}55`,overflow:"hidden",boxShadow:"0 16px 48px rgba(0,0,0,.5)"},children:[
      t("button",{onClick:()=>{sExpThread(null);sThreadPickOpen(false)},className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:`1px solid ${c.brs}`,background:!expThread?c.sf3:"transparent",border:"none",color:"inherit",gap:12,textAlign:"left",width:"100%"},children:[t("span",{style:{fontSize:18,flexShrink:0},children:"🚫"}),t("span",{className:"f1",style:{fontSize:13.5,fontWeight:!expThread?600:400},children:"No thread"}),!expThread&&t(Check,{size:15,color:c.ac})]}),
      t("button",{key:"__newthread",onClick:()=>{sThreadPickOpen(false);sNewThreadSheet(true)},className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:(data.threads&&data.threads.length)?`1px solid ${c.brs}`:"none",background:"transparent",border:"none",color:c.ac,gap:12,textAlign:"left",width:"100%"},children:[t(Plus,{size:16,color:c.ac,style:{flexShrink:0}}),t("span",{className:"f1",style:{fontSize:13.5,fontWeight:600,color:c.ac},children:"New thread"})]}),
      ...(data.threads||[]).map((th2,i)=>{const on=expThread===th2.id;return t("button",{key:th2.id,onClick:()=>{sExpThread(th2.id);sThreadPickOpen(false)},className:"w100 f ia act99 trt",style:{padding:"12px 14px",borderBottom:i===data.threads.length-1?"none":`1px solid ${c.brs}`,background:on?c.sf3:"transparent",border:"none",color:"inherit",gap:12,textAlign:"left",width:"100%"},children:[t("span",{style:{fontSize:18,flexShrink:0},children:th2.emoji||"🧵"}),t("span",{className:"f1 tru",style:{fontSize:13.5,fontWeight:on?600:400},children:th2.name}),on&&t(Check,{size:15,color:c.ac})]})}),
    ]})
  ]}),
  !iI&&!split&&o("div",{style:{padding:"0 24px",marginBottom:20},children:[
    t(TR,{icon:t("span",{style:{fontSize:16},children:"💳"}),label:"Credit-card bill payment",subtitle:isCardBill?"Kept out of spending totals — settles a card":"Paying off a card bill? Don't double-count it",active:isCardBill,onToggle:()=>{sCcTouched(true);sIsCardBill(v=>!v)}}),
    isCardBill&&bGuess.match&&!ccTouched&&t("div",{style:{marginTop:8,fontFamily:'var(--nf)',fontSize:12,color:c.gd,letterSpacing:.3},children:"✨ Auto-detected as a card bill"}),
    isCardBill&&ccCards.length>0&&o("div",{style:{marginTop:12},children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Pays off which card? (Optional)"}),
      t("div",{className:"f sx",style:{gap:8,overflowX:"auto"},children:ccCards.map(cr=>{const on=billTargetCard===cr.id;return o("button",{key:cr.id,onClick:()=>sBillTargetCard(on?null:cr.id),className:"act95 tr f ia",style:{gap:6,padding:"8px 11px",background:on?c.sf3:c.sf,border:`1px solid ${on?c.ac:c.brs}`,borderRadius:10,flexShrink:0,fontSize:12.5,color:on?c.tx:c.td},children:[t("span",{children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["··",cr.last4]})]})})}),
    ]}),
    isCardBill&&t("div",{style:{marginTop:10,fontSize:12,color:c.tm,lineHeight:1.5},children:"The purchases were already counted when you swiped. This entry only settles the balance, so it's excluded from your spending totals and analytics."}),
  ]}),
  o("div",{style:{padding:"0 24px"},children:[
    o("div",{style:{marginTop:12},children:[t(FI,{label:"Payee / Recipient",value:py,onChange:sPy,placeholder:"Person or vendor"})]}),
    o("div",{style:{marginTop:12},children:[t("label",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,display:"block",marginBottom:6},children:"Description"}),t("textarea",{value:nt,onChange:e=>sNt(e.target.value),placeholder:"Notes, details, context…",rows:3,style:{width:"100%",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",color:c.tx,fontSize:14,outline:"none",resize:"vertical",fontFamily:'var(--tf)'}})]}),
    o("div",{style:{marginTop:12},children:[
      o("div",{className:"f jb",style:{marginBottom:6,fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:[t("span",{children:"Photos / receipts"}),t("span",{children:ph.length>0&&`${ph.length} attached`})]}),
      t("input",{ref:phR,type:"file",accept:"image/*",multiple:true,onChange:e=>oPh(Array.from(e.target.files||[])),style:{display:"none"}}),
      ph.length===0?o("button",{onClick:()=>phR.current?.click(),className:"w100 f ia jc act98 trt",style:{gap:8,padding:"16px 0",border:`1px dashed ${c.br}`,borderRadius:12,color:c.td,fontSize:13,background:"transparent"},children:[t(Camera,{size:14})," Tap to add photo / receipt"]}):t("div",{className:"f sx",style:{gap:8,paddingBottom:4,overflowX:"auto"},children:[...ph.map(p=>o("div",{key:p.id,style:{flexShrink:0,position:"relative",width:80,height:80,borderRadius:10,overflow:"hidden",border:`1px solid ${c.brs}`},children:[phSrc(p)?t("img",{src:phSrc(p),alt:"",style:{width:"100%",height:"100%",objectFit:"cover"}}):t("div",{style:{width:"100%",height:"100%",display:"flex",alignItems:"center",justifyContent:"center",background:c.sf2,fontSize:20},children:"📷"}),t("button",{onClick:()=>{if(p._idb)idbDelFile(String(p.id));sPh(ph.filter(x=>x.id!==p.id))},style:{position:"absolute",top:3,right:3,width:20,height:20,borderRadius:6,background:"rgba(0,0,0,.7)",border:"none",display:"flex",alignItems:"center",justifyContent:"center",color:"#fff"},children:t(X,{size:11})})]})),t("button",{key:"add",onClick:()=>phR.current?.click(),className:"act95 trt",style:{flexShrink:0,width:80,height:80,borderRadius:10,border:`1px dashed ${c.br}`,background:"transparent",display:"flex",alignItems:"center",justifyContent:"center",color:c.tm},children:t(Plus,{size:20})})]})]}),
  ]}),
  !iE&&o("div",{style:{padding:"0 24px",marginTop:16},children:[
    o("div",{style:{marginBottom:8},children:[t(TR,{icon:t(Rpt,{size:16}),label:"Make this recurring",active:rc,onToggle:()=>sRc(!rc),subtitle:rc?`Auto-adds ${MFQ[fq].label.toLowerCase()}`:null})]}),
    rc&&t("div",{className:"g g3",style:{gap:6,marginBottom:8},children:FQ.map(f=>{const ac2=fq===f.id;return t("button",{key:f.id,onClick:()=>sFq(f.id),className:"act95 tr",style:{padding:"8px 0",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:10,fontSize:12,color:ac2?c.tx:c.td},children:f.label})})}),
    t(TR,{icon:t(Zap,{size:16}),label:"Save as quick-add profile",active:pf,onToggle:()=>sPf(!pf)}),
  ]}),
  ]}),
  billLikely&&o("div",{style:{padding:"0 24px",marginTop:20},children:[
    o("div",{style:{padding:"14px 16px",background:c.co+"12",border:`1px solid ${c.co}40`,borderRadius:14},children:[
      o("div",{className:"f ia",style:{gap:8,marginBottom:6},children:[t("span",{style:{fontSize:15},children:"⚠️"}),t("span",{style:{fontFamily:c.hf,fontSize:13.5,fontWeight:600,color:c.tx},children:"Looks like a credit-card bill payment"})]}),
      t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.5,marginBottom:10},children:"Your card purchases were already counted as expenses. Logging the bill payment as an expense too double-counts it. Record it against the card instead — it settles the card's balance without adding to your spending."}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:8},children:"Pays off which card?"}),
      t("div",{className:"f sx",style:{gap:8,overflowX:"auto",marginBottom:12},children:ccCards.map(cr=>{const ac2=effPayCard===cr.id;return o("button",{key:cr.id,onClick:()=>sPayCardId(cr.id),className:"act95 tr f ia",style:{gap:8,padding:"9px 12px",background:ac2?c.sf3:c.sf,border:`1px solid ${ac2?c.ac:c.brs}`,borderRadius:11,flexShrink:0,fontSize:13,color:ac2?c.tx:c.td,fontWeight:ac2?500:400},children:[t("span",{style:{fontSize:14},children:"💳"}),t("span",{children:cr.name}),cr.last4&&o("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:["··",cr.last4]})]})})}),
      t("button",{disabled:!(effPayCard&&aId&&ev2>0),onClick:recAsPay,className:"w100 act98 tr",style:{padding:"13px 0",background:(effPayCard&&aId&&ev2>0)?c.ac:c.sf2,color:(effPayCard&&aId&&ev2>0)?(c.onAc||"#0a0a0a"):c.tm,borderRadius:12,fontWeight:600,fontSize:14,letterSpacing:.3,border:"none"},children:"🪙 Record as card payment"}),
    ]}),
  ]}),
  iE&&!iI&&_grocCats.includes(ct)&&onView&&t("div",{style:{padding:"0 24px",marginBottom:14},children:t("button",{onClick:()=>onView("groceries"),className:"w100 act95 tr f ia jc",style:{gap:7,padding:"11px 0",background:"transparent",border:`1px solid ${c.brs}`,borderRadius:12,color:c.td,fontSize:12.5,fontWeight:500},children:[t("span",{style:{fontSize:13},children:"🧺"}),"View in Groceries"]})}),
  t("div",{style:{padding:"0 24px",marginTop:billLikely?12:24},children:t("button",{"data-savebtn":"1",disabled:!canSave,onClick:()=>{split?svSplit():sv()},className:"w100 act98 tr",style:{padding:"16px 0",background:canSave?(billLikely?"transparent":(iI?c.mt:c.ac)):c.sf2,color:canSave?(billLikely?c.td:(c.onAc||"#0a0a0a")):c.tm,borderRadius:14,fontWeight:600,fontSize:15,letterSpacing:.3,border:billLikely?`1px solid ${c.brs}`:"none"},children:!canSave?(split&&ev2>0?(remaining<0?"Split exceeds the total":(remaining>0?`${fm(remaining,acc?.currency||currency)} left to assign`:"Add at least 2 categories")):"Enter an amount"):(split?`Save split · ${lines.length} entries`:(iE?"Save changes":(billLikely?"Save as expense anyway":(rc?"Save & start recurring":(iI?"Save income":"Save expense")))))})}),
]}),
  // Long form, easy to be scrolled away from the bottom Save button above —
  // this floating twin stays reachable the whole time, mirroring the same
  // save action (split vs. single).
  t(FloatingSave,{onClick:()=>{split?svSplit():sv()},disabled:!canSave}),
  splitPickFor&&(()=>{const q2=splitCatQ.trim().toLowerCase();const fc=q2?cs.filter(x=>x.label.toLowerCase().includes(q2)||x.emoji.includes(splitCatQ.trim())):cs;return t(Sht,{onClose:()=>{sSplitPickFor(null);sSplitCatQ("")},children:o(Fragment,{children:[
    t("div",{style:{fontFamily:c.hf,fontSize:18,fontWeight:700,color:c.tx,marginBottom:14},children:"Pick a category"}),
    o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${splitCatQ?c.ac+"66":c.brs}`,borderRadius:10,padding:"9px 12px",marginBottom:12},children:[t(Srch,{size:14,color:splitCatQ?c.ac:c.tm}),t("input",{value:splitCatQ,onChange:e=>sSplitCatQ(e.target.value),placeholder:"Search categories…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)',minWidth:0}}),splitCatQ&&t("button",{onClick:()=>sSplitCatQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0},children:t(X,{size:13})})]}),
    (()=>{const lineId=splitPickFor;const tiles=fc.map(x=>o("button",{key:x.id,onClick:()=>{updLine(lineId,{cat:x.id});sSplitPickFor(null);sSplitCatQ("")},className:"act95 tr f fc ia",style:{gap:4,padding:"12px 0",background:c.sf,border:`1px solid ${c.brs}`,borderRadius:12},children:[t("span",{style:{fontSize:20},children:x.emoji}),t("span",{style:{fontSize:12,color:c.td,fontWeight:400,textAlign:"center",lineHeight:1.2},children:x.label})]}));
      // Splits are where unusual categories turn up, so the creator is offered here too.
      if(persist)tiles.push(t(QuickCatTile,{key:"__newcat",label:splitCatQ.trim()?`Create “${splitCatQ.trim()}”`:"New category",onClick:()=>{const seed=splitCatQ.trim();sSplitPickFor(null);sSplitCatQ("");sNewCat({label:seed,group:"all",onPick:id=>updLine(lineId,{cat:id})})}}));
      return t("div",{className:"g g3",style:{gap:8,maxHeight:"52vh",overflowY:"auto"},children:tiles})})()
  ]})})})(),
  newCat&&persist&&t(QuickCatSheet,{data,persist,initialLabel:newCat.label,group:newCat.group,onCreated:id=>{newCat.onPick&&newCat.onPick(id)},onClose:()=>sNewCat(null)}),
  newThreadSheet&&persist&&t(NewThreadSheet,{data,persist,onCreated:id=>sExpThread(id),onClose:()=>sNewThreadSheet(false)}),
]})}
function KV({label,value,full}){return o("div",{style:full?{gridColumn:"1 / -1"}:{},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:2},children:label}),t("div",{className:"tru",style:{fontSize:14},children:value})]})}

