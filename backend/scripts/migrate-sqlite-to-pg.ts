/**
 * Migra datos de SQLite (sql.js) a PostgreSQL.
 * Uso: DATABASE_URL=postgresql://... SQLITE_PATH=./backend/data/sisteck.db npx tsx scripts/migrate-sqlite-to-pg.ts
 */
import 'dotenv/config';
import fs from 'fs';
import path from 'path';
import initSqlJs from 'sql.js';
import { Pool } from 'pg';

const SQLITE_PATH = process.env.SQLITE_PATH?.trim()
  || path.join(process.cwd(), 'data', 'sisteck.db');
const DATABASE_URL = process.env.DATABASE_URL?.trim();

if (!DATABASE_URL) {
  console.error('DATABASE_URL es requerida');
  process.exit(1);
}

if (!fs.existsSync(SQLITE_PATH)) {
  console.error(`No se encontró SQLite: ${SQLITE_PATH}`);
  process.exit(1);
}

const TABLES_IN_ORDER = [
  'users',
  'organizations',
  'organization_members',
  'refresh_tokens',
  'posts',
  'scheduled_posts',
  'brand_config',
  'organization_integrations',
  'organization_ai_config',
  'usage_records',
  'organization_invitations',
  'meta_oauth_sessions',
];

async function main(): Promise<void> {
  const SQL = await initSqlJs({
    locateFile: (file) => path.join(process.cwd(), 'node_modules/sql.js/dist', file),
  });
  const sqlite = new SQL.Database(fs.readFileSync(SQLITE_PATH));
  const pool = new Pool({ connectionString: DATABASE_URL });

  const schemaPath = path.join(process.cwd(), 'src/db/schema.pg.sql');
  const schemaSql = fs.readFileSync(schemaPath, 'utf8');
  await pool.query(schemaSql);

  for (const table of TABLES_IN_ORDER) {
    const check = sqlite.prepare(`SELECT name FROM sqlite_master WHERE type='table' AND name=?`);
    check.bind([table]);
    const exists = check.step();
    check.free();
    if (!exists) {
      console.log(`Omitida (no existe): ${table}`);
      continue;
    }

    const stmt = sqlite.prepare(`SELECT * FROM ${table}`);
    const rows: Record<string, unknown>[] = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject() as Record<string, unknown>);
    }
    stmt.free();

    if (rows.length === 0) {
      console.log(`Vacía: ${table}`);
      continue;
    }

    const columns = Object.keys(rows[0]!);
    const placeholders = columns.map((_, i) => `$${i + 1}`).join(', ');
    const sql = `INSERT INTO ${table} (${columns.join(', ')}) VALUES (${placeholders}) ON CONFLICT DO NOTHING`;

    for (const row of rows) {
      const values = columns.map((col) => {
        const value = row[col];
        if (col === 'onboarding_completed' || col === 'use_platform_keys') {
          return value === 1 || value === true;
        }
        return value;
      });
      await pool.query(sql, values);
    }

    console.log(`Migrada: ${table} (${rows.length} filas)`);
  }

  await pool.end();
  console.log('Migración completada.');
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
