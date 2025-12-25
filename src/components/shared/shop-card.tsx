
'use client';

import Image from 'next/image';
import Link from 'next/link';
import { MapPin, ShoppingBag, CheckCircle, XCircle } from 'lucide-react';
import {
  Card
} from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import type { ShopWithPrice } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { useState } from 'react';

type ShopCardProps = {
  shop: ShopWithPrice;
  user: User | null;
};

const priceLevelStyles = {
  'Cheaper': 'text-green-600',
  'Average': 'text-gray-500',
  'Expensive': 'text-red-500',
}

export function ShopCard({ shop, user }: ShopCardProps) {
  const router = useRouter();
  const [isPressed, setIsPressed] = useState(false);
  let pressTimeout: NodeJS.Timeout;

  const handlePointerDown = () => {
    pressTimeout = setTimeout(() => {
        setIsPressed(true);
        // Can trigger haptic feedback here if desired
        // window.navigator.vibrate?.(50);
        // Here you would open the map preview modal. For now, we'll just log it.
        console.log('Long press detected for shop:', shop.id);
        // Prevent click from firing after long press
        router.push(`/map/${shop.id}`);
    }, 500); // 500ms for a long press
  };

  const handlePointerUp = () => {
    clearTimeout(pressTimeout);
    if (!isPressed) {
      if (user && user.id === shop.owner_id) {
          router.push('/home/my-shop');
      } else {
          router.push(`/shop/${shop.id}`);
      }
    }
    setIsPressed(false);
  };
  
  return (
     <div
      className={cn(
        "bg-white rounded-2xl shadow-sm border border-transparent hover:shadow-lg transition-all duration-300 active:scale-[0.98] active:shadow-md",
        isPressed ? 'scale-[0.98] shadow-md' : ''
      )}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp} // Cancel if pointer leaves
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
          {shop.category && <p className="text-sm text-muted-foreground truncate">{shop.category}</p>}
        </div>

        <div className="flex flex-col items-end space-y-1 text-right">
          {shop.average_price > 0 && shop.price_level && (
            <Badge variant="outline" className={cn('font-semibold border-2', priceLevelStyles[shop.price_level])}>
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
