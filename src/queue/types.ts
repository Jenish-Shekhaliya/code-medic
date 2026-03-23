/**
 * Job data types for the ticket processing queue
 */

export type TicketCreatedJobData = {
  ticketId: string;
  summary: string;
  type: "bug" | "question" | "feature";
  suspected_area: "backend" | "frontend" | "unknown";
};

export type TicketProcessedJobResult = {
  ticketId: string;
  assigned_to: string;
  priority: string;
  urgency: string;
  status: "assigned";
};
