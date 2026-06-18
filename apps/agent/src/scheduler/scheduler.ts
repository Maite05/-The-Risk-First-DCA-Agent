import cron from "node-cron";
import { executeTradingWorkflow } from "../workflows/trading.workflow";

export function startScheduler() {
  cron.schedule("0 */4 * * *", async () => {
    await executeTradingWorkflow();
  });
}