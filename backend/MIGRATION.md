# Migration Guide: Python (FastAPI) → ASP.NET Core

Hướng dẫn chi tiết để chuyển đổi từ Python backend sang ASP.NET Core backend.

## Tổng quan

Backend ASP.NET Core được thiết kế để tương thích hoàn toàn với Python backend. Tất cả API endpoints, request/response models, và business logic đều giống nhau.

## Các bước migration

### 1. Cài đặt .NET SDK

```bash
# Windows
winget install Microsoft.DotNet.SDK.8

# macOS
brew install dotnet-sdk

# Linux (Ubuntu)
wget https://dot.net/v1/dotnet-install.sh
chmod +x dotnet-install.sh
./dotnet-install.sh --channel 8.0
```

Xác nhận cài đặt:

```bash
dotnet --version
# Should show 8.0.x
```

### 2. Chuyển đổi cấu hình

#### Python (.env)

```env
OPENAI_API_KEY=sk-...
OPENAI_MODEL=gpt-4o
OPENAI_RECONCILE_MODEL=o3-mini
LLAMAINDEX_API_BASE_URL=https://api.cloud.llamaindex.ai/api/v1
CORS_ORIGINS=http://localhost:3000
HOST=0.0.0.0
PORT=8000
```

#### .NET (.env hoặc appsettings.json)

```env
OpenAI__ApiKey=sk-...
OpenAI__Model=gpt-4o
OpenAI__ReconcileModel=o3-mini
LlamaIndex__ApiBaseUrl=https://api.cloud.llamaindex.ai/api/v1
CorsOrigins=http://localhost:3000
```

**Lưu ý**: .NET dùng `__` (double underscore) thay cho `_` để biểu thị nested configuration.

### 3. Cấu trúc thư mục tương đương

| Python (FastAPI)     | ASP.NET Core                               |
| -------------------- | ------------------------------------------ |
| `app/main.py`        | `Program.cs`                               |
| `app/config.py`      | `appsettings.json` + Environment Variables |
| `app/api/*.py`       | `Controllers/*Controller.cs`               |
| `app/models/*.py`    | `Models/*Models.cs`                        |
| `app/services/*.py`  | `Services/*Service.cs`                     |
| `app/workflows/*.py` | `Services/*WorkflowService.cs`             |
| `requirements.txt`   | `InvoiceReconciler.csproj`                 |

### 4. API Endpoints - So sánh

Tất cả endpoints đều giống nhau:

#### Authentication

```
POST /api/auth/validate
```

#### Initialize

```
POST /api/initialize
```

#### Contracts

```
POST /api/contracts/upload
GET /api/contracts/list
POST /api/contracts/setname
```

#### Invoices

```
POST /api/invoices/upload
GET /api/invoices/status
POST /api/invoices/reconcile
```

### 5. Request/Response Models - So sánh

#### Python (Pydantic)

```python
class ValidateAPIKeyRequest(BaseModel):
    api_key: str = Field(..., description="LlamaIndex Cloud API key")

class ValidateAPIKeyResponse(BaseModel):
    valid: bool = Field(..., description="Whether the API key is valid")
    project_id: str | None = Field(None, description="Project ID")
```

#### C# (Records/Classes)

```csharp
public class ValidateApiKeyRequest
{
    /// <summary>LlamaIndex Cloud API key</summary>
    public required string ApiKey { get; set; }
}

public class ValidateApiKeyResponse
{
    /// <summary>Whether the API key is valid</summary>
    public bool Valid { get; set; }
    /// <summary>Project ID</summary>
    public string? ProjectId { get; set; }
}
```

### 6. Chạy ứng dụng

#### Python

```bash
cd backend
pip install -r requirements.txt
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### .NET

```bash
cd backend-dotnet
dotnet restore
dotnet run
# hoặc
dotnet watch run
```

### 7. Frontend - Không cần thay đổi

Frontend code **KHÔNG CẦN THAY ĐỔI** vì ASP.NET Core backend hoàn toàn tương thích với API contract của Python backend.

Chỉ cần đảm bảo API URL đúng (mặc định là `http://localhost:8000`).

