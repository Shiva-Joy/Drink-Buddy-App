/**
 * Design System Button Component
 * Consistent button styling across all screens
 * Now uses dynamic design system from backend theme
 */

import React from 'react';
import { TouchableOpacity, View, ActivityIndicator } from 'react-native';
import { Text } from 'tamagui';
import { useDesignSystem, getShadowStyle, getSpacing } from '../hooks/useDesignSystem';

export default function DSButton({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, ghost
  size = 'medium',     // small, medium, large
  icon: Icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
}) {
  const { colors, card, design, typography } = useDesignSystem();
  const spacing = getSpacing(design);
  
  const getButtonStyle = () => {
    const baseStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: card.borderRadius,
      paddingHorizontal: spacing,
    };
    
    // Size
    if (size === 'small') {
      baseStyle.height = 36;
      baseStyle.paddingHorizontal = spacing * 0.75;
    } else if (size === 'large') {
      baseStyle.height = 52;
      baseStyle.paddingHorizontal = spacing * 1.25;
    } else {
      baseStyle.height = 44;
    }
    
    // Variant
    if (variant === 'primary') {
      baseStyle.backgroundColor = colors.primary;
      Object.assign(baseStyle, getShadowStyle(design.shadow, colors.primary));
    } else if (variant === 'secondary') {
      baseStyle.backgroundColor = colors.bgCard;
      baseStyle.borderWidth = card.borderWidth;
      baseStyle.borderColor = card.borderColor;
    } else if (variant === 'outline') {
      baseStyle.backgroundColor = 'transparent';
      baseStyle.borderWidth = card.borderWidth * 1.5;
      baseStyle.borderColor = colors.primary;
    } else if (variant === 'ghost') {
      baseStyle.backgroundColor = 'transparent';
    }
    
    // Disabled
    if (disabled) {
      baseStyle.opacity = 0.5;
    }
    
    // Full width
    if (fullWidth) {
      baseStyle.width = '100%';
    }
    
    // Apply button style from design system
    if (design.buttonStyle === 'gradient' && variant === 'primary') {
      // Gradient buttons would need LinearGradient component
      baseStyle.backgroundColor = colors.primary;
    } else if (design.buttonStyle === 'glass' && variant === 'primary') {
      baseStyle.backgroundColor = `${colors.primary}40`;
      baseStyle.borderWidth = 1;
      baseStyle.borderColor = `${colors.primary}60`;
    } else if (design.buttonStyle === 'neumorphic') {
      Object.assign(baseStyle, getShadowStyle('neumorphic', colors.primary));
    } else if (design.buttonStyle === 'neon') {
      baseStyle.borderWidth = 2;
      baseStyle.borderColor = colors.primary;
      Object.assign(baseStyle, getShadowStyle('neonGlow', colors.primary));
    }
    
    return baseStyle;
  };

  const getTextColor = () => {
    if (disabled) return colors.textMuted;
    if (variant === 'outline' || variant === 'ghost') return colors.primary;
    return colors.text;
  };

  const getIconSize = () => {
    if (size === 'small') return design.iconSize * 0.8;
    if (size === 'large') return design.iconSize * 1.2;
    return design.iconSize;
  };

  const getFontSize = () => {
    if (size === 'small') return typography.baseSize * 0.85;
    if (size === 'large') return typography.baseSize * 1.15;
    return typography.baseSize;
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={onPress}
      disabled={disabled || loading}
      style={style}
    >
      <View style={getButtonStyle()}>
        {loading ? (
          <ActivityIndicator color={getTextColor()} size="small" />
        ) : (
          <>
            {Icon && typeof Icon === 'function' && iconPosition === 'left' && (
              <Icon size={getIconSize()} color={getTextColor()} style={title ? { marginRight: spacing * 0.5 } : undefined} />
            )}
            {title ? (
              <Text
                color={getTextColor()}
                fontSize={getFontSize()}
                fontWeight={typography.fontWeight}
              >
                {title}
              </Text>
            ) : null}
            {Icon && typeof Icon === 'function' && iconPosition === 'right' && (
              <Icon size={getIconSize()} color={getTextColor()} style={title ? { marginLeft: spacing * 0.5 } : undefined} />
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}
