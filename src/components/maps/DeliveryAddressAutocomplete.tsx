import React, { useCallback, useEffect, useId, useRef, useState } from 'react';
import { APILoadingStatus, useApiLoadingStatus, useMapsLibrary } from '@vis.gl/react-google-maps';
import { MapPin, Loader2, RotateCcw } from 'lucide-react';
import { useAutocompleteSuggestions } from '../../hooks/useAutocompleteSuggestions';
import { dispatchQuotaExceeded, isGoogleMapsConfigured } from './GoogleMapsWrapper';
import {
  isQuotaExceededError,
  parseIndianAddressComponents,
  toLatLngLiteral,
  type ParsedIndianAddress,
} from './addressParser';

export interface SelectedAddressResult extends ParsedIndianAddress {
  formattedAddress: string;
  googleMapsURI?: string | null;
  location: google.maps.LatLngLiteral | null;
  attributions?: google.maps.places.Attribution[];
}

export interface DeliveryAddressAutocompleteProps {
  id?: string;
  value: string;
  onChange: (value: string) => void;
  onAddressSelect: (address: SelectedAddressResult) => void;
  placeholder?: string;
  required?: boolean;
  className?: string;
  ariaLabel?: string;
}

function PlacesAutocompleteInput({
  id,
  value,
  onChange,
  onAddressSelect,
  placeholder,
  required,
  className,
  ariaLabel,
}: DeliveryAddressAutocompleteProps) {
  const placesLib = useMapsLibrary('places');
  const apiStatus = useApiLoadingStatus();
  const listboxId = useId();
  const containerRef = useRef<HTMLDivElement>(null);

  const [isEditing, setIsEditing] = useState(false);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [fetchingPlace, setFetchingPlace] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [attributions, setAttributions] = useState<google.maps.places.Attribution[]>([]);

  const mapsUnavailable =
    apiStatus === APILoadingStatus.FAILED || apiStatus === APILoadingStatus.AUTH_FAILURE;

  const query = isEditing && !mapsUnavailable ? value : '';
  const { suggestions, isLoading, error, retry, resetSession } = useAutocompleteSuggestions(query, {
    includedRegionCodes: ['in'],
    language: 'en',
    region: 'IN',
  });

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSelectSuggestion = useCallback(
    async (suggestion: google.maps.places.AutocompleteSuggestion) => {
      if (!placesLib || !suggestion.placePrediction) return;
      setFetchingPlace(true);
      setFetchError(null);
      try {
        const place = suggestion.placePrediction.toPlace();
        await place.fetchFields({
          fields: ['formattedAddress', 'addressComponents', 'location', 'googleMapsURI'],
        });

        const parsed = parseIndianAddressComponents(place.addressComponents, place.formattedAddress);
        const location = toLatLngLiteral(place.location);

        setAttributions(place.attributions || []);
        setIsEditing(false);
        setDropdownOpen(false);
        setActiveIndex(-1);
        resetSession();

        onAddressSelect({
          ...parsed,
          formattedAddress: place.formattedAddress || parsed.streetAddress,
          googleMapsURI: place.googleMapsURI,
          location,
          attributions: place.attributions,
        });
      } catch (err: unknown) {
        if (isQuotaExceededError(err)) {
          dispatchQuotaExceeded();
        }
        setFetchError('Could not load details for the selected address. You can continue typing manually.');
      } finally {
        setFetchingPlace(false);
      }
    },
    [placesLib, onAddressSelect, resetSession]
  );

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (!dropdownOpen || suggestions.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (e.key === 'Enter' && activeIndex >= 0 && suggestions[activeIndex]) {
      e.preventDefault();
      void handleSelectSuggestion(suggestions[activeIndex]);
    } else if (e.key === 'Escape') {
      setDropdownOpen(false);
    }
  };

  return (
    <div ref={containerRef} className="relative">
      <div className="relative">
        <input
          id={id}
          type="text"
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={dropdownOpen && suggestions.length > 0}
          aria-controls={listboxId}
          aria-label={ariaLabel}
          required={required}
          value={value}
          placeholder={placeholder}
          onChange={(e) => {
            onChange(e.target.value);
            setIsEditing(true);
            setDropdownOpen(true);
            setActiveIndex(-1);
            setFetchError(null);
          }}
          onFocus={() => {
            if (suggestions.length > 0) setDropdownOpen(true);
          }}
          onKeyDown={handleKeyDown}
          className={className}
        />
        {(isLoading || fetchingPlace) && (
          <Loader2
            className="w-4 h-4 text-[#0B4A99] animate-spin absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
        )}
      </div>

      {dropdownOpen && !mapsUnavailable && suggestions.length > 0 && (
        <ul
          id={listboxId}
          role="listbox"
          className="absolute z-30 mt-1 w-full bg-white border border-slate-200 rounded-md shadow-lg max-h-60 overflow-auto divide-y divide-slate-100"
        >
          {suggestions.map((suggestion, idx) => {
            const pred = suggestion.placePrediction;
            if (!pred) return null;
            const isActive = idx === activeIndex;
            const mainText = pred.mainText?.text || pred.text.text;
            const secondaryText = pred.secondaryText?.text;
            return (
              <li
                key={pred.placeId || pred.text.text}
                role="option"
                aria-selected={isActive}
                onMouseDown={(e) => {
                  e.preventDefault();
                  void handleSelectSuggestion(suggestion);
                }}
                onMouseEnter={() => setActiveIndex(idx)}
                className={`px-3 py-2.5 text-xs cursor-pointer flex items-start gap-2 ${
                  isActive ? 'bg-[#0B4A99]/10 text-slate-950' : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                <MapPin className="w-3.5 h-3.5 text-[#D6231F] shrink-0 mt-0.5" aria-hidden="true" />
                <div className="min-w-0">
                  <div className="font-semibold text-slate-900 truncate">{mainText}</div>
                  {secondaryText && <div className="text-slate-500 truncate">{secondaryText}</div>}
                </div>
              </li>
            );
          })}
          <li className="px-3 py-1.5 bg-slate-50 text-[10px] text-slate-400 text-right">
            Powered by Google
          </li>
        </ul>
      )}

      {(error || fetchError) && (
        <div className="mt-1.5 flex items-center justify-between text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded px-2.5 py-1.5">
          <span>{fetchError || 'Address suggestions temporarily unavailable.'}</span>
          {error && (
            <button
              type="button"
              onClick={retry}
              className="inline-flex items-center gap-1 font-semibold text-[#0B4A99] hover:underline ml-2 shrink-0"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Retry</span>
            </button>
          )}
        </div>
      )}

      {attributions.length > 0 && (
        <div className="mt-1 flex flex-wrap gap-2 text-[10px] text-slate-500">
          {attributions.map((attr, idx) =>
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

export function DeliveryAddressAutocomplete(props: DeliveryAddressAutocompleteProps) {
  if (!isGoogleMapsConfigured()) {
    return (
      <input
        id={props.id}
        type="text"
        required={props.required}
        value={props.value}
        placeholder={props.placeholder}
        aria-label={props.ariaLabel}
        onChange={(e) => props.onChange(e.target.value)}
        className={props.className}
      />
    );
  }

  return <PlacesAutocompleteInput {...props} />;
}
