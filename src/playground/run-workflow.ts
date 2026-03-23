import "dotenv/config";
import * as readline from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { runSupportAgentWithQueue } from "../agents/support/agentWithQueue";
import { createTicketWorker, closeWorker } from "../queue/ticketWorker";
import { closeQueue, getQueueStats } from "../queue/ticketQueue";

/**
 * Unified workflow: Support Agent → Queue → PM Agent
 * This demonstrates the full automated pipeline
 */
async function main() {
  const rl = readline.createInterface({ input, output });

  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║       Code Medic - Automated Workflow                    ║");
  console.log("║  Support Agent → Queue → Product Manager Agent           ║");
  console.log("╚══════════════════════════════════════════════════════════╝\n");

  // Start the PM Agent worker
  console.log("🚀 Starting Product Manager worker...\n");
  const worker = createTicketWorker();

  console.log("\n📞 Support Agent ready - Describe your issue");
  console.log(
    "   (Type 'stats' to see queue status, 'exit' or 'quit' to stop)\n"
  );

  const sessionId = "workflow-session";

  while (true) {
    const userMessage = await rl.question("You: ");
    const trimmed = userMessage.trim().toLowerCase();

    if (!trimmed || trimmed === "exit" || trimmed === "quit") {
      break;
    }

    // Show queue stats
    if (trimmed === "stats") {
      const stats = await getQueueStats();
      console.log("\n📊 Queue Statistics:");
      console.log(`   Waiting: ${stats.waiting}`);
      console.log(`   Active: ${stats.active}`);
      console.log(`   Completed: ${stats.completed}`);
      console.log(`   Failed: ${stats.failed}\n`);
      continue;
    }

    try {
      const result = await runSupportAgentWithQueue(userMessage, { sessionId });

      if (result.type === "clarification") {
        console.log("\n🤖 Agent:", result.message, "\n");
      } else if (result.type === "ticket_created") {
        console.log("\n✅ Ticket Created!");
        console.log(`   Ticket ID: #${result.ticketId}`);
        console.log(`   Summary: ${result.ticket.summary}`);
        console.log(`   Type: ${result.ticket.type}`);
        console.log(`   Suspected Area: ${result.ticket.suspected_area}`);
        console.log(
          `   Confidence: ${(result.ticket.confidence * 100).toFixed(0)}%`
        );
        console.log("\n⏳ Ticket queued for Product Manager analysis...\n");
        console.log("   (The PM Agent worker will process it automatically)\n");
      }
    } catch (err) {
      console.error("\n❌ Error:", err instanceof Error ? err.message : err);
      console.log();
    }
  }

  // Cleanup
  console.log("\n🛑 Shutting down...");
  await closeWorker(worker);
  await closeQueue();
  rl.close();
  console.log("✅ Goodbye!\n");

  // Force exit after cleanup (BullMQ sometimes keeps process alive)
  process.exit(0);
}

// Handle graceful shutdown
process.on("SIGINT", async () => {
  console.log("\n\n🛑 Received SIGINT, shutting down gracefully...");
  process.exit(0);
});

process.on("SIGTERM", async () => {
  console.log("\n\n🛑 Received SIGTERM, shutting down gracefully...");
  process.exit(0);
});

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
