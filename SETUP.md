# Code Medic - Quick Start Guide

## Setup

### 1. Install Dependencies

```bash
npm install
```

### 2. Configure Environment

Copy the example environment file and add your API keys:

```bash
cp .env.example .env
```

Edit `.env` and add:
- `OPENAI_API_KEY`: Your OpenAI API key
- `DATABASE_URL`: PostgreSQL connection string (optional, defaults to localhost)

### 3. Install and Start Redis

Redis is required for the automated workflow queue:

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

### 4. Setup Database

Run the database setup script to create the required tables:

```bash
npm run db:setup
```

This creates:
- `tickets` table with all necessary fields
- Indexes for performance
- Triggers for automatic timestamp updates

## Usage

### 🚀 Automated Workflow (Recommended)

Run the unified workflow that automatically processes tickets:

```bash
npm run workflow
```

This starts:
- **Support Agent** - Interactive chat for creating tickets
- **PM Worker** - Background processor that automatically analyzes and assigns tickets
- **Queue System** - Manages jobs between agents

**Example:**
```
You: Users can't login to the dashboard
✅ Ticket Created! Ticket ID: #42
⏳ Ticket queued for Product Manager analysis...

🔄 Processing ticket #42...
✅ Ticket #42 assigned to: backend
   Priority: critical | Urgency: immediate
```

Type `stats` to see queue statistics, or `exit` to quit.

### Alternative: Manual Mode

#### Create Support Tickets

Run the Support Agent to create tickets from customer messages:

```bash
npm run playground:support
```

This will:
1. Ask you to describe a problem
2. Clarify details if needed
3. Create a structured ticket in the database
4. Set status to `open`

#### Process Tickets (Product Manager)

Run the Product Manager Agent to analyze and assign tickets:

```bash
npm run playground:pm
```

This provides three options:
1. **Process all open tickets** - Batch process all unassigned tickets
2. **Process specific ticket by ID** - Analyze a single ticket
3. **View all open tickets** - See what's in the queue

The PM agent will:
- Analyze the ticket details
- Determine priority and urgency
- Assign to the appropriate team (backend/frontend/qa)
- Update the ticket status to `assigned`

## Project Structure

```
code-medic/
├── src/
│   ├── agents/
│   │   ├── support/          # Customer support agent
│   │   ├── productManager/   # Ticket triage & assignment
│   │   ├── backendEngineer/  # Backend issue handler (TODO)
│   │   ├── frontendEngineer/ # Frontend issue handler (TODO)
│   │   └── qa/               # QA & testing agent (TODO)
│   ├── contracts/
│   │   └── ticket.ts         # Ticket type definitions
│   ├── tools/
│   │   └── database.tool.ts  # Database operations
│   ├── queue/                # NEW: Queue system
│   │   ├── config.ts         # Redis connection
│   │   ├── types.ts          # Job types
│   │   ├── ticketQueue.ts    # Queue management
│   │   └── ticketWorker.ts   # Worker process
│   ├── llm/
│   │   └── openai.ts         # OpenAI client
│   ├── memory/
│   │   └── shortTerm.ts      # Conversation memory
│   └── playground/           # Test scripts
│       ├── run-workflow.ts   # NEW: Unified workflow
│       └── run-worker.ts     # NEW: Standalone worker
├── scripts/
│   ├── setup-database.ts     # DB initialization
│   └── setup-database.sql    # SQL schema
└── docs/
    ├── product-manager-agent.md  # PM Agent docs
    └── workflow-guide.md         # NEW: Workflow documentation
```

## Available Agents

### ✅ Support Agent
- Collects problem details from users
- Asks clarifying questions
- Creates structured tickets

### ✅ Product Manager Agent
- Analyzes open tickets
- Determines priority & urgency
- Assigns to appropriate team
- Updates ticket with decision

### 🚧 Backend Engineer Agent (Coming Soon)
- Handles backend/API issues
- Investigates and fixes bugs
- Updates ticket status

### 🚧 Frontend Engineer Agent (Coming Soon)
- Handles UI/UX issues
- Fixes frontend bugs
- Tests in browsers

### 🚧 QA Agent (Coming Soon)
- Investigates unclear issues
- Creates test cases
- Validates fixes

## Database Schema

### Tickets Table

| Column | Type | Description |
|--------|------|-------------|
| id | SERIAL | Primary key |
| summary | TEXT | Brief description |
| type | VARCHAR | bug, question, or feature |
| suspected_area | VARCHAR | backend, frontend, or unknown |
| repro_steps | JSONB | Steps to reproduce |
| expected_behavior | TEXT | What should happen |
| actual_behavior | TEXT | What actually happens |
| confidence | DECIMAL | 0.0 to 1.0 |
| status | VARCHAR | open, assigned, in_progress, resolved, closed |
| assigned_to | VARCHAR | backend, frontend, or qa |
| priority | VARCHAR | critical, high, medium, low |
| urgency | VARCHAR | immediate, today, this_week, next_sprint |
| created_at | TIMESTAMP | Auto-generated |
| updated_at | TIMESTAMP | Auto-updated |

## Troubleshooting

### Redis Connection Error

**Error:** `connect ECONNREFUSED 127.0.0.1:6379`

Make sure Redis is running:

```bash
# Check if Redis is running
redis-cli ping
# Should return: PONG

# If not running:
brew services start redis    # macOS
sudo systemctl start redis   # Linux
```

### Database Connection Error

Make sure PostgreSQL is running and the connection string is correct in `.env`:

```bash
# Check if PostgreSQL is running
pg_isready

# Test connection
psql $DATABASE_URL
```

### Empty Tickets

If tickets show no data, check that:
1. The database was set up correctly: `npm run db:setup`
2. The Support Agent successfully created tickets
3. The ticket ID exists: use option 3 in `playground:pm` to view all tickets

## Available Commands

| Command | Description |
|---------|-------------|
| `npm run workflow` | 🚀 **Automated workflow** - Support Agent + PM Worker |
| `npm run worker` | Start PM Agent worker only |
| `npm run playground:support` | Support Agent only (manual mode) |
| `npm run playground:pm` | PM Agent only (manual mode) |
| `npm run db:setup` | Initialize database schema |

## Learn More

- **[Workflow Guide](docs/workflow-guide.md)** - Detailed guide on the automated workflow system
- **[Product Manager Agent](docs/product-manager-agent.md)** - PM Agent documentation

## Next Steps

1. ✅ Create support tickets using the Support Agent
2. ✅ Automated queue-based workflow
3. ✅ PM Agent automatically processes and assigns tickets
4. 🚧 Implement Backend/Frontend Engineer agents
5. 🚧 Build collaboration workflows between agents
6. 🚧 Add real-time notifications and monitoring
