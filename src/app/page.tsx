'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SplashScreen } from '@/components/shared/splash-screen';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // The middleware now handles the primary redirection logic.
    // This timeout is just to ensure the splash screen is visible for its animation.
    setTimeout(() => {
      router.replace('/home');
    }, 2500); // Corresponds to splash screen animation duration
  }, [router]);

  return <SplashScreen />;
}
