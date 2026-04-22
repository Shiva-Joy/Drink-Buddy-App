/**
 * Design System Hook
 * Provides access to all design properties from the active theme
 * Replaces hardcoded values with dynamic values from backend
 */

import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { Platform } from 'react-native';

export const useDesignSystem = () => {
  const { theme } = useContext(AuthContext);
  
  // Fallback to defaults if theme not loaded
  const colors = theme?.colors || {
    bg: '#0F1118',
    bgCard: '#1A1D29',
    bgCardAlt: '#252A36',
    primary: '#FF9F43',
    primaryLight: '#FFB86C',
    accent: '#FF9F43',
    text: '#FFFFFF',
    textSecondary: 'rgba(255,255,255,0.7)',
    textMuted: 'rgba(255,255,255,0.45)',
    border: 'rgba(255,255,255,0.1)',
    success: '#10B981',
    error: '#EF4444',
    warning: '#F59E0B',
    info: '#3B82F6',
    iconColor: '#FF9F43',
  };
  
  const card = {
    borderRadius: theme?.card?.borderRadius || 16,
    padding: theme?.card?.padding || 16,
    margin: theme?.card?.margin || 8,
    backgroundColor: theme?.card?.bgColor || '#1A1D29',
    borderColor: theme?.card?.borderColor || 'rgba(255,255,255,0.08)',
    borderWidth: theme?.card?.borderWidth || 1,
    shadowColor: theme?.card?.shadowColor || '#FF9F43',
    shadowOpacity: theme?.card?.shadowOpacity || 0.15,
    // Additional properties from backend
    hasGradient: theme?.card?.hasGradient || false,
    gradientAngle: theme?.card?.gradientAngle || 135,
    gradientColors: theme?.card?.gradientColors || [],
    blur: theme?.card?.blur || false,
    blurAmount: theme?.card?.blurAmount || 10,
    neumorphic: theme?.card?.neumorphic || false,
    shadowLight: theme?.card?.shadowLight || 'rgba(255,255,255,0.1)',
    shadowDark: theme?.card?.shadowDark || 'rgba(0,0,0,0.5)',
    hasTopAccent: theme?.card?.hasTopAccent || false,
    accentHeight: theme?.card?.accentHeight || 4,
    accentColor: theme?.card?.accentColor || '#FF9F43',
    neonGlow: theme?.card?.neonGlow || false,
    glowColor: theme?.card?.glowColor || 'rgba(255,159,67,0.5)',
    glowIntensity: theme?.card?.glowIntensity || 'medium',
    hasCornerCut: theme?.card?.hasCornerCut || false,
    cornerCutSize: theme?.card?.cornerCutSize || 12,
  };
  
  const typography = {
    fontFamily: theme?.typography?.fontFamily || 'Poppins',
    baseSize: theme?.typography?.baseSize || 14,
    headingSize: theme?.typography?.headingSize || 24,
    fontWeight: theme?.typography?.fontWeight || '700',
    letterSpacing: theme?.typography?.letterSpacing || 0,
    lineHeight: theme?.typography?.lineHeight || 1.4,
    headingWeight: theme?.typography?.headingWeight || '800',
    bodyWeight: theme?.typography?.bodyWeight || '600',
    uppercase: theme?.typography?.uppercase || false,
    techStyle: theme?.typography?.techStyle || false,
    rounded: theme?.typography?.rounded || false,
  };
  
  const design = {
    density: theme?.design?.density || 'cozy',
    shape: theme?.design?.shape || 'soft',
    shadow: theme?.design?.shadow || 'medium',
    cardStyle: theme?.design?.cardStyle || 'elevated',
    headerStyle: theme?.design?.headerStyle || 'minimal',
    iconSize: theme?.design?.iconSize || 20,
    spacing: theme?.design?.spacing || 16,
    buttonStyle: theme?.design?.buttonStyle || 'solid',
    animationStyle: theme?.design?.animationStyle || 'smooth',
    cornerStyle: theme?.design?.cornerStyle || 'rounded',
    hasBlur: theme?.design?.hasBlur || false,
    grid: theme?.design?.grid || false,
    soft: theme?.design?.soft || false,
    neon: theme?.design?.neon || false,
    scanlines: theme?.design?.scanlines || false,
  };
  
  const header = {
    height: theme?.header?.height || 64,
    bgColor: theme?.header?.bgColor || '#0F1118',
    textColor: theme?.header?.textColor || '#FFFFFF',
    gradient: theme?.header?.gradient || false,
    gradientColors: theme?.header?.gradientColors || ['#0F1118', '#1A1D29'],
    blur: theme?.header?.blur || false,
    blurAmount: theme?.header?.blurAmount || 10,
    overlay: theme?.header?.overlay || false,
    floating: theme?.header?.floating || false,
    borderRadius: theme?.header?.borderRadius || 0,
    borderBottom: theme?.header?.borderBottom || false,
    borderColor: theme?.header?.borderColor || 'rgba(255,255,255,0.1)',
    borderWidth: theme?.header?.borderWidth || 1,
    embossed: theme?.header?.embossed || false,
    innerShadow: theme?.header?.innerShadow || false,
    neonBorder: theme?.header?.neonBorder || false,
    glowIntensity: theme?.header?.glowIntensity || 'medium',
    scanline: theme?.header?.scanline || false,
  };
  
  const bottomNav = {
    height: theme?.bottomNav?.height || 70,
    bgColor: theme?.bottomNav?.bgColor || '#0F1118',
    activeIconColor: theme?.bottomNav?.activeIconColor || '#FF9F43',
    inactiveIconColor: theme?.bottomNav?.inactiveIconColor || 'rgba(255,255,255,0.45)',
    borderColor: theme?.bottomNav?.borderColor || 'rgba(255,255,255,0.08)',
    blur: theme?.bottomNav?.blur || false,
    blurAmount: theme?.bottomNav?.blurAmount || 10,
    floating: theme?.bottomNav?.floating || false,
    margin: theme?.bottomNav?.margin || 0,
    borderRadius: theme?.bottomNav?.borderRadius || 0,
    borderTop: theme?.bottomNav?.borderTop || false,
    borderWidth: theme?.bottomNav?.borderWidth || 1,
    neumorphic: theme?.bottomNav?.neumorphic || false,
    embossed: theme?.bottomNav?.embossed || false,
    neonGlow: theme?.bottomNav?.neonGlow || false,
  };
  
  return {
    colors,
    card,
    typography,
    design,
    header,
    bottomNav,
    theme, // Full theme object for advanced use
  };
};

