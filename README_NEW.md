# Invoice Reconciler - Refactored with LangChain & LangGraph

Hệ thống đối soát hóa đơn tự động sử dụng AI, được refactor với kiến trúc tách biệt Frontend-Backend, tích hợp LangChain và LangGraph.

## 🎯 Tính năng chính

- ✅ **Tách biệt FE/BE**: Frontend (Next.js) và Backend (FastAPI) độc lập
- ✅ **LangChain Integration**: Sử dụng LangChain để orchestrate LLM calls
- ✅ **LangGraph Workflow**: State machine workflow cho quy trình reconciliation
- ✅ **Vector Search**: Tìm kiếm hợp đồng phù hợp bằng semantic search
- ✅ **Async Processing**: Xử lý bất đồng bộ cho performance tốt
- ✅ **Type Safety**: Pydantic models và TypeScript
- ✅ **API Documentation**: Auto-generated Swagger/ReDoc

## 📁 Cấu trúc dự án

```
invoice-reconciler/
├── backend/                    # FastAPI Backend
│   ├── app/
│   │   ├── api/               # API routes
│   │   ├── models/            # Pydantic models
│   │   ├── services/          # Business logic
│   │   ├── workflows/         # LangGraph workflows
│   │   ├── config.py          # Configuration
│   │   └── main.py            # FastAPI app
│   ├── requirements.txt       # Python dependencies
│   └── .env.example           # Environment template
│
├── frontend/                   # Next.js Frontend
│   ├── src/
│   │   ├── app/               # Next.js pages
│   │   ├── components/        # React components
│   │   └── lib/
│   │       └── api-client.ts  # Backend API client
│   └── .env.local.example     # Environment template
│
├── data/                      # Sample data
│   ├── markdown/              # Contract & invoice samples
│   └── pdf/                   # PDF versions
│
├── start-backend.bat          # Windows backend launcher
├── start-backend.sh           # Linux/Mac backend launcher
├── start-frontend.bat         # Windows frontend launcher
├── start-frontend.sh          # Linux/Mac frontend launcher
├── ARCHITECTURE.md            # Architecture documentation
├── MIGRATION_GUIDE.md         # Migration guide
└── README.md                  # This file
```

## 🚀 Quick Start

### Prerequisites

- **Python 3.10+** (cho backend)
- **Node.js 18+** (cho frontend)
- **OpenAI API Key**
- **LlamaIndex Cloud API Key**

### 1. Clone Repository

```bash
git clone <repository-url>
cd invoice-reconciler
```

### 2. Setup Backend

#### Windows:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
# Edit .env và điền API keys
```

#### Linux/Mac:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env và điền API keys
```

**File `.env`:**

```env
OPENAI_API_KEY=sk-your-openai-key
LLAMAINDEX_API_BASE_URL=https://api.cloud.llamaindex.ai/api/v1
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:3000
ENVIRONMENT=development
```

### 3. Setup Frontend

```bash
cd frontend
npm install
cp .env.local.example .env.local
# Edit .env.local nếu cần
```

**File `.env.local`:**

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
OPENAI_API_KEY=your-openai-key  # Optional for old routes
```

### 4. Run the Application

#### Option A: Sử dụng Scripts (Recommended)

**Windows:**

```bash
# Terminal 1: Backend
start-backend.bat

# Terminal 2: Frontend
start-frontend.bat
```

**Linux/Mac:**

```bash
# Terminal 1: Backend
chmod +x start-backend.sh
./start-backend.sh

