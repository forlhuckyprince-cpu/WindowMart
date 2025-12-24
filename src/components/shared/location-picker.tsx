
'use client';

import {
  APIProvider,
  Map,
  AdvancedMarker,
  Pin,
  MapCameraProps,
  MapCameraChangedEvent
} from '@vis.gl/react-google-maps';
import { useState, useCallback } from 'react';

type LocationPickerProps = {
  apiKey: string;
  initialCenter: { lat: number; lng: number };
  onLocationChange: (lat: number, lng: number) => void;
};

export function LocationPicker({
  apiKey,
  initialCenter,
  onLocationChange,
}: LocationPickerProps) {
  const [markerPos, setMarkerPos] = useState(initialCenter);
  
  const handleMapClick = (event: google.maps.MapMouseEvent) => {
    if (event.detail.latLng) {
      const { lat, lng } = event.detail.latLng;
      setMarkerPos({ lat, lng });
      onLocationChange(lat, lng);
    }
  };

  const handleMarkerDragEnd = (event: google.maps.MapMouseEvent) => {
      if (event.detail.latLng) {
        const { lat, lng } = event.detail.latLng;
        setMarkerPos({ lat, lng });
        onLocationChange(lat, lng);
    }
  }

  return (
    <div style={{ height: '100%', width: '100%' }}>
      <APIProvider apiKey={apiKey}>
        <Map
          defaultCenter={initialCenter}
          defaultZoom={13}
          gestureHandling={'greedy'}
          disableDefaultUI={true}
          mapId={'shop-location-picker'}
          onClick={handleMapClick}
        >
          <AdvancedMarker 
            position={markerPos} 
            draggable={true}
            onDragEnd={handleMarkerDragEnd}
           >
             <Pin
              background={'hsl(var(--primary))'}
              borderColor={'hsl(var(--primary))'}
              glyphColor={'hsl(var(--primary-foreground))'}
            />
          </AdvancedMarker>
        </Map>
      </APIProvider>
    </div>
  );
}
