# Invoice Reconciler Backend - ASP.NET Core

Backend API cho hệ thống đối soát hóa đơn với LlamaIndex Cloud và OpenAI, được viết bằng ASP.NET Core 8.0.

## Công nghệ

- **Framework**: ASP.NET Core 8.0
- **Language**: C# 12
- **AI/ML**: OpenAI GPT-4o, OpenAI o3-mini
- **Document Processing**: LlamaIndex Cloud, LlamaParse
- **API Documentation**: Swagger/OpenAPI

## Cấu trúc dự án

```
backend-dotnet/
├── Controllers/           # API Controllers
│   ├── AuthController.cs
│   ├── ContractsController.cs
│   ├── InvoicesController.cs
│   └── InitializeController.cs
├── Models/               # DTOs và Models
│   ├── AuthModels.cs
│   ├── ContractModels.cs
│   ├── InvoiceModels.cs
│   └── InitializeModels.cs
├── Services/            # Business Logic Services
│   ├── LlamaIndexService.cs
│   └── ReconciliationWorkflowService.cs
├── Program.cs           # Application entry point
├── appsettings.json     # Configuration
└── InvoiceReconciler.csproj
```

## Yêu cầu hệ thống

- .NET 8.0 SDK hoặc cao hơn
- OpenAI API Key
- LlamaIndex Cloud API Key

## Cài đặt

### 1. Cài đặt .NET 8.0 SDK

Tải và cài đặt từ [dotnet.microsoft.com](https://dotnet.microsoft.com/download)

### 2. Clone repository và di chuyển vào thư mục backend

```bash
cd backend-dotnet
```

### 3. Cấu hình biến môi trường

Tạo file `.env` từ template:

```bash
cp .env.example .env
```

Chỉnh sửa file `.env` và điền các giá trị:

```env
OpenAI__ApiKey=your-openai-api-key-here
OpenAI__Model=gpt-4o
OpenAI__ReconcileModel=o3-mini
LlamaIndex__ApiBaseUrl=https://api.cloud.llamaindex.ai/api/v1
CorsOrigins=http://localhost:3000
```

### 4. Restore dependencies

```bash
dotnet restore
```

## Chạy ứng dụng

### Development mode

```bash
dotnet run
```

Hoặc với watch mode (auto-reload):

```bash
dotnet watch run
```

Server sẽ chạy tại: `http://localhost:8000`

API Documentation (Swagger): `http://localhost:8000/docs`

### Production build

```bash
dotnet build -c Release
dotnet publish -c Release -o ./publish
cd publish
dotnet InvoiceReconciler.dll
```

## API Endpoints

### Authentication

- `POST /api/auth/validate` - Validate LlamaIndex API key

### Initialize

- `POST /api/initialize` - Initialize hoặc lấy pipeline hiện có

### Contracts

- `POST /api/contracts/upload` - Upload contract files
- `GET /api/contracts/list` - Liệt kê tất cả contracts
- `POST /api/contracts/setname` - Đặt tên cho contract

### Invoices

- `POST /api/invoices/upload` - Upload invoice files để parse
- `GET /api/invoices/status?job_id={id}` - Kiểm tra trạng thái parsing
- `POST /api/invoices/reconcile?job_id={id}` - Đối soát invoice với contract

## Headers yêu cầu

Hầu hết các endpoints yêu cầu các headers sau:

- `X-API-Key`: LlamaIndex Cloud API key
- `X-Project-ID`: Project ID
- `X-Organization-ID`: Organization ID
- `X-Index-ID`: Pipeline/Index ID (cho contract và invoice operations)

## Workflow đối soát hóa đơn

Workflow được chia thành 5 bước:

1. **Parse Invoice**: Lấy kết quả parsing từ LlamaParse
2. **Extract Company**: Dùng LLM để trích xuất tên công ty từ invoice
3. **Find Contract**: Tìm contract phù hợp bằng vector search
4. **Retrieve Contract**: Lấy toàn bộ nội dung contract
5. **Reconcile**: So sánh invoice với contract và tìm discrepancies

## Testing với Swagger UI

1. Truy cập `http://localhost:8000/docs`
2. Click vào endpoint muốn test
3. Click "Try it out"
4. Điền parameters và headers
5. Click "Execute"

## Cấu hình nâng cao

### Thay đổi port

Chỉnh sửa `appsettings.json`:

```json
{
  "Kestrel": {
    "Endpoints": {
      "Http": {
        "Url": "http://0.0.0.0:8000"
      }
    }
  }
}
```

### Cấu hình CORS

Chỉnh sửa `CorsOrigins` trong `appsettings.json` hoặc biến môi trường:

```json
{
  "CorsOrigins": "http://localhost:3000,https://your-frontend-domain.com"
}
```

### Logging

Cấu hình log levels trong `appsettings.json`:

```json
{
  "Logging": {
    "LogLevel": {
      "Default": "Information",
      "Microsoft.AspNetCore": "Warning",
      "InvoiceReconciler": "Debug"
    }
  }
}
```

## So sánh với Python Backend

| Tính năng     | Python (FastAPI)     | .NET (ASP.NET Core) |
| ------------- | -------------------- | ------------------- |
| Framework     | FastAPI              | ASP.NET Core 8.0    |
| Language      | Python 3.11+         | C# 12               |
| Performance   | Nhanh                | Rất nhanh           |
| Type Safety   | Có (với Pydantic)    | Có (native)         |
| API Docs      | Swagger (tự động)    | Swagger (tự động)   |
| Async Support | Có                   | Có                  |
| Dependencies  | pip/requirements.txt | NuGet/csproj        |

## Troubleshooting

### Lỗi "OpenAI API Key not configured"

Đảm bảo đã set biến môi trường `OpenAI__ApiKey` hoặc cấu hình trong `appsettings.json`.

### Lỗi CORS

Kiểm tra `CorsOrigins` trong cấu hình và đảm bảo frontend URL được thêm vào danh sách.

### Lỗi kết nối LlamaIndex

Kiểm tra:

- API key có hợp lệ không
- Network connection
- LlamaIndex service status

## Development

### Code formatting

```bash
dotnet format
```

### Run tests

```bash
dotnet test
```

## License

MIT License - xem file LICENSE để biết chi tiết.

## Migration từ Python Backend

Backend ASP.NET Core này là phiên bản tương đương 1:1 với Python backend. Tất cả API endpoints, models, và business logic đều giống nhau. Frontend không cần thay đổi code, chỉ cần trỏ API URL về server .NET.

### Breaking changes: KHÔNG có

API contract hoàn toàn tương thích với Python version.
