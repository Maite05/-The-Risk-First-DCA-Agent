export class SlippageGuard {
  validate(slippage: number): boolean {
    return slippage <= 0.015;
  }
}