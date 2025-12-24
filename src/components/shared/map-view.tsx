
'use client';

import 'maplibre-gl/dist/maplibre-gl.css';
import { useLocation } from '@/hooks/use-location';
import type { Shop } from '@/lib/types';
import { useState } from 'react';
import Map, { Marker, Popup } from 'react-map-gl/maplibre';
import { Loader2 } from 'lucide-react';

type MapViewProps = {
  apiKey: string;
  shop: Shop;
};

export function MapView({ apiKey, shop }: MapViewProps) {
  const userLocation = useLocation();
  const [showPopup, setShowPopup] = useState(true);

  const shopPosition = { lat: shop.latitude!, lng: shop.longitude! };
  const userPosition =
    userLocation.latitude && userLocation.longitude
      ? { lat: userLocation.latitude, lng: userLocation.longitude }
      : null;

  const centerPosition = userPosition ? userPosition : shopPosition;

  return (
    <div style={{ height: 'calc(100vh - 4rem)', width: '100%' }}>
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
            <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-lg" />
          </Marker>
        )}

        {userLocation.loading && (
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background/80 p-4 rounded-lg shadow-lg flex items-center gap-2">
            <Loader2 className="h-5 w-5 animate-spin" />
            <span>Finding you...</span>
          </div>
        )}
      </Map>
    </div>
  );
}
