
import { createClient } from '@/lib/supabase/server';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, Building, LogIn, LayoutDashboard, User as UserIcon, Heart } from 'lucide-react';
import { logout } from '@/lib/actions/auth';
import Link from 'next/link';
import { Suspense } from 'react';
import { ToastManager } from '@/components/shared/toast-manager';
import { Profile } from '@/lib/types';
import { UserAvatar } from '@/components/shared/user-avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { AppShell } from '@/components/home/app-shell';

async function AuthButton() {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    return (
        <Button asChild>
            <Link href="/login">
                <LogIn className="mr-2 h-4 w-4"/>
                Log In / Sign Up
            </Link>
        </Button>
    )
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single();
    
  return (
    <Link href="/home/my-profile">
      <UserAvatar user={user} profile={profile} className="h-10 w-10 border-2 border-primary" />
    </Link>
  );
}

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <AppShell>
        {children}
    </AppShell>
  );
}
