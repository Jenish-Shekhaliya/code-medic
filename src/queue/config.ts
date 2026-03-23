import { ConnectionOptions } from "bullmq";

/**
 * Redis connection configuration for BullMQ
 * Set REDIS_URL in .env to override defaults
 */
export const redisConnection: ConnectionOptions = {
  host: process.env.REDIS_HOST || "localhost",
  port: parseInt(process.env.REDIS_PORT || "6379", 10),
  // Optional: Add password if needed
  // password: process.env.REDIS_PASSWORD,
};

/**
 * Queue names
 */
export const QUEUE_NAMES = {
  TICKET_PROCESSING: "ticket-processing",
} as const;
