import React from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

/**
 * Unified app background.
 *
 * A subtle radial-ish gradient: a dim warm orange glow at the top
 * fading into the canonical dark base (#1A1D29). Applied across all
 * screens so the entire app shares a single consistent backdrop.
 *
 * Usage:
 *   <ScreenBackground>
 *     ...your screen content...
 *   </ScreenBackground>
 *
 * Or as an absolute-positioned underlay:
 *   <View style={{ flex: 1 }}>
 *     <ScreenBackground absolute />
 *     ...content...
 *   </View>
 */

// Canonical unified colors
export const UNIFIED_BG_BASE = '#0E0E0E';
export const UNIFIED_BG_TOP = '#231E20';   // subtle warm tint from primary
export const UNIFIED_BG_MID = '#1C1E2B';

export const unifiedBgStyle = {
  backgroundColor: UNIFIED_BG_BASE,
};

export default function ScreenBackground({ children, style, absolute = false }) {
  if (absolute) {
    return (
      <LinearGradient
        colors={[UNIFIED_BG_TOP, UNIFIED_BG_MID, UNIFIED_BG_BASE]}
        locations={[0, 0.35, 1]}
        style={StyleSheet.absoluteFill}
        pointerEvents="none"
      />
    );
  }
  return (
    <LinearGradient
      colors={[UNIFIED_BG_TOP, UNIFIED_BG_MID, UNIFIED_BG_BASE]}
      locations={[0, 0.35, 1]}
      style={[styles.root, style]}
    >
      {children}
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: UNIFIED_BG_BASE },
});
