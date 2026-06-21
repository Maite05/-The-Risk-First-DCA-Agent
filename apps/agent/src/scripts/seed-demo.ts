/**
 * DEMO SEED SCRIPT
 * Populates logs/*.json with a realistic 36h trading narrative so the
 * dashboard has something to show without hitting real TWAK/CMC. Run once,
 * then start the API with DEMO_MODE=true.
 *   pnpm --filter agent run seed:demo
 */
import { writeFileSync, existsSync, mkdirSync } from 'fs';
import { join } from 'path';
import { LOGS_DIR } from '../config/constants.js';
import type { TradeResult } from '../models/trade.js';
import type { FearGreedResult } from '../services/cmc.service.js';
import type { Portfolio } from '../models/portfolio.js';

if (!existsSync(LOGS_DIR)) mkdirSync(LOGS_DIR, { recursive: true });

const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 60 * 60 * 1000).toISOString();

function bandFor(score: number) {
  if (score <= 20) return 'Extreme Fear';
  if (score <= 40) return 'Fear';
  if (score <= 60) return 'Neutral';
  if (score <= 80) return 'Greed';
  return 'Extreme Greed';
}

// Fear & Greed history: 36 hourly points, dips into Extreme Fear around hour 18 then recovers
const fearGreedHistory: FearGreedResult[] = [];
const scoreCurve = [
  68, 65, 61, 58, 52, 47, 41, 35, 28, 22, 15, 12, 14, 18, 24, 31, 38, 44,
  49, 53, 57, 60, 63, 66, 70, 73, 71, 68, 64, 59, 55, 50, 46, 43, 40, 38,
];
scoreCurve.forEach((score, i) => {
  const h = 36 - i;
  fearGreedHistory.push({ score, label: bandFor(score), lastUpdated: hoursAgo(h) });
});

