
'use client';

import { useState, useEffect } from 'react';
import Map, { Marker, MapLayerMouseEvent } from 'react-map-gl/maplibre';
import 'maplibre-gl/dist/maplibre-gl.css';

type LocationPickerProps = {
  apiKey: string;
  center: { lat: number; lng: number };
  onLocationChange: (lat: number, lng: number) => void;
};

export function LocationPicker({
  apiKey,
  center,
  onLocationChange,
}: LocationPickerProps) {
  const [markerPos, setMarkerPos] = useState(center);
  const [viewState, setViewState] = useState({
    longitude: center.lng,
    latitude: center.lat,
    zoom: 13,
  });

  useEffect(() => {
    setMarkerPos(center);
    setViewState(current => ({
        ...current,
        longitude: center.lng,
        latitude: center.lat,
        zoom: 15 // Zoom in closer when location is set
    }))
  }, [center]);

  const handleMapClick = (event: MapLayerMouseEvent) => {
    const { lng, lat } = event.lngLat;
    setMarkerPos({ lat, lng });
    onLocationChange(lat, lng);
  };
  
  return (
    <div style={{ height: '100%', width: '100%' }}>
      <Map
        {...viewState}
        onMove={evt => setViewState(evt.viewState)}
        style={{ width: '100%', height: '100%' }}
        mapStyle={`https://api.maptiler.com/maps/streets/style.json?key=${apiKey}`}
        onClick={handleMapClick}
      >
        <Marker
            longitude={markerPos.lng}
            latitude={markerPos.lat}
            draggable
            onDragEnd={(e) => handleMapClick(e as any)}
            color="hsl(var(--primary))"
        />
      </Map>
    </div>
  );
}
