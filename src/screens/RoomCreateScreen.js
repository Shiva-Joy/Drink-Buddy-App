import React, { useState, useRef, useEffect } from 'react';
import {
  Animated, TouchableOpacity, View, StyleSheet, Share,
  TextInput, RefreshControl, Image, FlatList,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Text, ScrollView, Spinner } from 'tamagui';
import {
  Wine, Tag, Users, Crown, Star, Check, UserPlus,
  Lock, Globe, Rocket, Clock,
  Copy, Share2, Hash, Sparkles, Activity,
  ChevronRight, KeyRound, Search, Zap,
  History, Timer, Shield, ArrowLeft,
  TrendingUp, Award, PartyPopper, Plus,
  ArrowRight, Flame, Coffee, Heart,
  MessageCircle, Calendar, Droplets, Eye,
  MapPin, Wifi, WifiOff, Info,
} from '@tamagui/lucide-icons';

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
  { id: 'party', label: 'Party', emoji: '🎉', c: '#C084FC' },
  { id: 'chill', label: 'Chill', emoji: '😌', c: '#3B82F6' },
  { id: 'tasting', label: 'Tasting', emoji: '🍷', c: '#C084FC' },
  { id: 'dating', label: 'Dating', emoji: '💖', c: '#F472B6' },
  { id: 'other', label: 'Other', emoji: '✨', c: '#C084FC' },
];

const AVATAR_COLORS = [
  { c: '#C084FC', bg: 'rgba(192,132,252,0.12)' },
  { c: '#C084FC', bg: 'rgba(192,132,252,0.12)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.12)' },
  { c: '#C084FC', bg: 'rgba(34,197,94,0.12)' },
  { c: '#C084FC', bg: 'rgba(192,132,252,0.12)' },
  { c: '#F472B6', bg: 'rgba(244,114,182,0.12)' },
];

