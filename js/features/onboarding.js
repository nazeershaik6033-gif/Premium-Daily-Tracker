// === HELP CENTER ===
const VIDEO_TUTORIALS=[
  {id:"start",emoji:"🚀",title:"Getting Started",duration:"~3 min",desc:"Accounts, cards & first budget",url:null},
  {id:"expense",emoji:"➕",title:"Logging Expenses",duration:"~2 min",desc:"Manual entry, amounts & categories",url:null},
  {id:"paste",emoji:"📋",title:"Smart Paste",duration:"~2 min",desc:"Log expenses from SMS in one tap",url:null},
  {id:"cards",emoji:"💳",title:"Cards & Payments",duration:"~4 min",desc:"Card cycles, bills & CC payment log",url:null},
  {id:"budget",emoji:"📊",title:"Budget Tracker",duration:"~3 min",desc:"Monthly records & SPENT VIA shortcut",url:null},
  {id:"profiles",emoji:"⚡",title:"Quick Profiles",duration:"~2 min",desc:"One-tap templates for repeat expenses",url:null},
  {id:"stmt",emoji:"📈",title:"Statement Analyser",duration:"~5 min",desc:"Upload CSV & find missing entries",url:null},
  {id:"ai",emoji:"🤖",title:"AI Features",duration:"~4 min",desc:"Chat log, bill scan & AI insights",url:null},
  {id:"goals",emoji:"🎯",title:"Goals & Bills",duration:"~3 min",desc:"Savings goals, reminders & due dates",url:null},
  {id:"backup",emoji:"💾",title:"Backup & Restore",duration:"~2 min",desc:"Export your data & restore safely",url:null},
];
const HELP_SECTIONS=[
  {id:"gettingStarted",emoji:"🚀",title:"Getting Started",summary:"Set up your currency, accounts, cards, and budget to hit the ground running.",viewId:"accounts",steps:["Open Settings (gear icon) and choose your currency — this applies to all new entries.","Tap Accounts in the More menu and tap + to add your first bank account.","Tap Cards and tap + to add a credit or debit card — set its billing cycle.","In Settings, enter your monthly budget so the app can track how much you have left.","Go back to Home and tap the ➕ button → Add to log your very first expense.","Check the Home screen — you'll see your budget block, safe-to-spend amount, and recent transactions."],tips:["You can have multiple accounts (savings, current) and cards. Keep them all in sync!","Your 'month start day' in Settings shifts when each budget period begins — useful for pay-cycle tracking."],flow:[{e:"⚙️",l:"Currency"},{e:"🏦",l:"Account"},{e:"💳",l:"Card"},{e:"💰",l:"Budget"},{e:"➕",l:"Expense"}]},
  {id:"loggingExpenses",emoji:"➕",title:"Logging Expenses",summary:"Quickly capture any spend in a few taps — amount, category, account, done.",viewId:"add",steps:["Tap the big ➕ button at the bottom of the screen.","Select Add to open the manual entry form.","Enter the amount using the number pad.","Pick a category (food, transport, bills, etc.) — the app remembers your recent choices.","Select which account or card you paid from.","Optionally add a merchant name and a note, then tap Save."],tips:["You can log income too — switch the type toggle at the top of the Add screen.","The date defaults to today but you can tap it to pick any past date."],flow:[{e:"➕",l:"Tap +"},{e:"💬",l:"Amount"},{e:"🏷️",l:"Category"},{e:"🏦",l:"Account"},{e:"💾",l:"Save"}]},
  {id:"smartPaste",emoji:"📋",title:"Smart Paste",summary:"Copy any SMS or notification and let AI extract the expense details automatically.",viewId:"add",steps:["Copy a transaction SMS or payment notification to your clipboard.","Tap ➕ → the Smart Paste card on Home, or ➕ → Add and switch to Paste mode.","Paste your text into the paste box.","The AI reads the amount, merchant, date, and category automatically.","Review the extracted details — edit anything that looks off.","Tap Save to log the expense instantly."],tips:["Works best with bank SMS messages, UPI confirmation texts, and payment app notifications.","If the AI misreads the category, just tap it to change before saving."],flow:[{e:"📱",l:"Copy SMS"},{e:"📋",l:"Paste"},{e:"🤖",l:"AI Reads"},{e:"✅",l:"Confirm"},{e:"💾",l:"Save"}]},
  {id:"cardsPayments",emoji:"💳",title:"Cards & Payments",summary:"Track each credit card's cycle, outstanding balance, and bill payment.",viewId:"cards",steps:["Go to Cards from the More menu and tap + to add a credit card.","Set the statement date (when the bill is generated) and due date (when to pay).","Every expense tagged to this card is tracked separately from your accounts.","When your bill arrives, tap the card → Pay Bill to log the payment from an account.","The card detail screen shows outstanding balance, this cycle's spend, and payment history.","Use the Budget Tracker screen to see a per-card SPENT VIA breakdown."],tips:["Always log card payments promptly so your account balance stays accurate.","You can mark a card as 'credit' or 'debit' — debit cards deduct directly from the linked account."],flow:[{e:"💳",l:"Add Card"},{e:"📅",l:"Set Cycle"},{e:"🛒",l:"Spend"},{e:"💸",l:"Pay Bill"},{e:"📊",l:"Track"}]},
  {id:"budgetTracker",emoji:"📊",title:"Budget Tracker",summary:"See month-by-month performance, card/account breakdowns, and log CC payments inline.",viewId:"budgetTrack",steps:["Tap Budget Tracker in the More menu to see every month's BUDGET vs SPENT.","Green months mean you were under budget; red means over.","Scroll down to see SPENT VIA — how much was charged to each card or account.","To log a credit card bill payment directly, tap 'Log CC payment' next to any card row.","Tap a month to expand its full expense breakdown.","Use Create Budget Loan to borrow from a future month when you overspend."],tips:["Budget Loans let you borrow from next month's budget — useful for big one-off expenses.","The SPENT VIA section is your quickest way to see card-level spending."],flow:[{e:"📅",l:"Month"},{e:"📊",l:"Budget vs Spent"},{e:"💳",l:"SPENT VIA"},{e:"💸",l:"Log Payment"},{e:"🔁",l:"Loan?"}]},
  {id:"quickProfiles",emoji:"⚡",title:"Quick Profiles",summary:"One-tap templates for repetitive expenses — coffee, gym, fuel — saved and reorderable.",viewId:"profiles",steps:["Go to More → Quick Profiles and tap + to create a profile.","Enter a name, category, amount (or leave 0 to ask each time), and account.","Tap Save — the profile is now available via the + button → Quick.","Tap any profile chip to instantly log that expense.","If amount is 0, a prompt asks for the amount each time you use it.","Long-press a profile on the manage screen to drag and reorder."],tips:["Create profiles for daily habits: morning coffee, fuel top-up, grocery run.","Variable-amount profiles (amount=0) are great for expenses that change each time."],flow:[{e:"⚡",l:"Create"},{e:"💾",l:"Save"},{e:"🏠",l:"Home Chip"},{e:"👆",l:"Tap USE"},{e:"✅",l:"Logged!"}]},
  {id:"bills",emoji:"📅",title:"Bills & Reminders",summary:"Track upcoming bills, get alerts on Home, and mark them paid with one tap.",viewId:"bills",steps:["Go to More → Bills and tap + to add a recurring bill (rent, electricity, internet).","Set the amount, due date, and how far in advance to remind you.","Bills due within the next two weeks appear as an alert card on the Home screen.","Tap a bill on the Home alert to go to the Bills list.","Tap Mark Paid on the bill — it resets for the next cycle automatically.","Use the Bills screen to edit, delete, or view payment history."],tips:["Set a reminder of 3-5 days so you have time to arrange funds.","Recurring bills auto-advance their due date each time you mark them paid."],flow:[{e:"📅",l:"Add Bill"},{e:"🔔",l:"Reminder Set"},{e:"🏠",l:"Alert on Home"},{e:"✅",l:"Mark Paid"}]},
  {id:"goalsDebt",emoji:"🎯",title:"Goals & Debt",summary:"Set savings goals, link accounts, track progress, and log contributions easily.",viewId:"goals",steps:["Go to More → Goals and tap + to create a new savings goal or debt payoff target.","Enter a name, target amount, and optionally link it to a savings account.","Each time you save money toward the goal, tap the goal → Add Contribution.","The progress bar and percentage update immediately.","For debt goals, contributions reduce the outstanding balance shown.","View all goals and their progress from the Goals screen."],tips:["Linking a goal to an account lets the app show the account's balance as progress.","Small, regular contributions (even daily) compound faster than you think!"],flow:[{e:"🎯",l:"Create Goal"},{e:"🏦",l:"Link Account"},{e:"💰",l:"Contribute"},{e:"📈",l:"Progress"}]},
  {id:"recurring",emoji:"🔁",title:"Recurring Expenses & Savings",summary:"Set up automatic recurring expenses and savings — the app logs them for you on schedule.",viewId:"recurring",steps:["Go to More → Recurring and tap + to add a recurring expense.","Enter the amount, category, account, and frequency (daily/weekly/monthly).","Set the start date — the app logs the first entry on that date.","Each time the app opens, it checks if any recurring entries are due and logs them automatically.","You can edit or delete recurring entries from the Recurring screen at any time.","Logged recurring entries appear in your expense list like any other transaction.","For savings, tap + → Recurring savings: it moves money into a pot and is never counted as spending.","To save a share of each salary instead, open Savings → Salary split."],tips:["Use recurring for subscriptions, rent, EMIs, and any fixed regular expense.","The app catches up missed entries if you haven't opened it in a while."],flow:[{e:"🔁",l:"Add Recurring"},{e:"📅",l:"Set Schedule"},{e:"🤖",l:"Auto-logs"},{e:"✅",l:"In List"}]},
  {id:"stmtAnalyser",emoji:"📈",title:"Statement Analyser",summary:"Upload your bank CSV/PDF to find expenses you missed logging.",viewId:"stmtAnalyze",steps:["Download a CSV or statement from your bank's website or app.","Go to More → Statement Analyser and upload the file.","The app reads each transaction and tries to match it to your logged expenses.","Unmatched transactions are highlighted — these are expenses you may have missed.","Tap an unmatched entry to log it as a new expense directly.","Run this monthly to keep your records complete and accurate."],tips:["Most banks offer CSV export from their internet banking portal.","The analyser is a safety net — it doesn't replace real-time logging but catches gaps."],flow:[{e:"🏦",l:"Bank CSV"},{e:"📤",l:"Upload"},{e:"🔍",l:"Match"},{e:"➕",l:"Add Missing"}]},
  {id:"aiFeatures",emoji:"🤖",title:"AI Features",summary:"Chat to log expenses, scan bills from photos, and get AI-driven spending insights.",viewId:"chat",steps:["Open the AI Assistant (sparkle ✨ icon in the sidebar or Settings → AI Assistant).","Type naturally: 'I spent ₹450 on lunch at Zomato' — the AI extracts and logs it.","For bill scan, go to Settings → Snap a Bill, take or upload a receipt photo.","The AI reads the total, merchant, and date from the image and pre-fills the form.","For insights, go to More → AI Insights to get a plain-English analysis of your spending patterns.","Always review AI extractions before saving — amounts and categories can occasionally be off."],tips:["The AI works best with clear photos for bill scan — good lighting helps a lot.","You need to add an API key in Settings → AI Assistant for these features to work."],flow:[{e:"💬",l:"Chat"},{e:"📸",l:"Bill Scan"},{e:"🤖",l:"AI Reads"},{e:"✅",l:"Confirm"},{e:"💾",l:"Save"}]},
  {id:"backup",emoji:"💾",title:"Backup & Restore",summary:"Export your full data as JSON and import it on any device — never lose your records.",viewId:"backup",steps:["Go to Settings → Backup & Restore (or More → Backup).","Tap Download .json to save a full backup of all your expenses, accounts, cards, and bills.","Keep the file somewhere safe: cloud storage, email to yourself, or a USB drive.","To restore, open the Backup screen, tap Choose File, pick your backup JSON, and tap Restore.","You can also set auto-backup to download weekly or monthly automatically.","Before any major change or device switch, always make a fresh backup first."],tips:["The backup includes statement PDF files embedded inside the JSON — no data is lost.","On iOS you can AirDrop the backup file to a Mac for safekeeping."],flow:[{e:"⚙️",l:"Settings"},{e:"💾",l:"Backup"},{e:"📥",l:"Download"},{e:"🔒",l:"Store Safe"},{e:"📤",l:"Restore"}]},
  {id:"settings",emoji:"⚙️",title:"Settings",summary:"Customise currency, budget, month start day, theme, fonts, and notifications.",viewId:"settings",steps:["Tap the gear icon in the bottom nav to open Settings.","Set your Currency (top section) — this applies to all new entries going forward.","Enter your Budget and choose weekly/monthly/yearly period.","Set Month Starts On Day — e.g. 25 if your salary arrives on the 25th.","Choose a theme (Luxe, Navy, or Light) and number font to your liking.","Enable morning and evening notification reminders to stay on top of logging."],tips:["Tap Save at the top-right of Settings after making changes — they won't apply otherwise.","Font size can be changed to Small, Medium, or Large to suit your screen."],flow:[{e:"⚙️",l:"Open"},{e:"💱",l:"Currency"},{e:"💰",l:"Budget"},{e:"📅",l:"Month Day"},{e:"🎨",l:"Theme"}]},
];
function HelpFlowViz({flow}){return t("div",{style:{marginBottom:14,display:"flex",gap:6,flexWrap:"wrap",alignItems:"center"},children:flow.map((f,i)=>o("div",{key:i,style:{display:"flex",alignItems:"center",gap:6},children:[o("div",{style:{display:"flex",alignItems:"center",gap:5,padding:"5px 10px",background:c.sf2,borderRadius:20,border:`1px solid ${c.brs}`},children:[t("span",{style:{fontSize:15},children:f.e}),t("span",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,letterSpacing:.3,whiteSpace:"nowrap"},children:f.l})]}),i<flow.length-1&&t("span",{style:{color:c.tm,fontSize:12,fontWeight:600,flexShrink:0},children:"→"})]}))})}
function VideoTutCard({v}){return o("div",{style:{background:c.sfg,borderRadius:16,border:`1px solid ${c.brs}`,padding:"14px 12px",display:"flex",flexDirection:"column",gap:5},children:[t("div",{style:{width:"100%",height:52,borderRadius:10,background:c.sf2,display:"flex",alignItems:"center",justifyContent:"center",fontSize:26,marginBottom:4},children:v.emoji}),t("div",{style:{fontSize:12,fontWeight:600,color:c.tx,lineHeight:1.3},children:v.title}),t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac},children:v.duration}),t("div",{style:{fontSize:12,color:c.tm,lineHeight:1.4,flex:1},children:v.desc}),v.url?t("a",{href:v.url,target:"_blank",rel:"noopener noreferrer",style:{marginTop:6,padding:"7px 0",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:8,fontSize:12,fontWeight:700,textDecoration:"none",textAlign:"center",display:"block"},children:"▶  Watch"}):t("div",{style:{marginTop:6,padding:"6px 0",background:c.sf2,borderRadius:8,fontSize:12,fontFamily:'var(--nf)',color:c.tm,textAlign:"center"},children:"Coming soon"})]})}
function HelpCard({sec,onView}){const[open,sOpen]=useState(false);return o("div",{style:{background:c.sfg,borderRadius:18,border:`1px solid ${c.brs}`,overflow:"hidden",marginBottom:10},children:[o("button",{onClick:()=>sOpen(x=>!x),className:"w100 trc",style:{padding:"16px 18px",display:"flex",alignItems:"center",gap:12,background:"transparent",border:"none"},children:[t("span",{style:{fontSize:22,flexShrink:0},children:sec.emoji}),o("div",{style:{flex:1,textAlign:"left"},children:[t("div",{style:{fontWeight:600,fontSize:14,color:c.tx,lineHeight:1.2},children:sec.title}),t("div",{style:{fontSize:12,color:c.tm,marginTop:3,lineHeight:1.4},children:sec.summary})]}),t("span",{style:{color:c.tm,fontSize:16,flexShrink:0,transition:"transform 200ms",transform:open?"rotate(90deg)":"none"},children:"›"})]}),open&&o("div",{style:{padding:"0 18px 18px",borderTop:`1px solid ${c.brs}`,paddingTop:14},children:[sec.flow&&t(HelpFlowViz,{flow:sec.flow}),o("ol",{style:{margin:"0 0 12px 0",paddingLeft:20,display:"flex",flexDirection:"column",gap:6},children:sec.steps.map((s,i)=>t("li",{key:i,style:{fontSize:13,color:c.td,lineHeight:1.5},children:s}))}),sec.tips&&sec.tips.length>0&&o("div",{style:{background:c.ac+"15",border:`1px solid ${c.ac}30`,borderRadius:12,padding:"10px 14px",marginBottom:12},children:[t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.ac,marginBottom:6},children:"Tips"}),o("ul",{style:{margin:0,paddingLeft:18,display:"flex",flexDirection:"column",gap:4},children:sec.tips.map((tip,i)=>t("li",{key:i,style:{fontSize:12,color:c.td,lineHeight:1.45},children:tip}))})]}),sec.viewId&&t("button",{onClick:()=>onView&&onView(sec.viewId),className:"act95 trt",style:{padding:"9px 16px",background:c.ac,color:(c.onAc||"#0a0a0a"),borderRadius:10,fontSize:12,fontWeight:600,border:"none"},children:"Go there →"})]})]})}
function HelpCenter({onClose,onView,onTour}){const[q,sQ]=useState("");const filtered=q.trim()?HELP_SECTIONS.filter(s=>s.title.toLowerCase().includes(q.toLowerCase())||s.summary.toLowerCase().includes(q.toLowerCase())||s.steps.some(st=>st.toLowerCase().includes(q.toLowerCase()))):HELP_SECTIONS;return o("div",{style:{padding:`8px ${GUT}px 48px`},className:"st",children:[t(SH,{title:t("em",{children:"How to use"}),onBack:onClose}),t("div",{style:{padding:"10px 0 16px"},children:t("button",{onClick:()=>onTour&&onTour(),className:"w100 act95 trt",style:{padding:"12px 18px",background:`linear-gradient(135deg,${c.ac}22,${c.sfg})`,border:`1px solid ${c.ac}40`,borderRadius:14,fontSize:14,fontWeight:600,color:c.ac,display:"flex",alignItems:"center",justifyContent:"center",gap:8,marginBottom:12},children:"✨ Take the tour →"})}),o("div",{style:{display:"flex",alignItems:"center",gap:8,background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,padding:"10px 14px",marginBottom:16},children:[t("span",{style:{color:c.tm,fontSize:14},children:"🔍"}),t("input",{value:q,onChange:e=>sQ(e.target.value),placeholder:"Search help topics…",style:{flex:1,background:"transparent",border:"none",outline:"none",color:c.tx,fontSize:14,fontFamily:"var(--tf)"}})]})  ,!q&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:"Video tutorials"}),!q&&o("div",{style:{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:20},children:VIDEO_TUTORIALS.map(v=>t(VideoTutCard,{key:v.id,v}))}),filtered.length>0&&t("div",{style:{fontFamily:'var(--nf)',fontSize:12,color:c.tm,marginBottom:10},children:q?"Results":"Guides"}),t("div",{children:filtered.map(sec=>t(HelpCard,{key:sec.id,sec,onView}))})]})}


