
'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { SplashScreen } from '@/components/shared/splash-screen';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    const checkUserAndRedirect = async () => {
      const supabase = createClient();
      const { data: { session } } = await supabase.auth.getSession();

      // The middleware now handles the primary redirection logic.
      // This timeout is just to ensure the splash screen is visible for its animation.
      const redirectPath = session ? '/dashboard' : '/login';

      setTimeout(() => {
        router.replace(redirectPath);
      }, 2500); // Corresponds to splash screen animation duration
    };

    checkUserAndRedirect();
  }, [router]);

  return <SplashScreen />;
}
