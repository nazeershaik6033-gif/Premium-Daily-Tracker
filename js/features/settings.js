function Settings({data,persist,onClose,onBackup,onCategories,onView,theme,onSetTheme}){useEffect(()=>{_ensureFonts(FONT_OPT.map(f=>f.id))},[]);const{budget,budgetPeriod,currency,monthStartDay,financeProfile}=data;const fp=financeProfile||{};const[b,sB]=useState(budget==null?"":String(budget));const[bp,sBp]=useState(budgetPeriod||"monthly");const[cu,sCu]=useState(currency||"₹");const[ms,sMs]=useState(monthStartDay||1);const[ak,sAk]=useState(gAK()||"");const[show,sShow]=useState(false);const[prov,sPr]=useState(gProv());const[mdl2,sMdl2]=useState(gMdl()||"");const[aiMode,sAiMode]=useState(gAIMode());const[fz,sFz]=useState(fzPct(data.fontSize));const[at,sAt]=useState(data.alertThreshold!=null?String(data.alertThreshold):"");const[secSt,sSecSt]=useState(()=>Object.fromEntries(SEC_META.map(s=>[s.id,gSec(s.id,SEC_DEFAULTS[s.id]||false)])));
const[showResetCur,sShowResetCur]=useState(false);
const[stgQ,sStgQ]=useState("");
const[mEn,sMEn]=useState(data.morningEnabled||false);const[mTime,sMTime]=useState(data.morningTime||"08:00");const[eEn,sEEn]=useState(data.eveningEnabled??(data.reminderEnabled||false));const[eTime,sETime]=useState(data.eveningTime||data.reminderTime||"21:00");const[notifPerm,sNotifPerm]=useState(typeof Notification!=='undefined'?Notification.permission:'unsupported');
const fpx=data.fontPrefs||{};
const[numFont,sNumFont]=useState(fpx.numFont||'mono');
const[numSize,sNumSize]=useState(fpx.numSize||14);
const[txtFont,sTxtFont]=useState(fpx.txtFont||'system');const[inc,sInc]=useState(String(fp.monthlyIncome||""));const[fxE,sFxE]=useState(String(fp.fixedExpenses||""));const[spg,sSpg]=useState(String(fp.savingsGoalPct||"20"));const[efm,sEfm]=useState(String(fp.emergencyFundMonths||"6"));const[dbt,sDbt]=useState(String(fp.totalDebt||""));const save=()=>{persist({budget:parseFloat(b)||null,budgetPeriod:bp,currency:cu,monthStartDay:parseInt(ms)||1,fontSize:fz,alertThreshold:parseFloat(at)||null,fontPrefs:{numFont,numSize,txtFont},morningEnabled:mEn,morningTime:mTime,eveningEnabled:eEn,eveningTime:eTime,reminderEnabled:eEn,reminderTime:eTime,financeProfile:{monthlyIncome:parseFloat(inc)||null,fixedExpenses:parseFloat(fxE)||null,savingsGoalPct:parseFloat(spg)||20,emergencyFundMonths:parseFloat(efm)||6,totalDebt:parseFloat(dbt)||null}});sAK(ak.trim()||null);sProv(prov);sMdl(mdl2.trim()||null);if((mEn||eEn)&&notifPerm==='granted'){try{navigator.serviceWorker?.ready.then(reg=>reg.periodicSync?.register('expense-reminder',{minInterval:86400000}).catch(()=>{}))}catch{}}onClose()};
if(showResetCur)return t(ResetCurrencies,{data,persist,onClose:()=>sShowResetCur(false)});
const stgWords=stgQ.trim().toLowerCase().split(/\s+/).filter(Boolean);
const stgHit=(...kws)=>{if(!stgWords.length)return true;const hay=kws.join(" ").toLowerCase();return stgWords.every(w=>hay.includes(w))};
const showHowTo=stgHit("how to use","guide","tips","feature tour","help");
const showAI=stgHit("ai assistant","provider","api key","model","claude","anthropic","openai","deepseek","gemini","openrouter");
const showBudget=stgHit("budget","monthly","weekly","yearly","limit","amount");
const showCurrency=stgHit("currency","inr","usd","rupee","dollar","reset currencies");
const showAlert=stgHit("big expense alert","threshold","upcoming expense");
const showThresholdRules=stgHit("threshold rules","spending alert","card alert","account alert","category alert","spending limit rule","alert rule");
const showMonthEnd=stgHit("month-end report","month end","variance","stats threshold");
const showTextSize=stgHit("text size","slider","small","medium","large","font size","zoom");
const showSections=stgHit("sections","minimise","maximise","minimize","maximize","collapse","expand","home","stats","lending diary","las tracker","reimbursement");
const showTheme=stgHit("theme","luxe","navy","light","ipo","dark","mode","color","colour","slate","snow","parchment","studio","white","black","apple");
const showFonts=stgHit("number font","number size","text font","amounts","labels","sf mono");
const showMonthStart=stgHit("month starts on day","pay cycle","calendar month");
const showNotif=stgHit("notifications","reminder","morning quote","evening log","push","alerts");
const showBackup=stgHit("backup","restore","google drive","schedule","auto download","json");
const showAppUpdates=stgHit("app updates","force reload","cache","refresh","service worker");
const showFinance=stgHit("finance profile","income","fixed expenses","savings goal","emergency fund","debt");
const stgNoneVisible=stgWords.length>0&&![showHowTo,showAI,showBudget,showCurrency,showAlert,showTextSize,showSections,showTheme,showFonts,showMonthStart,showNotif,showBackup,showAppUpdates,showFinance].some(Boolean);
return o("div",{style:{padding:`8px ${GUT}px 110px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Settings"}),onBack:onClose}),
  t(FloatingSave,{onClick:save}),
  o("div",{style:{marginBottom:14},children:[o("div",{className:"f ia",style:{gap:8,background:c.sfg,border:`1px solid ${stgQ?c.ac+"66":c.brs}`,borderRadius:12,padding:"10px 14px"},children:[t(Srch,{size:14,color:stgQ?c.ac:c.tm}),t("input",{value:stgQ,onChange:e=>sStgQ(e.target.value),placeholder:"Search settings…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13.5,fontFamily:'var(--tf)',minWidth:0}}),stgQ&&t("button",{onClick:()=>sStgQ(""),style:{background:"transparent",border:"none",color:c.tm,display:"flex",flexShrink:0},children:t(X,{size:13})})]})]}),
  stgNoneVisible&&t("div",{style:{padding:"20px 0",textAlign:"center",color:c.tm,fontSize:13},children:`No settings match "${stgQ.trim()}"`}),
  t(SpecialIncomeRow,{key:"spi",data,persist,variant:"settings"}),
  o("button",{key:"rowset",onClick:()=>onView&&onView("rowSettings"),className:"w100 f ia jb trc act95",style:{gap:12,padding:"14px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,marginBottom:12,color:"inherit",textAlign:"left"},children:[o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{fontSize:20},children:"🧾"}),o("div",{children:[t("div",{style:{fontSize:14,fontWeight:600,color:c.tx},children:"Entry rows"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:"Choose what each entry shows, and in which order"})]})]}),t("span",{style:{color:c.tm,fontSize:18},children:"›"})]}),
  showHowTo&&o("button",{onClick:()=>onView&&onView("howToUse"),className:"w100 f ia trc act95",style:{gap:12,padding:"14px 18px",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:18,marginBottom:12},children:[t("div",{style:{width:36,height:36,borderRadius:10,background:c.ac+"20",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:t(Help,{size:20,color:c.ac})}),o("div",{className:"f1 tl",children:[t("div",{style:{fontSize:14,color:c.tx,fontWeight:500},children:"How to use"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:1},children:"Guide, tips, and feature tour"})]}),t(CR,{size:14,color:c.tm})]}),
  showAI&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"AI ASSISTANT"}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"HOW TO USE AI"}),
    o("div",{className:"f",style:{gap:4,padding:4,background:c.sf2,borderRadius:12,border:`1px solid ${c.brs}`,marginBottom:14},children:[{id:"api",l:"🔑 API key"},{id:"claudeapp",l:"💬 Claude app (free)"}].map(m=>{const on=aiMode===m.id;return t("button",{key:m.id,onClick:()=>{sAiMode(m.id);sAIMode(m.id)},className:"act95 tr f1",style:{padding:"9px 0",background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,borderRadius:9,fontSize:12.5,fontWeight:on?700:400,border:"none"},children:m.l})})}),
    aiMode==="claudeapp"&&t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.5,marginBottom:14},children:"No key needed — Ask AI, AI Insights, and the Coach report open claude.ai with your finance summary pre-filled. Bill/receipt scanning still needs an API key below since it reads photos."}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"PROVIDER"}),
    t("div",{className:"g g2",style:{gap:6,marginBottom:14},children:Object.entries(AI_PROVIDERS).map(([id,pc])=>t("button",{key:id,onClick:()=>sPr(id),className:"act95 tr",style:{padding:"9px 6px",background:prov===id?c.sf3:c.sf2,border:`1px solid ${prov===id?c.ac:c.brs}`,borderRadius:9,fontSize:11,fontWeight:prov===id?600:400,color:prov===id?c.ac:c.td},children:pc.name}))}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"API KEY"}),
    o("div",{className:"f ia",style:{gap:8,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,padding:"10px 12px",marginBottom:10},children:[
      t(KeyI,{size:14,color:c.tm}),
      t("input",{type:show?"text":"password",value:ak,onChange:e=>sAk(e.target.value),placeholder:(AI_PROVIDERS[prov]||AI_PROVIDERS.anthropic).ph,style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:13,fontFamily:'var(--nf)'}}),
      t("button",{onClick:()=>sShow(!show),style:{background:"transparent",border:"none",color:c.tm},children:show?t(EyeOff,{size:14}):t(Eye,{size:14})})
    ]}),
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:6},children:"MODEL (BLANK = DEFAULT)"}),
    t("input",{value:mdl2,onChange:e=>sMdl2(e.target.value),placeholder:(AI_PROVIDERS[prov]||AI_PROVIDERS.anthropic).def,style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:13,fontFamily:'var(--nf)',boxSizing:"border-box",outline:"none",marginBottom:8}}),
    t("div",{style:{fontSize:11,color:c.tm,lineHeight:1.5},children:"Key stored locally only · Photo/bill scan works on Anthropic, OpenAI & OpenRouter (auto-routes images to a vision model); DeepSeek is text-only"})
  ]}),
  showBudget&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:14},children:"BUDGET"}),
    o("div",{className:"f ia",style:{gap:8,background:c.sf2,borderRadius:11,border:`1px solid ${c.brs}`,padding:"10px 12px",marginBottom:10},children:[t("span",{style:{color:c.td,fontFamily:'var(--nf)',fontSize:16},children:cu}),t("input",{type:"text",inputMode:"decimal",value:b,onChange:e=>sB(e.target.value.replace(/[^\d.]/g,"")),placeholder:"0",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:16,fontFamily:'var(--nf)'}})]}),
    t("div",{className:"g g3",style:{gap:6},children:["weekly","monthly","yearly"].map(p=>t("button",{key:p,onClick:()=>sBp(p),className:"act95 tr",style:{padding:"8px 0",background:bp===p?c.sf3:c.sf2,border:`1px solid ${bp===p?c.ac:c.brs}`,borderRadius:9,fontSize:12,color:bp===p?c.tx:c.td,textTransform:"capitalize"},children:p}))}),
  ]}),
  showCurrency&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"CURRENCY"}),t("div",{className:"g g5",style:{gap:6},children:CUR.map(x=>t("button",{key:x,onClick:()=>sCu(x),style:{padding:"10px 0",background:cu===x?c.sf3:c.sf2,border:`1px solid ${cu===x?c.ac:c.brs}`,borderRadius:10,color:c.tx,fontFamily:'var(--nf)',fontSize:14,fontWeight:500},children:x}))}),
    t("div",{style:{fontSize:11,color:c.tm,marginTop:8,textAlign:"center"},children:"Default for all new entries and smart paste"}),
    t("button",{onClick:()=>sShowResetCur(true),className:"act90 trt w100",style:{marginTop:12,padding:"11px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontFamily:'var(--nf)',fontSize:12,letterSpacing:.5,display:"flex",alignItems:"center",justifyContent:"space-between"},children:[t("span",{children:"RESET ALL CURRENCIES TO ₹"}),t("span",{style:{color:c.ac,fontSize:14},children:"→"})]}),
  ]}),
  showAlert&&t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8,marginTop:20},children:"BIG EXPENSE ALERT"}),
  showAlert&&o("div",{style:{background:c.sfg,borderRadius:14,padding:16,border:`1px solid ${c.brs}`,marginBottom:4},children:[
    t("div",{style:{fontSize:13,color:c.td,marginBottom:10},children:"Alert when upcoming expense exceeds:"}),
    t("input",{value:at,onChange:e=>sAt(e.target.value),type:"number",placeholder:"e.g. 10000 (leave blank to disable)",style:{width:"100%",padding:"10px 12px",borderRadius:10,border:`1px solid ${c.brs}`,background:c.sf2,color:c.tx,fontSize:14,fontFamily:'var(--nf)',boxSizing:"border-box",outline:"none"}}),
  ]}),
  showThresholdRules&&t(ThresholdRulesBlock,{data,persist}),
  showMonthEnd&&t(MonthEndRuleBlock,{data,persist}),
  showTextSize&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"TEXT SIZE"}),
    o("div",{className:"f ia jb",style:{marginBottom:8},children:[t("span",{style:{fontFamily:'var(--nf)',fontSize:22,fontWeight:600,color:c.tx},children:fz+"%"}),fz!==100&&t("button",{onClick:()=>sFz(100),className:"act95 tr",style:{padding:"5px 12px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,fontSize:11,color:c.td},children:"Reset to 100%"})]}),
    o("div",{className:"f ia",style:{gap:12},children:[t("span",{style:{fontSize:12,color:c.td,lineHeight:1},children:"A"}),t("input",{type:"range",min:FZ_MIN,max:FZ_MAX,step:2,value:fz,"aria-label":"Text size",onChange:e=>sFz(Number(e.target.value)),style:{flex:1,minWidth:0,accentColor:c.ac,height:28,margin:0}}),t("span",{style:{fontSize:20,color:c.td,lineHeight:1},children:"A"})]}),
    o("div",{style:{marginTop:12,padding:"12px 14px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,overflow:"hidden"},children:[t("div",{style:{fontSize:15*fz/100,color:c.tx,lineHeight:1.3},children:"The quick brown fox"}),t("div",{style:{fontSize:12*fz/100,color:c.tm,marginTop:3},children:"Preview of your text size"})]}),
    t("div",{style:{fontSize:11,color:c.tm,marginTop:8,textAlign:"center"},children:"Save to apply · affects entire app"}),
  ]}),
  showSections&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:6},children:"SECTIONS"}),
    t("div",{style:{fontSize:11.5,color:c.tm,marginBottom:6,lineHeight:1.5},children:"Set how each collapsible section opens by default. Applies next time you open that screen; you can still tap a section's arrow anytime."}),
    ...SEC_META.map((s,i)=>o("div",{key:s.id,className:"f ia jb",style:{gap:10,padding:"9px 0",borderTop:`1px solid ${c.brs}`},children:[
      o("div",{className:"minw0",children:[t("div",{style:{fontSize:13,color:c.tx},children:s.label}),t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,marginTop:2,letterSpacing:.3},children:s.grp})]}),
      o("div",{className:"f",style:{gap:3,padding:3,background:c.sf2,borderRadius:9,border:`1px solid ${c.brs}`,flexShrink:0},children:[["Min",false],["Max",true]].map(([lb,val])=>{const on=!!secSt[s.id]===val;return t("button",{key:lb,onClick:()=>{sSec(s.id,val);sSecSt(m=>({...m,[s.id]:val}))},className:"act95 tr",style:{padding:"6px 13px",background:on?c.ac:"transparent",color:on?(c.onAc||"#0a0a0a"):c.td,border:"none",borderRadius:7,fontSize:11,fontWeight:on?700:500},children:lb})})}),
    ]})),
  ]}),
  showTheme&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:14},children:"THEME"}),
    t("div",{className:"g g3",style:{gap:8},children:[
      {id:"dark",label:"Luxe",emoji:"👑",desc:"Gold & jewel"},
      {id:"navy",label:"Navy",emoji:"🌊",desc:"Indigo blue"},
      {id:"slate",label:"Slate",emoji:"🪨",desc:"Cool charcoal"},
      {id:"light",label:"Light",emoji:"☀️",desc:"Clean white"},
      {id:"snow",label:"IPO",emoji:"📈",desc:"Black, blue & orange"},
      {id:"parchment",label:"Parchment",emoji:"📜",desc:"Warm paper"},
      {id:"studio",label:"Studio",emoji:"🤍",desc:"White, flat & blue"},
      {id:"studioDark",label:"Studio Dark",emoji:"🌑",desc:"Black, flat & blue"},
    ].map(th=>o("button",{key:th.id,onClick:()=>theme!==th.id&&onSetTheme&&onSetTheme(th.id),style:{padding:"12px 8px",background:theme===th.id?c.sf3:c.sf2,border:`1px solid ${theme===th.id?c.ac:c.brs}`,borderRadius:11,display:"flex",flexDirection:"column",alignItems:"center",gap:4},children:[
      t("span",{style:{fontSize:20},children:th.emoji}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:11,fontWeight:600,color:theme===th.id?c.ac:c.tx,letterSpacing:.3},children:th.label}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:.3},children:th.desc}),
    ]}))})
  ]}),
  showFonts&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
  t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:4},children:"NUMBER FONT"}),
  t("div",{style:{fontSize:11,color:c.tm,marginBottom:12},children:"Font used for every amount, balance and number"}),
  t("div",{className:"f sx",style:{gap:8,overflowX:"auto",paddingBottom:4},children:FONT_OPT.map(f=>o("button",{key:f.id,onClick:()=>sNumFont(f.id),style:{flexShrink:0,padding:"8px 10px",background:numFont===f.id?c.sf3:c.sf2,border:`1px solid ${numFont===f.id?c.ac:c.brs}`,borderRadius:10,textAlign:"center",minWidth:72,color:numFont===f.id?c.tx:c.td},children:[t("div",{style:{fontFamily:f.f,fontSize:15,fontWeight:500,marginBottom:3,letterSpacing:-0.3},children:"1,234"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:8,letterSpacing:0.5},children:f.l})]}))}),
  t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginTop:16,marginBottom:10},children:"NUMBER SIZE"}),
  t("div",{className:"g",style:{gridTemplateColumns:`repeat(${NUM_SZ.length},1fr)`,gap:4},children:NUM_SZ.map(sz=>t("button",{key:sz,onClick:()=>sNumSize(sz),style:{padding:"8px 0",background:numSize===sz?c.sf3:c.sf2,border:`1px solid ${numSize===sz?c.ac:c.brs}`,borderRadius:8,fontSize:numSize===sz?11:10,fontWeight:numSize===sz?600:400,color:numSize===sz?c.tx:c.td,fontFamily:'var(--nf)'},children:sz}))}),
  t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginTop:16,marginBottom:4},children:"TEXT FONT"}),
  t("div",{style:{fontSize:11,color:c.tm,marginBottom:12},children:"Font used for headings, labels and content (pick one to replace the default look)"}),
  t("div",{className:"f sx",style:{gap:8,overflowX:"auto",paddingBottom:4},children:FONT_OPT.map(f=>o("button",{key:f.id,onClick:()=>sTxtFont(f.id),style:{flexShrink:0,padding:"8px 10px",background:txtFont===f.id?c.sf3:c.sf2,border:`1px solid ${txtFont===f.id?c.ac:c.brs}`,borderRadius:10,textAlign:"center",minWidth:72,color:txtFont===f.id?c.tx:c.td},children:[t("div",{style:{fontFamily:f.f,fontSize:15,fontWeight:500,marginBottom:3},children:"Aa"}),t("div",{style:{fontFamily:'var(--nf)',fontSize:8,letterSpacing:0.5},children:f.l})]}))}),
  t("div",{style:{fontSize:11,color:c.tm,marginTop:8,textAlign:"center"},children:"Save to apply · affects entire app"}),
  ]}),
  showMonthStart&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"MONTH STARTS ON DAY"}),t("input",{type:"number",min:"1",max:"28",value:ms,onChange:e=>sMs(e.target.value),style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,padding:"10px 12px",color:c.tx,fontSize:14,outline:"none",fontFamily:'var(--nf)',textAlign:"center"}}),t("div",{style:{fontSize:11,color:c.tm,marginTop:6,textAlign:"center"},children:"e.g., 1 = calendar month, 25 = pay-cycle month"}),
  ]}),
  showNotif&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:14},children:"NOTIFICATIONS & REMINDER"}),
    notifPerm==='unsupported'?t("div",{style:{fontSize:12,color:c.tm,marginBottom:12,padding:"10px 12px",background:c.sf2,borderRadius:10},children:"Notifications not supported in this browser."}):null,
    notifPerm==='denied'&&t("div",{style:{fontSize:12,color:c.ro,marginBottom:12,padding:"10px 12px",background:c.ro+"15",borderRadius:10,border:`1px solid ${c.ro}30`},children:"Notifications are blocked. Enable in browser/OS settings."}),
    notifPerm!=='granted'&&notifPerm!=='denied'&&notifPerm!=='unsupported'&&t("button",{onClick:async()=>{const r=await Notification.requestPermission();sNotifPerm(r)},className:"act90 trt w100",style:{padding:"11px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:13,fontWeight:600,border:"none",marginBottom:12},children:"Allow Notifications"}),
    notifPerm==='granted'&&t("div",{style:{padding:"8px 12px",background:c.mt+"15",border:`1px solid ${c.mt}30`,borderRadius:10,marginBottom:12,fontSize:11,color:c.mt,fontFamily:'var(--nf)'},children:"✓ Notifications enabled"}),
    o("div",{className:"f ia jb",style:{marginBottom:mEn?10:0},children:[
      o("div",{children:[t("div",{style:{fontSize:13,color:c.tx},children:"🌅 Morning quote"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:mEn?"A daily money-wisdom quote at "+mTime:"Start your day with a money tip"})]}),
      t("button",{onClick:()=>sMEn(e=>!e),style:{width:40,height:24,borderRadius:999,background:mEn?c.ac:c.sf2,position:"relative",border:"none",flexShrink:0,transition:"background 200ms"},children:t("div",{style:{position:"absolute",top:3,left:mEn?18:3,width:18,height:18,borderRadius:999,background:mEn?"#0a0a0a":c.tm,transition:"left 200ms"}})}),
    ]}),
    mEn&&t(TimeField,{value:mTime,onChange:v=>sMTime(v),style:{width:"100%",marginBottom:14}}),
    o("div",{className:"f ia jb",style:{marginBottom:eEn?10:0,marginTop:mEn?2:14,paddingTop:14,borderTop:`1px solid ${c.brs}`},children:[
      o("div",{children:[t("div",{style:{fontSize:13,color:c.tx},children:"🌙 Evening log reminder"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:eEn?"Nudge to log expenses at "+eTime:"Don't forget to log the day's spending"})]}),
      t("button",{onClick:()=>sEEn(e=>!e),style:{width:40,height:24,borderRadius:999,background:eEn?c.ac:c.sf2,position:"relative",border:"none",flexShrink:0,transition:"background 200ms"},children:t("div",{style:{position:"absolute",top:3,left:eEn?18:3,width:18,height:18,borderRadius:999,background:eEn?"#0a0a0a":c.tm,transition:"left 200ms"}})}),
    ]}),
    eEn&&t(TimeField,{value:eTime,onChange:v=>sETime(v),style:{width:"100%",marginBottom:8}}),
    notifPerm==='granted'&&(mEn||eEn)&&o("div",{className:"g g2",style:{gap:6,marginTop:4},children:[mEn&&t("button",{onClick:()=>fireNotif(data,'morning'),className:"act95 tr",style:{padding:"9px",background:c.sf3,color:c.tx,borderRadius:9,fontSize:11,fontFamily:'var(--nf)',border:`1px solid ${c.brs}`},children:"🌅 Test"}),eEn&&t("button",{onClick:()=>fireNotif(data,'evening'),className:"act95 tr",style:{padding:"9px",background:c.sf3,color:c.tx,borderRadius:9,fontSize:11,fontFamily:'var(--nf)',border:`1px solid ${c.brs}`},children:"🌙 Test"})]}),
    t("div",{style:{fontSize:10,color:c.tm,marginTop:10,lineHeight:1.5},children:"On iPhone, scheduled alerts can't fire while the app is closed — these show when you open the app, or as live notifications when it's open. Install as a PWA for the best chance of background delivery on Android."}),
  ]}),
  (()=>{const[bkFreq,sBkFreq]=useState(data.backupFreq||"off");const[bkGD,setBkGD]=useState(data.backupGDrive||false);const gdConnected=!!localStorage.getItem("gd_token");const saveBackupSettings=()=>persist({backupFreq:bkFreq,backupGDrive:bkGD});const doManualBackup = async () => {
    const json = await buildBackupJSON(data, true);
    const fname = `expense-backup-${new Date().toISOString().slice(0, 10)}.json`;
    if (gdConnected) {
      try {
        await gdUpload(json);
        persist({ lastBackupAt: Date.now() });
        alert("✓ Backed up to Google Drive!");
      } catch (e) {
        alert("Drive upload failed: " + (e.message || e) + "\n\nTry reconnecting Google Drive.");
      }
    } else {
      const blob = new Blob([json], { type: "application/json" });
      if (
        navigator.share &&
        navigator.canShare &&
        navigator.canShare({ files: [new File([blob], fname, { type: "application/json" })] })
      ) {
        try {
          await navigator.share({
            title: "Expense Tracker Backup",
            files: [new File([blob], fname, { type: "application/json" })]
          });
          persist({ lastBackupAt: Date.now() });
          return;
        } catch (e) {
          if (e.name === "AbortError") return;
        }
      }
      const url = URL.createObjectURL(blob),
        a = document.createElement("a");
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }, 500);
      persist({ lastBackupAt: Date.now() });
      alert("Backup downloaded (incl. statement PDFs)!");
    }
  };const connectGD = () => {
    const existing = localStorage.getItem("gd_client_id") || "";
    const id = prompt("Enter your Google OAuth2 Client ID (Web application type):", existing);
    if (!id) return;
    localStorage.setItem("gd_client_id", id.trim());
    const cid = id.trim();
    const w = window.open(
      `https://accounts.google.com/o/oauth2/v2/auth?client_id=${cid}&redirect_uri=${encodeURIComponent(location.origin + location.pathname)}&response_type=token&scope=https://www.googleapis.com/auth/drive.file&prompt=consent`,
      "_blank",
      "width=500,height=600"
    );
    const poll = setInterval(() => {
      try {
        if (w && w.closed) {
          clearInterval(poll);
          const h = localStorage.getItem("gd_token");
          if (h) alert("Google Drive connected!");
        } else if (w) {
          const p = new URLSearchParams(w.location.hash.slice(1));
          const tk = p.get("access_token");
          if (tk) {
            localStorage.setItem("gd_token", tk);
            w.close();
            clearInterval(poll);
            persist({ backupGDrive: true });
            alert("Google Drive connected!");
          }
        }
      } catch {}
    }, 500);
  };
  if(!showBackup)return null;
  return o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:14},children:"BACKUP"}),
    t("div",{style:{fontSize:12,color:c.td,marginBottom:10},children:"Auto-download a JSON backup on a schedule."}),
    o("div",{className:"g g3",style:{gap:6,marginBottom:12},children:["off","weekly","monthly"].map(f=>t("button",{key:f,onClick:()=>sBkFreq(f),className:"act95 tr",style:{padding:"8px 0",background:bkFreq===f?c.sf3:c.sf2,border:`1px solid ${bkFreq===f?c.ac:c.brs}`,borderRadius:9,fontSize:11,color:bkFreq===f?c.tx:c.td,textTransform:"capitalize"},children:f}))}),
    o("div",{className:"f ia jb",style:{marginBottom:12},children:[
      o("div",{children:[t("div",{style:{fontSize:13,color:c.tx},children:"Google Drive backup"}),t("div",{style:{fontSize:11,color:c.tm,marginTop:2},children:gdConnected?"Connected — tap Back up now to upload":"Connect to auto-upload to Drive"})]}),
      t("button",{onClick:gdConnected?()=>{localStorage.removeItem("gd_token");persist({backupGDrive:false});setBkGD(false)}:connectGD,className:"act95 tr",style:{padding:"6px 12px",background:gdConnected?c.sf2:c.ac,color:gdConnected?c.td:(c.onAc||"#0a0a0a"),borderRadius:8,fontSize:11,fontFamily:'var(--nf)',fontWeight:600,border:`1px solid ${gdConnected?c.brs:c.ac}`,flexShrink:0},children:gdConnected?"Disconnect":"Connect"}),
    ]}),
    o("div",{className:"g g2",style:{gap:8},children:[
      t("button",{onClick:saveBackupSettings,className:"act95 tr",style:{padding:"10px 0",background:c.sf3,border:`1px solid ${c.brs}`,borderRadius:10,fontSize:12,color:c.tx,fontFamily:'var(--nf)'},children:"Save settings"}),
      t("button",{onClick:doManualBackup,className:"act95 tr",style:{padding:"10px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:12,fontWeight:600,border:"none"},children:"Back up now"}),
    ]}),
    t("button",{onClick:onBackup,className:"w100 act95 trt f ia jc",style:{gap:8,marginTop:10,padding:"12px 0",background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:13,color:c.tx},children:[t(Dl,{size:14,color:c.ac}),"Backup & Restore →"]}),
  ]})})(),
  showAppUpdates&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"APP UPDATES"}),
    t("div",{style:{fontSize:11,color:c.tm,marginBottom:12,lineHeight:1.5},children:"If a feature you expect isn't showing up — especially on an app installed to your home screen — your device is likely showing a cached copy of an older version. Force reload clears it and re-downloads the latest app."}),
    t("button",{onClick:async()=>{try{if('serviceWorker' in navigator){const regs=await navigator.serviceWorker.getRegistrations();await Promise.all(regs.map(r=>r.unregister()))}}catch(e){}try{if('caches' in window){const keys=await caches.keys();await Promise.all(keys.map(k=>caches.delete(k)))}}catch(e){}const u=new URL(location.href);u.searchParams.set('_r',Date.now());location.href=u.toString()},className:"w100 act95 trt f ia jc",style:{gap:8,padding:"12px 0",background:c.ac,border:"none",borderRadius:11,fontSize:13,fontWeight:600,color:(c.onAc||"#0a0a0a")},children:"🔄 Force reload app"}),
  ]}),
  showFinance&&o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:14},children:"FINANCE PROFILE"}),
    t("div",{style:{fontSize:11,color:c.tm,marginBottom:12},children:"Used to compute Financial Health scores on the Tips screen."}),
    o("div",{style:{display:"flex",flexDirection:"column",gap:10},children:[
      t(FI,{label:"Monthly income",value:inc,onChange:sInc,placeholder:"0",mono:true}),
      t(FI,{label:"Fixed monthly expenses (rent/EMI)",value:fxE,onChange:sFxE,placeholder:"0",mono:true}),
      t(FI,{label:"Savings goal %",value:spg,onChange:sSpg,placeholder:"20",mono:true}),
      t(FI,{label:"Emergency fund (months of expenses)",value:efm,onChange:sEfm,placeholder:"6",mono:true}),
      t(FI,{label:"Total debt outstanding",value:dbt,onChange:sDbt,placeholder:"0",mono:true}),
    ]}),
  ]}),
]})}

