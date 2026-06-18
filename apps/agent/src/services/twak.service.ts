/**
 * TWAK SERVICE
 * ──────────────────────────────────────────────────────────────────────────────
 * Wraps the Trust Wallet Agent Kit CLI (`twak`) for all on-chain operations.
 *
 * Surfaces used (required for judging depth score):
 *   1. Local signing     — all txs signed locally, key never leaves device
 *   2. Autonomous mode   — agent runs unattended, no per-tx approval
 *   3. x402 payments     — via x402.service.ts (data loop)
 *   4. Registration      — twak compete register (on-chain competition entry)
 *
 * All CLI calls go through execTwak() which:
 *   - Handles dry-run mode (logs intent without signing) for safe testing
 *   - Parses JSON output from twak --output json
 *   - Surfaces errors clearly
 */
 
import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from './logger.service.js';
import { ENV } from '../config/env.js';
import { CHAIN } from '../config/constants.js';
import { Holding } from '../models/portfolio.js';
 
const execAsync = promisify(exec);
 
/** Set to true during dev/testing to skip real transactions */
const DRY_RUN = process.env.DRY_RUN === 'true';
 
// Core CLI runner 
 
/**
 * execTwak
 * Runs any twak CLI command and returns parsed JSON output.
 */
async function execTwak<T = Record<string, unknown>>(args: string): Promise<T> {
  const cmd = `twak ${args} --output json`;
 
  if (DRY_RUN) {
    logger.warn(`[DRY-RUN] Would execute: ${cmd}`);
    return { dryRun: true, cmd } as unknown as T;
  }
 
  logger.info(`TWAK: Executing: twak ${args}`);
 
  try {
    const { stdout, stderr } = await execAsync(cmd, {
      env: {
        ...process.env,
        TWAK_ACCESS_ID:   ENV.TWAK_ACCESS_ID,
        TWAK_HMAC_SECRET: ENV.TWAK_HMAC_SECRET,
      },
    });
 
    if (stderr && stderr.trim()) {
      logger.warn('TWAK CLI stderr', { stderr: stderr.trim() });
    }
 
    return JSON.parse(stdout.trim()) as T;
 
  } catch (err: unknown) {
    const error = err as Error;
    logger.error('TWAK CLI error', { cmd, error: error.message });
    throw error;
  }
}
 
// Competition Registration
 
export interface RegistrationResult {
  txHash:        string;
  walletAddress: string;
  registeredAt:  string;
}
 
/**
 * registerForCompetition
 * Submits the agent wallet address to the BSC competition contract.
 * Run once before the trading window opens.
 */
export async function registerForCompetition(): Promise<RegistrationResult> {
  logger.info('TWAK: Registering for competition on-chain...');
  const result = await execTwak<RegistrationResult>('compete register');
  logger.info('TWAK: Registration complete', { txHash: result.txHash });
  return result;
}
 
// Wallet Balance
 
/**
 * getWalletHoldings
 * Returns current token balances for the agent wallet.
 */
export async function getWalletHoldings(): Promise<Holding[]> {
  interface BalanceResult {
    holdings: Array<{ symbol: string; balance: string; usdValue: string }>;
  }
 
  const result = await execTwak<BalanceResult>(
    `balance --address ${ENV.AGENT_WALLET_ADDRESS} --chain ${CHAIN}`,
  );
 
  return (result.holdings ?? []).map((h) => ({
    symbol:   h.symbol,
    amount:   parseFloat(h.balance ?? '0'),
    usdValue: parseFloat(h.usdValue ?? '0'),
  }));
}
 
// Swap Quote 
 
export interface SwapQuote {
  fromToken:     string;
  toToken:       string;
  fromAmount:    number;
  toAmount:      number;
  executionPrice:number;
  priceImpact:   number;
  provider:      string;
  expiresAt:     string;
}
 
/**
 * getSwapQuote
 * Gets a swap quote from TWAK (via Amber/PancakeSwap on BSC) before executing.
 * Used by the slippage guardrail to check price impact before signing.
 */
export async function getSwapQuote(
  fromSymbol: string,
  toSymbol:   string,
  amountUSD:  number,
): Promise<SwapQuote> {
  const result = await execTwak<SwapQuote>(
    `swap quote --from ${fromSymbol} --to ${toSymbol} --amount-usd ${amountUSD} --chain ${CHAIN}`,
  );
 
  logger.info('TWAK: Swap quote received', {
    from:  fromSymbol,
    to:    toSymbol,
    price: result.executionPrice,
    impact:`${(result.priceImpact * 100).toFixed(3)}%`,
  });
 
  return result;
}
 
// Execute Swap 
 
export interface SwapResult {
  txHash:              string;
  fromToken:           string;
  toToken:             string;
  fromAmount:          number;
  toAmount:            number;
  executionPriceUSD:   number;
  actualSlippage:      number;
  confirmedAt:         string;
}
 
/**
 * executeSwap
 * Locally signs and executes a swap on BSC via TWAK autonomous mode.
 * The private key never leaves the machine — all signing is local.
 *
 * @param fromSymbol   Token to sell (usually USDT)
 * @param toSymbol     Token to buy
 * @param amountUSD    USD value to deploy
 * @param maxSlippage  Max acceptable slippage fraction (e.g. 0.015 = 1.5%)
 */
export async function executeSwap(
  fromSymbol:  string,
  toSymbol:    string,
  amountUSD:   number,
  maxSlippage: number,
): Promise<SwapResult> {
  logger.info('TWAK: Executing swap (local signing)', {
    from:       fromSymbol,
    to:         toSymbol,
    amountUSD,
    maxSlippage:`${(maxSlippage * 100).toFixed(1)}%`,
  });
 
  const slippageBps = Math.round(maxSlippage * 10000); // convert to basis points
 
  const result = await execTwak<SwapResult>(
    `swap exec` +
    ` --from ${fromSymbol}` +
    ` --to ${toSymbol}` +
    ` --amount-usd ${amountUSD}` +
    ` --slippage-bps ${slippageBps}` +
    ` --chain ${CHAIN}` +
    ` --sign-local` +  // enforce local signing (self-custody)
    ` --autonomous`,   // no per-tx approval prompt
  );
 
  logger.info('TWAK: Swap executed ✓', {
    txHash:  result.txHash,
    received:`${result.toAmount} ${result.toToken}`,
  });
 
  return result;
}
 
// Wallet Info
 
/**
 * getWalletAddress
 * Returns the agent wallet address (verifies TWAK keychain is set up).
 */
export async function getWalletAddress(): Promise<string> {
  interface WalletResult { address: string }
  const result = await execTwak<WalletResult>('wallet address');
  return result.address;
}