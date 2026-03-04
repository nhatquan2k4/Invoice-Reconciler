# Invoice Reconciler - ASP.NET Core Backend

## Quick Start

### Prerequisites

- .NET 8.0 SDK
- OpenAI API Key
- LlamaIndex Cloud API Key

### Setup

1. **Configure environment**

   ```bash
   cp .env.example .env
   # Edit .env and add your API keys
   ```

2. **Restore & Run**

   ```bash
   dotnet restore
   dotnet run
   ```

3. **Access API**
   - API: http://localhost:8000
   - Swagger Docs: http://localhost:8000/docs

## Development

### Run with auto-reload

```bash
dotnet watch run
```

### Build for production

```bash
dotnet build -c Release
```

### Run with Docker

```bash
docker build -t invoice-reconciler-dotnet .
docker run -p 8000:8000 --env-file .env invoice-reconciler-dotnet
```

## Documentation

See full documentation in:

- [README.md](README.md) - Complete setup and usage guide
- [MIGRATION.md](MIGRATION.md) - Migration guide from Python backend

## API Endpoints

- `POST /api/auth/validate` - Validate API key
- `POST /api/initialize` - Initialize pipeline
- `POST /api/contracts/upload` - Upload contracts
- `GET /api/contracts/list` - List contracts
- `POST /api/invoices/upload` - Upload invoices
- `GET /api/invoices/status` - Check parsing status
- `POST /api/invoices/reconcile` - Reconcile invoice

## Project Structure

```
backend-dotnet/
├── Controllers/          # API endpoints
├── Models/              # DTOs
├── Services/            # Business logic
├── Program.cs           # App entry point
└── appsettings.json     # Configuration
```

## Support

For issues or questions, see the main repository documentation.
