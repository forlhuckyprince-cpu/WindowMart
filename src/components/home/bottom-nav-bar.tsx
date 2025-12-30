
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Map, Heart, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion } from 'framer-motion';

const navItems = [
  { href: '/home', icon: Home, label: 'Discover' },
  { href: '/home/shops-map', icon: Map, label: 'Map' },
  { href: '/home/favorites', icon: Heart, label: 'Favorites' },
  { href: '/home/my-profile', icon: UserIcon, label: 'Profile' },
];

export function BottomNavBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[calc(100%-2rem)] max-w-sm z-50">
      <nav className="relative flex justify-around items-center h-16 bg-card/70 backdrop-blur-lg border border-border/20 rounded-2xl shadow-lg">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center text-muted-foreground w-full h-full transition-colors z-10',
                isActive ? 'text-primary font-bold' : 'hover:text-primary/80'
              )}
            >
              <item.icon className={cn('h-6 w-6 mb-1', isActive ? 'stroke-[2.5px]' : '')} />
              <span className="text-xs">{item.label}</span>
              {isActive && (
                 <motion.div
                    layoutId="active-nav-indicator"
                    className="absolute inset-0 bg-primary/10 rounded-xl z-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.3 }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
