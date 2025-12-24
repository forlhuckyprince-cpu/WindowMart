
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ConsumerDashboard } from '@/components/dashboard/consumer-dashboard';
import { Skeleton } from '@/components/ui/skeleton';

function DashboardSkeleton() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-1/4" />
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
        <Skeleton className="h-40 w-full" />
      </div>
    </div>
  );
}

export default async function DashboardPage() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return redirect('/login');
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('role')
    .eq('id', user.id)
    .single();

  if (!profile || !profile.role) {
    // This can happen if the profile wasn't created on sign up,
    // or if the user signed up with an OAuth provider that doesn't trigger the profile creation.
    return redirect('/signup/complete-profile');
  }
  
  // The main dashboard for all users is the consumer-facing shop list.
  // Role-specific actions are available in the user menu.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ConsumerDashboard />
    </Suspense>
  );
}
