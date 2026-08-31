# Plan SaaS MVP — Sistek

Documento de implementación por fases para pasar del MVP interno actual a un **SaaS vendible** (multi-cliente, auth, facturación y producción).

**Estado actual:** herramienta single-tenant para Sistek Honduras.  
**Objetivo:** varios clientes (organizaciones) con datos aislados, login, planes de pago y deploy de producción.

---

## Resumen ejecutivo

| Fase                           | Duración estimada | Entregable                                      |
| --------------------------------| -------------------| -------------------------------------------------|
| 0 — Preparación                | 3–5 días          | Decisiones, esquema DB, entornos                |
| 1 — Auth + organizaciones      | 1–2 semanas       | Login, JWT, multi-tenant básico                 |
| 2 — PostgreSQL + migración     | 1 semana          | DB productiva, datos por `organization_id`      |
| 3 — Meta + secretos por tenant | 1 semana          | OAuth/credenciales por org, sin `.env` desde UI |
| 4 — Stripe + límites           | 1–2 semanas       | Planes Free/Pro, webhooks, cuotas IA            |
| 5 — Onboarding + UX SaaS       | 1 semana          | Registro, wizard, settings por org              |
| 6 — Producción + seguridad     | 1 semana          | Deploy, rate limit, logs, CI                    |

**Total estimado:** 6–9 semanas (1 dev full-time).

---

## Arquitectura objetivo

```
                    ┌─────────────────────────────────────────┐
                    │           Frontend (Vue 3 SPA)           │
                    │  /login  /register  /onboarding  /app/*   │
                    └────────────────────┬────────────────────┘
                                         │ HTTPS + JWT
                    ┌────────────────────▼────────────────────┐
                    │              API Gateway / Express         │
                    │  auth middleware │ tenant middleware     │
                    │  rate limit      │ plan limits           │
                    └─────┬──────────┬──────────┬──────────────┘
                          │          │          │
              ┌───────────▼──┐  ┌────▼────┐  ┌──▼──────────┐
              │ PostgreSQL   │  │ Redis   │  │ Stripe      │
              │ (multi-tenant)│  │ (jobs)  │  │ (billing)   │
              └──────────────┘  └─────────┘  └─────────────┘
                          │
              ┌───────────▼──────────────────────────┐
              │ Gemini / OpenAI  │  Meta Graph API     │
              │ (por org, con límites)               │
              └──────────────────────────────────────┘
```

---

## Modelo de datos (PostgreSQL)

### Nuevas tablas

```sql
-- Usuarios globales
CREATE TABLE users (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email         TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL,
  name          TEXT NOT NULL,
  email_verified_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Organización = tenant (cliente SaaS)
CREATE TABLE organizations (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name          TEXT NOT NULL,
  slug          TEXT NOT NULL UNIQUE,
  plan          TEXT NOT NULL DEFAULT 'free',  -- free | pro | enterprise
  stripe_customer_id     TEXT,
  stripe_subscription_id TEXT,
  subscription_status    TEXT DEFAULT 'trialing', -- trialing | active | past_due | canceled
  trial_ends_at TIMESTAMPTZ,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Membresía usuario ↔ organización
CREATE TABLE organization_members (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  role            TEXT NOT NULL DEFAULT 'editor', -- owner | admin | editor | viewer
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, user_id)
);

-- Credenciales Meta por organización (cifradas en app)
CREATE TABLE organization_integrations (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  provider        TEXT NOT NULL DEFAULT 'meta',
  page_id         TEXT,
  ig_user_id      TEXT,
  access_token_encrypted TEXT NOT NULL,
  token_expires_at TIMESTAMPTZ,
  connected_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (organization_id, provider)
);

-- Claves IA: solo las del sistema (Sistek) o BYOK por org en plan Pro
CREATE TABLE organization_ai_config (
  organization_id UUID PRIMARY KEY REFERENCES organizations(id) ON DELETE CASCADE,
  gemini_api_key_encrypted TEXT,
  openai_api_key_encrypted TEXT,
  use_platform_keys BOOLEAN NOT NULL DEFAULT true,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Uso mensual para límites de plan
CREATE TABLE usage_records (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id UUID NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
  period          TEXT NOT NULL,  -- '2026-07'
  posts_generated INT NOT NULL DEFAULT 0,
  images_generated INT NOT NULL DEFAULT 0,
  posts_published INT NOT NULL DEFAULT 0,
  UNIQUE (organization_id, period)
);
```

