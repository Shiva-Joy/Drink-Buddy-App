import React, { useEffect, useRef } from 'react';
import { View, Animated, Easing, Platform } from 'react-native';
import { Text } from 'tamagui';
import { Wine } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';
import { rs, rf, rp } from '../utils/responsive';

const useND = Platform.OS !== 'web';

/**
 * WineGlassLoader — bouncy wine-glass animation used across the app
 * instead of the platform ActivityIndicator. Drop-in component:
 *
 *   <WineGlassLoader />               // default 64px brand orange
 *   <WineGlassLoader size="small" />  // 36px (replaces size="small")
 *   <WineGlassLoader size="large" />  // 80px (replaces size="large")
 *   <WineGlassLoader color="#A78BFA" label="Loading…" />
 */
export default function WineGlassLoader({ size = 'medium', color = '#FF5C00', label }) {
  const dim = size === 'small' ? rs(36) : size === 'large' ? rs(80) : rs(64);

  const bounce = useRef(new Animated.Value(0)).current;
  const tilt = useRef(new Animated.Value(0)).current;
  const shadow = useRef(new Animated.Value(1)).current;
  const ring = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Bounce up + down with tilt + shrinking shadow on landing
    const cycle = () => {
      Animated.parallel([
        Animated.sequence([
          Animated.timing(bounce, { toValue: -1, duration: 460, easing: Easing.out(Easing.cubic), useNativeDriver: useND }),
          Animated.timing(bounce, { toValue:  0, duration: 460, easing: Easing.bounce,            useNativeDriver: useND }),
        ]),
        Animated.sequence([
          Animated.timing(tilt, { toValue:  1, duration: 230, useNativeDriver: useND }),
          Animated.timing(tilt, { toValue: -1, duration: 460, useNativeDriver: useND }),
          Animated.timing(tilt, { toValue:  0, duration: 230, useNativeDriver: useND }),
        ]),
        Animated.sequence([
          Animated.timing(shadow, { toValue: 0.45, duration: 460, easing: Easing.out(Easing.cubic), useNativeDriver: useND }),
          Animated.timing(shadow, { toValue: 1,    duration: 460, easing: Easing.bounce,           useNativeDriver: useND }),
        ]),
      ]).start(() => cycle());
    };
    cycle();

    // Pulsing ring around the glass
    Animated.loop(
      Animated.sequence([
        Animated.timing(ring, { toValue: 1, duration: 1100, useNativeDriver: useND }),
        Animated.timing(ring, { toValue: 0, duration:    0, useNativeDriver: useND }),
      ])
    ).start();
  }, []);

  const ty = bounce.interpolate({ inputRange: [-1, 0], outputRange: [-dim * 0.35, 0] });
  const rot = tilt.interpolate({ inputRange: [-1, 1], outputRange: ['-12deg', '12deg'] });
  const ringScale = ring.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.6] });
  const ringOpacity = ring.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0, 0.5, 0] });
  const shadowScale = shadow.interpolate({ inputRange: [0.45, 1], outputRange: [0.55, 1] });

  return (
    <View style={{ alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: dim * 1.6, height: dim * 1.6, alignItems: 'center', justifyContent: 'center' }}>
        {/* Pulsing ring */}
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            width: dim, height: dim, borderRadius: dim,
            borderWidth: 2,
            borderColor: color,
            opacity: ringOpacity,
            transform: [{ scale: ringScale }],
          }}
        />
        {/* Floor shadow that shrinks when the glass is up */}
        <Animated.View
          style={{
            position: 'absolute',
            bottom: dim * 0.18,
            width: dim * 0.7,
            height: dim * 0.12,
            borderRadius: dim * 0.06,
            backgroundColor: 'rgba(0,0,0,0.35)',
            opacity: 0.55,
            transform: [{ scaleX: shadowScale }],
          }}
        />
        {/* The bouncing tilting wine glass */}
        <Animated.View
          style={{
            transform: [{ translateY: ty }, { rotate: rot }],
          }}
        >
          <Wine size={dim} color={color} strokeWidth={1.8} />
        </Animated.View>
      </View>
      {label ? (
        <Text
          color="rgba(255,255,255,0.7)"
          fontSize={rf(12)}
          fontWeight="600"
          marginTop={rp(8)}
          style={{ fontFamily: F.medium }}
        >
          {label}
        </Text>
      ) : null}
    </View>
  );
}
