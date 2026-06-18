import axios, { AxiosRequestConfig, AxiosResponse } from 'axios';
import { exec } from 'child_process';
import { promisify } from 'util';
import { logger } from './logger.service.js';
 
const execAsync = promisify(exec);
 
export interface X402FetchOptions {
  url: string;
  params?: Record<string, string>;
  headers?: Record<string, string>;
}
 
export interface X402Receipt {
  txHash: string;
  amountPaid: string;
  currency: string;
  raw: string;
}
 
/**
 * fetchWithX402
 * ──────────────────────────────────────────────────────────────────────────────
 * Makes an HTTP GET request, handles 402 payment gate if encountered.
 * Falls back gracefully to API-key-only auth during local dev (before TWAK
 * wallet is funded).
 *
 * @param options  URL, query params, and extra headers
 * @returns        Parsed JSON response body
 */
export async function fetchWithX402<T = unknown>(options: X402FetchOptions): Promise<T> {
  const { url, params = {}, headers = {} } = options;
 
  const config: AxiosRequestConfig = {
    params,
    headers,
    validateStatus: (s) => s < 500, // don't throw on 402
  };
 
  logger.info('x402: Sending data request', { url, params });
 
  //First attempt 
  const firstResponse: AxiosResponse = await axios.get(url, config);
 
  if (firstResponse.status === 200) {
    logger.info('x402: Request succeeded (no payment gate on this endpoint)');
    return firstResponse.data as T;
  }
 
  if (firstResponse.status !== 402) {
    throw new Error(`x402: Unexpected status ${firstResponse.status} from ${url}`);
  }
 
  // 402 received trigger micropayment 
  const paymentInfo = firstResponse.data?.payment ?? firstResponse.data?.error ?? {};
  logger.info('x402: Payment required — initiating TWAK micropayment', {
    amount:   paymentInfo?.amount   ?? 'unknown',
    currency: paymentInfo?.currency ?? 'unknown',
    network:  paymentInfo?.network  ?? 'bsc',
  });
 
  const receipt = await signX402Payment(url, paymentInfo);
 
  //Retry with payment receipt 
  logger.info('x402: Payment confirmed — retrying request with receipt', {
    txHash: receipt.txHash,
  });
 
  const secondResponse: AxiosResponse = await axios.get(url, {
    ...config,
    headers: {
      ...headers,
      'X-Payment':        receipt.raw,
      'X-Payment-TxHash': receipt.txHash,
    },
    validateStatus: undefined, // throw on non-2xx now
  });
 
  logger.info('x402: Data received after micropayment ✓');
  return secondResponse.data as T;
}
 
/**
 * signX402Payment
 * ──────────────────────────────────────────────────────────────────────────────
 * Calls the TWAK CLI to sign and broadcast the x402 micropayment.
 * The agent's own wallet funds these payments — fully autonomous, self-custody.
 *
 * @param url          The gated endpoint being paid for
 * @param paymentInfo  Payment details from the 402 response body
 * @returns            X402Receipt with txHash and raw receipt string
 */
async function signX402Payment(
  url: string,
  paymentInfo: Record<string, unknown>,
): Promise<X402Receipt> {
  try {
    // twak x402 pay signs the payment using the configured agent wallet keychain
    // and returns a JSON receipt: { txHash, amount, currency, receiptToken }
    const { stdout, stderr } = await execAsync(
      `twak x402 pay --url "${url}" --chain bsc --output json`,
    );
 
    if (stderr && !stdout) {
      throw new Error(`twak x402 pay stderr: ${stderr}`);
    }
 
    const parsed = JSON.parse(stdout.trim());
    return {
      txHash:     parsed.txHash    ?? parsed.tx_hash ?? '',
      amountPaid: parsed.amount    ?? String(paymentInfo?.amount ?? '0'),
      currency:   parsed.currency  ?? String(paymentInfo?.currency ?? 'USDT'),
      raw:        parsed.receipt   ?? stdout.trim(),
    };
 
  } catch (err: unknown) {
    const error = err as Error;
 
    //Dev fallback: twak not installed / wallet not funded 
    if (
      error.message?.includes('not found') ||
      error.message?.includes('ENOENT') ||
      error.message?.includes('command not found')
    ) {
      logger.warn('x402: twak CLI unavailable — using dev stub receipt (no real payment)');
      return {
        txHash:     '0xDEV_STUB_NO_REAL_PAYMENT',
        amountPaid: '0',
        currency:   'USDT',
        raw:        'dev-stub-receipt',
      };
    }
 
    logger.error('x402: Payment signing failed', { error: error.message });
    throw error;
  }
}
 