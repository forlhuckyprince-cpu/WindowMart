
'use client';

import { useState, useCallback, useRef } from 'react';

type LocationOptions = {
  onSuccess?: (position: GeolocationPosition) => void;
  onError?: (error: GeolocationPositionError, tryAgain: () => void) => void;
};

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);
  const [error, setError] = useState<GeolocationPositionError | null>(null);
  const watchIdRef = useRef<number | null>(null);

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
      setError(geoError);
      options?.onError?.(geoError, () => getLocation(options));
      return;
    }
    
    setLoading(true);
    setError(null);

    const tryAgain = () => getLocation(options);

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
        options?.onError?.(geoError, tryAgain);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  const watchLocation = useCallback((options?: LocationOptions) => {
    const geoError: GeolocationPositionError = {
      code: 0,
      message: 'Geolocation is not supported by your browser.',
      PERMISSION_DENIED: 1,
      POSITION_UNAVAILABLE: 2,
      TIMEOUT: 3,
    };

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      console.error(geoError.message);
      setError(geoError);
      options?.onError?.(geoError, () => watchLocation(options));
      return;
    }
    
    setLoading(true);
    setError(null);

    const tryAgain = () => watchLocation(options);

    watchIdRef.current = navigator.geolocation.watchPosition(
      (position) => {
        setLocation(position);
        setLoading(false);
        options?.onSuccess?.(position);
      },
      (geoError) => {
        setError(geoError);
        setLoading(false);
        console.error("Geolocation watch error:", geoError);
        options?.onError?.(geoError, tryAgain);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  const stopWatching = useCallback(() => {
    if (watchIdRef.current !== null && navigator.geolocation) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setLoading(false);
    }
  }, []);

  return { getLocation, watchLocation, stopWatching, loading, location, error };
}
