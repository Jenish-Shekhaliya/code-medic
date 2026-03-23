import { Queue } from "bullmq";
import { redisConnection, QUEUE_NAMES } from "./config";
import { TicketCreatedJobData } from "./types";

/**
 * Queue for processing newly created tickets
 */
export const ticketQueue = new Queue<TicketCreatedJobData>(
  QUEUE_NAMES.TICKET_PROCESSING,
  {
    connection: redisConnection,
    defaultJobOptions: {
      attempts: 3,
      backoff: {
        type: "exponential",
        delay: 2000, // 2 seconds, then 4, then 8
      },
      removeOnComplete: {
        count: 100, // Keep last 100 completed jobs
      },
      removeOnFail: {
        count: 50, // Keep last 50 failed jobs
      },
    },
  }
);

/**
 * Add a new ticket to the processing queue
 */
export async function enqueueTicket(data: TicketCreatedJobData): Promise<void> {
  await ticketQueue.add("process-ticket", data, {
    // Optional: Add priority based on keywords
    priority: data.type === "bug" ? 10 : 5,
  });

  console.log(`✅ Ticket ${data.ticketId} added to processing queue`);
}

/**
 * Get queue statistics
 */
export async function getQueueStats() {
  const [waiting, active, completed, failed] = await Promise.all([
    ticketQueue.getWaitingCount(),
    ticketQueue.getActiveCount(),
    ticketQueue.getCompletedCount(),
    ticketQueue.getFailedCount(),
  ]);

  return { waiting, active, completed, failed };
}

/**
 * Close the queue connection gracefully
 */
export async function closeQueue(): Promise<void> {
  await ticketQueue.close();
}
