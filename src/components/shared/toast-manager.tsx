
'use client';

import { useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { useToast } from '@/hooks/use-toast';
import { CheckCircle } from 'lucide-react';

export function ToastManager() {
  const searchParams = useSearchParams();
  const { toast } = useToast();

  useEffect(() => {
    const loginSuccess = searchParams.get('login_success');
    if (loginSuccess) {
      toast({
        title: (
          <div className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-green-500" />
            <span className="font-semibold">Login Successful!</span>
          </div>
        ),
        description: "Welcome back! You're now signed in.",
      });
      
      // Clean up URL without reloading the page
      const newUrl = window.location.pathname;
      window.history.replaceState({ ...window.history.state, as: newUrl, url: newUrl }, '', newUrl);
    }
  }, [searchParams, toast]);

  return null;
}