// Trade history — newest first. Mix of executed + one of each guardrail block.
const trades: TradeResult[] = [
  {
    id: 'demo-9',
    symbol: 'ETH',
    usdAmount: 312.4,
    fearGreedScore: 38,
    fearGreedLabel: 'Fear',
    bandLabel: 'Fear',
    allocationPct: 0.06,
    portfolioValueUSD: 10210,
    rationale:
      "Fear & Greed at 38 (Fear) → deploying 6.0% of the $10,210.00 portfolio ($612.60) across 2 token(s) ranked by 24h volume. Buying $312.40 of ETH (24h change -3.10%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'ETH is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$312.40 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 1.8, reason: 'Drawdown 1.80% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.42, reason: 'Projected slippage 0.42% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(2),
    txHash: '0x7a1f3c9e2b8d4561a0f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f',
    executedAt: hoursAgo(2),
    tokenAmountReceived: 0.0921,
    executionPriceUSD: 3391.1,
    actualSlippage: 0.38,
  },
  {
    id: 'demo-8',
    symbol: 'CAKE',
    usdAmount: 300.2,
    fearGreedScore: 38,
    fearGreedLabel: 'Fear',
    bandLabel: 'Fear',
    allocationPct: 0.06,
    portfolioValueUSD: 10210,
    rationale:
      "Fear & Greed at 38 (Fear) → deploying 6.0% of the $10,210.00 portfolio ($612.60) across 2 token(s) ranked by 24h volume. Buying $300.20 of CAKE (24h change -5.40%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'CAKE is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$300.20 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 1.8, reason: 'Drawdown 1.80% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.61, reason: 'Projected slippage 0.61% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(2),
    txHash: '0x3e8a1f9c2b7d4561a0f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4562a',
    executedAt: hoursAgo(2),
    tokenAmountReceived: 142.7,
    executionPriceUSD: 2.105,
    actualSlippage: 0.55,
  },
  {
    id: 'demo-7',
    symbol: 'AVAX',
    usdAmount: 980.0,
    fearGreedScore: 12,
    fearGreedLabel: 'Extreme Fear',
    bandLabel: 'Extreme Fear',
    allocationPct: 0.09,
    portfolioValueUSD: 9870,
    rationale:
      "Fear & Greed at 12 (Extreme Fear) → deploying 9.0% of the $9,870.00 portfolio ($888.30) across 3 token(s) ranked by 24h volume. Buying $980.00 of AVAX (24h change -9.80%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'AVAX is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: false, reason: '$980.00 exceeds the 10% per-trade cap ($987.00)' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 3.4, reason: 'Drawdown 3.40% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.88, reason: 'Projected slippage 0.88% is within the 1.5% cap' },
    ],
    status: 'blocked_trade_limit',
    decidedAt: hoursAgo(14),
  },
  {
    id: 'demo-6',
    symbol: 'LINK',
    usdAmount: 296.1,
    fearGreedScore: 12,
    fearGreedLabel: 'Extreme Fear',
    bandLabel: 'Extreme Fear',
    allocationPct: 0.09,
    portfolioValueUSD: 9870,
    rationale:
      "Fear & Greed at 12 (Extreme Fear) → deploying 9.0% of the $9,870.00 portfolio ($888.30) across 3 token(s) ranked by 24h volume. Buying $296.10 of LINK (24h change -7.20%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'LINK is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$296.10 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 3.4, reason: 'Drawdown 3.40% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: false, slippage: 2.1, reason: 'Projected slippage 2.10% exceeds the 1.5% cap' },
    ],
    status: 'blocked_slippage',
    decidedAt: hoursAgo(14),
  },
  {
    id: 'demo-5',
    symbol: 'BNB',
    usdAmount: 296.1,
    fearGreedScore: 12,
    fearGreedLabel: 'Extreme Fear',
    bandLabel: 'Extreme Fear',
    allocationPct: 0.09,
    portfolioValueUSD: 9870,
    rationale:
      "Fear & Greed at 12 (Extreme Fear) → deploying 9.0% of the $9,870.00 portfolio ($888.30) across 3 token(s) ranked by 24h volume. Buying $296.10 of BNB (24h change -4.60%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'BNB is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$296.10 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 3.4, reason: 'Drawdown 3.40% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.71, reason: 'Projected slippage 0.71% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(14),
    txHash: '0x9c2b7d4561a0f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f3e8a1f',
    executedAt: hoursAgo(14),
    tokenAmountReceived: 0.487,
    executionPriceUSD: 608.0,
    actualSlippage: 0.69,
  },
  {
    id: 'demo-4',
    symbol: 'ADA',
    usdAmount: 540.0,
    fearGreedScore: 18,
    fearGreedLabel: 'Extreme Fear',
    bandLabel: 'Extreme Fear',
    allocationPct: 0.09,
    portfolioValueUSD: 8430,
    rationale:
      "Fear & Greed at 18 (Extreme Fear) → deploying 9.0% of the $8,430.00 portfolio ($758.70) across 2 token(s) ranked by 24h volume. Buying $540.00 of ADA (24h change -11.20%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'ADA is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$540.00 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: false, drawdown: 16.4, reason: 'Drawdown 16.40% breaches the 15% daily cap — buying paused for 24h' },
      { name: 'Slippage Protection', pass: true, slippage: 0.52, reason: 'Projected slippage 0.52% is within the 1.5% cap' },
    ],
    status: 'blocked_drawdown',
    decidedAt: hoursAgo(18),
  },
  {
    id: 'demo-3',
    symbol: 'DOGE',
    usdAmount: 410.0,
    fearGreedScore: 28,
    fearGreedLabel: 'Fear',
    bandLabel: 'Fear',
    allocationPct: 0.06,
    portfolioValueUSD: 9100,
    rationale:
      "Fear & Greed at 28 (Fear) → deploying 6.0% of the $9,100.00 portfolio ($546.00) across 2 token(s) ranked by 24h volume. Buying $410.00 of DOGE (24h change -6.10%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'DOGE is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$410.00 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 8.1, reason: 'Drawdown 8.10% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.49, reason: 'Projected slippage 0.49% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(22),
    txHash: '0x1f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c',
    executedAt: hoursAgo(22),
    tokenAmountReceived: 2685.9,
    executionPriceUSD: 0.1527,
    actualSlippage: 0.45,
  },
  {
    id: 'demo-2',
    symbol: 'UNI',
    usdAmount: 168.0,
    fearGreedScore: 65,
    fearGreedLabel: 'Greed',
    bandLabel: 'Greed',
    allocationPct: 0.015,
    portfolioValueUSD: 9920,
    rationale:
      "Fear & Greed at 65 (Greed) → deploying 1.5% of the $9,920.00 portfolio ($148.80) across 2 token(s) ranked by 24h volume. Buying $168.00 of UNI (24h change +4.80%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'UNI is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$168.00 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 0.6, reason: 'Drawdown 0.60% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.33, reason: 'Projected slippage 0.33% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(30),
    txHash: '0x4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561',
    executedAt: hoursAgo(30),
    tokenAmountReceived: 21.4,
    executionPriceUSD: 7.85,
    actualSlippage: 0.29,
  },
  {
    id: 'demo-1',
    symbol: 'AAVE',
    usdAmount: 150.0,
    fearGreedScore: 70,
    fearGreedLabel: 'Greed',
    bandLabel: 'Greed',
    allocationPct: 0.015,
    portfolioValueUSD: 10000,
    rationale:
      "Fear & Greed at 70 (Greed) → deploying 1.5% of the $10,000.00 portfolio ($150.00) across 1 token(s) ranked by 24h volume. Buying $150.00 of AAVE (24h change +2.10%) — DCA principle: buy more when the market is fearful, less when it's greedy.",
    guardrailChecks: [
      { name: 'Token Allowlist', pass: true, reason: 'AAVE is an approved BEP-20 token' },
      { name: 'Per-Trade Limit', pass: true, reason: '$150.00 is within the 10% per-trade cap' },
      { name: 'Daily Drawdown Cap', pass: true, drawdown: 0.0, reason: 'Drawdown 0.00% is within the 15% daily cap' },
      { name: 'Slippage Protection', pass: true, slippage: 0.21, reason: 'Projected slippage 0.21% is within the 1.5% cap' },
    ],
    status: 'executed',
    decidedAt: hoursAgo(36),
    txHash: '0x2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a4561f9c3e7b2d8a',
    executedAt: hoursAgo(36),
    tokenAmountReceived: 0.812,
    executionPriceUSD: 184.7,
    actualSlippage: 0.18,
  },
];

