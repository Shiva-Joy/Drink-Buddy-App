/**
 * Design System Header Component
 * Consistent header across all screens
 */

import React from 'react';
import { View, TouchableOpacity, StyleSheet, Platform } from 'react-native';
import { Text } from 'tamagui';
import { ArrowLeft, MoreVertical } from '@tamagui/lucide-icons';
import { safeTop } from '../utils/responsive';
import { DS_COLORS, DS_TYPOGRAPHY, DS_SIZES, DS_SPACING } from '../theme/designSystem';

export default function DSHeader({
  title,
  subtitle,
  onBack,
  onMenu,
  rightComponent,
  leftComponent,
  transparent = false,
}) {
  return (
    <View style={[styles.header, transparent && styles.headerTransparent]}>
      {/* Left Side */}
      <View style={styles.leftSide}>
        {leftComponent || (onBack && (
          <TouchableOpacity activeOpacity={0.7} onPress={onBack}>
            <View style={styles.iconButton}>
              <ArrowLeft size={DS_SIZES.iconSmall} color={DS_COLORS.textPrimary} />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Center */}
      <View style={styles.center}>
        <Text
          color={DS_COLORS.textPrimary}
          fontSize={DS_TYPOGRAPHY.h4}
          fontWeight={DS_TYPOGRAPHY.weightExtraBold}
          numberOfLines={1}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            color={DS_COLORS.textMuted}
            fontSize={DS_TYPOGRAPHY.caption}
            fontWeight={DS_TYPOGRAPHY.weightMedium}
            numberOfLines={1}
            marginTop={DS_SPACING.xs / 2}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {/* Right Side */}
      <View style={styles.rightSide}>
        {rightComponent || (onMenu && (
          <TouchableOpacity activeOpacity={0.7} onPress={onMenu}>
            <View style={styles.iconButton}>
              <MoreVertical size={DS_SIZES.iconSmall} color={DS_COLORS.textPrimary} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: {
    height: DS_SIZES.headerHeight + safeTop,
    paddingTop: safeTop,
    paddingHorizontal: DS_SPACING.lg,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: DS_COLORS.bgPrimary,
    borderBottomWidth: DS_SIZES.borderThin,
    borderBottomColor: DS_COLORS.borderSecondary,
  },
  headerTransparent: {
    backgroundColor: 'transparent',
    borderBottomWidth: 0,
  },
  leftSide: {
    width: 40,
    alignItems: 'flex-start',
  },
  center: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: DS_SPACING.sm,
  },
  rightSide: {
    width: 40,
    alignItems: 'flex-end',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: DS_SIZES.radiusMedium,
    backgroundColor: DS_COLORS.bgSecondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: DS_SIZES.borderThin,
    borderColor: DS_COLORS.borderPrimary,
  },
});
