export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'org';
}

export function uniqueSlug(base: string, exists: (slug: string) => boolean): string {
  let slug = slugify(base);
  if (!exists(slug)) return slug;

  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${slug}-${i}`;
    if (!exists(candidate)) return candidate;
  }

  return `${slug}-${Date.now()}`;
}

export async function uniqueSlugAsync(
  base: string,
  exists: (slug: string) => Promise<boolean>,
): Promise<string> {
  let slug = slugify(base);
  if (!(await exists(slug))) return slug;

  for (let i = 2; i < 1000; i += 1) {
    const candidate = `${slug}-${i}`;
    if (!(await exists(candidate))) return candidate;
  }

  return `${slug}-${Date.now()}`;
}
