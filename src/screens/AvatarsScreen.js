import React, { useRef, useEffect, useState, useMemo } from 'react';
import {
  Animated, StyleSheet, View, TouchableOpacity, ScrollView,
  TextInput, Dimensions,
} from 'react-native';
import { Text } from 'tamagui';
import { ArrowLeft, Search, Check, Sparkles } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { AVATARS } from '../constants/avatars';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

const { width: SW } = Dimensions.get('window');
const COL_COUNT = 2;
const GRID_GAP = rp(14);
const CARD_W = (SW - rp(20) * 2 - GRID_GAP) / COL_COUNT;

/* ═══ Avatar Card ═══ */
function AvatarCard({ avatar, selected, onPress, delay }) {
  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleIn = useRef(new Animated.Value(0.85)).current;
  const bounceA = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.spring(scaleIn, { toValue: 1, tension: 60, friction: 8, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  // Subtle float animation on the emoji
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounceA, { toValue: 1, duration: 2000 + delay * 3, useNativeDriver: true }),
        Animated.timing(bounceA, { toValue: 0, duration: 2000 + delay * 3, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const floatY = bounceA.interpolate({ inputRange: [0, 1], outputRange: [0, -6] });

  return (
    <Animated.View style={{ opacity: fadeIn, transform: [{ scale: scaleIn }] }}>
      <TouchableOpacity activeOpacity={0.85} onPress={onPress}>
        <View style={[S.card, { width: CARD_W }]}>
          <LinearGradient
            colors={avatar.gradient}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />

          {/* Selected ring */}
          {selected && (
            <View style={[S.selectedRing, { borderColor: avatar.color }]} />
          )}

          {/* Check badge when selected */}
          {selected && (
            <View style={[S.selectedBadge, { backgroundColor: avatar.color }]}>
              <Check size={rs(14)} color="#FFF" strokeWidth={3} />
            </View>
          )}

          {/* Emoji (floating) */}
          <Animated.View style={[S.emojiWrap, { transform: [{ translateY: floatY }] }]}>
            <View style={S.emojiCircle}>
              <Text style={S.emojiText}>{avatar.emoji}</Text>
            </View>
          </Animated.View>

          {/* Name + tagline */}
          <View style={S.cardFooter}>
            <Text
              style={[S.cardName, { color: avatar.color }]}
              numberOfLines={1}
            >
              {avatar.name}
            </Text>
            <Text style={S.cardTagline} numberOfLines={1}>
              {avatar.tagline}
            </Text>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ═══ MAIN SCREEN ═══ */
export default function AvatarsScreen({ currentAvatarId, onSelect, onBack }) {
  const [query, setQuery] = useState('');
  const [selectedId, setSelectedId] = useState(currentAvatarId || null);

  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  const filtered = useMemo(() => {
    if (!query.trim()) return AVATARS;
    const q = query.toLowerCase();
    return AVATARS.filter(
      a => a.name.toLowerCase().includes(q) ||
           a.tagline.toLowerCase().includes(q)
    );
  }, [query]);

  const handleSelect = (avatar) => {
    setSelectedId(avatar.id);
  };

  const handleConfirm = () => {
    const chosen = AVATARS.find(a => a.id === selectedId);
    if (chosen) {
      onSelect?.({
        id: chosen.id,
        emoji: chosen.emoji,
        name: chosen.name,
        color: chosen.color,
      });
    }
    onBack?.();
  };

  return (
    <View style={S.root}>
      <LinearGradient colors={['#231A38', '#1E1630']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View style={[S.header, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
        <TouchableOpacity onPress={onBack} style={S.backBtn} activeOpacity={0.7}>
          <ArrowLeft size={rs(20)} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
            <Sparkles size={rs(14)} color="#C084FC" />
            <Text style={S.title}>Pick Your Vibe</Text>
          </View>
          <Text style={S.subtitle}>{AVATARS.length} unique avatars</Text>
        </View>
        <View style={{ width: rs(44) }} />
      </Animated.View>

      {/* Search */}
      <Animated.View style={[S.searchBox, { opacity: fadeIn }]}>
        <Search size={rs(16)} color="rgba(255,255,255,0.4)" />
        <TextInput
          style={S.searchInput}
          value={query}
          onChangeText={setQuery}
          placeholder="Search avatars..."
          placeholderTextColor="rgba(255,255,255,0.3)"
        />
      </Animated.View>

      {/* Grid */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        <View style={S.grid}>
          {filtered.map((avatar, i) => (
            <AvatarCard
              key={avatar.id}
              avatar={avatar}
              selected={selectedId === avatar.id}
              onPress={() => handleSelect(avatar)}
              delay={i * 30}
            />
          ))}
        </View>

        {filtered.length === 0 && (
          <View style={S.emptyState}>
            <Text style={S.emptyEmoji}>🔍</Text>
            <Text style={S.emptyText}>No avatars match "{query}"</Text>
          </View>
        )}
      </ScrollView>

      {/* Bottom confirm bar */}
      {selectedId && (
        <Animated.View style={[S.bottomBar, { opacity: fadeIn }]}>
          <View style={S.selectedPreview}>
            {(() => {
              const a = AVATARS.find(av => av.id === selectedId);
              if (!a) return null;
              return (
                <>
                  <View style={[S.previewCircle, { backgroundColor: `${a.color}20`, borderColor: a.color }]}>
                    <Text style={{ fontSize: rf(22) }}>{a.emoji}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[S.previewName, { color: a.color }]}>{a.name}</Text>
                    <Text style={S.previewTagline}>{a.tagline}</Text>
                  </View>
                </>
              );
            })()}
          </View>
          <TouchableOpacity activeOpacity={0.8} onPress={handleConfirm} style={S.confirmBtn}>
            <Check size={rs(16)} color="#231A38" />
            <Text style={S.confirmText}>Use This</Text>
          </TouchableOpacity>
        </Animated.View>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#231A38' },

  // Header
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: safeTop + rp(8), paddingHorizontal: rp(16),
    paddingBottom: rp(12),
  },
  backBtn: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  title: { color: '#FFF', fontSize: rf(17), fontWeight: '800', fontFamily: F.bold },
  subtitle: { color: 'rgba(255,255,255,0.35)', fontSize: rf(11), fontFamily: F.regular, marginTop: rp(2) },

  // Search
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    marginHorizontal: rp(20), marginBottom: rp(16),
    backgroundColor: 'rgba(192,132,252,0.06)', borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(14), height: rs(46),
  },
  searchInput: {
    flex: 1, color: '#FFF', fontSize: rf(14), fontFamily: F.regular, padding: 0,
  },

  // Grid
  scrollContent: {
    paddingHorizontal: rp(20),
    paddingBottom: rp(140) + safeBottom,
  },
  grid: {
    flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between',
    gap: GRID_GAP,
  },

  // Card
  card: {
    aspectRatio: 0.95,
    borderRadius: rs(24),
    overflow: 'hidden',
    padding: rp(16),
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rp(4),
  },
  selectedRing: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: rs(24),
    borderWidth: 3,
  },
  selectedBadge: {
    position: 'absolute', top: rp(10), right: rp(10),
    width: rs(28), height: rs(28), borderRadius: rs(14),
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2, shadowRadius: 4, elevation: 4,
  },
  emojiWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center', width: '100%',
  },
  emojiCircle: {
    width: rs(80), height: rs(80), borderRadius: rs(40),
    backgroundColor: 'rgba(255,255,255,0.5)',
    alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08, shadowRadius: 8, elevation: 3,
  },
  emojiText: { fontSize: rf(44), lineHeight: rf(52) },
  cardFooter: { alignItems: 'center', width: '100%' },
  cardName: {
    fontSize: rf(14), fontWeight: '800', fontFamily: F.bold,
    textAlign: 'center',
  },
  cardTagline: {
    fontSize: rf(10), fontWeight: '500', fontFamily: F.regular,
    color: 'rgba(0,0,0,0.5)',
    textAlign: 'center', marginTop: rp(2),
  },

  // Empty state
  emptyState: { alignItems: 'center', paddingVertical: rp(60) },
  emptyEmoji: { fontSize: rf(48), marginBottom: rp(12) },
  emptyText: { color: 'rgba(255,255,255,0.4)', fontSize: rf(13), fontFamily: F.regular },

  // Bottom bar
  bottomBar: {
    position: 'absolute', left: 0, right: 0, bottom: 0,
    paddingHorizontal: rp(20), paddingTop: rp(16),
    paddingBottom: safeBottom + rp(16),
    backgroundColor: 'rgba(15,17,24,0.95)',
    borderTopWidth: 1, borderTopColor: 'rgba(192,132,252,0.07)',
    flexDirection: 'row', alignItems: 'center', gap: rp(12),
  },
  selectedPreview: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(12),
  },
  previewCircle: {
    width: rs(48), height: rs(48), borderRadius: rs(24),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
  },
  previewName: { fontSize: rf(14), fontWeight: '800', fontFamily: F.bold },
  previewTagline: {
    color: 'rgba(255,255,255,0.4)',
    fontSize: rf(11), fontFamily: F.regular, marginTop: rp(1),
  },
  confirmBtn: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    backgroundColor: '#C084FC', paddingHorizontal: rp(18), paddingVertical: rp(12),
    borderRadius: rs(14),
    shadowColor: '#C084FC', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
  confirmText: {
    color: '#231A38', fontSize: rf(13), fontWeight: '900', fontFamily: F.bold,
  },
});
