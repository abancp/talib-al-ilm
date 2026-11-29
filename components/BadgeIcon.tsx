import {
  BookIcon,
  ClockIcon,
  FlameIcon,
  NoteIcon,
  SparkIcon,
  TrophyIcon,
  UserIcon,
} from '@/components/Icons';
import type { BadgeCategory } from '@/lib/badges';

interface BadgeIconProps {
  category: BadgeCategory;
  className?: string;
}

export function BadgeIcon({ category, className = 'h-5 w-5' }: BadgeIconProps) {
  switch (category) {
    case 'lesson':
      return <BookIcon className={className} />;
    case 'note':
      return <NoteIcon className={className} />;
    case 'streak':
      return <FlameIcon className={className} />;
    case 'time':
      return <ClockIcon className={className} />;
    case 'course':
      return <TrophyIcon className={className} />;
    case 'track':
      return <SparkIcon className={className} />;
    case 'return':
      return <UserIcon className={className} />;
  }
}