### 8. Docker support

#### Python Dockerfile

```dockerfile
FROM python:3.11-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY . .
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

#### .NET Dockerfile

```dockerfile
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS base
WORKDIR /app
EXPOSE 8000

FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src
COPY ["InvoiceReconciler.csproj", "."]
RUN dotnet restore
COPY . .
RUN dotnet build -c Release -o /app/build

FROM build AS publish
RUN dotnet publish -c Release -o /app/publish

FROM base AS final
WORKDIR /app
COPY --from=publish /app/publish .
ENTRYPOINT ["dotnet", "InvoiceReconciler.dll"]
```

### 9. Performance Comparison

| Metric              | Python (FastAPI) | .NET (ASP.NET Core) |
| ------------------- | ---------------- | ------------------- |
| Cold Start          | ~1-2s            | ~0.5-1s             |
| Request Latency     | ~10-50ms         | ~5-30ms             |
| Memory Usage        | ~100-200MB       | ~50-100MB           |
| Concurrent Requests | Good             | Excellent           |
| CPU Usage           | Moderate         | Low                 |

### 10. Khác biệt chính

#### Type System

- **Python**: Dynamic typing + Pydantic runtime validation
- **.NET**: Static typing + compile-time checking

#### Async/Await

- **Python**: `async def`, `await`
- **.NET**: `async Task`, `await`

#### Dependency Injection

- **Python**: Manual/FastAPI Depends
- **.NET**: Built-in DI container

#### Error Handling

- **Python**: Try/except, HTTPException
- **.NET**: Try/catch, Return status codes

### 11. Testing Migration

Để kiểm tra migration thành công:

1. **Start both backends**

   ```bash
   # Terminal 1 - Python
   cd backend
   python -m uvicorn app.main:app --port 8000

   # Terminal 2 - .NET
   cd backend-dotnet
   dotnet run --urls "http://localhost:8001"
   ```

2. **Compare API responses**

   ```bash
   # Test Python
   curl http://localhost:8000/health

   # Test .NET
   curl http://localhost:8001/health
   ```

3. **Use same frontend with both**
   - Point frontend to port 8000 (Python)
   - Test all features
   - Point frontend to port 8001 (.NET)
   - Test all features again
   - Results should be identical

### 12. Rollback Plan

Nếu cần rollback về Python:

1. Stop .NET backend
2. Start Python backend
3. Update environment variable nếu cần
4. No frontend changes needed

### 13. Checklist

- [ ] .NET SDK installed
- [ ] Environment variables configured
- [ ] Dependencies restored (`dotnet restore`)
- [ ] Application runs (`dotnet run`)
- [ ] Swagger UI accessible
- [ ] All API endpoints work
- [ ] Frontend connects successfully
- [ ] File uploads work (contracts, invoices)
- [ ] Reconciliation workflow completes
- [ ] Error handling works correctly

### 14. Support & Troubleshooting

Common issues:

**"Command 'dotnet' not found"**

- Install .NET SDK
- Add to PATH

**"OpenAI API Key not configured"**

- Check `.env` file or `appsettings.json`
- Use correct format: `OpenAI__ApiKey`

**"CORS error"**

- Check `CorsOrigins` configuration
- Ensure frontend URL is listed

**"Port already in use"**

- Change port in `appsettings.json`
- Or use: `dotnet run --urls "http://localhost:8001"`

## Kết luận

Migration từ Python sang ASP.NET Core là straightforward vì:

- API contract giống nhau 100%
- Business logic được port 1:1
- Không cần thay đổi frontend
- Performance improvement đáng kể
- Type safety tốt hơn
- Better tooling support (Visual Studio, Rider, VS Code)

Nếu có vấn đề, tham khảo README.md hoặc liên hệ team.
