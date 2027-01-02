// App tests: serve the repo, open index.html in headless Chromium, and check the parts that keep
// data and money right. Run with `npm test`.
//
// The CDN libraries (React, SheetJS) load from the internet as in production. Where the
// CDNs are blocked, set ETP_LIBS_DIR to a folder holding the same files by name
// (react.production.min.js, react-dom.production.min.js, prop-types.min.js,
// xlsx.full.min.js) and they are served from there.

const http = require('http');
const fs = require('fs');
const path = require('path');
const assert = require('assert/strict');
const { chromium } = require('playwright');

const ROOT = path.resolve(__dirname, '..');
const TYPES = { '.html': 'text/html', '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.svg': 'image/svg+xml' };

function serve() {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
    if (p.endsWith('/')) p += 'index.html';
    const f = path.join(ROOT, p);
    if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' });
    fs.createReadStream(f).pipe(res);
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r(srv)));
}

async function routeLibs(ctx) {
  const dir = process.env.ETP_LIBS_DIR;
  if (!dir) return;
  await ctx.route(/^https:\/\/(cdnjs\.cloudflare\.com|unpkg\.com|cdn\.sheetjs\.com|fonts\.googleapis\.com|fonts\.gstatic\.com)\//, r => {
    const name = r.request().url().split('/').pop().split('?')[0];
    const f = path.join(dir, name);
    if (fs.existsSync(f)) return r.fulfill({ path: f, headers: { 'content-type': 'application/javascript', 'access-control-allow-origin': '*' } });
    // Not in the folder: fonts are stubbed; anything else (pdf.js, a library CI could not fetch) goes to the network.
    if (/fonts\.(googleapis|gstatic)\.com/.test(r.request().url())) return r.fulfill({ status: 200, body: '', headers: { 'content-type': 'text/css', 'access-control-allow-origin': '*' } });
    return r.continue();
  });
}

// ---------- tiny runner ----------
const tests = [];
const test = (name, fn) => tests.push({ name, fn });

let base;
const als = new (require('async_hooks').AsyncLocalStorage)();
async function newPage({ seed } = {}) {
  const ctx = await als.getStore().browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
  await routeLibs(ctx);
  const page = await ctx.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('dialog', d => { page.errors.push('dialog: ' + d.message()); d.dismiss(); });
  await page.goto(base);
  await mounted(page);
  if (seed) { await page.evaluate(seedData, seed); await page.reload(); await mounted(page); }
  return page;
}
const mounted = page => page.waitForFunction(() => document.getElementById('root')?.firstChild, null, { timeout: 30000 }).then(() => page.waitForTimeout(800));
const stored = page => page.evaluate(async () => JSON.parse((await window.storage.get('etp-data-u_t')).value));

// Data used by several tests: two accounts, two cards, income and spending over three months.
// Noon on a day, `m` months from this one. On the 1st itself before noon, a moment ago instead: "this month's" rows must already have happened.
const seedNoon = (m, d) => {
  const n = new Date(), t = new Date(n.getFullYear(), n.getMonth() + m, d, 12).getTime(), start = new Date(n.getFullYear(), n.getMonth(), 1).getTime();
  return m === 0 && d === 1 ? Math.max(start, Math.min(t, n.getTime() - 6e4)) : t;
};
// (seedData runs inside the page, so it carries its own copy.)
async function seedData(extra) {
  const now = new Date(), noon = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  const D = (m, d) => m === 0 && d === 1 ? Math.max(noon(0, 1) - 432e5, Math.min(noon(0, 1), now.getTime() - 6e4)) : noon(m, d);
  const E = (id, amount, category, m, d, merchant, more = {}) => ({ id, type: 'expense', amount, category, date: D(m, Math.min(d, 28)), merchant, currency: '₹', accountId: 'acc_bank', ...more });
  const data = {
    accounts: [{ id: 'acc_default', name: 'Cash', type: 'cash', currency: '₹', emoji: '💵' }, { id: 'acc_bank', name: 'HDFC Savings', type: 'checking', currency: '₹', emoji: '🏦' }],
    cards: [{ id: 'cardA', name: 'HDFC Regalia', last4: '1234', limit: 200000 }, { id: 'cardB', name: 'SBI Cashback', last4: '9876', limit: 100000 }],
    expenses: [
      { ...E('i1', 80000, 'salary', 0, 1, 'Salary'), type: 'income' }, { ...E('i0', 78000, 'salary', -1, 1, 'Salary'), type: 'income' },
      E('a', 2400, 'food', 0, 1, 'Swiggy'), E('d', 5200, 'groceries', 0, 1, 'BigBasket'),
      E('s1', 650, 'food', -1, 3, 'Swiggy'), E('s2', 700, 'food', -1, 9, 'Swiggy'), E('s3', 620, 'food', -1, 15, 'Swiggy'), E('s4', 640, 'food', -1, 22, 'Swiggy'),
      E('m1', 9000, 'shopping', -1, 12, 'Croma'), E('e', 5000, 'groceries', -1, 1, 'BigBasket'),
      E('l', 4000, 'food', -2, 6, 'Cafe'), E('s5', 600, 'food', -2, 10, 'Swiggy'), E('k', 1000, 'shopping', -2, 5, 'Myntra'),
    ],
    recurring: [], currency: '₹', monthStartDay: 1, categoryBudgets: { groceries: { limit: 4000 } }, ...extra,
  };
  await window.storage.set('etp-users', JSON.stringify([{ id: 'u_t', name: 'Default', emoji: '👤', createdAt: 1 }]));
  localStorage.setItem('etp-active-user', 'u_t');
  await window.storage.set('etp-data-u_t', JSON.stringify(data));
}

// ---------- storage ----------
test('fresh install: app opens, data goes to IndexedDB, not localStorage', async () => {
  const p = await newPage();
  const r = await p.evaluate(async () => ({ idb: (await window.storage.list('')).keys, ls: Object.keys(localStorage) }));
  assert.ok(r.idb.includes('etp-users'), 'users in IndexedDB');
  assert.ok(r.idb.some(k => k.startsWith('etp-data-')), 'data in IndexedDB');
  assert.ok(!r.ls.some(k => k === 'etp-users' || k.startsWith('etp-data-')), 'no data keys left in localStorage');
  assert.deepEqual(p.errors, []);
});

test('old localStorage data is moved to IndexedDB intact and localStorage is freed', async () => {
  const p = await newPage();
  const data = { expenses: [{ id: 'x1', type: 'expense', amount: 199.499999, category: 'food', date: Date.now(), merchant: 'Cafe' }], accounts: [], currency: '₹' };
  await p.evaluate(async d => {
    indexedDB.deleteDatabase('etp-kv'); localStorage.clear();
    localStorage.setItem('expense-tracker-pro-v3', JSON.stringify(d));
    localStorage.setItem('etp-users', JSON.stringify([{ id: 'u_old', name: 'Default', emoji: '👤' }]));
    localStorage.setItem('etp-active-user', 'u_old');
    localStorage.setItem('etp-data-u_old', JSON.stringify(d));
  }, data);
  await p.reload(); await mounted(p);
  const r = await p.evaluate(async () => ({
    ls: Object.keys(localStorage), keys: (await window.storage.list('')).keys,
    amount: JSON.parse((await window.storage.get('etp-data-u_old')).value).expenses[0].amount,
  }));
  assert.ok(r.keys.includes('etp-data-u_old') && r.keys.includes('expense-tracker-pro-v3'));
  assert.ok(!r.ls.includes('etp-data-u_old') && !r.ls.includes('expense-tracker-pro-v3'), 'localStorage freed');
  assert.equal(r.ls.includes('etp-idb-v1'), true, 'migration marker set');
  assert.equal(r.amount, 199.5, 'amount rounded to paise on load');
  assert.deepEqual(p.errors, []);
});

// ---------- money ----------
test('money: rounding and totals without float drift', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => ({
    sum: [0.1, 0.2, 0.3].reduce((s, v) => _ad(s, v), 0),
    bad: [{ amount: 500 }, { amount: undefined }, { amount: 'x' }, { amount: 0.25 }].reduce((s, e) => _ad(s, e.amount), 0),
    r2: [_r2(1.234), _r2(-1.235), _r2(null)],
    norm: _normMoney({ expenses: [{ id: 1, amount: 10.006 }, { id: 2, amount: 3 }], bills: [{ amount: 1.111 }] }),
    same: (() => { const a = [{ amount: 1.5 }]; return _normMoney({ expenses: a }).expenses === a; })(),
  }));
  assert.equal(r.sum, 0.6);
  assert.equal(r.bad, 500.25, 'a missing or bad amount counts as 0');
  assert.deepEqual(r.r2, [1.23, -1.24, 0]);
  assert.deepEqual(r.norm.expenses.map(e => e.amount), [10.01, 3]);
  assert.equal(r.norm.bills[0].amount, 1.11);
  assert.equal(r.same, true, 'unchanged arrays keep their identity');
});

// ---------- recurring ----------
test('recurring: posts each due occurrence once, repeated runs add nothing', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => {
    _recCut = Infinity;
    const start = new Date(); start.setMonth(start.getMonth() - 2); start.setHours(12, 0, 0, 0);
    const rec = [{ id: 'rec_t', amount: 499, category: 'subscriptions', merchant: 'Netflix', frequency: 'monthly', nextDate: start.getTime() }];
    const a = pr(rec, []);
    const b = pr(a.updatedRecurring, a.newExpenses);
    const c = pr(rec, a.newExpenses); // same rule from scratch: ids already exist
    const dup = _dedupeRec([...a.newExpenses, { ...a.newExpenses[0] }, { id: 'other', amount: 1 }]);
    return { posted: a.newExpenses.length, again: b.newExpenses.length, fromScratch: c.newExpenses.length, dedupe: dup.length, unique: new Set(a.newExpenses.map(e => e.id)).size };
  });
  assert.ok(r.posted >= 2 && r.posted <= 3, 'two or three months due, got ' + r.posted);
  assert.equal(r.unique, r.posted);
  assert.equal(r.again, 0);
  assert.equal(r.fromScratch, 0);
  assert.equal(r.dedupe, r.posted + 1, 'duplicate rec_ entry removed, others kept');
});

// ---------- parsers ----------
test('UPI receipt: amount, merchant and reference', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => [
    '#TRACKERPRO-UPI\nPaid to\nSwiggy\n₹450\nCompleted\n26 Nov 2026, 1:15 pm\nUPI transaction ID\n123456789012\nHDFC Bank XX1234',
    'Payment Successful\nZomato Ltd\nRs. 1,249.50\nUPI Ref No: 432198765432\nFrom: State Bank of India - 5678',
    'Paid to\nAmazon\n3299\nSend money\nPhonePe',
    'Paid to\nAmazon\n3,299\nSend money\nPhonePe',
    'Kiwi\n7450\nSend Money\nTo Swiggy\nswiggy@icici',
    'Kiwi\n2450\nSend Money\nTo Swiggy\nAmount 2450',
    'Paid to\nSwiggy\n450₹\nCompleted',
  ].map(t => { const x = parseUPIReceipt(t); return { amount: x.amount, alt: x.alt, merchant: x.merchant, ref: x.ref }; }));
  assert.deepEqual(r[0], { amount: 450, alt: null, merchant: 'Swiggy', ref: '123456789012' });
  assert.equal(r[1].amount, 1249.5);
  assert.equal(r[1].ref, '432198765432');
  // No ₹ in the text and no comma: the ₹ was read as the leading 3 (₹299), the long reading kept as alt.
  assert.deepEqual([r[2].amount, r[2].alt], [299, 3299]);
  assert.equal(r[2].merchant, 'Amazon');
  assert.deepEqual([r[3].amount, r[3].alt], [3299, null], 'a comma means the number is real');
  assert.deepEqual([r[4].amount, r[4].alt], [450, 7450], '₹ read as 7');
  assert.deepEqual([r[5].amount, r[5].alt], [2450, 450], 'the same number elsewhere on the receipt wins');
  assert.deepEqual([r[6].amount, r[6].alt], [450, null], '₹ after the number');
});

test('voice amount and AI dates', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => ({
    v: ['rupees 1,200', '₹1,00,000 rent', '350 for lunch', '2.5k on shoes', 'paid 80 rs'].map(parseVoiceAmount),
    d: ['2026-10-05', '05/10/2026'].map(s => { const d = parseAIDate(s); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }),
  }));
  assert.deepEqual(r.v, [1200, 100000, 350, 2500, 80]);
  assert.deepEqual(r.d, ['2026-10-5', '2026-10-5']);
});

// ---------- reconciliation and review ----------
test('statement gap reasons', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => {
    const D = d => new Date(2026, 9, d, 12).getTime();
    const E = (id, amount, d, merchant, cardId) => ({ id, type: 'expense', amount, date: D(d), merchant, cardId, accountId: null });
    const expenses = [E('w', 1200, 10, 'Croma', 'cardB'), E('late', 799, 2, 'Netflix', 'cardA'), E('fx', 4100, 15, 'Amazon US', 'cardA'), E('d1', 450, 20, 'Swiggy', 'cardA'), E('d2', 450, 20, 'Swiggy', 'cardA'), E('end', 999, 30, 'Uber', 'cardA')];
    const ctx = { expenses, cardId: 'cardA', cards: [{ id: 'cardA', name: 'HDFC Regalia' }, { id: 'cardB', name: 'SBI Cashback' }], accounts: [], free: expenses.filter(e => e.cardId === 'cardA'), openTx: [{ date: D(14), amount: 4232.5, merchant: 'AMAZON US' }], stmtEnd: D(31), cu: '₹' };
    const tx = m => gapWhy('tx', m, ctx).tag, ex = id => gapWhy('ex', expenses.find(e => e.id === id), ctx).tag;
    return [tx({ merchant: 'GST on fees', amount: 18, date: D(5) }), tx({ merchant: 'CROMA RETAIL', amount: 1200, date: D(11) }), tx({ merchant: 'NETFLIX', amount: 799, date: D(8) }), tx({ merchant: 'AMAZON US', amount: 4232.5, date: D(14) }), tx({ merchant: 'Random', amount: 5555, date: D(3) }), ex('d1'), ex('end'), ex('fx')];
  });
  assert.deepEqual(r, ['BANK FEE', 'WRONG CARD?', 'DATE DIFFERS', 'AMOUNT DIFFERS', 'NOT LOGGED', 'DUPLICATE?', 'NEXT STATEMENT', 'AMOUNT DIFFERS']);
});

test('statement photos: a date printed without a year gets the latest past year, not the AI guess', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => {
    const now = new Date(2026, 11, 16, 23, 41).getTime(), jan = new Date(2027, 0, 5).getTime();
    const f = (iso, txt, n) => { const x = stmtRowDate(iso, txt, n || now); return tsToYMD(x.ts) + (x.noYear ? '*' : ''); };
    return [f('2023-11-13', '13 Nov'), f('2023-11-13', 'Nov 13'), f('2023-12-20', '20 Dec'), f('2026-11-13', '13 Nov 2026'),
      f('2024-11-13', '13/11/24'), f('', 'Yesterday'), f('2023-11-13', '13 Nov, 10:42 am'), f('2023-12-28', '28 Dec', jan), f('2026-11-13', '')];
  });
  assert.deepEqual(r, ['2026-11-13*', '2026-11-13*', '2025-12-20*', '2026-11-13', '2024-11-13', '2026-12-15', '2026-11-13*', '2026-12-28*', '2026-11-13']);
});

test('review marks: new AI entries need a look, edits and photo checks clear it', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => {
    const a = { id: '1', source: 'upi', amount: 50, rv: 0 };
    return {
      fresh: _rvMark([], [{ id: '3', source: 'bill-scan', amount: 5 }, { id: '4', source: 'manual', amount: 1 }]).map(e => e.rv ?? null),
      amountEdit: _rvMark([a], [{ ...a, amount: 500 }])[0].rv,
      noteEdit: _rvMark([a], [{ ...a, note: 'x' }])[0].rv,
      photo: _rvMark([a], [{ ...a, stmtVerified: true }])[0].rv,
    };
  });
  assert.deepEqual(r, { fresh: [0, null], amountEdit: 1, noteEdit: 0, photo: 1 });
});

test('pasted statement CSV: matching, reasons, Log all, and no review card on Home', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(async () => {
    const g = JSON.parse((await window.storage.get('etp-data-u_t')).value), D = d => new Date(2026, 9, d, 12).getTime();
    g.expenses.push({ id: 'w', type: 'expense', amount: 1200, date: D(10), merchant: 'Croma', cardId: 'cardB', category: 'shopping' }, { id: 'ok', type: 'expense', amount: 250, date: D(18), merchant: 'Starbucks', cardId: 'cardA', category: 'food' });
    await window.storage.set('etp-data-u_t', JSON.stringify(g));
  });
  await p.reload(); await mounted(p);
  await p.locator('button').first().click();
  await p.locator('text=Statement Analyzer').first().click();
  await p.locator('button:has-text("Paste CSV")').click();
  await p.locator('textarea').first().fill('Date,Description,Amount\n2026-10-05,GST on fees,18\n2026-10-11,CROMA RETAIL,1200\n2026-10-18,STARBUCKS,250\n2026-10-25,Random Store,5555');
  await p.locator('button:has-text("Parse CSV text")').click();
  await p.locator('button:has-text("HDFC Regalia")').first().click();
  await p.waitForTimeout(800);
  const text = await p.locator('#root').innerText();
  for (const tag of ['BANK FEE', 'NOT LOGGED']) assert.ok(text.includes(tag), 'shows ' + tag);
  // Croma is already logged on another card: it waits under Differs, not in "Log missing".
  assert.ok(!text.includes('WRONG CARD?'), 'a line logged on another card is not under Missing');
  await p.locator('button:has-text("Differs 1")').click();
  assert.ok((await p.locator('#root').innerText()).includes('WRONG CARD?'), 'shows WRONG CARD? under Differs');
  await p.locator('button:has-text("missing to HDFC Regalia")').first().click();
  await p.waitForTimeout(800);
  const logged = (await stored(p)).expenses.filter(e => e.source === 'statement');
  assert.equal(logged.length, 2, 'the two lines with no likely entry are logged');
  assert.ok(logged.every(e => e.rv === 0), 'statement entries are marked as read by the app');
  await p.goto(base); await mounted(p);
  await p.locator('[data-home="shortcuts"]').waitFor(); assert.equal(await p.locator('text=/need a look/').count(), 0);
  assert.deepEqual(p.errors, []);
});

// ---------- screens ----------
test('Stats: month-end report and this-vs-last-month render with drivers', async () => {
  const p = await newPage({ seed: {} });
  await p.goto(base + '?view=stats'); await mounted(p);
  const me = await p.locator('#stsec-monthend').innerText();
  assert.match(me, /MONTH-END REPORT/i);
  assert.doesNotMatch(me, /(^|\n)\s*What moved/i, 'starts minimised: summary only');
  await p.locator('#stsec-monthend button:has-text("Show what moved")').click();
  const meFull = await p.locator('#stsec-monthend').innerText();
  assert.match(meFull, /(^|\n)\s*What moved/i);
  assert.match(meFull, /Croma/, 'one-entry or merchant driver for shopping');
  assert.match(meFull, /Over budget|budget/, 'budget column shown');
  const cmp = await p.locator('#stsec-mcmp').innerText();
  assert.match(cmp, /THIS VS LAST MONTH/i);
  assert.match(cmp, /Spent ₹/, 'collapsed: one-line summary');
  assert.doesNotMatch(cmp, /BIGGEST CHANGES/i, 'starts collapsed');
  await p.locator('#stsec-mcmp button[aria-label="Expand this vs last month"]').click();
  assert.match(await p.locator('#stsec-mcmp').innerText(), /BIGGEST CHANGES/i);
  assert.equal(await p.evaluate(() => localStorage.getItem('etp-mcmp-open')), '1', 'open state remembered');
  await p.locator('#stsec-mcmp button:has-text("Full months")').click();
  assert.match(await p.locator('#stsec-mcmp').innerText(), /compared with/);
  assert.deepEqual(p.errors, []);
});

test('UPI receipt: a dot on Home\'s Smart Paste instead of a pop-up; + stays plain', async () => {
  const p = await newPage({ seed: {} });
  assert.equal(await p.locator('button:has-text("Add from UPI receipt")').count(), 0, 'no floating button on open');
  assert.equal(await p.locator('button[aria-label="smart paste (UPI receipt waiting)"] .sp-dot').count(), 1, 'dot on Smart Paste');
  assert.equal(await p.locator('.nb-dot').count(), 0, 'no dot on +');
  await p.locator('.nb-fab').click();
  await p.waitForTimeout(300);
  assert.equal(await p.locator('.nb-pop:has-text("UPI")').count(), 0, 'no UPI option in the + menu');
  await p.locator('.nb-pop:has-text("add")').first().click();
  await p.waitForTimeout(400);
  assert.equal(await p.locator('button:has-text("From UPI receipt")').count(), 1, 'small chip on the Add screen');
  assert.deepEqual(p.errors, []);
});

test('Goal Investing: manual target and log, % done / left, saved', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('calculators'));
  await p.waitForTimeout(400);
  await p.locator('[data-calc="goalInvest"]').click();
  await p.waitForTimeout(400);
  await p.locator('button:has-text("New goal")').first().click();
  await p.locator('input[placeholder="e.g. House down payment"]').fill('House');
  const nums = p.locator('input[inputmode="decimal"]');
  await nums.nth(0).fill('100000');
  await nums.nth(1).fill('25000');
  await p.locator('button:has-text("Create goal")').click();
  await p.waitForTimeout(400);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /25%/); assert.match(txt, /75% left/); assert.match(txt, /₹75,000\b/);
  await p.locator('button:has-text("Add money")').first().click();
  await p.locator('input[inputmode="decimal"]').first().fill('15000');
  await p.locator('button:has-text("Save")').last().click();
  await p.waitForTimeout(400);
  await p.locator('button:has-text("Withdraw")').click();
  await p.locator('input[inputmode="decimal"]').first().fill('5000');
  await p.locator('button:has-text("Save")').last().click();
  await p.waitForTimeout(600);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /35%/, '25k + 15k − 5k of 1L'); assert.match(txt, /65% left/); assert.match(txt, /₹65,000\b/);
  const g = (await stored(p)).goalInvest;
  assert.equal(g.length, 1);
  assert.equal(g[0].target, 100000);
  assert.deepEqual(g[0].entries.map(e => [e.kind, e.amount]).sort(), [['in', 15000], ['in', 25000], ['out', 5000]]);
  assert.deepEqual(p.errors, []);
});

// ---------- bank statement ----------
// Five transactions laid out the way each bank prints them; opening balance 50,000.
const BS_TX = [
  [1, 'UPI/DR/412345678901/SWIGGY/YESB/swiggy@yesbank/Payment from Phone', 450, 0, 49550],
  [2, 'NEFT CR-HDFC0000123-ACME TECHNOLOGIES PVT LTD-SALARY NOV 2026', 0, 80000, 129550],
  [5, 'ACH D- BAJAJ FINANCE LTD-P400ABC123456', 12345, 0, 117205],
  [7, 'NACH-DR-ZERODHA BROKING LTD-SIP MANDATE 77821', 5000, 0, 112205],
  [10, 'INT.PD:01-08-2026 TO 31-10-2026', 0, 312.5, 112517.5],
];
const inr = n => n ? n.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : '';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const BS_BANK_LAYOUTS = {
  SBI: { title: 'State Bank of India', head: ['Txn Date', 'Value Date', 'Description', 'Ref No./Cheque No.', 'Debit', 'Credit', 'Balance'], date: d => `${d} Nov 2026`, row: (t, D) => [D, D, t[1], '', inr(t[2]), inr(t[3]), inr(t[4])], newestFirst: true },
  HDFC: { title: 'HDFC BANK Ltd.', head: ['Date', 'Narration', 'Chq./Ref.No.', 'Value Dt', 'Withdrawal Amt.', 'Deposit Amt.', 'Closing Balance'], date: d => `${String(d).padStart(2, '0')}/11/26`, row: (t, D) => [D, t[1], '0000412345', D, inr(t[2]), inr(t[3]), inr(t[4])] },
  ICICI: { title: 'ICICI Bank Limited', head: ['S No.', 'Value<br>Date', 'Transaction<br>Date', 'Cheque<br>Number', 'Transaction<br>Remarks', 'Withdrawal Amount<br>(INR )', 'Deposit Amount<br>(INR )', 'Balance<br>(INR )'], date: d => `${String(d).padStart(2, '0')}/11/2026`, row: (t, D, i) => [String(i + 1), D, D, '', t[1], inr(t[2]), inr(t[3]), inr(t[4])] },
  Axis: { title: 'Axis Bank Ltd', head: ['Tran Date', 'Chq No', 'Particulars', 'Debit', 'Credit', 'Balance', 'Init. Br'], date: d => `${String(d).padStart(2, '0')}-11-2026`, row: (t, D) => [D, '', t[1], inr(t[2]), inr(t[3]), inr(t[4]), '1234'] },
  'IDFC FIRST': { title: 'IDFC FIRST Bank', head: ['Transaction Date', 'Value Date', 'Particulars', 'Cheque No.', 'Debit', 'Credit', 'Balance'], date: d => `${String(d).padStart(2, '0')}-${MON[10]}-2026`, row: (t, D) => [D, D, t[1], '', inr(t[2]), inr(t[3]), inr(t[4])] },
};
function bankHtml(L) {
  const list = L.newestFirst ? [...BS_TX].reverse() : BS_TX;
  const td = c => `<td>${c}</td>`;
  return `<html><body style="font-family:Arial;font-size:9px;margin:20px"><h3>${L.title}</h3><p>Account Statement for 01/11/2026 to 30/11/2026</p><p>Opening Balance : 50,000.00</p>
  <table style="border-collapse:collapse;width:100%"><colgroup>${L.head.map(h => `<col style="width:${/Narr|Desc|Partic|Remarks/.test(h) ? '30%' : 'auto'}">`).join('')}</colgroup>
  <tr>${L.head.map(h => `<th style="text-align:left;padding:3px">${h}</th>`).join('')}</tr>
  ${list.map((t, i) => `<tr style="vertical-align:top">${L.row(t, L.date(t[0]), i).map(c => `<td style="padding:3px">${c}</td>`).join('')}</tr>`).join('')}
  </table><p>Closing Balance : 1,12,517.50</p><p>Page 1 of 1 · This is a computer generated statement</p></body></html>`;
}

test('bank statement PDF: SBI, HDFC, ICICI, Axis and IDFC FIRST layouts', async () => {
  const p = await newPage();
  const maker = await p.context().newPage();
  for (const [bank, L] of Object.entries(BS_BANK_LAYOUTS)) {
    await maker.setContent(bankHtml(L));
    const pdf = (await maker.pdf({ format: 'A4' })).toString('base64');
    const r = await p.evaluate(async b64 => {
      const bin = atob(b64), u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i);
      const r = await bsParsePdf(u.buffer);
      if (r.err) return { err: r.err };
      const tx = [...r.tx].sort((a, b) => a.date - b.date);
      return { bank: r.bank, closing: r.closing, tx: tx.map(x => [new Date(x.date).getDate(), x.amount, x.dir, bsPayee(x.nar), bsKind(x, { accounts: [], cards: [] }), x.bal]), nar0: tx[0].nar };
    }, pdf);
    assert.equal(r.err, undefined, bank + ': ' + r.err);
    assert.equal(r.bank, bank, bank + ' detected');
    assert.equal(r.closing, 112517.5, bank + ' closing balance');
    assert.deepEqual(r.tx, [
      [1, 450, 'dr', 'Swiggy', 'spend', 49550],
      [2, 80000, 'cr', 'Acme Technologies PVT LTD', 'salary', 129550],
      [5, 12345, 'dr', 'Bajaj Finance LTD', 'emi', 117205],
      [7, 5000, 'dr', 'Zerodha Broking LTD', 'invest', 112205],
      [10, 312.5, 'cr', 'Interest', 'interest', 112517.5],
    ], bank + ' rows');
    assert.match(r.nar0, /Payment from Phone/, bank + ': wrapped narration kept whole');
  }
  assert.deepEqual(p.errors, []);
});

