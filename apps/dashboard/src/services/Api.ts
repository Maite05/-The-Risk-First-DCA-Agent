/**
 * API SERVICE
 * All calls to the agent's REST API (served by apps/agent/src/main.ts).
 * Every endpoint mirrors the dashboard's data needs exactly.
 */

import type {
  AgentStatusPayload,
  PnLSnapshot,
  Portfolio,
  Trade,
  FearGreedSnapshot,
} from '../../../packages/shared/types/index.js';

const BASE = import.meta.env.VITE_AGENT_API_URL ?? 'http://localhost:4000';

async function get<T>(path: string): Promise<T> {
  const res = await fetch(`${BASE}${path}`);
  if (!res.ok) throw new Error(`API ${path} → ${res.status} ${res.statusText}`);
  return res.json() as Promise<T>;
}

// Agent status (status, next cycle, fear & greed) 
export const fetchAgentStatus = (): Promise<AgentStatusPayload> =>
  get('/api/status');

// Current Fear & Greed reading 
export const fetchFearGreed = (): Promise<FearGreedSnapshot> =>
  get('/api/fear-greed');

// Portfolio snapshot (live wallet holdings + USD value) 
export const fetchPortfolio = (): Promise<Portfolio> =>
  get('/api/portfolio');

// PnL summary 
export const fetchPnL = (): Promise<PnLSnapshot> =>
  get('/api/pnl');

// Trade history (most-recent first) 
export const fetchTrades = (limit = 50): Promise<Trade[]> =>
  get(`/api/trades?limit=${limit}`);

// Single trade by id 
export const fetchTrade = (id: string): Promise<Trade> =>
  get(`/api/trades/${id}`);

//  Fear & Greed history (for sparkline on dashboard) 
export const fetchFearGreedHistory = (
  hours = 48,
): Promise<FearGreedSnapshot[]> =>
  get(`/api/fear-greed/history?hours=${hours}`);