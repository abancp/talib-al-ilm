export function slugify(text: string): string {
  const base = text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return base || 'entry';
}

export function slugWithSuffix(text: string): string {
  return `${slugify(text)}-${Math.random().toString(36).slice(2, 6)}`;
}
