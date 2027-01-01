// MCP server tests: start mcp/server.js on a demo backup and talk to it over stdio and HTTP,
// as Claude would. No browser needed. Run with `npm test` (after the app tests) or `node tests/mcp.js`.
'use strict';
const { spawn } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const assert = require('assert/strict');
const { sampleBackup } = require('../mcp/sample-backup');

const SERVER = path.resolve(__dirname, '../mcp/server.js');
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'etp-mcp-'));
const file = path.join(dir, 'expense-tracker-backup-2026-01-01.json');
fs.writeFileSync(file, JSON.stringify(sampleBackup()));

const tests = [];
const test = (name, fn) => tests.push({ name, fn });

// A stdio client: newline-delimited JSON-RPC.
function stdio(args) {
  const p = spawn(process.execPath, [SERVER, ...args], { stdio: ['pipe', 'pipe', 'pipe'] });
  let buf = '', id = 0;
  const waiting = new Map();
  p.stdout.on('data', c => {
    buf += c;
    let nl;
    while ((nl = buf.indexOf('\n')) >= 0) {
      const msg = JSON.parse(buf.slice(0, nl)); buf = buf.slice(nl + 1);
      const w = waiting.get(msg.id); if (w) { waiting.delete(msg.id); w(msg); }
    }
  });
  const rpc = (method, params) => new Promise((res, rej) => {
    const myId = ++id; waiting.set(myId, res);
    setTimeout(() => { if (waiting.has(myId)) rej(new Error('timeout: ' + method)); }, 15000);
    p.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: myId, method, params }) + '\n');
  });
  const note = method => p.stdin.write(JSON.stringify({ jsonrpc: '2.0', method }) + '\n');
  const call = async (name, args = {}) => { const r = await rpc('tools/call', { name, arguments: args }); return r.result; };
  return { p, rpc, note, call, close: () => p.kill() };
}

function httpServer(args) {
  return new Promise((res, rej) => {
    const p = spawn(process.execPath, [SERVER, ...args], { stdio: ['ignore', 'ignore', 'pipe'] });
    let err = '';
    p.stderr.on('data', c => { err += c; const m = err.match(/ready on (http:\/\/\S+)\/mcp/); if (m) res({ p, base: m[1] }); });
    p.on('exit', code => rej(new Error('server exited ' + code + ': ' + err)));
  });
}
const post = (url, body, headers = {}) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...headers }, body: JSON.stringify(body) });

