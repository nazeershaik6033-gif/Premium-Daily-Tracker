// The MCP tools. Each one answers one kind of question about the user's money, in plain text
// that reads well to a person and to Claude. All maths comes from the app's own functions
// (loaded by runtime.js), so numbers match what the app shows. Read-only: nothing is written.
'use strict';

const DAY = 864e5;
const MAX_TEXT = 60000;

// ---------- shared argument schemas ----------
const PERIODS = ['today', 'yesterday', 'week', 'last_week', 'month', 'last_month', 'quarter', 'last_quarter',
  'year', 'last_year', 'last_30_days', 'last_90_days', 'last_365_days', 'all'];
const periodProps = {
  period: { type: 'string', enum: PERIODS, description: 'Named period. Months follow the app\'s month start day. Default depends on the tool.' },
  month: { type: 'string', pattern: '^\\d{4}-\\d{2}$', description: 'A calendar month as YYYY-MM (uses the month start day). Overrides period.' },
  from: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'Start date YYYY-MM-DD (inclusive). With to, overrides period and month.' },
  to: { type: 'string', pattern: '^\\d{4}-\\d{2}-\\d{2}$', description: 'End date YYYY-MM-DD (inclusive).' },
};
const pageProps = {
  limit: { type: 'integer', minimum: 1, maximum: 200, description: 'Rows per page (default 50).' },
  next: { type: 'string', description: 'Continuation code printed at the end of the previous page.' },
};

// ---------- helpers ----------
function mk(rt) {
  const F = new Proxy({}, { get: (_, k) => rt.app(k) });
  const d = rt.data();
  const cu = d.currency || '₹';
  const money = v => F.fm(Math.round((+v || 0) * 100) / 100, cu);
  const signed = v => (v < 0 ? '−' : '+') + money(Math.abs(v));
  const ymd = ts => (ts ? F.tsToYMD(ts) : '—');
  const pct = (a, b) => (b ? Math.round((a / b) * 1000) / 10 : null);
  const cat = id => { try { return F.co(id) || {}; } catch (e) { return {}; } };
  const catLabel = id => cat(id).label || id || 'Other';
  const accName = id => { const a = (d.accounts || []).find(x => x.id === id); return a ? a.name : null; };
  const cardName = id => { const c = (d.cards || []).find(x => x.id === id); return c ? c.name + (c.last4 ? ' ··' + c.last4 : '') : null; };
  const where = e => (e.cardId ? cardName(e.cardId) : accName(e.accountId)) || '';
  const net = e => { try { return F.netAmt(e); } catch (er) { return +e.amount || 0; } };
  const tryf = (f, dflt) => { try { return f(); } catch (e) { return dflt; } };
  return { F, d, cu, money, signed, ymd, pct, cat, catLabel, accName, cardName, where, net, tryf };
}

const parseYMD = s => { const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? new Date(+m[1], +m[2] - 1, +m[3]).getTime() : null; };

// Turns period/month/from/to into {s, e, label} (e exclusive) and the period before it.
function range(H, a, dflt = 'month') {
  const { F, d } = H, msd = d.monthStartDay || 1, now = Date.now();
  const shift = r => ({ s: r.s - (r.e - r.s), e: r.s });
  if (a.from || a.to) {
    const s = a.from ? parseYMD(a.from) : 0, e = a.to ? parseYMD(a.to) + DAY : F.ds() + DAY;
    if (s == null || isNaN(e)) throw new Error('from/to must be YYYY-MM-DD');
    const r = { s, e, label: `${a.from || 'start'} to ${a.to || 'today'}` };
    return { ...r, prev: s ? { ...shift(r), label: 'the same length before' } : null };
  }
  if (a.month) {
    const [y, m] = a.month.split('-').map(Number);
    const r = { s: F.mss(y, m - 1, msd), e: F.mss(y, m, msd), label: new Date(y, m - 1, 1).toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) };
    return { ...r, prev: { s: F.mss(y, m - 2, msd), e: r.s, label: 'the month before' } };
  }
  const p = a.period || dflt;
  const named = { today: ['day', 0], yesterday: ['day', 1], week: ['week', 0], last_week: ['week', 1], month: ['month', 0], last_month: ['month', 1],
    quarter: ['quarter', 0], last_quarter: ['quarter', 1], year: ['year', 0], last_year: ['year', 1] }[p];
  if (named) {
    const [k, b] = named, r = F.sumRange(d, k, b), pr = F.sumRange(d, k, b + 1);
    const lbl = { day: 'day', week: 'week', month: 'month', quarter: 'quarter', year: 'year' }[k];
    return { s: r.s, e: r.e, label: `${p.replace(/_/g, ' ')} (${H.ymd(r.s)} to ${H.ymd(r.e - 1)})`, prev: { ...pr, label: `the ${lbl} before` } };
  }
  const days = { last_30_days: 30, last_90_days: 90, last_365_days: 365 }[p];
  if (days) { const e = F.ds() + DAY, r = { s: e - days * DAY, e, label: `last ${days} days` }; return { ...r, prev: { ...shift(r), label: `the ${days} days before` } }; }
  if (p === 'all') return { s: 0, e: Infinity, label: 'all time', prev: null };
  throw new Error('Unknown period: ' + p);
}

const isCredit = e => e.type === 'income' || e.type === 'transfer-in' || e.type === 'reimbursement';
const TYPE_LABEL = { 'transfer-in': 'Transfer in', 'transfer-out': 'Transfer out', 'card-payment': 'Card bill payment', reimbursement: 'Reimbursement' };
const TYPE_GROUPS = {
  expense: ['expense'], income: ['income'], transfer: ['transfer-in', 'transfer-out'],
  'card-payment': ['card-payment'], reimbursement: ['reimbursement'],
};

function findCategoryIds(H, q) {
  if (!q) return null;
  const s = String(q).toLowerCase().trim();
  const all = allCategories(H);
  const hit = all.filter(c => c.id.toLowerCase() === s || (c.label || '').toLowerCase() === s);
  const loose = hit.length ? hit : all.filter(c => (c.label || '').toLowerCase().includes(s) || c.id.toLowerCase().includes(s));
  return new Set(loose.length ? loose.map(c => c.id) : [q]);
}
function allCategories(H) {
  const { F } = H; const out = [];
  const push = (list, kind, custom) => { for (const c of list || []) out.push({ ...c, ...H.cat(c.id), kind, custom }); };
  push(H.tryf(() => F.CE, []), 'expense', false); push(H.tryf(() => F._custCE, []), 'expense', true);
  push(H.tryf(() => F.CI, []), 'income', false); push(H.tryf(() => F._custCI, []), 'income', true);
  return out;
}

function matchName(list, q, nameOf) {
  if (!q) return null;
  const s = String(q).toLowerCase().trim();
  return list.find(x => String(x.id).toLowerCase() === s) || list.find(x => nameOf(x).toLowerCase() === s)
    || list.find(x => nameOf(x).toLowerCase().includes(s)) || null;
}

