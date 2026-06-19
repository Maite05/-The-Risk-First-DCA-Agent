import { SIZING_BANDS, SizingBand } from '../config/constants.js';

export interface SizingResult {
  band: SizingBand;
  allocationUSD: number;
}

/**
 * SIZING ENGINE
 * Maps the current Fear & Greed score to a SIZING_BANDS row, then
 * converts the band's fraction into a dollar amount of available capital.
 */
export class SizingEngine {
  calculate(score: number, capital: number): SizingResult {
    const band =
      SIZING_BANDS.find((b) => score >= b.min && score <= b.max) ??
      SIZING_BANDS[SIZING_BANDS.length - 1];

    return {
      band,
      allocationUSD: capital * band.fraction,
    };
  }
}