### Tablas existentes — añadir `organization_id`

| Tabla actual | Cambio |
|--------------|--------|
| `posts` | `organization_id UUID NOT NULL` + índice |
| `scheduled_posts` | hereda scope vía `post_id` o columna directa |
| `brand_config` | quitar `id = 1`; PK `organization_id` |

---

## Planes y límites (Stripe)

| Plan | Precio sugerido | Posts IA/mes | Imágenes IA/mes | Usuarios | Meta |
|------|-----------------|--------------|-----------------|----------|------|
| **Free** | $0 | 10 | 3 | 1 | 1 cuenta |
| **Pro** | $29/mes | 100 | 30 | 3 | 2 cuentas |
| **Enterprise** | Custom | Ilimitado* | Ilimitado* | 10+ | Ilimitado* |

\* Con fair use y rate limiting.

**Productos Stripe:** `price_free` (opcional), `price_pro_monthly`, webhook en `POST /api/webhooks/stripe`.

---

## API — endpoints nuevos y cambios

### Fase 1 — Auth

| Método | Ruta | Descripción |
|--------|------|-------------|
| POST | `/api/auth/register` | Email + password + nombre → user + org + membership owner |
| POST | `/api/auth/login` | → `{ accessToken, refreshToken, user, organizations }` |
| POST | `/api/auth/refresh` | Renovar access token |
| POST | `/api/auth/logout` | Invalidar refresh (opcional con Redis) |
| GET | `/api/auth/me` | Usuario actual + org activa |

### Fase 1 — Organizaciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/organizations` | Lista de orgs del usuario |
| POST | `/api/organizations` | Crear org (límite según plan) |
| GET | `/api/organizations/:id` | Detalle |
| PATCH | `/api/organizations/:id` | Nombre, slug |
| POST | `/api/organizations/:id/switch` | Cambiar org activa (header `X-Organization-Id`) |

### Rutas existentes — proteger y scopear

Todas requieren `Authorization: Bearer <token>` y `X-Organization-Id`:

- `GET/POST/PUT/DELETE /api/posts/*`
- `GET/PUT /api/brand`
- `GET /api/analytics`
- `GET /api/templates` (globales o por plan)

**Eliminar o restringir en producción:**

- `PUT /api/config` → solo `owner` en entorno dev, o mover a panel admin interno Sistek (no clientes).

### Fase 3 — Integraciones

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/integrations/meta` | Estado conexión |
| GET | `/api/integrations/meta/connect` | Redirect OAuth Meta |
| GET | `/api/integrations/meta/callback` | Callback OAuth |
| DELETE | `/api/integrations/meta` | Desconectar |

### Fase 4 — Billing

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/billing/plans` | Lista planes |
| POST | `/api/billing/checkout` | Crear Stripe Checkout Session |
| POST | `/api/billing/portal` | Customer Portal |
| GET | `/api/billing/usage` | Uso del mes actual |
| POST | `/api/webhooks/stripe` | Webhooks (raw body) |

---

## Frontend — pantallas nuevas

### Rutas públicas

| Ruta | Pantalla |
|------|----------|
| `/` | Landing (marketing) |
| `/pricing` | Planes |
| `/login` | Iniciar sesión |
| `/register` | Registro |

### Rutas autenticadas

