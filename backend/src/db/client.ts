import fs from 'fs';
import path from 'path';
import initSqlJs, { Database } from 'sql.js';
import { Pool } from 'pg';
import { logger } from '../lib/logger';

let driver: 'postgres' | 'sqlite' = 'sqlite';
let sqliteDb: Database | null = null;
let sqlitePath = '';
let pgPool: Pool | null = null;

function toSqlitePlaceholders(sql: string): string {
  return sql.replace(/\$(\d+)/g, '?');
}

function resolveSqlitePath(): string {
  const envPath = process.env.DATABASE_PATH?.trim();
  return envPath || path.join(process.cwd(), 'data', 'sisteck.db');
}

export function usePostgres(): boolean {
  return driver === 'postgres';
}

/** Convierte booleano al tipo que espera el driver activo (PG: boolean, SQLite: 0/1). */
export function boolParam(value: boolean): boolean | number {
  return usePostgres() ? value : (value ? 1 : 0);
}

export async function initDatabase(): Promise<void> {
  const databaseUrl = process.env.DATABASE_URL?.trim();

  if (databaseUrl) {
    driver = 'postgres';
    pgPool = new Pool({
      connectionString: databaseUrl,
      ssl: process.env.DATABASE_SSL === 'true' ? { rejectUnauthorized: false } : undefined,
    });

    await pgPool.query('SELECT 1');
    const schemaSql = loadPgSchema();
    await pgPool.query(schemaSql);
    logger.info('Base de datos PostgreSQL conectada');
    return;
  }

  driver = 'sqlite';
  sqlitePath = resolveSqlitePath();
  const dataDir = path.dirname(sqlitePath);
  if (!fs.existsSync(dataDir)) {
    fs.mkdirSync(dataDir, { recursive: true });
  }

  const SQL = await initSqlJs({
    locateFile: (file) => path.join(__dirname, '../../node_modules/sql.js/dist', file),
  });

  if (fs.existsSync(sqlitePath)) {
    sqliteDb = new SQL.Database(fs.readFileSync(sqlitePath));
  } else {
    sqliteDb = new SQL.Database();
  }

  const { runSqliteMigrations } = await import('./sqlite-migrations');
  runSqliteMigrations(sqliteDb);
  persistSqlite();
  logger.info({ path: sqlitePath }, 'Base de datos SQLite lista');
}

export async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T[]> {
  if (driver === 'postgres') {
    const result = await pgPool!.query(sql, params);
    return result.rows as T[];
  }

  const database = getSqliteDb();
  const stmt = database.prepare(toSqlitePlaceholders(sql));
  stmt.bind(params as (string | number | null)[]);
  const rows: T[] = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject() as T);
  }
  stmt.free();
  return rows;
}

export async function queryOne<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<T | null> {
  const rows = await query<T>(sql, params);
  return rows[0] ?? null;
}

export async function execute(sql: string, params: unknown[] = []): Promise<number> {
  if (driver === 'postgres') {
    const result = await pgPool!.query(sql, params);
    return result.rowCount ?? 0;
  }

  const database = getSqliteDb();
  database.run(toSqlitePlaceholders(sql), params as (string | number | null)[]);
  const changed = database.getRowsModified();
  persistSqlite();
  return changed;
}

export async function closeDatabase(): Promise<void> {
  if (pgPool) {
    await pgPool.end();
    pgPool = null;
  }
  sqliteDb = null;
}

export function persist(): void {
  if (driver === 'sqlite') {
    persistSqlite();
  }
}

function getSqliteDb(): Database {
  if (!sqliteDb) {
    throw new Error('Base de datos no inicializada. Llama initDatabase() primero.');
  }
  return sqliteDb;
}

function persistSqlite(): void {
  if (!sqliteDb) return;
  const data = sqliteDb.export();
  fs.writeFileSync(sqlitePath, Buffer.from(data));
}

function loadPgSchema(): string {
  const candidates = [
    path.join(__dirname, 'schema.pg.sql'),
    path.join(process.cwd(), 'src/db/schema.pg.sql'),
    path.join(process.cwd(), 'dist/db/schema.pg.sql'),
  ];
  for (const candidate of candidates) {
    if (fs.existsSync(candidate)) {
      return fs.readFileSync(candidate, 'utf8');
    }
  }
  throw new Error('No se encontró schema.pg.sql');
}

/** @deprecated Usar query/execute async. Solo para health checks legacy. */
export function getDb(): Database {
  return getSqliteDb();
}
