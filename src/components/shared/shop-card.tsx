
'use client';

import Image from 'next/image';
import { MapPin, ShoppingBag, CheckCircle, XCircle } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { ShopWithPrice } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';

type ShopCardProps = {
  shop: ShopWithPrice;
  user: User | null;
};

const priceLevelStyles = {
  'Cheaper': 'border-green-500/50 bg-green-50 text-green-700',
  'Average': 'border-gray-500/30 bg-gray-50 text-gray-600',
  'Expensive': 'border-red-500/50 bg-red-50 text-red-700',
}

export function ShopCard({ shop, user }: ShopCardProps) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/shop/${shop.id}`);
  };
  
  return (
     <div
      className="bg-card rounded-2xl shadow-sm border border-border/50 hover:border-primary/50 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 active:scale-[0.98] active:shadow-sm cursor-pointer flex flex-col"
      onClick={handleClick}
    >
      <div className="relative h-24 w-full">
          {shop.image_url ? (
            <Image
              src={shop.image_url}
              alt={shop.shop_name}
              fill
              className="object-cover rounded-t-2xl"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-muted rounded-t-2xl text-muted-foreground">
              <ShoppingBag className="h-8 w-8" />
            </div>
          )}
        </div>

        <div className="flex-1 p-3 flex flex-col justify-between">
          <div>
            <h3 className="font-bold truncate leading-tight">{shop.shop_name}</h3>
            <p className="text-xs text-muted-foreground flex items-center mt-0.5">
              <MapPin className="h-3 w-3 mr-1 flex-shrink-0" />
              {isFinite(shop.distance) ? `${shop.distance.toFixed(1)} km` : '...'}
            </p>
          </div>
        
          <div className="flex flex-col items-start gap-1 mt-2">
            {shop.average_price > 0 && shop.price_level && (
              <Badge variant="outline" className={cn('text-xs font-semibold', priceLevelStyles[shop.price_level])}>
                {shop.price_level}
              </Badge>
            )}
            
            {shop.category && <Badge variant="secondary" className="text-xs">{shop.category}</Badge>}
          </div>
        </div>
    </div>
  );
}
