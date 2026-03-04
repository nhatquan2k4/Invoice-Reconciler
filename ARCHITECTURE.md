# Invoice Reconciler Architecture

## Overview

Hệ thống Invoice Reconciler được refactor với kiến trúc tách biệt Frontend và Backend, sử dụng LangChain và LangGraph cho logic xử lý AI.

```
┌─────────────────────────────────────────────────────────────┐
│                                                             │
│                    USER INTERFACE                           │
│                  (Next.js Frontend)                         │
│                                                             │
└────────────────────┬────────────────────────────────────────┘
                     │
                     │ HTTP/REST API
                     │
┌────────────────────▼────────────────────────────────────────┐
│                                                             │
│                  BACKEND API SERVER                         │
│                   (FastAPI)                                 │
│  ┌──────────────────────────────────────────────────────┐  │
│  │            API Routes Layer                          │  │
│  │  • /api/auth        • /api/contracts                 │  │
│  │  • /api/invoices    • /api/initialize                │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼───────────────────────────────┐  │
│  │         LangGraph Workflow Layer                     │  │
│  │  ┌────────────────────────────────────────────────┐  │  │
│  │  │   Reconciliation Workflow (State Machine)      │  │  │
│  │  │                                                 │  │  │
│  │  │  1. Parse Invoice                              │  │  │
│  │  │  2. Extract Company Name (LLM)                 │  │  │
│  │  │  3. Find Contract (Vector Search)              │  │  │
│  │  │  4. Retrieve Contract Text                     │  │  │
│  │  │  5. Reconcile (LLM Analysis)                   │  │  │
│  │  └────────────────────────────────────────────────┘  │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼───────────────────────────────┐  │
│  │         LangChain Integration Layer                  │  │
│  │  • ChatOpenAI (GPT-4o, o3-mini)                     │  │
│  │  • Prompt Templates                                  │  │
│  │  • Chain Orchestration                               │  │
│  └──────────────────────┬───────────────────────────────┘  │
│                         │                                   │
│  ┌──────────────────────▼───────────────────────────────┐  │
│  │         Services Layer                               │  │
│  │  • LlamaIndex Service (API Client)                   │  │
│  └──────────────────────┬───────────────────────────────┘  │
└─────────────────────────┼───────────────────────────────────┘
                          │
                          │ API Calls
                          │
      ┌───────────────────┴──────────────────┐
      │                                       │
┌─────▼─────────────┐              ┌─────────▼──────────┐
│                   │              │                    │
│  LlamaIndex Cloud │              │   OpenAI API       │
│                   │              │                    │
│  • LlamaParse     │              │  • GPT-4o          │
│  • Vector Index   │              │  • o3-mini         │
│  • Document Store │              │                    │
│                   │              │                    │
└───────────────────┘              └────────────────────┘
```

## Components

### Frontend (Next.js)

**Location**: `frontend/`

**Responsibilities**:

- User interface
- File uploads (contracts & invoices)
- Display reconciliation results
- Manage local state (API keys, settings)

**Key Files**:

- `src/app/page.tsx` - Main application page
- `src/components/` - React components
- `src/lib/api-client.ts` - Backend API client

### Backend (FastAPI + LangChain + LangGraph)

**Location**: `backend/`

**Responsibilities**:

- RESTful API endpoints
- Business logic orchestration
- LangGraph workflow execution
- LangChain LLM integration
- External service management

**Key Modules**:

#### 1. API Layer (`app/api/`)

- `auth.py` - Authentication endpoints
- `contracts.py` - Contract management
- `invoices.py` - Invoice processing
- `initialize.py` - Pipeline setup

#### 2. Workflows (`app/workflows/`)

- `reconciliation_workflow.py` - LangGraph workflow
  - State machine for invoice reconciliation
  - Multi-step processing pipeline
  - Error handling and recovery

#### 3. Services (`app/services/`)

- `llamaindex_service.py` - LlamaIndex Cloud integration
  - File uploads
  - PDF parsing
  - Vector search
  - Document retrieval

#### 4. Models (`app/models/`)

- Pydantic models for request/response validation
- Type safety and data validation

### External Services

#### LlamaIndex Cloud

