
'use client';

import { useState, useCallback, useRef } from 'react';

type LocationOptions = {
  onSuccess?: (position: GeolocationPosition) => void;
  onError?: (error: GeolocationPositionError) => void;
};

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);

  const getLocation = useCallback((options?: LocationOptions) => {
    setLoading(true);
    setError(null);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      const geoError: GeolocationPositionError = {
        code: 0,
        message: 'Geolocation is not supported by your browser.',
        PERMISSION_DENIED: 1,
        POSITION_UNAVAILABLE: 2,
        TIMEOUT: 3,
      };
      
      console.error(geoError.message);
      setError(geoError);
      setLoading(false);
      options?.onError?.(geoError);
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation(position);
        setLoading(false);
        options?.onSuccess?.(position);
      },
      (geoError) => {
        setError(geoError);
        setLoading(false);
        console.error("Geolocation error:", geoError);
        options?.onError?.(geoError);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  return { getLocation, loading, location, error };
}
