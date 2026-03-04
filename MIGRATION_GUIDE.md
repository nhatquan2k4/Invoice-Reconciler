# Invoice Reconciler - Frontend Update Guide

## Cập nhật để sử dụng Backend mới

Frontend hiện tại đang call API routes trong Next.js (`/api/*`). Để sử dụng backend FastAPI mới, bạn có **2 options**:

### Option 1: Giữ nguyên Frontend (Recommended)

Giữ nguyên frontend và giữ các API routes hiện tại. Backend FastAPI sẽ chạy song song và bạn có thể dần dần migrate từng phần.

**Không cần thay đổi gì!**

### Option 2: Migrate sang Backend mới hoàn toàn

Nếu muốn sử dụng backend FastAPI hoàn toàn, cần update các API calls.

#### Bước 1: Update `.env.local`

```bash
cp .env.local.example .env.local
```

Sửa file `.env.local`:

```env
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
OPENAI_API_KEY=your_openai_api_key_here
```

#### Bước 2: Tạo API Client Helper

File `src/lib/api-client.ts` đã được tạo sẵn với các functions:

- `validateApiKey(apiKey)`
- `initializePipeline(headers)`
- `uploadContracts(files, headers)`
- `listContracts(headers)`
- `uploadInvoices(files, headers)`
- `reconcileInvoice(jobId, headers)`

#### Bước 3: Update Components

Thay thế các fetch calls trong components với API client:

**Trước:**

```typescript
const response = await fetch("/api/auth/validate", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ apiKey }),
});
```

**Sau:**

```typescript
import { validateApiKey } from "@/lib/api-client";
const result = await validateApiKey(apiKey);
```

#### Bước 4: Update các components

Các components cần update:

- `Login.tsx` - Use `validateApiKey()`
- `page.tsx` - Use `initializePipeline()`
- `ContractUpload.tsx` - Use `uploadContracts()`
- `ContractsList.tsx` - Use `listContracts()`
- `InvoiceUpload.tsx` - Use `uploadInvoices()`
- `ReconciledInvoicesList.tsx` - Use `reconcileInvoice()`

## Chạy cả Frontend và Backend

### Terminal 1: Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate  # Windows
pip install -r requirements.txt
cp .env.example .env    # Và điền thông tin
uvicorn app.main:app --reload
```

Backend sẽ chạy tại: http://localhost:8000

### Terminal 2: Frontend

```bash
cd frontend
npm install
npm run dev
```

Frontend sẽ chạy tại: http://localhost:3000

## API Endpoints Mapping

| Frontend Route            | Backend Route             | Method |
| ------------------------- | ------------------------- | ------ |
| `/api/auth/validate`      | `/api/auth/validate`      | POST   |
| `/api/initialize`         | `/api/initialize`         | POST   |
| `/api/contracts/upload`   | `/api/contracts/upload`   | POST   |
| `/api/contracts/list`     | `/api/contracts/list`     | GET    |
| `/api/invoices/upload`    | `/api/invoices/upload`    | POST   |
| `/api/invoices/reconcile` | `/api/invoices/reconcile` | GET    |

## Testing

1. Mở http://localhost:8000/docs để xem API documentation
2. Test các endpoints với Swagger UI
3. Sau đó test với frontend

## Troubleshooting

### CORS Errors

Kiểm tra `backend/.env` có đúng:

```
CORS_ORIGINS=http://localhost:3000
```

### API Key Issues

- Đảm bảo OPENAI_API_KEY được set trong `backend/.env`
- LlamaIndex API key nhập qua UI khi login

### Connection Refused

- Đảm bảo backend đang chạy tại port 8000
- Check `NEXT_PUBLIC_API_BASE_URL` trong frontend/.env.local
