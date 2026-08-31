# PostgreSQL (opcional)

El backend soporta **SQLite** (por defecto) y **PostgreSQL** (opcional). No se requiere Docker.

## Cuándo usar PostgreSQL

- Alto volumen de datos o muchas organizaciones concurrentes
- Despliegue en servidor con PostgreSQL ya instalado
- Necesidad de réplicas o backups con `pg_dump`

Para desarrollo local, **SQLite es suficiente**.

## Configuración

1. Instala PostgreSQL en tu servidor o PC.
2. Crea base de datos y usuario.
3. En `backend/.env`:

```env
DATABASE_URL=postgresql://usuario:clave@localhost:5432/sisteck
DATABASE_SSL=false
```

4. Reinicia el backend. El esquema se aplica automáticamente desde `schema.pg.sql`.

## Migrar datos desde SQLite

Si ya tienes `backend/data/sisteck.db`:

```bash
cd backend
DATABASE_URL=postgresql://usuario:clave@localhost:5432/sisteck \
  npx tsx scripts/migrate-sqlite-to-pg.ts
```

## Volver a SQLite

Comenta o elimina `DATABASE_URL` en `.env` y reinicia el backend.
