import { useCallback, useEffect, useRef, useState } from 'react';
import { useMap, useMapsLibrary } from '@vis.gl/react-google-maps';
import { GMP_ATTRIBUTION_ID, dispatchQuotaExceeded } from '../components/maps/GoogleMapsWrapper';
import {
  formatRouteDistance,
  formatRouteDuration,
  isQuotaExceededError,
} from '../components/maps/addressParser';

type ComputeRoutesPromise = ReturnType<typeof google.maps.routes.Route.computeRoutes>;

export interface UseRouteCalculatorResult {
  distanceMeters: number | null;
  durationMillis: number | null;
  distanceText: string;
  durationText: string;
  isLoading: boolean;
  error: Error | null;
  retry: () => void;
  clearRoute: () => void;
}

/**
 * Computes and renders driving routes between origin and destination using
 * google.maps.routes.Route.computeRoutes and route.createPolylines().
 */
export function useRouteCalculator(
  originLat: number | null,
  originLng: number | null,
  destLat: number | null,
  destLng: number | null,
  travelMode: google.maps.TravelModeString = 'DRIVING'
): UseRouteCalculatorResult {
  const map = useMap();
  const routesLib = useMapsLibrary('routes');

  const polylinesRef = useRef<google.maps.Polyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: ComputeRoutesPromise } | null>(null);

  const [distanceMeters, setDistanceMeters] = useState<number | null>(null);
  const [durationMillis, setDurationMillis] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const clearPolylines = useCallback(() => {
    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
  }, []);

  useEffect(() => {
    if (
      !routesLib ||
      !map ||
      originLat === null ||
      originLng === null ||
      destLat === null ||
      destLng === null
    ) {
      clearPolylines();
      setDistanceMeters(null);
      setDurationMillis(null);
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${originLat},${originLng}->${destLat},${destLng}:${travelMode}:${retryCount}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === requestKey;
    let activePromise: ComputeRoutesPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      clearPolylines();
      lastFetchedKeyRef.current = null;
      setIsLoading(true);
      setError(null);

      const request: google.maps.routes.ComputeRoutesRequest = {
        origin: { lat: originLat, lng: originLng },
        destination: { lat: destLat, lng: destLng },
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
        internalUsageAttributionIds: [GMP_ATTRIBUTION_ID],
      };

      activePromise = routesLib.Route.computeRoutes(request);
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        setIsLoading(false);

        const route = routes?.[0];
        if (!route) {
          setDistanceMeters(null);
          setDurationMillis(null);
          return;
        }

        const newPolylines = route.createPolylines();
        newPolylines.forEach((polyline: google.maps.Polyline) => {
          polyline.setOptions({
            strokeColor: '#0B4A99',
            strokeOpacity: 0.9,
            strokeWeight: 5,
          });
          polyline.setMap(map);
        });
        polylinesRef.current = newPolylines;

        setDistanceMeters(route.distanceMeters ?? null);
        setDurationMillis(route.durationMillis ?? null);

        if (route.viewport) {
          map.fitBounds(route.viewport);
        }
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        setIsLoading(false);
        setDistanceMeters(null);
        setDurationMillis(null);
        if (isQuotaExceededError(err)) {
          dispatchQuotaExceeded();
        }
        setError(err instanceof Error ? err : new Error(String(err)));
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originLat, originLng, destLat, destLng, travelMode, retryCount, clearPolylines]);

  useEffect(() => {
    return () => {
      clearPolylines();
    };
  }, [clearPolylines]);

  const retry = useCallback(() => {
    lastFetchedKeyRef.current = null;
    setError(null);
    setRetryCount((c) => c + 1);
  }, []);

  const clearRoute = useCallback(() => {
    lastFetchedKeyRef.current = null;
    clearPolylines();
    setDistanceMeters(null);
    setDurationMillis(null);
    setError(null);
  }, [clearPolylines]);

  return {
    distanceMeters,
    durationMillis,
    distanceText: formatRouteDistance(distanceMeters),
    durationText: formatRouteDuration(durationMillis),
    isLoading,
    error,
    retry,
    clearRoute,
  };
}