// === GUIDED TOUR ===
const TOUR_SLIDES=[
  {emoji:"🎉",title:"Welcome to Premium Daily Tracker",body:"Your all-in-one personal finance companion. Track every rupee, manage cards, set goals, and get AI-powered insights — all in one place. Let's take a quick tour so you're ready to go!"},
  {emoji:"🏠",title:"Home Screen",body:"The Home screen shows your Budget Block (how much you've spent vs your budget), your safe-to-spend amount for today, and recent transactions. Quick action cards for Smart Paste and Cards are always at hand."},
  {emoji:"➕",title:"Adding Expenses",body:"Tap the + button in the bottom nav to add a transaction. Choose Add for a manual entry, or the Smart Paste card to extract details from a copied SMS. Quick Profile chips let you log repeat expenses in a single tap."},
  {emoji:"🏦",title:"Accounts & Cards",body:"Track multiple bank accounts and credit cards separately. Bank accounts show running balances. Credit cards are tracked with billing cycle awareness — so you always know your outstanding balance and due date."},
  {emoji:"📊",title:"Budget Tracker",body:"The Budget Tracker (More menu) shows month-by-month over/under budget history. The SPENT VIA section breaks down spending by card and account. Log credit card bill payments inline without leaving the screen."},
  {emoji:"⚡",title:"Quick Profiles",body:"Create one-tap expense templates for things you buy regularly — morning coffee, fuel, groceries. Tap a profile chip on Home to log instantly. Set amount to 0 and it'll ask you each time. Drag to reorder profiles in the manage screen."},
  {emoji:"🤖",title:"Smart Features",body:"Smart Paste extracts expense details from any SMS or notification text. Bill Scan reads totals from receipt photos using AI. The AI Assistant lets you log expenses by chatting naturally: 'I paid ₹350 for dinner at Paradise'."},
  {emoji:"💾",title:"Backup & Safety",body:"Always back up before clearing data or switching devices. Go to Settings → Backup & Restore to download a full JSON export. The file includes all expenses, accounts, cards, statements, and bills. Restore it any time on any device."},
];
function GuidedTour({ onDone, force }) {
  const stored = parseInt(localStorage.getItem("helpTourStep") || "0", 10);
  const [step, sStep] = useState(stored);
  const done = !force && localStorage.getItem("helpTourDone") === "1";
  if (done && !force) {
    onDone && onDone();
    return null;
  }
  const sl = TOUR_SLIDES[step];
  const next = () => {
    if (step < TOUR_SLIDES.length - 1) {
      const ns = step + 1;
      localStorage.setItem("helpTourStep", ns);
      sStep(ns);
    } else {
      localStorage.setItem("helpTourDone", "1");
      localStorage.removeItem("helpTourStep");
      onDone && onDone();
    }
  };
  const prev = () => {
    if (step > 0) {
      const ns = step - 1;
      localStorage.setItem("helpTourStep", ns);
      sStep(ns);
    }
  };
  const skip = () => {
    localStorage.setItem("helpTourDone", "1");
    localStorage.removeItem("helpTourStep");
    onDone && onDone();
  };
  return o(
    "div",
    {
      style: {
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        background: "rgba(0,0,0,0.88)",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        padding: "0 24px"
      }
    },
    [
      t("button", {
        onClick: skip,
        style: {
          position: "absolute",
          top: "max(max(env(safe-area-inset-top),var(--sat-fb,0px)),16px)",
          right: 20,
          background: "transparent",
          border: "none",
          color: "rgba(255,255,255,0.55)",
          fontSize: 13,
          fontFamily: "var(--nf)",
          cursor: "pointer"
        },
        children: "Skip tour"
      }),
      o(
        "div",
        {
          style: {
            width: "100%",
            maxWidth: 400,
            background: c.sfg,
            borderRadius: 24,
            padding: "36px 28px",
            border: `1px solid ${c.brs}`,
            boxShadow: "0 24px 64px rgba(0,0,0,.7)",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            textAlign: "center"
          }
        },
        [
          t("div", { style: { fontSize: 64, lineHeight: 1, marginBottom: 20 }, children: sl.emoji }),
          t("div", {
            style: {
              fontFamily: c.hf,
              fontWeight: 700,
              fontSize: 22,
              color: c.tx,
              marginBottom: 12,
              lineHeight: 1.2
            },
            children: sl.title
          }),
          t("div", {
            style: { fontSize: 14, color: c.td, lineHeight: 1.6, marginBottom: 28 },
            children: sl.body
          }),
          o(
            "div",
            { style: { display: "flex", gap: 5, marginBottom: 28 } },
            TOUR_SLIDES.map((_, i) =>
              t("div", {
                key: i,
                style: {
                  width: i === step ? 20 : 7,
                  height: 7,
                  borderRadius: 4,
                  background: i === step ? c.ac : c.sf2,
                  transition: "all 200ms"
                }
              })
            )
          ),
          o("div", { style: { display: "flex", gap: 10, width: "100%" } }, [
            step > 0 &&
              t("button", {
                onClick: prev,
                className: "act95 tr",
                style: {
                  flex: 1,
                  padding: "13px 0",
                  background: c.sf2,
                  border: `1px solid ${c.brs}`,
                  borderRadius: 12,
                  fontSize: 14,
                  color: c.tx
                },
                children: "← Prev"
              }),
            t("button", {
              onClick: next,
              className: "act95 tr",
              style: {
                flex: step > 0 ? 1 : undefined,
                width: step === 0 ? "100%" : undefined,
                padding: "13px 0",
                background: c.ac,
                color: c.onAc || "#0a0a0a",
                borderRadius: 12,
                fontSize: 14,
                fontWeight: 700,
                border: "none"
              },
              children: step === TOUR_SLIDES.length - 1 ? "Done ✓" : "Next →"
            })
          ])
        ]
      )
    ]
  );
}

