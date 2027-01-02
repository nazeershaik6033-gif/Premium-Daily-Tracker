// === READING BILLS AND SCREENSHOTS ON THE PHONE ===
// Photo or PDF → lines → a bill, dated expenses or statement rows, with no internet (lib/ocr, lib/pdf).
// AI is only ever a second step that the user taps for (PrNote): it is sent cut-outs of the lines that were
// not clear, or the whole photo when nothing could be read.
let _prW=null,_prT=0,_prN=0;
async function prOcr(canvas,onPct){
  clearTimeout(_prT);_prN++;
  try{
    if(!_prW)_prW=(async()=>{if(!window.Tesseract)await _loadScriptOnce(psAbs(PS_LIB[0]));
      const w=await window.Tesseract.createWorker("eng",1,{workerPath:psAbs(PS_LIB[1]),corePath:psAbs(PS_LIB[2]),langPath:psAbs("lib/ocr"),workerBlobURL:false,cacheMethod:"none",
        logger:m=>{if(m.status==="recognizing text"&&prOcr.pct)prOcr.pct(Math.round((m.progress||0)*100))}});
      await w.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1"});return w})().catch(e=>{_prW=null;throw e});
    const w=await _prW;prOcr.pct=onPct||null;
    const r=await w.recognize(canvas);
    return(r.data.lines||[]).map(l=>({t:l.text.replace(/\s+$/,""),c:Math.round(l.confidence||0),b:l.bbox,w:(l.words||[]).map(x=>({s:x.text,x0:x.bbox.x0,x1:x.bbox.x1}))})).filter(l=>l.t.trim());
  }finally{
    // One reader is shared by a batch of photos, then let go: it holds a lot of memory.
    if(!--_prN)_prT=setTimeout(()=>{const w=_prW;_prW=null;w&&w.then(x=>x.terminate()).catch(()=>{})},30000)}
}
const prIsPdf=f=>/pdf/i.test(f.type||"")||/\.pdf$/i.test(f.name||"");
// File → {lines:[{t,c,b}], canvas}. A PDF with its own text is read exactly (c = 100).
async function prLines(file,onPct){
  let cv;
  if(prIsPdf(file)){
    const L=await ensurePdfjs(),doc=await L.getDocument({data:new Uint8Array(await file.arrayBuffer()),isEvalSupported:false}).promise,out=[];
    try{
      for(let p=1;p<=Math.min(doc.numPages,8);p++){const rows=[];
        for(const it of(await(await doc.getPage(p)).getTextContent()).items){if(!it.str||!it.str.trim())continue;const x=it.transform[4],y=it.transform[5],h=Math.abs(it.transform[3])||8;
          let r=rows.find(q=>Math.abs(q.y-y)<=Math.max(2,h*.4));if(!r)rows.push(r={y,i:[]});r.i.push({s:it.str.trim(),x})}
        for(const r of rows.sort((a,b)=>b.y-a.y))out.push({t:r.i.sort((a,b)=>a.x-b.x).map(i=>i.s).join("  "),c:100,b:null})}
      if(out.length>2)return{lines:out,canvas:null};
      const pg=await doc.getPage(1),v=pg.getViewport({scale:1}),vp=pg.getViewport({scale:2400/Math.max(v.width,v.height)});
      cv=document.createElement("canvas");cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);await pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
    }finally{try{doc.destroy()}catch(e){}}
  }else cv=await loadOrientedCanvas(file,3200);
  const canvas=psPrep(cv);return{lines:await prOcr(canvas,onPct),canvas};
}

// ---- a shop bill ----
// The last amount on a line. The reader often turns "₹" into a letter or "3", and a decimal point into a comma or space.
const PR_NUM=/(?:₹|\brs\.?|\binr)?\s?(-?\d{1,3}(?:,\d{2,3})+(?:\.\d{1,2})?|-?\d+(?:\.\d{1,2})?)(?![\d.])/gi;
const prNums=s=>[...s.replace(/(\d)[,\s](\d{2})\s*$/,(m,a,b)=>/\.\d/.test(s)||/,/.test(m)?a+"."+b:m).matchAll(PR_NUM)].map(m=>({v:parseFloat(m[1].replace(/,/g,"")),d:/\.\d/.test(m[1]),s:m[1],i:m.index,r:m[0]}));
const PR_TOT=[/grand\s*total/i,/(net|bill)\s*(amount|amt|total|payable)|amount\s*(payable|due|paid)|total\s*(amount|amt|payable|due|paid|bill)|to\s*pay\b|you\s*paid|paid\s*amount/i,/^\W*t[o0]tal\b/i];
const PR_NTOT=/(sub\s*-?\s*total|total\s*(qty|quantity|items?|saving|saved|disc|tax|gst|cgst|sgst|mrp|no\b|pcs)|taxable)/i;
const PR_ADD=/\b(c\s*gst|s\s*gst|u\s*tgst|i\s*gst|gst|vat|cess|service\s*(charge|tax)|packing|packaging|delivery|handling|platform|tip|convenience)\b/i;
const PR_LESS=/\b(discount|disc\b|coupon|promo|savings?|you\s*saved|off\b|round\s*(ed)?\s*-?\s*off|less)\b/i;
const PR_JUNK=/\b(gstin|fssai|hsn|sac\b|invoice|bill\s*(no|date|to)|receipt|order\s*(no|id)|token|table|cashier|counter|customer|phone|mobile|mob\b|tel\b|ph\b|date|time|thank|visit|welcome|address|road|street|nagar|floor|pin\b|cin\b|pan\b|upi|card|cash\b|change|tender|paid\s*by|balance|points?|www|http|e\s*&\s*o|terms|signature|particulars|description|qty|rate|amount|s\.?\s?no|item\s*name|ref|txn|auth|batch|total)\b/i;
const prWord=s=>s.replace(/[^A-Za-z]/g,"");
// Does this look like a real name? Misread text has few vowels, stray marks or very short pieces.
const prOdd=n=>{const w=prWord(n);return w.length<3||!/[aeiouy]/i.test(w)&&w.length>3||(n.match(/[^A-Za-z0-9 .&'()%+\/-]/g)||[]).length>1};
function prStore(L){
  for(const l of L.slice(0,7)){const s=l.t.replace(/[^A-Za-z0-9&'. -]/g," ").replace(/\s+/g," ").trim();
    if(prWord(s).length<3||PR_JUNK.test(s)||/^(tax|cash|retail|original|duplicate|copy|estimate|quotation|sale)\b/i.test(s)||(s.match(/\d/g)||[]).length>4||l.c<45)continue;
    return s.slice(0,40).replace(/^\W+/,"").trim()}
  return"";
}
// lines → {store,date,time,total,items:[{name,qty,unit,paid,mrp,li,ok}],sum,adds:true|false|null,bad:[line no]}
// adds: the items come to the printed total. bad: lines to look at again.
function prBill(L,now){
  L=L.map(l=>({...l,t:l.t.replace(/[|_]/g," ").replace(/[\s:;'"`~^-]+$/,"")}));
  const text=L.map(l=>l.t).join("\n"),w=txnWhen(text,now),out={store:prStore(L),date:w.date,time:w.time,total:null,items:[],sum:0,adds:null,bad:[]};
  let rank=9,tl=-1;
  L.forEach((l,i)=>{if(PR_NTOT.test(l.t))return;const k=PR_TOT.findIndex(r=>r.test(l.t));if(k<0)return;
    // The amount may be printed on the line below its label.
    let n=prNums(l.t).pop(),at=i;if(!n&&L[i+1]&&!prWord(L[i+1].t)){n=prNums(L[i+1].t).pop();at=i+1}
    if(n&&n.v>0&&(k<rank||k===rank&&n.v>=out.total)){rank=k;out.total=n.v;tl=at;out.totC=l.c}});
  let extra=0,stop=L.findIndex((l,i)=>i>1&&(/sub\s*-?\s*total/i.test(l.t)||PR_TOT.some(r=>r.test(l.t))&&!PR_NTOT.test(l.t)&&prNums(l.t).length));if(stop<0)stop=L.length;
  let hang=null,start=L.findIndex(l=>/\b(item|particulars|description|product)\b/i.test(l.t)&&/\b(qty|rate|amt|amount|price|mrp|total)\b/i.test(l.t));
  for(let i=start+1;i<L.length;i++){
    const l=L[i],ns=prNums(l.t);
    if(i>=stop){if(i<tl||tl<0){const n=ns.pop();if(n&&PR_LESS.test(l.t))extra-=/round/i.test(l.t)?-n.v*(/-\s*\d/.test(l.t)&&n.v>0?-1:1):Math.abs(n.v);else if(n&&PR_ADD.test(l.t))extra+=n.v}continue}
    if(PR_ADD.test(l.t)||PR_LESS.test(l.t)&&!/^\s*\d*\s*[A-Za-z]{3,}.*\d+\.\d{2}\s*$/.test(l.t.replace(PR_LESS,"")))continue;
    const bare=l.t.replace(PR_NUM," ").replace(/[|_=*~•·]+/g," ").replace(/\s+/g," ").trim();
    if(start<0&&PR_JUNK.test(l.t)||start>=0&&/\b(gstin|hsn|fssai|phone|invoice)\b/i.test(l.t)||txnWhen(l.t,now).date){hang=null;continue}
    if(!ns.length){hang=prWord(bare).length>2&&!PR_JUNK.test(bare)?{n:bare,i}:null;continue}
    const last=ns[ns.length-1];
    // A bill line ends in its amount. Plain numbers count only in a table, or with paise.
    if(!/\d\W{0,3}[A-Z]?\W{0,2}$/.test(l.t)||!last.d&&start<0&&!/₹|rs/i.test(l.t)||last.v<=0||last.v>500000){hang=null;continue}
    let qty=1,rate=null,mrp=null,unit=null,name=bare,nums=ns.slice(0,-1);
    const um=/(\d+(?:\.\d+)?)\s*(kgs?|gms?|g|ltrs?|l|ml|pcs?|nos?|pkt|doz)\b/i.exec(l.t);
    // Drop the serial number in front and any 4 to 8 digit product code.
    if(nums.length&&nums[0].i<3&&!nums[0].d&&nums[0].v<200&&nums.length>1)nums=nums.slice(1);
    nums=nums.filter(x=>x.d||x.s.length<4||x.v<=last.v&&x.s.length<5);
    find:for(const a of nums)for(const b of nums)if(a!==b&&Math.abs(a.v*b.v-last.v)<=Math.max(.06,last.v*.004)){const[q,r]=!a.d||b.d&&a.v<=b.v?[a,b]:[b,a];qty=q.v;rate=r.v;
      const m=nums.find(x=>x!==a&&x!==b&&x.v>r.v);if(m)mrp=m.v;break find}
    if(rate==null&&nums.length===1&&!nums[0].d&&nums[0].v>0&&nums[0].v<=50&&!(um&&+um[1]===nums[0].v))qty=nums[0].v;
    else if(rate==null&&nums.length&&nums[nums.length-1].d&&nums[nums.length-1].v>last.v)mrp=nums[nums.length-1].v;
    // The name is the first column. With no wide gap after it, it is everything up to the last word.
    const cols=l.t.trim().replace(/^\d{1,3}[.)]?\s{1,}(?=[A-Za-z])/,"").split(/\s{2,}/),c0=cols[0].replace(/\s+(₹|rs\.?)?\s*\d+[.:]\d{2}\b.*$/i,"");
    if(prWord(c0).length>2&&(cols.length>1||c0!==cols[0]))name=c0.replace(new RegExp("\\s+"+qty+"$"),"");
    // "Milk 1 L 68" is one litre; in a table the 1 L is the size of the pack and stays in the name.
    const pack=um&&(nums.length>0||name!==bare);
    if(um&&!pack){unit=um[2];qty=+um[1]||1;name=bare.replace(new RegExp("\\b"+um[2]+"\\b","i")," ")}
    if(prWord(name.replace(/\b(kgs?|gms?|g|ltrs?|l|ml|pcs?|nos?|x|rs|inr)\b/gi,"")).length<3&&hang)name=hang.n;
    name=name.replace(/\b(rs|inr|x)\b\.?/gi," ").replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9)%]+$/g,"").replace(/\s+/g," ").trim();
    const ok=l.c>=60&&!prOdd(name);out.items.push({name,qty,unit:unit?grocNormUnit(unit):"pc",paid:last.v,mrp,li:i,ok});hang=null}
  out.sum=_r2(out.items.reduce((s,x)=>s+x.paid,0));
  const near=v=>Math.abs(v-out.total)<=Math.max(1,out.total*.002);
  // Tax lines can be misread, so items that come to the printed sub total are right too.
  const sub=L.find(l=>/sub\s*-?\s*total/i.test(l.t)),sv=sub&&prNums(sub.t).pop();
  if(out.total!=null&&out.items.length)out.adds=near(out.sum)||near(out.sum+extra)||!!sv&&Math.abs(sv.v-out.sum)<=.06;
  out.bad=out.items.filter(x=>!x.ok).map(x=>x.li);
  // No printed total: one amount on its own is the total, otherwise the items are added up by the user.
  if(out.total!=null&&tl>=0&&(L[tl].c<50||out.adds===false&&L[tl].c<75))out.bad.push(tl);
  return out;
}
// A payment app screenshot (Google Pay, PhonePe…) has its own reader.
const prUpi=L=>{try{const r=parseUPIReceipt(L.map(l=>l.t).join("\n"));return r&&r.amount>0&&(r.ref||r.vpa)?r:null}catch(e){return null}};
// Card or payments-app screenshot → rows. When most rows sit on one line each, headings are left out.
function prStmt(L,year,cur){const T=L.map(l=>l.t),full=T.filter(x=>stmtFindDateToken(x)&&stmtFindAmountToken(x,cur==="₹")),dt=T.filter(x=>stmtFindDateToken(x));
  return stmtParseOCRText((full.length>1&&full.length>=dt.length*.6?full:T).join("\n"),year,cur)}
// Diary page or list: an amount belongs to the date on its line, or to the last date above it.
function prDated(L,now){
  const out=[];let cur=null;
  L.forEach((l,i)=>{const w=txnWhen(l.t,now);if(w.date)cur=w.date;if(PR_NTOT.test(l.t)||/^\W*(grand\s*)?total\b/i.test(l.t))return;
    let s=l.t;const dt=w.date&&stmtFindDateToken(s);if(dt)s=s.replace(dt.match," ".repeat(dt.match.length)).replace(/^\s*[\/-]\d{2,4}\b/," ");
    const n=prNums(s).pop(),name=s.replace(PR_NUM," ").replace(/[^A-Za-z0-9&'.() ]+/g," ").replace(/\b(rs|inr)\b\.?/gi," ").replace(/\s+/g," ").trim();
    if(!n||n.v<=0||n.v>1e6||prWord(name).length<2)return;
    out.push({merchant:name,amount:n.v,date:cur,time:null,li:i,ok:l.c>=60&&!prOdd(name)&&!!cur})});
  return out;
}
const prIso=ts=>ts==null?null:tsToIso(ts);
// A guess from the shop's name; your own history is asked first by the screens.
function prCat(s,groc){const x=String(s||"").toLowerCase();
  return/(pharma|medic|apollo|clinic|hospital|diagnos|chemist)/.test(x)?"health":/(petrol|fuel|uber|ola\b|rapido|irctc|metro|indian ?oil|hpcl|bpcl)/.test(x)?"transport":/(restaurant|hotel|cafe|caf|biryani|pizza|foods?\b|bakery|sweets|swiggy|zomato|kitchen|dhaba|tiffin)/.test(x)?"food"
    :groc||/(mart|bazaar|super ?market|grocer|kirana|provision|ratnadeep|blinkit|zepto|bigbasket|fresh|vegetable)/.test(x)?"groceries":"other"}

// The sub-category you gave the same grocery item last time ("" = never bought).
function prSubs(data){const m={},k=n=>String(n||"").toLowerCase().replace(/[^a-z]/g,"");
  for(const e of[...(data.expenses||[])].sort((a,b)=>a.date-b.date))for(const it of grocItemsOf(e))if(it.s&&it.n!==it.s)m[k(it.n)]=it.s;
  return n=>m[k(n)]||""}

// Bank statement photo: the words and where they stand go through the column reader used for bank PDFs.
// ok = every balance follows from the one before it, so no amount was misread.
function prBank(L){
  const items=[];
  for(const l of L){const h=(l.b.y1-l.b.y0)*.8,y=-l.b.y0;let p=null;
    for(const w of l.w){const s=w.s.replace(/^[|_\[\]]+|[|_\[\]]+$/g,"");if(!s)continue;
      if(p&&w.x0-p.x1<h*.9&&!bsIsAmt(s)&&!bsIsAmt(p.s)){p.s+=" "+s;p.x1=w.x1}else items.push(p={s,x0:w.x0,x1:w.x1,y,h})}}
  const{rows,headTxt}=bsPdfToRows([items]);if(!rows.length)return null;
  const r=bsFromTable(rows);if(r.err||!r.tx.length)return null;
  const bal=r.tx.filter(x=>x.bal!=null),chain=l=>l.every((x,i)=>!i||Math.abs(Math.abs(x.bal-l[i-1].bal)-x.amount)<.02);
  return{...r,bank:r.bank||bsBank(headTxt),ok:bal.length===r.tx.length&&bal.length>1&&(chain(bal)||chain([...bal].reverse()))};
}
// An ISIN ends in a check digit: mend letters read for digits (INE 002 A 01018), and drop it if it still fails.
function prIsin(x){
  const s=x.slice(0,3)+[...x.slice(3)].map((ch,i)=>i===3?ch:({O:"0",G:"0",Q:"0",D:"0",I:"1",L:"1",Z:"2",S:"5",B:"8"})[ch]||ch).join("");
  const ok=v=>{const d=[...v].map(ch=>parseInt(ch,36)).join("");let t2=0;[...d].reverse().forEach((q,i)=>{const n=+q*(i%2?2:1);t2+=n>9?n-9:n});return t2%10===0};
  return ok(x)?x:ok(s)?s:null;
}
// Holdings or pledge list. A line counts only when its own numbers prove it: quantity × price = value.
function prHoldings(L){
  const out=[];
  for(const l of L){
    const raw=(/\bIN[EF0-9][0-9A-Z]{9}\b/.exec(l.t)||[])[0],isin=raw?prIsin(raw):null,txt=raw?l.t.replace(raw," "):l.t,ns=prNums(txt).filter(n=>n.v>0),name=txt.replace(PR_NUM," ").replace(/[^A-Za-z&.() -]+/g," ").replace(/\s+/g," ").trim();
    if(prWord(name).length<3||/^(grand\s*)?total\b/i.test(name)||ns.length<3)continue;
    let hit=null;
    for(const q of ns){const v=[];for(const p of ns)for(const x of ns)if(p!==q&&x!==q&&x!==p&&p.v!==1&&q.v!==1&&x.i>p.i&&p.i>q.i&&Math.abs(q.v*p.v-x.v)<=Math.max(1,x.v*.003))v.push({p:p.v,x:x.v,i:x.i});
      if(v.length&&(!hit||v.length>hit.v.length))hit={q:q.v,v:v.sort((a,b)=>a.i-b.i)}}
    // Average price then latest price: the first value is what was put in, the last is today's.
    if(hit)out.push({name,isin,qty:hit.q,price:hit.v[hit.v.length-1].p,invested:hit.v[0].x,value:hit.v[hit.v.length-1].x});
  }
  return out;
}

// ---- asking AI about the unclear lines only ----
const prCanAI=()=>!!gAK()&&!!(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).vision;
const prAIName=()=>(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).name;
// Cuts the given lines out of the photo, one under another with a number beside each.
function prCrop(read,li){
  const S=li.map(i=>({i,b:read.lines[i]&&read.lines[i].b})).filter(x=>x.b),W=read.canvas.width,g=14,H=S.reduce((h,x)=>h+x.b.y1-x.b.y0+g*2,0),cv=document.createElement("canvas");
  cv.width=W+90;cv.height=Math.max(40,H);const x=cv.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,cv.width,cv.height);x.fillStyle="#000";x.font="bold 34px sans-serif";let y=0;
  S.forEach((s,k)=>{const h=s.b.y1-s.b.y0+g,y0=Math.max(0,s.b.y0-g/2);x.fillText(k+1+")",10,y+h/2+12);x.drawImage(read.canvas,0,y0,W,h,90,y,W,h);y+=h+g});
  return{url:cv.toDataURL("image/jpeg",.9),li:S.map(s=>s.i)};
}
// → {lineNo:{name,qty,amount}} for the lines AI could read.
async function prAskAI(read,li){
  const cut=prCrop(read,li);
  const r=await cAPI({max_tokens:1500,system:"You read cut-out lines of a shop bill. Copy what is printed. Never invent.",messages:[{role:"user",content:[{type:"image",source:{type:"base64",media_type:"image/jpeg",data:cut.url.split(",")[1]}},
    {type:"text",text:`The image has ${cut.li.length} numbered line${cut.li.length===1?"":"s"} cut from one bill. Reply with JSON only: {"lines":[{"n":1,"name":"product or label, clean","qty":1,"amount":0.00}]}. amount = the last amount on that line. Use null for anything you can't read.`}]}]});
  const j=extractJSON((r.content||[]).map(x=>x.text||"").join(""))||{},out={};
  for(const x of j.lines||[]){const at=cut.li[x.n-1];if(at!=null&&(x.name||x.amount>0))out[at]={name:x.name?String(x.name).slice(0,60):null,qty:x.qty>0?+x.qty:null,amount:x.amount>0?+x.amount:null}}
  return out;
}
// Puts AI's answers into a bill read by prBill.
function prMerge(b,fix,lines){
  const items=b.items.map(x=>{const f=fix[x.li];return f?{...x,name:f.name||x.name,qty:f.qty||x.qty,paid:f.amount||x.paid,ok:true,ai:true}:x});
  const o2={...b,items,sum:_r2(items.reduce((s,x)=>s+x.paid,0)),bad:b.bad.filter(i=>!fix[i])};
  for(const i in fix)if(!b.items.some(x=>x.li===+i)&&fix[i].amount&&lines[i]&&PR_TOT.some(r=>r.test(lines[i].t)))o2.total=fix[i].amount;
  if(o2.total!=null&&items.length)o2.adds=Math.abs(o2.sum-o2.total)<=Math.max(1,o2.total*.002)||b.adds===true&&o2.sum===b.sum;
  return o2;
}
// The strip on every review screen: who read it, what isn't clear, and the only button that sends anything to AI.
// n = unclear lines, ai = lines AI read, whole = the button sends the full photo.
function PrNote({n=0,ai=0,whole,msg,busy,err,onAI}){
  const can=prCanAI(),want=(n>0||whole)&&!!onAI,col=want?c.gd:c.mt;
  return o("div",{"data-pr":"note",style:{marginBottom:12,padding:"12px 14px",borderRadius:14,background:col+"18",fontSize:13,lineHeight:1.5,color:c.td},children:[
    t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:msg||(ai?`Read on your phone, ${ai} line${ai===1?"":"s"} by AI`:"Read on your phone")}),
    t("div",{children:n>0?`${n} line${n===1?" is":"s are"} not clear. Check ${n===1?"it":"them"} below.`:whole?"Nothing has left your phone.":"Check the amounts, then save."}),
    want&&can&&t("button",{"data-pr":"ai",disabled:busy,onClick:onAI,className:"act95 tr",style:{marginTop:10,minHeight:44,padding:"10px 16px",borderRadius:999,border:"none",background:busy?c.sf2:c.ac,color:busy?c.tm:c.onAc||fgOn(c.ac),fontSize:15,fontWeight:600},
      children:busy?"Asking AI…":whole?"Read the photo with AI":`Ask AI about ${n===1?"this line":`these ${n} lines`}`}),
    want&&can&&t("div",{style:{fontSize:12,color:c.tm,marginTop:6},children:whole?`Sends the photo to ${prAIName()}.`:`Sends only ${n===1?"that line":"those lines"} to ${prAIName()}, not the whole photo.`}),
    want&&!can&&t("div",{style:{fontSize:12,color:c.tm,marginTop:6},children:"AI can help here if you add a key that reads photos in Settings."}),
    err&&t("div",{role:"alert",style:{color:c.co,marginTop:6},children:err})]});
}
