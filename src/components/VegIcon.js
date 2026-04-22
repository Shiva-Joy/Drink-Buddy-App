import React from 'react';
import { View, Text } from 'react-native';

/**
 * Indian FSSAI-style veg / non-veg indicator.
 *   - Pure veg: Green square with green filled circle
 *   - Non-veg: Red square with red filled triangle
 *   - Both: Shows both indicators side-by-side
 *
 * Props:
 *   - dietTag: 'pure-veg' | 'veg' | 'non-veg' | 'both' | null
 *   - size: base icon size in px (default 14)
 *   - showLabel: also show text label (default false)
 */
export default function VegIcon({ dietTag, size = 14, showLabel = false }) {
  if (!dietTag) return null;

  const isVeg = dietTag === 'pure-veg' || dietTag === 'veg';
  const isNonVeg = dietTag === 'non-veg';
  const isBoth = dietTag === 'both';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
      {(isVeg || isBoth) && <VegSquare size={size} />}
      {(isNonVeg || isBoth) && <NonVegSquare size={size} />}
      {showLabel && (
        <Text style={{
          fontSize: size * 0.72,
          fontWeight: '700',
          color: dietTag === 'pure-veg' ? '#00A957'
            : isVeg ? '#00A957'
            : isNonVeg ? '#E53935'
            : '#FFFFFF',
        }}>
          {dietTag === 'pure-veg' ? 'Pure Veg' : isVeg ? 'Veg' : isNonVeg ? 'Non-Veg' : 'Veg + Non-Veg'}
        </Text>
      )}
    </View>
  );
}

// Green square with green circle inside (Veg indicator)
function VegSquare({ size }) {
  return (
    <View style={{
      width: size, height: size,
      borderWidth: Math.max(1, size / 10),
      borderColor: '#00A957',
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 2,
    }}>
      <View style={{
        width: size * 0.5,
        height: size * 0.5,
        borderRadius: size * 0.25,
        backgroundColor: '#00A957',
      }} />
    </View>
  );
}

// Red square with red triangle inside (Non-veg indicator)
function NonVegSquare({ size }) {
  const tri = size * 0.55;
  return (
    <View style={{
      width: size, height: size,
      borderWidth: Math.max(1, size / 10),
      borderColor: '#E53935',
      backgroundColor: 'transparent',
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: 2,
    }}>
      {/* Triangle pointing up */}
      <View style={{
        width: 0,
        height: 0,
        borderLeftWidth: tri / 2,
        borderRightWidth: tri / 2,
        borderBottomWidth: tri * 0.85,
        borderLeftColor: 'transparent',
        borderRightColor: 'transparent',
        borderBottomColor: '#E53935',
      }} />
    </View>
  );
}
