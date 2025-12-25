'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Map, Search, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

const navItems = [
  { href: '/home', icon: Home, label: 'Discover' },
  { href: '/home/shops-map', icon: Map, label: 'Map' },
  { href: '/home/favorites', icon: Search, label: 'Favorites' },
  { href: '/home/my-profile', icon: UserIcon, label: 'Profile' },
];

export function BottomNavBar() {
  const pathname = usePathname();

  return (
    <nav className="fixed bottom-0 left-0 right-0 h-20 bg-card border-t z-50 shadow-[0_-4px_16px_rgba(0,0,0,0.05)]">
      <div className="flex justify-around items-center h-full max-w-lg mx-auto">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'flex flex-col items-center justify-center text-muted-foreground w-full h-full transition-colors',
                isActive ? 'text-primary' : 'hover:text-primary/80'
              )}
            >
              <item.icon className={cn('h-6 w-6 mb-1', isActive && 'fill-primary/10 stroke-[2.5px]')} />
              <span className="text-xs font-medium">{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
