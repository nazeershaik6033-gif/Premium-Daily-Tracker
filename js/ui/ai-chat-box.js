// === REUSABLE AI CHAT BOX (prompt window for AI subsections) ===
function AiChatBox({getContext,intro,suggestions,label,maxTok}){
  const[msgs,sMsgs]=useState([]);
  const[inp,sInp]=useState("");
  const[busy,sBusy]=useState(false);
  const ref=useRef(null);
  useEffect(()=>{ref.current?.scrollTo(0,ref.current.scrollHeight)},[msgs]);
  const send=async(text)=>{
    const q=(typeof text==="string"?text:inp).trim();if(!q||busy)return;
    if(!gAK()){sMsgs(M=>[...M,{role:"assistant",content:"Add an AI API key in Settings first."}]);return}
    const next=[...msgs,{role:"user",content:q}];sMsgs(next);sInp("");sBusy(true);
    try{
      const sys=getContext?getContext():"You are a helpful personal finance assistant.";
      const r=await cAPI({max_tokens:maxTok||1200,system:sys,messages:next.map(m=>({role:m.role,content:m.content}))});
      const txt=r.content?.map(x=>x.text||"").join("")||"";
      sMsgs(M=>[...M,{role:"assistant",content:txt||"(no response)"}]);
    }catch(e2){sMsgs(M=>[...M,{role:"assistant",content:"Error: "+e2.message}])}
    sBusy(false);
  };
  return o("div",{style:{marginTop:8},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:label||"ASK THE AI"}),
    o("div",{ref,style:{maxHeight:300,overflowY:"auto",display:"flex",flexDirection:"column",gap:8,marginBottom:10},children:msgs.length===0?[t("div",{key:"h",style:{fontSize:12,color:c.tm,lineHeight:1.5,background:c.sfg,borderRadius:12,padding:"12px 14px",border:`1px solid ${c.brs}`},children:intro||"Ask the AI anything about your finances."})]:msgs.map((m,i)=>o("div",{key:i,style:{alignSelf:m.role==="user"?"flex-end":"flex-start",maxWidth:"85%",display:"flex",flexDirection:"column",gap:4,alignItems:m.role==="user"?"flex-end":"flex-start"},children:[
      t("div",{style:{padding:"10px 13px",background:m.role==="user"?c.ac:c.sfg,color:m.role==="user"?(c.onAc||"#0a0a0a"):c.tx,borderRadius:14,fontSize:13.5,whiteSpace:"pre-wrap",lineHeight:1.5,border:m.role==="user"?"none":`1px solid ${c.brs}`},children:m.content}),
      m.role==="assistant"?t(MsgActions,{text:m.content}):null
    ]}))}),
    (suggestions&&suggestions.length&&msgs.length===0)?o("div",{className:"f",style:{gap:6,flexWrap:"wrap",marginBottom:10},children:suggestions.map((s,i)=>t("button",{key:i,onClick:()=>send(s),className:"act95 tr",style:{padding:"6px 12px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:999,fontSize:11.5},children:s}))}):null,
    o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:14,padding:"8px 10px"},children:[
      t("input",{value:inp,onChange:e=>sInp(e.target.value),onKeyDown:e=>{if(e.key==="Enter")send()},placeholder:busy?"Thinking…":"Ask a question…",disabled:busy,style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:'var(--tf)'}}),
      t("button",{onClick:()=>send(),disabled:!inp.trim()||busy,className:"act95 trt",style:{width:34,height:34,borderRadius:10,background:inp.trim()&&!busy?c.ac:c.sf2,color:inp.trim()&&!busy?(c.onAc||"#0a0a0a"):c.tm,display:"flex",alignItems:"center",justifyContent:"center",border:"none",flexShrink:0},children:busy?"…":t(Send,{size:15})})
    ]})
  ]})
}

