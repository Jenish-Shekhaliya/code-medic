# Automated Workflow Guide

## Overview

The Code Medic system now includes an **automated workflow** that seamlessly connects the Support Agent to the Product Manager Agent using **BullMQ** (a Redis-based queue system).

```
┌─────────────┐         ┌─────────┐         ┌─────────────┐
│   Support   │ ──────→ │  Queue  │ ──────→ │  Product    │
│   Agent     │         │ (Redis) │         │  Manager    │
└─────────────┘         └─────────┘         └─────────────┘
     ↓                                             ↓
  Creates                                    Analyzes &
  Ticket                                     Assigns
```

### What Changed?

**Before:** You had to run two separate scripts:
1. `npm run playground:support` - Create tickets
2. `npm run playground:pm` - Manually process tickets

**Now:** Single unified workflow:
- Run `npm run workflow` - Everything happens automatically!
- Tickets are created and immediately queued for PM processing
- PM Agent worker processes tickets in the background

## Quick Start

### Prerequisites

1. **PostgreSQL** - Database for storing tickets
2. **Redis** - Message queue for job processing

Install Redis:
```bash
# macOS
brew install redis
brew services start redis

# Ubuntu/Debian
sudo apt-get install redis-server
sudo systemctl start redis

# Docker
docker run -d -p 6379:6379 redis:alpine
```

### Setup

1. **Install dependencies:**
```bash
npm install
```

2. **Setup database:**
```bash
npm run db:setup
```

3. **Configure environment:**
```bash
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY
```

## Running the Workflow

### Option 1: Unified Workflow (Recommended)

Run everything in a single process:

```bash
npm run workflow
```

This starts:
- Support Agent (interactive chat)
- PM Agent Worker (background processing)
- Automatic queue management

**Example interaction:**
```
You: Users can't login to the dashboard
🤖 Agent: Is this affecting all users or specific ones?
You: All users since this morning
✅ Ticket Created!
   Ticket ID: #42
   Summary: Login failure affecting all users
   Type: bug
   Suspected Area: backend
⏳ Ticket queued for Product Manager analysis...

🔄 Processing ticket #42...
   Summary: Login failure affecting all users
✅ Ticket #42 assigned to: backend
   Priority: critical | Urgency: immediate
```

### Option 2: Separate Processes (Production-like)

Run the worker and support agent in separate terminals:

**Terminal 1 - Start the PM Worker:**
```bash
npm run worker
```

**Terminal 2 - Run Support Agent:**
```bash
npm run playground:support
# Create tickets - they'll be automatically queued
```

This approach is better for:
- Production deployments
- Scaling (multiple workers)
- Independent monitoring

## Commands Reference

| Command | Description |
|---------|-------------|
| `npm run workflow` | Unified workflow (Support Agent + PM Worker) |
| `npm run worker` | Start PM Agent worker only |
| `npm run playground:support` | Support Agent only (still auto-enqueues tickets) |
| `npm run playground:pm` | Manual PM Agent (process tickets directly) |
| `npm run db:setup` | Initialize database schema |

## How It Works

### 1. Support Agent Creates Ticket

When you describe an issue to the Support Agent:

```typescript
// User message processed
const result = await runSupportAgentWithQueue(userMessage);

// If complete ticket:
// 1. Save to database (status: 'open')
// 2. Enqueue to BullMQ
```

### 2. Ticket Added to Queue

```typescript
await enqueueTicket({
  ticketId: "42",
  summary: "Login failure affecting all users",
  type: "bug",
  suspected_area: "backend"
});
```

### 3. PM Worker Processes Job

```typescript
// Worker picks up job from queue
const decision = await runProductManagerAgent({ ticketId });

// Updates database:
// - status: 'open' → 'assigned'
// - assigned_to: 'backend'
// - priority: 'critical'
// - urgency: 'immediate'
```

## Queue Features

### Job Retries

Failed jobs are automatically retried with exponential backoff:
- Attempt 1: Immediate
- Attempt 2: After 2 seconds
- Attempt 3: After 4 seconds
- Attempt 4: After 8 seconds (max 3 retries)

### Job Persistence

- Completed jobs: Last 100 kept
- Failed jobs: Last 50 kept
- Jobs survive Redis restarts

### Concurrency

