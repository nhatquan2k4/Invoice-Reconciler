# Docker Deployment Configuration

## Dockerfile - Backend

```dockerfile
FROM python:3.10-slim

WORKDIR /app

# Copy requirements first for caching
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

# Copy application code
COPY app/ ./app/

# Expose port
EXPOSE 8000

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD python -c "import requests; requests.get('http://localhost:8000/health')"

# Run application
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

## Dockerfile - Frontend

```dockerfile
FROM node:18-alpine AS builder

WORKDIR /app

# Copy package files
COPY package*.json ./
RUN npm ci

# Copy source code
COPY . .

# Build application
ENV NEXT_PUBLIC_API_BASE_URL=http://backend:8000
RUN npm run build

# Production image
FROM node:18-alpine AS runner

WORKDIR /app

ENV NODE_ENV=production

# Copy built files
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package*.json ./
COPY --from=builder /app/node_modules ./node_modules

EXPOSE 3000

CMD ["npm", "start"]
```

## docker-compose.yml

```yaml
version: "3.8"

services:
  backend:
    build:
      context: ./backend
      dockerfile: Dockerfile
    ports:
      - "8000:8000"
    environment:
      - OPENAI_API_KEY=${OPENAI_API_KEY}
      - LLAMAINDEX_API_BASE_URL=https://api.cloud.llamaindex.ai/api/v1
      - HOST=0.0.0.0
      - PORT=8000
      - CORS_ORIGINS=http://localhost:3000,http://frontend:3000
      - ENVIRONMENT=production
    env_file:
      - ./backend/.env
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:8000/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s
    networks:
      - app-network

  frontend:
    build:
      context: ./frontend
      dockerfile: Dockerfile
    ports:
      - "3000:3000"
    environment:
      - NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
    depends_on:
      backend:
        condition: service_healthy
    networks:
      - app-network

networks:
  app-network:
    driver: bridge
```

## .dockerignore - Backend

```
__pycache__
*.pyc
*.pyo
*.pyd
.Python
env/
venv/
ENV/
.env
.venv
*.log
.git
.gitignore
.vscode
.idea
*.md
tests/
.pytest_cache
```

## .dockerignore - Frontend

```
node_modules
.next
.git
.gitignore
.env*.local
.vscode
.idea
*.md
README.md
npm-debug.log*
yarn-debug.log*
yarn-error.log*
.DS_Store
```

## Usage

### Build and Run

```bash
# Build images
docker-compose build

# Run containers
docker-compose up

# Run in background
docker-compose up -d

# View logs
docker-compose logs -f

# Stop containers
docker-compose down
```

### Environment Variables

Create `.env` file in project root:

```env
OPENAI_API_KEY=sk-your-key-here
```

Or pass directly:

```bash
OPENAI_API_KEY=sk-xxx docker-compose up
```

### Production Deployment

For production, consider:

1. **Use production-grade server**:

   ```dockerfile
   CMD ["gunicorn", "app.main:app", \
        "--workers", "4", \
        "--worker-class", "uvicorn.workers.UvicornWorker", \
        "--bind", "0.0.0.0:8000"]
   ```

2. **Add nginx reverse proxy**
3. **Use secrets management**
4. **Enable HTTPS**
5. **Add monitoring and logging**

### Kubernetes (Future)

For Kubernetes deployment, you'll need:

- Deployment manifests
- Service definitions
- ConfigMaps for configuration
- Secrets for API keys
- Ingress for routing

This is left as future enhancement.
