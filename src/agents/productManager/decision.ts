import type { HandoffDecision } from "../../contracts/decision";

export type { HandoffDecision };

export function normalizeHandoffDecision(raw: Record<string, unknown>): HandoffDecision {
  const validPriorities = ["critical", "high", "medium", "low"];
  const priority = validPriorities.includes(String(raw.priority))
    ? (raw.priority as "critical" | "high" | "medium" | "low")
    : "medium";

  const validUrgencies = ["immediate", "today", "this_week", "next_sprint"];
  const urgency = validUrgencies.includes(String(raw.urgency))
    ? (raw.urgency as "immediate" | "today" | "this_week" | "next_sprint")
    : "this_week";

  const validAssignments = ["backend", "frontend", "qa"];
  const assigned_to = validAssignments.includes(String(raw.assigned_to))
    ? (raw.assigned_to as "backend" | "frontend" | "qa")
    : "qa";

  return {
    ticket_id: String(raw.ticket_id ?? ""),
    priority,
    urgency,
    assigned_to,
    context_for_assignee: String(raw.context_for_assignee ?? ""),
    reasoning: String(raw.reasoning ?? ""),
  };
}
