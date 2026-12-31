function App(){
  // Real, live viewport height in px, not a CSS dvh string. dvh support and
  // its recalc timing vary enough across mobile browsers/WebViews that the
  // root container could come up short of the true viewport. window.innerHeight
  // always reflects the actual rendered viewport, so it can't undershoot the
  // way dvh sometimes does. The bottom nav is pinned with position:fixed
  // (see .nav-bar), so it always sits flush at the true viewport edge
  // regardless of any residual imprecision here.
  const[vpH,setVpH]=useState(()=>typeof window!=="undefined"?window.innerHeight:800);
  const[vpW,setVpW]=useState(()=>typeof window!=="undefined"?window.innerWidth:400);
  useEffect(()=>{
    // Take the largest of three independent measurements rather than trusting
    // any single one -- on some mobile browsers innerHeight/visualViewport can
    // under-report right after load, before the chrome (toolbar, home
    // indicator) has finished settling. Re-measure a few times after mount to
    // catch that late settling, since a single resize listener can miss it.
    const measure=()=>Math.max(window.innerHeight||0,window.visualViewport?.height||0,document.documentElement.clientHeight||0);
    const measureW=()=>Math.max(window.innerWidth||0,window.visualViewport?.width||0,document.documentElement.clientWidth||0);
    const upd=()=>{const x=iosBottomBand();document.documentElement.style.setProperty("--vp-x",x+"px");setVpH(measure()+x);setVpW(measureW())};
    upd();
    const timers=[120,500,1200].map(ms=>setTimeout(upd,ms));
    window.addEventListener("resize",upd);
    window.addEventListener("orientationchange",upd);
    window.visualViewport?.addEventListener("resize",upd);
    return()=>{timers.forEach(clearTimeout);window.removeEventListener("resize",upd);window.removeEventListener("orientationchange",upd);window.visualViewport?.removeEventListener("resize",upd)};
  },[]);
  const[v,sV]=useState("home");
  useEffect(()=>{bselSet([])},[v]);
  const navFromRef=useRef("home");
  const thrFromRef=useRef("home");
  const[grocEd,sGrocEd]=useState(null);
  const scrollRef=useRef(null);
  const[d,sD]=useState({expenses:[],recurring:[],accounts:[DA],profiles:[],cards:[],bills:[],goals:[],budgetLoans:[],ledger:[],categoryBudgets:{},customExpenseCategories:[],customIncomeCategories:[],categoryOverrides:{},categoryOrder:{expense:[],income:[]},financeProfile:null,budget:null,budgetPeriod:"monthly",currency:"₹",monthStartDay:1,fontSize:"medium",loading:true,investmentPlans:[],investments:[],planThreshold:null,monthEndRule:null,monthlyRestrictionLogs:[],reminderEnabled:false,reminderTime:"21:00",rules:[],backupFreq:"off",backupGDrive:false,lastBackupAt:0,threads:[],threadGroups:[],wealthStmt:{},groceryPlan:{staples:[],lists:{}},loanTracker:[],goalInvest:[],bankStmts:[],zjournal:null,netWorthSnapshots:[],savingsPots:[],savingsAuto:null,savingsTarget:null,myQuotes:[],favLessons:[]});
  const dRef=useRef(null);dRef.current=d;
  const[atx,sAtx]=useState(null);const[reimbPrompt,sReimbPrompt]=useState(null);const[reimbT,sReimbT]=useState(null);const[refT,sRefT]=useState(null);
  // Editing a savings movement / a plain transfer -- both have their own editor,
  // because the generic one only speaks "income" and "expense".
  const[savEdit,sSavEdit]=useState(null);const[splitPay,sSplitPay]=useState(null);const[eXfer,sEXfer]=useState(null);const[mvPreset,sMvPreset]=useState(null);
  const[ed,sEd]=useState(null);
  const[eCa,sECa]=useState(null);
  const[eBi,sEBi]=useState(null);
  const[eGo,sEGo]=useState(null);
  const[eInv,sEInv]=useState(null);
  const[eAcc,sEAcc]=useState(null);
  const[eRec,sERec]=useState(null);const[recPre,sRecPre]=useState(null);const[eProf,sEProf]=useState(null);const[profToUse,sProfToUse]=useState(null);const[showQPicker,sShowQPicker]=useState(false);const[profPreset,sProfPreset]=useState(null);
  const[cdId,sCdId]=useState(null);const cdFromRef=useRef("cards");
  const[adId,sAdId]=useState(null);
  const[thId,sThId]=useState(null);
  const[eTh,sETh]=useState(null);
  const[notice,sNotice]=useState(null);const[upiPill,sUpiPill]=useState(false);
  const[showTour,sShowTour]=useState(false);
  const[sbar,sSbar]=useState(false);const[sbFocus,sSbFocus]=useState(null);
  const[flt,sFlt]=useState(null);
  const[theme,setTheme]=useState(()=>{const t2=localStorage.getItem("etp-theme");return THEMES[t2]?t2:"auroraDark"});
  const themeC=THEMES[theme]||auroraDarkC;
  const isDark=themeC.dk;
  const[users,setUsers]=useState([]);
  const[activeUser,setActiveUser]=useState(null);
  setPalette(themeC);
  const THEME_CYCLE={auroraDark:"aurora",aurora:"dark",dark:"navy",navy:"slate",slate:"light",light:"snow",snow:"parchment",parchment:"studio",studio:"studioDark",studioDark:"auroraDark"};
  const THEME_BG={auroraDark:"#0B0D1A",aurora:"#EEF1F8",dark:"#1B1B1D",navy:"#0F1117",slate:"#1E2328",light:"#EDEAE2",snow:"#0B0A0C",parchment:"#E8DFC8",studio:"#FFFFFF",studioDark:"#000000"};
  const applyTheme=(next)=>{setTheme(next);const nc=THEMES[next]||auroraDarkC;setPalette(nc);localStorage.setItem("etp-theme",next);document.documentElement.style.background=THEME_BG[next];document.body.style.background=THEME_BG[next];document.body.style.color=nc.tx;document.body.dataset.theme=next;paintNavVars(nc,next);document.querySelector('meta[name="theme-color"]')?.setAttribute("content",THEME_BG[next])};
  const toggleTheme=()=>applyTheme(THEME_CYCLE[theme]);
  // Covers first paint and any theme change (including restore from storage),
  // so the nav vars are never left describing the previous theme.
  // `color` matters as much as `background` here: bottom sheets render through a
  // portal into <body>, outside #app-shell -- which is the only element that used
  // to set `color:c.tx`. Any sheet text without an explicit colour therefore fell
  // back to the UA default (black) and vanished on Luxe/Slate/Navy. Painting the
  // theme's text colour onto <body> makes the portal inherit it like the rest of
  // the app does.
  useEffect(()=>{document.body.dataset.theme=theme;document.documentElement.style.background=THEME_BG[theme];document.body.style.background=THEME_BG[theme];document.body.style.color=themeC.tx;try{document.querySelector('meta[name="theme-color"]').setAttribute("content",THEME_BG[theme])}catch(e){}paintNavVars(themeC,theme)},[theme]);

  // Screen-transition direction. Moving right along the tab order slides the
  // incoming screen in from the right; anything that isn't a tab-to-tab move
  // (drill-downs, editors) just fades up instead of implying a sideways step.
  const vwPrev=useRef(v);
  let vwCls="fi";
  {const a=NAV_ORDER.indexOf(vwPrev.current),b=NAV_ORDER.indexOf(v);
   if(a>=0&&b>=0&&a!==b)vwCls=b>a?"vw-r":"vw-l";}
  useEffect(()=>{vwPrev.current=v},[v]);
  // Leaving the transfer screen any other way than save/cancel (bottom nav, say)
  // must not leave the edit target armed for the next plain "Transfer" tap.
  useEffect(()=>{if(v!=="transfer")sEXfer(null)},[v]);

  useEffect(()=>{(async()=>{
  let usrs=[];
  try{const ug=await window.storage.get(KU);if(ug)usrs=JSON.parse(ug.value)}catch{}
  let auid=localStorage.getItem(KAU);
  if(usrs.length===0){
    const du={id:"u_"+uid(),name:"Default",emoji:"👤",createdAt:Date.now()};
    usrs=[du];auid=du.id;
    try{const old=await window.storage.get(KS);if(old)await window.storage.set("etp-data-"+du.id,old.value)}catch{}
    await window.storage.set(KU,JSON.stringify(usrs));localStorage.setItem(KAU,auid);
  } else if(!auid||!usrs.find(u=>u.id===auid)){auid=usrs[0].id;localStorage.setItem(KAU,auid)}
  const cu=usrs.find(u=>u.id===auid)||usrs[0];
  setUsers(usrs);setActiveUser(cu);
  const dk="etp-data-"+cu.id;
  let i={expenses:[],recurring:[],accounts:[DA],profiles:[],cards:[],cardStatements:[],bills:[],goals:[],budgetLoans:[],ledger:[],categoryBudgets:{},customExpenseCategories:[],customIncomeCategories:[],categoryOverrides:{},categoryOrder:{expense:[],income:[]},financeProfile:null,budget:null,budgetPeriod:"monthly",currency:"₹",monthStartDay:1,upcomingExpenses:[],alertThreshold:null,thresholdRules:[],expensePlans:[],investmentPlans:[],investments:[],planThreshold:null,monthEndRule:null,monthlyRestrictionLogs:[],openingBalances:[],reminderEnabled:false,reminderTime:"21:00",rules:[],backupFreq:"off",backupGDrive:false,lastBackupAt:0,merchantRules:{},debtPlan:null,homeShortcuts:null,homeGroups:null,las:null,varExpensePlans:{},varIncomePlans:{},varSavingsPlans:{},advStats:{},calculators:{},groceryCategories:GROC_CATS_DEFAULT,grocerySubDefaults:{},groceryStores:[],groceryDefaultStore:"",priceWatch:PW_DEFAULT,threads:[],threadGroups:[],wealthStmt:{},groceryPlan:{staples:[],lists:{}},loanTracker:[],goalInvest:[],bankStmts:[],zjournal:null,netWorthSnapshots:[],savingsPots:[],savingsAuto:null,savingsTarget:null,myQuotes:[],favLessons:[],summary:{}};
  try{const g=await window.storage.get(dk);if(g){const p=JSON.parse(g.value);i = {
    ...i,
    expenses: p.expenses || [],
    recurring: p.recurring || [],
    accounts: p.accounts && p.accounts.length ? p.accounts : [DA],
    profiles: p.profiles || [],
    cards: p.cards || [],
    cardStatements: p.cardStatements || [],
    bills: p.bills || [],
    goals: p.goals || [],
    budgetLoans: p.budgetLoans || [],
    ledger: p.ledger || [],
    categoryBudgets: p.categoryBudgets || {},
    customExpenseCategories: p.customExpenseCategories || [],
    customIncomeCategories: p.customIncomeCategories || [],
    categoryOverrides: p.categoryOverrides || {},
    categoryOrder: p.categoryOrder || { expense: [], income: [] },
    financeProfile: p.financeProfile || null,
    budget: p.budget ?? null,
    budgetPeriod: p.budgetPeriod || "monthly",
    currency: p.currency || "₹",
    monthStartDay: p.monthStartDay || 1,
    fontSize: p.fontSize || "medium",
    fontPrefs: p.fontPrefs || null,
    upcomingExpenses: p.upcomingExpenses || [],
    alertThreshold: p.alertThreshold ?? null,
    thresholdRules: p.thresholdRules || [],
    expensePlans: p.expensePlans || [],
    investmentPlans: p.investmentPlans || [],
    investments: p.investments || [],
    planThreshold: p.planThreshold ?? null,
    monthEndRule: p.monthEndRule || null,
    monthlyRestrictionLogs: p.monthlyRestrictionLogs || [],
    openingBalances: p.openingBalances || [],
    reminderEnabled: p.reminderEnabled || false,
    reminderTime: p.reminderTime || "21:00",
    morningEnabled: p.morningEnabled || false,
    morningTime: p.morningTime || "08:00",
    eveningEnabled: p.eveningEnabled ?? (p.reminderEnabled || false),
    eveningTime: p.eveningTime || p.reminderTime || "21:00",
    rules: p.rules || [],
    backupFreq: p.backupFreq || "off",
    backupGDrive: p.backupGDrive || false,
    lastBackupAt: p.lastBackupAt || 0,
    merchantRules: p.merchantRules || {},
    debtPlan: p.debtPlan || null,
    homeShortcuts: p.homeShortcuts || null,
    homeGroups: p.homeGroups || null,
    las: p.las || null,
    varExpensePlans: p.varExpensePlans || {},
    varIncomePlans: p.varIncomePlans || {},
    varSavingsPlans: p.varSavingsPlans || {},
    advStats: p.advStats || {},
    calculators: p.calculators || {},
    incomeTracker: p.incomeTracker || {},
    payslips: p.payslips || PS0,
    groceryCategories: p.groceryCategories || GROC_CATS_DEFAULT,
    grocerySubDefaults: p.grocerySubDefaults || {},
    groceryStores: p.groceryStores || [],
    groceryDefaultStore: p.groceryDefaultStore || "",
    priceWatch: p.priceWatch || PW_DEFAULT,
    threads: p.threads || [],
    threadGroups: p.threadGroups || [],
    wealthStmt: p.wealthStmt || {},
    groceryPlan: p.groceryPlan || { staples: [], lists: {} },
    loanTracker: p.loanTracker || [],
    goalInvest: p.goalInvest || [],
    bankStmts: p.bankStmts || [],
    zjournal: p.zjournal || null,
    netWorthSnapshots: p.netWorthSnapshots || [],
    savingsPots: p.savingsPots || [],
    savingsAuto: p.savingsAuto || null,
    savingsTarget: p.savingsTarget ?? null,
    myQuotes: p.myQuotes || [],
    favLessons: p.favLessons || [],
    summary: p.summary || {}
  };_custCE=i.customExpenseCategories||[];_custCI=i.customIncomeCategories||[];_catOv=i.categoryOverrides||{};_rowPrefs=(i.calculators||{}).rowPrefs||null;_catOrder=i.categoryOrder||{expense:[],income:[]};_grocCats=i.groceryCategories||GROC_CATS_DEFAULT;
  if(i.currency==="₹"){i.accounts=i.accounts.map(a=>a.currency==="$"?{...a,currency:"₹"}:a);const accMap=Object.fromEntries(i.accounts.map(a=>[a.id,a]));i.expenses=i.expenses.map(e=>e.currency==="$"?{...e,currency:accMap[e.accountId]?.currency||i.currency}:e)}
  }}catch(e){console.error("load",e)}
  // Backfill stmtChecked onto every pre-existing statement import: the flag was added after this
  // app already had users with STMT-tagged expenses, so those rows never got it and the blue tick
  // never appeared on them no matter how many times a fresh compare was run. source==="statement"
  // already means "this came from a bank/card statement" by definition, so it's safe to just set
  // the flag here unconditionally on every load -- a no-op once every row already carries it.
  i.expenses=i.expenses.map(e=>e.source==="statement"&&!e.stmtChecked?{...e,stmtChecked:true}:e);
  recMigrateAuto(i);_recSkip=recSkips(i);i.expenses=_dedupeRec(i.expenses);if(i.recurring.length>0){const{newExpenses,updatedRecurring}=pr(i.recurring,i.expenses);if(newExpenses.length>0){i.expenses=[...newExpenses,...i.expenses].sort((a,b)=>b.date-a.date);i.recurring=updatedRecurring}}
  Object.assign(i,savAutoRun(i)||{});
  if((i.investments||[]).length>0){const r=psip(i.investments);if(r.changed)i.investments=r.investments}
  // Migrate legacy inline photo attachments (base64 in localStorage) into IndexedDB — inline photos blow the ~5MB localStorage quota and silently lose data.
  try{if(i.expenses.some(e=>e&&e.photos&&e.photos.some(p=>p&&p.data))){const migrated=[];for(const e of i.expenses){if(e&&e.photos&&e.photos.some(p=>p&&p.data)){const nps=[];for(const p of e.photos){if(p&&p.data){try{await idbPutFile(String(p.id),_dataUrlToBlob(p.data));nps.push({id:p.id,name:p.name||null})}catch(err){nps.push(p)}}else nps.push(p)}migrated.push({...e,photos:nps})}else migrated.push(e)}i.expenses=migrated}}catch(e){}
  // Migrate legacy single-photo lending entries (raw base64 string) into the multi-photo array format, then move any inline data into IndexedDB like expense photos.
  try{
    const needsLegacy=(i.ledger||[]).some(p2=>(p2.photo&&typeof p2.photo==="string")||(p2.entries||[]).some(en=>typeof en.photo==="string"));
    const needsIdb=(i.ledger||[]).some(p2=>(p2.photo&&p2.photo.data)||(p2.entries||[]).some(en=>(en.photos||[]).some(p=>p&&p.data)));
    if(needsLegacy||needsIdb){
      const movePhoto=async p=>{if(!p)return null;if(p&&p.data){try{await idbPutFile(String(p.id),_dataUrlToBlob(p.data));return{id:p.id,name:p.name||null}}catch(err){return p}}return p};
      const out=[];
      for(const p2 of (i.ledger||[])){
        let person={...p2};
        if(typeof person.photo==="string"){person.photo=await movePhoto({id:"lgcy_"+person.id,data:person.photo})}
        else if(person.photo&&person.photo.data){person.photo=await movePhoto(person.photo)}
        const entries=[];
        for(const en of (person.entries||[])){
          let e2={...en};
          if(typeof e2.photo==="string"){e2.photos=[await movePhoto({id:"lgcy_"+e2.id,data:e2.photo})];delete e2.photo}
          else{if("photo" in e2)delete e2.photo;if(e2.photos&&e2.photos.some(p=>p&&p.data)){e2.photos=await Promise.all(e2.photos.map(movePhoto))}}
          entries.push(e2);
        }
        person.entries=entries;out.push(person);
      }
      i.ledger=out;
    }
  }catch(e){}
  i=_normMoney(i);
  sD({...i,loading:false});
  try{await window.storage.set(dk,JSON.stringify(strip(i)))}catch{}
})()},[]);

  const strip = x => ({
    expenses: x.expenses,
    recurring: x.recurring,
    accounts: x.accounts,
    profiles: x.profiles,
    cards: x.cards || [],
    cardStatements: x.cardStatements || [],
    bills: x.bills || [],
    goals: x.goals || [],
    budgetLoans: x.budgetLoans || [],
    ledger: x.ledger || [],
    categoryBudgets: x.categoryBudgets || {},
    monthlyRestrictionLogs: x.monthlyRestrictionLogs || [],
    openingBalances: x.openingBalances || [],
    customExpenseCategories: x.customExpenseCategories || [],
    customIncomeCategories: x.customIncomeCategories || [],
    categoryOverrides: x.categoryOverrides || {},
    categoryOrder: x.categoryOrder || { expense: [], income: [] },
    financeProfile: x.financeProfile || null,
    budget: x.budget,
    budgetPeriod: x.budgetPeriod,
    currency: x.currency,
    monthStartDay: x.monthStartDay,
    fontSize: x.fontSize || "medium",
    fontPrefs: x.fontPrefs || null,
    upcomingExpenses: x.upcomingExpenses || [],
    alertThreshold: x.alertThreshold ?? null,
    thresholdRules: x.thresholdRules || [],
    expensePlans: x.expensePlans || [],
    investmentPlans: x.investmentPlans || [],
    investments: x.investments || [],
    planThreshold: x.planThreshold ?? null,
    monthEndRule: x.monthEndRule || null,
    reminderEnabled: x.reminderEnabled || false,
    reminderTime: x.reminderTime || "21:00",
    morningEnabled: x.morningEnabled || false,
    morningTime: x.morningTime || "08:00",
    eveningEnabled: x.eveningEnabled || false,
    eveningTime: x.eveningTime || "21:00",
    backupFreq: x.backupFreq || "off",
    backupGDrive: x.backupGDrive || false,
    lastBackupAt: x.lastBackupAt || 0,
    merchantRules: x.merchantRules || {},
    debtPlan: x.debtPlan || null,
    homeShortcuts: x.homeShortcuts || null,
    homeGroups: x.homeGroups || null,
    las: x.las || null,
    threads: x.threads || [],
    threadGroups: x.threadGroups || [],
    wealthStmt: x.wealthStmt || {},
    groceryPlan: x.groceryPlan || { staples: [], lists: {} },
    loanTracker: x.loanTracker || [],
    goalInvest: x.goalInvest || [],
    bankStmts: x.bankStmts || [],
    zjournal: x.zjournal || null,
    varExpensePlans: x.varExpensePlans || {},
    varIncomePlans: x.varIncomePlans || {},
    varSavingsPlans: x.varSavingsPlans || {},
    advStats: x.advStats || {},
    calculators: x.calculators || {},
    incomeTracker: x.incomeTracker || {},
    payslips: x.payslips || PS0,
    groceryCategories: x.groceryCategories || GROC_CATS_DEFAULT,
    grocerySubDefaults: x.grocerySubDefaults || {},
    groceryStores: x.groceryStores || [],
    groceryDefaultStore: x.groceryDefaultStore || "",
    priceWatch: x.priceWatch || PW_DEFAULT,
    netWorthSnapshots: x.netWorthSnapshots || [],
    savingsPots: x.savingsPots || [],
    savingsAuto: x.savingsAuto || null,
    savingsTarget: x.savingsTarget ?? null,
    myQuotes: x.myQuotes || [],
    favLessons: x.favLessons || [],
    summary: x.summary || {}
  });

  // Undo / redo: every change goes through pst, so the state before it is kept (last 30, this session).
  const histRef=useRef({u:[],r:[]});const[,sHistTick]=useState(0);
  const commitState=async(n)=>{_recSkip=recSkips(n);_custCE=n.customExpenseCategories||[];_custCI=n.customIncomeCategories||[];_catOv=n.categoryOverrides||{};_rowPrefs=(n.calculators||{}).rowPrefs||null;_catOrder=n.categoryOrder||{expense:[],income:[]};_grocCats=n.groceryCategories||GROC_CATS_DEFAULT;sD(n);const dk=activeUser?"etp-data-"+activeUser.id:KS;try{await window.storage.set(dk,JSON.stringify(strip(n)))}catch(e){console.error(e);try{if(!window.__pstErrWarned){window.__pstErrWarned=true;alert("⚠ Could not save your data — device storage looks full. Recent changes may disappear when the app closes. Free up space, then make any small edit to retry saving.")}}catch(e2){}}}
  const pst=async(p)=>{let noRv=false,noH=false;if(p&&p._noHist){noH=true;p={...p};delete p._noHist}if(p&&p._noReview){noRv=true;p={...p};delete p._noReview}const n=_normMoney({...d,...p});if(!noRv&&p&&p.expenses&&p.expenses!==d.expenses)n.expenses=_rvMark(d.expenses,n.expenses);if(!noH){const h=histRef.current;h.u.push(d);if(h.u.length>30)h.u.shift();h.r=[];sHistTick(x=>x+1)}
    if(!noRv&&!noH&&p&&p.expenses){const s=savNewPay(d,n);if(s)sSplitPay(s)}
    return commitState(n)};
  const undoStep=()=>{const h=histRef.current;if(!h.u.length)return;const prev=h.u.pop();h.r.push(d);sHistTick(x=>x+1);commitState(prev)};
  const redoStep=()=>{const h=histRef.current;if(!h.r.length)return;const nx=h.r.pop();h.u.push(d);sHistTick(x=>x+1);commitState(nx)};
  useEffect(()=>{const k=e=>{if(!(e.metaKey||e.ctrlKey)||String(e.key).toLowerCase()!=="z")return;const tg=e.target&&e.target.tagName;if(tg==="INPUT"||tg==="TEXTAREA"||(e.target&&e.target.isContentEditable))return;e.preventDefault();if(e.shiftKey)redoStep();else undoStep()};window.addEventListener("keydown",k);return()=>window.removeEventListener("keydown",k)});
  const pstRef=useRef(null);pstRef.current=pst;
  // Recurring entries used to post only when the app started. An installed app can stay open in
  // the background for days, so also catch up when it comes back to the foreground and hourly.
  // pr() gives each occurrence a fixed id (rec_<rule>_<date>) and the new entries and the advanced
  // next dates are saved in the same write, so running it again can't create duplicates.
  useEffect(()=>{const run=()=>{const dd=dRef.current;if(!dd||dd.loading||!(dd.recurring||[]).length)return;const{newExpenses,updatedRecurring}=pr(dd.recurring,dd.expenses||[]);if(newExpenses.length&&pstRef.current)pstRef.current({_noHist:true,expenses:[...newExpenses,...(dd.expenses||[])].sort((a,b)=>b.date-a.date),recurring:updatedRecurring})};const onVis=()=>{if(document.visibilityState==="visible")run()};document.addEventListener("visibilitychange",onVis);const iv=setInterval(run,36e5);return()=>{document.removeEventListener("visibilitychange",onVis);clearInterval(iv)}},[]);
  // Recurring savings catch up the same way: on return to the app and every minute while it is open.
  useEffect(()=>{const run=()=>{const cur=dRef.current;if(!cur||cur.loading||document.visibilityState==="hidden")return;
      const patch=savAutoRun(cur);if(patch)pstRef.current({_noHist:true,...patch})};
    const ev=["focus","pageshow"];ev.forEach(k=>window.addEventListener(k,run));document.addEventListener("visibilitychange",run);const iv=setInterval(run,6e4);
    return()=>{ev.forEach(k=>window.removeEventListener(k,run));document.removeEventListener("visibilitychange",run);clearInterval(iv)}},[]);
  // Recurring rules are only caught up once, in the initial load effect above,
  // which runs on a full page load. A PWA that's merely resumed from the
  // background/app-switcher (no full reload -- common on iOS, which keeps a
  // standalone PWA alive across app-switches far more often than it evicts it)
  // never re-runs that catch-up, so a recurring expense whose date passed while
  // the app sat backgrounded never posts against its account until the user
  // happens to force-quit and relaunch. Re-run the same catch-up whenever the
  // app becomes visible again; pr() is idempotent (keyed by rec_<id>_<date>) so
  // calling it repeatedly is harmless when nothing new is actually due.
  useEffect(()=>{
    const onVis=()=>{
      if(document.visibilityState&&document.visibilityState!=="visible")return;
      const cur=dRef.current;
      if(!cur||cur.loading||!cur.recurring||!cur.recurring.length)return;
      const{newExpenses,updatedRecurring}=pr(cur.recurring,cur.expenses);
      if(newExpenses.length)pstRef.current({_noHist:true,expenses:[...newExpenses,...cur.expenses].sort((a,b)=>b.date-a.date),recurring:updatedRecurring});
    };
    document.addEventListener("visibilitychange",onVis);
    window.addEventListener("focus",onVis);
    window.addEventListener("pageshow",onVis);
    return()=>{document.removeEventListener("visibilitychange",onVis);window.removeEventListener("focus",onVis);window.removeEventListener("pageshow",onVis)};
  },[]);

  // Month-end home-screen snapshot. A PWA can't wake itself on the last day of the
  // month, so the capture happens on the first open after the month closes and is
  // back-dated to that month's final day. The first ever run backfills a year of
  // history; after that only the month that just ended is considered.
  const msnapRef=useRef(false);
  useEffect(()=>{
    if(d.loading||msnapRef.current)return;
    msnapRef.current=true;
    let due=[];try{due=msnapDue(d)}catch(e){return}
    try{localStorage.setItem(MSNAP_SEED_KEY,"1")}catch(e){}
    if(!due.length)return;
    const notes=due.map(({y,m})=>{const s=buildMonthSnapshot(d,y,m);
      return{id:"n_"+uid(),text:msnapText(s),parentId:null,photos:[],files:[],snap:s,createdAt:new Date(y,m+1,0,23,59,0).getTime()}});
    const ths=d.threads||[],ex=ths.find(x=>x.system===MSNAP_SYS);
    pstRef.current({_noHist:true,threads:ex
      ?ths.map(x=>x.id===ex.id?{...x,notes:[...(x.notes||[]),...notes]}:x)
      :[{id:"th_"+uid(),system:MSNAP_SYS,name:"Monthly Snapshot",emoji:"📸",budget:null,notes,createdAt:Date.now()},...ths]});
  },[d.loading]);

  const aE=(e)=>{const id=uid(),L=[{...stampTime(e),id,type:e.type||"expense"},...d.expenses].sort((a,b)=>b.date-a.date);pst({expenses:L})};
  const aEMany=(arr)=>{if(!arr||!arr.length)return;const add=arr.map(e=>({...stampTime(e),id:uid(),type:e.type||"expense",createdAt:e.createdAt||Date.now()}));const L=[...add,...d.expenses].sort((a,b)=>b.date-a.date);pst({expenses:L})};
  const sFE=({expense:e,makeRecurring:r,frequency:f,makeProfile:mp,lends:ln,newPeople:np})=>{const id=uid();e=stampTime(e);let rec=d.recurring,pf=d.profiles;
    // The entry the user filled in is always saved, verbatim — ticking "make this recurring"
    // adds a rule alongside it, it does not replace it. The rule starts at the NEXT occurrence
    // so the expense just logged isn't duplicated by the catch-up pass below.
    let ledgerOut=d.ledger;if(ln&&ln.length){const r2=applyExpenseLends(d.ledger,{...e,id},ln,np);ledgerOut=r2.ledger;e={...e,lends:r2.lends}}
    let exp=[{...e,id,type:e.type||"expense"},...d.expenses].sort((a,b)=>b.date-a.date);
    if(r&&f){const nx=nrd(e.date,f);rec=[{id:"rec_"+id,amount:e.amount,currency:e.currency,accountId:e.accountId,cardId:e.cardId||null,category:e.category,subcategory:e.subcategory,merchant:e.merchant,payee:e.payee,note:e.note,needWant:e.needWant||null,bank:e.bank,cardType:e.cardType,cardLast4:e.cardLast4,frequency:f,nextDate:nx,createdAt:Date.now()},...d.recurring];const{newExpenses,updatedRecurring}=pr(rec,exp);if(newExpenses.length)exp=[...newExpenses,...exp].sort((a,b)=>b.date-a.date);rec=updatedRecurring}if(mp)pf=[{id:"prof_"+id,amount:e.amount,currency:e.currency,accountId:e.accountId,cardId:e.cardId||null,category:e.category,subcategory:e.subcategory,merchant:e.merchant,payee:e.payee,note:e.note,needWant:e.needWant||null},...d.profiles];pst({expenses:exp,recurring:rec,profiles:pf,...(ledgerOut!==d.ledger?{ledger:ledgerOut}:{})});sV("home")};
  const sFEMany=(arr)=>{if(!arr||!arr.length)return;aEMany(arr);sV("home")};
  const uE=(e,ln,np)=>{let ledgerPatch={};if(ln!==undefined){const r2=applyExpenseLends(d.ledger,e,ln,np);ledgerPatch={ledger:r2.ledger};e={...e,lends:r2.lends}}const L=d.expenses.map(x=>x.id===e.id?{...x,...e}:x).sort((a,b)=>b.date-a.date);pst({expenses:L,...ledgerPatch});sAtx(null);sEd(null);sV(navFromRef.current||"home")};
  const dPhoto=(expId,photoId)=>{const e=d.expenses.find(x=>x.id===expId);if(!e)return;try{idbDelFile(String(photoId))}catch(err){}const nPhotos=(e.photos||[]).filter(p=>p.id!==photoId);const L=d.expenses.map(x=>x.id===expId?{...x,photos:nPhotos}:x);pst({expenses:L});sAtx(a=>a&&a.id===expId?{...a,photos:nPhotos}:a)};
  const chE=(id,category)=>{const L=d.expenses.map(x=>x.id===id?{...x,category}:x);pst({expenses:L});sAtx(a=>a&&a.id===id?{...a,category}:a)};
  // Statement-reconciliation match badge (stmtChecked): set-only from the analyzer -- ids already
  // ticked are skipped so re-comparing the same statement never re-writes or re-renders for
  // nothing. toggleStmtChecked is the one deliberate way to clear a wrong tick, from the expense
  // detail sheet.
  // A small change to one expense from a statement check (fix its amount, date or card).
  const patchExpense=(id,patch)=>{const L=d.expenses.map(x=>x.id===id?{...x,...patch}:x).sort((a,b)=>b.date-a.date);pst({expenses:L})};
  const markStmtChecked=(ids)=>{const idSet=new Set(ids);let changed=false;const L=d.expenses.map(x=>{if(idSet.has(x.id)&&!x.stmtChecked){changed=true;return{...x,stmtChecked:true}}return x});if(changed)pst({expenses:L})};
  const toggleStmtChecked=(id)=>{const L=d.expenses.map(x=>x.id===id?{...x,stmtChecked:false}:x);pst({expenses:L});sAtx(a=>a&&a.id===id?{...a,stmtChecked:false}:a)};
  const chCbStatus=(id,st)=>{bulkEdit([id],{__cbStatus:st});sAtx(a=>a&&a.id===id?{...a,cashbackStatus:st}:a)};
  const chThread=(id,threadId)=>{const L=d.expenses.map(x=>x.id===id?{...x,threadId}:x);pst({expenses:L});sAtx(a=>a&&a.id===id?{...a,threadId}:a)};
  const bulkEdit=(ids,patch)=>{const idSet=new Set(ids);const{__date,__note,__type,__lend,__cashback,__cbStatus,...rest}=patch;let ledger=d.ledger||[];let pid=null;
    if(__lend){if(__lend.personId)pid=__lend.personId;else{pid="ld_"+uid();ledger=[{id:pid,name:(__lend.newName||"").trim()||"Unnamed",note:"",dueDate:null,photo:null,createdAt:Date.now(),entries:[]},...ledger]}}
    const L=d.expenses.map(x=>{if(!idSet.has(x.id))return x;let y={...x,...rest};
      if("reimbursable" in rest&&x.type!=="expense")y.reimbursable=x.reimbursable;
      if(__date){const o0=new Date(x.date),nd=new Date(__date);if(x.hasTime)nd.setHours(o0.getHours(),o0.getMinutes(),o0.getSeconds(),0);y.date=nd.getTime()}
      if(__note){const t0=(__note.text||"").trim();y.note=__note.mode==="append"&&x.note&&t0?x.note+" · "+t0:t0}
      if(__type&&x.type!==__type&&(x.type==="expense"||x.type==="income")){y.type=__type;const ok=(__type==="income"?ciAll():ceAll()).some(k=>k.id===x.category);if(!ok){y.category=__type==="income"?"income_other":"other";y.subcategory=null}if(__type==="income")y.reimbursable=false}
      if(__lend&&pid&&x.type==="expense"){const others=(x.lends||[]).filter(l=>l.personId!==pid);const rem=Math.round((x.amount-others.reduce((q2,l)=>q2+(Number(l.amount)||0),0))*100)/100;const lends=[...others.map(l=>({personId:l.personId,amount:l.amount})),...(rem>0?[{personId:pid,amount:rem}]:[])];const r=applyExpenseLends(ledger,y,lends,[]);ledger=r.ledger;y.lends=r.lends;y.reimbursable=true}
      // Cashback: a rate set in bulk skips anything not paid by card; a changed amount keeps a rate-based cashback in step.
      if(__cbStatus&&cbOn(x))y.cashbackStatus=__cbStatus;
      if(__cashback&&x.type==="expense"&&x.cardId){
        if(__cashback.pct==null){y.cashback=0;y.cashbackPct=null;y.cashbackManual=false;y.cashbackStatus=null}
        else if(!(__cashback.onlyMissing&&cbOn(x))){y.cashbackPct=__cashback.pct;y.cashback=cbAmt(x.amount,__cashback.pct);y.cashbackManual=false;y.cashbackStatus=__cashback.status==="received"?"received":"pending"}
      }else if("amount" in rest&&cbOn(x)&&!x.cashbackManual&&x.cashbackPct>0)y.cashback=cbAmt(y.amount,x.cashbackPct);
      return y}).sort((a,b)=>b.date-a.date);
    pst({expenses:L,...(__lend?{ledger}:{})})};
  const aTh=(th)=>{const id="th_"+uid();pst({threads:[{...th,id,notes:[],createdAt:Date.now()},...(d.threads||[])]});return id};
  const uTh=(id,patch)=>pst({threads:(d.threads||[]).map(x=>x.id===id?{...x,...patch}:x)});
  const dTh=(id)=>{const th=(d.threads||[]).find(x=>x.id===id);
    for(const n of ((th&&th.notes)||[]))for(const a of thnAtt(n)){if(a&&a.id&&!a.data){try{idbDelFile(String(a.id))}catch(e){}}}
    pst({threads:(d.threads||[]).filter(x=>x.id!==id),expenses:d.expenses.map(e=>e.threadId===id?{...e,threadId:null}:e)});sThId(null);sV(navFromRef.current||"home")};
  const mapTh=(threadId,fn)=>pst({threads:(d.threads||[]).map(x=>x.id===threadId?fn(x):x)});
  const addThNote=(threadId,note)=>{const n=typeof note==="string"?{text:note}:(note||{});
    mapTh(threadId,x=>({...x,notes:thnInsert(x.notes||[],{id:"n_"+uid(),text:n.text||"",parentId:n.parentId||null,photos:n.photos||[],files:n.files||[],createdAt:Date.now()})}))};
  const updThNote=(threadId,noteId,patch)=>mapTh(threadId,x=>({...x,notes:(x.notes||[]).map(n=>n.id===noteId?{...n,...patch}:n)}));
  const setThNotes=(threadId,notes)=>mapTh(threadId,x=>({...x,notes}));
  // Deleting a note takes its whole subtree, and the attachment blobs with it.
  const delThNote=(threadId,noteId)=>{const th=(d.threads||[]).find(x=>x.id===threadId);if(!th)return;
    const notes=th.notes||[],gone=new Set(thnSubtreeIds(notes,noteId));
    for(const n of notes)if(gone.has(n.id))for(const a of thnAtt(n)){if(a&&a.id&&!a.data){try{idbDelFile(String(a.id))}catch(e){}}}
    setThNotes(threadId,notes.filter(n=>!gone.has(n.id)))};
  const snapshotNow=(threadId)=>{const now=new Date(),y=now.getFullYear(),m=now.getMonth(),key=msnapKey(y,m);
    const th=(d.threads||[]).find(x=>x.id===threadId);if(!th)return{msg:"Thread not found."};
    if(((th.notes||[]).some(n=>n&&n.snap&&n.snap.key===key)))return{msg:msnapLabel(y,m)+" is already captured. It refreshes automatically once the month closes."};
    const s=buildMonthSnapshot(d,y,m);
    if(!s.txCount)return{msg:"Nothing logged in "+msnapLabel(y,m)+" yet."};
    const rec={...s,partial:true};
    mapTh(threadId,x=>({...x,notes:thnInsert(x.notes||[],{id:"n_"+uid(),text:msnapText(rec),parentId:null,photos:[],files:[],snap:rec,createdAt:Date.now()})}));
    return{msg:"Saved a snapshot of "+msnapLabel(y,m)+" so far."}};
  const dE=(id)=>{const e=d.expenses.find(x=>x.id===id);try{(e?.photos||[]).forEach(p=>p&&p.id&&idbDelFile(String(p.id)))}catch(err){}let L;if(e?.transferId)L=d.expenses.filter(x=>x.transferId!==e.transferId);else if(e?.type==="reimbursement")L=d.expenses.filter(x=>x.id!==id).map(x=>x.id===e.reimbFor?{...x,reimbursedBy:null,reimbursedAt:null,reimbursedAmount:null,...(e.refund?{refunded:false,...(x.cashbackOrig!=null?{cashback:x.cashbackOrig,cashbackOrig:null}:{})}:{})}:x);else if(e?.reimbursedBy)L=d.expenses.filter(x=>x.id!==id&&x.id!==e.reimbursedBy);else L=d.expenses.filter(x=>x.id!==id);pst({expenses:L,...(e&&(e.lends||[]).length?{ledger:applyExpenseLends(d.ledger,e,[]).ledger}:{}),...(e&&e.zfundId?{zjournal:{...zjOf(d),funds:(zjOf(d).funds||[]).filter(f=>f.id!==e.zfundId)}}:{}),...(e&&e.invId&&e.source==="investment"?{investments:(d.investments||[]).map(x=>x.id===e.invId?{...x,invested:Math.max(0,_r2((Number(x.invested)||0)-(e.amount||0)))}:x)}:{})});sAtx(null);sV(v)};
  // --- savings ---
  // A savings movement is written as the transfer it really is, tagged with the
  // pot. Linked pots write both legs (so the destination account's balance rises
  // too); standalone pots write only the leg that leaves the source account.
  // Everything downstream -- ab(), TX, TxSht, dE, Stats -- already knows what to
  // do with a transfer, so no existing figure shifts.
  const aSavPot=(p)=>{const id="pot_"+uid();pst({savingsPots:[...(d.savingsPots||[]),{...p,id,createdAt:Date.now()}]});return id};
  const uSavPot=(id,p)=>pst({savingsPots:(d.savingsPots||[]).map(x=>x.id===id?{...x,...p,id:x.id,createdAt:x.createdAt}:x)});
  // Deleting a pot never rewrites history: the transfers stay, so balances hold.
  const dSavPot=(id)=>pst({savingsPots:(d.savingsPots||[]).filter(x=>x.id!==id),...savAutoDropPot(d,id)});
  const sSavTarget=(v)=>pst({savingsTarget:v});
  const savMove=({potId,accountId,amount,date,note,kind})=>{
    const pot=(d.savingsPots||[]).find(x=>x.id===potId);if(!pot||!(amount>0))return;
    const linked=pot.accountId&&d.accounts.some(a=>a.id===pot.accountId)?pot.accountId:null;
    const cur=(d.accounts.find(a=>a.id===accountId)||{}).currency||d.currency||"₹";
    const id=uid(),tid=linked?"sv_"+id:null;
    // potLabel only when there's no second leg to name -- a linked pot already
    // renders as a normal "A → B" transfer between two real accounts.
    const base={amount,currency:cur,category:"other",date,note:note||null,source:"savings",potId,savingsKind:kind,...(linked?{}:{potLabel:pot.name}),...(tid?{transferId:tid}:{})};
    const mer=(kind==="deposit"?"Savings · ":"Withdraw · ")+pot.name;
    const rows=[];
    if(kind==="deposit"){
      rows.push({...base,id:"svo_"+id,type:"transfer-out",accountId,merchant:mer});
      if(linked)rows.push({...base,id:"svi_"+id,type:"transfer-in",accountId:linked,merchant:mer});
    }else{
      if(linked)rows.push({...base,id:"svo_"+id,type:"transfer-out",accountId:linked,merchant:mer});
      rows.push({...base,id:"svi_"+id,type:"transfer-in",accountId,merchant:mer});
    }
    const patch={expenses:[...rows,...d.expenses].sort((a,b)=>b.date-a.date)};
    // Optional one-way link: a pot may advance a goal, never the reverse.
    if(pot.goalId&&(d.goals||[]).some(g=>g.id===pot.goalId)){
      const delta=kind==="deposit"?amount:-amount;
      patch.goals=(d.goals||[]).map(g=>g.id===pot.goalId?{...g,currentBalance:Math.max(0,(g.currentBalance||0)+delta)}:g);
    }
    pst(patch);
  };
  // Edit an existing movement in place. Both legs of a linked pot move together
  // and the row keeps its type/savingsKind/potId, so it stays a savings movement
  // -- the whole point of routing Edit here instead of at the generic Editor.
  const savEditMove=({rowId,potId,accountId,amount,date,note,kind})=>{
    const row=d.expenses.find(x=>x.id===rowId);if(!row||!(amount>0))return;
    const pot=(d.savingsPots||[]).find(x=>x.id===potId);if(!pot)return;
    const linked=pot.accountId&&d.accounts.some(a=>a.id===pot.accountId)?pot.accountId:null;
    const cur=(d.accounts.find(a=>a.id===accountId)||{}).currency||row.currency||d.currency||"₹";
    const mer=(kind==="deposit"?"Savings · ":"Withdraw · ")+pot.name;
    // A linked movement is a pair sharing one transferId; an unlinked one is a
    // single row. Match on whichever identifies this movement.
    const mine=x=>row.transferId?x.transferId===row.transferId:x.id===rowId;
    const expenses=d.expenses.map(x=>{
      if(!mine(x))return x;
      // The chosen account sits on the leg facing the user; the pot's own
      // account keeps the other leg. Leave a leg alone if there's nothing to
      // put on it (pot unlinked since the movement was written).
      const out=x.type==="transfer-out";
      const side=kind==="deposit"?(out?accountId:linked):(out?linked:accountId);
      return{...x,amount,currency:cur,date,note:note||null,merchant:mer,accountId:side||x.accountId};
    }).sort((a,b)=>b.date-a.date);
    const patch={expenses};
    // Mirror savMove's one-way goal link, by the change in amount only.
    if(pot.goalId&&(d.goals||[]).some(g=>g.id===pot.goalId)){
      const delta=(amount-(row.amount||0))*(kind==="deposit"?1:-1);
      if(delta)patch.goals=(d.goals||[]).map(g=>g.id===pot.goalId?{...g,currentBalance:Math.max(0,(g.currentBalance||0)+delta)}:g);
    }
    pst(patch);
  };
  // One handler for every Move money route; each writes a transfer, never income or spending.
  const moveMoney=m=>{const amt=_r2(m.amount);if(!(amt>0))return;const cur0=(d.accounts.find(a=>a.id===m.fromId)||{}).currency||d.currency||"₹";const ht=m.hasTime?{hasTime:true}:{};const srt=L=>L.sort((a,b)=>b.date-a.date);
    if(m.rowId){const row=d.expenses.find(x=>x.id===m.rowId);if(!row)return;const mine=x=>row.transferId?x.transferId===row.transferId:x.id===m.rowId;
      const expenses=srt(d.expenses.map(x=>{if(!mine(x))return x;const side=x.type==="transfer-out"?m.fromId:(m.mode==="invest"?x.accountId:m.toId);return{...x,amount:amt,currency:cur0,date:m.date,hasTime:!!m.hasTime,note:m.note||null,accountId:side||x.accountId}}));
      const patch={expenses};if(row.zfundId){const zj=zjOf(d);patch.zjournal={...zj,funds:(zj.funds||[]).map(f=>f.id===row.zfundId?{...f,amount:amt,date:m.date}:f)}}
      if(row.invId&&row.source==="investment"){const dl=amt-(row.amount||0);patch.investments=(d.investments||[]).map(x=>x.id===row.invId?{...x,invested:Math.max(0,_r2((Number(x.invested)||0)+dl))}:x)}
      pst(patch);return}
    if(m.mode==="acc"){const id=uid(),tid="xfer_"+id;const b={amount:amt,currency:cur0,category:"other",merchant:"Transfer",note:m.note||null,date:m.date,source:"transfer",transferId:tid,...ht};pst({expenses:srt([{...b,id:"xo_"+id,type:"transfer-out",accountId:m.fromId},{...b,id:"xi_"+id,type:"transfer-in",accountId:m.toId},...d.expenses])});return}
    if(m.mode==="card"){const cd=(d.cards||[]).find(x=>x.id===m.toId);pst({expenses:srt([{id:"cp_"+uid(),type:"card-payment",amount:amt,currency:cur0,accountId:m.fromId,cardId:m.toId,payMode:"account",category:"other",merchant:"Credit card bill"+(cd?" · "+cd.name:""),note:m.note||null,date:m.date,source:"transfer",...ht},...d.expenses])});return}
    if(m.mode==="save"||m.mode==="withdraw"){let pots=d.savingsPots||[],potId=m.mode==="save"?m.toId:m.fromId;const extra={};
      if(m.newPot){potId="pot_"+uid();pots=[...pots,{id:potId,name:m.newPot.name,accountId:m.newPot.accountId||null,opening:0,createdAt:Date.now()}];extra.savingsPots=pots}
      const r=savBuildRows(d,pots,{potId,accountId:m.mode==="save"?m.fromId:m.toId,amount:amt,date:m.date,note:m.note,kind:m.mode==="save"?"deposit":"withdraw",hasTime:m.hasTime});if(!r)return;
      pst({...extra,expenses:srt([...r.rows,...d.expenses]),...(r.goals?{goals:r.goals}:{})});return}
    if(m.mode==="invest"){const id=uid(),zer=m.toId==="zerodha",inv=zer?null:(d.investments||[]).find(x=>x.id===m.toId);if(!zer&&!inv)return;
      const row={id:"ivo_"+id,type:"transfer-out",amount:amt,currency:cur0,accountId:m.fromId,category:"other",merchant:zer?"Zerodha · add funds":(inv.name+" · invest"),note:m.note||null,date:m.date,source:"investment",...ht,...(zer?{zfundId:"zf_"+id}:{invId:inv.id})};
      const patch={expenses:srt([row,...d.expenses])};
      if(zer){const zj=zjOf(d);patch.zjournal={...zj,funds:[{id:"zf_"+id,date:m.date,amount:amt,kind:"in",note:m.note||("From "+((d.accounts.find(a=>a.id===m.fromId)||{}).name||"bank")),src:"transfer",expenseId:row.id},...(zj.funds||[])]}}
      else{const ov=inv.current!=null&&inv.current!=="";patch.investments=(d.investments||[]).map(x=>x.id===inv.id?{...x,invested:_r2((Number(x.invested)||0)+amt),...(ov?{current:_r2((Number(x.current)||0)+amt)}:{})}:x)}
      pst(patch)}};
  const convertLegacy=(list,newName)=>{let pots=d.savingsPots||[];const extra={};let newId=null;
    if(list.some(x=>x.potId==="__new__")){newId="pot_"+uid();pots=[...pots,{id:newId,name:newName||"General savings",accountId:null,opening:0,createdAt:Date.now()}];extra.savingsPots=pots}
    const ids=new Set();const rows=[];let goals=d.goals;
    for(const x of list){const e=d.expenses.find(y=>y.id===x.id);if(!e)continue;const r=savBuildRows({...d,goals},pots,{potId:x.potId==="__new__"?newId:x.potId,accountId:x.fromId||null,amount:e.amount,date:e.date,note:[e.subcategory,e.note].filter(Boolean).join(" · ")||null,kind:"deposit",hasTime:e.hasTime});if(!r)continue;ids.add(e.id);rows.push(...r.rows);if(r.goals)goals=r.goals}
    pst({...extra,expenses:[...rows,...d.expenses.filter(y=>!ids.has(y.id))].sort((a,b)=>b.date-a.date),...(goals!==d.goals?{goals}:{})})};
  const dT=({fromId,toId,amount,currency,date,note})=>{const id=uid(),tid="xfer_"+id;const out={id:"xo_"+id,type:"transfer-out",amount,currency,accountId:fromId,category:"other",merchant:"Transfer",note:note||null,date,source:"transfer",transferId:tid};const inE={id:"xi_"+id,type:"transfer-in",amount,currency,accountId:toId,category:"other",merchant:"Transfer",note:note||null,date,source:"transfer",transferId:tid};pst({expenses:[out,inE,...d.expenses].sort((a,b)=>b.date-a.date)});sV("accounts")};
  // Same story as savEditMove, for an ordinary account-to-account transfer: keep
  // both legs in step and keep them transfers. Sending one through the Editor
  // turned it into a plain expense and left the other leg orphaned.
  const uT=({rowId,fromId,toId,amount,date,note})=>{
    const row=d.expenses.find(x=>x.id===rowId);if(!row||!(amount>0))return;
    const cur=(d.accounts.find(a=>a.id===fromId)||{}).currency||row.currency||d.currency||"₹";
    const mine=x=>row.transferId?x.transferId===row.transferId:x.id===rowId;
    const expenses=d.expenses.map(x=>{
      if(!mine(x))return x;
      const side=x.type==="transfer-out"?fromId:toId;
      return{...x,amount,currency:cur,date,note:note||null,accountId:side||x.accountId};
    }).sort((a,b)=>b.date-a.date);
    pst({expenses});
  };
  const aCP=({cardId,accountId,amount,date})=>{const cr=(d.cards||[]).find(x=>x.id===cardId),id=uid();const p={id:"cp_"+id,type:"card-payment",amount,currency:d.currency,accountId,cardId,category:"other",merchant:`${cr?.name||"Card"} payment`,note:"Credit card bill payment",date,source:"card-payment"};pst({expenses:[p,...d.expenses].sort((a,b)=>b.date-a.date)})};
  const uCP=(id,patch)=>pst({expenses:d.expenses.map(x=>x.id===id?{...x,...patch}:x).sort((a,b)=>b.date-a.date)});
  const dCP=(id)=>pst({expenses:d.expenses.filter(x=>x.id!==id)});
  const convertToCardPayment=(id,cardId)=>{const cr=(d.cards||[]).find(x=>x.id===cardId);const L=d.expenses.map(x=>x.id===id?{...x,type:"card-payment",cardId,category:"other",source:"card-payment",merchant:`${cr?.name||"Card"} payment`,note:x.note||"Converted from expense"}:x).sort((a,b)=>b.date-a.date);pst({expenses:L})};
  const ignoreCardFix=(id)=>pst({expenses:d.expenses.map(x=>x.id===id?{...x,ccFixIgnore:true}:x)});
  const linkReimb=(expId,incId)=>pst({expenses:d.expenses.map(x=>x.id===expId?{...x,reimbursedBy:incId}:x)});
  const doReimburse=(exp,amount,date)=>{const id=uid();const rEntry={id,type:"reimbursement",amount,currency:exp.currency||d.currency,date,category:exp.category,merchant:exp.merchant||exp.payee||null,note:`Reimbursement for ${exp.merchant||exp.payee||co(exp.category).label}`,accountId:exp.cardId?null:(exp.accountId||null),cardId:exp.cardId||null,reimbFor:exp.id,source:"reimbursement"};const L=[rEntry,...d.expenses.map(x=>x.id===exp.id?{...x,reimbursedBy:id,reimbursedAt:date,reimbursedAmount:amount}:x)].sort((a,b)=>b.date-a.date);pst({expenses:L});};
  // Refund of a purchase you returned or cancelled. Not income: the money comes back as a linked credit
  // (a "reimbursement" row with refund:true) on the account or card you choose, and the purchase nets
  // down in its own month and category through rbAmt/netAmt. Cashback earned shrinks in proportion.
  // pending:true only marks it as expected (refundPending) until the money arrives.
  const refundSet=(id,f)=>{let nx=null;const L=d.expenses.map(x=>x.id===id?(nx=f(x)):x);return{L,nx}};
  const doRefund=(exp,{amount,date,accountId,cardId,pending})=>{
    if(pending){const{L,nx}=refundSet(exp.id,x=>({...x,refundPending:{amount,since:date||Date.now()}}));pst({expenses:L});sAtx(a=>a&&a.id===exp.id?nx:a);return}
    const id=uid(),who=exp.merchant||exp.payee||co(exp.category).label;
    const rEntry={id,type:"reimbursement",refund:true,amount,currency:exp.currency||d.currency,date,category:exp.category,merchant:exp.merchant||exp.payee||null,
      note:`Refund for ${who}`,accountId:cardId?null:(accountId||null),cardId:cardId||null,reimbFor:exp.id,source:"reimbursement"};
    const{L,nx}=refundSet(exp.id,x=>{const cb0=x.cashbackOrig!=null?x.cashbackOrig:x.cashback,y={...x,reimbursedBy:id,reimbursedAt:date,reimbursedAmount:amount,refunded:true,refundPending:null};
      if(Number(cb0)>0){y.cashbackOrig=cb0;y.cashback=Math.round(cb0*Math.max(0,1-amount/(x.amount||1))*100)/100}return y});
    pst({expenses:[rEntry,...L].sort((a,b)=>b.date-a.date)});sAtx(a=>a&&a.id===exp.id?nx:a);};
  const unRefund=exp=>{const{L,nx}=refundSet(exp.id,x=>{const y={...x,reimbursedBy:null,reimbursedAt:null,reimbursedAmount:null,refunded:false,refundPending:null};
      if(x.cashbackOrig!=null){y.cashback=x.cashbackOrig;y.cashbackOrig=null}return y});
    pst({expenses:L.filter(x=>!(exp.reimbursedBy&&x.id===exp.reimbursedBy))});sAtx(a=>a&&a.id===exp.id?nx:a);};
  const unReimburse=(exp)=>{const L=d.expenses.filter(x=>x.id!==exp.reimbursedBy).map(x=>x.id===exp.id?{...x,reimbursedBy:null,reimbursedAt:null,reimbursedAmount:null}:x);pst({expenses:L});};

  // Just stores the opening balance — no archiving. Transactions stay intact.
  const doReconcile=(entries)=>{const newObs=entries.map(e=>{const dt=e.date||Date.now();return{id:"ob_"+uid(),accountId:e.accountId,amount:e.amount,month:new Date(dt).toISOString().slice(0,7),date:dt}});pst({openingBalances:[...(d.openingBalances||[]),...newObs]})};
  // Edit an existing reconcile entry's amount and/or date; month is re-derived from the date.
  const doEditReconcile=(id,patch)=>pst({openingBalances:(d.openingBalances||[]).map(ob=>ob.id===id?{...ob,...patch,...(patch.date!=null?{month:new Date(patch.date).toISOString().slice(0,7)}:{})}:ob)});
  const doDeleteReconcile=(id)=>pst({openingBalances:(d.openingBalances||[]).filter(ob=>ob.id!==id)});
  const doRevertAllReconcile=()=>{const updatedExp=d.expenses.map(e=>e.archived?{...e,archived:false}:e);pst({expenses:updatedExp,openingBalances:[],cardOpeningBalances:[]})};
  // Removes the opening balance entry — transactions are untouched.
  const doRevertReconcile=(accountId)=>{const obs=(d.openingBalances||[]).filter(ob=>ob.accountId===accountId).sort((a,b)=>b.date-a.date);const latest=obs[0];if(!latest)return;pst({openingBalances:(d.openingBalances||[]).filter(ob=>ob.id!==latest.id)})};
  const doCardReconcile=({cardId,amount,cycleDate})=>{const now=Date.now();const newOb={id:"cob_"+uid(),cardId,amount,cycleDate,date:now};pst({cardOpeningBalances:[...(d.cardOpeningBalances||[]),newOb]})};
  const doRevertCardReconcile=(cardId)=>{const obs=(d.cardOpeningBalances||[]).filter(ob=>ob.cardId===cardId).sort((a,b)=>b.date-a.date);const latest=obs[0];if(!latest)return;pst({cardOpeningBalances:(d.cardOpeningBalances||[]).filter(ob=>ob.id!==latest.id)})};
  const aA=(a)=>pst({accounts:[...d.accounts,{...a,id:"acc_"+uid()}]});
  const uA=(a)=>pst({accounts:d.accounts.map(x=>x.id===a.id?{...x,...a}:x)});
  const dA=(id,toId)=>{if(d.accounts.length<=1){alert("Keep at least one account.");return}const re=d.accounts.filter(a=>a.id!==id),fb=(toId&&re.some(a=>a.id===toId))?toId:re[0].id,mv=x=>x&&x.accountId===id?{...x,accountId:fb}:x;pst({accounts:re,expenses:d.expenses.map(mv),recurring:(d.recurring||[]).map(mv),bills:(d.bills||[]).map(mv),...savAutoMoveAcc(d,mv)})};
  const aC=(c2)=>pst({cards:[...(d.cards||[]),{...c2,id:"card_"+uid()}]});
  const uC=(c2)=>pst({cards:(d.cards||[]).map(x=>x.id===c2.id?{...x,...c2}:x)});
  const dC=(id)=>{const rs=d.expenses.map(e=>e.cardId===id?{...e,cardId:null}:e);pst({cards:(d.cards||[]).filter(c2=>c2.id!==id),expenses:rs,cardStatements:(d.cardStatements||[]).filter(s2=>s2.cardId!==id)})};
  const aSt=(st)=>pst({cardStatements:[...(d.cardStatements||[]),st]});
  const uSt=(id,patch)=>pst({cardStatements:(d.cardStatements||[]).map(x=>x.id===id?{...x,...patch}:x)});
  const dSt=(id)=>pst({cardStatements:(d.cardStatements||[]).filter(x=>x.id!==id)});
  const aR=(r)=>{const id=uid(),al=[{...r,id:"rec_"+id,createdAt:Date.now()},...d.recurring];const{newExpenses,updatedRecurring}=pr(al,d.expenses);pst({expenses:[...newExpenses,...d.expenses].sort((a,b)=>b.date-a.date),recurring:updatedRecurring})};
  const uR=(r)=>{const nr=d.recurring.map(x=>x.id===r.id?{...x,...r}:x);const{newExpenses,updatedRecurring}=pr(nr,d.expenses);pst({recurring:updatedRecurring,expenses:newExpenses.length?[...newExpenses,...d.expenses].sort((a,b)=>b.date-a.date):d.expenses})};
  const dR=(id)=>pst({recurring:d.recurring.filter(r=>r.id!==id)});
  const stR=(id,ts)=>{const nr=d.recurring.map(x=>x.id===id?{...x,stopped:true,stopDate:ts}:x);const{newExpenses,updatedRecurring}=pr(nr,d.expenses);pst({recurring:updatedRecurring,expenses:newExpenses.length?[...newExpenses,...d.expenses].sort((a,b)=>b.date-a.date):d.expenses})};
  const rsR=(id)=>pst({recurring:d.recurring.map(x=>{if(x.id!==id)return x;let nx=x.nextDate,g=0;const td=new Date().setHours(0,0,0,0);while(nx&&nx<td&&g<2000){const y=nrd(nx,x.frequency);if(y===nx)break;nx=y;g++}return{...x,stopped:false,stopDate:null,nextDate:nx}})});
  const aP=(p)=>pst({profiles:[{...p,id:"prof_"+uid()},...d.profiles]});
  const uP=(p)=>pst({profiles:d.profiles.map(x=>x.id===p.id?{...x,...p}:x)});const dP=(id)=>pst({profiles:d.profiles.filter(p=>p.id!==id)});
  const fillProfCats=()=>{const kiwi=(d.cards||[]).find(cr=>(cr.name||"").trim().toLowerCase()==="kiwi");const existing=new Set(d.profiles.filter(p=>!p.type||p.type==="expense").map(p=>p.category));const toAdd=ceAll().filter(x=>!existing.has(x.id)).map(x=>({id:"prof_"+uid(),type:"expense",amount:0,currency:d.currency,accountId:kiwi?null:((d.accounts[0]&&d.accounts[0].id)||null),cardId:kiwi?kiwi.id:null,category:x.id,subcategory:null,merchant:null,payee:null,note:null,needWant:catNW(x.id)}));if(toAdd.length)pst({profiles:[...d.profiles,...toAdd]});return toAdd.length};
  const aBi=(b)=>pst({bills:[...(d.bills||[]),{...b,id:"bill_"+uid(),createdAt:Date.now(),history:[]}]});
  const uBi=(b)=>pst({bills:(d.bills||[]).map(x=>x.id===b.id?{...x,...b}:x)});
  const dBi=(id)=>pst({bills:(d.bills||[]).filter(b=>b.id!==id)});
  const mBP=(b)=>{const ex={type:"expense",amount:b.amount,currency:d.currency,accountId:b.accountId,cardId:b.cardId||null,category:b.category||"bills",subcategory:b.subcategory||null,merchant:b.name,note:"Bill paid",date:Date.now(),source:"bill"};const id=uid(),nE=[{...ex,id},...d.expenses].sort((a,b2)=>b2.date-a.date);const nB=(d.bills||[]).map(x=>x.id===b.id?{...x,lastPaidDate:Date.now(),history:[...(x.history||[]),{date:Date.now(),amount:b.amount}]}:x);pst({expenses:nE,bills:nB})};
  const aGo=(g)=>pst({goals:[...(d.goals||[]),{...g,id:"goal_"+uid(),createdAt:Date.now()}]});
  const uGo=(g)=>pst({goals:(d.goals||[]).map(x=>x.id===g.id?{...x,...g}:x)});
  const dGo=(id)=>pst({goals:(d.goals||[]).filter(g=>g.id!==id)});
  const blPaid=(l)=>(l.payments||[]).reduce((s,p)=>s+(p.amount||0),0);
  const blStatus=(l,payments)=>(payments.reduce((s,p)=>s+(p.amount||0),0)>=(l.principal||0)-0.005?"paid":"active");
  const repayMonth=(m)=>{const ex=(d.budgetLoans||[]).find(l=>l.sourceMonth===m.start);if(!ex)pst({budgetLoans:[...(d.budgetLoans||[]),{id:"bl_"+uid(),sourceMonth:m.start,monthLabel:new Date(m.start).toLocaleDateString("en-US",{month:"short",year:"numeric"}),principal:Math.abs(m.delta),budgetAt:d.budget,spentAt:m.spent,createdAt:Date.now(),status:"active",dueDate:null,note:"",payments:[]}]});navFromRef.current="budgetTrack";sV("budgetLoans")};
  const uBL=(loan)=>pst({budgetLoans:(d.budgetLoans||[]).map(x=>{if(x.id!==loan.id)return x;const m={...x,...loan};const paid=(m.payments||[]).reduce((s,p)=>s+(p.amount||0),0);return{...m,status:paid>=(m.principal||0)-0.005?"paid":"active"}})});
  const dBL=(id)=>pst({budgetLoans:(d.budgetLoans||[]).filter(l=>l.id!==id)});
  const payBL=(id,amount,note,date,linkedExpenseId)=>pst({budgetLoans:(d.budgetLoans||[]).map(l=>{if(l.id!==id)return l;const payments=[...(l.payments||[]),{id:"p_"+uid(),amount,date:date||Date.now(),note:(note||"").trim(),linkedExpenseId:linkedExpenseId||null}];return{...l,payments,status:blStatus(l,payments)}})});
  const delPayBL=(id,pid)=>pst({budgetLoans:(d.budgetLoans||[]).map(l=>{if(l.id!==id)return l;const payments=(l.payments||[]).filter(p=>p.id!==pid);return{...l,payments,status:blStatus(l,payments)}})});
  const editPayBL=(id,pid,patch)=>pst({budgetLoans:(d.budgetLoans||[]).map(l=>{if(l.id!==id)return l;const payments=(l.payments||[]).map(p=>p.id===pid?{...p,...patch}:p);return{...l,payments}})});
  const addLedgerPerson=(p)=>{const id="ld_"+uid();pst({ledger:[{id,name:(p.name||"").trim()||"Unnamed",note:(p.note||"").trim(),dueDate:p.dueDate||null,photo:p.photo||null,createdAt:Date.now(),entries:[]},...(d.ledger||[])]});return id};
  const updLedgerPerson=(id,patch)=>pst({ledger:(d.ledger||[]).map(x=>x.id===id?{...x,...patch,name:(patch.name!=null?(patch.name.trim()||x.name):x.name)}:x)});
  const delLedgerPerson=(id)=>{const p=(d.ledger||[]).find(x=>x.id===id);try{if(p){if(p.photo&&p.photo.id)idbDelFile(String(p.photo.id));for(const en of(p.entries||[]))for(const ph of(en.photos||[]))if(ph&&ph.id)idbDelFile(String(ph.id))}}catch(e){}pst({ledger:(d.ledger||[]).filter(x=>x.id!==id)})};
  const addLedgerEntry=(id,e)=>pst({ledger:(d.ledger||[]).map(x=>x.id!==id?x:{...x,entries:[{id:"le_"+uid(),kind:e.kind,amount:e.amount,date:e.date||Date.now(),note:(e.note||"").trim(),photos:e.photos||[]},...(x.entries||[])]})});
  const delLedgerEntry=(id,eid)=>{const p=(d.ledger||[]).find(x=>x.id===id);const en=p&&(p.entries||[]).find(y=>y.id===eid);try{for(const ph of((en&&en.photos)||[]))if(ph&&ph.id)idbDelFile(String(ph.id))}catch(e){}pst({ledger:(d.ledger||[]).map(x=>x.id!==id?x:{...x,entries:(x.entries||[]).filter(en2=>en2.id!==eid)})})};
  const editLedgerEntry=(id,eid,patch)=>pst({ledger:(d.ledger||[]).map(x=>x.id!==id?x:{...x,entries:(x.entries||[]).map(en=>en.id===eid?{...en,...patch,note:(patch.note!=null?patch.note.trim():en.note)}:en)})});
  const aInv=(inv)=>pst({investments:[...(d.investments||[]),{...inv,id:"inv_"+uid(),createdAt:Date.now()}]});
  const uInv=(inv)=>pst({investments:(d.investments||[]).map(x=>x.id===inv.id?{...x,...inv}:x)});
  const dInv=(id)=>pst({investments:(d.investments||[]).filter(x=>x.id!==id)});

  const switchUser=async(u)=>{histRef.current={u:[],r:[]};localStorage.setItem(KAU,u.id);setActiveUser(u);sD(prev=>({...prev,loading:true}));const dk="etp-data-"+u.id;let i={expenses:[],recurring:[],accounts:[DA],profiles:[],cards:[],bills:[],goals:[],categoryBudgets:{},customExpenseCategories:[],customIncomeCategories:[],categoryOverrides:{},financeProfile:null,budget:null,budgetPeriod:"monthly",currency:"₹",monthStartDay:1,upcomingExpenses:[],alertThreshold:null,thresholdRules:[],expensePlans:[],investmentPlans:[],reminderEnabled:false,reminderTime:"21:00",backupFreq:"off",backupGDrive:false,lastBackupAt:0};try{const g=await window.storage.get(dk);if(g){const p=JSON.parse(g.value);i={...i,...p,accounts:p.accounts&&p.accounts.length?p.accounts:[DA],categoryOverrides:p.categoryOverrides||{},upcomingExpenses:p.upcomingExpenses||[]};_custCE=i.customExpenseCategories||[];_custCI=i.customIncomeCategories||[];_grocCats=i.groceryCategories||GROC_CATS_DEFAULT}}catch{}i.expenses=(i.expenses||[]).map(e=>e.source==="statement"&&!e.stmtChecked?{...e,stmtChecked:true}:e);recMigrateAuto(i);_recSkip=recSkips(i);i.expenses=_dedupeRec(i.expenses);if(i.recurring.length>0){const{newExpenses,updatedRecurring}=pr(i.recurring,i.expenses);if(newExpenses.length>0){i.expenses=[...newExpenses,...i.expenses].sort((a,b)=>b.date-a.date);i.recurring=updatedRecurring}}Object.assign(i,savAutoRun(i)||{});sD({..._normMoney(i),loading:false})};
  const addUserFn=async(u)=>{const nu=[...users,{...u,id:"u_"+uid(),createdAt:Date.now()}];setUsers(nu);await window.storage.set(KU,JSON.stringify(nu))};
  const updateUserFn=async(u)=>{const nu=users.map(x=>x.id===u.id?u:x);setUsers(nu);await window.storage.set(KU,JSON.stringify(nu));if(activeUser?.id===u.id)setActiveUser(u)};
  const delUserFn=async(id)=>{if(users.length<=1){alert("Cannot delete the only user.");return}const nu=users.filter(u=>u.id!==id);setUsers(nu);await window.storage.set(KU,JSON.stringify(nu));await window.storage.delete("etp-data-"+id);if(activeUser?.id===id)await switchUser(nu[0])};
  const aUE=(e)=>pst({upcomingExpenses:[{...e,id:"ue_"+uid(),createdAt:Date.now()},...(d.upcomingExpenses||[])]});
  const dUE=(id)=>pst({upcomingExpenses:(d.upcomingExpenses||[]).filter(e=>e.id!==id)});
  const uUE=(e)=>pst({upcomingExpenses:(d.upcomingExpenses||[]).map(x=>x.id===e.id?{...x,...e}:x)});
  const aEP=(p)=>pst({expensePlans:[{...p,id:"ep_"+uid(),savedAt:Date.now()},...(d.expensePlans||[])]});
  const dEP=(id)=>pst({expensePlans:(d.expensePlans||[]).filter(p=>p.id!==id)});
  const aIP=(p)=>pst({investmentPlans:[{...p,id:"inv_"+uid(),savedAt:Date.now()},...(d.investmentPlans||[])]});
  const dIP=(id)=>pst({investmentPlans:(d.investmentPlans||[]).filter(p=>p.id!==id)});

  useEffect(()=>{document.documentElement.style.zoom="1"},[]);
  // Lets the tests open any screen directly (see tests/run.js "every screen opens").
  useEffect(()=>{window.__etpGo=sV},[]);
  useEffect(()=>{if(scrollRef.current)scrollRef.current.scrollTop=0},[v]);
  useEffect(()=>{const de=document.documentElement,s=de.style;_ensureFonts([d?.fontPrefs?.numFont,d?.fontPrefs?.txtFont]);s.setProperty('--nf',gNF(d));s.setProperty('--tf',gTF(d));s.setProperty('--lf',gLF(d));s.setProperty('--ns',gNS(d)+'px');s.setProperty('--nsc',gNSC(d).toFixed(4));
    de.dataset.fxNf=numFontId(d)!=='system'?"1":"0";de.dataset.fxNs=gNS(d)!==14?"1":"0";
    fxReset();fxTree(document.body)},[d.fontPrefs,d.loading]);
  useEffect(()=>{const de=document.documentElement;de.style.setProperty('--fz',String(gFZ(d)));de.dataset.fz=gFZ(d)>=1.2?"lg":""},[d.fontSize]);
  useEffect(()=>{
    if(typeof MutationObserver==="undefined")return;
    const pend=new Set();let raf=0;
    const flush=()=>{raf=0;const a=[...pend];pend.clear();a.forEach(fxTree)};
    const mo=new MutationObserver(ms=>{for(const m of ms){if(m.type==="characterData")pend.add(m.target.parentElement);else m.addedNodes.forEach(n=>pend.add(n))}if(!raf)raf=requestAnimationFrame(flush)});
    mo.observe(document.body,{childList:true,subtree:true,characterData:true});
    return()=>{mo.disconnect();if(raf)cancelAnimationFrame(raf)};
  },[]);
  // UPI share shortcut: whenever the app comes to the front, offer to add the receipt the
  // "Add to Tracker Pro" Shortcut just copied. iOS won't let a web app peek at the clipboard
  // without a tap, so this is a button rather than an automatic import.
  useEffect(()=>{let tmr=0;const show=()=>{if(document.visibilityState!=="visible")return;try{if(localStorage.getItem("etp-upi-pill")==="off")return}catch(e){}sUpiPill(true)};show();document.addEventListener("visibilitychange",show);return()=>{document.removeEventListener("visibilitychange",show);clearTimeout(tmr)}},[]);
  const upiFromClipboard=async()=>{sUpiPill(false);let txt="";try{txt=await navigator.clipboard.readText()}catch(e){sNotice({title:"📋 Couldn't read the clipboard",body:"Tap Paste when iOS asks. Or open Add → Smart Paste and paste the receipt there."});return}const raw=(txt||"").trim(),marked=raw.includes(UPI_MARK),bodyTxt=raw.replace(UPI_MARK,"").trim();const peek=t2=>"Clipboard has: “"+t2.replace(/\s+/g," ").slice(0,140)+(t2.length>140?"…":"")+"”";if(!raw){sNotice({title:"📋 Clipboard is empty",body:"The shortcut didn't copy anything. Its last action should be Copy Text to Clipboard, using the Text that has #TRACKERPRO-UPI."});return}if(marked&&!bodyTxt){sNotice({title:"📋 The shortcut found no text on the receipt",body:"It copied the tag but nothing else. In the shortcut, check that Extract Text uses Images and the Text after End If has the If Result variable."});return}const r=parseUPIReceipt(raw);if(!r){sNotice({title:marked?"📋 Couldn't read this receipt":"📋 No UPI receipt copied",body:(marked?"Send a screenshot of this message so the reader can be fixed. ":"In Kiwi, PhonePe or Google Pay, share the payment receipt and pick the shortcut. ")+peek(marked?bodyTxt:raw)});return}const ref=upiRefOf(r);const dup=ref&&(dRef.current.expenses||[]).find(e=>e.upiRef===ref);if(dup){sNotice({title:"✅ Already logged",body:`${dRef.current.currency}${r.amount} to ${dup.merchant||r.merchant||"this payee"} is already in your expenses (${new Date(dup.date).toLocaleDateString()}).`});return}window.__upi=r;if(v==="add")window.dispatchEvent(new Event("etp-upi"));else{navFromRef.current=v;sV("add")}};
  useEffect(()=>{try{const p=new URLSearchParams(location.search);if(p.get('action')==='add'){history.replaceState(null,'','./');sV('add')}if(p.get('view')==='stats'){history.replaceState(null,'','./');sV('stats')}if(p.get('view')==='threads'){history.replaceState(null,'','./');sV('threads')}if(p.get('view')==='groceries'){history.replaceState(null,'','./');sV('groceries')}}catch{}},[]);
  useEffect(()=>{const run=()=>{try{checkLoanReminders(dRef.current)}catch(e){}};const t0=setTimeout(run,5000),iv=setInterval(run,30*60*1000);return()=>{clearTimeout(t0);clearInterval(iv)}},[]);
  useEffect(()=>{if(typeof Notification==='undefined'||Notification.permission!=='granted')return;const timers=[];const sched=(time,kind,enabled)=>{if(!enabled||!time)return;const[hh,mm]=time.split(':').map(Number);const now=new Date(),next=new Date();next.setHours(hh,mm,0,0);if(next<=now)next.setDate(next.getDate()+1);timers.push(setTimeout(()=>fireNotif(dRef.current,kind),next-now))};sched(d.morningTime,'morning',d.morningEnabled);sched(d.eveningTime,'evening',d.eveningEnabled);const pwc=pwOf(d).cfg;sched(pwc.remindAt,'pricewatch',pwc.remindOn);return()=>timers.forEach(clearTimeout)},[d.morningEnabled,d.morningTime,d.eveningEnabled,d.eveningTime,d.priceWatch]);
  // Planner: once a day, mention the category that is furthest ahead of its plan.
  useEffect(()=>{if(d.loading)return;try{const w=planWarnings(d);if(!w.length)return;const key="etp-plan-warn-"+new Date().toDateString()+"-"+(activeUser?.id||"");if(localStorage.getItem(key))return;localStorage.setItem(key,"1");sNotice({title:"📋 Plan check",body:planWarnText(w[0],d.currency)+(w.length>1?" ("+(w.length-1)+" more in Monthly Budget → Planner)":"")})}catch(e){}},[d.loading]);
  // In-app catch-up (the reliable path on iOS, where closed-app scheduled push isn't possible)
  useEffect(()=>{if(d.loading)return;const todayK=new Date().toDateString();const due=[];const chk=(kind,enabled,time)=>{if(!enabled||!time)return;const[hh,mm]=time.split(':').map(Number);const tt=new Date();tt.setHours(hh,mm,0,0);if(Date.now()<tt.getTime())return;const key='etp-notice-'+kind+'-'+(activeUser?.id||'');if(localStorage.getItem(key)===todayK)return;due.push({kind,key})};chk('evening',d.eveningEnabled,d.eveningTime);const pwc=pwOf(d).cfg;chk('pricewatch',pwc.remindOn,pwc.remindAt);if(due.length){const it=due[due.length-1];try{localStorage.setItem(it.key,todayK)}catch{}sNotice(it.kind==='pricewatch'?{title:'🎯 Price Watch check-in',body:pwNotifBody(dRef.current)}:{title:"💰 Log today's expenses",body:eveningBody(dRef.current)})}},[d.loading]);
  useEffect(()=>{if(d.loading||d.backupFreq==="off")return;const interval=d.backupFreq==="weekly"?7*864e5:30*864e5;if(Date.now()-d.lastBackupAt<interval)return;const dd=dRef.current;(async()=>{const json=await buildBackupJSON(dd,true);const token=localStorage.getItem("gd_token");if(token){try{await gdUpload(json);pst({lastBackupAt:Date.now()});sNotice({title:"☁️ Auto-backup complete",body:"Data backed up to Google Drive"})}catch(e){sNotice({title:"⚠️ Auto-backup failed",body:"Drive upload failed — open Backup settings to reconnect"})}}else{const fname=`expense-backup-${new Date().toISOString().slice(0,10)}.json`;const blob=new Blob([json],{type:"application/json"});if(navigator.share&&navigator.canShare&&navigator.canShare({files:[new File([blob],fname,{type:"application/json"})]})){try{await navigator.share({title:"Expense Tracker Backup",files:[new File([blob],fname,{type:"application/json"})]});pst({lastBackupAt:Date.now()});return}catch(e){if(e.name==="AbortError")return}}const url=URL.createObjectURL(blob),a=document.createElement("a");a.href=url;a.download=fname;document.body.appendChild(a);a.click();setTimeout(()=>{document.body.removeChild(a);URL.revokeObjectURL(url)},500);pst({lastBackupAt:Date.now()})}})()},[d.loading]);
  useEffect(()=>{const run=()=>{const dd=dRef.current;if(!dd||dd.loading||!dd.recurring||!dd.recurring.length)return;const{newExpenses,updatedRecurring}=pr(dd.recurring,dd.expenses);if(newExpenses.length>0)pst({expenses:[...newExpenses,...dd.expenses].sort((a,b)=>b.date-a.date),recurring:updatedRecurring})};const onVis=()=>{if(document.visibilityState==="visible")run()};window.addEventListener("focus",run);document.addEventListener("visibilitychange",onVis);const iv=setInterval(run,6e4);return()=>{window.removeEventListener("focus",run);document.removeEventListener("visibilitychange",onVis);clearInterval(iv)}},[]);

  if(d.loading)return t("div",{style:{background:c.bg,color:c.tx,height:"100dvh"},className:"f ia jc",children:t("div",{style:{fontFamily:c.hf,fontSize:17,fontWeight:600,color:c.td},children:"Loading…"})});

  const nav=!["newAccount","editAccount","newCard","editCard","newRecurring","editRecurring","newBill","editBill","newGoal","editGoal","newInvestment","editInvestment","newTransfer","newProfile","editProfile","backup","howToUse"].includes(v);
  c.hf=(d.fontPrefs&&d.fontPrefs.txtFont&&d.fontPrefs.txtFont!=="system")?gTF(d):(THEMES[theme]||darkC).hf;
  const fzScale=gFZ(d);
  const fzH=`${(vpH/fzScale).toFixed(2)}px`;
  const fzW=fzScale!==1?`${(100/fzScale).toFixed(4)}%`:"100%";
  // Text-size scaling used to rely on the CSS `zoom` property, which several
  // browsers/WebViews don't implement (it silently no-ops there, so "Small"/
  // "Large" appeared to do nothing at all). `transform:scale` is universally
  // supported; we size the shell to its pre-scale dimensions the same way
  // `zoom` used to, then visually scale it up/down so the rendered result
  // still exactly fills the viewport.
  AW=computeAW(vpW,vpH);
  document.documentElement.style.setProperty("--aw",AW+"px");
  const dv={...d,expenses:(d.expenses||[]).filter(e=>!e.archived),openingBalances:d.openingBalances||[]};
  return o("div",{id:"app-shell",style:{background:c.bgg,color:c.tx,fontFamily:'var(--tf)',height:fzH,maxHeight:fzH,width:fzW,overflow:"hidden",display:"flex",flexDirection:"column",alignItems:"center",transform:fzScale!==1?`scale(${fzScale})`:undefined,transformOrigin:"top left",boxSizing:"border-box",paddingTop:"calc(52px + max(env(safe-area-inset-top),var(--sat-fb,0px)))"},className:"",children:[
    t(Gr,{}),
    t(AppHeader,{onUndo:undoStep,onRedo:redoStep,canUndo:histRef.current.u.length>0,canRedo:histRef.current.r.length>0,showPie:v!=="calendar",onWealth:()=>{if(v==="wealthTracker")return;_wtFrom=v;sV("wealthTracker")},onMenu:()=>{sSbFocus(null);sSbar(true)},onSearch:()=>sV("search"),onToggleTheme:toggleTheme,isDark,theme,onHome:()=>{sFlt(null);sAtx(null);if(scrollRef.current)scrollRef.current.scrollTop=0;sV("home")},onThreads:()=>{if(v==="threads")return;if(!["threadDetail","newThread","editThread"].includes(v))thrFromRef.current=v;sV("threads")},onDiary:()=>{navFromRef.current=v;sV("diary")}}),
    d.expenses.some(e=>e.archived)&&(d.openingBalances||[]).length>0&&o("div",{style:{margin:"10px 16px 0",padding:"14px 16px",background:"#7f1d1d",border:"1px solid #ef4444",borderRadius:14,display:"flex",alignItems:"flex-start",gap:12,width:"calc(100% - 32px)",maxWidth:408,boxSizing:"border-box"},children:[t("span",{style:{fontSize:22,flexShrink:0},children:"⚠️"}),o("div",{className:"f1",children:[t("div",{style:{fontSize:14,fontWeight:700,color:"#fef2f2",marginBottom:4},children:"Reconcile archived your transactions"}),t("div",{style:{fontSize:12,color:"#fca5a5",lineHeight:1.5,marginBottom:10},children:d.expenses.filter(e=>e.archived).length+" transactions were archived. Tap below to restore all of them immediately."}),t("button",{onClick:doRevertAllReconcile,className:"act98 tr",style:{padding:"10px 20px",background:"#ef4444",border:"none",borderRadius:10,color:"#fff",fontWeight:700,fontSize:14},children:"Restore all transactions now"})]})]})  ,
    notice&&o("div",{onClick:()=>{if(notice.title.includes("Log"))sV("add");sNotice(null)},style:{margin:"10px 16px 0",padding:"13px 14px",background:`linear-gradient(135deg,${c.ac}1f 0%,${c.sfg} 60%)`,border:`1px solid ${c.ac}40`,borderRadius:14,display:"flex",alignItems:"flex-start",gap:10,cursor:"pointer",width:"calc(100% - 32px)",maxWidth:408,boxSizing:"border-box"},children:[o("div",{className:"f1 minw0",children:[t("div",{style:{fontSize:13,fontWeight:600,color:c.tx,marginBottom:2},children:notice.title}),t("div",{style:{fontSize:12,color:c.td,lineHeight:1.45},children:notice.body})]}),t("button",{onClick:e=>{e.stopPropagation();sNotice(null)},style:{background:"transparent",border:"none",color:c.tm,flexShrink:0,padding:2,display:"flex"},children:t(X,{size:15})})]}),
    t(IOSTip,{}),
    o("div",{className:"r w100",style:{maxWidth:AW,flex:1,minHeight:0,background:c.bg,overflow:"hidden",display:"flex",flexDirection:"column"},children:[
      o("div",{key:"vw-"+v,ref:scrollRef,className:vwCls,style:{paddingBottom:"var(--nav-clear)",flex:1,overflowY:"auto",WebkitOverflowScrolling:"touch"},children:[
        v==="home"&&t(Home,{data:dv,persist:pst,onTx:sAtx,onView:sV,onSetBudget:b=>pst({budget:b}),onFlt:sFlt,onUseProfile:p=>sProfToUse(p),onTour:()=>sShowTour(true),onAddExpenses:aEMany,upiDot:upiPill&&!d.loading,onUpi:upiFromClipboard}),
        v==="calendar"&&t(Calend,{data:dv,onTx:sAtx,onFlt:sFlt,onDiary:()=>{navFromRef.current="calendar";sV("diary")},presetAdd:(ts,k)=>{window.__pd=ts;window.__pt=k||"expense";sV("add")},onExplore:(y,m)=>{window.__emYr=y;window.__emMo=m;navFromRef.current="calendar";sV("exploreMonth")}}),
        v==="exploreMonth"&&t(MonthTools,{data:dv,yr:window.__emYr??new Date().getFullYear(),mo:window.__emMo??new Date().getMonth(),onTx:sAtx,onFlt:sFlt,onClose:()=>sV(navFromRef.current||"calendar")}),
        v==="stats"&&t(Stats,{data:dv,onTx:sAtx,onView:(id)=>{navFromRef.current="stats";sV(id)},onFlt:sFlt,persist:pst,onReimburse:(e)=>sReimbT(e),onUnreimburse:unReimburse}),
        v==="summary"&&t(Summary,{data:dv,persist:pst,onTx:sAtx,onFlt:sFlt,onMarkPaid:mBP,onView:(id)=>{navFromRef.current="summary";sV(id)},onCard:(id)=>{cdFromRef.current="summary";sCdId(id);sV("cardDetail")}}),
        v==="calculators"&&t(CalculatorsScreen,{data:dv,persist:pst,onView:(id)=>{navFromRef.current="calculators";sV(id)}}),
        v==="add"&&t(Editor,{onUpi:upiFromClipboard,data:d,onSave:sFE,onSaveMany:sFEMany,onCancel:()=>sV("home"),persist:pst,onView:(id)=>{navFromRef.current="add";if(typeof id==="string"&&id.startsWith("transfer:")){sEXfer(null);sMvPreset({mode:id.slice(9)});sV("transfer")}else sV(id)},onCardPayment:({cardId,accountId,amount,date})=>{aCP({cardId,accountId,amount,date});sV("home")},presetDate:window.__pd,presetType:window.__pt,presetMode:window.__pm,clearPreset:()=>{window.__pd=null;window.__pt=null;window.__pm=null}}),
        v==="edit"&&ed&&t(Editor,{data:d,onSave:({expense,lends,newPeople})=>uE({...ed,...expense},lends,newPeople),onCancel:()=>{sEd(null);sV(navFromRef.current||"home")},editing:ed,persist:pst,onView:(id)=>{sEd(null);sV(id)}}),
        v==="more"&&t(More,{data:d,onClose:()=>sV("home"),onView:(id)=>{navFromRef.current="more";sV(id)}}),
        v==="upiShortcut"&&t(UpiShortcut,{onClose:()=>sV("home"),onPaste:()=>{navFromRef.current="upiShortcut";upiFromClipboard()}}),
        v==="search"&&t(SrchS,{data:dv,onClose:()=>sV("home"),onTx:sAtx,onView:sV}),
        v==="accounts"&&t(Accts,{data:dv,onClose:()=>sV(navFromRef.current),onAdd:()=>sV("newAccount"),onDelete:dA,onEdit:a=>{sEAcc(a);sV("editAccount")},onSelect:a=>{sAdId(a.id);sV("acctDetail")},onReconcile:()=>sV("reconcile"),onHistory:()=>{navFromRef.current="accounts";sV("monthHist")}}),
        v==="acctDetail"&&adId&&t(AcctDet,{data:dv,acctId:adId,onClose:()=>sV("accounts"),onEdit:()=>{const a=d.accounts.find(x=>x.id===adId);sEAcc(a);sV("editAccount")},onTx:sAtx,onDelete:toId=>{dA(adId,toId);sAdId(null);sV("accounts")},onRevertReconcile:doRevertReconcile}),
        v==="reconcile"&&t(Reconcile,{data:dv,onClose:()=>sV("accounts"),onReconcile:(entries)=>{doReconcile(entries);sV("accounts")},onEditEntry:doEditReconcile,onDeleteEntry:doDeleteReconcile}),
        v==="monthHist"&&t(MonthHist,{data:dv,onClose:()=>sV(navFromRef.current||"accounts")}),
        v==="newAccount"&&t(NewAcc,{onSave:a=>{aA(a);sV("accounts")},onCancel:()=>sV("accounts")}),
        v==="editAccount"&&eAcc&&t(NewAcc,{onSave:a=>{uA({...eAcc,...a});sEAcc(null);sV("accounts")},onCancel:()=>{sEAcc(null);sV("accounts")},editing:eAcc}),
        v==="rules"&&t(Rules,{data:d,persist:pst,onClose:()=>sV(navFromRef.current)}),
        v==="cards"&&t(CardsHub,{data:d,onClose:()=>sV("home"),onAdd:()=>sV("newCard"),onPay:aCP,onUpdateCard:uC,onTx:sAtx,onAddExpenses:aEMany,onMarkChecked:markStmtChecked,onPatchExpense:patchExpense,onEdit:cr=>{cdFromRef.current="cards";sCdId(cr.id);sECa(cr);sV("editCard")},onCashback:()=>{navFromRef.current="cards";sV("cashback")},onSelect:cr=>{cdFromRef.current="cards";sCdId(cr.id);sV("cardDetail")},onFlt:sFlt,onReorder:(newCards)=>pst({cards:newCards})}),
        v==="cashback"&&t(CashbackSummary,{data:d,onSaveCard:uC,onBulkEdit:bulkEdit,onClose:()=>sV(navFromRef.current&&navFromRef.current!=="cashback"?navFromRef.current:"cards"),onSelectCard:cr=>{cdFromRef.current="cashback";sCdId(cr.id);sV("cardDetail")}}),
        v==="cardDetail"&&cdId&&t(CardDet,{data:d,cardId:cdId,onBulkEdit:bulkEdit,onSaveCard:uC,onClose:()=>{const b=cdFromRef.current||"cards";cdFromRef.current="cards";sV(b)},onEdit:()=>{const cr=(d.cards||[]).find(x=>x.id===cdId);sECa(cr);sV("editCard")},onPay:({accountId,amount})=>aCP({cardId:cdId,accountId,amount,date:Date.now()}),onEditPay:(id,patch)=>uCP(id,patch),onDeletePay:(id)=>dCP(id),onDelete:()=>{dC(cdId);sCdId(null);sV("cards")},onTx:sAtx,onAddStmt:aSt,onUpdStmt:uSt,onDelStmt:dSt,onCardReconcile:doCardReconcile,onRevertCardReconcile:doRevertCardReconcile}),
        v==="newCard"&&t(NewCard,{onSave:cr=>{aC(cr);sV("cards")},onCancel:()=>sV("cards")}),
        v==="editCard"&&eCa&&t(NewCard,{onSave:cr=>{uC({...eCa,...cr});sECa(null);sV("cardDetail")},onCancel:()=>{sECa(null);sV("cardDetail")},editing:eCa}),
        v==="transfer"&&t(MoveMoney,{data:d,persist:pst,editing:eXfer,preset:mvPreset,onSave:m=>{moveMoney(m);sEXfer(null);sMvPreset(null);sV(navFromRef.current||"home")},onCancel:()=>{sEXfer(null);sMvPreset(null);sV(navFromRef.current||"home")}}),
        v==="recurring"&&t(Recur,{data:d,persist:pst,onAdd:(tp)=>{sRecPre(tp||null);sV("newRecurring")},onDelete:dR,onStop:stR,onResume:rsR,onEdit:r=>{sERec(r);sV("editRecurring")},onClose:()=>sV(navFromRef.current)}),
        v==="newRecurring"&&t(NewRec,{data:d,preset:recPre,onSave:r=>{aR(r);sV("recurring")},onCancel:()=>sV("recurring")}),
        v==="editRecurring"&&eRec&&t(NewRec,{data:d,editing:eRec,onSave:r=>{uR({...eRec,...r});sERec(null);sV("recurring")},onCancel:()=>{sERec(null);sV("recurring")}}),
        v==="profiles"&&t(Profs,{data:d,onClose:()=>sV(navFromRef.current),onAdd:()=>sV("newProfile"),onEdit:p=>{sEProf(p);sV("editProfile")},onUse:p=>sProfToUse(p),onDelete:dP,onLogMany:es=>{aEMany(es);sV("home")},onReorder:newProfs=>pst({profiles:newProfs}),onFillCats:fillProfCats}),
        v==="newProfile"&&t(NewProf,{data:d,preset:profPreset,onSave:p=>{aP(p);const back=profPreset?"categories":"profiles";sProfPreset(null);sV(back)},onCancel:()=>{const back=profPreset?"categories":"profiles";sProfPreset(null);sV(back)}}),
        v==="editProfile"&&eProf&&t(NewProf,{data:d,editing:eProf,onSave:p=>{uP(p);sEProf(null);sV("profiles")},onCancel:()=>{sEProf(null);sV("profiles")}}),
        v==="bills"&&t(Bills,{data:d,onClose:()=>sV(navFromRef.current),onAdd:()=>{sEBi(null);sV("newBill")},onEdit:b=>{sEBi(b);sV("editBill")},onDelete:dBi,onMarkPaid:mBP}),
        v==="newBill"&&t(NewBill,{data:d,onSave:b=>{aBi(b);sV("bills")},onCancel:()=>sV("bills")}),
        v==="editBill"&&eBi&&t(NewBill,{data:d,editing:eBi,onSave:b=>{uBi({...eBi,...b});sEBi(null);sV("bills")},onCancel:()=>{sEBi(null);sV("bills")}}),
        v==="goals"&&t(Goals,{data:d,onClose:()=>sV(navFromRef.current),onAdd:()=>{sEGo(null);sV("newGoal")},onEdit:g=>{sEGo(g);sV("editGoal")},onDelete:dGo,onContribute:(g,amt)=>uGo({...g,currentBalance:(g.currentBalance||0)+amt})}),
        v==="newGoal"&&t(NewGoal,{data:d,onSave:g=>{aGo(g);sV("goals")},onCancel:()=>sV("goals")}),
        v==="editGoal"&&eGo&&t(NewGoal,{data:d,editing:eGo,onSave:g=>{uGo({...eGo,...g});sEGo(null);sV("goals")},onCancel:()=>{sEGo(null);sV("goals")}}),
        v==="threads"&&t(ThreadsHub,{data:d,persist:pst,onClose:()=>sV(thrFromRef.current||"home"),onOpen:id=>{navFromRef.current="threads";sThId(id);sV("threadDetail")},onNew:()=>{navFromRef.current="threads";sV("newThread")},onEdit:th=>{navFromRef.current="threads";sThId(th.id);sETh(th);sV("editThread")},onDelete:id=>{dTh(id);sV("threads")}}),
        v==="threadDetail"&&thId&&t(ThreadDetail,{data:d,persist:pst,threadId:thId,onClose:()=>{sThId(null);sV(navFromRef.current||"home")},onEdit:th=>{sETh(th);sV("editThread")},onDelete:dTh,onSelectExpense:e=>sAtx(e),onAddNote:addThNote,onUpdateNote:updThNote,onDeleteNote:delThNote,onSetNotes:setThNotes,onSnapshotNow:snapshotNow,onBulkEdit:bulkEdit}),
        v==="newThread"&&t(NewThread,{data:d,persist:pst,onSave:th=>{const id=aTh(th);sThId(id);sV("threadDetail")},onCancel:()=>sV(navFromRef.current||"home")}),
        v==="editThread"&&eTh&&t(NewThread,{data:d,persist:pst,editing:eTh,onSave:th=>{uTh(eTh.id,th);sETh(null);sV("threadDetail")},onCancel:()=>{sETh(null);sV("threadDetail")}}),
        v==="investments"&&t(Investments,{data:d,onClose:()=>sV(navFromRef.current),onAdd:()=>{sEInv(null);sV("newInvestment")},onEdit:inv=>{sEInv(inv);sV("editInvestment")},onDelete:dInv,onUpdate:uInv,onAddExpense:aE,onView:sV}),
        v==="newInvestment"&&t(NewInvestment,{data:d,onSave:inv=>{aInv(inv);sV("investments")},onCancel:()=>sV("investments")}),
        v==="editInvestment"&&eInv&&t(NewInvestment,{data:d,editing:eInv,onSave:inv=>{uInv({...eInv,...inv});sEInv(null);sV("investments")},onCancel:()=>{sEInv(null);sV("investments")}}),
        v==="groceries"&&t(GroceriesView,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home"),onView:(id)=>{navFromRef.current="groceries";sV(id)}}),
        v==="groceryAnalytics"&&t(GroceryAnalytics,{data:d,onClose:()=>sV("groceries")}),
        v==="groceryCalendar"&&t(GroceryCalendarView,{data:d,persist:pst,onClose:()=>sV("groceries")}),
        v==="priceWatchCheckin"&&t(PriceWatchCheckin,{data:d,persist:pst,onClose:()=>sV("groceries")}),
        v==="priceWatchLog"&&t(PriceWatchLog,{data:d,onClose:()=>sV("groceries")}),
        v==="wealth"&&t(Wealth,{data:d,onClose:()=>sV(navFromRef.current)}),
        v==="salarySplit"&&t(SalarySplit,{data:d,persist:pst,onSplit:sSplitPay,onClose:()=>sV("savings")}),
        v==="savings"&&t(SavingsView,{data:d,onView:id=>{navFromRef.current="savings";sV(id)},onMoveMoney:mode=>{navFromRef.current="savings";sEXfer(null);sMvPreset({mode});sV("transfer")},onConvertLegacy:convertLegacy,onClose:()=>sV(navFromRef.current&&navFromRef.current!=="savings"?navFromRef.current:"home"),onMove:savMove,onAddPot:aSavPot,onUpdatePot:uSavPot,onDeletePot:dSavPot,onSetTarget:sSavTarget,onTx:e=>sAtx(e)}),
        v==="netWorth"&&t(NetWorth,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home")}),
        v==="advStats"&&t(AdvancedStats,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"stats"),onTx:sAtx,onFlt:sFlt}),
        v==="monthlyReport"&&t(MReport,{data:d,onClose:()=>sV(navFromRef.current)}),
        v==="budgetCalc"&&t(BudgetPage,{data:d,persist:pst,onClose:()=>sV("calculators"),onView:sV}),
        v==="reinvest"&&t(ReinvestDash,{data:d,persist:pst,onTx:sAtx,getFrom:()=>navFromRef.current,onClose:()=>sV(_rvOrigin||"wealthTracker"),onView:(id)=>{navFromRef.current="reinvest";sV(id)}}),
        v==="wealthTracker"&&t(WealthTracker,{data:d,persist:pst,onClose:()=>{const b=_wtFrom;_wtFrom=null;sV(b&&b!=="wealthTracker"?b:"home")},onView:(id)=>{navFromRef.current="wealthTracker";sV(id)}}),
        v==="zerodha"&&t(Zerodha,{data:d,persist:pst,onClose:()=>{const f=navFromRef.current;if(f==="loanTracker"&&_lnBack)_lnJump=_lnBack;_lnBack=null;sV(["loanTracker","loanFlow","las","reinvest"].includes(f)?f:"wealthTracker")},onView:(id)=>{navFromRef.current="zerodha";sV(id)}}),
        v==="bankStmt"&&t(BankStmt,{data:d,persist:pst,onTx:sAtx,onView:(id)=>{navFromRef.current="bankStmt";sV(id)},onClose:()=>sV(navFromRef.current&&navFromRef.current!=="bankStmt"?navFromRef.current:"calculators")}),
        v==="goalInvest"&&t(GoalInvest,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"calculators")}),
        v==="loanTracker"&&t(LoanTracker,{data:d,persist:pst,onClose:()=>sV(navFromRef.current&&navFromRef.current!=="loanTracker"?navFromRef.current:"wealthTracker"),onView:(id)=>{navFromRef.current="loanTracker";sV(id)}}),
        v==="loanFlow"&&t(FlowDash,{data:d,persist:pst,onClose:()=>sV(navFromRef.current&&navFromRef.current!=="loanFlow"?navFromRef.current:"wealthTracker"),onView:(id)=>{navFromRef.current="loanFlow";sV(id)}}),
        v==="categoryBudgets"&&t(CatBud,{data:d,persist:pst,onClose:()=>sV(navFromRef.current)}),
        v==="rowSettings"&&t(RowSettings,{data:d,persist:pst,onClose:()=>sV("settings")}),
        v==="settings"&&t(Settings,{data:d,persist:pst,onClose:()=>sV("home"),onBackup:()=>sV("backup"),onCategories:()=>{navFromRef.current="settings";sV("categories")},onView:sV,theme,onSetTheme:applyTheme}),
        v==="backup"&&t(Backup,{data:d,persist:pst,onClose:()=>sV("home")}),
        v==="tips"&&t(Tips,{data:d,onClose:()=>sV(navFromRef.current)}),
        v==="dailyLesson"&&t(DailyLesson,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home")}),
        v==="autopilot"&&t(Autopilot,{data:d,onClose:()=>sV(navFromRef.current||"home")}),
        v==="wrapped"&&t(Wrapped,{data:d,onClose:()=>sV(navFromRef.current||"home")}),
        v==="debtPlan"&&t(DebtPlan,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home")}),
        v==="las"&&t(LASView,{data:d,persist:pst,onClose:()=>{const f=navFromRef.current;if(f==="loanTracker"&&_lnBack)_lnJump=_lnBack;_lnBack=null;sV(f&&f!=="las"&&f!=="zerodha"?f:"wealthTracker")},onView:(id)=>{navFromRef.current="las";sV(id)}}),
        v==="merchantRules"&&t(MerchantRulesView,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home")}),
        v==="breakdown"&&t(Breakdown,{data:d,persist:pst,onClose:()=>sV(navFromRef.current),onTx:sAtx}),
        v==="budgetTrack"&&t(BudgetTrack,{data:d,onClose:()=>sV(navFromRef.current),onRepay:repayMonth,onOpenLoans:()=>{navFromRef.current="budgetTrack";sV("budgetLoans")},onCardPay:aCP}),
        v==="annualExp"&&t(AdvancedStats,{data:d,persist:pst,onClose:()=>sV(navFromRef.current||"home"),onTx:sAtx,onFlt:sFlt,initialBasis:"PLAN"}),
        v==="budgetLoans"&&t(BudgetLoans,{data:d,onClose:()=>sV(navFromRef.current),onPay:payBL,onDelete:dBL,onDeletePay:delPayBL,onEditPay:editPayBL,onUpdate:uBL,onOpenTracker:()=>{navFromRef.current="budgetLoans";sV("budgetTrack")}}),
        v==="diary"&&t(LendingDiary,{data:d,onClose:()=>sV(navFromRef.current),onAddPerson:addLedgerPerson,onUpdatePerson:updLedgerPerson,onDeletePerson:delLedgerPerson,onAddEntry:addLedgerEntry,onDeleteEntry:delLedgerEntry,onEditEntry:editLedgerEntry}),
        v==="categories"&&t(CatMgr,{data:d,persist:pst,onClose:()=>sV(navFromRef.current),onQuickProfile:(preset)=>{sProfPreset(preset);navFromRef.current="categories";sV("newProfile")}}),
        v==="chat"&&t(Chat,{data:d,onAddExpense:aE,onView:sV,onClose:()=>sV("home")}),
        v==="moneyChat"&&t(MoneyChat,{data:dv,onClose:()=>sV(navFromRef.current||"home")}),
        v==="subAudit"&&t(SubAudit,{data:dv,onClose:()=>sV(navFromRef.current||"home"),onFlt:sFlt}),
        v==="payslips"&&t(Payslips,{data:d,persist:pst,onClose:()=>sV(navFromRef.current&&navFromRef.current!=="payslips"?navFromRef.current:"home")}),
        v==="docScan"&&t(DocScan,{data:d,onPayslips:()=>sV("payslips"),onClose:()=>sV(navFromRef.current||"home"),onAddEntry:aE,onAddInvestment:aInv}),
        v==="billScan"&&t(BillScan,{data:d,onAddExpense:aE,onClose:()=>sV("home")}),
        v==="voiceAdd"&&t(VoiceAdd,{data:d,onAddMany:aEMany,onClose:()=>sV(navFromRef.current||"home")}),
        v==="howToUse"&&t(HelpCenter,{onClose:()=>sV(navFromRef.current||"home"),onView:id=>{navFromRef.current="howToUse";sV(id)},onTour:()=>sShowTour(true)}),
        v==="stmtAnalyze"&&t(StmtAnalyze,{data:d,onClose:()=>{_stmtDraft={};sV(navFromRef.current)},onAddExpenses:aEMany,onViewImports:()=>{navFromRef.current="stmtAnalyze";sV("stmtImports")},onMarkChecked:markStmtChecked,onPatchExpense:patchExpense}),
        v==="stmtImports"&&t(StmtImports,{data:d,onClose:()=>sV(navFromRef.current),onTx:sAtx}),
        v==="aiInsights"&&t(AiInsights,{data:d,onClose:()=>sV(navFromRef.current)}),
        v==="cardPayFix"&&t(CardPayFix,{data:d,onConvert:convertToCardPayment,onIgnore:ignoreCardFix,onClose:()=>sV(navFromRef.current)}),
        v==="userMgr"&&t(UserMgr,{users,activeUser,onSwitch:async u=>{await switchUser(u);sV("home")},onAdd:addUserFn,onDelete:delUserFn,onUpdate:updateUserFn,onClose:()=>sV("home")}),
        v==="upcomingExp"&&t(UpcomingExp,{data:d,onAdd:aUE,onDelete:dUE,onUpdate:uUE,onClose:()=>sV("home")}),
        v==="expPlanner"&&t(ExpPlanner,{data:d,onSave:aEP,onDelete:dEP,onClose:()=>sV(navFromRef.current||"home")}),
        v==="investCalc"&&t(InvCalc,{data:d,onSave:aIP,onDelete:dIP,onClose:()=>sV(navFromRef.current||"home")}),
      ]}),
      nav&&t(Nav,{view:v,setView:(id)=>{if(id===v){if(scrollRef.current)scrollRef.current.scrollTo({top:0,behavior:"smooth"})}else{if(id==="transfer"){navFromRef.current=v;sEXfer(null);sMvPreset(null)}sV(id)}},onQuickPick:()=>sShowQPicker(true),onVoice:()=>{navFromRef.current=v;sV("voiceAdd")}}),
    ]}),
    grocEd&&t(GrocItemsHost,{data:d,persist:pst,expense:grocEd,onClose:()=>sGrocEd(null)}),
    atx&&t(TxSht,{onAddItems:x=>{sAtx(null);sGrocEd(x)},expense:atx,accounts:d.accounts,cards:d.cards||[],threads:d.threads||[],ledger:d.ledger||[],onView:(id)=>{navFromRef.current=v;sAtx(null);sV(id)},onClose:()=>sAtx(null),onDelete:()=>dE(atx.id),onEdit:()=>{
      const e=atx;
      // A savings movement and a transfer are both transfer rows; the generic
      // Editor would save them back as type:"expense", emptying the pot and
      // counting the money as spending. Route them to editors that understand
      // what they are. Savings first -- a savings leg is also a transfer.
      if(savIsAnyLeg(e)){
        const row=savPrimary(d.expenses,e),pot=(d.savingsPots||[]).find(p=>p.id===e.potId);
        if(row&&pot){sAtx(null);sSavEdit({row,pot});return}
      }
      if(e.type==="transfer-out"||e.type==="transfer-in"){
        const legs=e.transferId?d.expenses.filter(x=>x.transferId===e.transferId):[e];
        const out=legs.find(x=>x.type==="transfer-out"),inl=legs.find(x=>x.type==="transfer-in");
        navFromRef.current=v;sAtx(null);
        sEXfer({rowId:e.id,mode:e.source==="investment"?"invest":"acc",fromId:out?out.accountId:null,toId:e.source==="investment"?(e.zfundId?"zerodha":e.invId):(inl?inl.accountId:null),amount:e.amount,date:e.date,hasTime:!!e.hasTime,note:e.note||""});
        sV("transfer");return;
      }
      navFromRef.current=v;sFlt(null);sEd(atx);sAtx(null);sV("edit");
    },onDeletePhoto:(photoId)=>dPhoto(atx.id,photoId),onChangeCategory:chE,onChangeThread:chThread,onToggleStmtChecked:toggleStmtChecked,onCashbackStatus:chCbStatus,
      onRefund:x=>sRefT(x),onUnrefund:unRefund}),
    refT&&t(RefundSht,{expense:refT,data:d,onClose:()=>sRefT(null),onSave:o2=>{doRefund(refT,o2);sRefT(null)}}),
    t(BulkBar,{data:d,onApply:bulkEdit}),
    splitPay&&t(SavSplitAsk,{key:splitPay.id,data:d,pay:splitPay,onClose:()=>sSplitPay(null),onSave:l=>{const x=savSplitPatch(d,splitPay,l);if(x)pst(x);sSplitPay(null)}}),
    savEdit&&t(SavMoveSht,{data:d,pot:savEdit.pot,kind:savEdit.row.savingsKind,editing:savEdit.row,onClose:()=>sSavEdit(null),onSave:m=>{savEditMove(m);sSavEdit(null)}}),reimbT&&t(ReimburseSht,{expense:reimbT,currency:d.currency,onConfirm:(amount,date)=>{doReimburse(reimbT,amount,date);sReimbT(null)},onClose:()=>sReimbT(null)}),profToUse&&t(UseProf,{profile:profToUse,data:d,onSave:e=>{const eid=uid();const eL=[{...e,id:eid,type:e.type||"expense"},...d.expenses].sort((a,b)=>b.date-a.date);pst({expenses:eL});sProfToUse(null)},onCancel:()=>sProfToUse(null)}),showQPicker&&t(QuickPicker,{data:d,onUse:p=>{sProfToUse(p);sShowQPicker(false)},onClose:()=>sShowQPicker(false),onManage:()=>{sShowQPicker(false);navFromRef.current=v;sV("profiles")},onCreateProfile:p=>aP(p)}),
    sbar&&t(Sidebar,{data:d,onClose:()=>{sSbar(false);sSbFocus(null)},onView:(id)=>{navFromRef.current=v;if(typeof id==="string"&&id.startsWith("thread:")){sThId(id.slice(7));sV("threadDetail")}else sV(id)},activeUser,onUpdateUser:updateUserFn,focusSection:sbFocus}),
    flt&&t(FilteredTxSheet,{title:flt.title,items:flt.items,accounts:d.accounts,cards:d.cards||[],currency:d.currency,onClose:()=>sFlt(null),onHome:()=>{sFlt(null);sV("home")},onTx:sAtx}),
    showTour&&t(GuidedTour,{force:true,onDone:()=>sShowTour(false)}),
  ]})
}

// Contextual action for the bottom nav's centre button. A screen registers one with useNavAction(); the latest
// registration wins and is dropped on unmount, so there is only ever one add / manage / save button on screen (the nav's).
let _navActs=[];const _navSub=new Set();
const _navPub=()=>{const a=_navActs[_navActs.length-1]||null;_navSub.forEach(f=>f(a))};
function useNavAction(label,onClick,opts){
  const ref=useRef(onClick);ref.current=onClick;const icon=opts&&opts.icon,disabled=!!(opts&&opts.disabled);
  useEffect(()=>{if(!label)return;const a={label,icon,disabled,run:()=>ref.current&&ref.current()};_navActs.push(a);_navPub();return()=>{_navActs=_navActs.filter(x=>x!==a);_navPub()}},[label,icon,disabled]);
}
