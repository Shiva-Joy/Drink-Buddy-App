import React, { useEffect, useState, useMemo, useCallback } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity, RefreshControl, ActivityIndicator } from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';
import {
  ArrowLeft, Heart, Droplets, Clock, Utensils, Moon, ShieldAlert, AlertTriangle,
  Activity, Dumbbell, Flame, Zap, Sunrise, Target, Award, CalendarOff, TrendingDown,
  Apple, BookOpen, PauseCircle, Users, BarChart3, TrendingUp, Lightbulb, Shield,
  AlertCircle, Wine,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

// ── Icon name → Lucide component map (matches backend tip icons) ──
const ICON_MAP = {
  Droplets, AlertTriangle, Clock, Utensils, Moon, Heart, ShieldAlert,
  Activity, Dumbbell, Flame, Zap, Sunrise, Stretch: Activity,
  Target, Award, CalendarOff, TrendingDown, Apple, BookOpen,
  PauseCircle, Users,
};

export default function HealthReportScreen({ onBack }) {
  const { showToast } = useToast();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [tipsTab, setTipsTab] = useState('health'); // 'health' | 'workout' | 'improve'

  const load = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    try {
      const res = await api.getHealthReport();
      setData(res);
    } catch (err) {
      showToast(err?.message || 'Failed to load health report', 'error');
    }
    setLoading(false);
    setRefreshing(false);
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const onRefresh = useCallback(() => { setRefreshing(true); load(true); }, [load]);

  // Pick tips based on tab
  const currentTips = useMemo(() => {
    if (!data) return [];
    if (tipsTab === 'workout') return data.workoutTips || [];
    if (tipsTab === 'improve') return data.improvementTips || [];
    return data.healthTips || [];
  }, [data, tipsTab]);

  // Loading
  if (loading && !data) {
    return (
      <View style={S.root}>
        <Header onBack={onBack} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
          <WineGlassLoader size="large" color="#FF5C00" />
          <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} marginTop={rp(12)} style={{ fontFamily: F.regular }}>
            Analyzing your drinking history…
          </Text>
        </View>
      </View>
    );
  }

  if (!data) {
    return (
      <View style={S.root}>
        <Header onBack={onBack} />
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: rp(30) }}>
          <AlertCircle size={rs(48)} color="#EF4444" />
          <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" marginTop={rp(14)} style={{ fontFamily: F.bold }}>
            Unable to load report
          </Text>
          <TouchableOpacity activeOpacity={0.75} onPress={() => load()} style={{ marginTop: rp(16), backgroundColor: '#FF5C00', paddingHorizontal: rp(22), paddingVertical: rp(10), borderRadius: rs(999) }}>
            <Text color="#0F1118" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>Try Again</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const { summary, alcoholLevel, weeklyTrend, riskAssessment } = data;
  const score = riskAssessment.score;
  const scoreColor = score >= 75 ? '#22C55E' : score >= 50 ? '#FBBF24' : score >= 30 ? '#F97316' : '#EF4444';
  const maxTrendDrinks = Math.max(4, ...weeklyTrend.map(d => d.drinks));

  return (
    <View style={S.root}>
      <Header onBack={onBack} />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: rp(40) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5C00" />}
      >
        {/* ═══ HEALTH SCORE HERO ═══ */}
        <View style={{ alignItems: 'center', paddingTop: rp(24), paddingBottom: rp(28) }}>
          <View style={{ position: 'relative', width: rs(180), height: rs(180), alignItems: 'center', justifyContent: 'center' }}>
            {/* Outer ring */}
            <View style={[S.scoreRingOuter, { borderColor: scoreColor + '30' }]} />
            {/* Inner circle with gradient */}
            <LinearGradient
              colors={[scoreColor + '22', scoreColor + '08']}
              style={S.scoreRingInner}
            >
              <Text color={scoreColor} fontSize={rf(48)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -1.5 }}>
                {score}
              </Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.bold, letterSpacing: 1, marginTop: rp(-2) }}>
                HEALTH SCORE
              </Text>
            </LinearGradient>
          </View>
          <View style={{ marginTop: rp(16), flexDirection: 'row', alignItems: 'center', gap: rp(8), backgroundColor: scoreColor + '15', paddingHorizontal: rp(14), paddingVertical: rp(7), borderRadius: rs(999) }}>
            <Shield size={rs(13)} color={scoreColor} />
            <Text color={scoreColor} fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>
              {riskAssessment.label}
            </Text>
          </View>
        </View>

        {/* ═══ QUICK STATS GRID ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={{ flexDirection: 'row', gap: rp(10), marginBottom: rp(10) }}>
            <StatCard
              icon={<Wine size={rs(16)} color="#FF5C00" />}
              label="This Week"
              value={summary.weeklyDrinks}
              sub={`${summary.weeklyDrinks <= 14 ? 'within' : 'over'} limit (${riskAssessment.weeklyLimit})`}
              color="#FF5C00"
            />
            <StatCard
              icon={<Activity size={rs(16)} color="#3B82F6" />}
              label="Sessions"
              value={summary.totalSessions}
              sub="last 30 days"
              color="#3B82F6"
            />
          </View>
          <View style={{ flexDirection: 'row', gap: rp(10), marginBottom: rp(10) }}>
            <StatCard
              icon={<Clock size={rs(16)} color="#A855F7" />}
              label="Total Hours"
              value={summary.totalHours.toFixed(1)}
              sub="spent drinking"
              color="#A855F7"
            />
            <StatCard
              icon={<Target size={rs(16)} color="#22C55E" />}
              label="Rest Days"
              value={summary.restDaysInWeek}
              sub="of last 7 days"
              color="#22C55E"
            />
          </View>
        </View>

        {/* ═══ WEEKLY USAGE GAUGE ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={S.cardBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(12) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                <TrendingUp size={rs(15)} color="#FF5C00" />
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Weekly Alcohol Usage</Text>
              </View>
              <Text color={riskAssessment.weeklyUsagePercent > 100 ? '#EF4444' : '#FF5C00'} fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>
                {riskAssessment.weeklyUsagePercent}%
              </Text>
            </View>
            <View style={S.gaugeTrack}>
              <LinearGradient
                colors={riskAssessment.weeklyUsagePercent > 100 ? ['#EF4444', '#DC2626'] : riskAssessment.weeklyUsagePercent > 50 ? ['#FBBF24', '#F59E0B'] : ['#22C55E', '#16A34A']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={[S.gaugeFill, { width: `${Math.min(100, riskAssessment.weeklyUsagePercent)}%` }]}
              />
            </View>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginTop: rp(8) }}>
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(10)} style={{ fontFamily: F.regular }}>0</Text>
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(10)} style={{ fontFamily: F.regular }}>
                Low-risk limit: {riskAssessment.weeklyLimit} drinks/week (WHO)
              </Text>
            </View>
          </View>
        </View>

        {/* ═══ 7-DAY TREND CHART ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={S.cardBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(16) }}>
              <BarChart3 size={rs(15)} color="#3B82F6" />
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>7-Day Trend</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between', height: rs(120), gap: rp(6) }}>
              {weeklyTrend.map((d, i) => {
                const h = d.drinks === 0 ? rs(6) : Math.max(rs(10), (d.drinks / maxTrendDrinks) * rs(100));
                const barColor = d.drinks === 0 ? 'rgba(255,255,255,0.08)' : d.drinks > 3 ? '#EF4444' : d.drinks > 1 ? '#FBBF24' : '#22C55E';
                return (
                  <View key={i} style={{ flex: 1, alignItems: 'center', justifyContent: 'flex-end', gap: rp(6) }}>
                    {d.drinks > 0 && (
                      <Text color={barColor} fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold }}>{d.drinks}</Text>
                    )}
                    <View style={{ width: '90%', height: h, backgroundColor: barColor, borderTopLeftRadius: rs(4), borderTopRightRadius: rs(4) }} />
                    <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium }}>{d.day.slice(0, 1)}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* ═══ BAC / ALCOHOL LEVEL ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={S.cardBox}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(14) }}>
              <Droplets size={rs(15)} color="#3B82F6" />
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Alcohol Level Estimate</Text>
            </View>
            <View style={{ flexDirection: 'row', gap: rp(10) }}>
              {/* Recent BAC */}
              <View style={[S.bacCard, { backgroundColor: alcoholLevel.recentClass.color + '12', borderColor: alcoholLevel.recentClass.color + '30' }]}>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.medium, textTransform: 'uppercase', letterSpacing: 0.5 }}>Current</Text>
                <Text color={alcoholLevel.recentClass.color} fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(4) }}>
                  {(alcoholLevel.recentBAC * 100).toFixed(1)}‰
                </Text>
                <Text color={alcoholLevel.recentClass.color} fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2) }}>
                  {alcoholLevel.recentClass.label}
                </Text>
              </View>
              {/* Peak this week */}
              <View style={[S.bacCard, { backgroundColor: alcoholLevel.peakClass.color + '12', borderColor: alcoholLevel.peakClass.color + '30' }]}>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.medium, textTransform: 'uppercase', letterSpacing: 0.5 }}>Peak (7d)</Text>
                <Text color={alcoholLevel.peakClass.color} fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(4) }}>
                  {(alcoholLevel.peakBAC * 100).toFixed(1)}‰
                </Text>
                <Text color={alcoholLevel.peakClass.color} fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2) }}>
                  {alcoholLevel.peakClass.label}
                </Text>
              </View>
            </View>
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(10), fontStyle: 'italic' }}>
              Estimate based on 70 kg body weight · Widmark formula · Not for legal/medical use
            </Text>
          </View>
        </View>

        {/* ═══ WARNINGS ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={[S.cardBox, { borderColor: 'rgba(251,191,36,0.15)' }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(14) }}>
              <AlertCircle size={rs(15)} color="#FBBF24" />
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Key Insights</Text>
            </View>
            {riskAssessment.warnings.map((w, i) => (
              <View key={i} style={{ flexDirection: 'row', gap: rp(10), marginBottom: i < riskAssessment.warnings.length - 1 ? rp(10) : 0 }}>
                <View style={{ width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#FBBF24', marginTop: rp(7) }} />
                <Text color="rgba(255,255,255,0.78)" fontSize={rf(12.5)} style={{ fontFamily: F.regular, flex: 1, lineHeight: rf(19) }}>
                  {w}
                </Text>
              </View>
            ))}
          </View>
        </View>

        {/* ═══ TIPS SECTION WITH TABS ═══ */}
        <View style={{ paddingHorizontal: rp(16), marginBottom: rp(20) }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(12) }}>
            <Lightbulb size={rs(16)} color="#FF5C00" />
            <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>
              Personalized Tips
            </Text>
          </View>
          {/* Tab pills */}
          <View style={{ flexDirection: 'row', gap: rp(6), marginBottom: rp(14) }}>
            <TipTab active={tipsTab === 'health'} label="Health" onPress={() => setTipsTab('health')} />
            <TipTab active={tipsTab === 'workout'} label="Workout" onPress={() => setTipsTab('workout')} />
            <TipTab active={tipsTab === 'improve'} label="Improve" onPress={() => setTipsTab('improve')} />
          </View>
          {/* Tip cards */}
          <View style={{ gap: rp(10) }}>
            {currentTips.map((tip, i) => {
              const Icon = ICON_MAP[tip.icon] || Heart;
              return (
                <View key={i} style={S.tipCard}>
                  <View style={[S.tipIcon, { backgroundColor: (tip.color || '#FF5C00') + '18' }]}>
                    <Icon size={rs(18)} color={tip.color || '#FF5C00'} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="800" style={{ fontFamily: F.bold }}>
                      {tip.title}
                    </Text>
                    <Text color="rgba(255,255,255,0.65)" fontSize={rf(12)} style={{ fontFamily: F.regular, marginTop: rp(3), lineHeight: rf(18) }}>
                      {tip.desc}
                    </Text>
                  </View>
                </View>
              );
            })}
          </View>
        </View>

        {/* Disclaimer */}
        <View style={{ paddingHorizontal: rp(20), paddingTop: rp(8), paddingBottom: rp(24) }}>
          <Text color="rgba(255,255,255,0.32)" fontSize={rf(10.5)} style={{ fontFamily: F.regular, textAlign: 'center', lineHeight: rf(16) }}>
            This report is an informational estimate based on your logged sessions.{'\n'}
            Consult a medical professional for personalized health advice.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/* ──────────────── Sub-components ──────────────── */