Workers process up to 3 tickets concurrently for better throughput.

### Priority

Bug tickets get higher priority (10) vs questions/features (5).

## Monitoring

### View Queue Stats

While running the workflow, type:
```
stats
```

Output:
```
📊 Queue Statistics:
   Waiting: 2
   Active: 1
   Completed: 15
   Failed: 0
```

### Worker Logs

The worker outputs detailed progress:

```
🔄 Processing ticket #42...
   Summary: Login failure affecting all users
   Type: bug | Area: backend
✅ Ticket #42 assigned to: backend
   Priority: critical | Urgency: immediate
   Reasoning: System-wide auth failure requires immediate attention
```

## Architecture

### Components

```
src/
├── agents/
│   ├── support/
│   │   ├── agent.ts              # Core support agent
│   │   └── agentWithQueue.ts     # Support agent + queue integration
│   └── productManager/
│       └── agent.ts              # PM analysis logic
├── queue/
│   ├── config.ts                 # Redis connection config
│   ├── types.ts                  # Job data types
│   ├── ticketQueue.ts           # Queue management
│   └── ticketWorker.ts          # Worker process
└── playground/
    ├── run-workflow.ts          # Unified workflow
    └── run-worker.ts            # Standalone worker
```

### Job Flow

```mermaid
graph LR
    A[User Input] --> B[Support Agent]
    B --> C{Complete Ticket?}
    C -->|No| D[Clarification]
    C -->|Yes| E[Save to DB]
    E --> F[Enqueue Job]
    F --> G[Redis Queue]
    G --> H[PM Worker]
    H --> I[Analyze Ticket]
    I --> J[Update DB]
    J --> K[Job Complete]
```

## Production Considerations

### Scaling Workers

Run multiple workers for higher throughput:

```bash
# Terminal 1
npm run worker

# Terminal 2
npm run worker

# Terminal 3
npm run worker
```

All workers share the same queue - jobs are distributed automatically.

### Error Handling

Workers automatically:
- Retry failed jobs (3 attempts)
- Log errors with job context
- Continue processing other jobs

### Redis Configuration

For production, set Redis connection in `.env`:

```bash
REDIS_HOST=your-redis-server.com
REDIS_PORT=6379
REDIS_PASSWORD=your-secure-password
```

### Database Connection Pooling

The system uses connection pooling automatically. Configure pool size if needed in `src/config.ts`.

## Troubleshooting

### Redis Connection Error

**Problem:** `Error: connect ECONNREFUSED 127.0.0.1:6379`

**Solution:**
```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# If not running, start it:
brew services start redis    # macOS
sudo systemctl start redis   # Linux
```

### Jobs Not Processing

**Problem:** Tickets created but never assigned

**Solution:**
1. Check if worker is running: `npm run worker`
2. View queue stats in workflow: type `stats`
3. Check worker logs for errors

### Database Errors

**Problem:** `relation "tickets" does not exist`

**Solution:**
```bash
npm run db:setup
```

### Memory Issues

**Problem:** Worker consuming too much memory

**Solution:**
- Reduce concurrency in `src/queue/ticketWorker.ts`:
  ```typescript
  concurrency: 1  // Lower from 3 to 1
  ```

## Next Steps

1. ✅ Support Agent creates tickets
2. ✅ Tickets automatically queued
3. ✅ PM Agent processes and assigns tickets
4. 🚧 Backend/Frontend Engineer agents pick up assigned tickets
5. 🚧 Completion notification back to user
6. 🚧 Full workflow visualization dashboard

## API Reference

### runSupportAgentWithQueue

```typescript
import { runSupportAgentWithQueue } from "./agents/support/agentWithQueue";

const result = await runSupportAgentWithQueue("Users can't login", {
  sessionId: "user-123"
});

if (result.type === "ticket_created") {
  console.log(`Ticket #${result.ticketId} created and queued`);
}
```

### enqueueTicket

```typescript
import { enqueueTicket } from "./queue/ticketQueue";

await enqueueTicket({
  ticketId: "42",
  summary: "Login issue",
  type: "bug",
  suspected_area: "backend"
});
```

### createTicketWorker

```typescript
import { createTicketWorker } from "./queue/ticketWorker";

const worker = createTicketWorker();
// Worker starts processing jobs automatically
```