// === WELCOME CARD (Phase 5A) ===
/* Home → Review: entries read by AI/OCR that you haven't confirmed yet (rv:0). */
const _SRC_LBL={statement:"Statement","bill-scan":"Bill scan",receipt_scan:"Receipt scan",multi_photo_scan:"Multi-scan",grocery:"Grocery receipt",sms:"SMS paste",upi:"UPI receipt",chat:"AI chat",voice:"Voice","payslip-scan":"Payslip scan"};
function ReviewCard({data,persist,onTx}){const list=useMemo(()=>(data.expenses||[]).filter(e=>e&&e.rv===0).sort((a,b)=>b.date-a.date),[data.expenses]);const[open,sOpen]=useState(false);
if(!list.length||!persist)return null;
const mark=ids=>{const set=new Set(ids);persist({expenses:data.expenses.map(e=>e&&set.has(e.id)?{...e,rv:1}:e)})};
const cu=data.currency||"₹";
return o(Fragment,{children:[
 o("button",{onClick:()=>sOpen(true),className:"w100 f ia act98 trt",style:{gap:12,margin:"0 0 16px",padding:"14px 16px",background:c.sfg,border:`1px solid ${(c.gd||c.ac)}55`,borderRadius:16,color:"inherit",textAlign:"left"},children:[
  t("span",{style:{fontSize:20},children:"🔎"}),
  o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:14,fontWeight:600,color:c.tx},children:list.length+" "+(list.length===1?"entry needs":"entries need")+" a look"}),t("div",{style:{fontSize:12,color:c.td,marginTop:2},children:"Read by AI or OCR — confirm the amount and category"})]}),
  t("span",{style:{color:c.ac,fontSize:16},children:"›"})]}),
 open&&t(Sht,{onClose:()=>sOpen(false),children:o(Fragment,{children:[
  t("div",{style:{fontFamily:c.hf,fontSize:22,color:c.tx},children:"Review entries"}),
  t("div",{style:{fontSize:12.5,color:c.td,margin:"4px 0 12px",lineHeight:1.45},children:"These were filled in from a scan, receipt, SMS, statement or AI chat. Open one to fix it, or tap Looks right."}),
  t("div",{style:{maxHeight:"55vh",overflowY:"auto"},children:list.map((e,i)=>{const cat=co(e.category);return o("div",{key:e.id,className:"f ia",style:{gap:10,padding:"10px 0",borderTop:i?`1px solid ${c.brs}`:"none"},children:[
   t("span",{style:{fontSize:18,flexShrink:0},children:cat.emoji}),
   o("button",{onClick:()=>{sOpen(false);onTx&&onTx(e)},className:"f1 minw0 act99",style:{background:"transparent",border:"none",color:"inherit",textAlign:"left",padding:0},children:[t("div",{className:"tru",style:{fontSize:13.5,color:c.tx},children:e.merchant||e.payee||cat.label}),t("div",{style:{fontSize:12,color:c.tm,marginTop:2},children:[cat.label,new Date(e.date).toLocaleDateString("en-GB",{day:"numeric",month:"short"}),_SRC_LBL[e.source]||e.source].filter(Boolean).join(" · ")})]}),
   t("span",{style:{fontFamily:'var(--nf)',fontSize:13,color:e.type==="income"?c.mt:c.tx,flexShrink:0},children:fm(e.amount,cu)}),
   t("button",{onClick:()=>mark([e.id]),"aria-label":"Looks right",title:"Looks right",className:"act95 tr",style:{flexShrink:0,padding:"6px 10px",background:c.sf2,border:`1px solid ${c.mt}66`,borderRadius:999,fontSize:12,color:c.mt,fontWeight:600},children:"✓"})]})})}),
  o("div",{className:"g g2",style:{gap:8,marginTop:16},children:[t("button",{onClick:()=>sOpen(false),className:"act95 trt",style:{padding:"13px 0",background:c.sf2,border:`1px solid ${c.brs}`,borderRadius:12,color:c.tx,fontSize:14},children:"Later"}),
   t("button",{onClick:()=>{mark(list.map(e=>e.id));sOpen(false)},className:"act95 trt",style:{padding:"13px 0",background:c.mt,border:"none",borderRadius:12,color:"#0a0a0a",fontWeight:600,fontSize:14},children:"All look right"})]})]})})]})}
