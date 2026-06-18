/**
 * ENV
 * ──────────────────────────────────────────────────────────────────────────────
 * Loads and validates all environment variables at startup.
 * The agent fails fast with a clear message if anything critical is missing.
 */
 
import 'dotenv/config';
 
function required(key: string): string {
  const val = process.env[key];
  if (!val) throw new Error(`Missing required environment variable: ${key}`);
  return val;
}
 
function optional(key: string, fallback: string): string {
  return process.env[key] ?? fallback;
}
 
function optionalFloat(key: string, fallback: number): number {
  const val = process.env[key];
  if (!val) return fallback;
  const parsed = parseFloat(val);
  if (isNaN(parsed)) throw new Error(`Env var ${key} must be a number, got: "${val}"`);
  return parsed;
}
 
function optionalInt(key: string, fallback: number): number {
  const val = process.env[key];
  if (!val) return fallback;
  const parsed = parseInt(val, 10);
  if (isNaN(parsed)) throw new Error(`Env var ${key} must be an integer, got: "${val}"`);
  return parsed;
}
 
export const ENV = {
  // Trust Wallet Agent Kit 
  TWAK_ACCESS_ID:   required('TWAK_ACCESS_ID'),
  TWAK_HMAC_SECRET: required('TWAK_HMAC_SECRET'),
 
  // CoinMarketCap 
  CMC_API_KEY: required('CMC_API_KEY'),
 
  // Agent Wallet 
  AGENT_WALLET_ADDRESS: required('AGENT_WALLET_ADDRESS'),
  AGENT_PRIVATE_KEY:    required('AGENT_PRIVATE_KEY'),
 
  // Risk Parameters 
  /** Hard cap: max % of portfolio per single trade (default 8%) */
  MAX_TRADE_PCT:       optionalFloat('MAX_TRADE_PCT', 0.08),
  /** Pause buying if 24h drawdown exceeds this (default 15%) */
  DAILY_DRAWDOWN_CAP:  optionalFloat('DAILY_DRAWDOWN_CAP', 0.15),
  /** Max slippage tolerance per swap (default 1.5%) */
  MAX_SLIPPAGE:        optionalFloat('MAX_SLIPPAGE', 0.015),
  /** How often the DCA loop fires, in hours (default every 4h) */
  DCA_INTERVAL_HOURS:  optionalInt('DCA_INTERVAL_HOURS', 4),
 
  // Network 
  BSC_RPC_URL: optional('BSC_RPC_URL', 'https://bsc-dataseed.binance.org/'),
 
  // x402 
  CMC_X402_ENDPOINT: optional('CMC_X402_ENDPOINT', 'https://pro-api.coinmarketcap.com'),
} as const;
 
export type EnvConfig = typeof ENV;
 