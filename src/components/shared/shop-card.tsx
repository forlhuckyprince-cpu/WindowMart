
'use client';

import Image from 'next/image';
import { MapPin, ShoppingBag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ShopWithPrice } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';

type ShopCardProps = {
  shop: ShopWithPrice;
  user: User | null;
  index: number;
};

const priceLevelStyles = {
  'Cheaper': 'border-secondary/30 bg-secondary/10 text-green-700',
  'Average': 'border-gray-500/20 bg-gray-500/10 text-gray-700',
  'Expensive': 'border-destructive/30 bg-destructive/10 text-red-700',
}

export function ShopCard({ shop, user, index }: ShopCardProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/shop/${shop.id}`);
  };
  
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.05 }}
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.98 }}
      className="bg-card rounded-2xl shadow-md border border-border/20 overflow-hidden cursor-pointer flex flex-col"
      onClick={handleClick}
    >
      <div className="relative h-32 w-full">
          {shop.image_url ? (
            <Image
              src={shop.image_url}
              alt={shop.shop_name}
              fill
              className="object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-muted/30 text-muted-foreground">
              <ShoppingBag className="h-10 w-10" />
            </div>
          )}
           <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/50 to-transparent" />
        </div>

        <div className="flex-1 p-4 flex flex-col justify-between">
          <div>
            <h3 className="font-bold text-lg truncate leading-tight">{shop.shop_name}</h3>
            {shop.category && <p className="text-sm text-muted-foreground">{shop.category}</p>}
          </div>
        
          <div className="flex flex-wrap items-center gap-2 mt-3">
             {isFinite(shop.distance) && (
                <Badge variant="outline" className="text-xs font-medium border-border/50">
                    <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
                    {shop.distance.toFixed(1)} km
                </Badge>
             )}
            {shop.average_price > 0 && shop.price_level && (
              <Badge variant="outline" className={cn('text-xs font-semibold', priceLevelStyles[shop.price_level])}>
                {shop.price_level}
              </Badge>
            )}
          </div>
        </div>
    </motion.div>
  );
}
