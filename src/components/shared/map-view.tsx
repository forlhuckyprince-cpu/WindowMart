
'use client';

import { useLocation } from '@/hooks/use-location';
import type { Shop } from '@/lib/types';
import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  InfoWindow,
} from '@vis.gl/react-google-maps';
import { useState } from 'react';
import { Loader2 } from 'lucide-react';

type MapViewProps = {
  apiKey: string;
  shop: Shop;
};

export function MapView({ apiKey, shop }: MapViewProps) {
  const userLocation = useLocation();
  const [infoWindowOpen, setInfoWindowOpen] = useState(true);

  const shopPosition = { lat: shop.latitude!, lng: shop.longitude! };
  const userPosition =
    userLocation.latitude && userLocation.longitude
      ? { lat: userLocation.latitude, lng: userLocation.longitude }
      : null;

  const centerPosition = userPosition ? userPosition : shopPosition;

  return (
    <div style={{ height: 'calc(100vh - 4rem)', width: '100%' }}>
      <APIProvider apiKey={apiKey}>
        <Map
          defaultCenter={centerPosition}
          defaultZoom={12}
          gestureHandling={'greedy'}
          disableDefaultUI={true}
          mapId={'windowmart-map'}
        >
          {/* Shop Marker */}
          <AdvancedMarker
            position={shopPosition}
            onClick={() => setInfoWindowOpen(true)}
          >
            <Pin
              background={'hsl(var(--primary))'}
              borderColor={'hsl(var(--primary))'}
              glyphColor={'hsl(var(--primary-foreground))'}
            />
          </AdvancedMarker>

          {infoWindowOpen && (
            <InfoWindow
              position={shopPosition}
              onCloseClick={() => setInfoWindowOpen(false)}
            >
              <h3 className="font-bold text-base">{shop.shop_name}</h3>
              <p className="text-sm text-muted-foreground">{shop.category}</p>
            </InfoWindow>
          )}

          {/* User Marker */}
          {userPosition && (
            <AdvancedMarker position={userPosition}>
              <div className="w-4 h-4 rounded-full bg-blue-500 border-2 border-white shadow-lg" />
            </AdvancedMarker>
          )}

          {userLocation.loading && (
             <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 bg-background/80 p-4 rounded-lg shadow-lg flex items-center gap-2">
                 <Loader2 className="h-5 w-5 animate-spin" />
                 <span>Finding you...</span>
             </div>
          )}
        </Map>
      </APIProvider>
    </div>
  );
}
