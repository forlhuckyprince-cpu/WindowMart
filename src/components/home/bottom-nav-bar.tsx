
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
    <div className="fixed bottom-4 left-4 right-4 z-50 h-16">
      <nav className="relative flex justify-around items-center h-full bg-card/80 backdrop-blur-xl border border-border/20 rounded-2xl shadow-lg overflow-hidden">
        {navItems.map((item) => {
          const isActive = pathname === item.href;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                'relative flex flex-col items-center justify-center text-muted-foreground w-full h-full transition-colors z-10',
                isActive ? 'text-primary' : 'hover:text-primary/80'
              )}
            >
              <item.icon className={cn('h-6 w-6 mb-0.5 transition-transform', isActive ? 'scale-110 stroke-[2.5px]' : '')} />
              <span className={cn('text-xs font-medium transition-opacity', isActive ? 'opacity-100' : 'opacity-0 h-0')}>{item.label}</span>
              {isActive && (
                 <motion.div
                    layoutId="active-nav-indicator"
                    className="absolute inset-0 bg-primary/10 z-0"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                />
              )}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