| Ruta | Pantalla |
|------|----------|
| `/onboarding` | Wizard: nombre org → marca → conectar Meta |
| `/app` | Dashboard (mover vistas actuales bajo `/app`) |
| `/app/generador` | Generador (actual `/generador`) |
| `/app/calendario` | Calendario |
| `/app/marca` | Marca |
| `/app/plantillas` | Plantillas |
| `/app/configuracion` | Settings (sin editar `.env` del servidor) |
| `/app/equipo` | Miembros e invitaciones (Fase 1.5) | ✅ |
| `/app/facturacion` | Plan actual, upgrade, uso |

### Cambios en stores

- `auth.ts` — tokens, user, login/logout
- `organization.ts` — org activa, switch
- `posts.ts`, `brand.ts` — enviar `X-Organization-Id` en Axios interceptor

```ts
// frontend/src/services/api.ts — interceptor
api.interceptors.request.use((config) => {
  const token = authStore.accessToken;
  const orgId = orgStore.activeId;
  if (token) config.headers.Authorization = `Bearer ${token}`;
  if (orgId) config.headers['X-Organization-Id'] = orgId;
  return config;
});
```

---

## Fases detalladas

### Fase 0 — Preparación (3–5 días)

- [ ] Elegir ORM: **Prisma** o **Drizzle** (recomendado Prisma por velocidad MVP)
- [ ] Crear proyecto PostgreSQL local (Docker) + `DATABASE_URL`
- [ ] Definir variables: `JWT_SECRET`, `JWT_REFRESH_SECRET`, `ENCRYPTION_KEY`, `STRIPE_*`
- [ ] Rama `feature/saas-mvp` y congelar features de producto hasta Fase 1

### Fase 1 — Auth + organizaciones (1–2 semanas)

**Backend**

- [ ] `users`, `organizations`, `organization_members`
- [ ] `bcrypt` + `jsonwebtoken` (access 15m, refresh 7d)
- [ ] Middleware `authenticate`, `requireOrg`, `requireRole('admin')`
- [ ] Registro crea user + org default + membership `owner`
- [ ] Migrar rutas existentes a middleware (sin `organization_id` en DB aún — usar org por defecto del user)

**Frontend**

- [ ] Vistas Login / Register
- [ ] Pinia `auth` + guard en router
- [ ] Redirect `/` → `/app` si autenticado

**Criterio de done:** no se puede acceder a `/app/*` sin login.

### Fase 2 — PostgreSQL + multi-tenant (1 semana)

- [x] Migrar de `sql.js` a PostgreSQL (con fallback SQLite en dev)
- [x] `DATABASE_URL` + esquema `schema.pg.sql`
- [x] Docker Compose con servicio `postgres`
- [x] Script `scripts/migrate-sqlite-to-pg.ts`
- [x] Repositorios async (`query` / `execute`)
- [x] Backup `pg_dump` en producción
- [ ] Añadir `organization_id` a `posts`, `brand_config`
- [ ] Script migración datos Sistek actual → org `sistek-honduras`
- [ ] Todos los repositories filtran por `organization_id`
- [ ] Tests de aislamiento: org A no ve posts de org B

**Criterio de done:** dos orgs de prueba con datos separados.

### Fase 3 — Meta y secretos por tenant (1 semana)

- [ ] Tabla `organization_integrations`
- [ ] Flujo OAuth Meta (o ingreso manual de token cifrado en MVP)
- [ ] `meta.service.ts` lee token de org activa, no de `.env`
- [ ] Quitar `PUT /api/config` para clientes; claves IA de plataforma en env del servidor
- [ ] Plan Pro: opción BYOK (bring your own key) en `organization_ai_config`

**Criterio de done:** dos orgs publican en páginas Meta distintas.

### Fase 4 — Stripe + límites (1–2 semanas)

- [ ] Productos/precios en Stripe Dashboard
- [ ] Checkout + Customer Portal
- [ ] Webhook: `checkout.session.completed`, `customer.subscription.updated/deleted`
- [ ] `usage_records` + middleware `checkPlanLimit` antes de `generate` / `generate-image`
- [ ] UI Facturación con barra de uso

