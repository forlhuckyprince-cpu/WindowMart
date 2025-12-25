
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
      className="bg-card rounded-2xl shadow-sm border border-border/50 hover:border-primary/50 hover:shadow-lg hover:-translate-y-1 transition-all duration-300 active:scale-[0.98] active:shadow-md cursor-pointer"
      onClick={handleClick}
    >
      <div className="flex items-center p-4 space-x-4">
        <div className="relative h-20 w-20 flex-shrink-0">
          {shop.image_url ? (
            <Image
              src={shop.image_url}
              alt={shop.shop_name}
              fill
              className="object-cover rounded-xl"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center bg-muted rounded-xl text-muted-foreground">
              <ShoppingBag className="h-8 w-8" />
            </div>
          )}
        </div>

        <div className="flex-1 min-w-0">
          <h3 className="text-lg font-bold truncate">{shop.shop_name}</h3>
          <p className="text-sm text-muted-foreground flex items-center">
            <MapPin className="h-3.5 w-3.5 mr-1 flex-shrink-0" />
            {isFinite(shop.distance) ? `${shop.distance.toFixed(1)} km away` : 'Distance unavailable'}
          </p>
          {shop.category && <Badge variant="secondary" className="mt-1">{shop.category}</Badge>}
        </div>

        <div className="flex flex-col items-end space-y-1 text-right">
          {shop.average_price > 0 && shop.price_level && (
            <Badge variant="outline" className={cn('font-semibold', priceLevelStyles[shop.price_level])}>
              {shop.price_level}
            </Badge>
          )}
          
           {shop.is_open ? (
             <Badge variant="secondary" className="bg-green-100 text-green-800">
               <CheckCircle className="h-3 w-3 mr-1" />
               Open
             </Badge>
           ) : (
             <Badge variant="secondary" className="bg-red-100 text-red-800">
               <XCircle className="h-3 w-3 mr-1" />
               Closed
             </Badge>
           )}
        </div>
      </div>
    </div>
  );
}