/* First-run offer to restore a backup, shown while the app has no entries (new phone or reinstall). */
const _lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
const _lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
function RestoreOfferCard({onRestore,onDismiss}){return o("div",{style:{margin:"0 0 16px",background:c.sfg,borderRadius:20,border:`1px solid ${c.mt}40`,padding:"16px 18px",position:"relative"},children:[
 t("button",{onClick:onDismiss,"aria-label":"Dismiss",style:{position:"absolute",top:10,right:12,background:"transparent",border:"none",color:c.tm,fontSize:16,lineHeight:1,padding:4},children:"×"}),
 t("div",{style:{fontFamily:c.hf,fontWeight:700,fontSize:16,color:c.tx,marginBottom:4,paddingRight:24},children:"📲 New phone or reinstalled?"}),
 t("div",{style:{fontSize:12,color:c.td,marginBottom:12,lineHeight:1.45},children:"Bring back everything from your backup .json file (save it from Google Drive to Files first if it's there) before you start adding entries."}),
 o("div",{className:"f",style:{gap:8},children:[
  t("button",{onClick:onRestore,className:"f1 act98 tr",style:{padding:"11px 0",background:c.mt,color:"#0a0a0a",border:"none",borderRadius:11,fontWeight:600,fontSize:13},children:"Restore from backup"}),
  t("button",{onClick:onDismiss,className:"act98 tr",style:{padding:"11px 14px",background:c.sf2,color:c.td,border:`1px solid ${c.brs}`,borderRadius:11,fontSize:13},children:"Start fresh"})]})]})}
