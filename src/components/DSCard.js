/**
 * Design System Card Component
 * Consistent card styling across all screens
 */

import React from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { DS_COLORS, DS_SIZES, DS_SPACING, DS_SHADOWS } from '../theme/designSystem';

export default function DSCard({
  children,
  onPress,
  variant = 'default', // default, elevated, outlined
  padding = 'medium', // none, small, medium, large
  style,
}) {
  const getCardStyle = () => {
    const baseStyle = [styles.card];
    
    // Variant
    if (variant === 'elevated') baseStyle.push(styles.cardElevated);
    else if (variant === 'outlined') baseStyle.push(styles.cardOutlined);
    else baseStyle.push(styles.cardDefault);
    
    // Padding
    if (padding === 'none') baseStyle.push(styles.paddingNone);
    else if (padding === 'small') baseStyle.push(styles.paddingSmall);
    else if (padding === 'large') baseStyle.push(styles.paddingLarge);
    else baseStyle.push(styles.paddingMedium);
    
    return baseStyle;
  };

  const CardContent = (
    <View style={[getCardStyle(), style]}>
      {children}
    </View>
  );

  if (onPress) {
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
        {CardContent}
      </TouchableOpacity>
    );
  }

  return CardContent;
}

const styles = StyleSheet.create({
  card: {
    borderRadius: DS_SIZES.borderRadius.md,
    width: '100%',
  },
  cardDefault: {
    backgroundColor: DS_COLORS.background.secondary,
    borderWidth: DS_SIZES.borderWidth.thin,
    borderColor: DS_COLORS.border.primary,
  },
  cardElevated: {
    backgroundColor: DS_COLORS.background.secondary,
    ...DS_SHADOWS.medium,
  },
  cardOutlined: {
    backgroundColor: 'transparent',
    borderWidth: DS_SIZES.borderWidth.thin,
    borderColor: DS_COLORS.border.primary,
  },
  paddingNone: { padding: 0 },
  paddingSmall: { padding: DS_SPACING.sm },
  paddingMedium: { padding: DS_SPACING.md },
  paddingLarge: { padding: DS_SPACING.lg },
});
