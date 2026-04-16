/**
 * ═══════════════════════════════════════════════
 *  App Theme — Premium Purple/Pink Glassmorphism
 *  Change colors here → entire app updates
 * ═══════════════════════════════════════════════
 */

// ── Core palette ──
export const T = {
  // Primary: soft pink-purple
  primary: '#C084FC',
  primaryLight: '#D8B4FE',
  primaryDark: '#A855F7',
  primaryMuted: 'rgba(192,132,252,0.15)',
  primaryBorder: 'rgba(192,132,252,0.3)',
  primaryGlow: 'rgba(192,132,252,0.4)',

  // Accent: warm pink
  accent: '#F472B6',
  accentLight: '#FBCFE8',
  accentDark: '#EC4899',

  // Backgrounds — deep purple-black
  bg: '#0D0B14',
  bgCard: '#161225',
  bgCardLight: '#1E1735',
  bgElevated: '#231C3D',
  bgGlass: 'rgba(30,23,53,0.7)',
  bgGlassBorder: 'rgba(192,132,252,0.12)',
  bgInput: 'rgba(255,255,255,0.04)',
  bgInputBorder: 'rgba(255,255,255,0.08)',

  // Gradients
  gradientBg: ['#0D0B14', '#12101E', '#0A0814'],
  gradientCard: ['rgba(192,132,252,0.12)', 'rgba(244,114,182,0.08)'],
  gradientHero: ['#C084FC', '#F472B6', '#0D0B14'],
  gradientPrimary: ['#C084FC', '#A855F7'],
  gradientPink: ['#F472B6', '#EC4899'],
  gradientAccent: ['#C084FC', '#F472B6'],
  gradientDark: ['#161225', '#0D0B14'],

  // Text
  text: '#FFFFFF',
  textSecondary: 'rgba(255,255,255,0.7)',
  textMuted: 'rgba(255,255,255,0.45)',
  textDim: 'rgba(255,255,255,0.25)',
  textDisabled: 'rgba(255,255,255,0.15)',

  // Borders
  border: 'rgba(255,255,255,0.06)',
  borderLight: 'rgba(255,255,255,0.1)',
  borderAccent: 'rgba(192,132,252,0.25)',

  // Status colors (kept universally recognizable)
  success: '#10B981',
  successBg: 'rgba(16,185,129,0.12)',
  error: '#EF4444',
  errorBg: 'rgba(239,68,68,0.12)',
  warning: '#F59E0B',
  warningBg: 'rgba(245,158,11,0.12)',
  info: '#3B82F6',
  infoBg: 'rgba(59,130,246,0.12)',

  // Drink zone colors (kept from session screen)
  zoneGreen: '#10B981',
  zoneYellow: '#F59E0B',
  zoneRed: '#EF4444',

  // Glass card style — reusable
  glass: {
    backgroundColor: 'rgba(30,23,53,0.65)',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.12)',
  },

  // Soft card style
  card: {
    backgroundColor: '#161225',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },

  // Button styles
  btnPrimary: {
    backgroundColor: '#C084FC',
  },
  btnPrimaryText: '#0D0B14',
  btnSecondary: {
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  btnSecondaryText: '#C084FC',

  // Shadows
  shadowPrimary: '#C084FC',
  shadowDark: '#000000',
};

// ── Helper: create a glass card style with custom opacity ──
export function glassStyle(opacity = 0.65, borderOpacity = 0.12) {
  return {
    backgroundColor: `rgba(30,23,53,${opacity})`,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: `rgba(192,132,252,${borderOpacity})`,
  };
}

// ── Helper: primary-tinted chip/badge ──
export function chipStyle(selected = false) {
  return {
    backgroundColor: selected ? T.primaryMuted : 'rgba(255,255,255,0.03)',
    borderWidth: 1.5,
    borderColor: selected ? T.primaryBorder : T.border,
    borderRadius: 10,
  };
}