function WelcomeCard({ onView, onTour, onDismiss }) {
  return o(
    "div",
    {
      style: {
        margin: "0 0 16px",
        background: `linear-gradient(135deg,${c.ac}18 0%,${c.sfg} 100%)`,
        borderRadius: 20,
        border: `1px solid ${c.ac}35`,
        padding: "18px 18px 14px",
        position: "relative"
      }
    },
    [
      t("button", {
        onClick: onDismiss,
        style: {
          position: "absolute",
          top: 12,
          right: 12,
          background: "transparent",
          border: "none",
          color: c.tm,
          fontSize: 16,
          lineHeight: 1,
          padding: 4
        },
        children: "×"
      }),
      o("div", { style: { marginBottom: 14 } }, [
        t("div", {
          style: { fontFamily: c.hf, fontWeight: 700, fontSize: 17, color: c.tx, marginBottom: 4 },
          children: "👋 Welcome! Let's get you set up"
        }),
        t("div", {
          style: { fontSize: 12, color: c.tm },
          children: "Complete these steps to start tracking your finances."
        })
      ]),
      o("div", { style: { display: "flex", flexDirection: "column", gap: 1 } }, [
        o(
          "button",
          {
            onClick: () => onView("accounts"),
            className: "w100 trc act99",
            style: {
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 0",
              background: "transparent",
              border: "none",
              borderBottom: `1px solid ${c.brs}`
            }
          },
          [
            t("span", { style: { fontSize: 18, flexShrink: 0 }, children: "🏦" }),
            t("div", { style: { flex: 1, textAlign: "left" } }, [
              t("div", {
                style: { fontSize: 14, fontWeight: 500, color: c.tx },
                children: "Add your first account"
              }),
              t("div", { style: { fontSize: 12, color: c.tm }, children: "Bank account or wallet" })
            ]),
            t("span", { style: { color: c.ac, fontSize: 16 }, children: "›" })
          ]
        ),
        o(
          "button",
          {
            onClick: () => onView("settings"),
            className: "w100 trc act99",
            style: {
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 0",
              background: "transparent",
              border: "none",
              borderBottom: `1px solid ${c.brs}`
            }
          },
          [
            t("span", { style: { fontSize: 18, flexShrink: 0 }, children: "💰" }),
            t("div", { style: { flex: 1, textAlign: "left" } }, [
              t("div", {
                style: { fontSize: 14, fontWeight: 500, color: c.tx },
                children: "Set a monthly budget"
              }),
              t("div", { style: { fontSize: 12, color: c.tm }, children: "Track how much you've spent" })
            ]),
            t("span", { style: { color: c.ac, fontSize: 16 }, children: "›" })
          ]
        ),
        o(
          "button",
          {
            onClick: onTour,
            className: "w100 trc act99",
            style: {
              display: "flex",
              alignItems: "center",
              gap: 12,
              padding: "11px 0",
              background: "transparent",
              border: "none"
            }
          },
          [
            t("span", { style: { fontSize: 18, flexShrink: 0 }, children: "✨" }),
            t("div", { style: { flex: 1, textAlign: "left" } }, [
              t("div", {
                style: { fontSize: 14, fontWeight: 500, color: c.tx },
                children: "Take the quick tour"
              }),
              t("div", {
                style: { fontSize: 12, color: c.tm },
                children: "Learn all features in 2 minutes"
              })
            ]),
            t("span", { style: { color: c.ac, fontSize: 16 }, children: "›" })
          ]
        )
      ])
    ]
  );
}


