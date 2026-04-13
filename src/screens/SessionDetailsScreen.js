import React, { useRef, useEffect } from 'react';
import { TouchableOpacity, View, StyleSheet, ScrollView, Animated } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Wine, GlassWater, Star, Timer, Calendar,
  Clock, FileText, MapPin, User,
} from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

export default function SessionDetailsScreen({ session, onBack }) {
  const s = session || {};
  const date = new Date(s.startTime || s.createdAt);
  const fmtDate = date.toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' });
  const fmtTime = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const dur = s.duration || 0;
  const hours = Math.floor(dur / 60);
  const mins = dur % 60;
  const durText = hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;

  const infoItems = [
    { label: 'Drink Type', value: s.alcoholType || 'Unknown', Icon: Wine, color: '#FF9F43', bg: 'rgba(255,159,67,0.08)' },
    { label: 'Brand', value: s.alcoholName || 'Not specified', Icon: MapPin, color: '#FF9F43', bg: 'rgba(255,159,67,0.08)' },
    { label: 'Glasses', value: String(s.drinkCount || 0), Icon: GlassWater, color: '#3B82F6', bg: 'rgba(59,130,246,0.08)' },
    { label: 'Duration', value: dur > 0 ? durText : 'N/A', Icon: Timer, color: '#FF9F43', bg: 'rgba(34,197,94,0.08)' },
  ];

  // Micro-animations
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(rs(30))).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const cardAnims = useRef(infoItems.map(() => new Animated.Value(0))).current;

  useEffect(() => {
    Animated.timing(headerFade, { toValue: 1, duration: 300, useNativeDriver: true }).start();
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, delay: 100, useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 500, delay: 100, useNativeDriver: true }),
    ]).start();
    cardAnims.forEach((anim, i) => {
      Animated.timing(anim, { toValue: 1, duration: 400, delay: 200 + i * 80, useNativeDriver: true }).start();
    });
  }, []);

  return (
    <View style={ST.root}>
      <View style={ST.root}>
        {/* Header */}
        <Animated.View style={[ST.header, { opacity: headerFade }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={ST.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>Session Details</Text>
        </View>
        {/* Decorative accent dot */}
        <View style={ST.headerDot} />
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={ST.scrollContent}>

        {/* Date & Time Hero Card */}
        <Animated.View style={[ST.dateCard, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
          {/* Top accent bar */}
          <View style={ST.dateAccentBar} />
          <View style={ST.dateCardInner}>
            <View style={ST.dateIconCircle}>
              <View style={ST.dateIconInnerGlow} />
              <Calendar size={rs(26)} color="#FF9F43" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.extrabold, marginTop: rp(14), textAlign: 'center', letterSpacing: -0.3 }}>{fmtDate}</Text>
            <View style={ST.timeChip}>
              <Clock size={rs(12)} color="#FFFFFF" />
              <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.semibold }}>Started at {fmtTime}</Text>
            </View>
          </View>
        </Animated.View>

        {/* Section divider */}
        <View style={ST.dividerRow}>
          <View style={ST.dividerLine} />
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.semibold, letterSpacing: 1, textTransform: 'uppercase' }}>Details</Text>
          <View style={ST.dividerLine} />
        </View>

        {/* Info Grid */}
        <View style={ST.infoGrid}>
          {infoItems.map(({ label, value, Icon, color, bg }, idx) => (
            <Animated.View
              key={label}
              style={[ST.infoCard, { opacity: cardAnims[idx], transform: [{ scale: cardAnims[idx].interpolate({ inputRange: [0, 1], outputRange: [0.9, 1] }) }] }]}
            >
              {/* Top-left accent corner */}
              <View style={[ST.infoAccentCorner, { backgroundColor: color }]} />
              <View style={[ST.infoIcon, { backgroundColor: bg }]}>
                <Icon size={rs(20)} color={color} />
              </View>
              <View style={{ marginTop: rp(10) }}>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5, textTransform: 'uppercase' }}>{label}</Text>
                <Text color="#FFFFFF" fontSize={rf(19)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(2), letterSpacing: -0.5 }} numberOfLines={1}>{value}</Text>
              </View>
            </Animated.View>
          ))}
        </View>

        {/* Rating Section */}
        <Animated.View style={[ST.sectionCard, { opacity: fadeAnim }]}>
          <View style={ST.sectionHeader}>
            <View style={[ST.sectionIconBg, { backgroundColor: 'rgba(255,159,67,0.15)' }]}>
              <Star size={rs(15)} color="#FF9F43" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>Rating</Text>
          </View>
          <View style={ST.sectionDivider} />
          {s.rating ? (
            <View style={ST.ratingRow}>
              <View style={ST.starsRow}>
                {[...Array(5)].map((_, j) => (
                  <View key={j} style={j < s.rating ? ST.starFilled : ST.starEmpty}>
                    <Star size={rs(20)} color={j < s.rating ? '#FF9F43' : 'rgba(255,255,255,0.2)'} fill={j < s.rating ? '#FF9F43' : 'transparent'} />
                  </View>
                ))}
              </View>
              <View style={ST.ratingBadge}>
                <Text color="#FF9F43" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.extrabold }}>{s.rating}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>/5</Text>
              </View>
            </View>
          ) : (
            <View style={ST.emptyState}>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular }}>No rating given</Text>
            </View>
          )}
        </Animated.View>

        {/* Notes Section */}
        <Animated.View style={[ST.sectionCard, { opacity: fadeAnim }]}>
          <View style={ST.sectionHeader}>
            <View style={[ST.sectionIconBg, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
              <FileText size={rs(15)} color="#3B82F6" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>Notes</Text>
          </View>
          <View style={ST.sectionDivider} />
          {s.notes ? (
            <View style={ST.notesContainer}>
              <View style={ST.notesAccentLine} />
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(13)} lineHeight={rf(21)} style={{ fontFamily: F.regular, flex: 1 }}>
                {s.notes}
              </Text>
            </View>
          ) : (
            <View style={ST.emptyState}>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular }}>No notes added</Text>
            </View>
          )}
        </Animated.View>

        {/* Location Section */}
        {s.location && (
          <Animated.View style={[ST.sectionCard, { opacity: fadeAnim }]}>
            <View style={ST.sectionHeader}>
              <View style={[ST.sectionIconBg, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                <MapPin size={rs(15)} color="#FF9F43" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>Location</Text>
            </View>
            <View style={ST.sectionDivider} />
            <View style={ST.locationRow}>
              <View style={ST.locationDot} />
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(13)} style={{ fontFamily: F.regular, flex: 1 }}>{s.location}</Text>
            </View>
          </Animated.View>
        )}

        {/* Bottom spacing */}
        <View style={{ height: rp(20) }} />
      </ScrollView>
      </View>
    </View>
  );
}

