// === CLAUDE APP HANDOFF (use claude.ai instead of an API key) ===
function buildFinanceContext(data){
  const now=new Date();const st=buildMonthStats(data,now.getFullYear(),now.getMonth());
  const liquid=(data.accounts||[]).filter(a=>RECONCILABLE_TYPES.has(a.type));
  const past=(data.expenses||[]).filter(e=>e.date<=Date.now());
  const balTot=liquid.reduce((s,a)=>s+ab(a,past,data.openingBalances),0);
  const cats=Object.entries(st.byCat).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>`${k} ${Math.round(v)}`).join(", ");
  const cards=(data.cards||[]).filter(x=>x.type==="credit").map(cr=>{try{const cy=cc(cr,data.expenses||[]);return `${sanitizeForPrompt(cr.name)}: outstanding ${Math.round(cy.outstanding)}, due in ${cy.daysUntilDue}d`}catch(e){return null}}).filter(Boolean).join("; ");
  return(`MY FINANCE SNAPSHOT (currency ${sanitizeForPrompt(data.currency)})\nBank/cash balance: ${Math.round(balTot)}\nThis month: spent ${Math.round(st.total)} across ${st.count} expenses, income ${Math.round(st.income)}, budget ${st.budget!=null?st.budget:"not set"}\nTop categories: ${cats||"none"}\nNeeds vs wants: ${Math.round(st.needs)} vs ${Math.round(st.wants)}\nSubscriptions: ${st.subs.map(x=>`${sanitizeForPrompt(x.name)} ${Math.round(x.amt)}/${x.freq}`).join(", ")||"none"}\nCard dues: ${cards||"none"}\nGoals: ${(data.goals||[]).map(g=>sanitizeForPrompt(g.name)).join(", ")||"none"}`).slice(0,3000);
}
function openInClaude(prompt){const enc=encodeURIComponent(prompt);if(enc.length<6000){window.open("https://claude.ai/new?q="+enc,"_blank")}else{cpTxt(prompt);try{alert("Prompt copied to clipboard — paste it into Claude.")}catch(e){}window.open("https://claude.ai/new","_blank")}}
const gAIMode=()=>{try{return localStorage.getItem("etp-ai-mode")||"api"}catch{return"api"}};
const sAIMode=m=>{try{localStorage.setItem("etp-ai-mode",m)}catch{}};
function eveningBody(d){
  const today=d.expenses.filter(e=>{const ed=new Date(e.date),n=new Date();return ed.toDateString()===n.toDateString()&&e.type==='expense'});
  const total=today.reduce((s,e)=>s+netAmt(e),0);
  let body=today.length>0?`You logged ${today.length} expense${today.length>1?'s':''} today (${d.currency||''}${total.toLocaleString('en-IN')}). Anything missing?`:"Don't forget to log today's expenses!";
  const inv=d.investments||[];
  const fdSoonN=inv.filter(iv=>{const dl=fdDaysLeft(iv);return dl!=null&&dl>=0&&dl<=30}).length;
  const dom=new Date().getDate(),sipDueN=inv.filter(iv=>iv.sip&&iv.sip.enabled&&iv.sip.day&&iv.sip.day>=dom&&iv.sip.day<=dom+7).length;
  if(fdSoonN>0)body+=` 🏦 ${fdSoonN} FD${fdSoonN>1?'s':''} maturing within 30 days.`;
  if(sipDueN>0)body+=` 🔁 ${sipDueN} SIP${sipDueN>1?'s':''} due this week.`;
  return body;
}
function fireNotif(d,kind){
  if(typeof Notification==='undefined'||Notification.permission!=='granted')return;
  const title=kind==='morning'?'🌅 Daily Money Wisdom':kind==='pricewatch'?'🎯 Price Watch check-in':'💰 Expense Reminder';
  const body=kind==='morning'?quoteOfDay():kind==='pricewatch'?pwNotifBody(d):eveningBody(d);
  const tag=kind==='morning'?'daily-quote':kind==='pricewatch'?'price-watch':'daily-reminder';
  if(navigator.serviceWorker?.controller){navigator.serviceWorker.controller.postMessage({type:'SHOW_REMINDER',title,body,tag})}
  else{try{new Notification(title,{body,tag,icon:'./manifest.json'})}catch{}}
}
const RULE_TAGS=[{id:"Saving",color:"#A8E6CF",bg:"#A8E6CF22"},{id:"Investing",color:"#7FDBFF",bg:"#7FDBFF22"},{id:"Spending",color:"#FFB7B2",bg:"#FFB7B222"},{id:"General",color:"#D4B996",bg:"#D4B99622"}];
function Rules({data,persist,onClose}){
const rules=data.rules||[];
const[filter,sFilter]=useState("All");
const[adding,sAdding]=useState(false);
const[ruleText,sRuleText]=useState("");
const[ruleTag,sRuleTag]=useState("General");
const filtered=filter==="All"?rules:rules.filter(r=>r.tag===filter);
const addRule=()=>{if(!ruleText.trim())return;const nr={id:uid(),tag:ruleTag,text:ruleText.trim(),createdAt:Date.now()};persist({rules:[nr,...rules]});sRuleText("");sAdding(false)};
const delRule=(id)=>persist({rules:rules.filter(r=>r.id!==id)});
const tagMeta=(id)=>RULE_TAGS.find(x=>x.id===id)||RULE_TAGS[3];
return o("div",{style:{padding:`8px ${GUT}px 32px`},className:"st",children:[
  t(SH,{title:t("em",{children:"Rules & Learnings"}),onBack:onClose,right:t("button",{onClick:()=>sAdding(!adding),className:"act90 trt",style:{width:38,height:38,borderRadius:12,background:adding?c.sf3:c.ac,color:adding?c.tx:(c.onAc||"#0a0a0a"),display:"flex",alignItems:"center",justifyContent:"center",border:"none"},children:t(Plus,{size:20,strokeWidth:2.5})})}),
  adding&&o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.ac}40`,padding:16,marginBottom:16},children:[
    t("div",{style:{fontFamily:'var(--nf)',fontSize:9,color:c.tm,letterSpacing:1,marginBottom:8},children:"TAG"}),
    t("div",{className:"f fw",style:{gap:6,marginBottom:12},children:RULE_TAGS.map(tg=>t("button",{key:tg.id,onClick:()=>sRuleTag(tg.id),className:"act95 tr",style:{padding:"5px 12px",borderRadius:999,fontSize:12,background:ruleTag===tg.id?tg.bg:c.sf2,border:`1px solid ${ruleTag===tg.id?tg.color:c.brs}`,color:ruleTag===tg.id?tg.color:c.td},children:tg.id}))}),
    t("textarea",{value:ruleText,onChange:e=>sRuleText(e.target.value),placeholder:"Write a rule or learning… (e.g. Never invest money needed in <3 years)",rows:4,autoFocus:true,style:{width:"100%",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",color:c.tx,fontSize:14,outline:"none",resize:"vertical",fontFamily:'var(--tf)',boxSizing:"border-box"}}),
    o("div",{className:"f",style:{gap:8,marginTop:10},children:[
      t("button",{onClick:addRule,disabled:!ruleText.trim(),className:"act98 tr f1",style:{padding:"11px",background:ruleText.trim()?c.ac:c.sf2,color:ruleText.trim()?(c.onAc||"#0a0a0a"):c.tm,borderRadius:10,fontWeight:600,fontSize:13,border:"none"},children:"Save Rule"}),
      t("button",{onClick:()=>{sAdding(false);sRuleText("")},className:"act95 trt",style:{padding:"11px 16px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:10,color:c.td,fontSize:13},children:"Cancel"}),
    ]}),
  ]}),
  o("div",{className:"f sx",style:{gap:6,marginBottom:16,overflowX:"auto"},children:[
    t("button",{onClick:()=>sFilter("All"),className:"act95 tr",style:{flexShrink:0,padding:"6px 14px",borderRadius:999,fontSize:12,fontFamily:'var(--nf)',background:filter==="All"?c.sf3:c.sf,border:`1px solid ${filter==="All"?c.ac:c.brs}`,color:filter==="All"?c.tx:c.td},children:"All"}),
    RULE_TAGS.map(tg=>t("button",{key:tg.id,onClick:()=>sFilter(tg.id),className:"act95 tr",style:{flexShrink:0,padding:"6px 14px",borderRadius:999,fontSize:12,fontFamily:'var(--nf)',background:filter===tg.id?tg.bg:c.sf,border:`1px solid ${filter===tg.id?tg.color:c.brs}`,color:filter===tg.id?tg.color:c.td},children:tg.id})),
  ]}),
  filtered.length===0
    ?t("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:24,textAlign:"center",marginTop:8},children:[
        t("div",{style:{fontSize:28,marginBottom:8},children:"📋"}),
        t("div",{style:{fontSize:14,color:c.tx,marginBottom:4},children:rules.length===0?"No rules yet":"No rules in this category"}),
        t("div",{style:{fontSize:12,color:c.tm},children:rules.length===0?"Tap + to add your first financial rule or learning":"Try a different filter above"}),
      ]})
    :t("div",{style:{display:"flex",flexDirection:"column",gap:10},children:filtered.map(r=>{const tm=tagMeta(r.tag);return o("div",{key:r.id,style:{background:c.sfg,borderRadius:14,border:`1px solid ${c.brs}`,padding:14},children:[
        o("div",{className:"f ia jb",style:{marginBottom:8},children:[
          t("span",{style:{fontSize:11,fontFamily:'var(--nf)',padding:"3px 10px",borderRadius:999,background:tm.bg,color:tm.color,border:`1px solid ${tm.color}40`,letterSpacing:.3},children:r.tag}),
          t("button",{onClick:()=>delRule(r.id),className:"act90 trt",style:{width:28,height:28,borderRadius:8,background:"transparent",border:"none",color:c.tm,display:"flex",alignItems:"center",justifyContent:"center"},children:t(X,{size:14})}),
        ]}),
        t("div",{style:{fontSize:14,color:c.tx,lineHeight:1.6,whiteSpace:"pre-wrap"},children:r.text}),
        t("div",{style:{fontSize:10,color:c.tm,fontFamily:'var(--nf)',marginTop:8},children:new Date(r.createdAt).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})}),
      ]})})}),
]});
}
function ReimbLinkSht({ prompt, expenses, currency, onLink, onClose }) {
  const [sel, setSel] = useState(new Set());
  return t(Sht, {
    onClose,
    children: o(Fragment, {
      children: [
        o("div", {
          className: "f ia",
          style: { gap: 12, marginBottom: 20 },
          children: [
            t("div", {
              style: {
                width: 48,
                height: 48,
                borderRadius: 14,
                background: c.ac + "22",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontSize: 24,
                flexShrink: 0
              },
              children: "↩️"
            }),
            o("div", {
              children: [
                t("div", {
                  style: { fontSize: 17, fontWeight: 700, color: c.tx },
                  children: "Reimbursement received?"
                }),
                t("div", {
                  style: { fontSize: 11, color: c.tm, marginTop: 2 },
                  children: "This income matches a pending reimbursable expense"
                })
              ]
            })
          ]
        }),
        o("div", {
          style: {
            background: c.sfg,
            borderRadius: 14,
            border: `1px solid ${c.brs}`,
            overflow: "hidden",
            marginBottom: 20
          },
          children: prompt.candidates.map((e, i) => {
            const cat = co(e.category),
              isOn = sel.has(e.id);
            return o("button", {
              key: e.id,
              onClick: () =>
                setSel(s => {
                  const ns = new Set(s);
                  ns.has(e.id) ? ns.delete(e.id) : ns.add(e.id);
                  return ns;
                }),
              className: "w100 f ia act99 trt",
              style: {
                padding: "12px 14px",
                borderBottom: i === prompt.candidates.length - 1 ? "none" : `1px solid ${c.brs}`,
                background: "transparent",
                border: "none",
                color: "inherit",
                gap: 12,
                textAlign: "left"
              },
              children: [
                t("div", {
                  style: {
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    border: `2px solid ${isOn ? c.ac : c.brs}`,
                    background: isOn ? c.ac : "transparent",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                    transition: "all 150ms"
                  },
                  children: isOn ? t(Check, { size: 12, color: "#0a0a0a", strokeWidth: 3 }) : null
                }),
                t("span", { style: { fontSize: 18, flexShrink: 0 }, children: cat.emoji }),
                o("div", {
                  className: "f1 minw0",
                  children: [
                    t("div", {
                      className: "tru",
                      style: { fontSize: 13, fontWeight: 500, color: c.tx },
                      children: e.merchant || e.payee || cat.label
                    }),
                    t("div", {
                      style: { fontFamily: "var(--nf)", fontSize: 11, color: c.tm },
                      children: new Date(e.date).toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric"
                      })
                    })
                  ]
                }),
                t("div", {
                  style: { fontFamily: "var(--nf)", fontSize: 14, fontWeight: 600, flexShrink: 0 },
                  children: fm(e.amount, currency)
                })
              ]
            });
          })
        }),
        o("div", {
          style: { display: "flex", flexDirection: "column", gap: 8 },
          children: [
            sel.size > 0 &&
              t("button", {
                onClick: () => {
                  [...sel].forEach(expId => onLink(expId, prompt.incomeId));
                  onClose();
                },
                className: "w100 act98 tr",
                style: {
                  padding: "14px 0",
                  background: c.ac,
                  color: c.onAc || "#0a0a0a",
                  borderRadius: 12,
                  fontWeight: 600,
                  fontSize: 14,
                  border: "none"
                },
                children: `Link ${sel.size} expense${sel.size > 1 ? "s" : ""} as reimbursed`
              }),
            t("button", {
              onClick: onClose,
              className: "w100 act98 tr",
              style: {
                padding: "12px 0",
                background: "transparent",
                border: `1px solid ${c.brs}`,
                borderRadius: 12,
                color: c.td,
                fontSize: 13
              },
              children: "Skip for now"
            })
          ]
        })
      ]
    })
  });
}
// Installed iPhone apps: some iOS builds report a layout viewport (innerHeight,
// 100dvh, position:fixed;bottom:0) that ends roughly one status-bar height above
// the real bottom of the screen, while still painting the page background into
// that strip. The result is an empty band under the app. Return the height of
// that band so the shell and the nav can extend into it; 0 everywhere else.
function iosBottomBand(){try{
  const ua=navigator.userAgent||"";
  if(!/iPhone/.test(ua))return 0;
  if(!(navigator.standalone||(window.matchMedia&&matchMedia("(display-mode: standalone)").matches)))return 0;
  if(window.innerWidth>window.innerHeight)return 0;           // status bar is hidden in landscape
  const H=Math.max(screen.height,screen.width);
  const p=document.createElement("div");
  p.style.cssText="position:fixed;top:0;left:0;height:0;padding-top:env(safe-area-inset-top,0px);visibility:hidden;pointer-events:none";
  document.documentElement.appendChild(p);const sat=parseFloat(getComputedStyle(p).paddingTop)||0;p.remove();
  const seen=Math.max(window.innerHeight||0,window.visualViewport?.height||0,document.documentElement.clientHeight||0);
  const miss=H-seen;
  let band=0;
  if(sat>=20){
    // The page draws from the very top of the screen (under the status bar),
    // so every point of screen past the viewport is the empty band.
    if(miss>=12&&miss<=sat+24)band=miss;
  }else{
    // The page starts below the status bar, so the screen is normally taller
    // than it by one status bar (20-62px); with the bug it is two, and half of
    // that shortfall is the band.
    if(miss>=80&&miss<=150)band=miss/2;
  }
  // Larger shortfalls are the keyboard or a split view, not this bug.
  try{window.__vpInfo={H,seen,sat,miss,band:Math.round(band)}}catch(e){}
  return Math.round(band);
}catch(e){return 0}}
