# Code Medic 🏥

**AI-Powered Multi-Agent Support Ticket System**

Code Medic is an intelligent support automation system that uses AI agents to handle customer support tickets from creation to resolution. Built with LangChain, OpenAI, and BullMQ.

## ⚠️ Project Context

This repository is an **experimental learning project** created to understand the fundamentals of AI-agent workflows (ticket intake, triage, and routing).

It is not intended as a production-grade system. The focus was learning architecture, prompt design, data flow, and orchestration patterns.

## 🧠 Development Note

This project was built with significant assistance from **Cursor** (AI pair programming). I intentionally used AI-assisted development to move faster and focus on system design, validation, and iteration rather than writing every line manually.

## ✨ Features

- 🤖 **AI Support Agent** - Conversational ticket creation with automatic clarification
- 🎯 **Product Manager Agent** - Intelligent ticket triage, prioritization, and assignment
- 📊 **Queue-Based Workflow** - Automated processing pipeline using BullMQ
- 💾 **PostgreSQL Storage** - Persistent ticket data with full audit trail
- 🔄 **Real-time Processing** - Background workers handle tickets asynchronously
- 📈 **Priority & Urgency** - Smart classification based on ticket content

## 🚀 Quick Start

### Prerequisites

- Node.js >= 18
- PostgreSQL
- Redis
- OpenAI API Key

### Installation

```bash
# 1. Clone and install
git clone <your-repo>
cd code-medic
npm install

# 2. Start Redis
brew install redis && brew services start redis

# 3. Configure environment
cp .env.example .env
# Edit .env and add your OPENAI_API_KEY

# 4. Setup database
npm run db:setup

# 5. Run the automated workflow
npm run workflow
```

## 💡 How It Works

```
┌─────────────────┐
│   Customer      │
│   describes     │
│   issue         │
└────────┬────────┘
         ↓
┌─────────────────┐
│ Support Agent   │ → Asks clarifying questions
│ (GPT-4)         │ → Creates structured ticket
└────────┬────────┘
         ↓
┌─────────────────┐
│   Database      │ → Ticket saved (status: open)
└────────┬────────┘
         ↓
┌─────────────────┐
│  Redis Queue    │ → Job enqueued
└────────┬────────┘
         ↓
┌─────────────────┐
│  PM Worker      │ → Analyzes ticket
│  (GPT-4)        │ → Determines priority/urgency
└────────┬────────┘    → Assigns to team
         ↓
┌─────────────────┐
│   Database      │ → Ticket updated (status: assigned)
└────────┬────────┘
         │
         ├────────────────┬────────────────┐
         ↓                ↓                ↓
┌──────────────┐  ┌──────────────┐  ┌──────────┐
│Backend Agent │  │Frontend Agent│  │QA Agent  │
│(Coming Soon) │  │(Coming Soon) │  │(Coming  │
└──────────────┘  └──────────────┘  └──────────┘
```

## 📖 Example

```bash
$ npm run workflow

You: Users can't login to the dashboard

🤖 Agent: Is this affecting all users or just specific accounts?

You: All users since this morning

✅ Ticket Created!
   Ticket ID: #42
   Summary: Login failure affecting all users
   Type: bug
   Suspected Area: backend
   Confidence: 90%

⏳ Ticket queued for Product Manager analysis...

🔄 Processing ticket #42...
   Summary: Login failure affecting all users
   Type: bug | Area: backend

✅ Ticket #42 assigned to: backend
   Priority: critical | Urgency: immediate
   Reasoning: System-wide authentication failure requires immediate attention.
              All users affected indicates backend/auth service issue.
```

## 🛠️ Architecture

### Tech Stack

- **AI/LLM**: OpenAI GPT-4-mini via LangChain
- **Queue**: BullMQ (Redis-based job queue)
- **Database**: PostgreSQL with pg driver
- **Runtime**: Node.js with TypeScript
- **Framework**: LangChain + LangGraph

### Key Components

| Component | Description |
|-----------|-------------|
| `agents/support` | Customer-facing support agent |
| `agents/productManager` | Ticket triage and assignment |
| `queue/` | BullMQ queue and worker infrastructure |
| `tools/database.tool` | Database operations |
| `memory/shortTerm` | Conversation history management |

## 📚 Documentation

- **[Setup Guide](SETUP.md)** - Installation and configuration
- **[Workflow Guide](docs/workflow-guide.md)** - Detailed workflow documentation
- **[PM Agent Guide](docs/product-manager-agent.md)** - Product Manager agent details

## 🎮 Available Commands

```bash
# Automated Workflow (Recommended)
npm run workflow          # Support Agent + PM Worker in one process

# Individual Components
npm run worker            # Start PM Agent worker only
npm run playground:support # Support Agent only
npm run playground:pm     # PM Agent (manual mode)

# Database
npm run db:setup          # Initialize database schema
```

## 🔧 Configuration

### Environment Variables

```bash
# Required
OPENAI_API_KEY=sk-...

# Database (optional, defaults to localhost)
DATABASE_URL=postgresql://user:password@localhost:5432/code_medic
PGHOST=localhost
PGPORT=5432
PGUSER=postgres
PGPASSWORD=
PGDATABASE=code_medic

# Redis (optional, defaults to localhost)
REDIS_HOST=localhost
REDIS_PORT=6379
# REDIS_PASSWORD=your-password
```

## 📊 Ticket Lifecycle

| Status | Description |
|--------|-------------|
| `open` | Created by Support Agent, awaiting PM review |
| `assigned` | PM Agent has assigned to a team |
| `in_progress` | Engineer is actively working on it |
| `resolved` | Issue fixed, awaiting verification |
| `closed` | Ticket completed |

## 🎯 Decision Logic

### Priority Levels
- **critical**: System down, data loss, security
- **high**: Major functionality broken
- **medium**: Feature issues, some users affected
- **low**: Minor bugs, enhancements

### Team Assignment
- **backend**: API, database, auth, server errors
- **frontend**: UI, display, client-side issues
- **qa**: Unclear issues needing investigation

## 🔮 Roadmap

- ✅ Support Agent with conversational ticket creation
- ✅ Product Manager Agent with intelligent triage
- ✅ Automated queue-based workflow
- 🚧 Backend Engineer Agent
- 🚧 Frontend Engineer Agent
- 🚧 QA Testing Agent
- 🚧 Multi-agent collaboration workflows
- 🚧 Web dashboard for monitoring
- 🚧 Slack/Discord integration
- 🚧 Analytics and reporting

## 🐛 Troubleshooting

**Redis Connection Error**
```bash
redis-cli ping  # Should return PONG
brew services start redis
```

**Database Error**
```bash
npm run db:setup  # Recreate schema
```

**Jobs Not Processing**
- Ensure Redis is running
- Check worker is started: `npm run worker`
- Type `stats` in workflow to see queue status

## 📝 License

MIT

## 🤝 Contributing

Contributions welcome! This is an early-stage project exploring AI agent collaboration patterns.

---

Built with ❤️ using LangChain, OpenAI, and BullMQ
