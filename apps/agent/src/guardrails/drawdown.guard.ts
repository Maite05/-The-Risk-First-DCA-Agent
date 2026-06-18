export class DrawdownGuard {
  validate(
    currentValue: number,
    previousValue: number
  ): boolean {
    const drawdown =
      (previousValue - currentValue) /
      previousValue;

    return drawdown < 0.15;
  }
}