**Criterio de done:** upgrade Free → Pro desbloquea más cuota; downgrade aplica límites.

### Fase 5 — Onboarding + UX SaaS (1 semana)

- [ ] Wizard post-registro (3 pasos)
- [ ] Landing + Pricing estáticos
- [ ] Selector de organización en sidebar (si usuario tiene varias)
- [x] Emails transaccionales (Resend): bienvenida, invitación equipo, fin de prueba

**Criterio de done:** usuario nuevo llega de registro a primer post generado en &lt; 10 min.

### Fase 6 — Producción + seguridad (1 semana)

- [x] `helmet`, rate limit (`express-rate-limit`), body size limit
- [x] Frontend: `npm run build` + nginx en Docker (`Dockerfile.prod`)
- [x] `docker-compose.prod.yml` sin volúmenes de código fuente
- [x] Logging JSON (pino) + Sentry opcional (`SENTRY_DSN`)
- [x] GitHub Actions: build en PR (`.github/workflows/ci.yml`)
- [x] Backup diario PostgreSQL (`pg_dump` en compose prod) + SQLite local (`scripts/backup-db.sh`)
- [x] HTTPS con Caddy (`Caddyfile` + servicio en compose prod)

**Criterio de done:** deploy en VPS o Railway/Render con dominio real.

---

## Estructura de carpetas sugerida (backend)

```
backend/src/
├── middleware/
│   ├── authenticate.ts
│   ├── requireOrg.ts
│   ├── requireRole.ts
│   ├── rateLimit.ts
│   └── checkPlanLimit.ts
├── modules/
│   ├── auth/
│   ├── organizations/
│   ├── billing/
│   ├── integrations/
│   └── posts/          # mover lógica actual aquí
├── db/
│   ├── prisma/schema.prisma
│   └── migrations/
└── lib/
    ├── crypto.ts       # cifrar tokens Meta/IA
    └── stripe.ts
```

---

## Orden de implementación recomendado

```
Fase 0 ──► Fase 1 (auth) ──► Fase 2 (PG + tenant_id)
                                    │
                    ┌───────────────┼───────────────┐
                    ▼               ▼               ▼
              Fase 3 (Meta)   Fase 4 (Stripe)  Fase 5 (onboarding)
                    │               │               │
                    └───────────────┴───────────────┘
                                    ▼
                            Fase 6 (producción)
```

**No empezar Stripe antes de tenant_id** — evita facturar sin aislamiento de datos.

---

## Riesgos y mitigaciones

| Riesgo | Mitigación |
|--------|------------|
| Migración SQLite → PG rompe datos | Script de migración + backup antes |
| Costos IA abusivos | Rate limit + límites por plan + alertas |
| Meta OAuth complejo | MVP: token manual cifrado por org; OAuth en Fase 3.1 |
| Scope creep | Congelar features hasta Fase 2 complete |

---

## Checklist “listo para primer cliente de pago”

- [ ] Login / registro funcionando
- [ ] Datos aislados por organización verificados
- [ ] Meta conectado por cliente
- [ ] Stripe cobrando plan Pro
- [ ] Límites de IA aplicados
- [ ] HTTPS + backups
- [ ] Política de privacidad y términos publicados
- [ ] `/api/config` no expuesto a clientes

---

## Próximo paso inmediato

**Empezar Fase 0 + Fase 1:**

1. `npm install prisma @prisma/client bcrypt jsonwebtoken`
2. Crear `prisma/schema.prisma` con `users`, `organizations`, `organization_members`
3. Implementar `POST /api/auth/register` y `POST /api/auth/login`
4. Pantallas `/login` y `/register` en Vue

Cuando quieras implementar, indica **“empezar Fase 1”** y se puede ejecutar en el repo.
