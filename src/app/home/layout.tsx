
import { createClient } from '@/lib/supabase/server';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { LogOut, User as UserIcon, Building, LogIn, LayoutDashboard } from 'lucide-react';
import { logout } from '@/lib/actions/auth';
import Link from 'next/link';
import { Suspense } from 'react';
import { ToastManager } from '@/components/shared/toast-manager';
import { Profile } from '@/lib/types';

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
    .select('role')
    .eq('id', user.id)
    .single() as { data: Pick<Profile, 'role'> | null };
    
  const isBusinessOwner = profile?.role === 'retailer' || profile?.role === 'wholesaler';

  const getInitials = (email: string) => {
    return email?.charAt(0).toUpperCase() || '?';
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" className="relative h-10 w-10 rounded-full">
          <Avatar className="h-10 w-10 border-2 border-primary">
            <AvatarImage src={user?.user_metadata.avatar_url} alt="User avatar" />
            <AvatarFallback className="bg-primary text-primary-foreground">
              {user?.email ? getInitials(user.email) : <UserIcon/>}
            </AvatarFallback>
          </Avatar>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent className="w-56" align="end" forceMount>
        <DropdownMenuLabel className="font-normal">
          <div className="flex flex-col space-y-1">
            <p className="text-sm font-medium leading-none">My Account</p>
            <p className="text-xs leading-none text-muted-foreground truncate">
              {user?.email}
            </p>
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link href="/home">
              <LayoutDashboard className="mr-2 h-4 w-4" />
              <span>Home</span>
          </Link>
        </DropdownMenuItem>
        {isBusinessOwner && (
          <>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
                <Link href="/home/my-shop">
                    <Building className="mr-2 h-4 w-4" />
                    <span>My Shop</span>
                </Link>
            </DropdownMenuItem>
          </>
        )}
        <DropdownMenuSeparator />
        <form action={logout}>
          <DropdownMenuItem asChild>
             <button type="submit" className="w-full">
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default function HomeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen w-full flex-col">
      <header className="sticky top-0 flex h-16 items-center gap-4 border-b bg-background/80 backdrop-blur-sm px-4 md:px-6 z-50">
        <Link href="/home" className="flex items-center gap-2">
            <h1 className="text-xl md:text-2xl font-headline font-bold text-foreground">
                <span className="w-fancy-letter">W</span>indo<span className="m-fancy-letter">M</span>art
            </h1>
        </Link>
        <div className="ml-auto">
          <Suspense fallback={<Button variant="ghost" size="icon" className="h-10 w-10 rounded-full" disabled/>}>
            <AuthButton />
          </Suspense>
        </div>
      </header>
      <main className="flex flex-1 flex-col gap-4 md:gap-8">
        <Suspense fallback={null}>
            <ToastManager />
        </Suspense>
        {children}
      </main>
    </div>
  );
}