const DRINK_TYPES = [
  { id: 'beer', label: 'Beer', emoji: '🍺', c: '#C084FC' },
  { id: 'wine', label: 'Wine', emoji: '🍷', c: '#C084FC' },
  { id: 'whiskey', label: 'Whiskey', emoji: '🥃', c: '#C084FC' },
  { id: 'vodka', label: 'Vodka', emoji: '🍸', c: '#3B82F6' },
  { id: 'rum', label: 'Rum', emoji: '🥃', c: '#C084FC' },
  { id: 'tequila', label: 'Tequila', emoji: '🌵', c: '#C084FC' },
  { id: 'gin', label: 'Gin', emoji: '🍸', c: '#67E8F9' },
  { id: 'cocktail', label: 'Cocktail', emoji: '🍹', c: '#F472B6' },
  { id: 'mocktail', label: 'Mocktail', emoji: '🧃', c: '#A78BFA' },
  { id: 'other', label: 'Other', emoji: '🥂', c: 'rgba(255,255,255,0.75)' },
];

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
        <Spinner size="large" color="#C084FC" />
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
              <View style={[D.statusDotSm, { backgroundColor: isEnded ? '#C084FC' : isLive ? '#C084FC' : 'rgba(255,255,255,0.5)' }]} />
              <Text color={isEnded ? '#C084FC' : isLive ? '#C084FC' : 'rgba(255,255,255,0.5)'} fontSize={rf(9)} fontWeight="700" letterSpacing={0.5}>
                {isEnded ? 'DONE' : isLive ? 'LIVE' : 'IDLE'}
              </Text>
            </View>
          </View>
        </View>
        {fullRoom?.joinCode && (
          <TouchableOpacity activeOpacity={0.7} onPress={() => { try { Clipboard.setStringAsync(fullRoom.joinCode); } catch {} }}>
            <View style={D.codePill}>
              <Copy size={rs(11)} color="#C084FC" />
              <Text color="#C084FC" fontSize={rf(11)} fontWeight="700" style={{ fontVariant: ['tabular-nums'] }}>{fullRoom.joinCode}</Text>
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
                <t.I size={rs(14)} color={on ? '#C084FC' : 'rgba(255,255,255,0.5)'} />
                <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11.5)} fontWeight={on ? '700' : '500'}>{t.l}</Text>
                {t.k === 'chat' && msgs.length > 0 && (
                  <View style={[D.detailTabBadge, on && { backgroundColor: '#C084FC' }]}>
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
                <View style={[D.statIcon, { backgroundColor: 'rgba(192,132,252,0.1)' }]}>
                  <Users size={rs(18)} color="#C084FC" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{members.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Members</Text>
              </View>
              
              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(192,132,252,0.1)' }]}>
                  <Timer size={rs(18)} color="#C084FC" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{dur || '--'}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Duration</Text>
              </View>
            </View>

            <View style={D.statsGrid}>
              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(192,132,252,0.1)' }]}>
                  <MessageCircle size={rs(18)} color="#C084FC" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" marginTop={rp(8)}>{msgs.length}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" letterSpacing={0.5} textTransform="uppercase">Messages</Text>
              </View>
              
              <View style={D.statCard}>
                <View style={[D.statIcon, { backgroundColor: 'rgba(192,132,252,0.1)' }]}>
                  <Droplets size={rs(18)} color="#C084FC" />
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
                  <View style={[D.tlDot, { backgroundColor: '#C084FC' }]} />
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
                    <View style={[D.tlDot, { backgroundColor: '#C084FC' }]} />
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
                    <View style={[D.tlDot, { backgroundColor: '#C084FC' }]} />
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
                    <Text color="#C084FC" fontSize={rf(10)} fontWeight="800">{totalDrinks}</Text>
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
                          <Text color="#C084FC" fontSize={rf(10)} fontWeight="800">×{qty}</Text>
                        </View>
                      </View>
                    );
                  })}
                </View>
              </View>
            )}

            {fullRoom?.creator?.firstName && (
              <View style={D.hostCard}>
                <Crown size={rs(14)} color="#C084FC" />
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
                        <Crown size={rs(8)} color="#1A1D29" />
                      </View>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" numberOfLines={1}>{nm} {u.lastName || ''}</Text>
                      {isHost && (
                        <View style={D.hostBadge}>
                          <Text color="#C084FC" fontSize={rf(8)} fontWeight="900" letterSpacing={0.5}>HOST</Text>
                        </View>
                      )}
                      {(u._id || m.user) === user?._id && (
                        <View style={D.youBadge}>
                          <Text color="#C084FC" fontSize={rf(8)} fontWeight="900" letterSpacing={0.5}>YOU</Text>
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
                    {d?.isReady ? <Check size={rs(12)} color="#C084FC" /> : <Clock size={rs(12)} color="rgba(255,255,255,0.5)" />}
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
                        {!isMe && <Text color="#C084FC" fontSize={rf(10)} fontWeight="700" marginBottom={rp(3)}>{sn}</Text>}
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
  root: { flex: 1, overflow: 'hidden' },
  loadWrap: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#1A1D29' },

  // Header
  hdr: {
    paddingTop: safeTop + rp(10), paddingBottom: rp(14), paddingHorizontal: rp(20),
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1A1D29',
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
  statusDone: { backgroundColor: 'rgba(192,132,252,0.1)' },
  statusLive: { backgroundColor: 'rgba(192,132,252,0.1)' },
  statusPend: { backgroundColor: 'rgba(255,255,255,0.05)' },
  codePill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    backgroundColor: 'rgba(192,132,252,0.1)', borderRadius: rs(10),
    paddingHorizontal: rp(12), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)',
  },

  // Tabs
  detailTabs: {
    flexDirection: 'row', paddingHorizontal: rp(20), paddingVertical: rp(12),
    backgroundColor: '#1A1D29',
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
    backgroundColor: 'rgba(192,132,252,0.1)',
  },
  detailTabIndicator: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: '#C084FC',
  },
  detailTabBadge: {
    minWidth: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(255,255,255,0.1)', paddingHorizontal: rp(4),
    alignItems: 'center', justifyContent: 'center',
  },

  // Content
  content: { paddingTop: rp(16), paddingBottom: safeBottom + rp(24), backgroundColor: '#1A1D29' },

  // Stats Grid
  statsGrid: {
    flexDirection: 'row',
    gap: rp(12),
    paddingHorizontal: rp(20),
    marginBottom: rp(12),
  },
  statCard: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.03)',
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
    backgroundColor: 'rgba(255,255,255,0.03)',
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
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: rs(8),
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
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
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
  },

  // Host Card
  hostCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(192,132,252,0.05)',
    borderRadius: rs(12),
    marginHorizontal: rp(20),
    marginBottom: rp(12),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.1)',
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
    backgroundColor: 'rgba(255,255,255,0.03)',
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
    backgroundColor: '#C084FC', alignItems: 'center', justifyContent: 'center',
  },
  hostBadge: {
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  youBadge: {
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: rs(6),
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  memStatus: {
    width: rs(32), height: rs(32), borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center',
  },
  memStatusReady: { backgroundColor: 'rgba(192,132,252,0.1)' },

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
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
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
          <KeyRound size={rs(11)} color="#C084FC" />
          <Text color="#C084FC" fontSize={rf(10)} fontWeight="800" letterSpacing={2}>JOIN CODE</Text>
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
              <Copy size={rs(14)} color="#C084FC" />
              <Text color="#C084FC" fontSize={rf(13)} fontWeight="700">Copy</Text>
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
            <Zap size={rs(14)} color="#C084FC" />
            <Text color="#C084FC" fontSize={rf(14)} fontWeight="800">Enter Room</Text>
            <ArrowRight size={rs(14)} color="#C084FC" />
          </View>
        </TouchableOpacity>
      </Animated.View>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   ═══  ROOM CARD
   ═══════════════════════════════════════ */
function RoomCard({ room, userId, onEnter, index }) {
  const [joining, setJoining] = useState(false);
  const [requested, setRequested] = useState(false);
  const { showToast } = useToast();
  const anim = useRef(new Animated.Value(0)).current;
  const isMember = room.members?.some(m => (m.user?._id || m.user) === userId);
  const hasPending = room.joinRequests?.some(r => (r.user?._id || r.user) === userId && r.status === 'pending');
  const isFull = room.members?.length >= room.maxMembers;
  const isLive = room.sessionStatus === 'active';
  const cnt = room.members?.length || 0;
  const cat = CATEGORIES.find(c => c.id === room.category) || CATEGORIES[4];
  const pct = Math.min(100, (cnt / (room.maxMembers || 6)) * 100);

  useEffect(() => { Animated.spring(anim, { toValue: 1, tension: 50, friction: 9, delay: index * 60, useNativeDriver: true }).start(); }, []);

  const onPress = async () => {
    if (isMember) { onEnter?.(room); return; }
    if (hasPending || requested) { showToast('Request pending', 'info'); return; }
    if (isFull) { showToast('Room is full', 'warning'); return; }
    setJoining(true);
    try { await api.requestJoinRoom(room._id); setRequested(true); showToast('Join request sent!', 'success'); }
    catch (e) { showToast(e.message || 'Failed', 'error'); }
    setJoining(false);
  };

  const btn = isMember ? { bg: '#C084FC', bc: '#C084FC', c: '#FFFFFF', l: 'Enter' }
    : (hasPending || requested) ? { bg: 'rgba(192,132,252,0.08)', bc: 'rgba(192,132,252,0.18)', c: '#C084FC', l: 'Pending' }
    : isFull ? { bg: 'rgba(138,133,149,0.08)', bc: 'rgba(138,133,149,0.12)', c: 'rgba(255,255,255,0.75)', l: 'Full' }
    : { bg: '#C084FC', bc: '#C084FC', c: '#FFFFFF', l: 'Join' };

  return (
    <Animated.View style={{ opacity: anim, transform: [{ translateY: anim.interpolate({ inputRange: [0, 1], outputRange: [rs(20), 0] }) }] }}>
      <View style={[S.roomCard, isLive && S.roomCardLive]}>
        {isLive && <View style={S.roomLiveStrip} />}
        <View style={S.roomCardInner}>
          <View style={[S.roomAvatar, { borderColor: cat.c + '25' }]}>
            <Text fontSize={rs(20)}>{cat.emoji}</Text>
            {isLive && <View style={S.roomLiveDot} />}
          </View>
          <View style={{ flex: 1, marginLeft: rp(12) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5) }}>
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{room.name}</Text>
              {room.isPrivate && <View style={S.roomPrivIcon}><Lock size={rs(8)} color="#C084FC" /></View>}
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(6) }}>
              {isLive && (
                <View style={S.roomLivePill}>
                  <View style={S.roomLiveDotSm} />
                  <Text color="#C084FC" fontSize={rf(8)} fontWeight="800" letterSpacing={0.5}>LIVE</Text>
                </View>
              )}
              <View style={S.roomMetaPill}>
                <Users size={rs(9)} color="rgba(255,255,255,0.75)" />
                <Text color="rgba(255,255,255,0.75)" fontSize={rf(9)} fontWeight="600">{cnt}/{room.maxMembers || 6}</Text>
              </View>
              {room.creator?.firstName && (
                <View style={[S.roomMetaPill, { backgroundColor: 'rgba(192,132,252,0.06)', borderColor: 'rgba(192,132,252,0.1)' }]}>
                  <Crown size={rs(8)} color="#C084FC" />
                  <Text color="#C084FC" fontSize={rf(9)} fontWeight="600" numberOfLines={1}>{room.creator.firstName}</Text>
                </View>
              )}
            </View>
          </View>
          <TouchableOpacity activeOpacity={0.7} onPress={onPress}>
            <View style={[S.roomBtn, { backgroundColor: btn.bg, borderColor: btn.bc }]}>
              {joining ? <Spinner size="small" color="#C084FC" /> : <Text color={btn.c} fontSize={rf(10)} fontWeight="800">{btn.l}</Text>}
            </View>
          </TouchableOpacity>
        </View>
        <View style={S.roomBar}>
          <View style={[S.roomBarFill, { width: `${pct}%`, backgroundColor: isLive ? '#C084FC' : '#C084FC' }]} />
        </View>
      </View>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   ═══  HISTORY CARD - Modern Minimalistic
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
            <View style={[S.histAvatar, { borderColor: isEnded ? 'rgba(192,132,252,0.2)' : cat.c + '20' }]}>
              <Text fontSize={rs(18)}>{cat.emoji}</Text>
              {isEnded && <View style={S.histDoneBadge}><Check size={rs(7)} color="#FFFFFF" /></View>}
            </View>
            <View style={{ flex: 1, marginLeft: rp(12) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" numberOfLines={1} style={{ flexShrink: 1 }}>{room.name}</Text>
                {isPrivate && <View style={S.histPriv}><Lock size={rs(7)} color="#C084FC" /></View>}
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(5) }}>
                <View style={S.histMeta}><Users size={rs(8)} color="rgba(255,255,255,0.75)" /><Text color="rgba(255,255,255,0.75)" fontSize={rf(9)} fontWeight="600">{cnt}</Text></View>
                {dur && <View style={S.histMeta}><Timer size={rs(8)} color="#3B82F6" /><Text color="#3B82F6" fontSize={rf(9)} fontWeight="600">{dur}</Text></View>}
                {room.creator?.firstName && <View style={S.histMeta}><Crown size={rs(8)} color="#C084FC" /><Text color="#C084FC" fontSize={rf(9)} fontWeight="600" numberOfLines={1}>{room.creator.firstName}</Text></View>}
              </View>
            </View>
            <View style={{ alignItems: 'flex-end', gap: rp(5) }}>
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(9)} fontWeight="500">{timeAgo(room.sessionEndedAt || room.updatedAt)}</Text>
              <View style={S.histArrow}><ChevronRight size={rs(11)} color="rgba(255,255,255,0.7)" /></View>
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
  const [size, setSize] = useState(null);
  const [cat, setCat] = useState('party');
  const [priv, setPriv] = useState(false);
  const [creating, setCreating] = useState(false);
  const [created, setCreated] = useState(null);
  const [allRooms, setAllRooms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [code, setCode] = useState('');
  const [joiningCode, setJoiningCode] = useState(false);
  const [selectedRoom, setSelectedRoom] = useState(null);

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

  const create = async () => {
    if (!name.trim()) { showToast('Enter a room name', 'warning'); return; }
    if (!size) { showToast('Select room size', 'warning'); return; }
    const dup = allRooms.find(r => r.name.toLowerCase() === name.trim().toLowerCase() && r.sessionStatus !== 'ended');
    if (dup) { showToast(`"${dup.name}" already exists`, 'error'); return; }
    Animated.sequence([
      Animated.timing(btnAnim, { toValue: 0.93, duration: 80, useNativeDriver: true }),
      Animated.spring(btnAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
    setCreating(true);
    try { const r = await api.createRoom({ name: name.trim(), size, isPrivate: priv, category: cat }); setCreated(r?.room || r); }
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
            <Wine size={rs(22)} color="#C084FC" />
          </View>
          <View>
            <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="800" letterSpacing={-0.5}>Rooms</Text>
            <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="400" marginTop={rp(1)}>Drink together, anywhere</Text>
          </View>
        </View>
        <View style={S.headerBadge}>
          <Activity size={rs(13)} color="#C084FC" />
          <Text color="#C084FC" fontSize={rf(14)} fontWeight="800">{publicActive.length}</Text>
        </View>
      </Animated.View>

      {/* MAIN TABS - Modern Pill Design */}
      <View style={S.tabBar}>
        <View style={S.tabTrack}>
          {[
            { k: 'browse', l: 'Browse', I: Search },
            { k: 'history', l: 'History', I: History },
            { k: 'create', l: 'Create', I: Plus },
          ].map(t => {
            const on = tab === t.k;
            return (
              <TouchableOpacity key={t.k} activeOpacity={0.7} onPress={() => switchTab(t.k)} style={{ flex: 1 }}>
                <View style={[S.tabItem, on && S.tabItemOn]}>
                  <t.I size={rs(14)} color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} />
                  <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={on ? '800' : '600'}>{t.l}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* CONTENT */}
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.content}
        refreshControl={tab !== 'create' ? <RefreshControl refreshing={loading} onRefresh={load} tintColor="#C084FC" /> : undefined}>

        {/* BROWSE TAB - Modern Card Design */}
        {tab === 'browse' && (
          <>
            {/* Quick Stats Bar */}
            <View style={S.statsBar}>
              <View style={S.statItem}>
                <View style={S.statIconWrap}><Activity size={rs(14)} color="#C084FC" /></View>
                <View>
                  <Text color="#C084FC" fontSize={rf(16)} fontWeight="800">{publicActive.length}</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>ACTIVE</Text>
                </View>
              </View>
              <View style={S.statDivider} />
              <View style={S.statItem}>
                <View style={[S.statIconWrap, { backgroundColor: 'rgba(59,130,246,0.1)' }]}><Users size={rs(14)} color="#3B82F6" /></View>
                <View>
                  <Text color="#3B82F6" fontSize={rf(16)} fontWeight="800">{allRooms.reduce((sum, r) => sum + (r.members?.length || 0), 0)}</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>MEMBERS</Text>
                </View>
              </View>
              <View style={S.statDivider} />
              <View style={S.statItem}>
                <View style={[S.statIconWrap, { backgroundColor: 'rgba(168,85,247,0.1)' }]}><Sparkles size={rs(14)} color="#A855F7" /></View>
                <View>
                  <Text color="#A855F7" fontSize={rf(16)} fontWeight="800">{totalHistory}</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.3}>TOTAL</Text>
                </View>
              </View>
            </View>

            {/* Join by Code Card - Redesigned */}
            <View style={S.joinCard}>
              <View style={S.joinCardHeader}>
                <View style={S.joinCardIcon}><KeyRound size={rs(16)} color="#3B82F6" /></View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">Join with Code</Text>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="400" marginTop={rp(1)}>Enter 6-digit room code</Text>
                </View>
              </View>
              <View style={S.joinRow}>
                <View style={S.joinInputWrap}>
                  <Hash size={rs(13)} color="rgba(255,255,255,0.6)" />
                  <TextInput
                    placeholder="ABC123" placeholderTextColor="rgba(255,255,255,0.5)"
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

            {/* Section Header - Redesigned */}
            <View style={S.secHdr}>
              <View style={S.secLeft}>
                <Globe size={rs(16)} color="#C084FC" />
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" letterSpacing={-0.2}>Public Rooms</Text>
              </View>
              {publicActive.length > 0 && (
                <View style={S.secBadge}>
                  <Text color="#C084FC" fontSize={rf(10)} fontWeight="800">{publicActive.length}</Text>
                </View>
              )}
            </View>

            {loading ? (
              <View style={S.emptyState}>
                <Spinner size="large" color="#C084FC" />
                <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="600" marginTop={rp(12)}>Finding rooms...</Text>
              </View>
            ) : publicActive.length === 0 ? (
              <View style={S.emptyState}>
                <View style={S.emptyCircle}><Wine size={rs(28)} color="rgba(255,255,255,0.6)" /></View>
                <Text color="rgba(255,255,255,0.8)" fontSize={rf(15)} fontWeight="700" marginTop={rp(14)}>No Active Rooms</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="400" marginTop={rp(5)} textAlign="center" lineHeight={rf(17)}>
                  Be the first to create a room{'\n'}and start the party!
                </Text>
                <TouchableOpacity activeOpacity={0.7} onPress={() => switchTab('create')} style={{ marginTop: rp(16) }}>
                  <View style={S.emptyCreateBtn}>
                    <Plus size={rs(13)} color="#FFFFFF" />
                    <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700">Create Room</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : publicActive.map((r, i) => <RoomCard key={r._id} room={r} userId={user?._id} onEnter={enterRoom} index={i} />)}

            <View style={S.infoCard}>
              <Shield size={rs(12)} color="#C084FC" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="400" flex={1}>Rooms are safe spaces. Drink responsibly.</Text>
            </View>
          </>
        )}

        {/* HISTORY TAB - Modern Card Design */}
        {tab === 'history' && (
          <>
            {/* History Stats - Redesigned as Cards */}
            <View style={S.histStatsGrid}>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={S.histStatIconWrap}><Globe size={rs(16)} color="#C084FC" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{publicHistory.length}</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>PUBLIC</Text>
              </View>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={[S.histStatIconWrap, { backgroundColor: 'rgba(168,85,247,0.1)' }]}><Lock size={rs(16)} color="#A855F7" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{privateHistory.length}</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>PRIVATE</Text>
              </View>
              <View style={[S.histStatCard, { flex: 1 }]}>
                <View style={[S.histStatIconWrap, { backgroundColor: 'rgba(34,197,94,0.1)' }]}><PartyPopper size={rs(16)} color="#22C55E" /></View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" marginTop={rp(8)}>{totalHistory}</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="600" letterSpacing={0.5} marginTop={rp(2)}>TOTAL</Text>
              </View>
            </View>

            {/* Filter Tabs - Redesigned */}
            <View style={S.histTabBar}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => switchHistTab('public')} style={{ flex: 1 }}>
                <View style={[S.histTabItem, histTab === 'public' && S.histTabItemOn]}>
                  <Globe size={rs(13)} color={histTab === 'public' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} />
                  <Text color={histTab === 'public' ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={histTab === 'public' ? '800' : '600'}>Public</Text>
                  {publicHistory.length > 0 && (
                    <View style={S.histTabBadge}>
                      <Text style={{ color: histTab === 'public' ? '#C084FC' : 'rgba(255,255,255,0.5)', fontSize: rf(9), fontWeight: '700' }}>{publicHistory.length}</Text>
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
                      <Text style={{ color: histTab === 'private' ? '#C084FC' : 'rgba(255,255,255,0.5)', fontSize: rf(9), fontWeight: '700' }}>{privateHistory.length}</Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            </View>

            {/* Public History */}
            {histTab === 'public' && (
              <>
                {loading ? (
                  <View style={S.emptyMini}><Spinner size="small" color="#C084FC" /><Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="500">Loading...</Text></View>
                ) : publicHistory.length === 0 ? (
                  <View style={S.emptyMini}>
                    <View style={S.emptyMiniIcon}><Globe size={rs(24)} color="rgba(255,255,255,0.7)" /></View>
                    <Text color="rgba(255,255,255,0.75)" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)}>No public sessions yet</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>Join a room and complete a session</Text>
                  </View>
                ) : publicHistory.map((r, i) => <HistoryCard key={r._id} room={r} isPrivate={false} onPress={setSelectedRoom} index={i} />)}
              </>
            )}

            {/* Private History */}
            {histTab === 'private' && (
              <>
                {loading ? (
                  <View style={S.emptyMini}><Spinner size="small" color="#C084FC" /></View>
                ) : privateHistory.length === 0 ? (
                  <View style={S.emptyMini}>
                    <View style={[S.emptyMiniIcon, { backgroundColor: 'rgba(192,132,252,0.06)' }]}><Lock size={rs(24)} color="rgba(255,255,255,0.7)" /></View>
                    <Text color="rgba(255,255,255,0.75)" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)}>No private sessions yet</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="400" marginTop={rp(4)}>Create a private room with a join code</Text>
                  </View>
                ) : privateHistory.map((r, i) => <HistoryCard key={r._id} room={r} isPrivate={true} onPress={setSelectedRoom} index={i} />)}
              </>
            )}

            <View style={S.infoCard}>
              <Shield size={rs(13)} color="#C084FC" />
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="400" flex={1}>Your room history is private and only visible to you.</Text>
            </View>
          </>
        )}

        {/* CREATE TAB - Modern Card Design */}
        {tab === 'create' && (
          <>
            {/* Progress Indicator */}
            <View style={S.createProgress}>
              <View style={[S.progressStep, name.trim() && S.progressStepDone]}>
                <View style={S.progressDot}>{name.trim() ? <Check size={rs(10)} color="#FFFFFF" /> : <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="800">1</Text>}</View>
                <Text color={name.trim() ? '#C084FC' : 'rgba(255,255,255,0.6)'} fontSize={rf(9)} fontWeight="700" marginTop={rp(4)}>NAME</Text>
              </View>
              <View style={S.progressLine} />
              <View style={[S.progressStep, size && S.progressStepDone]}>
                <View style={S.progressDot}>{size ? <Check size={rs(10)} color="#FFFFFF" /> : <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="800">2</Text>}</View>
                <Text color={size ? '#C084FC' : 'rgba(255,255,255,0.6)'} fontSize={rf(9)} fontWeight="700" marginTop={rp(4)}>SIZE</Text>
              </View>
              <View style={S.progressLine} />
              <View style={[S.progressStep, ready && S.progressStepDone]}>
                <View style={S.progressDot}>{ready ? <Check size={rs(10)} color="#FFFFFF" /> : <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="800">3</Text>}</View>
                <Text color={ready ? '#C084FC' : 'rgba(255,255,255,0.6)'} fontSize={rf(9)} fontWeight="700" marginTop={rp(4)}>READY</Text>
              </View>
            </View>
            <View style={S.createHero}>
              <View style={S.createHeroGlow} />
              <View style={S.createHeroIcon}><Rocket size={rs(20)} color="#C084FC" /></View>
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" marginTop={rp(10)} letterSpacing={-0.3}>Create a Room</Text>
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="400" marginTop={rp(3)}>Set up your perfect session</Text>
            </View>

            {/* Room Name */}
            <View style={S.formCard}>
              <View style={S.formLabel}>
                <View style={[S.formLabelIcon, { backgroundColor: 'rgba(192,132,252,0.08)' }]}><Tag size={rs(12)} color="#C084FC" /></View>
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" flex={1}>Room Name</Text>
                <View style={S.formCounter}>
                  <Text color={name.length > 40 ? '#EF4444' : 'rgba(255,255,255,0.7)'} fontSize={rf(9)} fontWeight="600">{name.length}/50</Text>
                </View>
              </View>
              <View style={S.formInput}>
                <TextInput
                  placeholder="Friday Night Vibes..." placeholderTextColor="rgba(255,255,255,0.6)"
                  value={name} onChangeText={t => t.length <= 50 && setName(t)}
                  maxLength={50} style={S.formInputText}
                />
                {name.length > 0 && <View style={S.formInputCheck}><Check size={rs(9)} color="#C084FC" /></View>}
              </View>
            </View>

            {/* Vibe / Category */}
            <View style={S.formCard}>
              <View style={S.formLabel}>
                <View style={[S.formLabelIcon, { backgroundColor: 'rgba(192,132,252,0.08)' }]}><Sparkles size={rs(12)} color="#C084FC" /></View>
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700">Vibe</Text>
              </View>
              <View style={S.catGrid}>
                {CATEGORIES.map(c => {
                  const on = cat === c.id;
                  return (
                    <TouchableOpacity key={c.id} activeOpacity={0.7} onPress={() => setCat(c.id)}>
                      <View style={[S.catPill, on && { backgroundColor: `${c.c}12`, borderColor: `${c.c}30` }]}>
                        <Text fontSize={rf(15)}>{c.emoji}</Text>
                        <Text color={on ? c.c : 'rgba(255,255,255,0.75)'} fontSize={rf(11)} fontWeight={on ? '700' : '500'}>{c.label}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Room Size */}
            <View style={S.formCard}>
              <View style={S.formLabel}>
                <View style={[S.formLabelIcon, { backgroundColor: 'rgba(59,130,246,0.08)' }]}><Users size={rs(12)} color="#3B82F6" /></View>
                <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700">Room Size</Text>
              </View>
              <View style={{ flexDirection: 'row', gap: rp(8) }}>
                {SIZES.map(s => {
                  const on = size === s.id;
                  return (
                    <TouchableOpacity key={s.id} activeOpacity={0.7} onPress={() => setSize(s.id)} style={{ flex: 1 }}>
                      <View style={[S.sizeCard, on && S.sizeCardOn]}>
                        {s.hot && <View style={S.sizeHot}><Star size={rs(9)} color="#C084FC" /></View>}
                        {on && <View style={S.sizeCheck}><Check size={rs(10)} color="#FFFFFF" /></View>}
                        <Text fontSize={rs(24)}>{s.emoji}</Text>
                        <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.75)'} fontSize={rf(12)} fontWeight="800" marginTop={rp(5)}>{s.label}</Text>
                        <Text color={on ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.7)'} fontSize={rf(9)} fontWeight="500">{s.sub}</Text>
                      </View>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Privacy toggle */}
            <View style={S.formCard}>
              <TouchableOpacity activeOpacity={0.7} onPress={() => setPriv(!priv)}>
                <View style={S.privRow}>
                  <View style={[S.privIconWrap, priv ? { backgroundColor: 'rgba(192,132,252,0.08)' } : { backgroundColor: 'rgba(192,132,252,0.08)' }]}>
                    {priv ? <Lock size={rs(18)} color="#C084FC" /> : <Globe size={rs(18)} color="#C084FC" />}
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700">{priv ? 'Private Room' : 'Public Room'}</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(9)} fontWeight="400" marginTop={rp(2)}>{priv ? 'Only join code holders can enter' : 'Anyone can request to join'}</Text>
                  </View>
                  <View style={[S.toggle, priv && S.toggleOn]}><View style={[S.toggleKnob, priv && S.toggleKnobOn]} /></View>
                </View>
              </TouchableOpacity>
              {priv && (
                <View style={S.privHint}>
                  <KeyRound size={rs(9)} color="#C084FC" />
                  <Text color="rgba(255,255,255,0.75)" fontSize={rf(9)} fontWeight="400" flex={1}>A unique 6-digit join code will be generated</Text>
                </View>
              )}
            </View>

            {/* Create Button */}
            <Animated.View style={{ transform: [{ scale: btnAnim }], marginTop: rp(10) }}>
              <TouchableOpacity activeOpacity={0.8} onPress={create} disabled={!ready || creating}>
                <View style={[S.createBtn, (!ready || creating) && { opacity: 0.3 }]}>
                  {creating ? <Spinner size="small" color="#FFFFFF" /> : (
                    <>
                      <Rocket size={rs(16)} color="#FFFFFF" />
                      <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800">Create Room</Text>
                      <ArrowRight size={rs(15)} color="#FFFFFF" />
                    </>
                  )}
                </View>
              </TouchableOpacity>
            </Animated.View>
            <View style={S.createTip}>
              <Activity size={rs(10)} color="rgba(255,255,255,0.7)" />
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(9)} fontWeight="400" flex={1}>All members must pick their drink before the host can start</Text>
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
  root: { flex: 1, overflow: 'hidden' },

  /* Header - Modern Minimalistic */
  header: {
    paddingTop: safeTop + rp(10), paddingBottom: rp(12), paddingHorizontal: rp(18),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: rp(12) },
  headerLogo: {
    width: rs(48), height: rs(48), borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.08)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.1)',
  },
  headerBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(5),
    backgroundColor: 'rgba(192,132,252,0.08)', borderRadius: rs(12),
    paddingHorizontal: rp(12), paddingVertical: rp(10),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.12)',
  },

  /* Tab Bar - Modern Pill/Segmented Control Design */
  tabBar: { 
    paddingHorizontal: rp(18), 
    paddingTop: rp(12), 
    paddingBottom: rp(12), 
    backgroundColor: 'transparent',
  },
  tabTrack: {
    flexDirection: 'row', 
    backgroundColor: 'rgba(26,29,41,0.6)', 
    borderRadius: rs(14),
    padding: rp(4),
    gap: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  tabSlider: { display: 'none' },
  tabItem: {
    height: rs(42), 
    borderRadius: rs(12), 
    flexDirection: 'row',
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: rp(6),
    backgroundColor: 'transparent',
  },
  tabItemOn: { 
    backgroundColor: 'rgba(192,132,252,0.2)',
  },
  tabItemUnderline: { display: 'none' },

  content: { paddingHorizontal: rp(18), paddingTop: rp(12), paddingBottom: safeBottom + rp(24) },

  /* Stats Bar - Browse Tab */
  statsBar: {
    flexDirection: 'row',
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    padding: rp(14),
    marginBottom: rp(12),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  statItem: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  statIconWrap: {
    width: rs(36), height: rs(36), borderRadius: rs(10),
    backgroundColor: 'rgba(192,132,252,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  statDivider: {
    width: 1,
    height: '100%',
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: rp(8),
  },

  /* History Stats Grid */
  histStatsGrid: {
    flexDirection: 'row',
    gap: rp(8),
    marginBottom: rp(12),
  },
  histStatCard: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    padding: rp(14),
    alignItems: 'center',
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  histStatIconWrap: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Create Progress Indicator */
  createProgress: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    padding: rp(16),
    marginBottom: rp(12),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  progressStep: {
    alignItems: 'center',
  },
  progressStepDone: {},
  progressDot: {
    width: rs(32), height: rs(32), borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  progressLine: {
    flex: 1,
    height: 2,
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: rp(8),
  },

  /* Join Card - Modern Minimalistic */
  joinCard: {
    backgroundColor: 'rgba(26,29,41,0.6)', paddingHorizontal: rp(16), paddingVertical: rp(14),
    borderRadius: rs(14),
    marginBottom: rp(12),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: rs(12), paddingHorizontal: rp(14), height: rs(44),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },
  joinInputText: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontWeight: '700', letterSpacing: rs(2) },
  joinCheck: {
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(192,132,252,0.2)', alignItems: 'center', justifyContent: 'center',
  },
  joinGoBtn: {
    height: rs(44), paddingHorizontal: rp(18), borderRadius: rs(12),
    backgroundColor: '#C084FC', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
  },

  secHdr: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 0, paddingVertical: rp(12), marginBottom: rp(10) },
  secLeft: { flexDirection: 'row', alignItems: 'center', gap: rp(8) },
  secIcon: { width: rs(28), height: rs(28), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' },
  secBadge: {
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(10),
    paddingHorizontal: rp(10), paddingVertical: rp(4),
    minWidth: rs(28),
    alignItems: 'center',
  },

  emptyState: { alignItems: 'center', paddingVertical: rp(40), paddingHorizontal: rp(18) },
  emptyCircle: {
    width: rs(72), height: rs(72), borderRadius: rs(18),
    backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center',
  },
  emptyCreateBtn: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: '#C084FC', borderRadius: rs(12),
    paddingHorizontal: rp(20), paddingVertical: rp(12),
  },
  emptyMini: { alignItems: 'center', paddingVertical: rp(32), gap: rp(6), paddingHorizontal: rp(18) },
  emptyMiniIcon: {
    width: rs(52), height: rs(52), borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.06)', alignItems: 'center', justifyContent: 'center', marginBottom: rp(4),
  },

  infoCard: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.06)', borderRadius: rs(12),
    paddingHorizontal: rp(14), paddingVertical: rp(12), marginTop: rp(12),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.1)',
  },

  /* Room Card - Modern Minimalistic */
  roomCard: {
    backgroundColor: 'rgba(26,29,41,0.6)', borderRadius: rs(14),
    overflow: 'hidden',
    marginBottom: rp(10),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  roomCardLive: {
    borderColor: 'rgba(192,132,252,0.25)',
  },
  roomLiveStrip: { display: 'none' },
  roomCardInner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(14), paddingVertical: rp(14) },
  roomAvatar: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    backgroundColor: 'rgba(37,41,54,0.7)', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
    borderColor: 'rgba(192,132,252,0.15)',
  },
  roomLiveDot: {
    position: 'absolute', top: -rp(2), right: -rp(2),
    width: rs(12), height: rs(12), borderRadius: rs(6),
    backgroundColor: '#C084FC', borderWidth: 2, borderColor: 'rgba(26,29,41,1)',
  },
  roomPrivIcon: {
    width: rs(18), height: rs(18), borderRadius: rs(6),
    backgroundColor: 'rgba(192,132,252,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  roomLivePill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(8),
    paddingHorizontal: rp(6), paddingVertical: rp(2),
  },
  roomLiveDotSm: { width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#C084FC' },
  roomMetaPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'rgba(37,41,54,0.7)', borderRadius: rs(6),
    paddingHorizontal: rp(6), paddingVertical: rp(2),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },
  roomBtn: {
    height: rs(32), paddingHorizontal: rp(16), borderRadius: rs(10),
    borderWidth: 1, alignItems: 'center', justifyContent: 'center',
  },
  roomBar: { 
    height: rs(3), backgroundColor: 'rgba(255,255,255,0.08)', 
    borderBottomLeftRadius: rs(14), borderBottomRightRadius: rs(14), overflow: 'hidden' 
  },
  roomBarFill: { height: '100%', backgroundColor: '#C084FC' },

  /* History Card - Modern Minimalistic */
  histCard: {
    backgroundColor: 'rgba(26,29,41,0.6)', borderRadius: rs(14),
    marginBottom: rp(10),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  histCardInner: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(14), paddingVertical: rp(14) },
  histAvatar: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(37,41,54,0.7)', borderWidth: 1, alignItems: 'center', justifyContent: 'center',
    borderColor: 'rgba(192,132,252,0.15)',
  },
  histDoneBadge: {
    position: 'absolute', bottom: -rp(2), right: -rp(2),
    width: rs(16), height: rs(16), borderRadius: rs(8),
    backgroundColor: '#C084FC', borderWidth: 2, borderColor: 'rgba(26,29,41,1)',
    alignItems: 'center', justifyContent: 'center',
  },
  histPriv: {
    width: rs(16), height: rs(16), borderRadius: rs(6),
    backgroundColor: 'rgba(192,132,252,0.08)', alignItems: 'center', justifyContent: 'center',
  },
  histMeta: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    backgroundColor: 'transparent', borderRadius: rs(0),
    paddingHorizontal: rp(0), paddingVertical: rp(2),
  },
  histArrow: {
    width: rs(22), height: rs(22), borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center',
  },

  /* History Tab */
  /* History Tab Bar - Redesigned */
  histTabBar: { 
    flexDirection: 'row',
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    padding: rp(4),
    marginBottom: rp(12),
    gap: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  histTabTrack: {
    flexDirection: 'row', backgroundColor: 'transparent', borderRadius: 0,
    padding: 0, gap: rp(16), position: 'relative',
  },
  histTabSlider: { display: 'none' },
  histTabItem: {
    height: rs(40), borderRadius: rs(12), flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center', gap: rp(6),
    paddingHorizontal: rp(16),
    backgroundColor: 'transparent',
  },
  histTabItemOn: { 
    backgroundColor: 'rgba(192,132,252,0.15)',
  },
  histTabItemUnderline: { display: 'none' },
  histTabBadge: {
    minWidth: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(192,132,252,0.12)', paddingHorizontal: rp(4),
    alignItems: 'center', justifyContent: 'center',
  },

  /* Create - Modern Minimalistic */
  createHero: {
    alignItems: 'center', paddingHorizontal: 0, paddingVertical: rp(14),
    backgroundColor: 'transparent', borderRadius: 0, marginBottom: rp(12),
    overflow: 'hidden',
  },
  createHeroGlow: { display: 'none' },
  createHeroIcon: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.12)', alignItems: 'center', justifyContent: 'center',
  },

  formCard: {
    backgroundColor: 'rgba(26,29,41,0.6)', borderRadius: rs(14), paddingHorizontal: rp(16), paddingVertical: rp(16),
    marginBottom: rp(12),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  formLabel: { flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(12) },
  formLabelIcon: { width: rs(26), height: rs(26), borderRadius: rs(8), alignItems: 'center', justifyContent: 'center' },
  formCounter: {
    borderRadius: rs(6), paddingHorizontal: rp(6), paddingVertical: rp(2),
    backgroundColor: 'rgba(255,255,255,0.08)',
  },
  formInput: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: rs(12), paddingHorizontal: rp(14), height: rs(44),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },
  formInputText: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontWeight: '600' },
  formInputCheck: {
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: 'rgba(192,132,252,0.2)', alignItems: 'center', justifyContent: 'center',
  },

  catGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(6) },
  catPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    paddingHorizontal: rp(14), paddingVertical: rp(10), borderRadius: rs(12),
    backgroundColor: 'rgba(37,41,54,0.7)', borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },

  sizeCard: {
    height: rs(100), alignItems: 'center', justifyContent: 'center', gap: rp(2),
    backgroundColor: 'rgba(37,41,54,0.7)', borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },
  sizeCardOn: {
    backgroundColor: 'rgba(192,132,252,0.15)', borderColor: 'rgba(192,132,252,0.3)', borderWidth: 2,
  },
  sizeCheck: {
    position: 'absolute', top: rp(6), left: rp(6),
    width: rs(18), height: rs(18), borderRadius: rs(9),
    backgroundColor: '#C084FC', alignItems: 'center', justifyContent: 'center',
  },
  sizeHot: { position: 'absolute', top: rp(6), right: rp(6) },

  privRow: { flexDirection: 'row', alignItems: 'center', gap: rp(10) },
  privIconWrap: { width: rs(44), height: rs(44), borderRadius: rs(14), alignItems: 'center', justifyContent: 'center' },
  toggle: {
    width: rs(44), height: rs(26), borderRadius: rs(14),
    backgroundColor: 'rgba(37,41,54,0.8)', justifyContent: 'center', paddingHorizontal: rp(2),
  },
  toggleOn: { backgroundColor: '#C084FC' },
  toggleKnob: { width: rs(20), height: rs(20), borderRadius: rs(10), backgroundColor: 'rgba(255,255,255,0.8)', alignSelf: 'flex-start' },
  toggleKnobOn: { backgroundColor: '#FFFFFF', alignSelf: 'flex-end' },
  privHint: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.08)', borderRadius: rs(10),
    paddingHorizontal: rp(12), paddingVertical: rp(10), marginTop: rp(10),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.12)',
  },

  createBtn: {
    height: rs(48), borderRadius: rs(14), backgroundColor: '#C084FC',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    marginHorizontal: 0,
  },
  createTip: { flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(10), paddingHorizontal: 0, marginBottom: rp(16) },

  /* Modal */
  modalBg: {
    ...StyleSheet.absoluteFillObject, backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center', padding: rp(24),
  },
  modalCard: {
    width: '100%', maxWidth: rs(380),
    backgroundColor: 'rgba(45,27,61,0.95)', borderRadius: rs(32), padding: rp(32), alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
    overflow: 'hidden',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  modalGlow: {
    position: 'absolute', top: -rs(40), left: '50%', marginLeft: -rs(60),
    width: rs(120), height: rs(120), borderRadius: rs(60),
    backgroundColor: 'rgba(34,197,94,0.06)',
  },
  modalSuccessRing: {
    width: rs(78), height: rs(78), borderRadius: rs(39),
    backgroundColor: 'rgba(34,197,94,0.1)', alignItems: 'center', justifyContent: 'center',
  },
  modalSuccessCircle: {
    width: rs(60), height: rs(60), borderRadius: rs(30),
    backgroundColor: '#C084FC', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#C084FC', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.3, shadowRadius: rs(8), elevation: 8,
  },
  modalCodeLabel: { flexDirection: 'row', alignItems: 'center', gap: rp(6), marginBottom: rp(16) },
  modalCodeRow: { flexDirection: 'row', gap: rp(8), justifyContent: 'center' },
  modalCodeCell: {
    width: rs(48), height: rs(60), borderRadius: rs(20),
    backgroundColor: 'rgba(192,132,252,0.2)', borderWidth: 2, borderColor: 'rgba(192,132,252,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  modalBtnRow: { flexDirection: 'row', gap: rp(12), marginTop: rp(26), width: '100%' },
  modalBtnGhost: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    height: rs(54), borderRadius: rs(20),
    backgroundColor: 'rgba(192,132,252,0.08)', borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.18)',
  },
  modalBtnSolid: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8),
    height: rs(54), borderRadius: rs(20), backgroundColor: '#C084FC',
    shadowColor: '#C084FC', shadowOffset: { width: 0, height: rs(4) }, shadowOpacity: 0.3, shadowRadius: rs(8), elevation: 8,
  },
  modalEnterBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(10),
    height: rs(54), borderRadius: rs(20), backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)',
  },
});
