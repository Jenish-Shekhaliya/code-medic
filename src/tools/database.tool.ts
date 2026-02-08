import pg from "pg";
import { config } from "../config";
import type { Ticket } from "../contracts/ticket";

const { Pool } = pg;

let pool: pg.Pool | null = null;

function getPool(): pg.Pool {
  if (!pool) {
    pool = new Pool({ connectionString: config.databaseUrl });
  }
  return pool;
}

/** Normalize JSONB repro_steps to string[] (handles null, object, or array from pg) */
function normalizeReproSteps(value: unknown): string[] {
  if (value == null) return [];
  if (Array.isArray(value)) return value.map(String);
  if (typeof value === "string") {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed.map(String) : [];
    } catch {
      return [];
    }
  }
  return [];
}

/** Normalize LLM output to match Ticket + DB schema (e.g. suspected_area array → single value, confidence string → number). */
export function normalizeTicket(raw: Record<string, unknown>): Ticket {
  const suspected_area = Array.isArray(raw.suspected_area)
    ? (raw.suspected_area[0] as string) ?? "unknown"
    : (raw.suspected_area as string) ?? "unknown";
  const validArea =
    suspected_area === "backend" || suspected_area === "frontend"
      ? suspected_area
      : "unknown";

  let confidence = 0.5;
  if (typeof raw.confidence === "number" && raw.confidence >= 0 && raw.confidence <= 1) {
    confidence = raw.confidence;
  } else if (typeof raw.confidence === "string") {
    const c = raw.confidence.toLowerCase();
    if (c === "high") confidence = 0.9;
    else if (c === "medium" || c === "mid") confidence = 0.6;
    else if (c === "low") confidence = 0.3;
  }

  return {
    summary: String(raw.summary ?? ""),
    type:
      raw.type === "bug" || raw.type === "question" || raw.type === "feature"
        ? raw.type
        : "question",
    suspected_area: validArea,
    repro_steps: Array.isArray(raw.repro_steps)
      ? raw.repro_steps.map(String)
      : [],
    expected_behavior:
      raw.expected_behavior != null ? String(raw.expected_behavior) : undefined,
    actual_behavior:
      raw.actual_behavior != null ? String(raw.actual_behavior) : undefined,
    confidence,
  };
}

export type InsertTicketResult = { id: string };

/** Insert a ticket into the tickets table. Uses default status 'open'. */
export async function insertTicket(ticket: Ticket): Promise<InsertTicketResult> {
  const client = getPool();
  const res = await client.query(
    `INSERT INTO tickets (
      summary, type, suspected_area, repro_steps,
      expected_behavior, actual_behavior, confidence, status
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'open')
    RETURNING id`,
    [
      ticket.summary,
      ticket.type,
      ticket.suspected_area,
      JSON.stringify(ticket.repro_steps),
      ticket.expected_behavior ?? null,
      ticket.actual_behavior ?? null,
      ticket.confidence,
    ]
  );
  const row = res.rows[0];
  if (!row?.id) throw new Error("Insert did not return id");
  return { id: String(row.id) };
}

export type TicketRow = Ticket & {
  id: string;
  status: string;
  created_at?: Date;
};

/** Fetch a single ticket by ID */
export async function getTicketById(ticketId: string): Promise<TicketRow | null> {
  const client = getPool();
  const res = await client.query(
    `SELECT id, summary, type, suspected_area, repro_steps,
            expected_behavior, actual_behavior, confidence, status, created_at
     FROM tickets WHERE id = $1`,
    [ticketId]
  );

  if (res.rows.length === 0) return null;

  const row = res.rows[0];
  return {
    id: String(row.id),
    summary: row.summary,
    type: row.type,
    suspected_area: row.suspected_area,
    repro_steps: normalizeReproSteps(row.repro_steps),
    expected_behavior: row.expected_behavior ?? undefined,
    actual_behavior: row.actual_behavior ?? undefined,
    confidence: Number(row.confidence),
    status: row.status,
    created_at: row.created_at,
  };
}

/** Fetch all open tickets (status = 'open') */
export async function getOpenTickets(): Promise<TicketRow[]> {
  const client = getPool();
  const res = await client.query(
    `SELECT id, summary, type, suspected_area, repro_steps,
            expected_behavior, actual_behavior, confidence, status, created_at
     FROM tickets
     WHERE status = 'open'
     ORDER BY created_at DESC`
  );

  return res.rows.map((row) => ({
    id: String(row.id),
    summary: row.summary,
    type: row.type,
    suspected_area: row.suspected_area,
    repro_steps: normalizeReproSteps(row.repro_steps),
    expected_behavior: row.expected_behavior ?? undefined,
    actual_behavior: row.actual_behavior ?? undefined,
    confidence: Number(row.confidence),
    status: row.status,
    created_at: row.created_at,
  }));
}

/** Update ticket status */
export async function updateTicketStatus(
  ticketId: string,
  status: string
): Promise<void> {
  const client = getPool();
  await client.query(
    `UPDATE tickets SET status = $1 WHERE id = $2`,
    [status, ticketId]
  );
}

/** Update ticket with handoff decision (assignment, priority, urgency) */
export async function updateTicketWithHandoff(
  ticketId: string,
  assignedTo: string,
  priority: string,
  urgency: string
): Promise<void> {
  const client = getPool();
  await client.query(
    `UPDATE tickets
     SET assigned_to = $1, priority = $2, urgency = $3, status = 'assigned'
     WHERE id = $4`,
    [assignedTo, priority, urgency, ticketId]
  );
}
