import cron from 'node-cron';
import { executeTradingWorkflow } from '../workflows/trading.workflow.js';
import { ENV } from '../config/env.js';
import { logger } from '../services/logger.service.js';

function runCycle(): void {
  executeTradingWorkflow().catch((err: Error) => {
    logger.error('DCA cycle failed', { error: err.message });
  });
}

export function startScheduler() {
  const cronExpression = `0 */${ENV.DCA_INTERVAL_HOURS} * * *`;
  cron.schedule(cronExpression, runCycle);
  logger.info(`Scheduled DCA cycle: ${cronExpression} (every ${ENV.DCA_INTERVAL_HOURS}h)`);

  if (process.env.RUN_ON_START === 'true') {
    logger.info('RUN_ON_START=true — running first cycle immediately');
    runCycle();
  }
}
