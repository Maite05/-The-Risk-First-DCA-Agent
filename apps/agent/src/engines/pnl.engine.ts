export class PnlEngine {
  calculate(
    currentValue: number,
    invested: number
  ): number {
    return currentValue - invested;
  }
}