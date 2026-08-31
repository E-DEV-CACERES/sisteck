import type { Database } from 'sql.js';
import brandDefault from '../data/brand-default.json';

function getTableColumns(database: Database, table: string): string[] {
  const stmt = database.prepare(`PRAGMA table_info(${table})`);
  const columns: string[] = [];
  while (stmt.step()) {
    columns.push((stmt.getAsObject() as { name: string }).name);
  }
  stmt.free();
  return columns;
}

function getFirstOrganizationId(database: Database): string | null {
  const stmt = database.prepare('SELECT id FROM organizations ORDER BY created_at ASC LIMIT 1');
  const hasRow = stmt.step();
  const row = hasRow ? (stmt.getAsObject() as { id: string }) : null;
  stmt.free();
  return row?.id ?? null;
}

function migrateBrandConfigToMultiTenant(database: Database): void {
  const columns = getTableColumns(database, 'brand_config');
  if (columns.length === 0 || columns.includes('organization_id')) {
    return;
  }

  if (!columns.includes('id')) {
    return;
  }

  interface LegacyBrandRow {
    company_name: string;
    tagline: string;
    primary_color: string;
    secondary_color: string;
    accent_color: string;
    logo_url: string | null;
    tone: string;
    voice_guidelines: string;
  }

  let legacyBrand: LegacyBrandRow | null = null;
  const legacyStmt = database.prepare('SELECT * FROM brand_config WHERE id = 1');
  if (legacyStmt.step()) {
    legacyBrand = legacyStmt.getAsObject() as unknown as LegacyBrandRow;
  }
  legacyStmt.free();

  database.run('DROP TABLE brand_config');
  database.run(`
    CREATE TABLE brand_config (
      organization_id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      primary_color TEXT NOT NULL,
      secondary_color TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      logo_url TEXT,
      tone TEXT NOT NULL,
      voice_guidelines TEXT NOT NULL,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);

  const defaults = brandDefault as {
    companyName: string;
    tagline: string;
    primaryColor: string;
    secondaryColor: string;
    accentColor: string;
    logoUrl?: string;
    tone: string;
    voiceGuidelines: string;
  };

  const orgStmt = database.prepare('SELECT id, name FROM organizations ORDER BY created_at ASC');
  let isFirstOrg = true;
  while (orgStmt.step()) {
    const org = orgStmt.getAsObject() as { id: string; name: string };
    const companyName =
      isFirstOrg && legacyBrand?.company_name ? legacyBrand.company_name : org.name;
    database.run(
      `INSERT INTO brand_config (
        organization_id, company_name, tagline, primary_color, secondary_color,
        accent_color, logo_url, tone, voice_guidelines
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        org.id,
        companyName,
        legacyBrand?.tagline ?? defaults.tagline,
        legacyBrand?.primary_color ?? defaults.primaryColor,
        legacyBrand?.secondary_color ?? defaults.secondaryColor,
        legacyBrand?.accent_color ?? defaults.accentColor,
        legacyBrand?.logo_url ?? defaults.logoUrl ?? null,
        legacyBrand?.tone ?? defaults.tone,
        legacyBrand?.voice_guidelines ?? defaults.voiceGuidelines,
      ],
    );
    isFirstOrg = false;
  }
  orgStmt.free();
}

