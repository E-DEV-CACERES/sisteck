import { queryOne, execute } from '../client';
import { BrandConfig } from '../../models/brand.model';
import brandDefault from '../../data/brand-default.json';

interface BrandRow {
  organization_id: string;
  company_name: string;
  tagline: string;
  primary_color: string;
  secondary_color: string;
  accent_color: string;
  logo_url: string | null;
  tone: string;
  voice_guidelines: string;
}

function rowToBrand(row: BrandRow): BrandConfig {
  return {
    companyName: row.company_name,
    tagline: row.tagline,
    primaryColor: row.primary_color,
    secondaryColor: row.secondary_color,
    accentColor: row.accent_color,
    logoUrl: row.logo_url ?? undefined,
    tone: row.tone as BrandConfig['tone'],
    voiceGuidelines: row.voice_guidelines,
  };
}

function defaultBrand(organizationName?: string): BrandConfig {
  const defaults = brandDefault as BrandConfig;
  return {
    ...defaults,
    companyName: organizationName?.trim() || defaults.companyName,
  };
}

async function readBrandRow(organizationId: string): Promise<BrandRow | null> {
  const row = await queryOne<BrandRow>(
    'SELECT * FROM brand_config WHERE organization_id = $1',
    [organizationId],
  );
  return row?.company_name ? row : null;
}

export async function seedBrandForOrganization(
  organizationId: string,
  organizationName?: string,
): Promise<void> {
  if (await brandRepository.exists(organizationId)) return;

  const defaults = defaultBrand(organizationName);
  await execute(
    `INSERT INTO brand_config (
      organization_id, company_name, tagline, primary_color, secondary_color,
      accent_color, logo_url, tone, voice_guidelines
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      organizationId,
      defaults.companyName,
      defaults.tagline,
      defaults.primaryColor,
      defaults.secondaryColor,
      defaults.accentColor,
      defaults.logoUrl ?? null,
      defaults.tone,
      defaults.voiceGuidelines,
    ],
  );
}

export async function ensureBrandsForOrganizations(
  organizationIds: Array<{ id: string; name: string }>,
): Promise<void> {
  for (const org of organizationIds) {
    await seedBrandForOrganization(org.id, org.name);
  }
}

export const brandRepository = {
  async exists(organizationId: string): Promise<boolean> {
    return (await readBrandRow(organizationId)) !== null;
  },

  async get(organizationId: string): Promise<BrandConfig> {
    const row = await readBrandRow(organizationId);
    if (!row) {
      return defaultBrand();
    }
    return rowToBrand(row);
  },

  async update(organizationId: string, config: Partial<BrandConfig>): Promise<BrandConfig> {
    const current = await this.get(organizationId);
    const updated: BrandConfig = { ...current, ...config };

    await execute(
      `INSERT INTO brand_config (
        organization_id, company_name, tagline, primary_color, secondary_color,
        accent_color, logo_url, tone, voice_guidelines
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      ON CONFLICT(organization_id) DO UPDATE SET
        company_name = excluded.company_name,
        tagline = excluded.tagline,
        primary_color = excluded.primary_color,
        secondary_color = excluded.secondary_color,
        accent_color = excluded.accent_color,
        logo_url = excluded.logo_url,
        tone = excluded.tone,
        voice_guidelines = excluded.voice_guidelines`,
      [
        organizationId,
        updated.companyName,
        updated.tagline,
        updated.primaryColor,
        updated.secondaryColor,
        updated.accentColor,
        updated.logoUrl ?? null,
        updated.tone,
        updated.voiceGuidelines,
      ],
    );
    return updated;
  },
};
