/**
 * HTTP SERVER
 * ──────────────────────────────────────────────────────────────────────────────
 * Read-only REST API the dashboard polls. The agent itself never accepts
 * commands over HTTP — every trade decision is made by the scheduler, this
 * just exposes state for the UI (status, Fear & Greed, portfolio, PnL, trades).
 */

import express from 'express';
import cors from 'cors';
import { getWalletHoldings } from '../services/twak.service.js';
import { fetchPortfolioUSDValue } from '../services/cmc.service.js';
import { PnlEngine } from '../engines/pnl.engine.js';
import { ENV } from '../config/env.js';
import { logger } from '../services/logger.service.js';
import {
  getAgentState,
  getDrawdownState,
  getFearGreedHistory,
  getTrades,
  getTradeById,
  getDemoPortfolio,
} from '../services/state.service.js';

const pnlEngine = new PnlEngine();
const PROCESS_STARTED_AT = Date.now();
const DEMO_MODE = process.env.DEMO_MODE === 'true';

export function createHttpServer() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/status', async (_req, res) => {
    const agentState = getAgentState();
    const drawdownState = getDrawdownState();
    const fgHistory = getFearGreedHistory();
    const latestFearGreed = fgHistory[fgHistory.length - 1] ?? null;

    const currentValue = await safePortfolioValue();
    const currentDrawdownPct =
      drawdownState.dayStartValue > 0
        ? ((drawdownState.dayStartValue - currentValue) / drawdownState.dayStartValue) * 100
        : 0;

    res.json({
      status: 'running',
      lastCycleAt: agentState.lastCycleAt,
      nextCycleAt: agentState.nextCycleAt,
      uptime: Math.floor((Date.now() - PROCESS_STARTED_AT) / 1000),
      fearGreed: latestFearGreed,
      guardrailState: {
        currentDrawdownPct: Math.max(currentDrawdownPct, 0),
        drawdownCapPct: ENV.DAILY_DRAWDOWN_CAP * 100,
        drawdownPaused: drawdownState.paused,
        dayStartValue: drawdownState.dayStartValue,
      },
    });
  });

  app.get('/api/fear-greed', (_req, res) => {
    const history = getFearGreedHistory();
    res.json(history[history.length - 1] ?? null);
  });

  app.get('/api/fear-greed/history', (req, res) => {
    const hours = req.query.hours ? Number(req.query.hours) : 48;
    res.json(getFearGreedHistory(hours));
  });

  app.get('/api/portfolio', async (_req, res, next) => {
    if (DEMO_MODE) {
      res.json(getDemoPortfolio());
      return;
    }
    try {
      const holdings = await getWalletHoldings();
      const totalUSD = await fetchPortfolioUSDValue(holdings);
      res.json({
        walletAddress: ENV.AGENT_WALLET_ADDRESS,
        totalUSD,
        holdings,
        snapshotAt: new Date().toISOString(),
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/pnl', async (_req, res, next) => {
    try {
      const agentState = getAgentState();
      const currentValueUSD = await safePortfolioValue();
      const unrealisedPnLUSD = pnlEngine.calculate(currentValueUSD, agentState.totalInvestedUSD);
      const unrealisedPnLPct =
        agentState.totalInvestedUSD > 0 ? (unrealisedPnLUSD / agentState.totalInvestedUSD) * 100 : 0;

      res.json({
        unrealisedPnLUSD,
        unrealisedPnLPct,
        totalInvestedUSD: agentState.totalInvestedUSD,
        currentValueUSD,
        totalTradesExecuted: agentState.totalTradesExecuted,
        totalTradesBlocked: agentState.totalTradesBlocked,
        startedAt: agentState.startedAt,
      });
    } catch (err) {
      next(err);
    }
  });

  app.get('/api/trades', (req, res) => {
    const limit = req.query.limit ? Number(req.query.limit) : 50;
    res.json(getTrades(limit));
  });

  app.get('/api/trades/:id', (req, res) => {
    const trade = getTradeById(req.params.id);
    if (!trade) {
      res.status(404).json({ error: `Trade ${req.params.id} not found` });
      return;
    }
    res.json(trade);
  });

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    logger.error('HTTP server error', { error: err.message });
    res.status(500).json({ error: err.message });
  });

  return app;
}

async function safePortfolioValue(): Promise<number> {
  if (DEMO_MODE) {
    return getDemoPortfolio()?.totalUSD ?? 0;
  }
  try {
    const holdings = await getWalletHoldings();
    return await fetchPortfolioUSDValue(holdings);
  } catch (err) {
    logger.warn('Failed to compute live portfolio value, defaulting to 0', { error: (err as Error).message });
    return 0;
  }
}

export function startHttpServer(port = 4000): void {
  const app = createHttpServer();
  app.listen(port, () => {
    logger.info(`Dashboard API listening on http://localhost:${port}`);
  });
}
