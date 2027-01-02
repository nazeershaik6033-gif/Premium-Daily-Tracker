// === AI CHAT (simplified) ===
function Chat({data,onAddExpense,onView,onClose}){
  const[ms,sMs]=useState([{role:"assistant",content:"Hi! Tell me about an expense or income and I'll save it for you.\n\nTry:\n• \"Spent 450 at Swiggy yesterday\"\n• \"Got 50k salary today\"\n\nYou can also attach a receipt photo 📷 or a statement file 📎."}]);
  const[inp,sInp]=useState(()=>{const q=window.__chatPrefill||"";window.__chatPrefill=null;return q});const[busy,sBusy]=useState(false);const[att,sAtt]=useState(null);
  const ref=useRef(null),imgRef=useRef(null),fileRef=useRef(null);
  useEffect(()=>{ref.current?.scrollTo(0,ref.current.scrollHeight)},[ms]);
  const pickImage=async f=>{if(!f)return;if(f.size>4.5e6){sMs(M=>[...M,{role:"assistant",content:"That image is too large (max 4.5MB)."}]);return}const b64=await new Promise(r=>{const rd=new FileReader();rd.onload=()=>r(rd.result);rd.readAsDataURL(f)});sAtt({kind:"image",name:f.name||"photo",b64,mediaType:f.type})};
  const pickFile=async f=>{if(!f)return;try{const lower=(f.name||"").toLowerCase();let text="";if(lower.endsWith(".xlsx")||lower.endsWith(".xls")){const buf=await f.arrayBuffer();const XLSXLib=window.XLSX||XLSX;const wb=XLSXLib.read(buf);const ws=wb.Sheets[wb.SheetNames[0]];text=XLSXLib.utils.sheet_to_csv(ws)}else{text=await f.text()}if(!text.trim()){sMs(M=>[...M,{role:"assistant",content:"That file appears to be empty or unreadable."}]);return}sAtt({kind:"text",name:f.name||"file",text:text.slice(0,6000)})}catch(e){sMs(M=>[...M,{role:"assistant",content:"Couldn't read that file: "+e.message}])}};
  const send=async()=>{
    if((!inp.trim()&&!att)||busy)return;
    const u=inp.trim();
    if(att&&att.kind==="image"&&!(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).vision){sMs(M=>[...M,{role:"assistant",content:`Image attachments need a vision-capable provider. Switch to Anthropic, DeepSeek, OpenAI, or Gemini in Settings (OpenRouter free tier has no vision).`}]);return}
    const myAtt=att;
    sMs(M=>[...M,{role:"user",content:u||(myAtt?("📎 "+myAtt.name):""),img:myAtt&&myAtt.kind==="image"?myAtt.b64:null,file:myAtt&&myAtt.kind==="text"?myAtt.name:null}]);
    sInp("");sAtt(null);sBusy(true);
    if(!gAK()){sMs(m=>[...m,{role:"assistant",content:"I need an AI API key first. Go to Settings and add one — Anthropic, DeepSeek, OpenAI, or OpenRouter all work. Keys live only on your device."}]);sBusy(false);return}
    try{
      const sys=`You help log expenses/income and answer finance questions. Today: ${new Date().toISOString()}. Categories: ${CE.map(c=>c.id).join(",")} or income: ${CI.map(c=>c.id).join(",")}. Accounts: ${data.accounts.map(a=>`${a.id}=${a.name}`).join("; ")}. To log a single transaction reply ONLY with JSON: {"type":"add","kind":"expense"|"income","amount":N,"category":"id","accountId":"id","merchant":"name","note":"opt","date":"Iso"}. To ask for a missing detail: {"type":"clarify","question":"text"}. Otherwise answer normally as plain text.`;
      let content;
      if(myAtt&&myAtt.kind==="image")content=[{type:"image",source:{type:"base64",media_type:myAtt.mediaType,data:myAtt.b64.split(",")[1]}},{type:"text",text:u||"Extract the expense from this receipt and log it."}];
      else if(myAtt&&myAtt.kind==="text")content=`${u||"Here is a file — help me with it."}\n\n[Attached file: ${myAtt.name}]\n${myAtt.text}`;
      else content=u;
      const r=await cAPI({max_tokens:900,system:sys,messages:[{role:"user",content}]});
      const txt=r.content?.map(c=>c.text||"").join("")||"";
      const m=txt.match(/\{[\s\S]*\}/);
      if(!m){sMs(M=>[...M,{role:"assistant",content:txt||"(no response)"}]);sBusy(false);return}
      let j;try{j=JSON.parse(m[0])}catch{sMs(M=>[...M,{role:"assistant",content:txt}]);sBusy(false);return}
      if(j.type==="add"){const d=j.date?new Date(j.date).getTime():Date.now();onAddExpense({type:j.kind==="income"?"income":"expense",amount:Number(j.amount),accountId:j.accountId||data.accounts[0].id,category:j.category||(j.kind==="income"?"income_other":"other"),merchant:j.merchant||null,note:j.note||null,date:d,currency:data.currency,source:"chat"});sMs(M=>[...M,{role:"assistant",content:`✓ Added ${j.kind} of ${fm(j.amount,data.currency)} — ${j.merchant||""}`}])}
      else if(j.type==="clarify")sMs(M=>[...M,{role:"assistant",content:j.question}]);
      else sMs(M=>[...M,{role:"assistant",content:j.message||txt}]);
    }catch(e){sMs(M=>[...M,{role:"assistant",content:friendlyAPIError(e)}])}
    sBusy(false);
  };
  return o("div",{style:{display:"flex",flexDirection:"column",height:"100%",minHeight:"60vh"},children:[
    t(SH,{title:t("em",{children:"AI Assistant"}),onBack:onClose}),
    t("input",{ref:imgRef,type:"file",accept:"image/*",style:{display:"none"},onChange:e=>{pickImage(e.target.files?.[0]);e.target.value=""}}),
    t("input",{ref:fileRef,type:"file",accept:".csv,.tsv,.txt,.xlsx,.xls",style:{display:"none"},onChange:e=>{pickFile(e.target.files?.[0]);e.target.value=""}}),
    t("div",{ref,className:"f1 oy",style:{padding:"0 24px",overflowY:"auto"},children:t("div",{style:{display:"flex",flexDirection:"column",gap:10,paddingBottom:16},children:[c.aurora&&ms.length<=1&&t(AiHero,{key:"hero",title:"Tell me, I’ll log it",sub:"Say what you spent or earned, or attach a receipt or statement."}),...ms.map((m,i)=>o("div",{key:i,style:{alignSelf:m.role==="user"?"flex-end":"flex-start",maxWidth:"82%",display:"flex",flexDirection:"column",gap:5,alignItems:m.role==="user"?"flex-end":"flex-start"},children:[
      m.img&&t("img",{src:m.img,alt:"",style:{maxWidth:180,borderRadius:12,border:`1px solid ${c.brs}`}}),
      m.file&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm},children:"📎 "+m.file}),
      m.content?t("div",{style:{padding:"10px 14px",background:m.role==="user"?c.ac:c.sf,color:m.role==="user"?(c.onAc||"#0a0a0a"):c.tx,borderRadius:14,fontSize:14,whiteSpace:"pre-wrap",border:m.role==="user"?"none":`1px solid ${c.brs}`},children:m.content}):null,
      m.role==="assistant"&&i>0&&m.content?t(MsgActions,{text:m.content}):null
    ]}))]})}),
    o("div",{style:{padding:"12px 24px 24px",borderTop:`1px solid ${c.brs}`,background:c.bg},children:[
      att&&o("div",{className:"f ia jb",style:{gap:8,marginBottom:8,padding:"8px 10px",background:c.sf2,borderRadius:10,border:`1px solid ${c.brs}`},children:[
        o("div",{className:"f ia",style:{gap:8,minWidth:0},children:[
          att.kind==="image"?t("img",{src:att.b64,alt:"",style:{width:32,height:32,borderRadius:6,objectFit:"cover",flexShrink:0}}):t("span",{style:{fontSize:18,flexShrink:0},children:"📎"}),
          t("div",{className:"tru",style:{fontSize:12,color:c.tx},children:att.name})
        ]}),
        t("button",{onClick:()=>sAtt(null),style:{background:"transparent",border:"none",color:c.tm,display:"flex",padding:4,flexShrink:0},children:t(X,{size:15})})
      ]}),
      o("div",{className:"f ia",style:{gap:6,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"8px 10px"},children:[
        t("button",{onClick:()=>imgRef.current?.click(),disabled:busy,title:"Attach photo",className:"act90 trt",style:{width:34,height:34,borderRadius:9,background:c.sf2,color:c.td,display:"flex",alignItems:"center",justifyContent:"center",border:"none",flexShrink:0},children:t(Camera,{size:16})}),
        t("button",{onClick:()=>fileRef.current?.click(),disabled:busy,title:"Attach file",className:"act90 trt",style:{width:34,height:34,borderRadius:9,background:c.sf2,color:c.td,display:"flex",alignItems:"center",justifyContent:"center",border:"none",flexShrink:0},children:t(Paperclip,{size:16})}),
        t("input",{value:inp,onChange:e=>sInp(e.target.value),onKeyDown:e=>{if(e.key==="Enter")send()},placeholder:att?"Add a note (optional)…":"Tell me about it…",disabled:busy,"aria-label":"Message",style:{flex:1,minWidth:0,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:15,fontFamily:'var(--tf)'}}),
        t("button",{onClick:send,"aria-label":"Send",disabled:(!inp.trim()&&!att)||busy,className:"act95 trt",style:{width:36,height:36,borderRadius:10,background:(inp.trim()||att)&&!busy?c.ac:c.sf2,color:(inp.trim()||att)&&!busy?(c.onAc||"#0a0a0a"):c.tm,display:"flex",alignItems:"center",justifyContent:"center",border:"none",flexShrink:0},children:busy?"…":t(Send,{size:15})})
      ]})
    ]})
  ]})
}

