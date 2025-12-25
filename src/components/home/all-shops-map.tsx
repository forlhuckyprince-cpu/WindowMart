
'use client';

import { useState, useRef, useEffect, useCallback } from 'react';
import Map, { Marker, Popup, Source, Layer, MapRef } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';
import type { Shop } from '@/lib/types';
import type { Feature, Point } from 'geojson';
import { Button } from '../ui/button';
import Link from 'next/link';
import { MapLayerMouseEvent } from 'maplibre-gl';
import type { LayerProps } from 'react-map-gl';
import { useLocation } from '@/hooks/use-location';
import { toast } from '@/hooks/use-toast';
import { Loader2, LocateFixed, MapPin } from 'lucide-react';
import { useSearchParams, useRouter } from 'next/navigation';

type AllShopsMapProps = {
  apiKey: string;
  shops: Shop[];
};

const clusterLayer: LayerProps = {
  id: 'clusters',
  type: 'circle',
  source: 'shops',
  filter: ['has', 'point_count'],
  paint: {
    'circle-color': [
      'step',
      ['get', 'point_count'],
      'hsl(250, 60%, 55%)',
      10,
      '#f28cb1',
      20,
      '#f1f075',
    ],
    'circle-radius': ['step', ['get', 'point_count'], 20, 10, 30, 20, 40],
    'circle-stroke-width': 2,
    'circle-stroke-color': '#fff',
  },
};

const clusterCountLayer: LayerProps = {
  id: 'cluster-count',
  type: 'symbol',
  source: 'shops',
  filter: ['has', 'point_count'],
  layout: {
    'text-field': '{point_count_abbreviated}',
    'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
    'text-size': 12,
  },
  paint: {
      'text-color': 'hsl(0, 0%, 98%)'
  }
};

// This layer is no longer used for rendering, but the ID is needed for interactivity.
const unclusteredPointLayer: LayerProps = {
  id: 'unclustered-point',
  type: 'circle',
  source: 'shops',
  filter: ['!', ['has', 'point_count']],
  paint: {
    'circle-opacity': 0, // Hide the default circle
  },
};

const unclusteredPointLabel: LayerProps = {
    id: 'unclustered-point-label',
    type: 'symbol',
    source: 'shops',
    filter: ['!', ['has', 'point_count']],
    layout: {
        'text-field': ['get', 'shop_name'],
        'text-font': ['DIN Offc Pro Medium', 'Arial Unicode MS Bold'],
        'text-size': 12,
        'text-offset': [0, 1.2],
        'text-anchor': 'top',
    },
    paint: {
        'text-color': '#2d3748',
        'text-halo-color': '#fff',
        'text-halo-width': 1,
    }
}


