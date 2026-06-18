import { Token } from "../models/token";

export class TokenSelectionEngine {
  select<T extends { volume30d: number }>(tokens: T[]): T[] {
    return tokens
      .sort((a, b) => b.volume30d - a.volume30d)
      .slice(0, 3);
  }
}

