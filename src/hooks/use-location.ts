
'use client';

import { useState, useCallback } from 'react';

type LocationOptions = {
  onSuccess?: (position: GeolocationPosition) => void;
  onError?: (error: GeolocationPositionError) => void;
};

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);

  const getLocation = useCallback((options?: LocationOptions) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const error = {
        code: 0,
        message: 'Geolocation is not supported by your browser.',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      } as GeolocationPositionError;
      
      console.error(error.message);
      options?.onError?.(error);
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false);
        setLocation(position);
        options?.onSuccess?.(position);
      },
      (error) => {
        setLoading(false);
        console.error("Geolocation error:", error);
        options?.onError?.(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  return { getLocation, loading, location };
}
