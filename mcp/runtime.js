// Loads the app's own scripts (js/, in index.html order) into a Node VM, so the MCP tools use
// exactly the same maths as the app: balances (ab), card cycles (cc), loans (loanState),
// categories (co), budgets, net worth… Then reads a backup .json exported from Settings → Backup.
'use strict';
const vm = require('vm');
const fs = require('fs');
const path = require('path');

const ROOT = path.resolve(__dirname, '..');
// Files that touch the page at load (splash, mount) are left out; everything else is pure enough.
const SKIP = new Set(['js/splash.js', 'js/boot.js']);

function appFiles() {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  return [...html.matchAll(/<script[^>]+src="(js\/[^"]+)"/g)].map(m => m[1]).filter(f => !SKIP.has(f));
}

// A do-nothing stand-in for DOM objects: any property, call or `new` gives another stand-in.
function stub() {
  return new Proxy(function () {}, {
    get: (_, k) => (k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : stub()),
    apply: () => stub(),
    construct: () => stub(),
  });
}

function makeContext() {
  const noop = () => {};
  const mem = {};
  const storage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
  const React = {
    createElement: (type, props, ...children) => ({ type, props, children }), Fragment: 'Fragment',
    useState: v => [typeof v === 'function' ? v() : v, noop], useEffect: noop, useMemo: f => f(),
    useRef: v => ({ current: v }), forwardRef: f => f, useImperativeHandle: noop,
  };
  const ctx = {
    React, ReactDOM: { createRoot: () => ({ render: noop }), createPortal: x => x },
    localStorage: storage, sessionStorage: storage, document: stub(), console,
    navigator: { userAgent: 'node', language: 'en-IN', onLine: false },
    location: { search: '', hash: '', href: '', pathname: '/' },
    matchMedia: () => ({ matches: false, addEventListener: noop, removeEventListener: noop }),
    addEventListener: noop, removeEventListener: noop, dispatchEvent: noop,
    fetch: () => Promise.reject(new Error('offline')), Notification: undefined,
    setTimeout, clearTimeout, setInterval, clearInterval, queueMicrotask,
    Intl, Date, Math, JSON, URL, URLSearchParams, Blob: class {}, atob, btoa,
    TextEncoder, TextDecoder, structuredClone, crypto: globalThis.crypto, performance,
  };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx;
  vm.createContext(ctx);
  for (const f of appFiles()) {
    try {
      vm.runInContext(fs.readFileSync(path.join(ROOT, f), 'utf8'), ctx, { filename: f });
    } catch (e) {
      // One file failing must not take the server down; tools that need it report the error.
      process.stderr.write(`[etp-mcp] could not load ${f}: ${e.message}\n`);
    }
  }
  return ctx;
}

// The same steps App() runs when it loads a user's data (js/app.js), done inside the VM so the
// objects belong to the app's realm and the category globals (_custCE, _catOv…) are set.
const LOAD_IN_VM = `(function(raw){
  const p = JSON.parse(raw);
  for (const k of ["statementFiles","expensePhotos","ledgerPhotos","lasPhotos","threadFiles"]) delete p[k];
  let i = {expenses:[],recurring:[],accounts:[DA],profiles:[],cards:[],bills:[],goals:[],categoryBudgets:{},
    customExpenseCategories:[],customIncomeCategories:[],categoryOverrides:{},financeProfile:null,budget:null,
    budgetPeriod:"monthly",currency:"₹",monthStartDay:1,upcomingExpenses:[],thresholdRules:[],ledger:[],
    loanTracker:[],investments:[],savingsPots:[],netWorthSnapshots:[],threads:[],threadGroups:[]};
  i = {...i, ...p, accounts: p.accounts && p.accounts.length ? p.accounts : [DA]};
  for (const k of ["expenses","recurring","cards","bills","goals","ledger","loanTracker","investments","savingsPots",
    "netWorthSnapshots","threads","upcomingExpenses","openingBalances","budgetLoans"]) if (!Array.isArray(i[k])) i[k] = [];
  _custCE = i.customExpenseCategories || []; _custCI = i.customIncomeCategories || [];
  _catOv = i.categoryOverrides || {}; _rowPrefs = (i.calculators || {}).rowPrefs || null;
  _catOrder = i.categoryOrder || {expense:[],income:[]};
  _grocCats = i.groceryCategories || GROC_CATS_DEFAULT;
  try { recMigrateAuto(i); } catch (e) {}
  _recSkip = recSkips(i); i.expenses = _dedupeRec(i.expenses);
  if (i.recurring.length > 0) { try {
    const {newExpenses, updatedRecurring} = pr(i.recurring, i.expenses);
    if (newExpenses.length > 0) { i.expenses = [...newExpenses, ...i.expenses].sort((a,b) => b.date - a.date); i.recurring = updatedRecurring; }
  } catch (e) {} }
  try { Object.assign(i, savAutoRun(i) || {}); } catch (e) {}
  if ((i.investments || []).length > 0) { try { const r = psip(i.investments); if (r.changed) i.investments = r.investments; } catch (e) {} }
  return _normMoney(i);
})`;

const BACKUP_NAME = /(expense|tracker|etp).*\.json$/i;

// A path may be the backup file itself or a folder (such as Downloads): then the newest
// backup in it is used, so the app's scheduled auto-download keeps the server current.
function resolveDataFile(p) {
  if (!p) throw new Error('No data file. Pass --data <backup.json or folder>, or set ETP_DATA.');
  const abs = path.resolve(p.replace(/^~(?=$|\/)/, require('os').homedir()));
  if (!fs.existsSync(abs)) throw new Error(`Data path not found: ${abs}`);
  if (!fs.statSync(abs).isDirectory()) return abs;
  const files = fs.readdirSync(abs).filter(f => f.toLowerCase().endsWith('.json'))
    .map(f => ({ f: path.join(abs, f), m: fs.statSync(path.join(abs, f)).mtimeMs, named: BACKUP_NAME.test(f) }))
    .sort((a, b) => (b.named - a.named) || (b.m - a.m));
  if (!files.length) throw new Error(`No .json backup in ${abs}. Download one from Settings → Backup.`);
  return files[0].f;
}

class Runtime {
  constructor(dataPath) {
    this.dataPath = dataPath;
    this.ctx = makeContext();
    this.load = vm.runInContext(LOAD_IN_VM, this.ctx);
    this.cache = null;
  }
  // Re-reads the file only when it changed, so every tool call sees the latest backup.
  data() {
    const file = resolveDataFile(this.dataPath);
    const st = fs.statSync(file);
    if (this.cache && this.cache.file === file && this.cache.mtime === st.mtimeMs) return this.cache.data;
    const raw = fs.readFileSync(file, 'utf8');
    let head;
    try { head = JSON.parse(raw); } catch (e) { throw new Error(`${path.basename(file)} is not valid JSON: ${e.message}`); }
    if (!head || !Array.isArray(head.expenses)) throw new Error(`${path.basename(file)} does not look like an Expense Tracker backup (no "expenses" list).`);
    const data = this.load(raw);
    this.cache = { file, mtime: st.mtimeMs, data, exportedAt: head.exportedAt || null, version: head.version || null };
    return data;
  }
  info() { this.data(); return { file: this.cache.file, exportedAt: this.cache.exportedAt, version: this.cache.version }; }
  // An app function or constant by name (e.g. app('ab')).
  app(name) { return vm.runInContext(name, this.ctx); }
  has(name) { return vm.runInContext(`typeof ${name}`, this.ctx) !== 'undefined'; }
}

module.exports = { Runtime, resolveDataFile, appFiles };
