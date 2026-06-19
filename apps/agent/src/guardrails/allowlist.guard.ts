import { ALLOWED_SYMBOLS } from "../config/allowlist.js";

export class AllowlistGuard {
  validate(symbol: string): boolean {
    return ALLOWED_SYMBOLS.has(symbol);
  }
}