/** Product Manager handoff decision — aligns with tickets table columns */
export type HandoffDecision = {
  ticket_id: string;
  priority: "critical" | "high" | "medium" | "low";
  urgency: "immediate" | "today" | "this_week" | "next_sprint";
  assigned_to: "backend" | "frontend" | "qa";
  context_for_assignee: string;
  reasoning: string;
};
