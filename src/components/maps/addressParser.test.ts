import test from 'node:test';
import assert from 'node:assert/strict';
import {
  formatRouteDistance,
  formatRouteDuration,
  isQuotaExceededError,
  parseIndianAddressComponents,
  toLatLngLiteral,
} from './addressParser';

test('parseIndianAddressComponents extracts Telangana address and GST state code 36', () => {
  const parsed = parseIndianAddressComponents(
    [
      { longText: 'Plot 12-93', types: ['premise'] },
      { longText: 'Kistapur Road', types: ['route'] },
      { longText: 'Medchal', types: ['locality'] },
      { longText: 'Telangana', types: ['administrative_area_level_1'] },
      { longText: '501401', types: ['postal_code'] },
      { longText: 'India', types: ['country'] },
    ],
    'Plot 12-93, Kistapur Road, Medchal, Telangana 501401, India'
  );
  assert.equal(parsed.streetAddress, 'Plot 12-93, Kistapur Road');
  assert.equal(parsed.city, 'Medchal');
  assert.equal(parsed.stateName, 'Telangana');
  assert.equal(parsed.stateCode, '36');
  assert.equal(parsed.pinCode, '501401');
  assert.equal(parsed.country, 'India');
});

test('parseIndianAddressComponents maps inter-state Karnataka address to state code 29', () => {
  const parsed = parseIndianAddressComponents(
    [
      { longText: 'MG Road', types: ['route'] },
      { longText: 'Bengaluru', types: ['locality'] },
      { longText: 'Karnataka', types: ['administrative_area_level_1'] },
      { longText: '560001', types: ['postal_code'] },
    ],
    'MG Road, Bengaluru, Karnataka 560001'
  );
  assert.equal(parsed.stateName, 'Karnataka');
  assert.equal(parsed.stateCode, '29');
  assert.equal(parsed.city, 'Bengaluru');
  assert.equal(parsed.pinCode, '560001');
});

test('toLatLngLiteral normalizes both POJOs and function-based LatLng instances', () => {
  assert.deepEqual(toLatLngLiteral({ lat: 17.63, lng: 78.48 }), { lat: 17.63, lng: 78.48 });
  assert.deepEqual(
    toLatLngLiteral({ lat: () => 17.63, lng: () => 78.48 } as unknown as google.maps.LatLng),
    { lat: 17.63, lng: 78.48 }
  );
  assert.equal(toLatLngLiteral(null), null);
});

test('isQuotaExceededError detects 429, RESOURCE_EXHAUSTED, and OVER_QUERY_LIMIT without false positives', () => {
  assert.equal(isQuotaExceededError({ status: 'RESOURCE_EXHAUSTED' }), true);
  assert.equal(isQuotaExceededError({ status: 429 }), true);
  assert.equal(isQuotaExceededError(new Error('Request failed: OVER_QUERY_LIMIT')), true);
  assert.equal(isQuotaExceededError(new Error('ZERO_RESULTS')), false);
  assert.equal(isQuotaExceededError(new Error('Address not found')), false);
});

test('formatRouteDistance and formatRouteDuration format metric units cleanly', () => {
  assert.equal(formatRouteDistance(850), '850 m');
  assert.equal(formatRouteDistance(14250), '14.3 km');
  assert.equal(formatRouteDuration(22 * 60_000), '22 min');
  assert.equal(formatRouteDuration(95 * 60_000), '1 hr 35 min');
});