/**
 * Shadow utility function
 * Returns shadow styles based on shadow type
 */
export const getShadowStyle = (shadowType, accentColor = '#FF9F43') => {
  switch (shadowType) {
    case 'none':
      return {};
    
    case 'soft':
      return Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.1,
          shadowRadius: 4,
        },
        android: { elevation: 2 },
        default: {},
      });
    
    case 'medium':
      return Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
        },
        android: { elevation: 4 },
        default: {},
      });
    
    case 'glow':
    case 'glowSoft':
    case 'coloredGlow':
      return Platform.select({
        ios: {
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.3,
          shadowRadius: 12,
        },
        android: { elevation: 6 },
        default: {},
      });
    
    case 'heavy':
      return Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.25,
          shadowRadius: 16,
        },
        android: { elevation: 8 },
        default: {},
      });
    
    case 'neumorphic':
      return Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 4, height: 4 },
          shadowOpacity: 0.2,
          shadowRadius: 8,
        },
        android: { elevation: 3 },
        default: {},
      });
    
    case 'neonGlow':
      return Platform.select({
        ios: {
          shadowColor: accentColor,
          shadowOffset: { width: 0, height: 0 },
          shadowOpacity: 0.6,
          shadowRadius: 16,
        },
        android: { elevation: 10 },
        default: {},
      });
    
    default:
      return Platform.select({
        ios: {
          shadowColor: '#000',
          shadowOffset: { width: 0, height: 4 },
          shadowOpacity: 0.15,
          shadowRadius: 8,
        },
        android: { elevation: 4 },
        default: {},
      });
  }
};

/**
 * Neumorphic shadow utility
 * Returns dual shadows for neumorphic effect
 */
export const getNeumorphicShadow = (lightColor = 'rgba(255,255,255,0.1)', darkColor = 'rgba(0,0,0,0.5)') => {
  return Platform.select({
    ios: {
      shadowColor: darkColor,
      shadowOffset: { width: 4, height: 4 },
      shadowOpacity: 1,
      shadowRadius: 8,
    },
    android: { elevation: 3 },
    default: {},
  });
};

/**
 * Get spacing value based on density
 */
export const getSpacing = (design) => {
  const density = design?.density || 'cozy';
  switch (density) {
    case 'ultraCompact':
    case 'compact':
      return 12;
    case 'cozy':
      return 16;
    case 'spacious':
      return 20;
    case 'extraSpacious':
      return 24;
    case 'dynamic':
      return 18;
    default:
      return 16;
  }
};

/**
 * Get icon size based on design
 */
export const getIconSize = (design) => {
  return design?.iconSize || 20;
};