const demoPortfolio: Portfolio = {
  walletAddress: '0x4f2A8c91B3d7E6519aC0f8b2D4e7C1a9F3b6D850',
  totalUSD: 10460.32,
  holdings: [
    { symbol: 'USDT', amount: 7890.12, usdValue: 7890.12 },
    { symbol: 'ETH', amount: 0.0921, usdValue: 312.4 },
    { symbol: 'BNB', amount: 0.487, usdValue: 296.1 },
    { symbol: 'ADA', amount: 1340.5, usdValue: 580.3 },
    { symbol: 'DOGE', amount: 2685.9, usdValue: 432.7 },
    { symbol: 'UNI', amount: 21.4, usdValue: 174.2 },
    { symbol: 'AAVE', amount: 0.812, usdValue: 156.9 },
    { symbol: 'CAKE', amount: 142.7, usdValue: 308.5 },
    { symbol: 'AVAX', amount: 2.9, usdValue: 309.12 },
  ],
  snapshotAt: new Date().toISOString(),
};

const executed = trades.filter((t) => t.status === 'executed');
const blocked = trades.filter((t) => t.status.startsWith('blocked'));

const agentState = {
  startedAt: hoursAgo(36),
  lastCycleAt: hoursAgo(2),
  nextCycleAt: hoursAgo(-2), // 2h from now
  totalInvestedUSD: 10000,
  totalTradesExecuted: executed.length,
  totalTradesBlocked: blocked.length,
};

const drawdownState = {
  dayStartValue: 10670.0,
  dayStartTime: new Date().toISOString().slice(0, 10),
  paused: false,
};

writeFileSync(join(LOGS_DIR, 'trades.json'), JSON.stringify(trades, null, 2));
writeFileSync(join(LOGS_DIR, 'fear-greed-history.json'), JSON.stringify(fearGreedHistory, null, 2));
writeFileSync(join(LOGS_DIR, 'agent-state.json'), JSON.stringify(agentState, null, 2));
writeFileSync(join(LOGS_DIR, 'guardrail-state.json'), JSON.stringify(drawdownState, null, 2));
writeFileSync(join(LOGS_DIR, 'demo-portfolio.json'), JSON.stringify(demoPortfolio, null, 2));

console.log(`Seeded demo data: ${trades.length} trades (${executed.length} executed, ${blocked.length} blocked), ${fearGreedHistory.length} F&G points.`);
