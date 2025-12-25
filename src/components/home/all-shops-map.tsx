
'use client';

import { useState, useRef } from 'react';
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
import { Loader2, LocateFixed } from 'lucide-react';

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
      'hsl(231, 48%, 48%)',
      10,
      '#f28cb1',
      20,
      '#f1f075',
    ],
    'circle-radius': ['step', ['get', 'point_count'], 20, 10, 30, 20, 40],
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

const unclusteredPointLayer: LayerProps = {
  id: 'unclustered-point',
  type: 'circle',
  source: 'shops',
  filter: ['!', ['has', 'point_count']],
  paint: {
    'circle-color': 'hsl(231, 48%, 48%)',
    'circle-radius': 8,
    'circle-stroke-width': 2,
    'circle-stroke-color': '#fff',
  },
};

export function AllShopsMap({ apiKey, shops }: AllShopsMapProps) {
  const [popupInfo, setPopupInfo] = useState<Shop | null>(null);
  const mapRef = useRef<MapRef>(null);
  const { getLocation, loading: locationLoading } = useLocation();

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
    if (!features || features.length === 0) {
        setPopupInfo(null); // Close popup if clicking on map background
        return;
    }

    const feature = features[0];
    if (feature.properties?.cluster) {
        // It's a cluster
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
        // It's a single point
        setPopupInfo(feature.properties as Shop);
    }
  }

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
          action: <Button onClick={tryAgain}>Try Again</Button>
        });
      },
    });
  };

  return (
    <div className="relative h-screen w-full">
      <Map
        ref={mapRef}
        initialViewState={{
          longitude: -0.186964,
          latitude: 5.603717,
          zoom: 6,
        }}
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
        </Source>
        {popupInfo && (
            <Popup
                longitude={popupInfo.longitude!}
                latitude={popupInfo.latitude!}
                anchor="top"
                onClose={() => setPopupInfo(null)}
                closeOnClick={false}
            >
                <h3 className="font-bold text-base">{popupInfo.shop_name}</h3>
                <p className="text-sm text-muted-foreground">{popupInfo.category}</p>
                <Button asChild size="sm" className="mt-2 w-full">
                    <Link href={`/shop/${popupInfo.id}`}>View Shop</Link>
                </Button>
            </Popup>
        )}
      </Map>
      <div className="absolute top-4 right-4 z-10">
        <Button onClick={handleZoomToUser} disabled={locationLoading} variant="secondary" size="icon">
          {locationLoading ? (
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
