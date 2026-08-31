# Arquitectura Técnica — Sistek Honduras MVP

## Visión General

Sistek Honduras es una herramienta de gestión de redes sociales con IA que permite a empresas tech generar contenido, previsualizarlo, programarlo y publicarlo en Meta (Facebook/Instagram).

```
┌─────────────┐     REST API      ┌─────────────┐     Meta Graph API
│  Frontend   │ ◄──────────────► │   Backend   │ ◄──────────────────► Facebook/IG
│  Vue 3      │                   │  Express    │
└─────────────┘                   └──────┬──────┘
                                         │
                                    ┌────▼────┐
                                    │ OpenAI  │
                                    │ (IA)    │
                                    └─────────┘
```

## Stack Tecnológico

| Capa | Tecnología | Versión |
|------|-----------|---------|
| Frontend | Vue 3 + Composition API | 3.4+ |
| Build | Vite | 5.x |
| Estado | Pinia | 2.x |
| Estilos | Tailwind CSS | 3.x |
| HTTP Client | Axios | 1.x |
| Routing | Vue Router | 4.x |
| Backend | Node.js + Express | 20 LTS / 4.x |
| Lenguaje | TypeScript | 5.x |
| IA | OpenAI API (mock en dev) | — |
| Publicación | Meta Graph API | v19.0 |
| Contenedor | Docker Compose | 3.8 |

### Dependencias Backend

```json
{
  "express": "^4.18.2",
  "cors": "^2.8.5",
  "dotenv": "^16.4.5",
  "uuid": "^9.0.1",
  "openai": "^4.28.0"
}
```

### Dependencias Frontend

```json
{
  "vue": "^3.4.21",
  "vue-router": "^4.3.0",
  "pinia": "^2.1.7",
  "axios": "^1.6.8",
  "tailwindcss": "^3.4.3",
  "@headlessui/vue": "^1.7.19",
  "@heroicons/vue": "^2.1.3"
}
```

## Estructura de Carpetas

```
sisteck/
├── docs/
│   ├── ARCHITECTURE.md
│   ├── CONTENT_TEMPLATES.md
│   └── META_API_SETUP.md
├── backend/
│   ├── src/
│   │   ├── index.ts                 # Punto de entrada
│   │   ├── app.ts                   # Configuración Express
│   │   ├── routes/
│   │   │   ├── index.ts
│   │   │   ├── posts.routes.ts
│   │   │   ├── templates.routes.ts
│   │   │   ├── brand.routes.ts
│   │   │   ├── hashtags.routes.ts
│   │   │   └── analytics.routes.ts
│   │   ├── controllers/
│   │   │   ├── posts.controller.ts
│   │   │   ├── templates.controller.ts
│   │   │   ├── brand.controller.ts
│   │   │   ├── hashtags.controller.ts
│   │   │   └── analytics.controller.ts
│   │   ├── services/
│   │   │   ├── ai.service.ts        # Generación IA (OpenAI/mock)
│   │   │   ├── posts.service.ts
│   │   │   ├── scheduler.service.ts
│   │   │   ├── meta.service.ts      # Meta Graph API
│   │   │   └── hashtags.service.ts
│   │   ├── models/
│   │   │   ├── post.model.ts
│   │   │   ├── template.model.ts
│   │   │   ├── brand.model.ts
│   │   │   ├── scheduled-post.model.ts
│   │   │   ├── hashtag-set.model.ts
│   │   │   └── analytics.model.ts
│   │   └── data/
│   │       ├── store.ts             # Almacenamiento en memoria
│   │       ├── templates.json
│   │       └── brand-default.json
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── data/                        # SQLite (sisteck.db)
├── frontend/
│   ├── src/
│   │   ├── main.ts
│   │   ├── App.vue
│   │   ├── assets/
│   │   │   └── main.css
│   │   ├── components/
│   │   │   ├── layout/
│   │   │   │   ├── AppSidebar.vue
│   │   │   │   └── AppHeader.vue
│   │   │   ├── posts/
│   │   │   │   ├── PostPreview.vue
│   │   │   │   ├── PostGenerator.vue
│   │   │   │   └── PostCard.vue
│   │   │   └── ui/
│   │   │       ├── BaseButton.vue
│   │   │       ├── BaseCard.vue
│   │   │       └── BaseBadge.vue
│   │   ├── views/
│   │   │   ├── DashboardView.vue
│   │   │   ├── GeneratorView.vue
│   │   │   ├── CalendarView.vue
│   │   │   ├── BrandView.vue
│   │   │   └── TemplatesView.vue
│   │   ├── stores/
│   │   │   ├── posts.ts
│   │   │   ├── brand.ts
│   │   │   └── analytics.ts
│   │   ├── services/
│   │   │   └── api.ts
│   │   ├── router/
│   │   │   └── index.ts
│   │   └── types/
│   │       └── index.ts
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── tsconfig.json
│   └── ...
├── scripts/                         # backup SQLite, etc.
└── README.md
```

