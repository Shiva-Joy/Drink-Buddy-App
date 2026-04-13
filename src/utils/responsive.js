import { Dimensions, Platform, PixelRatio, StatusBar } from 'react-native';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const BASE_W = 390;

const wScale = SCREEN_W / BASE_W;

// Device detection
export const isSmallDevice = SCREEN_W < 360;
export const isMediumDevice = SCREEN_W >= 360 && SCREEN_W < 400;
export const isLargeDevice = SCREEN_W >= 400 && SCREEN_W < 600;
export const isTablet = SCREEN_W >= 600;
export const screenW = SCREEN_W;
export const screenH = SCREEN_H;

// Width percentage
export const wp = (pct) => Math.round((pct / 100) * SCREEN_W);

// Height percentage
export const hp = (pct) => Math.round((pct / 100) * SCREEN_H);

// Responsive size (capped for small/tablet)
export const rs = (size) => {
  const n = size * wScale;
  if (isTablet) return Math.round(Math.min(n, size * 1.3));
  if (isSmallDevice) return Math.round(Math.max(n, size * 0.82));
  return Math.round(n);
};

// Responsive font (conservative)
export const rf = (size) => {
  const n = size * Math.min(wScale, 1.2);
  if (isSmallDevice) return Math.round(Math.max(n, size * 0.88));
  if (isTablet) return Math.round(Math.min(n, size * 1.15));
  return Math.round(PixelRatio.roundToNearestPixel(n));
};

// Responsive padding
export const rp = (size) => {
  const n = size * wScale;
  if (isTablet) return Math.round(Math.min(n, size * 1.4));
  if (isSmallDevice) return Math.round(Math.max(n, size * 0.78));
  return Math.round(n);
};

// Safe area — works on ALL devices
const ANDROID_STATUS_BAR = StatusBar.currentHeight || 24;

export const safeTop = Platform.select({
  ios: SCREEN_H >= 812 ? 50 : 20,
  android: ANDROID_STATUS_BAR + 8,
  default: 16,
});

export const safeBottom = Platform.select({
  ios: SCREEN_H >= 812 ? 34 : 10,
  android: isSmallDevice ? 12 : 20,
  default: 0,
});

// Bottom tab height
export const tabBarHeight = Platform.select({
  ios: SCREEN_H >= 812 ? 88 : 64,
  android: isSmallDevice ? 60 : 72,
  default: 60,
});

// Max bubble width for chat
export const maxBubbleW = Math.min(SCREEN_W * 0.78, isSmallDevice ? 260 : 340);

// Max content width (tablets)
export const maxContentWidth = isTablet ? 500 : SCREEN_W;

// Preset sizes
export const sizes = {
  paddingXS: rp(4), paddingSM: rp(8), paddingMD: rp(12),
  paddingLG: rp(16), paddingXL: rp(20), padding2XL: rp(24),

  fontXS: rf(10), fontSM: rf(11), fontBase: rf(13), fontMD: rf(14),
  fontLG: rf(16), fontXL: rf(18), font2XL: rf(20), font3XL: rf(24),
  font4XL: rf(28), font5XL: rf(32),

  iconSM: rs(16), iconMD: rs(20), iconLG: rs(24), iconXL: rs(28),

  radiusSM: rs(8), radiusMD: rs(12), radiusLG: rs(16),
  radiusXL: rs(20), radiusFull: 999,

  avatarSM: rs(32), avatarMD: rs(44), avatarLG: rs(56),
  avatarXL: rs(80), avatar2XL: rs(120),

  buttonSM: rs(36), buttonMD: rs(44), buttonLG: rs(52),
  headerHeight: rs(56), tabBarHeight: tabBarHeight,
};

export default {
  wp, hp, rs, rf, rp,
  safeTop, safeBottom, tabBarHeight,
  maxBubbleW, maxContentWidth,
  isSmallDevice, isMediumDevice, isLargeDevice, isTablet,
  screenW, screenH, sizes,
};
