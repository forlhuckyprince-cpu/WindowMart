
'use client';

import { useState, useCallback } from 'react';

type LocationOptions = {
  onSuccess?: (position: GeolocationPosition) => void;
  onError?: (error: GeolocationPositionError, tryAgain: () => void) => void;
};

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);

  const getLocation = useCallback((options?: LocationOptions) => {
    const geoError: GeolocationPositionError = {
      code: 0,
      message: 'Geolocation is not supported by your browser.',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    };
    
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      console.error(geoError.message);
      if(options?.onError) {
        options.onError(geoError, () => getLocation(options));
      }
      return;
    }
    
    setLoading(true);
    setError(null);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLocation(position);
        setLoading(false);
        if(options?.onSuccess) {
            options.onSuccess(position);
        }
      },
      (geoError) => {
        setError(geoError);
        setLoading(false);
        console.error("Geolocation error:", geoError);
        if(options?.onError) {
            options.onError(geoError, () => getLocation(options));
        }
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
