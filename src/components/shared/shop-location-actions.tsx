
'use client';

import { useLocation } from '@/hooks/use-location';
import { Shop } from '@/lib/types';
import { Loader2, Navigation } from 'lucide-react';
import Link from 'next/link';
import { Button } from '../ui/button';
import { useToast } from '@/hooks/use-toast';

type ShopLocationActionsProps = {
  shop: Shop;
};

export function ShopLocationActions({ shop }: ShopLocationActionsProps) {
  const { getLocation, loading } = useLocation();
  const { toast } = useToast();

  const handleGetDirections = () => {
    getLocation({
      onSuccess: (position) => {
        const userLat = position.coords.latitude;
        const userLng = position.coords.longitude;
        const shopLat = shop.latitude;
        const shopLng = shop.longitude;
        const url = `https://www.google.com/maps/dir/?api=1&origin=${userLat},${userLng}&destination=${shopLat},${shopLng}`;
        window.open(url, '_blank');
      },
      onError: (error, tryAgain) => {
        toast({
            variant: 'destructive',
            title: 'Location Error',
            description: `Could not get your location: ${error.message}`,
            action: <Button onClick={tryAgain}>Try Again</Button>
        });
        // As a fallback, open maps with only the destination
        const url = `https://www.google.com/maps/dir/?api=1&destination=${shop.latitude},${shop.longitude}`;
        window.open(url, '_blank');
      },
    });
  };

  return (
    <div className="flex gap-2 mt-2">
      <Button asChild size="sm" disabled={!shop.latitude}>
        <Link href={`/map/${shop.id}`}>View on Map</Link>
      </Button>
      <Button
        onClick={handleGetDirections}
        variant="secondary"
        size="sm"
        disabled={!shop.latitude || loading}
      >
        {loading ? (
          <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        ) : (
          <Navigation className="mr-2 h-4 w-4" />
        )}
        Get Directions
      </Button>
    </div>
  );
}
