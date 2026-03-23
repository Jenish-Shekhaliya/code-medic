# Code Medic Architecture

## System Overview

```
┌───────────────────────────────────────────────────────────────┐
│                     Code Medic Platform                       │
│                  AI-Powered Support System                    │
└───────────────────────────────────────────────────────────────┘

┌─────────────┐         ┌──────────────┐         ┌─────────────┐
│             │         │              │         │             │
│  Customer   │────────▶│   Support    │────────▶│  Database   │
│             │ Message │    Agent     │ Ticket  │ (Postgres)  │
│             │         │   (GPT-4)    │         │             │
└─────────────┘         └──────┬───────┘         └──────┬──────┘
                               │                        │
                               │ Enqueue                │
                               ▼                        │
                        ┌──────────────┐               │
                        │              │               │
                        │ Redis Queue  │               │
                        │   (BullMQ)   │               │
                        │              │               │
                        └──────┬───────┘               │
                               │                        │
                               │ Dequeue                │
                               ▼                        │
                        ┌──────────────┐               │
                        │              │               │
                        │  PM Worker   │◀──────────────┘
                        │   (GPT-4)    │  Read Ticket
                        │              │
                        └──────┬───────┘
                               │
                               │ Update (assign)
                               ▼
                        ┌──────────────┐
                        │              │
                        │  Database    │
                        │   Updated    │
                        │              │
                        └──────┬───────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        │                      │                      │
        ▼                      ▼                      ▼
┌───────────────┐      ┌───────────────┐     ┌──────────────┐
│   Backend     │      │   Frontend    │     │   QA Agent   │
│   Engineer    │      │   Engineer    │     │              │
│   (Future)    │      │   (Future)    │     │   (Future)   │
└───────────────┘      └───────────────┘     └──────────────┘
```

## Component Details

### 1. Support Agent
**Location:** `src/agents/support/`

**Purpose:** Customer-facing conversational agent

**Flow:**
```
User Input
    ↓
History Retrieval (Short-term Memory)
    ↓
GPT-4 Analysis
    ↓
Clarification? → Ask Question
    ↓
Complete Info? → Create Ticket JSON
    ↓
Save to Database
    ↓
Enqueue for PM
```

**Key Files:**
- `agent.ts` - Core support logic
- `agentWithQueue.ts` - Queue integration
- `prompt.ts` - System prompt
- `types.ts` - Type definitions

### 2. Product Manager Agent
**Location:** `src/agents/productManager/`

**Purpose:** Ticket analysis, prioritization, and assignment

**Flow:**
```
Receive Ticket from Queue
    ↓
Fetch Full Ticket Data from DB
    ↓
Analyze with GPT-4:
  - Determine Priority
  - Set Urgency
  - Choose Team
  - Generate Context
    ↓
Update Database:
  - status: assigned
  - assigned_to: team
  - priority: level
  - urgency: timeframe
    ↓
Job Complete
```

**Key Files:**
- `agent.ts` - Core PM logic
- `prompt.ts` - Analysis prompt
- `decision.ts` - Decision types

### 3. Queue System
**Location:** `src/queue/`

**Purpose:** Asynchronous job processing with BullMQ

**Components:**
- `config.ts` - Redis connection settings
- `types.ts` - Job data structures
- `ticketQueue.ts` - Queue management
- `ticketWorker.ts` - Worker process

**Features:**
- Automatic retries (3 attempts, exponential backoff)
- Job persistence
- Concurrent processing (3 jobs at once)
- Priority-based processing
- Job history (100 completed, 50 failed)

### 4. Database Layer
**Location:** `src/tools/database.tool.ts`

**Purpose:** PostgreSQL operations

**Functions:**
```typescript
insertTicket(ticket)          // Create new ticket
getTicketById(id)             // Fetch specific ticket
getOpenTickets()              // Fetch all open tickets
updateTicketStatus(id, status) // Change status
updateTicketWithHandoff(...)  // Apply PM decision
```

**Schema:**
```sql
tickets (
  id, summary, type, suspected_area,
  repro_steps, expected_behavior, actual_behavior,
  confidence, status, assigned_to,
  priority, urgency,
  created_at, updated_at
)
```

### 5. Memory System
**Location:** `src/memory/shortTerm.ts`

**Purpose:** Conversation history management

**Features:**
- Session-based storage (in-memory)
- 20 message limit per session
- Auto-pruning old messages

## Data Flow

### Ticket Creation Flow