function txLine(H, e) {
  const amt = isCredit(e) ? e.amount : -e.amount, n = H.net(e);
  const who = e.merchant || e.payee || '';
  const sub = e.subcategory ? ' › ' + e.subcategory : '';
  const extra = [];
  if (e.type === 'expense' && Math.abs(n - e.amount) > 0.004) extra.push('net ' + H.money(n));
  if (e.reimbursable && !e.reimbursedBy) extra.push('reimbursement pending');
  if (e.threadId) { const th = (H.d.threads || []).find(t => t.id === e.threadId); if (th) extra.push('thread: ' + th.name); }
  const w = H.where(e);
  const kind = e.type === 'expense' || e.type === 'income' ? H.catLabel(e.category) + sub : TYPE_LABEL[e.type] || e.type;
  return `${H.ymd(e.date)} | ${H.signed(amt)} | ${kind}${who ? ' | ' + who : ''}${w ? ' | ' + w : ''}` +
    `${e.note && e.note !== who ? ' | "' + String(e.note).slice(0, 80) + '"' : ''}${extra.length ? ' [' + extra.join(', ') + ']' : ''}`;
}

const page = (a) => { const off = Math.max(0, parseInt(a.next || '0', 10) || 0), lim = Math.min(200, Math.max(1, a.limit || 50)); return { off, lim }; };
const more = (total, off, lim) => (off + lim < total ? `\nShowing ${off + 1}–${off + lim} of ${total}. For more, call again with next: "${off + lim}".` : (total ? `\nShowing ${off + 1}–${total} of ${total}.` : ''));
const table = (rows) => rows.map(r => '- ' + r).join('\n');
const top = (obj, n) => Object.entries(obj).filter(x => x[1] > 0).sort((a, b) => b[1] - a[1]).slice(0, n);
const change = (H, now, prev) => (prev ? ` (${now >= prev ? '+' : '−'}${Math.abs(Math.round(((now - prev) / prev) * 100))}% vs ${H.money(prev)})` : '');

// ---------- tools ----------
const TOOLS = [];
const tool = (name, title, description, props, required, run) =>
  TOOLS.push({ name, title, description, inputSchema: { type: 'object', properties: props, required: required || [], additionalProperties: false }, run });

tool('finance_overview', 'Finance overview',
  'Start here. One-page snapshot of the user\'s money for a period: spent, earned and saved against the period before, ' +
  'safe-to-spend today, top categories, bank and cash balances, card dues, loans, net worth, what is due in the next 7 days, ' +
  'items that need attention and a few insights. Same numbers as the app\'s Summary tab.',
  { period: { type: 'string', enum: ['today', 'week', 'month', 'quarter', 'year'], description: 'Default month.' } }, [],
  (H, a) => {
    const { F, d, money } = H, per = a.period || 'month';
    const S = F.sumBuild(d, per);
    const L = [];
    L.push(`# Money overview: ${S.label} (${S.thisLabel})`);
    L.push(`Spent ${money(S.now.spent)}${change(H, S.now.spent, S.prev.spent)} · earned ${money(S.now.income)} · ` +
      `left over ${money(S.now.income - S.now.spent)}${S.now.income > 0 ? ` (${Math.round((1 - S.now.spent / S.now.income) * 100)}% of income kept)` : ''} · ${S.now.n} expenses`);
    if (per === 'month' && S.mThen > 0) L.push(`Month to date: ${money(S.mNow)} against ${money(S.mThen)} by the same day last month.`);
    if (d.budget) L.push(`Budget: ${money(d.budget)} ${d.budgetPeriod || 'monthly'}.`);
    if (S.safe && S.safe.val != null) L.push(`Safe to spend today: ${money(S.safe.val)} (${S.safe.daysLeft} days left in the month).`);
    const tc = top(S.now.byCat, 6);
    if (tc.length) L.push('\n## Top categories\n' + table(tc.map(([k, v]) => `${H.catLabel(k)}: ${money(v)}${S.now.spent ? ` (${Math.round((v / S.now.spent) * 100)}%)` : ''}`)));
    const exps = d.expenses || [];
    const liquid = (d.accounts || []).filter(x => F.RECONCILABLE_TYPES.has(x.type)).reduce((s, x) => s + F.ab(x, exps, d.openingBalances), 0);
    const cardDue = S.cyc.reduce((s, x) => s + (x.cy.outstanding || 0), 0);
    const nw = H.tryf(() => F.nwPrefill(d), { assets: [], liabilities: [] });
    const A = nw.assets.reduce((s, x) => s + x.amount, 0), Lb = nw.liabilities.reduce((s, x) => s + x.amount, 0);
    L.push('\n## Position');
    L.push(table([
      `Bank, cash and savings accounts: ${money(liquid)}`,
      `Credit card bills outstanding: ${money(cardDue)}`,
      S.ln ? `Loans outstanding: ${money(S.ln.outstanding)}${S.ln.toReceive ? ` · money lent out to get back: ${money(S.ln.toReceive)}` : ''}` : null,
      `Net worth (accounts + investments − cards and loans): ${money(A - Lb)}`,
    ].filter(Boolean)));
    const up = (S.up || []).filter(x => x.ts < F.ds() + 7 * DAY);
    if (up.length) L.push('\n## Next 7 days\n' + table(up.map(x => `${H.ymd(x.ts)} ${x.label}: ${H.signed(x.amt)}`)));
    const att = H.tryf(() => F.sumAttention(d, S), []).filter(x => !String(x.key).startsWith('backup:')).slice(0, 8);
    if (att.length) L.push('\n## Needs attention\n' + table(att.map(x => `${x.title} — ${x.sub}`)));
    const ins = H.tryf(() => F.sumInsights(d, S), []);
    if (ins.length) L.push('\n## Insights\n' + table(ins));
    return L.join('\n');
  });

