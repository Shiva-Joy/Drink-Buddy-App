import { Platform } from 'react-native';
import api from './api';

// Detect Expo Go BEFORE loading expo-notifications.
// In SDK 53+, expo-notifications throws as soon as it's imported in Expo Go
// because Android push functionality was removed.
let isExpoGo = false;
try {
  const Constants = require('expo-constants').default;
  isExpoGo = Constants?.executionEnvironment === 'storeClient'
    || Constants?.appOwnership === 'expo';
} catch {}

let Notifications = null;
let Device = null;
if (!isExpoGo) {
  try { Notifications = require('expo-notifications'); } catch (e) {
    console.log('[push] expo-notifications not available:', e?.message);
  }
  try { Device = require('expo-device'); } catch {}
} else {
  console.log('[push] Expo Go detected — skipping expo-notifications (use a dev build for push)');
}

/**
 * Configure how notifications behave when received while the app is open.
 * Called once at app startup (from App.js).
 */
export function configureNotifications() {
  if (!Notifications) return;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,   // Foreground banner (iOS / Android)
      shouldShowList:   true,   // Show in notification center
      shouldPlaySound:  true,
      shouldSetBadge:   true,
    }),
  });

  if (Platform.OS === 'android') {
    // Two channels — calls override quiet hours (importance MAX)
    Notifications.setNotificationChannelAsync('messages', {
      name: 'Messages',
      description: 'New chat messages',
      importance: Notifications.AndroidImportance.HIGH,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 250, 250, 250],
      lightColor: '#FF5C00',
      enableLights: true,
      showBadge: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
    }).catch((e) => console.warn('[push] channel messages:', e?.message));

    Notifications.setNotificationChannelAsync('calls', {
      name: 'Calls',
      description: 'Incoming voice and video calls',
      importance: Notifications.AndroidImportance.MAX,
      sound: 'default',
      enableVibrate: true,
      vibrationPattern: [0, 500, 200, 500, 200, 500],
      lightColor: '#22C55E',
      enableLights: true,
      showBadge: true,
      bypassDnd: true,
      lockscreenVisibility: Notifications.AndroidNotificationVisibility?.PUBLIC ?? 1,
    }).catch((e) => console.warn('[push] channel calls:', e?.message));
  }
}

/**
 * Ask the OS for notification permission and return an Expo push token.
 * Returns null if denied / on simulator / module missing.
 */
export async function getExpoPushToken() {
  if (!Notifications) {
    console.warn('[push] expo-notifications not installed');
    return null;
  }
  if (Device && !Device.isDevice) {
    console.warn('[push] Push only works on physical devices');
    return null;
  }
  try {
    // Android 13+ explicitly requires POST_NOTIFICATIONS permission. Check first.
    const { status: existing } = await Notifications.getPermissionsAsync();
    let status = existing;
    if (status !== 'granted') {
      console.log('[push] requesting permission, current:', status);
      const ask = await Notifications.requestPermissionsAsync({
        ios: {
          allowAlert: true,
          allowBadge: true,
          allowSound: true,
          allowAnnouncements: true,
          allowProvisional: false,
        },
        android: {},
      });
      status = ask.status;
    }
    if (status !== 'granted') {
      console.warn('[push] permission denied (status:', status + ')');
      return null;
    }

    // Resolve EAS projectId from app config (added when running via EAS / expo run:android)
    let projectId;
    try {
      const Constants = require('expo-constants').default;
      projectId = Constants?.expoConfig?.extra?.eas?.projectId
        || Constants?.easConfig?.projectId;
    } catch {}

    if (!projectId) console.warn('[push] no EAS projectId — token may fail');

    const tokenObj = await Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined);
    const token = tokenObj?.data || null;
    if (token) console.log('[push] got token:', token.slice(0, 30) + '...');
    return token;
  } catch (err) {
    console.warn('[push] getExpoPushToken error:', err?.message);
    return null;
  }
}

/**
 * Register the device with our backend. Safe to call repeatedly.
 * Retries once on failure (network race after login).
 */
export async function registerForPush() {
  const token = await getExpoPushToken();
  if (!token) {
    console.warn('[push] no token to register');
    return null;
  }
  const send = async () => {
    return api.request('/push/register', {
      method: 'POST',
      body: { token, platform: Platform.OS },
      auth: true,
    });
  };
  try {
    await send();
    console.log('[push] registered ✓');
    return token;
  } catch (err) {
    console.warn('[push] first register attempt failed:', err?.message, '— retrying in 3s');
    try {
      await new Promise(r => setTimeout(r, 3000));
      await send();
      console.log('[push] registered ✓ (retry)');
      return token;
    } catch (err2) {
      console.warn('[push] register failed after retry:', err2?.message);
      return null;
    }
  }
}

/**
 * Send a test push to the current user via the backend.
 * Useful to verify FCM credentials are wired up correctly on Expo.
 * Returns true on success, false otherwise.
 */
export async function sendTestPush() {
  try {
    const res = await api.request('/push/test', { method: 'POST', auth: true });
    console.log('[push] test result:', res);
    return res?.success !== false;
  } catch (err) {
    console.warn('[push] test failed:', err?.message);
    return false;
  }
}

/**
 * Subscribe to incoming notifications + tap events.
 * `onTap(data)` fires when the user opens a notification from the tray.
 * Returns an unsubscribe function.
 */
export function subscribeToNotifications({ onReceive, onTap } = {}) {
  if (!Notifications) return () => {};
  const subs = [];

  if (typeof onReceive === 'function') {
    subs.push(Notifications.addNotificationReceivedListener((n) => {
      onReceive(n?.request?.content?.data || {});
    }));
  }
  if (typeof onTap === 'function') {
    subs.push(Notifications.addNotificationResponseReceivedListener((res) => {
      onTap(res?.notification?.request?.content?.data || {});
    }));
  }

  return () => subs.forEach(s => s?.remove?.());
}
