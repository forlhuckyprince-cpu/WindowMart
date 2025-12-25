'use client';

import { BottomNavBar } from '@/components/home/bottom-nav-bar';
import { ToastManager } from '@/components/shared/toast-manager';
import { Suspense } from 'react';

export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex flex-col min-h-screen premium-background">
      <main className="flex-1 pb-20">
        <Suspense fallback={null}>
          <ToastManager />
        </Suspense>
        {children}
      </main>
      <BottomNavBar />
    </div>
  );
}
