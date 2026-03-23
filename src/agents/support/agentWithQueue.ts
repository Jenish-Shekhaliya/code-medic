import { runSupportAgent, RunSupportAgentOptions } from "./agent";
import { insertTicket } from "../../tools/database.tool";
import { enqueueTicket } from "../../queue/ticketQueue";
import { Ticket } from "../../contracts/ticket";

export type RunSupportAgentWithQueueResult =
  | { type: "clarification"; message: string }
  | { type: "ticket_created"; ticketId: string; ticket: Ticket };

/**
 * Run support agent and automatically enqueue the ticket for PM processing
 * This is the main entry point for the automated workflow
 */
export async function runSupportAgentWithQueue(
  userMessage: string,
  options: RunSupportAgentOptions = {}
): Promise<RunSupportAgentWithQueueResult> {
  // Run the support agent
  const result = await runSupportAgent(userMessage, options);

  // If it's a clarification question, return it
  if ("clarification" in result) {
    return {
      type: "clarification",
      message: result.clarification,
    };
  }

  // It's a complete ticket - save to database
  const { id: ticketId } = await insertTicket(result);
  console.log(`📝 Ticket #${ticketId} created in database`);

  // Enqueue the ticket for PM processing
  await enqueueTicket({
    ticketId,
    summary: result.summary,
    type: result.type,
    suspected_area: result.suspected_area,
  });

  return {
    type: "ticket_created",
    ticketId,
    ticket: result,
  };
}
