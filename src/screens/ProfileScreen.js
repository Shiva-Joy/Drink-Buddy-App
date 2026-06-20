import React, { useState, useRef, useEffect } from 'react';
import { TouchableOpacity, Platform, Image, View, StyleSheet, Animated, ScrollView } from 'react-native';
import { Text } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Info, ChevronRight, Mail, User,
  LogOut, MapPin, Calendar,
  Shield, Crown, Pen,
  HelpCircle, Zap, Heart,
  Wine, Users, Clock,
  Settings, Eye, Award, Sparkles,
  TrendingUp, Target, Camera, Star,
  Activity, Flame, Gift, Bell,
  Share2, BarChart3, Bookmark, Globe,
  MessageCircle, Phone, Video, ArrowLeft,
} from '@tamagui/lucide-icons';

import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import EditProfileScreen from './EditProfileScreen';
import PrivacySecurityScreen from './PrivacySecurityScreen';
import VisibilityScreen from './VisibilityScreen';
import HelpSupportScreen from './HelpSupportScreen';
import AboutScreen from './AboutScreen';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

export default function ProfileScreen({ onLogout, onBack }) {
  const { showToast } = useToast();
  const { user, refreshUser } = useAuth();
  const [editOpen, setEditOpen] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [visibilityOpen, setVisibilityOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [aboutOpen, setAboutOpen] = useState(false);
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideUp = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    refreshUser();
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(slideUp, { toValue: 0, tension: 40, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  const u = {
    name: user ? `${user.firstName || ''} ${user.lastName || ''}`.trim() : 'Guest User',
    first: user?.firstName || 'Guest',
    handle: user?.username ? `@${user.username}` : (user?.email ? `@${user.email.split('@')[0]}` : '@guest'),
    title: user?.preferences?.socialLevel || 'Wine Enthusiast',
    email: user?.email || 'guest@wine.com',
    location: user?.location || 'Unknown',
    joined: user?.createdAt ? new Date(user.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' }) : 'New',
    bio: user?.bio || 'Passionate about discovering amazing wines and craft beverages.',
    level: Math.min(10, Math.floor((user?.drinkingStats?.totalSessions || 0) / 5) + 1),
  };
  const st = {
    sessions: user?.drinkingStats?.totalSessions || 0,
    drinks: user?.drinkingStats?.totalDrinks || 0,
    friends: user?.friends?.filter(f => f.status === 'accepted')?.length || 0,
    // Real average rating from backend (defaults to 0 if no sessions rated yet)
    rating: user?.drinkingStats?.averageRating || 0,
  };
  const xpPct = Math.min(100, (st.sessions % 5) * 20);
  const nextLvl = 5 - (st.sessions % 5);

  if (editOpen) return <EditProfileScreen onBack={() => { setEditOpen(false); refreshUser(); }} />;
  if (privacyOpen) return <PrivacySecurityScreen onBack={() => setPrivacyOpen(false)} />;
  if (visibilityOpen) return <VisibilityScreen onBack={() => setVisibilityOpen(false)} />;
  if (helpOpen) return <HelpSupportScreen onBack={() => setHelpOpen(false)} />;
  if (aboutOpen) return <AboutScreen onBack={() => setAboutOpen(false)} />;

  const imgUri = user?.profileImage
    ? (user.profileImage.startsWith('http') ? user.profileImage : `${api.baseUrl.replace('/api', '')}${user.profileImage}`)
    : null;
  
  const hasAvatar = user?.avatarEmoji && user?.avatarColor;

  const formatCount = (n) => {
    if (n >= 1000) return `${(n / 1000).toFixed(1)}K`;
    return String(n);
  };

  // Real user interest tags — fallback to a generic set only if the user hasn't picked any
  const tags = (user?.interestTags && user.interestTags.length > 0)
    ? user.interestTags
    : ['Wine', 'Beer', 'Social'];
  const tagColors = ['#FF5C00', '#3B82F6', '#FF7A2E', '#10B981', '#8B5CF6', '#EF4444', '#F59E0B', '#FF5C00'];

  const menuItems = [
    { Icon: Pen, t: 'Edit Profile', sub: null, c: '#FF5C00', bg: 'rgba(255,159,67,0.15)', a: () => setEditOpen(true) },
    { Icon: Award, t: 'Achievements', sub: `${Math.min(st.sessions, 10)}/38 unlocked`, c: '#FF7A2E', bg: 'rgba(255,179,71,0.15)', a: () => showToast('Coming soon!', 'info') },
    { Icon: BarChart3, t: 'Drinking Stats', sub: null, c: '#FF5C00', bg: 'rgba(34,197,94,0.15)', a: () => showToast('Coming soon!', 'info') },
    { Icon: Users, t: 'Friends', sub: `${st.friends} friends`, c: '#3B82F6', bg: 'rgba(59,130,246,0.15)', a: () => showToast('Coming soon!', 'info') },
    { Icon: Settings, t: 'Settings', sub: null, c: '#8A8595', bg: 'rgba(255,255,255,0.08)', a: () => setPrivacyOpen(true) },
  ];

  // Get current week number
  const getWeekNumber = () => {
    const now = new Date();
    const start = new Date(now.getFullYear(), 0, 1);
    const diff = now - start;
    const oneWeek = 1000 * 60 * 60 * 24 * 7;
    return Math.ceil(diff / oneWeek);
  };

  const statItems = [
    { value: formatCount(st.sessions), label: 'Sessions', Icon: Wine, c: '#FF5C00', bg: 'rgba(255,159,67,0.15)' },
    { value: formatCount(st.drinks), label: 'Drinks', Icon: Activity, c: '#FF7A2E', bg: 'rgba(255,179,71,0.15)' },
    { value: `Level ${u.level}`, label: 'Progress', Icon: Calendar, c: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
  ];

  // Use the user's avatar color as a hero accent, otherwise fall back to orange
  const heroColor = hasAvatar ? user.avatarColor : '#FF5C00';
  // Darker shade for gradient bottom
  const heroColorDark = hasAvatar ? user.avatarColor : '#E88A2E';

  return (
    <View style={S.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rp(100) }}>

        {/* ===== HERO SECTION - Modern ===== */}
        <Animated.View style={[S.heroSection, { opacity: fadeIn }]}>
          {/* Background Gradient — subtle dark, no orange */}
          <LinearGradient
            colors={['#111111', '#111111', '#0E0E0E']}
            locations={[0, 0.55, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 0, y: 1 }}
            style={S.heroGradient}
          >
            {imgUri ? (
              <Image source={{ uri: imgUri }} style={S.heroImage} resizeMode="cover" blurRadius={40} />
            ) : null}
          </LinearGradient>

          {/* Header — Back + Settings */}
          <View style={S.headerIcons}>
            {onBack ? (
              <TouchableOpacity
                activeOpacity={0.7}
                style={S.iconButton}
                onPress={onBack}
                accessibilityLabel="Go back"
              >
                <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            ) : <View style={{ width: rs(42) }} />}
            <TouchableOpacity
              activeOpacity={0.7}
              style={S.iconButton}
              onPress={() => setPrivacyOpen(true)}
              accessibilityLabel="Settings"
            >
              <Settings size={rs(20)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Profile Avatar - Large */}
          <View style={S.avatarContainer}>
            <View style={[S.avatarWrapper, hasAvatar && { borderColor: `${heroColor}90`, backgroundColor: `${heroColor}15` }]}>
              {hasAvatar ? (
                <View style={[S.avatarEmojiDisplay, { backgroundColor: `${user.avatarColor}25` }]}>
                  <Text style={S.avatarEmojiLarge}>{user.avatarEmoji}</Text>
                </View>
              ) : imgUri ? (
                <Image source={{ uri: imgUri }} style={S.avatar} resizeMode="cover" />
              ) : (
                <View style={S.avatarFallback}>
                  <Text color="#FFFFFF" fontSize={rf(42)} fontWeight="900" style={{ fontFamily: F.bold }}>
                    {u.first.charAt(0).toUpperCase()}
                  </Text>
                </View>
              )}
            </View>
            {/* Camera edit overlay */}
            <TouchableOpacity activeOpacity={0.7} onPress={() => setEditOpen(true)} style={[S.cameraBtn, { backgroundColor: heroColor }]}>
              <Camera size={rs(12)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Name and Title */}
          <View style={S.profileInfo}>
            <Text style={S.profileName}>{u.name}</Text>
            <View style={S.titleRow}>
              {hasAvatar && user.avatarName ? (
                <Text style={S.profileTitle}>{user.avatarName}</Text>
              ) : (
                <Text style={S.profileTitle}>{u.title}</Text>
              )}
              {st.rating > 0 && (
                <View style={S.ratingBadge}>
                  <Star size={rs(12)} color="#FFFFFF" fill="#FF7A2E" />
                  <Text style={S.ratingText}>{st.rating.toFixed(1)}</Text>
                </View>
              )}
            </View>

            {/* ── Level progress bar ── */}
            <View style={S.levelBarWrap}>
              <View style={S.levelBarHeader}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5) }}>
                  <Crown size={rs(11)} color="rgba(255,255,255,0.85)" />
                  <Text color="rgba(255,255,255,0.95)" fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 0.5 }}>
                    LEVEL {u.level}
                  </Text>
                </View>
                <Text color="rgba(255,255,255,0.7)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  {nextLvl} to next
                </Text>
              </View>
              <View style={S.levelBarTrack}>
                <View style={[S.levelBarFill, { width: `${xpPct}%` }]} />
              </View>
            </View>
          </View>
        </Animated.View>

        {/* ===== STATS ROW - Modern Cards ===== */}
        <Animated.View style={[S.statsRow, { opacity: fadeIn, transform: [{ translateY: slideUp }] }]}>
          {statItems.map((item, idx) => (
            <View key={idx} style={[S.statCard, { borderTopColor: item.c, borderTopWidth: 2.5 }]}>
              <View style={[S.statIconBg, { backgroundColor: item.bg, borderWidth: 1, borderColor: `${item.c}30` }]}>
                <item.Icon size={rs(18)} color={item.c} />
              </View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(10), letterSpacing: -0.3 }}>
                {item.value}
              </Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(10.5)} fontWeight="700" style={{ fontFamily: F.medium, marginTop: rp(2), letterSpacing: 0.6 }}>
                {item.label}
              </Text>
            </View>
          ))}
        </Animated.View>

        {/* ===== ABOUT ME CARD - Modern ===== */}
        <Animated.View style={[S.aboutCard, { opacity: fadeIn }]}>
          <View style={S.aboutHeader}>
            <View style={S.aboutTitleRow}>
              <View style={S.aboutAccent} />
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: rp(8) }}>
                About Me
              </Text>
            </View>
            <TouchableOpacity activeOpacity={0.7} onPress={() => setEditOpen(true)}>
              <Text color="#FF5C00" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                Edit
              </Text>
            </TouchableOpacity>
          </View>

          <Text color="rgba(255,255,255,0.8)" fontSize={rf(13)} fontWeight="400" style={{ fontFamily: F.regular, lineHeight: rf(21), marginTop: rp(12) }}>
            {u.bio}
          </Text>

          {/* Info chips */}
          <View style={S.infoChipsRow}>
            <View style={S.infoChip}>
              <MapPin size={rs(11)} color="rgba(255,255,255,0.6)" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.medium, marginLeft: rp(4) }}>
                {u.location}
              </Text>
            </View>
            <View style={S.infoChip}>
              <Calendar size={rs(11)} color="rgba(255,255,255,0.6)" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.medium, marginLeft: rp(4) }}>
                Joined {u.joined}
              </Text>
            </View>
          </View>

          {/* Tags */}
          <View style={S.tagsRow}>
            {tags.map((tag, i) => {
              const c = tagColors[i % tagColors.length];
              return (
                <View key={i} style={[S.tagPill, { backgroundColor: `${c}15`, borderColor: `${c}30` }]}>
                  <View style={[S.tagDot, { backgroundColor: c }]} />
                  <Text color={c} fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.semibold }}>{tag}</Text>
                </View>
              );
            })}
          </View>
        </Animated.View>

        {/* ===== MENU LIST - Modern ===== */}
        <Animated.View style={[S.menuSection, { opacity: fadeIn }]}>
          <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.semibold, marginBottom: rp(12), marginLeft: rp(20), letterSpacing: 1, textTransform: 'uppercase' }}>
            Quick Actions
          </Text>
          <View style={S.menuCard}>
            {menuItems.map((item, idx) => (
              <TouchableOpacity key={idx} activeOpacity={0.7} onPress={item.a}>
                <View style={[S.menuRow, idx < menuItems.length - 1 && S.menuRowBorder]}>
                  <View style={[S.menuIconCircle, { backgroundColor: item.bg }]}>
                    <item.Icon size={rs(18)} color={item.c} />
                  </View>
                  <View style={{ flex: 1, marginLeft: rp(12) }}>
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                      {item.t}
                    </Text>
                    {item.sub && (
                      <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                        {item.sub}
                      </Text>
                    )}
                  </View>
                  <View style={S.chevronBg}>
                    <ChevronRight size={rs(14)} color="rgba(255,255,255,0.5)" />
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </Animated.View>

        {/* ===== TEST PUSH NOTIFICATIONS ===== */}
        <View style={{ paddingHorizontal: rp(20), marginTop: rp(20) }}>
          <TouchableOpacity
            activeOpacity={0.6}
            onPress={async () => {
              showToast('Sending test push…', 'info');
              try {
                const { sendTestPush } = require('../services/notifications');
                const ok = await sendTestPush();
                if (ok) showToast('Test push sent — check your tray', 'success');
                else showToast('Test push failed — see logs', 'error');
              } catch (e) {
                showToast(e?.message || 'Test push failed', 'error');
              }
            }}
          >
            <View style={[S.signOutBtn, { borderColor: 'rgba(255,159,67,0.35)' }]}>
              <View style={[S.signOutIconBg, { backgroundColor: 'rgba(255,159,67,0.15)' }]}>
                <Bell size={rs(16)} color="#FF5C00" />
              </View>
              <Text color="#FF5C00" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.semibold, marginLeft: rp(10) }}>
                Test Notifications
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ===== SIGN OUT ===== */}
        <View style={{ paddingHorizontal: rp(20), marginTop: rp(12) }}>
          <TouchableOpacity activeOpacity={0.6} onPress={() => { showToast('Signing out...', 'info'); setTimeout(() => onLogout(), 800); }}>
            <View style={S.signOutBtn}>
              <View style={S.signOutIconBg}>
                <LogOut size={rs(16)} color="#E53935" />
              </View>
              <Text color="#E53935" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.semibold, marginLeft: rp(10) }}>
                Sign Out
              </Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* ===== FOOTER ===== */}
        <View style={S.footer}>
          <View style={S.footerLine} />
          <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(12) }}>
            Drink Buddy v1.0.0
          </Text>
          <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(3) }}>
            Made with love for beverage enthusiasts
          </Text>
        </View>

      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },

  /* ====== Hero Section - Modern ====== */
  heroSection: {
    position: 'relative',
    paddingTop: safeTop,
    paddingBottom: rp(32),
  },
  heroGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: hp(44),
    overflow: 'hidden',
  },
  heroImage: {
    width: '100%',
    height: '100%',
    opacity: 0.2,
  },
  // Only right-side button now (back button removed)
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(20),
    paddingTop: rp(8),
    zIndex: 10,
  },
  iconButton: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,255,255,0.2)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: { elevation: 3 },
    }),
  },

  /* ── Level progress bar ── */
  levelBarWrap: {
    width: wp(70),
    marginTop: rp(18),
  },
  levelBarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rp(6),
  },
  levelBarTrack: {
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: 'rgba(255,255,255,0.18)',
    overflow: 'hidden',
  },
  levelBarFill: {
    height: '100%',
    borderRadius: rs(3),
    backgroundColor: '#FFFFFF',
  },
  avatarContainer: {
    alignItems: 'center',
    marginTop: rp(20),
  },
  avatarWrapper: {
    width: rs(124),
    height: rs(124),
    borderRadius: rs(62),
    borderWidth: rs(4),
    borderColor: '#FFFFFF',
    overflow: 'hidden',
    backgroundColor: 'rgba(14,14,14,0.95)',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 6 },
        shadowOpacity: 0.3,
        shadowRadius: 16,
      },
      android: { elevation: 10 },
    }),
  },
  avatar: {
    width: '100%',
    height: '100%',
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmojiDisplay: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(60),
  },
  avatarEmojiLarge: {
    fontSize: rf(64),
    lineHeight: rf(72),
  },
  cameraBtn: {
    position: 'absolute',
    bottom: 0,
    // Avatar is centered in its container — position camera button at the edge
    // right = (containerWidth - avatarWidth) / 2 - cameraRadius ish. Just use a relative marginLeft trick:
    alignSelf: 'center',
    marginLeft: rs(90), // pushes right of center by ~ half the avatar width
    width: rs(34),
    height: rs(34),
    borderRadius: rs(17),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: rs(3),
    borderColor: '#0E0E0E',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.25,
        shadowRadius: 6,
      },
      android: { elevation: 6 },
    }),
  },
  profileInfo: {
    alignItems: 'center',
    marginTop: rp(12),
    paddingHorizontal: rp(20),
  },
  profileName: {
    fontSize: rf(24),
    fontFamily: F.bold,
    color: '#FFFFFF',
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginTop: rp(6),
  },
  profileTitle: {
    fontSize: rf(15),
    fontFamily: F.medium,
    color: 'rgba(255,255,255,0.95)',
    fontWeight: '500',
  },
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,255,255,0.25)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(12),
  },
  ratingText: {
    fontSize: rf(13),
    fontFamily: F.bold,
    color: '#FFFFFF',
    fontWeight: '700',
  },
  /* ====== Stats Row - Modern Cards ====== */
  statsRow: {
    flexDirection: 'row',
    gap: rp(10),
    marginHorizontal: rp(18),
    marginTop: rp(20),
    marginBottom: rp(18),
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#111111',
    borderRadius: rs(18),
    paddingVertical: rp(18),
    paddingHorizontal: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.2,
        shadowRadius: 10,
      },
      android: { elevation: 5 },
    }),
  },
  statIconBg: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ====== About Me Card - Modern ====== */
  aboutCard: {
    marginHorizontal: rp(18),
    marginTop: rp(18),
    backgroundColor: '#111111',
    borderRadius: rs(18),
    padding: rp(18),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(255,255,255,0.08)',
    borderLeftColor: '#FF5C00',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  aboutHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  aboutTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  aboutAccent: {
    width: rs(4),
    height: rs(18),
    borderRadius: rs(2),
    backgroundColor: '#FF5C00',
  },
  infoChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
    marginTop: rp(12),
  },
  infoChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(17,17,17,0.8)',
    borderRadius: rs(12),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  tagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(6),
    marginTop: rp(12),
  },
  tagPill: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(12),
    paddingHorizontal: rp(10),
    paddingVertical: rp(6),
    borderWidth: 1,
  },
  tagDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    marginRight: rp(5),
  },

  /* ====== Menu - Modern ====== */
  menuSection: {
    marginTop: rp(20),
  },
  menuCard: {
    backgroundColor: '#111111',
    borderRadius: rs(18),
    marginHorizontal: rp(18),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: rs(60),
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
  },
  menuRowBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  menuIconCircle: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronBg: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ====== Sign Out - Modern ====== */
  signOutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: rs(54),
    borderRadius: rs(18),
    backgroundColor: 'rgba(239,68,68,0.10)',
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.28)',
    ...Platform.select({
      ios: {
        shadowColor: '#E53935',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.2,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  signOutIconBg: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(12),
    backgroundColor: 'rgba(229,57,53,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ====== Footer ====== */
  footer: {
    alignItems: 'center',
    paddingVertical: rp(24),
  },
  footerLine: {
    width: rs(36),
    height: rs(3),
    borderRadius: rs(2),
    backgroundColor: 'rgba(255,159,67,0.2)',
  },
});
