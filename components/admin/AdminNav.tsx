import { Link } from '@/lib/i18n/routing';

type AdminSection =
  | 'courses'
  | 'tracks'
  | 'subjects'
  | 'scholars'
  | 'books'
  | 'tags'
  | 'reviews'
  | 'roles';

const links: Array<{ href: string; label: string; section: AdminSection }> = [
  { href: '/admin', label: 'Courses', section: 'courses' },
  { href: '/admin/tracks', label: 'Tracks', section: 'tracks' },
  { href: '/admin/subjects', label: 'Subjects', section: 'subjects' },
  { href: '/admin/scholars', label: 'Scholars', section: 'scholars' },
  { href: '/admin/books', label: 'Books', section: 'books' },
  { href: '/admin/tags', label: 'Tags', section: 'tags' },
  { href: '/admin/reviews', label: 'Reviews', section: 'reviews' },
  { href: '/admin/roles', label: 'Roles', section: 'roles' },
];

export function AdminNav({ active }: { active?: AdminSection }) {
  return (
    <nav
      aria-label="Admin sections"
      className="flex gap-2 overflow-x-auto border-b border-line pb-3 sm:flex-wrap sm:overflow-visible sm:pb-4"
    >
      {links.map((link) => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={active === link.section ? 'page' : undefined}
          className={`shrink-0 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gold ${
            active === link.section
              ? 'bg-green text-surface'
              : 'border border-line bg-surface text-ink-muted hover:border-gold hover:text-ink'
          }`}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  );
}
