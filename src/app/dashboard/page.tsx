
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ConsumerDashboard } from '@/components/dashboard/consumer-dashboard';
import { RetailerDashboard } from '@/components/dashboard/retailer-dashboard';
import { WholesalerDashboard } from '@/components/dashboard/wholesaler-dashboard';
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
    return redirect('/signup/complete-profile');
  }

  if (profile.role === 'retailer') {
    return redirect('/dashboard/my-shop');
  }

  if (profile.role === 'wholesaler') {
    return redirect('/dashboard/my-shop');
  }

  // Default to consumer dashboard
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <ConsumerDashboard />
    </Suspense>
  );
}
