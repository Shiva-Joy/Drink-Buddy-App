import React, { useRef, useState, useCallback } from 'react';
import {
  View, StyleSheet, FlatList, TouchableOpacity,
  Dimensions, Animated, StatusBar,
} from 'react-native';
import { Text } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';

export const ONBOARDING_KEY = 'db_onboarding_done';

const { width: SW } = Dimensions.get('window');

// ─────────────────────────────────────────────────────────────────────────────
// Illustration 1 — Glowing drink bottle  (matches screenshot aesthetic)
// ─────────────────────────────────────────────────────────────────────────────
function IllustrationDrink() {
  return (
    <View style={IL.root}>
      {/* Radial glow layers */}
      <View style={IL.glowOuter} />
      <View style={IL.glowMid} />
      <View style={IL.glowCore} />

      {/* Left wine glass */}
      <View style={[IL.wineGlass, IL.wineLeft]}>
        <View style={IL.wineGlassBowl}>
          <View style={IL.wineGlassLiquid} />
        </View>
        <View style={IL.wineGlassStem} />
        <View style={IL.wineGlassBase} />
      </View>

      {/* Right wine glass */}
      <View style={[IL.wineGlass, IL.wineRight]}>
        <View style={IL.wineGlassBowl}>
          <View style={IL.wineGlassLiquid} />
        </View>
        <View style={IL.wineGlassStem} />
        <View style={IL.wineGlassBase} />
      </View>

      {/* Main bottle */}
      <View style={IL.bottleWrap}>
        <View style={IL.bottleCap} />
        <LinearGradient colors={['#FFD580', '#FF7A2E']} style={IL.bottleNeck}
          start={{ x: 0.3, y: 0 }} end={{ x: 0.7, y: 1 }} />
        <LinearGradient
          colors={['#FF5C00', '#E8831A', '#C06010', '#8B3A00']}
          style={IL.bottleBody}
          start={{ x: 0.15, y: 0 }} end={{ x: 0.85, y: 1 }}
        >
          <LinearGradient
            colors={['rgba(255,255,255,0.22)', 'rgba(255,255,255,0.0)']}
            style={IL.bottleShimmer}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          />
          <View style={IL.bottleLabel}>
            <Text style={IL.bottleLabelText}>DB</Text>
          </View>
          <View style={[IL.bubble, { bottom: rs(55), left: rs(12) }]} />
          <View style={[IL.bubble, { bottom: rs(80), right: rs(10), width: rs(7), height: rs(7) }]} />
          <View style={[IL.bubble, { bottom: rs(38), left: rs(26), width: rs(5), height: rs(5) }]} />
        </LinearGradient>
        <View style={IL.bottleBase} />
      </View>

      {/* Sparkles */}
      <Text style={[IL.sparkle, { top: rs(8), left: SW * 0.1 }]}>✦</Text>
      <Text style={[IL.sparkle, { top: rs(28), right: SW * 0.1, fontSize: rf(10) }]}>✦</Text>
      <Text style={[IL.sparkle, { bottom: rs(22), left: SW * 0.22, fontSize: rf(9) }]}>✦</Text>
      <Text style={[IL.sparkle, { top: rs(58), left: SW * 0.38, fontSize: rf(8) }]}>✦</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Illustration 2 — BAC / session tracker ring
// ─────────────────────────────────────────────────────────────────────────────
function IllustrationTrack() {
  return (
    <View style={IL.root}>
      <View style={IL.glowOuter} />
      <View style={IL.glowMid} />

      <View style={IL.ringOuter}>
        <View style={IL.ringMid}>
          <LinearGradient
            colors={['#FF5C00', '#FF3D00']}
            style={IL.ringInner}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
          >
            <Text style={{ fontSize: rf(42), lineHeight: rf(50) }}>🥂</Text>
          </LinearGradient>
        </View>
      </View>

      {/* Stat chips around the ring */}
      <View style={[IL.chip, { top: rs(6), left: SW * 0.03 }]}>
        <Text style={IL.chipValue}>0.04</Text>
        <Text style={IL.chipLabel}>BAC</Text>
      </View>
      <View style={[IL.chip, { top: rs(6), right: SW * 0.03 }]}>
        <Text style={IL.chipValue}>3</Text>
        <Text style={IL.chipLabel}>Drinks</Text>
      </View>
      <View style={[IL.chip, { bottom: rs(10), left: SW * 0.03 }]}>
        <Text style={IL.chipValue}>$24</Text>
        <Text style={IL.chipLabel}>Budget</Text>
      </View>
      <View style={[IL.chip, { bottom: rs(10), right: SW * 0.03 }]}>
        <Text style={IL.chipValue}>2h</Text>
        <Text style={IL.chipLabel}>Session</Text>
      </View>

      <View style={IL.safeBadge}>
        <Text style={IL.safeBadgeText}>✓ Safe to drive</Text>
      </View>

      <Text style={[IL.sparkle, { top: rs(4), left: SW * 0.38 }]}>✦</Text>
      <Text style={[IL.sparkle, { bottom: rs(28), right: SW * 0.36, fontSize: rf(9) }]}>✦</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Illustration 3 — Friends / community circle
// ─────────────────────────────────────────────────────────────────────────────
const FRIENDS = ['🧑', '👩', '👨', '👧', '🧑‍🦱', '👱'];

function IllustrationConnect() {
  const ringR = rs(86);
  const avatarSize = rs(46);
  const halfAvatar = avatarSize / 2;

  return (
    <View style={IL.root}>
      <View style={IL.glowOuter} />
      <View style={IL.glowMid} />

      {/* Friend bubbles in ring — positioned relative to center */}
      <View style={IL.orbitWrap}>
        {FRIENDS.map((emoji, i) => {
          const angle = (i / FRIENDS.length) * 2 * Math.PI - Math.PI / 2;
          const tx = Math.cos(angle) * ringR;
          const ty = Math.sin(angle) * ringR;
          return (
            <View
              key={i}
              style={[
                IL.friendBubble,
                { width: avatarSize, height: avatarSize, borderRadius: halfAvatar },
                { transform: [{ translateX: tx }, { translateY: ty }] },
              ]}
            >
              <Text style={{ fontSize: rf(20) }}>{emoji}</Text>
            </View>
          );
        })}

        {/* Center beer icon */}
        <LinearGradient
          colors={['#FF5C00', '#FF3D00']}
          style={IL.centerCircle}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        >
          <Text style={{ fontSize: rf(38), lineHeight: rf(46) }}>🍻</Text>
        </LinearGradient>
      </View>

      {/* Bar chip */}
      <View style={[IL.chip, IL.barChip]}>
        <Text style={{ fontSize: rf(14) }}>📍</Text>
        <Text style={[IL.chipLabel, { color: '#FF5C00', marginTop: 0 }]}>7 bars nearby</Text>
      </View>

      <Text style={[IL.sparkle, { top: rs(6), right: SW * 0.1 }]}>✦</Text>
      <Text style={[IL.sparkle, { bottom: rs(30), left: SW * 0.1, fontSize: rf(9) }]}>✦</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Slide data  (3 screens)
// ─────────────────────────────────────────────────────────────────────────────
const SLIDES = [
  {
    id: '1',
    Illustration: IllustrationDrink,
    preAccent: 'Welcome to ',
    accent: 'Drink',
    postAccent: ' Buddy',
    subtitle: 'Track your drinks, connect with friends and have fun.',
    cta: 'Next',
    bgColors: ['#0B0D15', '#111420', '#0F1219'],
    ctaColors: ['#FF5C00', '#FF3D00'],
  },
  {
    id: '2',
    Illustration: IllustrationTrack,
    preAccent: 'Track Your ',
    accent: 'Sessions',
    postAccent: '',
    subtitle: 'Log every drink, monitor your BAC, set a budget and stay safe with real-time tracking.',
    cta: 'Next',
    bgColors: ['#0B0D15', '#111420', '#0F1219'],
    ctaColors: ['#FF5C00', '#FF3D00'],
  },
  {
    id: '3',
    Illustration: IllustrationConnect,
    preAccent: 'Connect & ',
    accent: 'Discover',
    postAccent: '',
    subtitle: 'Find friends, join drinking rooms and explore trending bars near you.',
    cta: 'Get Started',
    bgColors: ['#0B0D15', '#111420', '#0F1219'],
    ctaColors: ['#FF5C00', '#FF3D00'],
  },
];

// ─────────────────────────────────────────────────────────────────────────────
// Single slide
// ─────────────────────────────────────────────────────────────────────────────
function Slide({ slide }) {
  const { Illustration, preAccent, accent, postAccent, subtitle, bgColors, allWhite } = slide;
  return (
    <LinearGradient
      colors={bgColors || ['#0B0D15', '#111420', '#0F1219']}
      style={S.slide}
    >
      <View style={S.illustrationWrap}>
        <Illustration />
      </View>
      <View style={S.textWrap}>
        {allWhite ? (
          <Text style={[S.headline, { color: '#FFFFFF' }]}>{preAccent}</Text>
        ) : (
          <Text style={S.headline} numberOfLines={2}>
            <Text style={S.headlineWhite}>{preAccent}</Text>
            <Text style={S.headlineAccent}>{accent}</Text>
            {postAccent ? <Text style={S.headlineWhite}>{postAccent}</Text> : null}
          </Text>
        )}
        <Text style={S.subtitle}>{subtitle}</Text>
      </View>
    </LinearGradient>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Main screen
// ─────────────────────────────────────────────────────────────────────────────
export default function OnboardingScreen({ onDone }) {
  const flatRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const scrollX = useRef(new Animated.Value(0)).current;

  const markDone = useCallback(async () => {
    try { await AsyncStorage.setItem(ONBOARDING_KEY, '1'); } catch {}
    onDone?.();
  }, [onDone]);

  const handleNext = useCallback(() => {
    if (activeIndex < SLIDES.length - 1) {
      flatRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      markDone();
    }
  }, [activeIndex, markDone]);

  const handleSkip = useCallback(() => markDone(), [markDone]);

  const onMomentumScrollEnd = (e) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SW);
    setActiveIndex(idx);
  };

  const isLast = activeIndex === SLIDES.length - 1;

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0D15" translucent />

      {/* Skip */}
      {!isLast && (
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={handleSkip}
          style={[S.skipBtn, { top: safeTop + rp(16) }]}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
        >
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} fontWeight="600"
            style={{ fontFamily: F.medium }}>
            Skip
          </Text>
        </TouchableOpacity>
      )}

      {/* Paged slides */}
      <Animated.FlatList
        ref={flatRef}
        data={SLIDES}
        keyExtractor={item => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        bounces={false}
        scrollEventThrottle={16}
        onScroll={Animated.event(
          [{ nativeEvent: { contentOffset: { x: scrollX } } }],
          { useNativeDriver: false },
        )}
        onMomentumScrollEnd={onMomentumScrollEnd}
        renderItem={({ item }) => <Slide slide={item} />}
        getItemLayout={(_, index) => ({ length: SW, offset: SW * index, index })}
      />

      {/* Fixed bottom: dots + CTA */}
      <View style={[S.bottomBar, { paddingBottom: safeBottom + rp(28) }]}>
        <View style={S.dotsRow}>
          {SLIDES.map((_, i) => {
            const inputRange = [(i - 1) * SW, i * SW, (i + 1) * SW];
            const dotW = scrollX.interpolate({
              inputRange, outputRange: [rs(8), rs(24), rs(8)], extrapolate: 'clamp',
            });
            const dotOpacity = scrollX.interpolate({
              inputRange, outputRange: [0.3, 1, 0.3], extrapolate: 'clamp',
            });
            return (
              <Animated.View key={i} style={[S.dot, { width: dotW, opacity: dotOpacity }]} />
            );
          })}
        </View>

        <TouchableOpacity activeOpacity={0.88} onPress={handleNext} style={S.ctaOuter}>
          <LinearGradient
            colors={SLIDES[activeIndex].ctaColors || ['#FF5C00', '#FF3D00']}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={S.ctaGradient}
          >
            <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800"
              style={{ fontFamily: F.bold, letterSpacing: 0.3 }}>
              {SLIDES[activeIndex].cta}
            </Text>
          </LinearGradient>
        </TouchableOpacity>
      </View>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Screen styles
// ─────────────────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0B0D15',
  },
  skipBtn: {
    position: 'absolute',
    right: rp(22),
    zIndex: 20,
  },
  slide: {
    width: SW,
    flex: 1,
    alignItems: 'center',
  },
  illustrationWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: safeTop + rp(40),
  },
  textWrap: {
    alignItems: 'center',
    paddingHorizontal: rp(36),
    paddingBottom: rp(120),
    gap: rp(14),
    width: '100%',
  },
  headline: {
    textAlign: 'center',
  },
  headlineWhite: {
    fontSize: rf(33),
    fontWeight: '900',
    color: '#FFFFFF',
    fontFamily: F.bold,
    letterSpacing: -0.5,
    lineHeight: rf(44),
  },
  headlineAccent: {
    fontSize: rf(33),
    fontWeight: '900',
    color: '#FF5C00',
    fontFamily: F.bold,
    letterSpacing: -0.5,
    lineHeight: rf(44),
  },
  subtitle: {
    fontSize: rf(15),
    color: 'rgba(255,255,255,0.52)',
    fontFamily: F.regular,
    textAlign: 'center',
    lineHeight: rf(24),
  },
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: rp(18),
    paddingTop: rp(16),
  },
  dotsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(7),
  },
  dot: {
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#FF5C00',
  },
  ctaOuter: {
    width: SW - rp(48),
    borderRadius: rs(16),
    overflow: 'hidden',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(8) },
    shadowOpacity: 0.4,
    shadowRadius: rs(18),
    elevation: 10,
  },
  ctaGradient: {
    height: rs(56),
    alignItems: 'center',
    justifyContent: 'center',
  },
});

