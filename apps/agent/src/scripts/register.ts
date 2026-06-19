/**
 * One-off script: registers the agent wallet on the BSC competition contract.
 * Run once before the trading window opens — not part of the recurring DCA cycle.
 *   pnpm --filter agent run register
 */
import { registerForCompetition } from '../services/twak.service.js';
import { logger } from '../services/logger.service.js';

registerForCompetition()
  .then((result) => {
    logger.info('Competition registration complete', result);
    process.exit(0);
  })
  .catch((err: Error) => {
    logger.error('Competition registration failed', { error: err.message });
    process.exit(1);
  });
