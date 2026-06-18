export class TradeLimitGuard {
  validate(
    tradeValue: number,
    portfolioValue: number
  ): boolean {
    return tradeValue <= portfolioValue * 0.10;
  }
}
