// === APP ROUTER ===
const Logo=()=>ce("svg",{width:36,height:36,viewBox:"0 0 36 36",fill:"none",style:{flexShrink:0}},
  ce("rect",{x:1,y:2,width:17,height:21,rx:2,fill:"#FDE68A",stroke:"#1a1a1a",strokeWidth:1.3}),
  ce("path",{d:"M13 2 L19 8 L13 8 Z",fill:"#F59E0B",stroke:"#1a1a1a",strokeWidth:1.3,strokeLinejoin:"round"}),
  ce("line",{x1:4,y1:11,x2:14,y2:11,stroke:"#444",strokeWidth:.9}),
  ce("line",{x1:4,y1:14,x2:14,y2:14,stroke:"#444",strokeWidth:.9}),
  ce("text",{x:"9",y:"21",textAnchor:"middle",fontSize:"11",fontWeight:"bold",fill:"#222",fontFamily:"sans-serif"},"₹"),
  ce("rect",{x:16,y:10,width:19,height:23,rx:3,fill:"#4ade80",stroke:"#1a1a1a",strokeWidth:1.3}),
  ce("rect",{x:18,y:12,width:15,height:5.5,rx:1.5,fill:"#93c5fd"}),
  ce("rect",{x:18,y:20,width:4,height:3.2,rx:.8,fill:"#15803d"}),
  ce("rect",{x:23,y:20,width:4,height:3.2,rx:.8,fill:"#15803d"}),
  ce("rect",{x:28,y:20,width:4.5,height:3.2,rx:.8,fill:"#f97316"}),
  ce("rect",{x:18,y:24.5,width:4,height:3.2,rx:.8,fill:"#15803d"}),
  ce("rect",{x:23,y:24.5,width:4,height:3.2,rx:.8,fill:"#15803d"}),
  ce("rect",{x:28,y:24.5,width:4.5,height:3.2,rx:.8,fill:"#f97316"}),
  ce("ellipse",{cx:9.5,cy:33,rx:7,ry:2,fill:"#F59E0B",stroke:"#1a1a1a",strokeWidth:1}),
  ce("ellipse",{cx:9.5,cy:31,rx:7,ry:2,fill:"#FBBF24",stroke:"#1a1a1a",strokeWidth:1}),
  ce("ellipse",{cx:9.5,cy:29,rx:7,ry:2,fill:"#F59E0B",stroke:"#1a1a1a",strokeWidth:1}),
  ce("text",{x:"9.5",y:"30.5",textAnchor:"middle",fontSize:"5",fontWeight:"bold",fill:"#78350f",fontFamily:"sans-serif"},"₹")
);
function AppHeader({onMenu,onSearch,onToggleTheme,isDark,theme,onHome,onThreads,onDiary,showPie,onWealth,onUndo,onRedo,canUndo,canRedo}){
  const btnStyle=c.aurora?{width:38,height:38,borderRadius:999,background:c.sfg,border:"none",boxShadow:cardSh(),display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0}:{width:34,height:34,borderRadius:10,background:isDark?"rgba(255,255,255,0.07)":"rgba(0,0,0,0.06)",border:`1px solid ${isDark?"rgba(255,255,255,0.10)":"rgba(0,0,0,0.10)"}`,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0};
  const now=new Date();
  const dayStr=now.toLocaleDateString("en-US",{weekday:"short"});
  const dateStr=now.toLocaleDateString("en-US",{day:"numeric",month:"short"});
  return t("div",{className:"fx f jc",style:{top:0,left:0,right:0,zIndex:55,background:c.bg,borderBottom:c.aurora?"1px solid transparent":`1px solid ${theme==="navy"?"rgba(99,102,241,0.20)":isDark?"rgba(255,255,255,0.07)":"rgba(92,80,58,0.09)"}`,paddingTop:"max(env(safe-area-inset-top),var(--sat-fb,0px))"},children:o("div",{className:"f ia jb",style:{width:"100%",maxWidth:AW,padding:"8px 14px"},children:[
    t("button",{onClick:onMenu,className:"act90 trt",style:btnStyle,children:t(Menu,{size:18,color:c.tx})}),
    t("button",{onClick:onHome,className:"act90 trt f ia hdr-brand",style:{gap:8,background:"transparent",border:"none",color:"inherit",minWidth:0,flex:"0 1 auto",overflow:"hidden"},children:[
      t(Logo,{}),
      o("div",{style:{minWidth:0,textAlign:"left"},children:[
        t("div",{style:{fontFamily:c.hf,fontSize:"clamp(12.5px,3.7vw,15px)",fontWeight:600,lineHeight:1.1,color:c.tx,whiteSpace:"nowrap",overflow:"hidden",textOverflow:"ellipsis",letterSpacing:-.1},children:"Expense Tracker Pro"}),
        t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.td,lineHeight:1,marginTop:4,whiteSpace:"nowrap"},children:dayStr+" · "+dateStr})
      ]})
    ]}),
    o("div",{className:"f ia",style:{gap:6},children:[
      (canUndo||canRedo)&&o("div",{className:"f ia",style:{...btnStyle,width:"auto",padding:0,gap:0,overflow:"hidden"},children:[
        t("button",{onClick:onUndo,disabled:!canUndo,"aria-label":"Undo",title:"Undo","data-undo":"1",className:"act90 trt",style:{width:30,height:"100%",background:"transparent",border:"none",display:"flex",alignItems:"center",justifyContent:"center",opacity:canUndo?1:.3,cursor:canUndo?"pointer":"default",padding:0},children:t(UndoI,{size:15,color:c.tx})}),
        t("span",{style:{width:1,height:16,background:c.brs}}),
        t("button",{onClick:onRedo,disabled:!canRedo,"aria-label":"Redo",title:"Redo",className:"act90 trt",style:{width:30,height:"100%",background:"transparent",border:"none",display:"flex",alignItems:"center",justifyContent:"center",opacity:canRedo?1:.3,cursor:canRedo?"pointer":"default",padding:0},children:t(RedoI,{size:15,color:c.tx})})]}),
      t("button",{onClick:onThreads,className:"act90 trt",style:btnStyle,title:"Threads","aria-label":"Threads",children:t("span",{style:{fontSize:15,lineHeight:1},children:"🧵"})}),
      showPie&&onWealth?t("button",{onClick:onWealth,className:"act90 trt",style:btnStyle,title:"Wealth Tracker","aria-label":"Wealth Tracker",children:o("svg",{width:17,height:17,viewBox:"0 0 24 24","aria-hidden":"true",children:[t("path",{d:"M11 2.05A10 10 0 1 0 21.95 13H11z",fill:c.tx}),t("path",{d:"M13 2.05V11h8.95A10 10 0 0 0 13 2.05z",fill:c.ac})]})})
      :t("button",{onClick:onSearch,className:"act90 trt",style:btnStyle,"aria-label":"Search",children:t(Srch,{size:16,color:c.tx})}),
      t("button",{onClick:onDiary,className:"act90 trt",style:btnStyle,title:"Lending diary — who owes you",children:t(Book,{size:16,color:c.tx})})
    ]})
  ]})})
}
const SB_ORDER_KEY="etp-sidebar-order";
const DEFAULT_SB=["h:Money","accounts","savings","groceries","monthHist","payslips","cards","cashback","transfer","investments","wealth","netWorth","budgetTrack","annualExp","budgetLoans","autopilot","loanTracker","debtPlan","h:Plan & Track","planner","playbook","bills","goals","diary","recurring","upcomingExp","categoryBudgets","h:Insights","breakdown","monthlyReport","tips","dailyLesson","wrapped","rules","h:Tools","calculators","expPlanner","investCalc","cardPayFix","profiles","upiShortcut","widget","h:AI","moneyChat","subAudit","docScan","stmtAnalyze","stmtImports","aiInsights","h:Settings & Data","categories","merchantRules","backup","userMgr","settings"];
const SB_META = {
  planner: { e: "🗓️", l: "Planner", s: "Your month, live, with every section", acc: true },
  playbook: { e: "📖", l: "Money playbook", s: "Check-up, goals, tax and big decisions", acc: true },
  calculators: { e: "🧮", l: "Calculators", s: "Budget planner, loans, Zerodha & more" },
  widget: { e: "📱", l: "iPhone widget", s: "Your numbers on the Home Screen" },
  upiShortcut: { e: "📲", l: "UPI Share Shortcut", s: "Share a Kiwi / PhonePe / GPay receipt → expense" },
  cashback: { e: "💸", l: "Cashback", s: "Card rewards by cycle or date range" },
  moneyChat: { e: "🧞", l: "Ask Your Money", s: "AI that sees your whole picture" },
  subAudit: { e: "🔍", l: "Subscription Auditor", s: "Recurring charges, hikes & cancels" },
  payslips: { e: "💼", l: "Payslips", s: "Salary slips, pay log, 7th CPC matrix" },
  docScan: { e: "🪪", l: "Scan Payslip / Statement", s: "Log income & investments from a photo" },
  stmtAnalyze: { e: "📥", l: "Statement Analyzer", s: "Find missing transactions & discrepancies" },
  stmtImports: { e: "📊", l: "Statement Imports", s: "Review transactions logged from statements" },
  aiInsights: { e: "💡", l: "AI Insights", s: "Spending patterns & AI suggestions" },
  userMgr: { e: "👥", l: "Switch User", s: "Manage profiles" },
  rules: { e: "📋", l: "Rules & Learnings", s: "Track your financial rules" },
  upcomingExp: { e: "📅", l: "Upcoming Expenses", s: "Plan & get alerts" },
  expPlanner: { e: "🧮", l: "Expense Planner", s: "Can I afford this EMI?" },
  investCalc: { e: "📈", l: "Investment Calculator", s: "Compound growth & SIP planner" },
  cards: { e: "💳", l: "Cards", acc: true },
  groceries: { e: "🛒", l: "Groceries", s: "Monthly items, staples & shopping list", acc: true },
  cardPayFix: { e: "🪙", l: "Fix card bill payments", s: "Remove double-counted bills", acc: true },
  bills: { e: "🔔", l: "Bills & Reminders", acc: true },
  goals: { e: "🎯", l: "Goals & Debt", acc: true },
  diary: { e: "📖", l: "Lending Diary", s: "Who owes you & you owe" },
  investments: { e: "💼", l: "My Investments", s: "NPS, Funds, FDs", acc: true },
  wealth: { e: "📊", l: "Net Worth & Wealth", s: "Track over time", acc: true },
  netWorth: { e: "📈", l: "Quarterly Net Worth", s: "Assets minus liabilities, by quarter", acc: true },
  monthlyReport: { e: "📰", l: "Monthly Report", s: "Print or share PDF" },
  budgetTrack: { e: "📉", l: "Budget Tracker", s: "Monthly over/under record" },
  budgetLoans: { e: "🧾", l: "Budget Loans", s: "Repay past overspends" },
  breakdown: { e: "⚖️", l: "Spending Breakdown", s: "Needs/Wants · 50-30-20" },
  savings: { e: "🐖", l: "Savings", s: "Pots, targets & what you set aside", acc: true },
  accounts: { e: "🏦", l: "Accounts", acc: true },
  monthHist: { e: "🗓️", l: "Monthly History", s: "Reset & activity by month", acc: true },
  transfer: { e: "↔️", l: "Transfer", s: "Move funds", acc: true },
  recurring: { e: "🔁", l: "Recurring" },
  profiles: { e: "⚡", l: "Quick profiles" },
  categoryBudgets: { e: "📏", l: "Category budgets", s: "Set spending limits" },
  annualExp: { e: "📆", l: "Year Plan", s: "Income, expenses & savings for the year" },
  categories: { e: "🏷️", l: "Categories", s: "Manage expense types" },
  backup: { e: "💾", l: "Backup & Restore", s: "Export or import data" },
  tips: { e: "💡", l: "Financial Health", s: "Tips & scores" },
  dailyLesson: { e: "📖", l: "Daily Money Lesson", s: "One finance lesson a day" },
  autopilot: { e: "🔮", l: "Autopilot Forecast", s: "30-day cash-flow projection", acc: true },
  loanTracker: { e: "🏦", l: "Loans", s: "EMIs, debt-free date, money you lent", acc: true },
  debtPlan: { e: "⚔️", l: "Debt Destroyer", s: "Avalanche vs snowball payoff plan", acc: true },
  las: { e: "🏛️", l: "Loan Against Securities", s: "Zerodha LAS · LTV, pledge & unpledge" },
  wrapped: { e: "🎁", l: "Year in Review", s: "Wrapped, heatmap, badges" },
  merchantRules: { e: "🧠", l: "Merchant Memory", s: "Auto-fill rules per merchant" },
  settings: { e: "⚙️", l: "Settings", s: "Currency, budget, backup" }
};
function Sidebar({data,onClose,onView,activeUser,onUpdateUser,focusSection}){
  // Hides the bottom nav (and its raised FAB) while open, same as every other
  // full-screen overlay -- without this the fixed-position nav/FAB renders on
  // top of the drawer instead of staying underneath it.
  useEffect(()=>{_shtOpen++;document.body.classList.add("sheet-open");return()=>{_shtOpen=Math.max(0,_shtOpen-1);if(_shtOpen===0)document.body.classList.remove("sheet-open")}},[]);
  const go=(id)=>{onView(id);onClose()};
  const scRef=useRef(null);
  useEffect(()=>{if(!focusSection)return;const el=scRef.current?.querySelector(`[data-hdr="${focusSection}"]`);if(!el)return;requestAnimationFrame(()=>{el.scrollIntoView({block:"start",behavior:"smooth"});el.style.background=c.ac+"22";el.style.borderRadius="8px";setTimeout(()=>{el.style.transition="background .5s";el.style.background="transparent"},900)})},[focusSection]);
  const msd=data.monthStartDay||1;const mst=ps(new Date(),msd);
  const monExp=data.expenses.filter(e=>e.date>=mst&&e.type==="expense");const monInc=data.expenses.filter(e=>e.date>=mst&&e.type==="income");
  const totExp=monExp.reduce((s,e)=>s+netAmt(e),0);const totInc=monInc.reduce((s,e)=>_ad(s,e.amount),0);
  const[editing,setEditing]=useState(false);
  const[sbQ,setSbQ]=useState("");
  const[order,setOrder]=useState(()=>(o3=>o3.filter(x=>x!=="las"))((()=>{const isH=x=>typeof x==="string"&&x.startsWith("h:");try{const s=localStorage.getItem(SB_ORDER_KEY);if(!s)return DEFAULT_SB;let stored=JSON.parse(s);if(!stored.some(isH))return DEFAULT_SB;
    if(!localStorage.getItem("etp-sb-money-migrated-v1")){const moveIds=["budgetTrack","budgetLoans"];if(moveIds.some(id=>stored.includes(id))){const rest=stored.filter(x=>!moveIds.includes(x));const cut=rest.indexOf("h:Plan & Track");const at=cut===-1?rest.length:cut;stored=[...rest.slice(0,at),...moveIds.filter(id=>stored.includes(id)),...rest.slice(at)];try{localStorage.setItem(SB_ORDER_KEY,JSON.stringify(stored))}catch{}}try{localStorage.setItem("etp-sb-money-migrated-v1","1")}catch{}}
    const known=new Set(stored.filter(x=>x!=="sep"&&!isH(x)));const newItems=DEFAULT_SB.filter(x=>x!=="sep"&&!isH(x)&&!known.has(x));if(!newItems.length)return stored;const merged=[...stored];for(const item of newItems){const di=DEFAULT_SB.indexOf(item);let ins=false;for(let i=di-1;i>=0;i--){if(DEFAULT_SB[i]==="sep"||isH(DEFAULT_SB[i]))continue;const p=merged.indexOf(DEFAULT_SB[i]);if(p!==-1){merged.splice(p+1,0,item);ins=true;break}}if(!ins)merged.unshift(item)}return merged}catch{return DEFAULT_SB}})()));
  const saveOrder=(o2)=>{setOrder(o2);try{localStorage.setItem(SB_ORDER_KEY,JSON.stringify(o2))}catch{}};
  const move=(idx,dir)=>{const o2=[...order];const ni=idx+dir;if(ni<0||ni>=o2.length)return;[o2[idx],o2[ni]]=[o2[ni],o2[idx]];saveOrder(o2)};
  const[dragIdx,setDragIdx]=useState(null);
  const[overIdx,setOverIdx]=useState(null);
  const dragRef=useRef({active:false});
  const sbPointerDrop=()=>{const{startIdx,lastOver}=dragRef.current;dragRef.current={active:false};if(startIdx!=null&&lastOver!=null&&startIdx!==lastOver){const o2=[...order];const[itm]=o2.splice(startIdx,1);o2.splice(lastOver,0,itm);saveOrder(o2)}setDragIdx(null);setOverIdx(null)};
  const items = order
    .map((id, i) => {
      if (id === "sep") return "sep";
      if (typeof id === "string" && id.startsWith("h:")) return { hdr: id.slice(2), id };
      const m = SB_META[id];
      if (!m) return null;
      let s = m.s || "";
      if (id === "cards") s = `${(data.cards || []).length} cards`;
      else if (id === "bills") s = `${(data.bills || []).length} bills`;
      else if (id === "goals") s = `${(data.goals || []).length} active`;
      else if (id === "investments")
        s = `${(data.investments || []).length} holding${(data.investments || []).length !== 1 ? "s" : ""}`;
      else if (id === "netWorth") {
        const sn = nwSorted(data.netWorthSnapshots || []);
        const q = nwCurQKey();
        s = !sn.length
          ? "Log your first snapshot"
          : sn.some(x => x.qKey === q)
            ? `${sn.length} snapshot${sn.length === 1 ? "" : "s"} · ${nwQLabel(sn[0].qKey)} logged`
            : `${nwQLabel(q)} due · ${sn.length} saved`;
      } else if (id === "savings") {
        const sp = data.savingsPots || [];
        s = sp.length
          ? `${fs(savTotal(sp, data.expenses), data.currency)} in ${sp.length} pot${sp.length === 1 ? "" : "s"}`
          : "Set money aside";
      } else if (id === "accounts") s = `${data.accounts.length} active`;
      else if (id === "recurring") s = `${data.recurring.filter(r => !r.stopped).length} subscriptions`;
      else if (id === "profiles") s = `${data.profiles.length} saved`;
      return { ...m, id, s };
    })
    .filter(Boolean);const fItems=!editing&&sbQ.trim()?items.filter(item=>item==="sep"||!!item.hdr||((item.l||"").toLowerCase().includes(sbQ.trim().toLowerCase()))):items;return o(Fragment,{children:[t("div",{onClick:onClose,className:"fx",style:{inset:0,top:"var(--hdr-h)",background:"rgba(0,0,0,.55)",zIndex:35}}),o("div",{ref:scRef,className:"fx f fc slid",style:{top:"var(--hdr-h)",left:0,bottom:0,width:"min(80vw,300px)",background:c.sfg,zIndex:36,borderRight:`1px solid ${c.brs}`,overflowY:"auto",paddingBottom:"env(safe-area-inset-bottom)"},children:[o("div", {
    style: { padding: "16px 20px 16px" },
    children: [
      o("div", {
        className: "f ia",
        style: { gap: 12, marginBottom: 14 },
        children: [
          t(Logo, {}),
          o("div", {
            className: "f1 minw0",
            children: [
              t("div", {
                style: { fontFamily: c.hf, fontSize: 18, lineHeight: 1, color: c.tx },
                children: "Expense Tracker Pro"
              }),
              t("div", {
                style: { fontFamily: "var(--nf)", fontSize: 12, color: c.ac, marginTop: 2 },
                children: "Premium"
              })
            ]
          }),
          o("div", {
            className: "f ia",
            style: { gap: 6 },
            children: [
              t("button", {
                onClick: () => setEditing(e => !e),
                style: {
                  background: editing ? c.ac + "20" : "transparent",
                  border: editing ? `1px solid ${c.ac}40` : "none",
                  color: editing ? c.ac : c.tm,
                  display: "flex",
                  padding: 6,
                  borderRadius: 8
                },
                children: t(ArrowUpDown, { size: 14 })
              }),
              t("button", {
                onClick: onClose,
                style: { background: "transparent", border: "none", color: c.tm, display: "flex", padding: 4 },
                children: t(X, { size: 16 })
              })
            ]
          })
        ]
      }),
      activeUser &&
        o("div", {
          className: "f ia jb",
          style: {
            marginBottom: 12,
            padding: "9px 11px",
            background: c.sf2,
            borderRadius: 10,
            border: `1px solid ${c.brs}`
          },
          children: [
            o("div", {
              className: "f ia",
              style: { gap: 9, minWidth: 0 },
              children: [
                t("span", { style: { fontSize: 20, flexShrink: 0 } }, activeUser.emoji),
                o("div", {
                  className: "minw0",
                  children: [
                    t("div", {
                      style: {
                        fontFamily: "var(--nf)",
                        fontSize: 12,
                        color: c.ac,
                        marginBottom: 1
                      },
                      children: "Active profile"
                    }),
                    t("div", {
                      className: "tru",
                      style: { fontSize: 14, fontWeight: 600, color: c.tx },
                      children: activeUser.name
                    })
                  ]
                })
              ]
            }),
            onUpdateUser &&
              t("button", {
                onClick: () => go("userMgr"),
                style: {
                  background: "transparent",
                  border: "none",
                  color: c.ac,
                  display: "flex",
                  padding: 4,
                  flexShrink: 0
                },
                children: t(Pencil, { size: 13 })
              })
          ]
        }),
      o("div", {
        className: "f",
        style: { gap: 8 },
        children: [
          t("button", {
            onClick: () => go("groceries"),
            "aria-label": "Groceries",
            className: "act95 trc f fc ia",
            style: {
              flex: 1,
              minWidth: 0,
              gap: 6,
              padding: "12px 6px",
              background: `linear-gradient(135deg,${c.mt}20,${c.sf2})`,
              border: `1px solid ${c.mt}44`,
              borderRadius: 12
            },
            children: [
              t("span", { style: { fontSize: 20 }, children: "🛒" }),
              t("span", {
                style: { fontFamily: "var(--nf)", fontSize: 12, color: c.mt, letterSpacing: 0.4 },
                children: "Groceries"
              })
            ]
          }),
          t("button", {
            onClick: () => {
              const el = scRef.current && scRef.current.querySelector('[data-hdr="AI"]');
              if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
            },
            "aria-label": "AI tools",
            className: "act95 trc f fc ia",
            style: {
              flex: 1,
              minWidth: 0,
              gap: 6,
              padding: "12px 6px",
              background: `linear-gradient(135deg,${c.ac}20,${c.sf2})`,
              border: `1px solid ${c.ac}44`,
              borderRadius: 12
            },
            children: [
              t("span", { style: { fontSize: 20 }, children: "✨" }),
              t("span", {
                style: { fontFamily: "var(--nf)", fontSize: 12, color: c.ac, letterSpacing: 0.4 },
                children: "AI"
              })
            ]
          }),
          t("button", {
            onClick: () => go("settings"),
            className: "act95 trc f fc ia",
            style: {
              flex: 1,
              minWidth: 0,
              gap: 6,
              padding: "12px 6px",
              background: c.sf2,
              border: `1px solid ${c.brs}`,
              borderRadius: 12
            },
            children: [
              t(Gear, { size: 20, color: c.td }),
              t("span", {
                style: { fontFamily: "var(--nf)", fontSize: 12, color: c.td, letterSpacing: 0.4 },
                children: "Settings"
              })
            ]
          })
        ]
      })
    ]
  })  ,t(Hr,{}),!editing &&
  t("div", {
    style: { padding: "6px 14px 8px" },
    children: t("input", {
      type: "text",
      value: sbQ,
      onChange: ev => setSbQ(ev.target.value),
      placeholder: "Search menu…",
      style: {
        width: "100%",
        background: c.sf2,
        border: `1px solid ${c.brs}`,
        borderRadius: 10,
        padding: "8px 12px",
        fontSize: 13,
        color: c.tx,
        outline: "none",
        boxSizing: "border-box"
      }
    })
  }),t("div",{style:{padding:"4px 0 8px"},onPointerDown:editing?(e)=>{const g=e.target.closest('[data-grip-idx]');if(!g)return;e.currentTarget.setPointerCapture(e.pointerId);const idx=parseInt(g.getAttribute('data-grip-idx'));dragRef.current={active:true,startIdx:idx,lastOver:idx};setDragIdx(idx);setOverIdx(idx)}:null,onPointerMove:editing?(e)=>{if(!dragRef.current.active)return;const its=e.currentTarget.querySelectorAll('[data-item-idx]');for(let k=0;k<its.length;k++){const r=its[k].getBoundingClientRect();if(e.clientY>=r.top&&e.clientY<=r.bottom){if(dragRef.current.lastOver!==k){dragRef.current.lastOver=k;setOverIdx(k)}break}}}:null,onPointerUp:editing?sbPointerDrop:null,onPointerCancel:editing?()=>{dragRef.current={active:false};setDragIdx(null);setOverIdx(null)}:null,children:fItems.map((item,i)=>{if(item==="sep")return editing?null:t(Hr,{key:i,mt:"4px",mb:"4px"});if (item.hdr)
    return o("div", {
      key: item.id,
      "data-item-idx": i,
      "data-hdr": item.hdr,
      style: { padding: i === 0 ? "4px 16px 6px" : "16px 16px 6px" },
      children: [
        t("div", {
          style: { fontFamily: "var(--nf)", fontSize: 12, color: c.tm, fontWeight: 600 },
          children: item.hdr
        })
      ]
    });return o("div",{key:item.id,"data-item-idx":i,className:"f ia",style:{gap:0,opacity:editing&&dragIdx===i?0.5:1,background:editing&&overIdx===i&&dragIdx!==i?c.ac+"15":"transparent",transition:"background 0.15s"},children:[
  o("button",{onClick:()=>editing?null:go(item.id),className:"f1 f ia trc",style:{gap:12,padding:"11px 16px",background:"transparent",border:"none",cursor:editing?"default":"pointer"},children:[
    t("div",{style:{width:36,height:36,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:17,flexShrink:0,border:"none"},children:item.e}),
    o("div",{className:"f1 tl",children:[t("div",{style:{fontSize:14,color:c.tx,fontWeight:400},children:item.l}),item.s&&t("div",{style:{fontSize:12,color:c.tm,marginTop:1},children:item.s})]}),
    !editing&&t(CR,{size:14,color:c.tm}),
  ]}),
  editing&&t("div",{"data-grip-idx":i,style:{paddingRight:12,paddingLeft:4,color:c.td,cursor:"grab",display:"flex",alignItems:"center",userSelect:"none",touchAction:"none"},children:t(GripV,{size:18})}),
]})})})

]})]})}
const QUOTES=[
"A budget is telling your money where to go instead of wondering where it went.",
"Do not save what is left after spending; spend what is left after saving. — Warren Buffett",
"Beware of little expenses; a small leak will sink a great ship. — Benjamin Franklin",
"It's not your salary that makes you rich, it's your spending habits.",
"The art is not in making money, but in keeping it.",
"Every rupee you don't spend today is a rupee that works for you tomorrow.",
"Wealth consists not in having great possessions, but in having few wants.",
"Small daily savings add up to big yearly wins.",
"Spend on what you value, cut ruthlessly on what you don't.",
"A penny saved is a penny earned. — Benjamin Franklin",
"Financial freedom is built one mindful purchase at a time.",
"The habit of saving is itself an education. — T.T. Munger",
"Don't go broke trying to look rich.",
"Budgeting isn't restriction — it's permission to spend without guilt.",
"Track every rupee; awareness is the first step to control.",
"Live below your means, invest the difference, repeat.",
"Money looks better in the bank than on your feet.",
"Discipline today is freedom tomorrow.",
"You must gain control over your money or the lack of it will forever control you. — Dave Ramsey",
"Save a little, often. Consistency beats intensity.",
"Needs are few; wants are endless. Know the difference.",
"An investment in knowledge pays the best interest. — Benjamin Franklin",
"What gets measured gets managed.",
"Compound interest is the eighth wonder of the world. — Albert Einstein",
"Rich is what you spend; wealthy is what you keep.",
"Make saving automatic and spending intentional.",
"The goal isn't more money — it's living life on your own terms.",
"Patience and consistency turn small savings into fortunes.",
"The quickest way to double your money is to fold it and put it in your pocket. — Will Rogers",
"Today's restraint is tomorrow's reward."
];
function quoteOfDay(){return QUOTES[Math.floor(Date.now()/864e5)%QUOTES.length]}
const lessonIdxOfDay=()=>Math.floor(Date.now()/864e5)%LESSONS.length;
const lessonOfDay=()=>LESSONS[lessonIdxOfDay()];
const lessonsRead=()=>{try{return JSON.parse(localStorage.getItem("etp-lessons-read")||"[]")}catch{return[]}};
const markLessonRead=(id)=>{try{const r=lessonsRead();if(!r.includes(id))localStorage.setItem("etp-lessons-read",JSON.stringify([...r,id]))}catch{}};
// Favourite lessons are stored as full content snapshots, not just ids, so a
// favourite keeps rendering correctly however its source entry changes later.
// They live on the data object (data.favLessons) rather than in localStorage so
// they ride along in JSON/Drive backups and belong to the active user profile.
const FAV_LESSONS_KEY="etp-fav-lessons";              // retired device-local store
const FAV_MIGRATED_KEY="etp-fav-lessons-migrated-v2"; // set once it has been folded in
const legacyFavLessons=()=>{try{return JSON.parse(localStorage.getItem(FAV_LESSONS_KEY)||"[]")}catch{return[]}};
const favLessonsOf=(d)=>Array.isArray(d&&d.favLessons)?d.favLessons:[];
const toggleFavLessonIn=(list,snap)=>list.some(f=>f.id===snap.id)?list.filter(f=>f.id!==snap.id):[{...snap,favoritedAt:Date.now()},...list];

