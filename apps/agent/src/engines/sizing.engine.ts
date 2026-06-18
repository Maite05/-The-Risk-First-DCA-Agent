export class SizingEngine {
  calculate(score: number, capital: number): number {
    let percentage = 0.01;

    if (score <= 20) percentage = 0.10;
    else if (score <= 40) percentage = 0.07;
    else if (score <= 60) percentage = 0.04;
    else if (score <= 80) percentage = 0.02;

    return capital * percentage;
  }
}