import { TOKEN_ALLOWLIST } from "../config/allowlist";

export class AllowlistGuard {
  validate(symbol: string): boolean {
    return TOKEN_ALLOWLIST.includes(symbol);
  }
}