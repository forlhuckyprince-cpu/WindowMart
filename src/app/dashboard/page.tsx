
import { createClient } from '@/lib/supabase/server';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { ConsumerDashboard } from '@/components/dashboard/consumer-dashboard';
import { RetailerDashboard } from '@/components/dashboard/retailer-dashboard';
import { WholesalerDashboard } from '@/components/dashboard/wholesaler-dashboard';
import { Skeleton } from '@/components/ui/skeleton';
import { SplashScreen } from '@/components/shared/splash-screen';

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

export default async function DashboardPage({ searchParams }: { searchParams: { animation?: string } }) {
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

  // If there's no profile or no role, redirect to complete the profile.
  // The trigger should create the profile, but the role will be null for OAuth users.
  if (!profile || !profile.role) {
    return redirect('/signup/complete-profile');
  }

  if (searchParams.animation === 'true') {
    return <SplashScreen />;
  }
  
  const renderDashboard = () => {
    switch (profile.role) {
      case 'consumer':
        return <ConsumerDashboard />;
      case 'retailer':
        return <RetailerDashboard user={user}/>;
      case 'wholesaler':
        return <WholesalerDashboard user={user} />;
      default:
        // This case should not be reached if the profile completion flow works correctly.
        return redirect('/signup/complete-profile');
    }
  };

  return (
      <Suspense fallback={<DashboardSkeleton />}>
        {renderDashboard()}
      </Suspense>
  );
}