function migrateBillingSchema(database: Database): void {
  const orgColumns = getTableColumns(database, 'organizations');
  if (orgColumns.length > 0) {
    const billingColumns: Array<{ name: string; ddl: string }> = [
      { name: 'plan', ddl: "ALTER TABLE organizations ADD COLUMN plan TEXT NOT NULL DEFAULT 'free'" },
      { name: 'stripe_customer_id', ddl: 'ALTER TABLE organizations ADD COLUMN stripe_customer_id TEXT' },
      { name: 'stripe_subscription_id', ddl: 'ALTER TABLE organizations ADD COLUMN stripe_subscription_id TEXT' },
      { name: 'subscription_status', ddl: "ALTER TABLE organizations ADD COLUMN subscription_status TEXT DEFAULT 'active'" },
      { name: 'trial_ends_at', ddl: 'ALTER TABLE organizations ADD COLUMN trial_ends_at TEXT' },
      { name: 'onboarding_completed', ddl: 'ALTER TABLE organizations ADD COLUMN onboarding_completed INTEGER NOT NULL DEFAULT 0' },
      { name: 'trial_reminder_sent_at', ddl: 'ALTER TABLE organizations ADD COLUMN trial_reminder_sent_at TEXT' },
    ];
    for (const col of billingColumns) {
      if (!orgColumns.includes(col.name)) {
        database.run(col.ddl);
      }
    }
    if (!orgColumns.includes('onboarding_completed')) {
      database.run('UPDATE organizations SET onboarding_completed = 1');
    }
  }

  database.run(`
    CREATE TABLE IF NOT EXISTS usage_records (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      period TEXT NOT NULL,
      posts_generated INTEGER NOT NULL DEFAULT 0,
      images_generated INTEGER NOT NULL DEFAULT 0,
      posts_published INTEGER NOT NULL DEFAULT 0,
      UNIQUE (organization_id, period),
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);
  database.run('CREATE INDEX IF NOT EXISTS idx_usage_org_period ON usage_records(organization_id, period)');

  database.run(`
    CREATE TABLE IF NOT EXISTS organization_invitations (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      email TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'editor',
      token TEXT NOT NULL UNIQUE,
      invited_by_user_id TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      accepted_at TEXT,
      created_at TEXT NOT NULL,
      UNIQUE (organization_id, email),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (invited_by_user_id) REFERENCES users(id)
    )
  `);
  database.run('CREATE INDEX IF NOT EXISTS idx_org_invites_org ON organization_invitations(organization_id)');
  database.run('CREATE INDEX IF NOT EXISTS idx_org_invites_token ON organization_invitations(token)');

  database.run(`
    CREATE TABLE IF NOT EXISTS meta_oauth_sessions (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      user_access_token_encrypted TEXT NOT NULL,
      pages_json TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);
  database.run('CREATE INDEX IF NOT EXISTS idx_meta_oauth_sessions_org ON meta_oauth_sessions(organization_id)');
}

function migrateToMultiTenant(database: Database): void {
  const postColumns = getTableColumns(database, 'posts');
  if (postColumns.length > 0 && !postColumns.includes('organization_id')) {
    database.run('ALTER TABLE posts ADD COLUMN organization_id TEXT');
    const defaultOrgId = getFirstOrganizationId(database);
    if (defaultOrgId) {
      database.run('UPDATE posts SET organization_id = ? WHERE organization_id IS NULL', [defaultOrgId]);
    }
    database.run('CREATE INDEX IF NOT EXISTS idx_posts_org ON posts(organization_id)');
  }

  migrateBrandConfigToMultiTenant(database);
}

export function runSqliteMigrations(database: Database): void {
  database.run(`
    CREATE TABLE IF NOT EXISTS posts (
      id TEXT PRIMARY KEY,
      type TEXT NOT NULL,
      content TEXT NOT NULL,
      hashtags TEXT NOT NULL DEFAULT '[]',
      image_url TEXT,
      status TEXT NOT NULL DEFAULT 'draft',
      scheduled_at TEXT,
      published_at TEXT,
      meta_post_id TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS scheduled_posts (
      id TEXT PRIMARY KEY,
      post_id TEXT NOT NULL,
      scheduled_at TEXT NOT NULL,
      platform TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      error_message TEXT,
      created_at TEXT NOT NULL,
      FOREIGN KEY (post_id) REFERENCES posts(id)
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS brand_config (
      organization_id TEXT PRIMARY KEY,
      company_name TEXT NOT NULL,
      tagline TEXT NOT NULL,
      primary_color TEXT NOT NULL,
      secondary_color TEXT NOT NULL,
      accent_color TEXT NOT NULL,
      logo_url TEXT,
      tone TEXT NOT NULL,
      voice_guidelines TEXT NOT NULL,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS organizations (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS organization_members (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      user_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'owner',
      created_at TEXT NOT NULL,
      UNIQUE (organization_id, user_id),
      FOREIGN KEY (organization_id) REFERENCES organizations(id),
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS refresh_tokens (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      token_hash TEXT NOT NULL UNIQUE,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      revoked_at TEXT,
      FOREIGN KEY (user_id) REFERENCES users(id)
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_refresh_tokens_user ON refresh_tokens(user_id)`);
  database.run(`CREATE INDEX IF NOT EXISTS idx_org_members_user ON organization_members(user_id)`);

  database.run(`
    CREATE TABLE IF NOT EXISTS organization_integrations (
      id TEXT PRIMARY KEY,
      organization_id TEXT NOT NULL,
      provider TEXT NOT NULL DEFAULT 'meta',
      page_id TEXT,
      ig_user_id TEXT,
      access_token_encrypted TEXT,
      connected_at TEXT NOT NULL,
      UNIQUE (organization_id, provider),
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);

  database.run(`
    CREATE TABLE IF NOT EXISTS organization_ai_config (
      organization_id TEXT PRIMARY KEY,
      gemini_api_key_encrypted TEXT,
      openai_api_key_encrypted TEXT,
      use_platform_keys INTEGER NOT NULL DEFAULT 1,
      gemini_text_model TEXT,
      gemini_image_model TEXT,
      updated_at TEXT NOT NULL,
      FOREIGN KEY (organization_id) REFERENCES organizations(id)
    )
  `);

  database.run(`CREATE INDEX IF NOT EXISTS idx_org_integrations_org ON organization_integrations(organization_id)`);

  migrateToMultiTenant(database);
  migrateBillingSchema(database);
}
