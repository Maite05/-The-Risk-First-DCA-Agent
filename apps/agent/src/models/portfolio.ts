/**
 * PORTFOLIO MODEL
 * Snapshot of the agent wallet at a point in time.
 */

export interface Holding {
  symbol: string;
  amount: number;
  usdValue: number;
}

export interface Portfolio {
  walletAddress: string;
  totalUSD: number;
  holdings: Holding[];
  snapshotAt: string; // ISO timestamp
}

export interface DailyDrawdownState {
  dayStartValue: number;
  dayStartTime: string; // YYYY-MM-DD
  paused: boolean;
}