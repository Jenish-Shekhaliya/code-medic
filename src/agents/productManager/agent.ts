import { openai } from "../../llm/openai";
import { PRODUCT_MANAGER_PROMPT } from "./prompt";
import { HandoffDecision, normalizeHandoffDecision } from "./decision";
import { getTicketById, getOpenTickets, updateTicketWithHandoff, TicketRow } from "../../tools/database.tool";

export type RunProductManagerOptions = {
  /** Specific ticket ID to analyze */
  ticketId?: string;
  /** If true, processes all open tickets */
  processAllOpen?: boolean;
};

/**
 * Product Manager Agent - analyzes tickets and makes handoff decisions
 * Can process a specific ticket or all open tickets
 */
export async function runProductManagerAgent(
  options: RunProductManagerOptions = {}
): Promise<HandoffDecision | HandoffDecision[]> {
  const { ticketId, processAllOpen } = options;

  // Fetch ticket(s)
  let tickets: TicketRow[];

  if (ticketId) {
    const ticket = await getTicketById(ticketId);
    if (!ticket) {
      throw new Error(`Ticket ${ticketId} not found`);
    }
    tickets = [ticket];
  } else if (processAllOpen) {
    tickets = await getOpenTickets();
    if (tickets.length === 0) {
      throw new Error("No open tickets found");
    }
  } else {
    throw new Error("Must provide either ticketId or processAllOpen option");
  }

  // Process each ticket
  const decisions: HandoffDecision[] = [];

  for (const ticket of tickets) {
    const decision = await analyzeTicket(ticket);
    decisions.push(decision);

    // Update ticket with handoff decision (status, assignment, priority, urgency)
    await updateTicketWithHandoff(
      ticket.id,
      decision.assigned_to,
      decision.priority,
      decision.urgency
    );
  }

  return ticketId ? decisions[0] : decisions;
}

/**
 * Analyze a single ticket and make handoff decision
 */
async function analyzeTicket(ticket: TicketRow): Promise<HandoffDecision> {
  const ticketContext = formatTicketForAnalysis(ticket);

  const messages: Array<{ role: "system" | "user"; content: string }> = [
    { role: "system", content: PRODUCT_MANAGER_PROMPT },
    {
      role: "user",
      content: `Analyze this ticket and make a handoff decision:\n\n${ticketContext}`
    },
  ];

  const response = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    temperature: 0.3,
    messages,
  });

  const content = response.choices[0].message.content?.trim();

  if (!content) {
    throw new Error("Empty response from Product Manager Agent");
  }

  // Parse JSON response
  try {
    const raw = JSON.parse(content) as Record<string, unknown>;
    // Ensure ticket_id is set
    raw.ticket_id = ticket.id;
    return normalizeHandoffDecision(raw);
  } catch (err) {
    throw new Error(`Invalid JSON from Product Manager Agent: ${err}`);
  }
}

/**
 * Format ticket data for LLM analysis
 */
function formatTicketForAnalysis(ticket: TicketRow): string {
  const lines = [
    `Ticket ID: ${ticket.id}`,
    `Summary: ${ticket.summary}`,
    `Type: ${ticket.type}`,
    `Suspected Area: ${ticket.suspected_area}`,
    `Confidence: ${(ticket.confidence * 100).toFixed(0)}%`,
    `Status: ${ticket.status}`,
  ];

  if (ticket.repro_steps && ticket.repro_steps.length > 0) {
    lines.push(`Reproduction Steps:`);
    ticket.repro_steps.forEach((step, i) => {
      lines.push(`  ${i + 1}. ${step}`);
    });
  }

  if (ticket.expected_behavior) {
    lines.push(`Expected Behavior: ${ticket.expected_behavior}`);
  }

  if (ticket.actual_behavior) {
    lines.push(`Actual Behavior: ${ticket.actual_behavior}`);
  }

  if (ticket.created_at) {
    lines.push(`Created: ${ticket.created_at.toISOString()}`);
  }

  return lines.join("\n");
}
