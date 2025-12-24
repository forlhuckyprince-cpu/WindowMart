
'use client';

import { useState } from 'react';
import Map, { Marker, MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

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

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat;
    setMarkerPos({ lat, lng });
    onLocationChange(lat, lng);
  };
  
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <Map
        initialViewState={{
          longitude: initialCenter.lng,
          latitude: initialCenter.lat,
          zoom: 13,
        }}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets/style.json?key=${apiKey}`}
        onClick={handleMapClick}
      >
        <Marker
            longitude={markerPos.lng}
            latitude={markerPos.lat}
            draggable
            onDragEnd={handleMapClick}
            color="hsl(var(--primary))"
        />
      </Map>
    </div>
  );
}
