# Product Manager Agent

The Product Manager Agent is responsible for analyzing support tickets from the database and making intelligent handoff decisions to route them to the appropriate team members.

## Overview

When a support ticket is created by the Support Agent, it sits in the database with status `open`. The Product Manager Agent:

1. **Fetches tickets** from the database (by ID or all open tickets)
2. **Analyzes** each ticket considering:
   - Ticket type (bug, question, feature)
   - Suspected area (backend, frontend, unknown)
   - Confidence level
   - Reproduction steps and behavior details
3. **Makes decisions** about:
   - **Priority**: critical, high, medium, low
   - **Urgency**: immediate, today, this_week, next_sprint
   - **Assignment**: backend, frontend, qa
   - **Context**: Brief guidance for the assigned team
4. **Updates the database** with the handoff decision
5. **Changes ticket status** from `open` to `assigned`

## Decision Logic

### Priority Levels
- **critical**: System down, data loss, security issues
- **high**: Major functionality broken, many users affected
- **medium**: Feature issues, some users affected
- **low**: Minor bugs, enhancement requests, questions

### Urgency Levels
- **immediate**: Fix within hours
- **today**: Fix same day
- **this_week**: Fix within the week
- **next_sprint**: Plan for next iteration

### Assignment Logic
- **backend**: APIs, database, auth, server errors (when suspected_area: backend)
- **frontend**: UI, buttons, forms, display issues (when suspected_area: frontend)
- **qa**: Unclear issues, needs investigation (when suspected_area: unknown OR low confidence)

## Usage

### Setup Database

First, ensure your database is set up with the proper schema:

```bash
npm run db:setup
```

This creates the `tickets` table with all necessary fields and indexes.

### Run the PM Agent

Use the interactive playground:

```bash
npm run playground:pm
```

This provides three options:
1. **Process all open tickets** - Analyzes and assigns all tickets with status `open`
2. **Process specific ticket** - Analyzes a single ticket by ID
3. **View all open tickets** - Lists all unassigned tickets in the database

### Programmatic Usage

```typescript
import { runProductManagerAgent } from "./agents/productManager/agent";

// Process a specific ticket
const decision = await runProductManagerAgent({ ticketId: "123" });
console.log(decision);
// Output:
// {
//   ticket_id: "123",
//   priority: "high",
//   urgency: "today",
//   assigned_to: "backend",
//   context_for_assignee: "Check API authentication endpoint",
//   reasoning: "Login failures suggest backend auth issue..."
// }

// Process all open tickets
const decisions = await runProductManagerAgent({ processAllOpen: true });
console.log(`Assigned ${decisions.length} tickets`);
```

## Database Schema

The PM Agent interacts with these ticket fields:

```sql
-- Read fields
- id, summary, type, suspected_area
- repro_steps, expected_behavior, actual_behavior
- confidence, status, created_at

-- Updated fields
- assigned_to (backend | frontend | qa)
- priority (critical | high | medium | low)
- urgency (immediate | today | this_week | next_sprint)
- status (changed from 'open' to 'assigned')
```

## Complete Workflow

1. **Customer contacts support** → Support Agent creates ticket (status: `open`)
2. **PM Agent reviews ticket** → Analyzes and makes decision
3. **Ticket updated** → Status: `assigned`, with priority/urgency/assignment
4. **Respective agent picks up** → Backend/Frontend/QA agent handles ticket

## Example Output

```json
{
  "ticket_id": "42",
  "priority": "high",
  "urgency": "today",
  "assigned_to": "backend",
  "context_for_assignee": "Database query timing out on user dashboard. Check indexes and query optimization.",
  "reasoning": "High priority due to user impact. Backend suspected based on database performance issue. Should be fixed today as multiple users are affected."
}
```

## Architecture

```
┌─────────────────┐
│  Support Agent  │ → Creates ticket (status: open)
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Database     │ ← Stores ticket
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│   PM Agent      │ → Analyzes & decides
└────────┬────────┘
         │
         ▼
┌─────────────────┐
│    Database     │ ← Updates with decision (status: assigned)
└────────┬────────┘
         │
         ├─────────────┬─────────────┐
         ▼             ▼             ▼
┌──────────────┐ ┌──────────┐ ┌──────────┐
│Backend Agent │ │Frontend  │ │QA Agent  │
│              │ │Agent     │ │          │
└──────────────┘ └──────────┘ └──────────┘
```

## Next Steps

- Backend Engineer Agent: Handles tickets assigned to backend
- Frontend Engineer Agent: Handles tickets assigned to frontend
- QA Agent: Investigates unclear tickets and validates fixes
