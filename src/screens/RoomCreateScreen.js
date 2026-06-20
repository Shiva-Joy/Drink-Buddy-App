import React, { useState, useRef, useEffect } from 'react';
import {
  Animated, TouchableOpacity, View, StyleSheet, Share,
  TextInput, RefreshControl, Image, FlatList,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as Clipboard from 'expo-clipboard';
import { Text, ScrollView, Spinner } from 'tamagui';
import {
  Wine, Tag, Users, Crown, Star, Check, UserPlus,
  Lock, Globe, Rocket, Clock, X, Trash2,
  Copy, Share2, Hash, Sparkles, Activity,
  ChevronRight, KeyRound, Search, Zap,
  History, Timer, Shield, ArrowLeft,
  TrendingUp, Award, PartyPopper, Plus,
  ArrowRight, Flame, Coffee, Heart,
  MessageCircle, Calendar, Droplets, Eye,
  MapPin, Wifi, WifiOff, Info, Mic, Volume2, Camera,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import {
  safeTop, safeBottom, rs, rf, rp, wp, hp,
  isSmallDevice, isTablet,
} from '../utils/responsive';
import { colors } from '../theme/responsive';

/* ═══════════════════════════════════════
   ═══  CONSTANTS
   ═══════════════════════════════════════ */
const SIZES = [
  { id: 'small', label: 'Intimate', sub: '2-5', max: 5, emoji: '🥂', desc: 'Close friends' },
  { id: 'medium', label: 'Party', sub: '6-10', max: 10, hot: true, emoji: '🎉', desc: 'Most popular' },
  { id: 'large', label: 'Massive', sub: '11-20', max: 20, emoji: '🔥', desc: 'Big crowd' },
];

const CATEGORIES = [
  { id: 'party', label: 'Party', emoji: '🎉', c: '#FF5C00' },
  { id: 'chill', label: 'Chill', emoji: '😌', c: '#3B82F6' },
  { id: 'tasting', label: 'Tasting', emoji: '🍷', c: '#C084FC' },
  { id: 'dating', label: 'Dating', emoji: '💖', c: '#F472B6' },
  { id: 'other', label: 'Other', emoji: '✨', c: '#FF5C00' },
];

const AVATAR_COLORS = [
  { c: '#FF5C00', bg: 'rgba(255,159,67,0.12)' },
  { c: '#FF5C00', bg: 'rgba(255,159,67,0.12)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.12)' },
  { c: '#FF5C00', bg: 'rgba(34,197,94,0.12)' },
  { c: '#FF5C00', bg: 'rgba(255,159,67,0.12)' },
  { c: '#F472B6', bg: 'rgba(244,114,182,0.12)' },
];

const DRINK_TYPES = [
  { id: 'beer', label: 'Beer', emoji: '🍺', c: '#FF5C00' },
  { id: 'wine', label: 'Wine', emoji: '🍷', c: '#C084FC' },
  { id: 'whiskey', label: 'Whiskey', emoji: '🥃', c: '#FF5C00' },
  { id: 'vodka', label: 'Vodka', emoji: '🍸', c: '#3B82F6' },
  { id: 'rum', label: 'Rum', emoji: '🥃', c: '#FF5C00' },
  { id: 'tequila', label: 'Tequila', emoji: '🌵', c: '#FF5C00' },
  { id: 'gin', label: 'Gin', emoji: '🍸', c: '#67E8F9' },
  { id: 'cocktail', label: 'Cocktail', emoji: '🍹', c: '#F472B6' },
  { id: 'mocktail', label: 'Mocktail', emoji: '🧃', c: '#A78BFA' },
  { id: 'other', label: 'Other', emoji: '🥂', c: 'rgba(255,255,255,0.75)' },
];

const MAX_MEMBER_CHIPS = [2, 5, 8, 10, 15, 20];

/* ═══════════════ HELPERS ═══════════════ */
const timeAgo = (date) => {
  if (!date) return '';
  const diff = Date.now() - new Date(date).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'Just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
};

const roomDuration = (room) => {
  if (!room?.sessionStartedAt) return null;
  const start = new Date(room.sessionStartedAt);
  const end = room.sessionEndedAt ? new Date(room.sessionEndedAt) : new Date();
  const mins = Math.max(1, Math.round((end - start) / 60000));
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
};

const fmtDate = (d) => d ? new Date(d).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : '--';
const fmtTime = (d) => d ? new Date(d).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '--';

/* ═══════════════════════════════════════
   ═══  ROOM DETAILS SCREEN
   ═══════════════════════════════════════ */
function RoomDetailsScreen({ room, onBack }) {
  const { user } = useAuth();
  const [fullRoom, setFullRoom] = useState(room);
  const [loading, setLoading] = useState(true);
  const [detailTab, setDetailTab] = useState('overview');
  const fadeIn = useRef(new Animated.Value(0)).current;

  const roomId = room?._id || room?.id;
  const cat = CATEGORIES.find(c => c.id === fullRoom?.category) || CATEGORIES[4];
  const members = fullRoom?.members || [];
  const msgs = fullRoom?.chatMessages || [];
  const isEnded = fullRoom?.sessionStatus === 'ended';
  const isLive = fullRoom?.sessionStatus === 'active';
  const isPrivate = fullRoom?.isPrivate;
  const dur = roomDuration(fullRoom);

  // Drinks summary
  const drinkSummary = {};
  members.forEach(m => {
    const d = m.drinkSelection;
    if (d?.isReady && d.drinkType) {
      drinkSummary[d.drinkType] = (drinkSummary[d.drinkType] || 0) + (d.quantity || 1);
    }
  });
  const totalDrinks = Object.values(drinkSummary).reduce((a, b) => a + b, 0);

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 400, useNativeDriver: true }).start();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const r = await api.getRoom(roomId);
        setFullRoom(r.room || r);
      } catch (e) { console.warn('Fetch:', e.message); }
      setLoading(false);
    })();
  }, [roomId]);

  if (loading) return (
    <View style={S.root}>
      <View style={D.loadWrap}>
        <Spinner size="large" color="#FF5C00" />
        <Text color="rgba(255,255,255,0.75)" fontSize={rf(13)} fontWeight="600" marginTop={rp(16)}>Loading room details...</Text>
      </View>
    </View>
  );

  return (
    <View style={S.root}>
      {/* HEADER - MODERN MINIMALIST */}
      <Animated.View style={[D.hdr, { opacity: fadeIn }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack}>
          <View style={D.backBtn}><ArrowLeft size={rs(18)} color="#FFFFFF" /></View>
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: rp(14) }}>
          <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="800" numberOfLines={1} letterSpacing={-0.3}>{fullRoom?.name}</Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginTop: rp(3) }}>
            {isPrivate ? <Lock size={rs(10)} color="rgba(255,255,255,0.5)" /> : <Globe size={rs(10)} color="rgba(255,255,255,0.5)" />}
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="500">{isPrivate ? 'Private' : 'Public'}</Text>
            <View style={[D.statusPill, isEnded ? D.statusDone : isLive ? D.statusLive : D.statusPend]}>
              <View style={[D.statusDotSm, { backgroundColor: isEnded ? '#FF5C00' : isLive ? '#FF5C00' : 'rgba(255,255,255,0.5)' }]} />
              <Text color={isEnded ? '#FF5C00' : isLive ? '#FF5C00' : 'rgba(255,255,255,0.5)'} fontSize={rf(9)} fontWeight="700" letterSpacing={0.5}>
                {isEnded ? 'DONE' : isLive ? 'LIVE' : 'IDLE'}
              </Text>
            </View>
          </View>
        </View>
        {fullRoom?.joinCode && (
          <TouchableOpacity activeOpacity={0.7} onPress={() => { try { Clipboard.setStringAsync(fullRoom.joinCode); } catch {} }}>
            <View style={D.codePill}>
              <Copy size={rs(11)} color="#FF5C00" />
              <Text color="#FF5C00" fontSize={rf(11)} fontWeight="700" style={{ fontVariant: ['tabular-nums'] }}>{fullRoom.joinCode}</Text>
            </View>
          </TouchableOpacity>
        )}
      </Animated.View>

      {/* TABS - MODERN MINIMALIST */}
      <View style={D.detailTabs}>
        {[
          { k: 'overview', l: 'Overview', I: Eye },
          { k: 'members', l: 'Members', I: Users },
          { k: 'chat', l: 'Chat', I: MessageCircle },
        ].map(t => {
          const on = detailTab === t.k;
          return (
            <TouchableOpacity key={t.k} activeOpacity={0.7} onPress={() => setDetailTab(t.k)} style={{ flex: 1 }}>
              <View style={[D.detailTabItem, on && D.detailTabOn]}>
                <t.I size={rs(14)} color={on ? '#FF5C00' : 'rgba(255,255,255,0.5)'} />
                <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11.5)} fontWeight={on ? '700' : '500'}>{t.l}</Text>
                {t.k === 'chat' && msgs.length > 0 && (
                  <View style={[D.detailTabBadge, on && { backgroundColor: '#FF5C00' }]}>
                    <Text style={{ color: '#FFFFFF', fontSize: rf(9), fontWeight: '700' }}>{msgs.length}</Text>
                  </View>
                )}
              </View>
              {on && <View style={D.detailTabIndicator} />}
            </TouchableOpacity>
          );
        })}
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={D.content}>

        {/* OVERVIEW TAB */}
        {detailTab === 'overview' && (
          <>
            {/* Stats Cards - Minimalistic Grid */}
            <View style={D.statsGrid}>
              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(255,159,67,0.1)' }]}>
                  <Users size={rs(18)} color="#FF5C00" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{members.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Members</Text>
              </View>

              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(255,159,67,0.1)' }]}>
                  <Timer size={rs(18)} color="#FF5C00" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{dur || '--'}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Duration</Text>
              </View>
            </View>

            <View style={D.statsGrid}>
              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(255,159,67,0.1)' }]}>
                  <MessageCircle size={rs(18)} color="#FF5C00" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{msgs.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Messages</Text>
              </View>

              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(255,159,67,0.1)' }]}>
                  <Droplets size={rs(18)} color="#FF5C00" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{totalDrinks}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Drinks</Text>
              </View>
            </View>

            {/* Room Info Card */}
            <View style={D.card}>
              <View style={D.cardHeader}>
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" letterSpacing={-0.2}>Room Information</Text>
              </View>
              {[
                { label: 'Category', value: `${cat.emoji} ${cat.label}`, icon: Star },
                { label: 'Privacy', value: isPrivate ? 'Private' : 'Public', icon: isPrivate ? Lock : Globe },
                { label: 'Max Members', value: `${fullRoom?.maxMembers || 6}`, icon: Users },
                { label: 'Status', value: isEnded ? 'Completed' : isLive ? 'Live' : 'Idle', icon: Activity },
              ].map((item, i) => (
                <View key={i} style={D.infoRow}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                    <item.icon size={rs(14)} color="rgba(255,255,255,0.5)" />
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="500">{item.label}</Text>
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700">{item.value}</Text>
                </View>
              ))}
            </View>

            {/* Timeline Card */}
            <View style={D.card}>
              <View style={D.cardHeader}>
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" letterSpacing={-0.2}>Timeline</Text>
              </View>

              <View style={D.tlRow}>
                <View style={D.tlDotWrap}>
                  <View style={[D.tlDot, { backgroundColor: '#FF5C00' }]} />
                  {(fullRoom?.sessionStartedAt || fullRoom?.sessionEndedAt) && <View style={D.tlLine} />}
                </View>
                <View style={D.tlContent}>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="700" letterSpacing={1} textTransform="uppercase">Created</Text>
                  <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" marginTop={rp(3)}>{fmtDate(fullRoom?.createdAt)}</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="400">{fmtTime(fullRoom?.createdAt)}</Text>
                </View>
              </View>

              {fullRoom?.sessionStartedAt && (
                <View style={D.tlRow}>
                  <View style={D.tlDotWrap}>
                    <View style={[D.tlDot, { backgroundColor: '#FF5C00' }]} />
                    {fullRoom.sessionEndedAt && <View style={D.tlLine} />}
                  </View>
                  <View style={D.tlContent}>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="700" letterSpacing={1} textTransform="uppercase">Started</Text>
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" marginTop={rp(3)}>{fmtDate(fullRoom.sessionStartedAt)}</Text>
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="400">{fmtTime(fullRoom.sessionStartedAt)}</Text>
                  </View>
                </View>
              )}

              {fullRoom?.sessionEndedAt && (
                <View style={D.tlRow}>
                  <View style={D.tlDotWrap}>
                    <View style={[D.tlDot, { backgroundColor: '#FF5C00' }]} />
                  </View>
                  <View style={D.tlContent}>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="700" letterSpacing={1} textTransform="uppercase">Ended</Text>
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" marginTop={rp(3)}>{fmtDate(fullRoom.sessionEndedAt)}</Text>
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="400">{fmtTime(fullRoom.sessionEndedAt)} ({dur})</Text>
                  </View>
                </View>
              )}
            </View>

            {/* Drinks Summary */}
            {totalDrinks > 0 && (
              <View style={D.card}>
                <View style={D.cardHeader}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" letterSpacing={-0.2}>Drinks Summary</Text>
                  <View style={D.cardBadge}>
                    <Text color="#FF5C00" fontSize={rf(10)} fontWeight="800">{totalDrinks}</Text>
                  </View>
                </View>
                <View style={D.drinkGrid}>
                  {Object.entries(drinkSummary).map(([type, qty]) => {
                    const dt = DRINK_TYPES.find(d => d.id === type) || DRINK_TYPES[9];
                    return (
                      <View key={type} style={D.drinkChip}>
                        <Text fontSize={rs(18)}>{dt.emoji}</Text>
                        <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="600">{dt.label}</Text>
                        <View style={D.drinkQty}>
                          <Text color="#FF5C00" fontSize={rf(10)} fontWeight="800">×{qty}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {fullRoom?.creator?.firstName && (
              <View style={D.hostCard}>
                <Crown size={rs(14)} color="#FF5C00" />
                <Text color="rgba(255,255,255,0.7)" fontSize={rf(12)} fontWeight="600">
                  Hosted by <Text color="#FFFFFF" fontWeight="700">{fullRoom.creator.firstName} {fullRoom.creator.lastName || ''}</Text>
                </Text>
              </View>
            )}
          </>
        )}

        {/* MEMBERS TAB */}
        {detailTab === 'members' && (
          <>
            <View style={D.memberCount}>
              <Users size={rs(16)} color="rgba(255,255,255,0.5)" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="600">
                {members.length} {members.length === 1 ? 'member' : 'members'} participated
              </Text>
            </View>

            {members.map((m, i) => {
              const u = m.user || {};
              const col = AVATAR_COLORS[i % AVATAR_COLORS.length];
              const d = m.drinkSelection;
              const di = d ? DRINK_TYPES.find(t => t.id === d.drinkType) : null;
              const isHost = m.role === 'host';
              const nm = `${u.firstName || ''}`.trim() || 'User';

              return (
                <View key={u._id || i} style={D.memCard}>
                  <View style={[D.memAvatar, { borderColor: col.c, backgroundColor: col.bg }]}>
                    {u.profileImage ? (
                      <Image source={{ uri: u.profileImage }} style={{ width: '100%', height: '100%', borderRadius: rs(22) }} />
                    ) : (
                      <Text style={{ color: col.c, fontSize: rf(16), fontWeight: '800' }}>{nm.charAt(0).toUpperCase()}</Text>
                    )}
                    {isHost && (
                      <View style={D.memHostBadge}>
                        <Crown size={rs(8)} color="#0E0E0E" />
                      </View>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" numberOfLines={1}>{nm} {u.lastName || ''}</Text>
                      {isHost && (
                        <View style={D.hostBadge}>
                          <Text color="#FF5C00" fontSize={rf(8)} fontWeight="900" letterSpacing={0.5}>HOST</Text>
                        </View>
                      )}
                      {(u._id || m.user) === user?._id && (
                        <View style={D.youBadge}>
                          <Text color="#FF5C00" fontSize={rf(8)} fontWeight="900" letterSpacing={0.5}>YOU</Text>
                        </View>
                      )}
                    </View>

                    {d?.isReady ? (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(4) }}>
                        <Text fontSize={rf(14)}>{di?.emoji || '🥂'}</Text>
                        <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="600" numberOfLines={1}>
                          {di?.label || 'Other'} · ×{d.quantity || 1}
                        </Text>
                      </View>
                    ) : (
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>No drink selected</Text>
                    )}
                  </View>

                  <View style={[D.memStatus, d?.isReady && D.memStatusReady]}>
                    {d?.isReady ? <Check size={rs(12)} color="#FF5C00" /> : <Clock size={rs(12)} color="rgba(255,255,255,0.5)" />}
                  </View>
                </View>
              );
            })}

            {members.length === 0 && (
              <View style={D.emptyBlock}>
                <Users size={rs(32)} color="rgba(255,255,255,0.3)" />
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} fontWeight="600" marginTop={rp(12)}>No members</Text>
              </View>
            )}
          </>
        )}

        {/* CHAT TAB */}
        {detailTab === 'chat' && (
          <>
            {msgs.length === 0 ? (
              <View style={D.emptyBlock}>
                <MessageCircle size={rs(32)} color="rgba(255,255,255,0.3)" />
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)}>No messages</Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>No chat messages were sent</Text>
              </View>
            ) : (
              <>
                <View style={D.chatHeader}>
                  <MessageCircle size={rs(14)} color="rgba(255,255,255,0.5)" />
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="600">{msgs.length} messages</Text>
                </View>
                {msgs.map((msg, i) => {
                  const s = msg.sender || {};
                  const sn = `${s.firstName || ''}`.trim() || 'User';
                  const isMe = (s._id || msg.sender) === user?._id;
                  const time = msg.sentAt ? new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
                  const col = AVATAR_COLORS[i % AVATAR_COLORS.length];

                  if (msg.type === 'system') return (
                    <View key={msg._id || i} style={D.chatSys}>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500" textAlign="center">{msg.message}</Text>
                    </View>
                  );

                  if (msg.type === 'cheers') return (
                    <View key={msg._id || i} style={D.chatCheers}>
                      <Text fontSize={rs(32)}>{msg.message}</Text>
                      <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="500" marginTop={rp(4)}>{sn}</Text>
                    </View>
                  );

                  return (
                    <View key={msg._id || i} style={[D.chatBubbleRow, isMe && { justifyContent: 'flex-end' }]}>
                      {!isMe && (
                        <View style={[D.chatAvatar, { backgroundColor: col.bg, borderColor: col.c }]}>
                          <Text style={{ color: col.c, fontSize: rf(10), fontWeight: '800' }}>{sn.charAt(0)}</Text>
                        </View>
                      )}
                      <View style={[D.chatBubble, isMe ? D.chatBubbleMe : D.chatBubbleOther]}>
                        {!isMe && <Text color="#FF5C00" fontSize={rf(10)} fontWeight="700" marginBottom={rp(3)}>{sn}</Text>}
                        <Text color={isMe ? '#FFFFFF' : 'rgba(255,255,255,0.9)'} fontSize={rf(13)} fontWeight="400" lineHeight={rf(19)}>{msg.message}</Text>
                        <Text color={isMe ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.4)'} fontSize={rf(9)} fontWeight="500" alignSelf="flex-end" marginTop={rp(4)}>
                          {time}
                        </Text>
                      </View>
                    </View>
                  );
                })}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

/* ═══ ROOM DETAILS STYLES - MODERN MINIMALISTIC ═══ */
const D = StyleSheet.create({
  root: { backgroundColor: '#0E0E0E', flex: 1, overflow: 'hidden' },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#0E0E0E' },

  // Header
  hdr: {
    paddingTop: safeTop + rp(10), paddingBottom: rp(14), paddingHorizontal: rp(20),
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  backBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  statusPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    paddingHorizontal: rp(8), paddingVertical: rp(3), borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  statusDotSm: { width: rs(5), height: rs(5), borderRadius: rs(3) },
  statusDone: { backgroundColor: 'rgba(255,159,67,0.1)' },
  statusLive: { backgroundColor: 'rgba(255,159,67,0.1)' },
  statusPend: { backgroundColor: 'rgba(255,255,255,0.05)' },
  codePill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    backgroundColor: 'rgba(255,159,67,0.1)', borderRadius: rs(10),
    paddingHorizontal: rp(12), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },

  // Tabs
  detailTabs: {
    flexDirection: 'row', paddingHorizontal: rp(20), paddingVertical: rp(12),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    gap: rp(12),
  },
  detailTabItem: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
    paddingHorizontal: rp(16), paddingVertical: rp(10),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.03)',
  },
  detailTabOn: {
    backgroundColor: 'rgba(255,159,67,0.1)',
  },
  detailTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#FF5C00',
  },
  detailTabBadge: {
    minWidth: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: rp(4),
    alignItems: 'center', justifyContent: 'center',
  },

  // Content
  content: { paddingTop: rp(16), paddingBottom: safeBottom + rp(24), backgroundColor: '#0E0E0E' },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: rp(12),
    paddingHorizontal: rp(20),
    marginBottom: rp(12),
  },
  statCard: {
    flex: 1,
    backgroundColor: '#111111',
    borderRadius: rs(16),
    padding: rp(16),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  statIcon: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    alignItems: 'center', justifyContent: 'center',
  },

  // Cards
  card: {
    backgroundColor: '#111111',
    borderRadius: rs(16),
    marginHorizontal: rp(20),
    marginBottom: rp(12),
    padding: rp(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rp(16),
  },
  cardBadge: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(8),
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },

  // Info Rows
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },

  // Timeline
  tlRow: { flexDirection: 'row', gap: rp(14), marginBottom: rp(16) },
  tlDotWrap: { alignItems: 'center', width: rs(14) },
  tlDot: { width: rs(14), height: rs(14), borderRadius: rs(7) },
  tlLine: { flex: 1, width: 1, backgroundColor: 'rgba(255,255,255,0.1)', marginVertical: rp(6) },
  tlContent: { flex: 1 },

  // Drinks
  drinkGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(8) },
  drinkChip: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(10),
    paddingHorizontal: rp(12), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
  },
  drinkQty: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
  },

  // Host Card
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(255,159,67,0.05)',
    borderRadius: rs(12),
    marginHorizontal: rp(20),
    marginBottom: rp(12),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.1)',
  },

  // Members
  memberCount: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    marginBottom: rp(8),
  },
  memCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    backgroundColor: '#111111',
    borderRadius: rs(12),
    marginHorizontal: rp(20),
    marginBottom: rp(8),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  memAvatar: {
    width: rs(44), height: rs(44), borderRadius: rs(22),
    borderWidth: 2, alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  memHostBadge: {
    position: 'absolute', top: -rp(2), right: -rp(2),
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center',
  },
  hostBadge: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  youBadge: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  memStatus: {
    width: rs(32), height: rs(32), borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center',
  },
  memStatusReady: { backgroundColor: 'rgba(255,159,67,0.1)' },

  // Chat
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    marginBottom: rp(8),
  },
  chatSys: {
    alignItems: 'center',
    paddingVertical: rp(12),
    paddingHorizontal: rp(20),
  },
  chatCheers: {
    alignItems: 'center',
    paddingVertical: rp(16),
    paddingHorizontal: rp(20),
  },
  chatBubbleRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: rp(10),
    paddingHorizontal: rp(20),
    marginBottom: rp(12),
  },
  chatAvatar: {
    width: rs(32), height: rs(32), borderRadius: rs(16),
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
  },
  chatBubble: {
    maxWidth: '70%',
    borderRadius: rs(12),
    padding: rp(12),
  },
  chatBubbleMe: {
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  chatBubbleOther: {
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },

  // Empty State
  emptyBlock: {
    alignItems: 'center',
    paddingVertical: rp(60),
    paddingHorizontal: rp(20),
  },
});

