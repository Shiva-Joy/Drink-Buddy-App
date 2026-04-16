import React, { useEffect, useRef } from 'react';
import { View, StyleSheet, Animated, Dimensions, Text } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';

const { width } = Dimensions.get('window');

export default function SplashScreen() {
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.5)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Main entrance animation
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 1000,
        useNativeDriver: true,
      }),
      Animated.spring(scaleAnim, {
        toValue: 1,
        tension: 10,
        friction: 3,
        useNativeDriver: true,
      }),
    ]).start();

    // Continuous rotation
    Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 3000,
        useNativeDriver: true,
      })
    ).start();

    // Pulse effect
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  return (
    <View style={styles.container}>
      <LinearGradient
        colors={['#0F1117', '#231A38', '#252A3A']}
        style={styles.gradient}
      >
        {/* Animated circles background */}
        <Animated.View
          style={[
            styles.circle,
            styles.circle1,
            {
              opacity: fadeAnim,
              transform: [{ rotate: spin }],
            },
          ]}
        />
        <Animated.View
          style={[
            styles.circle,
            styles.circle2,
            {
              opacity: fadeAnim,
              transform: [{ rotate: spin }],
            },
          ]}
        />

        {/* Main content */}
        <Animated.View
          style={[
            styles.content,
            {
              opacity: fadeAnim,
              transform: [{ scale: scaleAnim }],
            },
          ]}
        >
          {/* Logo/Icon */}
          <Animated.View
            style={[
              styles.logoContainer,
              {
                transform: [{ scale: pulseAnim }],
              },
            ]}
          >
            <LinearGradient
              colors={['#C084FC', '#EC4899']}
              style={styles.logoGradient}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              {/* Glass icon */}
              <View style={styles.glassIcon}>
                <View style={styles.glassBody} />
                <View style={styles.glassLiquid} />
                <View style={styles.glassStraw} />
                <View style={styles.bubble1} />
                <View style={styles.bubble2} />
              </View>
            </LinearGradient>
          </Animated.View>

          {/* App name */}
          <Text
            style={{
              fontSize: 48,
              fontWeight: '900',
              color: '#FFFFFF',
              fontFamily: 'Poppins_900Black',
              letterSpacing: -2,
              marginTop: 32,
              textAlign: 'center',
            }}
          >
            Drink Buddy
          </Text>

          {/* Tagline */}
          <Text
            style={{
              fontSize: 18,
              fontWeight: '500',
              color: 'rgba(255, 159, 67, 0.9)',
              fontFamily: 'Poppins_500Medium',
              marginTop: 12,
              textAlign: 'center',
            }}
          >
            Your Perfect Companion
          </Text>

          {/* Loading dots */}
          <View style={styles.dotsContainer}>
            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: pulseAnim,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: pulseAnim,
                },
              ]}
            />
            <Animated.View
              style={[
                styles.dot,
                {
                  opacity: pulseAnim,
                },
              ]}
            />
          </View>
        </Animated.View>

        {/* Bottom text */}
        <Animated.View
          style={[
            styles.bottomText,
            {
              opacity: fadeAnim,
            },
          ]}
        >
          <Text
            style={{
              fontSize: 14,
              fontWeight: '400',
              color: 'rgba(255, 255, 255, 0.5)',
              fontFamily: 'Poppins_400Regular',
              textAlign: 'center',
            }}
          >
            Drink Responsibly
          </Text>
        </Animated.View>
      </LinearGradient>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  gradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  circle: {
    position: 'absolute',
    borderRadius: 9999,
    borderWidth: 2,
    borderColor: 'rgba(255, 159, 67, 0.2)',
  },
  circle1: {
    width: width * 1.5,
    height: width * 1.5,
    top: -width * 0.5,
    left: -width * 0.3,
  },
  circle2: {
    width: width * 1.2,
    height: width * 1.2,
    bottom: -width * 0.4,
    right: -width * 0.2,
  },
  content: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    overflow: 'hidden',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.5,
    shadowRadius: 30,
    elevation: 15,
  },
  logoGradient: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassIcon: {
    width: 80,
    height: 100,
    position: 'relative',
  },
  glassBody: {
    position: 'absolute',
    bottom: 0,
    left: 15,
    width: 50,
    height: 80,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 15,
    borderBottomLeftRadius: 25,
    borderBottomRightRadius: 25,
    borderWidth: 3,
    borderColor: 'rgba(255, 255, 255, 0.5)',
  },
  glassLiquid: {
    position: 'absolute',
    bottom: 3,
    left: 18,
    width: 44,
    height: 50,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  glassStraw: {
    position: 'absolute',
    top: 0,
    right: 20,
    width: 5,
    height: 70,
    backgroundColor: 'rgba(255, 255, 255, 0.8)',
    borderRadius: 3,
    transform: [{ rotate: '15deg' }],
  },
  bubble1: {
    position: 'absolute',
    bottom: 25,
    left: 25,
    width: 12,
    height: 12,
    backgroundColor: 'rgba(255, 255, 255, 0.4)',
    borderRadius: 6,
  },
  bubble2: {
    position: 'absolute',
    bottom: 40,
    right: 30,
    width: 8,
    height: 8,
    backgroundColor: 'rgba(255, 255, 255, 0.3)',
    borderRadius: 4,
  },
  dotsContainer: {
    flexDirection: 'row',
    marginTop: 40,
    gap: 12,
  },
  dot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#C084FC',
  },
  bottomText: {
    position: 'absolute',
    bottom: 50,
  },
});
