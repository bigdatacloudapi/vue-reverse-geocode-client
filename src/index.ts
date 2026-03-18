import { ref, onMounted } from 'vue';
import type { Ref } from 'vue';

const API_URL = 'https://api.bigdatacloud.net/data/reverse-geocode-client';

// ── Types ──────────────────────────────────────────────────────────────────

export interface LocalityInfoEntry {
  order: number;
  adminLevel: number;
  name: string;
  description: string;
  isoName: string;
  isoCode: string;
  wikidataId: string;
  geonameId: number;
}

export interface LocationData {
  latitude: number;
  longitude: number;
  lookupSource: string;
  continent: string;
  continentCode: string;
  countryName: string;
  countryCode: string;
  principalSubdivision: string;
  principalSubdivisionCode: string;
  city: string;
  locality: string;
  postcode: string;
  plusCode: string;
  localityInfo: {
    administrative: LocalityInfoEntry[];
    informative: LocalityInfoEntry[];
  };
}

export interface UseGeoLocationOptions {
  /** Language for locality names (e.g. 'en', 'de', 'zh'). Default: browser language. */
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
 * Reverse-geocode coordinates (or fall back to IP geolocation if none provided).
 *
 * @param coords  Optional `{ latitude, longitude }`.
 * @param language  Optional locality language code.
 * @returns LocationData from the BigDataCloud API.
 */
export async function reverseGeocode(
  coords?: { latitude: number; longitude: number },
  language?: string,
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
  const res = await fetch(url);

  if (!res.ok) {
    throw new Error(`Reverse geocode request failed: ${res.status} ${res.statusText}`);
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
  const { language, manual = false, timeout = 10000 } = options;

  const data = ref<LocationData | null>(null) as Ref<LocationData | null>;
  const loading = ref<boolean>(false);
  const error = ref<string | null>(null);
  const source = ref<'gps' | 'ip' | null>(null);

  async function fetchLocation(coords?: { latitude: number; longitude: number }) {
    loading.value = true;
    error.value = null;

    try {
      const result = await reverseGeocode(coords, language);
      data.value = result;
      source.value = result.lookupSource === 'ip address' ? 'ip' : 'gps';
    } catch (err) {
      error.value = err instanceof Error ? err.message : 'Unknown error';
    } finally {
      loading.value = false;
    }
  }

  function tryGps(): Promise<GeolocationPosition> {
    return new Promise((resolve, reject) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        reject(new Error('Geolocation not available'));
        return;
      }

      navigator.geolocation.getCurrentPosition(resolve, reject, {
        enableHighAccuracy: true,
        timeout,
        maximumAge: 0,
      });
    });
  }

  async function refresh() {
    loading.value = true;
    error.value = null;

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

  return { data, loading, error, source, refresh };
}

/** Alias for backward compatibility. */
export const useLocation = useGeoLocation;
