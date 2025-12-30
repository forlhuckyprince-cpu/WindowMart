
'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Map, Heart, User as UserIcon } from 'lucide-react';
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';

const navItems = [
  { href: '/home', icon: Home, label: 'Discover' },
  { href: '/home/shops-map', icon: Map, label: 'Map' },
  { href: '/home/favorites', icon: Heart, label: 'Favorites' },
  { href: '/home/my-profile', icon: UserIcon, label: 'Profile' },
];

export function BottomNavBar() {
  const pathname = usePathname();

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 h-20 px-2 pb-2 pointer-events-none">
      <nav className="relative flex justify-around items-center h-full bg-background/80 backdrop-blur-xl border border-border/30 rounded-2xl shadow-2xl shadow-black/10 overflow-hidden pointer-events-auto">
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
              <item.icon className={cn('h-6 w-6 mb-0.5 transition-all', isActive ? 'scale-110 stroke-[2.5px]' : '')} />
              <AnimatePresence>
                {isActive && (
                  <motion.span 
                    initial={{ opacity: 0, y: -5 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -5 }}
                    transition={{ duration: 0.2 }}
                    className="text-xs font-bold"
                  >
                    {item.label}
                  </motion.span>
                )}
              </AnimatePresence>
              {isActive && (
                 <motion.div
                    layoutId="active-nav-indicator"
                    className="absolute inset-0 bg-primary/10 z-0"
                    initial={false}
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
