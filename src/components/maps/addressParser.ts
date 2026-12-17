import { INDIAN_STATES } from '../../lib/gst';

export interface ParsedIndianAddress {
  streetAddress: string;
  city: string;
  stateName: string;
  stateCode: string;
  pinCode: string;
  country: string;
}

export interface MinimalAddressComponent {
  longText?: string | null;
  shortText?: string | null;
  types: string[];
}

export function isQuotaExceededError(err: unknown): boolean {
  if (!err) return false;
  if (typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (rec.status === 429 || rec.code === 429) return true;
    const statusStr = String(rec.status || rec.code || '').toUpperCase();
    if (statusStr === 'RESOURCE_EXHAUSTED' || statusStr === 'OVER_QUERY_LIMIT') return true;
  }
  const message = err instanceof Error ? err.message : String(err);
  return /OverQuotaMapError|QuotaExceededError|RESOURCE_EXHAUSTED|OVER_QUERY_LIMIT|\b429\b/i.test(message);
}

export function toLatLngLiteral(
  loc: google.maps.LatLng | google.maps.LatLngLiteral | null | undefined
): google.maps.LatLngLiteral | null {
  if (!loc) return null;
  const lat = typeof loc.lat === 'function' ? loc.lat() : loc.lat;
  const lng = typeof loc.lng === 'function' ? loc.lng() : loc.lng;
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return null;
  }
  return { lat, lng };
}

export function parseIndianAddressComponents(
  components: MinimalAddressComponent[] | undefined,
  formattedAddress?: string | null
): ParsedIndianAddress {
  const comps = components || [];
  const findFirst = (types: string[]): string => {
    for (const type of types) {
      const match = comps.find((c) => c.types.includes(type));
      if (match?.longText) return match.longText;
      if (match?.shortText) return match.shortText;
    }
    return '';
  };

  const premise = findFirst(['subpremise', 'premise']);
  const streetNumber = findFirst(['street_number']);
  const route = findFirst(['route']);
  const sublocality = findFirst(['sublocality_level_1', 'sublocality_level_2', 'sublocality', 'neighborhood']);
  const city = findFirst(['locality', 'administrative_area_level_3', 'administrative_area_level_2']);
  const rawState = findFirst(['administrative_area_level_1']);
  const pinCode = findFirst(['postal_code']);
  const country = findFirst(['country']) || 'India';

  const matchedState = INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === rawState.trim().toLowerCase()
  );

  const streetParts = [premise, [streetNumber, route].filter(Boolean).join(' '), sublocality].filter(Boolean);
  const streetAddress = streetParts.length > 0 ? streetParts.join(', ') : (formattedAddress || '').trim();

  return {
    streetAddress,
    city,
    stateName: matchedState?.name || rawState || 'Telangana',
    stateCode: matchedState?.code || '36',
    pinCode,
    country,
  };
}

export function formatRouteDistance(distanceMeters: number | null | undefined): string {
  if (!distanceMeters || !Number.isFinite(distanceMeters) || distanceMeters <= 0) return '';
  if (distanceMeters < 1000) return `${Math.round(distanceMeters)} m`;
  return `${(distanceMeters / 1000).toFixed(1)} km`;
}

export function formatRouteDuration(durationMillis: number | null | undefined): string {
  if (!durationMillis || !Number.isFinite(durationMillis) || durationMillis <= 0) return '';
  const totalMinutes = Math.max(1, Math.round(durationMillis / 60_000));
  if (totalMinutes < 60) return `${totalMinutes} min`;
  const hrs = Math.floor(totalMinutes / 60);
  const mins = totalMinutes % 60;
  return mins > 0 ? `${hrs} hr ${mins} min` : `${hrs} hr`;
}
