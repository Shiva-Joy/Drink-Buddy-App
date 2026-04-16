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

// ── Modern Premium Color System (Orange Fitness Theme) ──
export const colors = {
  // Primary: Vibrant Orange
  primary: '#FF9F43',       // Vibrant orange
  primaryDark: '#FF8C1A',   // Deep orange
  primaryLight: '#FFB366',  // Light orange

  bg: {
    primary: '#1A1D29',     // Dark navy background
    secondary: '#252936',   // Secondary dark
    tertiary: '#2F3441',    // Tertiary dark
    dark: '#13151E',        // Darkest (splash/auth)
    darkAlt: '#1F2230',     // Alternative dark
    card: '#252936',        // Card background
    cardDark: '#1F2230',    // Dark cards
    cardLight: '#2F3441',   // Light card alternative
    overlay: 'rgba(0,0,0,0.7)',
    overlayLight: 'rgba(255,159,67,0.15)',
  },

  accent: '#FF9F43',        // Vibrant orange
  accentDark: '#FF8C1A',    // Dark orange
  accentRed: '#EF4444',     // Vibrant red
  accentGold: '#FFB366',    // Light orange

  text: {
    primary: '#FFFFFF',     // Pure white
    primaryLight: '#FFFFFF', // Pure white
    secondary: '#E5E7EB',   // Light gray
    tertiary: '#9CA3AF',    // Medium gray
    muted: '#6B7280',       // Muted gray
  },

  border: {
    light: 'rgba(255,255,255,0.08)',
    medium: 'rgba(255,255,255,0.12)',
    strong: 'rgba(255,159,67,0.40)',
    premium: 'rgba(255,159,67,0.25)',
  },

  error: '#EF4444',
  success: '#10B981',
  warning: '#F59E0B',
  info: '#3B82F6',

  // Gradients
  gradient: {
    primary: ['#FF9F43', '#FF8C1A'],
    accent: ['#FFB366', '#FF9F43'],
    overlay: ['rgba(255,159,67,0.9)', 'rgba(255,140,26,0.9)'],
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

// Modern dark theme shadows with orange glow effects
export const shadows = {
  sm: {
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 3,
  },
  md: {
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.20,
    shadowRadius: 12,
    elevation: 6,
  },
  lg: {
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.25,
    shadowRadius: 20,
    elevation: 10,
  },
  xl: {
    shadowColor: '#FF9F43',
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