function Header({ onBack }) {
  return (
    <View style={S.header}>
      <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.headerBtn}>
        <ArrowLeft size={rs(19)} color="#FFFFFF" />
      </TouchableOpacity>
      <View>
        <Text color="rgba(255,255,255,0.55)" fontSize={rf(10.5)} fontWeight="600" style={{ fontFamily: F.medium }}>Your Wellness</Text>
        <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(-2), letterSpacing: -0.3 }}>
          Health Report
        </Text>
      </View>
      <View style={{ width: rs(40) }} />
    </View>
  );
}

function StatCard({ icon, label, value, sub, color }) {
  return (
    <View style={S.statCard}>
      <View style={[S.statIconWrap, { backgroundColor: color + '18' }]}>{icon}</View>
      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)} fontWeight="700" style={{ fontFamily: F.medium, marginTop: rp(10), textTransform: 'uppercase', letterSpacing: 0.4 }}>
        {label}
      </Text>
      <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(3), letterSpacing: -0.5 }}>
        {value}
      </Text>
      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(2) }} numberOfLines={1}>
        {sub}
      </Text>
    </View>
  );
}

function TipTab({ active, label, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={{ flex: 1 }}>
      <View style={[S.tipTab, active && S.tipTabActive]}>
        <Text color={active ? '#0E0E0E' : 'rgba(255,255,255,0.6)'} fontSize={rf(12)} fontWeight="800" style={{ fontFamily: F.bold }}>
          {label}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/* ──────────────── Styles ──────────────── */
const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },
  header: {
    paddingTop: safeTop + rp(8),
    paddingHorizontal: rp(16),
    paddingBottom: rp(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  headerBtn: {
    width: rs(40), height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center', justifyContent: 'center',
  },
  scoreRingOuter: {
    position: 'absolute',
    width: rs(180), height: rs(180),
    borderRadius: rs(90),
    borderWidth: rs(8),
  },
  scoreRingInner: {
    width: rs(156), height: rs(156),
    borderRadius: rs(78),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cardBox: {
    backgroundColor: '#111111',
    borderRadius: rs(16),
    padding: rp(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  gaugeTrack: {
    height: rs(10),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: rs(5),
    overflow: 'hidden',
  },
  gaugeFill: {
    height: '100%',
    borderRadius: rs(5),
  },
  bacCard: {
    flex: 1,
    borderRadius: rs(12),
    padding: rp(14),
    borderWidth: 1,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111111',
    borderRadius: rs(14),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  statIconWrap: {
    width: rs(32), height: rs(32),
    borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
  },
  tipTab: {
    paddingVertical: rp(9),
    borderRadius: rs(999),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  tipTabActive: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
  },
  tipCard: {
    flexDirection: 'row',
    gap: rp(12),
    backgroundColor: '#111111',
    borderRadius: rs(14),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  tipIcon: {
    width: rs(40), height: rs(40),
    borderRadius: rs(12),
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
});
