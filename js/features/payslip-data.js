// === PAYSLIPS: fields, offline reading, how each amount is worked out, increments and projections ===
// Data: data.payslips = {slips:[slip], log:[entry], set:{…}}
//  slip  = {id, ym:"2026-11", org, bill, payBand, gradePay, level:"6", cell, f:{key:amount}, inst:{key:"3/10"},
//           extra:[{id,label,amount,kind}], tot:{pay,ded,net}, photo, file, note, createdAt}
//  entry = {id, ym:"2026-07", type, level, basic, prevLevel, prevBasic, order, note, auto}
//  set   = {incMonth:1|7, city:"X", da:{"2027-01":65}, daStep, fit}
const PS0={slips:[],log:[],set:{}};
const psOf=d=>{const p=(d&&d.payslips)||{};return{slips:p.slips||[],log:p.log||[],set:p.set||{}}};
// Every field of the slip in its printed order: key, label, kind, pattern, group.
// kind: "e" earning, "d" deduction, "i" information only (already inside basic pay).
const PS_FIELDS=[
  ["payInBand","Pay in band","i",/PAY\s*I?N\s*BAND/],["gradePay","Grade pay","i",/GRADE\s*PAY/],
  ["basic","Basic pay","e",/BASIC(?:\s*PAY)?/],["da","D.A.","e",/D\.?\s?A\.?\s?%?|DEARNESS\s*ALLOWANCE/],
  ["tpa","Transport (T.P.A.)","e",/T\.?\s?P?\.?\s?[AT]\.?A?\.?|TRANSPORT\s*ALL\w*/],["hra","H.R.A.","e",/H\.?\s?R\.?\s?A\.?|HOUSE\s*RENT\s*ALL\w*/],
  ["cca","C.C.A.","e",/C\.?\s?C\.?\s?A\.?/],["splPay","Special pay","e",/SPE?C?I?A?L\.?\s*PAY/],["persPay","Personal pay","e",/PERS\w*\.?\s*PAY/],
  ["fma","Medical (F.M.A.)","e",/(?:FE|[FE])\.?\s?M\.?\s?A\.?|MEDICAL\s*ALL\w*/],["depAllw","Deputation allowance","e",/DEP\w*\.?\s*ALLW?\w*\.?/],
  ["tuition","Tuition fee","e",/TUI?TION\s*FEES?/],["washing","Washing allowance","e",/WASHING\s*ALLW?\w*\.?/],["sfa","Small family allowance","e",/S\.?\s?F\.?\s?A\.?/],
  ["others","Others","e",/OTHERS/],["bArr","Basic arrears","e",/B\s*ARREARS?/],["daArr","D.A. arrears","e",/D\.?\s?A\.?\s*ARREARS?/],["hraArr","H.R.A. arrears","e",/H\.?\s?R\.?\s?A\.?\s*ARREARS?/],
  ["spf","S.P.F. contribution","d",/[SG]PF\s*CONTR\w*\.?/],["pension","Pension","d",/PENSION|NPS(?:\s*CONTR\w*)?/],["cghs","C.G.H.S.","d",/CGHS/],["gis","Group insurance (G.I.S.)","d",/(?:CGE)?GIS/],
  ["lf","Licence fee (L.F.)","d",/L\.?F\.?|LICEN[CS]E\s*FEE/],["water","Water charges","d",/WATER\s*CHARGES?/],["pli","Postal life insurance","d",/P\.?L\.?I\.?/],["rd","Recurring deposit (R.D.)","d",/R\.?D\.?/],
  ["bfund","Benevolent fund","d",/B\.?\s?FUND/],["rc","R.C.","d",/R\.?C\.?/],["relief","Relief fund","d",/RELIEF\s*FUND/],["compAdv","Computer advance","d",/COMPUTER\s*ADV\w*\.?/],
  ["festAdv","Festival advance","d",/FESTIVAL\s*ADV\w*\.?/],["convAdv","Conveyance advance","d",/CONVEYANCE\s*ADV\w*\.?/],["hba","House building advance (H.B.A.)","d",/HBA/],["hbaInt","H.B.A. interest","d",/HBA\s*INS?T\w*\.?/],
  ["spfRec","S.P.F. recovery","d",/[SG]PF\s*REC\w*\.?/],["advPay","Advance pay","d",/ADVANCE\s*PAY/],
  ["union","Union","d",/UNION/],["society","Society","d",/SOCIETY/],["coa","C.O.A.","d",/C\.?O\.?A\.?/],["lic","L.I.C.","d",/L\.?I\.?C\.?/],
  ["itax","Income tax","d",/(?:INCOME|[I1L|])\.?\s?TAX/],["misc","Miscellaneous","d",/MISC\w*\.?/],["ptax","Professional tax","d",/PROF\w*\.?\s*TAX/]
];
const PS_F=Object.fromEntries(PS_FIELDS.map(([k,l,kind])=>[k,{k,l,kind}]));
const PS_TOT=[["pay",/TOTAL\s*PAYMENTS?|GROSS\s*(?:PAY|SALARY|TOTAL)/],["ded",/TOTAL\s*DEDUCTIONS?/],["net",/NET\s*(?:SALARY|PAY|AMOUNT)/]];
const PS_MON=["JAN","FEB","MAR","APR","MAY","JUN","JUL","AUG","SEP","OCT","NOV","DEC"];
const psYm=ts=>{const d=new Date(ts);return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")};
const psYmAdd=(ym,n)=>{const[y,m]=ym.split("-").map(Number);return psYm(new Date(y,m-1+n,1))};
const psYmN=ym=>{const[y,m]=ym.split("-").map(Number);return y*12+m-1};
const psMon=(ym,long)=>{const[y,m]=ym.split("-").map(Number);return new Date(y,m-1,1).toLocaleDateString("en-GB",{month:long?"long":"short",year:"numeric"})};
const psR=n=>{const v=Math.round(n||0);return(v<0?"−₹":"₹")+Math.abs(v).toLocaleString("en-IN")};
const psPct=n=>{const v=Math.round(n*10)/10;return(Number.isInteger(v)?v:v.toFixed(1))+"%"};

// --- reading: text lines → fields. Works on OCR lines and on PDF text alike. ---
// An amount: OCR may lose the decimal point ("200000" for 2000.00) or read a zero as a letter ("goo").
// Returns {v, dot}, or null when it isn't an amount.
function psAmt(s){
  if(!/^[\dOoGgQDlI|.,]{2,}$/.test(s))return null;
  const x=s.replace(/[OoGgQD]/g,"0").replace(/[lI|]/g,"1").replace(/,(?=\d{2}$)/,".").replace(/,/g,"");
  const m=/^(\d+)[.](\d{2})$/.exec(x);
  if(m)return{v:+m[1]+ +m[2]/100,dot:true};
  if(!/^\d+$/.test(x))return null;
  return{v:+x,dot:false};
}
// lines:[string] → {f, unread:[keys], tot, inst, head fields}
function psParseLines(lines){
  const raw=[],inst={},tot={};let dots=0,plain=0;
  const pats=[...PS_FIELDS.map(([k,,,re])=>[k,re]),...PS_TOT.map(([k,re])=>["="+k,re])];
  for(const line of lines){
    const U=" "+String(line).toUpperCase().replace(/[—–]/g,"-")+" ",src=" "+String(line)+" ",hits=[];
    for(const[k,re]of pats){
      // A label starts after a space, slash or bar ("PROF TAX" may be glued to the Hindi before it).
      const g=new RegExp((k==="ptax"?"":"(?<=[\\s/|\\]\\[(])")+"(?:"+re.source+")(?=[\\s.%:/-])","g");let m;
      while((m=g.exec(U))){if(!m[0])break;hits.push({k,i:m.index,e:m.index+m[0].length})}
    }
    // Longest label wins where two overlap ("DA ARREAR" over "DA").
    hits.sort((a,b)=>(b.e-b.i)-(a.e-a.i));const keep=[];
    for(const h of hits)if(!keep.some(x=>h.i<x.e&&h.e>x.i))keep.push(h);
    keep.sort((a,b)=>a.i-b.i);
    keep.forEach((h,n)=>{
      const end=keep[n+1]?keep[n+1].i:src.length,rest=src.slice(h.e,end),m=/^[\s%.:|_=-]*([\dOoGgQDlI|.,]{2,})(?=\s|$)/.exec(rest);
      const a=m?psAmt(m[1]):null;
      if(a){a.dot?dots++:plain++;raw.push({k:h.k,...a})}
      else if(/^[\s.%]*$/.test(rest)&&n===keep.length-1)raw.push({k:h.k,v:null});
      const im=/(\d{1,3})\s?\/\s?(\d{1,3})\s*$/.exec(rest);
      if(a&&im&&+im[2]>0)inst[h.k]=im[1]+"/"+im[2];
    });
  }
  // The slip prints paise on every amount, so one without a point has lost it.
  const paise=dots>=plain,f={},unread=[];
  for(const r of raw){
    const v=r.v==null?null:!r.dot&&paise?r.v/100:r.v;
    if(r.k[0]==="="){if(v!=null&&tot[r.k.slice(1)]==null)tot[r.k.slice(1)]=v;continue}
    if(f[r.k]!=null)continue;
    if(v==null){if(!unread.includes(r.k))unread.push(r.k);continue}
    f[r.k]=v;
  }
  return{f,tot,inst,unread:unread.filter(k=>f[k]==null),...psParseHead(lines.join("\n").toUpperCase())};
}
function psParseHead(T){
  const h={};let m;
  if((m=/(JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\W{0,3}(20\d\d)/.exec(T)))h.ym=m[2]+"-"+String(PS_MON.indexOf(m[1])+1).padStart(2,"0");
  if((m=/BILL\s*NO\W{0,3}(\d+)/.exec(T)))h.bill=m[1];
  if((m=/PAY\s*BAND\W{0,3}(\d{4,6}\s?-\s?\d{4,6})/.exec(T)))h.payBand=m[1].replace(/\s/g,"");
  if((m=/GRADE\s*PAY\s?:\s*(\d{4,5})/.exec(T)))h.gradePay=+m[1];
  if((m=/LEVEL\s?[:.]?\s*(13A|\d{1,2})(?:\s?[~-]\s?(\d{1,2}))?/.exec(T))&&PAY_MATRIX[m[1]])h.level=m[1];
  // The office is the heading just above "Salary slip for…" (after the slash when it is printed in two languages).
  const L=T.split("\n"),at=L.findIndex(x=>/(SALARY|PAY)\s*SLIP/.test(x)),hd=at>0?L[at-1].split("/").pop().replace(/[^A-Z&.,' -]/g," ").replace(/\s+/g," ").trim():"";
  if(hd.length>8&&/\s/.test(hd))h.org=hd.toLowerCase().replace(/(^|\s)[a-z]/g,x=>x.toUpperCase());
  return h;
}
const psSum=(s,kind)=>PS_FIELDS.reduce((a,[k,,kd])=>a+(kd===kind?(s.f[k]||0):0),0)+(s.extra||[]).reduce((a,x)=>a+(x.kind===kind?(+x.amount||0):0),0);
const psTotals=s=>{const pay=_r2(psSum(s,"e")),ded=_r2(psSum(s,"d"));return{pay,ded,net:_r2(pay-ded)}};
// Compare with the totals printed on the slip and mend what can be proved: a lone unread amount, or a
// lone amount out by ×100. Sets flags {key:"fixed"|"unread"} and ok {pay,ded,net} (null = not printed).
function psRepair(s){
  const f={...s.f},flags={},T={...s.tot};
  for(const k of s.unread||[]){f[k]=0;flags[k]="unread"}
  // Any one of the three printed totals follows from the other two.
  const near=(a,b)=>Math.abs(a-b)<1;
  if(T.net==null&&T.pay!=null&&T.ded!=null)T.net=T.pay-T.ded;
  if(T.pay==null&&T.net!=null&&T.ded!=null)T.pay=T.net+T.ded;
  if(T.ded==null&&T.net!=null&&T.pay!=null)T.ded=T.pay-T.net;
  for(const[kind,want]of[["e",T.pay],["d",T.ded]]){
    if(want==null)continue;
    const off=want-psSum({...s,f},kind);if(near(off,0)){for(const k in flags)if(PS_F[k].kind===kind&&flags[k]==="unread")delete flags[k];continue}
    const keys=PS_FIELDS.filter(([,,kd])=>kd===kind).map(([k])=>k),un=keys.filter(k=>flags[k]==="unread"),fix=[];
    if(un.length===1&&off>0)fix.push([un[0],off]);
    for(const k of keys){const v=f[k]||0;if(!v)continue;for(const w of[v/100,v*100])if(near(w-v,off))fix.push([k,w])}
    // D.A. and H.R.A. are known shares of basic: if the gap brings one to its proper rate, that was the misread.
    if(!fix.length&&kind==="e"&&f.basic)for(const k of["da","hra"]){const w=(f[k]||0)+off,ok=k==="da"?pmDaShown(s.ym||psYm(Date.now())):[8,9,10,16,18,20,24,27,30];
      if(w>0&&ok.some(p=>p&&near(w,f.basic*p/100)))fix.push([k,w])}
    if(fix.length===1){f[fix[0][0]]=_r2(fix[0][1]);flags[fix[0][0]]="fixed"}
  }
  const out={...s,f,tot:T,flags};delete out.unread;return out;
}
const psCheck=s=>{const t2=psTotals(s),T=s.tot||{},eq=k=>T[k]==null?null:Math.abs(T[k]-t2[k])<1;return{...t2,okPay:eq("pay"),okDed:eq("ded"),okNet:eq("net")}};
// Level: what the slip says if basic is one of its cells, else by grade pay, else the only level with that cell.
function psLevelOf(s){
  const b=s.f.basic||0;
  if(s.level&&pmCell(s.level,b))return s.level;
  const w=pmLevelsWith(b);if(!w.length)return s.level||"";
  const gp=s.gradePay&&w.find(l=>PM_GP[l]===s.gradePay);
  return gp||(w.length===1?w[0]:s.level||"");
}
const psFinish=s=>{const r=psRepair(s),level=psLevelOf(r);return{...r,level,cell:pmCell(level,r.f.basic)}};

// --- the reader itself: files ship with the app (lib/), so nothing leaves the phone ---
const PS_LIB=["lib/ocr/tesseract.min.js","lib/ocr/worker.min.js","lib/ocr/tesseract-core-simd-lstm.wasm.js","lib/ocr/eng.traineddata.gz","lib/pdf/pdf.min.js","lib/pdf/pdf.worker.min.js"];
const psAbs=p=>new URL(p,document.baseURI).href;
// Save the reader on the phone ahead of time. true = it works with no internet from now on.
async function psWarm(){
  try{
    if(typeof caches==="undefined"||!navigator.serviceWorker||!navigator.serviceWorker.controller)return false;
    for(const p of PS_LIB)if(!(await caches.match(psAbs(p)))){const r=await fetch(p);if(!r.ok)return false;await r.arrayBuffer()}
    return(await Promise.all(PS_LIB.map(p=>caches.match(psAbs(p))))).every(Boolean);
  }catch(e){return false}
}
async function psOcrLines(canvas,onPct){
  if(!window.Tesseract)await _loadScriptOnce(psAbs(PS_LIB[0]));
  const w=await window.Tesseract.createWorker("eng",1,{workerPath:psAbs(PS_LIB[1]),corePath:psAbs(PS_LIB[2]),langPath:psAbs("lib/ocr"),workerBlobURL:false,cacheMethod:"none",
    logger:m=>{if(m.status==="recognizing text"&&onPct)onPct(Math.round((m.progress||0)*100))}});
  try{
    await w.setParameters({tessedit_pageseg_mode:"6",preserve_interword_spaces:"1"});
    const r=await w.recognize(canvas);
    return r.data.text.split("\n").filter(x=>x.trim());
  }finally{try{await w.terminate()}catch(e){}}
}
// Grey, stretched contrast, and small slips enlarged: thin print reads much better at ~2400px.
function psPrep(src,size=2400){
  const k=Math.min(3,Math.max(size<2400?.5:1,size/Math.max(src.width,src.height))),cv=document.createElement("canvas");
  cv.width=Math.round(src.width*k);cv.height=Math.round(src.height*k);
  const x=cv.getContext("2d");x.imageSmoothingQuality="high";x.drawImage(src,0,0,cv.width,cv.height);
  const im=x.getImageData(0,0,cv.width,cv.height),d=im.data;let lo=255,hi=0;
  for(let i=0;i<d.length;i+=4){const g=.299*d[i]+.587*d[i+1]+.114*d[i+2];d[i]=g;if(g<lo)lo=g;if(g>hi)hi=g}
  const s=255/Math.max(1,hi-lo);
  for(let i=0;i<d.length;i+=4)d[i]=d[i+1]=d[i+2]=(d[i]-lo)*s;
  x.putImageData(im,0,0);return cv;
}
const psJpeg=(cv,max=1800)=>{const k=Math.min(1,max/Math.max(cv.width,cv.height)),o2=document.createElement("canvas");o2.width=Math.round(cv.width*k);o2.height=Math.round(cv.height*k);
  const x=o2.getContext("2d");x.fillStyle="#fff";x.fillRect(0,0,o2.width,o2.height);x.drawImage(cv,0,0,o2.width,o2.height);return o2.toDataURL("image/jpeg",.85)};
// PDF: its own text when it has any, plus a picture of the page.
async function psPdf(file,password){
  const L=await ensurePdfjs();let doc;
  try{doc=await L.getDocument({data:new Uint8Array(await file.arrayBuffer()),password:password||undefined,isEvalSupported:false}).promise}
  catch(e){if(e&&e.name==="PasswordException"){const x=new Error(e.code===2?"Wrong password. Try again.":"This PDF is locked. Enter its password.");x.code="password";throw x}throw new Error("Couldn't open this PDF.")}
  try{
    let best=null;
    for(let p=1;p<=Math.min(doc.numPages,6);p++){
      const pg=await doc.getPage(p),tc=await pg.getTextContent(),rows=[];
      for(const it of tc.items){if(!it.str||!it.str.trim())continue;const x=it.transform[4],y=it.transform[5],h=Math.abs(it.transform[3])||8;
        let r=rows.find(q=>Math.abs(q.y-y)<=Math.max(2,h*.4));if(!r)rows.push(r={y,items:[]});r.items.push({s:it.str,x})}
      const lines=rows.sort((a,b)=>b.y-a.y).map(r=>r.items.sort((a,b)=>a.x-b.x).map(i=>i.s).join(" ")),n=Object.keys(psParseLines(lines).f).length;
      if(!best||n>best.n)best={pg,lines,n};
    }
    const v0=best.pg.getViewport({scale:1}),vp=best.pg.getViewport({scale:2400/Math.max(v0.width,v0.height)}),cv=document.createElement("canvas");
    cv.width=Math.round(vp.width);cv.height=Math.round(vp.height);
    await best.pg.render({canvasContext:cv.getContext("2d"),viewport:vp}).promise;
    return{canvas:cv,lines:best.n>=5?best.lines:null};
  }finally{try{doc.destroy()}catch(e){}}
}
// File → {slip, photo:dataURL}. Throws {code:"password"} for a locked PDF.
async function psReadFile(file,{password,onPct}={}){
  const pdf=/pdf$/i.test(file.type)||/\.pdf$/i.test(file.name||"");
  const src=pdf?await psPdf(file,password):{canvas:await loadOrientedCanvas(file,3200),lines:null};
  let r=psParseLines(src.lines||await psOcrLines(psPrep(src.canvas),onPct));
  // Totals that don't add up mean a row was misread: look again at other sizes and keep the reading that adds up best.
  const good=x=>{const q=psCheck(psFinish(x));return[q.okPay,q.okDed,q.okNet].filter(v=>v===true).length};
  if(!src.lines&&Object.keys(r.f).length>=4)for(const size of[1800,3000]){
    if(good(r)===3)break;
    const r2=psParseLines(await psOcrLines(psPrep(src.canvas,size),onPct));if(good(r2)>good(r))r=r2;
  }
  const photo=psJpeg(src.canvas);
  if(Object.keys(r.f).length<4||!r.f.basic&&!r.tot.net){const e=new Error("Couldn't find the pay lines on this one. Try a straight, sharp picture of the whole slip.");e.photo=photo;throw e}
  return{slip:psFinish(r),photo};
}

// --- how each amount is worked out ---
const PS_TPA=[900,1350,1800,3600,7200];
function psRates(s){
  const b=s.f.basic||0,da=s.f.da||0,ex=(v,base)=>{if(!base||!v)return{p:0};const p=v/base*100,r=Math.round(p);return Math.abs(base*r/100-v)<=1.01?{p:r,exact:true}:{p}};
  const D=ex(da,b),H=ex(s.f.hra||0,b),P=ex(s.f.pension||0,b+da),t0=(s.f.tpa||0)/(1+D.p/100),T=PS_TPA.find(x=>Math.abs(x-t0)<=2)||0;
  return{da:D,hra:H,pen:P,tpaBase:T,tpaRaw:t0};
}
// One line per field (`txt`) and the sum behind it (`calc`), as shown on the slip page and in "How it's worked out".
function psWhy(s,k){
  const v=s.f[k]||0,b=s.f.basic||0,da=s.f.da||0,R=psRates(s),n=x=>Math.round(x).toLocaleString("en-IN"),tot=psTotals(s).pay,lc=pmCell(s.level,b);
  if(k==="basic")return lc?{txt:`Level ${s.level}, cell ${lc} of ${PAY_MATRIX[s.level].length} · 7th CPC matrix`,calc:`Pay matrix: Level ${s.level}, cell ${lc}`}
    :{txt:s.level?`Not a cell of Level ${s.level} in the 7th CPC matrix`:"Set your level to see the matrix cell",calc:"As printed"};
  const pc=(r,of,base)=>r.p?{txt:`${psPct(r.p)} of ${of}`,calc:`${base} × ${psPct(r.p)}`}:null;
  if(k==="da")return pc(R.da,"basic",n(b))||{txt:"As printed",calc:"As printed"};
  if(k==="hra")return pc(R.hra,"basic",n(b))||{txt:"As printed",calc:"As printed"};
  if(k==="tpa"&&R.tpaBase)return{txt:`₹${n(R.tpaBase)} + ${psPct(R.da.p)} D.A. on it`,calc:`${n(R.tpaBase)} × ${psPct(100+R.da.p)}`};
  if(k==="pension"&&R.pen.p){const e=(b+da)*R.pen.p/100;return{txt:`${psPct(R.pen.p)} of basic + D.A.`,calc:`(${n(b)} + ${n(da)}) × ${psPct(R.pen.p)}${R.pen.exact&&Math.abs(e-v)>.01?`, rounded from ${e.toLocaleString("en-IN")}`:""}`}}
  if(k==="daArr"){const a=psDaArrFit(s);if(a)return a}
  if(k==="payInBand"||k==="gradePay")return{txt:"Already inside basic pay",calc:""};
  const sh=tot&&v/tot>=.01&&PS_F[k]&&PS_F[k].kind==="d"?` · ${psPct(v/tot*100)} of gross`:"";
  return{txt:"Fixed amount"+sh,calc:"Fixed"};
}
// D.A. arrears usually pay the new rate for the months since it began. Names the months when the sum fits.
function psDaArrFit(s){
  const v=s.f.daArr||0,b=s.f.basic||0;if(!v||!b)return null;
  const N=pmDaNews().filter(x=>x.ym<=s.ym).reverse(),R=psRates(s);
  for(const{from,to}of N.filter(x=>x.ym===N[0].ym))for(let m=1;m<=8;m++)for(const base of[b,b+(R.tpaBase||0)]){const up=to-from;
    if(Math.abs(base*up/100*m-v)<=m+1)return{txt:`${up}% more D.A. for ${m} month${m===1?"":"s"}`,calc:`${base.toLocaleString("en-IN")} × ${up}% × ${m}`}}
  return null;
}

// --- history: what changed from slip to slip, and the pay log ---
const PS_LOG={inc:["Annual increment","📈"],promo:["Promotion","🏅"],macp:["MACP upgrade","🎖️"],fix:["Pay fixation","🧾"],rev:["Pay commission revision","📜"],join:["Joined service","🚩"],da:["D.A. change","🌾"],other:["Other change","📝"]};
const psSlips=P=>[...P.slips].sort((a,b)=>a.ym<b.ym?1:-1); // newest first

// --- months copied from another one ("same as November") ---
// A copied month is a slip with `copy` (the month its pay came from) and no image; `up` counts increments added on the way.
// Editing it or adding its real slip drops the mark. Copies only ever fill empty months or replace other copies: see psPut.
const psDue=s=>!s.photo&&!s.file&&s.ym>psYm(Date.now()); // filled ahead, month still to come
const psLive=P=>psSlips(P).filter(s=>!psDue(s));
const PS_ONCE=["bArr","daArr","hraArr"];
const psOnce=s=>PS_ONCE.reduce((a,k)=>a+(s.f[k]||0),0);
const psYmGap=(a,b)=>(+b.slice(0,4)-+a.slice(0,4))*12+ +b.slice(5)-+a.slice(5);
const psIncMonth=P=>P.set.incMonth||psGuessInc(P)||7;
// One month's copy of `s`. incMonth: also add the yearly increment each time that month passes. arrears: keep one-time arrears.
function psCopy(s,ym,{incMonth=0,arrears=false}={}){
  const f={...s.f},inst={...s.inst},b=f.basic||0,R=psRates(s),n=psYmGap(s.ym,ym),rate=(p,v,old,to)=>p.exact?Math.round(to*p.p/100):old?Math.round(v*to/old):v;
  if(!arrears&&psOnce(s)){
    // Pension is also taken on arrears: bring it back to the monthly amount.
    const reg=Math.round((b+(f.da||0))*.1);if(!R.pen.exact&&Math.abs((b+(f.da||0)+(f.bArr||0)+(f.daArr||0))*.1-(f.pension||0))<=1.01)f.pension=reg;
    for(const k of PS_ONCE)f[k]=0}
  // Instalments (3/10) move on by one a month and stop after the last.
  for(const k in inst){const[a,z]=inst[k].split("/").map(Number);if(a+n>z){f[k]=0;delete inst[k]}else inst[k]=a+n+"/"+z}
  let up=0,to=b;
  if(incMonth&&pmCell(s.level,b))for(let i=1;i<=n;i++)if(+psYmAdd(s.ym,i).slice(5)===incMonth){const x=pmNext(s.level,to);if(x!==to){to=x;up++}}
  if(up){const da0=f.da||0;f.basic=to;f.da=rate(R.da,da0,b,to);f.hra=rate(R.hra,f.hra||0,b,to);f.pension=rate(R.pen,f.pension||0,b+da0,to+f.da);if(f.payInBand===b)f.payInBand=to}
  up+=s.up||0;
  return{id:"ps_"+uid(),ym,copy:s.copy||s.ym,...(up?{up}:{}),org:s.org,payBand:s.payBand,gradePay:s.gradePay,level:s.level,cell:pmCell(s.level,f.basic),f,inst,
    extra:(s.extra||[]).map(x=>({...x})),tot:{},photo:null,file:null,note:"",createdAt:Date.now()};
}
// Copies of `s` for the next `n` empty months. refresh: also redo the copied months after it, up to the next month with its own entry.
function psFill(P,s,n,{refresh,...opt}={}){
  const have=Object.fromEntries(P.slips.map(x=>[x.ym,x])),last=psSlips(P)[0].ym,add=[],kept=[];let left=n,own=false;
  for(let m=psYmAdd(s.ym,1);left>0||m<=last;m=psYmAdd(m,1)){const h=have[m];
    if(h&&!h.copy){own=true;kept.push(m)}else if(h){if(refresh&&!own)add.push(psCopy(s,m,opt))}else if(left>0){add.push(psCopy(s,m,opt));left--}}
  const end=add.length?add[add.length-1].ym:"";
  return{add,kept:kept.filter(m=>m<end)};
}
// The only way copies are saved: a month with its own entry (scanned or typed) is never touched.
function psPut(P,add){
  const own=new Set(P.slips.filter(s=>!s.copy).map(s=>s.ym)),A=add.filter(a=>!own.has(a.ym)),ms=new Set(A.map(a=>a.ym));
  return[...P.slips.filter(s=>!s.copy||!ms.has(s.ym)),...A];
}
const psEmptyTill=(P,s,end)=>{let n=0;for(let m=psYmAdd(s.ym,1);m<=end;m=psYmAdd(m,1))if(!P.slips.some(x=>x.ym===m))n++;return n};
// Runs of months in a row with the same net pay, oldest first.
function psRuns(L){
  const out=[];for(const s of L){const net=psTotals(s).net,g=out[out.length-1];
    if(g&&g.net===net&&(g.up||0)===(s.up||0)&&g.copy===s.copy&&psYmAdd(g.to,1)===s.ym){g.to=s.ym;g.n++;g.list.push(s)}else out.push({from:s.ym,to:s.ym,n:1,net,up:s.up,copy:s.copy,basic:s.f.basic||0,list:[s]})}
  return out;
}
// The month after the newest one, when it has begun and has no entry yet.
function psAskMonth(P){const s=psLive(P)[0],now=psYm(Date.now());return s&&s.ym<now?{s,ym:psYmAdd(s.ym,1)}:null}
// Months to fill when "every month by itself" is on. It stops at the increment month, so that one is asked.
function psAuto(P){
  const a=psAskMonth(P),out=[],stop=psIncMonth(P),now=psYm(Date.now());if(!a)return out;
  for(let m=a.ym,s=a.s;m<=now&&+m.slice(5)!==stop;m=psYmAdd(m,1))out.push(s=psCopy(s,m));
  return out;
}
// Copied months after a slip that no longer match it (its pay changed since they were copied).
function psStale(P,s){
  const L=psSlips(P).reverse().filter(x=>x.ym>s.ym),i=L.findIndex(x=>!x.copy),net=x=>psTotals(x).net,inc=psIncMonth(P);
  return(i<0?L:L.slice(0,i)).filter(x=>![0,inc].some(k=>Math.abs(net(psCopy(s,x.ym,{incMonth:k}))-net(x))<1));
}
// Monthly effect of moving from one basic to another at given rates.
function psImpact(from,to,da,hra,pen=10){
  const d=to-from,dDa=Math.round(to*da/100)-Math.round(from*da/100),dH=Math.round(to*hra/100)-Math.round(from*hra/100),gross=d+dDa+dH;
  const dP=Math.round(to*(1+da/100)*pen/100)-Math.round(from*(1+da/100)*pen/100);
  return{basic:d,da:dDa,hra:dH,gross,pen:dP,net:gross-dP,pct:from?d/from*100:0};
}
// Events read off the slips. A saved log entry for the same month and type replaces the automatic one.
function psEvents(P){
  // Copied months say nothing new, except an increment you added while copying.
  const S=psLive(P).filter(s=>!s.copy||s.up).reverse(),out=[];
  for(let i=1;i<S.length;i++){const a=S[i-1],b=S[i],A=a.f.basic||0,B=b.f.basic||0,Ra=psRates(a),Rb=psRates(b);
    if(A&&B&&A!==B){const type=a.level!==b.level?"promo":pmNext(a.level,A)===B?"inc":B>A?"fix":"other";
      // With slips missing in between, an increment is dated to the one January or July it can be.
      const gap=[];for(let m=psYmAdd(a.ym,1);m<=b.ym;m=psYmAdd(m,1))if(/-(01|07)$/.test(m))gap.push(m);
      out.push({id:"auto_"+b.id+"_b",auto:true,ym:type==="inc"&&gap.length===1?gap[0]:b.ym,type,level:b.level,basic:B,prevLevel:a.level,prevBasic:A,est:!!b.copy})}
    if(Ra.da.p&&Rb.da.p&&Math.abs(Ra.da.p-Rb.da.p)>=.5)out.push({id:"auto_"+b.id+"_d",auto:true,ym:b.ym,type:"da",daFrom:Ra.da.p,daTo:Rb.da.p,basic:B,level:b.level})}
  const hand=P.log.map(e=>({...e,auto:false}));
  return[...hand,...out.filter(e=>!hand.some(h=>h.ym===e.ym&&(h.type==="da")===(e.type==="da")))].sort((x,y)=>x.ym<y.ym?1:x.ym>y.ym?-1:0);
}
const psDay=iso=>{const[y,m,d]=iso.split("-").map(Number);return new Date(y,m-1,d).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})};
// City class for H.R.A.: what you set, else what the newest slip's rate says, else X.
function psCity(P){
  if(P.set.city)return P.set.city;
  const s=psLive(P).find(x=>x.f.hra),h=s&&Math.round(psRates(s).hra.p);
  return["X","Y","Z"].find(z=>[0,25,50].some(da=>pmHraAt(da,z)===h))||"X";
}
// Basic pay in a month, from your slips and log; 0 when nothing within the year before it is known.
function psBasicAt(P,ym){
  const L=[...P.log.filter(e=>e.type!=="da"&&e.basic).map(e=>({ym:e.ym,b:e.basic})),...P.slips.filter(s=>s.f.basic).map(s=>({ym:s.ym,b:s.f.basic}))];
  const x=L.filter(e=>e.ym<=ym&&psYmGap(e.ym,ym)<12).sort((a,b)=>a.ym<b.ym?1:-1)[0];return x?x.b:0;
}
// The pay log as shown: your events, plus every announced D.A. rise since your first month, newest first.
// A D.A. change read off a slip is dropped when it is one of those rises.
function psTimeline(P){
  const E=psEvents(P),first=[...P.slips,...P.log].map(x=>x.ym).sort()[0],now=psYm(Date.now()),city=psCity(P);if(!first)return E;
  const all=pmDaNews(P.set.da,P.set.daAnn),N=all.filter(n=>n.ym>first&&n.ym<=now),same=(e,n)=>Math.abs(e.daTo-n.to)<.5&&n.ym<=e.ym;
  const hra=x=>({hraFrom:pmHraAt(x.daFrom,city),hraTo:pmHraAt(x.daTo,city)}),hand=E.filter(e=>e.type==="da"&&!e.auto);
  const mine=E.filter(e=>e.type!=="da"||!e.auto||!N.some(n=>same(e,n))).map(e=>{if(e.type!=="da"||e.daTo==null)return e;const n=all.find(x=>same(e,x)&&psYmGap(x.ym,e.ym)<12);return{...e,...hra(e),ann:n?n.ann:""}});
  const news=N.filter(n=>!hand.some(e=>e.daTo!=null&&e.ym===n.ym&&Math.abs(e.daTo-n.to)<.5))
    .map(n=>{const e={id:`da_${n.ym}_${n.to}`,auto:true,type:"da",ym:n.ym,daFrom:n.from,daTo:n.to,ann:n.ann,basic:psBasicAt(P,n.ym)};return{...e,...hra(e)}});
  const k=e=>e.ym+(e.type==="da"?"0"+(e.ann||""):"1");
  return[...mine,...news].sort((a,b)=>k(a)<k(b)?1:k(a)>k(b)?-1:0);
}
// What a D.A. rise adds each month, and what was owed for the full months before it was announced (basic pay only).
function psDaGain(P,e){
  const up=e.daTo-e.daFrom,hu=(e.hraTo||0)-(e.hraFrom||0),of=b=>({da:Math.round(b*up/100),hra:Math.round(b*hu/100)}),n=e.ann?Math.max(0,psYmGap(e.ym,e.ann.slice(0,7))):0;
  const due=Array.from({length:n},(_,i)=>psYmAdd(e.ym,i)).map(m=>{const g=of(psBasicAt(P,m));return{ym:m,v:g.da+g.hra}});
  return{...of(e.basic||0),due,owed:due.every(x=>x.v)?due.reduce((a,x)=>a+x.v,0):0};
}
// A written note for one event, with the rates that applied that month.
function psEventNote(e,P){
  const cellTxt=(l,b)=>{const n=pmCell(l,b);return n?`Level ${l}, cell ${n}`:l?`Level ${l}`:""};
  if(e.type==="da"){if(e.daTo==null)return"";const b=e.basic||0,up=e.daTo-e.daFrom;
    const from=pmDaList(P.set.da).find(x=>Math.abs(x[1]-e.daTo)<.5&&x[0]<e.ym);
    return`D.A. went from ${psPct(e.daFrom)} to ${psPct(e.daTo)}${from?`, due from ${psMon(from[0],true)}`:""}.`+(b?` On a basic of ${psR(b)} that is ${psR(b*up/100)} a month more.`:"")}
  if(!e.basic)return"";
  if(!e.prevBasic)return`Basic pay ${psR(e.basic)}${cellTxt(e.level,e.basic)?" · "+cellTxt(e.level,e.basic):""}.`;
  const r=psRatesAt(P,e.ym),x=psImpact(e.prevBasic,e.basic,r.da,r.hra,r.pen),up=x.basic>=0;
  const from=cellTxt(e.prevLevel,e.prevBasic),to=cellTxt(e.level,e.basic);
  return`Basic went ${up?"up":"down"} from ${psR(e.prevBasic)}${from?` (${from})`:""} to ${psR(e.basic)}${to?` (${to})`:""}: ${psR(Math.abs(x.basic))}, or ${psPct(Math.abs(x.pct))}. `+
    `With D.A. at ${psPct(r.da)} and H.R.A. at ${psPct(r.hra)}, gross pay ${up?"rises":"falls"} by ${psR(Math.abs(x.gross))} a month and take-home by about ${psR(Math.abs(x.net))}, after ${psPct(r.pen)} pension.`;
}
// Sensible starting values for a new log entry, from what is already known around that month.
function psGuessEntry(P,type,ym,skip){
  const all=[...P.log.filter(e=>e.basic&&e.type!=="da"&&e.id!==skip),...P.slips.filter(s=>!s.copy).map(s=>({ym:s.ym,level:s.level,basic:s.f.basic||0}))].filter(e=>e.basic&&pmCell(e.level,e.basic)).sort((a,b)=>a.ym<b.ym?-1:1);
  const after=all.find(e=>e.ym>=ym),before=all.filter(e=>e.ym<ym).pop(),up=type==="promo"||type==="macp";
  if(type==="da"){const L=pmDaList(P.set.da),i=Math.max(1,L.map(x=>x[0]<=ym).lastIndexOf(true));return{daFrom:L[i-1][1],daTo:L[i][1],basic:(before||after||{}).basic||0}}
  if(after){
    const own=before&&before.basic!==after.basic?before:null,n=pmCell(after.level,after.basic);
    const prev=type==="join"?null:own||(type==="inc"&&n>1?{level:after.level,basic:pmPay(after.level,n-1)}:null);
    return{level:after.level,basic:after.basic,prevLevel:prev?prev.level:"",prevBasic:prev?prev.basic:0};
  }
  if(!before)return{level:"6",basic:pmPay("6",1),prevLevel:"",prevBasic:0};
  const to=up?PM_LEVELS[Math.min(PM_LEVELS.length-1,PM_LEVELS.indexOf(before.level)+1)]:before.level;
  return{level:to,basic:up?pmPromote(before.level,before.basic,to).pay:type==="inc"?pmNext(before.level,before.basic):before.basic,prevLevel:before.level,prevBasic:before.basic};
}
// Rates for a month: from that month's slip, else the published D.A. table.
function psRatesAt(P,ym){
  const s=P.slips.find(x=>x.ym===ym);if(s){const r=psRates(s);if(r.da.p)return{da:r.da.p,hra:r.hra.p,pen:r.pen.p||10}}
  const da=pmDaAt(ym,P.set.da);return{da,hra:pmHraAt(da,P.set.city),pen:10};
}
// Where you stand now: the newest of the latest slip and the pay log.
function psNow(P){
  const nowYm=psYm(Date.now()),s=psLive(P)[0],l=P.log.filter(e=>e.basic&&e.type!=="da"&&e.ym<=nowYm).sort((a,b)=>a.ym<b.ym?1:-1)[0];
  const useLog=l&&(!s||l.ym>s.ym),lvl=useLog?l.level:s&&s.level,basic=useLog?l.basic:s?s.f.basic||0:0;
  if(!basic||!lvl)return s?{slip:s,level:lvl||"",basic,cell:0,ym:s.ym}:null;
  return{slip:s||null,level:lvl,basic,cell:pmCell(lvl,basic),ym:useLog?l.ym:s.ym};
}
const psGuessInc=P=>{const e=psEvents(P).find(x=>x.type==="inc"&&/-(01|07)$/.test(x.ym));return e?+e.ym.slice(5):0};
// Next increment strictly after the later of this month and `from`. Rule 10: 1 January or 1 July.
function psNextInc(incMonth,from,now=Date.now()){
  let ym=psYm(now);if(from&&from>ym)ym=from;
  for(let i=1;i<=12;i++){const n=psYmAdd(ym,i);if(+n.slice(5)===incMonth)return n}
}
// Half-yearly steps: D.A. moves in January and July by `daStep`, one cell in the increment month.
// → [{ym,cell,basic,da,hra,tpa,gross,pen,net,inc}] with the starting point first.
function psProject({level,basic,ym,da,hra,tpaBase,fixed=0,ded=0,pen=10,incMonth=7,daStep=0,years=10}){
  const mk=(m,b,d,inc)=>{const D=Math.round(b*d/100),H=Math.round(b*hra/100),T=Math.round(tpaBase*(1+d/100)),gross=b+D+H+T+fixed,p=Math.round((b+D)*pen/100);
    return{ym:m,cell:pmCell(level,b),basic:b,daPct:d,da:D,hra:H,tpa:T,gross,pen:p,net:gross-p-ded,inc:!!inc}};
  const out=[mk(ym,basic,da)];let b=basic,d=da;
  for(let i=1;i<=years*12;i++){const m=psYmAdd(ym,i),mo=+m.slice(5);if(mo!==1&&mo!==7)continue;
    d+=daStep;const nb=mo===incMonth?pmNext(level,b):b,inc=nb!==b;b=nb;out.push(mk(m,b,d,inc))}
  return out;
}
// Starting values for projections, taken from the latest slip.
function psBase(P){
  const n=psNow(P);if(!n||!n.cell)return null;
  const s=n.slip,ymN=psYm(Date.now()),pd=pmDaAt(ymN>n.ym?ymN:n.ym,P.set.da);
  const R=s?psRates(s):null,da=R&&R.da.p?Math.max(R.da.p,pd):pd,F=s?s.f:{};
  const fixed=s?psTotals(s).pay-(F.basic||0)-(F.da||0)-(F.hra||0)-(F.tpa||0)-(F.bArr||0)-(F.daArr||0)-(F.hraArr||0):0;
  return{level:n.level,basic:n.basic,cell:n.cell,ym:ymN>n.ym?ymN:n.ym,da,hra:R&&R.hra.p?R.hra.p:s?0:pmHraAt(da,P.set.city),tpaBase:R?(R.tpaBase||Math.round(R.tpaRaw)):0,fixed,
    pen:R&&R.pen.p?R.pen.p:s?0:10,ded:s?psTotals(s).ded-(F.pension||0):0,incMonth:P.set.incMonth||psGuessInc(P)||7};
}
// What changed between two slips, largest first.
function psDiff(a,b){
  const ks=PS_FIELDS.filter(([,,k])=>k!=="i").map(([k])=>k);
  return ks.map(k=>({k,l:PS_F[k].l,kind:PS_F[k].kind,from:a.f[k]||0,to:b.f[k]||0})).filter(x=>Math.abs(x.to-x.from)>=1).sort((x,y)=>Math.abs(y.to-y.from)-Math.abs(x.to-x.from));
}
// A month's earlier figures (copied or typed) against its real slip: every amount that differs, added fields included, and the net.
function psCompare(old,slip){
  const ex=(a,b)=>[...new Set([...(a.extra||[]),...(b.extra||[])].map(x=>x.kind+"|"+(x.label||"Other")))].map(id=>{const[kind,l]=[id[0],id.slice(2)],
    sum=q=>(q.extra||[]).filter(x=>x.kind===kind&&(x.label||"Other")===l).reduce((n,x)=>n+(+x.amount||0),0);return{k:"x_"+id,l,kind,from:sum(a),to:sum(b)}}).filter(x=>Math.abs(x.to-x.from)>=1);
  return{diff:[...psDiff(old,slip),...ex(old,slip)],from:psTotals(old).net,to:psTotals(slip).net};
}
// The figures an uploaded slip was checked against stay on it as `chk`.
const psChecked=s=>s.chk?psCompare({f:s.chk.f,extra:s.chk.extra},s):null;
const psFy=ym=>{const[y,m]=ym.split("-").map(Number),s=m>=4?y:y-1;return s+"-"+String(s+1).slice(2)};
// --- years on the Slips tab: calendar (2026) or financial (2026-27) ---
const psYearOf=(ym,fy)=>fy?psFy(ym):ym.slice(0,4);
const psYearMonths=(y,fy)=>Array.from({length:12},(_,i)=>psYmAdd(y.slice(0,4)+(fy?"-04":"-01"),i));
// Newest first. live: months received; due: filled ahead; empty: begun with no entry; of: months to fill (from joining, when that is logged).
function psYears(P,fy){
  const S=psSlips(P),now=psYm(Date.now()),out=[];if(!S.length)return out;
  const join=P.log.filter(e=>e.type==="join").map(e=>e.ym).sort()[0]||"",lo=S[S.length-1].ym,hi=S[0].ym>now?S[0].ym:now,net=L=>L.reduce((a,s)=>a+psTotals(s).net,0);
  for(let n=+psYearOf(lo,fy).slice(0,4);n<=+psYearOf(hi,fy).slice(0,4);n++){
    const y=fy?psFy(n+"-04"):String(n),M=psYearMonths(y,fy),L=S.filter(s=>psYearOf(s.ym,fy)===y),live=L.filter(s=>!psDue(s)),due=L.filter(psDue),has=new Set(L.map(s=>s.ym));
    const mine=m=>!(join&&join<=lo&&m<join),avg=live.length?net(live)/live.length:0,p=out[out.length-1];
    out.push({y,list:L,live,due,empty:M.filter(m=>m<=now&&mine(m)&&!has.has(m)),of:M.filter(mine).length,net:net(live.length?live:due),avg,grow:p&&p.avg&&avg?(avg/p.avg-1)*100:null})}
  return out.reverse();
}
function psCsv(P){
  const S=psSlips(P).reverse(),rows=[["Field",...S.map(s=>psMon(s.ym))]];
  if(S.some(s=>s.copy))rows.push(["Copied from",...S.map(s=>s.copy?psMon(s.copy):"")]);
  rows.push(["Level",...S.map(s=>s.level||"")],["Cell",...S.map(s=>s.cell||"")]);
  for(const[k,l]of PS_FIELDS)rows.push([l,...S.map(s=>s.f[k]||0)]);
  rows.push(["Total payment",...S.map(s=>psTotals(s).pay)],["Total deduction",...S.map(s=>psTotals(s).ded)],["Net salary",...S.map(s=>psTotals(s).net)]);
  return rows;
}

// Promotion: the two choices under FR 22(I)(a)(1), followed month by month for two years.
//  A: fix on the promotion date. B: take the next higher cell now, then re-fix from the next increment date.
function psPromo({level,basic,to,ym,incMonth,da,hra,tpaBase=0,months=24}){
  const A=pmPromote(level,basic,to),first=(PAY_MATRIX[to]||[]).find(v=>v>=basic)||A.pay;
  const dni=[...Array(12)].map((_,i)=>psYmAdd(ym,i+1)).find(m=>+m.slice(5)===incMonth),B=pmPromote(level,pmNext(level,basic),to);
  // After a fixation the next increment is the first 1 January or 1 July with six months' service.
  const run=(from,pay)=>{let b=pay,next=[...Array(12)].map((_,i)=>psYmAdd(from,i+6)).find(m=>/-(01|07)$/.test(m));const at=next;
    return{at,pay:m=>{while(next<=m){b=pmNext(to,b);next=psYmAdd(next,12)}return b}}};
  const a=run(ym,A.pay),b=run(dni,B.pay),gross=x=>x*(1+da/100+hra/100);let sumA=0,sumB=0;
  for(let i=0;i<months;i++){const m=psYmAdd(ym,i);sumA+=gross(a.pay(m));sumB+=gross(m<dni?first:b.pay(m))}
  // Transport allowance doubles from Level 9 up.
  const hi=l=>PM_LEVELS.indexOf(l)>=8,tpa=hi(to)&&!hi(level)&&(tpaBase===1800||tpaBase===3600)?tpaBase*(1+da/100):0;
  return{A:{pay:A.pay,cell:A.cell,next:a.at},B:{first,firstCell:pmCell(to,first),dni,pay:B.pay,cell:B.cell,next:b.at},diff:Math.round(sumB-sumA),bumped:A.bumped,tpa:Math.round(tpa)};
}
// Copy a slip into the Salary tracker (Advanced stats): one column per paid field, deductions negative.
function psToTracker(IT,s){
  const cols=[...((IT.columns&&IT.columns.length)?IT.columns:SALARY_COLS_DEFAULT).map(x=>({...x,kind:salKind(x)}))],row={};
  const put=(key,label,kind,v)=>{
    let col=cols.find(x=>x.id===key||x.id==="ps_"+key)||cols.find(x=>x.kind===kind&&x.label.trim().toLowerCase()===label.toLowerCase());
    if(!col){col={id:"ps_"+key,label,kind};const at=cols.findIndex(x=>x.kind==="net");at<0?cols.push(col):cols.splice(at,0,col)}
    row[col.id]=kind==="deduction"?-Math.abs(v):v};
  for(const[k,l,kd]of PS_FIELDS)if(kd!=="i"&&s.f[k])put(k,l,kd==="d"?"deduction":"earning",s.f[k]);
  for(const x of s.extra||[])if(+x.amount)put(x.id,x.label||"Other",x.kind==="d"?"deduction":"earning",+x.amount);
  return{...IT,columns:cols,cells:{...(IT.cells||{}),[s.ym]:row}};
}
