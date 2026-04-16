import React from 'react';
import { Image, Platform, KeyboardAvoidingView, ScrollView, View, StyleSheet, Dimensions } from 'react-native';
import { Text } from 'tamagui';
import splashImage from '../../assets/splash-icon.png';
import { colors } from '../theme/responsive';

const { width: W } = Dimensions.get('window');

export default function AuthShell({ children, titleTop, titleMain, subtitle }) {
  return (
    <View style={S.root}>
      {/* Floating decorative particles */}
      <View style={S.particle1} />
      <View style={S.particle2} />
      <View style={S.particle3} />
      <View style={S.particle4} />
      <View style={S.particle5} />
      <View style={S.particle6} />

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1, width: '100%' }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={S.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Header */}
          <View style={S.header}>
            {/* Logo */}
            <View style={S.logoWrap}>
              <View style={S.logoGlow} />
              <View style={S.logoCard}>
                <View style={S.logoInnerRing}>
                  <Image source={splashImage} style={S.logoImg} resizeMode="contain" />
                </View>
              </View>
            </View>

            {/* Title */}
            <Text style={S.titlePre}>{titleTop}</Text>
            <View style={S.titleRow}>
              <Text style={S.titleDark}>Drink</Text>
              <Text style={S.titleOrange}>Buddy</Text>
            </View>
            <View style={S.dividerRow}>
              <View style={S.dividerDot} />
              <View style={S.divider} />
              <View style={S.dividerDot} />
            </View>
            <Text style={S.subtitle}>{subtitle}</Text>
          </View>

          {/* Form Card */}
          <View style={S.card}>
            <View style={S.cardAccentTop} />
            {children}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1, overflow: 'hidden',
    backdropFilter: 'blur(20px)',
  },

  /* Floating Particles */
  particle1: {
    position: 'absolute',
    top: '8%',
    left: '15%',
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: 'rgba(192,132,252,0.4)',
  },
  particle2: {
    position: 'absolute',
    top: '25%',
    right: '12%',
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: 'rgba(168,85,247,0.35)',
  },
  particle3: {
    position: 'absolute',
    top: '50%',
    left: '8%',
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: 'rgba(40,30,60,0.7)',
  },
  particle4: {
    position: 'absolute',
    top: '70%',
    right: '18%',
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: 'rgba(192,132,252,0.2)',
  },
  particle5: {
    position: 'absolute',
    bottom: '15%',
    left: '20%',
    width: 5,
    height: 5,
    borderRadius: 2.5,
    backgroundColor: 'rgba(168,85,247,0.25)',
  },
  particle6: {
    position: 'absolute',
    bottom: '35%',
    right: '10%',
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: 'rgba(255,255,255,0.1)',
  },

  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: 24,
    paddingTop: Platform.OS === 'ios' ? 60 : 40,
    paddingBottom: 44,
  },

  /* Header */
  header: {
    alignItems: 'center', marginBottom: 40,
    backdropFilter: 'blur(20px)',
  },
  logoWrap: {
    marginBottom: 26, alignItems: 'center', justifyContent: 'center',
  },
  logoGlow: {
    position: 'absolute',
    width: 110, height: 110, borderRadius: 55,
    backgroundColor: 'rgba(192,132,252,0.1)',
  },
  logoCard: {
    width: 88, height: 88, borderRadius: 28,
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(192,132,252,0.25)',
    ...Platform.select({
      ios: { shadowColor: '#C084FC', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 20 },
      android: { elevation: 10 },
    }),
  },
  logoInnerRing: {
    width: 65, height: 65, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
  },
  logoImg: { width: 42, height: 42, borderRadius: 16 },

  titlePre: {
    color: 'rgba(255,255,255,0.9)', fontSize: 12,
    fontWeight: '800', letterSpacing: 5,
    textTransform: 'uppercase', marginBottom: 10,
  },
  titleRow: { flexDirection: 'row', alignItems: 'baseline', marginBottom: 4 },
  titleDark: { color: '#FFFFFF', fontSize: 36, fontWeight: '900', letterSpacing: 1 },
  titleOrange: { color: '#FFB366', fontSize: 36, fontWeight: '900', letterSpacing: 1 },

  dividerRow: {
    flexDirection: 'row', alignItems: 'center', marginVertical: 16,
  },
  dividerDot: {
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: 'rgba(192,132,252,0.6)', opacity: 0.8,
  },
  divider: {
    width: 40, height: 3, borderRadius: 1.5,
    backgroundColor: 'rgba(192,132,252,0.6)', marginHorizontal: 10,
  },

  subtitle: {
    color: 'rgba(255,255,255,0.9)', fontSize: 15,
    fontWeight: '500', textAlign: 'center', maxWidth: '85%',
    lineHeight: 22,
  },

  /* Card */
  card: {
    backgroundColor: 'rgba(40,30,60,0.8)',
    borderRadius: 32, paddingHorizontal: 24, paddingTop: 36, paddingBottom: 30,
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)',
    overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#A855F7', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.2, shadowRadius: 28 },
      android: { elevation: 8 },
    }),
  },
  cardAccentTop: {
    position: 'absolute', top: 0, left: 30, right: 30,
    height: 4, borderBottomLeftRadius: 4, borderBottomRightRadius: 4,
    backgroundColor: '#C084FC', opacity: 0.8,
  },
});