# Terminal 2: Frontend
chmod +x start-frontend.sh
./start-frontend.sh
```

#### Option B: Manual

**Terminal 1 - Backend:**

```bash
cd backend
source venv/bin/activate  # hoặc venv\Scripts\activate trên Windows
uvicorn app.main:app --reload
```

**Terminal 2 - Frontend:**

```bash
cd frontend
npm run dev
```

### 5. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

## 📖 Sử dụng

### Bước 1: Đăng nhập

1. Mở http://localhost:3000
2. Nhập **LlamaIndex Cloud API Key**
3. Hệ thống tự động validate và khởi tạo

### Bước 2: Upload Contracts

1. Vào tab "Contracts"
2. Upload các file PDF hợp đồng
3. Hệ thống parse và index tự động

### Bước 3: Upload & Reconcile Invoices

1. Vào tab "Invoices"
2. Upload file PDF hóa đơn
3. Đợi parsing hoàn thành
4. Click "Reconcile" để đối soát
5. Xem kết quả và discrepancies

## 🏗️ Architecture

### Backend Stack

- **FastAPI**: Web framework
- **LangChain**: LLM orchestration
- **LangGraph**: Workflow state machine
- **Pydantic**: Data validation
- **httpx**: Async HTTP client

### Frontend Stack

- **Next.js 14**: React framework
- **TypeScript**: Type safety
- **Tailwind CSS**: Styling
- **Radix UI**: Components

### External Services

- **OpenAI**: GPT-4o, o3-mini
- **LlamaIndex Cloud**: Document parsing & vector search

### LangGraph Workflow

Reconciliation workflow gồm 5 bước:

1. **Parse Invoice**: Lấy parsed markdown từ LlamaParse
2. **Extract Company**: Dùng LLM extract tên công ty
3. **Find Contract**: Vector search tìm contract phù hợp
4. **Retrieve Contract**: Lấy full text của contract
5. **Reconcile**: So sánh và tìm discrepancies

Xem chi tiết tại [ARCHITECTURE.md](ARCHITECTURE.md)

## 🔧 Configuration

### Backend Environment Variables

| Variable                  | Description              | Default               |
| ------------------------- | ------------------------ | --------------------- |
| `OPENAI_API_KEY`          | OpenAI API key           | Required              |
| `OPENAI_MODEL`            | Model cho extraction     | gpt-4o                |
| `OPENAI_RECONCILE_MODEL`  | Model cho reconciliation | o3-mini               |
| `LLAMAINDEX_API_BASE_URL` | LlamaIndex API base URL  | https://api...        |
| `HOST`                    | Server host              | 0.0.0.0               |
| `PORT`                    | Server port              | 8000                  |
| `CORS_ORIGINS`            | Allowed origins          | http://localhost:3000 |
| `ENVIRONMENT`             | Environment              | development           |

### Frontend Environment Variables

| Variable                   | Description     | Default               |
| -------------------------- | --------------- | --------------------- |
| `NEXT_PUBLIC_API_BASE_URL` | Backend API URL | http://localhost:8000 |

## 📚 API Documentation

API documentation được tự động generate bởi FastAPI:

- **Swagger UI**: http://localhost:8000/docs
- **ReDoc**: http://localhost:8000/redoc

### Main Endpoints

#### Authentication

- `POST /api/auth/validate` - Validate LlamaIndex API key

#### Initialize

- `POST /api/initialize` - Initialize/get pipeline

#### Contracts

- `POST /api/contracts/upload` - Upload contracts
- `GET /api/contracts/list` - List all contracts

#### Invoices

- `POST /api/invoices/upload` - Upload invoices
- `GET /api/invoices/status?job_id=...` - Check parsing status
- `GET /api/invoices/reconcile?job_id=...` - Reconcile invoice

## 🧪 Testing

### Test Backend API

```bash
# Sử dụng Swagger UI
open http://localhost:8000/docs

# Hoặc dùng curl
curl -X POST http://localhost:8000/api/auth/validate \
  -H "Content-Type: application/json" \
  -d '{"api_key":"your-llamaindex-key"}'
```

### Test Frontend

```bash
cd frontend
npm run build
npm start
```

## 📝 Migration từ Old Version

Nếu bạn đang dùng version cũ (API routes trong Next.js), xem [MIGRATION_GUIDE.md](MIGRATION_GUIDE.md) để biết cách migrate.

**TL;DR**:

- Frontend có thể giữ nguyên, chỉ sửa API calls để point đến backend mới
- Hoặc chạy song song và migrate từng phần

## 🐛 Troubleshooting

### Backend không start

**Error: `ModuleNotFoundError`**

```bash
# Cài lại dependencies
pip install -r requirements.txt
```

**Error: `Port 8000 already in use`**

```bash
# Đổi port trong .env
PORT=8001
```

### Frontend không connect được Backend

**CORS Error:**

```bash
# Check backend/.env
CORS_ORIGINS=http://localhost:3000
```

**Connection Refused:**

- Đảm bảo backend đang chạy
- Check `NEXT_PUBLIC_API_BASE_URL` trong frontend/.env.local

### LlamaIndex API Errors

**Invalid API Key:**

- Verify key tại https://cloud.llamaindex.ai/
- Check key trong .env hoặc nhập khi login

**Parsing Timeout:**

- File PDF quá lớn hoặc complex
- Đợi lâu hơn hoặc thử file nhỏ hơn

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Test thoroughly
5. Submit a pull request

## 📄 License

MIT License - xem [LICENSE](LICENSE)

## 📞 Support

- **Documentation**: Xem các file \*.md trong repo
- **Issues**: Tạo issue trên GitHub
- **Architecture**: Đọc [ARCHITECTURE.md](ARCHITECTURE.md)

## 🎓 Học thêm

- [LangChain Documentation](https://python.langchain.com/)
- [LangGraph Documentation](https://langchain-ai.github.io/langgraph/)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [Next.js Documentation](https://nextjs.org/docs)
- [LlamaIndex Cloud](https://cloud.llamaindex.ai/)

## 🔮 Roadmap

- [ ] Add authentication & authorization
- [ ] Database for history tracking
- [ ] Batch processing for multiple invoices
- [ ] Email notifications
- [ ] Export reports to PDF/Excel
- [ ] Multi-language support
- [ ] Unit & integration tests
- [ ] Docker containerization
- [ ] CI/CD pipeline

---

Made with ❤️ using LangChain, LangGraph, FastAPI, and Next.js
