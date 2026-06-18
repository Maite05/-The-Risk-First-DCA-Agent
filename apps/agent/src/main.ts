import { startScheduler } from "./scheduler/scheduler";

async function bootstrap() {
  console.log("Risk First DCA Agent Started");
  startScheduler();
}

bootstrap();