// === BACKUP / RESTORE ===
function Backup({data,persist,onClose}){const[txt,sTxt]=useState("");const[msg,sMsg]=useState(null);const[conf,sConf]=useState(null);const fileRef=useRef(null);const xlsRef=useRef(null);
const exp=async()=>buildBackupJSON(data,true);
const dl=async()=>{sMsg("Preparing backup (embedding statement PDFs)…");try{const blob=new Blob([await exp()],{type:"application/json"}),url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=`expense-tracker-backup-${new Date().toISOString().slice(0,10)}.json`;a.click();URL.revokeObjectURL(url);sMsg("Downloaded backup file (incl. statement PDFs)")}catch(err){sMsg("Error: "+(err&&err.message||err))}};
const cp=async()=>{try{await navigator.clipboard.writeText(await exp());sMsg("Copied to clipboard (incl. statement PDFs)")}catch{alert("Clipboard blocked")}};
// A big backup (embedded photos/statement PDFs) can be tens of MB. Routing
// that through sTxt()+the review textarea forced the browser to render and
// measure a multi-megabyte text control, which is what was crashing the PWA
// -- so file-picked backups skip the textarea entirely and go straight to
// the confirm sheet. The textarea remains for small hand-pasted JSON only.
const onFile=async e=>{
  const f=e.target.files?.[0];
  if(!f)return;
  sMsg("Reading backup file…");
  try{
    const text=await f.text();
    await new Promise(r=>setTimeout(r,0)); // let "Reading…" paint before the synchronous parse below
    const o2=JSON.parse(text);
    if(!o2.expenses||!Array.isArray(o2.expenses))throw new Error("Invalid format — missing expenses array");
    sMsg(null);
    sConf(o2);
  }catch(err){
    sMsg("Error: "+(err&&err.message||err));
  }finally{
    e.target.value="";
  }
};
const tryRestore=()=>{try{const o2=JSON.parse(txt);if(!o2.expenses||!Array.isArray(o2.expenses))throw new Error("Invalid format — missing expenses array");sConf(o2)}catch(err){sMsg("Error: "+err.message)}};
const doRestore = async () => {
  const o2 = conf;
  sMsg("Restoring…");
  await Promise.all(
    [
      restoreStmtFiles(o2.statementFiles),
      restoreStmtFiles(o2.expensePhotos),
      restoreStmtFiles(o2.ledgerPhotos),
      restoreStmtFiles(o2.lasPhotos),
      restoreStmtFiles(o2.threadFiles),
      restoreStmtFiles(o2.loanDocFiles)
    ].map(p => p.catch(() => {}))
  );
  if (Array.isArray(o2.sidebarOrder)) {
    try {
      localStorage.setItem(SB_ORDER_KEY, JSON.stringify(o2.sidebarOrder));
    } catch (e) {}
  }
  persist({
    _noReview: true,
    expenses: o2.expenses || [],
    recurring: o2.recurring || [],
    accounts: o2.accounts && o2.accounts.length ? o2.accounts : [DA],
    profiles: o2.profiles || [],
    cards: o2.cards || [],
    cardStatements: o2.cardStatements || [],
    bills: o2.bills || [],
    goals: o2.goals || [],
    budgetLoans: o2.budgetLoans || [],
    ledger: o2.ledger || [],
    categoryBudgets: o2.categoryBudgets || {},
    monthlyRestrictionLogs: o2.monthlyRestrictionLogs || [],
    investments: o2.investments || [],
    planThreshold: o2.planThreshold ?? null,
    monthEndRule: o2.monthEndRule || null,
    customExpenseCategories: o2.customExpenseCategories || [],
    customIncomeCategories: o2.customIncomeCategories || [],
    categoryOverrides: o2.categoryOverrides || {},
    categoryOrder: o2.categoryOrder || { expense: [], income: [] },
    budget: o2.budget ?? null,
    budgetPeriod: o2.budgetPeriod || "monthly",
    ...(o2.morningEnabled != null
      ? {
          morningEnabled: o2.morningEnabled,
          morningTime: o2.morningTime || "08:00",
          eveningEnabled: o2.eveningEnabled || false,
          eveningTime: o2.eveningTime || "21:00"
        }
      : {}),
    currency: o2.currency || "$",
    monthStartDay: o2.monthStartDay || 1,
    ...(o2.fontSize ? { fontSize: o2.fontSize } : {}),
    ...(o2.fontPrefs ? { fontPrefs: o2.fontPrefs } : {}),
    merchantRules: o2.merchantRules || {},
    debtPlan: o2.debtPlan || null,
    las: o2.las || null,
    varExpensePlans: o2.varExpensePlans || {},
    varIncomePlans: o2.varIncomePlans || {},
    varSavingsPlans: o2.varSavingsPlans || {},
    advStats: o2.advStats || {},
    calculators: o2.calculators || {},
    groceryCategories: o2.groceryCategories || GROC_CATS_DEFAULT,
    grocerySubDefaults: o2.grocerySubDefaults || {},
    groceryStores: o2.groceryStores || [],
    groceryDefaultStore: o2.groceryDefaultStore || "",
    priceWatch: o2.priceWatch || PW_DEFAULT,
    threads: o2.threads || [],
    threadGroups: o2.threadGroups || [],
    wealthStmt: o2.wealthStmt || {},
    groceryPlan: o2.groceryPlan || { staples: [], lists: {} },
    loanTracker: o2.loanTracker || [],
    goalInvest: o2.goalInvest || [],
    bankStmts: o2.bankStmts || [],
    zjournal: o2.zjournal || null,
    thresholdRules: o2.thresholdRules || [],
    netWorthSnapshots: o2.netWorthSnapshots || [],
    savingsPots: o2.savingsPots || [],
    savingsTarget: o2.savingsTarget ?? null,
    myQuotes: o2.myQuotes || [],
    favLessons: o2.favLessons || [],
    ...Object.fromEntries(BK_LATE_KEYS.filter(k => k in o2).map(k => [k, o2[k]]))
  });
  restorePrefs(o2.prefs);
  try {
    if (o2.aiProvider) sProv(o2.aiProvider);
    if ("aiModel" in o2) sMdl(o2.aiModel || null);
    sAK(null);
  } catch (e) {}
  sConf(null);
  sMsg(
    "✓ Restored. Re-enter your AI API key in Settings (keys are never stored in backups)" +
      (o2.statementFiles ? " (statement PDFs included)" : "")
  );
  sTxt("");
};
const prebuild=async()=>{try{const s=await window.storage.get(KB);if(!s){alert("No prebuild snapshot found");return}sTxt(s.value);sMsg("Loaded prebuild backup — review then tap Restore")}catch{alert("Error loading snapshot")}};
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Backup & Restore"}),onBack:onClose}),
  msg&&o("div",{style:{padding:"10px 14px",background:msg.startsWith("Error")?c.ro+"20":c.mt+"15",border:`1px solid ${msg.startsWith("Error")?c.ro+"40":c.mt+"40"}`,borderRadius:11,fontSize:13,color:msg.startsWith("Error")?c.ro:c.mt,marginBottom:16,fontFamily:'var(--nf)',letterSpacing:.3},children:msg}),
  o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:12},children:"EXPORT"}),
    o("div",{style:{fontSize:12,color:c.td,marginBottom:12},children:[`Backs up all your data including ${data.expenses.length} expenses, ${(data.cards||[]).length} cards, ${(data.cardStatements||[]).length} card statements, ${(data.bills||[]).length} bills, ${(data.goals||[]).length} goals. Attached statement PDFs are embedded into the backup file.`]}),
    o("div",{className:"g g2",style:{gap:8},children:[
      o("button",{onClick:dl,className:"act98 tr f ia jc",style:{gap:6,padding:"12px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:11,fontWeight:600,fontSize:13,border:"none"},children:[t(Dl,{size:14})," Download .json"]}),
      o("button",{onClick:cp,className:"act98 tr f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,color:c.tx,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:13},children:[t(Copy,{size:14})," Copy JSON"]}),
    ]}),
  ]}),
  o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:10},children:"IMPORT FROM EXCEL / CSV"}),
    t("div",{style:{fontSize:12,color:c.td,marginBottom:12},children:"Import expenses from .xlsx, .xls, or .csv. Date, Amount, and Description columns are detected automatically."}),
    t("button",{onClick:()=>xlsRef.current?.click(),className:"w100 act98 trt f ia jc",style:{gap:8,padding:"12px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:13},children:"📊 Choose spreadsheet file"}),
    t("input", {
      ref: xlsRef,
      type: "file",
      accept: ".xlsx,.xls,.csv",
      style: { display: "none" },
      onChange: async e => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const buf = await file.arrayBuffer();
          const XLSXLib = window.XLSX || XLSX;
          const wb = XLSXLib.read(buf);
          const ws = wb.Sheets[wb.SheetNames[0]];
          const rows = XLSXLib.utils.sheet_to_json(ws, { header: 1, raw: false });
          if (rows.length < 2) {
            alert("No data found.");
            return;
          }
          const headers = rows[0].map(h =>
            String(h || "")
              .toLowerCase()
              .trim()
          );
          const fi = names => names.map(n => headers.findIndex(h => h.includes(n))).find(i => i >= 0) ?? -1;
          const aI = fi(["amount", "amt", "debit", "credit"]);
          const dI = fi(["date", "time", "transaction date"]);
          const mI = fi(["merchant", "description", "desc", "narration", "particulars", "details", "name"]);
          const ctI = fi(["category", "cat"]);
          if (aI < 0) {
            alert("Could not find Amount column. Found headers: " + headers.join(", "));
            return;
          }
          const imported = [];
          for (let i = 1; i < rows.length; i++) {
            const row = rows[i];
            if (!row || row.every(x => !x)) continue;
            const rawAmt = String(row[aI] || "").replace(/[^0-9.]/g, "");
            const amt = parseFloat(rawAmt);
            if (!amt || isNaN(amt) || amt <= 0) continue;
            const rawDate = dI >= 0 ? String(row[dI] || "") : "";
            let ts = Date.now();
            if (rawDate) {
              const pd = new Date(rawDate);
              if (!isNaN(pd.getTime())) ts = pd.getTime();
            }
            const merchant = mI >= 0 ? String(row[mI] || "").trim() : "";
            const catLabel =
              ctI >= 0
                ? String(row[ctI] || "")
                    .trim()
                    .toLowerCase()
                : "";
            const cat =
              CE.find(x => x.label.toLowerCase() === catLabel || x.id === catLabel) ||
              CE.find(x => x.id === "other");
            imported.push({
              id: "imp_" + Math.random().toString(36).slice(2),
              type: "expense",
              amount: amt,
              currency: data.currency,
              accountId: data.accounts[0].id,
              category: cat.id,
              merchant: merchant || null,
              note: "Imported",
              date: ts,
              source: "import"
            });
          }
          if (imported.length === 0) {
            alert("No valid expense rows found.");
            return;
          }
          if (!window.confirm("Import " + imported.length + " expenses from " + file.name + "?")) return;
          persist({ expenses: [...imported, ...data.expenses].sort((a, b) => b.date - a.date) });
          sMsg(imported.length + " expenses imported!");
          e.target.value = "";
        } catch (err) {
          alert("Import failed: " + err.message);
        }
      }
    })
  ]}),
  o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,padding:18,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.tm,letterSpacing:1.5,marginBottom:8},children:"RESTORE"}),
    t("div",{style:{fontSize:12,color:c.td,marginBottom:12},children:"Replaces ALL current data. Tip: download a backup first."}),
    t("input",{type:"file",accept:"application/json,.json",ref:fileRef,onChange:onFile,style:{display:"none"}}),
    t("button",{onClick:()=>fileRef.current?.click(),className:"w100 act98 tr f ia jc",style:{gap:6,padding:"12px 0",background:c.sf2,color:c.tx,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:13,marginBottom:8},children:[t(Ul,{size:14})," Pick .json file"]}),
    t("textarea",{value:txt,onChange:e=>sTxt(e.target.value),placeholder:"…or paste JSON here",rows:4,style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:11,padding:12,color:c.tx,fontSize:12,outline:"none",resize:"vertical",fontFamily:'var(--nf)'}}),
    t("button",{disabled:!txt.trim(),onClick:tryRestore,className:"w100 act98 tr",style:{marginTop:8,padding:"12px 0",background:txt.trim()?c.ro:c.sf2,color:txt.trim()?"#fff":c.tm,borderRadius:11,fontWeight:600,fontSize:13,border:"none"},children:txt.trim()?"Review & Restore":"Paste or load file first"}),
  ]}),
  o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.gd}30`,padding:18,marginBottom:16},children:[
    o("div",{className:"f ia",style:{gap:8,marginBottom:8},children:[t(Award,{size:14,color:c.gd}),t("span",{style:{fontFamily:'var(--nf)',fontSize:10,color:c.gd,letterSpacing:1.5},children:"PRE-UPDATE SAFETY SNAPSHOT"})]}),
    t("div",{style:{fontSize:12,color:c.td,marginBottom:12},children:"This new build auto-saved a snapshot of your previous data. If anything looks off, load it here and restore."}),
    t("button",{onClick:prebuild,className:"w100 act98 tr",style:{padding:"10px 0",background:c.gd+"20",color:c.gd,border:`1px solid ${c.gd}40`,borderRadius:11,fontSize:13,fontWeight:500},children:"Load prebuild snapshot"}),
  ]}),
  conf&&t(CSht,{onClose:()=>sConf(null),title:`Replace all data?`,subtitle:`Restore will load ${conf.expenses?.length||0} expenses, ${conf.cards?.length||0} cards, ${conf.cardStatements?.length||0} statements, ${conf.bills?.length||0} bills, ${conf.goals?.length||0} goals. Current data is permanently replaced.`,onConfirm:doRestore,confirmLabel:"Yes, restore"}),
]})}

