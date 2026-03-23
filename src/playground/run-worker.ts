import "dotenv/config";
import { createTicketWorker, closeWorker } from "../queue/ticketWorker";

/**
 * Standalone PM Agent worker
 * Run this in a separate terminal to process tickets from the queue
 */
async function main() {
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║    Product Manager Agent - Worker Process               ║");
  console.log("║    Listening for tickets from the queue...              ║");
  console.log("╚══════════════════════════════════════════════════════════╝\n");

  const worker = createTicketWorker();

  console.log("\n💡 Press Ctrl+C to stop the worker\n");

  // Handle graceful shutdown
  const shutdown = async () => {
    console.log("\n\n🛑 Shutting down worker...");
    await closeWorker(worker);
    console.log("✅ Worker stopped successfully");
    process.exit(0);
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  // Keep the process alive
  await new Promise(() => {}); // Never resolves
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
