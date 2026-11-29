import { Link } from '@/lib/i18n/routing';
import { ProgressRing } from '@/components/ProgressRing';
import { ArrowIcon } from '@/components/Icons';
import { cardSurface, secondaryButton } from '@/lib/ui';

interface WeeklyGoalCardProps {
  current: number;
  target: number | null;
  type: string | null;
  pct: number;
}

export function WeeklyGoalCard({ current, target, type, pct }: WeeklyGoalCardProps) {
  return (
    <div className={`${cardSurface} flex flex-wrap items-center gap-3 p-3 sm:p-4`}>
      <ProgressRing value={pct} label="Weekly goal progress" size={56} />
      <div className="min-w-0 flex-1 space-y-0.5">
        <p className="meta-label text-gold">Weekly limit</p>
        <p className="text-sm text-ink">
          {target && type ? `${current} of ${target} ${type}` : 'No weekly target set'}
        </p>
      </div>
      <Link href="/me/settings" className={`${secondaryButton} px-3 py-1.5 text-xs`}>
        Edit target
        <ArrowIcon className="h-3.5 w-3.5" />
      </Link>
    </div>
  );
}
