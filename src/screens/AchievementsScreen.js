import React, { useRef, useEffect, useState } from 'react';
import { Animated, Easing, TouchableOpacity, Platform, View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Trophy, Medal, Gem, Crown, Wine, Target, Users, Flame,
  Heart, Zap, GlassWater, MapPin, Calendar, Clock, Sparkles, Lock, CheckCircle,
} from '@tamagui/lucide-icons';

import { useAuth } from '../context/AuthContext';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const ACHIEVEMENTS = [
  { id: 'first_sip', title: 'First Sip', desc: 'Complete your first session', Icon: GlassWater, color: '#C084FC', tier: 'bronze', progress: 1, goal: 1, unlocked: true, cat: 'tasting' },
  { id: 'explorer', title: 'Explorer', desc: 'Try 5 different drinks', Icon: Target, color: '#C084FC', tier: 'bronze', progress: 3, goal: 5, unlocked: false, cat: 'tasting' },
  { id: 'connoisseur', title: 'Connoisseur', desc: 'Complete 25 sessions', Icon: Wine, color: '#C084FC', tier: 'silver', progress: 8, goal: 25, unlocked: false, cat: 'tasting' },
  { id: 'master_taster', title: 'Master Taster', desc: 'Complete 100 sessions', Icon: Crown, color: '#C084FC', tier: 'gold', progress: 8, goal: 100, unlocked: false, cat: 'tasting' },
  { id: 'social_butterfly', title: 'Social Butterfly', desc: 'Add 5 friends', Icon: Users, color: '#C084FC', tier: 'bronze', progress: 3, goal: 5, unlocked: false, cat: 'social' },
  { id: 'room_host', title: 'Room Host', desc: 'Create your first room', Icon: Target, color: '#3B82F6', tier: 'bronze', progress: 1, goal: 1, unlocked: true, cat: 'social' },
  { id: 'party_starter', title: 'Party Starter', desc: 'Host room with 5+ people', Icon: Flame, color: '#EF4444', tier: 'silver', progress: 0, goal: 1, unlocked: false, cat: 'social' },
  { id: 'influencer', title: 'Influencer', desc: 'Get 50 reactions', Icon: Heart, color: '#C084FC', tier: 'gold', progress: 12, goal: 50, unlocked: false, cat: 'social' },
  { id: 'bar_hopper', title: 'Bar Hopper', desc: 'Visit 3 different bars', Icon: MapPin, color: '#C084FC', tier: 'bronze', progress: 1, goal: 3, unlocked: false, cat: 'discovery' },
  { id: 'city_crawler', title: 'City Crawler', desc: 'Visit 10 different bars', Icon: MapPin, color: '#3B82F6', tier: 'silver', progress: 1, goal: 10, unlocked: false, cat: 'discovery' },
  { id: 'weekly_regular', title: 'Weekly Regular', desc: 'Log 3 weeks in a row', Icon: Calendar, color: '#C084FC', tier: 'bronze', progress: 1, goal: 3, unlocked: false, cat: 'streaks' },
  { id: 'dedicated', title: 'Dedicated', desc: 'Use app for 30 days', Icon: Clock, color: '#C084FC', tier: 'silver', progress: 5, goal: 30, unlocked: false, cat: 'streaks' },
];

const CATEGORIES = [
  { key: 'tasting', label: 'Tasting', Icon: Wine },
  { key: 'social', label: 'Social', Icon: Users },
  { key: 'discovery', label: 'Discovery', Icon: MapPin },
  { key: 'streaks', label: 'Streaks', Icon: Flame },
];

function AchievementItem({ a, index }) {
  const scaleIn = useRef(new Animated.Value(0.9)).current;
  const opIn = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scaleIn, { toValue: 1, friction: 8, tension: 60, delay: index * 50, useNativeDriver: true }),
      Animated.timing(opIn, { toValue: 1, duration: 300, delay: index * 50, useNativeDriver: true }),
    ]).start();
  }, []);

  const pct = Math.min(a.progress / a.goal, 1);

  return (
    <Animated.View style={{ transform: [{ scale: scaleIn }], opacity: opIn, marginBottom: rp(12) }}>
      <View style={[S.achievementCard, a.unlocked && S.achievementCardUnlocked]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(14) }}>
          {/* Icon */}
          <View style={[S.iconCircle, a.unlocked && { backgroundColor: `${a.color}15`, borderColor: `${a.color}30` }]}>
            {a.unlocked ? (
              <a.Icon size={rs(22)} color={a.color} />
            ) : (
              <Lock size={rs(18)} color="rgba(255,255,255,0.3)" />
            )}
          </View>

          {/* Info */}
          <View style={{ flex: 1 }}>
            <Text
              color={a.unlocked ? '#FFFFFF' : 'rgba(255,255,255,0.6)'}
              fontSize={rf(15)}
              fontWeight="600"
              style={{ fontFamily: F.semibold, marginBottom: rp(2) }}
            >
              {a.title}
            </Text>
            <Text
              color="rgba(255,255,255,0.5)"
              fontSize={rf(12)}
              style={{ fontFamily: F.regular }}
            >
              {a.desc}
            </Text>

            {/* Progress bar */}
            {!a.unlocked && (
              <View style={{ marginTop: rp(8) }}>
                <View style={S.progressTrack}>
                  <View style={[S.progressFill, { width: `${Math.max(4, pct * 100)}%`, backgroundColor: a.color }]} />
                </View>
                <Text
                  color="rgba(255,255,255,0.4)"
                  fontSize={rf(10)}
                  style={{ fontFamily: F.medium, marginTop: rp(4) }}
                >
                  {a.progress} / {a.goal}
                </Text>
              </View>
            )}
          </View>

          {/* Status */}
          {a.unlocked ? (
            <View style={[S.statusBadge, { backgroundColor: `${a.color}15` }]}>
              <CheckCircle size={rs(16)} color={a.color} />
            </View>
          ) : (
            <View style={S.statusBadge}>
              <Text
                color="rgba(255,255,255,0.5)"
                fontSize={rf(11)}
                fontWeight="600"
                style={{ fontFamily: F.semibold }}
              >
                {Math.round(pct * 100)}%
              </Text>
            </View>
          )}
        </View>
      </View>
    </Animated.View>
  );
}