## Modelos de Datos

### Post

```typescript
interface Post {
  id: string;
  type: PostType;
  content: string;
  hashtags: string[];
  imageUrl?: string;
  status: 'draft' | 'scheduled' | 'published' | 'failed';
  scheduledAt?: string;      // ISO 8601
  publishedAt?: string;
  metaPostId?: string;
  createdAt: string;
  updatedAt: string;
}

type PostType =
  | 'promocion'
  | 'tip'
  | 'anuncio'
  | 'testimonio'
  | 'detras_camaras'
  | 'oferta'
  | 'engagement'
  | 'caso_exito';
```

### Template

```typescript
interface Template {
  id: string;
  type: PostType;
  name: string;
  description: string;
  examples: string[];
  suggestedHashtags: string[];
  bestTime: string;
  cta: string;
  tone: string;
}
```

### BrandConfig

```typescript
interface BrandConfig {
  companyName: string;
  tagline: string;
  primaryColor: string;      // #0066CC
  secondaryColor: string;    // #333333
  accentColor: string;
  logoUrl?: string;
  tone: 'profesional' | 'amigable' | 'tecnico' | 'inspirador';
  voiceGuidelines: string;
}
```

### ScheduledPost

```typescript
interface ScheduledPost {
  id: string;
  postId: string;
  scheduledAt: string;
  platform: 'facebook' | 'instagram' | 'both';
  status: 'pending' | 'processing' | 'published' | 'failed';
  errorMessage?: string;
  createdAt: string;
}
```

### HashtagSet

```typescript
interface HashtagSet {
  id: string;
  topic: string;
  hashtags: string[];
  category: string;
  popularity: 'alta' | 'media' | 'baja';
}
```

### Analytics

```typescript
interface Analytics {
  totalPosts: number;
  publishedPosts: number;
  scheduledPosts: number;
  draftPosts: number;
  engagementRate: number;
  topHashtags: { tag: string; count: number }[];
  postsByType: Record<PostType, number>;
  postsByMonth: { month: string; count: number }[];
  bestPerformingPost?: Post;
}
```

## Endpoints REST API

### Posts

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/posts` | Listar todos los posts |
| `GET` | `/api/posts/:id` | Obtener post por ID |
| `POST` | `/api/posts` | Crear post manual |
| `PUT` | `/api/posts/:id` | Actualizar post |
| `DELETE` | `/api/posts/:id` | Eliminar post |
| `POST` | `/api/posts/generate` | Generar contenido con IA |
| `POST` | `/api/posts/schedule` | Programar publicación |

#### POST /api/posts/generate

```json
// Request
{
  "type": "tip",
  "topic": "ciberseguridad para PYMEs",
  "tone": "profesional"
}

// Response
{
  "content": "¿Sabías que el 43% de los ciberataques...",
  "hashtags": ["#SistekHonduras", "#Ciberseguridad", "#TecnologiaHN"],
  "suggestedTime": "09:00",
  "cta": "Contáctanos para una auditoría gratuita"
}
```

#### POST /api/posts/schedule

```json
// Request
{
  "postId": "uuid",
  "scheduledAt": "2026-07-10T09:00:00-06:00",
  "platform": "both"
}

// Response
{
  "id": "uuid",
  "postId": "uuid",
  "scheduledAt": "2026-07-10T09:00:00-06:00",
  "platform": "both",
  "status": "pending"
}
```

### Templates

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/templates` | Listar plantillas (filtro `?type=tip`) |
| `GET` | `/api/templates/:id` | Obtener plantilla por ID |

