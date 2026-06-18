/**
 * TOKEN MODEL
 * Represents a single tradeable BEP-20 token on BSC.
 */
 
export interface Token {
  symbol: string;
  name: string;
  bscAddress: string;
  cmcId: number;
  decimals: number;
  isStable?: boolean;
}
 
export interface TokenPriceData {
  symbol: string;
  price: number;
  change24h: number;
  volume24h: number;
  marketCap: number;
}
 
export interface TokenAllocation {
  token: Token;
  usdAmount: number;
  rationale: string;
}
 