tool('transactions', 'Transactions',
  'List and search individual entries (expenses, income, transfers, card payments, reimbursements), newest first. ' +
  'Filter by period or dates, type, category, text in merchant/payee/note, account or card, thread and amount range. ' +
  'Totals for the whole match are printed first.',
  {
    ...periodProps,
    type: { type: 'string', enum: ['all', 'expense', 'income', 'transfer', 'card-payment', 'reimbursement'], description: 'Default all.' },
    category: { type: 'string', description: 'Category id or name (e.g. "food", "Grocery"). See the categories tool.' },
    query: { type: 'string', description: 'Text to find in merchant, payee, note or subcategory (case-insensitive).' },
    account: { type: 'string', description: 'Account or card name or id.' },
    thread: { type: 'string', description: 'Thread name or id.' },
    min_amount: { type: 'number' }, max_amount: { type: 'number' },
    sort: { type: 'string', enum: ['newest', 'oldest', 'largest'], description: 'Default newest.' },
    include_archived: { type: 'boolean', description: 'Include archived entries (hidden in the app). Default false.' },
    ...pageProps,
  }, [],
  (H, a) => {
    const { d } = H, r = range(H, a, 'all');
    const types = a.type && a.type !== 'all' ? new Set(TYPE_GROUPS[a.type]) : null;
    const cats = findCategoryIds(H, a.category);
    const q = a.query ? String(a.query).toLowerCase() : null;
    let accId = null, cardId = null;
    if (a.account) {
      const ac = matchName(d.accounts || [], a.account, x => x.name || ''), cd = matchName(d.cards || [], a.account, x => (x.name || '') + ' ' + (x.last4 || ''));
      if (ac) accId = ac.id; else if (cd) cardId = cd.id; else return `No account or card matches "${a.account}". Call accounts or credit_cards to see names.`;
    }
    let thId = null;
    if (a.thread) { const th = matchName(d.threads || [], a.thread, x => x.name || ''); if (!th) return `No thread matches "${a.thread}".`; thId = th.id; }
    let rows = (d.expenses || []).filter(e => e && e.date >= r.s && e.date < r.e &&
      (a.include_archived || !e.archived) && (!types || types.has(e.type)) && (!cats || cats.has(e.category)) &&
      (!accId || e.accountId === accId) && (!cardId || e.cardId === cardId) && (!thId || e.threadId === thId) &&
      (a.min_amount == null || e.amount >= a.min_amount) && (a.max_amount == null || e.amount <= a.max_amount) &&
      (!q || [e.merchant, e.payee, e.note, e.subcategory].some(v => v && String(v).toLowerCase().includes(q))));
    const sort = a.sort || 'newest';
    rows.sort(sort === 'oldest' ? (x, y) => x.date - y.date : sort === 'largest' ? (x, y) => y.amount - x.amount : (x, y) => y.date - x.date);
    const out = rows.reduce((s, e) => s + (e.type === 'expense' ? H.net(e) : 0), 0), inc = rows.reduce((s, e) => s + (e.type === 'income' ? e.amount : 0), 0);
    const { off, lim } = page(a);
    const head = `# Transactions: ${r.label}\n${rows.length} match · expenses ${H.money(out)} · income ${H.money(inc)}\n` +
      'Columns: date | amount | category › subcategory | merchant | account or card | note [flags]\n';
    if (!rows.length) return head + '\nNothing matches.';
    return head + rows.slice(off, off + lim).map(e => txLine(H, e)).join('\n') + more(rows.length, off, lim);
  });

const GROUPS = ['category', 'subcategory', 'merchant', 'account', 'need_want', 'day', 'weekday', 'time_of_day', 'thread'];
tool('spending_breakdown', 'Spending breakdown',
  'Totals for a period grouped by category, subcategory, merchant, account/card, needs vs wants, day, weekday, time of day or thread, ' +
  'with the change against the period before. Expenses are net of reimbursements and money lent out, as in the app.',
  {
    ...periodProps,
    group_by: { type: 'string', enum: GROUPS, description: 'Default category.' },
    type: { type: 'string', enum: ['expense', 'income'], description: 'Default expense.' },
    category: { type: 'string', description: 'Only this category (id or name), e.g. to see its merchants or subcategories.' },
    top: { type: 'integer', minimum: 1, maximum: 100, description: 'How many groups to show (default 15).' },
  }, [],
  (H, a) => {
    const { d, F } = H, r = range(H, a, 'month'), g = a.group_by || 'category', ty = a.type || 'expense';
    const cats = findCategoryIds(H, a.category);
    const thName = id => ((d.threads || []).find(t => t.id === id) || {}).name || '(no thread)';
    const key = e => {
      switch (g) {
        case 'category': return H.catLabel(e.category);
        case 'subcategory': return H.catLabel(e.category) + ' › ' + (e.subcategory || '—');
        case 'merchant': return e.merchant || e.payee || '(no merchant)';
        case 'account': return H.where(e) || '(no account)';
        case 'need_want': return H.tryf(() => F.nwOf(e), null) || 'unclassified';
        case 'day': return H.ymd(e.date);
        case 'weekday': return new Date(e.date).toLocaleDateString('en-US', { weekday: 'long' });
        case 'time_of_day': return e.hasTime ? F.todBucket(e.date) : 'no time logged';
        case 'thread': return thName(e.threadId);
      }
    };
    const sum = (s, e) => {
      const by = {}; let tot = 0, n = 0;
      for (const x of d.expenses || []) {
        if (x.type !== ty || x.date < s || x.date >= e || (cats && !cats.has(x.category))) continue;
        const v = ty === 'expense' ? H.net(x) : +x.amount || 0; const k = key(x); by[k] = (by[k] || 0) + v; tot += v; n++;
      }
      return { by, tot, n };
    };
    const now = sum(r.s, r.e), prev = r.prev && g !== 'day' ? sum(r.prev.s, r.prev.e) : null;
    const rows = Object.entries(now.by).sort((x, y) => (g === 'day' ? (x[0] < y[0] ? -1 : 1) : y[1] - x[1])).slice(0, a.top || (g === 'day' ? 400 : 15));
    const L = [`# ${ty === 'expense' ? 'Spending' : 'Income'} by ${g.replace('_', ' ')}: ${r.label}${a.category ? ' · ' + a.category : ''}`,
      `Total ${H.money(now.tot)} across ${now.n} entries${prev ? change(H, now.tot, prev.tot) + ' for ' + r.prev.label : ''}.`];
    if (!rows.length) return L.join('\n') + '\nNothing in this period.';
    L.push(table(rows.map(([k, v]) => {
      const p = prev ? prev.by[k] || 0 : null;
      return `${k}: ${H.money(v)} (${Math.round((v / (now.tot || 1)) * 100)}%)${p != null ? (p ? `, was ${H.money(p)}` : ', new') : ''}`;
    })));
    if (prev && g !== 'day') {
      const gone = Object.keys(prev.by).filter(k => !now.by[k] && prev.by[k] > 0).slice(0, 5);
      if (gone.length) L.push(`Not seen this time (was in ${r.prev.label}): ${gone.map(k => `${k} ${H.money(prev.by[k])}`).join(', ')}`);
    }
    return L.join('\n');
  });

tool('monthly_trend', 'Monthly trend',
  'Income, spending, money left over and savings rate for each of the last N months (by the app\'s month start day), ' +
  'with needs vs wants and the biggest category each month, plus averages.',
  { months: { type: 'integer', minimum: 1, maximum: 36, description: 'How many months back, including this one (default 6).' } }, [],
  (H, a) => {
    const { F, d, money } = H, n = a.months || 6, rows = [];
    let ti = 0, ts = 0;
    for (let b = n - 1; b >= 0; b--) {
      const r = F.sumRange(d, 'month', b), S = F.sumSpend(d.expenses || [], r.s, r.e);
      const tc = top(S.byCat, 1)[0];
      const lbl = new Date(r.s).toLocaleDateString('en-US', { month: 'short', year: 'numeric' });
      ti += S.income; ts += S.spent;
      rows.push(`${lbl}${b === 0 ? ' (so far)' : ''}: income ${money(S.income)} · spent ${money(S.spent)} · left ${money(S.income - S.spent)}` +
        `${S.income > 0 ? ` · saved ${Math.round((1 - S.spent / S.income) * 100)}%` : ''} · needs ${money(S.needs)} / wants ${money(Math.max(0, S.spent - S.needs))}` +
        `${tc ? ` · top: ${H.catLabel(tc[0])} ${money(tc[1])}` : ''}`);
    }
    return [`# Monthly trend: last ${n} months`, table(rows),
      `\nAverage a month: income ${money(ti / n)} · spent ${money(ts / n)} · left ${money((ti - ts) / n)}.`].join('\n');
  });

