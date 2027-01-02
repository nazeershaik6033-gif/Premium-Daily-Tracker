# Expense Tracker Pro — guide for Claude

A personal-finance PWA. No build step: GitHub Pages serves this folder as it is.

## How the code is laid out
- `index.html`: head, CSP, the splash markup, and the ordered list of `<script src>` tags. Read it only to add or remove a file.
- `css/app.css`: all global CSS (themes, motion, nav, lists). Components mostly use inline `style`.
- `js/`: **classic scripts, not modules.** They share one global scope and run in the order `index.html` lists them. Any top-level `function` or `const` in one file can be used from any other file inside a function or component body.
- `sw.js`: offline cache. It reads the list of `js/` and `css/` files from `index.html` when it installs, so a new file needs no edit there.
- `lib/`: the picture (Tesseract) and PDF (pdf.js) readers, shipped with the app so payslips and PDFs are read with no internet. Large minified files: never read them. See `lib/README.md`.
- `tests/run.js`: Playwright tests (`npm test`), run in parallel workers (`ETP_WORKERS`, default up to 4). Where the CDNs are blocked, set `ETP_LIBS_DIR` (see the file header).
- `mcp/`: MCP server (Node, no dependencies) so Claude can answer questions about the user's data. It loads every `js/` file except `splash.js` and `boot.js` into a Node `vm` and reads a backup `.json`; see `mcp/README.md`. `tests/mcp.js` tests it (part of `npm test`).

## Saving tokens
1. Pick the file from the map below and read only that file, or only the part you need.
2. To find where something is defined: `grep -rn -E "^(function|const|let) Name\b" js/`
3. To find where it is used: `grep -rln "Name" js/`
4. Don't read `index.html`, `js/data/lessons.js` (a text library) or `css/app.css` unless the task is about them.

## Rules when changing code
- Visual design follows `docs/aurora-spec.md` (Aurora): one gradient hero per screen, type sizes 12/13/15/17/22/34, sentence-case labels (no spaced capitals), lakh grouping via `fm`/`numLoc`, colours only from `c.*`. Keep every feature.
- Put new code in the file for its feature. Make a new file only for a new feature, and add its `<script src>` tag to `index.html` after every file it uses **at load time**. `tests/run.js` fails if a file in `js/` or `css/` is not loaded, or if `index.html` loads a file that doesn't exist.
- Code that runs while a file loads (a top-level `const x = f()`, an IIFE) must use only names from that file or from earlier files. Functions called later, from components or event handlers, can live anywhere.
- No `import`/`export`, and no top-level name may appear twice anywhere in `js/` (all files share one scope).
- Keep lines short. Avoid adding single lines over ~300 characters, so edits stay cheap.
- Elements are built without JSX: `t(type, props)` for one child, `o(type, {children:[...]})` for several. Both are defined in `js/core/setup.js`. Theme colours are `c.*` (`js/core/theme.js`). Use the atoms in `js/ui/atoms.js` (`Sht` for bottom sheets, `FI` for inputs, `TR` for rows…).
- Data is one object saved with `persist({...})`, set up in `App()` (`js/app.js`). It is stored through `window.storage` under `etp-data-<user>`. A new top-level data field must also be added where `App` loads data and in the `strip` function that saves it.
- Top-level code in `js/` (other than `splash.js`/`boot.js`) also runs in Node for `mcp/`, with stand-ins for `document`, `localStorage` and React. Don't make load-time code depend on a real page.
- An MCP tool reads data through the app's own functions (`ab`, `cc`, `loanState`, `sumBuild`…) rather than repeating the maths. Put it in `mcp/tools.js`.
- Run `npm test` after a change.

