
'use client';

import { useState, useCallback } from 'react';

type LocationOptions = {
    onSuccess: (position: GeolocationPosition) => void;
    onError: (error: GeolocationPositionError) => void;
}

export function useLocation() {
  const [loading, setLoading] = useState(false);

  const getLocation = useCallback((options: LocationOptions) => {
    const { onSuccess, onError } = options;

    if (!navigator.geolocation) {
      const error = new GeolocationPositionError();
      Object.defineProperty(error, 'message', { value: 'Geolocation is not supported by your browser.' });
      onError(error);
      return;
    }

    setLoading(true);

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setLoading(false);
        onSuccess(position);
      },
      (error) => {
        setLoading(false);
        onError(error);
      },
      {
        enableHighAccuracy: true,
        timeout: 10000,
        maximumAge: 0,
      }
    );
  }, []);

  return { getLocation, loading };
}