tool('budgets', 'Budgets',
  'The overall budget and each category budget (cap) for the current budget period: limit, spent, left and % used, ' +
  'safe-to-spend per day for the rest of the month, and any threshold rules that have been crossed.', {}, [],
  (H) => {
    const { F, d, money } = H, L = ['# Budgets'];
    const { st, en, bp } = F.currentPeriod(d);
    const spent = F.sumSpend(d.expenses || [], st, en).spent, left = Math.ceil((en - Date.now()) / DAY);
    L.push(`Period: ${bp} (${H.ymd(st)} to ${H.ymd(en - 1)}), ${left} days left.`);
    if (d.budget) L.push(`Overall: ${money(spent)} of ${money(d.budget)} (${Math.round((spent / d.budget) * 100)}%) · ${spent > d.budget ? 'over by ' + money(spent - d.budget) : money(d.budget - spent) + ' left' + (left > 0 ? `, about ${money((d.budget - spent) / left)} a day` : '')}.`);
    else L.push(`No overall budget set. Spent ${money(spent)} so far.`);
    const mR = F.sumRange(d, 'month'), safe = H.tryf(() => F.safeTodayOf(d, mR.s, mR.e), null);
    if (safe && safe.val != null) L.push(`Safe to spend today: ${money(safe.val)} (income ${money(safe.income)}, fixed costs ${money(safe.fixedForPeriod)}, spent ${money(safe.variableSpent)}).`);
    const caps = H.tryf(() => F.catCapUsage(d), []);
    if (caps.length) L.push('\n## Category budgets\n' + table(caps.map(x => `${H.catLabel(x.id)}: ${money(x.spent)} of ${money(x.limit)} (${Math.round(x.pct)}%)${x.spent > x.limit ? ' — over by ' + money(x.spent - x.limit) : ' — ' + money(x.limit - x.spent) + ' left'}`)));
    else L.push('\nNo category budgets set.');
    const th = H.tryf(() => F.computeThresholdAlerts(d), []);
    if (th.length) L.push('\n## Threshold rules crossed\n' + table(th.map(x => `${x.label}: ${money(x.spent)}, ${money(x.over)} over`)));
    return L.join('\n');
  });

tool('accounts', 'Accounts',
  'Bank, cash, wallet and savings accounts with their current balances (from opening balances and every entry, as in the app). ' +
  'Name one account to also see its latest entries.',
  { account: { type: 'string', description: 'Account name or id for details.' }, recent: { type: 'integer', minimum: 1, maximum: 100, description: 'Entries to show for that account (default 15).' } }, [],
  (H, a) => {
    const { F, d, money } = H, exps = d.expenses || [];
    const rows = (d.accounts || []).map(x => ({ x, bal: F.ab(x, exps, d.openingBalances), last: exps.filter(e => e.accountId === x.id).reduce((m, e) => Math.max(m, e.date), 0) }));
    if (a.account) {
      const ac = matchName(d.accounts || [], a.account, x => x.name || '');
      if (!ac) return `No account matches "${a.account}". Accounts: ${(d.accounts || []).map(x => x.name).join(', ')}`;
      const r = rows.find(y => y.x.id === ac.id), list = exps.filter(e => e.accountId === ac.id && !e.archived).sort((p, q) => q.date - p.date).slice(0, a.recent || 15);
      return `# ${ac.emoji || ''} ${ac.name} (${ac.type})\nBalance ${money(r.bal)}\n\n## Latest entries\n` + (list.map(e => txLine(H, e)).join('\n') || 'None.');
    }
    const liquid = rows.filter(r => F.RECONCILABLE_TYPES.has(r.x.type)).reduce((s, r) => s + r.bal, 0);
    return ['# Accounts', table(rows.sort((p, q) => q.bal - p.bal).map(r => `${r.x.emoji || ''} ${r.x.name} (${r.x.type}${r.x.id ? ', id ' + r.x.id : ''}): ${money(r.bal)} · last entry ${H.ymd(r.last)}`)),
      `\nTotal in bank, cash and savings accounts: ${money(liquid)}.`].join('\n');
  });

tool('credit_cards', 'Credit cards',
  'Every card: statement and due dates, last statement amount, what is still owed and when, spend in the current cycle, ' +
  'limit and utilisation, cashback this cycle, and whether a bill is overdue.',
  { card: { type: 'string', description: 'Card name, last 4 digits or id for its latest entries.' } }, [],
  (H, a) => {
    const { F, d, money } = H, exps = d.expenses || [], cards = d.cards || [];
    if (!cards.length) return 'No cards added in the app.';
    const one = a.card ? matchName(cards, a.card, x => (x.name || '') + ' ' + (x.last4 || '')) : null;
    if (a.card && !one) return `No card matches "${a.card}". Cards: ${cards.map(x => x.name).join(', ')}`;
    const L = ['# Cards'];
    let owed = 0;
    for (const c of one ? [one] : cards) {
      const head = `## ${c.name}${c.last4 ? ' ··' + c.last4 : ''} (${c.type}${c.bankName ? ', ' + c.bankName : ''})`;
      if (c.type !== 'credit') { L.push(head, `Spent this month: ${money(F.sumSpend(exps.filter(e => e.cardId === c.id), F.sumRange(d, 'month').s, Infinity).spent)}`); continue; }
      const cy = F.cc(c, exps); owed += cy.outstanding;
      const used = cy.outstanding + cy.currentSpend, cb = H.tryf(() => F.cbSummary(c, exps, cy.lastClose, cy.nextClose), null);
      L.push(head, table([
        `Statement day ${c.statementDay || 1}, due day ${c.dueDay || 15}. Last statement closed ${H.ymd(cy.lastClose)}: ${money(cy.lastStmt)}.`,
        cy.outstanding > 0 ? `Still to pay: ${money(cy.outstanding)} by ${H.ymd(cy.dueDate)} (${cy.overdue ? 'OVERDUE' : cy.daysUntilDue + ' days'}).` : (cy.isPaid ? 'Last bill paid in full.' : 'Nothing due.'),
        `This cycle (to ${H.ymd(cy.nextClose - 1)}): ${money(cy.currentSpend)} spent.`,
        c.limit ? `Limit ${money(c.limit)} · used ${money(used)} (${Math.round((used / c.limit) * 100)}%) · available ${money(Math.max(0, c.limit - used))}.` : null,
        cb && cb.total ? `Cashback this cycle: ${money(cb.total)}.` : null,
      ].filter(Boolean)));
      if (one) L.push('\nLatest entries:\n' + exps.filter(e => e.cardId === c.id).sort((p, q) => q.date - p.date).slice(0, 15).map(e => txLine(H, e)).join('\n'));
    }
    if (!one) L.push(`\nTotal owed on credit cards: ${money(owed)}.`);
    return L.join('\n');
  });