### Brand

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/brand` | Obtener configuración de marca |
| `PUT` | `/api/brand` | Actualizar configuración de marca |

### Hashtags

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/hashtags/suggest?topic=ciberseguridad` | Sugerir hashtags por tema |

### Analytics

| Método | Ruta | Descripción |
|--------|------|-------------|
| `GET` | `/api/analytics` | Métricas básicas del dashboard |

## Flujo de Datos

### 1. Generación con IA

```
Usuario → Frontend (GeneratorView)
       → POST /api/posts/generate
       → AI Service (OpenAI o Mock)
       → Brand Config (tono, colores)
       → Templates (contexto por tipo)
       → Respuesta con contenido + hashtags
       → PostPreview en Frontend
```

### 2. Preview y Edición

```
Usuario revisa preview → edita texto/hashtags
                      → POST /api/posts (guardar borrador)
                      → status: 'draft'
```

### 3. Programación

```
Usuario selecciona fecha/hora → POST /api/posts/schedule
                             → Scheduler Service registra tarea
                             → status: 'scheduled'
                             → Aparece en CalendarView
```

### 4. Publicación (Meta API)

```
Scheduler (cron/interval) → verifica posts pendientes
                         → Meta Service
                         → POST graph.facebook.com/{page-id}/feed
                         → POST graph.facebook.com/{ig-user-id}/media
                         → Actualiza status: 'published'
                         → Registra metaPostId
```

## Diagrama de Arquitectura

```mermaid
flowchart TB
    subgraph Cliente["Cliente (Navegador)"]
        UI[Vue 3 SPA]
        Pinia[Pinia Store]
        Router[Vue Router]
    end

    subgraph Backend["Backend (Node.js)"]
        API[Express API]
        Routes[Routes Layer]
        Controllers[Controllers]
        Services[Services Layer]
        Store[(In-Memory Store)]
    end

    subgraph ServiciosExternos["Servicios Externos"]
        OpenAI[OpenAI API]
        Meta[Meta Graph API]
    end

    UI --> Pinia
    Pinia --> Router
    UI -->|Axios REST| API
    API --> Routes
    Routes --> Controllers
    Controllers --> Services
    Services --> Store
    Services -->|Generación| OpenAI
    Services -->|Publicación| Meta

    subgraph FlujoIA["Flujo IA"]
        direction LR
        A1[Tipo + Tema] --> A2[AI Service]
        A2 --> A3[Brand Config]
        A2 --> A4[Templates]
        A3 --> A5[Contenido Generado]
        A4 --> A5
    end

    subgraph FlujoPub["Flujo Publicación"]
        direction LR
        B1[Post Programado] --> B2[Scheduler]
        B2 --> B3[Meta Service]
        B3 --> B4[Facebook Feed]
        B3 --> B5[Instagram Media]
    end
```

## Seguridad

- Variables sensibles en `.env` (nunca en código)
- CORS configurado solo para origen del frontend
- Validación de entrada en todos los endpoints
- Tokens de Meta almacenados como variables de entorno
- Rate limiting en endpoints de generación IA

## Variables de Entorno

```env
# Backend
PORT=3001
NODE_ENV=development
OPENAI_API_KEY=sk-...          # Opcional; usa mock si no está
META_PAGE_ACCESS_TOKEN=...
META_PAGE_ID=...
META_IG_USER_ID=...
FRONTEND_URL=http://localhost:5173
```

## Despliegue

### Desarrollo Local

```bash
# Backend
cd backend && npm install && npm run dev

# Frontend
cd frontend && npm install && npm run dev
```

- Frontend: http://localhost:5173
- Backend API: http://localhost:3001
- Health check: http://localhost:3001/api/health

## Roadmap Post-MVP

1. **Base de datos**: PostgreSQL + Prisma ORM
2. **Autenticación**: JWT + roles (admin, editor)
3. **Scheduler real**: node-cron o BullMQ + Redis
4. **Almacenamiento de imágenes**: S3 / Cloudinary
5. **Analytics reales**: integración con Meta Insights API
6. **Multi-cuenta**: gestión de múltiples páginas/clientes