function CategorySection({ cat, items }) {
  if (items.length === 0) return null;
  
  return (
    <View style={{ marginBottom: rp(24) }}>
      <View style={S.categoryHeader}>
        <View style={S.categoryIcon}>
          <cat.Icon size={rs(14)} color="#C084FC" />
        </View>
        <Text
          color="#FFFFFF"
          fontSize={rf(13)}
          fontWeight="600"
          style={{ fontFamily: F.semibold, textTransform: 'uppercase', letterSpacing: rs(1) }}
        >
          {cat.label}
        </Text>
      </View>
      {items.map((a, idx) => (
        <AchievementItem key={a.id} a={a} index={idx} />
      ))}
    </View>
  );
}

export default function AchievementsScreen({ onBack }) {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('all');
  
  const stats = user?.drinkingStats || {};
  const friendCount = user?.friends?.filter(f => f.status === 'accepted')?.length || 0;

  // Dynamic progress
  const achievements = ACHIEVEMENTS.map(a => {
    if (a.id === 'first_sip') return { ...a, progress: Math.min(stats.totalSessions || 0, 1), unlocked: (stats.totalSessions || 0) >= 1 };
    if (a.id === 'connoisseur') return { ...a, progress: stats.totalSessions || 0, unlocked: (stats.totalSessions || 0) >= 25 };
    if (a.id === 'master_taster') return { ...a, progress: stats.totalSessions || 0, unlocked: (stats.totalSessions || 0) >= 100 };
    if (a.id === 'social_butterfly') return { ...a, progress: friendCount, unlocked: friendCount >= 5 };
    return a;
  });

  const unlocked = achievements.filter(a => a.unlocked).length;
  const total = achievements.length;
  const overallPct = unlocked / total;

  const filtered = activeTab === 'all' ? achievements :
    activeTab === 'unlocked' ? achievements.filter(a => a.unlocked) :
    achievements.filter(a => !a.unlocked);

  const TABS = [
    { key: 'all', label: 'All' },
    { key: 'unlocked', label: 'Unlocked' },
    { key: 'locked', label: 'Locked' },
  ];

  const groupedByCategory = CATEGORIES.map(cat => ({
    ...cat,
    items: filtered.filter(a => a.cat === cat.key),
  }));

  return (
    <View style={S.root}>
      {/* Particles */}
      <View style={S.particle1} />
      <View style={S.particle2} />
      <View style={S.particle3} />
      <View style={S.particle4} />

      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.6} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text
          color="#FFFFFF"
          fontSize={rf(18)}
          fontWeight="700"
          style={{ fontFamily: F.bold, flex: 1 }}
        >
          Achievements
        </Text>
        <View style={S.headerBadge}>
          <Trophy size={rs(14)} color="#C084FC" />
          <Text
            color="#C084FC"
            fontSize={rf(12)}
            fontWeight="700"
            style={{ fontFamily: F.bold }}
          >
            {unlocked}/{total}
          </Text>
        </View>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safeBottom + rp(30) }}>
        {/* Stats Banner */}
        <View style={S.statsBanner}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(16) }}>
            {/* Progress Circle */}
            <View style={S.progressCircle}>
              <View style={[S.progressCircleInner, { borderColor: '#C084FC', borderTopWidth: rs(3), borderRightWidth: overallPct > 0.25 ? rs(3) : 0, borderBottomWidth: overallPct > 0.5 ? rs(3) : 0, borderLeftWidth: overallPct > 0.75 ? rs(3) : 0 }]} />
              <View style={S.progressCircleCenter}>
                <Text
                  color="#FFFFFF"
                  fontSize={rf(20)}
                  fontWeight="800"
                  style={{ fontFamily: F.extrabold }}
                >
                  {Math.round(overallPct * 100)}%
                </Text>
              </View>
            </View>

            {/* Stats */}
            <View style={{ flex: 1 }}>
              <Text
                color="rgba(255,255,255,0.6)"
                fontSize={rf(11)}
                fontWeight="600"
                style={{ fontFamily: F.semibold, textTransform: 'uppercase', letterSpacing: rs(1), marginBottom: rp(4) }}
              >
                Progress
              </Text>
              <Text
                color="#FFFFFF"
                fontSize={rf(16)}
                fontWeight="700"
                style={{ fontFamily: F.bold, marginBottom: rp(4) }}
              >
                {unlocked} Unlocked
              </Text>
              <Text
                color="rgba(255,255,255,0.5)"
                fontSize={rf(12)}
                style={{ fontFamily: F.regular }}
              >
                {total - unlocked} remaining
              </Text>
            </View>
          </View>

          {/* Progress Bar */}
          <View style={{ marginTop: rp(16) }}>
            <View style={S.progressTrack}>
              <View style={[S.progressFill, { width: `${Math.max(4, overallPct * 100)}%`, backgroundColor: '#C084FC' }]} />
            </View>
          </View>
        </View>

        {/* Tabs */}
        <View style={S.tabsContainer}>
          {TABS.map(tab => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.7}
                onPress={() => setActiveTab(tab.key)}
                style={[S.tab, active && S.tabActive]}
              >
                <Text
                  color={active ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
                  fontSize={rf(13)}
                  fontWeight={active ? '600' : '500'}
                  style={{ fontFamily: active ? F.semibold : F.regular }}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Achievement List */}
        <View style={{ paddingHorizontal: rp(20) }}>
          {filtered.length === 0 ? (
            <View style={S.emptyState}>
              <View style={S.emptyIcon}>
                <Trophy size={rs(32)} color="rgba(255,255,255,0.3)" />
              </View>
              <Text
                color="rgba(255,255,255,0.6)"
                fontSize={rf(15)}
                fontWeight="600"
                style={{ fontFamily: F.semibold, marginTop: rp(16) }}
              >
                No achievements yet
              </Text>
              <Text
                color="rgba(255,255,255,0.4)"
                fontSize={rf(13)}
                style={{ fontFamily: F.regular, marginTop: rp(6), textAlign: 'center' }}
              >
                Keep exploring to unlock badges
              </Text>
            </View>
          ) : (
            groupedByCategory.map(cat => (
              <CategorySection key={cat.key} cat={cat} items={cat.items} />
            ))
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1D29', paddingTop: safeTop },

  particle1: { position: 'absolute', top: hp(10), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(192,132,252,0.2)' },
  particle2: { position: 'absolute', top: hp(30), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(168,85,247,0.15)' },
  particle3: { position: 'absolute', top: hp(60), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)' },
  particle4: { position: 'absolute', bottom: hp(20), right: wp(10), width: rs(5), height: rs(5), borderRadius: rs(2.5), backgroundColor: 'rgba(192,132,252,0.15)' },

  header: { height: rs(56), paddingHorizontal: rp(20), flexDirection: 'row', alignItems: 'center', gap: rp(12), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  backBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  headerBadge: { flexDirection: 'row', alignItems: 'center', gap: rp(6), backgroundColor: 'rgba(192,132,252,0.1)', paddingHorizontal: rp(12), paddingVertical: rp(6), borderRadius: rs(12), borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  statsBanner: { backgroundColor: 'rgba(255,255,255,0.03)', marginHorizontal: rp(20), marginTop: rp(20), marginBottom: rp(20), padding: rp(20), borderRadius: rs(16), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  
  progressCircle: { width: rs(80), height: rs(80), alignItems: 'center', justifyContent: 'center', position: 'relative' },
  progressCircleInner: { position: 'absolute', width: rs(80), height: rs(80), borderRadius: rs(40), borderWidth: 0, borderColor: 'rgba(255,255,255,0.1)', transform: [{ rotate: '-90deg' }] },
  progressCircleCenter: { width: rs(64), height: rs(64), borderRadius: rs(32), backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  tabsContainer: { flexDirection: 'row', gap: rp(8), paddingHorizontal: rp(20), marginBottom: rp(20) },
  tab: { flex: 1, paddingVertical: rp(10), alignItems: 'center', borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  tabActive: { backgroundColor: 'rgba(192,132,252,0.15)', borderColor: 'rgba(192,132,252,0.3)' },

  categoryHeader: { flexDirection: 'row', alignItems: 'center', gap: rp(10), marginBottom: rp(12), paddingHorizontal: rp(4) },
  categoryIcon: { width: rs(28), height: rs(28), borderRadius: rs(8), backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  achievementCard: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  achievementCardUnlocked: { borderColor: 'rgba(192,132,252,0.2)' },

  iconCircle: { width: rs(48), height: rs(48), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  progressTrack: { height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(255,255,255,0.1)', overflow: 'hidden' },
  progressFill: { height: '100%', borderRadius: rs(2) },

  statusBadge: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  emptyState: { alignItems: 'center', paddingVertical: rp(60) },
  emptyIcon: { width: rs(80), height: rs(80), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
});
