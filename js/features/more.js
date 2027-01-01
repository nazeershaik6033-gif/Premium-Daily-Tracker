// === MORE ===
function More({data,onClose,onView}){const items = [
  { id: "chat", e: "✨", l: "AI Assistant", s: "Add or edit by chat", hi: true },
  { id: "billScan", e: "📸", l: "Snap a bill", s: "Auto-extract from receipt", hi: true },
  { id: "voiceAdd", e: "🎙️", l: "Voice log", s: "Say it, logged", hi: true },
  { id: "planner", e: "🗓️", l: "Planner", s: "Your month, live, with every section", hi: true },
  { id: "playbook", e: "📖", l: "Money playbook", s: "Check-up, goals, tax and big decisions", hi: true },
  { id: "calculators", e: "🧮", l: "Calculators", s: "Budget planner, loans, Zerodha & more", hi: true },
  t("h", 1),
  {
    id: "cards",
    e: "💳",
    l: "Cards",
    s: `${(data.cards || []).length} ${(data.cards || []).length === 1 ? "card" : "cards"}`,
    acc: true
  },
  {
    id: "cardPayFix",
    e: "🪙",
    l: "Fix card bill payments",
    s: (() => {
      const n = (data.expenses || []).filter(e => isCardBillPayment(e, data.cards)).length;
      return n > 0 ? `${n} suspected double-count${n === 1 ? "" : "s"}` : "Remove double-counted bills";
    })(),
    acc: true
  },
  {
    id: "bills",
    e: "🔔",
    l: "Bills & Reminders",
    s: `${(data.bills || []).length} ${(data.bills || []).length === 1 ? "bill" : "bills"}`,
    acc: true
  },
  { id: "goals", e: "🎯", l: "Goals & Debt", s: `${(data.goals || []).length} active`, acc: true },
  {
    id: "budgetLoans",
    e: "🧾",
    l: "Budget Loans",
    s: (() => {
      const n = (data.budgetLoans || []).filter(l => l.status !== "paid").length;
      return n > 0 ? `${n} to repay` : "Repay past overspends";
    })(),
    acc: true
  },
  {
    id: "investments",
    e: "💼",
    l: "My Investments",
    s: `${(data.investments || []).length} holding${(data.investments || []).length !== 1 ? "s" : ""}`,
    acc: true
  },
  {
    id: "netWorth",
    e: "📈",
    l: "Quarterly Net Worth",
    s: (() => {
      const sn = nwSorted(data.netWorthSnapshots || []);
      if (!sn.length) return "Log your first snapshot";
      const q = nwCurQKey();
      return sn.some(s => s.qKey === q)
        ? `${sn.length} snapshot${sn.length === 1 ? "" : "s"} · ${nwQLabel(sn[0].qKey)} logged`
        : `${sn.length} snapshot${sn.length === 1 ? "" : "s"} · ${nwQLabel(q)} due`;
    })(),
    acc: true
  },
  { id: "wealth", e: "📊", l: "Net Worth & Wealth", s: "Track over time", acc: true },
  {
    id: "advStats",
    e: "🎩",
    l: "Advanced (HNI) Stats",
    s: "Calendar & financial year · ITR & planning",
    acc: true
  },
  { id: "monthlyReport", e: "📰", l: "Monthly Report", s: "Print or share PDF", acc: true },
  t("h", 2),
  { id: "search", e: "🔍", l: "Search", s: "Find any transaction" },
  { id: "accounts", e: "🏦", l: "Accounts", s: `${data.accounts.length} active` },
  { id: "reconcile", e: "⚖️", l: "Reconcile Accounts", s: "Monthly opening balance reset" },
  { id: "transfer", e: "↔️", l: "Transfer", s: "Move between accounts" },
  {
    id: "recurring",
    e: "🔁",
    l: "Recurring",
    s: `${data.recurring.filter(r => !r.stopped).length} subscriptions`
  },
  { id: "profiles", e: "⚡", l: "Quick profiles", s: `${data.profiles.length} saved` },
  {
    id: "categoryBudgets",
    e: "📏",
    l: "Category budgets",
    s: `${Object.keys(data.categoryBudgets || {}).filter(k => data.categoryBudgets[k].limit > 0).length} set`
  },
  {
    id: "annualExp",
    e: "📆",
    l: "Year Plan",
    s: (() => {
      const y = new Date().getFullYear();
      const n =
        ((data.varExpensePlans || {})[y] || []).length +
        ((data.varIncomePlans || {})[y] || []).length +
        ((data.varSavingsPlans || {})[y] || []).length;
      return n > 0
        ? `${n} item${n === 1 ? "" : "s"} planned for ${y}`
        : "Income, expenses & savings for the year";
    })()
  },
  { id: "categories", e: "🏷️", l: "Categories", s: "Manage expense types" },
  { id: "tips", e: "💡", l: "Financial Health", s: "Scores, ratios & tips" },
  { id: "settings", e: "⚙️", l: "Settings", s: "Currency, budget, backup" }
];return o("div",{style:{padding:`8px ${GUT}px 32px`},children:[
  t(SH,{title:t("em",{children:"More"}),onBack:onClose}),
  t("div",{style:{marginTop:16,background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden"},children:items.filter(x=>x.id).map((d2,i)=>{const last=i===items.filter(x=>x.id).length-1;return o("button",{key:d2.id,onClick:()=>onView(d2.id),className:"w100 f ia trc",style:{gap:12,padding:"14px 16px",background:"transparent",borderBottom:last?"none":`1px solid ${c.brs}`},children:[t("div",{style:{width:40,height:40,borderRadius:12,background:d2.hi?c.lv+"25":d2.acc?c.sk+"20":c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:18,flexShrink:0},children:d2.e}),o("div",{className:"f1 tl",children:[t("div",{style:{fontFamily:c.hf,fontSize:14,fontWeight:600,color:d2.hi?c.lv:(d2.acc?c.sk:c.tx)},children:d2.l}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:d2.s})]}),t(CR,{size:15,color:c.tm})]})})}),
]})}

// === UPI SHARE SHORTCUT (setup guide) ===
// iOS gives web apps no share-sheet slot, so an Apple Shortcut stands in: it reads the shared
// receipt on-device, copies it with UPI_MARK, and the app picks it up from the clipboard.
function UpiShortcut({onClose,onPaste}){
  const[pill,sPill]=useState(()=>{try{return localStorage.getItem("etp-upi-pill")!=="off"}catch(e){return true}});
  const setPill=v=>{sPill(v);try{localStorage.setItem("etp-upi-pill",v?"on":"off")}catch(e){}};
  const[copied,sCopied]=useState("");
  const cp=async(k,txt)=>{try{await navigator.clipboard.writeText(txt);sCopied(k);setTimeout(()=>sCopied(""),1500)}catch(e){}};
  const code=(k,txt)=>o("button",{onClick:()=>cp(k,txt),className:"act95 trt",style:{display:"inline-flex",alignItems:"center",gap:6,margin:"6px 0 2px",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:8,padding:"6px 10px",fontFamily:"ui-monospace,Menlo,monospace",fontSize:12,color:c.tx,textAlign:"left",whiteSpace:"pre-wrap"},children:[txt,t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:copied===k?c.ac:c.tm,flexShrink:0},children:copied===k?"Copied":"Copy"})]});
  const B=x=>t("b",{style:{color:c.tx,fontWeight:650},children:x});
  const steps=[
    ["Create the shortcut",[ "Open the ",B("Shortcuts")," app → tap ",B("+"),". Tap the name at the top → ",B("Rename")," → ",code("n","Add to Tracker Pro")]],
    ["Put it in the share sheet",["Tap ",B("ⓘ")," (or the name ▾ → ",B("Details"),") → turn on ",B("Show in Share Sheet"),". Back in the editor, tap the blue ",B("Any")," in “Receive ",B("Any")," input from Share Sheet” and keep only ",B("Images")," and ",B("Text"),"."]],
    ["Pull out the images",["Search actions for ",B("Get Images from Input")," and add it. Its input should read ",B("Shortcut Input"),"."]],
    ["Read the receipt or take the text",["Add ",B("If"),": ",B("Images")," → ",B("has any value"),". Inside the If branch add ",B("Extract Text from Image")," (input: ",B("Images"),"). Under ",B("Otherwise")," add ",B("Text")," and put the ",B("Shortcut Input")," variable in it."]],
    ["Tag it for Tracker Pro",["After ",B("End If")," add a ",B("Text")," action. On the first line type the tag below, then on the next line insert the ",B("If Result")," variable:",t("br",{}),code("m",UPI_MARK)]],
    ["Copy it",["Add ",B("Copy to Clipboard")," (input: that ",B("Text"),"). Optional: add ",B("Show Notification")," with ",code("t","Receipt copied — open Tracker Pro")]],
  ];
  return o("div",{style:{padding:"8px 0 32px"},children:[
    t(SH,{title:t("em",{children:"UPI share shortcut"}),onBack:onClose}),
    o("div",{style:{padding:`0 ${GUT+8}px`},children:[
      o("div",{style:{background:`linear-gradient(135deg,${c.ac}1c 0%,${c.sfg} 65%)`,border:`1px solid ${c.ac}40`,borderRadius:16,padding:"14px 16px",marginBottom:16},children:[
        t("div",{style:{fontFamily:c.hf,fontSize:15,fontWeight:650,color:c.tx,marginBottom:6},children:"Pay with UPI → Share → done"}),
        t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.55},children:"After paying in Kiwi, PhonePe or Google Pay, tap the receipt’s Share button and pick “Add to Tracker Pro”. Then open this app and tap Add from UPI receipt. The amount, payee, date, time and the bank account or card you paid from are filled in. Check them and tap Save."}),
        t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.5,marginTop:8},children:"Why two steps? iPhone doesn’t list home-screen web apps in the share sheet, so an Apple Shortcut reads the receipt on your phone and hands it over through the clipboard. Nothing leaves your device."})]}),
      t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,margin:"0 0 8px 4px"},children:"One-time setup · about 2 minutes"}),
      t("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,overflow:"hidden",marginBottom:16},children:steps.map(([h,body],i)=>o("div",{key:i,className:"f",style:{gap:12,padding:"13px 14px",borderBottom:i===steps.length-1?"none":`1px solid ${c.brs}`},children:[
        t("div",{style:{width:24,height:24,borderRadius:12,background:c.ac,color:(c.onAc||"#0a0a0a"),fontSize:12,fontWeight:800,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},children:i+1}),
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:13.5,fontWeight:650,color:c.tx,marginBottom:3},children:h}),t("div",{style:{fontSize:12.5,color:c.td,lineHeight:1.6},children:body})]})]}))}),
      o("div",{style:{background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"12px 14px",marginBottom:16,fontSize:12.5,color:c.td,lineHeight:1.6},children:[
        t("div",{style:{fontSize:13.5,fontWeight:650,color:c.tx,marginBottom:4},children:"Good to know"}),
        "• Account matching uses your account or card names and card last-4. Naming an account like “Axis 5566” makes it exact. Whatever you pick the first time is remembered for that bank and number.",t("br",{}),
        "• Shared the same receipt twice? It’s recognised by its UPI transaction ID and not added again.",t("br",{}),
        "• You can also paste a receipt into Add → Smart Paste."]}),
      o("div",{className:"f ia jb",style:{gap:12,background:c.sfg,border:`1px solid ${c.brs}`,borderRadius:16,padding:"12px 14px",marginBottom:16},children:[
        o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:13.5,fontWeight:600,color:c.tx},children:"Show a dot on Smart Paste when you open the app"}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:"Tap Smart Paste on Home to bring the UPI receipt in. Off hides the dot and the From UPI receipt chip on Add."})]}),
        t("button",{onClick:()=>setPill(!pill),role:"switch","aria-checked":pill,"aria-label":"Show a dot on Smart Paste when you open the app",className:"act90 trt",style:{width:42,height:24,borderRadius:12,border:"none",background:pill?c.ac:c.sf2,position:"relative",flexShrink:0,padding:0},children:t("span",{style:{position:"absolute",top:3,left:pill?21:3,width:18,height:18,borderRadius:9,background:pill?"#0a0a0a":c.tm,transition:"left .2s cubic-bezier(.2,.9,.2,1)"}})})]}),
      o("button",{onClick:onPaste,className:"act95 trt w100 f ia jc",style:{gap:8,background:c.ac,color:(c.onAc||"#0a0a0a"),border:"none",borderRadius:14,padding:"14px 0",fontSize:14.5,fontWeight:700},children:[t("span",{children:"📲"}),"Add from UPI receipt now"]})
    ]})]});
}

