/**
 * TOKEN ALLOWLIST
 * ──────────────────────────────────────────────────────────────────────────────
 * Restricted to the top 10 eligible hackathon tokens by BSC liquidity.
 * Every token symbol is verified against the 149-token competition list.
 * The guardrail layer checks this before every single TWAK execution.
 */

import { Token } from '../models/token.js';

export const TOKEN_ALLOWLIST: Token[] = [
  {
    symbol: 'ETH',
    name: 'Ethereum (BEP-20)',
    bscAddress: '0x2170Ed0880ac9A755fd29B2688956BD959F933F8',
    cmcId: 1027,
    decimals: 18,
  },
  {
    symbol: 'USDT',
    name: 'Tether USD (BEP-20)',
    bscAddress: '0x55d398326f99059fF775485246999027B3197955',
    cmcId: 825,
    decimals: 18,
    isStable: true,
  },
  {
    symbol: 'ADA',
    name: 'Cardano (BEP-20)',
    bscAddress: '0x3EE2200Efb3400fAbB9AacF31297cBdD1d435D47',
    cmcId: 2010,
    decimals: 18,
  },
  {
    symbol: 'DOGE',
    name: 'Dogecoin (BEP-20)',
    bscAddress: '0xbA2aE424d960c26247Dd6c32edC70B295c744C43',
    cmcId: 74,
    decimals: 8,
  },
  {
    symbol: 'LINK',
    name: 'Chainlink (BEP-20)',
    bscAddress: '0xF8A0BF9cF54Bb92F17374d9e9A321E6a111a51bD',
    cmcId: 1975,
    decimals: 18,
  },
  {
    symbol: 'AVAX',
    name: 'Avalanche (BEP-20)',
    bscAddress: '0x1CE0c2827e2eF14D5C4f29a091d735A204794041',
    cmcId: 5805,
    decimals: 18,
  },
  {
    symbol: 'UNI',
    name: 'Uniswap (BEP-20)',
    bscAddress: '0xBf5140A22578168FD562DCcF235E5D43A02ce9B1',
    cmcId: 7083,
    decimals: 18,
  },
  {
    symbol: 'AAVE',
    name: 'Aave (BEP-20)',
    bscAddress: '0xfb6115445Bff7b52FeB98650C87f44907E58f802',
    cmcId: 7278,
    decimals: 18,
  },
  {
    symbol: 'CAKE',
    name: 'PancakeSwap',
    bscAddress: '0x0E09FaBB73Bd3Ade0a17ECC321fD13a19e81cE82',
    cmcId: 7186,
    decimals: 18,
  },
  {
    symbol: 'DAI',
    name: 'Dai Stablecoin (BEP-20)',
    bscAddress: '0x1AF3F329e8BE154074D8769D1FFa4eE058B1DBc3',
    cmcId: 4943,
    decimals: 18,
    isStable: true,
  },
];

export const ALLOWED_SYMBOLS = new Set(TOKEN_ALLOWLIST.map((t) => t.symbol));

export const TRADEABLE_TOKENS: Token[] = TOKEN_ALLOWLIST.filter((t) => !t.isStable);