test('bank statement: import CSV, confirm matches, add lines, link investment, undo', async () => {
  const p = await newPage({ seed: {} });
  const now = new Date(), D = d => { const x = new Date(now.getFullYear(), now.getMonth(), d); return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`; };
  const csv = ['HDFC BANK Ltd. Statement', 'Date,Narration,Withdrawal Amt.,Deposit Amt.,Closing Balance',
    `${D(1)},UPI-SWIGGY-SWIGGY@ICICI-ICIC0001-412345678901-PAYMENT,"2,400.00",,"47,600.00"`,
    `${D(1)},NEFT CR-HDFC0000123-ACME CORP-SALARY,,"80,000.00","1,27,600.00"`,
    `${D(2)},UPI-CHAI POINT-CHAIPOINT@YBL-YESB0001-412345678902-PAYMENT,999.00,,"1,26,601.00"`,
    `${D(3)},NACH-DR-ZERODHA BROKING LTD-SIP 77821,"5,000.00",,"1,21,601.00"`,
    `${D(4)},INT.PD:01-08-2026 TO 31-10-2026,,312.50,"1,21,913.50"`].join('\n');
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(400);
  await p.locator('[data-calc="bankStmt"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Import statement")').first().click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("HDFC Savings")').click();
  await p.locator('input[type="file"][accept*=".pdf"]').setInputFiles({ name: 'hdfc.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await p.locator('text=5 transactions found').waitFor();
  await p.locator('button:has-text("Review 5 lines")').click(); await p.waitForTimeout(400);
  // Suggestions are only suggestions: nothing is saved until confirmed.
  assert.equal((await stored(p)).bankStmts[0].rows.filter(r => r.st === 'open').length, 5);
  await p.locator('button:has-text("Confirm all 2 suggested matches")').click(); await p.waitForTimeout(300);
  const row = name => p.locator('[data-bsrow="open"]').filter({ hasText: name });
  await row('Chai Point').locator('button:has-text("Add expense")').click();
  await p.locator('button:has-text("Add expense")').last().click(); await p.waitForTimeout(300);
  await row('Zerodha').locator('button:has-text("Add to investment")').click();
  await p.locator('button:has-text("Create holding")').click(); await p.waitForTimeout(300);
  await row('Interest').locator('button:has-text("Add income")').click();
  await p.locator('button:has-text("Add income")').last().click(); await p.waitForTimeout(500);
  assert.match(await p.locator('#root').innerText(), /Nothing left to review/);
  let d = await stored(p);
  const rows = d.bankStmts[0].rows, by = k => rows.find(r => r.payee.includes(k));
  assert.deepEqual(rows.map(r => r.st), ['done', 'done', 'done', 'done', 'done']);
  assert.equal(by('Swiggy').how, 'match'); assert.equal(by('Swiggy').eid, 'a');
  assert.equal(by('Acme').how, 'match'); assert.equal(by('Acme').eid, 'i1');
  const chai = d.expenses.find(e => e.id === by('Chai').eid);
  assert.deepEqual([chai.type, chai.amount, chai.accountId, chai.merchant], ['expense', 999, 'acc_bank', 'Chai Point']);
  const inv = d.investments.find(i => i.id === by('Zerodha').ext.invId);
  assert.deepEqual([inv.invested, inv.type], [5000, 'mf'], 'a SIP is a mutual fund');
  assert.equal(d.expenses.find(e => e.id === by('Zerodha').eid).type, 'transfer-out', 'investment leaves the account as a transfer, not spending');
  assert.equal(d.expenses.find(e => e.id === by('Interest').eid).category, 'interest');
  // Undo puts everything back.
  await p.locator('button:has-text("Done")').first().click(); await p.waitForTimeout(200);
  await p.locator('[data-bsrow="done"]').filter({ hasText: 'Zerodha' }).locator('button:has-text("Undo")').click(); await p.waitForTimeout(400);
  d = await stored(p);
  assert.equal(d.investments.length, 0, 'holding removed');
  assert.ok(!d.expenses.some(e => e.invId), 'transfer removed');
  assert.equal(d.bankStmts[0].rows.find(r => r.payee.includes('Zerodha')).st, 'open');
  assert.deepEqual(p.errors, []);
});

test('Zerodha Portfolio: funds log, equity tradebook, holdings, closed trade with charges, notes', async () => {
  const p = await newPage({ seed: {} });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(400);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Funds")').first().click();
  await p.locator('button:has-text("Add funds / withdrawal")').click();
  await p.locator('input[inputmode="decimal"]').first().fill('100000');
  await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  const tb = ['symbol,isin,trade_date,exchange,segment,series,trade_type,auction,quantity,price,trade_id,order_id,order_execution_time',
    'TCS,INE467B01029,2026-01-05,NSE,EQ,EQ,buy,false,10,3500,1,11,2026-01-05T10:00:00',
    'TCS,INE467B01029,2026-02-10,NSE,EQ,EQ,buy,false,10,3300,2,12,2026-02-10T10:00:00',
    'TCS,INE467B01029,2026-03-02,NSE,EQ,EQ,sell,false,20,3800,3,13,2026-03-02T10:00:00',
    'INFY,INE009A01021,2026-05-04,NSE,EQ,EQ,buy,false,20,1500,4,14,2026-05-04T10:00:00',
    'NIFTY2560524750PE,,2026-06-02,NSE,FO,,sell,false,75,326.8,5,15,2026-06-02T09:21:55'].join('\n');
  await p.locator('button:has-text("Holdings")').first().click();
  await p.locator('input[type="file"][accept=".csv,.xlsx,.xls"]').setInputFiles({ name: 'tradebook-EQ.csv', mimeType: 'text/csv', buffer: Buffer.from(tb) });
  await p.locator('text=/4 trades added.*1 F&O rows left out/').waitFor();
  // Import again: nothing doubles up.
  await p.locator('input[type="file"][accept=".csv,.xlsx,.xls"]').setInputFiles({ name: 'tradebook-EQ.csv', mimeType: 'text/csv', buffer: Buffer.from(tb) });
  await p.locator('text=/0 trades added, 4 already here/').waitFor();
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /INFY/); assert.doesNotMatch(txt, /TCS/, 'TCS fully sold, so not a holding');
  await p.locator('button:has-text("INFY")').click();
  await p.locator('button:has-text("Positional")').last().click();
  const inputs = p.locator('input[inputmode="decimal"]');
  await inputs.nth(0).fill('1650'); await inputs.nth(1).fill('1400'); await inputs.nth(2).fill('1800');
  assert.match(await p.locator('text=/R:R 1:/').innerText(), /R:R 1:3\.0/);
  await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /\+₹3,000 \(10\.0%\)/, 'unrealised on INFY at 1650');
  await p.locator('button:has-text("Closed")').click(); await p.waitForTimeout(200);
  await p.locator('button:has-text("TCS")').click(); await p.waitForTimeout(200);
  const sheet = await p.locator('body').innerText();
assert.match(sheet, /Profit before charges\s*\+₹8,000/); assert.match(sheet, /STT/); assert.match(sheet, /DP charges/);
  await p.locator('button:has-text("Breakout")').click(); await p.locator('button:has-text("Sold too early")').click();
  await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Overview")').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('#root').innerText(), /Capital\s*₹1,00,000/i);
  const zj = (await stored(p)).zjournal;
  assert.equal(zj.fills.length, 4); assert.equal(zj.funds[0].amount, 100000);
  assert.deepEqual(zj.meta.INFY, { type: 'swing', target: 1800, sl: 1400, plan: '' });
  const tcs = Object.entries(zj.notes)[0][1];
  assert.deepEqual([tcs.tags, tcs.mistakes], [['Breakout'], ['Sold too early']]);
  assert.deepEqual(p.errors, []);
});

test('Home header: pie chart opens Wealth Tracker (loans, reinvest, Zerodha); search on other screens', async () => {
  const p = await newPage({ seed: {} });
  assert.equal(await p.locator('button[aria-label="Search"]').count(), 0, 'no search on Home');
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(400);
  let txt = await p.locator('#root').innerText();
  for (const k of ['Wealth Tracker', 'Assets', 'Liabilities', 'Stats', 'Zerodha Portfolio', 'Reinvestments']) assert.match(txt, new RegExp(k));
  assert.doesNotMatch(txt, /Loan Tracker/, 'loans are under Liabilities');
  await p.getByRole('button', { name: 'Liabilities', exact: true }).click(); await p.waitForTimeout(200);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Loan Tracker/); assert.match(txt, /Loan Against Securities/);
  await p.getByRole('button', { name: 'Stats', exact: true }).click(); await p.waitForTimeout(200);
  txt = await p.locator('#root').innerText();
  for (const k of ['How am I doing', 'NET WORTH', 'EMIs as % of income', 'Interest cost per year', 'ASSETS VS WHAT THE LOANS COST', 'HOW TO READ THIS']) assert.match(txt, new RegExp(k, 'i'), k);
  assert.equal(await p.getByRole('tab', { name: 'Where it went' }).count(), 1, 'Where it went has its own tab');
  assert.equal(await p.locator('button[aria-label="Search"]').count(), 0, 'pie, not search, on Wealth Tracker too');
  await p.locator('button[aria-label="calendar"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('button[aria-label="Search"]').count(), 1, 'search only on Calendar');
  assert.equal(await p.locator('button[aria-label="Wealth Tracker"]').count(), 0);
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(300);
  assert.equal(await p.locator('button[aria-label="Search"]').count(), 0, 'pie on Calculators');
  const calc = await p.locator('#root').innerText();
  assert.doesNotMatch(calc, /Zerodha Portfolio|Loan Tracker|Where loan money went/, 'moved out of Calculators');
  await p.locator('button').first().click(); await p.waitForTimeout(400);
  assert.doesNotMatch(await p.locator('body').innerText(), /Loan Against Securities/, 'LAS left the side menu');
  assert.match(calc, /Bank statement/);
  assert.deepEqual(p.errors, []);
});

test('Bank Statement ↔ Zerodha funds: link instead of duplicate, pull the rest, totals, undo', async () => {
  const now = new Date(), D = d => new Date(now.getFullYear(), now.getMonth(), d, 12).getTime();
  const p = await newPage({ seed: { zjournal: { fills: [], funds: [{ id: 'mine', kind: 'in', amount: 20000, date: D(3), note: 'typed by me' }], mf: [], meta: {}, prices: {}, notes: {} } } });
  const Ds = d => { const x = new Date(D(d)); return `${String(x.getDate()).padStart(2, '0')}/${String(x.getMonth() + 1).padStart(2, '0')}/${x.getFullYear()}`; };
  const csv = ['Date,Narration,Withdrawal Amt.,Deposit Amt.,Closing Balance',
    `${Ds(2)},NEFT-ZERODHA BROKING LTD-PAYIN,"20,000.00",,"30,000.00"`,
    `${Ds(4)},IMPS-ZERODHA BROKING-FUNDS,"5,000.00",,"25,000.00"`,
    `${Ds(6)},NEFT CR-ZERODHA BROKING LTD-PAYOUT,,"3,000.00","28,000.00"`].join('\n');
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(400);
  await p.locator('[data-calc="bankStmt"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Import statement")').first().click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("HDFC Savings")').click();
  await p.locator('input[type="file"][accept*=".pdf"]').setInputFiles({ name: 'hdfc.csv', mimeType: 'text/csv', buffer: Buffer.from(csv) });
  await p.locator('button:has-text("Review 3 lines")').click(); await p.waitForTimeout(400);
  const row = t => p.locator('[data-bsrow="open"]').filter({ hasText: t });
  assert.match(await row('20,000').innerText(), /Already in your Zerodha funds log/);
  await row('20,000').locator('button:has-text("Link")').click(); await p.waitForTimeout(300);
  let zj = (await stored(p)).zjournal;
  assert.equal(zj.funds.length, 1, 'linked, not duplicated'); assert.ok(zj.funds[0].src);
  // The rest from the Zerodha side.
  await p.locator('button[aria-label="back"]').first().click(); await p.waitForTimeout(200);
  await p.locator('button[aria-label="back"]').first().click(); await p.waitForTimeout(200);
  await p.goto(base); await mounted(p);
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Funds")').first().click(); await p.waitForTimeout(200);
  assert.match(await p.locator('#root').innerText(), /2 not in the log/i);
  await p.locator('button:has-text("Add all")').click(); await p.waitForTimeout(400);
  const txt = await p.locator('#root').innerText();
  assert.match(txt, /matches your bank statements/);
  zj = (await stored(p)).zjournal;
  assert.deepEqual(zj.funds.map(f => [f.kind, f.amount]).sort(), [['in', 20000], ['in', 5000], ['out', 3000]]);
  // Deleting a funds entry that came from the bank reopens the bank line.
  await p.locator('button:has-text("Withdrawn to bank")').click();
  await p.locator('button:has-text("Delete")').click(); await p.waitForTimeout(300);
  const d = await stored(p);
  assert.equal(d.zjournal.funds.length, 2);
  assert.equal(d.bankStmts[0].rows.find(r => r.dir === 'cr').st, 'open');
  assert.deepEqual(p.errors, []);
});

test('Zerodha ↔ loans: tagged holdings count exactly, tagged funds share the rest; reset clears all', async () => {
  const now = Date.now();
  const zj = { fills: [{ id: 'a', sym: 'TCS', ts: now - 9e8, exch: 'NSE', side: 'buy', qty: 10, price: 3000, oid: 'o1' }, { id: 'b', sym: 'INFY', ts: now - 8e8, exch: 'NSE', side: 'buy', qty: 20, price: 1000, oid: 'o2' }],
    funds: [{ id: 'f1', kind: 'in', amount: 50000, date: now - 1e9, loanId: 'L1', src: 'row1', stmt: 'st1', auto: true }, { id: 'f2', kind: 'in', amount: 50000, date: now - 1e9 }],
    mf: [], meta: { TCS: { type: 'invest', loanId: 'L1' } }, prices: { TCS: { ltp: 3300 }, INFY: { ltp: 1100 } }, notes: {} };
  const p = await newPage({ seed: { zjournal: zj, loanTracker: [], bankStmts: [{ id: 'st1', accountId: 'acc_bank', name: 'x', rows: [{ id: 'row1', date: now - 1e9, amount: 50000, dir: 'dr', nar: 'ZERODHA', payee: 'Zerodha', kind: 'invest', st: 'done', how: 'zfund', ext: { fid: 'f1' } }] }] } });
  const sh = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value); const x = zjLoanShares(d).get('L1'); return [x.invested, x.value, x.gain]; });
  // TCS (30,000 → 33,000) is L1's exactly; the other 20,000 of L1's money shares the rest of the
  // account: capital 100,000 − 30,000 tagged = 70,000 worth INFY 22,000 + cash 50,000 = 72,000.
  // (Free cash is a little lower after the buy-side STT and stamp duty.)
  const ideal = 33000 + 20000 * 72000 / 70000;
  assert.equal(sh[0], 50000);
  assert.ok(sh[1] < ideal && sh[1] > ideal - 80, 'value ' + sh[1]);
  assert.equal(sh[2], Math.round((sh[1] - 50000) * 100) / 100);
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button[aria-label="Reset Zerodha Portfolio"]').click();
  await p.locator('button:has-text("Reset everything")').click(); await p.waitForTimeout(400);
  const d = await stored(p);
  assert.equal(d.zjournal, null);
  assert.equal(d.bankStmts[0].rows[0].st, 'open', 'linked bank line back to review');
  assert.deepEqual(p.errors, []);
});

test('Zerodha holding: Buy more and Sell open a fresh trade form (no blank screen); Funded-by shows the loan', async () => {
  const now = Date.now();
  const zj = { fills: [{ id: 'a', sym: 'QPOWER', ts: now - 21 * 864e5, exch: 'NSE', side: 'buy', qty: 20, price: 1364.9, oid: 'o1' }],
    funds: [], mf: [], meta: { QPOWER: { type: 'invest', loanId: 'las' } }, prices: { QPOWER: { ltp: 1450 } }, notes: {} };
  const p = await newPage({ seed: { zjournal: zj, las: { loan: 90000, rate: 10.5, ltv: 45, holdings: [], txns: [] } } });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Holdings")').first().click(); await p.waitForTimeout(200);
  await p.locator('button:has-text("QPOWER")').click(); await p.waitForTimeout(300);
  let txt = await p.locator('body').innerText();
  assert.match(txt, /Funded by LAS/); assert.match(txt, /loan cost/i); assert.match(txt, /ahead of the loan|behind the loan/);
  assert.ok(await p.locator('button:has-text("📈 LAS")').count(), 'LAS is a "Bought with" choice');
  await p.getByRole('button', { name: 'Sell', exact: true }).click(); await p.waitForTimeout(300);
  txt = await p.locator('body').innerText();
  assert.match(txt, /Add a buy or sell/); assert.match(txt, /quantity/i);
  await p.locator('input[inputmode="decimal"]').nth(0).fill('5'); await p.locator('input[inputmode="decimal"]').nth(1).fill('1500');
  await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  const fills = (await stored(p)).zjournal.fills;
  assert.deepEqual(fills.filter(f => f.side === 'sell').map(f => [f.sym, f.qty, f.price]), [['QPOWER', 5, 1500]]);
  assert.deepEqual(p.errors, []);
});

test('Where it went: LAS fills in from the LAS tracker and Zerodha tags; hero + loan cards', async () => {
  const now = Date.now();
  const zj = { fills: [{ id: 'a', sym: 'GOLDBEES', ts: now - 9e8, exch: 'NSE', side: 'buy', qty: 100, price: 100, oid: 'o1' }],
    funds: [{ id: 'f1', kind: 'in', amount: 30000, date: now - 1e9, loanId: 'las' }], mf: [], meta: { GOLDBEES: { type: 'invest', loanId: 'las' } }, prices: {}, notes: {} };
  const las = { loan: 50000, rate: 10.5, ltv: 45, holdings: [{ id: 'h', name: 'NIFTYBEES', value: 125000 }], txns: [{ id: 'i1', type: 'interest', amount: 400, date: now - 5e8 }, { id: 'i2', type: 'interest', amount: 450, date: now - 2e8 }, { id: 'r1', type: 'repay', amount: 10000, date: now - 1e8 }] };
  const p = await newPage({ seed: { zjournal: zj, las } });
  const r = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value); const A = ffAll(d), s = A.sums.find(x => x.pool.id === 'las'); return { base: s.base, earn: s.g.earn, int: s.intAmt, prin: s.by.get('own_prin'), idle: s.idle, n: s.n }; });
  // Drawn 60,000 (50,000 owed + 10,000 repaid): 30,000 went into Zerodha, 850 interest, 10,000 repaid.
  assert.deepEqual(r, { base: 60000, earn: 30000, int: 850, prin: 10000, idle: 19150, n: 5 });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Stats', exact: true }).click(); await p.waitForTimeout(200);
  await p.getByRole('tab', { name: 'Where it went' }).click(); await p.waitForTimeout(500);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /borrowed · 1 loan/i); assert.match(txt, /50%/); assert.match(txt, /LTV 40% · from LAS tracker/);
  assert.doesNotMatch(txt, /Nothing recorded yet/);
  await p.locator('button:has-text("LAS")').first().click(); await p.waitForTimeout(300);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /owed now/i); assert.match(txt, /LAS interest/); assert.match(txt, /GOLDBEES/);
  // A LAS interest line paid from your own pocket can be taken out.
  await p.locator('button:has-text("LAS interest")').first().click(); await p.waitForTimeout(200);
  await p.locator('button:has-text("Not from LAS money")').click(); await p.waitForTimeout(300);
  const after = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value); return ffAll(d).sums[0].intAmt; });
  assert.ok(after === 400 || after === 450, 'one interest line left: ' + after);
  assert.deepEqual(p.errors, []);
});

test('Goal form: by-when chips give a monthly plan; sheet keeps the typed field on screen', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(400);
  await p.locator('[data-calc="goalInvest"]').click(); await p.waitForTimeout(400);
  await p.locator('button:has-text("New goal")').first().click(); await p.waitForTimeout(300);
  await p.locator('input[placeholder="e.g. House down payment"]').fill('Car');
  await p.locator('input[inputmode="decimal"]').nth(0).fill('400000');
  await p.locator('input[inputmode="decimal"]').nth(1).fill('40000');
  await p.locator('button:has-text("3 yrs")').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('body').innerText(), /₹10,000 a month for 36 months/);
  const fs = await p.locator('input[placeholder="e.g. House down payment"]').evaluate(e => parseFloat(getComputedStyle(e).fontSize));
  assert.ok(fs >= 16, 'inputs are 16px so iOS does not zoom on focus');
  // A short visible area (keyboard up): the sheet fits it, and focusing a field scrolls it into view.
  await p.setViewportSize({ width: 390, height: 460 }); await p.waitForTimeout(300);
  await p.locator('.shn div[style*="overflow-y"]').first().evaluate(e => { e.scrollTop = 9999; });
  await p.locator('input[placeholder="e.g. House down payment"]').focus(); await p.waitForTimeout(900);
  const vis = await p.evaluate(() => { const r = document.querySelector('input[placeholder="e.g. House down payment"]').getBoundingClientRect(), b = [...document.querySelectorAll('button')].find(x => x.textContent === 'Create goal').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, btn: b.bottom, h: innerHeight }; });
  assert.ok(vis.top > 40 && vis.bottom < vis.h, 'name field visible ' + JSON.stringify(vis));
  assert.ok(vis.btn <= vis.h, 'Create goal visible');
  await p.setViewportSize({ width: 390, height: 844 });
  await p.locator('button:has-text("Create goal")').click(); await p.waitForTimeout(400);
  const g = (await stored(p)).goalInvest[0];
  assert.equal(g.name, 'Car'); assert.equal(g.target, 400000); assert.ok(g.targetDate > Date.now() + 1000 * 864e5);
  assert.deepEqual(p.errors, []);
});

test('Reinvestments that are also Zerodha holdings are counted once (assets, loans, Where it went)', async () => {
  const now = Date.now(), d = 864e5;
  const zj = { fills: [{ id: 'a', sym: 'QPOWER', ts: now - 20 * d, exch: 'NSE', side: 'buy', qty: 20, price: 1000, oid: 'o1' }],
    funds: [{ id: 'f1', kind: 'in', amount: 60000, date: now - 30 * d }], mf: [], meta: { QPOWER: { type: 'invest' } }, prices: { QPOWER: { ltp: 1100 } }, notes: {} };
  const L = { id: 'L1', lender: 'APGVB', kind: 'personal', principal: 100000, rate: 11, tenure: 24, emiStart: now - 60 * d, sanction: now - 90 * d, createdAt: now - 90 * d, payments: [] };
  const inv = (id, name, type, invested, current) => ({ id, name, type, invested, current, loanId: 'L1', startDate: now - 20 * d, createdAt: now - 20 * d, payouts: [], valueLog: [] });
  const p = await newPage({ seed: { zjournal: zj, loanTracker: [L], investments: [inv('r1', 'QPOWER', 'stock', 20000, 22000), inv('r2', 'Zerodha', 'other', 40000, 40000), inv('r3', 'SBI FD', 'fd', 30000, 30500)] } });
  const calc = () => p.evaluate(async () => { const x = JSON.parse((await window.storage.get('etp-data-u_t')).value), W = wtStats(x), A = ffAll(x);
    return { dups: [...riZjDups(x).keys()].sort(), rVal: W.rVal, extra: Math.round(W.assets - W.zVal), earn: A.sums[0].g.earn, zInv: zjLoanShares(x).get('L1').invested }; });
  // QPOWER and "Zerodha" are the Zerodha account; only the FD is added on top of it.
  assert.deepEqual(await calc(), { dups: ['r1', 'r2'], rVal: 30500, extra: 30500, earn: 70000, zInv: 40000 });
  // The holding takes the reinvestment's loan and says it is counted once.
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('#root').innerText(), /2 reinvestments are also in Zerodha Portfolio/);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Holdings")').first().click(); await p.waitForTimeout(200);
  await p.locator('button:has-text("QPOWER")').click(); await p.waitForTimeout(300);
  const sheet = await p.locator('body').innerText();
  assert.match(sheet, /Also in Reinvestments as “QPOWER” — counted once, here/); assert.match(sheet, /Funded by APGVB/);
  // "Not the same" puts it back as its own reinvestment.
  await p.evaluate(async () => { const k = 'etp-data-u_t', x = JSON.parse((await window.storage.get(k)).value); x.investments[0].zjSame = false; await window.storage.set(k, JSON.stringify(x)); });
  await p.reload(); await mounted(p);
  assert.deepEqual((await calc()).dups, ['r2']);
  assert.deepEqual(p.errors, []);
});

test('Studio theme: white page, flat bordered cards, upright headings', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => localStorage.setItem('etp-theme', 'studio')); await p.reload(); await mounted(p);
  const r = await p.evaluate(() => ({ theme: document.body.dataset.theme, bg: getComputedStyle(document.body).backgroundColor }));
  assert.deepEqual(r, { theme: 'studio', bg: 'rgb(255, 255, 255)' });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('em:has-text("Wealth Tracker")').evaluate(e => getComputedStyle(e).fontStyle), 'normal');
  assert.deepEqual(p.errors, []);
});

test('Studio Dark theme: true black page, #1C1C1E flat cards, upright headings, white nav button', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => localStorage.setItem('etp-theme', 'studioDark')); await p.reload(); await mounted(p);
  const r = await p.evaluate(() => ({ theme: document.body.dataset.theme, bg: getComputedStyle(document.body).backgroundColor, fab: getComputedStyle(document.documentElement).getPropertyValue('--nb-ac').trim() }));
  assert.deepEqual(r, { theme: 'studioDark', bg: 'rgb(0, 0, 0)', fab: '#F5F5F7' });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('em:has-text("Wealth Tracker")').evaluate(e => getComputedStyle(e).fontStyle), 'normal');
  // Picked from Settings like any other theme.
  await p.locator('button').first().click(); await p.waitForTimeout(300);
  await p.locator('text=/^Settings$/').first().click(); await p.waitForTimeout(400);
  await p.locator('button:has-text("Studio")').filter({ hasText: 'White' }).click(); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => document.body.dataset.theme), 'studio');
  await p.locator('button:has-text("Studio Dark")').click(); await p.waitForTimeout(300);
  assert.equal(await p.evaluate(() => localStorage.getItem('etp-theme')), 'studioDark');
  assert.deepEqual(p.errors, []);
});

test('Settings: month-end report boxes stay inside their card even with Safari-wide number fields', async () => {
  const p = await newPage({ seed: {} });
  await p.addStyleTag({ content: 'input[type=number]{width:180px}' });
  await p.locator('button').first().click(); await p.waitForTimeout(300);
  await p.locator('text=/^Settings$/').first().click(); await p.waitForTimeout(500);
  const r = await p.getByText(/^Month-end report$/i).evaluate(h => {
    const card = h.nextElementSibling, cr = card.getBoundingClientRect();
    return [...card.querySelectorAll('input')].map(i => { const b = i.parentElement.getBoundingClientRect(); return [b.left >= cr.left, b.right <= cr.right + 0.5]; });
  });
  assert.deepEqual(r, [[true, true], [true, true]]);
  assert.deepEqual(p.errors, []);
});

test('Zerodha filters: search, alerts, saved view, bulk + undo, grouping with subtotals', async () => {
  const now = Date.now(), d = n => now - n * 864e5;
  const F = (id, sym, ts, side, qty, price) => ({ id, sym, ts, exch: 'NSE', side, qty, price, oid: id, src: 'tradebook' });
  const zj = { fills: [F('1', 'TCS', d(90), 'buy', 10, 3000), F('2', 'INFY', d(60), 'buy', 10, 1500), F('3', 'ITC', d(40), 'buy', 100, 400),
      F('4', 'ZOMATO', d(50), 'buy', 100, 200), F('5', 'ZOMATO', d(30), 'sell', 100, 180), F('6', 'IRCTC', d(45), 'buy', 10, 800), F('7', 'IRCTC', d(20), 'sell', 10, 900)],
    funds: [{ id: 'f1', kind: 'in', amount: 100000, date: d(100) }, { id: 'f2', kind: 'out', amount: 5000, date: d(5), src: 'r1', stmt: 's1' }],
    mf: [{ id: 'm1', name: 'Parag Parikh Flexi Cap', invested: 20000, current: 23000, date: d(200) }],
    meta: { INFY: { type: 'swing', sl: 1400, target: 1800 }, ITC: { type: 'swing' } }, prices: { TCS: { ltp: 3300, at: now }, INFY: { ltp: 1420, at: now }, ITC: { ltp: 380, at: now } },
    notes: { [`ZOMATO|${d(50)}`]: { tags: ['Breakout'], mistakes: ['FOMO'] }, [`IRCTC|${d(45)}`]: { tags: ['Breakout'], mistakes: [] } } };
  const p = await newPage({ seed: { zjournal: zj } });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Zerodha Portfolio")').click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Holdings")').first().click(); await p.waitForTimeout(300);
  const root = () => p.locator('#root').innerText();
  assert.match(await root(), /4 of 4 shown/);
  await p.locator('input[placeholder="Search stock, tag, note"]').fill('inf'); await p.waitForTimeout(200);
  assert.match(await root(), /1 of 4 shown/); await p.locator('input[placeholder="Search stock, tag, note"]').fill('');
  // Near stop-loss: INFY at 1420 is within 5% of SL 1400. ITC has no SL.
  await p.locator('button[aria-label="Filters and sort"]').click();
  await p.getByRole('button', { name: 'Near stop-loss', exact: true }).click(); await p.getByRole('button', { name: 'No stop-loss set', exact: true }).click();
  await p.locator('button:has-text("Save view")').click();
  await p.locator('input[placeholder="e.g. Positional in loss"]').fill('Watch'); await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  let txt = await root();
  assert.match(txt, /2 of 4 shown/); assert.match(txt, /INFY/); assert.match(txt, /ITC/); assert.doesNotMatch(txt, /TCS/); assert.match(txt, /⚙ Filters · 1/); assert.match(txt, /★ Watch/);
  await p.locator('button:has-text("Clear filters")').click(); await p.waitForTimeout(200);
  assert.match(await root(), /4 of 4 shown/);
  await p.locator('button:has-text("★ Watch")').click(); await p.waitForTimeout(200);
  assert.match(await root(), /2 of 4 shown/);
  // Bulk: select both, make them Investments, then undo.
  await p.locator('button:has-text("Select")').click();
  await p.locator('button:has-text("All 2")').click();
  await p.locator('button:has-text("Investment")').last().click(); await p.waitForTimeout(300);
  assert.equal((await stored(p)).zjournal.meta.INFY.type, 'invest');
  await p.locator('button:has-text("Undo")').click(); await p.waitForTimeout(300);
  assert.equal((await stored(p)).zjournal.meta.INFY.type, 'swing', 'undo restores');
  // Closed: group by tag with subtotals; Breakout = -2,000 + 1,000 before charges.
  await p.locator('button:has-text("Closed")').click(); await p.waitForTimeout(200);
  await p.locator('button[aria-label="Filters and sort"]').click();
  await p.getByRole('button', { name: 'Tag / mistake', exact: true }).click(); await p.locator('button:has-text("Done")').last().click(); await p.waitForTimeout(200);
  txt = await root();
  assert.match(txt, /🏷 Breakout · 2/); assert.match(txt, /⚠ FOMO · 1/);
  await p.locator('button[aria-label="Filters and sort"]').click();
  await p.getByRole('button', { name: 'Winners', exact: true }).click(); await p.getByRole('button', { name: 'Worst P&L', exact: true }).click(); await p.locator('button:has-text("Done")').last().click(); await p.waitForTimeout(200);
  txt = await root(); assert.match(txt, /IRCTC/); assert.doesNotMatch(txt, /ZOMATO/);
  // Funds: filter by source.
  await p.locator('button:has-text("Funds")').first().click(); await p.waitForTimeout(200);
  await p.locator('button[aria-label="Filters and sort"]').click();
  await p.getByRole('button', { name: '🧾 From bank statement', exact: true }).click(); await p.locator('button:has-text("Done")').last().click(); await p.waitForTimeout(200);
  txt = await root(); assert.match(txt, /1 of 2 shown/); assert.match(txt, /Withdrawn to bank/);
  assert.deepEqual(p.errors, []);
});

// ---------- threads ----------
const threadSeed = () => {
  const now = new Date(), D = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  const X = (id, amount, category, m, d, merchant, threadId, more = {}) => ({ id, type: 'expense', amount, category, date: D(m, d), merchant, currency: '₹', accountId: 'acc_bank', threadId, ...more });
  return {
    expenses: [
      X('t1', 3200, 'medical', 0, 3, 'Apollo Clinic', 'th_a'), X('t2', 1800, 'medical', -1, 12, 'Apollo Pharmacy', 'th_a'),
      X('c1', 12500, 'bike', 0, 2, 'Bajaj Service', 'th_b'), X('c2', 3000, 'transport', -1, 4, 'HP Petrol', 'th_b'),
      { ...X('f1', 25000, 'salary', 0, 5, 'Client A', 'th_c'), type: 'income' },
    ],
    threads: [
      { id: 'th_a', name: 'Pregnancy', emoji: '🤰', budget: 15000, notes: [{ id: 'n1', text: 'Next scan on the 14th', parentId: null, photos: [], files: [], createdAt: D(0, 4) }], createdAt: D(-3, 1), groupId: 'tg_f' },
      { id: 'th_b', name: 'Car upkeep', emoji: '🚗', budget: 14000, notes: [], createdAt: D(-2, 1) },
      { id: 'th_c', name: 'Freelance', emoji: '💼', notes: [], createdAt: D(-2, 1) },
      { id: 'th_d', name: 'Old trip', emoji: '🏖️', notes: [], createdAt: D(-9, 1), archived: true },
    ],
    threadGroups: [{ id: 'tg_f', name: 'Family', color: '#F49BD0' }],
  };
};
test('Threads: header opens the Threads section; sidebar has AI instead and no thread list', async () => {
  const p = await newPage({ seed: threadSeed() });
  assert.equal(await p.locator('button[title="AI tools"]').count(), 0, 'no ✨ in the header');
  await p.locator('button').first().click(); await p.waitForTimeout(400);
  const sb = await p.locator('body').innerText();
  assert.doesNotMatch(sb, /New Thread/, 'threads left the sidebar');
  assert.doesNotMatch(sb, /Car upkeep/);
  assert.equal(await p.locator('button[aria-label="AI tools"]').count(), 1, 'AI tile at the top of the sidebar');
  assert.equal(await p.locator('button[aria-label="Groceries"]').count(), 1, 'Groceries tile at the top of the sidebar');
  assert.doesNotMatch(sb, /(^|\n)Advanced(\n|$)/i, 'Advanced tile replaced');
  await p.keyboard.press('Escape'); await p.goto(base); await mounted(p);
  await p.locator('button[aria-label="Threads"]').click(); await p.waitForTimeout(400);
  const txt = await p.locator('#root').innerText();
  for (const k of ['Threads', 'Pregnancy', 'Car upkeep', 'Freelance', 'OVER BUDGET', 'Family', '1 archived thread']) assert.match(txt, new RegExp(k, 'i'), k);
  assert.doesNotMatch(txt, /Old trip/, 'archived threads are hidden by default');
  assert.deepEqual(p.errors, []);
});
test('Threads: search reaches entries and notes; filters, groups, pin and archive', async () => {
  const p = await newPage({ seed: threadSeed() });
  await p.goto(base + '?view=threads'); await mounted(p);
  const cards = () => p.locator('[data-thread]').evaluateAll(els => els.map(e => e.getAttribute('data-thread')));
  await p.locator('input[aria-label="Search threads"]').fill('apollo');
  assert.deepEqual(await cards(), ['th_a'], 'entry merchant finds its thread');
  assert.match(await p.locator('[data-thread="th_a"]').innerText(), /2 entries match/);
  await p.locator('input[aria-label="Search threads"]').fill('scan');
  assert.deepEqual(await cards(), ['th_a'], 'note text finds its thread');
  await p.locator('input[aria-label="Search threads"]').fill('');
  await p.locator('button:has-text("OVER BUDGET")').click();
  assert.deepEqual(await cards(), ['th_b'], 'over-budget filter');
  await p.locator('button:has-text("Clear all")').click();
  await p.locator('button:has-text("Family")').first().click();
  assert.deepEqual(await cards(), ['th_a'], 'group chip');
  await p.locator('button:has-text("All")').first().click();
  // pin Car upkeep from its actions sheet: it moves to the top
  await p.locator('[data-thread="th_b"] button[aria-label="Thread actions"]').click();
  await p.locator('button:has-text("Pin to top")').click(); await p.waitForTimeout(300);
  let st = await stored(p);
  assert.equal(st.threads.find(x => x.id === 'th_b').pinned, true, 'pin saved');
  await p.locator('button:has-text("Hide it from the list")').click(); await p.waitForTimeout(300);
  st = await stored(p);
  assert.equal(st.threads.find(x => x.id === 'th_b').archived, true, 'archive saved');
  assert.ok(!(await cards()).includes('th_b'), 'archived thread leaves the active list');
  await p.locator('button:has-text("2 archived threads")').click();
  assert.deepEqual((await cards()).sort(), ['th_b', 'th_d']);
  assert.deepEqual(p.errors, []);
});
test('Thread detail: Entries · Notes · Insights tabs, search, sort and month filter', async () => {
  const p = await newPage({ seed: threadSeed() });
  await p.goto(base + '?view=threads'); await mounted(p);
  await p.locator('button[aria-label="Open Pregnancy"]').click(); await p.waitForTimeout(400);
  let txt = await p.locator('#root').innerText();
  for (const k of ['Pregnancy', 'Family', 'THIS MONTH', 'AVG / MONTH', 'Apollo Clinic', 'Apollo Pharmacy']) assert.match(txt, new RegExp(k, 'i'), k);
  await p.locator('input[aria-label="Search entries"]').fill('pharmacy');
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Apollo Pharmacy/); assert.doesNotMatch(txt, /Apollo Clinic/);
  await p.locator('input[aria-label="Search entries"]').fill('');
  await p.locator('button:has-text("This month")').first().click();
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Apollo Clinic/); assert.doesNotMatch(txt, /Apollo Pharmacy/);
  await p.getByRole('tab', { name: /Notes/ }).click();
  assert.match(await p.locator('#root').innerText(), /Next scan on the 14th/);
  await p.getByRole('tab', { name: /Insights/ }).click();
  txt = await p.locator('#root').innerText();
  assert.match(txt, /month by month/i); assert.match(txt, /top merchants/i);
  assert.deepEqual(p.errors, []);
});

// ---------- groceries ----------
const grocSeed = () => {
  const now = new Date(), D = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  const it = (n, q, u, p, s) => ({ n, q, u, p, s, mrp: null, disc: null });
  const G = (id, m, d, merchant, amount, items) => ({ id, type: 'expense', amount, category: 'groceries', date: D(m, d), merchant, currency: '₹', accountId: 'acc_bank', grocery: true, groceryItems: items });
  return {
    expenses: [
      G('g1', 0, 1, 'DMart', 1000, [it('Sona Rice 5kg', 1, 'pc', 400, 'Staples'), it('Amul Milk', 4, 'L', 60, 'Dairy'), it('Sunflower Oil 1L', 2, 'pc', 150, 'Oils & Ghee')]),
      G('g2', -1, 3, 'BigBasket', 1300, [it('Sona Rice 5kg', 2, 'pc', 390, 'Staples'), it('Amul Milk', 8, 'L', 60, 'Dairy')]),
      G('g3', -2, 4, 'DMart', 1100, [it('Sona Rice 5kg', 1, 'pc', 380, 'Staples'), it('Amul Milk', 8, 'L', 58, 'Dairy'), it('Sunflower Oil 1L', 2, 'pc', 140, 'Oils & Ghee')]),
      { id: 'u1', type: 'expense', amount: 640, category: 'shopping', date: D(0, 1), merchant: 'DMART', currency: '₹', accountId: 'acc_bank' },
    ],
    groceryPlan: { staples: [{ id: 'gst_rice', name: 'Sona Rice', qty: 10, unit: 'kg', aliases: [] }], lists: {} },
  };
};
test('Groceries: staples planned vs bought, items this month, unlisted charges reconcile', async () => {
  const p = await newPage({ seed: grocSeed() });
  const split = await p.evaluate(() => {
    const e = { amount: 1000, groceryItems: [{ n: 'A', q: 1, u: 'pc', p: 400 }, { n: 'B', q: 2, u: 'pc', p: 150 }] };
    const parts = grocSubSplit(e); return { sum: parts.reduce((a, x) => a + x.amt, 0), unl: parts.find(x => x.sub === GROC_UNLISTED).amt };
  });
  assert.equal(split.sum, 1000, 'breakdown adds up to the bill'); assert.equal(split.unl, 300, 'gap kept as unlisted');
  assert.equal(await p.evaluate(() => grocQtyIn({ n: 'Sunflower Oil 1L', q: 2, u: 'pc' }, 'L')), 2, 'pack size read from the name');
  await p.goto(base + '?view=groceries'); await mounted(p);
  await p.getByRole('tab', { name: 'Plan' }).click();
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /Sona Rice/); assert.match(txt, /5 kg of 10 kg/, 'one 5 kg pack counts as 5 kg'); assert.match(txt, /5 kg left/);
  assert.match(txt, /Amul Milk/, 'suggested as a staple from history');
  assert.match(txt, /1 bill without items/, 'the DMART card spend is flagged');
  await p.getByRole('tab', { name: 'Items' }).click();
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Unlisted \/ charges/); assert.match(txt, /Sunflower Oil 1L/); assert.match(txt, /2 L/);
  await p.getByRole('tab', { name: 'Shop list' }).click();
  await p.locator('button:has-text("Next month")').click();
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Sona Rice/); assert.match(txt, /10 kg · Staple/);
  assert.deepEqual(p.errors, []);
});
test('Groceries: this week list, best shop, budget, waste and overbuying come from the bills', async () => {
  const day = 864e5, now = Date.now(), it = (n, q, u, p) => ({ n, q, u, p, s: 'Staples', mrp: null, disc: null });
  const G = (id, ago, merchant, items) => ({ id, type: 'expense', amount: items.reduce((a, x) => a + x.q * x.p, 0), category: 'groceries', date: now - ago * day, createdAt: now - ago * day, merchant, currency: '₹', accountId: 'acc_bank', grocery: true, groceryItems: items });
  const p = await newPage({ seed: {
    expenses: [G('a', 10, 'DMart', [it('Atta 5kg', 1, 'pc', 280)]), G('b', 20, 'BigBasket', [it('Atta 5kg', 1, 'pc', 310), it('Soap', 1, 'pc', 40)]), G('c', 30, 'DMart', [it('Atta 10kg', 1, 'pc', 540)]),
      G('d', 150, 'DMart', [it('Honey', 1, 'pc', 200)]), G('e', 160, 'DMart', [it('Honey', 1, 'pc', 200)])],
    groceryPlan: { staples: [], lists: {} },
  } });
  const r = await p.evaluate(() => {
    const T = Date.now(), D = 864e5, data = { groceryPlan: {}, expenses: [] }, L = (ago, q, p, shop, n = 'Rice 1kg') => ({ key: grocKey(n), name: n, date: T - ago * D, e: { merchant: shop, date: T - ago * D }, it: { n, q, u: 'pc', p }, line: q * p });
    const items = gsItems(data, [L(5, 1, 60, 'A'), L(12, 2, 50, 'B'), L(19, 1, 60, 'A')], T), x = items[0], best = gsBest(items, T)[0];
    const mid = new Date(2027, 5, 15, 12).getTime(), e = (m, d, amount) => ({ date: new Date(2027, m, d, 12).getTime(), amount });
    const B = gsBudget({ monthStartDay: 1, groceryPlan: { budget: 3000 } }, [e(5, 2, 1000), e(5, 9, 500), e(4, 9, 3000)], mid);
    const buys = [[5, 5, 9], [4, 5, 3], [3, 5, 3], [2, 5, 3]].map(([m, d, q]) => { const t = new Date(2027, m, d, 12).getTime(); return { key: 'onion', name: 'Onion', date: t, e: { merchant: 'A', date: t }, it: { n: 'Onion', q, u: 'kg', p: 30 }, line: q * 30 }; });
    const over = gsOver(gsItems(data, buys, mid), mid, 1)[0];
    return { soon: gsSoon(items, grocPlan(data), T).map(q => [q.name, q.run.left, q.usual]), snoozed: gsSoon(items, { ...grocPlan(data), snooze: { rice: { until: T + D } } }, T).length,
      best: [best.best.shop, best.best.price, best.save], basket: gsBasket([x]).map(b => [b.shop, b.cost, b.save]), B: [B.spent, B.left, B.daysLeft, Math.round(B.perDay), Math.round(B.forecast)], over: [over.extra, over.cost, over.norm] };
  });
  assert.deepEqual(r.soon, [['Rice 1kg', 2, 1]]); assert.equal(r.snoozed, 0, 'still have it hides the item');
  assert.deepEqual(r.best, ['B', 50, 20]); assert.deepEqual(r.basket, [['B', 50, 10], ['A', 60, 0]]);
  assert.deepEqual(r.B, [1500, 1500, 16, 94, 3000], '100 a day for 30 days, and your usual month is 3,000'); assert.deepEqual(r.over, [6, 180, 3]);
  await p.goto(base + '?view=groceries'); await mounted(p);
  await p.getByRole('tab', { name: 'Shop list' }).click();
  const soon = p.locator('[data-gs="soon"]'); let txt = await soon.innerText();
  assert.match(txt, /Atta 5kg[\s\S]*Runs out today[\s\S]*Cheapest at DMart/); assert.doesNotMatch(txt, /Honey/, 'stopped buying it');
  await soon.getByRole('checkbox', { name: 'Atta 5kg' }).click(); await p.waitForTimeout(200);
  assert.equal(await soon.getByRole('checkbox', { name: 'Atta 5kg' }).getAttribute('aria-checked'), 'true'); await soon.getByRole('checkbox', { name: 'Atta 5kg' }).click();
  await soon.locator('[aria-label="Add to this week"]').fill('Candles'); await soon.getByText('Add', { exact: true }).click(); await p.waitForTimeout(200);
  await soon.locator('[aria-label="Still have Atta 5kg"]').click(); await p.waitForTimeout(200);
  txt = await soon.innerText(); assert.doesNotMatch(txt, /Atta/); assert.match(txt, /Candles/);
  await p.getByText('Set a monthly grocery budget').click(); await p.locator('[aria-label="Grocery budget"]').fill('5000'); await p.getByText('Save', { exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-gs="budget"]').innerText(), /left[\s\S]*of ₹5,000 this month/);
  await p.getByRole('tab', { name: 'Best shop' }).click(); assert.match(await p.locator('[data-gs="shops"]').innerText(), /Atta 5kg[\s\S]*DMart ₹56[\s\S]*BigBasket ₹62[\s\S]*per kg/);
  await p.getByRole('tab', { name: 'Waste' }).click(); const w = p.locator('[data-gs="waste"]');
  await w.getByText('Add', { exact: true }).click(); await p.locator('[aria-label="Wasted item"]').fill('atta'); await p.getByText('Atta 5kg', { exact: true }).last().click();
  await p.locator('[aria-label="Wasted quantity"]').fill('2'); await p.getByText('Save', { exact: true }).click(); await p.waitForTimeout(300);
  const g = (await stored(p)).groceryPlan; assert.equal(g.waste.length, 1); assert.equal(g.waste[0].cost, 113); assert.equal(g.budget, 5000, 'one save keeps the others'); assert.equal(g.lists.soon.extras[0].name, 'Candles');
  assert.match(await w.innerText(), /₹113 thrown away/); await w.getByText('Atta 5kg').last().click(); await p.getByText('Delete', { exact: true }).click(); await p.waitForTimeout(300);
  assert.equal((await stored(p)).groceryPlan.waste.length, 0); assert.deepEqual(p.errors, []);
});
test('Groceries: add items to a spend logged elsewhere — amount stays, gap becomes unlisted', async () => {
  const p = await newPage({ seed: grocSeed() });
  await p.goto(base + '?view=groceries'); await mounted(p);
  await p.locator('[data-gl-rec="u1"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-gl="bill"] button', { hasText: /^Type$/ }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('body').innerText(), /Add items to this bill/);
  await p.locator('input[placeholder="Item name"]').first().fill('Toor Dal');
  await p.locator('div:has(> span:text-matches("^paid$", "i")) input').first().fill('160');
  assert.match(await p.locator('body').innerText(), /Unlisted \/ charges/);
  await p.locator('button:has-text("Save items")').click(); await p.waitForTimeout(400);
  const e = (await stored(p)).expenses.find(x => x.id === 'u1');
  assert.equal(e.amount, 640, 'expense amount unchanged');
  assert.equal(e.groceryItems.length, 1); assert.equal(e.groceryItems[0].n, 'Toor Dal'); assert.equal(e.grocery, true, 'now counts in Groceries');
  assert.equal(await p.locator('[data-gl-rec]').count(), 0, 'its receipt is gone');
  assert.deepEqual(p.errors, []);
});

test('Add expense: Grocery category offers Add items; the items save on the expense', async () => {
  const p = await newPage({ seed: grocSeed() });
  await p.goto(base + '?action=add'); await mounted(p);
  await p.getByText('Grocery', { exact: true }).first().click();
  await p.locator('button[aria-label="Add items"]').click(); await p.waitForTimeout(300);
  await p.locator('input[placeholder="Item name"]').first().fill('Basmati Rice 1kg');
  await p.locator('div:has(> span:text-matches("^qty$", "i")) input').first().fill('2');
  await p.locator('div:has(> span:text-matches("^paid$", "i")) input').first().fill('120');
  await p.locator('button:has-text("Use these items")').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('#root').innerText(), /1 item on this bill/);
  assert.doesNotMatch(await p.locator('#root').innerText(), /Break into subcategories/, 'the old splitter is gone');
  assert.deepEqual(p.errors, []);
});

// ---------- money moves ----------
const moneySeed = () => {
  const D = (d, m = 0) => seedNoon(m, d);
  return {
    accounts: [{ id: 'acc_cash', name: 'Cash', type: 'cash', currency: '₹', emoji: '💵' }, { id: 'acc_bank', name: 'HDFC Savings', type: 'checking', currency: '₹', emoji: '🏦' }],
    cards: [{ id: 'cardA', name: 'HDFC Regalia', last4: '1234', limit: 200000 }],
    savingsPots: [{ id: 'pot_e', name: 'Emergency', opening: 0, createdAt: D(1) }],
    expenses: [
      { id: 'i1', type: 'income', amount: 80000, category: 'salary', date: D(1), accountId: 'acc_bank', currency: '₹', merchant: 'Salary' },
      { id: 'e2', type: 'expense', amount: 2000, category: 'shopping', date: D(2), cardId: 'cardA', accountId: null, currency: '₹', merchant: 'Amazon' },
      { id: 'xo_1', type: 'transfer-out', amount: 5000, accountId: 'acc_bank', category: 'other', merchant: 'Transfer', date: D(3), source: 'transfer', transferId: 'xfer_1', currency: '₹' },
      { id: 'xi_1', type: 'transfer-in', amount: 5000, accountId: 'acc_cash', category: 'other', merchant: 'Transfer', date: D(3), source: 'transfer', transferId: 'xfer_1', currency: '₹' },
      { id: 'ls1', type: 'income', amount: 2500, category: 'savings_deposit', date: D(4), accountId: 'acc_bank', currency: '₹', merchant: 'RD' },
      { id: 'lend1', type: 'expense', amount: 1000, category: 'food', date: D(5), accountId: 'acc_bank', currency: '₹', merchant: 'Dinner', lends: [{ personId: 'ld_r', entryId: 'le1', amount: 600 }] },
    ],
    ledger: [{ id: 'ld_r', name: 'Ravi', entries: [{ id: 'le1', kind: 'gave', amount: 600, date: D(5), expenseId: 'lend1' }, { id: 'le2', kind: 'got', amount: 250, date: D(6) }] }],
  };
};
const balances = p => p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value); const o = {}; for (const a of d.accounts) o[a.name] = ab(a, d.expenses, d.openingBalances); for (const pt of d.savingsPots || []) o['pot:' + pt.name] = savPotBal(pt, d.expenses); o.income = d.expenses.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0); return o; });
test('Money: Cash keeps its transfers on a fresh device; lent shows what is still outstanding', async () => {
  const p = await newPage({ seed: moneySeed() });
  assert.equal((await balances(p)).Cash, 5000, 'transfer into an account named Cash is not unlinked on load');
  const txt = await p.locator('#root').innerText();
  assert.match(txt, /lent · outstanding/i); assert.match(txt, /₹600 lent · ₹250 back · ₹350/);
  assert.doesNotMatch(txt, /NET INCL\. CARDPAY/);
  assert.deepEqual(p.errors, []);
});
test('Move money: ATM, card bill, new savings place and Zerodha funds move balances, never totals', async () => {
  const p = await newPage({ seed: moneySeed() });
  const move = async () => { await p.goto(base); await mounted(p); await p.locator('.nb-fab, button[aria-label*="add" i]').first().click(); await p.waitForTimeout(250); await p.locator('button:has-text("move")').first().click(); await p.waitForTimeout(300); };
  const b0 = await balances(p);
  await move(); await p.locator('button:has-text("🏧 ATM withdrawal")').click(); await p.locator('input[aria-label="Amount"]').fill('1500'); await p.locator('button:has-text("Transfer ₹")').click(); await p.waitForTimeout(300);
  let b = await balances(p); assert.equal(b.Cash, b0.Cash + 1500); assert.equal(b['HDFC Savings'], b0['HDFC Savings'] - 1500);
  await move(); await p.getByRole('tab', { name: /Pay card bill/ }).click(); await p.locator('input[aria-label="Amount"]').fill('2000'); await p.locator('button:has-text("Pay card bill ₹")').click(); await p.waitForTimeout(300);
  await move(); await p.getByRole('tab', { name: /To savings/ }).click(); await p.locator('button:has-text("New savings place")').click(); await p.locator('input[aria-label="Savings place name"]').fill('Post office RD'); await p.locator('input[aria-label="Amount"]').fill('700'); await p.locator('button:has-text("Save ₹")').click(); await p.waitForTimeout(300);
  await move(); await p.getByRole('tab', { name: /To investments/ }).click(); await p.locator('input[aria-label="Amount"]').fill('3000'); await p.locator('button:has-text("Add funds ₹")').click(); await p.waitForTimeout(300);
  b = await balances(p);
  assert.equal(b['HDFC Savings'], b0['HDFC Savings'] - 1500 - 2000 - 700 - 3000, 'every move leaves the bank');
  assert.equal(b['pot:Post office RD'], 700); assert.equal(b.income, b0.income, 'no move is income');
  const st = await stored(p);
  assert.equal(st.expenses.filter(e => e.type === 'expense').length, 2, 'no move is an expense');
  assert.equal(st.zjournal.funds[0].amount, 3000, 'Zerodha funds entry added');
  assert.deepEqual(p.errors, []);
});
test('Savings: old "Savings" income entries convert into moves; undo and redo the conversion', async () => {
  const p = await newPage({ seed: moneySeed() });
  const b0 = await balances(p);
  await p.locator('button').first().click(); await p.waitForTimeout(300);
  await p.locator('button:has-text("Set money aside"), button:has-text(" pot")').first().click(); await p.waitForTimeout(400);
  await p.locator('button:has-text("FIX →")').click(); await p.locator('button:has-text("Convert 1")').click(); await p.waitForTimeout(400);
  let b = await balances(p);
  assert.equal(b.income, b0.income - 2500, 'no longer income'); assert.equal(b['HDFC Savings'], b0['HDFC Savings'] - 5000); assert.equal(b['pot:Emergency'], 2500);
  await p.locator('button[aria-label="Undo"]').click(); await p.waitForTimeout(400);
  b = await balances(p); assert.equal(b.income, b0.income, 'undo restores'); assert.equal(b['pot:Emergency'], 0);
  await p.locator('button[aria-label="Redo"]').click(); await p.waitForTimeout(400);
  assert.equal((await balances(p))['pot:Emergency'], 2500, 'redo re-applies');
  assert.deepEqual(p.errors, []);
});
test('Goal investing: places per goal; Wealth statement with manual entry and section filter', async () => {
  const now = new Date(), D = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  const p = await newPage({ seed: {
    zjournal: { fills: [], funds: [{ id: 'f1', date: D(-1, 3), amount: 50000, kind: 'in' }], mf: [], meta: {}, prices: {}, notes: {} },
    loanTracker: [{ id: 'L1', kind: 'personal', lender: 'HDFC', principal: 100000, rate: 12, tenure: 24, sanction: D(-2, 1), emiStart: D(-1, 5), emi: 4707, payments: [{ n: 1, date: D(-1, 5), amount: 4707 }], prepayments: [], odTxns: [] }],
    goalInvest: [{ id: 'gi1', name: 'Trip', emoji: '✈️', target: 60000, createdAt: D(-2, 1), entries: [] }],
  } });
  await p.locator('button[aria-label="Wealth Tracker"]').click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Stats', exact: true }).click();
  await p.getByRole('tab', { name: 'Statement' }).click(); await p.waitForTimeout(300);
  let txt = await p.locator('#root').innerText();
  for (const k of ['OPENING', 'CREDITS', 'DEBITS', 'CLOSING', 'Loan taken', 'Funds added', 'EMI #1 · principal']) assert.match(txt, new RegExp(k, 'i'), k);
  const closing = async () => Number(await p.locator('[data-closing]').getAttribute('data-closing'));
  const c0 = await closing();
  await p.locator('button:has-text("Manual entry")').click(); await p.locator('input[aria-label="Description"]').fill('Gold'); await p.locator('input[aria-label="Amount"]').fill('20000'); await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  assert.equal(await closing(), c0 + 20000, 'manual credit raises the closing balance');
  await p.locator('button:has-text("Zerodha")').first().click();
  assert.equal(await p.locator('[data-stmt]').evaluateAll(els => els.every(e => e.getAttribute('data-stmt') === 'zerodha')), true, 'section filter');
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(400);
  await p.locator('[data-calc="goalInvest"]').click(); await p.locator('text=Trip').first().click();
  await p.locator('button:has-text("＋ Add money")').click(); await p.locator('input[inputmode="decimal"]').first().fill('5000');
  await p.locator('button:has-text("Other place")').click(); await p.locator('input[aria-label="Place name"]').fill('SBI RD');
  await p.locator('button:has-text("Save")').last().click(); await p.waitForTimeout(300);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /where it's kept/i); assert.match(txt, /SBI RD/);
  const g = (await stored(p)).goalInvest[0];
  assert.equal(g.places[0].name, 'SBI RD'); assert.equal(g.entries[0].placeId, g.places[0].id);
  assert.deepEqual(p.errors, []);
});

test('fonts: optional Settings fonts load only when needed', async () => {
  const p = await newPage();
  const links = () => p.evaluate(() => [...document.querySelectorAll('link[href*="fonts.googleapis.com/css2"]')].map(l => l.href).join(' '));
  assert.doesNotMatch(await links(), /Roboto|Lato|Playfair|DM\+Serif/, 'not loaded on a normal open');
  await p.locator('button').first().click();
  await p.locator('text=/^Settings$/').first().click();
  await p.waitForTimeout(500);
  assert.match(await links(), /Roboto.*Lato|Lato.*Roboto/, 'loaded when Settings opens');
  assert.deepEqual(p.errors, []);
});

test('offline: after one online visit the app opens without network', async () => {
  const p = await newPage();
  await p.reload(); await mounted(p);
  const served = () => p.waitForFunction(() => navigator.serviceWorker && navigator.serviceWorker.controller, null, { timeout: 15000 }).catch(async () => {
    // Say what state the worker is in, so a rare failure can be traced.
    throw new Error('page not served by the worker: ' + await p.evaluate(async () => JSON.stringify((await navigator.serviceWorker.getRegistrations()).map(r => [r.installing, r.waiting, r.active].map(w => w && w.state)))));
  });
  await served();
  await p.waitForTimeout(1500); // let the install-time cache finish
  // A page that opened without the worker (here a forced reload) is picked up by it.
  const cdp = await p.context().newCDPSession(p);
  await Promise.all([p.waitForNavigation(), cdp.send('Page.reload', { ignoreCache: true })]); await mounted(p);
  await served();
  await p.context().setOffline(true);
  await p.reload(); await mounted(p);
  assert.deepEqual(p.errors, []);
});

// ---------- reconcile, lending from a statement line, photo sorter ----------
test('Reconcile: a balance read now is not charged again for what was already spent today; older ones keep their rule', async () => {
  const p = await newPage({ seed: {} });
  const r = await p.evaluate(() => {
    const d0 = ds(new Date()), at = d0 + 15 * 36e5, a = { id: 'x', opening: 0 }, E = (id, h, amount, type = 'expense') => ({ id, accountId: 'x', amount, type, date: d0 + h * 36e5 });
    const now = { accountId: 'x', amount: 10000, date: at, ...obMark([E('am', 9, 500), E('late', 20, 70)], 'x', at, true) };
    const all = [E('am', 9, 500), E('late', 20, 70), E('new', 16, 200), E('pay', 18, 1000, 'income')];
    const old = { accountId: 'x', amount: 10000, date: d0 + 864e5 - 1 };
    const iso = tsToIso(d0), y = tsToIso(d0 - 36e5), Y = w => ({ accountId: 'x', amount: 100, ...obWhen(y, w) }), ye = [{ ...E('y', -5, 30) }, E('t', 1, 5)];
    return { now: ab(a, all, [now]), old: ab(a, all, [old]), oldThenNow: ab(a, all, [old, now]), end: ab(a, ye, [Y('end')]), start: ab(a, ye, [Y('start')]), asOf: abAsOf(a, all, [now], d0 + 17 * 36e5) };
  });
  assert.deepEqual(r, { now: 10800, old: 10230, oldThenNow: 10800, end: 95, start: 65, asOf: 9800 });
  await p.evaluate(() => window.__etpGo('reconcile')); await p.waitForTimeout(400);
  assert.match(await p.locator('#root').innerText(), /Right now/);
  const boxes = p.locator('input[placeholder="Actual balance"]'); for (let i = 0; i < await boxes.count(); i++) await boxes.nth(i).fill('4321');
  await p.getByText('Set balance', { exact: true }).click(); await p.waitForTimeout(500);
  const b = await balances(p); assert.equal(b['HDFC Savings'], 4321, 'the app shows what the bank shows');
  await p.evaluate(() => window.__etpGo('reconcile')); await p.waitForTimeout(400);
  await p.locator('button', { hasText: 'HDFC Savings' }).last().click();
  await p.locator('[role="radio"]', { hasText: 'Start of that day' }).last().click(); await p.getByText('Save', { exact: true }).click(); await p.waitForTimeout(400);
  const ob = (await stored(p)).openingBalances.find(x => x.accountId === 'acc_bank'); assert.equal(ob.now, false); assert.equal(new Date(ob.date).getHours(), 0);
  assert.deepEqual(p.errors, []);
});

test('Statement line: lent to someone goes to the Lending Diary, to a person there or a new one', async () => {
  const p = await newPage({ seed: { ledger: [{ id: 'ld_r', name: 'Ravi', note: '', createdAt: 1, entries: [] }] } });
  await p.evaluate(() => { const n = new Date(); window.__csv = [3, 4].map(k => tsToYMD(new Date(n.getFullYear(), n.getMonth() - 1, k).getTime())); });
  const days = await p.evaluate(() => window.__csv);
  await p.evaluate(() => window.__etpGo('stmtAnalyze')); await p.waitForTimeout(400);
  const png = await billPng(p, ['Card transactions', ...days.map((x, i) => { const [y, m, d] = x.split('-'); return `${d}/${m}/${y}   ${['Hotel Paradise', 'Croma Stores'][i]}    ${['900.00', '2500.00'][i]}`; })]);
  if (!await p.locator('input[type="file"][accept="image/*"]').count()) await p.getByText(/Photo/).first().click();
  await p.locator('input[type="file"][accept="image/*"]').first().setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: png });
  await p.locator('[data-pr="note"]').waitFor({ timeout: 40000 });
  const q = p.locator('button', { hasText: '+ Quick' });
  await q.first().click(); await p.locator('[data-lend] [role="switch"]').click();
  await p.locator('[data-lend] [role="radio"]', { hasText: 'Ravi' }).click(); await p.locator('[aria-label="Amount lent"]').fill('400');
  await p.locator('button', { hasText: /^Add / }).last().click(); await p.waitForTimeout(500);
  await q.first().click(); await p.locator('[data-lend] [role="switch"]').click(); await p.locator('[data-lend] [role="radio"]', { hasText: 'New person' }).click();
  await p.locator('[aria-label="New person\'s name"]').fill('Sana'); await p.locator('button', { hasText: /^Add / }).last().click(); await p.waitForTimeout(500);
  const d = await stored(p), by = n => d.ledger.find(x => x.name === n), e = d.expenses.filter(x => x.source === 'statement').sort((a, b) => a.amount - b.amount);
  assert.deepEqual(e.map(x => [x.amount, x.lends.map(l => l.amount)[0]]), [[900, 900], [2500, 400]], 'newest line first'); assert.ok(!('lend' in e[0]));
  assert.deepEqual([by('Ravi').entries[0].amount, by('Ravi').entries[0].expenseId, by('Sana').entries[0].amount], [400, e[1].id, 900]);
  assert.deepEqual(p.errors, []);
});

test('Photo sorter: gallery and attached photos are read offline, sorted, checked and saved to their sections', async () => {
  const p = await newPage({ seed: { ledger: [{ id: 'ld_r', name: 'Ravi Kumar', note: '', createdAt: 1, entries: [] }], threads: [{ id: 'th_1', name: 'House', emoji: '🏠', notes: [], createdAt: 1 }] } }), out = [];
  const P = async () => (await stored(p)).photoSort;
  await p.waitForFunction(async () => { const v = await window.storage.get('etp-data-u_t'); return !!(JSON.parse(v.value).photoSort || {}).seen; }, null, { timeout: 8000 });
  p.on('request', q => { if (/^https?:/.test(q.url()) && !/localhost|127\.0\.0\.1|fonts\./.test(q.url())) out.push(q.url()); });
  const mk = async (name, L) => ({ name, mimeType: 'image/png', buffer: await billPng(p, L) });
  const files = [await mk('a.png', DMART), await mk('b.png', ['Ravi Kumar', 'Hand loan given 03/12/2026', 'Amount given      2000.00']),
    await mk('c.png', ['STATE ELECTRICITY BOARD', 'Bill date 05/12/2026', 'Bill amount      1240.00', 'Due date 20/12/2026']), await mk('d.png', ['Plumber visit on Monday', 'Kitchen tap and shower to change', 'Ask for the brass fitting'])];
  await p.locator('[data-sc="scan"]').click(); await p.getByText('Sort many photos').click();
  await p.locator('input[aria-label="Choose photos"]').setInputFiles(files);
  await p.waitForFunction(() => document.querySelectorAll('[data-ph-sec]').length === 4 && /4 photos/.test(document.querySelector('[data-ph="count"]').textContent), null, { timeout: 60000 });
  assert.deepEqual(await p.locator('[data-ph-sec]').evaluateAll(a => a.map(x => x.getAttribute('data-ph-sec'))), ['groceries', 'threads', 'lending', 'bills']);
  const open = async k => { await p.locator(`[data-ph-sec="${k}"]`).click(); await p.waitForTimeout(250); }, save = async () => { await p.locator('[data-ph-card] button', { hasText: /^Save$/ }).first().click(); await p.waitForTimeout(600); };
  await open('groceries'); assert.match(await p.locator('[data-ph-card]').innerText(), /same as the bill's total/); await save();
  await open('lending'); assert.equal(await p.locator('select[aria-label="Person"]').inputValue(), 'ld_r'); await save();
  await open('bills'); await save();
  await open('threads'); await p.locator('select[aria-label="Thread"]').selectOption('th_1'); await save();
  let d = await stored(p); const g = d.expenses.find(e => e.source === 'photo_sort');
  assert.deepEqual([g.amount, g.category, g.groceryItems.map(x => [x.n, x.q, x.p]), g.photos.length], [825, 'groceries', [['Aashirvaad Atta', 1, 285], ['Toor Dal', 2, 168], ['Amul Milk', 3, 68]], 1]);
  assert.deepEqual([d.ledger[0].entries[0].kind, d.ledger[0].entries[0].amount, d.ledger[0].entries[0].photos.length], ['gave', 2000, 1]);
  assert.deepEqual([d.bills[0].amount, d.bills[0].dueDay], [1240, 20]); assert.match(d.threads.find(x => x.id === 'th_1').notes[0].text, /Kitchen tap/); assert.equal(d.photoSort.items.length, 0);
  assert.deepEqual(out, [], 'nothing left the phone');
  // By itself: a bill attached to an expense already in the app adds its items to that expense.
  await p.evaluate(async () => { await idbPutFile('pp1', await idbGetFile(JSON.parse((await window.storage.get('etp-data-u_t')).value).expenses.find(e => e.source === 'photo_sort').photos[0].id));
    const v = JSON.parse((await window.storage.get('etp-data-u_t')).value); v.expenses = v.expenses.filter(e => e.source !== 'photo_sort').map(e => e.id === 'd' ? { ...e, photos: [{ id: 'pp1', name: 'x.png' }] } : e); await window.storage.set('etp-data-u_t', JSON.stringify(v)); });
  await p.reload(); await mounted(p);
  await p.getByText('1 photo read, check it').click({ timeout: 40000 }); await open('groceries');
  assert.match(await p.locator('[data-ph-card]').innerText(), /The items go on that expense/); const n0 = (await stored(p)).expenses.length; await save();
  d = await stored(p); assert.equal(d.expenses.length, n0, 'no second expense'); assert.deepEqual([d.expenses.find(e => e.id === 'd').groceryItems.length, d.expenses.find(e => e.id === 'd').amount], [3, 5200]);
  assert.deepEqual(p.errors, []);
});

test('Groceries: tap your usual items on a receipt, and pair many bill photos with their expenses', async () => {
  const day = 864e5, it = (n, q, p) => ({ n, q, u: 'pc', p, s: 'Staples', mrp: null, disc: null }), now = Date.now();
  const E = (id, merchant, amount, date, x = {}) => ({ id, type: 'expense', amount, category: 'groceries', date, createdAt: date, merchant, currency: '₹', accountId: 'acc_bank', ...x });
  const p = await newPage({ seed: { groceryPlan: { staples: [], lists: {} }, expenses: [
    E('h1', 'Ratnadeep', 500, now - 20 * day, { grocery: true, groceryItems: [it('Eggs 12', 1, 90), it('Curd 1kg', 2, 70)] }), E('h2', 'Ratnadeep', 90, now - 30 * day, { grocery: true, groceryItems: [it('Eggs 12', 1, 85)] }),
    E('n1', 'RATNADEEP', 300, now - 2 * day), E('n2', 'Zepto', 120, now - 3 * day), E('n3', 'Uber', 99, now - 4 * day)] } });
  const near = await p.evaluate(() => { const e = (id, merchant, amount, ago) => ({ id, type: 'expense', merchant, amount, date: Date.now() - ago * 864e5, category: 'groceries' }), T = Date.now();
    const d = { expenses: [e('a', 'DMart', 825, 1), e('b', 'Blinkit', 462, 2), e('c', 'DMart', 825, 20), { ...e('x', 'DMart', 825, 0), groceryItems: [{ n: 'A', q: 1, p: 1 }] }] }, ids = r => glMatches(d, r).map(m => [m.e.id, m.sure]);
    return [ids({ store: 'DMART SUPERMART', total: 825, date: T - 864e5 }), ids({ store: 'Blinkit', total: 458, date: T - 2 * 864e5 }), ids({ store: 'Croma', total: 9000, date: T }), ids({ store: 'DMart', total: null })]; });
  assert.deepEqual(await p.evaluate(() => glShare([{ amount: 100, groceryItems: [{ n: 'A', q: 2, p: 20 }] }, { amount: 60 }])), { all: 160, has: 40 });
  assert.deepEqual(near, [[['a', true]], [['b', false]], [], []], 'same total and shop is sure; a near total is only offered; a spend with items never');
  await p.goto(base + '?view=groceries'); await mounted(p);
  assert.match(await p.locator('[data-gl="strip"]').innerText(), /3 bills without items/);
  await p.locator('[data-gl-rec="n1"]').click(); await p.waitForTimeout(300);
  const bill = p.locator('[data-gl="bill"]'); assert.match(await bill.innerText(), /Your usual at RATNADEEP[\s\S]*Eggs 12[\s\S]*Curd 1kg/);
  await bill.getByRole('button', { name: '+ Eggs 12' }).click(); await bill.getByRole('button', { name: '+ Curd 1kg' }).click();
  await bill.locator('[aria-label="Less Curd 1kg"]').click(); await bill.locator('[aria-label="Price of one Eggs 12"]').fill('95');
  assert.equal(await bill.locator('[data-gl="sum"]').innerText(), '₹165'); assert.match(await bill.innerText(), /₹135 stays as/);
  await bill.getByText('Save 2 items').click(); await p.waitForTimeout(500);
  let d = await stored(p), e = d.expenses.find(x => x.id === 'n1'); assert.deepEqual([e.amount, e.grocery, e.groceryItems.map(x => [x.n, x.q, x.p])], [300, true, [['Eggs 12', 1, 95], ['Curd 1kg', 1, 70]]]);
  assert.match(await p.locator('[data-gl="bill"]').innerText(), /Zepto/, 'the next receipt opens'); await p.getByText('Later', { exact: true }).click(); await p.waitForTimeout(200);
  await p.getByText('Not groceries', { exact: true }).click(); await p.waitForTimeout(500); assert.equal((await stored(p)).expenses.find(x => x.id === 'n3').groceryIgnore, true);
  // Photos: one agrees with an expense, one has none and becomes a new expense.
  await p.evaluate(async t => { const g = JSON.parse((await window.storage.get('etp-data-u_t')).value); g.expenses.push({ id: 'ph', type: 'expense', amount: 825, category: 'groceries', date: t, merchant: 'DMart', accountId: 'acc_bank' }); await window.storage.set('etp-data-u_t', JSON.stringify(g)); },
    now - 5 * day);
  const w = new Date(now - 5 * day), dd = [w.getDate(), w.getMonth() + 1].map(x => String(x).padStart(2, '0')).join('/') + '/' + w.getFullYear();
  const recent = DMART.map(x => x.replace(/\b\d{2}\/\d{2}\/\d{4}\b/, dd));
  await p.goto(base + '?view=groceries'); await mounted(p); await p.getByText('Match photos', { exact: true }).click();
  await p.locator('input[aria-label="Choose bill photos"]').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: await billPng(p, recent) }]);
  const pair = p.locator('[data-gl-pair="ph"]'); await pair.waitFor({ timeout: 40000 }); assert.match(await pair.innerText(), /3 items[\s\S]*DMart/);
  await pair.getByText('Not this one').click(); await p.waitForTimeout(300); const none = p.locator('[data-gl-pair="none"]'); assert.match(await none.innerText(), /No match/);
  await none.locator('select').selectOption('ph'); await p.waitForTimeout(300); const n0 = (await stored(p)).expenses.length; await p.locator('[data-gl-pair="ph"]').getByText('Link them').click(); await p.waitForTimeout(600);
  d = await stored(p); e = d.expenses.find(x => x.id === 'ph'); assert.deepEqual([d.expenses.length, e.amount, e.groceryItems.length, e.photos.length, d.photoSort.items.length], [n0, 825, 3, 1, 0]);
  assert.match(await p.locator('[data-gl="match"]').innerText(), /DMart: 3 items linked/); assert.deepEqual(p.errors, []);
});

// A stand-in for the iPhone app Scriptable: runs the copied script and writes down every box and text.
async function scriptable(script, { query = {}, family = null, files = {}, param = null, name = 'Tracker Widget', now = Date.now() } = {}) {
  const out = { texts: [], alerts: [], shown: null, files }, rec = o => new Proxy(o, { set: (t, k, v) => { if (!(k in t)) throw new Error('no such property: ' + String(k)); t[k] = v; return true; } });
  const Stack = () => rec({ backgroundColor: 0, backgroundGradient: 0, size: 0, cornerRadius: 0, url: 0, refreshAfterDate: 0, setPadding() { assert.equal(arguments.length, 4); }, addSpacer() {}, layoutHorizontally() {}, layoutVertically() {}, centerAlignContent() {},
    addStack: () => Stack(), addText: s => { out.texts.push(s); return rec({ font: 0, textColor: 0, lineLimit: 0, minimumScaleFactor: 0 }); }, async presentLarge() { out.shown = 'large'; } });
  const fm = { documentsDirectory: () => '/d', joinPath: (a, b) => a + '/' + b, fileExists: f => f in files, readString: f => files[f], writeString: (f, s) => { files[f] = s; } }, RD = Date;
  class D2 extends RD { constructor(...a) { if (a.length) super(...a); else super(now); } static now() { return now; } }
  const g = { FileManager: { local: () => fm }, config: { runsInWidget: !!family, runsInApp: !family, widgetFamily: family }, args: { queryParameters: query, widgetParameter: param }, Date: D2,
    Alert: class { constructor() { this.title = ''; this.message = ''; } addAction() {} async present() { out.alerts.push(this.title); } }, Color: class { constructor(h, a) { assert.match(h, /^#[0-9A-F]{6}$/i); assert.ok(a >= 0 && a <= 1); } }, Point: class {}, Size: class {}, LinearGradient: class {},
    ListWidget: function () { return Stack(); }, Font: { boldSystemFont: x => x, semiboldSystemFont: x => x, mediumSystemFont: x => x }, Device: { screenSize: () => ({ width: 393, height: 852 }) },
    Script: { name: () => name, setWidget: () => { out.shown = family; }, complete() {} } };
  await new (Object.getPrototypeOf(async function () {}).constructor)(...Object.keys(g), script)(...Object.values(g));
  return out;
}
test('iPhone widget: the copied script shows the numbers handed over, and the choices made', async () => {
  const DAY = 864e5, n = new Date(), soon = new Date(n.getFullYear(), n.getMonth(), n.getDate() + 3, 12).getTime();
  const p = await newPage({ seed: { upcomingExpenses: [{ id: 'u1', title: 'School & 100% fee', amount: 4500, date: soon }], recurring: [], bills: [], ledger: [{ id: 'l1', name: 'Ravi', entries: [{ id: 'x', kind: 'gave', amount: 8500, date: 1 }] }], goals: [{ id: 'g1', name: 'Trip', target: 1000, currentBalance: 420 }] } });
  await p.evaluate(() => window.__etpGo('widget')); await p.locator('[data-wgpage]').waitFor();
  const script = await p.evaluate(() => wgScript()), href = () => p.locator('[data-wg-go]').getAttribute('href');
  const data = h => { assert.ok(h.startsWith('scriptable:///run/Tracker%20Widget?data=')); assert.ok(h.length < 6000, 'short link'); return { data: new URLSearchParams(h.split('?')[1]).get('data') }; };
  const files = {};
  assert.deepEqual((await scriptable(script, { files })).alerts, ['Script is ready']);
  let r = await scriptable(script, { query: data(await href()), files }); assert.deepEqual([r.shown, r.alerts], ['large', []]);
  for (const x of ['Safe today', 'Coming up', 'School & 100% fee', '₹4,500', '3 d', 'Owed to you', '₹8,500', 'Goals', '42%']) assert.ok(r.texts.includes(x), x + ' in ' + r.texts.join(' | '));
  // The same file later: days count down with no update, and what has passed drops out.
  r = await scriptable(script, { files, family: 'medium', param: 'today', now: Date.now() + 2 * DAY }); assert.ok(r.texts.includes('1 d') && r.texts.includes('Updated 2 days ago'), r.texts.join(' | '));
  r = await scriptable(script, { files, family: 'large', now: Date.now() + 5 * DAY }); assert.ok(!r.texts.includes('School & 100% fee'));
  // Medium takes turns by the hour; a widget can also be fixed to one part.
  const H = Math.floor(Date.now() / 36e5) * 36e5, at = async k => (await scriptable(script, { files, family: 'medium', now: H + k * 36e5 })).texts.includes('Coming up');
  assert.notEqual(await at(0), await at(1)); assert.ok(!(await scriptable(script, { files, family: 'medium', param: 'Tools' })).texts.includes('Coming up'));
  assert.equal((await scriptable(script, { files, family: 'small' })).shown, 'small');
  assert.deepEqual((await scriptable(script, { files, query: { data: '{"v":1,' } })).alerts, ['Not updated'], 'a cut link does not replace the good numbers');
  assert.ok((await scriptable(script, { files, family: 'large' })).texts.includes('42%'));
  // Customise: own tools in own order, another big number, and a kind of payment left out.
  await p.getByRole('switch', { name: /Choose by itself/ }).click(); await p.waitForTimeout(300);
  await p.locator('[aria-label="Remove Goals"]').click(); await p.waitForTimeout(200);
  for (let i = 0; i < 6 && await p.locator('[data-wgt]').first().getAttribute('data-wgt') !== 'diary'; i++) { await p.locator('[aria-label="Move Owed to you up"]').click(); await p.waitForTimeout(150); }
  await p.getByRole('radio', { name: 'Spent this month' }).click(); await p.getByRole('switch', { name: 'Planned expenses' }).click(); await p.waitForTimeout(600);
  const w = (await stored(p)).widget; assert.equal(w.tools[0], 'diary'); assert.ok(!w.tools.includes('goals')); assert.ok(w.off.includes('upcomingExp'));
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('widget')); await p.locator('[data-wgpage]').waitFor();
  r = await scriptable(script, { query: data(await href()), files }); assert.ok(r.texts.includes('Spent this month') && !r.texts.includes('Goals') && !r.texts.includes('School & 100% fee'), r.texts.join(' | '));
  assert.deepEqual(p.errors, []);
});

// ---------- Aurora redesign safeguards (docs/aurora-spec.md) ----------
test('every screen opens: each routed view renders without errors', async () => {
  const views = [...new Set([...fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8').matchAll(/v==="([a-zA-Z]+)"/g)].map(m => m[1]))];
  assert.ok(views.length >= 90, 'found the routed views (' + views.length + ')');
  const p = await newPage({ seed: {} });
  const bad = [];
  for (const v of views) {
    p.errors.length = 0;
    await p.evaluate(v => window.__etpGo(v), v); await p.waitForTimeout(250);
    const r = await p.evaluate(() => ({ len: document.getElementById('root').innerText.trim().length }));
    if (p.errors.length || r.len < 20) bad.push(v + ': ' + (p.errors[0] || 'blank screen'));
    await p.keyboard.press('Escape').catch(() => {});
  }
  assert.deepEqual(bad, []);
});

test('contrast: text colours reach 4.5:1 on cards in every theme', async () => {
  const p = await newPage();
  const low = await p.evaluate(() => {
    const L = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(x => x <= .03928 ? x / 12.92 : ((x + .055) / 1.055) ** 2.4); return .2126 * v[0] + .7152 * v[1] + .0722 * v[2]; };
    const cr = (a, b) => { const x = L(a), y = L(b); return (Math.max(x, y) + .05) / (Math.min(x, y) + .05); };
    const out = [];
    for (const [name, th] of Object.entries(THEMES)) for (const k of ['tx', 'td', 'tm']) { const r = cr(th[k], th.sfg); if (r < 4.5) out.push(`${name}.${k} ${r.toFixed(2)}`); }
    return out;
  });
  assert.deepEqual(low, []);
});

test('Aurora: new installs open in Aurora Dark; switching themes clears Aurora-only colours', async () => {
  const p = await newPage({ seed: {} });
  assert.equal(await p.evaluate(() => document.body.dataset.theme), 'auroraDark');
  assert.equal(await p.evaluate(() => getComputedStyle(document.body).backgroundColor), 'rgb(11, 13, 26)');
  await p.evaluate(() => localStorage.setItem('etp-theme', 'dark')); await p.reload(); await mounted(p);
  assert.deepEqual(await p.evaluate(() => [c.aurora, c.g1]), [undefined, undefined]);
  assert.deepEqual(p.errors, []);
});

test('Aurora numbers: lakh grouping, paise only when not zero; old saved mono default migrates', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => [fm(120152), fm(3047.18), fm(-28198), fm(1500, '$'), numFontId({ fontPrefs: { numFont: 'mono' } }), numFontId({ fontPrefs: { numFont: 'mono', aur: 1 } })]);
  assert.deepEqual(r, ['₹1,20,152', '₹3,047.18', '₹-28,198', '$1,500', 'system', 'mono']);
});

test('Aurora Home: safe-to-spend hero with full breakdown, action circles, quote + lesson banner', async () => {
  const p = await newPage({ seed: {} });
  const hero = p.locator('[data-hero="safe"]');
  assert.equal(await hero.count(), 1, 'hero shown');
  assert.match(await hero.innerText(), /Safe to spend today|Over · trim per day/);
  await hero.locator('button[aria-expanded]').click(); await p.waitForTimeout(200);
  const txt = await hero.innerText();
  for (const k of ['Income / day', 'Fixed / day', 'Spent / day', 'Net / day', 'special income']) assert.match(txt, new RegExp(k, 'i'), k);
  for (const k of ['Smart paste', 'Scan', 'Cards']) assert.equal(await p.locator('button', { hasText: k }).count() > 0, true, k);
  const banner = p.locator('[aria-label="Quote and money lesson"]');
  assert.match(await banner.innerText(), /Quote of the day[\s\S]*Today's money lesson/);
  await banner.locator('button').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('#root').innerText(), /Daily money lesson/i, 'lesson opens');
  assert.deepEqual(p.errors, []);
});

test('Aurora Add: amount hero with working calculator keys; Expense/Income switch', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('add')); await p.waitForTimeout(500);
  const hero = p.locator('[data-hero="amount"]');
  assert.equal(await hero.count(), 1, 'amount hero');
  const amt = hero.locator('input[aria-label="Amount"]');
  await amt.fill('120'); await p.locator('button[aria-label="Plus"]').click(); await amt.press('End'); await amt.type('30');
  assert.match(await hero.innerText(), /= ₹150/, 'calculator result');
  await p.locator('button', { hasText: 'Income' }).first().click(); await p.waitForTimeout(200);
  assert.match(await p.locator('#root').innerText(), /New income/);
  assert.deepEqual(p.errors, []);
});

test('Entry screen: own keypad does the maths', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('add')); await p.waitForTimeout(500);
  const amt = p.locator('input[aria-label="Amount"]');
  assert.equal(await amt.getAttribute('inputmode'), 'none', 'phone keyboard stays closed');
  for (const k of ['7', '0', '5', 'Decimal point', '5', 'Decimal point', 'Minus', '4', '0', '0'])
    await p.locator(`[data-amtpad] button[aria-label="${k}"]`).click();
  assert.equal(await amt.inputValue(), '705.5-400');
  await p.locator('button[aria-label="Done"]').click();
  assert.equal(await amt.inputValue(), '305.5');
  assert.equal(await p.locator('[data-amtpad]').count(), 0, 'keypad closes');
  assert.deepEqual(p.errors, []);
});

test('Entry screen: the whole amount shows, whatever number font and size', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('add')); await p.waitForTimeout(500);
  const amt = p.locator('input[aria-label="Amount"]');
  const cut = () => amt.evaluate(el => el.scrollWidth - el.clientWidth);
  for (const font of ['monospace', 'serif', 'sans-serif', 'cursive']) {
    await p.evaluate(f => document.documentElement.style.setProperty('--nf', f), font);
    for (const v of ['58', '8', '705.50', '888888888', '12345.67-400', '']) {
      await amt.fill(v); await p.waitForTimeout(50);
      assert.ok(await cut() <= 0, `${font} "${v}" is cut off by ${await cut()}px`);
    }
  }
  assert.deepEqual(p.errors, []);
});

test('Smart paste and receipts: date and time are read from the text', async () => {
  const p = await newPage({ seed: {} });
  const got = await p.evaluate(() => {
    const now = new Date(2026, 11, 26, 16, 9).getTime();
    return ['INR 500 debited on 26-12-26 16:07:33 IST', 'on 2026-12-05:13:07:11', '26 Dec, 4:07 PM',
      'Dec 26 16:09', 'Spent on 24/12/2026. Payment due by 05-01-27', 'Due on 27 Dec. Paid today at 9.15am'
    ].map(x => { const r = txnWhen(x, now); return (r.date ? tsToYMD(r.date) : '-') + ' ' + r.time; });
  });
  assert.deepEqual(got, ['2026-12-26 16:07', '2026-12-05 13:07', '2026-12-26 16:07',
    '2026-12-26 16:09', '2026-12-24 ', '- 09:15']);
  await p.evaluate(() => window.__etpGo('add')); await p.waitForTimeout(500);
  await p.locator('button', { hasText: 'Smart paste' }).click();
  await p.locator('textarea').first().fill('Rs.250 spent on HDFC Bank at SWIGGY on 25-12-25 21:15:07');
  assert.equal(await p.locator('input[aria-label="Date"]').inputValue(), '2025-12-25');
  assert.equal(await p.locator('select[aria-label="Hour"]').inputValue(), '9');
  assert.equal(await p.locator('select[aria-label="Minute"]').inputValue(), '15');
  assert.equal(await p.locator('select[aria-label="AM or PM"]').inputValue(), 'PM');
  assert.deepEqual(p.errors, []);
});

// A picture of printed lines, drawn in the page.
const billPng = async (p, lines) => Buffer.from(await p.evaluate(L => {
  const cv = document.createElement('canvas'); cv.width = 1300; cv.height = 80 + L.length * 46; const x = cv.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, cv.width, cv.height); x.fillStyle = '#111'; x.font = '28px monospace';
  L.forEach((l, i) => x.fillText(l, 40, 60 + i * 46)); return cv.toDataURL('image/png').split(',')[1];
}, lines), 'base64');
const DMART = ['          DMART AVENUE', 'Bill No: 48213  Date: 02/12/2026 18:42', 'Item              Qty    Rate    Amount', 'Aashirvaad Atta    1   285.00    285.00',
  'Toor Dal           2   168.00    336.00', 'Amul Milk          3    68.00    204.00', 'Sub Total                        825.00', 'Grand Total                      825.00'];

test('bills are read on the phone with no internet and no AI key: scan, snap a bill, groceries, statement photo', async () => {
  const p = await newPage({ seed: {} }), out = [];
  p.on('request', q => { if (/^https?:/.test(q.url()) && !/localhost|127\.0\.0\.1/.test(q.url())) out.push(q.url()); });
  const png = await billPng(p, DMART), file = { name: 'b.png', mimeType: 'image/png', buffer: png };
  await p.locator('[data-sc="scan"]').click(); await p.getByText('Single receipt').click();
  out.length = 0;
  await p.locator('input[type="file"][accept*="pdf"]').last().setInputFiles(file);
  await p.locator('[data-pr="note"]').waitFor({ timeout: 40000 });
  assert.match(await p.locator('[data-pr="note"]').innerText(), /Read on your phone/);
  assert.equal(await p.locator('[data-pr="ai"]').count(), 0, 'nothing unclear, so no AI button');
  const at = await p.evaluate(() => document.body.innerText); assert.match(at, /DMART AVENUE/i); assert.match(at, /825/);
  await p.evaluate(() => window.__etpGo('billScan')); await p.waitForTimeout(400);
  await p.locator('input[type="file"]').last().setInputFiles(file);
  await p.locator('[aria-label="Bill total"]').waitFor({ timeout: 40000 });
  assert.equal(await p.locator('[aria-label="Bill total"]').inputValue(), '825'); assert.match(await p.locator('[aria-label="Shop"]').inputValue(), /DMART/);
  const g = await p.evaluate(async b => { const f = new File([Uint8Array.from(atob(b), x => x.charCodeAt(0))], 'b.png', { type: 'image/png' });
    const r = prBill((await prLines(f)).lines); return { ...r, date: prIso(r.date) }; }, png.toString('base64'));
  assert.deepEqual(g.items.map(x => [x.name, x.qty, x.paid]), [['Aashirvaad Atta', 1, 285], ['Toor Dal', 2, 336], ['Amul Milk', 3, 204]]);
  assert.deepEqual([g.date, g.time, g.total, g.adds], ['2026-12-02', '18:42', 825, true]);
  const st = await billPng(p, ['Card transactions', '04 Dec 2026   Abhiruchi Foods    330.00', '06 Dec 2026   Swiggy             412.50', '09 Dec 2026   Apollo Pharmacy    193.50']);
  await p.evaluate(() => window.__etpGo('stmtAnalyze')); await p.waitForTimeout(400);
  if (!await p.locator('input[type="file"][accept="image/*"]').count()) await p.getByText(/Photo/).first().click();
  await p.locator('input[type="file"][accept="image/*"]').first().setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: st });
  await p.locator('[data-pr="note"]').waitFor({ timeout: 40000 });
  assert.match(await p.locator('[data-pr="note"]').innerText(), /3 rows read on your phone/);
  assert.deepEqual(out.filter(u => !/fonts\./.test(u)), [], 'nothing left the phone'); assert.deepEqual(p.errors, []);
});

test('bank statement and holdings photos are read on the phone, and proved by their own numbers', async () => {
  const p = await newPage({ seed: {} });
  const bank = await billPng(p, ['HDFC BANK', 'Date        Narration            Withdrawal   Deposit     Balance', '01/12/2026  UPI SWIGGY FOODS         412.50               19,587.50',
    '03/12/2026  SALARY CREDIT                      45,000.00   64,587.50', '05/12/2026  ATM CASH              5,000.00               59,587.50']);
  const hold = await billPng(p, ['Pledged securities  12 Dec 2026', 'Name              Qty   Avg       LTP       Value', 'RELIANCE  INE002A01018   10   2,900.00   29,000.00', 'INFOSYS LTD    20   1,500.00   30,000.00', 'Total   59,000.00']);
  const r = await p.evaluate(async b => {
    const f = x => new File([Uint8Array.from(atob(x), y => y.charCodeAt(0))], 'b.png', { type: 'image/png' });
    const B = prBank((await prLines(f(b[0]))).lines), H = prHoldings((await prLines(f(b[1]))).lines);
    const H2 = prHoldings([{ t: 'Tata Motors 10 600.00 6,000.00 650.00 6,500.00' }, { t: 'Axis Bank 10 600.00 9,100.00' }]);
    return { ok: B && B.ok, tx: B && B.tx.map(x => [prIso(x.date), x.amount, x.dir, x.bal]), h: H.map(x => [x.name, x.isin, x.qty, x.value]), h2: H2.map(x => [x.name, x.qty, x.invested, x.value]) };
  }, [bank.toString('base64'), hold.toString('base64')]);
  assert.deepEqual(r.tx, [['2026-12-01', 412.5, 'dr', 19587.5], ['2026-12-03', 45000, 'cr', 64587.5], ['2026-12-05', 5000, 'dr', 59587.5]]); assert.equal(r.ok, true);
  assert.deepEqual(r.h, [['RELIANCE', 'INE002A01018', 10, 29000], ['INFOSYS LTD', null, 20, 30000]]);
  assert.deepEqual(r.h2, [['Tata Motors', 10, 6000, 6500]], 'a line that does not add up is left out');
});

test('unclear bill lines: AI gets only their cut-outs, only after a tap; an unread photo offers the whole photo', async () => {
  const p = await newPage({ seed: {} });
  const r = await p.evaluate(async () => {
    localStorage.setItem('etp-ai-apikey', 'k'); const sent = []; window.__sent = sent;
    cAPI = async q => { sent.push(q); return { content: [{ text: '{"lines":[{"n":1,"name":"Toor Dal","qty":2,"amount":336}]}' }] }; };
    const L = [['DMART AVENUE', 95], ['Aashirvaad Atta   1  285.00  285.00', 92], ['T#r~ D!   2  168.00  386.00', 31], ['Grand Total   621.00', 96]];
    const canvas = document.createElement('canvas'); canvas.width = 800; canvas.height = 400;
    const read = { canvas, lines: L.map(([t, c], i) => ({ t, c, b: { x0: 10, y0: 20 + i * 60, x1: 700, y1: 50 + i * 60 } })) };
    prLines = async () => read;
    const b = prBill(read.lines), cut = prCrop(read, b.bad), im = new Image(); im.src = cut.url; await im.decode();
    return { bad: b.bad, adds: b.adds, h: im.height, before: sent.length, tot: prBill([{ t: 'Cafe Niloufer', c: 90 }, { t: 'Total 120', c: 90 }]).total };
  });
  assert.deepEqual(r.bad, [2]); assert.equal(r.adds, false); assert.ok(r.h < 80, 'one line, not the photo: ' + r.h); assert.equal(r.before, 0); assert.equal(r.tot, 120);
  await p.evaluate(() => window.__etpGo('groceries')); await p.waitForTimeout(500);
  await p.locator('[aria-label="Add grocery bill"]').click({ timeout: 5000 }); await p.waitForTimeout(300);
  await p.locator('input[type="file"]').first().setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await p.locator('[data-pr="ai"]').waitFor();
  assert.match(await p.locator('[data-pr="note"]').innerText(), /1 line is not clear[\s\S]*Ask AI about this line[\s\S]*Sends only that line/);
  assert.match(await p.locator('[data-pr="sum"]').innerText(), /₹671, but the bill says ₹621/);
  assert.equal(await p.evaluate(() => window.__sent.length), 0);
  await p.locator('[data-pr="ai"]').click(); await p.waitForTimeout(400);
  assert.equal(await p.evaluate(() => window.__sent.length), 1);
  assert.match(await p.locator('[data-pr="note"]').innerText(), /1 line by AI/); assert.match(await p.locator('[data-pr="sum"]').innerText(), /match the bill total of ₹621/);
  await p.evaluate(() => { prLines = async () => { throw new Error('x'); }; window.__etpGo('billScan'); }); await p.waitForTimeout(400);
  await p.locator('input[type="file"]').last().setInputFiles({ name: 'b.png', mimeType: 'image/png', buffer: Buffer.from('x') });
  await p.getByText('Read the photo with AI').waitFor(); assert.equal(await p.evaluate(() => window.__sent.length), 1, 'not sent until tapped');
});

test('Statistics without the parts the user removed, category budgets kept; orb greeting on the AI screens', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('stats')); await p.waitForTimeout(500);
  const txt = await p.locator('#root').innerText();
  assert.doesNotMatch(txt, /Spent this month|Insights|No-spend streak|HNI/i);
  assert.match(txt, /category budgets/i, 'budgets stay'); assert.match(txt, /Month-end/i);
  await p.evaluate(() => window.__etpGo('more')); await p.waitForTimeout(300);
  assert.doesNotMatch(await p.locator('#root').innerText(), /HNI/);
  for (const v of ['chat', 'moneyChat', 'aiInsights']) {
    await p.evaluate(v => window.__etpGo(v), v); await p.waitForTimeout(400);
    assert.equal(await p.locator('[data-hero="ai"]').count(), 1, v + ' greeting');
  }
  assert.deepEqual(p.errors, []);
});

test('Aurora money screens: net worth, total saved and cashback heroes; hero buttons stay readable', async () => {
  const p = await newPage({ seed: {} });
  for (const [v, h] of [['accounts', 'networth'], ['savings', 'saved'], ['cashback', 'cashback']]) {
    await p.evaluate(v => window.__etpGo(v), v); await p.waitForTimeout(400);
    assert.equal(await p.locator(`[data-hero="${h}"].au-hero`).count(), 1, v + ' hero');
  }
  await p.evaluate(() => window.__etpGo('savings')); await p.waitForTimeout(300);
  const bg = await p.locator('[data-hero="saved"] button').first().evaluate(b => getComputedStyle(b).backgroundColor);
  assert.notEqual(bg, 'rgb(255, 255, 255)', 'frosted, not white, so white text shows');
  assert.deepEqual(p.errors, []);
});

test('Aurora large text: at 120%+ tabs go icon-only and the header logo hides; splash shows the app name', async () => {
  const p = await newPage({ seed: { fontSize: 140 } });
  assert.equal(await p.evaluate(() => document.documentElement.dataset.fz), 'lg');
  assert.equal(await p.locator('.nb-lbl').first().evaluate(e => getComputedStyle(e).display), 'none');
  assert.equal(await p.locator('.nav-bar button[aria-label="home"]').count(), 1, 'tabs keep their spoken names');
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.match(html, /id="splashTitle"[^>]*>Expense Tracker Pro</);
  assert.deepEqual(p.errors, []);
});

test('no clipped or off-screen text on any screen, at 100% and 140% text size', async () => {
  const views = [...new Set([...fs.readFileSync(path.join(ROOT, 'js/app.js'), 'utf8').matchAll(/v==="([a-zA-Z]+)"/g)].map(m => m[1]))];
  const bad = [];
  for (const fontSize of [100, 140]) {
    const p = await newPage({ seed: { fontSize } });
    for (const v of views) {
      await p.evaluate(v => window.__etpGo(v), v); await p.waitForTimeout(200);
      const r = await p.evaluate(() => {
        const W = innerWidth, out = [];
        document.querySelectorAll('#root *').forEach(e => {
          const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
          const rc = e.getBoundingClientRect(); if (!rc.width || !rc.height) return;
          if (![...e.childNodes].some(n => n.nodeType === 3 && n.textContent.trim())) return;
          let scrollRow = !!e.closest('.sx,.ox,.nav-bar');
          for (let a = e.parentElement; a && !scrollRow; a = a.parentElement) if (/(auto|scroll|hidden)/.test(getComputedStyle(a).overflowX)) scrollRow = true;
          if (rc.right > W + 2 && rc.left < W && !scrollRow) out.push('off-screen: ' + e.textContent.trim().slice(0, 6));
          if (e.scrollWidth > e.clientWidth + 2 && cs.overflow !== 'visible' && cs.textOverflow !== 'ellipsis' && !/INPUT|TEXTAREA/.test(e.tagName)) out.push('clipped: ' + e.textContent.trim().slice(0, 6));
        });
        return [...new Set(out)].slice(0, 3);
      });
      if (r.length) bad.push(`${fontSize}% ${v}: ${r.join(' | ')}`);
    }
  }
  assert.deepEqual(bad, []);
});

test('Aurora Calendar: spending hero, theme-coloured busy days, compact day amounts', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('calendar')); await p.waitForTimeout(500);
  const hero = p.locator('[data-hero="calendar"].au-hero');
  assert.equal(await hero.count(), 1, 'calendar hero');
  assert.match(await hero.innerText(), /Spent this month[\s\S]*₹[\d,]+[\s\S]*entr/);
  const cells = (await p.locator('.g7 button').allInnerTexts()).join(' ');
  assert.match(cells, /₹\d/, 'day cells show amounts');
  assert.doesNotMatch(cells, /₹\d+\.0k/, 'day amounts drop the .0');
  assert.deepEqual(p.errors, []);
});

test('structure: every js/ and css/ file is loaded by index.html, and each one exists', async () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const loaded = [...html.matchAll(/(?:src|href)="((?:js|css)\/[^"]+)"/g)].map(m => m[1]);
  const onDisk = [];
  (function walk(d) { for (const f of fs.readdirSync(path.join(ROOT, d))) { const r = d + '/' + f; fs.statSync(path.join(ROOT, r)).isDirectory() ? walk(r) : onDisk.push(r); } })('js');
  onDisk.push(...fs.readdirSync(path.join(ROOT, 'css')).map(f => 'css/' + f));
  assert.deepEqual(onDisk.filter(f => !loaded.includes(f)), [], 'files not loaded by index.html');
  assert.deepEqual(loaded.filter(f => !onDisk.includes(f)), [], 'index.html loads missing files');
  assert.equal(new Set(loaded).size, loaded.length, 'a file is loaded twice');
});

test('Summary tab: deck cards, needs attention, privacy, period, customise and dismiss are saved', async () => {
  const due = new Date(Date.now() + 3 * 864e5).getDate(); // three days ahead, also across a month end
  const p = await newPage({ seed: {
    cards: [{ id: 'cardA', name: 'HDFC Regalia', type: 'credit', last4: '1234', limit: 200000, statementDay: 1, dueDay: due }],
    bills: [{ id: 'b1', name: 'Rent', amount: 10000, dueDay: due, accountId: 'acc_bank', category: 'bills' }],
    ledger: [{ id: 'p1', name: 'Ravi', entries: [{ id: 'l1', kind: 'gave', amount: 350, date: Date.now() - 21 * 864e5 }] }],
    goals: [{ id: 'g1', name: 'Goa trip', target: 50000, currentBalance: 30000 }],
  } });
  assert.equal(await p.locator('.nav-bar button[aria-label="calc"]').count(), 0, 'Calculators left the tab bar');
  await p.locator('.nav-bar button[aria-label="summary"]').click(); await p.waitForTimeout(500);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /Summary/); assert.match(txt, /Needs attention/i); assert.match(txt, /Quick look/);
  const ids = await p.locator('[data-sum-card]').evaluateAll(es => es.map(e => e.dataset.sumCard));
  for (const id of ['spending', 'income', 'bills', 'goals', 'lending', 'health']) assert.ok(ids.includes(id), 'deck has ' + id);
  assert.match(txt, /Rent due/); assert.match(txt, /Grocery over cap|Groceries over cap/);
  assert.match(await p.locator('[data-sum-card="spending"]').innerText(), /₹7,600/, 'spending this month');
  assert.match(await p.locator('[data-sum-card="lending"]').innerText(), /₹350/);
  // Privacy eye hides amounts on the deck.
  await p.locator('button[aria-label="Hide amounts"]').click(); await p.waitForTimeout(200);
  assert.doesNotMatch(await p.locator('[data-sum-card="spending"]').innerText(), /\d,\d/);
  await p.locator('button[aria-label="Show amounts"]').click(); await p.waitForTimeout(200);
  // Period switch.
  await p.getByRole('button', { name: 'Year', exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-sum-card="spending"]').innerText(), new RegExp('Spending · ' + new Date().getFullYear()));
  await p.getByRole('button', { name: 'Month', exact: true }).click(); await p.waitForTimeout(300);
  // Flip a card to its trend.
  await p.locator('[data-sum-card="spending"] button').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-sum-card="spending"]').innerText(), /Last six periods/);
  // Swiping a row left reveals Snooze and Dismiss.
  const sw = p.locator('[data-sum="attention"] > div').first().locator('> div').nth(1);
  await sw.evaluate(e => e.scrollIntoView({ block: 'center' })); await p.waitForTimeout(300);
  const bb = await sw.boundingBox();
  await p.mouse.move(bb.x + bb.width - 40, bb.y + bb.height / 2); await p.mouse.down();
  for (let i = 1; i <= 6; i++) await p.mouse.move(bb.x + bb.width - 40 - i * 30, bb.y + bb.height / 2);
  await p.mouse.up(); await p.waitForTimeout(350);
  assert.match(await sw.evaluate(e => e.style.transform), /translateX\(-150px\)/);
  // Dismiss an alert: it goes away and stays away after a reload.
  const row = p.locator('[data-sum="attention"] > div').filter({ hasText: 'Rent due' });
  await row.getByRole('button', { name: 'Dismiss' }).dispatchEvent('click'); await p.waitForTimeout(400);
  assert.doesNotMatch(await p.locator('#root').innerText(), /Rent due/);
  assert.ok(Object.keys((await stored(p)).summary.gone).some(k => k.startsWith('bill:b1:')));
  // Customise: turn Quick look off.
  await p.locator('button[aria-label="Customise"]').click(); await p.waitForTimeout(300);
  await p.locator('button[role="switch"][aria-label="Quick look"]').click(); await p.waitForTimeout(300);
  assert.deepEqual((await stored(p)).summary.off, ['quick']);
  await p.reload(); await mounted(p);
  await p.locator('.nav-bar button[aria-label="summary"]').click(); await p.waitForTimeout(500);
  txt = await p.locator('#root').innerText();
  assert.doesNotMatch(txt, /Quick look/); assert.doesNotMatch(txt, /Rent due/);
  // Calculators is one tap away from Summary, and in the side menu.
  await p.getByRole('button', { name: 'Calculators' }).first().click(); await p.waitForTimeout(400);
  assert.match(await p.locator('#root').innerText(), /Your calculators/);
  assert.match(fs.readFileSync(path.join(ROOT, 'js/ui/header-sidebar.js'), 'utf8'), /"h:Tools","calculators"/);
  assert.deepEqual(p.errors, []);
});

test('Calculators: budget hero, tool tiles with live numbers, EMI calculator, reorder is saved', async () => {
  const p = await newPage({ seed: { bankStmts: [{ id: 's1', accountId: 'acc_bank', rows: [{ id: 'r1', st: 'open' }, { id: 'r2', st: 'open' }] }] } });
  await p.evaluate(() => window.__etpGo('calculators')); await p.waitForTimeout(400);
  assert.equal(await p.locator('[data-hero="budget"]').count(), 1, 'budget hero');
  const ids = await p.locator('[data-calc]').evaluateAll(es => es.map(e => e.dataset.calc));
  assert.deepEqual(ids, ['playbook', 'goalInvest', 'bankStmt', 'expPlanner', 'investCalc', 'debtPlan', 'emi']);
  assert.match(await p.locator('[data-calc="bankStmt"]').innerText(), /2 to review/);
  // EMI: ₹5,00,000 at 10.5% for 5 years is ₹10,746.95 a month, ₹1,44,817 interest.
  await p.locator('[data-calc="emi"]').click(); await p.waitForTimeout(300);
  await p.locator('input[aria-label="Loan amount"]').fill('500000');
  await p.locator('input[aria-label="Interest rate"]').fill('10.5');
  await p.locator('input[aria-label="Tenure"]').fill('5'); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-emi="result"]').innerText(), /₹10,746\.95[\s\S]*Interest[\s\S]*₹1,44,817/);
  await p.getByRole('button', { name: 'Close', exact: true }).last().click(); await p.waitForTimeout(300);
  // Side-menu tools open from here and come back here.
  await p.locator('[data-calc="debtPlan"]').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('#root').innerText(), /Debt/i);
  await p.locator('button[aria-label="back"]').first().click(); await p.waitForTimeout(400);
  assert.equal(await p.locator('[data-hero="budget"]').count(), 1, 'back on Calculators');
  // Reorder.
  await p.getByRole('button', { name: '⇅ Reorder' }).click(); await p.waitForTimeout(200);
  await p.locator('button[aria-label="Move after Goal investing"]').click(); await p.waitForTimeout(300);
  assert.deepEqual((await stored(p)).calculators.order.slice(0, 3), ['playbook', 'bankStmt', 'goalInvest']);
  assert.deepEqual(p.errors, []);
});

test('Calendar: Gross, Card pay and Net are always shown; Card pay chip filters card bills', async () => {
  const now = new Date(), d1 = new Date(now.getFullYear(), now.getMonth(), 1, 12).getTime();
  let p = await newPage({ seed: { expenses: [
    { id: 'e1', type: 'expense', amount: 5000, category: 'food', date: d1, merchant: 'Cafe', accountId: 'acc_bank' },
    { id: 'cp', type: 'card-payment', amount: 24000, date: d1, cardId: 'cardA', accountId: 'acc_bank' } ] } });
  await p.evaluate(() => window.__etpGo('calendar')); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-gn="gross"]').innerText(), /₹29,000/);
  assert.match(await p.locator('[data-gn="cardpay"]').innerText(), /−₹24,000/);
  assert.match(await p.locator('[data-gn="net"]').innerText(), /₹5,000/);
  await p.locator('[data-gn="cardpay"]').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-gn="details"]').innerText(), /Card bill pay[\s\S]*−₹24,000[\s\S]*Net expense[\s\S]*₹5,000/);
  assert.match(await p.locator('#root').innerText(), /💳 ₹24\.0k/, 'card pay on the month line');
  await p.getByRole('button', { name: '💳 Card pay', exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('#root').innerText(), /Spent this month · Card pay[\s\S]*₹24,000/);
  assert.deepEqual(p.errors, []);
  // A month with no card bill still shows the tiles, at ₹0.
  p = await newPage({ seed: { expenses: [{ id: 'e1', type: 'expense', amount: 700, category: 'food', date: d1, merchant: 'Cafe', accountId: 'acc_bank' }] } });
  await p.evaluate(() => window.__etpGo('calendar')); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-gn="cardpay"]').innerText(), /₹0/);
  assert.match(await p.locator('[data-gn="net"]').innerText(), /₹700/);
  assert.deepEqual(p.errors, []);
});

test('Loans hub: one screen with hero, due soon, borrowed/lent/closed; loan page has Pay now, actions and top tabs', async () => {
  const now = new Date(), D = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  const p = await newPage({ seed: { loanTracker: [
    { id: 'L1', kind: 'personal', lender: 'HDFC', purpose: 'Wedding', principal: 100000, rate: 12, tenure: 24, sanction: D(-2, 1), emiStart: D(-1, 5), emi: 4707, payments: [{ n: 1, date: D(-1, 5), amount: 4707 }], prepayments: [], odTxns: [] },
    { id: 'L2', kind: 'friends', direction: 'lent', lender: 'Ravi', principal: 20000, rate: 0, tenure: 4, sanction: D(-1, 1), emiStart: D(1, 1), payments: [], prepayments: [] } ] } });
  await p.evaluate(() => window.__etpGo('loanTracker')); await p.waitForTimeout(500);
  const hero = await p.locator('[data-hero="loans"]').innerText();
  assert.match(hero, /You owe/); assert.match(hero, /EMIs ₹4,707 a month/); assert.match(hero, /To receive\s*₹20/);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /Borrowed · 1/); assert.match(txt, /Lent · 1/); assert.match(txt, /Closed · 0/);
  assert.match(txt, /Due soon[\s\S]*HDFC EMI/); assert.match(txt, /Your loans[\s\S]*HDFC/);
  assert.match(txt, /Loan mix/); assert.match(txt, /Where it went/);
  // Lent tab shows Ravi; the interest toggle switches the hero total.
  await p.getByRole('tab', { name: 'Lent · 1' }).click(); await p.waitForTimeout(200);
  assert.match(await p.locator('#root').innerText(), /Money you lent[\s\S]*Ravi/);
  const withInt = await p.locator('[data-hero="loans"]').innerText();
  await p.locator('[data-ln="incint"]').click(); await p.waitForTimeout(200);
  assert.notEqual(await p.locator('[data-hero="loans"]').innerText(), withInt);
  assert.match(await p.locator('[data-ln="incint"]').innerText(), /Principal only/);
  // Pay from the hub opens the loan with the payment sheet.
  await p.getByRole('tab', { name: 'Borrowed · 1' }).click(); await p.waitForTimeout(200);
  await p.locator('[data-ln="pay"]').first().click(); await p.waitForTimeout(400);
  assert.match(await p.locator('body').innerText(), /Record EMI payment/);
  await p.reload(); await mounted(p);
  await p.evaluate(() => window.__etpGo('loanTracker')); await p.waitForTimeout(400);
  await p.locator('[data-ln="loan"][data-id="L1"]').click(); await p.waitForTimeout(400);
  const lh = await p.locator('[data-hero="loan"]').innerText();
  assert.match(lh, /left to pay/); assert.match(lh, /Pay now/);
  for (const a of ['Rate', 'Prepay', 'Close', 'Remind', 'More']) assert.equal(await p.locator(`[data-ln="act-${a}"]`).count(), 1, a);
  const tabs = await p.locator('[data-ln="tabs"] [role="tab"]').evaluateAll(es => es.map(e => e.textContent));
  assert.deepEqual(tabs, ['Overview', 'Schedule', 'Money trail', 'Payments', 'Files', 'Activity']);
  txt = await p.locator('#root').innerText(); assert.match(txt, /Loan Health/); assert.match(txt, /Monthly EMI/);
  await p.getByRole('tab', { name: 'Schedule' }).click(); await p.waitForTimeout(200);
  assert.match(await p.locator('#root').innerText(), /Tap an unpaid row to record that EMI/);
  await p.getByRole('tab', { name: 'Payments' }).click(); await p.waitForTimeout(200);
  await p.locator('[data-ln="act-More"]').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('body').innerText(), /Manage Loan[\s\S]*Export PDF[\s\S]*Delete loan/);
  assert.deepEqual(p.errors, []);
});

// Loans with fees and lender rules, used by the tests below. Dates are relative to today.
const lnSeed = () => {
  const now = new Date(), D = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  return {
    budgetLoans: [{ id: 'bl1', sourceMonth: D(-1, 1), monthLabel: 'Last month', principal: 8000, payments: [], status: 'open' }],
    loanTracker: [
      { id: 'P1', kind: 'personal', lender: 'Bajaj Finance', principal: 500000, rate: 14, tenure: 36, sanction: D(-4, 1), emiStart: D(-3, 5), emi: 0, payments: [], prepayments: [], fee: 10000, insurance: 6000, lockIn: 12, forePct: 4, partPct: 2, partCap: 25 },
      { id: 'V1', kind: 'vehicle', lender: 'SBI', principal: 600000, rate: 9, tenure: 60, sanction: D(-13, 1), emiStart: D(-12, 10), emi: 0, payments: [], prepayments: [] },
      { id: 'C1', kind: 'cc_emi', lender: 'HDFC card', principal: 60000, rate: 16, tenure: 12, sanction: D(-2, 1), emiStart: D(-1, 20), emi: 0, payments: [], prepayments: [] },
      { id: 'F1', kind: 'friends', direction: 'lent', lender: 'Ravi', principal: 20000, rate: 0, tenure: 4, sanction: D(-1, 1), emiStart: D(1, 1), payments: [], prepayments: [] }],
  };
};

test('Loan true cost: effective rate, foreclosure quote with GST and lock-in, part-payment limit and charge', async () => {
  const p = await newPage({ seed: lnSeed() });
  const m = await p.evaluate(() => {
    const now = new Date(), D = (k, d) => new Date(now.getFullYear(), now.getMonth() + k, d, 12).getTime();
    const L = { id: 'x', kind: 'personal', principal: 500000, rate: 11.5, tenure: 36, sanction: D(-3, 1), emiStart: D(-2, 5), emi: 0, payments: [], prepayments: [] };
    const q = lnForeQuote({ ...L, forePct: 4 }, Date.now()), pc = lnPartCheck({ ...L, partCap: 25, partPct: 2 }, 100000, Date.now());
    const Q = { ...L, principal: lnQuickPV(22450, 34, 13), rate: 13, tenure: 34, emi: 22450, emiManual: true, emiStart: D(1, 5), sanction: D(0, 5) };
    return { eff0: lnEffRate(L), eff1: lnEffRate({ ...L, fee: 10000, insurance: 6000 }), fee: lnFeeTotal({ fee: 10000 }), feeIncl: lnFeeTotal({ fee: 10000, feeGst: false }),
      gst: q.gst, charge: q.charge, total: q.total, sum: q.outstanding + q.interest + q.charge + q.gst, cap: pc.cap, pcharge: pc.charge, over: lnPartCheck({ ...L, partCap: 10 }, 60000, Date.now()).over,
      qpv: lnQuickPV(22450, 34, 13), qrows: loanSchedule(Q).length };
  });
  assert.equal(m.eff0, 11.5, 'no costs: effective = quoted');
  assert.ok(m.eff1 > 13.5 && m.eff1 < 14.5, 'fees lift the effective rate: ' + m.eff1);
  assert.equal(m.fee, 11800); assert.equal(m.feeIncl, 10000);
  assert.equal(m.charge, 20000); assert.equal(m.gst, 3600); assert.ok(Math.abs(m.total - m.sum) < 0.02);
  assert.equal(m.cap, 125000); assert.equal(m.pcharge, 2360); assert.equal(m.over, true);
  assert.equal(m.qpv, 635662.99); assert.equal(m.qrows, 34);
  // The loan page shows the true cost; foreclosure and part payment warn about the lock-in and the limit.
  await p.evaluate(() => window.__etpGo('loanTracker')); await p.waitForTimeout(400);
  await p.locator('[data-ln="loan"][data-id="P1"]').click(); await p.waitForTimeout(400);
  const txt = await p.locator('#root').innerText();
  assert.match(txt, /True cost[\s\S]*Quoted rate\s*14%[\s\S]*Effective rate\s*1[56]\.\d+%[\s\S]*Processing fee \+ GST\s*₹11,800[\s\S]*Total cost of borrowing/);
  assert.match(txt, /Lock-in\s*until/);
  await p.locator('[data-ln="act-Close"]').click(); await p.waitForTimeout(300);
  let body = await p.locator('body').innerText();
  assert.match(body, /Lock-in until/); assert.match(body, /Interest since last EMI/); assert.match(body, /GST on the charge \(18%\)/);
  await p.getByText('Cancel', { exact: true }).last().click(); await p.waitForTimeout(300);
  await p.locator('[data-ln="act-Prepay"]').click(); await p.waitForTimeout(300);
  await p.locator('input[inputmode="decimal"]').first().fill('130000'); await p.waitForTimeout(200);
  body = await p.locator('body').innerText();
  assert.match(body, /Over this year's limit/); assert.match(body, /Part-payment charge incl\. GST/);
  assert.deepEqual(p.errors, []);
});

test('Loans everywhere: Debt plan, net worth, Home EMI card and budget loans in the Loans hub', async () => {
  const p = await newPage({ seed: lnSeed() });
  const pre = await p.evaluate(async () => nwPrefill(JSON.parse((await window.storage.get('etp-data-u_t')).value)));
  assert.ok(pre.liabilities.some(r => /Bajaj Finance/.test(r.label) && r.amount > 0), 'owed loan is a liability');
  assert.ok(pre.assets.some(r => /Lent to Ravi/.test(r.label)), 'money lent is an asset');
  // Debt plan lists tracker loans; removing one is remembered and can be undone.
  await p.evaluate(() => window.__etpGo('debtPlan')); await p.waitForTimeout(400);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /Bajaj Finance · Personal Loan[\s\S]*14% APR/); assert.match(txt, /SBI · Vehicle Loan/); assert.match(txt, /Budget loan/);
  assert.doesNotMatch(txt, /Ravi/);
  const plan0 = (await stored(p)).debtPlan;
  const sbiRow = p.locator('#root .f.ia.jb', { hasText: 'SBI · Vehicle Loan' }).last();
  await sbiRow.locator('button').click(); await p.waitForTimeout(300);
  assert.doesNotMatch(await p.locator('#root').innerText(), /SBI · Vehicle Loan/);
  assert.deepEqual((await stored(p)).debtPlan.hidden, ['tl_V1']); assert.ok(!plan0);
  await p.locator('[data-dp="unhide"]').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('#root').innerText(), /SBI · Vehicle Loan/);
  // Home shows the next EMI that is due within a week or overdue.
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(500);
  assert.match(await p.locator('[data-home="emi"]').innerText(), /Loan EMI (due soon|overdue)/);
  // Loans hub: budget loans row, spare-money prompt, advisor plan and refinance verdict.
  await p.evaluate(() => window.__etpGo('loanTracker')); await p.waitForTimeout(400);
  txt = await p.locator('#root').innerText();
  assert.match(txt, /Budget loans[\s\S]*₹8,000/); assert.match(txt, /Borrowed · 4/);
  await p.locator('[data-ln="advisor"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-adv="amt"]').fill('100000'); await p.waitForTimeout(300);
  const adv = await p.locator('[data-adv="sheet"]').innerText();
  assert.match(adv, /HDFC card\s*Best pick/); assert.match(adv, /Bajaj Finance\s*Lock-in until/);
  assert.match(await p.locator('[data-adv="plan"]').innerText(), /to HDFC card, .* to SBI/);
  assert.match(await p.locator('[data-adv="verdict"]').innerText(), /Prepaying wins|Investing could earn/);
  assert.match(await p.locator('[data-adv="debtfree"]').innerText(), /\w{3,4} \d{4} → \w{3,4} \d{4}/);
  await p.getByRole('tab', { name: 'Refinance' }).click(); await p.locator('[data-adv="nr"]').fill('6'); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-adv="refi"]').innerText(), /Worth switching|Not worth switching/);
  assert.deepEqual(p.errors, []);
});

test('Add loan: "Already paying" needs only EMI, EMIs left and rate; fees and rules are saved', async () => {
  const p = await newPage({ seed: {} });
  await p.evaluate(() => window.__etpGo('loanTracker')); await p.waitForTimeout(400);
  await p.locator('button[aria-label="Add loan"]').first().click(); await p.waitForTimeout(300);
  await p.getByText('Personal Loan', { exact: true }).last().click(); await p.waitForTimeout(300);
  await p.locator('input').first().fill('Bajaj Finance'); await p.getByText('Next', { exact: true }).click(); await p.waitForTimeout(200);
  await p.locator('[data-ln="quick"]').click();
  const ins = p.locator('#root input'); await ins.nth(0).fill('22450'); await ins.nth(1).fill('34'); await ins.nth(2).fill('13');
  assert.match(await p.locator('[data-ln="qbal"]').innerText(), /Balance today ≈ ₹6,35,662\.99/);
  await p.getByText('Next', { exact: true }).click(); await p.waitForTimeout(200);
  await p.getByText('Add fees and lender rules').click(); await p.locator('[data-ln="fee-fee"]').fill('9000'); await p.locator('[data-ln="fee-forePct"]').fill('4');
  assert.equal(await p.locator('[data-ln="fee-lockIn"]').count(), 0, 'no lock-in in quick mode');
  await p.getByText('Create Loan', { exact: true }).click(); await p.waitForTimeout(500);
  const L = (await stored(p)).loanTracker[0];
  assert.equal(L.quick, true); assert.equal(L.principal, 635662.99); assert.equal(L.tenure, 34); assert.equal(L.emi, 22450);
  assert.equal(L.fee, 9000); assert.equal(L.forePct, 4); assert.equal(L.payments.length, 0);
  assert.match(await p.locator('[data-hero="loan"]').innerText(), /34 EMIs to go/);
  assert.deepEqual(p.errors, []);
});

test('Home shortcuts: one scrolling row with live subtitles, smooth scroll, edit and reset are saved', async () => {
  const seed = lnSeed();
  seed.goals = [{ id: 'g1', kind: 'save', name: 'Trip', target: 50000, currentBalance: 50000 }, { id: 'g2', kind: 'save', name: 'Car', target: 200000, currentBalance: 40000 }];
  const p = await newPage({ seed });
  const row = p.locator('[data-home="shortcuts"]');
  const keys = () => p.locator('[data-home="shortcuts"] [data-sc]').evaluateAll(es => es.map(e => e.getAttribute('data-sc')));
  assert.deepEqual(await keys(), ['search', 'paste', 'scan', 'planner', 'playbook', 'cards', 'loans', 'summary', 'goals', 'salary', 'g_money', 'g_debt', 'g_save', 'g_spend', 'edit']);
  assert.match(await p.locator('[data-sub="loans"]').innerText(), /overdue|₹.* · \d+ \w{3}/);
  assert.equal(await p.locator('[data-sub="goals"]').innerText(), '1 of 2 done');
  assert.match(await p.locator('[data-sub="summary"]').innerText(), /₹.* in \w{3}/);
  // Scrolling changes nothing but the two edge-fade attributes, and the position survives leaving Home.
  const r = await row.evaluate(async el => {
    const seen = []; const mo = new MutationObserver(ms => ms.forEach(m => seen.push(m.attributeName || m.type)));
    mo.observe(document.getElementById('root'), { subtree: true, childList: true, attributes: true, characterData: true });
    const before = [el.dataset.l, el.dataset.r]; el.scrollTo({ left: el.scrollWidth }); await new Promise(res => setTimeout(res, 300));
    mo.disconnect(); return { before, after: [el.dataset.l, el.dataset.r], seen: [...new Set(seen)], x: el.scrollLeft };
  });
  assert.deepEqual(r.before, ['0', '1']); assert.deepEqual(r.after, ['1', '0']);
  assert.ok(r.seen.every(a => a === 'data-l' || a === 'data-r'), 'only fade attributes change: ' + r.seen);
  await p.evaluate(() => window.__etpGo('goals')); await p.waitForTimeout(200); await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(400);
  assert.ok(Math.abs(await row.evaluate(el => el.scrollLeft) - r.x) < 2, 'scroll position kept');
  await p.locator('[data-sc="loans"]').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('#root').innerText(), /You owe/);
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); await p.locator('[data-sc="search"]').click(); await p.waitForTimeout(300);
  // Search finds the row's options, also tools inside a category and by another word for them.
  const found = async q => { await p.locator('input[aria-label="Search options"]').fill(q); return p.locator('[data-find]').evaluateAll(es => es.map(e => e.getAttribute('data-find'))); };
  const every = await found(''); assert.equal(every.length, 8); assert.ok(!every.includes('search')); assert.ok(every.indexOf('loans') < every.indexOf('scan'), 'what needs you comes before the rest');
  const dial = await p.locator('[data-home="find"] > div').boundingBox(); assert.ok(dial.height < 360 && Math.abs(dial.height - dial.width) < 1, 'a round plate, not the whole page');
  await p.locator('[aria-label^="More options"]').click(); assert.ok(!(await p.locator('[data-find]').evaluateAll(es => es.map(e => e.getAttribute('data-find')))).some(k => every.includes(k)), 'the next eight');
  assert.equal((await found('groc'))[0], 'groceries', 'inside a category');
  assert.equal((await found('emi'))[0], 'loans'); assert.ok((await found('zerodha')).includes('wealth')); assert.deepEqual(await found('qqq'), []);
  await found('net w'); await p.locator('input[aria-label="Search options"]').press('Enter'); await p.waitForTimeout(400);
  assert.match(await p.locator('#root').innerText(), /net worth/i, 'opens the tool');
  // Edit: remove Summary, add Budget, move Budget up; saved. Reset goes back to the default.
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300);
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-scrow="summary"] [aria-label="Remove"]').click();
  await p.locator('[data-scrow="budget"] [aria-label="Add"]').click();
  for (let i = 0; i < 6; i++) await p.locator('[data-scrow="budget"] [aria-label="Move up"]').click();
  await p.waitForTimeout(200);
  assert.deepEqual((await stored(p)).homeShortcuts, ['search', 'paste', 'scan', 'planner', 'playbook', 'cards', 'loans', 'budget', 'goals', 'salary', 'g_money', 'g_debt', 'g_save', 'g_spend']);
  await p.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  assert.deepEqual(await keys(), ['search', 'paste', 'scan', 'planner', 'playbook', 'cards', 'loans', 'budget', 'goals', 'salary', 'g_money', 'g_debt', 'g_save', 'g_spend', 'edit']);
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  await p.getByText('Reset', { exact: true }).click(); await p.waitForTimeout(200);
  assert.equal((await stored(p)).homeShortcuts, null);
  assert.deepEqual(p.errors, []);
});

test('Home category circles: tap fans the tools out in an arc, drag scrolls, tap opens, old rows gain them', async () => {
  const seed = lnSeed();
  seed.homeShortcuts = ['paste', 'cards'];
  const p = await newPage({ seed });
  const keys = () => p.locator('[data-home="shortcuts"] [data-sc]').evaluateAll(es => es.map(e => e.getAttribute('data-sc')));
  assert.deepEqual(await keys(), ['search', 'paste', 'cards', 'planner', 'playbook', 'salary', 'g_money', 'g_debt', 'g_save', 'g_spend', 'edit']);
  assert.equal(await p.locator('[data-sub="g_spend"]').innerText(), '7 tools');
  assert.match(await p.locator('[data-sub="g_debt"]').innerText(), /tools|needs? you/);
  // Debt: five tools, all on the arc, none needing a drag.
  await p.locator('[data-sc="g_debt"]').click(); await p.waitForTimeout(700);
  const fan = p.locator('[data-fan="g_debt"]');
  assert.equal(await fan.locator('[data-fan-it]').count(), 5);
  assert.match(await fan.innerText(), /Debt/);
  const xs = await fan.locator('[data-fan-it]').evaluateAll(es => es.map(e => e.getBoundingClientRect().left));
  assert.ok(xs.every((x, i) => i === 0 || x > xs[i - 1]), 'tools run left to right along the arc');
  await fan.locator('[data-fan-close]').click(); await p.waitForTimeout(400);
  assert.equal(await p.locator('[data-fan]').count(), 0);
  // Spending: seven tools, so the last two start hidden; a drag along the arc brings them in.
  await p.locator('[data-sc="g_spend"]').click(); await p.waitForTimeout(700);
  const sp = p.locator('[data-fan="g_spend"]');
  const op = k => sp.locator(`[data-fan-it="${k}"]`).evaluate(e => +getComputedStyle(e).opacity);
  assert.ok(await op('tips') < 0.1, 'Health tips hidden at first');
  assert.match(await sp.innerText(), /Drag along the arc for more/);
  const box = await sp.locator('[data-fan-close]').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await p.mouse.move(cx + 140, cy - 20); await p.mouse.down();
  for (let a = 0; a <= 90; a += 10) { const r = (-8 - a) * Math.PI / 180; await p.mouse.move(cx + 140 * Math.cos(r), cy + 140 * Math.sin(r)); }
  await p.mouse.up(); await p.waitForTimeout(600);
  assert.ok(await op('tips') > 0.9, 'Health tips shown after the drag');
  assert.equal(await p.locator('[data-fan]').count(), 1, 'a drag does not close the fan');
  await sp.locator('[data-fan-it="tips"]').click(); await p.waitForTimeout(500);
  assert.equal(await p.locator('[data-fan]').count(), 0);
  assert.match(await p.locator('#root').innerText(), /health|Health/);
  // Removing every category circle in Edit is remembered.
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300);
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  for (const g of ['g_money', 'g_debt', 'g_save', 'g_spend']) await p.locator(`[data-scrow="${g}"] [aria-label="Remove"]`).first().click();
  assert.deepEqual((await stored(p)).homeShortcuts, ['search', 'paste', 'cards', 'planner', 'playbook', 'salary', 'g_off']);
  await p.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  assert.deepEqual(await keys(), ['search', 'paste', 'cards', 'planner', 'playbook', 'salary', 'edit']);
  // Salary is added to rows saved before it existed, and stays away once removed.
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-scrow="salary"] [aria-label="Remove"]').click();
  await p.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  assert.deepEqual(await keys(), ['search', 'paste', 'cards', 'planner', 'playbook', 'edit']);
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-scrow="playbook"] [aria-label="Remove"]').click();
  await p.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  assert.deepEqual(await keys(), ['search', 'paste', 'cards', 'planner', 'edit'], 'Playbook stays away once removed');
  assert.deepEqual(p.errors, []);
});

test('Home categories: rename one, move a tool in from another, take one out; the fan and row follow', async () => {
  const p = await newPage({ seed: lnSeed() });
  await p.locator('[data-sc="edit"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-scrow="g_debt"] [aria-label="Edit category"]').click(); await p.waitForTimeout(300);
  const gs = p.locator('[data-home="grpsheet"]');
  await gs.locator('input').first().fill('Loans & cards');
  await gs.locator('[data-grow="cashback"] [aria-label="Add"]').click(); await p.waitForTimeout(150);
  await gs.locator('[data-grow="las"] [aria-label="Remove"]').click(); await p.waitForTimeout(150);
  const hg = (await stored(p)).homeGroups;
  assert.equal(hg.g_debt.l, 'Loans & cards');
  assert.deepEqual(hg.g_debt.fan, ['loans', 'cards', 'debtPlan', 'loanFlow', 'cashback']);
  assert.deepEqual(hg.g_money.fan, ['refunds', 'diary', 'reimb'], 'Cashback moved out of Money back');
  assert.match(await gs.locator('[data-grow="las"]').innerText(), /Not in a category/);
  await gs.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  await p.getByText('Done', { exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-sc="g_debt"]').innerText(), /Loans & cards/);
  await p.locator('[data-sc="g_debt"]').click(); await p.waitForTimeout(700);
  const fan = p.locator('[data-fan="g_debt"]');
  assert.deepEqual(await fan.locator('[data-fan-it]').evaluateAll(es => es.map(e => e.getAttribute('data-fan-it'))), ['loans', 'cards', 'debtPlan', 'loanFlow', 'cashback']);
  assert.deepEqual(p.errors, []);
});

test('Refund: pending, then received in part on the card; nets the purchase, not income; undo restores', async () => {
  const seed = lnSeed();
  seed.expenses = [{ id: 'r1', type: 'expense', amount: 2499, category: 'shopping', date: Date.now() - 36e5, merchant: 'Amazon', currency: '₹', cardId: 'cardA', cashback: 50 }];
  const p = await newPage({ seed });
  const r1 = async () => (await stored(p)).expenses.find(x => x.id === 'r1');
  await p.getByText('Amazon').first().click(); await p.waitForTimeout(400);
  await p.locator('[data-refund-act="open"]').click(); await p.waitForTimeout(300);
  const sh = p.locator('[data-refund="sheet"]');
  await sh.getByText('Refund pending', { exact: true }).click();
  assert.match(await sh.innerText(), /Nothing changes in your totals yet/);
  await sh.locator('[data-refund="save"]').click(); await p.waitForTimeout(300);
  let e = await r1();
  assert.equal(e.refundPending.amount, 2499); assert.ok(!e.reimbursedBy);
  assert.equal((await stored(p)).expenses.length, 1, 'pending adds no money entry');
  assert.match(await p.locator('[data-refund="box"]').innerText(), /Refund pending/);
  // Money back fan: the Refunds tool shows what is pending and lists it.
  await p.reload(); await mounted(p);
  await p.locator('[data-sc="g_money"]').click(); await p.waitForTimeout(700);
  assert.match(await p.locator('[data-fan-it="refunds"]').innerText(), /₹2.5k pending/);
  await p.locator('[data-fan-it="refunds"]').click(); await p.waitForTimeout(500);
  assert.match(await p.locator('body').innerText(), /Refunds[\s\S]*Amazon[\s\S]*Refund pending/);
  await p.getByText('Amazon').last().click(); await p.waitForTimeout(400);
  // Money arrives: ₹1,500 back to the card.
  await p.locator('[data-refund-act="received"]').click(); await p.waitForTimeout(300);
  await sh.locator('[data-refund="amount"]').fill('3000');
  assert.ok(await sh.locator('[data-refund="save"]').isDisabled(), 'more than the purchase is refused');
  await sh.locator('[data-refund="amount"]').fill('1500');
  assert.match(await sh.innerText(), /Shopping spend for \w{3} drops by ₹1,500[\s\S]*HDFC Regalia/);
  await sh.locator('[data-refund="save"]').click(); await p.waitForTimeout(300);
  const d = await stored(p); e = d.expenses.find(x => x.id === 'r1');
  const cr = d.expenses.find(x => x.id === e.reimbursedBy);
  assert.equal(e.refunded, true); assert.equal(e.reimbursedAmount, 1500); assert.equal(e.refundPending, null);
  assert.equal(cr.type, 'reimbursement'); assert.equal(cr.refund, true); assert.equal(cr.cardId, 'cardA'); assert.equal(cr.amount, 1500);
  assert.equal(e.cashbackOrig, 50); assert.equal(e.cashback, 19.99);
  assert.ok(!d.expenses.some(x => x.type === 'income'), 'a refund is not income');
  assert.equal(await p.evaluate(x => netAmt(x), e), 999);
  assert.match(await p.locator('[data-refund="box"]').innerText(), /Refunded ₹1,500/);
  // Undo puts everything back.
  await p.locator('[data-refund-act="undo"]').click(); await p.waitForTimeout(300);
  const d2 = await stored(p); e = d2.expenses.find(x => x.id === 'r1');
  assert.equal(d2.expenses.length, 1); assert.equal(e.refunded, false); assert.equal(e.cashback, 50); assert.ok(!e.reimbursedBy);
  assert.deepEqual(p.errors, []);
});

test('Cashback: card rules, best card, caps, learned cycle, missed, mark received, calendar filter and add-form hint', async () => {
  const seed = lnSeed(), now = new Date(), M = (m, d) => new Date(now.getFullYear(), now.getMonth() + m, d, 12).getTime();
  seed.cards = [
    { id: 'cardA', name: 'HDFC Regalia', type: 'credit', statementDay: 5, dueDay: 25, cashbackPct: 1, cbExcl: ['bills'] },
    { id: 'cardB', name: 'SBI Cashback', type: 'credit', statementDay: 10, dueDay: 28, cbOnline: 5, cbOffline: 1, cbCats: { food: 3 }, cashbackCap: 35 }];
  seed.cardStatements = [-1, -2, -3].map((m, i) => ({ id: 'st' + i, cardId: 'cardA', period: M(m, 7), amount: 1000 }));
  seed.expenses = [
    { id: 'e1', type: 'expense', amount: 2000, category: 'shopping', merchant: 'Amazon', cardId: 'cardA', cashback: 20, cashbackPct: 1, cashbackStatus: 'pending', date: Date.now() - 36e5, currency: '₹' },
    { id: 'e2', type: 'expense', amount: 1000, category: 'food', merchant: 'Swiggy', cardId: 'cardB', cashback: 30, cashbackPct: 3, cashbackStatus: 'pending', date: Date.now() - 72e5, currency: '₹' }];
  const p = await newPage({ seed });
  const r = await p.evaluate(async () => {
    const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), A = d.cards[0], B = d.cards[1];
    const best = cbBest(d, { amount: 2000, category: 'shopping', merchant: 'Amazon' });
    const n = new Date(), ms = new Date(n.getFullYear(), n.getMonth(), 1).getTime();
    return { on: cbRateFor(B, { category: 'shopping', merchant: 'Amazon' }), cat: cbRateFor(B, { category: 'food', merchant: 'Swiggy' }),
      ex: cbRateFor(A, { category: 'bills' }), best: best.map(x => [x.card.id, x.get, x.capped]), cy: cbCycleInfo(A, d),
      missed: cbMissed(d, ms, Date.now() + 1).map(x => [x.e.id, x.best.id, x.more]) };
  });
  assert.deepEqual([r.on.pct, r.on.why], [5, 'Online rate']);
  assert.deepEqual([r.cat.pct, r.cat.why], [3, 'Food rate']);
  assert.equal(r.ex.pct, 0); assert.ok(r.ex.excl);
  assert.deepEqual(r.best, [['cardA', 20, false], ['cardB', 5, true]], 'SBI pays 5% but only ₹5 of its cap is left');
  assert.equal(r.cy.stmtDay, 7); assert.equal(r.cy.learned, true);
  assert.deepEqual(r.missed, [['e1', 'cardB', 80]]);
  // Cashback screen: hero tiles readable, cycle forecast, cap warning, missed list.
  await p.evaluate(() => window.__etpGo('cashback')); await p.waitForTimeout(500);
  const tile = p.locator('[data-cbtile="⏳ Pending"]');
  assert.match(await tile.innerText(), /Pending[\s\S]*₹50/);
  assert.equal(await tile.evaluate(e => getComputedStyle(e).backgroundColor), 'rgba(255, 255, 255, 0.16)');
  assert.match(await p.locator('[data-cbnext="cardA"]').innerText(), /Statement in \d+d/);
  assert.match(await p.locator('[data-cbcap="cardB"]').innerText(), /86% of the ₹35 cap used/);
  assert.match(await p.locator('[data-cbmissed]').innerText(), /₹80[\s\S]*Amazon[\s\S]*Better on SBI Cashback/);
  await p.locator('[data-cb="which"]').click(); await p.waitForTimeout(300);
  assert.deepEqual(await p.locator('[data-cbrank]').evaluateAll(es => es.map(e => e.getAttribute('data-cbrank'))), ['cardA', 'cardB']);
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('cashback')); await p.waitForTimeout(400);
  // Rules: the statement day read from statements is remembered; a category rate is saved.
  await p.locator('[data-cbcard="cardA"] [data-cbbar="rules"]').click(); await p.waitForTimeout(300);
  const rs = p.locator('[data-cbrules="cardA"]');
  assert.match(await rs.locator('[data-cbcycle]').innerText(), /statement on the 7 \(read from your statements\)/);
  await rs.locator('[data-cbsel="cat"]').selectOption('travel_outstation');
  await rs.locator('[data-cbcat="travel_outstation"] input').fill('4');
  await rs.locator('[data-cbrules="save"]').click(); await p.waitForTimeout(300);
  let d = await stored(p);
  assert.deepEqual(d.cards[0].cbCats, { travel_outstation: 4 }); assert.equal(d.cards[0].statementDay, 7);
  // Mark SBI's pending cashback received.
  await p.locator('[data-cbcard="cardB"] [data-cbbar="recv"]').click(); await p.waitForTimeout(300);
  d = await stored(p); assert.equal(d.expenses.find(e => e.id === 'e2').cashbackStatus, 'received');
  // Calendar cashback filter with totals.
  await p.evaluate(() => window.__etpGo('calendar')); await p.waitForTimeout(400);
  await p.locator('button', { hasText: '💸 Cashback' }).first().click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-cbcal="month"]').innerText(), /₹50/);
  assert.match(await p.locator('[data-cbcal="pending"]').innerText(), /₹20/);
  assert.match(await p.locator('[data-cbcal="received"]').innerText(), /₹30/);
  // Add form: best-card hint, one tap switches card and fills the rate with its reason.
  await p.evaluate(() => window.__etpGo('add')); await p.waitForTimeout(500);
  await p.locator('[data-hero="amount"] input[aria-label="Amount"]').fill('1000'); await p.waitForTimeout(200);
  const hint = p.locator('[data-cbbest]');
  assert.equal(await hint.getAttribute('data-cbbest'), 'cardA');
  await hint.click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('input[aria-label="Cashback percent"]').inputValue(), '1');
  assert.match(await p.locator('[data-cbwhy]').innerText(), /Default rate · 1%/);
  assert.deepEqual(p.errors, []);
});

test('Wealth Tracker: Stats has Statistics, Where it went and Statement; the tab holds the full money-flow view', async () => {
  const p = await newPage({ seed: lnSeed() });
  await p.evaluate(() => window.__etpGo('wealthTracker')); await p.waitForTimeout(400);
  await p.locator('button', { hasText: /^Stats$/ }).first().click(); await p.waitForTimeout(300);
  const tabs = await p.locator('[role="tab"]').allInnerTexts();
  assert.deepEqual(tabs, ['Statistics', 'Where it went', 'Statement']);
  let txt = await p.locator('#root').innerText();
  assert.match(txt, /Debt \/ assets/); assert.doesNotMatch(txt, /DEBT \/ ASSETS|LIABILITIES/);
  assert.equal(await p.locator('[data-flow]').count(), 0, 'no money-flow view in Statistics');
  await p.getByRole('tab', { name: 'Where it went' }).click(); await p.waitForTimeout(400);
  txt = await p.locator('[data-flow="tab"]').innerText();
  assert.match(txt, /Where your loan money went/); assert.match(txt, /borrowed · \d+ loans?/); assert.match(txt, /Bajaj Finance/);
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(200); await p.evaluate(() => window.__etpGo('wealthTracker')); await p.waitForTimeout(400);
  assert.deepEqual(await p.locator('[role="tab"][aria-selected="true"]').allInnerTexts(), ['Where it went']);
  assert.deepEqual(p.errors, []);
});

// ---------- payslips ----------
// A made-up slip in the printed layout (Level 7, cell 3, D.A. 63%, H.R.A. 20%).
const PS_E = { 'PAY IN BAND': 47600, 'GRADE PAY': 0, 'BASIC PAY': 47600, 'DA %': 29988, 'T.P.A': 2934, 'H.R.A': 9520, 'C.C.A': 0, 'SPL. PAY': 0, 'PERS.PAY': 0, 'F.M.A': 1000, 'DEP ALLW.': 0,
  'TUTION FEE': 0, 'WASHING ALLW': 0, 'S.F.A': 0, OTHERS: 0, 'B ARREAR': 0, 'DA ARREAR': 0, 'HRA ARREAR': 0 };
const PS_D1 = { 'SPF CONTR.': 0, PENSION: 7759, CGHS: 650, GIS: 60, LF: 0, 'WATER CHARGES': 0, PLI: 0, RD: 0, BFUND: 0, RC: 25, 'RELIEF FUND': 0, 'COMPUTER ADV.': 0, 'FESTIVAL ADV.': 1000,
  'CONVEYANCE ADV': 0, HBA: 0, 'HBA INST': 0, 'SPF RECR': 0, 'ADVANCE PAY': 0 };
const PS_D2 = { UNION: 40, SOCIETY: 3100, COA: 0, LIC: 1210, 'I TAX': 2500, MISC: 0, 'PROF TAX': 200 };
const psHtml = () => {
  const E = Object.entries(PS_E), A = Object.entries(PS_D1), B = Object.entries(PS_D2), f = v => v.toFixed(2), sum = o => Object.values(o).reduce((a, b) => a + b, 0);
  const gross = sum(PS_E) - PS_E['PAY IN BAND'], ded = sum(PS_D1) + sum(PS_D2), num = 'text-align:right;padding-right:26px';
  return `<body style="margin:0;padding:24px;width:1150px;background:#fff;font:15px Arial"><b>SAMPLE OFFICE OF ACCOUNTS</b><br><b>Salary slip for August, 2026 ( 12 ) Bill No :4</b>
    <p>NAME : A SAMPLE &nbsp; Pay Band: 9300-34800 &nbsp; Level: 7~3</p><table style="width:100%;border-spacing:0 3px">
    ${E.map(([l, v], i) => `<tr><td>${l}</td><td style="${num}">${f(v)}</td><td>${A[i][0]}</td><td style="${num}">${f(A[i][1])}</td><td>${B[i] ? B[i][0] : ''}</td><td style="text-align:right">${B[i] ? f(B[i][1]) : i > 10 ? (A[i][0] === 'FESTIVAL ADV.' ? '3/10' : '0/0') : ''}</td></tr>`).join('')}
    <tr><td>TOTAL PAYMENT</td><td style="${num}">${f(gross)}</td><td></td><td colspan=2>TOTAL DEDUCTION</td><td style="text-align:right">${f(ded)}</td></tr><tr><td>NET SALARY</td><td style="${num}">${f(gross - ded)}</td></tr></table>`;
};
const psWant = { basic: 47600, da: 29988, tpa: 2934, hra: 9520, fma: 1000, pension: 7759, cghs: 650, gis: 60, rc: 25, festAdv: 1000, union: 40, society: 3100, lic: 1210, itax: 2500, ptax: 200 };

test('pay matrix: published last cells of every level, increments, promotion fixation and D.A. rates', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => ({
    ends: PM_LEVELS.map(l => PAY_MATRIX[l][PAY_MATRIX[l].length - 1]), six: PAY_MATRIX['6'].slice(0, 34), cell: [pmCell('6', 38700), pmCell('6', 38701)],
    next: [pmNext('6', 38700), pmNext('6', 112400)], promo: pmPromote('6', 38700, '7'), promoHigh: pmPromote('6', 50500, '7'), da: [pmDaAt('2016-03'), pmDaAt('2021-01'), pmDaAt('2026-11'), pmDaAt('2027-02', { '2027-01': 65 })],
    // Promoted in January with a July increment: A next rises in July (six months' service), B re-fixes in July and rises in January.
    opt: psPromo({ level: '6', basic: 50500, to: '7', ym: '2027-01', incMonth: 7, da: 63, hra: 30, tpaBase: 3600 }),
    inc: [psNextInc(1, null, Date.UTC(2026, 11, 27)), psNextInc(7, null, Date.UTC(2026, 11, 27))],
  }));
  assert.deepEqual(r.ends, [56900, 63200, 69100, 81100, 92300, 112400, 142400, 151100, 167800, 177500, 208700, 209200, 215900, 216600, 218200, 224100, 224400, 225000, 250000]);
  assert.deepEqual(r.six, [35400, 36500, 37600, 38700, 39900, 41100, 42300, 43600, 44900, 46200, 47600, 49000, 50500, 52000, 53600, 55200, 56900, 58600, 60400, 62200, 64100, 66000, 68000, 70000, 72100, 74300, 76500, 78800, 81200, 83600, 86100, 88700, 91400, 94100]);
  assert.deepEqual(r.cell, [4, 0]); assert.deepEqual(r.next, [39900, 112400]);
  assert.deepEqual(r.promo, { bumped: 39900, pay: 44900, cell: 1 }); assert.deepEqual(r.promoHigh, { bumped: 52000, pay: 52000, cell: 6 });
  assert.deepEqual(r.da, [0, 17, 63, 65]);
  assert.deepEqual([r.opt.A.pay, r.opt.A.next, r.opt.B.first, r.opt.B.dni, r.opt.B.pay, r.opt.B.next], [52000, '2027-07', 50500, '2027-07', 53600, '2028-01']);
  assert.deepEqual(r.inc, ['2027-01', '2027-07']);
  assert.deepEqual(p.errors, []);
});

test('payslip reader: lost decimals and an unread amount are mended from the totals; a real mismatch is shown', async () => {
  const p = await newPage();
  const r = await p.evaluate(() => {
    const L = ['Salary slip for August, 2026 ( 1 ) Bill No:4', 'x / BASIC PAY 47600.00 y / PENSION 7759.00 z / SOCIETY 3100.00', 'a / DA % 29988.00 b / RC 25.00 qaTHTPROF TAX 200.00', 'T.P.A 2934.00 UNION 40.00',
      'HRA 9520.00', 'EMA 100000', 'RD goo', 'TOTAL PAYMENT 91042.00 TOTAL DEDUCTION 11124.00', 'NET SALARY 79918.00'];
    const a = psFinish(psParseLines(L)), b = psFinish(psParseLines(L.map(x => x.replace('HRA 9520.00', 'HRA 9620.00')))), c2 = psFinish(psParseLines(L.map(x => x.replace('T.P.A 2934.00', 'T.P.A 2334.00').replace('DA % 29988.00', 'DA % 29908.00'))));
    return { a: a.f, lvl: [a.level, a.cell], rd: a.f.rd, chk: psCheck(a), b: [b.f.hra, b.flags], bad: psCheck(c2).okPay, why: ['basic', 'da', 'tpa', 'hra', 'pension', 'society'].map(k => psWhy(a, k).txt) };
  });
  assert.equal(r.a.fma, 1000); assert.equal(r.rd, 0); assert.deepEqual(r.lvl, ['', 0], 'two levels share this basic pay, so it asks');
  assert.deepEqual([r.chk.okPay, r.chk.okDed, r.chk.okNet], [true, true, true]);
  assert.deepEqual(r.b, [9520, { hra: 'fixed' }]); assert.equal(r.bad, false);
  // A row misread at the first size is caught by the totals, and the picture is read again at another size.
  const again = await p.evaluate(async () => {
    const good = ['BASIC PAY 47600.00', 'DA % 29988.00', 'H.R.A 9520.00', 'FEM.A 1000.00', 'PENSION 7759.00', 'TOTAL PAYMENT 88108.00 TOTAL DEDUCTION 7759.00', 'NET SALARY 80349.00'];
    const sizes = [], real = psOcrLines, cv = document.createElement('canvas'); cv.width = 1200; cv.height = 700;
    psOcrLines = async c => { sizes.push(c.width); return sizes.length < 2 ? good.map(x => x.replace('FEM.A', 'QQ')) : good; };
    try { const { slip } = await psReadFile(new File([await new Promise(ok => cv.toBlob(ok))], 's.png', { type: 'image/png' })); return { fma: slip.f.fma, ok: psCheck(slip).okNet, sizes }; }
    finally { psOcrLines = real; }
  });
  assert.deepEqual(again, { fma: 1000, ok: true, sizes: [2400, 1800] });
  assert.deepEqual(r.why.slice(1), ['63% of basic', '₹1,800 + 63% D.A. on it', '20% of basic', '10% of basic + D.A.', 'Fixed amount · 3.4% of gross']);
  assert.deepEqual(p.errors, []);
});

test('payslip: read a picture and a PDF on the device, check, save, log, copy to tracker, and back up the image', async () => {
  const p = await newPage({ seed: {} }), maker = await p.context().newPage(), asked = [];
  await maker.setViewportSize({ width: 1200, height: 760 }); await maker.setContent(psHtml());
  const png = await maker.screenshot(), pdf = await maker.pdf({ format: 'A4', landscape: true, scale: .8 });
  p.on('request', q => { if (/tesseract|tessdata|pdf(\.worker)?\.min/.test(q.url())) asked.push(new URL(q.url()).host); });
  await p.locator('[data-sc="salary"]').click(); await p.waitForTimeout(300);
  const input = p.locator('input[aria-label="Payslip file"]'), check = p.locator('[data-ps="check"]');
  const nonZero = f => Object.fromEntries(Object.entries(f).filter(([k, v]) => v && k !== 'payInBand'));
  await input.setInputFiles({ name: 'slip.pdf', mimeType: 'application/pdf', buffer: pdf }); await check.waitFor();
  assert.equal(await p.locator('[data-ps-check]').getAttribute('data-ps-check'), 'true,true,true', 'PDF totals match');
  await p.locator('[data-ps="check"] [aria-label="back"], [data-ps="check"] button').first().click(); await p.waitForTimeout(300);
  await input.setInputFiles({ name: 'slip.png', mimeType: 'image/png', buffer: png }); await check.waitFor();
  assert.equal(await p.locator('[data-ps-check]').getAttribute('data-ps-check'), 'true,true,true', 'picture totals match');
  assert.match(await p.locator('[data-ps-cell]').innerText(), /₹47,600 is Level 7, cell 3 of the 7th CPC matrix/);
  await p.getByText('Save payslip', { exact: true }).click(); await p.locator('[data-ps="slip"]').waitFor(); await p.waitForTimeout(400);
  let d = await stored(p); const s = d.payslips.slips[0];
  assert.deepEqual(nonZero(s.f), psWant); assert.equal(s.org, 'Sample Office Of Accounts'); assert.deepEqual([s.ym, s.level, s.cell, s.inst.festAdv, s.payBand], ['2026-08', '7', 3, '3/10', '9300-34800']);
  assert.ok(!JSON.stringify(d.payslips).includes('SAMPLE'), 'the name is not kept as text');
  assert.ok(asked.length && asked.every(h => h === new URL(base).host), 'readers come from the app itself: ' + asked);
  const txt = await p.locator('[data-ps="slip"]').innerText();
  assert.match(txt, /Level 7, cell 3 of 40 · 7th CPC matrix/); assert.match(txt, /₹1,800 \+ 63% D\.A\. on it/); assert.match(txt, /instalment 3\/10/);
  assert.doesNotMatch(await p.locator('[data-ps-box="e"]').innerText(), /of gross/, 'basic shows its cell, not a share of gross');
  await p.getByText('Copy to Salary tracker').click(); await p.waitForTimeout(300);
  d = await stored(p); const row = d.incomeTracker.cells['2026-08'];
  assert.equal(Object.values(row).reduce((a, b) => a + b, 0), 91042 - 16544, 'tracker adds up to the net'); assert.equal(row.basic, 47600);
  // An earlier month with lower pay: the increment and D.A. change are logged with a note.
  await p.evaluate(async () => {
    const k = 'etp-data-u_t', d = JSON.parse((await window.storage.get(k)).value), a = d.payslips.slips[0];
    d.payslips.slips.push({ ...a, id: 'old', ym: '2026-06', cell: 2, photo: null, tot: {}, f: { ...a.f, basic: 46200, da: 27720, hra: 9240, pension: 7392 } });
    await window.storage.set(k, JSON.stringify(d));
  });
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Pay log', exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-pslog="inc"]').innerText(), /Annual increment\s+\+₹1,400\s+Basic ₹46,200 → ₹47,600 · July 2026/);
  assert.match(await p.locator('[data-pslog="da"]').innerText(), /D\.A\. 60% → 63%[\s\S]*Counts from 1 Jul 2026[\s\S]*Announced 28 Oct 2026/);
  await p.locator('[data-pslog="inc"]').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-ps="preview"]').innerText(), /₹46,200 \(Level 7, cell 2\) to ₹47,600 \(Level 7, cell 3\): ₹1,400, or 3%/);
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Pay log', exact: true }).click(); await p.waitForTimeout(300);
  // Add a promotion by hand: pay is fixed for you, and the entry and note are saved.
  await p.getByText('＋ Add increment, promotion or revision').click(); await p.waitForTimeout(400);
  await p.locator('[data-ps="logsheet"] button', { hasText: 'Promotion' }).click();
  await p.locator('textarea[aria-label="Your note"]').fill('Order received');
  await p.locator('[data-ps="logsheet"] button', { hasText: /^Save$/ }).click(); await p.waitForTimeout(400);
  d = await stored(p); assert.deepEqual([d.payslips.log[0].type, d.payslips.log[0].level, d.payslips.log[0].basic, d.payslips.log[0].prevBasic, d.payslips.log[0].note], ['promo', '8', 49000, 47600, 'Order received']);
  await p.getByRole('button', { name: 'Matrix', exact: true }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Full matrix' }).click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('[data-pm="full"] tbody tr').count(), 40);
  await p.getByRole('button', { name: 'Future', exact: true }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: '1 January', exact: true }).click(); await p.waitForTimeout(300);
  assert.equal((await stored(p)).payslips.set.incMonth, 1); assert.match(await p.locator('[data-hero="payslips"]').innerText(), /1 January/);
  // The image travels in the backup and comes back from it.
  const bk = await p.evaluate(async () => {
    const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), j = JSON.parse(await buildBackupJSON(d)), id = d.payslips.slips.find(s => s.photo).photo.id;
    await idbDelFile(id); await restoreStmtFiles(j.payslipFiles); const b = await idbGetFile(id); return { n: j.payslips.slips.length, size: b && b.size, late: BK_LATE_KEYS.includes('payslips') };
  });
  assert.equal(bk.n, 2); assert.ok(bk.size > 5000); assert.equal(bk.late, true);
  assert.deepEqual(p.errors, []);
});

// Months repeated from another one. Fixed date: 30 Dec 2026; the made-up slip is for November 2026.
const psSeed = (more = [], set = { incMonth: 7 }) => ({ payslips: { log: [], set, slips: [
  { id: 'nov', ym: '2026-11', level: '7', cell: 3, f: { basic: 47600, da: 29988, tpa: 2934, hra: 9520, fma: 1000, pension: 7759, society: 3100 }, inst: {}, extra: [], tot: {}, photo: null }, ...more] } });
const psNow30Dec = async (p, view = 'payslips') => { await p.clock.setFixedTime(new Date(2026, 11, 30, 12)); await p.reload(); await mounted(p); await p.evaluate(v => window.__etpGo(v), view); await p.waitForTimeout(400); };

test('payslip copies: scanned and typed months are never touched; increments, arrears and instalments are handled', async () => {
  const p = await newPage();
  const r = await p.evaluate(seed => {
    const P = psOf(seed), nov = P.slips[0], net = s => psTotals(s).net, jan = { ...nov, id: 'jan', ym: '2027-01', f: { ...nov.f, society: 5000 } };
    const Q = { ...P, slips: [nov, jan] }, before = JSON.stringify(Q.slips), F = psFill(Q, nov, 3), put = psPut(Q, F.add);
    const forced = psPut(Q, [psCopy(nov, '2027-01'), psCopy(nov, '2026-11')]); // even if asked to, copies can't replace own months
    const W = psFill(P, nov, 9, { incMonth: 7 }).add, inc = W.find(s => s.ym === '2027-07');
    const arr = { ...nov, f: { ...nov.f, daArr: 3000, pension: 8059 } }, a1 = psCopy(arr, '2026-12'), a2 = psCopy(arr, '2026-12', { arrears: true });
    const ins = { ...nov, f: { ...nov.f, festAdv: 1000 }, inst: { festAdv: '9/10' } }, i1 = psCopy(ins, '2026-12'), i2 = psCopy(ins, '2027-01');
    // A newer real slip: only the copies after it are redone, up to the next month with its own entry.
    const R = { ...P, slips: put.concat() }, st = psStale(R, jan).map(s => s.ym), up = psFill(R, jan, 0, { refresh: true }).add;
    return { add: F.add.map(s => s.ym), kept: F.kept, same: JSON.stringify(put.slice(0, 2)) === before, forced: JSON.stringify(forced) === before, f: JSON.stringify(F.add[0].f) === JSON.stringify(nov.f) || F.add[0].f,
      inc: [inc.f.basic, inc.f.da, inc.f.hra, inc.f.pension, inc.f.tpa, inc.cell, inc.up], runs: psRuns(W).map(g => [g.from, g.to, g.n, g.net]),
      a: [a1.f.daArr, a1.f.pension, a2.f.daArr, a2.f.pension], i: [i1.inst.festAdv, i1.f.festAdv, i2.inst.festAdv, i2.f.festAdv], st, up: up.map(s => [s.ym, net(s) === net(jan), s.copy]) };
  }, psSeed());
  assert.deepEqual(r.add, ['2026-12', '2027-02', '2027-03']); assert.deepEqual(r.kept, ['2027-01']);
  assert.equal(r.same, true); assert.equal(r.forced, true); assert.equal(r.f, true, 'every amount is copied as it is');
  assert.deepEqual(r.inc, [49000, 30870, 9800, 7987, 2934, 4, 1]);
  assert.deepEqual(r.runs, [['2026-12', '2027-06', 7, 80183], ['2027-07', '2027-08', 2, 82517]]);
  assert.deepEqual(r.a, [0, 7759, 3000, 8059]); assert.deepEqual(r.i, ['10/10', 1000, undefined, 0]);
  assert.deepEqual(r.st, ['2027-02', '2027-03']); assert.deepEqual(r.up, [['2027-02', true, '2027-01'], ['2027-03', true, '2027-01']]);
  assert.deepEqual(p.errors, []);
});

test('payslip repeat: fill many months in one go, months to come are not counted, change one, remove all', async () => {
  const p = await newPage({ seed: psSeed() }); await psNow30Dec(p);
  const nov0 = JSON.stringify((await stored(p)).payslips.slips[0]), yms = async () => (await stored(p)).payslips.slips.map(s => s.ym + (s.copy ? '=' : '')).sort();
  await p.getByRole('button', { name: '= Repeat', exact: true }).click(); await p.waitForTimeout(400);
  await p.getByRole('button', { name: 'Till June', exact: true }).click(); await p.waitForTimeout(150);
  assert.match(await p.locator('[data-ps="runs"]').innerText(), /Dec 2026 to Jun 2027\s+7 months · same as November 2026\s+₹80,183\s+Total for 7 months\s+₹5,61,281/);
  await p.getByRole('button', { name: 'Fill 7 months' }).click(); await p.waitForTimeout(500);
  assert.deepEqual(await yms(), ['2026-11', '2026-12=', '2027-01=', '2027-02=', '2027-03=', '2027-04=', '2027-05=', '2027-06=']);
  assert.match(await p.locator('[data-hero="payslips"]').innerText(), /2026\s+2 of 12 months\s+₹1,60,366/, 'months to come are not in the total');
  assert.match(await p.locator('[data-ps-year="2027"]').innerText(), /6 months expected/);
  await p.locator('[data-ps-year="2027"]').click(); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-slip-group]').innerText(), /January to June\s+6 months · Same as Nov 2026\s+₹80,183\s+each, expected/);
  await p.getByText('Jan to Dec ⇄').click(); await p.waitForTimeout(300); await p.locator('[data-ps-year="2026-27"]').click(); await p.waitForTimeout(200);
  const fy = await p.locator('[data-ps-fy="2026-27"]').innerText(); assert.match(fy, /1 slip \+ 1 copied/); assert.match(fy, /Take-home\s+₹1,60,366/);
  await p.getByText('Apr to Mar ⇄').click(); await p.waitForTimeout(300); await p.locator('[data-ps-year="2027"]').click(); await p.waitForTimeout(200);
  // Change one amount in one month: it becomes your own entry, the others stay.
  await p.locator('[data-slip-group]').click(); await p.waitForTimeout(200); await p.locator('[data-slip="2027-02"]').click(); await p.waitForTimeout(300);
  await p.getByText('Change amounts').click(); await p.waitForTimeout(300);
  await p.locator('[data-psf="society"] input').fill('4100'); await p.locator('[data-psf="society"] input').blur(); await p.getByText('Save payslip', { exact: true }).click(); await p.waitForTimeout(500);
  assert.deepEqual(await yms(), ['2026-11', '2026-12=', '2027-01=', '2027-02', '2027-03=', '2027-04=', '2027-05=', '2027-06=']);
  // The months after it still have the old pay, so it offers to update them.
  assert.match(await p.locator('[data-ps="stale"]').innerText(), /4 later months copied from older pay/);
  await p.getByText('Update to match this slip').click(); await p.waitForTimeout(400); await p.getByRole('button', { name: 'Update 4 months' }).click(); await p.waitForTimeout(400);
  let s = (await stored(p)).payslips.slips; assert.deepEqual(s.filter(x => x.ym > '2027-02').map(x => x.f.society), [4100, 4100, 4100, 4100]); assert.equal(s.find(x => x.ym === '2027-01').f.society, 3100);
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); assert.match(await p.locator('[data-sub="salary"]').innerText(), /Dec/);
  await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(300); await p.locator('[data-slip="2026-12"]').click(); await p.waitForTimeout(300);
  await p.getByText('Remove all 6 copied months').click(); await p.waitForTimeout(300); await p.getByRole('button', { name: 'Remove', exact: true }).last().click(); await p.waitForTimeout(500);
  assert.deepEqual(await yms(), ['2026-11', '2027-02']);
  s = (await stored(p)).payslips.slips; assert.equal(JSON.stringify(s.find(x => x.id === 'nov')), nov0, 'the first slip never changed');
  assert.deepEqual(p.errors, []);
});

test('payslip each month: one tap copies last month; by itself it fills months, stops at the increment month and skips real slips', async () => {
  const p = await newPage({ seed: psSeed() }); await psNow30Dec(p);
  const ask = p.locator('[data-ps="ask"]'), yms = async () => (await stored(p)).payslips.slips.map(s => s.ym + (s.copy ? '=' : '')).sort();
  assert.match(await ask.innerText(), /December: same as November\?/);
  await p.getByRole('button', { name: 'Yes, same' }).click(); await p.waitForTimeout(400);
  assert.deepEqual(await yms(), ['2026-11', '2026-12=']); assert.equal(await ask.count(), 0, 'nothing more to ask this month');
  await p.locator('[data-slip="2026-12"]').click(); await p.waitForTimeout(300); await p.getByRole('button', { name: 'Remove', exact: true }).click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Remove', exact: true }).last().click(); await p.waitForTimeout(400);
  await ask.getByText('Do this every month by itself').click(); await p.waitForTimeout(400);
  assert.deepEqual(await yms(), ['2026-11', '2026-12=']);
  // Next visit is in August 2027: filled up to June, then July (the increment month) is asked.
  await p.clock.setFixedTime(new Date(2027, 7, 5, 12)); await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(500);
  assert.equal((await yms()).slice(-1)[0], '2027-06='); assert.match(await ask.innerText(), /July: same as June\?\s+Your yearly increment is due: basic ₹47,600 → ₹49,000, take-home about ₹82,517/);
  await p.getByRole('button', { name: 'Add my increment' }).click(); await p.waitForTimeout(400);
  const s = (await stored(p)).payslips.slips; assert.deepEqual(s.filter(x => x.ym > '2027-06').map(x => [x.ym, x.f.basic, x.up]), [['2027-07', 49000, 1], ['2027-08', 49000, 1]]);
  await p.getByRole('button', { name: 'Pay log', exact: true }).click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-pslog="inc"]').innerText(), /July 2027 · added while copying/);
  assert.deepEqual(p.errors, []);
});

test('payslip check: a real slip is compared with its copied month before saving; a scanned month is replaced only after asking', async () => {
  const p = await newPage({ seed: psSeed([{ id: 'dec', ym: '2026-12', copy: '2026-11', level: '7', cell: 3, f: { basic: 47600, da: 29988, tpa: 2934, hra: 9520, fma: 1000, pension: 7759, society: 3100 }, inst: {}, extra: [], tot: {}, photo: null }]) });
  await psNow30Dec(p);
  // The reader itself is tested above; here it returns what the slip says.
  const slip = (ym, more = {}) => p.evaluate(([ym, more]) => { psReadFile = async () => ({ slip: psFinish({ ym, level: '7', tot: {}, inst: {}, unread: [], f: { basic: 47600, da: 29988, tpa: 2934, hra: 9520, fma: 1000, pension: 7759, society: 3100, ...more } }),
    photo: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==' }); }, [ym, more]);
  const put = async () => { await p.locator('input[aria-label="Payslip file"]').setInputFiles({ name: 's.png', mimeType: 'image/png', buffer: Buffer.from('x') }); await p.locator('[data-ps="check"]').waitFor(); await p.waitForTimeout(200); };
  const cmp = p.locator('[data-ps="compare"]'), saved = async () => (await stored(p)).payslips.slips, openDec = async () => { await p.locator('[data-slip="2026-12"]').click(); await p.locator('[data-ps="slip"]').waitFor(); };
  assert.match(await p.locator('[data-slip="2026-12"]').innerText(), /Same as November · not checked/);
  const before = JSON.stringify(await saved());
  // The wrong month's slip is pointed out.
  await openDec(); await slip('2026-11'); await put();
  assert.match(await p.locator('[data-ps="badmonth"]').innerText(), /This slip says November 2026, but you are checking December 2026/); assert.equal(await cmp.count(), 0);
  // Going back changes nothing.
  await p.getByRole('button', { name: 'Go back', exact: true }).click(); await p.waitForTimeout(300); assert.equal(JSON.stringify(await saved()), before);
  // Differences are listed; keeping the copy changes nothing.
  await slip('2026-12', { society: 3600, itax: 700, fma: 1500 }); await put();
  let txt = await cmp.innerText();
  assert.match(txt, /3 differences from the copied December\s+Take-home is ₹700 less: ₹80,183 → ₹79,483\./); assert.match(txt, /Society\s+Copied ₹3,100 → slip ₹3,600\s+\+₹500/); assert.match(txt, /Income tax\s+Copied ₹0 → slip ₹700\s+\+₹700/);
  await p.getByRole('button', { name: 'Keep the copy' }).click(); await p.waitForTimeout(300); assert.equal(JSON.stringify(await saved()), before);
  // Correcting a misread amount updates the check at once; then save.
  await put(); await p.locator('[data-psf="fma"] input').fill('1000'); await p.locator('[data-psf="fma"] input').blur(); await p.waitForTimeout(200);
  assert.match(await cmp.innerText(), /2 differences from the copied December\s+Take-home is ₹1,200 less/);
  await p.getByRole('button', { name: 'Save this slip' }).click(); await p.locator('[data-ps="slip"]').waitFor(); await p.waitForTimeout(500);
  assert.match(await p.locator('[data-ps="checked"]').innerText(), /2 differences from the copied December/);
  let s = await saved(), dec = s.find(x => x.ym === '2026-12'); assert.equal(s.length, 2); assert.deepEqual([dec.copy, dec.f.society, dec.chk.f.society, dec.forYm, !!dec.photo], [undefined, 3600, 3100, undefined, true]);
  assert.equal(JSON.stringify(s.find(x => x.id === 'nov')), JSON.stringify(JSON.parse(before).find(x => x.id === 'nov')));
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-slip="2026-12"]').innerText(), /Slip checked · ₹1,200 less/);
  // A month that has its own slip is replaced only after a yes. Here the new slip is the same as the copy was.
  await slip('2026-12'); await put(); assert.equal(await cmp.count(), 0); await p.getByText('Save payslip', { exact: true }).click(); await p.waitForTimeout(400);
  assert.match(await p.locator('body').innerText(), /Replace December 2026\?/); assert.equal((await saved()).find(x => x.ym === '2026-12').f.society, 3600, 'not replaced yet');
  await p.getByRole('button', { name: 'Replace', exact: true }).click(); await p.locator('[data-ps="slip"]').waitFor(); await p.waitForTimeout(500);
  assert.match(await p.locator('[data-ps="checked"]').innerText(), /✓ Matches the copied December\s+Every amount is the same\. Net ₹80,183/);
  assert.deepEqual(p.errors, []);
});

test('payslip years: one list of years, calendar or financial, with empty months to add', async () => {
  const f = { basic: 25500, da: 4335, hra: 6120, pension: 2984 }, mk = (id, ym, o = {}) => ({ id, ym, level: '4', cell: 1, f: { ...f, ...o }, inst: {}, extra: [], tot: {}, photo: null });
  const p = await newPage({ seed: { payslips: { log: [], set: {}, slips: [mk('a', '2025-02'), mk('b', '2025-03'), mk('c', '2025-04', { basic: 26300 }), mk('d', '2026-11', { basic: 27900 }), mk('e', '2026-12', { basic: 27900 })] } } });
  await psNow30Dec(p); const yrs = () => p.locator('[data-ps-year]').evaluateAll(L => L.map(x => x.dataset.psYear + (x.getAttribute('aria-expanded') === 'true' ? '*' : '')));
  assert.deepEqual(await yrs(), ['2026*', '2025']); assert.equal(await p.locator('[data-ps-empty]').count(), 10);
  assert.match(await p.locator('[data-ps-year="2026"]').innerText(), /2 of 12 months\s+₹70,742\s+▲ 6\.4%/);
  await p.locator('[data-ps-year="2025"]').click(); await p.waitForTimeout(200); assert.deepEqual(await yrs(), ['2026', '2025*']);
  assert.match(await p.locator('[data-ps-fy="2025"]').innerText(), /Totals for 2025[\s\S]*Take-home\s+₹99,713/);
  // The financial year moves February and March 2025 into 2024-25. The choice is kept.
  await p.getByText('Jan to Dec ⇄').click(); await p.waitForTimeout(300); assert.deepEqual(await yrs(), ['2026-27', '2025-26*', '2024-25']);
  assert.match(await p.locator('[data-slip="2025-04"]').innerText(), /April 2025\s+Typed in · basic ₹26,300/);
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(400);
  assert.deepEqual(await yrs(), ['2026-27*', '2025-26', '2024-25']); assert.equal((await stored(p)).payslips.set.fy, true);
  // October 2026 is empty: copy the last month before it, without touching the others.
  const before = (await stored(p)).payslips.slips;
  await p.locator('[data-ps-empty="2026-10"]').click(); await p.waitForTimeout(400); await p.getByText(/^Same as April 2025/).click(); await p.waitForTimeout(500);
  const s = (await stored(p)).payslips.slips; assert.deepEqual(s.find(x => x.ym === '2026-10').copy, '2025-04'); assert.deepEqual(s.filter(x => !x.copy), before);
  await p.locator('[data-ps-empty="2026-09"]').click(); await p.waitForTimeout(400); await p.locator('[data-ps="addmonth"]').getByText('Type it in').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-ps="check"]').innerText(), /./); assert.equal(await p.locator('[data-ps="check"] input[type="month"]').first().inputValue(), '2026-09');
  assert.deepEqual(p.errors, []);
});

test('pay log: every D.A. rise since the first month, with its announcement date, H.R.A. and what it adds', async () => {
  const f = { basic: 25500, da: 4335, tpa: 2106, hra: 6120, pension: 2984 }, mk = (id, ym, da, hra, o = {}) => ({ id, ym, level: '4', cell: 1, f: { ...f, da: 255 * da, hra: 255 * hra, ...o }, inst: {}, extra: [], tot: {}, photo: null });
  // Slips of 2021 as printed then: 17% in April, 28% in August, 31% with three months of arrears in October.
  const p = await newPage({ seed: { payslips: { log: [], set: {}, slips: [mk('a', '2021-04', 17, 24), mk('b', '2021-08', 28, 27), mk('c', '2021-10', 31, 27, { daArr: 2295 })] } } }); await psNow30Dec(p);
  await p.getByRole('button', { name: 'Pay log', exact: true }).click(); await p.waitForTimeout(300);
  const L = await p.evaluate(async () => { const P = psOf(JSON.parse((await window.storage.get('etp-data-u_t')).value)); return { t: psTimeline(P).map(e => [e.ym, e.daFrom, e.daTo, e.ann, e.hraTo]), arr: psWhy(P.slips[2], 'daArr').txt,
    shown: [pmDaShown('2021-07'), pmDaShown('2021-09'), pmDaShown('2021-11'), pmDaShown('2026-08')] } });
  assert.deepEqual(L.t, [['2026-07', 60, 63, '2026-10-28', 30], ['2026-01', 58, 60, '2026-04-18', 30], ['2025-07', 55, 58, '2025-10-01', 30], ['2025-01', 53, 55, '2025-03-28', 30], ['2024-07', 50, 53, '2024-10-16', 30], ['2024-01', 46, 50, '2024-03-07', 30],
    ['2023-07', 42, 46, '2023-10-18', 27], ['2023-01', 38, 42, '2023-03-24', 27], ['2022-07', 34, 38, '2022-09-28', 27], ['2022-01', 31, 34, '2022-03-30', 27], ['2021-07', 28, 31, '2021-10-21', 27], ['2021-07', 17, 28, '2021-07-14', 27]]);
  assert.equal(L.arr, '3% more D.A. for 3 months'); assert.deepEqual(L.shown.map(x => x.sort()), [[17, 28, 31], [28, 31], [31], [60, 63]]);
  const y21 = p.locator('[data-ps-logyear="2021"] [data-pslog="da"]'); assert.match(await y21.nth(1).innerText(), /D\.A\. 17% → 28%\s+\+₹2,805[\s\S]*Announced 14 Jul 2021[\s\S]*H\.R\.A\. 24% → 27%/);
  assert.match(await p.locator('[data-ps-logyear="2026"] [data-pslog="da"]').first().innerText(), /60% → 63%\s+\+3%/, 'no rupees without a slip near that month');
  await y21.nth(0).click(); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-ps="dasheet"]').innerText(), /Announced\s+21 Oct 2021\s+Counts from\s+1 Jul 2021[\s\S]*\+₹765 a month[\s\S]*Due for July to September\s+3 months before the announcement\s+₹2,295/);
  // A new rate with its date, typed in when it is announced.
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); await p.clock.setFixedTime(new Date(2027, 3, 5, 12)); await p.evaluate(() => window.__etpGo('payslips')); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Pay log', exact: true }).click(); await p.waitForTimeout(300); await p.getByText('＋ Add or correct').click(); await p.waitForTimeout(400);
  await p.locator('input[aria-label="D.A. percent"]').fill('65'); await p.locator('input[aria-label="D.A. percent"]').blur(); await p.locator('input[aria-label="Announced on"]').fill('2027-03-24'); await p.getByText('Save rate').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-ps-logyear="2027"]').innerText(), /63% → 65%[\s\S]*Announced 24 Mar 2027/);
  assert.deepEqual(p.errors, []);
});

// ---------- recurring savings and salary split ----------
const savSeed = (more = {}) => { const s = moneySeed(); return { ...s, savingsPots: [{ id: 'pot_e', name: 'Emergency', opening: 0, createdAt: 1 }, { id: 'pot_l', name: 'Linked FD', accountId: 'acc_cash', opening: 0, createdAt: 1 }], ...more }; };
const dayAgo = n => { const x = new Date(); return new Date(x.getFullYear(), x.getMonth(), x.getDate() - n).getTime(); };
test('Recurring savings: due deposits post once on load, as transfers, and never come back when deleted', async () => {
  const plan = { id: 'p1', potId: 'pot_e', accountId: 'acc_bank', amount: 500, freq: 'weekly', day: 1, nextDate: dayAgo(8), createdAt: 1 };
  const p = await newPage({ seed: savSeed({ savingsAuto: { plans: [plan, { ...plan, id: 'p2', stopped: true }, { ...plan, id: 'p3', potId: 'gone' }, { ...plan, id: 'p4', potId: 'pot_l', nextDate: dayAgo(0) }] } }) });
  const b = await balances(p); assert.equal(b['pot:Emergency'], 1000, 'two weekly deposits'); assert.equal(b['pot:Linked FD'], 500);
  let st = await stored(p);
  assert.equal(st.expenses.filter(e => e.savPlanId === 'p1').every(e => e.type === 'transfer-out'), true);
  assert.equal(st.expenses.filter(e => e.type === 'expense').length, 2, 'no deposit is an expense');
  assert.ok(st.savingsAuto.plans[0].nextDate > Date.now()); assert.equal(st.savingsAuto.plans[2].nextDate, plan.nextDate, 'a plan without a pot waits');
  await p.reload(); await mounted(p); assert.equal((await balances(p))['pot:Emergency'], 1000, 'no duplicates');
  await p.evaluate(async () => { const s = JSON.parse((await window.storage.get('etp-data-u_t')).value); s.expenses = s.expenses.filter(e => e.savPlanId !== 'p1'); await window.storage.set('etp-data-u_t', JSON.stringify(s)); });
  await p.reload(); await mounted(p); assert.equal((await balances(p))['pot:Emergency'], 0, 'deleted deposits stay deleted');
  const r = await p.evaluate(() => {
    const D = (y, m, d) => new Date(y, m, d).getTime(), a = savNext(D(2027, 0, 31), 'monthly', 31);
    const d = { accounts: [{ id: 'a', type: 'checking' }, { id: 'b', type: 'savings' }], expenses: [], savingsPots: [{ id: 'x', name: 'X' }, { id: 'y', name: 'Y', accountId: 'b' }], savingsAuto: { plans: ['x', 'y'].map(k => ({ id: k, potId: k, accountId: 'a', amount: 100, freq: 'monthly', day: 1, nextDate: ds() + 2 * 864e5 })) } };
    const fc = buildForecast(d, 10);
    return { feb: a === D(2027, 1, 28), mar: savNext(a, 'monthly', 31) === D(2027, 2, 31), up: sumUpcoming(d, 10).length, out: fc.startBal - fc.endBal, keep: buildBackupObj(d).savingsAuto.plans.length, drop: savAutoDropPot(d, 'x').savingsAuto.plans.length };
  });
  assert.deepEqual(r, { feb: true, mar: true, up: 2, out: 100, keep: 2, drop: 1 });
  assert.deepEqual(p.errors, []);
});
test('Recurring savings: add, edit, stop, resume and delete on the Recurring screen', async () => {
  const p = await newPage({ seed: savSeed() }); const b0 = await balances(p);
  await p.evaluate(() => window.__etpGo('recurring')); await p.waitForTimeout(300);
  await p.locator('button[aria-pressed]:text-is("Savings")').click(); await p.locator('button:has-text("＋ Add savings")').click();
  await p.locator('input[aria-label="Amount"]').fill('750'); await p.locator('select[aria-label="Repeats"]').selectOption('monthly');
  await p.getByText('One deposit of ₹750 is due already').waitFor();
  await p.getByRole('button', { name: 'Add savings', exact: true }).click(); await p.waitForTimeout(400);
  let b = await balances(p); assert.equal(b['pot:Emergency'], 750); assert.equal(b['HDFC Savings'], b0['HDFC Savings'] - 750);
  const row = p.locator('[data-savplan]'); assert.match(await row.innerText(), /₹750 saved/);
  await row.getByText('Edit').click(); await p.locator('input[aria-label="Amount"]').fill('900'); await p.locator('button:has-text("Save changes")').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-hero="recurring"]').innerText(), /₹900/); assert.equal((await balances(p))['pot:Emergency'], 750, 'an edit changes only future deposits');
  await row.getByText('Edit').click(); await p.getByLabel('Note', { exact: true }).fill('For Eid'); await p.locator('button:has-text("Save changes")').click(); await p.waitForTimeout(300);
  assert.match(await row.innerText(), /For Eid/); assert.equal((await stored(p)).savingsAuto.plans[0].note, 'For Eid');
  const run = await p.evaluate(async () => { const s = JSON.parse((await window.storage.get('etp-data-u_t')).value), x = savAutoRun(s, s.savingsAuto.plans[0].nextDate + 1); return x.expenses[0].note; }); assert.equal(run, 'For Eid', 'each deposit carries the note');
  await row.getByText('Stop').click(); await p.waitForTimeout(300); assert.equal((await stored(p)).savingsAuto.plans[0].stopped, true); assert.equal(await row.count(), 0);
  assert.deepEqual(p.errors, []);
});
test('Recurring savings: delete from the row or the edit sheet; edit or delete the pot from the form', async () => {
  const mk = id => ({ id, potId: 'pot_e', accountId: 'acc_bank', amount: 500, freq: 'monthly', day: 1, nextDate: Date.now() + 9 * 864e5, createdAt: 1 }), p = await newPage({ seed: savSeed({ savingsAuto: { plans: ['p1', 'p2', 'p3'].map(mk) } }) });
  await p.evaluate(() => window.__etpGo('recurring')); await p.waitForTimeout(300); const ids = async () => (await stored(p)).savingsAuto.plans.map(x => x.id).join();
  const yes = async () => { await p.getByRole('button', { name: 'Delete', exact: true }).last().click(); await p.waitForTimeout(500); };
  await p.locator('[data-savplan="p1"]').getByText('Delete').click(); await p.waitForTimeout(300); assert.equal(await ids(), 'p1,p2,p3', 'asks first'); await yes(); assert.equal(await ids(), 'p2,p3');
  await p.locator('[data-savplan="p2"]').getByText('Edit').click(); await p.getByText('Delete recurring savings').click(); await p.waitForTimeout(300); await yes(); assert.equal(await ids(), 'p3');
  await p.locator('[data-savplan="p3"]').getByText('Edit').click(); await p.getByRole('button', { name: 'Edit Emergency' }).click(); await p.waitForTimeout(300);
  await p.locator('input').filter({ visible: true }).evaluateAll(L => L.find(i => i.value === 'Emergency').setAttribute('data-t', '1')); await p.locator('[data-t]').fill('Rainy day'); await p.getByRole('button', { name: /^Save/ }).last().click(); await p.waitForTimeout(400);
  assert.equal((await stored(p)).savingsPots.find(x => x.id === 'pot_e').name, 'Rainy day'); await p.getByRole('button', { name: 'Delete Rainy day' }).click(); await p.waitForTimeout(300); await yes();
  assert.ok(!(await stored(p)).savingsPots.some(x => x.id === 'pot_e')); assert.equal(await ids(), ''); assert.deepEqual(p.errors, []);
});
test('Salary split: logging a salary asks, saves shares once, and skips the pot that is the salary account', async () => {
  const p = await newPage({ seed: savSeed({ savingsAuto: { split: { on: true, rows: [{ id: 'r1', potId: 'pot_e', mode: 'pct', value: 10 }, { id: 'r2', potId: 'pot_l', mode: 'fixed', value: 2000 }] } } }) });
  const inc0 = (await balances(p)).income;
  await p.evaluate(() => { window.__pt = 'income'; window.__etpGo('add'); }); await p.waitForTimeout(400);
  await p.locator('input[aria-label="Amount"]').first().fill('60000');
  await p.locator('button:has-text("HDFC Savings")').first().click(); await p.locator('button[data-savebtn]').click();
  await p.getByText('Salary received').waitFor();
  const b0 = await balances(p); assert.equal(b0.income, inc0 + 60000, 'the salary is saved before the question');
  assert.equal(await p.locator('input[aria-label="Amount for Emergency"]').inputValue(), '6000');
  const asked = await p.locator('input[aria-label^="Amount for"]').count();
  await p.locator('input[aria-label="Amount for Emergency"]').fill('70000'); await p.getByText('more than the salary').waitFor();
  await p.locator('input[aria-label="Amount for Emergency"]').fill('5000');
  await p.locator('button:has-text("Save ₹")').last().click(); await p.waitForTimeout(400);
  const st = await stored(p), b = await balances(p), pay = st.expenses.find(e => e.amount === 60000);
  assert.equal(b['pot:Emergency'], 5000); assert.equal(b.income, b0.income, 'saving changes no income');
  assert.equal(asked, 2);
  assert.deepEqual(await p.evaluate(d => savSplitRows(d, 60000, 'acc_cash').map(x => x.amt), st), [6000, 0], 'a pot that is the salary account gets nothing');
  assert.equal(st.expenses.filter(e => e.type === 'expense').length, 2, 'and is no expense');
  assert.ok(st.expenses.filter(e => e.savSalaryId).every(e => e.savSalaryId === pay.id && e.accountId));
  const r = await p.evaluate(async id => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), s = d.expenses.find(e => e.id === id); return { again: savSplitPatch(d, s, [{ rowId: 'r1', potId: 'pot_e', amount: 1 }]), old: savNewPay({ expenses: [] }, { ...d, expenses: [{ ...s, date: Date.now() - 60 * 864e5 }] }), off: savNewPay({ expenses: [] }, { ...d, savingsAuto: { split: { ...d.savingsAuto.split, on: false } } }) }; }, pay.id);
  assert.deepEqual(r, { again: null, old: null, off: null });
  await p.evaluate(() => window.__etpGo('salarySplit')); await p.waitForTimeout(300);
  assert.equal(await p.getByText('Last salary not split yet').count(), 0);
  await p.locator('button[aria-label="Add to the split"]').click(); await p.locator('input[aria-label="New pot name"]').fill('Gold'); await p.locator('button:has-text("Fixed amount")').last().click();
  await p.locator('input[aria-label="Amount"]').fill('1500'); await p.getByRole('button', { name: 'Save', exact: true }).click(); await p.waitForTimeout(300);
  const s2 = await stored(p); assert.equal(s2.savingsPots.length, 3); assert.equal(s2.savingsAuto.split.rows.length, 3);
  assert.deepEqual(p.errors, []);
});

// ---------- planner ----------
// The clock is set to 14 January 2027, 10 am, so "this month" always has past and coming entries.
async function plnPage() {
  const p = await newPage(), T = (m, d, h = 12) => new Date(2027, m, d, h).getTime();
  const E = (id, amount, category, m, d, merchant, x = {}) => ({ id, type: 'expense', amount, category, date: T(m, d), merchant, currency: '₹', accountId: 'a1', ...x });
  const seed = {
    accounts: [{ id: 'a1', name: 'HDFC', type: 'savings', emoji: '🏦', currency: '₹', opening: 40000 }, { id: 'a2', name: 'Cash', type: 'cash', emoji: '💵', currency: '₹', opening: 3000 }],
    cards: [{ id: 'c1', name: 'Regalia', type: 'credit', last4: '1234', limit: 200000, statementDay: 4, dueDay: 24 }],
    expenses: [{ ...E('inc', 85000, 'salary', 0, 1, 'Salary'), type: 'income' }, E('g1', 860, 'groceries', 0, 13, 'BigBasket'), E('f1', 450, 'food', 0, 12, 'Swiggy'), E('p1', 6400, 'shopping', -1, 18, 'Croma', { accountId: null, cardId: 'c1' }), E('p2', 5200, 'groceries', -1, 6, 'DMart')],
    recurring: [{ id: 'r5', merchant: 'Gym', amount: 1500, category: 'health', frequency: 'monthly', accountId: 'a1', currency: '₹', nextDate: T(0, 21, 0) }],
    bills: [{ id: 'b1', name: 'Electricity', amount: 1500, emoji: '⚡', category: 'bills', dueDay: 15, accountId: 'a1', reminderDays: 3, history: [] }],
    loanTracker: [{ id: 'L1', kind: 'personal', lender: 'Bajaj', principal: 300000, rate: 14, tenure: 36, sanction: T(-1, 1), emiStart: T(0, 5), emi: 0, payments: [], prepayments: [] }],
    savingsPots: [{ id: 's1', name: 'Emergency', emoji: '🛟', opening: 5000 }], savingsAuto: { plans: [{ id: 'sp1', potId: 's1', accountId: 'a1', amount: 5000, freq: 'monthly', day: 18, nextDate: T(0, 18, 0), createdAt: 1 }] },
    goals: [{ id: 'go1', kind: 'save', name: 'Laptop', emoji: '💻', target: 80000, currentBalance: 24000 }],
    investments: [{ id: 'i1', name: 'Index fund', type: 'mf', invested: 60000, current: 72000, sip: { enabled: true, amount: 3000, day: 25, lastPosted: T(-1, 25) } }],
    ledger: [{ id: 'ld_1', name: 'Ravi', note: '', entries: [{ id: 'le_1', kind: 'gave', amount: 4000, date: T(-1, 20), note: '', photos: [] }] }],
    upcomingExpenses: [{ id: 'ue_1', title: 'Bike insurance', amount: 3200, date: T(0, 27), category: 'other', accountId: 'a1' }],
  };
  await p.evaluate(seedData, seed); await p.clock.setSystemTime(new Date(2027, 0, 14, 10)); await p.reload(); await mounted(p);
  p.tab = async k => { await p.locator(`[data-seg="${k}"]`).click(); await p.waitForTimeout(150); };
  return p;
}

test('Planner Live: Home icon opens it, tiles read every section, Done logs a bill, Changes undoes it', async () => {
  const p = await plnPage();
  assert.equal(await p.locator('[data-sub="planner"]').innerText(), '1 overdue');
  await p.locator('[data-sc="planner"]').click(); await p.waitForTimeout(500);
  const live = p.locator('[data-pln="live"]');
  for (const [k, re] of [['recurring', /₹1,500/], ['loans', /₹10,253.*0 of 1 EMI/s], ['savings', /₹5,000/], ['cards', /₹6,400/], ['bills', /₹1,500.*0 of 1 paid/s], ['expenses', /₹1,310/]]) assert.match(await live.locator(`[data-box="${k}"]`).innerText(), re, k);
  // The month end is money now, less everything still to be paid.
  const m = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), r = plnRange(d), F = plnFlow(d, r.from, r.to); return { ...F, rows: 0, due: 0, days: 0, n: F.due.map(x => x.kind).sort() }; });
  assert.deepEqual(m.n, ['bill', 'card', 'emi', 'rec', 'sav', 'sip', 'ue']);
  assert.ok(Math.abs(m.nowBal + m.inLeft - m.outLeft - m.flexCash - m.end) < 1);
  await live.locator('[data-due="bill"]').getByText('Done').click(); await p.waitForTimeout(500);
  let d = await stored(p); const e = d.expenses.find(x => x.source === 'bill');
  assert.equal(e.amount, 1500); assert.equal(e.billId, 'b1');
  assert.match(await live.locator('[data-box="bills"]').innerText(), /1 of 1 paid/);
  assert.ok(await p.locator('[data-pln="moved"]').count(), 'What moved is shown');
  await p.locator('[aria-label="Changes"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-chg="Bills"]').getByText('Undo').click(); await p.waitForTimeout(300);
  d = await stored(p); assert.ok(!d.expenses.some(x => x.source === 'bill')); assert.ok(!d.bills[0].lastPaidDate);
  assert.equal(await p.locator('[data-chg]').count(), 0, 'an undone change leaves the list');
  assert.deepEqual(p.errors, []);
});

test('Planner Control: add, edit and delete work for every kind of item, without touching the rest', async () => {
  const p = await plnPage();
  const out = await p.evaluate(async () => {
    const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), r = plnRange(d), S = plnSum(d, r.from, r.to), res = [];
    const F = { tx: 'expenses', inc: 'expenses', acc: 'accounts', rec: 'recurring', bill: 'bills', card: 'cards', pot: 'savingsPots', goal: 'goals', inv: 'investments', person: 'ledger', lent: 'ledger', cat: 'customExpenseCategories' };
    const V = { name: 'New thing', amount: '1,234'.replace(',', ''), target: '9000', category: 'food', personId: 'ld_1', invested: '500' };
    for (const k in F) {
      const a = PLN_KIND[k](d, null, { S }), n0 = (d[F[k]] || []).length, d1 = { ...d, ...a.save({ ...a.init, ...V }) }, L = d1[F[k]];
      const added = k === 'lent' ? L[0].entries.length === 2 : L.length === n0 + 1;
      const it = k === 'lent' ? { ...L[0].entries[0], personId: 'ld_1' } : L.find(x => !(d[F[k]] || []).some(y => y.id === x.id));
      const b = PLN_KIND[k](d1, k === 'cat' ? it : it, { S }), same = { ...d1, ...b.save(b.init) };
      const d2 = { ...d1, ...b.save({ ...b.init, name: 'Renamed', note: 'x' }) }, ed = JSON.stringify(d2[F[k]]) !== JSON.stringify(L);
      const x = PLN_KIND[k](d2, it, { S }).dels[0], d3 = { ...d2, ...x.patch() };
      res.push([k, added, ed, JSON.stringify((d3[F[k]] || []).map(y => y.id).sort()) === JSON.stringify((d[F[k]] || []).map(y => y.id).sort()), k === 'lent' ? d3.ledger[0].entries.length === 1 : true, JSON.stringify(same[F[k]].length) === JSON.stringify(L.length)]);
    }
    const plan = PLN_KIND.plan(d, null, { S }), p1 = plan.save({ ...plan.init, amount: '700' });
    res.push(['plan', p1.savingsAuto.plans.length === 2, true, true, true, true]);
    return res;
  });
  for (const [k, ...ok] of out) assert.deepEqual(ok, [true, true, true, true, true], k);
  // Through the screen: every section opens, and deleting shows what it does to the month.
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300); await p.tab('control');
  assert.equal(await p.locator('[data-sec]').count(), 16);
  await p.locator('[data-sec="recurring"]').click(); await p.locator('[aria-label="Delete Gym"]').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-pln="effect"]').innerText(), /January ends with ₹[\d,]+ → ₹[\d,]+/);
  await p.getByRole('button', { name: 'Delete', exact: true }).click(); await p.waitForTimeout(300);
  assert.equal((await stored(p)).recurring.length, 0);
  assert.deepEqual(p.errors, []);
});

test('Planner recurring: an amount for one date only, then the usual amount again', async () => {
  const p = await plnPage();
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300); await p.tab('control');
  await p.locator('[data-sec="recurring"]').click(); await p.locator('[aria-label="Edit Gym"]').click();
  await p.locator('input[aria-label="Amount"]').fill('2000'); await p.locator('[aria-label="Change the amount for"]').selectOption('one');
  await p.getByText('Save change').click(); await p.waitForTimeout(300);
  const d = await stored(p); assert.equal(d.recurring[0].amount, 1500);
  const r = await p.evaluate(d => { const run = ts => { const L = []; let nx = d.recurring[0].nextDate; for (let i = 0; i < 2; i++) { L.push(recMkExpense(d.recurring[0], nx).amount); nx = nrd(nx, 'monthly'); } return L; }; return run(); }, d);
  assert.deepEqual(r, [2000, 1500]);
  assert.deepEqual(p.errors, []);
});

test('Planner links: deleting a loan EMI or a paid bill makes it unpaid again; other screens return to the Planner', async () => {
  const p = await plnPage();
  const r = await p.evaluate(async () => {
    let d = JSON.parse((await window.storage.get('etp-data-u_t')).value); const R = plnRange(d), sum = () => plnSum(d, R.from, R.to), L = d.loanTracker[0], st = loanState(L);
    d = { ...d, ...lnPayPatch(d, L, { n: 1, date: Date.now(), amount: st.next.emi }, 'acc:a1', null) };
    const e = d.expenses.find(x => x.id === d.loanTracker[0].payments[0].expenseId), paid = sum().G.emi.nDone;
    d = { ...d, ...PLN_KIND.tx(d, e, { S: sum() }).dels[0].patch() };
    const a = [paid, sum().G.emi.nDone, d.loanTracker[0].payments.length, d.expenses.some(x => x.id === e.id)];
    d = { ...d, ...billPayPatch(d, d.bills[0]) }; const b = d.expenses.find(x => x.billId === 'b1');
    d = { ...d, ...PLN_KIND.tx(d, b, { S: sum() }).dels[0].patch() };
    return [...a, sum().G.bill.nDone, d.expenses.some(x => x.billId === 'b1')];
  });
  assert.deepEqual(r, [1, 0, 0, false, 0, false]);
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300); await p.tab('control');
  await p.locator('[data-sec="cards"]').click(); await p.getByText('Open the full Cards screen').click(); await p.waitForTimeout(400);
  await p.locator('button[aria-label="back"]').first().click(); await p.waitForTimeout(400);
  assert.equal(await p.locator('[data-pln="sec-cards"]').count(), 1, 'back in the same place');
  assert.deepEqual(p.errors, []);
});

test('Planner Dashboard: boxes show the month, open their entries, delete from the board, turn sideways', async () => {
  const p = await plnPage();
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300);
  await p.locator('button[aria-label="Dashboard"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('[data-bbox]').count(), 8);
  assert.match(await p.locator('[data-bbox="expenses"]').innerText(), /Daily\s*₹1,310/);
  await p.locator('[data-bbox="expenses"]').click(); await p.locator('[aria-label="Delete Swiggy"]').click(); await p.waitForTimeout(300);
  await p.getByRole('button', { name: 'Delete', exact: true }).click(); await p.waitForTimeout(300);
  assert.ok(!(await stored(p)).expenses.some(e => e.id === 'f1'));
  await p.locator('[aria-label="Back to the board"]').click();
  assert.match(await p.locator('[data-bbox="expenses"]').innerText(), /₹860/);
  await p.locator('[aria-label="Turn sideways"]').click(); await p.waitForTimeout(200);
  assert.equal(await p.locator('[aria-label="Turn upright"]').count(), 1);
  await p.locator('[aria-label="Turn upright"]').click(); await p.locator('[aria-label="Arrange boxes"]').click(); await p.waitForTimeout(300);
  await p.locator('[data-arr="lending"]').getByText('Hide').click(); await p.getByText('Done', { exact: true }).last().click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('[data-bbox]').count(), 7);
  assert.ok((await stored(p)).calculators.planner.board.off.includes('lending'));
  assert.deepEqual(p.errors, []);
});

test('Planner Auto: each of the 32 finds what it is for, saves once, and can be taken back', async () => {
  const p = await plnPage();
  const r = await p.evaluate(async () => {
    const T = (m, d, h = 12) => new Date(2027, m, d, h).getTime(), d0 = JSON.parse((await window.storage.get('etp-data-u_t')).value), out = {};
    const E = (id, amount, category, m, d, merchant, x = {}) => ({ id, type: 'expense', amount, category, date: T(m, d), merchant, currency: '₹', accountId: 'a1', ...x });
    const pay = (id, m, amount) => ({ ...E(id, amount, 'salary', m, 1, 'Salary'), type: 'income' });
    const add = (...L) => d => ({ ...d, expenses: [...L, ...d.expenses] }), plan = cats => d => ({ ...d, calculators: { ...d.calculators, planner: { start: T(-3, 1), months: { '2027-01': { lines: undefined, cats } } } } });
    const loan = x => d => ({ ...d, loanTracker: d.loanTracker.map(l => ({ ...l, ...x })) }), noPay = d => ({ ...d, expenses: d.expenses.filter(e => e.id !== 'inc') });
    // What each one needs in the data, and its settings where the usual ones would not fire on 14 January.
    const M = {
      split: d => ({ ...d, savingsAuto: { ...d.savingsAuto, split: { on: true, rows: [{ id: 'q', potId: 's1', mode: 'pct', value: 20 }] } } }),
      late: d => add(pay('i1', -2, 85000), pay('i2', -1, 85000))(noPay(d)), raise: d => add(pay('i2', -1, 78000))(d), more: d => add(pay('i2', -1, 78000))(d),
      bonus: add({ ...E('bo', 40000, 'salary', 0, 10, 'Bonus'), type: 'income', subcategory: 'Bonus' }), round: add(E('o1', 143, 'food', 0, 6, 'Cafe')),
      sweep: add(pay('i2', -1, 85000)), goals: d => ({ ...d, goals: d.goals.map(g => ({ ...g, monthlyContribution: 3000 })) }), unspent: plan({ food: 9000, groceries: 12000 }),
      extra: [d => d, { day: 10 }], short: [d => ({ ...loan({ emiStart: T(0, 16) })(d), accounts: d.accounts.map(a => ({ ...a, opening: -90000 })) })], rate: loan({ sanction: T(-8, 1), emiStart: T(-7, 5), rateChanges: [{ id: 'x', date: T(-7, 1), rate: 13, mode: 'tenure' }] }),
      close: loan({ tenure: 2 }), cbill: [d => d, { days: 12 }], limit: d => ({ ...d, cards: d.cards.map(x => ({ ...x, limit: 10000 })) }),
      best: d => ({ ...d, cards: [...d.cards, { id: 'c2', name: 'SBI Card', type: 'credit', limit: 50000, statementDay: 12, dueDay: 2 }] }), cback: add(E('cb', 5000, 'shopping', -3, 2, 'Amazon', { cardId: 'c1', accountId: null, cashback: 250 })),
      rise: add(E('gy', 1700, 'health', 0, 13, 'Gym')), unused: d => ({ ...d, recurring: d.recurring.map(x => ({ ...x, createdAt: T(-7, 2) })) }), dup: add(E('g1x', 860, 'groceries', 0, 13, 'BigBasket')),
      p80: plan({ food: 500, groceries: 12000 }), fast: plan({ food: 600, groceries: 12000 }), move: plan({ food: 300, groceries: 12000 }),
      odd: add(E('big', 9000, 'food', 0, 13, 'Taj'), ...[1, 2, 3, 4, 5, 6].map(i => E('fz' + i, 300, 'food', -1, i, 'Cafe'))), low: d => ({ ...d, accounts: d.accounts.map(a => ({ ...a, opening: -60000 })) }),
    };
    for (const k of PLA_KEYS) {
      const m = Array.isArray(M[k]) ? M[k] : [M[k] || (x => x)], b = m[0]({ ...d0, calculators: d0.calculators || {} });
      const rule = { ...plaNew(b, k), since: T(-2, 1, 0), ask: false }; rule.p = { ...rule.p, keep: 0, ...m[1] };
      const need = plaNeed(b, k), d = { ...b, ...plaSet(b, { rules: [rule] }) }, x = plaRun(d); if (!x) { out[k] = { n: 0, need }; continue; }
      const n = { ...d, ...x.patch }, u = PLA[k].does ? plaUndo(n, x.log[0]) : null;
      const asks = { ...d, ...plaSet(d, { rules: [{ ...rule, ask: true }] }) }, W = PLA[k].does ? plaWaiting(asks) : [], ok = W.length ? plaApprove(asks, W) : null;
      out[k] = { n: x.log.length, does: !!PLA[k].does, saved: x.log.filter(y => y.did).length, again: !!plaRun(n), undo: !!u, back: u ? !!plaRun({ ...n, ...u }) : false, t: x.log[0].t,
        silent: PLA[k].does ? !plaRun(asks) : true, wait: W.length, left: ok ? plaWaiting({ ...asks, ...ok }).length : 0 };
    }
    return out;
  });
  assert.equal(Object.keys(r).length, 32);
  for (const [k, x] of Object.entries(r)) {
    assert.ok(x.n > 0, k + ' found nothing ' + JSON.stringify(x)); assert.equal(x.again, false, k + ' ran twice');
    if (x.does) { assert.equal(x.saved, x.n, k); assert.ok(x.undo, k + ' has no undo'); assert.equal(x.back, false, k + ' came back after undo'); assert.ok(x.silent, k + ' did not ask'); assert.ok(x.wait > 0, k); assert.equal(x.left, 0, k + ' still waiting'); }
    assert.doesNotMatch(x.t, /undefined|NaN|null/, k);
  }
});

test('Planner Auto: switch on, runs by itself, undo stays undone, pause, skip, duplicate, delete', async () => {
  const p = await plnPage(), rules = async () => { const A = (await stored(p)).calculators.planner.auto; return A.rules; };
  const emis = async () => (await stored(p)).loanTracker[0].payments.length, wait = () => p.waitForTimeout(1500);
  await p.locator('[data-sc="planner"]').click(); await p.waitForTimeout(500); await p.tab('auto');
  assert.match(await p.locator('[data-pln="running"]').innerText(), /Nothing yet/);
  await p.getByText('Start with a good set').click(); await p.waitForTimeout(300);
  await p.locator('[data-pick="week"]').getByRole('switch').click();
  await p.getByRole('button', { name: /^Switch on \d+$/ }).click(); await wait();
  const n = (await rules()).length; assert.ok(n >= 6); assert.ok(!(await rules()).some(r => r.k === 'week'));
  assert.match(await p.locator('[data-pln="running"]').innerText(), new RegExp('^' + n + ' automations'));
  assert.equal(await emis(), 0, 'nothing before the day it was switched on is touched');
  // The next EMI date comes while the app is open.
  await p.clock.setSystemTime(new Date(2027, 1, 5, 10)); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await wait();
  assert.equal(await p.getByText('Loading…').count(), 0, 'coming back when a recurring entry is due must not leave the app loading');
  assert.ok((await stored(p)).expenses.some(x => x.id.startsWith('rec_r5_'))); assert.equal((await stored(p)).expenses.filter(x => x.savPlanId === 'sp1').length, 1);
  assert.equal(await emis(), 1); let d = await stored(p); const e = d.expenses.find(x => x.source === 'loan_emi');
  assert.equal(new Date(e.date).toDateString(), new Date(2027, 1, 5).toDateString()); assert.equal(e.accountId, 'a1');
  await p.locator('[data-grp="loans"]').locator('button').first().click(); await p.waitForTimeout(200); await p.locator('[data-auto="emi"]').locator('button').first().click(); await p.waitForTimeout(200);
  await p.locator('[data-did="emi"]').getByText('Undo').click(); await wait();
  assert.equal(await emis(), 0); assert.ok(!(await stored(p)).expenses.some(x => x.source === 'loan_emi')); assert.match(await p.locator('[data-did="emi"]').innerText(), /taken back/);
  // Skip the March one, pause, resume.
  await p.locator('[data-next]').first().getByText('Skip').click(); await p.waitForTimeout(300); assert.equal(await p.locator('[data-next="skip"]').count(), 1);
  await p.locator('[data-man="pause"] button').click(); await p.getByText('Until I resume it').click(); await p.waitForTimeout(300);
  assert.match(await p.locator('[data-pln="state"]').innerText(), /Paused/); await p.getByText('Resume now').click(); await p.waitForTimeout(300); assert.match(await p.locator('[data-pln="state"]').innerText(), /By itself/);
  await p.clock.setSystemTime(new Date(2027, 2, 5, 10)); await p.evaluate(() => window.dispatchEvent(new Event('focus'))); await wait(); assert.equal(await emis(), 0, 'a skipped one is left out');
  await p.locator('[data-man="test"] button').click(); await p.waitForTimeout(300); assert.ok(await p.locator('[data-test="emi"]').count() >= 2); assert.equal(await emis(), 0); await p.keyboard.press('Escape'); await p.locator('.mscr,[data-sheet]').first().waitFor({ state: 'detached', timeout: 500 }).catch(() => {});
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300);
  assert.equal((await rules()).length, n);
});

test('Planner Auto: approve, change the amount, not now; settings and delete', async () => {
  const p = await plnPage();
  await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), T = (m, x) => new Date(2027, m, x, 12).getTime();
    d.expenses.push({ id: 'bo', type: 'income', amount: 40000, category: 'salary', subcategory: 'Bonus', date: T(0, 10), merchant: 'Bonus', currency: '₹', accountId: 'a1' }, { id: 'gy', type: 'expense', amount: 1700, category: 'health', date: T(0, 13), merchant: 'Gym', currency: '₹', accountId: 'a1' });
    const mk = k => ({ ...plaNew(d, k), id: 'au_' + k, since: T(0, 2) }); d.calculators = { planner: { auto: { rules: [mk('bonus'), mk('rise'), { ...mk('extra'), p: { amt: 2000, day: '10', keep: 1000, acc: 'a1' } }] } } };
    await window.storage.set('etp-data-u_t', JSON.stringify(d)); });
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(500);
  await p.locator('[data-pln="to-approve"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('[data-wait]').count(), 3);
  await p.locator('[data-wait="bonus"]').getByText('Edit').click(); await p.getByLabel('Amount').fill('12000'); await p.getByRole('button', { name: 'Approve ₹12,000' }).click(); await p.waitForTimeout(400);
  await p.locator('[data-wait="rise"]').getByText('Not now').click(); await p.waitForTimeout(300);
  await p.locator('[data-wait="extra"]').getByText('Approve').click(); await p.waitForTimeout(400);
  const d = await stored(p); assert.equal(d.expenses.find(e => e.savingsKind === 'deposit').amount, 12000); assert.equal(d.recurring[0].amount, 1500);
  assert.equal(d.loanTracker[0].prepayments[0].amount, 2000); assert.match(await p.locator('[data-pln="auto-wait"]').innerText(), /Nothing is waiting/);
  await p.getByLabel('back').first().click(); await p.waitForTimeout(200); await p.locator('[data-grp="loans"]').locator('button').first().click(); await p.locator('[data-auto="extra"]').locator('button').first().click(); await p.waitForTimeout(200);
  await p.locator('[data-man="edit"] button').click(); await p.getByLabel('Extra amount').fill('3500'); await p.getByText('By itself').last().click(); await p.getByText('Save change').click(); await p.waitForTimeout(400);
  let A = (await stored(p)).calculators.planner.auto; const r = A.rules.find(x => x.k === 'extra'); assert.equal(r.p.amt, 3500); assert.equal(r.ask, false);
  await p.locator('[data-man="copy"] button').click(); await p.waitForTimeout(400); A = (await stored(p)).calculators.planner.auto; assert.equal(A.rules.length, 4); assert.equal(A.rules[3].on, false);
  await p.locator('[data-man="del"] button').click(); await p.getByRole('button', { name: 'Delete', exact: true }).last().click(); await p.waitForTimeout(400);
  A = (await stored(p)).calculators.planner.auto; assert.equal(A.rules.length, 3); assert.equal((await stored(p)).loanTracker[0].prepayments.length, 1);
});

test('Planner Own: every start, condition and step works, runs once, and can be taken back', async () => {
  const p = await plnPage();
  const r = await p.evaluate(async () => {
    const T = (m, d, h = 12) => new Date(2027, m, d, h).getTime(), d0 = JSON.parse((await window.storage.get('etp-data-u_t')).value), out = { when: {}, ifs: {}, steps: {} };
    const E = (id, amount, category, m, d, merchant, x = {}) => ({ id, type: 'expense', amount, category, date: T(m, d), merchant, currency: '₹', accountId: 'a1', ...x });
    const d = { ...d0, expenses: [E('b1x', 2500, 'food', 0, 10, 'Taj'), E('b2x', 1800, 'food', 0, 11, 'Cafe', { accountId: null, cardId: 'c1' }), ...d0.expenses], calculators: { planner: { start: '2026-11', months: { '2027-01': { cats: { food: 5000, groceries: 9000 } } } } } };
    const mk = (when, steps, ifs = [], x = {}) => ({ id: 'au_o', k: 'own', on: true, ask: false, since: T(-2, 1, 0), until: 0, p: { when, ifs, steps, limit: 'each', keep: 0, ...x } });
    const set = (b, rule) => ({ ...b, ...plaSet(b, { rules: [rule] }) }), run = (b, rule) => { const y = set(b, rule), x = plaRun(y); return { x, n: x ? x.log.length : 0, t: x && x.log[0].t, after: x && { ...y, ...x.patch } }; };
    const W = k => ownOne(OWN_WHEN, k, d), warn = { k: 'warn', text: 'Look' }, tweak = { shop: { name: 'taj' }, bal: { min: 118000 }, card: { min: 1000 }, line: { line: plBudMap(d).lineOf.food } };
    for (const k of Object.keys(OWN_WHEN)) { const R = run(d, mk({ ...W(k), ...tweak[k] }, [warn])); out.when[k] = { n: R.n, t: R.t, again: !!(R.after && plaRun(R.after)), txt: ownTxt(OWN_WHEN, d, { ...W(k), ...tweak[k] }) }; }
    const yes = { before: 20, after: 5, week: 'work' }, inc = { ...W('income') };
    const I = { before: [{ day: '20' }, { day: '1' }], after: [{ day: '9' }, { day: '12' }], has: [{ min: 100 }, { min: 9e6 }], pot: [{ min: 9e6 }, { min: 1 }], left: [{ line: 'groceries', min: 10 }, { line: 'groceries', min: 9e6 }], week: [{ set: 'end' }, { set: 'work' }] };
    for (const k of Object.keys(OWN_IF)) out.ifs[k] = I[k].map(v => run(d, mk({ ...W('shop'), name: 'Taj' }, [warn], [{ ...ownOne(OWN_IF, k, d), ...v }])).n);
    const more = { spend: { name: 'Parking' }, budget: { from: plBudMap(d).lineOf.groceries, to: plBudMap(d).lineOf.food } };
    for (const k of Object.keys(OWN_DO)) if (k !== 'warn') { const R = run(d, mk({ ...W('shop'), name: 'Taj' }, [{ ...ownOne(OWN_DO, k, d), ...more[k] }])), u = R.x && plaUndo(R.after, R.x.log[0]);
      out.steps[k] = { n: R.n, t: R.t, keys: R.x && Object.keys(R.x.patch), again: !!(R.after && plaRun(R.after)), undo: !!u, back: u ? !!plaRun({ ...R.after, ...u }) : null }; }
    const save = x => ({ ...ownOne(OWN_DO, 'save', d), ...x }), dep = R => R.after ? R.after.expenses.filter(e => e.savingsKind === 'deposit' && e.type === 'transfer-out' || e.savingsKind === 'deposit' && !e.transferId).map(e => e.amount) : [];
    out.pct = dep(run(d, mk({ ...inc, min: 1000 }, [save({ how: 'pct', n: 10 })])));
    out.keep = run(d, mk(inc, [save({ n: 500 })], [], { keep: 9e6 })).n;
    out.each = run(d, mk({ ...W('dow'), dow: '0' }, [warn])).n; out.month = run(d, mk({ ...W('dow'), dow: '0' }, [warn], [], { limit: 'month' })).n;
    // A rule that adds an expense is not set off by its own expense.
    const loop = run(d, mk({ ...W('spend'), min: 50 }, [{ ...ownOne(OWN_DO, 'spend', d), name: 'Tip', n: 100 }])); out.loop = !!plaRun(loop.after);
    const two = run(d, mk({ ...W('shop'), name: 'Taj' }, [save({ n: 300 }), { ...ownOne(OWN_DO, 'goal', d), n: 200 }])); out.two = { t: two.t, goal: two.after.goals[0].currentBalance, dep: dep(two) };
    out.gone = ownProblem({ ...d, savingsPots: [] }, mk(inc, [save({})]).p); out.goneRun = run({ ...d, savingsPots: [] }, mk(inc, [save({})])).n; out.keys = PLA_KEYS.length;
    return out;
  });
  for (const [k, x] of Object.entries(r.when)) { assert.ok(x.n > 0, k + ' never started'); assert.equal(x.again, false, k); assert.doesNotMatch(x.t + x.txt, /undefined|NaN|null/, k); }
  for (const [k, x] of Object.entries(r.ifs)) assert.deepEqual(x, [1, 0], k);
  for (const [k, x] of Object.entries(r.steps)) { assert.equal(x.n, 1, k + JSON.stringify(x)); assert.equal(x.again, false, k); assert.ok(x.undo, k + ' has no undo'); assert.equal(x.back, false, k); assert.doesNotMatch(x.t, /undefined|NaN|null/, k); }
  assert.deepEqual(r.pct, [8500]); assert.equal(r.keep, 0, 'never takes the account below the amount to keep'); assert.ok(r.each > r.month && r.month >= 2);
  assert.equal(r.loop, false); assert.equal(r.two.goal, 24200); assert.deepEqual(r.two.dep, [300]); assert.match(r.two.t, /Save ₹300 in Emergency, then Add ₹200 to Laptop/i);
  assert.match(r.gone, /pot again/); assert.equal(r.goneRun, 0); assert.equal(r.keys, 32);
});

test('Planner Own: make one, approve it, edit, pause, delete', async () => {
  const p = await plnPage(), auto = async () => (await stored(p)).calculators.planner.auto;
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(400); await p.tab('auto');
  await p.getByText('+ Make your own').click(); await p.waitForTimeout(300);
  const f = p.locator('[data-pln="own-edit"]');
  await f.getByLabel('When').selectOption('spend'); await f.getByLabel('More than').fill('400');
  await f.getByText('+ Condition').click(); await f.getByText('Before a day of the month').click();
  await f.getByLabel('Step 1').selectOption('save'); await f.getByLabel('How much').fill('150');
  assert.match(await f.locator('[data-pln="tested"]').innerText(), /would have run \d+ times/);
  await f.getByLabel('Name', { exact: true }).fill('Spend and save'); await p.getByRole('button', { name: 'Switch it on' }).click(); await p.waitForTimeout(1200);
  let A = await auto(); assert.equal(A.rules.length, 1); assert.equal(A.rules[0].k, 'own'); assert.equal(A.rules[0].ask, true); assert.equal((A.log || []).length, 0, 'nothing from before it was switched on');
  assert.match(await p.locator('[data-auto="own"]').innerText(), /Spend and save[\s\S]*Save ₹150 in Emergency · Asks you first/);
  // Something that sets it off.
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(200);
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(300); await p.tab('control');
  await p.locator('[data-pln="cmd"]').click(); await p.getByLabel('Command').fill('spent 900 on shoes'); await p.getByText('Yes, save it').click(); await p.waitForTimeout(300); await p.mouse.click(195, 70); await p.waitForTimeout(400);
  await p.tab('live'); await p.locator('[data-pln="to-approve"]').click(); await p.waitForTimeout(300);
  assert.equal(await p.locator('[data-wait="own"]').count(), 1); await p.locator('[data-wait="own"]').getByText('Approve').click(); await p.waitForTimeout(500);
  assert.equal((await stored(p)).expenses.find(e => e.savingsKind === 'deposit').amount, 150);
  await p.getByLabel('back').first().click(); await p.waitForTimeout(200); await p.locator('[data-auto="own"] button').first().click(); await p.waitForTimeout(300);
  await p.locator('[data-did="own"]').getByText('Undo').click(); await p.waitForTimeout(500); assert.ok(!(await stored(p)).expenses.some(e => e.savingsKind === 'deposit'));
  await p.locator('[data-man="edit"] button').click(); await f.getByLabel('How much').fill('250'); await p.getByText('Save change').click(); await p.waitForTimeout(400); assert.equal(+(await auto()).rules[0].p.steps[0].n, 250);
  await p.locator('[data-man="pause"] button').click(); await p.getByRole('button', { name: 'A week', exact: true }).click(); await p.waitForTimeout(300); assert.match(await p.locator('[data-pln="state"]').innerText(), /Paused until 21 Jan/);
  await p.locator('[data-man="del"] button').click(); await p.getByRole('button', { name: 'Delete', exact: true }).last().click(); await p.waitForTimeout(400); assert.equal((await auto()).rules.length, 0);
});

test('Planner Commands: understands a sentence, shows the effect, saves only after Yes', async () => {
  const p = await plnPage();
  const r = await p.evaluate(async () => {
    const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), R = plnRange(d), S = plnSum(d, R.from, R.to), out = {};
    const q = { gym: 'gym is now 2,000 a month', gymK: 'Gym to 2.5k', once: 'gym 900 this time', bill: 'electricity is now 1,800', paid: 'paid electricity 1620', emi: 'paid bajaj', skip: 'skip gym', pause: 'pause gym', stop: 'cancel gym', ren: 'rename Gym to Cult Fit',
      food: 'food budget 6,000', save: 'save 5,000 to emergency', take: 'take 1000 from emergency', gave: 'gave Ravi 4,000', got: 'got 500 back from Ravi', nw: 'lent 700 to Sita', plan: 'car tyres 9,000 on 27th', inc: 'bonus 40000 on 28 jan', rec: 'music 119 every month on 20th', nb: 'add bill water 400 on 10th',
      spent: 'spent ₹1,250 on lunch yesterday', two: 'uber 240 and tea 30', mv: 'move 2000 from hdfc to cash', goal: 'add 1,000 to laptop', choose: 'electricity 1800', sip: 'index fund sip is now 5000', note: 'note call the bank', none: 'hello there', bad: 'move 500 from shopping to food' };
    for (const [k, s] of Object.entries(q)) out[k] = plnCmd(d, S, s).map(x => { if (x.no) return { no: x.no }; const u = x.patch(); return { t: x.t, u: u && Object.fromEntries(Object.keys(u).map(y => [y, y === 'expenses' ? u.expenses.filter(e => !d.expenses.some(o => o.id === e.id)) : u[y]])) }; });
    return out;
  });
  const u = k => { assert.equal(r[k].length, 1, k + ' ' + JSON.stringify(r[k].map(x => x.t || x.no))); assert.ok(r[k][0].u, k); return r[k][0].u; }, day = ts => new Date(ts).getDate();
  assert.equal(u('gym').recurring[0].amount, 2000); assert.equal(u('gymK').recurring[0].amount, 2500); assert.equal(u('once').recurring[0].amount, 1500); assert.deepEqual(Object.values(u('once').recurring[0].once), [900]);
  assert.equal(u('bill').bills[0].amount, 1800); assert.equal(u('paid').expenses[0].amount, 1620); assert.equal(u('emi').loanTracker[0].payments.length, 1); assert.equal(Object.keys(u('skip').calculators.planner.skipped).length, 1);
  assert.equal(u('pause').recurring[0].stopped, true); assert.equal(u('stop').recurring.length, 0); assert.equal(u('ren').recurring[0].merchant, 'Cult Fit'); assert.ok(Object.values(u('food').calculators.planner.months['2027-01'].lines).includes(6000));
  assert.ok(u('save').expenses.some(e => e.amount === 5000 && e.savingsKind === 'deposit')); assert.ok(u('take').expenses.some(e => e.amount === 1000 && e.savingsKind === 'withdraw'));
  assert.equal(u('gave').ledger[0].entries[0].kind, 'gave'); assert.equal(u('got').ledger[0].entries[0].kind, 'got'); assert.equal(u('nw').ledger[0].name, 'Sita');
  const ue = u('plan').upcomingExpenses.find(x => x.title === 'Car tyres'); assert.equal(ue.amount, 9000); assert.equal(day(ue.date), 27); assert.ok(u('inc').calculators.planner);
  const m = u('rec').recurring.find(x => x.merchant === 'Music'); assert.equal(m.amount, 119); assert.equal(day(m.nextDate), 20); assert.equal(m.frequency, 'monthly'); const b = u('nb').bills.find(x => x.name === 'Water'); assert.equal(b.dueDay, 10);
  assert.equal(u('spent').expenses[0].amount, 1250); assert.equal(day(u('spent').expenses[0].date), 13); assert.equal(u('two').expenses.length, 2); assert.deepEqual(u('mv').expenses.map(e => e.type).sort(), ['transfer-in', 'transfer-out']);
  assert.equal(u('goal').goals[0].currentBalance, 25000); assert.equal(r.choose.length, 3); assert.equal(u('sip').investments[0].sip.amount, 5000); assert.equal(u('note').calculators.planner.notes[0].text, 'Call the bank'); assert.equal(r.none.length, 0); assert.match(r.bad[0].no, /only ₹0 planned/);
  await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(400); await p.tab('control'); await p.locator('[data-pln="cmd"]').click(); await p.waitForTimeout(200);
  await p.getByLabel('Command').fill('gym is now 2,000 a month'); await p.waitForTimeout(200);
  assert.match(await p.locator('[data-cmd]').innerText(), /₹1,500 → ₹2,000[\s\S]*January ends with/); assert.equal((await stored(p)).recurring[0].amount, 1500);
  await p.getByText('Yes, save it').click(); await p.waitForTimeout(400); assert.equal((await stored(p)).recurring[0].amount, 2000);
  await p.getByLabel('Command').fill('food budget 6,000'); await p.getByText('Yes, save it').click(); await p.waitForTimeout(400); await p.mouse.click(195, 70); await p.waitForTimeout(400);
  await p.getByLabel('Changes').click(); await p.waitForTimeout(300); await p.getByRole('button', { name: /undo/i }).first().click(); await p.waitForTimeout(400);
  const M = (((await stored(p)).calculators || {}).planner || {}).months || {}; assert.ok(!Object.values((M['2027-01'] || {}).lines || {}).includes(6000), 'a command can be undone from Changes');
});

test('Planner Month, Sheet and board notes', async () => {
  const p = await plnPage(); await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(400);
  const end = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value), R = plnRange(d); return fm(Math.round(plnFlow(d, R.from, R.to).end)); });
  await p.tab('month'); assert.equal(await p.locator('[data-pln="m-end"]').innerText(), end); assert.match(await p.locator('[data-pln="m-lab"]').innerText(), /^Today ₹/);
  const box = await p.locator('[data-pln="m-graph"] [role="img"]').boundingBox(); await p.mouse.move(box.x + box.width - 1, box.y + 40); assert.match(await p.locator('[data-pln="m-lab"]').innerText(), /^31 Jan/); await p.mouse.move(5, 5);
  await p.locator('[data-due="bill"]').getByRole('button', { name: 'Done' }).click(); await p.waitForTimeout(400); assert.ok((await stored(p)).expenses.some(e => e.billId === 'b1'));
  await p.locator('[data-seg="cal"]').click(); await p.locator('[data-day="27"]').click(); await p.waitForTimeout(200); assert.match(await p.locator('[data-pln="m-cal"]').innerText(), /Wednesday,? 27 January[\s\S]*Bike insurance/);
  await p.locator('[data-day="22"]').click(); await p.getByText('+ Add on this day').click(); await p.waitForTimeout(300); await p.locator('[data-add="once:ue"]').click(); await p.waitForTimeout(200);
  await p.getByLabel('Name', { exact: true }).fill('Haircut'); await p.getByLabel('Amount', { exact: true }).fill('300'); await p.getByRole('button', { name: /^(Add|Save)/ }).last().click(); await p.waitForTimeout(400);
  const h = (await stored(p)).upcomingExpenses.find(x => x.title === 'Haircut'); assert.equal(new Date(h.date).getDate(), 22);
  await p.locator('[data-day="13"]').click(); await p.waitForTimeout(150); assert.match(await p.locator('[data-ent]').first().innerText(), /BigBasket/);
  await p.tab('sheet'); const line = await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-u_t')).value); return plBudMap(d).lineOf.groceries; });
  await p.locator(`[data-plan="${line}"]`).click(); await p.getByRole('textbox', { name: 'Plan for' }).fill('9000'); await p.keyboard.press('Enter'); await p.waitForTimeout(400);
  assert.equal((await stored(p)).calculators.planner.months['2027-01'].lines[line], 9000); assert.match(await p.locator(`[data-line="${line}"]`).innerText(), /9,000\s+860\s+8,140/); assert.match(await p.locator('[data-stat="Planned"]').innerText(), /9,000/);
  await p.locator(`[data-line="${line}"] button`).first().click(); await p.waitForTimeout(300); assert.match(await p.locator('[data-pln="line-sheet"]').innerText(), /10% used with 18 days left[\s\S]*At this speed/);
  await p.locator('[data-bar="4"]').click(); assert.match(await p.locator('[data-pln="bar-val"]').innerText(), /^Dec ₹/); await p.getByText('Add an expense').click(); await p.waitForTimeout(300); await p.mouse.click(195, 70); await p.waitForTimeout(400);
  await p.getByLabel('Next month').click(); await p.waitForTimeout(300); await p.tab('month'); await p.locator('[data-seg="graph"]').click(); await p.waitForTimeout(200); assert.match(await p.locator('[data-pln="month"]').innerText(), /You will end February with/);
  await p.getByLabel('Previous month').click(); await p.getByLabel('Previous month').click(); await p.waitForTimeout(200); assert.match(await p.locator('[data-pln="month"]').innerText(), /December ended with/);
  await p.getByLabel('Dashboard').first().click(); await p.waitForTimeout(400); const notes = async () => (await stored(p)).calculators.planner.notes;
  await p.getByText('+ Note').click(); await p.waitForTimeout(300); await p.getByLabel('Note', { exact: true }).fill('Renew passport'); await p.getByLabel('Blue').click(); await p.getByText('Save note').click(); await p.waitForTimeout(400);
  assert.equal((await notes())[0].text, 'Renew passport'); assert.equal((await notes())[0].col, 'B');
  await p.locator('[data-note]').click(); await p.waitForTimeout(300); await p.getByLabel('Note', { exact: true }).fill('Renew passport in March'); await p.getByText('Save note').click(); await p.waitForTimeout(400); assert.match(await p.locator('[data-note]').innerText(), /March/);
  await p.locator('[data-note]').click(); await p.waitForTimeout(300); await p.getByRole('button', { name: 'Delete', exact: true }).last().click(); await p.waitForTimeout(400); assert.equal((await notes()).length, 0);
});

test('Planner Dashboard: zoom in, out and fit; the board never leaves the screen', async () => {
  const p = await plnPage(); await p.evaluate(() => window.__etpGo('planner')); await p.waitForTimeout(400); await p.getByLabel('Dashboard').first().click(); await p.waitForTimeout(400); await p.setViewportSize({ width: 360, height: 520 }); await p.waitForTimeout(300);
  const m = () => p.evaluate(() => { const e = document.querySelector('[data-pln="board-in"]'), r = e.getBoundingClientRect(); return { sw: e.scrollWidth - e.clientWidth, sh: e.scrollHeight - e.clientHeight, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight, z: localStorage.getItem('etp-board-zoom') }; });
  let a = await m(); assert.ok(a.inside && a.sw <= 1, JSON.stringify(a)); assert.ok(a.sh > 50);
  await p.getByLabel('Fit the whole board').click(); await p.waitForTimeout(300); a = await m(); assert.ok(a.sh <= 1 && a.sw <= 1 && a.inside, JSON.stringify(a)); assert.ok(+a.z < 1);
  await p.getByLabel('Back to 100%').click(); for (let i = 0; i < 5; i++) await p.getByLabel('Zoom in').click(); await p.waitForTimeout(200); a = await m(); assert.equal(a.z, '1.5'); assert.ok(a.sw > 100 && a.inside, 'zoomed in, it can be dragged sideways ' + JSON.stringify(a));
  await p.getByLabel('Close the dashboard').click(); await p.waitForTimeout(300); await p.getByLabel('Dashboard').first().click(); await p.waitForTimeout(300); assert.match(await p.locator('[data-pln="board-zoom"]').innerText(), /150%/, 'remembered');
  await p.getByLabel('Back to 100%').click(); await p.getByLabel('Zoom out').click(); await p.waitForTimeout(200); assert.equal((await m()).z, '0.9'); assert.ok((await m()).sw <= 1);
  await p.locator('[data-bbox="bills"]').click(); await p.waitForTimeout(300); assert.equal(await p.locator('[data-pln="board-bills"]').count(), 1); assert.deepEqual(p.errors, []);
});

test('Playbook maths: tax, home, EMI, life cover, top-up, goals and deposits match worked examples', async () => {
  const p = await newPage(), r = await p.evaluate(() => {
    const d = { currency: '₹', expenses: [], accounts: [], calculators: {} }, run = (id, v) => mgRun(id, d, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)])));
    const tax = v => mgTax({ age: 'u', par: 'n', city: '40', basic: 0, ...v }), near = (a, b, t) => Math.abs(a - b) <= t, O = MG_TAX.old, N = MG_TAX.neu;
    return {
      // 9 lakh salary, 1 lakh HRA freed, 1.5 lakh in 80C, 25,000 health insurance: Rs 28,600 in the old regime.
      old: tax({ gross: 900000, hra: 100000, basic: 400000, rent: 11667, c80: 150000, d80: 25000 }).oldT,
      free: tax({ gross: 1275000 }).newT, edge: tax({ gross: 1300000 }).newT, high: tax({ gross: 2475000 }).newT, old5: mgTaxOn(500000, O.slabs('u'), O.reb, true),
      sur: [mgTaxOn(5000000, N.slabs, N.reb), mgTaxOn(5010000, N.slabs, N.reb), mgTaxOn(6000000, N.slabs, N.reb)], need: (() => { const t = tax({ gross: 1000000 }); return [t.best, mgTaxOn(t.incO - t.need, O.slabs('u'), O.reb, true) <= t.newT]; })(),
      age: mgTaxOn(800000, O.slabs('60'), O.reb, true), hra: [mgHra({ rent: 20000, basic: 600000, hra: 300000, city: '50' }), mgHra({ rent: 0, basic: 600000, hra: 300000, city: '50' })],
      gain: [['eq', 14], ['eq', 6], ['gold', 20], ['debt', 60], ['prop', 30]].map(([kind, months]) => { const g = mgGain({ kind, months, buy: 300000, sell: 500000, slab: 30 }); return [g.tax, g.wait]; }),
      emi: [lnEmi(2000000, 240, 7), lnEmi(2000000, 360, 8.5)], extra: (() => { const x = mgPayoff(2000000, 7, lnEmi(2000000, 240, 7), lnEmi(2000000, 240, 7)); return x.n < 220 && x.n > 190; })(),
      loan: near(mgLoanFor(lnEmi(3000000, 240, 8.5), 240, 8.5), 3000000, 50), net: run('home', { price: 3000000, inc: 100000, emis: 0, have: 900000 }).rules.map(x => x[0]),
      home: run('home', { price: 9000000, inc: 100000, emis: 0 }).rules.map(x => x[0]), car: run('car', { price: 500000, inc: 110000 }).rules.map(x => x[0]),
      life: mgLife({ exp: 100000, mult: 20, goals: 10000000, debt: 16000000, cover: 0, assets: 11500000 }).gap, claims: (({ topup, sup }) => [topup.top, topup.you, sup.top, sup.you])(mgClaims({ base: 1e6, top: 2e6, ded: 1e6, c1: 6e5, c2: 5e5, c3: 11e5 })),
      goal: (() => { const g = mgGoal({ cost: 1000000, years: 10, infl: 6, ret: 12, have: 0 }); return [Math.round(g.fv), near(mgSipFv(g.sip, 12, 120), g.fv, 1)]; })(), ret: mgGoal({ cost: 600000, years: 25, infl: 6, ret: 11, span: 25 }).fv > 5.5e7,
      ppf: Math.round(MG_T.scheme.calc({ id: 'ppf', amt: 150000, rate: 0 }, x => x, d, {}).val), card: run('card', { sp: 60000 / 12, pct: 5, cap: 2000, fee: 499 }).val, never: run('card', { sp: 1000, pct: 1, fee: 999 }).lab,
      study: (() => { const s = mgStudy({ loan: 2000000, rate: 10, course: 24, grace: 6, ten: 5, pay: 0, next: 100000, own: 0 }); return [s.course, s.grace, near(s.out, s.emi * 60, 1), s.back > 24 && s.back < 40]; })(),
      rent: (() => { const x = mgRentBuy({ price: 6e6, rent: 18000, down: 30, rate: 8.5, ten: 20, years: 15, rise: 5, grow: 6, ret: 10, up: 1, fees: 8 }), y = mgRentBuy({ price: 6e6, rent: 40000, down: 30, rate: 8.5, ten: 20, years: 15, rise: 8, grow: 9, ret: 6, up: 1, fees: 8 }); return [x.r > x.b, y.b > y.r, y.even > 0, x.buy.length]; })(),
      min: mgMinDue({ bal: 50000, rate: 3.5, min: 5 }).n > 120, keep: [run('keep', {}).val, run('keep', { beh: 3, cat: 80 }).val, run('keep', { beh: 3, cat: 40 }).val, run('keep', { left: 2 }).val],
      fund: run('fund', { kind: 'act', aumA: 31893, aumB: 1139, turnA: 42, turnB: 161, topA: 52, topB: 56 }).say, blank: Object.keys(MG_T).filter(k => { const x = mgRun(k, d); return /NaN|undefined|Infinity/.test(JSON.stringify([x.lab, x.val, x.say, x.rows, x.rules, x.table])); }),
    };
  });
  assert.equal(r.old, 28600); assert.equal(r.free, 0); assert.equal(r.edge, 26000); assert.equal(r.high, 312000); assert.equal(r.old5, 0); assert.deepEqual(r.need, ['new', true]); assert.equal(r.age, 72800);
  assert.equal(r.sur[0], 1123200); assert.equal(r.sur[1] - r.sur[0], 10400, 'no cliff just over 50 lakh'); assert.equal(r.sur[2], Math.round(1380000 * 1.1 * 1.04));
  assert.deepEqual(r.hra, [180000, 0]); assert.deepEqual(r.gain, [[9750, 0], [41600, 7], [62400, 5], [62400, 0], [26000, 0]]);
  assert.deepEqual(r.emi.map(Math.round), [15506, 15378]); assert.ok(r.extra && r.loan); assert.deepEqual(r.net, [true, true, true, true]); assert.deepEqual(r.home, [false, true, false, true]); assert.deepEqual(r.car, [true, true, true]);
  assert.equal(r.life, 38500000); assert.deepEqual(r.claims, [100000, 1100000, 1200000, 0]); assert.deepEqual(r.goal, [1790848, true]); assert.ok(r.ret); assert.ok(Math.abs(r.ppf - 4068209) < 3, r.ppf); assert.equal(r.card, '₹2,501'); assert.equal(r.never, 'You lose a year');
  assert.deepEqual(r.study, [400000, 100000, true, true]); assert.deepEqual(r.rent, [true, true, true, 16]); assert.ok(r.min); assert.deepEqual(r.keep, ['Wait and watch', 'Switch to index', 'Switch fund', 'Move to safe']);
  assert.match(r.fund, /Fund A passes more/); assert.deepEqual(r.blank, []); assert.deepEqual(p.errors, []);
});

test('Playbook: check-up from your data, a calculator that remembers, policies', async () => {
  const p = await plnPage(), go = () => p.evaluate(() => window.__etpGo('playbook')), G = async () => (await stored(p)).calculators.guide;
  await p.evaluate(() => window.__etpGo('home')); await p.waitForTimeout(300); await p.locator('[data-sc="playbook"]').click(); await p.waitForTimeout(400);
  assert.match(await p.locator('[data-mg="check"]').innerText(), /\d+ of \d+ good[\s\S]*Next:/); assert.equal(await p.locator('[data-step="now"]').count(), 1);
  await p.locator('[data-check="health"] button').first().click(); assert.match(await p.locator('[data-check="health"]').innerText(), /Rule: Your own cover/);
  // Live values fill the boxes; yours are kept, and one tap goes back.
  await p.locator('[data-tab="decide"]').click(); await p.locator('[data-tool="home"]').click(); await p.waitForTimeout(300); const inc = p.locator('[data-in="inc"]'), was = await inc.inputValue(); assert.match(was, /\d/); assert.match(await p.locator('[data-mg="page"]').innerText(), /live/);
  await p.locator('[data-in="price"]').fill('3000000'); await inc.fill('200000'); await p.locator('[data-in="emis"]').fill('0'); await p.waitForTimeout(1200); assert.equal(await p.locator('[data-rule="ok"]').count(), 4); assert.equal((await G()).v.home.inc, '200000');
  await p.getByRole('checkbox').first().click(); await p.waitForTimeout(200); assert.equal((await G()).chk.home[0], 1); await p.getByText("Use my app's numbers").click(); assert.equal(await inc.inputValue(), was);
  await p.getByText('Compare with renting').click(); await p.waitForTimeout(300); assert.equal(await p.locator('[data-mg="tool-rentbuy"]').count(), 1); await p.locator('[data-mg="line"] svg').scrollIntoViewIfNeeded(); const ln = await p.locator('[data-mg="line"] svg').boundingBox(); await p.mouse.move(ln.x + 2, ln.y + 30); assert.match(await p.locator('[data-mg="line-at"]').innerText(), /After 0 years/);
  await p.getByLabel('back').first().click(); assert.equal(await p.locator('[data-mg="tool-home"]').count(), 1); assert.equal((await G()).v.home.inc, undefined); await p.getByLabel('back').first().click();
  // A policy: add, it counts in the check-up, edit, delete.
  await p.locator('[data-tab="protect"]').click(); await p.getByText('+ Add', { exact: true }).click(); await p.waitForTimeout(300); await p.getByLabel('Name', { exact: true }).fill('Star Health'); await p.locator('[data-in="p-cover"]').fill('1500000'); await p.locator('[data-in="p-prem"]').fill('18000'); await p.getByLabel('Renews on').fill('2027-03-10');
  await p.getByText('Add the renewal to Upcoming expenses').click(); await p.getByRole('button', { name: 'Add policy', exact: true }).click(); await p.waitForTimeout(400); let d = await stored(p); assert.equal(d.calculators.guide.pol[0].cover, 1500000); assert.ok(d.upcomingExpenses.some(x => x.title === 'Star Health renewal' && x.amount === 18000));
  await p.locator('[data-tab="check"]').click(); assert.equal(await p.locator('[data-check="health"]').getAttribute('data-st'), 'good');
  await p.locator('[data-tab="protect"]').click(); await p.locator('[data-pol]').click(); await p.waitForTimeout(300); await p.getByText('Delete policy').click(); await p.waitForTimeout(300); await p.getByText('Delete policy').last().click(); await p.waitForTimeout(400); assert.equal((await G()).pol.length, 0);
  assert.deepEqual(p.errors, []);
});

test('Playbook goals: take one from the app, add one, save for it by itself, delete it, kept after a reload', async () => {
  const p = await plnPage(), G = async () => (await stored(p)).calculators.guide; let d; await p.evaluate(() => window.__etpGo('playbook')); await p.waitForTimeout(400);
  // Goals: take one from the app, add one, save for it by itself, make it later, delete it.
  await p.locator('[data-tab="goals"]').click(); await p.locator('[data-found]').first().click(); await p.waitForTimeout(300); assert.match((await G()).goals[0].link, /^(goal|gi):/); await p.getByText('+ Add', { exact: true }).click(); await p.waitForTimeout(300); await p.getByText('🚗 Car').click();
  assert.match(await p.locator('[data-mg="goal-live"]').innerText(), /Save ₹[\d,]+ a month/); await p.getByRole('button', { name: 'Add goal', exact: true }).click(); await p.waitForTimeout(400); const car = p.locator('[data-goal]').filter({ hasText: 'Car' }); const before = (await G()).goals.find(g => g.name === 'Car').years;
  await car.getByText(/^1 year later/).click(); await p.waitForTimeout(300); assert.equal((await G()).goals.find(g => g.name === 'Car').years, before + 1); await car.getByText('Save every month').click(); await p.waitForTimeout(300); await p.getByLabel('Amount a month').fill('7000'); await p.getByLabel('Day of the month').fill('20');
  await p.getByRole('button', { name: /^Save ₹7,000/ }).click(); await p.waitForTimeout(500); d = await stored(p); const pot = d.savingsPots.find(x => x.name === 'Car'), plan = d.savingsAuto.plans.find(x => x.potId === pot.id); assert.equal(plan.amount, 7000); assert.equal(new Date(plan.nextDate).getDate(), 20); assert.equal(d.calculators.guide.goals.find(g => g.name === 'Car').link, 'pot:' + pot.id);
  assert.match(await car.innerText(), /Saving by itself/); await car.getByLabel('Edit Car').click(); await p.waitForTimeout(300); await p.getByText('Delete goal').click(); await p.waitForTimeout(300); await p.getByText('Delete goal').last().click(); await p.waitForTimeout(400); assert.equal((await G()).goals.length, 1);
  await p.reload(); await mounted(p); assert.equal((await G()).goals.length, 1); assert.deepEqual(p.errors, []);
});

test('Playbook maths, part 2: loans, insurance, rent, sale, risk, sweep, banks and the fund notebook', async () => {
  const p = await newPage(), r = await p.evaluate(() => {
    const d = { currency: '₹', expenses: [], accounts: [], calculators: {} }, run = (id, v) => mgRun(id, d, Object.fromEntries(Object.entries(v).map(([k, x]) => [k, String(x)])));
    return {
      irr: mgIrr(50000, 20, mgAnn(50000, 6, 20)), endow: run('endow', { prem: 50000, yrs: 20, end: 1000000 }).val,
      borrow: [{ kind: 'bet' }, { kind: 'earn', rate: 9, ret: 11, inc: 100000, emis: 0 }, { kind: 'use', rate: 14, ret: 10, inc: 200000, emis: 0 }, { kind: 'use', rate: 14, ret: 10, inc: 20000, emis: 0 }].map(v => run('borrow', v).val),
      ratio: [[100, 0], [1000, 100], [100, 200], [300, 150]].map(([own, owe]) => run('ratio', { own, owe, home: 'n' }).st),
      prepay: run('prepay', { bal: 3000000, rate: 8.75, emi: 27000, ten: 10, low: 8.25, fee: 10000 }).table.rows.map(x => x[2][0]), small: run('prepay', { bal: 3000000, rate: 12, emi: 20000 }).lab, rise: run('rise', { bal: 3000000, rate: 8.5, left: 20, up: 1 }).val,
      points: run('reward', { sp: 10000, cb: 1, cf: 0, pt: 4, val: .25, pf: 0 }).val, cash: run('cardcost', { kind: 'cash', amt: 10000, fee: 3, days: 30, rate: 3.5 }).val, fx: run('cardcost', { kind: 'fx', amt: 10000, fee: 3 }).val,
      fxl: run('fxloan', { ri: 10, rf: 10, fall: 0 }).val, fxl3: run('fxloan', { ri: 10, rf: 10, fall: 3 }).lab, joint: run('joint', { a: 100000, b: 0, emis: 0, rate: 8.5, yrs: 20, cap: 35 }).val === fm(Math.round(mgLoanFor(35000, 240, 8.5))),
      rentno: [run('rentno', { inc: 50000, rent: 12000 }).val, run('rentno', { inc: 50000, rent: 6000 }).val], sale: [{ sell: 8e6, buy: 4.5e6 }, { sell: 8e6, buy: 4.5e6, home: 2e6, bond: 1.5e6 }, { kind: 'land', sell: 8e6, buy: 4e6, home: 4e6 }].map(v => run('sale', v).val),
      risk: [{ yrs: 2 }, { yrs: 20, ef: 6, emi: 0, fall: 'a', know: '2' }, { yrs: 20, ef: 6, emi: 0, fall: 'd', know: '2' }, { yrs: 20, ef: 1, emi: 50, pay: 'v', fall: 'd', know: '2' }].map(v => run('risk', v).val), kinds: [.5, 2, 4, 6, 15].map(yrs => run('kind', { yrs }).val),
      sweep: run('sweep', { bal: 250000, keep: 50000, sav: 3, fd: 7 }).val, before: [run('before', {}).val, run('before', { what: 'y', when: 'y', ef: 'y', lose: 'y', past: 'y', who: 'y', own: 'y' }).st, run('before', { what: 'y', when: 'y', lose: 'y', past: 'y', who: 'y', own: 'y', wait: 'y' }).st],
      banks: mgBanks({ accounts: [{ id: 'x', name: 'HDFC Savings', type: 'savings', opening: 300000 }], expenses: [], investments: [{ id: 'f', type: 'fd', name: 'HDFC FD', invested: 400000, current: 400000 }, { id: 'g', type: 'fd', name: 'SBI FD', invested: 100000, current: 100000 }] }).map(b => [b.n, b.x]),
      sig: [[[10, 12], [9, 12]], [[14, 12], [11, 12]], [[14, 12], [15, 12]]].map(L => mgFundSig({ rows: L.map(([ret, ben], i) => ({ y: 2025 + i, ret, ben })) }).st), mgr: mgFundSig({ rows: [{ y: 2025, mgr: 'A' }, { y: 2026, mgr: 'B' }] }).out[0],
      find: run('find', { rent: 'y', edu: 'y' }).val, wait: run('wait', { sip: 5000, yrs: 20, late: 0 }).val, adv: [run('adv', { reg: 'y', fix: 'y', beat: 'y', proc: 'y' }).st, run('adv', {}).st],
      goal: [mgLeftY({ years: 5 }), Math.round(mgLeftY({ years: 9, by: mgBy(2) })), !!mgShift({ years: 2, y0: 6 }, {}), mgShift({ years: 6, y0: 6 }, {}), !!mgShift({ years: 6, y0: 6 }, { done: true })],
      // Every calculator sits in exactly one group of its own tab, every lesson link works, and ids are unique.
      grouped: Object.keys(MG_T).filter(k => Object.entries(MG_GRP).flatMap(([t, G]) => G.flatMap(g => g[1].map(x => [x, t]))).filter(x => x[0] === k && x[1] === MG_T[k].tab).length !== 1),
      links: MG_CH.flatMap(x => [...x.les.map(l => l[2]), ...x.do.map(q => q[1] && q[1].tool)]).filter(x => x && !MG_T[x]), ids: new Set(MG_CH.map(x => x.id)).size, no: Object.keys(MG_T).filter(k => !mgLesOf(k).length),
      say: MG_CH.map(x => mgChSay(d, x)).filter(x => /NaN|undefined|Infinity/.test(x || '')), chk: mgCheck(d).items.map(x => x.id).filter(k => !mgChOfCheck(k)),
    };
  });
  assert.ok(Math.abs(r.irr - 6) < .01, r.irr); assert.equal(r.endow, '0% a year'); assert.deepEqual(r.borrow, ['A bad one', 'A good one', 'Borderline', 'A bad one']); assert.deepEqual(r.ratio, ['good', 'good', 'bad', 'bad']);
  const n = r.prepay.map(x => +x.replace(/[^\d]/g, '')); assert.ok(n[1] < n[0] && n[2] < n[1] && n[3] < n[0], JSON.stringify(n)); assert.equal(r.small, 'The EMI is too small'); assert.match(r.rise, /^\d+ years/); assert.equal(r.points, '₹0 a year'); assert.equal(r.cash, '₹1,003'); assert.equal(r.fx, '₹354');
  assert.equal(r.fxl, '₹0'); assert.match(r.fxl3, /Indian loan costs less/); assert.ok(r.joint); assert.deepEqual(r.rentno, ['₹5,000 a month', '₹1,000 a month']); assert.deepEqual(r.sale, ['₹4,55,000', '₹0', '₹2,60,000']);
  assert.deepEqual(r.risk, ['Keep it all safe', 'Careful', 'High growth', 'Balanced']); assert.deepEqual(r.kinds, ['Parking money', 'Short debt funds', 'Good quality debt', 'Hybrid funds', 'Index and flexi cap']); assert.equal(r.sweep, '₹8,000 a year'); assert.deepEqual(r.before, ['0 of 8', 'good', 'bad']);
  assert.deepEqual(r.banks, [['HDFC', 700000], ['SBI', 100000]]); assert.deepEqual(r.sig, ['bad', 'good', 'good']); assert.match(r.mgr, /New fund manager/); assert.equal(r.find, '2 savings'); assert.equal(r.wait, '₹0'); assert.deepEqual(r.adv, ['good', 'bad']);
  assert.deepEqual(r.goal, [5, 2, true, null, true]); assert.deepEqual(r.grouped, []); assert.deepEqual(r.links, []); assert.equal(r.ids, 18); assert.deepEqual(r.say, []); assert.deepEqual(r.chk, []); assert.deepEqual(r.no, []); assert.deepEqual(p.errors, []);
});

test('Playbook Learn: chapters, lessons that open calculators and back, steps, words, fund notebook, claim steps', async () => {
  const p = await plnPage(), G = async () => (await stored(p)).calculators.guide, pg = () => p.locator('[data-mg="page"]').innerText(); await p.evaluate(() => window.__etpGo('playbook')); await p.waitForTimeout(400);
  // From a check to the chapter that explains it, into a calculator, and all the way back.
  await p.locator('[data-check="ef"] button').first().click(); await p.getByText('Why this matters').click(); await p.waitForTimeout(200); assert.equal(await p.locator('[data-chapter="efund"]').count(), 1); assert.match(await p.locator('[data-mg="ch-you"]').innerText(), /You have [\d.]+ months ready/);
  await p.locator('[data-go="efund"]').click(); await p.waitForTimeout(200); assert.match(await p.locator('[data-mg="tool-efund"]').innerText(), /The lesson behind it/); await p.locator('[data-lesson="efund"]').first().click(); await p.waitForTimeout(200); assert.equal(await p.locator('[data-chapter="efund"]').count(), 1);
  for (let i = 0; i < 3; i++) await p.getByLabel('back').first().click(); await p.waitForTimeout(200); assert.equal(await p.locator('[data-mg="check"]').count(), 1);
  // Read one: a step is ticked, "Done" opens the next chapter and the count goes up.
  await p.locator('[data-tab="learn"]').click(); assert.match(await p.locator('[data-mg="learn"]').innerText(), /0 of 18/); await p.locator('[data-ch="debt"]').click(); await p.waitForTimeout(200); assert.match(await pg(), /Mistakes to avoid/);
  await p.getByRole('checkbox').first().click(); await p.waitForTimeout(200); assert.equal((await G()).chk.ch_debt[0], 1); await p.getByText('Done. Next: Income tax').click(); await p.waitForTimeout(300); assert.equal(await p.locator('[data-chapter="tax"]').count(), 1); assert.equal((await G()).chk.read.debt, 1);
  await p.getByLabel('back').first().click(); await p.waitForTimeout(200); assert.match(await p.locator('[data-mg="learn"]').innerText(), /1 of 18/); assert.match(await p.locator('[data-ch="debt"]').innerText(), /1 of 3 steps/);
  await p.getByLabel('Find a word').fill('nav'); await p.locator('[data-word="NAV"]').click(); await p.waitForTimeout(200); assert.equal(await p.locator('[data-chapter="mf"]').count(), 1);
  // Fund notebook: add a fund, two years, the signal, edit, delete.
  await p.locator('[data-go="log"]').click(); await p.waitForTimeout(200); await p.getByText('+ Add', { exact: true }).click(); await p.waitForTimeout(300); await p.getByLabel('Fund name').fill('Big Cap Fund'); await p.getByRole('button', { name: 'Add fund', exact: true }).click(); await p.waitForTimeout(400);
  const yr = async (btn, ret, ben) => { await p.getByRole('button', { name: btn }).click(); await p.waitForTimeout(300); await p.locator('[data-in="f-ret"]').fill(ret); await p.locator('[data-in="f-ben"]').fill(ben); await p.getByRole('button', { name: 'Save year' }).click(); await p.waitForTimeout(400); };
  await yr('Add the first year', '9', '12'); await yr('Add a year', '8', '11'); let f = (await G()).funds[0]; assert.deepEqual(f.rows.map(x => x.y).sort(), [2025, 2026]); assert.match(await p.locator('[data-fund]').innerText(), /Behind its benchmark in 2 of the last 2/);
  await p.getByLabel('Edit 2026').click(); await p.waitForTimeout(300); await p.getByText('Delete this year').click(); await p.waitForTimeout(400); assert.equal((await G()).funds[0].rows.length, 1); await p.getByText('Big Cap Fund').click(); await p.waitForTimeout(300); await p.getByText('Delete fund').click(); await p.waitForTimeout(300); await p.getByText('Delete fund').last().click(); await p.waitForTimeout(400); assert.equal((await G()).funds.length, 0);
  // Claim steps change with what happened, each with its own ticks. A tick chip is kept.
  await p.getByLabel('back').first().click(); await p.getByLabel('back').first().click(); await p.locator('[data-tab="protect"]').click(); await p.locator('[data-tool="claim"]').click(); await p.getByRole('checkbox').first().click(); await p.waitForTimeout(200); await p.getByText('A death claim', { exact: true }).click(); await p.waitForTimeout(200);
  assert.match(await pg(), /Death certificate/); assert.equal(await p.getByRole('checkbox').first().getAttribute('aria-checked'), 'false'); assert.equal((await G()).chk.claim_plan[0], 1); await p.getByLabel('back').first().click();
  await p.locator('[data-tab="tax"]').click(); await p.locator('[data-tool="find"]').click(); await p.locator('[data-tick="rent"]').click(); await p.waitForTimeout(1200); assert.match(await pg(), /1 saving[\s\S]*80GG/); assert.equal((await G()).v.find.rent, 'y'); await p.locator('[data-tick="rent"]').click(); await p.waitForTimeout(1200); assert.ok(!((await G()).v.find || {}).rent);
  assert.deepEqual(p.errors, []);
});

test('Playbook: must-have goals come first, and a near goal says move to safe', async () => {
  const p = await plnPage(); await p.evaluate(async () => { const d = JSON.parse((await window.storage.get('etp-data-' + localStorage.getItem('etp-active-user'))).value), g = (id, name, pri, years, y0, cost) => ({ id, name, emoji: '🎯', pri, cost, years, y0, by: mgBy(years), infl: 6, ret: null, have: 0, span: 1 });
    d.calculators = { ...d.calculators, guide: { goals: [g('a', 'Camera', 3, 1, 1, 90000), g('b', 'College', 1, 2, 8, 200000)] } }; await window.storage.set('etp-data-' + localStorage.getItem('etp-active-user'), JSON.stringify(d)); });
  await p.reload(); await mounted(p); await p.evaluate(() => window.__etpGo('playbook')); await p.waitForTimeout(400); await p.locator('[data-tab="goals"]').click(); await p.waitForTimeout(200);
  assert.deepEqual(await p.locator('[data-goal]').evaluateAll(L => L.map(e => e.dataset.goal)), ['b', 'a']); assert.match(await p.locator('[data-goal="b"]').innerText(), /Must have[\s\S]*Move it to safe places/); assert.match(await p.locator('[data-goal="a"]').innerText(), /Nice to have/); assert.equal(await p.locator('[data-mg="goal-shift"]').count(), 1); assert.deepEqual(p.errors, []);
});

// Every calculator and chapter fits a small phone. Split by tab so the workers share it.
// A small PDF made here: one line of text on each page, n pages.
const tinyPdf = lines => {
  const O = ['<</Type/Catalog/Pages 2 0 R>>', `<</Type/Pages/Count ${lines.length}/Kids[${lines.map((_, i) => `${4 + i * 2} 0 R`).join(' ')}]>>`, '<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>'];
  for (const [i, l] of lines.entries()) {
    const s = `BT /F1 24 Tf 40 700 Td (${l}) Tj ET`;
    O.push(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 595 842]/Resources<</Font<</F1 3 0 R>>>>/Contents ${5 + i * 2} 0 R>>`, `<</Length ${s.length}>>stream\n${s}\nendstream`);
  }
  let b = '%PDF-1.4\n'; const at = [];
  O.forEach((x, i) => { at.push(b.length); b += `${i + 1} 0 obj\n${x}\nendobj\n`; });
  const x = b.length;
  b += `xref\n0 ${O.length + 1}\n0000000000 65535 f \n${at.map(a => String(a).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${O.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return Buffer.from(b, 'latin1');
};
const bookPages = (from, n) => tinyPdf(Array.from({ length: n }, (_, i) => ({ 32: 'Chapter 2 Money', 52: 'Chapter 3 Debts', 224: 'Chapter 8 Life' })[from + i] || `Text of page ${from + i}`));

test('Playbook book: every chapter has a summary and pages, your PDF opens at the right ones and stays on the phone', async () => {
  const p = await plnPage();
  const bad = await p.evaluate(() => MG_CH.filter(x => { const P = MG_PG[x.id], S = MG_SUM[x.id];
    return !P || !S || S.length < 2 || P.l.length !== x.les.length || [P.r, ...P.l].some(r => r[0] > r[1] || r[0] < 1 || r[1] > 400); }).map(x => x.id));
  assert.deepEqual(bad, []);
  const book = async () => ((await stored(p)).calculators.guide || {}).book;
  await p.evaluate(() => window.__etpGo('playbook'));
  await p.click('[data-tab=learn]'); await p.click('[data-ch=debt]');
  assert.match(await p.locator('[data-mg=ch-sum]').innerText(), /Not every loan is bad/);
  // No PDF yet: the button asks for it, then opens the pages that were asked for.
  await p.locator('[data-les="0"] [data-pages]').click();
  await p.waitForSelector('[data-mg=book-sheet]');
  // The second part first and with a name that says nothing: the chapter pages place each file.
  await p.setInputFiles('[aria-label="Book PDF"]', [
    { name: 'b.pdf', mimeType: 'application/pdf', buffer: bookPages(21, 50) }, { name: 'a.pdf', mimeType: 'application/pdf', buffer: bookPages(221, 10) }]);
  await p.waitForSelector('[data-page="53"] canvas[data-drawn]');
  assert.deepEqual((await book()).files.map(f => [f.name, f.from, f.n]), [['b.pdf', 21, 50], ['a.pdf', 221, 10]]);
  assert.match(await p.locator('[data-mg=reader-at]').innerText(), /Page 53 · pages 53–55/);
  await p.getByText('Show the page before').click();
  await p.waitForSelector('[data-page="52"] canvas[data-drawn]');
  await p.getByLabel('Close the book').click();
  // The page you stopped at is kept for the whole chapter.
  await p.locator('[data-pages="52-67"]').click();
  await p.waitForSelector('[data-page="52"] canvas[data-drawn]');
  await p.locator('[data-page="60"]').evaluate(e => { e.parentElement.scrollTop = e.offsetTop; });
  await p.waitForSelector('[data-page="60"] canvas[data-drawn]');
  await p.getByLabel('Close the book').click();
  await p.waitForSelector('[data-pages="60-60"]');
  assert.equal((await book()).at.debt, 60);
  // Saving something else in the Playbook keeps the book and the fund notebook.
  await p.getByRole('button', { name: /^Done\. Next/ }).click(); await p.waitForTimeout(300);
  assert.equal((await book()).files.length, 2);
  assert.deepEqual(await p.evaluate(() => { const d = { calculators: { guide: { funds: [1], book: 2 } } }, g = mgPatch(d, { chk: { a: 1 } }).calculators.guide; return [g.funds, g.book]; }), [[1], 2]);
  // A page you don't have asks for the other part. After a reload the PDF is still there.
  await p.reload(); await mounted(p);
  await p.evaluate(() => window.__etpGo('playbook'));
  await p.click('[data-tab=learn]'); await p.click('[data-ch=gold]');
  await p.locator('[data-les="0"] [data-pages]').click();
  assert.match(await p.locator('[data-mg=book-sheet]').innerText(), /not in the files you added/);
  await p.getByLabel('Remove a.pdf').click();
  await p.getByRole('button', { name: 'Remove PDF' }).click();
  await p.waitForFunction(() => document.querySelectorAll('[data-book]').length === 1);
  assert.equal((await book()).files.length, 1);
  await p.keyboard.press('Escape');
});

for (const tabs of [['check', 'protect'], ['decide'], ['tax', 'grow'], ['learn', 'goals']]) test('Playbook fits 340 px: ' + tabs.join(', '), async () => {
  const p = await plnPage(); await p.setViewportSize({ width: 340, height: 700 }); await p.evaluate(() => window.__etpGo('playbook')); await p.waitForTimeout(400);
  // A wide font, as some phones have: the tab names still fit.
  await p.addStyleTag({ content: '[data-tab] span{font-family:"DejaVu Sans",Verdana,sans-serif!important;letter-spacing:.4px}' });
  const fits = async k => assert.deepEqual(await p.evaluate(() => [...document.querySelectorAll('[data-mg="page"] *')].filter(x => !x.closest('svg') && !x.closest('.hsc') && x.getBoundingClientRect().right > innerWidth + 1).slice(0, 2).map(x => x.outerHTML.slice(0, 160))), [], k + ' fits');
  for (const tab of tabs) { await p.locator(`[data-tab="${tab}"]`).click(); await p.waitForTimeout(60); await fits(tab); assert.equal(await p.evaluate(() => [...document.querySelectorAll('[data-tab]')].filter(e => e.scrollWidth > e.clientWidth + 1).length), 0, 'tab names fit');
    const [at, ids] = await p.evaluate(tab => tab === 'learn' ? ['ch', MG_CH.map(x => x.id)] : ['tool', mgTools(tab)], tab); for (const k of ids) { await p.locator(`[data-${at}="${k}"]`).click(); await p.waitForTimeout(60); await fits(k); await p.getByLabel('back').first().click(); } }
  assert.deepEqual(p.errors, []);
});

// ---------- main ----------
// Tests run in parallel workers (ETP_WORKERS, default: up to 4 by CPU count). Each worker has its own
// browser, held in AsyncLocalStorage so newPage() uses the right one; tests themselves are unchanged.
(async () => {
  const srv = await serve();
  base = `http://localhost:${srv.address().port}/`;
  const only = process.argv[2];
  const todo = tests.filter(t => !only || t.name.includes(only));
  const n = Math.max(1, Math.min(todo.length, Number(process.env.ETP_WORKERS) || Math.min(4, require('os').cpus().length)));
  const t00 = Date.now();
  let failed = 0, next = 0;
  await Promise.all(Array.from({ length: n }, async () => {
    const b = await chromium.launch();
    while (next < todo.length) {
      const t = todo[next++], t0 = Date.now();
      try { await als.run({ browser: b }, t.fn); console.log(`✓ ${t.name} (${Date.now() - t0} ms)`); }
      catch (e) { failed++; console.log(`✗ ${t.name}\n  ${String(e && e.stack || e).split('\n').slice(0, 6).join('\n  ')}`); }
      for (const c of b.contexts()) await c.close();
    }
    await b.close();
  }));
  srv.close();
  console.log(`\n${todo.length} tests, ${n} workers, ${Math.round((Date.now() - t00) / 1000)} s`);
  console.log(failed ? `${failed} failed` : 'all passed');
  process.exit(failed ? 1 : 0);
})();
