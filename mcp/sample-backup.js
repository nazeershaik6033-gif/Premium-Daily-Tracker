// Writes a small demo backup (made-up data, dates relative to today) so the MCP server can be
// tried without real data:  node mcp/sample-backup.js [out.json]
// The tests (tests/mcp.js) use it too.
'use strict';
const fs = require('fs');

function sampleBackup(now = new Date()) {
  const Y = now.getFullYear(), M = now.getMonth();
  const at = (m, d, h = 12) => new Date(Y, M + m, d, h).getTime();
  let n = 0;
  const x = (type, amount, category, m, d, merchant, more = {}) =>
    ({ id: 'e' + (++n), type, amount, category, date: at(m, d), merchant, currency: '₹', accountId: 'acc_bank', ...more });
  const expenses = [];
  for (const m of [-2, -1, 0]) {
    expenses.push(
      x('income', 95000, 'salary', m, 1, 'Acme Pvt Ltd', { note: 'Monthly salary' }),
      x('expense', 18000, 'bills', m, 2, 'Landlord', { subcategory: 'Rent' }),
      x('expense', 2400 + 300 * (m + 2), 'groceries', m, 3, 'BigBasket'),
      x('expense', 650, 'food', m, 4, 'Swiggy', { cardId: 'card_hdfc', accountId: null }),
      x('expense', 1200, 'transport', m, 5, 'HP Petrol'),
      x('expense', 499, 'subscriptions', m, 6, 'Netflix', { cardId: 'card_hdfc', accountId: null }),
      x('expense', 3500 + 1500 * (m + 2), 'shopping', m, 1, 'Amazon', { cardId: 'card_hdfc', accountId: null }),
      x('expense', 900, 'food', m, 1, 'Cafe Coffee Day', { accountId: 'acc_cash', threadId: 'th_trip' }),
    );
  }
  expenses.push(
    x('transfer-out', 10000, 'transfer', 0, 1, 'To savings', { transferId: 'tr1' }),
    x('transfer-in', 10000, 'transfer', 0, 1, 'From bank', { accountId: 'acc_sav', transferId: 'tr1' }),
    x('card-payment', 5000, 'card_payment', 0, 1, 'HDFC card bill', { cardId: 'card_hdfc' }),
    x('expense', 4200, 'health', -1, 12, 'Apollo Pharmacy', { reimbursable: true }),
  );
  return {
    version: 'v3.2', exportedAt: now.toISOString(), currency: '₹', monthStartDay: 1,
    budget: 45000, budgetPeriod: 'monthly',
    expenses: expenses.sort((a, b) => b.date - a.date),
    accounts: [
      { id: 'acc_bank', name: 'HDFC Savings', type: 'savings', currency: '₹', emoji: '🏦', opening: 50000 },
      { id: 'acc_cash', name: 'Cash', type: 'cash', currency: '₹', emoji: '💵', opening: 3000 },
      { id: 'acc_sav', name: 'Rainy day', type: 'savings', currency: '₹', emoji: '🐖', opening: 20000 },
    ],
    cards: [{ id: 'card_hdfc', name: 'HDFC Millennia', bankName: 'HDFC', type: 'credit', network: 'visa', last4: '4321', statementDay: 10, dueDay: 28, limit: 150000, cashbackPct: 1 }],
    recurring: [{ id: 'r1', merchant: 'Gym', amount: 1500, category: 'gym', frequency: 'monthly', nextDate: at(1, 7), accountId: 'acc_bank', currency: '₹' }],
    bills: [{ id: 'b1', name: 'Electricity', amount: 1800, category: 'bills', dueDay: 18, accountId: 'acc_bank', reminderDays: 3, history: [] }],
    categoryBudgets: { food: { limit: 2500 }, shopping: { limit: 4000 } },
    goals: [{ id: 'g1', kind: 'save', name: 'Goa trip', emoji: '🏖️', target: 60000, currentBalance: 24000, monthlyContribution: 6000, deadline: at(6, 1) }],
    savingsPots: [{ id: 'pot1', name: 'Emergency', emoji: '🛟', target: 300000, opening: 120000 }],
    investments: [
      { id: 'inv1', name: 'Nifty 50 index fund', type: 'mf', invested: 200000, current: 236000, sip: { enabled: true, amount: 10000, day: 10 } },
      { id: 'inv2', name: 'SBI FD', type: 'fd', invested: 100000, rate: 7, startDate: at(-12, 1) },
    ],
    loanTracker: [
      { id: 'ln1', kind: 'vehicle', lender: 'ICICI Bank', purpose: 'Car', principal: 600000, rate: 9, tenure: 60, emiStart: at(-14, 5),
        payments: Array.from({ length: 15 }, (_, k) => ({ n: k + 1, date: at(-14 + k, 5), amount: 12455.01, auto: true })) },
      { id: 'ln2', kind: 'friends', lender: 'Ravi', direction: 'lent', principal: 20000, rate: 0, tenure: 4, emiStart: at(1, 15) },
    ],
    ledger: [{ id: 'p1', name: 'Anil', entries: [{ id: 'le1', kind: 'gave', amount: 3000, date: at(-1, 20), note: 'Concert tickets' }] }],
    threads: [{ id: 'th_trip', name: 'Weekend trips', emoji: '🚗', budget: 2000, notes: [], createdAt: at(-3, 1) }],
    netWorthSnapshots: [], openingBalances: [], upcomingExpenses: [],
    financeProfile: { monthlyIncome: 95000, emergencyFundMonths: 6 },
  };
}

if (require.main === module) {
  const out = process.argv[2] || 'expense-tracker-backup-demo.json';
  fs.writeFileSync(out, JSON.stringify(sampleBackup(), null, 1));
  console.log('Wrote ' + out);
}
module.exports = { sampleBackup };
