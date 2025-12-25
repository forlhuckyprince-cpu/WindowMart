
'use client';

import { useState, useCallback, useEffect } from 'react';

type LocationOptions = {
    onSuccess: (position: GeolocationPosition) => void;
    onError: (error: GeolocationPositionError) => void;
}

export function useLocation() {
  const [loading, setLoading] = useState(false);
  const [location, setLocation] = useState<GeolocationPosition | null>(null);

  const getLocation = useCallback((options?: LocationOptions) => {
    if (!navigator.geolocation) {
      const error = new GeolocationPositionError();
      Object.defineProperty(error, 'message', { value: 'Geolocation is not supported by your browser.' });
      options?.onError(error);
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false);
        setLocation(position);
        options?.onSuccess(position);
      },
      (error) => {
        setLoading(false);
        options?.onError(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  useEffect(() => {
    // Optionally fetch location on initial load if needed elsewhere,
    // but now it's primarily on-demand via getLocation.
  }, [])

  return { getLocation, loading, location };
}