tool('upcoming_payments', 'Upcoming payments',
  'Money in and out over the next N days: recurring expenses, bills, planned expenses, SIPs, credit card bills, loan EMIs and expected salary, ' +
  'plus a cash-flow forecast of the bank balance (lowest point and safe spend per day).',
  { days: { type: 'integer', minimum: 1, maximum: 120, description: 'Look-ahead in days (default 30).' } }, [],
  (H, a) => {
    const { F, d, money } = H, days = a.days || 30;
    const ev = F.sumUpcoming(d, days), fc = H.tryf(() => F.buildForecast(d, days), null);
    const L = [`# Next ${days} days`];
    L.push(ev.length ? table(ev.map(x => `${H.ymd(x.ts)} · ${x.label}: ${H.signed(x.amt)} (${x.view})`)) : 'Nothing scheduled.');
    const out = ev.filter(x => x.amt < 0).reduce((s, x) => s - x.amt, 0), inn = ev.filter(x => x.amt > 0).reduce((s, x) => s + x.amt, 0);
    L.push(`\nGoing out ${money(out)} · coming in ${money(inn)}.`);
    if (fc) L.push(`\n## Cash-flow forecast\nBank and cash now ${money(fc.startBal)}; daily spend so far about ${money(fc.burn)}. Lowest point ${money(fc.minBal)} on ${H.ymd(fc.minTs)}; ` +
      `after ${days} days ${money(fc.endBal)}.${fc.firstBelow ? ` Falls below your alert level (${money(fc.threshold)}) on ${H.ymd(fc.firstBelow.ts)}.` : ''} Safe to spend about ${money(fc.safePerDay)} a day.`);
    return L.join('\n');
  });

const FREQ_PER_MONTH = { daily: 30.44, weekly: 4.345, biweekly: 2.17, monthly: 1, quarterly: 1 / 3, halfyearly: 1 / 6, yearly: 1 / 12 };
tool('recurring_and_bills', 'Recurring and bills',
  'Subscriptions and other recurring expenses (amount, frequency, next date, monthly and yearly cost) and bills (due day, next due date, autopay, last paid).',
  { include_stopped: { type: 'boolean', description: 'Also list stopped recurring items. Default false.' } }, [],
  (H, a) => {
    const { F, d, money } = H, L = ['# Recurring and bills'];
    const rec = (d.recurring || []).filter(r => a.include_stopped || !r.stopped);
    let mo = 0;
    L.push('## Recurring');
    L.push(rec.length ? table(rec.map(r => {
      const m = (r.amount || 0) * (FREQ_PER_MONTH[r.frequency] || 1); if (!r.stopped) mo += m;
      return `${r.merchant || r.note || H.catLabel(r.category)}: ${money(r.amount)} ${r.frequency || ''} · ${H.catLabel(r.category)} · next ${H.ymd(r.nextDate)}${r.stopped ? ' · STOPPED' : ''} · ${H.where(r) || ''}`;
    })) : 'None.');
    if (mo) L.push(`Recurring total about ${money(mo)} a month (${money(mo * 12)} a year).`);
    const bills = H.tryf(() => F.bdue(d.bills || [], d.expenses || [], 400), []);
    L.push('\n## Bills');
    L.push(bills.length ? table(bills.map(b => `${b.name}: ${money(b.amount)} · due day ${b.dueDay} · next ${H.ymd(b.nextDue)} (${b.daysLeft} days)${b.autopay ? ' · autopay' : ''}${b.lastPaidDate ? ' · last paid ' + H.ymd(b.lastPaidDate) : ''}`)) : 'None.');
    return L.join('\n');
  });

tool('loans', 'Loans',
  'Loans the user has taken (home, vehicle, personal, card EMI, overdraft, outstanding-balance, from friends) and money lent out through the Loan Tracker: ' +
  'outstanding, rate, EMI, next due date, months and interest left, overdue instalments; plus loan against securities. Name a loan to see its next instalments.',
  { loan: { type: 'string', description: 'Lender, purpose or id for the schedule of one loan.' }, include_closed: { type: 'boolean' } }, [],
  (H, a) => {
    const { F, d, money } = H, K = F.LOAN_KINDS, all = d.loanTracker || [];
    const describe = (Lx, st) => {
      const k = K[Lx.kind] || { l: 'Loan', e: '🏦' };
      return `${k.e} ${Lx.lender || k.l}${Lx.purpose ? ' · ' + Lx.purpose : ''} (${k.l}${Lx.direction === 'lent' ? ', lent out' : ''}, id ${Lx.id}): ` +
        (st.closed ? 'closed' : `outstanding ${money(st.outstanding)} at ${F.lnCurRate(Lx) || 0}%` +
          (st.next ? ` · EMI ${money(st.next.emi)} next on ${H.ymd(st.next.due)} · ${st.remainingN} left` : st.monthlyInt ? ` · interest about ${money(st.monthlyInt)} a month` : '') +
          (st.interestLeft ? ` · interest still to pay ${money(st.interestLeft)}` : '') +
          (st.overdue && st.overdue.length ? ` · ${st.overdue.length} OVERDUE` : '') +
          (Lx.principal ? ` · of ${money(Lx.principal)} ${Lx.direction === 'lent' ? 'lent' : 'borrowed'}, ${Math.round(st.progress || 0)}% repaid` : ''));
    };
    if (a.loan) {
      const Lx = matchName(all, a.loan, x => `${x.lender || ''} ${x.purpose || ''}`);
      if (!Lx) return `No loan matches "${a.loan}".`;
      const st = F.loanState(Lx);
      const rows = (st.unpaid || []).slice(0, 12).map(r => `#${r.n} ${H.ymd(r.due)}: ${money(r.emi)} (interest ${money(r.interest)}, principal ${money(r.principal)}) → balance ${money(r.balance)}`);
      return `# ${describe(Lx, st)}\n\n## Next instalments\n${rows.length ? table(rows) : 'No fixed schedule.'}`;
    }
    const L = ['# Loans'];
    const items = all.map(Lx => ({ Lx, st: H.tryf(() => F.loanState(Lx), null) })).filter(x => x.st && (a.include_closed || !x.st.closed));
    const owe = items.filter(x => x.Lx.direction !== 'lent'), lent = items.filter(x => x.Lx.direction === 'lent');
    L.push('## Borrowed'); L.push(owe.length ? table(owe.map(x => describe(x.Lx, x.st))) : 'None.');
    if (lent.length) { L.push('\n## Lent out'); L.push(table(lent.map(x => describe(x.Lx, x.st)))); }
    const las = d.las || {};
    if (+las.loan > 0) { const pl = (las.holdings || []).reduce((s, h) => s + (+h.value || 0), 0); L.push(`\n## Loan against securities\n${money(las.loan)} at ${las.rate || 0}% · pledged ${money(pl)}${pl ? ` · LTV ${Math.round((las.loan / pl) * 100)}% (limit ${las.ltv || 45}%)` : ''}`); }
    const S = H.tryf(() => F.LnSummary(d), null);
    if (S) L.push(`\nTotal outstanding ${money(S.outstanding)} · EMIs in the next 30 days ${money(S.upcoming)} · overdue instalments ${S.overdueN}${S.toReceive ? ' · to get back ' + money(S.toReceive) : ''}.`);
    const debts = H.tryf(() => F.lnDebts(d), []);
    if (debts.length) {
      const minSum = debts.reduce((s, x) => s + x.min, 0);
      const sim = H.tryf(() => F.simulatePayoff(debts.map(x => ({ ...x })), minSum, 'avalanche'), null);
      if (sim && !sim.infeasible && sim.months) L.push(`Paying ${money(minSum)} a month (the current EMIs and minimums): debt-free in about ${sim.months} months, about ${money(sim.interest)} more in interest.`);
    }
    return L.join('\n');
  });

