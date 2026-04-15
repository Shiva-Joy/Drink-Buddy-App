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
  size = 'medium',     // small, medium, large
  icon: Icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = false,
  style,
}) {
  const getButtonStyle = () => {
    const baseStyle = [styles.button];
    if (size === 'small') baseStyle.push(styles.buttonSmall);
    else if (size === 'large') baseStyle.push(styles.buttonLarge);
    else baseStyle.push(styles.buttonMedium);

    if (variant === 'primary') baseStyle.push(styles.buttonPrimary);
    else if (variant === 'secondary') baseStyle.push(styles.buttonSecondary);
    else if (variant === 'outline') baseStyle.push(styles.buttonOutline);
    else if (variant === 'ghost') baseStyle.push(styles.buttonGhost);

    if (disabled) baseStyle.push(styles.buttonDisabled);
    if (fullWidth) baseStyle.push(styles.buttonFullWidth);
    return baseStyle;
  };

  const getTextColor = () => {
    if (disabled) return DS_COLORS.text.disabled;
    if (variant === 'outline' || variant === 'ghost') return DS_COLORS.primary.main;
    return DS_COLORS.text.primary; // primary / secondary both use white text
  };

  const getIconSize = () => {
    if (size === 'small') return DS_SIZES.icon.sm;
    if (size === 'large') return DS_SIZES.icon.md;
    return DS_SIZES.icon.sm;
  };

  const getFontSize = () => {
    if (size === 'small') return DS_TYPOGRAPHY.fontSize.sm;
    if (size === 'large') return DS_TYPOGRAPHY.fontSize.lg;
    return DS_TYPOGRAPHY.fontSize.md;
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
              <Icon size={getIconSize()} color={getTextColor()} style={title ? { marginRight: DS_SPACING.sm } : undefined} />
            )}
            {title ? (
              <Text
                color={getTextColor()}
                fontSize={getFontSize()}
                fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
              >
                {title}
              </Text>
            ) : null}
            {Icon && iconPosition === 'right' && (
              <Icon size={getIconSize()} color={getTextColor()} style={title ? { marginLeft: DS_SPACING.sm } : undefined} />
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
    borderRadius: DS_SIZES.borderRadius.md,
    paddingHorizontal: DS_SPACING.lg,
  },
  buttonSmall: {
    height: DS_SIZES.button.sm,
    paddingHorizontal: DS_SPACING.md,
  },
  buttonMedium: {
    height: DS_SIZES.button.md,
  },
  buttonLarge: {
    height: DS_SIZES.button.lg,
    paddingHorizontal: DS_SPACING.xl,
  },
  buttonPrimary: {
    backgroundColor: DS_COLORS.primary.main,
    ...DS_SHADOWS.medium,
  },
  buttonSecondary: {
    backgroundColor: DS_COLORS.background.secondary,
    borderWidth: DS_SIZES.borderWidth.thin,
    borderColor: DS_COLORS.border.primary,
  },
  buttonOutline: {
    backgroundColor: 'transparent',
    borderWidth: DS_SIZES.borderWidth.medium,
    borderColor: DS_COLORS.primary.main,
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
