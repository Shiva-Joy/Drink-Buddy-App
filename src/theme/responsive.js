import { Dimensions, Platform } from 'react-native';

const { width: screenWidth, height: screenHeight } = Dimensions.get('window');

const isTablet = screenWidth > 600;
const isLandscape = screenWidth > screenHeight;

const baseWidth = 375;
let scaleWidth = screenWidth / baseWidth;

if (isTablet) {
  scaleWidth = Math.min(scaleWidth, 1.3);
}

export const responsiveSize = (baseSize) => {
  return Math.round(baseSize * scaleWidth);
};

export const responsivePadding = (basePadding) => {
  const scaled = Math.round(basePadding * scaleWidth);
  const maxPadding = basePadding * 1.4;
  return Math.min(scaled, maxPadding);
};

export const responsiveFontSize = (baseFontSize) => {
  const scaled = baseFontSize * scaleWidth;
  const maxSize = baseFontSize * 1.3;
  return Math.round(Math.min(scaled, maxSize));
};

// Unified spacing scale (4px base)
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  '2xl': 32,
  '3xl': 40,
  '4xl': 48,
};

// Unified font sizes
export const fontSize = {
  xs: 10,
  sm: 11,
  base: 12,
  md: 13,
  lg: 14,
  xl: 16,
  '2xl': 18,
  '3xl': 20,
  '4xl': 26,
  '5xl': 32,
  '6xl': 40,
};

// ── Premium Purple/Pink Glassmorphism Color System ──
export const colors = {
  // Primary: Soft pink-purple
  primary: '#C084FC',
  primaryDark: '#A855F7',
  primaryLight: '#D8B4FE',

  bg: {
    primary: '#0D0B14',     // Deep purple-black
    secondary: '#161225',   // Card bg
    tertiary: '#1E1735',    // Lighter card
    dark: '#0A0814',        // Darkest
    darkAlt: '#12101E',     // Alt dark
    card: '#161225',        // Card background
    cardDark: '#12101E',    // Dark cards
    cardLight: '#1E1735',   // Light card
    overlay: 'rgba(0,0,0,0.7)',
    overlayLight: 'rgba(192,132,252,0.15)',
  },

  accent: '#F472B6',        // Warm pink
  accentDark: '#EC4899',    // Deep pink
  accentRed: '#EF4444',     // Red
  accentGold: '#D8B4FE',    // Light purple

  text: {
    primary: '#FFFFFF',
    primaryLight: '#FFFFFF',
    secondary: '#E5E7EB',
    tertiary: '#9CA3AF',
    muted: '#6B7280',
  },

  border: {
    light: 'rgba(255,255,255,0.06)',
    medium: 'rgba(255,255,255,0.1)',
    strong: 'rgba(192,132,252,0.40)',
    premium: 'rgba(192,132,252,0.25)',
  },

  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Gradients
  gradient: {
    primary: ['#C084FC', '#A855F7'],
    accent: ['#D8B4FE', '#C084FC'],
    overlay: ['rgba(192,132,252,0.9)', 'rgba(168,85,247,0.9)'],
  },
};

// Border radius scale
export const borderRadius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  '2xl': 24,
  '3xl': 28,
  round: 999,
};

// Modern dark theme shadows with purple glow effects
export const shadows = {
  sm: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.20,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  xl: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.30,
    shadowRadius: 30,
    elevation: 15,
  },
};

export const ResponsiveStyles = {
  screenWidth,
  screenHeight,
  isTablet,
  isLandscape,
  scaleWidth,
  spacing,
  fontSize,
  colors,
  borderRadius,
  shadows,
  paddingHorizontal: 16,
  paddingVertical: 12,
  headerHeight: 56,
  tabBarHeight: 56,
  safeAreaPadding: Platform.OS === 'ios' ? 32 : 16,
};

export default ResponsiveStyles;
