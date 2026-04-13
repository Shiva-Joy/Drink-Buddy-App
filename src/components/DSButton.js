/**
 * Design System Button Component
 * Consistent button styling across all screens
 */

import React from 'react';
import { TouchableOpacity, View, StyleSheet, ActivityIndicator } from 'react-native';
import { Text } from 'tamagui';
import { DS_COLORS, DS_TYPOGRAPHY, DS_SIZES, DS_SPACING, DS_SHADOWS } from '../theme/designSystem';

export default function DSButton({
  title,
  onPress,
  variant = 'primary', // primary, secondary, outline, ghost
  size = 'medium', // small, medium, large
  icon: Icon,
  iconPosition = 'left', // left, right
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
}) {
  const getButtonStyle = () => {
    const baseStyle = [styles.button];
    
    // Size
    if (size === 'small') baseStyle.push(styles.buttonSmall);
    else if (size === 'large') baseStyle.push(styles.buttonLarge);
    else baseStyle.push(styles.buttonMedium);
    
    // Variant
    if (variant === 'primary') baseStyle.push(styles.buttonPrimary);
    else if (variant === 'secondary') baseStyle.push(styles.buttonSecondary);
    else if (variant === 'outline') baseStyle.push(styles.buttonOutline);
    else if (variant === 'ghost') baseStyle.push(styles.buttonGhost);
    
    // States
    if (disabled) baseStyle.push(styles.buttonDisabled);
    if (fullWidth) baseStyle.push(styles.buttonFullWidth);
    
    return baseStyle;
  };

  const getTextColor = () => {
    if (disabled) return DS_COLORS.textDisabled;
    if (variant === 'primary') return DS_COLORS.textPrimary;
    if (variant === 'outline' || variant === 'ghost') return DS_COLORS.primary;
    return DS_COLORS.textPrimary;
  };

  const getIconSize = () => {
    if (size === 'small') return DS_SIZES.iconSmall;
    if (size === 'large') return DS_SIZES.iconMedium;
    return DS_SIZES.iconSmall;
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
            {Icon && iconPosition === 'left' && (
              <Icon size={getIconSize()} color={getTextColor()} style={{ marginRight: DS_SPACING.sm }} />
            )}
            <Text
              color={getTextColor()}
              fontSize={size === 'small' ? DS_TYPOGRAPHY.bodySmall : DS_TYPOGRAPHY.body}
              fontWeight={DS_TYPOGRAPHY.weightBold}
            >
              {title}
            </Text>
            {Icon && iconPosition === 'right' && (
              <Icon size={getIconSize()} color={getTextColor()} style={{ marginLeft: DS_SPACING.sm }} />
            )}
          </>
        )}
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: DS_SIZES.radiusMedium,
    paddingHorizontal: DS_SPACING.xl,
  },
  buttonSmall: {
    height: DS_SIZES.buttonSmall,
  },
  buttonMedium: {
    height: DS_SIZES.buttonMedium,
  },
  buttonLarge: {
    height: DS_SIZES.buttonLarge,
  },
  buttonPrimary: {
    backgroundColor: DS_COLORS.primary,
    ...DS_SHADOWS.medium,
  },
  buttonSecondary: {
    backgroundColor: DS_COLORS.bgSecondary,
    borderWidth: DS_SIZES.borderThin,
    borderColor: DS_COLORS.borderPrimary,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: DS_SIZES.borderThin,
    borderColor: DS_COLORS.primary,
  },
  buttonGhost: {
    backgroundColor: 'transparent',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonFullWidth: {
    width: '100%',
  },
});
