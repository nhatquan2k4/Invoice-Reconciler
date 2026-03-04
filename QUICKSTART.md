# Quickstart Guide - 5 phút để chạy

## Bước 1: Chuẩn bị API Keys

Bạn cần 2 API keys:

1. **OpenAI API Key**: https://platform.openai.com/api-keys
2. **LlamaIndex Cloud API Key**: https://cloud.llamaindex.ai/

## Bước 2: Setup Backend (2 phút)

### Windows:

```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
notepad .env
```

### Linux/Mac:

```bash
cd backend
python3 -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
nano .env
```

**Sửa file .env:**

```env
OPENAI_API_KEY=sk-your-openai-key-here
LLAMAINDEX_API_BASE_URL=https://api.cloud.llamaindex.ai/api/v1
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:3000
ENVIRONMENT=development
```

Lưu file và chạy:

```bash
uvicorn app.main:app --reload
```

✅ Backend chạy tại: http://localhost:8000

## Bước 3: Setup Frontend (1 phút)

Mở terminal mới:

```bash
cd frontend
npm install
npm run dev
```

✅ Frontend chạy tại: http://localhost:3000

## Bước 4: Sử dụng (2 phút)

1. **Mở trình duyệt**: http://localhost:3000

2. **Đăng nhập**:
   - Nhập LlamaIndex Cloud API Key
   - Click "Login"

3. **Upload Contracts**:
   - Chọn tab "Contracts"
   - Upload 1-2 file PDF hợp đồng mẫu (từ `data/pdf/`)
   - Đợi upload hoàn thành

4. **Upload & Reconcile Invoice**:
   - Chọn tab "Invoices"
   - Upload file PDF hóa đơn
   - Sau khi parse xong, click "Reconcile"
   - Xem kết quả!

## Bước 5: Explore

- **API Docs**: http://localhost:8000/docs
- **Try API directly** qua Swagger UI
- **Xem architecture**: đọc `ARCHITECTURE.md`

## Troubleshooting

### "Port already in use"

```bash
# Backend: Đổi port trong .env
PORT=8001

# Frontend: Chạy với port khác
npm run dev -- -p 3001
```

### "Module not found"

```bash
# Backend
pip install -r requirements.txt

# Frontend
npm install
```

### "Invalid API key"

- Check OpenAI key: https://platform.openai.com/api-keys
- Check LlamaIndex key: https://cloud.llamaindex.ai/

## Next Steps

- Đọc [README_NEW.md](README_NEW.md) để hiểu đầy đủ
- Xem [ARCHITECTURE.md](ARCHITECTURE.md) để hiểu kiến trúc
- Đọc [backend/DEVELOPMENT.md](backend/DEVELOPMENT.md) để develop

---

🎉 **Chúc bạn coding vui vẻ!**
