// Ready-made prompts the MCP client can offer (in Claude they appear in the + / slash menu).
'use strict';

const PROMPTS = [
  {
    name: 'monthly_review', title: 'Monthly money review',
    description: 'A review of a month: what came in, where it went, budgets, unusual spending and three things to do next.',
    arguments: [{ name: 'month', description: 'YYYY-MM, or leave empty for this month', required: false }],
    text: a => `Review my finances for ${a.month ? 'the month ' + a.month : 'this month'} using the Expense Tracker Pro tools. ` +
      'Start with finance_overview, then spending_breakdown by category and by merchant (compare with the month before), budgets and financial_health. ' +
      'Write: a three-line summary, where the money went, what changed, budgets at risk, and three specific actions. Use only numbers the tools return.',
  },
  {
    name: 'debt_plan', title: 'Debt payoff plan',
    description: 'How to pay off loans and card dues faster with a given extra amount each month.',
    arguments: [{ name: 'extra_per_month', description: 'Extra amount you can put towards debt each month', required: false }],
    text: a => 'Using the loans, credit_cards and monthly_trend tools, list my debts by interest rate and outstanding balance, ' +
      `then suggest the order to repay them${a.extra_per_month ? ` with an extra ${a.extra_per_month} a month` : ''}, ` +
      'and roughly how much sooner I would be debt-free and how much interest I would save. Show your working briefly.',
  },
  {
    name: 'upcoming_week', title: 'The week ahead',
    description: 'Bills, EMIs, card dues and subscriptions due soon, and whether there is enough money for them.',
    arguments: [],
    text: () => 'Use upcoming_payments with days 7, accounts and credit_cards. Tell me everything due this week, the total, ' +
      'which account it will come from, and whether my balances cover it. Flag anything overdue.',
  },
];

function getPrompt(name, args) {
  const p = PROMPTS.find(x => x.name === name);
  if (!p) return null;
  return { description: p.description, messages: [{ role: 'user', content: { type: 'text', text: p.text(args || {}) } }] };
}

module.exports = { PROMPTS, getPrompt };
