import React from 'react';
import { View, TouchableOpacity, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Bell, Heart, MessageCircle, Wine, Star, UserPlus,
  Trophy, Camera, AlertCircle, Gift, Clock, Check,
} from '@tamagui/lucide-icons';
import { safeTop, safeBottom, rs, rf, rp, wp, hp } from '../utils/responsive';
import { F } from '../utils/fonts';

const TYPE_CONFIG = {
  welcome: { Icon: Gift, color: '#C084FC', bg: 'rgba(192,132,252,0.15)', label: 'Welcome' },
  friend_request: { Icon: UserPlus, color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', label: 'Friend Request' },
  friend_accepted: { Icon: Heart, color: '#10B981', bg: 'rgba(16,185,129,0.15)', label: 'Friends' },
  message: { Icon: MessageCircle, color: '#A78BFA', bg: 'rgba(167,139,250,0.15)', label: 'Message' },
  like: { Icon: Heart, color: '#EF4444', bg: 'rgba(239,68,68,0.15)', label: 'Like' },
  achievement: { Icon: Trophy, color: '#C084FC', bg: 'rgba(192,132,252,0.15)', label: 'Achievement' },
  bar_trending: { Icon: Wine, color: '#C084FC', bg: 'rgba(192,132,252,0.15)', label: 'Trending' },
  session_reminder: { Icon: Clock, color: '#C084FC', bg: 'rgba(192,132,252,0.15)', label: 'Reminder' },
  session_complete: { Icon: Check, color: '#10B981', bg: 'rgba(16,185,129,0.15)', label: 'Session Complete' },
  story: { Icon: Camera, color: '#3B82F6', bg: 'rgba(59,130,246,0.15)', label: 'Story' },
  system: { Icon: AlertCircle, color: '#9CA3AF', bg: 'rgba(156,163,175,0.15)', label: 'System' },
};

function formatTime(dateStr) {
  if (!dateStr) return '';
  const d = new Date(dateStr);
  const now = new Date();
  const diff = now - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

export default function NotificationDetailsScreen({ notification, onBack }) {
  const n = notification || {};
  const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.system;
  const { Icon, color, bg, label } = config;
  const time = formatTime(n.createdAt || n.time);
  const fullDate = n.createdAt
    ? new Date(n.createdAt).toLocaleDateString(undefined, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })
    : '';
  const fullTime = n.createdAt
    ? new Date(n.createdAt).toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' })
    : '';

  const isActionable = n.type === 'friend_request' || n.type === 'session_reminder';

  return (
    <View style={S.root}>
      {/* Particles */}
      <View style={S.particle1} />
      <View style={S.particle2} />
      <View style={S.particle3} />

      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold, flex: 1, textAlign: 'center' }}>
          {label}
        </Text>
        <View style={{ width: rs(40) }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: rp(20), paddingTop: rp(30), paddingBottom: safeBottom + rp(30) }}
      >
        {/* Icon */}
        <View style={S.iconWrap}>
          <View style={[S.iconCircle, { backgroundColor: bg, borderColor: `${color}30` }]}>
            <Icon size={rs(48)} color={color} />
          </View>
        </View>

        {/* Type Badge */}
        <View style={[S.typeBadge, { backgroundColor: bg, borderColor: `${color}30` }]}>
          <Text color={color} fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.bold, textTransform: 'uppercase', letterSpacing: rs(1) }}>
            {label}
          </Text>
        </View>

        {/* Title */}
        <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="700" textAlign="center" style={{ fontFamily: F.bold, marginTop: rp(20), lineHeight: rf(28) }}>
          {n.title}
        </Text>

        {/* Body */}
        <Text color="rgba(255,255,255,0.7)" fontSize={rf(14)} textAlign="center" style={{ fontFamily: F.regular, marginTop: rp(12), lineHeight: rf(21) }}>
          {n.body || n.desc || 'No additional details.'}
        </Text>

        {/* Divider */}
        <View style={S.divider} />

        {/* Time Info */}
        <View style={S.timeSection}>
          <View style={[S.timeIcon, { backgroundColor: bg }]}>
            <Clock size={rs(14)} color={color} />
          </View>
          <View style={{ flex: 1 }}>
            <Text color="rgba(255,255,255,0.8)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>
              {time}
            </Text>
            {fullDate && (
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                {fullDate} at {fullTime}
              </Text>
            )}
          </View>
        </View>

        {/* Read Status */}
        <View style={[S.statusChip, { backgroundColor: n.read ? 'rgba(255,255,255,0.05)' : 'rgba(192,132,252,0.1)' }]}>
          <View style={[S.statusDot, { backgroundColor: n.read ? 'rgba(255,255,255,0.4)' : '#C084FC' }]} />
          <Text color={n.read ? 'rgba(255,255,255,0.5)' : '#C084FC'} fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.semibold }}>
            {n.read ? 'Read' : 'Unread'}
          </Text>
        </View>

        {/* Action Buttons */}
        {isActionable && (
          <View style={S.actionsContainer}>
            {n.type === 'friend_request' && (
              <View style={S.actionsRow}>
                <TouchableOpacity activeOpacity={0.7} style={S.btnOutlined}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                    View Profile
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity activeOpacity={0.7} style={S.btnSolid}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                    Accept
                  </Text>
                </TouchableOpacity>
              </View>
            )}
            {n.type === 'session_reminder' && (
              <TouchableOpacity activeOpacity={0.7} style={[S.btnSolid, { width: '100%' }]}>
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                  View Session
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#231A38', paddingTop: safeTop },

  particle1: { position: 'absolute', top: hp(10), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(192,132,252,0.2)' },
  particle2: { position: 'absolute', top: hp(30), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(168,85,247,0.15)' },
  particle3: { position: 'absolute', bottom: hp(20), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)' },

  header: { height: rs(56), paddingHorizontal: rp(20), flexDirection: 'row', alignItems: 'center', gap: rp(12), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  backBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  iconWrap: { alignItems: 'center', marginTop: rp(20) },
  iconCircle: { width: rs(96), height: rs(96), borderRadius: rs(24), alignItems: 'center', justifyContent: 'center', borderWidth: 2 },

  typeBadge: { alignSelf: 'center', marginTop: rp(16), paddingHorizontal: rp(14), paddingVertical: rp(6), borderRadius: rs(12), borderWidth: 1 },

  divider: { height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginVertical: rp(24) },

  timeSection: { flexDirection: 'row', alignItems: 'center', gap: rp(12), backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  timeIcon: { width: rs(36), height: rs(36), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },

  statusChip: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6), marginTop: rp(16), paddingHorizontal: rp(14), paddingVertical: rp(8), borderRadius: rs(12), alignSelf: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  statusDot: { width: rs(8), height: rs(8), borderRadius: rs(4) },

  actionsContainer: { marginTop: rp(24) },
  actionsRow: { flexDirection: 'row', gap: rp(12) },
  btnOutlined: { flex: 1, height: rs(48), borderRadius: rs(12), borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.03)' },
  btnSolid: { flex: 1, height: rs(48), borderRadius: rs(12), backgroundColor: '#C084FC', alignItems: 'center', justifyContent: 'center' },
});
