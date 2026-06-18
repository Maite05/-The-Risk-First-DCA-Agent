import { createLogger, format, transports, Logger } from 'winston';
import { existsSync, mkdirSync } from 'fs';
import { LOGS_DIR } from '../config/constants.js';
 
if (!existsSync(LOGS_DIR)) mkdirSync(LOGS_DIR, { recursive: true });
 
const { combine, timestamp, printf, colorize } = format;
 
const lineFormat = printf(({ level, message, timestamp, ...meta }) => {
  const metaStr = Object.keys(meta).length
    ? '\n  ' + JSON.stringify(meta, null, 2).replace(/\n/g, '\n  ')
    : '';
  return `[${timestamp}] ${level.toUpperCase().padEnd(7)} ${message}${metaStr}`;
});
 
export const logger: Logger = createLogger({
  level: 'info',
  format: combine(timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }), lineFormat),
  transports: [
    new transports.Console({
      format: combine(
        colorize(),
        timestamp({ format: 'HH:mm:ss' }),
        lineFormat,
      ),
    }),
    new transports.File({ filename: `${LOGS_DIR}/agent.log` }),
    new transports.File({ filename: `${LOGS_DIR}/trades.log`, level: 'info' }),
    new transports.File({ filename: `${LOGS_DIR}/errors.log`, level: 'error' }),
  ],
});