## File map (in load order)
| File | What is in it |
|---|---|
| js/splash.js | Loading splash, service-worker registration, start-up storage checks and backup |
| js/core/setup.js | React globals, `t`/`o` element helpers, inline SVG icons |
| js/core/theme.js | Themes (`c` colours, dark/light/Studio…), layout tokens, `computeAW` |
| js/data/lessons.js | `LESSONS` daily-lesson library (data only) |
| js/data/pay-matrix.js | 7th CPC `PAY_MATRIX` (`pmCell`, `pmNext`, `pmPromote`), D.A. rates `PM_DA`/`pmDaAt`, each rise with its announcement date (`PM_DA_ANN`, `pmDaNews`; a new rise goes in both `PM_DA` and `PM_DA_ANN`) |
| js/core/categories.js | Default categories `CE`/`CI`, custom categories, Needs-vs-Wants, frequencies, currencies |
| js/core/utils.js | `uid`, money and date formatting, time of day, AI date parsing, SMS/receipt date and time (`txnWhen`), recurring-expense helpers |
| js/core/upi-receipt.js | Parsing UPI receipts from the clipboard |
| js/core/txn-helpers.js | Duplicate check, expense↔lending link, transfer pairs, card-bill detection, card cycles |
| js/core/storage-export.js | IndexedDB files, backup helpers, CSV/Excel/PDF transaction export |
| js/core/networth-quarterly.js | Signed % fields, quarterly net-worth helpers |
| js/ui/atoms.js | Shared UI atoms: `Gr Hr Pl Mast CountUp FloatingSave NeuBtn Sht FI TR` |
| js/ui/entry-rows.js | Entry-row display prefs, `TX` transaction row, `Pulse`, `IOSTip` |
| js/ui/header-sidebar.js | `Logo`, `AppHeader`, `Sidebar` (`SB_META` tiles), quotes |
| js/core/engines.js | Merchant memory, cash-flow forecast, threshold alerts, streaks/badges, payoff simulation, month stats |
| js/core/ai-notify-rules.js | Claude-app handoff, AI mode, notifications, `Rules`, `ReimbLinkSht` |
| js/app.js | `App()`: state, load/save, routing between views, modals; `useNavAction` |
| js/ui/nav.js | Bottom nav `Nav` (Home, Calendar, add, Stats, Summary) |
| js/features/home.js | `Home`, shortcut row (`HOME_SC`, `HomeShortcuts`, `HomeScSheet`, its search `homeFind`), special income, alerts, filtered transaction sheet |
| js/features/daily-lesson.js | `DailyLesson` |
| js/features/autopilot-wrapped.js | Merchant rules view, `Autopilot`, `Wrapped` year in review |
| js/features/las-pledge.js | LAS pledge receipts: parsing, `LASView` |
| js/features/debt-plan.js | `DebtPlan`, `BudgetBlock` |
| js/features/budget-tools.js | `Breakdown` (50/30/20), `BudgetTrack`, `CardBillPaySheet`, `BudgetLoans` |
| js/ui/ai-chat-box.js | Reusable `AiChatBox` |
| js/features/statement-imports.js | `StmtImports` |
| js/ui/category-picker.js | `CatSearchSheet`, `CatField` |
| js/features/statement-analyzer.js | Card statement parsing and `StmtAnalyze` |
| js/features/ai-insights.js | `AiInsights`, money chat context, `SubAudit`, `DocScan` |
| js/features/lending-diary.js | `LendingDiary`, `Avatar`, photo gallery |
| js/features/calendar.js | `MonthTools` |
| js/features/groceries-helpers.js | Grocery item maths (`grocItemsOf`, `grocSum`…) |
| js/features/price-watch-data.js | Price Watch data helpers (`PW_*`, `pw*`) |
| js/core/ocr-parse.js | Tesseract loader, OCR statement/bill line parsing |
| js/core/photo-read.js | Reads bills, screenshots and lists on the phone (`prLines`, `prBill`, `prStmt`, `prDated`); AI sees cut-outs of unclear lines only after a tap (`prAskAI`, `PrNote`). Every photo reader must go through this first |
| js/features/groceries-trips.js | `GroceryEditor`, `GrocTripCard`, grocery calendar, category/sub-category sheets, grocery PDF |
| js/features/groceries-items.js | Monthly items/staples, `GroceriesView`, `GroceryAnalytics` |
| js/features/groceries-smart.js | Groceries: what runs out this week (`gsSoon`, `GsSoon`), cheapest shop (`gsBest`, `gsBasket`), monthly budget (`gsBudget`), waste and overbuying (`gsOver`, `GsWaste`). Saved in `groceryPlan` |
| js/features/price-watch-ui.js | `PriceWatchView`, check-in, log, product sheets |
| js/features/calendar-view.js | `Calend` calendar screen and its filter sheet |
| js/ui/charts.js | `SvgBar`, `SvgDonut`, `SvgArea` |
| js/features/stats.js | `Stats`, `MonthEndReport`, `MonthCompare` |
| js/features/editor.js | `Editor` (add/edit transaction), amount keypad `AmountPad`, `TimeField` |
| js/features/more.js | `More`, `UpiShortcut` guide |
| js/features/reconcile-history.js | `Reconcile`, `MonthHist` |
| js/features/search.js | `SrchS` search screen |
| js/features/accounts.js | `Accts`, account ledger `AcctDet`, `NewAcc` |
| js/features/cards-hub.js | `CardsHub`, `Cards`, milestones, payment history, statements |
| js/features/card-cashback.js | Cashback, `CardDet`, `PaySht`, `NewCard` |
| js/features/bills.js | `Bills`, `NewBill` |
| js/features/savings.js | Savings pots/moves `SavingsView`, `Goals` |
| js/features/threads-notes.js | Thread notes tree, `ThreadSummary`, `ThreadAssistant` |
| js/features/threads-hub.js | `ThreadsHub`, `ThreadDetail`, thread sheets |
| js/features/investments.js | `Investments`, `NewInvestment` |
| js/features/net-worth.js | `NetWorth`, `Wealth` (quarterly net worth) |
| js/features/budgets.js | `MReport`, `CatBud` category budgets |
| js/features/year-planner.js | `YearPlanner` |
| js/features/settings-tools.js | Settings blocks: users, upcoming expenses, investment calculator, expense planner, currencies, threshold rules, row settings, month-end rule |
| js/features/settings.js | `Settings`, `Backup` (backup/restore/import) |
| js/features/recurring.js | Recurring expenses: `RecCatalog`, `Recur`, `NewRec` |
| js/features/savings-plans.js | Recurring savings (`savingsAuto.plans`, posted by `savAutoRun`, listed on the Recurring screen by `SavPlanList`) and `SalarySplit` with the question after a salary is logged (`SavSplitAsk`) |
| js/features/profiles.js | Quick-add profiles: `Profs`, `QuickPicker`, `NewProf`, `UseProf`, `LogAllSheet` |
| js/features/move-money.js | `MoveMoney` (transfers, ATM, card bill, savings, Zerodha funds) |
| js/ui/tx-sheets.js | `TxSht` transaction detail, reimburse sheets, `CardPayFix` |
| js/features/advanced-stats.js | Advanced stats helpers (ITR heads, deductions), `exportAdvPdf` |
| js/features/calculators.js | Budget-line helpers and pickers, `BudgetShell` |
| js/features/planner.js | `BudgetPlanner`, `BudgetCalculator` (Monthly Budget → Planner) |
| js/features/loans.js | Loan maths, true cost and lender rules (`lnEffRate`, `lnForeQuote`, `lnPartCheck`), `lnDebts`, loan sheets (`Ln*Sheet`, `LnWizard` with "Already paying") |
| js/features/reinvest-data.js | Loan-funded reinvestment helpers (`riOf`…) |
| js/features/reinvest-trading.js | Trading profit from loan money, reinvestment sheets |
| js/features/loans-screens.js | `LoanTracker`, `LnOverview` (loans hub), `LnDetail` (loan page with tabs), `LnCostCard`, `LnHomeCard`, `LoanTrackerCard` |
| js/features/loan-advisor.js | `LnAdvisorSheet` payoff advisor: lump sum (which loan, prepay vs invest, debt-free date), refinance |
| js/features/planner-icons.js | Planner icons `PLN_IC`, which icon an item shows (`plnIconOf`), the swap sheet `PlnIconSheet` |
| js/features/planner-data.js | The month as a list of entries read from every section (`plnRows`), the cash forecast `plnFlow`, done/undo/skip (`plnDone`, `plnUndo`, `plnSkip`), `billPayPatch` |
| js/features/planner-log.js | Change log of every save (`plnLogAdd`, stored under `etp-log-<user>`) with undo per change |
| js/features/planner-sections.js | `PLN_SEC`: every section's tile, number and list; `PLN_KIND`: one add/edit/delete form spec per kind of item, as pure `persist()` patches; month totals `plnSum` |
| js/features/planner-auto.js | Automations: the 32 templates `PLA` and their groups, the engine `plaRun` (run by `App`), waiting items `plaWaiting`/`plaApprove`, undo and skip. Saved in `calculators.planner.auto` |
| js/features/planner-own.js | "Make your own" automations: `OWN_WHEN`/`OWN_IF`/`OWN_DO` (starts, conditions, steps), run by the same engine as `PLA.own`, and their editor `OwnEdit` |
| js/features/planner-ui.js | `PlannerPage` (view `planner`): the five tabs, Live and Control, `PlnForm`, `PlnChanges`, `PlnArrange` |
| js/features/planner-month.js | `PlnMonth` (graph, calendar, coming up), `PlnTable` (Sheet tab, plan amounts typed in place), `PlnLineSheet`, whiteboard notes `plnNotes`/`PlnNoteSheet` |
| js/features/planner-cmd.js | Typed commands: `plnCmd` (sentence → patch, offline, through the same `PLN_KIND` forms) and `PlnCmdSheet` |
| js/features/planner-auto-ui.js | `PlnAuto`: the Auto tab, its pages `PlaPages` (group, waiting, one automation), `PlaEdit`, `PlaTest` |
| js/features/planner-board.js | `PlnBoard`: the Dashboard whiteboard, upright or sideways |
| js/features/playbook-data.js | Money playbook maths: `mgBase` (your average month), income tax `mgTax` (rates in `MG_TAX`), scheme rates `MG_SCH`, goals, life cover, rent or buy. Saved in `calculators.guide` |
| js/features/playbook-tools.js | `MG_T`: every playbook calculator as data (boxes, live defaults, answer); `mgRun`; the check-up `mgCheck` and its order `mgSteps` |
| js/features/playbook-more.js | More calculators added to `MG_T` (loans, cards, insurance, claims, tax finder, risk, funds…), the fund notebook's maths `mgFundSig`, and `MG_GRP`: the heading each calculator sits under (a new calculator must be added there) |
| js/features/playbook-chapters.js | `MG_CH`: the 18 chapters as data (lessons tied to calculators, mistakes, steps, words, a line on your own numbers). Own words only, never the book's text |
| js/features/playbook-book.js | Chapter summaries `MG_SUM`, the book pages of every chapter and lesson `MG_PG` (a new lesson in `MG_CH` needs its pages there), and the reader for the user's own PDF: `MgBookSheet`, `MgReader`. The PDF stays in IndexedDB; never put the book in the repo |
| js/features/playbook-learn.js | `MgLearn` tab, `MgChapter` page, `MgLesson` under each calculator, `MgFundLog` fund notebook |
| js/features/playbook.js | `PlaybookPage` (view `playbook`): seven tabs, one calculator (`MgTool`), goal, policy and save-every-month sheets |
| js/features/budget-page.js | `BudgetPage` |
| js/features/reinvest-dashboard.js | Reinvestment portfolio/timeline and hub data helpers |
| js/features/loan-flow-data.js | Loan money flow ("Where it went") data |
| js/features/loan-flow-ui.js | Money-flow building blocks and AI sheet |
| js/features/loan-flow-screens.js | `FlowDash` (full screen, or `embedded` in Wealth Tracker → Stats → Where it went), money-flow screens |
| js/features/reinvest-hub.js | `ReinvestDash`, reinvestment cards and sheets |
| js/features/bank-statement.js | Bank statement import: `BankStmt`, `BsImport`, `BsReview` |
| js/features/zerodha.js | Zerodha data helpers (`zj*`), `ZjLoanCard` |
| js/features/wealth-tracker.js | `WealthTracker`, `WealthStatement`, `LasCard` |
| js/features/zerodha-ui.js | `Zerodha` screen, `ZerodhaCard`, Zerodha sheets |
| js/features/goal-investing.js | `GoalInvest`, goal sheets (`gi*` helpers) |
| js/features/calculators-screen.js | `CALCULATORS` tile registry, `CalculatorsScreen` (budget hero + tool grid), `EmiCalcSheet` |
| js/features/advanced-stats-screen.js | `AdvancedStats` screen |
| js/features/salary-tracker.js | `SalaryTracker` |
| js/features/payslip-data.js | Payslips: fields `PS_FIELDS`, offline reading (`psReadFile`, `psParseLines`, `psRepair`), how amounts are worked out (`psWhy`), pay log events and D.A. rises (`psTimeline`), calendar or financial years (`psYears`), projections (`psProject`, `psPromo`), months copied from another (`psCopy`, `psFill`; always save them with `psPut`, which never touches a scanned or typed month) |
| js/features/payslips.js | `Payslips` screen: slips by year (`PsYearHead`, `PsMonths`), check screen, slip page, repeat a month (`PsRepeat`, `PsAsk`), check a copied month against its real slip (`PsCompare`), pay log timeline (`PsLogRow`, `PsDaSheet`), matrix, future pay |
| js/features/ai-chat-bill-scan.js | `Chat`, `BillScan` |
| js/features/voice-log.js | Voice parsing, `VoiceAdd` |
| js/features/tips.js | `Tips` (financial health) |
| js/features/categories.js | `CatMgr`, `QuickCatSheet`, `NewThreadSheet` |
| js/features/onboarding.js | `HelpCenter`, `GuidedTour`, `WelcomeCard`, restore offer |
| js/features/summary-data.js | Summary tab numbers: periods, deck cards, needs-attention list, 14-day timeline, tiles |
| js/features/summary.js | `Summary` tab screen, `SumDeckCard`, `SumSwipe`, `SumCustomise`, share as image |
| js/features/photo-sort.js | Photo sorter: every new attached photo, or many from the gallery, read on the phone (`usePhotoSort` in `App`), sorted into sections (`phSort`), checked and saved (`PhotoSort`, `phSave` as pure patches). Saved in `photoSort` |
| js/features/groceries-link.js | Groceries: spends with no items as receipts (`GlStrip`), the screen behind them `GlLink`: one bill with your usual items at that shop (`GlBill`, `glUsual`), many bill photos paired with expenses (`GlMatch`, `glMatches`, `glPairs`; the photos wait in `photoSort`) |
| js/features/widget-data.js | iPhone widget shown by the app Scriptable: tiles `WG_TOOLS`, the packet of numbers `wgPack`, the link that hands it over `wgLink`, the layout `wgTree` (self-contained: its source is copied into the script, `wgScript`, with `wgRun`). Saved in `widget` |
| js/features/widget-ui.js | `WidgetPage` (view `widget`): preview `WgView` of the same layout, what it shows, set-up steps |
| js/boot.js | Mounts `App` |
