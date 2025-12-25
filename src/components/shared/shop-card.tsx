
import Image from 'next/image';
import Link from 'next/link';
import { Map, ShoppingBag } from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import type { Shop } from '@/lib/types';
import { User } from '@supabase/supabase-js';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '../ui/tooltip';
import { FavoriteButton } from './favorite-button';

type ShopCardProps = {
  shop: Shop & { distance: number; favorites?: { user_id: string }[] };
  showDistance: boolean;
  user: User | null;
};

export function ShopCard({ shop, showDistance, user }: ShopCardProps) {
  const isLocationAvailable = shop.latitude && shop.longitude;
  const isFavorited = !!user && !!shop.favorites?.some(fav => fav.user_id === user.id);
  
  return (
    <Card className="overflow-hidden flex flex-col h-full shadow-md hover:shadow-xl transition-shadow duration-300">
      <CardHeader className="p-0 relative">
        <Link href={`/shop/${shop.id}`}>
            <div className="relative h-48 w-full bg-muted">
            {shop.image_url ? (
                <Image
                    src={shop.image_url}
                    alt={shop.shop_name}
                    fill
                    className="object-cover"
                />
            ) : (
                <div className="h-full w-full flex items-center justify-center text-muted-foreground">
                <ShoppingBag className="h-12 w-12" />
                </div>
            )}
            </div>
        </Link>
        <div className="absolute top-2 right-2">
            <FavoriteButton shopId={shop.id} isFavorited={isFavorited} user={user} />
        </div>
      </CardHeader>
      <CardContent className="p-4 flex-grow">
        <div className="flex justify-between items-start">
            <CardTitle className="text-lg font-bold mb-1">{shop.shop_name}</CardTitle>
            {shop.category && <Badge variant="secondary" className="capitalize">{shop.category}</Badge>}
        </div>
        <CardDescription className="text-sm line-clamp-2">{shop.description}</CardDescription>
      </CardContent>
      <CardFooter className="p-4 bg-muted/50 flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
        <div className="flex-grow">
        {showDistance && user && isFinite(shop.distance) && (
          <p className="text-sm font-medium text-primary">
            {shop.distance.toFixed(1)} km away
          </p>
        )}
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/shop/${shop.id}`}>
              <ShoppingBag className="mr-2 h-4 w-4" /> 
              {user ? "View Products" : "View Shop"}
            </Link>
          </Button>
            <TooltipProvider>
                <Tooltip>
                    <TooltipTrigger asChild>
                        <Button asChild size="sm" disabled={!isLocationAvailable || !user}>
                           <Link href={isLocationAvailable && user ? `/map/${shop.id}` : `/login?next=/shop/${shop.id}`}>
                            <Map className="mr-2 h-4 w-4" /> Map
                           </Link>
                        </Button>
                    </TooltipTrigger>
                    {!user && isLocationAvailable && (
                        <TooltipContent>
                            <p>Log in to view map</p>
                        </TooltipContent>
                    )}
                </Tooltip>
            </TooltipProvider>
        </div>
      </CardFooter>
    </Card>
  );
}
