'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SplashScreen } from '@/components/shared/splash-screen';

export default function Home() {
  const router = useRouter();

  useEffect(() => {
    // This timeout is to ensure the splash screen is visible for its animation,
    // then redirects every user to the public home page.
    setTimeout(() => {
      router.replace('/home');
    }, 2500); // Corresponds to splash screen animation duration
  }, [router]);

  return <SplashScreen />;
}