- **Purpose**: Document parsing and vector search
- **Features**:
  - LlamaParse: PDF to Markdown conversion
  - Pipeline: Document indexing and storage
  - Retrieval: Semantic search

#### OpenAI

- **Purpose**: Language understanding and generation
- **Models**:
  - GPT-4o: Company name extraction
  - o3-mini: Complex reconciliation analysis

## Data Flow

### 1. Contract Upload Flow

```
User → Frontend → Backend API → LlamaIndex Service
                                      ↓
                                Upload to Cloud
                                      ↓
                                Associate with Pipeline
                                      ↓
                                Index & Vectorize
```

### 2. Invoice Reconciliation Flow

```
User uploads invoice
        ↓
Frontend → Backend /api/invoices/upload
        ↓
LlamaParse (async parsing)
        ↓
User triggers reconciliation
        ↓
Backend /api/invoices/reconcile
        ↓
LangGraph Workflow START
        ↓
┌───────────────────────────────────┐
│ 1. Parse Invoice                  │
│    - Get markdown from LlamaParse │
└───────────┬───────────────────────┘
            ↓
┌───────────────────────────────────┐
│ 2. Extract Company Name           │
│    - LangChain + GPT-4o           │
└───────────┬───────────────────────┘
            ↓
┌───────────────────────────────────┐
│ 3. Find Contract                  │
│    - Vector search in LlamaIndex  │
└───────────┬───────────────────────┘
            ↓
┌───────────────────────────────────┐
│ 4. Retrieve Contract              │
│    - Get full contract text       │
└───────────┬───────────────────────┘
            ↓
┌───────────────────────────────────┐
│ 5. Reconcile                      │
│    - LangChain + o3-mini          │
│    - Compare & find discrepancies │
└───────────┬───────────────────────┘
            ↓
Return results to Frontend
        ↓
Display to User
```

## Technology Stack

### Backend

- **FastAPI**: Modern, fast web framework
- **LangChain**: LLM application framework
- **LangGraph**: State machine workflow engine
- **Pydantic**: Data validation
- **httpx**: Async HTTP client

### Frontend

- **Next.js 14**: React framework
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling
- **Radix UI**: Component library

### External APIs

- **OpenAI API**: GPT-4o, o3-mini models
- **LlamaIndex Cloud**: Document parsing & search

## Key Features

### LangGraph Workflow

- **State Management**: Maintains context through workflow steps
- **Error Handling**: Graceful error handling at each step
- **Async Execution**: Non-blocking operations
- **Extensibility**: Easy to add new steps

### LangChain Integration

- **Prompt Engineering**: Structured prompts for LLMs
- **Model Selection**: Different models for different tasks
- **Chain Composition**: Combine multiple LLM calls

### API Design

- **RESTful**: Standard HTTP methods
- **Type Safe**: Pydantic validation
- **CORS Enabled**: Frontend-backend communication
- **Documentation**: Auto-generated with FastAPI

## Deployment Considerations

### Development

```bash
# Backend
cd backend
uvicorn app.main:app --reload

# Frontend
cd frontend
npm run dev
```

### Production

**Backend**:

- Use gunicorn/uvicorn workers
- Set environment variables
- Enable HTTPS
- Rate limiting
- Logging and monitoring

**Frontend**:

- Next.js build and export
- CDN for static assets
- Environment variables

### Environment Variables

**Backend (.env)**:

```
OPENAI_API_KEY=sk-...
LLAMAINDEX_API_BASE_URL=https://api.cloud.llamaindex.ai/api/v1
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:3000
```

**Frontend (.env.local)**:

```
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
```

## Security Considerations

1. **API Keys**: Never commit to version control
2. **CORS**: Configure allowed origins
3. **Rate Limiting**: Prevent abuse
4. **Input Validation**: Pydantic models
5. **File Upload**: Size limits and type checking

## Future Enhancements

1. **Authentication**: JWT-based auth
2. **Database**: Store reconciliation history
3. **Caching**: Redis for performance
4. **Queue System**: Celery for long-running tasks
5. **Monitoring**: Prometheus, Grafana
6. **Testing**: Unit and integration tests
