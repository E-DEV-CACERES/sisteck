#!/usr/bin/env sh
# Backup consistente de SQLite (sql.js) usando .backup de sqlite3
# Uso: ./scripts/backup-db.sh [ruta_db] [directorio_destino]

set -eu

DB_PATH="${1:-./backend/data/sisteck.db}"
BACKUP_DIR="${2:-./backups}"
RETENTION_DAYS="${BACKUP_RETENTION_DAYS:-7}"

if [ ! -f "$DB_PATH" ]; then
  echo "No se encontró la base de datos: $DB_PATH" >&2
  exit 1
fi

mkdir -p "$BACKUP_DIR"
TS="$(date +%Y%m%d-%H%M%S)"
DEST="$BACKUP_DIR/sisteck-$TS.db"

if command -v sqlite3 >/dev/null 2>&1; then
  sqlite3 "$DB_PATH" ".backup '$DEST'"
else
  cp "$DB_PATH" "$DEST"
  echo "Aviso: sqlite3 no disponible; se usó copia simple (menos segura con DB activa)" >&2
fi

find "$BACKUP_DIR" -name 'sisteck-*.db' -mtime +"$RETENTION_DAYS" -delete 2>/dev/null || true

echo "Backup creado: $DEST"
