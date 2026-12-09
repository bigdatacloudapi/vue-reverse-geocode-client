# @bigdatacloudapi/vue-reverse-geocode-client

**Vue composable for free reverse geocoding — get city, country, and locality from GPS coordinates with automatic IP geolocation fallback. No API key needed.**

[![npm](https://img.shields.io/npm/v/@bigdatacloudapi/vue-reverse-geocode-client)](https://www.npmjs.com/package/@bigdatacloudapi/vue-reverse-geocode-client)
[![license](https://img.shields.io/npm/l/@bigdatacloudapi/vue-reverse-geocode-client)](https://github.com/bigdatacloudapi/vue-reverse-geocode-client/blob/main/LICENSE)

**Client-side only.** They resolve the current device's real-time GPS location only. For server-side geocoding or working with existing coordinates, use the [BigDataCloud Reverse Geocoding API](https://www.bigdatacloud.com/docs/reverse-geocoding/reverse-geocode-to-city-api) with an API key and [SDKs](https://www.bigdatacloud.com/docs/sdks).

---

## Install

```bash
npm install @bigdatacloudapi/vue-reverse-geocode-client
```

## Quick Start

```vue
<script setup>
import { useGeoLocation } from '@bigdatacloudapi/vue-reverse-geocode-client';

const { data, loading, error, source } = useGeoLocation();
</script>

<template>
  <p v-if="loading">Detecting location...</p>
  <p v-else-if="error">Error: {{ error }}</p>
  <div v-else>
    <h1>📍 {{ data?.city }}, {{ data?.countryName }}</h1>
    <p>Detected via: {{ source }}</p>
  </div>
</template>
```

That's it. No API key, no configuration, no backend required.

---

## How It Works

1. **GPS first** — requests the browser's Geolocation API (`enableHighAccuracy: true`, `maximumAge: 0`)
2. **IP fallback** — if the user denies GPS or it's unavailable, the API automatically geolocates by IP address
3. **Reverse geocode** — coordinates (or IP) are resolved to a full locality via [BigDataCloud's free API](https://www.bigdatacloud.com/docs/api/free-reverse-geocode-to-city-api)

No server-side proxy needed — the API is called directly from the browser.

---

## API

### `useGeoLocation(options?)`

The main composable. Call it in `<script setup>` or inside `setup()`.

#### Options

| Option | Type | Default | Description |
|---|---|---|---|
| `language` | `string` | `'en'` | Locality language code (e.g. `'en'`, `'de'`, `'zh'`) |
| `manual` | `boolean` | `false` | If `true`, don't fetch on mount — call `refresh()` manually |
| `timeout` | `number` | `10000` | GPS timeout in milliseconds |

#### Returns

| Property | Type | Description |
|---|---|---|
| `data` | `Ref<LocationData \| null>` | The full location response |
| `loading` | `Ref<boolean>` | `true` while fetching |
| `error` | `Ref<string \| null>` | Error message, if any |
| `source` | `Ref<'gps' \| 'ip' \| null>` | How the location was detected |
| `refresh` | `() => void` | Re-trigger the location lookup |

### `LocationData`

```ts
interface LocationData {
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
```

---

## Examples

### Multi-language

```vue
<script setup>
import { useGeoLocation } from '@bigdatacloudapi/vue-reverse-geocode-client';

// Get locality names in German
const { data, loading } = useGeoLocation({ language: 'de' });
</script>
```

### Manual trigger

```vue
<script setup>
import { useGeoLocation } from '@bigdatacloudapi/vue-reverse-geocode-client';

const { data, loading, refresh } = useGeoLocation({ manual: true });
</script>

<template>
  <button @click="refresh" :disabled="loading">
    {{ loading ? 'Detecting...' : 'Detect my location' }}
  </button>
  <p v-if="data">{{ data.city }}, {{ data.countryName }}</p>
</template>
```

### Nuxt 3

Works out of the box in Nuxt 3 — no plugins or special configuration needed. Just import and use:

```vue
<!-- pages/index.vue -->
<script setup>
import { useGeoLocation } from '@bigdatacloudapi/vue-reverse-geocode-client';

const { data, loading, error, source } = useGeoLocation();
</script>

<template>
  <div>
    <p v-if="loading">Detecting location...</p>
    <p v-else-if="error">{{ error }}</p>
    <div v-else-if="data">
      <h1>{{ data.city }}, {{ data.countryName }}</h1>
      <p>{{ data.continent }} · {{ data.principalSubdivision }}</p>
      <p>Source: {{ source }}</p>
    </div>
  </div>
</template>
```

> **Note:** Since this composable uses `navigator.geolocation`, it only runs client-side. During SSR, `data` will be `null` and `loading` will be `false` until the component hydrates in the browser.

---

## Error Handling

Always handle potential errors:

```vue
<script setup>
import { useGeoLocation } from '@bigdatacloudapi/vue-reverse-geocode-client';

const { data, loading, error, refresh } = useGeoLocation();
</script>

<template>
  <div>
    <p v-if="loading">Detecting location...</p>
    <p v-else-if="error" class="error">
      Error: {{ error }}
      <button @click="refresh">Try again</button>
    </p>
    <div v-else-if="data">
      <h1>{{ data.city }}, {{ data.countryName }}</h1>
    </div>
  </div>
</template>
```

**HTTP 402 errors** indicate a fair-use policy violation (e.g., automated requests, cached coordinates).

---

## Privacy

Requests to this free endpoint carry no API key, so BigDataCloud cannot link them to any app, website or person. BigDataCloud does not log requests in full; it keeps only limited samples of request data for service monitoring and abuse prevention. See the [BigDataCloud Privacy and Cookie Policy](https://www.bigdatacloud.com/privacy-and-cookie-policy).

The library itself does not log or store coordinates on the device.

---

## Fair Use Policy

They resolve the current device's real-time GPS location only. See the [Fair Use Policy for Free Client-Side APIs](https://www.bigdatacloud.com/docs/article/fair-use-policy-for-free-client-side-reverse-geocoding-api).

This library is for client-side use only. Key rules:

- **Real-time coordinates only** — only fresh GPS/Wi-Fi coordinates obtained at the moment of the call (`maximumAge: 0`). Do not cache or persist coordinates.
- **Current device only** — requests must originate from the device being located, not from a server or automated script.
- **User consent required** — obtain coordinates via platform geolocation APIs with the user's permission. If permission is denied or unavailable, the API automatically falls back to IP geolocation.

Violations may result in **HTTP 402 errors and temporary IP bans** that can be reviewed.

For server-side geocoding or working with existing coordinates, use the [BigDataCloud Reverse Geocoding API](https://www.bigdatacloud.com/docs/reverse-geocoding/reverse-geocode-to-city-api) with an API key (includes 50,000 free queries per month) and [SDKs](https://www.bigdatacloud.com/docs/sdks).

---

## Related

- **[BigDataCloud APIs](https://www.bigdatacloud.com)** — IP geolocation, server-side reverse geocoding, and more
- **[SDKs](https://www.bigdatacloud.com/docs/sdks)** — server-side SDKs for multiple languages
- **[@bigdatacloudapi/react-reverse-geocode-client](https://www.npmjs.com/package/@bigdatacloudapi/react-reverse-geocode-client)** — React version of this package

---

## License

MIT © [BigDataCloud Pty Ltd](https://www.bigdatacloud.com)