// === BILL SCAN (simplified) ===
// === BILL SCAN ===
function BillScan({data,onAddExpense,onClose}){const[dupAsk,setDupAsk]=useState(null);
  const[img,sImg]=useState(null);
  const[busy,sBusy]=useState(false);
  const[res,sRes]=useState(null);
  const[err,sErr]=useState(null);
  const fileRef=useRef(null);const gallRef=useRef(null);const docRef=useRef(null);
  const[rd,sRd]=useState(null),[file,sFile]=useState(null),[aiBusy,sAiBusy]=useState(false);
  const mem=useMemo(()=>buildMerchantMemory(data.expenses,data.merchantRules),[data.expenses,data.merchantRules]);
  const toRes=b=>{const g=b.store?mem(b.store):null;return{total:b.total!=null?b.total:b.sum,merchant:b.store||"",date:prIso(b.date),time:b.time||null,category:(g&&g.category)||prCat(b.store)}};
  // Read on the phone first. AI is used only when the user taps for it.
  const pick=async f=>{
    if(!f)return;
    sErr(null);sRes(null);sRd(null);sFile(f);sBusy(true);
    try{
      const L=await prLines(f),u=prUpi(L.lines);sImg(L.canvas?psJpeg(L.canvas):null);
      if(u){sRes({total:u.amount,merchant:u.merchant||"",date:u.date?prIso(u.date):null,time:null,category:(u.merchant&&(mem(u.merchant)||{}).category)||"other"});sRd({L,n:0})}
      else{const b=prBill(L.lines);if(b.total==null&&!b.sum)sRd({L,whole:true});else{sRes(toRes(b));sRd({L,b,n:b.bad.length,noTot:b.total==null})}}
    }catch(e){sRd({whole:true})}
    sBusy(false);
  };
  const askLines=async()=>{sAiBusy(true);sErr(null);try{const fix=await prAskAI(rd.L,rd.b.bad),b=prMerge(rd.b,fix,rd.L.lines);sRd({...rd,b,n:b.bad.length,ai:(rd.ai||0)+Object.keys(fix).length});sRes(r=>({...r,total:b.total!=null?b.total:b.sum}))}catch(e){sErr(friendlyAPIError(e))}sAiBusy(false)};
  const pickAI=async f=>{
    if(!f)return;
    sErr(null);
    const ds=await grocDownscale(f,2000,0.85);
    const b64=ds.dataUrl;
    sImg(b64);
    sBusy(true);
    if(!gAK()){sErr("Add an AI API key in Settings first.");sBusy(false);return}
    if(!(AI_PROVIDERS[gProv()]||AI_PROVIDERS.anthropic).vision){sErr(`Bill scan needs a vision-capable provider. Switch to Anthropic, DeepSeek, OpenAI, or Gemini in Settings (OpenRouter free tier has no vision).`);sBusy(false);return}
    try{
      const r=await cAPI({
        model:"claude-sonnet-4-20250514",
        max_tokens:1000,
        messages:[{
          role:"user",
          content:[
            {type:"image",source:{type:"base64",media_type:ds.media,data:b64.split(",")[1]}},
            {type:"text",text:'Extract receipt total, date and time. JSON only: {"total":N,"currency":"$","merchant":"name","date":"YYYY-MM-DD","time":"HH:MM 24-hour if a time is printed on the receipt, else null (never guess)","category":"food|groceries|transport|shopping|bills|health|entertainment|other"}'}
          ]
        }]
      });
      const txt=r.content?.map(c=>c.text||"").join("")||"";
      const m=txt.match(/\{[\s\S]*\}/);
      if(m){sRes(JSON.parse(m[0]));sRd({byAI:true})}
      else sErr("Could not parse response");
    }catch(e){sErr(friendlyAPIError(e))}
    sBusy(false);
  };
  const save=()=>{
    if(!res)return;
    const exp={
      type:"expense",
      amount:Number(res.total),
      accountId:data.accounts[0].id,
      category:res.category||"other",
      merchant:res.merchant||"Receipt",
      note:"From bill scan",
      date:tsWithTime(res.date?parseAIDate(res.date).getTime():Date.now(),SNAP_TIME(res.time)),
      hasTime:!!SNAP_TIME(res.time),
      currency:data.currency,
      source:"bill-scan"
    };
    const ex=findDupExpense(data.expenses,exp);
    if(ex){setDupAsk({exp,exist:ex});return}
    onAddExpense(exp);
    onClose();
  };
  const pickerArea=o("div",{children:[o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr 1fr",gap:10,marginBottom:10},children:[t("button",{onClick:()=>fileRef.current?.click(),className:"act95 trt",style:{padding:"20px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,display:"flex",flexDirection:"column",alignItems:"center",gap:10},children:[t("span",{style:{width:48,height:48,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(Camera,{size:24,color:c.ac})}),t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"Take Photo"})]}),t("button",{onClick:()=>gallRef.current?.click(),className:"act95 trt",style:{padding:"20px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,display:"flex",flexDirection:"column",alignItems:"center",gap:10},children:[t("span",{style:{width:48,height:48,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(ImgIc,{size:24,color:c.ac})}),t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"From Photos"})]}),t("button",{onClick:()=>docRef.current?.click(),className:"act95 trt",style:{padding:"20px 6px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,display:"flex",flexDirection:"column",alignItems:"center",gap:10},children:[t("span",{style:{width:48,height:48,borderRadius:999,background:c.ac+"18",display:"flex",alignItems:"center",justifyContent:"center"},children:t(Clp,{size:24,color:c.ac})}),t("div",{style:{fontFamily:c.hf,fontSize:12,color:c.tx,textAlign:"center",lineHeight:1.3},children:"From Files"})]})]}),t("div",{style:{textAlign:"center",fontSize:12,color:c.tm},children:"Receipt · Bill · Invoice · PDF statement"})]});
  const note=rd&&!busy&&t(PrNote,{n:rd.n||0,ai:rd.ai||0,whole:rd.whole,busy:aiBusy,err,msg:rd.byAI?"Read by AI":rd.whole?"Your phone could not read this photo":rd.noTot?"No total found. This is the sum of the items":null,
    onAI:rd.byAI?null:rd.whole?()=>pickAI(file):()=>(rd.L&&rd.L.canvas?askLines():pickAI(file))});
  const edit=(k,v)=>sRes(r=>({...r,[k]:v})),inp=(k,l,p)=>o("label",{style:{display:"block",fontSize:13,color:c.tm},children:[l,t("input",{value:res[k]==null?"":res[k],onChange:e=>edit(k,e.target.value),...p,
    style:{display:"block",width:"100%",boxSizing:"border-box",marginTop:4,padding:"10px 12px",minHeight:44,borderRadius:12,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:16,fontFamily:"var(--tf)",colorScheme:c.dk?"dark":"light"}})]});
  const extractedView=res?o(Fragment,{children:[
    dupAsk&&t(DupSheet,{pairs:[{cand:dupAsk.exp,exist:dupAsk.exist}],data,onCancel:()=>setDupAsk(null),onDone:f=>{const e0=dupAsk.exp;setDupAsk(null);if(f[0]){onAddExpense(e0)}onClose()}}),
    o("div",{style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:18,marginBottom:12},children:o(Fragment,{children:[
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:8},children:"Check and save"}),
      o("div",{className:"g g2",style:{gap:12,fontSize:13},children:o(Fragment,{children:[
        inp("total","Total",{inputMode:"decimal","aria-label":"Bill total"}),
        inp("merchant","Shop",{"aria-label":"Shop"}),
        t(KV,{label:"Category",value:co(res.category).label}),
        t(KV,{label:"Date",value:(res.date?parseAIDate(res.date).toLocaleDateString():"Today")+(SNAP_TIME(res.time)?" · "+fmT(tsWithTime(Date.now(),SNAP_TIME(res.time))):"")})
      ]})})
    ]})}),
    o("div",{className:"g g2",style:{gap:8},children:o(Fragment,{children:[
      t("button",{onClick:()=>{sImg(null);sRes(null);sRd(null)},className:"act98 trt",style:{padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,color:c.tx,fontSize:13},children:"Retake"}),
      t("button",{onClick:save,className:"act98 trt",style:{padding:"12px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:11,fontWeight:600,fontSize:13,border:"none"},children:"Save expense"})
    ]})})
  ]}):null;
  const imageView=o(Fragment,{children:[
    note,
    img&&t("img",{src:img,alt:"",style:{width:"100%",maxHeight:res?260:undefined,objectFit:res?"cover":undefined,objectPosition:"top",borderRadius:16,marginBottom:16}}),
    busy?t("div",{style:{padding:24,textAlign:"center",color:c.td},children:"Reading on your phone…"}):extractedView
  ]});
  const billCtx=()=>`You are a helpful assistant inside an expense tracker's bill-scan feature (currency ${sanitizeForPrompt(data.currency)}). ${res?("The user just scanned a receipt with these extracted details: "+JSON.stringify(sanitizeObj(res))+"."):"The user has not scanned a receipt yet."} Help with questions about the receipt, how to categorize it, splitting bills, or logging the expense. Be concise.`;
  return o("div",{style:{padding:`8px ${GUT}px 32px`},children:o(Fragment,{children:[
    t(SH,{title:t("em",{children:"Bill scan"}),onBack:onClose}),
    err&&!rd?t("div",{style:{padding:"10px 14px",background:c.ro+"20",border:`1px solid ${c.ro}40`,borderRadius:11,fontSize:13,color:c.ro,marginBottom:16},children:err}):null,
    t("input",{type:"file",accept:"image/*",capture:"environment",ref:fileRef,onChange:e=>pick(e.target.files?.[0]),style:{display:"none"}}),
    t("input",{type:"file",accept:"image/*",ref:gallRef,onChange:e=>pick(e.target.files?.[0]),style:{display:"none"}}),
    t("input",{type:"file",accept:"image/*,application/pdf,.pdf",ref:docRef,onChange:e=>pick(e.target.files?.[0]),style:{display:"none"}}),
    img||busy||rd?imageView:pickerArea,
    rd&&rd.whole&&!busy&&t("button",{onClick:()=>{sImg(null);sRd(null);sErr(null)},className:"w100 act98 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:15,marginBottom:16},children:"Try another photo"}),
    t(AiChatBox,{getContext:billCtx,label:"Ask about this bill",intro:"Snap a receipt above, then ask about it — e.g. \"What category should this be?\", \"Split this 3 ways\", or \"Is this a subscription?\"",suggestions:["What category?","Split this bill","Itemize it"]})
  ]})});
}