test('stdio: initialize, list tools and prompts', async () => {
  const c = stdio(['--data', file]);
  try {
    const init = await c.rpc('initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 't', version: '1' } });
    assert.equal(init.result.protocolVersion, '2025-06-18');
    assert.equal(init.result.serverInfo.name, 'expense-tracker-pro');
    assert.ok(init.result.capabilities.tools);
    assert.match(init.result.instructions, /finance_overview/);
    c.note('notifications/initialized');
    const old = await c.rpc('initialize', { protocolVersion: '1999-01-01' });
    assert.equal(old.result.protocolVersion, '2025-11-25', 'unknown version gets the latest');
    const { tools } = (await c.rpc('tools/list')).result;
    const names = tools.map(t => t.name);
    for (const n of ['finance_overview', 'transactions', 'spending_breakdown', 'monthly_trend', 'budgets', 'accounts', 'credit_cards',
      'upcoming_payments', 'recurring_and_bills', 'loans', 'lending_diary', 'goals_and_savings', 'investments', 'net_worth', 'money_playbook',
      'threads', 'financial_health', 'categories', 'data_section', 'data_info']) assert.ok(names.includes(n), n);
    for (const t of tools) { assert.equal(t.inputSchema.type, 'object', t.name); assert.equal(t.annotations.readOnlyHint, true, t.name); assert.ok(t.description.length > 40, t.name); }
    const { prompts } = (await c.rpc('prompts/list')).result;
    assert.ok(prompts.some(p => p.name === 'monthly_review'));
    const pg = (await c.rpc('prompts/get', { name: 'monthly_review', arguments: { month: '2026-11' } })).result;
    assert.match(pg.messages[0].content.text, /2026-11/);
    assert.equal((await c.rpc('nope/nothing')).error.code, -32601);
    assert.deepEqual((await c.rpc('ping')).result, {});
  } finally { c.close(); }
});

test('stdio: every tool answers with the app\'s numbers', async () => {
  const c = stdio(['--data', file]);
  try {
    await c.rpc('initialize', { protocolVersion: '2025-06-18' });
    const text = async (n, a) => { const r = await c.call(n, a); assert.ok(!r.isError, n + ': ' + r.content[0].text); return r.content[0].text; };
    let t = await text('finance_overview');
    assert.match(t, /Spent ₹/); assert.match(t, /Top categories/); assert.match(t, /Net worth/);
    t = await text('accounts');
    assert.match(t, /HDFC Savings .*₹/); assert.match(t, /Total in bank, cash and savings accounts: ₹/);
    t = await text('transactions', { query: 'amazon', account: 'millennia' });
    assert.match(t, /^3 match/m); assert.match(t, /₹15,000/);
    t = await text('transactions', { category: 'Grocery', limit: 2 });
    assert.match(t, /BigBasket/); assert.match(t, /next: "2"/);
    t = await text('transactions', { category: 'Grocery', limit: 2, next: '2', month: null });
    assert.match(t, /Showing 3–3 of 3/);
    t = await text('spending_breakdown', { group_by: 'merchant', period: 'last_month' });
    assert.match(t, /Landlord: ₹18,000/);
    t = await text('credit_cards'); assert.match(t, /HDFC Millennia ··4321/); assert.match(t, /Limit ₹1,50,000/);
    t = await text('loans'); assert.match(t, /ICICI Bank/); assert.match(t, /Lent out/);
    t = await text('loans', { loan: 'icici' }); assert.match(t, /Next instalments/);
    t = await text('budgets'); assert.match(t, /Shopping: .* over by/);
    t = await text('investments'); assert.match(t, /Total: invested ₹3,00,000/);
    t = await text('net_worth'); assert.match(t, /Liabilities/);
    t = await text('money_playbook'); assert.match(t, /Money check-up: \d+ of \d+ good/); assert.match(t, /do this now/);
    t = await text('money_playbook', { calculator: 'tax' }); assert.match(t, /Salary a year/); assert.match(await text('money_playbook', { calculator: 'zzz' }), /Use one of: payday/);
    t = await text('money_playbook', { chapter: 'debt' }); assert.match(t, /Lessons[\s\S]*Mistakes[\s\S]*Steps/); assert.match(await text('money_playbook', { chapter: 'zzz' }), /Use one of: money/);
    t = await text('lending_diary'); assert.match(t, /Anil: owes you ₹3,000/);
    t = await text('goals_and_savings'); assert.match(t, /Goa trip/); assert.match(t, /Emergency fund/);
    t = await text('threads', { thread: 'weekend' }); assert.match(t, /OVER BUDGET|of ₹2,000 budget/);
    for (const n of ['monthly_trend', 'upcoming_payments', 'recurring_and_bills', 'financial_health', 'categories', 'data_section', 'data_info']) await text(n);
    t = await text('data_section', { section: 'cards' }); assert.match(t, /"statementDay": 10/);
    const bad = await c.call('transactions', { bogus: 1 }); assert.equal(bad.isError, true);
    const bad2 = await c.call('transactions', { from: 'yesterday' }); assert.equal(bad2.isError, true);
    const none = await c.call('nope'); assert.equal(none.isError, true);
  } finally { c.close(); }
});

test('stdio: a folder uses the newest backup and picks up a new one', async () => {
  const sub = fs.mkdtempSync(path.join(dir, 'dl-'));
  const a = sampleBackup(); a.accounts[1].opening = 1000;
  fs.writeFileSync(path.join(sub, 'expense-tracker-backup-old.json'), JSON.stringify(a));
  fs.writeFileSync(path.join(sub, 'notes.json'), '{"x":1}');
  const c = stdio(['--data', sub]);
  try {
    await c.rpc('initialize', {});
    let t = (await c.call('accounts', { account: 'cash' })).content[0].text;
    assert.match(t, /Balance −?₹/);
    const before = t;
    const b = sampleBackup(); b.accounts[1].opening = 9000;
    const nf = path.join(sub, 'expense-tracker-backup-new.json');
    fs.writeFileSync(nf, JSON.stringify(b));
    const future = new Date(Date.now() + 5000); fs.utimesSync(nf, future, future);
    t = (await c.call('accounts', { account: 'cash' })).content[0].text;
    assert.notEqual(t, before, 'newer backup read without a restart');
    assert.match((await c.call('data_info')).content[0].text, /backup-new\.json/);
  } finally { c.close(); }
});

test('stdio: a missing file is a tool error, not a crash', async () => {
  const c = stdio(['--data', path.join(dir, 'missing.json')]);
  try {
    await c.rpc('initialize', {});
    const r = await c.call('finance_overview');
    assert.equal(r.isError, true); assert.match(r.content[0].text, /not found/);
  } finally { c.close(); }
});

test('http: token, origin and JSON-RPC over POST /mcp', async () => {
  const { p, base } = await httpServer(['--data', file, '--http', '0', '--token', 's3cret']);
  try {
    const init = { jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } };
    assert.equal((await post(base + '/mcp', init)).status, 401);
    assert.equal((await post(base + '/mcp', init, { authorization: 'Bearer wrong' })).status, 401);
    let r = await post(base + '/mcp', init, { authorization: 'Bearer s3cret' });
    assert.equal(r.status, 200); assert.equal((await r.json()).result.serverInfo.name, 'expense-tracker-pro');
    r = await post(base + '/mcp/s3cret', { jsonrpc: '2.0', id: 2, method: 'tools/call', params: { name: 'net_worth', arguments: {} } });
    assert.equal(r.status, 200); assert.match((await r.json()).result.content[0].text, /Net worth: ₹/);
    r = await post(base + '/mcp/s3cret', { jsonrpc: '2.0', method: 'notifications/initialized' });
    assert.equal(r.status, 202);
    r = await post(base + '/mcp/s3cret', [{ jsonrpc: '2.0', id: 3, method: 'ping' }, { jsonrpc: '2.0', id: 4, method: 'tools/list' }]);
    const batch = await r.json(); assert.equal(batch.length, 2);
    r = await post(base + '/mcp/s3cret', init, { origin: 'https://evil.example' });
    assert.equal(r.status, 403);
    assert.equal((await fetch(base + '/mcp/s3cret')).status, 405);
    assert.equal((await fetch(base + '/health')).status, 200);
  } finally { p.kill(); }
});

test('http: refuses a public address without a token', async () => {
  const p = spawn(process.execPath, [SERVER, '--data', file, '--http', '0', '--host', '0.0.0.0'], { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = ''; p.stderr.on('data', c => { err += c; });
  const code = await new Promise(r => p.on('exit', r));
  assert.equal(code, 2); assert.match(err, /without --token/);
});

(async () => {
  let fail = 0;
  for (const t of tests) {
    try { await t.fn(); console.log('ok   - mcp: ' + t.name); }
    catch (e) { fail++; console.log('FAIL - mcp: ' + t.name + '\n       ' + (e.stack || e).toString().split('\n').slice(0, 4).join('\n       ')); }
  }
  fs.rmSync(dir, { recursive: true, force: true });
  console.log(`\nmcp: ${tests.length - fail} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
})();
