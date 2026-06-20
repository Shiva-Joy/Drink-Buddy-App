import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, StyleSheet, View, Platform } from 'react-native';
import { Text } from 'tamagui';
import { F } from '../utils/fonts';
import { rs, rf, rp } from '../utils/responsive';

const useND = Platform.OS !== 'web';
// Max display seconds — admin can set up to 120s per message
const MAX_DISPLAY_SECONDS = 120;

/**
 * Centered funny-message popup overlay with fade-in/out animation.
 * - Auto-dismisses after `data.displayTime` seconds (fully admin-controlled).
 * - Tap on backdrop also dismisses.
 * - Non-modal: rendered as an absolutely positioned overlay so it does not
 *   block critical UI underneath it (tap on backdrop just dismisses the popup).
 *
 * Props:
 *   data: { message, emoji, displayTime, category } | null
 *   onDismiss: () => void
 */
export default function FunnyMessagePopup({ data, onDismiss }) {
  const opacity = useRef(new Animated.Value(0)).current;
  const scale = useRef(new Animated.Value(0.85)).current;
  const dismissedRef = useRef(false);
  const timeoutRef = useRef(null);

  useEffect(() => {
    if (!data) return undefined;
    dismissedRef.current = false;
    opacity.setValue(0);
    scale.setValue(0.85);

    Animated.parallel([
      Animated.timing(opacity, {
        toValue: 1,
        duration: 250,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: useND,
      }),
      Animated.spring(scale, {
        toValue: 1,
        friction: 6,
        tension: 90,
        useNativeDriver: useND,
      }),
    ]).start();

    const hold = Math.max(1, Math.min(MAX_DISPLAY_SECONDS, data.displayTime || 5));
    timeoutRef.current = setTimeout(() => dismiss(), hold * 1000);

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data]);

  const dismiss = () => {
    if (dismissedRef.current) return;
    dismissedRef.current = true;
    if (timeoutRef.current) {
      clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }
    Animated.parallel([
      Animated.timing(opacity, { toValue: 0, duration: 250, useNativeDriver: useND }),
      Animated.timing(scale, { toValue: 0.9, duration: 250, useNativeDriver: useND }),
    ]).start(() => {
      onDismiss && onDismiss();
    });
  };

  if (!data) return null;

  return (
    <Animated.View pointerEvents="box-none" style={[styles.root, { opacity }]}>
      <Animated.View style={[styles.inner, { transform: [{ scale }] }]} pointerEvents="box-none">
        <Pressable onPress={dismiss} style={styles.tap}>
          <Text style={styles.emoji}>{data.emoji || '🍻'}</Text>
          <Text
            color="#FFFFFF"
            fontSize={rf(13)}
            fontWeight="700"
            style={styles.message}
          >
            {data.message}
          </Text>
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: rp(10),
    minHeight: rp(50),
  },
  inner: {
    maxWidth: '88%',
    alignItems: 'center',
  },
  tap: {
    alignItems: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(10),
  },
  emoji: {
    fontSize: rf(28),
    lineHeight: rf(34),
    marginBottom: rp(4),
    textAlign: 'center',
    textShadowColor: 'rgba(0,0,0,0.6)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  message: {
    fontFamily: F?.bold,
    textAlign: 'center',
    lineHeight: rf(18),
    marginTop: rp(2),
    textShadowColor: 'rgba(0,0,0,0.8)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 6,
  },
});
