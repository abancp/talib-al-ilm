export const interaction =
  'inline-flex items-center justify-center gap-2 rounded-full font-medium transition-[background-color,border-color,color] duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold disabled:pointer-events-none disabled:opacity-60';

export const primaryButton = `${interaction} bg-green px-4 py-2 text-sm text-surface hover:bg-green/90`;

export const secondaryButton = `${interaction} border border-line bg-surface px-4 py-2 text-sm text-ink hover:border-gold/60`;

export const iconButton = `${interaction} h-9 w-9 border border-line bg-surface text-ink hover:border-gold/60 hover:text-gold`;

export const quietLink =
  'rounded-full px-3 py-1.5 text-sm text-ink-muted transition-colors hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold';

export const cardSurface =
  'rounded-[var(--radius)] border border-line bg-surface shadow-[0_12px_36px_rgba(27,42,34,0.06)]';

export const cardGlow =
  'bg-[radial-gradient(circle_at_top,rgba(176,141,60,0.12),transparent_58%)]';
