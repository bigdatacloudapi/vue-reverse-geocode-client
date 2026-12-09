import { ref, onMounted, onUnmounted } from 'vue';
import type { Ref } from 'vue';

const API_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

// ── Types ──────────────────────────────────────────────────────────────────

export interface LocalityInfoEntry {
  order: number;
  adminLevel?: number;
  name: string;
  description: string;
  isoName?: string;
  isoCode?: string;
  wikidataId: string;
  geonameId: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  lookupSource: string;
  localityLanguageRequested?: string;
  continent: string;
  continentCode: string;
  countryName: string;
  countryCode: string;
  principalSubdivision: string;
  principalSubdivisionCode: string;
  city: string;
  locality: string;
  postcode?: string;
  plusCode?: string;
  localityInfo: {
    administrative: LocalityInfoEntry[];
    informative: LocalityInfoEntry[];
  };
  fips?: string;
  csdCode?: string;
}

export interface UseGeoLocationOptions {
  /** Language for locality names (e.g. 'en', 'de', 'zh'). Default: 'en'. */
  language?: string;
  /** If true, don't fetch on mount — call refresh() manually. */
  manual?: boolean;
  /** GPS timeout in milliseconds. Default: 10000. */
  timeout?: number;
}

export interface UseGeoLocationReturn {
  data: Ref<LocationData | null>;
  loading: Ref<boolean>;
  error: Ref<string | null>;
  source: Ref<'gps' | 'ip' | null>;
  refresh: () => void;
}

// ── Standalone function ────────────────────────────────────────────────────

/**
 * Internal: Reverse-geocode coordinates (or fall back to IP geolocation if none provided).
 * Not exported — this library only resolves the device's real-time location per fair-use policy.
 */
async function reverseGeocode(
  coords?: { latitude: number; longitude: number },
  language?: string,
  signal?: AbortSignal,
): Promise<LocationData> {
  const params = new URLSearchParams();

  if (coords) {
    params.set('latitude', String(coords.latitude));
    params.set('longitude', String(coords.longitude));
  }

  if (language) {
    params.set('localityLanguage', language);
  }

  const url = `${API_URL}?${params.toString()}`;
  const res = await fetch(url, { signal });

  if (!res.ok) {
    if (res.status === 402) {
      throw new Error('API access blocked: Fair-use policy violation detected. This library must only resolve the device\'s real-time GPS location. See https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api');
    }
    
    let errorMsg = `Reverse geocode request failed: ${res.status} ${res.statusText}`;
    try {
      const errorBody = await res.json();
      if (errorBody.description) {
        errorMsg += ` - ${errorBody.description}`;
      }
    } catch {
      // Ignore JSON parse errors
    }
    throw new Error(errorMsg);
  }

  return res.json() as Promise<LocationData>;
}

// ── Composable ─────────────────────────────────────────────────────────────

/**
 * Vue composable for free reverse geocoding.
 *
 * Tries the browser Geolocation API first (GPS / Wi-Fi), then falls back to
 * IP-based geolocation — no API key needed.
 */
export function useGeoLocation(options: UseGeoLocationOptions = {}): UseGeoLocationReturn {
  const { language = 'en', manual = false, timeout = 10000 } = options;

  const data = ref<LocationData | null>(null) as Ref<LocationData | null>;
  const loading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const source = ref<'gps' | 'ip' | null>(null);

  let abortController: AbortController | null = null;
  let isActive = true;

  async function fetchLocation(coords?: { latitude: number; longitude: number }) {
    if (!isActive) return;
    
    loading.value = true;
    error.value = null;

    try {
      const result = await reverseGeocode(coords, language, abortController?.signal);
      if (!isActive) return;
      
      data.value = result;
      source.value = result.lookupSource === 'ip geolocation' ? 'ip' : 'gps';
    } catch (err) {
      if (!isActive) return;
      error.value = err instanceof Error ? err.message : 'Unknown error';
    } finally {
      if (isActive) {
        loading.value = false;
      }
    }
  }

  function tryGps(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation not available'));
        return;
      }

      let resolved = false;

      const handleSuccess = (position: GeolocationPosition) => {
        resolved = true;
        resolve(position);
      };

      const handleError = (err: GeolocationPositionError) => {
        resolved = true;
        reject(err);
      };

      navigator.geolocation.getCurrentPosition(handleSuccess, handleError, {
        enableHighAccuracy: true,
        timeout,
        maximumAge: 0,
      });

      if (abortController) {
        abortController.signal.addEventListener('abort', () => {
          if (!resolved) {
            reject(new Error('Geolocation request aborted'));
          }
        });
      }
    });
  }

  async function refresh() {
    if (!isActive) return;
    
    loading.value = true;
    error.value = null;

    // Create a new AbortController for this request
    if (abortController) {
      abortController.abort();
    }
    abortController = new AbortController();

    try {
      const position = await tryGps();
      await fetchLocation({
        latitude: position.coords.latitude,
        longitude: position.coords.longitude,
      });
    } catch {
      // GPS failed or denied — fall back to IP geolocation
      await fetchLocation();
    }
  }

  onMounted(() => {
    if (!manual) {
      refresh();
    }
  });

  onUnmounted(() => {
    isActive = false;
    if (abortController) {
      abortController.abort();
      abortController = null;
    }
  });

  return { data, loading, error, source, refresh };
}

/** Alias for backward compatibility. */
export const useLocation = useGeoLocation;