```
1. User describes issue
   ↓
2. Support Agent processes
   ├─ Has conversation history? → Load from memory
   ├─ Send to GPT-4 with prompt
   └─ Parse response
       ├─ Question? → Store in memory, ask user
       └─ Ticket? → Continue
   ↓
3. Save to database
   INSERT INTO tickets (status='open')
   ↓
4. Enqueue job
   ticketQueue.add({
     ticketId, summary,
     type, suspected_area
   })
```

### Ticket Processing Flow

```
1. Worker receives job from queue
   ↓
2. Fetch full ticket data
   SELECT * FROM tickets WHERE id = ?
   ↓
3. Analyze with PM Agent
   ├─ Format ticket data
   ├─ Send to GPT-4 with PM prompt
   └─ Parse decision JSON
   ↓
4. Update database
   UPDATE tickets SET
     status = 'assigned',
     assigned_to = ?,
     priority = ?,
     urgency = ?
   WHERE id = ?
   ↓
5. Job complete
```

## State Machine

### Ticket States

```
┌──────┐
│ open │ ─────────┐
└──────┘          │
                  │ PM analyzes
                  ↓
            ┌──────────┐
            │ assigned │
            └──────────┘
                  │
                  │ Engineer picks up
                  ↓
            ┌─────────────┐
            │ in_progress │
            └─────────────┘
                  │
                  │ Fix complete
                  ↓
            ┌──────────┐
            │ resolved │
            └──────────┘
                  │
                  │ Verified
                  ↓
            ┌────────┐
            │ closed │
            └────────┘
```

## Technology Stack

### Core Dependencies

```json
{
  "openai": "GPT-4 API access",
  "bullmq": "Redis-based queue",
  "ioredis": "Redis client",
  "pg": "PostgreSQL driver",
  "langchain": "LLM orchestration",
  "dotenv": "Environment config"
}
```

### Infrastructure

- **Node.js 18+** - Runtime
- **TypeScript** - Type safety
- **PostgreSQL** - Persistent storage
- **Redis** - Job queue
- **OpenAI GPT-4-mini** - Language model

## Scalability Considerations

### Horizontal Scaling

```
┌──────────────┐
│ Support API  │ ────┐
│   (Express)  │     │
└──────────────┘     │
                     ↓
                ┌─────────┐
                │  Queue  │
                └─────────┘
                     ↓
        ┌────────────┼────────────┐
        ↓            ↓            ↓
    ┌────────┐  ┌────────┐  ┌────────┐
    │Worker 1│  │Worker 2│  │Worker N│
    └────────┘  └────────┘  └────────┘
```

**Benefits:**
- Multiple workers share queue
- Auto-load balancing
- Fault tolerance
- Independent scaling

### Performance Optimization

1. **Database:**
   - Indexes on `status`, `assigned_to`, `created_at`
   - Connection pooling
   - Efficient queries

2. **Queue:**
   - Job priority (bugs > questions)
   - Concurrent processing (3 jobs)
   - Automatic retries

3. **Memory:**
   - Limited conversation history (20 msgs)
   - Auto-pruning

## Security Considerations

### API Keys
- Stored in `.env` (not committed)
- OpenAI API key required
- Redis password optional

### Database
- PostgreSQL user permissions
- SQL injection prevention (parameterized queries)
- Data validation

### Queue
- Redis AUTH if password set
- Job data validation
- Error handling

## Monitoring & Observability

### Built-in Logging

```
✅ Ticket #42 created
⏳ Ticket queued for PM analysis
🔄 Processing ticket #42...
✅ Ticket #42 assigned to: backend
```

### Queue Stats

```javascript
await getQueueStats()
// {
//   waiting: 2,
//   active: 1,
//   completed: 15,
//   failed: 0
// }
```

### Future: Dashboard

- Real-time ticket status
- Agent performance metrics
- Queue health monitoring
- Error tracking

## Extension Points

### Adding New Agents

1. Create agent directory: `src/agents/newAgent/`
2. Implement agent logic: `agent.ts`
3. Define system prompt: `prompt.ts`
4. Add to workflow: Update worker routing

### Custom Tools

Add to `src/tools/`:
- GitHub integration
- Slack notifications
- Monitoring alerts
- Analytics

### Workflow Customization

Modify `src/queue/ticketWorker.ts`:
- Change routing logic
- Add custom validations
- Integrate additional agents
- Custom job processing

## Best Practices

1. **Error Handling**
   - All async operations wrapped in try-catch
   - Meaningful error messages
   - Failed jobs automatically retried

2. **Type Safety**
   - TypeScript for all code
   - Strict type checking
   - Validated LLM outputs

3. **Separation of Concerns**
   - Agents: AI logic
   - Tools: External operations
   - Queue: Orchestration
   - Database: Persistence

4. **Testing**
   - Playground scripts for manual testing
   - Type validation for LLM outputs
   - Database schema validation
