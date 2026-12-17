import React from 'react';
import { APIProvider } from '@vis.gl/react-google-maps';

export const GMP_ATTRIBUTION_ID = 'gmp_mcp_codeassist_v1_aistudio';
export const GMP_QUOTA_EVENT = 'gmp-quota-exceeded';

export function getGoogleMapsApiKey(): string {
  const raw = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  return typeof raw === 'string' ? raw.trim() : '';
}

export function isGoogleMapsConfigured(): boolean {
  return getGoogleMapsApiKey().length > 0;
}

export function dispatchQuotaExceeded(): void {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(GMP_QUOTA_EVENT));
  }
}

export function GoogleMapsWrapper({ children }: { children: React.ReactNode }) {
  const apiKey = getGoogleMapsApiKey();
  if (!apiKey) {
    return <>{children}</>;
  }

  return (
    <APIProvider apiKey={apiKey} language="en" region="IN">
      {children}
    </APIProvider>
  );
}
