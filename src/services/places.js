import AsyncStorage from '@react-native-async-storage/async-storage';

// Uses the same backend base URL as services/api.js
const BASE = 'https://drink-buddy-b.onrender.com/api';

async function authedFetch(path, options = {}) {
  const token = await AsyncStorage.getItem('drinkbuddy_token');
  const res = await fetch(`${BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    },
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.message || 'Request failed');
  return data;
}

/**
 * Fetch nearby bars/restaurants/cafes via backend proxy.
 * @param {{latitude:number,longitude:number}} coords
 * @param {{radius?:number, types?:string[]}} opts
 */
export async function fetchNearbyPlaces(coords, opts = {}) {
  const { radius = 2500, types } = opts;
  const qs = new URLSearchParams({
    lat: String(coords.latitude),
    lng: String(coords.longitude),
    radius: String(radius),
  });
  if (types?.length) qs.set('type', types.join(','));

  const cacheKey = `places_${Math.round(coords.latitude * 1000)}_${Math.round(coords.longitude * 1000)}_${radius}_${types?.join(',') || 'all'}`;
  try {
    const res = await authedFetch(`/places/nearby?${qs}`);
    AsyncStorage.setItem(cacheKey, JSON.stringify({ ts: Date.now(), data: res.data })).catch(() => {});
    return res.data;
  } catch (err) {
    // Offline fallback — return cached if we have any
    const cached = await AsyncStorage.getItem(cacheKey);
    if (cached) {
      try { return JSON.parse(cached).data; } catch {}
    }
    throw err;
  }
}

/** Fetch detailed info about a single place */
export async function fetchPlaceDetails(placeId) {
  const res = await authedFetch(`/places/details/${placeId}`);
  return res.data;
}

export default { fetchNearbyPlaces, fetchPlaceDetails };
