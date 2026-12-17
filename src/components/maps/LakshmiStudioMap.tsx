import { useCallback, useEffect, useRef, useState } from 'react';
import {
  APILoadingStatus,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { ExternalLink, MapPin, Navigation, RotateCcw, X } from 'lucide-react';
import type { BusinessSettings } from '../../types/domain';
import { useRouteCalculator } from '../../hooks/useRouteCalculator';

export type StudioMapSettings = Pick<
  BusinessSettings,
  'businessName' | 'address' | 'workingHours' | 'mapsEmbedUrl' | 'mapsDirectionsUrl'
>;
import { DeliveryAddressAutocomplete, type SelectedAddressResult } from './DeliveryAddressAutocomplete';
import { GMP_ATTRIBUTION_ID, dispatchQuotaExceeded, isGoogleMapsConfigured } from './GoogleMapsWrapper';
import { isQuotaExceededError, toLatLngLiteral } from './addressParser';

interface ResolvedStudioPlace {
  displayName: string;
  formattedAddress: string;
  location: google.maps.LatLngLiteral;
  viewport: google.maps.LatLngBounds | null;
  googleMapsURI: string | null;
  attributions: google.maps.places.Attribution[];
}

type SearchByTextPromise = ReturnType<typeof google.maps.places.Place.searchByText>;

function StudioRouteLayer({
  origin,
  destination,
  onStatsChange,
}: {
  origin: { label: string; location: google.maps.LatLngLiteral } | null;
  destination: google.maps.LatLngLiteral;
  onStatsChange: (stats: {
    distanceText: string;
    durationText: string;
    isLoading: boolean;
    error: Error | null;
    retry: () => void;
    clearRoute: () => void;
  }) => void;
}) {
  const map = useMap();
  const routeState = useRouteCalculator(
    origin ? origin.location.lat : null,
    origin ? origin.location.lng : null,
    origin ? destination.lat : null,
    origin ? destination.lng : null,
    'DRIVING'
  );

  useEffect(() => {
    onStatsChange({
      distanceText: routeState.distanceText,
      durationText: routeState.durationText,
      isLoading: routeState.isLoading,
      error: routeState.error,
      retry: routeState.retry,
      clearRoute: routeState.clearRoute,
    });
  }, [
    onStatsChange,
    routeState.distanceText,
    routeState.durationText,
    routeState.isLoading,
    routeState.error,
    routeState.retry,
    routeState.clearRoute,
  ]);

  useEffect(() => {
    if (!origin && map) {
      map.panTo(destination);
      map.setZoom(16);
    }
  }, [origin, map, destination]);

  if (!origin) return null;

  return (
    <AdvancedMarker position={origin.location} title={origin.label}>
      <Pin background="#0B4A99" borderColor="#FFFFFF" glyphColor="#FFFFFF" />
    </AdvancedMarker>
  );
}

function StudioEmbedFallback({
  settings,
  heightClass,
  note,
}: {
  settings: StudioMapSettings;
  heightClass: string;
  note?: string;
}) {
  return (
    <div className="flex flex-col">
      <div className={`w-full border border-slate-200 rounded-lg overflow-hidden bg-slate-50 ${heightClass}`}>
        <iframe
          title="Lakshmi Printers Medchal Location Map"
          src={settings.mapsEmbedUrl}
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          className="w-full h-full border-0"
        />
      </div>
      {note && (
        <div className="mt-2 flex items-center justify-between gap-2 text-xs text-slate-500">
          <span>{note}</span>
          <a
            href={settings.mapsDirectionsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-[#0B4A99] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>Open Directions</span>
            <ExternalLink className="w-3 h-3" />
          </a>
        </div>
      )}
    </div>
  );
}

function InteractiveStudioMap({
  settings,
  heightClass = 'h-[340px] sm:h-[400px]',
}: {
  settings: StudioMapSettings;
  heightClass?: string;
}) {
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();
  const [markerRef, marker] = useAdvancedMarkerRef();

  const [studioPlace, setStudioPlace] = useState<ResolvedStudioPlace | null>(null);
  const [lookupError, setLookupError] = useState(false);
  const [infoOpen, setInfoOpen] = useState(true);

  const [originQuery, setOriginQuery] = useState('');
  const [originPoint, setOriginPoint] = useState<{
    label: string;
    location: google.maps.LatLngLiteral;
  } | null>(null);
  const [routeStats, setRouteStats] = useState<{
    distanceText: string;
    durationText: string;
    isLoading: boolean;
    error: Error | null;
    retry: () => void;
    clearRoute: () => void;
  } | null>(null);

  const lastQueryRef = useRef<string | null>(null);
  const inFlightRef = useRef<{ key: string; promise: SearchByTextPromise } | null>(null);

  useEffect(() => {
    if (apiStatus === APILoadingStatus.AUTH_FAILURE) {
      dispatchQuotaExceeded();
    }
  }, [apiStatus]);

  const studioQuery = `${settings.businessName}, ${settings.address}`;

  useEffect(() => {
    if (!placesLib || apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE) {
      return;
    }

    if (lastQueryRef.current === studioQuery) return;

    let cancelled = false;
    const reusesInFlight = inFlightRef.current?.key === studioQuery;
    let activePromise: SearchByTextPromise;

    if (reusesInFlight && inFlightRef.current) {
      activePromise = inFlightRef.current.promise;
    } else {
      activePromise = placesLib.Place.searchByText({
        textQuery: studioQuery,
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'viewport', 'googleMapsURI'],
        language: 'en',
        region: 'IN',
        maxResultCount: 1,
        internalUsageAttributionIds: [GMP_ATTRIBUTION_ID],
      });
      inFlightRef.current = { key: studioQuery, promise: activePromise };
    }

    activePromise
      .then(({ places }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === studioQuery) {
          inFlightRef.current = null;
        }
        lastQueryRef.current = studioQuery;

        const match = places?.[0];
        const loc = toLatLngLiteral(match?.location);
        if (!match || !loc) {
          setLookupError(true);
          return;
        }

        setStudioPlace({
          displayName: match.displayName || settings.businessName,
          formattedAddress: match.formattedAddress || settings.address,
          location: loc,
          viewport: match.viewport || null,
          googleMapsURI: match.googleMapsURI || null,
          attributions: match.attributions || [],
        });
        setLookupError(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === studioQuery) {
          inFlightRef.current = null;
        }
        lastQueryRef.current = studioQuery;
        if (isQuotaExceededError(err)) {
          dispatchQuotaExceeded();
        }
        setLookupError(true);
      });

    return () => {
      cancelled = true;
    };
  }, [placesLib, apiStatus, studioQuery, settings.businessName, settings.address]);

  const handleOriginSelect = useCallback((addr: SelectedAddressResult) => {
    if (!addr.location) return;
    setOriginQuery(addr.formattedAddress);
    setOriginPoint({
      label: addr.formattedAddress,
      location: addr.location,
    });
    setInfoOpen(false);
  }, []);

  const handleStatsChange = useCallback(
    (stats: {
      distanceText: string;
      durationText: string;
      isLoading: boolean;
      error: Error | null;
      retry: () => void;
      clearRoute: () => void;
    }) => {
      setRouteStats(stats);
    },
    []
  );

  if (
    apiStatus === APILoadingStatus.FAILED ||
    apiStatus === APILoadingStatus.AUTH_FAILURE ||
    lookupError
  ) {
    return (
      <StudioEmbedFallback
        settings={settings}
        heightClass={heightClass}
        note="Interactive map preview switched to standard Google Maps view."
      />
    );
  }

  if (!studioPlace) {
    return (
      <div
        className={`w-full border border-slate-200 rounded-lg bg-[#F8F9FB] flex flex-col items-center justify-center p-6 text-center ${heightClass}`}
      >
        <MapPin className="w-6 h-6 text-[#D6231F] mb-2 animate-pulse" aria-hidden="true" />
        <p className="text-sm font-medium text-slate-700">Locating {settings.businessName} on Google Maps...</p>
        <p className="mt-1 text-xs text-slate-500">Medchal Check-Post, Kistapur Road</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Directions Origin Bar */}
      <div className="border border-slate-200 rounded-lg bg-[#F8F9FB] p-3">
        <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#1A1A5E] shrink-0">
            <Navigation className="w-3.5 h-3.5 text-[#0B4A99]" aria-hidden="true" />
            <span>Route to Studio:</span>
          </div>
          <div className="flex-1">
            <DeliveryAddressAutocomplete
              value={originQuery}
              onChange={setOriginQuery}
              onAddressSelect={handleOriginSelect}
              placeholder="Enter starting area or address (e.g. Kompally, Bowenpally, Suchitra)..."
              ariaLabel="Starting location for driving route to Lakshmi Printers"
              className="w-full px-3 py-1.5 text-xs bg-white border border-slate-300 rounded-md focus:outline-none focus:border-[#0B4A99]"
            />
          </div>
          {originPoint && (
            <button
              type="button"
              onClick={() => {
                setOriginPoint(null);
                setOriginQuery('');
                routeStats?.clearRoute();
              }}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-300 rounded-md hover:bg-slate-100 shrink-0"
            >
              <X className="w-3.5 h-3.5" />
              <span>Clear</span>
            </button>
          )}
        </div>

        {originPoint && routeStats && (
          <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
            {routeStats.isLoading ? (
              <span className="text-slate-600">Calculating driving distance &amp; route...</span>
            ) : routeStats.error ? (
              <div className="flex items-center gap-2 text-amber-800">
                <span>Unable to calculate route right now.</span>
                <button
                  type="button"
                  onClick={routeStats.retry}
                  className="inline-flex items-center gap-1 font-semibold text-[#0B4A99] hover:underline"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Retry</span>
                </button>
              </div>
            ) : routeStats.distanceText ? (
              <div className="flex flex-wrap items-center gap-3 text-slate-800">
                <span className="font-semibold text-[#0B4A99]">
                  Driving Route: {routeStats.distanceText} · {routeStats.durationText}
                </span>
                <span className="text-slate-500">to {studioPlace.displayName}</span>
              </div>
            ) : null}
          </div>
        )}
      </div>

      {/* Explicit sized container per CF2 */}
      <div className={`w-full border border-slate-200 rounded-lg overflow-hidden bg-slate-50 ${heightClass}`}>
        <GoogleMap
          mapId="DEMO_MAP_ID"
          defaultCenter={studioPlace.location}
          defaultZoom={16}
          gestureHandling="cooperative"
          mapTypeControl={false}
          streetViewControl={true}
          internalUsageAttributionIds={[GMP_ATTRIBUTION_ID]}
          style={{ width: '100%', height: '100%' }}
        >
          <AdvancedMarker
            ref={markerRef}
            position={studioPlace.location}
            title={studioPlace.displayName}
            onClick={() => setInfoOpen((o) => !o)}
          >
            <Pin background="#D6231F" borderColor="#1A1A5E" glyphColor="#FFFFFF" />
          </AdvancedMarker>

          {infoOpen && marker && (
            <InfoWindow
              anchor={marker}
              shouldFocus={false}
              onCloseClick={() => setInfoOpen(false)}
              headerContent={
                <span className="font-bold text-xs text-[#1A1A5E]">
                  {studioPlace.displayName}
                </span>
              }
            >
              <div className="max-w-[220px] text-[11px] text-slate-700 space-y-1">
                <p className="leading-snug">{studioPlace.formattedAddress}</p>
                <div className="text-slate-500">{settings.workingHours}</div>
                <a
                  href={studioPlace.googleMapsURI || settings.mapsDirectionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 font-semibold text-[#0B4A99] hover:underline focus:outline-none"
                >
                  <span>Open in Google Maps</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </InfoWindow>
          )}

          <StudioRouteLayer
            origin={originPoint}
            destination={studioPlace.location}
            onStatsChange={handleStatsChange}
          />
        </GoogleMap>
      </div>

      {studioPlace.attributions.length > 0 && (
        <div className="flex flex-wrap gap-2 text-[11px] text-slate-500">
          {studioPlace.attributions.map((attr, idx) =>
            attr.providerURI ? (
              <a
                key={`${attr.provider || idx}`}
                href={attr.providerURI}
                target="_blank"
                rel="noopener noreferrer"
                className="underline hover:text-slate-700"
              >
                {attr.provider}
              </a>
            ) : (
              <span key={`${attr.provider || idx}`}>{attr.provider}</span>
            )
          )}
        </div>
      )}
    </div>
  );
}

export function LakshmiStudioMap({
  settings,
  heightClass = 'h-[340px] sm:h-[400px]',
}: {
  settings: StudioMapSettings;
  heightClass?: string;
}) {
  if (!isGoogleMapsConfigured()) {
    return <StudioEmbedFallback settings={settings} heightClass={heightClass} />;
  }

  return <InteractiveStudioMap settings={settings} heightClass={heightClass} />;
}
