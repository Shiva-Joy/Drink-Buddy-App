import React, { useEffect, useRef } from 'react';
import { TouchableOpacity, Platform, View, StyleSheet, Linking, ScrollView, Animated } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Info, Heart, Star, Globe, Github,
  Twitter, Instagram, Mail, Shield, Zap, Wine,
  Users, MessageCircle, ChevronRight, ExternalLink,
  Award, Sparkles, Code, Coffee,
} from '@tamagui/lucide-icons';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';

export default function AboutScreen({ onBack }) {
  const features = [
    { Icon: Wine, label: 'Drink Tracking', desc: 'Track your sessions with smart warnings', color: '#C084FC' },
    { Icon: MessageCircle, label: 'Real-time Chat', desc: 'Encrypted messaging with friends', color: '#3B82F6' },
    { Icon: Sparkles, label: 'Stories', desc: 'Share moments that disappear in 24h', color: '#C084FC' },
    { Icon: Users, label: 'Social Rooms', desc: 'Join tasting rooms with friends', color: '#C084FC' },
    { Icon: Award, label: 'Achievements', desc: 'Earn badges and level up', color: '#C084FC' },
    { Icon: Shield, label: 'Privacy First', desc: 'End-to-end encrypted & secure', color: '#EF4444' },
  ];

  const team = [
    { name: 'Drink Buddy Team', role: 'Design & Development', color: '#C084FC' },
  ];

  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2000, useNativeDriver: false }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2000, useNativeDriver: false }),
      ])
    ).start();
  }, []);

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.25, 0.7],
  });

  const glowScale = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.15],
  });

  return (
    <View style={S.root}>
      <View style={S.root}>
        {/* ── Header ── */}
        <View style={S.header}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.6} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text
          color="#FFFFFF"
          fontSize={rf(18)}
          fontWeight="700"
          style={{ fontFamily: F.bold, flex: 1, textAlign: 'center', letterSpacing: 0.5 }}
        >
          About
        </Text>
        <View style={{ width: rs(40) }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: rp(20), paddingTop: rp(20), paddingBottom: rp(50) + safeBottom }}>

        {/* ── App Logo & Version ── */}
        <View style={S.logoCard}>
          <View style={S.logoGradientBg}>
            <View style={S.glowContainer}>
              <Animated.View style={[S.glowRing, { opacity: glowOpacity, transform: [{ scale: glowScale }] }]} />
              <View style={S.logoCircle}>
                <Wine size={rs(44)} color="#FFFFFF" />
              </View>
            </View>
          </View>
          <Text
            color="#2E2248"
            fontSize={rf(26)}
            fontWeight="800"
            style={{ fontFamily: F.extrabold, marginTop: rp(20), letterSpacing: 0.3 }}
          >
            Drink Buddy
          </Text>
          <View style={S.versionBadge}>
            <View style={S.versionDot} />
            <Text color="#16A34A" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>
              Version 1.0.0
            </Text>
          </View>
          <Text
            color="#6B7280"
            fontSize={rf(13)}
            fontWeight="400"
            style={{ fontFamily: F.regular, textAlign: 'center', marginTop: rp(12), lineHeight: rf(21), paddingHorizontal: rp(20) }}
          >
            Your personal sommelier in your pocket. Track drinks, chat with friends, and discover amazing bars.
          </Text>
        </View>

        {/* ── Feature Highlights ── */}
        <View style={S.sectionTitleRow}>
          <View style={S.sectionAccentLine} />
          <Text style={S.sectionTitle}>FEATURES</Text>
        </View>
        <View style={{ gap: rp(10), marginBottom: rp(24) }}>
          {features.map((f, i) => (
            <View key={i} style={S.featureCard}>
              <View style={[S.featureAccent, { backgroundColor: f.color }]} />
              <View style={[S.featureIcon, { backgroundColor: `${f.color}12` }]}>
                <f.Icon size={rs(22)} color={f.color} />
              </View>
              <View style={{ flex: 1, gap: rp(2) }}>
                <Text color="#2E2248" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  {f.label}
                </Text>
                <Text color="#9CA3AF" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, lineHeight: rf(17) }}>
                  {f.desc}
                </Text>
              </View>
            </View>
          ))}
        </View>

        {/* ── Links ── */}
        <View style={S.sectionTitleRow}>
          <View style={S.sectionAccentLine} />
          <Text style={S.sectionTitle}>LINKS</Text>
        </View>
        <View style={S.linksCard}>
          {[
            { label: 'Privacy Policy', Icon: Shield, color: '#C084FC', url: 'https://winewizard.app/privacy' },
            { label: 'Terms of Service', Icon: Globe, color: '#3B82F6', url: 'https://winewizard.app/terms' },
            { label: 'Rate Us', Icon: Star, color: '#C084FC', url: 'https://winewizard.app' },
            { label: 'Instagram', Icon: Instagram, color: '#C084FC', url: 'https://instagram.com/winewizard' },
            { label: 'Twitter / X', Icon: Twitter, color: '#3B82F6', url: 'https://twitter.com/winewizard' },
          ].map((link, i, arr) => (
            <TouchableOpacity
              key={i}
              activeOpacity={0.5}
              onPress={() => Linking.openURL(link.url).catch(() => {})}
              style={[S.linkRow, i === arr.length - 1 && { borderBottomWidth: 0 }]}
            >
              <View style={[S.linkIcon, { backgroundColor: `${link.color}14` }]}>
                <link.Icon size={rs(18)} color={link.color} />
              </View>
              <Text
                color="#2E2248"
                fontSize={rf(14)}
                fontWeight="600"
                style={{ fontFamily: F.medium, flex: 1 }}
              >
                {link.label}
              </Text>
              <View style={S.linkArrow}>
                <ExternalLink size={rs(13)} color="#C084FC" />
              </View>
            </TouchableOpacity>
          ))}
        </View>

        {/* ── Built With ── */}
        <View style={S.sectionTitleRow}>
          <View style={S.sectionAccentLine} />
          <Text style={S.sectionTitle}>BUILT WITH</Text>
        </View>
        <View style={S.techRow}>
          {['React Native', 'Expo', 'Node.js', 'MongoDB', 'Socket.IO', 'Cloudinary', 'Tamagui'].map((tech) => (
            <View key={tech} style={S.techChip}>
              <Code size={rs(11)} color="#C084FC" />
              <Text color="#2E2248" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                {tech}
              </Text>
            </View>
          ))}
        </View>

        {/* ── Footer ── */}
        <View style={S.footer}>
          <View style={S.footerDivider} />
          <View style={S.footerRow}>
            <Text color="#9CA3AF" fontSize={rf(13)} fontWeight="500" style={{ fontFamily: F.medium }}>
              Made with
            </Text>
            <Heart size={rs(14)} color="#EF4444" fill="#EF4444" />
            <Text color="#9CA3AF" fontSize={rf(13)} fontWeight="500" style={{ fontFamily: F.medium }}>
              by Drink Buddy Team
            </Text>
          </View>
          <Text color="#D1D5DB" fontSize={rf(11)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(4) }}>
            2024-2026 Drink Buddy. All rights reserved.
          </Text>
        </View>

      </ScrollView>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingTop: safeTop,
  },

  /* Header */
  header: {
    height: rs(60),
    paddingHorizontal: rp(20),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2E2248',
    backdropFilter: 'blur(20px)',
  },
  backBtn: {
    width: rs(40),
    height: rs(46),
    borderRadius: rs(20),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Logo card */
  logoCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rs(24),
    paddingBottom: rp(28),
    alignItems: 'center',
    marginBottom: rp(28),
    shadowColor: '#2E2248',
    shadowOffset: { width: 0, height: rs(8) },
    shadowOpacity: 0.35,
    shadowRadius: rs(24),
    elevation: 6,
    overflow: 'hidden',
  },
  logoGradientBg: {
    width: '100%',
    backgroundColor: '#2E2248',
    paddingTop: rp(32),
    paddingBottom: rp(32),
    alignItems: 'center',
    borderBottomLeftRadius: rs(40),
    borderBottomRightRadius: rs(40),
  },
  glowContainer: {
    width: rs(110),
    height: rs(110),
    alignItems: 'center',
    justifyContent: 'center',
  },
  glowRing: {
    position: 'absolute',
    width: rs(110),
    height: rs(110),
    borderRadius: rs(55),
    borderWidth: rs(2.5),
    borderColor: '#C084FC',
    backgroundColor: 'transparent',
  },
  logoCircle: {
    width: rs(88),
    height: rs(88),
    borderRadius: rs(28),
    backgroundColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.35,
    shadowRadius: rs(16),
    elevation: 8,
  },
  versionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(34,197,94,0.08)',
    borderRadius: rs(20),
    paddingHorizontal: rp(18),
    paddingVertical: rp(5),
    marginTop: rp(10),
    gap: rp(6),
  },
  versionDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#C084FC',
  },

  /* Section title */
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(16),
    gap: rp(8),
  },
  sectionAccentLine: {
    width: rs(3),
    height: rs(14),
    borderRadius: rs(2),
    backgroundColor: '#C084FC',
  },
  sectionTitle: {
    fontSize: rf(11),
    fontWeight: '800',
    color: '#2E2248',
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    fontFamily: F.bold,
  },

  /* Feature cards */
  featureCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: rs(20),
    paddingVertical: rp(18),
    paddingRight: rp(16),
    paddingLeft: rp(0),
    gap: rp(14),
    shadowColor: '#2E2248',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.04,
    shadowRadius: rs(8),
    elevation: 8,
    overflow: 'hidden',
  },
  featureAccent: {
    width: rs(4),
    height: '100%',
    borderTopLeftRadius: rs(16),
    borderBottomLeftRadius: rs(16),
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
  },
  featureIcon: {
    width: rs(46),
    height: rs(46),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: rp(16),
  },

  /* Links */
  linksCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rs(20),
    marginBottom: rp(24),
    overflow: 'hidden',
    shadowColor: '#2E2248',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.04,
    shadowRadius: rs(8),
    elevation: 8,
  },
  linkRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(18),
    paddingHorizontal: rp(20),
    gap: rp(14),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  linkIcon: {
    width: rs(40),
    height: rs(46),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  linkArrow: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(18),
    backgroundColor: 'rgba(192,132,252,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Tech chips */
  techRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
    marginBottom: rp(24),
  },
  techChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: rs(20),
    paddingHorizontal: rp(18),
    paddingVertical: rp(8),
    gap: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(1) },
    shadowOpacity: 0.35,
    shadowRadius: rs(4),
    elevation: 8,
  },

  /* Footer */
  footer: {
    alignItems: 'center',
    marginTop: rp(8),
    paddingBottom: rp(8),
  },
  footerDivider: {
    width: rs(40),
    height: rs(3),
    borderRadius: rs(2),
    backgroundColor: 'rgba(192,132,252,0.2)',
    marginBottom: rp(16),
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
  },
});