tool('lending_diary', 'Lending diary',
  'People the user has lent money to or borrowed from (Lending diary): who owes whom and how much. Name a person to see every entry.',
  { person: { type: 'string', description: 'Person name or id.' }, include_settled: { type: 'boolean' } }, [],
  (H, a) => {
    const { d, money } = H, ppl = d.ledger || [];
    if (!ppl.length) return 'The lending diary is empty.';
    const bal = p => (p.entries || []).reduce((s, e) => s + ((e.kind === 'gave' || e.kind === 'repaid') ? (+e.amount || 0) : -(+e.amount || 0)), 0);
    if (a.person) {
      const p = matchName(ppl, a.person, x => x.name || '');
      if (!p) return `No one called "${a.person}". People: ${ppl.map(x => x.name).join(', ')}`;
      const b = bal(p);
      return `# ${p.name}\n${b > 0 ? `Owes you ${money(b)}` : b < 0 ? `You owe ${money(-b)}` : 'Settled'}\n\n` +
        table((p.entries || []).slice().sort((x, y) => (y.date || 0) - (x.date || 0)).map(e => `${H.ymd(e.date)} ${e.kind}: ${money(e.amount)}${e.note ? ' · ' + e.note : ''}`));
    }
    const rows = ppl.map(p => ({ p, b: Math.round(bal(p) * 100) / 100 })).filter(x => a.include_settled || Math.abs(x.b) > 0.004).sort((x, y) => y.b - x.b);
    const owed = rows.filter(x => x.b > 0).reduce((s, x) => s + x.b, 0), owe = rows.filter(x => x.b < 0).reduce((s, x) => s - x.b, 0);
    return ['# Lending diary', table(rows.map(x => `${x.p.name}: ${x.b > 0 ? 'owes you ' + money(x.b) : x.b < 0 ? 'you owe ' + money(-x.b) : 'settled'}`)),
      `\nOwed to you ${money(owed)} · you owe ${money(owe)}.`].join('\n');
  });

tool('goals_and_savings', 'Goals and savings',
  'Savings and debt goals (target, saved, % done, monthly contribution, deadline and whether it is on track), savings pots with balances, ' +
  'and the emergency fund: liquid money and how many months of spending it covers.', {}, [],
  (H) => {
    const { F, d, money } = H, L = ['# Goals and savings'], exps = d.expenses || [];
    const goals = d.goals || [];
    L.push('## Goals');
    L.push(goals.length ? table(goals.map(g => {
      const tg = +g.target || 0, sv = +g.currentBalance || 0, need = Math.max(0, tg - sv);
      let pace = '';
      if (g.deadline && need > 0) {
        const mLeft = Math.max(0, (g.deadline - Date.now()) / (30.44 * DAY)), per = mLeft > 0 ? need / mLeft : need;
        const track = g.monthlyContribution ? (g.monthlyContribution >= per ? ' (on track)' : ' (behind)') : '';
        pace = ` · needs ${money(per)} a month to hit ${H.ymd(g.deadline)}${track}`;
      }
      return `${g.emoji || ''} ${g.name} (${g.kind || 'save'}): ${money(sv)} of ${money(tg)} (${tg ? Math.round((sv / tg) * 100) : 0}%)${g.monthlyContribution ? ' · puts in ' + money(g.monthlyContribution) + ' a month' : ''}${pace}`;
    })) : 'None.');
    const pots = d.savingsPots || [];
    if (pots.length) {
      L.push('\n## Savings pots');
      L.push(table(pots.map(p => { const b = H.tryf(() => F.savPotBal(p, exps), p.opening || 0); return `${p.emoji || ''} ${p.name}: ${money(b)}${p.target ? ` of ${money(p.target)} (${Math.round((b / p.target) * 100)}%)` : ''}`; })));
    }
    const plans = H.tryf(() => F.savPlanActive(d), []);
    if (plans.length) {
      L.push('\n## Recurring savings');
      L.push(table(plans.map(p => `${(F.savPotOf(d, p.potId) || {}).name || 'Deleted pot'}: ${money(p.amount)} ${p.freq} · next ${H.ymd(p.nextDate)}`)));
    }
    const split = H.tryf(() => F.savAutoOf(d).split, { rows: [] });
    if (split.rows.length) {
      L.push(`\n## Salary split (${split.on ? 'asked when salary is logged' : 'off'})`);
      L.push(table(split.rows.map(r => `${(F.savPotOf(d, r.potId) || {}).name || 'Deleted pot'}: ${r.mode === 'pct' ? r.value + '% of salary' : money(r.value)}`)));
    }
    const ef = H.tryf(() => F.sumEfund(d), null);
    if (ef) L.push(`\n## Emergency fund\nLiquid money ${money(ef.liquid)}${ef.months != null ? ` covers ${ef.months.toFixed(1)} months of spending` : ''} (goal ${ef.goal} months).`);
    return L.join('\n');
  });

