# Sistek Honduras — Gestión de Redes Sociales con IA

Herramienta MVP para generar, previsualizar, programar y publicar contenido en redes sociales para **Sistek Honduras**, empresa de tecnología y servicios tech.

## Características

- **Generador de contenido con IA** — Crea posts por tipo (promoción, tips, anuncios, etc.)
- **Vista previa** — Simula cómo se verá en Facebook/Instagram
- **Calendario de publicaciones** — Programa posts por fecha y plataforma
- **Configuración de marca** — Colores corporativos, tono de voz, eslogan
- **Biblioteca de plantillas** — 8 tipos de contenido con ejemplos en español
- **Dashboard analítico** — Métricas básicas y hashtags populares

## Requisitos

- Node.js 20 LTS o superior
- npm 10+

## Instalación

### 1. Clonar e instalar dependencias

```bash
# Backend
cd backend
cp .env.example .env
npm install

# Frontend
cd ../frontend
npm install
```

### 2. Ejecutar en desarrollo

Abre dos terminales:

```bash
# Terminal 1 — Backend (puerto 3001)
cd backend
npm run dev

# Terminal 2 — Frontend (puerto 5173)
cd frontend
npm run dev
```

Abre http://localhost:5173 en tu navegador.

## Variables de Entorno

Copia `backend/.env.example` a `backend/.env`:

| Variable | Descripción | Requerida |
|----------|-------------|-----------|
| `PORT` | Puerto del backend (default: 3001) | No |
| `DATABASE_PATH` | Ruta SQLite (default: `backend/data/sisteck.db`) | No |
| `OPENAI_API_KEY` | Clave de OpenAI para IA real | No (usa mock) |
| `META_PAGE_ACCESS_TOKEN` | Token de Meta Graph API | No (para publicar) |
| `META_PAGE_ID` | ID de la página de Facebook | No |
| `META_IG_USER_ID` | ID de usuario de Instagram Business | No |

Sin `OPENAI_API_KEY`, el generador usa contenido mock predefinido. Ver `docs/META_API_SETUP.md` para configurar publicación en Meta.

## Estructura del Proyecto

```
sisteck/
├── docs/           # Documentación (arquitectura, plantillas, Meta API)
├── backend/        # API Node.js + Express + TypeScript (SQLite por defecto)
├── frontend/       # SPA Vue 3 + Tailwind CSS
├── scripts/        # Utilidades (backup SQLite)
└── README.md
```

## API Endpoints

| Método | Ruta | Descripción |
|--------|------|-------------|
| GET | `/api/health` | Health check |
| GET/POST | `/api/posts` | CRUD de posts |
| POST | `/api/posts/generate` | Generar contenido con IA |
| POST | `/api/posts/schedule` | Programar publicación |
| GET | `/api/templates` | Plantillas de contenido |
| GET/PUT | `/api/brand` | Configuración de marca |
| GET | `/api/hashtags/suggest?topic=` | Sugerir hashtags |
| GET | `/api/analytics` | Métricas del dashboard |

## Documentación

- [Arquitectura técnica](docs/ARCHITECTURE.md)
- [Plantillas de contenido](docs/CONTENT_TEMPLATES.md)
- [Configuración Meta Graph API](docs/META_API_SETUP.md)
- [Despliegue en producción](docs/DEPLOYMENT.md)
- [Configuración de emails (Resend)](docs/EMAIL_SETUP.md)
- [PostgreSQL (opcional)](docs/POSTGRESQL.md)

## Colores Corporativos

| Color | Hex | Uso |
|-------|-----|-----|
| Azul tech | `#0066CC` | Primario, botones, acentos |
| Gris oscuro | `#333333` | Texto, sidebar |
| Azul claro | `#00A3E0` | Acentos secundarios |
| Gris claro | `#F5F7FA` | Fondo |

## Licencia

Proyecto interno de Sistek Honduras.
