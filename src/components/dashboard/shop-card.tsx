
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
import { PlaceHolderImages } from '@/lib/placeholder-images';

type ShopCardProps = {
  shop: Shop & { distance: number };
  userLocation: { latitude: number | null; longitude: number | null };
};

export function ShopCard({ shop, userLocation }: ShopCardProps) {
  const image = PlaceHolderImages[Math.floor(Math.random() * PlaceHolderImages.length)];
  const canShowDistance = userLocation.latitude && userLocation.longitude && isFinite(shop.distance);

  return (
    <Card className="overflow-hidden flex flex-col h-full shadow-md hover:shadow-xl transition-shadow duration-300">
      <CardHeader className="p-0">
        <div className="relative h-48 w-full">
          <Image
            src={image.imageUrl}
            alt={shop.shop_name}
            fill
            className="object-cover"
            data-ai-hint="storefront commercial"
          />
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
        {canShowDistance && (
          <p className="text-sm font-medium text-primary">
            {shop.distance.toFixed(1)} km away
          </p>
        )}
        </div>
        <div className="flex gap-2">
          <Button asChild variant="outline" size="sm">
            <Link href={`/shop/${shop.id}`}>
              <ShoppingBag className="mr-2 h-4 w-4" /> Shop
            </Link>
          </Button>
          <Button asChild size="sm" disabled={!shop.latitude || !shop.longitude}>
            <Link href={`/map/${shop.id}`}>
              <Map className="mr-2 h-4 w-4" /> Map
            </Link>
          </Button>
        </div>
      </CardFooter>
    </Card>
  );
}