tool('investments', 'Investments',
  'Investments (mutual funds, stocks, FDs, NPS, gold…): invested, current value, gain and return, SIPs, FD maturity; totals by type.', {}, [],
  (H) => {
    const { F, d, money } = H, inv = d.investments || [];
    if (!inv.length) return 'No investments added in the app.';
    const byType = {}; let ti = 0, tc = 0;
    const rows = inv.map(iv => {
      const cur = F.invCurrent(iv), put = +iv.invested || 0, tp = F.invType(iv.type) || {};
      ti += put; tc += cur; const t = (byType[tp.label || iv.type] = byType[tp.label || iv.type] || { i: 0, c: 0 }); t.i += put; t.c += cur;
      return `${tp.emoji || ''} ${iv.name} (${tp.label || iv.type}): invested ${money(put)} · now ${money(cur)} · ${H.signed(cur - put)}${put ? ` (${((cur / put - 1) * 100).toFixed(1)}%)` : ''}` +
        `${iv.sip && iv.sip.enabled ? ` · SIP ${money(iv.sip.amount)} on day ${iv.sip.day}` : ''}${iv.maturityDate ? ' · matures ' + H.ymd(iv.maturityDate) : ''}${iv.rate ? ` · ${iv.rate}%` : ''}`;
    });
    return ['# Investments', table(rows), '\n## By type', table(Object.entries(byType).map(([k, v]) => `${k}: ${money(v.c)} (invested ${money(v.i)}, ${H.signed(v.c - v.i)})`)),
      `\nTotal: invested ${money(ti)} · now ${money(tc)} · ${H.signed(tc - ti)}${ti ? ` (${((tc / ti - 1) * 100).toFixed(1)}%)` : ''}.`].join('\n');
  });

tool('net_worth', 'Net worth',
  'Net worth today, itemised: accounts, investments and money lent out as assets; credit card dues and loans as liabilities. ' +
  'Also the quarterly net-worth history the user has saved in the app.', {}, [],
  (H) => {
    const { F, d, money } = H, nw = F.nwPrefill(d);
    const A = nw.assets.reduce((s, x) => s + x.amount, 0), Lb = nw.liabilities.reduce((s, x) => s + x.amount, 0);
    const L = [`# Net worth: ${money(A - Lb)}`, `Assets ${money(A)} · liabilities ${money(Lb)}`,
      '\n## Assets', table(nw.assets.sort((p, q) => q.amount - p.amount).map(x => `${x.label}: ${money(x.amount)}`)) || 'None.',
      '\n## Liabilities', nw.liabilities.length ? table(nw.liabilities.sort((p, q) => q.amount - p.amount).map(x => `${x.label}: ${money(x.amount)}`)) : 'None.'];
    const ser = H.tryf(() => F.nwSeries(d.netWorthSnapshots || []), []);
    if (ser.length) L.push('\n## Saved quarterly snapshots', table(ser.map(x => `${x.full}: ${money(x.value)}`)));
    return L.join('\n');
  });

tool('money_playbook', 'Money playbook',
  'Personal-finance check-up on the user\'s own averages (savings rate, emergency fund, EMIs, debt against net worth, costly loans, life and health cover, investing, goals), ' +
  'with what to do first. Name a calculator to get its answer, for example tax (old or new regime), home, rentbuy, car, life, efund, debt. Values typed in the app are used.',
  { calculator: { type: 'string', description: 'Calculator id. Leave out for the check-up and the list of ids.' },
    chapter: { type: 'string', description: 'Chapter id for its lessons, mistakes, steps and the user\'s own numbers, for example debt, tax, goals, mf.' } }, [],
  (H, a) => {
    const { F, d } = H, T = F.MG_T;
    if (a.calculator) {
      const id = Object.keys(T).find(k => k === a.calculator.toLowerCase().trim());
      if (!id) return `No calculator "${a.calculator}". Use one of: ${Object.keys(T).join(', ')}.`;
      const R = F.mgRun(id, d), L = [`# ${T[id].l}`, `${R.lab}: ${R.val}`, R.say || '', '\n## Numbers used',
        table(T[id].in.filter(x => x[2] !== 'pair' && (x[2] !== 'tick' || R.v[x[0]] === 'y')).map(x => `${x[1]}: ${R.v[x[0]]}${x[2] === '%' ? '%' : ''}${R.live[x[0]] ? ' (from the app)' : ''}`))];
      if ((R.rules || []).length) L.push('\n## Rules', table(R.rules.map(r => `${r[0] ? 'Pass' : 'FAIL'}: ${r[1]} (${r[2]})`)));
      if (R.table) L.push('\n## Compare', table(R.table.rows.map(r => r.map((x, i) => (i ? `${R.table.head[i]} ${x[0]}` : x)).join(' · '))));
      if ((R.rows || []).length) L.push('\n## Details', table(R.rows.map(r => [r[0] + (r[1] ? ': ' + r[1] : ''), r[2]].filter(Boolean).join(' · '))));
      return L.join('\n');
    }
    if (a.chapter) {
      const x = F.mgCh(a.chapter.toLowerCase().trim());
      if (!x) return `No chapter "${a.chapter}". Use one of: ${F.MG_CH.map(q => `${q.id} (${q.l})`).join(', ')}.`;
      const say = F.mgChSay(d, x);
      return [`# ${x.l}`, x.big, say ? `The user: ${say}` : '', '\n## Summary', F.MG_SUM[x.id].join('\n\n'), '\n## Lessons', table(x.les.map(l => `${l[0]}. ${l[1]}`)), '\n## Mistakes', table(x.no), '\n## Steps', table(x.do.map(q => q[0]))].join('\n');
    }
    const C = F.mgCheck(d);
    return [`# Money check-up: ${C.good} of ${C.n} good`, table(C.items.map(x => `${F.MG_ST[x.st][0]} · ${x.l}: ${x.val} (rule: ${x.rule}). ${x.say}`)),
      '\n## In this order', table(F.mgSteps(d, C).map((s, i) => `${i + 1}. ${s.l}${s.done ? ' (done)' : s.now ? ' (do this now)' : ''}`)),
      `\nCalculators: ${Object.keys(T).join(', ')}.`, `Chapters: ${F.MG_CH.map(q => q.id).join(', ')}.`].join('\n');
  });

tool('threads', 'Threads',
  'Threads group entries around one topic (a trip, a car, a pregnancy…). Lists threads with spent against budget and entry counts; ' +
  'name one to see its entries and notes.',
  { thread: { type: 'string', description: 'Thread name or id.' }, include_archived: { type: 'boolean' } }, [],
  (H, a) => {
    const { d, money } = H, ths = d.threads || [], exps = d.expenses || [];
    if (!ths.length) return 'No threads yet.';
    const stats = th => { const es = exps.filter(e => e.threadId === th.id); return { es, spent: es.filter(e => e.type === 'expense').reduce((s, e) => s + H.net(e), 0), inc: es.filter(e => e.type === 'income').reduce((s, e) => s + e.amount, 0) }; };
    if (a.thread) {
      const th = matchName(ths, a.thread, x => x.name || '');
      if (!th) return `No thread matches "${a.thread}".`;
      const s = stats(th);
      const notes = (th.notes || []).slice(0, 20).map(n => `${H.ymd(n.createdAt)}: ${String(n.text || '').slice(0, 200)}`);
      return `# ${th.emoji || ''} ${th.name}\nSpent ${money(s.spent)}${th.budget ? ` of ${money(th.budget)} budget` : ''}${s.inc ? ` · income ${money(s.inc)}` : ''} · ${s.es.length} entries\n\n## Entries\n` +
        (s.es.sort((p, q) => q.date - p.date).slice(0, 50).map(e => txLine(H, e)).join('\n') || 'None.') + (notes.length ? '\n\n## Notes\n' + table(notes) : '');
    }
    return ['# Threads', table(ths.filter(t => a.include_archived || !t.archived).map(th => {
      const s = stats(th);
      return `${th.emoji || ''} ${th.name}: spent ${money(s.spent)}${th.budget ? ` of ${money(th.budget)}${s.spent > th.budget ? ' (OVER BUDGET)' : ''}` : ''}${s.inc ? ` · income ${money(s.inc)}` : ''} · ${s.es.length} entries${th.archived ? ' · archived' : ''}`;
    }))].join('\n');
  });

