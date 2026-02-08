export type Ticket = {
  summary: string;
  type: "bug" | "question" | "feature";
  suspected_area: "backend" | "frontend" | "unknown";
  repro_steps: string[];
  expected_behavior?: string;
  actual_behavior?: string;
  confidence: number; // 0–1, how confident the agent is
};
