
'use client';

import { useState, useRef, useEffect } from 'react';
import Map, { Marker, Popup, MapRef, MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Shop } from '@/lib/types';
import { Button } from '../ui/button';
import Link from 'next/link';
import { useLocation } from '@/hooks/use-location';
import { toast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, MapPin } from 'lucide-react';
import { useRouter } from 'next/navigation';

type AllShopsMapProps = {
  apiKey: string;
  shops: Shop[];
};

export function AllShopsMap({ apiKey, shops }: AllShopsMapProps) {
  const [popupInfo, setPopupInfo] = useState<Shop | null>(null);
  const mapRef = useRef<MapRef>(null);
  const { location: userLocation, getLocation, loading: locationLoading } = useLocation();
  const router = useRouter();

  useEffect(() => {
    // Automatically get location when map loads.
    getLocation({
        onError: (error, tryAgain) => {
            // Only show toast if permission wasn't denied, as that's a user choice.
            if (error.code !== error.PERMISSION_DENIED) {
                 toast({
                    variant: 'destructive',
                    title: 'Location Error',
                    description: 'Could not get your location.',
                    action: (
                        <Button onClick={tryAgain} disabled={locationLoading}>
                            {locationLoading ? <Loader2 className="animate-spin" /> : null}
                            Try Again
                        </Button>
                    ),
                    duration: 10000 // Give user time to click
                });
            }
        }
    });
  }, [getLocation, locationLoading]); // Add locationLoading to re-render toast with loader

  const handleMapClick = (e: MapLayerMouseEvent) => {
    // Clicks on the map canvas itself are not used to open popups.
    // Popups are opened by clicking the markers directly.
  };

  const handleMarkerClick = (e: any, shop: Shop) => {
    e.originalEvent.stopPropagation();
    setPopupInfo(shop);
  };
  
  const handleZoomToUser = () => {
    getLocation({
      onSuccess: (position) => {
        toast({ title: 'Location Found!', description: 'Zooming to your position.' });
        mapRef.current?.easeTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 14,
          duration: 1000,
        });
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

  const initialViewState = {
      longitude: -0.186964,
      latitude: 5.603717,
      zoom: 6,
  };

  return (
    <div className="h-screen w-full relative">
      <Map
        ref={mapRef}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets-v2/style.json?key=${apiKey}`}
        onClick={handleMapClick}
      >
        {shops
          .filter(shop => shop.latitude && shop.longitude)
          .map(shop => (
            <Marker
              key={shop.id}
              longitude={shop.longitude!}
              latitude={shop.latitude!}
              onClick={(e) => handleMarkerClick(e, shop)}
            >
              <MapPin className="h-8 w-8 text-primary fill-primary/20 cursor-pointer" />
            </Marker>
          ))
        }

        {userLocation && (
            <Marker 
                longitude={userLocation.coords.longitude} 
                latitude={userLocation.coords.latitude}
            >
                 <div className="h-4 w-4 rounded-full bg-blue-500 ring-4 ring-blue-500/30" />
            </Marker>
        )}

        {popupInfo && (
          <Popup
            longitude={popupInfo.longitude!}
            latitude={popupInfo.latitude!}
            anchor="bottom"
            onClose={() => setPopupInfo(null)}
            closeOnClick={false}
            offset={25}
            className="shadow-lg"
          >
            <div className="p-1">
              <h3 className="font-bold text-base">{popupInfo.shop_name}</h3>
              <p className="text-sm text-muted-foreground">{popupInfo.category}</p>
              <Button asChild size="sm" className="mt-2 w-full">
                <Link href={`/shop/${popupInfo.id}`}>View Shop</Link>
              </Button>
            </div>
          </Popup>
        )}
      </Map>
      <div className="absolute top-4 right-4 z-10">
        <Button onClick={handleZoomToUser} disabled={locationLoading} variant="secondary" size="icon" className="rounded-full shadow-lg">
          {locationLoading && !userLocation ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <LocateFixed className="h-5 w-5" />
          )}
          <span className="sr-only">Zoom to my location</span>
        </Button>
      </div>
    </div>
  );
}
