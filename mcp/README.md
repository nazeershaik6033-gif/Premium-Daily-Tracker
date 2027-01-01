# Expense Tracker Pro: MCP server

This lets Claude answer questions about your own money, the way a market-data connector answers
questions about stocks. Ask Claude *"How did I do this month?"*, *"Where did my money go in November?"*,
*"What's due this week?"* or *"Which loan should I pay off first?"* and it calls these tools on your data.

- **Your data stays on your machine.** The server reads the backup `.json` you download from the app.
  It sends nothing anywhere. Claude only sees what a tool returns when you ask it something.
- **Same numbers as the app.** The server loads the app's own code from `js/` in Node, so balances,
  card cycles, loans, budgets and net worth are worked out exactly as the app does it.
- **Read-only.** Nothing is ever changed. You still add and edit entries in the app.
- **No install step.** Plain Node 18+, no dependencies.

## 1. Get a backup

In the app: **Settings → Backup → Download .json**. To keep Claude up to date, turn on
**auto-download** on a schedule in the same screen. Then point the server at your Downloads
folder: it always reads the newest backup there, and picks up a new one without a restart.

## 2. Connect it to Claude

### Claude Desktop

Open **Settings → Developer → Edit config** and add:

```json
{
  "mcpServers": {
    "expense-tracker-pro": {
      "command": "node",
      "args": ["/full/path/to/Premium-Daily-Tracker/mcp/server.js", "--data", "~/Downloads", "--tz", "Asia/Kolkata"]
    }
  }
}
```

Restart Claude Desktop. The tools show under the connectors (🔌) menu.

### Claude Code

```bash
claude mcp add expense-tracker-pro -- node /full/path/to/Premium-Daily-Tracker/mcp/server.js --data ~/Downloads --tz Asia/Kolkata
```

### claude.ai or the mobile app (remote)

These need a public **https** address. Run the server in HTTP mode with a long random token:

```bash
node mcp/server.js --data ~/Downloads --http 8787 --token "$(openssl rand -hex 24)"
```

Put it behind an HTTPS tunnel or reverse proxy (Cloudflare Tunnel, Tailscale Funnel, ngrok…). Then in
claude.ai go to **Settings → Connectors → Add custom connector** and enter
`https://your-host/mcp/<token>`. Clients that can send headers can use `https://your-host/mcp` with
`Authorization: Bearer <token>` instead.

> ⚠️ Anyone who has that URL can read your finances. Keep the token secret, and stop the server when
> you aren't using it. Without `--token` the server only listens on this machine (127.0.0.1).

### Try it with demo data first

```bash
npm run mcp:demo                                  # writes expense-tracker-backup-demo.json
node mcp/server.js --data expense-tracker-backup-demo.json
```

## Options

| Option | Environment | Meaning |
|---|---|---|
| `--data <file or folder>` | `ETP_DATA` | Backup `.json`, or a folder (the newest backup in it is used) |
| `--http [port]` | `ETP_PORT` | Serve Streamable HTTP at `/mcp` instead of stdio (default port 8787) |
| `--host <address>` | `ETP_HOST` | Address to listen on (default `127.0.0.1`; any other address needs a token) |
| `--token <secret>` | `ETP_TOKEN` | Required for HTTP beyond this machine: Bearer header or `/mcp/<secret>` |
| `--tz <zone>` | `ETP_TZ` | Time zone for "today" and months, e.g. `Asia/Kolkata` (default: this machine's) |

## Tools

| Tool | Answers |
|---|---|
| `finance_overview` | Start here: spent, earned and kept against last period, safe-to-spend, top categories, balances, card dues, loans, net worth, next 7 days, needs attention, insights |
| `transactions` | Find entries by period or dates, type, category, text, account or card, thread, amount; paged |
| `spending_breakdown` | Totals by category, subcategory, merchant, account, needs vs wants, day, weekday, time of day or thread, against the period before |
| `monthly_trend` | Income, spending, savings rate, needs/wants and top category for each of the last N months |
| `budgets` | Overall and category budgets: spent, left, % used; safe to spend; threshold rules crossed |
| `accounts` | Balances of bank, cash, wallet and savings accounts; one account's latest entries |
| `credit_cards` | Statement and due dates, amount due, current cycle, limit and utilisation, cashback |
| `upcoming_payments` | Everything due in the next N days (bills, recurring, SIPs, card bills, EMIs, salary) and a cash-flow forecast |
| `recurring_and_bills` | Subscriptions and recurring costs (monthly and yearly), bills and their next due dates |
| `loans` | Loans taken and lent: outstanding, rate, EMI, next due, interest left, overdue; one loan's schedule; LAS |
| `lending_diary` | Who owes you and whom you owe; one person's entries |
| `goals_and_savings` | Goals with progress and pace, savings pots, emergency-fund months |
| `investments` | Invested, current value, gain and return by holding and by type; SIPs; FDs |
| `net_worth` | Itemised assets and liabilities, and saved quarterly snapshots |
| `money_playbook` | Money check-up with what to do first, the answer of one Playbook calculator (tax, home, life…), or one chapter with its lessons |
| `threads` | Threads with spent against budget; one thread's entries and notes |
| `financial_health` | Savings rate, needs, wants, subscriptions, debt-to-income against targets; unusual categories; streaks and wins |
| `categories` | Category ids and names to use as filters |
| `data_section` | Raw JSON of any other part of the data (groceries, price watch, planner, Zerodha…) |
| `data_info` | Which backup is being read and how fresh it is |

Periods: `today`, `yesterday`, `week`, `last_week`, `month`, `last_month`, `quarter`, `last_quarter`,
`year`, `last_year`, `last_30_days`, `last_90_days`, `last_365_days`, `all`. You can also pass a `month`
as `YYYY-MM`, or `from`/`to` dates as `YYYY-MM-DD`. Months follow the month start day set in the app.

There are also three ready-made prompts: **Monthly money review**, **Debt payoff plan** and **The week ahead**.

## How it works

| File | What is in it |
|---|---|
| `server.js` | Options, JSON-RPC over stdio and over HTTP (`POST /mcp`), server instructions |
| `runtime.js` | Loads `js/` (in `index.html` order, without `splash.js` and `boot.js`) into a Node `vm` with small browser stand-ins, and reads the backup the same way `App()` loads data |
| `tools.js` | The tools: input schemas and the text they return |
| `prompts.js` | The ready-made prompts |
| `sample-backup.js` | Made-up demo data, also used by `tests/mcp.js` |

Tests: `npm run test:mcp` (also part of `npm test`).
