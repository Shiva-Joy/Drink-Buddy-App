import React, { useEffect, useRef } from 'react';
import { Animated, View, StyleSheet, Dimensions } from 'react-native';
import Svg, { Path, Defs, LinearGradient, Stop } from 'react-native-svg';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

export default function LiquidWave({ height = 400, color1 = '#C084FC', color2 = '#A855F7', waveColor = '#1A1028' }) {
  const wave1Anim = useRef(new Animated.Value(0)).current;
  const wave2Anim = useRef(new Animated.Value(0)).current;
  const wave3Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Wave 1 - Slow and smooth
    const anim1 = Animated.loop(
      Animated.timing(wave1Anim, {
        toValue: 1,
        duration: 4000,
        useNativeDriver: true,
      })
    );

    // Wave 2 - Medium speed
    const anim2 = Animated.loop(
      Animated.timing(wave2Anim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    );

    // Wave 3 - Faster
    const anim3 = Animated.loop(
      Animated.timing(wave3Anim, {
        toValue: 1,
        duration: 5000,
        useNativeDriver: true,
      })
    );

    anim1.start();
    anim2.start();
    anim3.start();

    return () => {
      anim1.stop();
      anim2.stop();
      anim3.stop();
    };
  }, []);

  // Create smooth wave path with multiple curves
  const getWavePath = (offset, amplitude) => {
    const w = SCREEN_WIDTH;
    const h = height;
    const waveHeight = h - 40;
    
    return `
      M 0 ${waveHeight + offset}
      Q ${w * 0.15} ${waveHeight + offset - amplitude}, ${w * 0.3} ${waveHeight + offset}
      T ${w * 0.6} ${waveHeight + offset}
      Q ${w * 0.75} ${waveHeight + offset + amplitude}, ${w * 0.9} ${waveHeight + offset}
      T ${w} ${waveHeight + offset}
      L ${w} ${h}
      L 0 ${h}
      Z
    `;
  };

  return (
    <View style={[styles.container, { height }]}>
      {/* Gradient Background */}
      <Svg width={SCREEN_WIDTH} height={height} style={styles.svg}>
        <Defs>
          <LinearGradient id="bgGradient" x1="0%" y1="0%" x2="0%" y2="100%">
            <Stop offset="0%" stopColor={color1} stopOpacity="1" />
            <Stop offset="100%" stopColor={color2} stopOpacity="1" />
          </LinearGradient>
        </Defs>

        {/* Background Rectangle with Gradient */}
        <Path
          d={`M 0 0 L ${SCREEN_WIDTH} 0 L ${SCREEN_WIDTH} ${height} L 0 ${height} Z`}
          fill="url(#bgGradient)"
        />

        {/* Wave 3 - Back layer with subtle movement */}
        <Animated.View
          style={{
            position: 'absolute',
            width: SCREEN_WIDTH,
            height: height,
            transform: [
              {
                translateY: wave3Anim.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, -8, 0],
                }),
              },
            ],
          }}
        >
          <Svg width={SCREEN_WIDTH} height={height}>
            <Path d={getWavePath(20, 15)} fill={waveColor} opacity={0.3} />
          </Svg>
        </Animated.View>

        {/* Wave 2 - Middle layer */}
        <Animated.View
          style={{
            position: 'absolute',
            width: SCREEN_WIDTH,
            height: height,
            transform: [
              {
                translateY: wave2Anim.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, -12, 0],
                }),
              },
            ],
          }}
        >
          <Svg width={SCREEN_WIDTH} height={height}>
            <Path d={getWavePath(10, 20)} fill={waveColor} opacity={0.5} />
          </Svg>
        </Animated.View>

        {/* Wave 1 - Front layer */}
        <Animated.View
          style={{
            position: 'absolute',
            width: SCREEN_WIDTH,
            height: height,
            transform: [
              {
                translateY: wave1Anim.interpolate({
                  inputRange: [0, 0.5, 1],
                  outputRange: [0, -15, 0],
                }),
              },
            ],
          }}
        >
          <Svg width={SCREEN_WIDTH} height={height}>
            <Path d={getWavePath(0, 25)} fill={waveColor} opacity={1} />
          </Svg>
        </Animated.View>
      </Svg>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
  svg: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
});
