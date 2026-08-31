# Despliegue en producción — Sistek Honduras

## Requisitos

- Node.js 20 LTS o superior
- npm 10+
- Servidor Linux o Windows con acceso a internet (para Stripe, Meta, emails, etc.)
- Dominio y HTTPS (recomendado: nginx o Caddy como reverse proxy)

## Variables obligatorias en producción

| Variable | Descripción |
|----------|-------------|
| `JWT_ACCESS_SECRET` | Mínimo 32 caracteres aleatorios |
| `INTEGRATION_ENCRYPTION_KEY` | Mínimo 32 caracteres aleatorios |
| `FRONTEND_URL` | URL pública del frontend (ej. `https://app.tudominio.com`) |
| `API_BASE_URL` | URL pública de la API (ej. `https://app.tudominio.com/api`) |
| `NODE_ENV` | `production` |

Opcionales: `STRIPE_*`, `GEMINI_API_KEY`, `SENTRY_DSN`, `LOG_LEVEL`, `RESEND_API_KEY`.

## Base de datos

Por defecto el backend usa **SQLite** (`backend/data/sisteck.db`). No requiere Docker ni servicios externos.

Para PostgreSQL nativo (opcional), define `DATABASE_URL` — ver [docs/POSTGRESQL.md](POSTGRESQL.md).

## Pasos de despliegue

```bash
# 1. Backend
cd backend
cp .env.example .env
# Editar .env con secretos reales
npm ci
npm run build
npm start

# 2. Frontend
cd ../frontend
npm ci
npm run build
# Servir frontend/dist con nginx, Caddy o similar
```

### Reverse proxy (ejemplo nginx)

- `/` → archivos estáticos de `frontend/dist`
- `/api` → proxy a `http://127.0.0.1:3001`

Activa `trust proxy` en el backend (ya configurado) detrás de nginx/Caddy.

## Backup de SQLite

Script incluido para copias diarias:

```bash
./scripts/backup-db.sh ./backend/data/sisteck.db ./backups
```

Programa con cron o Task Scheduler. Retención por defecto: 7 días (`BACKUP_RETENTION_DAYS`).

## Observabilidad

- **Logs JSON**: con `NODE_ENV=production`, logs estructurados con [pino](https://getpino.io/).
- **Sentry** (opcional): `SENTRY_DSN` en `backend/.env`.
- **Health check**: `GET /api/health` — incluye estado de la base de datos.

## Seguridad aplicada

- Helmet, rate limiting, límite de body JSON (1 MB)
- JWT + refresh httpOnly, secretos cifrados por organización
- Apagado graceful (SIGTERM) con persistencia de SQLite

## CI

GitHub Actions (`.github/workflows/ci.yml`) ejecuta `npm ci` + `npm run build` en backend y frontend en cada PR y push a `main`.
