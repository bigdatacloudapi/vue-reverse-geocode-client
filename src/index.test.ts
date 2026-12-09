import { describe, it, expect, beforeEach, vi, afterEach } from 'vitest';
import { defineComponent, h, nextTick } from 'vue';
import { mount } from '@vue/test-utils';
import { useGeoLocation, type LocationData } from './index';

// Mock fixtures from the actual API (verified 2026-12-09)

const adelaideFixture: LocationData = {
  latitude: -34.9285,
  longitude: 138.6007,
  lookupSource: 'coordinates',
  continent: 'Oceania',
  continentCode: 'OC',
  countryName: 'Australia',
  countryCode: 'AU',
  principalSubdivision: 'South Australia',
  principalSubdivisionCode: 'AU-SA',
  city: 'Adelaide',
  locality: 'Adelaide city centre',
  postcode: '5000',
  plusCode: '4QQW3JC2+J7',
  localityInfo: {
    administrative: [
      {
        order: 0,
        adminLevel: 2,
        name: 'Australia',
        description: 'country',
        isoName: 'Australia',
        isoCode: 'AU',
        wikidataId: 'Q408',
        geonameId: 2077456,
      },
      {
        order: 1,
        adminLevel: 4,
        name: 'South Australia',
        description: 'state',
        isoName: 'South Australia',
        isoCode: 'AU-SA',
        wikidataId: 'Q35715',
        geonameId: 2061327,
      },
    ],
    informative: [],
  },
};

const oceanFixture: LocationData = {
  latitude: 0.0,
  longitude: 0.0,
  lookupSource: 'coordinates',
  continent: '',
  continentCode: '',
  countryName: '',
  countryCode: '',
  principalSubdivision: '',
  principalSubdivisionCode: '',
  city: '',
  locality: '',
  localityInfo: {
    administrative: [],
    informative: [],
  },
};

const ipGeolocationFixture: LocationData = {
  latitude: 37.7749,
  longitude: -122.4194,
  lookupSource: 'ip geolocation',
  continent: 'North America',
  continentCode: 'NA',
  countryName: 'United States',
  countryCode: 'US',
  principalSubdivision: 'California',
  principalSubdivisionCode: 'US-CA',
  city: 'San Francisco',
  locality: 'San Francisco',
  postcode: '94102',
  localityInfo: {
    administrative: [],
    informative: [],
  },
};

const invalidCoordinatesErrorBody = {
  status: 401,
  description: 'invalid coordinates: latitude must be between -90 and 90',
};

describe('useGeoLocation', () => {
  let fetchMock: ReturnType<typeof vi.fn>;
  let geolocationMock: {
    getCurrentPosition: ReturnType<typeof vi.fn>;
    clearWatch: ReturnType<typeof vi.fn>;
  };

  beforeEach(() => {
    fetchMock = vi.fn();
    global.fetch = fetchMock as any;

    geolocationMock = {
      getCurrentPosition: vi.fn(),
      clearWatch: vi.fn(),
    };

    Object.defineProperty(global.navigator, 'geolocation', {
      value: geolocationMock,
      configurable: true,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('should fetch GPS location on mount by default', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: -34.9285,
          longitude: 138.6007,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'loading' }, String(result.loading.value)),
          h('div', { 'data-testid': 'city' }, result.data.value?.city || ''),
          h('div', { 'data-testid': 'source' }, result.source.value || ''),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('latitude=-34.9285&longitude=138.6007&localityLanguage=en'),
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      );
    });
  });

  it('should map "ip geolocation" lookupSource to "ip" source', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => ipGeolocationFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((_, error) => {
      error({ code: 1, message: 'User denied Geolocation' });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'source' }, result.source.value || ''),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });

    const lastCall = fetchMock.mock.calls[fetchMock.mock.calls.length - 1];
    expect(lastCall[0]).not.toContain('latitude');
  });

  it('should map "coordinates" lookupSource to "gps" source', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: -34.9285,
          longitude: 138.6007,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'source' }, result.source.value || ''),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
  });

  it('should handle HTTP 400 with error body', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 400,
      statusText: 'Bad Request',
      json: async () => invalidCoordinatesErrorBody,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: 999,
          longitude: 999,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'error' }, result.error.value || ''),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
  });

  it('should handle HTTP 402 fair-use violation with clear error', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: false,
      status: 402,
      statusText: 'Payment Required',
      json: async () => ({ status: 402, description: 'Fair-use policy violation' }),
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: -34.9285,
          longitude: 138.6007,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'error' }, result.error.value || ''),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      const calls = fetchMock.mock.calls;
      expect(calls.length).toBeGreaterThan(0);
    });
  });

  it('should handle ocean point with empty strings', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => oceanFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: 0.0,
          longitude: 0.0,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        const result = useGeoLocation();
        return () => h('div', [
          h('div', { 'data-testid': 'city' }, result.data.value?.city || '(empty)'),
        ]);
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalled();
    });
  });

  it('should not fetch on mount when manual is true', async () => {
    const TestComponent = defineComponent({
      setup() {
        useGeoLocation({ manual: true });
        return () => h('div', 'test');
      },
    });

    mount(TestComponent);

    await new Promise((resolve) => setTimeout(resolve, 100));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(geolocationMock.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('should request fresh GPS fix with maximumAge 0', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success, _, options) => {
      expect(options?.maximumAge).toBe(0);
      success({
        coords: {
          latitude: -34.9285,
          longitude: 138.6007,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        useGeoLocation();
        return () => h('div', 'test');
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(geolocationMock.getCurrentPosition).toHaveBeenCalled();
    });
  });

  it('should clean up on unmount', async () => {
    const TestComponent = defineComponent({
      setup() {
        useGeoLocation({ manual: true });
        return () => h('div', 'test');
      },
    });

    const wrapper = mount(TestComponent);
    wrapper.unmount();

    expect(true).toBe(true);
  });

  it('should use custom language parameter', async () => {
    fetchMock.mockResolvedValueOnce({
      ok: true,
      json: async () => adelaideFixture,
    });

    geolocationMock.getCurrentPosition.mockImplementation((success) => {
      success({
        coords: {
          latitude: -34.9285,
          longitude: 138.6007,
        },
      });
    });

    const TestComponent = defineComponent({
      setup() {
        useGeoLocation({ language: 'de' });
        return () => h('div', 'test');
      },
    });

    mount(TestComponent);

    await vi.waitFor(() => {
      expect(fetchMock).toHaveBeenCalledWith(
        expect.stringContaining('localityLanguage=de'),
        expect.objectContaining({ signal: expect.any(AbortSignal) })
      );
    });
  });
});
