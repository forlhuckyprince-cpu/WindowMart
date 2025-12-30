
'use client';

import { useState, useRef, useEffect } from 'react';
import Map, { Marker, Popup, MapRef, MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Shop, ShopWithPrice } from '@/lib/types';
import { Button } from '../ui/button';
import Link from 'next/link';
import { useLocation } from '@/hooks/use-location';
import { toast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, Store, MapPin, List } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from '../ui/sheet';
import { ShopListItem } from '../shared/shop-list-item';
import { AnimatePresence, motion } from 'framer-motion';

type AllShopsMapProps = {
  apiKey: string;
  shops: ShopWithPrice[];
};

// Haversine formula to calculate distance
const getDistance = (lat1: number, lon1: number, lat2: number, lon2: number) => {
  if (lat1 == null || lon1 == null || lat2 == null || lon2 == null) {
    return Infinity;
  }
  const R = 6371; // Radius of the Earth in km
  const dLat = (lat2 - lat1) * (Math.PI / 180);
  const dLon = (lon2 - lon1) * (Math.PI / 180);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * (Math.PI / 180)) *
      Math.cos(lat2 * (Math.PI / 180)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c; // Distance in km
};

export function AllShopsMap({ apiKey, shops }: AllShopsMapProps) {
  const [popupInfo, setPopupInfo] = useState<ShopWithPrice | null>(null);
  const mapRef = useRef<MapRef>(null);
  const { location: userLocation, getLocation, loading: locationLoading } = useLocation();
  const router = useRouter();
  const [isMapLoaded, setIsMapLoaded] = useState(false);

  const handleMapClick = (e: MapLayerMouseEvent) => {
    // Clicks on the map canvas itself are not used to open popups.
    // Popups are opened by clicking the markers directly.
  };

  const handleMarkerClick = (e: any, shop: ShopWithPrice) => {
    e.originalEvent.stopPropagation();
    setPopupInfo(shop);
    mapRef.current?.easeTo({
        center: [shop.longitude!, shop.latitude!],
        zoom: 14,
        duration: 500,
    });
  };
  
  const handleZoomToUser = () => {
    getLocation({
      onSuccess: (position) => {
        toast({ title: 'Location Found!', description: 'Zooming to your position.' });
        if (mapRef.current) {
          mapRef.current.easeTo({
            center: [position.coords.longitude, position.coords.latitude],
            zoom: 14,
            duration: 1000,
          });
        }
      },
      onError: (error, tryAgain) => {
        toast({
          variant: 'destructive',
          title: 'Location Error',
          description: `Could not get your location: ${error.message}`,
          action: (
            <Button onClick={tryAgain} disabled={locationLoading}>
                {locationLoading ? <Loader2 className="animate-spin" /> : null}
                Try Again
            </Button>
          ),
          duration: 10000
        });
      },
    });
  };

  // Initial zoom and live tracking
  useEffect(() => {
    if (isMapLoaded) {
      // Zoom to user on initial load
      handleZoomToUser();
    }
  // This effect should only run once when the map is loaded.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMapLoaded]);

  const initialViewState = {
      longitude: -0.186964,
      latitude: 5.603717,
      zoom: 6,
  };
  
  const distance = popupInfo && userLocation ? getDistance(
    userLocation.coords.latitude,
    userLocation.coords.longitude,
    popupInfo.latitude!,
    popupInfo.longitude!
  ) : null;

  const shopsWithLocation = shops.filter(s => s.latitude && s.longitude);

  return (
    <div className="h-screen w-full relative">
      <Map
        ref={mapRef}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets-v2/style.json?key=${apiKey}`}
        onClick={handleMapClick}
        onLoad={() => setIsMapLoaded(true)}
      >
        {shopsWithLocation
          .map(shop => (
            <Marker
              key={shop.id}
              longitude={shop.longitude!}
              latitude={shop.latitude!}
              onClick={(e) => handleMarkerClick(e, shop)}
              anchor="bottom"
            >
              <Store className="h-8 w-8 text-primary drop-shadow-lg" style={{transform: `scale(${popupInfo?.id === shop.id ? 1.25 : 1})`}} />
            </Marker>
          ))
        }

        {userLocation && (
            <Marker 
                longitude={userLocation.coords.longitude} 
                latitude={userLocation.coords.latitude}
                anchor="center"
            >
                 <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-md animate-pulse-sm" />
            </Marker>
        )}

        <AnimatePresence>
        {popupInfo && (
          <Popup
            longitude={popupInfo.longitude!}
            latitude={popupInfo.latitude!}
            anchor="bottom"
            onClose={() => setPopupInfo(null)}
            closeOnClick={false}
            offset={40}
            className="shadow-lg !rounded-2xl"
          >
             <motion.div initial={{opacity: 0, y: 10}} animate={{opacity: 1, y: 0}} exit={{opacity: 0, y: 10}}>
                <div className="p-1">
                <h3 className="font-bold text-base">{popupInfo.shop_name}</h3>
                <p className="text-sm text-muted-foreground">{popupInfo.category}</p>
                {distance !== null && (
                    <p className="text-xs text-muted-foreground mt-1 flex items-center">
                        <MapPin className="h-3 w-3 mr-1" />
                        {distance.toFixed(1)} km away
                    </p>
                )}
                <Button asChild size="sm" className="mt-2 w-full">
                    <Link href={`/shop/${popupInfo.id}`}>View Shop</Link>
                </Button>
                </div>
            </motion.div>
          </Popup>
        )}
        </AnimatePresence>
      </Map>

        <div className="absolute top-4 right-4 z-10 flex flex-col gap-2">
            <Button onClick={handleZoomToUser} disabled={locationLoading} variant="secondary" size="icon" className="rounded-full shadow-lg">
            {locationLoading && !userLocation ? (
                <Loader2 className="h-5 w-5 animate-spin" />
            ) : (
                <LocateFixed className="h-5 w-5" />
            )}
            <span className="sr-only">Zoom to my location</span>
            </Button>

            <Sheet>
                <SheetTrigger asChild>
                    <Button variant="secondary" size="icon" className="rounded-full shadow-lg">
                        <List className="h-5 w-5" />
                        <span className="sr-only">View list of shops</span>
                    </Button>
                </SheetTrigger>
                <SheetContent side="bottom" className="rounded-t-2xl max-h-[80vh]">
                    <SheetHeader>
                        <SheetTitle>Nearby Shops</SheetTitle>
                    </SheetHeader>
                    <div className="py-4 space-y-3 overflow-y-auto">
                        {shopsWithLocation.map(shop => (
                            <ShopListItem key={shop.id} shop={shop} user={null} />
                        ))}
                    </div>
                </SheetContent>
            </Sheet>
        </div>
    </div>
  );
}
