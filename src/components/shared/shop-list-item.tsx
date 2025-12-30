
'use client';

import Image from 'next/image';
import { MapPin, Send, ShoppingBag } from 'lucide-react';
import type { ShopWithPrice, Product } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { cn } from '@/lib/utils';
import { useRouter } from 'next/navigation';
import { Button } from '../ui/button';

type ShopListItemProps = {
  shop: ShopWithPrice & { products: Product[] };
  user: User | null;
};

export function ShopListItem({ shop, user }: ShopListItemProps) {
  const router = useRouter();

  const handleCardClick = () => {
    router.push(`/shop/${shop.id}`);
  };
  
  const handleDirectionsClick = (e: React.MouseEvent) => {
    e.stopPropagation(); // Prevent card click event
    const url = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;
    window.open(url, '_blank');
  }

  const categoryColor = shop.category === 'Groceries' ? 'bg-green-50' 
    : shop.category === 'Electronics' ? 'bg-blue-50'
    : shop.category === 'Apparel' ? 'bg-rose-50'
    : shop.category === 'Books' ? 'bg-orange-50'
    : 'bg-slate-50';

  return (
    <div
      className={cn("rounded-2xl shadow-lg border border-border/10 p-3 flex items-center gap-4 transition-transform duration-200 active:scale-[0.98] cursor-pointer", categoryColor)}
      onClick={handleCardClick}
    >
      <div className="relative h-20 w-20 flex-shrink-0">
        {shop.image_url ? (
          <Image
            src={shop.image_url}
            alt={shop.shop_name}
            fill
            className="object-cover rounded-xl bg-muted"
          />
        ) : (
          <div className="h-full w-full flex items-center justify-center bg-accent rounded-xl text-primary">
            <ShoppingBag className="h-8 w-8" />
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <h3 className="font-bold truncate text-base">{shop.shop_name}</h3>
        <p className="text-sm text-secondary font-medium">{shop.category}</p>
        <div className="text-xs text-muted-foreground mt-1 flex items-center gap-2">
            {isFinite(shop.distance) && (
              <div className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-accent-teal" />
                <span>{shop.distance.toFixed(1)} km</span>
              </div>
            )}
            <span className="text-muted-foreground/50">•</span>
            <span>{shop.products.length} products</span>
        </div>
      </div>

      <Button 
        variant="ghost" 
        size="icon" 
        className="h-11 w-11 rounded-full bg-secondary/10 text-secondary hover:bg-secondary/20 flex-shrink-0"
        onClick={handleDirectionsClick}
        aria-label="Get directions"
      >
        <Send className="h-5 w-5" />
      </Button>
    </div>
  );
}
