'use client';

import { useState, useEffect } from 'react';

type LocationState = {
  latitude: number | null;
  longitude: number | null;
  loading: boolean;
  error: string | null;
};

export function useLocation(enabled = true) {
  const [location, setLocation] = useState<LocationState>({
    latitude: null,
    longitude: null,
    loading: enabled, // Only be in loading state if the hook is enabled
    error: null,
  });

  useEffect(() => {
    if (!enabled) {
        setLocation({
            latitude: null,
            longitude: null,
            loading: false,
            error: 'Location feature is not enabled.',
        });
        return;
    }

    if (!navigator.geolocation) {
      setLocation({
        latitude: null,
        longitude: null,
        loading: false,
        error: 'Geolocation is not supported by your browser.',
      });
      return;
    }

    const onSuccess = (position: GeolocationPosition) => {
      setLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
        loading: false,
        error: null,
      });
    };

    const onError = (error: GeolocationPositionError) => {
      setLocation({
        latitude: null,
        longitude: null,
        loading: false,
        error: error.message,
      });
    };
    
    // Set loading to true when we start fetching
    setLocation(prev => ({...prev, loading: true}));

    navigator.geolocation.getCurrentPosition(onSuccess, onError, {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0
    });
    
  }, [enabled]);

  return location;
}
