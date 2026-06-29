interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const SEARCH_TTL_MS = 60 * 60 * 1000;
const REVERSE_TTL_MS = 60 * 60 * 1000;

const searchCache = new Map<string, CacheEntry<any>>();
const reverseCache = new Map<string, CacheEntry<any>>();

const NOMINATIM_BASE = 'https://nominatim.openstreetmap.org';
const USER_AGENT = 'EasyRent/1.0 (contact: support@easyrent.app)';

let lastRequestAt = 0;
const MIN_INTERVAL_MS = 1100;

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const throttle = async () => {
  const now = Date.now();
  const waitMs = lastRequestAt + MIN_INTERVAL_MS - now;
  if (waitMs > 0) await wait(waitMs);
  lastRequestAt = Date.now();
};

const fetchNominatim = async (url: string): Promise<any> => {
  await throttle();
  const res = await fetch(url, {
    headers: {
      'User-Agent': USER_AGENT,
      'Accept': 'application/json',
      'Accept-Language': 'en',
    },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Nominatim returned ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.json();
};

export interface NominatimSearchResult {
  placeId: number;
  displayName: string;
  shortName: string;
  category: string;
  latitude: number;
  longitude: number;
}

const formatSearchResult = (item: any): NominatimSearchResult => {
  const main = item.display_name?.split(',')[0]?.trim() ?? item.name ?? '';
  return {
    placeId: Number(item.place_id),
    displayName: item.display_name ?? main,
    shortName: main,
    category: item.type ?? item.category ?? 'place',
    latitude: parseFloat(item.lat),
    longitude: parseFloat(item.lon),
  };
};

export const searchPlaces = async (query: string, limit = 5): Promise<NominatimSearchResult[]> => {
  const trimmed = query.trim();
  if (trimmed.length < 3) return [];

  const cacheKey = `${trimmed.toLowerCase()}|${limit}`;
  const cached = searchCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const url = `${NOMINATIM_BASE}/search?format=jsonv2&limit=${limit}&addressdetails=0&q=${encodeURIComponent(trimmed)}`;
  const data: any[] = await fetchNominatim(url);
  const results = data.map(formatSearchResult);

  searchCache.set(cacheKey, { value: results, expiresAt: Date.now() + SEARCH_TTL_MS });
  return results;
};

export interface NominatimReverseResult {
  displayName: string;
  latitude: number;
  longitude: number;
  address: {
    street?: string;
    area?: string;
    city?: string;
    district?: string;
  };
}

const roundCoord = (n: number) => Number(n.toFixed(5));

export const reverseGeocode = async (latitude: number, longitude: number): Promise<NominatimReverseResult> => {
  const cacheKey = `${roundCoord(latitude)},${roundCoord(longitude)}`;
  const cached = reverseCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.value;
  }

  const params = new URLSearchParams({
    format: 'jsonv2',
    addressdetails: '1',
    lat: String(latitude),
    lon: String(longitude),
  });
  const url = `${NOMINATIM_BASE}/reverse?${params.toString()}`;
  const payload = await fetchNominatim(url);

  const address = payload?.address ?? {};
  const streetParts = [
    address.house_number,
    address.road || address.pedestrian || address.footway || address.residential || address.path,
  ].filter(Boolean);

  const result: NominatimReverseResult = {
    displayName: payload?.display_name ?? '',
    latitude,
    longitude,
    address: {
      street: streetParts.join(' ') || payload?.display_name?.split(',')?.[0] || '',
      area: address.suburb || address.neighbourhood || address.quarter || address.city_district || address.village || '',
      city: address.city || address.town || address.village || address.municipality || '',
      district: address.state_district || address.county || address.district || address.state || '',
    },
  };

  reverseCache.set(cacheKey, { value: result, expiresAt: Date.now() + REVERSE_TTL_MS });
  return result;
};