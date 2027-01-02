// === iPhone widget: the screen that previews, customises and updates it (view "widget") ===
// Draws wgTree's boxes with HTML, so the preview is the widget's own layout.
function WgView({D,fam,mode,now}){
  const S={small:[158,158],medium:[338,158],large:[338,354]}[fam],R=wgTree(D,fam,now,S[0],S[1],mode);
  const bg=b=>Array.isArray(b)?`linear-gradient(135deg,${b.join(",")})`:b;
  const el=(n,i)=>n.k==="sp"?t("span",{key:i,style:n.n==null?{flex:"1 1 0"}:{flex:`0 0 ${n.n}px`}})
    :n.k==="t"?t("span",{key:i,className:"tru",style:{fontSize:n.z,fontWeight:n.b*100,color:n.c,lineHeight:1.2,flexShrink:n.b===6?1:0,minWidth:0,maxWidth:"100%"},children:n.s})
    :t("span",{key:i,style:{display:"flex",flexDirection:n.k==="row"?"row":"column",alignItems:n.k==="row"?"center":"stretch",width:n.w,height:n.h,flexShrink:0,boxSizing:"border-box",padding:n.pad?`${n.pad[0]}px ${n.pad[1]}px`:0,borderRadius:n.r,background:bg(n.bg),overflow:"hidden"},children:n.ch.map(el)});
  return t("div",{"data-wg":fam,"data-part":R.part,role:"img","aria-label":"Preview of the widget",style:{width:S[0],height:S[1],boxSizing:"border-box",borderRadius:24,background:bg(R.bg),padding:`${R.pad[0]}px ${R.pad[1]}px`,display:"flex",flexDirection:"column",
    overflow:"hidden",margin:"0 auto",fontFamily:"-apple-system,system-ui,var(--tf)",zoom:Math.min(1,(window.innerWidth-2*GUT)/338),boxShadow:"0 10px 26px rgba(0,0,0,.25)"},children:R.ch.map(el)});
}
const wgBox=(h,ch,sub)=>o("section",{key:h,style:{marginTop:22},children:[t("h2",{style:{fontSize:17,fontWeight:700,color:c.tx,margin:"0 4px"},children:h}),sub&&t("p",{style:{fontSize:13,color:c.tm,lineHeight:1.45,margin:"3px 4px 0"},children:sub}),
  t("div",{style:{background:c.sfg,borderRadius:20,boxShadow:c.aurora?cardSh():undefined,border:c.aurora?"none":`1px solid ${c.brs}`,padding:"4px 16px",marginTop:10},children:ch})]});
const wgPick=(label,opts,val,on)=>t("div",{role:"radiogroup","aria-label":label,children:opts.map(([k,l,s],i)=>o("button",{key:k,role:"radio","aria-checked":val===k,onClick:()=>on(k),className:"w100 f ia act98 trt",
  style:{gap:12,minHeight:52,padding:"8px 0",background:"transparent",border:"none",borderTop:i?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},children:[
  o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),s&&t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.4},children:s})]}),
  t("span",{"aria-hidden":"true",style:{width:22,height:22,borderRadius:99,boxSizing:"border-box",border:val===k?`7px solid ${c.ac}`:`2px solid ${c.br}`,flexShrink:0}})]}))});
const wgSwitch=(l,on,f,top,s)=>o("button",{key:l,role:"switch","aria-checked":on,onClick:f,className:"w100 f ia act98 trt",style:{gap:12,minHeight:52,padding:"8px 0",background:"transparent",border:"none",borderTop:top?`1px solid ${c.brs}`:"none",color:"inherit",textAlign:"left"},
  children:[o("span",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),s&&t("div",{style:{fontSize:13,color:c.tm,lineHeight:1.4},children:s})]}),phSw(on)]});

