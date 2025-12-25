
import { Suspense } from 'react';
import { ConsumerDashboard } from '@/components/home/consumer-dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { createClient } from '@/lib/supabase/server';
import { LandingPage } from '@/components/shared/landing-page';

function DashboardSkeleton() {
  return (
    <div className="space-y-4 p-4 md:p-8">
      <Skeleton className="h-10 w-1/4" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

export default async function HomePage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    // This case should not be hit if middleware is configured correctly,
    // but as a fallback, show the landing page.
    return <LandingPage />;
  }

  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ConsumerDashboard />
    </Suspense>
  );
}