/* ═══════════════════════════════════════
   ═══  JOIN CODE MODAL
   ═══════════════════════════════════════ */
function JoinCodeModal({ room, onDone }) {
  const sc = useRef(new Animated.Value(0.8)).current;
  const op = useRef(new Animated.Value(0)).current;
  const glow = useRef(new Animated.Value(0)).current;
  const confetti = useRef(new Animated.Value(0)).current;
  const code = room?.joinCode || '------';

  useEffect(() => {
    Animated.parallel([
      Animated.spring(sc, { toValue: 1, tension: 45, friction: 7, useNativeDriver: true }),
      Animated.timing(op, { toValue: 1, duration: 300, useNativeDriver: true }),
    ]).start();
    Animated.loop(Animated.sequence([
      Animated.timing(glow, { toValue: 1, duration: 2200, useNativeDriver: true }),
      Animated.timing(glow, { toValue: 0, duration: 2200, useNativeDriver: true }),
    ])).start();
    Animated.timing(confetti, { toValue: 1, duration: 800, delay: 300, useNativeDriver: true }).start();
  }, []);

  return (
    <Animated.View style={[S.modalBg, { opacity: op }]}>
      <Animated.View style={[S.modalCard, { transform: [{ scale: sc }] }]}>
        <View style={S.modalGlow} />
        <Animated.View style={{ transform: [{ scale: confetti.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 1.2, 1] }) }] }}>
          <View style={S.modalSuccessRing}>
            <View style={S.modalSuccessCircle}><Check size={rs(28)} color="#FFFFFF" /></View>
          </View>
        </Animated.View>
        <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="800" textAlign="center" marginTop={rp(20)} letterSpacing={-0.5}>Room Created!</Text>
        <Text color="rgba(255,255,255,0.75)" fontSize={rf(13)} fontWeight="400" textAlign="center" marginTop={rp(8)} marginBottom={rp(24)} lineHeight={rf(19)}>Share this code with friends</Text>
        <View style={S.modalCodeLabel}>
          <KeyRound size={rs(11)} color="#FF5C00" />
          <Text color="#FF5C00" fontSize={rf(10)} fontWeight="800" letterSpacing={2}>JOIN CODE</Text>
        </View>
        <View style={S.modalCodeRow}>
          {code.split('').map((ch, i) => (
            <Animated.View key={i} style={[S.modalCodeCell, {
              opacity: confetti,
              transform: [{ translateY: confetti.interpolate({ inputRange: [0, 1], outputRange: [rs(15), 0] }) }],
            }]}>
              <Text color="#FFFFFF" fontSize={rf(28)} fontWeight="800" style={{ fontVariant: ['tabular-nums'] }}>{ch}</Text>
            </Animated.View>
          ))}
        </View>
        <View style={S.modalBtnRow}>
          <TouchableOpacity activeOpacity={0.7} onPress={() => { try { Clipboard.setStringAsync(code); } catch {} }} style={{ flex: 1 }}>
            <View style={S.modalBtnGhost}>
              <Copy size={rs(14)} color="#FF5C00" />
              <Text color="#FF5C00" fontSize={rf(13)} fontWeight="700">Copy</Text>
            </View>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.7} onPress={async () => { try { await Share.share({ message: `Join "${room?.name}" on Drink Buddy! Code: ${code}` }); } catch {} }} style={{ flex: 1 }}>
            <View style={S.modalBtnSolid}>
              <Share2 size={rs(14)} color="#FFFFFF" />
              <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700">Share</Text>
            </View>
          </TouchableOpacity>
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={onDone} style={{ width: '100%', marginTop: rp(16) }}>
          <View style={S.modalEnterBtn}>
            <Zap size={rs(14)} color="#FF5C00" />
            <Text color="#FF5C00" fontSize={rf(14)} fontWeight="800">Enter Room</Text>
            <ArrowRight size={rs(14)} color="#FF5C00" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   ═══  ROOM CARD  (redesigned)
   ═══════════════════════════════════════ */
