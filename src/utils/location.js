import * as Location from 'expo-location';
import AsyncStorage from '@react-native-async-storage/async-storage';

const CACHE_KEY = 'drinkbuddy_last_location';
const CACHE_TTL = 10 * 60 * 1000; // 10 minutes

// Default fallback when user denies location (NYC — can be tuned per region)
export const FALLBACK_LOCATION = { latitude: 40.7128, longitude: -74.0060, isFallback: true };

/**
 * Request permission and fetch current location.
 * Returns { latitude, longitude, accuracy, isFallback? }
 */
export async function getCurrentLocation() {
  try {
    // Try cache first for instant UI
    const cached = await AsyncStorage.getItem(CACHE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed.ts && Date.now() - parsed.ts < CACHE_TTL) {
        // Return cached but still refresh in background
        fetchFresh().catch(() => {});
        return { latitude: parsed.latitude, longitude: parsed.longitude, cached: true };
      }
    }
  } catch {}

  return fetchFresh();
}

async function fetchFresh() {
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status !== 'granted') {
      console.log('[Location] Permission denied — using fallback');
      return { ...FALLBACK_LOCATION };
    }

    const loc = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
      timeInterval: 10000,
    });
    const result = {
      latitude: loc.coords.latitude,
      longitude: loc.coords.longitude,
      accuracy: loc.coords.accuracy,
    };
    AsyncStorage.setItem(CACHE_KEY, JSON.stringify({ ...result, ts: Date.now() })).catch(() => {});
    return result;
  } catch (err) {
    console.log('[Location] Error:', err?.message);
    return { ...FALLBACK_LOCATION };
  }
}

/** Haversine distance in meters */
export function distanceMeters(lat1, lon1, lat2, lon2) {
  const R = 6371e3;
  const toRad = (v) => (v * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

/** Format a meter distance into a friendly string */
export function formatDistance(m) {
  if (m == null) return '—';
  if (m < 1000) return `${Math.round(m)} m`;
  return `${(m / 1000).toFixed(1)} km`;
}
