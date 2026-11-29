import { CourseGridSkeleton } from '@/components/Skeleton';

export default function BooksLoading() {
  return <CourseGridSkeleton count={6} withFilters />;
}