function MemberAvatars({ members, max = 4 }) {
  const shown = members.slice(0, max);
  const extra = Math.max(0, members.length - max);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
      {shown.map((m, i) => {
        const u = m.user || {};
        const col = AVATAR_COLORS[i % AVATAR_COLORS.length];
        const nm = (u.firstName || 'U').charAt(0).toUpperCase();
        return (
          <View key={u._id || i} style={[S.memAv, { marginLeft: i === 0 ? 0 : -rp(8), zIndex: max - i, borderColor: '#111111', backgroundColor: col.bg }]}>
            {u.profileImage
              ? <Image source={{ uri: u.profileImage }} style={{ width: '100%', height: '100%', borderRadius: rs(12) }} />
              : <Text style={{ color: col.c, fontSize: rf(10), fontWeight: '800' }}>{nm}</Text>}
          </View>
        );
      })}
      {extra > 0 && (
        <View style={[S.memAv, { marginLeft: -rp(8), backgroundColor: 'rgba(255,255,255,0.08)', borderColor: '#111111' }]}>
          <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: rf(9), fontWeight: '800' }}>+{extra}</Text>
        </View>
      )}
    </View>
  );
}

function RoomCard({ room, userId, onEnter, onDeleted, index }) {
  const [requesting, setRequesting] = useState(false);
  const [requested, setRequested] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const { showToast } = useToast();
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const anim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const isHost = room.creator?._id === userId || room.creator === userId;
  const isMember = room.members?.some(m => (m.user?._id || m.user) === userId);
  const hasPending = room.joinRequests?.some(r => (r.user?._id || r.user) === userId && r.status === 'pending');
  const isFull = (room.members?.length || 0) >= (room.maxMembers || 6);
  const isLive = room.sessionStatus === 'active';
  const cnt = room.members?.length || 0;
  const cat = CATEGORIES.find(c => c.id === room.category) || CATEGORIES[4];
  const pct = Math.min(100, (cnt / (room.maxMembers || 6)) * 100);
  const isPending = hasPending || requested;
  const barColor = pct >= 90 ? '#EF4444' : pct >= 60 ? '#FF5C00' : '#10B981';

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, tension: 50, friction: 9, delay: index * 60, useNativeDriver: true }).start();
    if (isLive) {
      Animated.loop(Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1, duration: 900, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 0, duration: 900, useNativeDriver: true }),
      ])).start();
    }
  }, [isLive]);

  const handleEnter = () => { if (isMember) onEnter?.(room); };

  const handleRequestJoin = async () => {
    if (isPending) { showToast('Request already sent — waiting for host', 'info'); return; }
    if (isFull) { showToast('Room is full', 'warning'); return; }
    setRequesting(true);
    try {
      await api.requestJoinRoom(room._id);
      setRequested(true);
      showToast('Request sent! Waiting for host 🎉', 'success');
    } catch (e) { showToast(e.message || 'Failed', 'error'); }
    setRequesting(false);
  };

  const handleJoin = async () => {
    if (isFull) { showToast('Room is full', 'warning'); return; }
    setRequesting(true);
    try {
      await api.joinRoom(room._id);
      onEnter?.(room);
    } catch (e) { showToast(e.message || 'Failed to join', 'error'); }
    setRequesting(false);
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteRoom(room._id);
      // animate out then notify parent
      Animated.timing(scaleAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
        onDeleted?.(room._id);
      });
    } catch (e) {
      showToast(e.message || 'Could not delete room', 'error');
      setDeleting(false);
    }
  };

  const drinkTypes = [];
  (room.members || []).forEach(m => {
    if (m.drinkSelection?.isReady && m.drinkSelection?.drinkType) {
      const dt = DRINK_TYPES.find(d => d.id === m.drinkSelection.drinkType);
      if (dt && !drinkTypes.find(x => x.id === dt.id)) drinkTypes.push(dt);
    }
  });

  return (
    <Animated.View style={{
      opacity: anim,
      transform: [
        { translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [rs(20), 0] }) },
        { scale: scaleAnim },
      ],
      marginBottom: rp(12),
    }}>
      <View style={[S.rcCard, isLive && S.rcCardLive]}>

        {/* ── Banner ── */}
        <View style={S.rcBanner}>
          {room.coverImage
            ? <Image source={{ uri: room.coverImage }} style={S.rcBannerImg} />
            : <View style={[S.rcBannerPlaceholder, { backgroundColor: cat.c + '18' }]}>
                <Text style={{ fontSize: rs(40) }}>{cat.emoji}</Text>
              </View>
          }
          <View style={S.rcBannerOverlay} />

          {/* Status badge — top left */}
          {isLive ? (
            <View style={S.rcLiveBadge}>
              <Animated.View style={[S.rcLiveDot, { opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.4, 1] }) }]} />
              <Text style={S.rcLiveTxt}>LIVE NOW</Text>
            </View>
          ) : (
            <View style={S.rcWaitBadge}>
              <Clock size={rs(9)} color="rgba(255,255,255,0.75)" />
              <Text style={S.rcWaitTxt}>Waiting</Text>
            </View>
          )}

          {/* Top-right: private lock + host delete */}
          <View style={{ position: 'absolute', top: rp(10), right: rp(10), flexDirection: 'row', gap: rp(6) }}>
            {isHost && (
              <TouchableOpacity activeOpacity={0.75} onPress={handleDelete} disabled={deleting} style={S.rcDeleteBtn}>
                {deleting
                  ? <Spinner size="small" color="#EF4444" />
                  : <Trash2 size={rs(12)} color="#EF4444" />
                }
              </TouchableOpacity>
            )}
            {room.isPrivate && (
              <View style={S.rcPrivBadge}>
                <Lock size={rs(10)} color="#FFFFFF" />
              </View>
            )}
          </View>

          {/* Category chip — bottom left */}
          <View style={[S.rcCatChip, { backgroundColor: cat.c + '30', borderColor: cat.c + '55' }]}>
            <Text style={{ fontSize: rs(11) }}>{cat.emoji}</Text>
            <Text style={[S.rcCatTxt, { color: cat.c }]}>{cat.label}</Text>
          </View>

          {/* Capacity chip — bottom right */}
          <View style={S.rcCapChip}>
            <Users size={rs(9)} color="rgba(255,255,255,0.7)" />
            <Text style={S.rcCapTxt}>{cnt}/{room.maxMembers || 6}</Text>
          </View>
        </View>

        {/* ── Body ── */}
        <View style={S.rcBody}>
          {/* Name */}
          <Text style={S.rcName} numberOfLines={1}>{room.name}</Text>

          {/* Host row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(5) }}>
            <View style={S.rcHostBadge}>
              <Crown size={rs(9)} color="#FF5C00" />
              <Text style={S.rcHost} numberOfLines={1}>
                {room.creator?.firstName
                  ? `${room.creator.firstName}${room.creator.lastName ? ' ' + room.creator.lastName : ''}`
                  : 'Host'}
              </Text>
            </View>
            {room.description ? (
              <Text style={S.rcDesc} numberOfLines={1}>· {room.description}</Text>
            ) : null}
          </View>

          {/* Drink pills */}
          {drinkTypes.length > 0 && (
            <View style={{ flexDirection: 'row', gap: rp(4), marginTop: rp(8), flexWrap: 'wrap' }}>
              {drinkTypes.map(dt => (
                <View key={dt.id} style={S.rcDrinkPill}>
                  <Text style={{ fontSize: rs(10) }}>{dt.emoji}</Text>
                  <Text style={[S.rcDrinkTxt, { color: dt.c }]}>{dt.label}</Text>
                </View>
              ))}
            </View>
          )}

          {/* Members + progress */}
          <View style={{ marginTop: rp(10) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(6) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                <MemberAvatars members={room.members || []} max={4} />
                <Text style={S.rcMemberTxt}>{cnt} / {room.maxMembers || 6} members</Text>
              </View>
              <Text style={{ color: barColor, fontSize: rf(10), fontWeight: '800' }}>
                {pct >= 100 ? 'Full' : `${Math.round(pct)}%`}
              </Text>
            </View>
            <View style={S.rcBar}>
              <View style={[S.rcBarFill, { width: `${pct}%`, backgroundColor: barColor }]} />
            </View>
          </View>

          {/* ── Action row (icon buttons) ── */}
          <View style={S.rcActions}>
            {/* Main CTA */}
            {isMember ? (
              <TouchableOpacity activeOpacity={0.85} onPress={handleEnter} style={{ flex: 1 }}>
                <View style={S.rcEnterBtn}>
                  <Zap size={rs(15)} color="#FFFFFF" />
                  <Text style={S.rcEnterTxt}>Enter Room</Text>
                  <ChevronRight size={rs(14)} color="rgba(255,255,255,0.7)" />
                </View>
              </TouchableOpacity>
            ) : (
              /* Non-member CTA: icon-only button */
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={isLive ? handleRequestJoin : handleJoin}
                disabled={requesting || isFull}
                style={[S.rcIconActionBtn,
                  isLive
                    ? (isPending ? S.rcIconActionBtnPending : S.rcIconActionBtnRequest)
                    : S.rcIconActionBtnJoin,
                  isFull && { opacity: 0.4 },
                ]}
              >
                {requesting ? (
                  <Spinner size="small" color={isLive ? '#FF5C00' : '#FFFFFF'} />
                ) : isPending ? (
                  <Check size={rs(18)} color="#FF5C00" strokeWidth={2.5} />
                ) : isFull ? (
                  <Lock size={rs(18)} color="rgba(255,255,255,0.5)" />
                ) : (
                  <UserPlus size={rs(18)} color={isLive ? '#FF5C00' : '#FFFFFF'} strokeWidth={2} />
                )}
              </TouchableOpacity>
            )}

            {/* Share */}
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => { try { Share.share({ message: `Join "${room.name}" on Drink Buddy!${room.joinCode ? ` Code: ${room.joinCode}` : ''}` }); } catch {} }}
              style={S.rcShareBtn}
            >
              <Share2 size={rs(16)} color="rgba(255,255,255,0.55)" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   ═══  HISTORY CARD - Modern Dark Theme
   ═══════════════════════════════════════ */
function HistoryCard({ room, isPrivate, onPress, index }) {
  const anim = useRef(new Animated.Value(0)).current;
  const cnt = room.members?.length || 0;
  const cat = CATEGORIES.find(c => c.id === room.category) || CATEGORIES[4];
  const isEnded = room.sessionStatus === 'ended';
  const dur = roomDuration(room);

  useEffect(() => { Animated.spring(anim, { toValue: 1, tension: 50, friction: 10, delay: index * 50, useNativeDriver: true }).start(); }, []);

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [rs(16), 0] }) }] }}>
      <TouchableOpacity activeOpacity={0.7} onPress={() => onPress?.(room)}>
        <View style={S.histCard}>
          <View style={S.histCardInner}>
            <View style={[S.histAvatar, { borderColor: isEnded ? 'rgba(255,159,67,0.2)' : cat.c + '20' }]}>
              <Text fontSize={rs(18)}>{cat.emoji}</Text>
              {isEnded && <View style={S.histDoneBadge}><Check size={rs(7)} color="#FFFFFF" /></View>}
            </View>
            <View style={{ flex: 1, marginLeft: rp(12) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{room.name}</Text>
                {isPrivate && <View style={S.histPriv}><Lock size={rs(7)} color="#FF5C00" /></View>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(5) }}>
                <View style={S.histMeta}><Users size={rs(8)} color="rgba(255,255,255,0.5)" /><Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600">{cnt}</Text></View>
                {dur && <View style={S.histMeta}><Timer size={rs(8)} color="#3B82F6" /><Text color="#3B82F6" fontSize={rf(9)} fontWeight="600">{dur}</Text></View>}
                {room.creator?.firstName && <View style={S.histMeta}><Crown size={rs(8)} color="#FF5C00" /><Text color="#FF5C00" fontSize={rf(9)} fontWeight="600" numberOfLines={1}>{room.creator.firstName}</Text></View>}
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: rp(5) }}>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="500">{timeAgo(room.sessionEndedAt || room.updatedAt)}</Text>
              <View style={S.histArrow}><ChevronRight size={rs(11)} color="rgba(255,255,255,0.5)" /></View>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   ═══  MAIN SCREEN
   ═══════════════════════════════════════ */