// ─────────────────────────────────────────────────────────────────────────────
// Illustration styles
// ─────────────────────────────────────────────────────────────────────────────
const IL = StyleSheet.create({
  root: {
    width: SW * 0.84,
    height: rs(265),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Glow
  glowOuter: {
    position: 'absolute',
    width: rs(270),
    height: rs(270),
    borderRadius: rs(135),
    backgroundColor: 'rgba(255,107,53,0.07)',
  },
  glowMid: {
    position: 'absolute',
    width: rs(190),
    height: rs(190),
    borderRadius: rs(95),
    backgroundColor: 'rgba(255,159,67,0.10)',
  },
  glowCore: {
    position: 'absolute',
    width: rs(110),
    height: rs(110),
    borderRadius: rs(55),
    backgroundColor: 'rgba(255,200,100,0.11)',
  },

  // Wine glasses
  wineGlass: {
    position: 'absolute',
    alignItems: 'center',
    bottom: rs(12),
  },
  wineLeft: {
    left: rs(8),
    transform: [{ rotate: '-8deg' }],
  },
  wineRight: {
    right: rs(8),
    transform: [{ rotate: '8deg' }],
  },
  wineGlassBowl: {
    width: rs(50),
    height: rs(68),
    borderRadius: rs(4),
    borderBottomLeftRadius: rs(25),
    borderBottomRightRadius: rs(25),
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.32)',
    overflow: 'hidden',
  },
  wineGlassLiquid: {
    position: 'absolute',
    bottom: 0,
    left: rs(3),
    right: rs(3),
    height: rs(32),
    borderBottomLeftRadius: rs(23),
    borderBottomRightRadius: rs(23),
    backgroundColor: 'rgba(255,159,67,0.28)',
  },
  wineGlassStem: {
    width: rs(5),
    height: rs(26),
    backgroundColor: 'rgba(255,159,67,0.25)',
    borderRadius: rs(2),
  },
  wineGlassBase: {
    width: rs(34),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: 'rgba(255,159,67,0.25)',
  },

  // Bottle
  bottleWrap: {
    alignItems: 'center',
    zIndex: 2,
  },
  bottleCap: {
    width: rs(20),
    height: rs(11),
    borderRadius: rs(3),
    backgroundColor: '#CC8800',
    borderWidth: 1,
    borderColor: 'rgba(255,200,80,0.5)',
  },
  bottleNeck: {
    width: rs(26),
    height: rs(40),
    borderTopLeftRadius: rs(5),
    borderTopRightRadius: rs(5),
  },
  bottleBody: {
    width: rs(70),
    height: rs(125),
    borderRadius: rs(10),
    overflow: 'hidden',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.55,
    shadowRadius: rs(18),
    elevation: 14,
  },
  bottleShimmer: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: rs(26),
    height: '100%',
    borderRadius: rs(10),
  },
  bottleLabel: {
    position: 'absolute',
    top: rs(28),
    left: rs(15),
    right: rs(15),
    height: rs(42),
    borderRadius: rs(6),
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottleLabelText: {
    color: 'rgba(255,255,255,0.55)',
    fontSize: rf(13),
    fontWeight: '900',
    letterSpacing: 2,
  },
  bottleBase: {
    width: rs(76),
    height: rs(9),
    borderRadius: rs(5),
    backgroundColor: 'rgba(130,55,0,0.55)',
  },
  bubble: {
    position: 'absolute',
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    backgroundColor: 'rgba(255,220,120,0.32)',
  },

  // Track screen ring
  ringOuter: {
    width: rs(168),
    height: rs(168),
    borderRadius: rs(84),
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.18)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringMid: {
    width: rs(126),
    height: rs(126),
    borderRadius: rs(63),
    backgroundColor: 'rgba(255,159,67,0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: rs(92),
    height: rs(92),
    borderRadius: rs(46),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.65,
    shadowRadius: rs(18),
    elevation: 12,
  },
  chip: {
    position: 'absolute',
    backgroundColor: 'rgba(255,159,67,0.11)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.26)',
    borderRadius: rs(11),
    paddingHorizontal: rp(10),
    paddingVertical: rp(7),
    alignItems: 'center',
    minWidth: rs(58),
  },
  chipValue: {
    color: '#FF5C00',
    fontSize: rf(14),
    fontWeight: '900',
    fontFamily: F.bold,
  },
  chipLabel: {
    color: 'rgba(255,255,255,0.48)',
    fontSize: rf(10),
    fontWeight: '600',
    fontFamily: F.medium,
    marginTop: rp(2),
  },
  safeBadge: {
    position: 'absolute',
    bottom: rs(-6),
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.32)',
    borderRadius: rs(20),
    paddingHorizontal: rp(12),
    paddingVertical: rp(5),
  },
  safeBadgeText: {
    color: '#22C55E',
    fontSize: rf(11),
    fontWeight: '700',
    fontFamily: F.semibold,
  },

  // Connect screen
  orbitWrap: {
    width: rs(200),
    height: rs(200),
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerCircle: {
    width: rs(84),
    height: rs(84),
    borderRadius: rs(42),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'absolute',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.55,
    shadowRadius: rs(16),
    elevation: 12,
  },
  friendBubble: {
    position: 'absolute',
    backgroundColor: 'rgba(255,159,67,0.11)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  barChip: {
    position: 'absolute',
    flexDirection: 'row',
    gap: rp(5),
    alignItems: 'center',
    bottom: rs(-4),
    left: undefined,
    right: undefined,
    alignSelf: 'center',
  },

  // Sparkles
  sparkle: {
    position: 'absolute',
    color: 'rgba(255,159,67,0.52)',
    fontSize: rf(13),
    fontWeight: '900',
  },

});