const ST = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
    paddingTop: safeTop,
  },

  /* Header - Minimalistic */
  header: {
    height: rs(64),
    paddingHorizontal: rp(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    backgroundColor: '#1A1D29',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#FF9F43',
  },

  scrollContent: {
    paddingHorizontal: rp(20),
    paddingTop: rp(20),
    paddingBottom: rp(40) + safeBottom,
  },

  /* Date Hero Card - Minimalistic */
  dateCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    overflow: 'hidden',
    marginBottom: rp(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  dateAccentBar: {
    height: rs(3),
    backgroundColor: '#FF9F43',
  },
  dateCardInner: {
    padding: rp(24),
    alignItems: 'center',
  },
  dateIconCircle: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  dateIconInnerGlow: {
    position: 'absolute',
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.08)',
  },
  timeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    marginTop: rp(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    paddingHorizontal: rp(16),
    paddingVertical: rp(6),
    borderRadius: rs(10),
  },

  /* Divider - Minimalistic */
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginBottom: rp(16),
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  /* Info Grid - Minimalistic */
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(12),
    marginBottom: rp(20),
  },
  infoCard: {
    width: wp(44),
    flexGrow: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    padding: rp(16),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  infoAccentCorner: {
    position: 'absolute',
    top: 0,
    left: 0,
    width: rs(24),
    height: rs(24),
    borderTopLeftRadius: rs(16),
    opacity: 0.3,
  },
  infoIcon: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Section Cards - Minimalistic */
  sectionCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    padding: rp(18),
    marginBottom: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
  },
  sectionIconBg: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  sectionDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginVertical: rp(12),
  },

  /* Rating - Minimalistic */
  ratingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  starsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  starFilled: {
    padding: rp(2),
  },
  starEmpty: {
    padding: rp(2),
    opacity: 0.5,
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'baseline',
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(16),
    paddingVertical: rp(6),
    borderRadius: rs(10),
    gap: rp(2),
  },

  /* Notes - Minimalistic */
  notesContainer: {
    flexDirection: 'row',
    gap: rp(12),
  },
  notesAccentLine: {
    width: rs(3),
    borderRadius: rs(2),
    backgroundColor: 'rgba(59,130,246,0.4)',
  },

  /* Location - Minimalistic */
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
  },
  locationDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#FF9F43',
  },

  /* Empty State - Minimalistic */
  emptyState: {
    paddingVertical: rp(4),
  },
});
