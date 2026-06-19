# Risk-First DCA Agent

An autonomous, risk-aware Dollar Cost Averaging (DCA) trading agent built for the BNB Hackathon (Dorahacks), using Trust Wallet Agent Kit (TWAK) for execution/signing and CoinMarketCap data paid for via x402.

## Core strategy

Buy more when markets are fearful. Buy less when markets are greedy. Instead of predicting direction, the agent continuously sizes its buys off the CMC Fear & Greed Index:

| Fear & Greed | Band | Capital deployed | Tokens |
|---|---|---|---|
| 0–20 | Extreme Fear | 9% | 3 |
| 21–40 | Fear | 6% | 3 |
| 41–60 | Neutral | 3.5% | 2 |
| 61–80 | Greed | 1.5% | 2 |
| 81–100 | Extreme Greed | 0.7% | 1 |

Within a band, tokens are picked from the allowlist by strongest 24h volume signal, and the allocation is split evenly across them.

## Guardrails

Every trade passes through all four before it's allowed to execute (`apps/agent/src/guardrails`):

1. **Allowlist** — only the 10 hardcoded BSC tokens may be traded.
2. **Per-trade limit** — max 10% of portfolio in a single trade.
3. **Daily drawdown cap** — buying pauses for 24h if the portfolio drops >15% from the day's opening value.
4. **Slippage** — trades are blocked if the swap quote shows >1.5% price impact.

## Project structure

```
apps/
  agent/        # Node/TS backend — scheduler, engines, guardrails, TWAK/x402/CMC integration, REST API
  dashboard/    # React dashboard — live status, Fear & Greed gauge, PnL, trades, portfolio
  packages/
    shared/     # Types/constants/utils shared by the dashboard
    database/   # Prisma scaffold (unused — agent persists state to logs/*.json for the hackathon week)
```

## Setup

Requires Node 22+ and pnpm.

```bash
pnpm install
```

Copy the env templates and fill in real values:

```bash
cp apps/agent/.env.example apps/agent/.env
cp apps/dashboard/.env.example apps/dashboard/.env
```

`apps/agent/.env` needs:
- `TWAK_ACCESS_ID` / `TWAK_HMAC_SECRET` — from your TWAK account
- `CMC_API_KEY` — CoinMarketCap Pro API key
- `AGENT_WALLET_ADDRESS` / `AGENT_PRIVATE_KEY` — the agent's self-custody wallet (signs locally, key never leaves this machine)

Install the TWAK CLI and confirm the wallet is set up:

```bash
npm install -g @trustwallet/twak-cli   # or follow TWAK's own install docs
twak wallet address
```

Register the agent for the competition once, before the trading window opens:

```bash
pnpm register
```

## Running

```bash
pnpm dev              # agent (API on :4000) + dashboard (:5173) together
pnpm dev:agent         # agent only
pnpm dev:dashboard     # dashboard only
```

Useful agent env flags (set in `apps/agent/.env`):
- `DRY_RUN=true` — logs intent for every TWAK CLI call instead of signing/broadcasting (safe to leave on until the wallet is funded)
- `RUN_ON_START=true` — runs one DCA cycle immediately on boot instead of waiting for the next cron tick (good for demos)
- `DCA_INTERVAL_HOURS` — defaults to 4

## Demo flow

1. Start with `DRY_RUN=true RUN_ON_START=true pnpm dev:agent` — watch the console log the full reasoning chain: Fear & Greed score → band → allocation → token selection → guardrail checks → (simulated) execution.
2. Open the dashboard at `http://localhost:5173` — show the Fear & Greed gauge, the guardrail panel (all green / paused state), and the trade table with expandable guardrail checks per trade.
3. Flip `DRY_RUN=false` once the wallet is funded and TWAK is installed, to show a real signed swap on BSC with a tx hash linking to BscScan.
4. Hit `/trades` and `/portfolio` pages to show full history and live holdings.
5. Explain the guardrail story: per-trade cap, daily drawdown pause, slippage rejection, allowlist enforcement — all visible in the trade table when a trade gets blocked.