function WidgetPage({data,persist,onClose}){
  const W=wgOf(data),[fam,sFam]=useState("large"),[ok,sOk]=useState(false),[part,sPart]=useState("today"),D=useMemo(()=>wgPack(data),[data]),cur=data.currency;
  const set=p=>persist({widget:{...(data.widget||{}),...p},_noHist:true}),keys=wgKeys(data),auto=!W.tools,now=Date.now();
  const onHome=homeScKeys(data).includes("widget"),off=Object.keys(WG_TOOLS).filter(k=>!keys.includes(k));
  const copy=async()=>{try{await navigator.clipboard.writeText(wgScript());sOk(true);set({copied:true})}catch(e){alert("The phone did not allow copying. Tap Copy script again.")}};
  const move=(i,n)=>{const k=[...keys],j=i+n;if(j<0||j>=k.length)return;[k[i],k[j]]=[k[j],k[i]];set({tools:k})};
  const act=(lab,sym,f,dis)=>t("button",{key:lab,onClick:f,disabled:dis,"aria-label":lab,className:"act90 trt",style:{width:40,height:40,borderRadius:12,border:"none",background:c.sf2,color:dis?c.tm:c.tx,opacity:dis?.4:1,fontSize:15,fontWeight:700,flexShrink:0},children:sym});
  const row=(k,i,on)=>{const q=wgTool(data,k),l=WG_TOOLS[k].l;return o("div",{key:k,"data-wgt":k,className:"f ia",style:{gap:8,minHeight:56,borderTop:on||i?`1px solid ${c.brs}`:"none"},children:[
    t("span",{className:"f ia jc",style:{width:36,height:36,borderRadius:99,background:c.sf2,color:c.ac,flexShrink:0},children:t(wgIcon(k),{size:17})}),
    o("span",{className:"f1 minw0",children:[t("div",{className:"tru",style:{fontSize:15,fontWeight:500,color:c.tx},children:l}),t("div",{className:"tru",style:{fontSize:13,color:c.tm},children:q?[q.x||wgMoney(q.v,cur),q.s||(q.d?sumWhen(q.d):"")].filter(Boolean).join(" · "):"Nothing yet"})]}),
    ...(on?auto?[]:[act(`Move ${l} up`,"↑",()=>move(i,-1),!i),act(`Move ${l} down`,"↓",()=>move(i,1),i===keys.length-1),act(`Remove ${l}`,"−",()=>set({tools:keys.filter(x=>x!==k)}),keys.length<2)]
      :[act(`Add ${l}`,"+",()=>set({tools:[...keys,k]}),keys.length>5)])]})};
  const step=(n,h,s,x)=>o("div",{key:n,className:"f",style:{gap:12,padding:"12px 0",borderTop:n>1?`1px solid ${c.brs}`:"none"},children:[t("span",{className:"f ia jc",style:{width:28,height:28,borderRadius:99,background:c.ac+"22",color:c.ac,fontSize:13,fontWeight:700,flexShrink:0},children:n}),
    o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:15,fontWeight:600,color:c.tx},children:h}),t("div",{style:{fontSize:13,color:c.td,lineHeight:1.5,marginTop:2},children:s}),x]})]});
  const link={display:"inline-flex",alignItems:"center",minHeight:44,color:c.ac,fontSize:15,fontWeight:600,background:"transparent",border:"none",padding:0,textDecoration:"none"};
  const seg=(lab,L,v,f)=>t("div",{role:"radiogroup","aria-label":lab,className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12,marginBottom:14},children:L.map(([k,l])=>t("button",{key:k,role:"radio","aria-checked":v===k,onClick:()=>f(k),className:"f1 act95 trt",
    style:{minHeight:40,borderRadius:9,border:"none",fontSize:15,fontWeight:v===k?600:400,background:v===k?c.sfg:"transparent",color:v===k?c.tx:c.td},children:l}))});
  const setup=wgBox("Set it up once",[
    step(1,"Install Scriptable","It is free in the App Store. It shows the widget, because Apple lets no web app have its own.",t("a",{href:"https://apps.apple.com/app/id1405459188",target:"_blank",rel:"noopener",style:link,children:"Open the App Store"})),
    step(2,"Copy the script, then paste it","In Scriptable tap +, paste, and tap Done.",t("button",{onClick:copy,className:"act95",style:link,children:ok?"Copied":"Copy script"})),
    step(3,`Name it "${WG_NAME}"`,"Hold the new script, tap Rename, and type the name exactly like this."),
    step(4,"Come back and tap Update widget","Allow your phone to open Scriptable. You see the widget there with your numbers."),
    step(5,"Add it to your Home Screen","Hold an empty spot on the Home Screen, tap Edit, Add Widget, Scriptable, and choose medium or large. Then hold the widget, tap Edit Widget, and choose the script.")]);
  return o("div",{"data-wgpage":"1",style:{padding:"8px 0 32px"},className:"st",children:[t(SH,{title:"iPhone widget",onBack:onClose}),o("div",{style:{padding:`0 ${GUT}px`},children:[
    seg("Size",[["small","Small"],["medium","Medium"],["large","Large"]],fam,sFam),
    t(WgView,{D,fam,mode:W.med==="turn"?part:W.med,now}),
    fam==="medium"&&W.med==="turn"&&t("div",{style:{marginTop:14},children:seg("Part",[["today","Today"],["tools","My tools"]],part,sPart)}),
    t("a",{href:wgLink(data),"data-wg-go":"1",onClick:()=>set({sent:Date.now()}),className:"w100 f ia jc act98 trt",style:{minHeight:52,borderRadius:16,background:c.ac,color:c.onAc||fgOn(c.ac),fontSize:17,fontWeight:600,textDecoration:"none",marginTop:16},children:"Update widget"}),
    t("p",{role:"status",style:{fontSize:13,color:c.tm,lineHeight:1.5,textAlign:"center",margin:"8px 0 0"},children:W.sent?`Last sent ${new Date(W.sent).toLocaleString("en-GB",{day:"numeric",month:"short",hour:"numeric",minute:"2-digit",hour12:true})}. Amounts change only when you tap this.`:"Set it up once below, then tap this whenever you want new amounts."}),
    !W.sent&&setup,
    wgBox("Medium size shows",wgPick("Medium size shows",[["turn","Both, taking turns","It changes about every hour"],["today","Today only"],["tools","My tools only"]],W.med,k=>set({med:k})),"Large always shows both."),
    wgBox("Big number",wgPick("Big number",Object.entries(WG_HERO),W.hero,k=>set({hero:k}))),
    wgBox("My tools",[wgSwitch("Choose by itself",auto,()=>set({tools:auto?keys:null}),false,"Overdue first, then what you open most"),...keys.map((k,i)=>row(k,i,true))],auto?"Turn this off to pick and order the six yourself.":`${keys.length} of 6 chosen.`),
    !auto&&off.length>0&&wgBox("More tools",off.map((k,i)=>row(k,i,false)),keys.length>5?"Remove one above to add another.":null),
    wgBox("Coming up lists",Object.entries(WG_KINDS).map(([k,l],i)=>wgSwitch(l,!W.off.includes(k),()=>set({off:W.off.includes(k)?W.off.filter(x=>x!==k):[...W.off,k]}),i>0))),
    !onHome&&t("button",{onClick:()=>persist({homeShortcuts:[...(data.homeShortcuts&&data.homeShortcuts.length?data.homeShortcuts:homeScKeys(data)),"widget"]}),className:"w100 act98 trt",style:{minHeight:48,borderRadius:16,border:"none",background:c.sf2,color:c.tx,fontSize:15,fontWeight:600,marginTop:22},children:"Put this on Home"}),
    !!W.sent&&setup,
    t("p",{style:{fontSize:13,color:c.tm,lineHeight:1.5,margin:"14px 4px 0"},children:"Your numbers go from this app to Scriptable on this phone, not online. Anyone who sees your Home Screen can read the widget."})]})]});
}
