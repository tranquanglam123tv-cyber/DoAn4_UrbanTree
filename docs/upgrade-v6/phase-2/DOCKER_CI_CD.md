# 🐳 G2.6 — KIẾN TRÚC DOCKER COMPOSE & CI/CD PIPELINE

## 1. Kiến Trúc Stack (`docker-compose.yml` Mục Tiêu)
```yaml
services:
  postgres:
    image: postgis/postgis:16-3.4-alpine
    environment:
      POSTGRES_DB: urbantree
      POSTGRES_USER: ${PG_USER}
      POSTGRES_PASSWORD: ${PG_PASSWORD}
    volumes:
      - pg_data:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U ${PG_USER} -d urbantree"]
      interval: 10s
      timeout: 5s
      retries: 5

  redis:
    image: redis:7-alpine
    command: redis-server --appendonly yes --maxmemory 256mb --maxmemory-policy allkeys-lru
    volumes:
      - redis_data:/data
    healthcheck:
      test: ["CMD", "redis-cli", "ping"]
      interval: 10s
      timeout: 5s
      retries: 5

  backend:
    build: ./backend
    depends_on:
      postgres:
        condition: service_healthy
      redis:
        condition: service_healthy
    environment:
      NODE_ENV: production
      PORT: 5001
      DB_DRIVER: postgres
      DATABASE_URL: postgres://${PG_USER}:${PG_PASSWORD}@postgres:5432/urbantree
      REDIS_URL: redis://redis:6379
      JWT_SECRET: ${JWT_SECRET}
      JWT_REFRESH_SECRET: ${JWT_REFRESH_SECRET}
    ports:
      - "5001:5001"

  frontend:
    build: .
    depends_on:
      - backend
    ports:
      - "3000:80"
```

## 2. CI/CD Gates (GitHub Actions)
1. **Static Analysis:** `npx tsc --noEmit` + `npm run build` (Exit Code 0).
2. **Frozen File Guard:** Verify `git hash-object src/components/HomeLandingView.tsx === 09dcbe69957ab2f762ea6e4cf24854cf1ab2117e`.
3. **Security Audit:** Kiểm tra dependencies & cấu hình `NODE_ENV=production`.
4. **Integration & Regression:** Chạy 29/29 assertions + G1.4 Idempotency/Concurrency tests trên Docker staging.
5. **Backup trước Deploy:** Tự động chạy `pg_dump -Fc` trước khi áp dụng migration mới.
