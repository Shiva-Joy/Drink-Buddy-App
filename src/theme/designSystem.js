/**
 * Design System - Centralized design tokens and components
 * Single source of truth for all design elements
 */

import { rs, rf, rp } from '../utils/responsive';

/* ═══════════════════════════════════════
   COLORS
   ═══════════════════════════════════════ */
export const DS_COLORS = {
  // Primary
  primary: {
    main: '#FF9F43',
    light: 'rgba(255,159,67,0.15)',
    dark: '#E88A2E',
  },
  
  // Background
  background: {
    primary: '#1A1D29',
    secondary: 'rgba(37,41,54,0.9)',
    tertiary: 'rgba(37,41,54,0.6)',
  },
  
  // Text
  text: {
    primary: '#FFFFFF',
    secondary: 'rgba(255,255,255,0.7)',
    tertiary: 'rgba(255,255,255,0.5)',
    disabled: 'rgba(255,255,255,0.3)',
  },
  
  // Borders
  border: {
    primary: 'rgba(255,255,255,0.1)',
    secondary: 'rgba(255,255,255,0.08)',
    accent: 'rgba(255,159,67,0.3)',
  },
  
  // Status
  status: {
    success: '#22C55E',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
  },
  
  // Overlays
  overlay: {
    dark: 'rgba(0,0,0,0.5)',
    light: 'rgba(0,0,0,0.3)',
  },
};

/* ═══════════════════════════════════════
   TYPOGRAPHY
   ═══════════════════════════════════════ */
export const DS_TYPOGRAPHY = {
  // Font Sizes
  fontSize: {
    xs: rf(10),
    sm: rf(12),
    md: rf(14),
    lg: rf(16),
    xl: rf(18),
    xxl: rf(24),
  },
  
  // Font Weights
  fontWeight: {
    light: '400',
    regular: '500',
    medium: '600',
    semibold: '600',
    bold: '700',
    extrabold: '800',
    black: '900',
  },
};

/* ═══════════════════════════════════════
   SPACING
   ═══════════════════════════════════════ */
export const DS_SPACING = {
  xs: rp(4),
  sm: rp(8),
  md: rp(12),
  lg: rp(16),
  xl: rp(20),
  xxl: rp(24),
  xxxl: rp(32),
};

/* ═══════════════════════════════════════
   SIZES
   ═══════════════════════════════════════ */
export const DS_SIZES = {
  // Buttons
  button: {
    sm: rs(36),
    md: rs(44),
    lg: rs(52),
  },
  
  // Icons
  icon: {
    xs: rs(12),
    sm: rs(16),
    md: rs(20),
    lg: rs(24),
    xl: rs(32),
  },
  
  // Avatars
  avatar: {
    sm: rs(32),
    md: rs(44),
    lg: rs(64),
    xl: rs(96),
  },
  
  // Header
  header: {
    height: rs(56),
  },
  
  // Border Radius
  borderRadius: {
    sm: rs(8),
    md: rs(12),
    lg: rs(16),
    xl: rs(20),
    full: rs(999),
  },
  
  // Border Width
  borderWidth: {
    thin: 1,
    medium: 1.5,
    thick: 2,
  },
};

/* ═══════════════════════════════════════
   SHADOWS
   ═══════════════════════════════════════ */
export const DS_SHADOWS = {
  small: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.1,
    shadowRadius: rs(4),
    elevation: 2,
  },
  medium: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.15,
    shadowRadius: rs(8),
    elevation: 4,
  },
  large: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.2,
    shadowRadius: rs(12),
    elevation: 6,
  },
};
