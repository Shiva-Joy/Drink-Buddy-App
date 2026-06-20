/**
 * Design System Card Component
 * Consistent card styling across all screens
 * Now uses dynamic design system from backend theme
 */

import React from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useDesignSystem, getShadowStyle } from '../hooks/useDesignSystem';

export default function DSCard({
  children,
  onPress,
  variant = 'default', // default, elevated, outlined
  padding = 'medium', // none, small, medium, large
  style,
}) {
  const { card, design, colors } = useDesignSystem();
  
  // Get padding value based on prop
  const getPaddingValue = () => {
    if (padding === 'none') return 0;
    if (padding === 'small') return card.padding * 0.5;
    if (padding === 'large') return card.padding * 1.5;
    return card.padding;
  };
  
  // Build card style dynamically
  const getCardStyle = () => {
    const baseStyle = {
      borderRadius: card.borderRadius,
      padding: getPaddingValue(),
      margin: card.margin,
      width: '100%',
    };
    
    // Apply variant styles
    if (variant === 'elevated') {
      baseStyle.backgroundColor = card.backgroundColor;
      Object.assign(baseStyle, getShadowStyle(design.shadow, colors.primary));
    } else if (variant === 'outlined') {
      baseStyle.backgroundColor = 'transparent';
      baseStyle.borderWidth = card.borderWidth;
      baseStyle.borderColor = card.borderColor;
    } else {
      // default
      baseStyle.backgroundColor = card.backgroundColor;
      baseStyle.borderWidth = card.borderWidth;
      baseStyle.borderColor = card.borderColor;
    }
    
    // Apply special card styles from design system
    if (card.hasTopAccent) {
      baseStyle.borderTopWidth = card.accentHeight;
      baseStyle.borderTopColor = card.accentColor;
    }
    
    if (card.neonGlow) {
      Object.assign(baseStyle, getShadowStyle('neonGlow', card.glowColor || colors.primary));
    }
    
    if (card.neumorphic) {
      Object.assign(baseStyle, getShadowStyle('neumorphic', colors.primary));
    }
    
    return baseStyle;
  };

  // Sanitize children — drop any undefined / non-renderable elements so a
  // bad import upstream can't take down the whole card with a "$$typeof of
  // undefined" crash.
  const safeChildren = React.Children.toArray(children).filter(c => {
    if (c == null || c === false || c === true) return false;
    if (React.isValidElement(c) && c.type === undefined) return false;
    return true;
  });

  const CardContent = (
    <View style={[getCardStyle(), style]}>
      {safeChildren}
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
