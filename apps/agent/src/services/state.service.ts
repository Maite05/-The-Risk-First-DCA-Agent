/**
 * STATE SERVICE
 * ──────────────────────────────────────────────────────────────────────────────
 * Lightweight JSON-file persistence for everything the dashboard needs to read
 * across restarts: drawdown guardrail state, trade history, Fear & Greed
 * history, and aggregate agent stats. A hackathon-week agent doesn't need a
 * database for this — files under LOGS_DIR survive restarts and are trivial
 * to inspect/demo.
 */

import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { LOGS_DIR } from '../config/constants.js';
import type { DailyDrawdownState, Portfolio } from '../models/portfolio.js';
import type { TradeResult } from '../models/trade.js';
import type { FearGreedResult } from './cmc.service.js';

const DRAWDOWN_STATE_FILE = join(LOGS_DIR, 'guardrail-state.json');
const TRADES_FILE = join(LOGS_DIR, 'trades.json');
const FEAR_GREED_HISTORY_FILE = join(LOGS_DIR, 'fear-greed-history.json');
const AGENT_STATE_FILE = join(LOGS_DIR, 'agent-state.json');
const DEMO_PORTFOLIO_FILE = join(LOGS_DIR, 'demo-portfolio.json');

const MAX_TRADES_KEPT = 500;
const MAX_FG_HISTORY_KEPT = 500;

function readJson<T>(path: string, fallback: T): T {
  if (!existsSync(path)) return fallback;
  try {
    return JSON.parse(readFileSync(path, 'utf-8')) as T;
  } catch {
    return fallback;
  }
}

function writeJson(path: string, data: unknown): void {
  const dir = dirname(path);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  writeFileSync(path, JSON.stringify(data, null, 2));
}

// Drawdown guardrail state

export function getDrawdownState(): DailyDrawdownState {
  return readJson<DailyDrawdownState>(DRAWDOWN_STATE_FILE, {
    dayStartValue: 0,
    dayStartTime: new Date().toISOString().slice(0, 10),
    paused: false,
  });
}

export function saveDrawdownState(state: DailyDrawdownState): void {
  writeJson(DRAWDOWN_STATE_FILE, state);
}

/** Resets dayStartValue when the UTC date has rolled over since the last cycle. */
export function rolloverDrawdownStateIfNewDay(currentPortfolioValue: number): DailyDrawdownState {
  const state = getDrawdownState();
  const today = new Date().toISOString().slice(0, 10);

  if (state.dayStartTime !== today || state.dayStartValue === 0) {
    const next: DailyDrawdownState = {
      dayStartValue: currentPortfolioValue,
      dayStartTime: today,
      paused: false,
    };
    saveDrawdownState(next);
    return next;
  }

  return state;
}

// Trade history

export function appendTrade(trade: TradeResult): void {
  const trades = getTrades();
  trades.unshift(trade);
  writeJson(TRADES_FILE, trades.slice(0, MAX_TRADES_KEPT));
}

export function getTrades(limit = MAX_TRADES_KEPT): TradeResult[] {
  return readJson<TradeResult[]>(TRADES_FILE, []).slice(0, limit);
}

export function getTradeById(id: string): TradeResult | undefined {
  return getTrades().find((t) => t.id === id);
}

// Fear & Greed history

export function appendFearGreedSnapshot(snapshot: FearGreedResult): void {
  const history = getFearGreedHistory();
  history.push(snapshot);
  writeJson(FEAR_GREED_HISTORY_FILE, history.slice(-MAX_FG_HISTORY_KEPT));
}

export function getFearGreedHistory(hours?: number): FearGreedResult[] {
  const all = readJson<FearGreedResult[]>(FEAR_GREED_HISTORY_FILE, []);
  if (!hours) return all;

  const cutoff = Date.now() - hours * 60 * 60 * 1000;
  return all.filter((s) => new Date(s.lastUpdated).getTime() >= cutoff);
}

// Aggregate agent state

export interface AgentState {
  startedAt: string;
  lastCycleAt: string | null;
  nextCycleAt: string | null;
  totalInvestedUSD: number;
  totalTradesExecuted: number;
  totalTradesBlocked: number;
}

export function getAgentState(): AgentState {
  return readJson<AgentState>(AGENT_STATE_FILE, {
    startedAt: new Date().toISOString(),
    lastCycleAt: null,
    nextCycleAt: null,
    totalInvestedUSD: 0,
    totalTradesExecuted: 0,
    totalTradesBlocked: 0,
  });
}

export function updateAgentState(patch: Partial<AgentState>): AgentState {
  const next = { ...getAgentState(), ...patch };
  writeJson(AGENT_STATE_FILE, next);
  return next;
}

// Demo portfolio (used only when DEMO_MODE=true, in place of a live TWAK lookup)

export function getDemoPortfolio(): Portfolio | null {
  return readJson<Portfolio | null>(DEMO_PORTFOLIO_FILE, null);
}

export function saveDemoPortfolio(portfolio: Portfolio): void {
  writeJson(DEMO_PORTFOLIO_FILE, portfolio);
}
