
'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { SplashScreen } from '@/components/shared/splash-screen';

export default function Home() {
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const checkUser = async () => {
      const supabase = createClient();
      const {
        data: { session },
      } = await supabase.auth.getSession();

      // Wait for splash screen animation
      setTimeout(() => {
        if (session) {
          router.replace('/dashboard');
        } else {
          router.replace('/login');
        }
      }, 2500); // Corresponds to splash screen animation duration
    };

    checkUser();
  }, [router]);

  return <SplashScreen />;
}
