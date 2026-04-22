/**
 * Design System Header Component
 * Consistent header across all screens
 * Now uses dynamic design system from backend theme
 */

import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { Text } from 'tamagui';
import { ArrowLeft, MoreVertical } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { safeTop } from '../utils/responsive';
import { useDesignSystem, getShadowStyle, getSpacing } from '../hooks/useDesignSystem';

export default function DSHeader({
  title,
  subtitle,
  onBack,
  onMenu,
  rightComponent,
  leftComponent,
  transparent = false,
}) {
  const { colors, header, design, typography } = useDesignSystem();
  const spacing = getSpacing(design);
  
  const headerStyle = {
    height: header.height + safeTop,
    paddingTop: safeTop,
    paddingHorizontal: spacing,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: transparent ? 'transparent' : header.bgColor,
    borderBottomWidth: header.borderBottom ? header.borderWidth : 0,
    borderBottomColor: header.borderColor,
  };
  
  const iconButtonStyle = {
    width: 40,
    height: 40,
    borderRadius: design.shape === 'square' || design.shape === 'angular' ? 8 : 12,
    backgroundColor: colors.bgCard,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  };
  
  // Render gradient header if enabled
  if (header.gradient && !transparent) {
    return (
      <LinearGradient
        colors={header.gradientColors}
        style={headerStyle}
      >
        <HeaderContent
          title={title}
          subtitle={subtitle}
          onBack={onBack}
          onMenu={onMenu}
          rightComponent={rightComponent}
          leftComponent={leftComponent}
          colors={colors}
          header={header}
          design={design}
          typography={typography}
          spacing={spacing}
          iconButtonStyle={iconButtonStyle}
        />
      </LinearGradient>
    );
  }
  
  return (
    <View style={headerStyle}>
      <HeaderContent
        title={title}
        subtitle={subtitle}
        onBack={onBack}
        onMenu={onMenu}
        rightComponent={rightComponent}
        leftComponent={leftComponent}
        colors={colors}
        header={header}
        design={design}
        typography={typography}
        spacing={spacing}
        iconButtonStyle={iconButtonStyle}
      />
    </View>
  );
}

function HeaderContent({
  title,
  subtitle,
  onBack,
  onMenu,
  rightComponent,
  leftComponent,
  colors,
  header,
  design,
  typography,
  spacing,
  iconButtonStyle,
}) {
  return (
    <>
      {/* Left Side */}
      <View style={{ width: 40, alignItems: 'flex-start' }}>
        {leftComponent || (onBack && (
          <TouchableOpacity activeOpacity={0.7} onPress={onBack}>
            <View style={iconButtonStyle}>
              <ArrowLeft size={design.iconSize} color={header.textColor} />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      {/* Center */}
      <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: spacing * 0.5 }}>
        <Text
          color={header.textColor}
          fontSize={typography.headingSize * 0.75}
          fontWeight={typography.headingWeight}
          numberOfLines={1}
          style={{ letterSpacing: typography.letterSpacing }}
        >
          {title}
        </Text>
        {subtitle && (
          <Text
            color={colors.textMuted}
            fontSize={typography.baseSize * 0.85}
            fontWeight={typography.bodyWeight}
            numberOfLines={1}
            marginTop={spacing * 0.25}
          >
            {subtitle}
          </Text>
        )}
      </View>

      {/* Right Side */}
      <View style={{ width: 40, alignItems: 'flex-end' }}>
        {rightComponent || (onMenu && (
          <TouchableOpacity activeOpacity={0.7} onPress={onMenu}>
            <View style={iconButtonStyle}>
              <MoreVertical size={design.iconSize} color={header.textColor} />
            </View>
          </TouchableOpacity>
        ))}
      </View>
    </>
  );
}
