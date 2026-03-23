import { Worker, Job } from "bullmq";
import { redisConnection, QUEUE_NAMES } from "./config";
import { TicketCreatedJobData, TicketProcessedJobResult } from "./types";
import { runProductManagerAgent } from "../agents/productManager/agent";

/**
 * Process a ticket job - analyze and assign via PM Agent
 */
async function processTicketJob(
  job: Job<TicketCreatedJobData>
): Promise<TicketProcessedJobResult> {
  const { ticketId, summary, type, suspected_area } = job.data;

  console.log(`\n🔄 Processing ticket #${ticketId}...`);
  console.log(`   Summary: ${summary}`);
  console.log(`   Type: ${type} | Area: ${suspected_area}`);

  try {
    // Run PM Agent to analyze and assign
    const decision = await runProductManagerAgent({ ticketId });

    if (Array.isArray(decision)) {
      throw new Error("Expected single decision, got array");
    }

    console.log(`✅ Ticket #${ticketId} assigned to: ${decision.assigned_to}`);
    console.log(`   Priority: ${decision.priority} | Urgency: ${decision.urgency}`);
    console.log(`   Reasoning: ${decision.reasoning}`);

    return {
      ticketId,
      assigned_to: decision.assigned_to,
      priority: decision.priority,
      urgency: decision.urgency,
      status: "assigned",
    };
  } catch (error) {
    console.error(`❌ Failed to process ticket #${ticketId}:`, error);
    throw error; // BullMQ will retry based on job config
  }
}

/**
 * Create and start the ticket processing worker
 */
export function createTicketWorker(): Worker<TicketCreatedJobData, TicketProcessedJobResult> {
  const worker = new Worker<TicketCreatedJobData, TicketProcessedJobResult>(
    QUEUE_NAMES.TICKET_PROCESSING,
    processTicketJob,
    {
      connection: redisConnection,
      concurrency: 3, // Process up to 3 tickets concurrently
    }
  );

  // Event listeners
  worker.on("completed", (job) => {
    console.log(`\n✨ Job ${job.id} completed successfully`);
  });

  worker.on("failed", (job, err) => {
    console.error(`\n❌ Job ${job?.id} failed:`, err.message);
  });

  worker.on("error", (err) => {
    console.error("\n❌ Worker error:", err);
  });

  console.log("👷 Ticket worker started, waiting for jobs...");

  return worker;
}

/**
 * Gracefully close the worker
 */
export async function closeWorker(worker: Worker): Promise<void> {
  await worker.close();
  console.log("👷 Ticket worker stopped");
}