export default function RoomCreateScreen({ onRoomCreated }) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [tab, setTab] = useState('browse');
  const [histTab, setHistTab] = useState('public');
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [size, setSize] = useState(null);
  const [cat, setCat] = useState('party');
  const [priv, setPriv] = useState(false);
  const [isVoiceRoom, setIsVoiceRoom] = useState(false);
  const [coverImageUri, setCoverImageUri] = useState(null);
  const [coverImageUrl, setCoverImageUrl] = useState('');
  const [uploadingCover, setUploadingCover] = useState(false);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [roomSearch, setRoomSearch] = useState('');
  const [browseFilter, setBrowseFilter] = useState('all'); // 'all' | 'live' | 'waiting'
  const [code, setCode] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [maxMemberChip, setMaxMemberChip] = useState(10);

  const fadeIn = useRef(new Animated.Value(0)).current;
  const btnAnim = useRef(new Animated.Value(1)).current;
  const pulse = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    load();
    Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 2500, useNativeDriver: true }),
      Animated.timing(pulse, { toValue: 0, duration: 2500, useNativeDriver: true }),
    ])).start();
  }, []);

  const switchTab = (k) => {
    setTab(k);
  };

  const switchHistTab = (k) => {
    setHistTab(k);
  };

  const load = async () => {
    setLoading(true);
    try { const r = await api.getRooms(); setAllRooms(r.rooms || []); }
    catch (e) { console.warn('Load:', e.message); }
    setLoading(false);
  };

  const publicActive = allRooms.filter(r => !r.isPrivate && r.sessionStatus !== 'ended');
  const publicHistory = allRooms.filter(r => !r.isPrivate && r.sessionStatus === 'ended');
  const myRooms = allRooms.filter(r => r.members?.some(m => (m.user?._id || m.user) === user?._id));
  const privateHistory = myRooms.filter(r => r.isPrivate && r.sessionStatus === 'ended');
  const totalHistory = publicHistory.length + privateHistory.length;
  const liveCount = publicActive.filter(r => r.sessionStatus === 'active').length;

  const filteredRooms = publicActive.filter(r => {
    const q = roomSearch.toLowerCase();
    const matchSearch = !q ||
      r.name?.toLowerCase().includes(q) ||
      r.description?.toLowerCase().includes(q) ||
      r.creator?.firstName?.toLowerCase().includes(q);
    const matchFilter =
      browseFilter === 'all' ? true :
      browseFilter === 'live' ? r.sessionStatus === 'active' :
      browseFilter === 'waiting' ? r.sessionStatus !== 'active' : true;
    return matchSearch && matchFilter;
  });

  const joinByCode = async () => {
    if (code.trim().length !== 6) { showToast('Enter 6-digit code', 'warning'); return; }
    setJoiningCode(true);
    try {
      const r = await api.joinRoomByCode(code.trim().toUpperCase());
      showToast(r.message || 'Joined!', 'success');
      const rm = r.room || r;
      onRoomCreated({ id: rm._id, name: rm.name, size: rm.size, isPrivate: rm.isPrivate, joinCode: rm.joinCode, backendId: rm._id });
    } catch (e) { showToast(e.message || 'Invalid code', 'error'); }
    setJoiningCode(false);
  };

  const enterRoom = (rm) => {
    onRoomCreated({ id: rm._id, name: rm.name, size: rm.size, isPrivate: rm.isPrivate, joinCode: rm.joinCode, backendId: rm._id });
  };

  const handleRoomDeleted = (roomId) => {
    setAllRooms(prev => prev.filter(r => r._id !== roomId));
  };

  const pickCoverImage = async () => {
    try {
      const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!perm.granted) { showToast('Gallery permission needed', 'warning'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [3, 2],
        quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) {
        const uri = result.assets[0].uri;
        setCoverImageUri(uri);
        setCoverImageUrl('');
        setUploadingCover(true);
        try {
          const url = await api.uploadRoomCover(uri);
          setCoverImageUrl(url);
          showToast('Cover uploaded!', 'success');
        } catch (e) {
          showToast(e.message || 'Upload failed', 'error');
          setCoverImageUri(null);
        }
        setUploadingCover(false);
      }
    } catch (e) {
      showToast('Could not open gallery', 'error');
    }
  };

  const create = async () => {
    if (!name.trim()) { showToast('Enter a room name', 'warning'); return; }
    if (!size) { showToast('Select room size', 'warning'); return; }
    const dup = allRooms.find(r => r.name.toLowerCase() === name.trim().toLowerCase() && r.sessionStatus !== 'ended');
    if (dup) { showToast(`"${dup.name}" already exists`, 'error'); return; }
    if (uploadingCover) { showToast('Cover still uploading, please wait', 'warning'); return; }
    Animated.sequence([
      Animated.timing(btnAnim, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.spring(btnAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
    setCreating(true);
    try {
      const r = await api.createRoom({
        name: name.trim(),
        size,
        isPrivate: priv,
        category: cat,
        description: desc.trim(),
        coverImage: coverImageUrl,
        isVoiceRoom,
      });
      setCreated(r?.room || r);
    }
    catch (e) { showToast(e.message || 'Failed', 'error'); }
    setCreating(false);
  };

  if (selectedRoom) return <RoomDetailsScreen room={selectedRoom} onBack={() => setSelectedRoom(null)} />;

  if (created) return (
    <View style={S.root}>
      <JoinCodeModal room={created} onDone={() => {
        onRoomCreated({ id: created._id || created.id, name: created.name, size: created.size, isPrivate: created.isPrivate, joinCode: created.joinCode, backendId: created._id });
      }} />
    </View>
  );

  const ready = name.trim().length > 0 && size;
  const TAB_W = (wp(100) - rp(32) - rp(12)) / 3;
  const HIST_TAB_W = (wp(100) - rp(32) - rp(8)) / 2;

  return (
    <View style={S.root}>
      {/* HEADER */}
      <Animated.View style={[S.header, { opacity: fadeIn }]}>
        <View style={S.headerLeft}>
          <View style={S.headerLogo}>
            <Wine size={rs(22)} color="#FF5C00" />
          </View>
          <View>
            <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="800" letterSpacing={-0.5}>Rooms</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" marginTop={rp(1)}>Drink together, anywhere</Text>
          </View>
        </View>
      </Animated.View>

      {/* MAIN TABS - Pill Design */}
      <View style={S.tabBar}>
        <View style={S.tabTrack}>
          {[
            { k: 'browse', l: 'All Rooms', I: Search },
            { k: 'history', l: 'History', I: History },
            { k: 'create', l: 'New Room', I: Plus },
          ].map(t => {
            const on = tab === t.k;
            return (
              <TouchableOpacity key={t.k} activeOpacity={0.7} onPress={() => switchTab(t.k)} style={{ flex: 1 }}>
                {on ? (
                  <LinearGradient
                    colors={['#FF5C00', '#FF3D00']}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                    style={[S.tabItem, S.tabItemOn]}
                  >
                    <t.I size={rs(13)} color="#FFFFFF" />
                    <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="800">{t.l}</Text>
                  </LinearGradient>
                ) : (
                  <View style={S.tabItem}>
                    <t.I size={rs(13)} color="rgba(255,255,255,0.5)" />
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600">{t.l}</Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* CONTENT */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.content}
        refreshControl={tab !== 'create' ? <RefreshControl refreshing={loading} onRefresh={load} tintColor="#FF5C00" /> : undefined}>

        {/* BROWSE TAB */}
        {tab === 'browse' && (
          <>
            {/* Quick Stats Bar */}
            <View style={S.statsBar}>
              <View style={S.statItem}>
                <View style={S.statIconWrap}><Activity size={rs(14)} color="#FF5C00" /></View>
                <View>
                  <Text color="#FF5C00" fontSize={rf(16)} fontWeight="800">{publicActive.length}</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>ACTIVE</Text>
                </View>
              </View>
              <View style={S.statDivider} />
              <View style={S.statItem}>
                <View style={[S.statIconWrap, { backgroundColor: 'rgba(59,130,246,0.1)' }]}><Users size={rs(14)} color="#3B82F6" /></View>
                <View>
                  <Text color="#3B82F6" fontSize={rf(16)} fontWeight="800">{allRooms.reduce((sum, r) => sum + (r.members?.length || 0), 0)}</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>MEMBERS</Text>
                </View>
              </View>
              <View style={S.statDivider} />
              <View style={S.statItem}>
                <View style={[S.statIconWrap, { backgroundColor: 'rgba(168,85,247,0.1)' }]}><Sparkles size={rs(14)} color="#A855F7" /></View>
                <View>
                  <Text color="#A855F7" fontSize={rf(16)} fontWeight="800">{totalHistory}</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>TOTAL</Text>
                </View>
              </View>
            </View>

            {/* Join by Code Card */}
            <View style={S.joinCard}>
              <View style={S.joinCardHeader}>
                <View style={S.joinCardIcon}><KeyRound size={rs(16)} color="#3B82F6" /></View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">Join with Code</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="400" marginTop={rp(1)}>Enter 6-digit room code</Text>
                </View>
              </View>
              <View style={S.joinRow}>
                <View style={S.joinInputWrap}>
                  <Hash size={rs(13)} color="rgba(255,255,255,0.4)" />
                  <TextInput
                    placeholder="ABC123" placeholderTextColor="rgba(255,255,255,0.3)"
                    value={code} onChangeText={t => setCode(t.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6))}
                    maxLength={6} autoCapitalize="characters" style={S.joinInputText}
                  />
                  {code.length === 6 && <View style={S.joinCheck}><Check size={rs(9)} color="#FFFFFF" /></View>}
                </View>
                <TouchableOpacity activeOpacity={0.7} onPress={joinByCode} disabled={code.length !== 6 || joiningCode}>
                  <View style={[S.joinGoBtn, code.length !== 6 && { opacity: 0.4 }]}>
                    {joiningCode ? <Spinner size="small" color="#FFFFFF" /> : (
                      <>
                        <Zap size={rs(13)} color="#FFFFFF" />
                        <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="800">GO</Text>
                      </>
                    )}
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Search bar */}
            <View style={S.searchBar}>
              <Search size={rs(14)} color="rgba(255,255,255,0.4)" />
              <TextInput
                placeholder="Search rooms..."
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={roomSearch}
                onChangeText={setRoomSearch}
                style={S.searchInput}
              />
              {roomSearch.length > 0 && (
                <TouchableOpacity onPress={() => setRoomSearch('')} activeOpacity={0.7}>
                  <X size={rs(14)} color="rgba(255,255,255,0.4)" />
                </TouchableOpacity>
              )}
            </View>

            {/* Filter chips */}
            <View style={S.filterRow}>
              {[
                { k: 'all', l: 'All', count: publicActive.length },
                { k: 'live', l: '🔴 Live', count: liveCount },
                { k: 'waiting', l: '⏳ Waiting', count: publicActive.length - liveCount },
              ].map(f => {
                const on = browseFilter === f.k;
                return (
                  <TouchableOpacity key={f.k} activeOpacity={0.7} onPress={() => setBrowseFilter(f.k)}>
                    <View style={[S.filterChip, on && S.filterChipOn]}>
                      <Text style={[S.filterChipTxt, on && S.filterChipTxtOn]}>{f.l}</Text>
                      {f.count > 0 && (
                        <View style={[S.filterChipBadge, on && S.filterChipBadgeOn]}>
                          <Text style={{ color: on ? '#FF5C00' : 'rgba(255,255,255,0.5)', fontSize: rf(9), fontWeight: '800' }}>{f.count}</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>

            {/* Section Header */}
            <View style={S.secHdr}>
              <View style={S.secLeft}>
                <Globe size={rs(14)} color="#FF5C00" />
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="800" letterSpacing={-0.2}>
                  {browseFilter === 'live' ? 'Live Rooms' : browseFilter === 'waiting' ? 'Waiting Rooms' : 'Public Rooms'}
                </Text>
              </View>
              {filteredRooms.length > 0 && (
                <View style={S.secBadge}>
                  <Text color="#FF5C00" fontSize={rf(10)} fontWeight="800">{filteredRooms.length}</Text>
                </View>
              )}
            </View>

            {loading ? (
              <View style={S.emptyState}>
                <Spinner size="large" color="#FF5C00" />
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" marginTop={rp(12)}>Finding rooms...</Text>
              </View>
            ) : filteredRooms.length === 0 ? (
              <View style={S.emptyState}>
                <View style={S.emptyCircle}><Wine size={rs(28)} color="rgba(255,255,255,0.4)" /></View>
                <Text color="rgba(255,255,255,0.8)" fontSize={rf(15)} fontWeight="700" marginTop={rp(14)}>
                  {roomSearch ? 'No rooms found' : 'No Active Rooms'}
                </Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" marginTop={rp(5)} textAlign="center" lineHeight={rf(17)}>
                  {roomSearch ? `No rooms match "${roomSearch}"` : 'Be the first to create a room\nand start the party!'}
                </Text>
                {!roomSearch && (
                  <TouchableOpacity activeOpacity={0.7} onPress={() => switchTab('create')} style={{ marginTop: rp(16) }}>
                    <View style={S.emptyCreateBtn}>
                      <Plus size={rs(13)} color="#FFFFFF" />
                      <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700">Create Room</Text>
                    </View>
                  </TouchableOpacity>
                )}
              </View>
            ) : filteredRooms.map((r, i) => <RoomCard key={r._id} room={r} userId={user?._id} onEnter={enterRoom} onDeleted={handleRoomDeleted} index={i} />)}

            {/* Create Room CTA button */}
            <TouchableOpacity activeOpacity={0.85} onPress={() => switchTab('create')} style={{ marginTop: rp(8) }}>
              <LinearGradient
                colors={['#FF5C00', '#FF3D00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
                style={S.browseCreateBtn}
              >
                <Plus size={rs(18)} color="#FFFFFF" />
                <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800">+ Create Room</Text>
              </LinearGradient>
            </TouchableOpacity>

            <View style={S.infoCard}>
              <Shield size={rs(12)} color="#FF5C00" />
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="400" flex={1}>Rooms are safe spaces. Drink responsibly.</Text>
            </View>
          </>
        )}

        {/* HISTORY TAB */}
        {tab === 'history' && (
          <>
            {/* History Stats */}
            <View style={S.histStatsGrid}>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={S.histStatIconWrap}><Globe size={rs(16)} color="#FF5C00" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{publicHistory.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>PUBLIC</Text>
              </View>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={[S.histStatIconWrap, { backgroundColor: 'rgba(168,85,247,0.1)' }]}><Lock size={rs(16)} color="#A855F7" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{privateHistory.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>PRIVATE</Text>
              </View>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={[S.histStatIconWrap, { backgroundColor: 'rgba(34,197,94,0.1)' }]}><PartyPopper size={rs(16)} color="#22C55E" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{totalHistory}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>TOTAL</Text>
              </View>
            </View>

            {/* Filter Tabs */}
            <View style={S.histTabBar}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => switchHistTab('public')} style={{ flex: 1 }}>
                <View style={[S.histTabItem, histTab === 'public' && S.histTabItemOn]}>
                  <Globe size={rs(13)} color={histTab === 'public' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} />
                  <Text color={histTab === 'public' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={histTab === 'public' ? '800' : '600'}>Public</Text>
                  {publicHistory.length > 0 && (
                    <View style={S.histTabBadge}>
                      <Text style={{ color: histTab === 'public' ? '#FF5C00' : 'rgba(255,255,255,0.5)', fontSize: rf(9), fontWeight: '700' }}>{publicHistory.length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={() => switchHistTab('private')} style={{ flex: 1 }}>
                <View style={[S.histTabItem, histTab === 'private' && S.histTabItemOn]}>
                  <Lock size={rs(13)} color={histTab === 'private' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} />
                  <Text color={histTab === 'private' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={histTab === 'private' ? '800' : '600'}>Private</Text>
                  {privateHistory.length > 0 && (
                    <View style={S.histTabBadge}>
                      <Text style={{ color: histTab === 'private' ? '#FF5C00' : 'rgba(255,255,255,0.5)', fontSize: rf(9), fontWeight: '700' }}>{privateHistory.length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </View>

            {/* Public History */}
            {histTab === 'public' && (
              <>
                {loading ? (
                  <View style={S.emptyMini}><Spinner size="small" color="#FF5C00" /><Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500">Loading...</Text></View>
                ) : publicHistory.length === 0 ? (
                  <View style={S.emptyMini}>
                    <View style={S.emptyMiniIcon}><Globe size={rs(24)} color="rgba(255,255,255,0.4)" /></View>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)}>No public sessions yet</Text>
                    <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>Join a room and complete a session</Text>
                  </View>
                ) : publicHistory.map((r, i) => <HistoryCard key={r._id} room={r} isPrivate={false} onPress={setSelectedRoom} index={i} />)}
              </>
            )}

            {/* Private History */}
            {histTab === 'private' && (
              <>
                {loading ? (
                  <View style={S.emptyMini}><Spinner size="small" color="#FF5C00" /></View>
                ) : privateHistory.length === 0 ? (
                  <View style={S.emptyMini}>
                    <View style={[S.emptyMiniIcon, { backgroundColor: 'rgba(255,159,67,0.06)' }]}><Lock size={rs(24)} color="rgba(255,255,255,0.4)" /></View>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)}>No private sessions yet</Text>
                    <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>Create a private room with a join code</Text>
                  </View>
                ) : privateHistory.map((r, i) => <HistoryCard key={r._id} room={r} isPrivate={true} onPress={setSelectedRoom} index={i} />)}
              </>
            )}

            <View style={S.infoCard}>
              <Shield size={rs(13)} color="#FF5C00" />
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" flex={1}>Your room history is private and only visible to you.</Text>
            </View>
          </>
        )}

        {/* CREATE TAB */}
        {tab === 'create' && (
          <>
            {/* Upload Cover */}
            <TouchableOpacity activeOpacity={0.75} onPress={pickCoverImage} style={S.uploadCoverWrap}>
              {coverImageUri ? (
                <View style={S.uploadCoverCircle}>
                  <Image source={{ uri: coverImageUri }} style={{ width: '100%', height: '100%', borderRadius: rs(50) }} resizeMode="cover" />
                  {uploadingCover && (
                    <View style={[StyleSheet.absoluteFill, { borderRadius: rs(50), backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center' }]}>
                      <Spinner size="small" color="#FF5C00" />
                    </View>
                  )}
                  {!uploadingCover && coverImageUrl && (
                    <View style={{ position: 'absolute', bottom: rs(2), right: rs(2), width: rs(22), height: rs(22), borderRadius: rs(11), backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center', borderWidth: 2, borderColor: '#0E0E0E' }}>
                      <Check size={rs(10)} color="#FFFFFF" />
                    </View>
                  )}
                </View>
              ) : (
                <View style={S.uploadCoverCircle}>
                  <Camera size={rs(28)} color="rgba(255,255,255,0.5)" />
                </View>
              )}
              <Text color={coverImageUri ? '#FF5C00' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)} fontWeight="600" marginTop={rp(8)}>
                {uploadingCover ? 'Uploading...' : coverImageUrl ? 'Cover Added ✓' : 'Upload Cover'}
              </Text>
              {!coverImageUri && (
                <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="400" marginTop={rp(3)}>Tap to add a cover photo</Text>
              )}
            </TouchableOpacity>

            {/* Room Name */}
            <View style={S.createFieldGroup}>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" letterSpacing={1.2} style={{ textTransform: 'uppercase' }} marginBottom={rp(8)}>Room Name</Text>
              <View style={S.formInput}>
                <TextInput
                  placeholder="Enter room name" placeholderTextColor="rgba(255,255,255,0.3)"
                  value={name} onChangeText={t => t.length <= 50 && setName(t)}
                  maxLength={50} style={S.formInputText}
                />
                {name.length > 0 && <View style={S.formInputCheck}><Check size={rs(9)} color="#FF5C00" /></View>}
              </View>
            </View>

            {/* Description */}
            <View style={S.createFieldGroup}>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" letterSpacing={1.2} style={{ textTransform: 'uppercase' }} marginBottom={rp(8)}>Description</Text>
              <View style={[S.formInput, S.formInputMultiline]}>
                <TextInput
                  placeholder="Tell people about your room" placeholderTextColor="rgba(255,255,255,0.3)"
                  value={desc} onChangeText={setDesc}
                  multiline numberOfLines={3}
                  style={[S.formInputText, { height: rs(72), textAlignVertical: 'top', paddingTop: rp(4) }]}
                />
              </View>
            </View>

            {/* Privacy */}
            <View style={S.createFieldGroup}>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" letterSpacing={1.2} style={{ textTransform: 'uppercase' }} marginBottom={rp(8)}>Privacy</Text>
              <View style={S.privCard}>
                {/* Public row */}
                <TouchableOpacity activeOpacity={0.7} onPress={() => setPriv(false)}>
                  <View style={S.privOptionRow}>
                    <View style={[S.privRadio, !priv && S.privRadioOn]}>
                      {!priv && <View style={S.privRadioDot} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: rp(12) }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">Public</Text>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" marginTop={rp(2)}>Anyone can join</Text>
                    </View>
                    <ChevronRight size={rs(16)} color="rgba(255,255,255,0.3)" />
                  </View>
                </TouchableOpacity>
                <View style={S.privDivider} />
                {/* Private row */}
                <TouchableOpacity activeOpacity={0.7} onPress={() => setPriv(true)}>
                  <View style={S.privOptionRow}>
                    <View style={[S.privRadio, priv && S.privRadioOn]}>
                      {priv && <View style={S.privRadioDot} />}
                    </View>
                    <View style={{ flex: 1, marginLeft: rp(12) }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">Private</Text>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" marginTop={rp(2)}>Only with invite code</Text>
                    </View>
                    <ChevronRight size={rs(16)} color="rgba(255,255,255,0.3)" />
                  </View>
                </TouchableOpacity>
                {priv && (
                  <View style={S.privHint}>
                    <KeyRound size={rs(9)} color="#FF5C00" />
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="400" flex={1}>A unique 6-digit join code will be generated</Text>
                  </View>
                )}
              </View>
            </View>

            {/* Voice Room Toggle */}
            <View style={S.createFieldGroup}>
              <TouchableOpacity activeOpacity={0.75} onPress={() => setIsVoiceRoom(v => !v)}>
                <LinearGradient
                  colors={isVoiceRoom ? ['rgba(255,92,0,0.12)', 'rgba(255,61,0,0.06)'] : ['rgba(255,255,255,0.03)', 'rgba(255,255,255,0.01)']}
                  style={S.voiceRoomRow}
                >
                  <View style={[S.voiceRoomIconWrap, isVoiceRoom && { backgroundColor: 'rgba(255,92,0,0.18)' }]}>
                    <Mic size={rs(18)} color={isVoiceRoom ? '#FF5C00' : 'rgba(255,255,255,0.4)'} strokeWidth={2.5} />
                  </View>
                  <View style={{ flex: 1, marginLeft: rp(14) }}>
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">Voice Meeting Room</Text>
                    <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)} fontWeight="400" marginTop={rp(2)}>All members connect with voice when they join</Text>
                  </View>
                  <View style={[S.voiceRoomToggle, isVoiceRoom && S.voiceRoomToggleOn]}>
                    <View style={[S.voiceRoomThumb, isVoiceRoom && S.voiceRoomThumbOn]} />
                  </View>
                </LinearGradient>
              </TouchableOpacity>
              {isVoiceRoom && (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(8), paddingHorizontal: rp(4) }}>
                  <Volume2 size={rs(10)} color="#FF5C00" />
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="400">Members will need to grant mic permission when they join</Text>
                </View>
              )}
            </View>

            {/* Max Members */}
            <View style={S.createFieldGroup}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(12) }}>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" letterSpacing={1.2} style={{ textTransform: 'uppercase' }}>Max Members</Text>
                <Text color="#FF5C00" fontSize={rf(16)} fontWeight="800">{maxMemberChip}</Text>
              </View>
              <View style={S.memberChipsRow}>
                {MAX_MEMBER_CHIPS.map(num => {
                  const on = maxMemberChip === num;
                  const closest = SIZES.reduce((prev, curr) => Math.abs(curr.max - num) < Math.abs(prev.max - num) ? curr : prev);
                  return (
                    <TouchableOpacity key={num} activeOpacity={0.7} onPress={() => { setMaxMemberChip(num); setSize(closest.id); }}>
                      <View style={[S.memberChip, on && S.memberChipOn]}>
                        <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.6)'} fontSize={rf(13)} fontWeight={on ? '800' : '600'}>{num}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Create Button */}
            <Animated.View style={{ transform: [{ scale: btnAnim }], marginTop: rp(16), marginBottom: rp(8) }}>
              <TouchableOpacity activeOpacity={0.8} onPress={create} disabled={!ready || creating}>
                <LinearGradient
                  colors={['#FF5C00', '#FF3D00']}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[S.createBtn, (!ready || creating) && { opacity: 0.4 }]}
                >
                  {creating ? <Spinner size="small" color="#FFFFFF" /> : (
                    <>
                      <Rocket size={rs(16)} color="#FFFFFF" />
                      <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800">Create Room</Text>
                      <ArrowRight size={rs(15)} color="#FFFFFF" />
                    </>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </Animated.View>
            <View style={S.createTip}>
              <Activity size={rs(10)} color="rgba(255,255,255,0.4)" />
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="400" flex={1}>All members must pick their drink before the host can start</Text>
            </View>
          </>
        )}
      </ScrollView>
    </View>
  );
}

/* ═══════════════════════════════════════
   ═══  MAIN STYLES
   ═══════════════════════════════════════ */
const S = StyleSheet.create({
  root: { backgroundColor: '#0E0E0E', flex: 1, overflow: 'hidden' },

  /* Header */
  header: {
    paddingTop: safeTop + rp(10), paddingBottom: rp(12), paddingHorizontal: rp(18),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: rp(12) },
  headerLogo: {
    width: rs(48), height: rs(48), borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.08)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.1)',
  },
  headerSearchBtn: {
    width: rs(44), height: rs(44), borderRadius: rs(22),
    backgroundColor: '#1A1A1A', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },

  /* Tab Bar - Pill Design */
  tabBar: {
    paddingHorizontal: rp(18),
    paddingTop: rp(12),
    paddingBottom: rp(12),
    backgroundColor: 'transparent',
  },
  tabTrack: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: rs(999),
    padding: rp(4),
    gap: rp(4),
  },
  tabSlider: { display: 'none' },
  tabItem: {
    height: rs(40),
    borderRadius: rs(999),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(5),
    backgroundColor: 'transparent',
  },
  tabItemOn: {
    borderRadius: rs(999),
  },
  tabItemUnderline: { display: 'none' },

  content: { paddingHorizontal: rp(18), paddingTop: rp(12), paddingBottom: safeBottom + rp(80) },

  /* Stats Bar */
  statsBar: {
    flexDirection: 'row',
    backgroundColor: '#111111',
    borderRadius: rs(14),
    padding: rp(14),
    marginBottom: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  statIconWrap: {
    width: rs(36), height: rs(36), borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.07)',
    marginHorizontal: rp(8),
  },

  /* History Stats Grid */
  histStatsGrid: {
    flexDirection: 'row',
    gap: rp(8),
    marginBottom: rp(12),
  },
  histStatCard: {
    backgroundColor: '#111111',
    borderRadius: rs(14),
    padding: rp(14),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  histStatIconWrap: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Join Card */
  joinCard: {
    backgroundColor: '#111111', paddingHorizontal: rp(16), paddingVertical: rp(14),
    borderRadius: rs(14),
    marginBottom: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  joinGlow: { display: 'none' },
  joinCardHeader: { flexDirection: 'row', alignItems: 'center', gap: rp(12), marginBottom: rp(12) },
  joinCardIcon: {
    width: rs(36), height: rs(36), borderRadius: rs(12),
    backgroundColor: 'rgba(59,130,246,0.12)', alignItems: 'center', justifyContent: 'center',
  },
  joinRow: { flexDirection: 'row', gap: rp(8) },
  joinInputWrap: {
    flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: '#1A1A1A', borderRadius: rs(12), paddingHorizontal: rp(14), height: rs(44),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  joinInputText: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontWeight: '700', letterSpacing: rs(2) },
  joinCheck: {
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(255,159,67,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  joinGoBtn: {
    height: rs(44), paddingHorizontal: rp(18), borderRadius: rs(12),
    backgroundColor: '#FF5C00', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
  },

  /* Search + Filter */
  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: '#1A1A1A', borderRadius: rs(12),
    paddingHorizontal: rp(14), height: rs(44),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: rp(10),
  },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontWeight: '500' },
  filterRow: { flexDirection: 'row', gap: rp(8), marginBottom: rp(12) },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: rp(5),
    backgroundColor: '#1A1A1A', borderRadius: rs(999),
    paddingHorizontal: rp(12), paddingVertical: rp(7),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  filterChipOn: {
    backgroundColor: 'rgba(255,92,0,0.12)',
    borderColor: 'rgba(255,92,0,0.35)',
  },
  filterChipTxt: { color: 'rgba(255,255,255,0.55)', fontSize: rf(11), fontWeight: '700' },
  filterChipTxtOn: { color: '#FF5C00' },
  filterChipBadge: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: rs(6), minWidth: rs(18), height: rs(18),
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: rp(3),
  },
  filterChipBadgeOn: { backgroundColor: 'rgba(255,92,0,0.1)' },

  secHdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 0, paddingVertical: rp(10), marginBottom: rp(8) },
  secLeft: { flexDirection: 'row', alignItems: 'center', gap: rp(8) },
  secIcon: { width: rs(28), height: rs(28), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
  secBadge: {
    backgroundColor: 'rgba(255,159,67,0.12)', borderRadius: rs(10),
    paddingHorizontal: rp(10), paddingVertical: rp(4),
    minWidth: rs(28),
    alignItems: 'center',
  },

  emptyState: { alignItems: 'center', paddingVertical: rp(40), paddingHorizontal: rp(18) },
  emptyCircle: {
    width: rs(72), height: rs(72), borderRadius: rs(18),
    backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center',
  },
  emptyCreateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: '#FF5C00', borderRadius: rs(12),
    paddingHorizontal: rp(20), paddingVertical: rp(12),
  },
  emptyMini: { alignItems: 'center', paddingVertical: rp(32), gap: rp(6), paddingHorizontal: rp(18) },
  emptyMiniIcon: {
    width: rs(52), height: rs(52), borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center', marginBottom: rp(4),
  },

  infoCard: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.05)', borderRadius: rs(12),
    paddingHorizontal: rp(14), paddingVertical: rp(12), marginTop: rp(12),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.08)',
  },

  /* Browse Create CTA */
  browseCreateBtn: {
    height: rs(52), borderRadius: rs(14),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    marginBottom: rp(4),
  },

  /* ── Room Card (redesigned) ── */
  rcCard: {
    backgroundColor: '#111111', borderRadius: rs(20),
    overflow: 'hidden', borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    shadowColor: '#000', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 4,
  },
  rcCardLive: { borderColor: 'rgba(16,185,129,0.3)' },

  /* Banner */
  rcBanner: { height: rs(120), overflow: 'hidden', position: 'relative' },
  rcBannerImg: { width: '100%', height: '100%', resizeMode: 'cover' },
  rcBannerPlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  rcBannerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(14,14,14,0.45)',
  },
  rcLiveBadge: {
    position: 'absolute', top: rp(10), left: rp(10),
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(16,185,129,0.9)', borderRadius: rs(8),
    paddingHorizontal: rp(8), paddingVertical: rp(4),
  },
  rcLiveDot: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: '#FFFFFF' },
  rcLiveTxt: { color: '#FFFFFF', fontSize: rf(10), fontWeight: '900', letterSpacing: 1 },
  rcWaitBadge: {
    position: 'absolute', top: rp(10), left: rp(10),
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: rs(8),
    paddingHorizontal: rp(8), paddingVertical: rp(4),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  rcWaitTxt: { color: 'rgba(255,255,255,0.75)', fontSize: rf(10), fontWeight: '700' },
  rcPrivBadge: {
    position: 'absolute', top: rp(10), right: rp(10),
    width: rs(26), height: rs(26), borderRadius: rs(8),
    backgroundColor: 'rgba(0,0,0,0.55)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  rcCatChip: {
    position: 'absolute', bottom: rp(10), left: rp(10),
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    borderRadius: rs(8), paddingHorizontal: rp(8), paddingVertical: rp(4),
    borderWidth: 1,
  },
  rcCatTxt: { fontSize: rf(10), fontWeight: '700' },

  /* Body */
  rcBody: { paddingHorizontal: rp(14), paddingVertical: rp(12) },
  rcName: { color: '#FFFFFF', fontSize: rf(16), fontWeight: '800', flex: 1, letterSpacing: -0.3 },
  rcHost: { color: '#FF5C00', fontSize: rf(11), fontWeight: '700', flexShrink: 1 },
  rcDot: { color: 'rgba(255,255,255,0.25)', fontSize: rf(10) },
  rcDesc: { color: 'rgba(255,255,255,0.45)', fontSize: rf(11), flex: 1 },

  /* Drink pills */
  rcDrinkPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: rs(6),
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  rcDrinkTxt: { fontSize: rf(10), fontWeight: '700' },

  /* Member avatars */
  memAv: {
    width: rs(24), height: rs(24), borderRadius: rs(12),
    borderWidth: 2, alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  rcMemberTxt: { color: 'rgba(255,255,255,0.5)', fontSize: rf(11), fontWeight: '600' },

  /* Capacity bar */
  rcBar: { height: rs(3), backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: rs(2), marginTop: rp(6), overflow: 'hidden' },
  rcBarFill: { height: '100%', borderRadius: rs(2) },

  /* Body extras */
  rcHostBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(255,92,0,0.08)', borderRadius: rs(6),
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderWidth: 1, borderColor: 'rgba(255,92,0,0.18)',
  },

  /* Capacity chip on banner */
  rcCapChip: {
    position: 'absolute', bottom: rp(10), right: rp(10),
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: rs(6),
    paddingHorizontal: rp(7), paddingVertical: rp(4),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  rcCapTxt: { color: 'rgba(255,255,255,0.85)', fontSize: rf(10), fontWeight: '700' },

  /* Delete btn */
  rcDeleteBtn: {
    width: rs(28), height: rs(28), borderRadius: rs(8),
    backgroundColor: 'rgba(239,68,68,0.15)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)',
  },

  /* Actions */
  rcActions: { flexDirection: 'row', alignItems: 'center', gap: rp(8), marginTop: rp(12) },

  /* Enter Room — full width for members */
  rcEnterBtn: {
    flex: 1, height: rs(44), borderRadius: rs(14),
    backgroundColor: '#FF5C00', flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: rp(8),
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
  },
  rcEnterTxt: { color: '#FFFFFF', fontSize: rf(13), fontWeight: '800', letterSpacing: 0.2 },

  /* Icon-only action buttons for non-members */
  rcIconActionBtn: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5,
  },
  rcIconActionBtnJoin: {
    backgroundColor: '#FF5C00', borderColor: '#FF5C00',
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35, shadowRadius: 6, elevation: 4,
    flex: 1,  /* stretch to fill remaining space */
  },
  rcIconActionBtnRequest: {
    backgroundColor: 'rgba(255,92,0,0.08)', borderColor: '#FF5C00',
    flex: 1,
  },
  rcIconActionBtnPending: {
    backgroundColor: 'rgba(255,92,0,0.05)', borderColor: 'rgba(255,92,0,0.3)',
    flex: 1,
  },

  /* Share */
  rcShareBtn: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center',
  },

  /* legacy keeps */
  roomLiveDot: {
    position: 'absolute', top: rp(2), right: rp(2),
    width: rs(12), height: rs(12), borderRadius: rs(6),
    backgroundColor: '#10B981', borderWidth: 2, borderColor: '#111111',
  },
  roomBar: { height: rs(4), backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  roomBarFill: { height: '100%', backgroundColor: '#FF5C00' },

  /* History Card */
  histCard: {
    backgroundColor: '#111111', borderRadius: rs(14),
    marginBottom: rp(10),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  histCardInner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(14), paddingVertical: rp(14) },
  histAvatar: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#1A1A1A', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
    borderColor: 'rgba(255,255,255,0.06)',
  },
  histDoneBadge: {
    position: 'absolute', bottom: -rp(2), right: -rp(2),
    width: rs(16), height: rs(16), borderRadius: rs(8),
    backgroundColor: '#FF5C00', borderWidth: 2, borderColor: '#111111',
    alignItems: 'center', justifyContent: 'center',
  },
  histPriv: {
    width: rs(16), height: rs(16), borderRadius: rs(6),
    backgroundColor: 'rgba(255,159,67,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  histMeta: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'transparent', borderRadius: rs(0),
    paddingHorizontal: rp(0), paddingVertical: rp(2),
  },
  histArrow: {
    width: rs(22), height: rs(22), borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.04)', alignItems: 'center', justifyContent: 'center',
  },

  /* History Tab Bar */
  histTabBar: {
    flexDirection: 'row',
    backgroundColor: '#1A1A1A',
    borderRadius: rs(999),
    padding: rp(4),
    marginBottom: rp(12),
    gap: rp(4),
  },
  histTabTrack: {
    flexDirection: 'row', backgroundColor: 'transparent', borderRadius: 0,
    padding: 0, gap: rp(16), position: 'relative',
  },
  histTabSlider: { display: 'none' },
  histTabItem: {
    flex: 1, height: rs(40), borderRadius: rs(999), flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: rp(6),
    paddingHorizontal: rp(16),
    backgroundColor: 'transparent',
  },
  histTabItemOn: {
    backgroundColor: 'rgba(255,159,67,0.2)',
  },
  histTabItemUnderline: { display: 'none' },
  histTabBadge: {
    minWidth: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(255,159,67,0.12)', paddingHorizontal: rp(4),
    alignItems: 'center', justifyContent: 'center',
  },

  /* Create Tab */
  uploadCoverWrap: {
    alignItems: 'center',
    marginBottom: rp(24),
    marginTop: rp(8),
  },
  uploadCoverCircle: {
    width: rs(100), height: rs(100), borderRadius: rs(50),
    backgroundColor: '#1A1A1A',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.08)',
    borderStyle: 'dashed',
  },

  createFieldGroup: {
    marginBottom: rp(20),
  },

  formInput: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: '#1A1A1A', borderRadius: rs(14), paddingHorizontal: rp(14), height: rs(48),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  formInputMultiline: {
    height: 'auto',
    alignItems: 'flex-start',
    paddingVertical: rp(12),
  },
  formInputText: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontWeight: '600' },
  formInputCheck: {
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(255,159,67,0.2)', alignItems: 'center', justifyContent: 'center',
  },

  /* Privacy Card */
  privCard: {
    backgroundColor: '#111111',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  privOptionRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(16), paddingVertical: rp(16),
  },
  privDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
    marginHorizontal: rp(16),
  },
  privRadio: {
    width: rs(22), height: rs(22), borderRadius: rs(11),
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  privRadioOn: {
    borderColor: '#FF5C00',
    backgroundColor: 'rgba(255,159,67,0.1)',
  },
  privRadioDot: {
    width: rs(10), height: rs(10), borderRadius: rs(5),
    backgroundColor: '#FF5C00',
  },
  privHint: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.06)', borderRadius: rs(0),
    paddingHorizontal: rp(16), paddingVertical: rp(10), marginTop: 0,
    borderTopWidth: 1, borderTopColor: 'rgba(255,159,67,0.1)',
  },

  /* Voice Room Toggle */
  voiceRoomRow: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: rs(14), padding: rp(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  voiceRoomIconWrap: {
    width: rs(42), height: rs(42), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  voiceRoomToggle: {
    width: rs(44), height: rs(26), borderRadius: rs(13),
    backgroundColor: '#1A1A1A', justifyContent: 'center',
    paddingHorizontal: rp(3), flexShrink: 0,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  voiceRoomToggleOn: {
    backgroundColor: '#FF5C00', borderColor: '#FF5C00',
  },
  voiceRoomThumb: {
    width: rs(20), height: rs(20), borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.5)',
    alignSelf: 'flex-start',
  },
  voiceRoomThumbOn: {
    backgroundColor: '#FFFFFF',
    alignSelf: 'flex-end',
  },

  /* Max Members Chips */
  memberChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
  },
  memberChip: {
    width: rs(46), height: rs(46), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  memberChipOn: {
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderColor: '#FF5C00',
    borderWidth: 2,
  },

  /* Legacy styles kept for formCard usage in RoomDetails */
  formCard: {
    backgroundColor: '#111111', borderRadius: rs(14), paddingHorizontal: rp(16), paddingVertical: rp(16),
    marginBottom: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  formLabel: { flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(12) },
  formLabelIcon: { width: rs(26), height: rs(26), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center' },
  formCounter: {
    borderRadius: rs(6), paddingHorizontal: rp(6), paddingVertical: rp(2),
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(6) },
  catPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    paddingHorizontal: rp(14), paddingVertical: rp(10), borderRadius: rs(12),
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },

  sizeCard: {
    height: rs(100), alignItems: 'center', justifyContent: 'center', gap: rp(2),
    backgroundColor: '#1A1A1A', borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  sizeCardOn: {
    backgroundColor: 'rgba(255,159,67,0.15)', borderColor: 'rgba(255,159,67,0.3)', borderWidth: 2,
  },
  sizeCheck: {
    position: 'absolute', top: rp(6), left: rp(6),
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center',
  },
  sizeHot: { position: 'absolute', top: rp(6), right: rp(6) },

  privRow: { flexDirection: 'row', alignItems: 'center', gap: rp(10) },
  privIconWrap: { width: rs(44), height: rs(44), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center' },
  toggle: {
    width: rs(44), height: rs(26), borderRadius: rs(14),
    backgroundColor: '#1A1A1A', justifyContent: 'center', paddingHorizontal: rp(2),
  },
  toggleOn: { backgroundColor: '#FF5C00' },
  toggleKnob: { width: rs(20), height: rs(20), borderRadius: rs(10), backgroundColor: 'rgba(255,255,255,0.8)', alignSelf: 'flex-start' },
  toggleKnobOn: { backgroundColor: '#FFFFFF', alignSelf: 'flex-end' },

  createBtn: {
    height: rs(52), borderRadius: rs(14),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    marginHorizontal: 0,
  },
  createTip: { flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(10), paddingHorizontal: 0, marginBottom: rp(16) },

  /* Modal */
  modalBg: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center', justifyContent: 'center', padding: rp(24),
  },
  modalCard: {
    width: '100%', maxWidth: rs(380),
    backgroundColor: '#111111', borderRadius: rs(32), padding: rp(32), alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
    overflow: 'hidden',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  modalGlow: {
    position: 'absolute', top: -rs(40), left: '50%', marginLeft: -rs(60),
    width: rs(120), height: rs(120), borderRadius: rs(60),
    backgroundColor: 'rgba(255,159,67,0.04)',
  },
  modalSuccessRing: {
    width: rs(78), height: rs(78), borderRadius: rs(39),
    backgroundColor: 'rgba(255,159,67,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  modalSuccessCircle: {
    width: rs(60), height: rs(60), borderRadius: rs(30),
    backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.3, shadowRadius: rs(8), elevation: 8,
  },
  modalCodeLabel: { flexDirection: 'row', alignItems: 'center', gap: rp(6), marginBottom: rp(16) },
  modalCodeRow: { flexDirection: 'row', gap: rp(8), justifyContent: 'center' },
  modalCodeCell: {
    width: rs(48), height: rs(60), borderRadius: rs(20),
    backgroundColor: 'rgba(255,159,67,0.15)', borderWidth: 2, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  modalBtnRow: { flexDirection: 'row', gap: rp(12), marginTop: rp(26), width: '100%' },
  modalBtnGhost: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    height: rs(54), borderRadius: rs(20),
    backgroundColor: 'rgba(255,159,67,0.08)', borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.18)',
  },
  modalBtnSolid: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    height: rs(54), borderRadius: rs(20), backgroundColor: '#FF5C00',
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.3, shadowRadius: rs(8), elevation: 8,
  },
  modalEnterBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(10),
    height: rs(54), borderRadius: rs(20), backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },
});
