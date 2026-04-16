import React, { useState } from 'react';
import { TouchableOpacity, Platform, View, StyleSheet } from 'react-native';
import { YStack, XStack, Text, ScrollView } from 'tamagui';
import {
  ArrowLeft, Eye, EyeOff, Users, Globe, Lock,
  Image as ImgIcon, MessageCircle, Clock, Wine,
  Heart, MapPin, Activity, UserCheck, ChevronRight,
} from '@tamagui/lucide-icons';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { safeTop, safeBottom, rs, rf, rp, wp, hp } from '../utils/responsive';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';

const VISIBILITY_OPTIONS = ['Everyone', 'Friends Only', 'Nobody'];

export default function VisibilityScreen({ onBack }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [profilePhoto, setProfilePhoto] = useState('Everyone');
  const [bio, setBio] = useState('Everyone');
  const [lastSeen, setLastSeen] = useState('Everyone');
  const [onlineStatus, setOnlineStatus] = useState('Everyone');
  const [stories, setStories] = useState('Friends Only');
  const [drinkHistory, setDrinkHistory] = useState('Friends Only');
  const [location, setLocation] = useState('Nobody');
  const [favorites, setFavorites] = useState('Friends Only');

  const cycleOption = (current, setter, label) => {
    const idx = VISIBILITY_OPTIONS.indexOf(current);
    const next = VISIBILITY_OPTIONS[(idx + 1) % VISIBILITY_OPTIONS.length];
    setter(next);
    showToast(`${label}: ${next}`, 'success');
  };

  const getOptionColor = (val) => {
    if (val === 'Everyone') return '#C084FC';
    if (val === 'Friends Only') return '#3B82F6';
    return '#EF4444';
  };

  const getOptionIcon = (val) => {
    if (val === 'Everyone') return Globe;
    if (val === 'Friends Only') return Users;
    return Lock;
  };

  const renderItem = (label, desc, Icon, iconColor, value, setter) => {
    const optColor = getOptionColor(value);
    const OptIcon = getOptionIcon(value);
    return (
      <TouchableOpacity activeOpacity={0.7} onPress={() => cycleOption(value, setter, label)}>
        <View style={S.itemCard}>
          <View style={[S.itemIconWrap, { backgroundColor: `${iconColor}14` }]}>
            <View style={[S.itemIconInner, { backgroundColor: `${iconColor}22` }]}>
              <Icon size={rs(20)} color={iconColor} />
            </View>
          </View>
          <View style={S.itemTextWrap}>
            <Text style={S.itemLabel}>{label}</Text>
            <Text style={S.itemDesc}>{desc}</Text>
          </View>
          <View style={[S.badge, { backgroundColor: `${optColor}14`, borderColor: `${optColor}30` }]}>
            <OptIcon size={rs(12)} color={optColor} />
            <Text style={[S.badgeText, { color: optColor }]}>{value}</Text>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={S.root}>
      <View style={S.container}>
        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rp(50) }}>

        {/* HEADER */}
        <View style={S.header}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={rs(18)} color="#252936" />
          </TouchableOpacity>
          <View style={S.headerCenter}>
            <Text style={S.headerTitle}>Visibility</Text>
            <Text style={S.headerSubtitle}>Privacy Controls</Text>
          </View>
          <View style={{ width: rs(42) }} />
        </View>

        {/* INFO CARD */}
        <View style={S.infoCard}>
          <View style={S.infoCardInner}>
            <View style={S.infoIconWrap}>
              <View style={S.infoIconRing}>
                <Eye size={rs(26)} color="#C084FC" />
              </View>
            </View>
            <Text style={S.infoTitle}>Control Your Visibility</Text>
            <Text style={S.infoDesc}>
              Choose who can see your profile info, stories, and activity. Tap any option to cycle between Everyone, Friends Only, and Nobody.
            </Text>
            {/* Legend pills */}
            <View style={S.legendRow}>
              {VISIBILITY_OPTIONS.map(opt => {
                const c = getOptionColor(opt);
                const I = getOptionIcon(opt);
                return (
                  <View key={opt} style={[S.legendPill, { backgroundColor: `${c}14`, borderColor: `${c}28` }]}>
                    <I size={rs(11)} color={c} />
                    <Text style={[S.legendText, { color: c }]}>{opt}</Text>
                  </View>
                );
              })}
            </View>
          </View>
        </View>

        {/* PROFILE SECTION */}
        <View style={S.section}>
          <View style={S.sectionHeaderRow}>
            <View style={[S.sectionAccent, { backgroundColor: '#C084FC' }]} />
            <UserCheck size={rs(15)} color="#C084FC" />
            <Text style={[S.sectionTitle, { color: '#C084FC' }]}>PROFILE</Text>
          </View>
          <View style={S.sectionItems}>
            {renderItem('Profile Photo', 'Who can see your photo', ImgIcon, '#C084FC', profilePhoto, setProfilePhoto)}
            {renderItem('Bio', 'Who can see your bio', MessageCircle, '#C084FC', bio, setBio)}
            {renderItem('Online Status', 'Show when you are online', Activity, '#C084FC', onlineStatus, setOnlineStatus)}
            {renderItem('Last Seen', 'Your last active time', Clock, '#3B82F6', lastSeen, setLastSeen)}
          </View>
        </View>

        {/* ACTIVITY SECTION */}
        <View style={S.section}>
          <View style={S.sectionHeaderRow}>
            <View style={[S.sectionAccent, { backgroundColor: '#C084FC' }]} />
            <Wine size={rs(15)} color="#C084FC" />
            <Text style={[S.sectionTitle, { color: '#C084FC' }]}>ACTIVITY</Text>
          </View>
          <View style={S.sectionItems}>
            {renderItem('Stories', 'Who can view your stories', Eye, '#C084FC', stories, setStories)}
            {renderItem('Drink History', 'Who can see your sessions', Wine, '#C084FC', drinkHistory, setDrinkHistory)}
            {renderItem('Favorites', 'Your favorite bars & drinks', Heart, '#EF4444', favorites, setFavorites)}
            {renderItem('Location', 'Share your location', MapPin, '#C084FC', location, setLocation)}
          </View>
        </View>

        <Text style={S.footerText}>Settings are saved automatically</Text>
      </ScrollView>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: safeTop + rp(4),
    paddingBottom: rp(14),
    paddingHorizontal: rp(18),
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
    backdropFilter: 'blur(20px)',
  },
  backBtn: {
    width: rs(42),
    height: rs(48),
    borderRadius: rs(18),
    backgroundColor: colors.bg.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
  },
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    backdropFilter: 'blur(20px)',
  },
  headerTitle: {
    color: '#252936',
    fontSize: rf(18),
    fontFamily: F.bold,
    backdropFilter: 'blur(20px)',
  },
  headerSubtitle: {
    color: '#9CA3AF',
    fontSize: rf(10),
    fontFamily: F.medium,
    marginTop: rs(1),
    letterSpacing: 0.5,
    textTransform: 'uppercase',
    backdropFilter: 'blur(20px)',
  },

  // Info card
  infoCard: {
    marginHorizontal: rp(18),
    marginTop: rp(20),
    marginBottom: rp(24),
    borderRadius: rs(22),
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.12)',
    ...Platform.select({
      ios: {
        shadowColor: '#C084FC',
        shadowOffset: { width: 0, height: rs(6) },
        shadowOpacity: 0.35,
        shadowRadius: rs(16),
      },
      android: { elevation: 8 },
    }),
  },
  infoCardInner: {
    padding: rp(20),
    alignItems: 'center',
    borderRadius: rs(22),
    overflow: 'hidden',
  },
  infoIconWrap: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(22),
    backgroundColor: 'rgba(192,132,252,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(16),
  },
  infoIconRing: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(20),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  infoTitle: {
    color: '#252936',
    fontSize: rf(16),
    fontFamily: F.bold,
    marginBottom: rp(6),
  },
  infoDesc: {
    color: '#6B7280',
    fontSize: rf(11),
    fontFamily: F.medium,
    textAlign: 'center',
    lineHeight: rf(17),
    paddingHorizontal: rp(8),
  },

  // Legend
  legendRow: {
    flexDirection: 'row',
    gap: rs(8),
    marginTop: rp(14),
  },
  legendPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(20),
    borderWidth: 1,
  },
  legendText: {
    fontSize: rf(9),
    fontFamily: F.bold,
  },

  // Section
  section: {
    marginHorizontal: rp(18),
    marginBottom: rp(20),
  },
  sectionHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    marginBottom: rp(16),
    paddingHorizontal: rp(4),
    backdropFilter: 'blur(20px)',
  },
  sectionAccent: {
    width: rs(3),
    height: rs(16),
    borderRadius: rs(2),
  },
  sectionTitle: {
    fontSize: rf(12),
    fontFamily: F.extrabold,
    letterSpacing: 1.2,
  },
  sectionItems: {
    gap: rs(10),
  },

  // Item card
  itemCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: rs(18),
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.05)',
    paddingVertical: rp(18),
    paddingHorizontal: rp(18),
    ...Platform.select({
      ios: {
        shadowColor: '#C084FC',
        shadowOffset: { width: 0, height: rs(2) },
        shadowOpacity: 0.04,
        shadowRadius: rs(8),
      },
      android: { elevation: 8 },
    }),
  },
  itemIconWrap: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemIconInner: {
    width: rs(38),
    height: rs(50),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemTextWrap: {
    flex: 1,
    marginLeft: rp(12),
    gap: rs(2),
  },
  itemLabel: {
    color: '#252936',
    fontSize: rf(13),
    fontFamily: F.bold,
  },
  itemDesc: {
    color: '#6B7280',
    fontSize: rf(10),
    fontFamily: F.medium,
  },

  // Badge
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    paddingHorizontal: rp(11),
    paddingVertical: rp(6),
    borderRadius: rs(18),
    borderWidth: 1,
  },
  badgeText: {
    fontSize: rf(10),
    fontFamily: F.extrabold,
  },

  // Footer
  footerText: {
    color: '#9CA3AF',
    fontSize: rf(9),
    fontFamily: F.medium,
    textAlign: 'center',
    marginTop: rp(10),
  },
});
