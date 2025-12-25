'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useLocation } from '@/hooks/use-location';
import type { Shop } from '@/lib/types';
import { useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/maplibre';
import { Loader2, MapPin, Navigation } from 'lucide-react';
import { Button } from '../ui/button';

type MapViewProps = {
  apiKey: string;
  shop: Shop;
};

export function MapView({ apiKey, shop }: MapViewProps) {
  const { location, loading: locationLoading, getLocation } = useLocation();
  const [showPopup, setShowPopup] = useState(true);

  const shopPosition = { lat: shop.latitude!, lng: shop.longitude! };
  const userPosition =
    location?.coords.latitude && location?.coords.longitude
      ? { lat: location.coords.latitude, lng: location.coords.longitude }
      : null;

  const centerPosition = userPosition ? userPosition : shopPosition;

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
        onError: (error) => {
            // If we can't get location, open with destination only
            const shopLat = shop.latitude;
            const shopLng = shop.longitude;
            const url = `https://www.google.com/maps/dir/?api=1&destination=${shopLat},${shopLng}`;
            window.open(url, '_blank');
        }
    })
  }

  return (
    <div className="relative h-[calc(100vh_-_4rem)] w-full">
      <Map
        initialViewState={{
          longitude: centerPosition.lng,
          latitude: centerPosition.lat,
          zoom: 12,
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets/style.json?key=${apiKey}`}
      >
        {/* Shop Marker & Popup */}
        {showPopup && (
            <Popup
                longitude={shopPosition.lng}
                latitude={shopPosition.lat}
                anchor="bottom"
                onClose={() => setShowPopup(false)}
                closeOnClick={false}
            >
                <h3 className="font-bold text-base">{shop.shop_name}</h3>
                <p className="text-sm text-muted-foreground">{shop.category}</p>
            </Popup>
        )}
        <Marker
            longitude={shopPosition.lng}
            latitude={shopPosition.lat}
            onClick={() => setShowPopup(true)}
            color="hsl(var(--primary))"
        />

        {/* User Marker */}
        {userPosition && (
          <Marker longitude={userPosition.lng} latitude={userPosition.lat}>
            <MapPin className="h-8 w-8 text-blue-500" fill="currentColor" />
          </Marker>
        )}

      </Map>
       <div className="absolute top-4 right-4 z-10">
          <Button onClick={handleGetDirections} disabled={locationLoading}>
              <Navigation className="mr-2 h-4 w-4"/>
              Get Directions
          </Button>
        </div>

      {locationLoading && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background/80 p-4 rounded-lg shadow-lg flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Finding you...</span>
          </div>
        )}
    </div>
  );
}
