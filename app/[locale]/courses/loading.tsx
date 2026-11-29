import { CourseGridSkeleton } from '@/components/Skeleton';

export default function CoursesLoading() {
  return <CourseGridSkeleton count={6} withFilters />;
}