export function AllShopsMap({ apiKey, shops }: AllShopsMapProps) {
  const [popupInfo, setPopupInfo] = useState<Shop | null>(null);
  const mapRef = useRef<MapRef>(null);
  const { location: userLocation, getLocation, loading: locationLoading } = useLocation();
  const searchParams = useSearchParams();
  const router = useRouter();
  const selectedShopId = searchParams.get('selected');
  const [initialViewState, setInitialViewState] = useState({
      longitude: -0.186964,
      latitude: 5.603717,
      zoom: 6,
  });

  useEffect(() => {
    // Get user's location when component mounts
    getLocation({
        onError: (error, tryAgain) => {
            if (error.code !== error.PERMISSION_DENIED) { // Don't toast on initial permission denial
                toast({
                    variant: 'destructive',
                    title: 'Location Error',
                    description: 'Could not get your location.',
                    action: <Button onClick={tryAgain}>Try Again</Button>
                });
            }
        }
    });
  }, [getLocation]);

  useEffect(() => {
    if (selectedShopId) {
        const selectedShop = shops.find(s => s.id === selectedShopId);
        if (selectedShop && selectedShop.longitude && selectedShop.latitude) {
            setInitialViewState({
                longitude: selectedShop.longitude,
                latitude: selectedShop.latitude,
                zoom: 15,
            });
            setPopupInfo(selectedShop);
        }
    } else if (userLocation) {
        // If there's no selected shop, but we have a user location, center on them.
        setInitialViewState({
            longitude: userLocation.coords.longitude,
            latitude: userLocation.coords.latitude,
            zoom: 15,
        });
    }
  }, [selectedShopId, shops, userLocation]);

  const geojsonShops: Feature<Point, Shop>[] = shops
    .filter(shop => shop.latitude && shop.longitude)
    .map(shop => ({
      type: 'Feature',
      geometry: {
        type: 'Point',
        coordinates: [shop.longitude!, shop.latitude!],
      },
      properties: shop,
    }));
  
  const geojsonFeatureCollection = {
      type: 'FeatureCollection' as const,
      features: geojsonShops
  }

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const features = event.features;
    router.replace('/home/shops-map', {scroll: false}); // Clear query param on any map interaction
    if (!features || features.length === 0) {
        setPopupInfo(null);
        return;
    }

    const feature = features[0];
    if (feature.properties?.cluster) {
        const clusterId = feature.properties.cluster_id;
        const map = mapRef.current?.getMap();
        const source: any = map?.getSource('shops');

        source.getClusterExpansionZoom(clusterId, (err: any, zoom: number) => {
            if (err) return;
            map?.easeTo({
                center: (feature.geometry as Point).coordinates as [number, number],
                zoom,
                duration: 500,
            });
        });
    } else {
        setPopupInfo(feature.properties as Shop);
    }
  }

  const handleZoomToUser = () => {
    // This function provides a one-time zoom, separate from the live tracking
    getLocation({
      onSuccess: (position) => {
        toast({ title: 'Location Found!', description: 'Zooming to your position.' });
        mapRef.current?.easeTo({
          center: [position.coords.longitude, position.coords.latitude],
          zoom: 15,
          duration: 1000,
        });
      },
      onError: (error, tryAgain) => {
        toast({
          variant: 'destructive',
          title: 'Location Error',
          description: `Could not get your location: ${error.message}`,
          action: <Button onClick={tryAgain}>Try Again</Button>
        });
      },
    });
  };

  return (
    <div className="h-screen w-full p-4">
      <div className="relative h-full w-full rounded-2xl shadow-lg border border-border/50 overflow-hidden">
      <Map
        ref={mapRef}
        key={`${initialViewState.latitude}-${initialViewState.longitude}`}
        initialViewState={initialViewState}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets/style.json?key=${apiKey}`}
        interactiveLayerIds={[clusterLayer.id!, unclusteredPointLayer.id!]}
        onClick={handleMapClick}
      >
        <Source
          id="shops"
          type="geojson"
          data={geojsonFeatureCollection}
          cluster={true}
          clusterMaxZoom={14}
          clusterRadius={50}
        >
          <Layer {...clusterLayer} />
          <Layer {...clusterCountLayer} />
          <Layer {...unclusteredPointLayer} />
          <Layer {...unclusteredPointLabel} />
        </Source>
        
        {geojsonShops.map((feature) => (
            <Marker
                key={feature.properties.id}
                longitude={feature.geometry.coordinates[0]}
                latitude={feature.geometry.coordinates[1]}
            >
                <MapPin className="h-8 w-8 text-primary fill-primary/20" />
            </Marker>
        ))}

        {/* User Location Marker */}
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
        
        {selectedShopId && shops.find(s => s.id === selectedShopId)?.longitude && (
            <Marker 
                longitude={shops.find(s => s.id === selectedShopId)!.longitude!}
                latitude={shops.find(s => s.id === selectedShopId)!.latitude!}
            >
                <div className="h-4 w-4 rounded-full bg-primary ring-4 ring-primary/30 animate-pulse" />
            </Marker>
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
    </div>
  );
}
