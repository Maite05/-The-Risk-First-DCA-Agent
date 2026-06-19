import { startScheduler } from './scheduler/scheduler.js';
import { startHttpServer } from './server/http.server.js';
import { logger } from './services/logger.service.js';

async function bootstrap() {
  logger.info('Risk First DCA Agent starting...');
  startHttpServer(Number(process.env.PORT) || 4000);
  startScheduler();
  logger.info('Scheduler armed — next cycle will run on the configured cron interval.');
}

bootstrap();