tool('financial_health', 'Financial health',
  'Health check for this month: savings rate, needs ratio, wants ratio, subscription drag and debt-to-income against targets, ' +
  'categories running above their 3-month average, top merchants, logging streaks and recent wins.', {}, [],
  (H) => {
    const { F, d, money } = H, hm = F.healthMetrics(d), n = new Date();
    const L = [`# Financial health: ${hm.score} of ${hm.metrics.length} on target`,
      table(hm.metrics.map(m => `${m.label}: ${m.current} (${m.desc}) ${m.good ? '✓' : '✗'}`))];
    const ms = H.tryf(() => F.buildMonthStats(d, n.getFullYear(), n.getMonth()), null);
    if (ms && ms.anomalies.length) L.push('\n## Above the 3-month average', table(ms.anomalies.slice(0, 5).map(x => `${x.cat}: ${money(x.now)} vs ${money(x.avg)} average`)));
    if (ms && ms.topMerch.length) L.push('\n## Top merchants this month', table(ms.topMerch.map(([k, v]) => `${k}: ${money(v)}`)));
    const st = F.calcStreaks(d.expenses || []);
    L.push(`\nLogging streak ${st.current} days (longest ${st.longest}) · ${st.noSpendThisMonth} no-spend days this month.`);
    const S = H.tryf(() => F.sumBuild(d, 'month'), null), wins = S ? H.tryf(() => F.sumWins(d, S), []) : [];
    if (wins.length) L.push('\n## Wins', table(wins.map(w => w.t)));
    return L.join('\n');
  });

tool('categories', 'Categories',
  'Every expense and income category the user can use (built-in and custom) with ids, names, subcategories and needs-vs-wants. ' +
  'Use the ids or names as filters in other tools.',
  { kind: { type: 'string', enum: ['expense', 'income', 'all'], description: 'Default all.' } }, [],
  (H, a) => {
    const k = a.kind || 'all';
    const rows = allCategories(H).filter(c => k === 'all' || c.kind === k);
    return '# Categories\n' + table(rows.map(c => `${c.emoji || ''} ${c.label} (id ${c.id}, ${c.kind}${c.custom ? ', custom' : ''}${c.kind === 'expense' ? ', ' + (H.tryf(() => H.F.catNW(c.id), '') || '') : ''})${c.subs && c.subs.length ? ': ' + c.subs.join(', ') : ''}`));
  });

const HIDE = new Set(['statementFiles', 'expensePhotos', 'ledgerPhotos', 'lasPhotos', 'threadFiles', 'loanDocFiles', 'payslipFiles', 'loading']);
tool('data_section', 'Raw data',
  'Raw JSON of one part of the user\'s data, for anything the other tools do not cover (groceries, price watch, planner, Zerodha journal, salary tracker…). ' +
  'Call with no section to list the sections and their sizes. Lists are paged.',
  { section: { type: 'string', description: 'Top-level key, e.g. groceryPlan, priceWatch, calculators, zjournal, incomeTracker.' }, ...pageProps }, [],
  (H, a) => {
    const { d } = H, keys = Object.keys(d).filter(k => !HIDE.has(k));
    if (!a.section) return '# Data sections\n' + table(keys.map(k => { const v = d[k]; return `${k}: ${Array.isArray(v) ? v.length + ' items' : v && typeof v === 'object' ? Object.keys(v).length + ' keys' : JSON.stringify(v)}`; }));
    if (!keys.includes(a.section)) return `No section "${a.section}". Sections: ${keys.join(', ')}`;
    const v = d[a.section];
    if (Array.isArray(v)) { const { off, lim } = page(a); return '```json\n' + JSON.stringify(v.slice(off, off + lim), null, 1) + '\n```' + more(v.length, off, lim); }
    return '```json\n' + JSON.stringify(v, null, 1) + '\n```';
  });

tool('data_info', 'About the data',
  'Which backup file the server is reading, when it was exported, the currency and month start day, and how many items each part holds. ' +
  'Use it when numbers look stale: the data is only as fresh as the last backup.', {}, [],
  (H, a, rt) => {
    const { d } = H, info = rt.info(), exps = d.expenses || [];
    const last = exps.reduce((m, e) => Math.max(m, e.date || 0), 0), first = exps.reduce((m, e) => Math.min(m, e.date || Infinity), Infinity);
    return ['# Data source', table([
      `File: ${info.file}`, `Exported: ${info.exportedAt || 'unknown'} (backup format ${info.version || '?'})`,
      `Currency ${d.currency || '₹'} · month starts on day ${d.monthStartDay || 1}`,
      `${exps.length} entries from ${H.ymd(first === Infinity ? 0 : first)} to ${H.ymd(last)}`,
      `${(d.accounts || []).length} accounts · ${(d.cards || []).length} cards · ${(d.recurring || []).length} recurring · ${(d.bills || []).length} bills · ` +
      `${(d.loanTracker || []).length} loans · ${(d.investments || []).length} investments · ${(d.goals || []).length} goals · ${(d.threads || []).length} threads`,
    ]), '\nRead-only: to change anything, use the app, then download a fresh backup (Settings → Backup) or turn on scheduled auto-download.'].join('\n');
  });

// ---------- dispatch ----------
const ANNOTATIONS = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

function listTools() {
  return TOOLS.map(t => ({ name: t.name, title: t.title, description: t.description, inputSchema: t.inputSchema, annotations: { title: t.title, ...ANNOTATIONS } }));
}

function callTool(rt, name, args) {
  const t = TOOLS.find(x => x.name === name);
  if (!t) return { isError: true, content: [{ type: 'text', text: `Unknown tool: ${name}` }] };
  try {
    const a = {};
    for (const [k, v] of Object.entries(args && typeof args === 'object' ? args : {})) if (v !== null && v !== undefined && v !== '') a[k] = v;
    for (const k of Object.keys(a)) if (!(k in t.inputSchema.properties)) throw new Error(`Unknown argument "${k}" for ${name}.`);
    let text = String(t.run(mk(rt), a, rt));
    if (text.length > MAX_TEXT) text = text.slice(0, MAX_TEXT) + '\n… (cut short: narrow the period or use limit/next)';
    return { content: [{ type: 'text', text }] };
  } catch (e) {
    return { isError: true, content: [{ type: 'text', text: `Error in ${name}: ${e.message}` }] };
  }
}

module.exports = { listTools, callTool, TOOLS };
