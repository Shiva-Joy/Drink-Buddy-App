import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  Animated, Easing, TouchableOpacity, View, StyleSheet,
  TextInput, FlatList, Platform, Share, Image, PanResponder, Keyboard,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { Audio } from 'expo-av';
import { Text, ScrollView, Spinner } from 'tamagui';
import {
  Users, Crown, Wine, Play, UserPlus, MessageCircle,
  Send, X, Check, Clock, Droplets, Mic,
  AlertTriangle,
  Copy, Lock, Globe, MoreVertical,
  LogOut, UserMinus, Shield, PartyPopper,
  Share2, Activity, Timer, ChevronRight, Zap,
  Sparkles, Hash, Star, ArrowLeft, StopCircle,
  Volume2, Trash2, ChevronDown,
} from '@tamagui/lucide-icons';

import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import socketService from '../services/socket';
import {
  safeTop, safeBottom, rs, rf, rp, wp, hp,
  isSmallDevice, isTablet, screenW, screenH,
} from '../utils/responsive';
import { colors } from '../theme/responsive';

/* ═══════════════════════════════════════
   ═══  CONSTANTS  ═══
   ═══════════════════════════════════════ */
const DRINK_TYPES = [
  { id: 'beer', label: 'Beer', color: '#C084FC', emoji: '🍺' },
  { id: 'wine', label: 'Wine', color: '#C084FC', emoji: '🍷' },
  { id: 'whiskey', label: 'Whiskey', color: '#C084FC', emoji: '🥃' },
  { id: 'vodka', label: 'Vodka', color: '#3B82F6', emoji: '🍸' },
  { id: 'rum', label: 'Rum', color: '#C084FC', emoji: '🥃' },
  { id: 'tequila', label: 'Tequila', color: '#C084FC', emoji: '🌵' },
  { id: 'gin', label: 'Gin', color: '#67E8F9', emoji: '🍸' },
  { id: 'cocktail', label: 'Cocktail', color: '#F472B6', emoji: '🍹' },
  { id: 'mocktail', label: 'Mocktail', color: '#A78BFA', emoji: '🧃' },
  { id: 'other', label: 'Other', color: 'rgba(255,255,255,0.65)', emoji: '🥂' },
];

const AVATAR_COLORS = [
  { c: '#C084FC', bg: 'rgba(192,132,252,0.10)', glow: 'rgba(192,132,252,0.05)' },
  { c: '#C084FC', bg: 'rgba(192,132,252,0.10)', glow: 'rgba(192,132,252,0.05)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.10)', glow: 'rgba(59,130,246,0.05)' },
  { c: '#C084FC', bg: 'rgba(34,197,94,0.10)', glow: 'rgba(34,197,94,0.05)' },
  { c: '#C084FC', bg: 'rgba(192,132,252,0.10)', glow: 'rgba(192,132,252,0.05)' },
  { c: '#F472B6', bg: 'rgba(244,114,182,0.10)', glow: 'rgba(244,114,182,0.05)' },
  { c: '#67E8F9', bg: 'rgba(103,232,249,0.10)', glow: 'rgba(103,232,249,0.05)' },
  { c: '#A78BFA', bg: 'rgba(167,139,250,0.10)', glow: 'rgba(167,139,250,0.05)' },
];

const LEVEL_COLORS = [
  { min: 1, label: 'Sipping', c: '#C084FC', emoji: '😊' },
  { min: 3, label: 'Buzzing', c: '#C084FC', emoji: '😄' },
  { min: 5, label: 'Lit', c: '#C084FC', emoji: '🔥' },
  { min: 8, label: 'Slow down!', c: '#EF4444', emoji: '⚠️' },
];

/* ═══════════════════════════════════════
   ═══  CHAT BUBBLE - MODERN MINIMALIST  ═══
   ═══════════════════════════════════════ */
function Bubble({ msg, isMe }) {
  const s = msg.sender || {};
  const sn = `${s.firstName || ''}`.trim();
  const time = msg.sentAt
    ? new Date(msg.sentAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '';

  if (msg.type === 'system') return (
    <View style={S.sysMsgModern}>
      <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="600" textAlign="center">{msg.message}</Text>
    </View>
  );

  if (msg.type === 'cheers') return (
    <View style={S.cheersMsgModern}>
      <Text fontSize={rs(40)}>{msg.message}</Text>
      <Text color="rgba(255,255,255,0.6)" fontSize={rf(9)} fontWeight="700" marginTop={rp(6)} letterSpacing={0.5}>{sn}</Text>
    </View>
  );

  return (
    <View style={{ alignItems: isMe ? 'flex-end' : 'flex-start', marginBottom: rp(12) }}>
      {!isMe && (
        <Text color="#C084FC" fontSize={rf(10)} fontWeight="700" marginBottom={rp(4)} marginLeft={rp(12)}>
          {sn}
        </Text>
      )}
      <View style={[S.bblModern, isMe ? S.bblMeModern : S.bblOtherModern]}>
        <Text color={isMe ? '#FFFFFF' : 'rgba(255,255,255,0.9)'} fontSize={rf(13.5)} fontWeight="400" lineHeight={rf(20)}>{msg.message}</Text>
        <Text
          color={isMe ? 'rgba(255,255,255,0.5)' : 'rgba(255,255,255,0.4)'}
          fontSize={rf(9)} fontWeight="500" alignSelf="flex-end" marginTop={rp(4)}
        >{time}</Text>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════
   ═══  MAIN ROOM SCREEN  ═══
   ═══════════════════════════════════════ */
export default function RoomScreen({ roomData, onBack, onPickDrink, onStartSession, onSessionEnd }) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [room, setRoom] = useState(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('lobby');
  const [chatMsg, setChatMsg] = useState('');
  const [sending, setSending] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [drinkCount, setDrinkCount] = useState(0);
  const [liveTime, setLiveTime] = useState(new Date());
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordDuration, setRecordDuration] = useState(0);
  const [kbHeight, setKbHeight] = useState(0);

  // Animations
  const countAnim = useRef(new Animated.Value(1)).current;
  const swipeX = useRef(new Animated.Value(0)).current;
  const recAnim = useRef(new Animated.Value(1)).current;
  const chatRef = useRef(null);
  const timer = useRef(null);
  const recTimer = useRef(null);
  const pulseAnim = useRef(new Animated.Value(0)).current;
  const headerFade = useRef(new Animated.Value(0)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // PanResponder for drink counter
  const countPanResponder = useRef(PanResponder.create({
    onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 15,
    onPanResponderMove: (_, g) => { swipeX.setValue(g.dx); },
    onPanResponderRelease: (_, g) => {
      if (g.dx > 50) {
        setDrinkCount(prev => prev + 1);
        Animated.sequence([
          Animated.spring(countAnim, { toValue: 1.25, tension: 200, friction: 5, useNativeDriver: true }),
          Animated.spring(countAnim, { toValue: 1, tension: 150, friction: 8, useNativeDriver: true }),
        ]).start();
      } else if (g.dx < -50) {
        setDrinkCount(prev => Math.max(0, prev - 1));
        Animated.sequence([
          Animated.spring(countAnim, { toValue: 0.75, tension: 200, friction: 5, useNativeDriver: true }),
          Animated.spring(countAnim, { toValue: 1, tension: 150, friction: 8, useNativeDriver: true }),
        ]).start();
      }
      Animated.spring(swipeX, { toValue: 0, tension: 120, friction: 8, useNativeDriver: true }).start();
    },
  })).current;

  const roomId = roomData?.backendId || roomData?.id || roomData?._id;
  const isHost = room?.creator?._id === user?._id;
  const myMem = room?.members?.find(m => (m.user?._id || m.user) === user?._id);
  const live = room?.sessionStatus === 'active';
  const ended = room?.sessionStatus === 'ended';
  const pendReqs = room?.joinRequests?.filter(r => r.status === 'pending') || [];
  const members = room?.members || [];
  const msgs = room?.chatMessages || [];
  const readyCnt = members.filter(m => m.drinkSelection?.isReady).length;

  // Entry animations
  useEffect(() => {
    Animated.timing(headerFade, { toValue: 1, duration: 600, useNativeDriver: true }).start();
    Animated.loop(Animated.sequence([
      Animated.timing(pulseAnim, { toValue: 1, duration: 2000, useNativeDriver: true }),
      Animated.timing(pulseAnim, { toValue: 0, duration: 2000, useNativeDriver: true }),
    ])).start();
    Animated.loop(Animated.sequence([
      Animated.timing(glowAnim, { toValue: 1, duration: 3000, useNativeDriver: true }),
      Animated.timing(glowAnim, { toValue: 0, duration: 3000, useNativeDriver: true }),
    ])).start();
  }, []);

  // Fetch room
  const fetchRoom = useCallback(async () => {
    try {
      const r = await api.getRoom(roomId);
      setRoom(r.room || r);
    } catch (e) { console.warn('Fetch:', e.message); }
    setLoading(false);
  }, [roomId]);

  useEffect(() => {
    fetchRoom();
    timer.current = setInterval(fetchRoom, 8000);
    socketService.joinRoom(roomId);
    const unsubs = [
      socketService.on('roomUserJoined', fetchRoom),
      socketService.on('roomUserLeft', fetchRoom),
      socketService.on('roomChatMessage', fetchRoom),
      socketService.on('roomCheers', fetchRoom),
      socketService.on('roomDrinkUpdated', fetchRoom),
      socketService.on('roomSessionChanged', fetchRoom),
      socketService.on('roomSafetyAlert', (d) =>
        showToast(d.type === 'hydrate' ? 'Drink water!' : d.type === 'slow_down' ? 'Slow down!' : 'Take a break!', 'warning')
      ),
    ];
    return () => {
      clearInterval(timer.current);
      socketService.leaveRoom(roomId);
      unsubs.forEach(u => u?.());
    };
  }, [fetchRoom, roomId]);

  // Live timer
  useEffect(() => {
    if (!live) return;
    const iv = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(iv);
  }, [live]);

  // Auto-switch to session tab
  const wasLive = useRef(false);
  useEffect(() => {
    if (live) { wasLive.current = true; if (tab === 'lobby') setTab('session'); }
  }, [live]);
  useEffect(() => {
    if (ended && wasLive.current) {
      setTimeout(() => { if (onSessionEnd) onSessionEnd(); else onBack?.(); }, 2000);
    }
  }, [ended]);

  // Actions
  const pickingDrink = useRef(false);
  const pickDrink = async (sel) => {
    if (pickingDrink.current) return;
    pickingDrink.current = true;
    try {
      const r = await api.updateDrinkSelection(roomId, sel);
      setRoom(r.room || r);
      showToast('Drink set!', 'success');
      socketService.sendRoomDrinkUpdate(roomId, sel);
      fetchRoom();
    } catch (e) { showToast(e.message, 'error'); }
    pickingDrink.current = false;
  };

  const openDrinkPicker = () => { if (onPickDrink && !pickingDrink.current) onPickDrink(pickDrink); };

  const startSession = async () => {
    if (!myMem?.drinkSelection?.drinkType && !myMem?.drinkSelection?.isReady) {
      showToast('Select your drink first!', 'warning');
      openDrinkPicker();
      return;
    }
    const notReady = members.filter(m => !m.drinkSelection?.isReady);
    if (notReady.length > 0) {
      const names = notReady.map(m => {
        const u = m.user || {};
        return (u._id || m.user) === user?._id ? 'You' : `${u.firstName || 'User'}`;
      }).join(', ');
      showToast(`Waiting for: ${names} to select drink`, 'warning');
      return;
    }
    try {
      const r = await api.startRoomSession(roomId);
      setRoom(r.room || r);
      setTab('session');
      showToast('Session started!', 'success');
      socketService.sendRoomSessionUpdate(roomId, 'active');
    } catch (e) { showToast(e.message, 'error'); }
  };

  const endSession = async () => {
    try {
      const myDrinkBefore = myMem?.drinkSelection;
      const drinkInfoBefore = myDrinkBefore ? DRINK_TYPES.find(d => d.id === myDrinkBefore.drinkType) : null;
      const countBefore = drinkCount || myDrinkBefore?.quantity || 1;

      const r = await api.endRoomSession(roomId);
      const endedRoom = r.room || r;
      setRoom(endedRoom);
      socketService.sendRoomSessionUpdate(roomId, 'ended');

      const sessionStart = endedRoom.sessionStartedAt
        ? new Date(endedRoom.sessionStartedAt)
        : (room?.sessionStartedAt ? new Date(room.sessionStartedAt) : new Date(Date.now() - 60000));
      const endTime = endedRoom.sessionEndedAt ? new Date(endedRoom.sessionEndedAt) : new Date();
      const duration = Math.max(1, Math.round((endTime.getTime() - sessionStart.getTime()) / 60000));
      try {
        await api.saveSession({
          startTime: sessionStart.toISOString(),
          endTime: endTime.toISOString(),
          drinkCount: countBefore,
          alcoholType: drinkInfoBefore?.label || myDrinkBefore?.drinkType || 'Other',
          alcoholName: myDrinkBefore?.brandName || '',
          duration,
          rating: 0,
          notes: `Room: ${endedRoom.name || 'Unnamed'}`,
          experience: 'good',
        });
      } catch (saveErr) { console.warn('[Room] Session save error:', saveErr); }

      showToast('Session saved!', 'success');
      setTimeout(() => { if (onSessionEnd) onSessionEnd(); else onBack?.(); }, 1200);
    } catch (e) { showToast(e.message, 'error'); }
  };

  const sendChat = async () => {
    if (!chatMsg.trim() || sending) return;
    setSending(true);
    try {
      const r = await api.sendRoomChat(roomId, chatMsg.trim());
      setRoom(r.room || r);
      setChatMsg('');
      socketService.sendRoomChat(roomId, chatMsg.trim());
      setTimeout(() => chatRef.current?.scrollToEnd?.({ animated: true }), 100);
    } catch (e) { showToast(e.message, 'error'); }
    setSending(false);
  };

  const leave = async () => {
    try { await api.leaveRoom(roomId); showToast('Left room', 'info'); onBack?.(); } catch (e) { showToast(e.message, 'error'); }
  };

  const safety = async (tid, t) => {
    try {
      await api.sendSafetyWarning(roomId, tid, t);
      showToast('Sent!', 'success');
      socketService.sendRoomSafetyWarning(roomId, tid, t);
      fetchRoom();
    } catch (e) { console.warn('[RoomScreen] send safety warning failed:', e?.message); }
  };

  // Keyboard
  useEffect(() => {
    const s1 = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow', (e) => setKbHeight(e.endCoordinates.height));
    const s2 = Keyboard.addListener(Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide', () => setKbHeight(0));
    return () => { s1.remove(); s2.remove(); };
  }, []);

  // Voice recording
  const startRecording = async () => {
    try {
      const perm = await Audio.requestPermissionsAsync();
      if (!perm.granted) { showToast('Mic permission needed', 'warning'); return; }
      await Audio.setAudioModeAsync({ allowsRecordingIOS: true, playsInSilentModeIOS: true });
      const { recording: rec } = await Audio.Recording.createAsync(Audio.RecordingOptionsPresets.HIGH_QUALITY);
      setRecording(rec); setIsRecording(true); setRecordDuration(0);
      Animated.loop(Animated.sequence([
        Animated.timing(recAnim, { toValue: 1.3, duration: 600, useNativeDriver: true }),
        Animated.timing(recAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      ])).start();
      recTimer.current = setInterval(() => setRecordDuration(p => p + 1), 1000);
    } catch (e) { showToast('Could not start recording', 'error'); }
  };

  const stopRecording = async () => {
    if (!recording) return;
    clearInterval(recTimer.current); recAnim.stopAnimation(); recAnim.setValue(1); setIsRecording(false);
    try {
      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();
      setRecording(null);
      if (uri && recordDuration >= 1) {
        setSending(true);
        try {
          const r = await api.sendRoomChat(roomId, `Voice message (${recordDuration}s)`);
          setRoom(r.room || r);
          socketService.sendRoomChat(roomId, `Voice message (${recordDuration}s)`);
          setTimeout(() => chatRef.current?.scrollToEnd?.({ animated: true }), 100);
        } catch (e) { showToast(e.message, 'error'); }
        setSending(false);
      } else { showToast('Too short', 'info'); }
    } catch { setRecording(null); }
    setRecordDuration(0);
  };

  const cancelRecording = async () => {
    if (!recording) return;
    clearInterval(recTimer.current); recAnim.stopAnimation(); recAnim.setValue(1); setIsRecording(false);
    try { await recording.stopAndUnloadAsync(); } catch (e) { console.warn('[RoomScreen] cancel recording cleanup failed:', e?.message); }
    setRecording(null); setRecordDuration(0);
  };

  /* LOADING STATE */
  if (loading) return (
    <View style={S.loadWrap}>
      <View style={S.loadCircle}>
        <Spinner size="large" color="#C084FC" />
      </View>
      <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" marginTop={rp(22)}>Loading room...</Text>
      <Text color="rgba(255,255,255,0.75)" fontSize={rf(11.5)} fontWeight="400" marginTop={rp(6)}>Preparing your experience</Text>
    </View>
  );

  const progress = members.length > 0 ? readyCnt / members.length : 0;

  const tabItems = [
    { k: 'lobby', l: 'Members', I: Users, emoji: '👥' },
    ...(live ? [{ k: 'session', l: 'Session', I: Activity, emoji: '⚡' }] : []),
    { k: 'chat', l: 'Chat', I: MessageCircle, emoji: '💬', n: msgs.length },
    ...(isHost && pendReqs.length > 0 ? [{ k: 'req', l: 'Requests', I: UserPlus, emoji: '📬', n: pendReqs.length }] : []),
  ];

  return (
    <View style={S.root}>

      {/* HEADER - MODERN MINIMALIST */}
      <Animated.View style={[S.hdrModern, { opacity: headerFade }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack}>
          <View style={S.backBtnModern}>
            <ArrowLeft size={rs(18)} color="#FFFFFF" />
          </View>
        </TouchableOpacity>

        <View style={S.hdrCenter}>
          <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}>
            {room?.name || roomData?.name}
          </Text>
          <View style={S.hdrMeta}>
            {room?.isPrivate ? <Lock size={rs(9)} color="rgba(255,255,255,0.5)" /> : <Globe size={rs(9)} color="rgba(255,255,255,0.5)" />}
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600">{members.length}/{room?.maxMembers || 6}</Text>
            {live && (
              <View style={S.liveBadgeModern}>
                <Animated.View style={[S.liveDotModern, {
                  transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }],
                }]} />
                <Text color="#C084FC" fontSize={rf(8)} fontWeight="800" letterSpacing={1}>LIVE</Text>
              </View>
            )}
          </View>
        </View>

        <TouchableOpacity activeOpacity={0.7} onPress={async () => {
          try { await Share.share({ message: `Join "${room?.name}" on Drink Buddy! Code: ${room?.joinCode}` }); } catch {}
        }}>
          <View style={S.iconBtnModern}><Share2 size={rs(16)} color="rgba(255,255,255,0.6)" /></View>
        </TouchableOpacity>

        <TouchableOpacity activeOpacity={0.7} onPress={() => setShowMenu(!showMenu)}>
          <View style={S.iconBtnModern}><MoreVertical size={rs(16)} color="rgba(255,255,255,0.6)" /></View>
        </TouchableOpacity>
      </Animated.View>

      {/* DROPDOWN MENU */}
      {showMenu && (
        <TouchableOpacity style={S.menuOverlay} activeOpacity={1} onPress={() => setShowMenu(false)}>
          <View style={S.menu}>
            <View style={S.menuHeader}>
              <Text color="rgba(255,255,255,0.75)" fontSize={rf(10)} fontWeight="700" letterSpacing={1.5}>OPTIONS</Text>
            </View>
            {room?.joinCode && (
              <TouchableOpacity style={S.menuItem} onPress={() => {
                Clipboard.setStringAsync(room.joinCode);
                showToast(`Copied: ${room.joinCode}`, 'success');
                setShowMenu(false);
              }}>
                <View style={[S.menuIconWrap, { backgroundColor: 'rgba(192,132,252,0.08)' }]}>
                  <Copy size={rs(14)} color="#C084FC" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="600">Copy Join Code</Text>
                </View>
                <View style={S.codePill}>
                  <Text color="#C084FC" fontSize={rf(10.5)} fontWeight="800" style={{ fontVariant: ['tabular-nums'] }}>{room.joinCode}</Text>
                </View>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={S.menuItem} onPress={async () => {
              try { await Share.share({ message: `Join "${room?.name}" on Drink Buddy! Code: ${room?.joinCode}` }); } catch {}
              setShowMenu(false);
            }}>
              <View style={[S.menuIconWrap, { backgroundColor: 'rgba(59,130,246,0.08)' }]}>
                <Share2 size={rs(14)} color="#3B82F6" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="600">Share Room</Text>
            </TouchableOpacity>
            <View style={S.menuDivider} />
            <TouchableOpacity style={S.menuItem} onPress={() => { leave(); setShowMenu(false); }}>
              <View style={[S.menuIconWrap, { backgroundColor: 'rgba(239,68,68,0.06)' }]}>
                <LogOut size={rs(14)} color="#EF4444" />
              </View>
              <Text color="#EF4444" fontSize={rf(13.5)} fontWeight="600">Leave Room</Text>
            </TouchableOpacity>
            {isHost && (
              <TouchableOpacity style={S.menuItem} onPress={async () => {
                try { await api.deleteRoom(roomId); showToast('Deleted', 'info'); onBack?.(); } catch (e) { console.warn('[RoomScreen] delete room failed:', e?.message); }
                setShowMenu(false);
              }}>
                <View style={[S.menuIconWrap, { backgroundColor: 'rgba(239,68,68,0.06)' }]}>
                  <Trash2 size={rs(14)} color="#EF4444" />
                </View>
                <Text color="#EF4444" fontSize={rf(13.5)} fontWeight="600">Delete Room</Text>
              </TouchableOpacity>
            )}
          </View>
        </TouchableOpacity>
      )}

      {/* TABS - MODERN MINIMALIST */}
      <View style={S.tabContainerModern}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={S.tabRowModern}>
          {tabItems.map(t => {
            const on = tab === t.k;
            return (
              <TouchableOpacity key={t.k} activeOpacity={0.7} onPress={() => { setTab(t.k); setShowMenu(false); }}>
                <View style={[S.tabPillModern, on && S.tabPillOnModern]}>
                  <t.I size={rs(14)} color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} />
                  <Text color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)} fontWeight={on ? '700' : '600'}>{t.l}</Text>
                  {t.n > 0 && (
                    <View style={S.tabBadgeModern}>
                      <Text style={{ color: '#FFFFFF', fontSize: rf(9), fontWeight: '800' }}>
                        {t.n > 99 ? '99+' : t.n}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* CONTENT */}
      <View style={{ flex: 1 }}>

        {/* LOBBY TAB - MODERN MINIMALISTIC DESIGN */}
        {tab === 'lobby' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.tabContent}>

            {/* Room Header - Minimalistic */}
            <View style={S.roomHeaderModern}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" numberOfLines={1} letterSpacing={-0.5}>
                    {room?.name}
                  </Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), marginTop: rp(6) }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5) }}>
                      <Users size={rs(12)} color="rgba(255,255,255,0.6)" />
                      <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="600">
                        {members.length}/{room?.maxMembers || 6}
                      </Text>
                    </View>
                    {room?.joinCode && (
                      <>
                        <View style={{ width: 1, height: rs(12), backgroundColor: 'rgba(255,255,255,0.2)' }} />
                        <View style={S.joinCodeModern}>
                          <Hash size={rs(10)} color="#C084FC" />
                          <Text color="#C084FC" fontSize={rf(11)} fontWeight="800" style={{ fontVariant: ['tabular-nums'] }}>
                            {room.joinCode}
                          </Text>
                        </View>
                      </>
                    )}
                  </View>
                </View>
              </View>
            </View>

            {/* Your Drink - Modern Card */}
            <TouchableOpacity activeOpacity={0.7} onPress={openDrinkPicker}>
              <View style={S.drinkCardModern}>
                <View style={S.drinkIconModern}>
                  {myMem?.drinkSelection?.isReady
                    ? <Text fontSize={rs(28)}>{DRINK_TYPES.find(d => d.id === myMem.drinkSelection.drinkType)?.emoji || '🥂'}</Text>
                    : <Wine size={rs(22)} color="#C084FC" />
                  }
                </View>
                <View style={{ flex: 1 }}>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="700" letterSpacing={1} textTransform="uppercase">
                    {myMem?.drinkSelection?.isReady ? 'YOUR DRINK' : 'SELECT DRINK'}
                  </Text>
                  {myMem?.drinkSelection?.isReady ? (
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" marginTop={rp(4)} numberOfLines={1}>
                      {DRINK_TYPES.find(d => d.id === myMem.drinkSelection.drinkType)?.label}
                      {myMem.drinkSelection.brandName ? ` · ${myMem.drinkSelection.brandName}` : ''}
                    </Text>
                  ) : (
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} fontWeight="500" marginTop={rp(4)}>
                      Tap to choose
                    </Text>
                  )}
                </View>
                {myMem?.drinkSelection?.isReady && (
                  <View style={S.qtyBadgeModern}>
                    <Text color="#C084FC" fontSize={rf(16)} fontWeight="900">
                      {myMem.drinkSelection.quantity}
                    </Text>
                  </View>
                )}
                <ChevronRight size={rs(16)} color="rgba(255,255,255,0.4)" />
              </View>
            </TouchableOpacity>

            {/* Ready Progress - Minimalistic */}
            <View style={S.progressModern}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(10) }}>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="700" letterSpacing={1} textTransform="uppercase">
                  READY STATUS
                </Text>
                <Text color="#C084FC" fontSize={rf(13)} fontWeight="900">
                  {readyCnt}/{members.length}
                </Text>
              </View>
              <View style={S.progressBarModern}>
                <Animated.View style={[S.progressFillModern, {
                  width: `${progress * 100}%`,
                  opacity: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1] }),
                }]} />
              </View>
            </View>

            {/* Members Grid - Modern Layout */}
            <View style={{ marginTop: rp(8) }}>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="700" letterSpacing={1} textTransform="uppercase" marginBottom={rp(12)}>
                MEMBERS
              </Text>
              
              {members.map((m, i) => {
                const u = m.user || {};
                const me = (u._id || m.user) === user?._id;
                const col = AVATAR_COLORS[i % AVATAR_COLORS.length];
                const d = m.drinkSelection;
                const di = d ? DRINK_TYPES.find(t => t.id === d.drinkType) : null;
                const name = me ? 'You' : `${u.firstName || ''}`.trim() || 'User';
                const isMemHost = m.role === 'host';

                return (
                  <View key={u._id || i} style={[S.memberCardModern, me && S.memberCardModernMe]}>
                    {/* Avatar */}
                    <View style={[S.avatarModern, { borderColor: col.c, backgroundColor: col.bg }]}>
                      {u.profileImage ? (
                        <Image source={{ uri: u.profileImage }} style={{ width: '100%', height: '100%', borderRadius: rs(14) }} />
                      ) : (
                        <Text style={{ color: col.c, fontSize: rf(15), fontWeight: '900' }}>
                          {name.charAt(0).toUpperCase()}
                        </Text>
                      )}
                      {isMemHost && (
                        <View style={S.crownBadgeModern}>
                          <Crown size={rs(7)} color="#231A38" />
                        </View>
                      )}
                    </View>

                    {/* Info */}
                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                        <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="800" numberOfLines={1} style={{ flexShrink: 1 }}>
                          {name}
                        </Text>
                        {isMemHost && (
                          <View style={S.hostBadgeModern}>
                            <Text color="#C084FC" fontSize={rf(8)} fontWeight="900" letterSpacing={0.5}>HOST</Text>
                          </View>
                        )}
                      </View>
                      
                      {d?.isReady ? (
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(4) }}>
                          <Text fontSize={rf(12)}>{di?.emoji || '🥂'}</Text>
                          <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="600" numberOfLines={1}>
                            {di?.label} · {d.quantity}x
                          </Text>
                        </View>
                      ) : (
                        <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="500" marginTop={rp(4)}>
                          Choosing...
                        </Text>
                      )}
                    </View>

                    {/* Status Indicator */}
                    <View style={[S.statusIndicatorModern, d?.isReady && S.statusIndicatorReady]}>
                      {d?.isReady ? (
                        <Check size={rs(11)} color="#231A38" />
                      ) : (
                        <Clock size={rs(11)} color="rgba(255,255,255,0.4)" />
                      )}
                    </View>

                    {/* Kick Button (Host Only) */}
                    {isHost && !me && (
                      <TouchableOpacity 
                        activeOpacity={0.7} 
                        onPress={async () => {
                          try { 
                            await api.kickMember(roomId, u._id); 
                            showToast('Removed', 'success'); 
                            fetchRoom(); 
                          } catch (e) { 
                            showToast(e.message, 'error'); 
                          }
                        }} 
                        style={S.kickBtnModern}
                      >
                        <UserMinus size={rs(11)} color="#C084FC" />
                      </TouchableOpacity>
                    )}
                  </View>
                );
              })}

              {/* Empty Slots - Minimalistic */}
              {Array.from({ length: Math.max(0, Math.min(2, (room?.maxMembers || 6) - members.length)) }).map((_, i) => (
                <View key={`e-${i}`} style={S.emptySlotModern}>
                  <View style={S.emptyAvatarModern}>
                    <UserPlus size={rs(12)} color="rgba(255,255,255,0.3)" />
                  </View>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="500">
                    Open slot
                  </Text>
                </View>
              ))}
            </View>

            {/* Safety Note - Minimalistic */}
            <View style={S.safetyNoteModern}>
              <Shield size={rs(12)} color="#C084FC" />
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="500" flex={1} lineHeight={rf(15)}>
                Drink responsibly · Stay hydrated · Know your limits
              </Text>
            </View>
          </ScrollView>
        )}

        {/* SESSION TAB - NON-SCROLLABLE */}
        {tab === 'session' && (() => {
          const sessionStart = room?.sessionStartedAt ? new Date(room.sessionStartedAt) : null;
          const elapsed = sessionStart ? Math.max(0, Math.floor((liveTime - sessionStart) / 1000)) : 0;
          const eh = Math.floor(elapsed / 3600);
          const em = Math.floor((elapsed % 3600) / 60);
          const es = elapsed % 60;
          const durStr = `${eh > 0 ? String(eh).padStart(2, '0') + ':' : ''}${String(em).padStart(2, '0')}:${String(es).padStart(2, '0')}`;
          const myDrinkInfo = myMem?.drinkSelection;
          const myDT = myDrinkInfo ? DRINK_TYPES.find(d => d.id === myDrinkInfo.drinkType) : null;

          return (
            <View style={{ flex: 1, paddingHorizontal: rp(16), paddingTop: rp(12) }}>

              {/* Top Section - Timer & Drink Info - Compact */}
              <View style={{ alignItems: 'center', marginBottom: rp(16) }}>
                {/* Live Badge - Smaller */}
                <View style={S.sessionLiveBadge}>
                  <Animated.View style={{
                    transform: [{ scale: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }],
                  }}>
                    <View style={[S.sessionLiveDot, { backgroundColor: live ? '#C084FC' : '#EF4444' }]} />
                  </Animated.View>
                  <Text color={live ? '#C084FC' : '#EF4444'} fontSize={rf(10)} fontWeight="800" letterSpacing={1.5}>
                    {live ? 'LIVE' : 'ENDED'}
                  </Text>
                </View>

                {/* Timer - Smaller */}
                <Text color="#FFFFFF" fontSize={rf(38)} fontWeight="900" style={{
                  fontVariant: ['tabular-nums'], letterSpacing: rs(2), marginTop: rp(10),
                }}>{durStr}</Text>

                {/* Drink Info - Compact Card */}
                {myDrinkInfo?.isReady && (
                  <View style={S.sessionDrinkInfoCompact}>
                    <Text fontSize={rs(18)}>{myDT?.emoji || '🥂'}</Text>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="600" marginLeft={rp(8)} numberOfLines={1}>
                      {myDT?.label || 'Drink'}{myDrinkInfo.brandName ? ` · ${myDrinkInfo.brandName}` : ''}
                    </Text>
                    <View style={S.sessionQtyBadge}>
                      <Text color="#C084FC" fontSize={rf(10)} fontWeight="800">x{myDrinkInfo.quantity}</Text>
                    </View>
                  </View>
                )}
              </View>

              {/* Center - Drink Counter Circle - Smaller & Responsive */}
              {live && (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', marginBottom: rp(16) }}>
                  <Animated.View
                    {...countPanResponder.panHandlers}
                    style={[S.sessionCounterCircleCompact, {
                      transform: [
                        { scale: countAnim },
                        { translateX: swipeX.interpolate({ inputRange: [-100, 0, 100], outputRange: [-rs(15), 0, rs(15)], extrapolate: 'clamp' }) },
                      ],
                    }]}
                  >
                    {/* Glow Ring */}
                    <Animated.View 
                      style={[
                        S.sessionGlowRingCompact,
                        {
                          opacity: glowAnim.interpolate({ inputRange: [0, 1], outputRange: [0.3, 0.6] }),
                        }
                      ]}
                    />
                    
                    <Text color="#FFFFFF" fontSize={rf(56)} fontWeight="900" style={{
                      lineHeight: rf(56), fontVariant: ['tabular-nums'],
                    }}>{drinkCount}</Text>
                    <Text color={drinkCount === 0 ? 'rgba(255,255,255,0.4)' : '#C084FC'} fontSize={rf(12)} fontWeight="700" marginTop={rp(6)} letterSpacing={1.2}>
                      {drinkCount === 1 ? 'DRINK' : 'DRINKS'}
                    </Text>
                    
                    {/* Swipe Indicators */}
                    <View style={S.sessionSwipeLCompact}><Text color="rgba(239,68,68,0.4)" fontSize={rf(24)} fontWeight="800">-</Text></View>
                    <View style={S.sessionSwipeRCompact}><Text color="rgba(34,197,94,0.4)" fontSize={rf(24)} fontWeight="800">+</Text></View>
                  </Animated.View>
                  
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="500" marginTop={rp(16)}>
                    Swipe to adjust
                  </Text>
                </View>
              )}

              {/* Bottom - Members Quick View - Compact */}
              <View style={S.sessionMembersSectionCompact}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(12) }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                    <Users size={rs(14)} color="#C084FC" />
                    <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700">Members</Text>
                  </View>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600">{members.length}</Text>
                </View>
                
                {/* Members Row - Horizontal Scroll - Smaller */}
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rp(10) }}>
                  {members.map((m, i) => {
                    const u = m.user || {};
                    const d = m.drinkSelection;
                    const di = d ? DRINK_TYPES.find(t => t.id === d.drinkType) : null;
                    const me = (u._id || m.user) === user?._id;
                    const col = AVATAR_COLORS[i % AVATAR_COLORS.length];
                    const name = me ? 'You' : `${u.firstName || ''}`.trim() || 'User';
                    
                    return (
                      <View key={u._id || i} style={S.sessionMemberCardCompact}>
                        <View style={[S.sessionMemberAvatarCompact, { borderColor: col.c, backgroundColor: col.bg }]}>
                          {u.profileImage ? (
                            <Image source={{ uri: u.profileImage }} style={{ width: '100%', height: '100%', borderRadius: rs(20) }} />
                          ) : (
                            <Text style={{ color: col.c, fontSize: rf(14), fontWeight: '800' }}>
                              {name.charAt(0).toUpperCase()}
                            </Text>
                          )}
                        </View>
                        <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="700" numberOfLines={1} marginTop={rp(6)} textAlign="center">
                          {name}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(3), marginTop: rp(3) }}>
                          <Text fontSize={rf(10)}>{di?.emoji || '❓'}</Text>
                          <Text color={di?.color || 'rgba(255,255,255,0.4)'} fontSize={rf(9)} fontWeight="600" numberOfLines={1}>
                            {d?.quantity || 0}
                          </Text>
                        </View>
                      </View>
                    );
                  })}
                </ScrollView>
              </View>

            </View>
          );
        })()}

        {/* CHAT TAB - MODERN MINIMALIST */}
        {tab === 'chat' && (
          <View style={{ flex: 1 }}>
            <FlatList
              ref={chatRef}
              data={msgs}
              keyExtractor={(item, i) => item._id || `${i}`}
              renderItem={({ item }) => (
                <Bubble msg={item} isMe={(item.sender?._id || item.sender) === user?._id} />
              )}
              contentContainerStyle={S.chatListModern}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              keyboardDismissMode="interactive"
              onContentSizeChange={() => chatRef.current?.scrollToEnd?.({ animated: false })}
              ListEmptyComponent={
                <View style={S.chatEmptyModern}>
                  <View style={S.chatEmptyIconModern}>
                    <MessageCircle size={rs(28)} color="rgba(255,255,255,0.3)" />
                  </View>
                  <Text color="rgba(255,255,255,0.8)" fontSize={rf(15)} fontWeight="700" marginTop={rp(12)}>No messages yet</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="500" marginTop={rp(4)}>Start the conversation</Text>
                </View>
              }
            />
            {/* Chat Input - Modern Minimalist */}
            <View style={[S.chatBarModern, {
              paddingBottom: kbHeight > 0 ? rp(8) : safeBottom + rp(10),
              marginBottom: kbHeight > 0 ? kbHeight : 0,
            }]}>
              <View style={S.chatInputWrapModern}>
                <TextInput
                  placeholder="Message..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  value={chatMsg}
                  onChangeText={setChatMsg}
                  style={S.chatInputModern}
                  onSubmitEditing={sendChat}
                  returnKeyType="send"
                  blurOnSubmit={false}
                />
              </View>
              {chatMsg.trim() ? (
                <TouchableOpacity activeOpacity={0.7} onPress={sendChat} disabled={sending}>
                  <View style={S.sendBtnModern}>
                    {sending ? <Spinner size="small" color="#FFFFFF" /> : <Send size={rs(16)} color="#FFFFFF" />}
                  </View>
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        )}

        {/* REQUESTS TAB */}
        {tab === 'req' && (
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.tabContent}>
            <View style={S.sectionTitle}>
              <View style={S.sectionTitleLeft}>
                <View style={S.sectionIconWrap}>
                  <UserPlus size={rs(13)} color="#C084FC" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" letterSpacing={-0.2}>Join Requests</Text>
                {pendReqs.length > 0 && (
                  <View style={S.countChip}>
                    <Text color="#C084FC" fontSize={rf(10.5)} fontWeight="800">{pendReqs.length}</Text>
                  </View>
                )}
              </View>
            </View>
            {pendReqs.length === 0 ? (
              <View style={S.emptyReqs}>
                <View style={S.emptyReqIcon}><UserPlus size={rs(32)} color="#C7C7CC" /></View>
                <Text color="rgba(255,255,255,0.7)" fontSize={rf(15)} fontWeight="700" marginTop={rp(16)} letterSpacing={-0.2}>No pending requests</Text>
                <Text color="#C7C7CC" fontSize={rf(12)} fontWeight="400" marginTop={rp(5)}>New requests will appear here</Text>
              </View>
            ) : pendReqs.map((r, i) => {
              const u = r.user || {};
              const [busy, setBusy] = useState(false);
              const handle = async (a) => {
                setBusy(true);
                try {
                  await api.handleJoinRequest(roomId, u._id, a);
                  showToast(a === 'accept' ? 'Accepted!' : 'Denied', a === 'accept' ? 'success' : 'info');
                  fetchRoom();
                } catch (e) { showToast(e.message, 'error'); }
                setBusy(false);
              };
              return (
                <View key={u._id || i} style={S.reqCard}>
                  <View style={S.reqAv}>
                    {u.profileImage ? (
                      <Image source={{ uri: u.profileImage }} style={{ width: '100%', height: '100%', borderRadius: rs(18) }} />
                    ) : (
                      <Text style={{ color: '#C084FC', fontSize: rf(17), fontWeight: '800' }}>{(u.firstName || 'U').charAt(0)}</Text>
                    )}
                  </View>
                  <View style={{ flex: 1, marginLeft: rp(14) }}>
                    <Text color="#FFFFFF" fontSize={rf(14.5)} fontWeight="700" letterSpacing={-0.2}>{u.firstName} {u.lastName}</Text>
                    {r.message ? (
                      <Text color="rgba(255,255,255,0.7)" fontSize={rf(11.5)} fontWeight="400" numberOfLines={1} marginTop={rp(4)}>{r.message}</Text>
                    ) : null}
                  </View>
                  {busy ? <Spinner size="small" color="#C084FC" /> : (
                    <View style={{ flexDirection: 'row', gap: rp(10) }}>
                      <TouchableOpacity onPress={() => handle('accept')}>
                        <View style={S.accBtn}><Check size={rs(16)} color="#FFFFFF" /></View>
                      </TouchableOpacity>
                      <TouchableOpacity onPress={() => handle('deny')}>
                        <View style={S.denBtn}><X size={rs(16)} color="#EF4444" /></View>
                      </TouchableOpacity>
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* BOTTOM ACTION BAR */}
      {tab !== 'chat' && (
        <View style={S.bottomBar}>
          {!live && !ended && isHost && (
            <TouchableOpacity activeOpacity={0.8} onPress={startSession}>
              <View style={S.actionBtn}>
                <Play size={rs(18)} color="#FFFFFF" />
                <Text color="#FFFFFF" fontSize={rf(15.5)} fontWeight="800" letterSpacing={0.2}>Start Session</Text>
                <View style={S.readyChip}>
                  <Text color="rgba(255,255,255,0.8)" fontSize={rf(10.5)} fontWeight="700">{readyCnt}/{members.length}</Text>
                </View>
              </View>
            </TouchableOpacity>
          )}
          {live && isHost && (
            <TouchableOpacity activeOpacity={0.8} onPress={endSession}>
              <View style={[S.actionBtn, S.endBtn]}>
                <StopCircle size={rs(18)} color="#FFFFFF" />
                <Text color="#FFFFFF" fontSize={rf(15.5)} fontWeight="800" letterSpacing={0.2}>End Session</Text>
              </View>
            </TouchableOpacity>
          )}
          {!isHost && !live && !ended && (
            <View style={S.waitBar}>
              <Animated.View style={{
                transform: [{ rotate: pulseAnim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }],
              }}>
                <Timer size={rs(16)} color="#C084FC" />
              </Animated.View>
              <Text color="#C084FC" fontSize={rf(13.5)} fontWeight="700">Waiting for host to start...</Text>
            </View>
          )}
          {ended && (
            <View style={S.endedBar}>
              <PartyPopper size={rs(16)} color="#C084FC" />
              <Text color="#C084FC" fontSize={rf(13.5)} fontWeight="700">Session completed!</Text>
            </View>
          )}
        </View>
      )}
    </View>
  );
}

/* ═══════════════════════════════════════
   ═══  STYLES  ═══
   ═══════════════════════════════════════ */
const S = StyleSheet.create({
  root: { flex: 1, overflow: 'hidden' },

  /* Loading */
  loadWrap: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  loadCircle: {
    width: rs(96), height: rs(96), borderRadius: rs(48),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
  },

  /* Header - Modern Minimalist */
  hdrModern: {
    height: rs(56) + safeTop,
    paddingTop: safeTop,
    paddingBottom: rp(10),
    paddingHorizontal: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  backBtnModern: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(40,30,60,0.9)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  iconBtnModern: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(40,30,60,0.9)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  liveBadgeModern: {
    flexDirection: 'row', alignItems: 'center', gap: rp(5),
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderRadius: rs(12), paddingHorizontal: rp(8), paddingVertical: rp(3),
    marginLeft: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.25)',
  },
  liveDotModern: { width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: '#C084FC' },

  /* Header */
  hdr: {
    height: rs(60) + safeTop,
    paddingTop: safeTop,
    paddingBottom: rp(12),
    paddingHorizontal: rp(18),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    backgroundColor: 'transparent',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(192,132,252,0.15)',
    backdropFilter: 'blur(20px)',
  },
  backBtn: {
    width: rs(42), height: rs(48), borderRadius: rs(18),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  hdrCenter: { flex: 1 },
  hdrMeta: { flexDirection: 'row', alignItems: 'center', gap: rp(9), marginTop: rp(4) },
  liveBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(7),
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderRadius: rs(20), paddingHorizontal: rp(20), paddingVertical: rp(5),
    marginLeft: rp(6), borderWidth: 1.5, borderColor: 'rgba(34,197,94,0.25)',
  },
  liveDotTiny: { width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: '#C084FC' },
  shareBtn: {
    width: rs(42), height: rs(48), borderRadius: rs(18),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  menuBtn: {
    width: rs(42), height: rs(48), borderRadius: rs(18),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },

  /* Tabs - Modern Minimalist */
  tabContainerModern: {
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  tabRowModern: {
    flexDirection: 'row',
    paddingHorizontal: rp(16),
    paddingVertical: rp(10),
    gap: rp(8),
  },
  tabPillModern: {
    height: rs(40),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: rp(6),
    paddingHorizontal: rp(14),
    paddingVertical: rp(8),
    backgroundColor: 'transparent',
  },
  tabPillOnModern: {
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  tabBadgeModern: {
    minWidth: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    paddingHorizontal: rp(5),
    backgroundColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Menu */
  menuOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, zIndex: 200,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  menu: {
    position: 'absolute', top: safeTop + rs(68), right: rp(16), zIndex: 201,
    backgroundColor: 'rgba(45,27,61,0.98)', borderRadius: rs(20),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
    padding: rp(10), minWidth: rs(260),
  },
  menuHeader: {
    paddingHorizontal: rp(20), paddingTop: rp(14), paddingBottom: rp(8),
    backdropFilter: 'blur(20px)',
  },
  menuItem: {
    flexDirection: 'row', alignItems: 'center', gap: rp(14),
    paddingHorizontal: rp(18), paddingVertical: rp(18), borderRadius: rs(20),
  },
  menuIconWrap: {
    width: rs(40), height: rs(46), borderRadius: rs(20),
    alignItems: 'center', justifyContent: 'center',
  },
  codePill: {
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(10),
    paddingHorizontal: rp(20), paddingVertical: rp(6),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.20)',
  },
  menuDivider: {
    height: 1, backgroundColor: 'rgba(192,132,252,0.15)',
    marginVertical: rp(10), marginHorizontal: rp(14),
  },

  /* Tabs */
  tabContainer: {
    backgroundColor: 'rgba(30,22,48,0.95)',
    borderBottomWidth: 2, 
    borderBottomColor: 'rgba(192,132,252,0.2)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.15,
    shadowRadius: rs(12),
    elevation: 6,
  },
  tabRow: {
    flexDirection: 'row', 
    paddingHorizontal: rp(16),
    paddingVertical: rp(12), 
    gap: rp(10),
  },
  tabPill: {
    height: rs(44), 
    borderRadius: rs(14),
    alignItems: 'center', 
    justifyContent: 'center',
    flexDirection: 'row', 
    gap: rp(7),
    paddingHorizontal: rp(16), 
    paddingVertical: rp(10),
    backgroundColor: 'rgba(40,30,60,0.8)',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.2)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.1,
    shadowRadius: rs(6),
    elevation: 3,
  },
  tabPillOn: {
    backgroundColor: 'rgba(192,132,252,0.25)',
    borderColor: 'rgba(192,132,252,0.5)',
    shadowOpacity: 0.3,
    elevation: 5,
  },
  tabBadge: {
    minWidth: rs(20), 
    height: rs(20), 
    borderRadius: rs(10),
    paddingHorizontal: rp(6), 
    backgroundColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.3)',
  },
  tabBadgeOn: { 
    backgroundColor: 'rgba(192,132,252,0.4)', 
    borderColor: 'rgba(192,132,252,0.6)',
  },

  /* Tab Content */
  tabContent: {
    paddingHorizontal: rp(16), 
    paddingTop: rp(14),
    paddingBottom: safeBottom + rs(100),
  },

  /* Room Info Card */
  roomInfoCard: {
    backgroundColor: 'rgba(40,30,60,0.8)',
    paddingVertical: rp(14), 
    paddingHorizontal: rp(16),
    marginBottom: rp(12),
    borderRadius: rs(16),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  roomInfoIcon: {
    width: rs(48), 
    height: rs(48), 
    borderRadius: rs(16),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.3)',
  },
  joinCodePill: {
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: rp(5),
    backgroundColor: 'rgba(192,132,252,0.15)', 
    borderRadius: rs(12),
    paddingHorizontal: rp(12), 
    paddingVertical: rp(5),
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.3)',
  },

  /* Drink CTA */
  drinkCTA: {
    flexDirection: 'row', 
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.8)', 
    borderRadius: rs(16),
    height: rs(72),
    paddingHorizontal: rp(14),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.3)',
    marginBottom: rp(12),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  drinkCTAIcon: {
    width: rs(56), 
    height: rs(56), 
    borderRadius: rs(16),
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.3)',
    alignItems: 'center', 
    justifyContent: 'center',
  },
  drinkCTAArrow: {
    width: rs(40), 
    height: rs(40), 
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.35)',
  },

  /* Progress */
  progressCard: {
    backgroundColor: 'rgba(40,30,60,0.8)',
    paddingVertical: rp(16), 
    paddingHorizontal: rp(14),
    marginBottom: rp(12),
    borderRadius: rs(16),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  progressTop: {
    flexDirection: 'row', 
    alignItems: 'center',
    justifyContent: 'space-between', 
    marginBottom: rp(12),
  },
  progressIconWrap: {
    width: rs(28), 
    height: rs(28), 
    borderRadius: rs(10),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.3)',
  },
  progressCountBadge: {
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderRadius: rs(12), 
    paddingHorizontal: rp(12), 
    paddingVertical: rp(5),
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.3)',
  },
  progressBg: {
    height: rs(8), 
    borderRadius: rs(4),
    backgroundColor: 'rgba(0,0,0,0.2)', 
    overflow: 'hidden',
    borderWidth: 1, 
    borderColor: 'rgba(192,132,252,0.2)',
  },
  progressFill: {
    height: '100%', 
    borderRadius: rs(4),
    backgroundColor: '#C084FC',
  },
  progressDots: {
    flexDirection: 'row', 
    gap: rp(6),
    marginTop: rp(10), 
    justifyContent: 'center',
  },
  progressDot: {
    width: rs(10), 
    height: rs(10), 
    borderRadius: rs(5),
    backgroundColor: 'rgba(255,255,255,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  progressDotReady: { 
    backgroundColor: '#C084FC', 
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.5)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 4,
  },

  /* Section Title */
  sectionTitle: {
    flexDirection: 'row', 
    alignItems: 'center',
    justifyContent: 'space-between', 
    marginBottom: rp(12),
    paddingVertical: rp(4),
  },
  sectionTitleLeft: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: rp(10) 
  },
  sectionIconWrap: {
    width: rs(32), 
    height: rs(32), 
    borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.3)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.2,
    shadowRadius: rs(6),
    elevation: 3,
  },
  countChip: {
    backgroundColor: 'rgba(192,132,252,0.15)', 
    borderRadius: rs(10),
    paddingHorizontal: rp(10), 
    paddingVertical: rp(4),
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.3)',
  },

  /* Member Cards */
  mCard: {
    flexDirection: 'row', 
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.8)', 
    borderRadius: rs(16), 
    paddingHorizontal: rp(14), 
    paddingVertical: rp(12),
    marginBottom: rp(10),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  mCardMe: {
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.4)',
    backgroundColor: 'rgba(192,132,252,0.12)',
    shadowOpacity: 0.3,
  },
  mAvatar: {
    width: rs(52), 
    height: rs(52), 
    borderRadius: rs(16),
    borderWidth: 2.5, 
    alignItems: 'center', 
    justifyContent: 'center',
    overflow: 'hidden',
  },
  mAvatarImg: { 
    width: '100%', 
    height: '100%', 
    borderRadius: rs(16) 
  },
  crownBadge: {
    position: 'absolute', 
    top: -rp(5), 
    right: -rp(5),
    width: rs(22), 
    height: rs(22), 
    borderRadius: rs(11),
    backgroundColor: '#C084FC', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2.5, 
    borderColor: '#231A38',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.6,
    shadowRadius: 6,
  },
  hostTag: {
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: rp(4),
    backgroundColor: 'rgba(192,132,252,0.2)', 
    borderRadius: rs(10),
    paddingHorizontal: rp(8), 
    paddingVertical: rp(4),
    borderWidth: 1.5, 
    borderColor: 'rgba(192,132,252,0.35)',
  },
  statusDot: {
    width: rs(38), height: rs(50), borderRadius: rs(20),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.2)',
  },
  statusDotReady: {
    backgroundColor: 'rgba(34,197,94,0.15)',
    borderColor: 'rgba(34,197,94,0.35)',
  },
  kickBtn: {
    width: rs(38), height: rs(50), borderRadius: rs(20),
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.20)',
  },
  emptySlot: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: rs(20), borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.20)', borderStyle: 'dashed',
    padding: rp(16), marginBottom: rp(16),
    backgroundColor: 'rgba(192,132,252,0.06)',
  },
  emptyAv: {
    width: rs(62), height: rs(62), borderRadius: rs(20),
    borderWidth: 2, borderColor: 'rgba(192,132,252,0.20)', borderStyle: 'dashed',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Safety */
  safetyCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(192,132,252,0.10)', borderRadius: rs(18),
    padding: rp(20), marginTop: rp(12), gap: rp(16),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.28)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  safetyIconWrap: {
    width: rs(42), height: rs(48), borderRadius: rs(13),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
  },

  /* Session Timer */
  timerCard: {
    alignItems: 'center',
    backgroundColor: 'rgba(192,132,252,0.08)', borderRadius: rs(18), paddingHorizontal: rp(20), paddingVertical: rp(24),
    marginBottom: rp(20),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.20)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  timerStatusRow: { flexDirection: 'row', alignItems: 'center', gap: rp(10), marginBottom: rp(16) },
  timerStatusDot: { width: rs(14), height: rs(14), borderRadius: rs(7) },
  timerMeta: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8), marginTop: rp(12),
    backgroundColor: 'rgba(192,132,252,0.10)', borderRadius: rs(20),
    paddingHorizontal: rp(18), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.15)',
  },

  /* Session Drink */
  sessionDrinkCard: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(192,132,252,0.10)', borderRadius: rs(18), paddingHorizontal: rp(18), paddingVertical: rp(16),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.30)',
    marginBottom: rp(18), gap: rp(16),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 10,
    elevation: 4,
  },
  sessionDrinkEmoji: {
    width: rs(62), height: rs(62), borderRadius: rs(18),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
  },
  qtyBox: {
    alignItems: 'center',
    backgroundColor: 'rgba(192,132,252,0.15)', borderRadius: rs(18),
    paddingHorizontal: rp(18), paddingVertical: rp(16),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
  },

  /* Counter */
  counterSection: {
    alignItems: 'center', marginTop: rp(24), marginBottom: rp(20),
    backgroundColor: 'rgba(192,132,252,0.08)', borderRadius: rs(18), paddingHorizontal: rp(20), paddingVertical: rp(24),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.20)',
  },
  counterWrap: {
    width: rs(200), height: rs(200),
    alignItems: 'center', justifyContent: 'center',
  },
  counterCircle: {
    width: rs(130), height: rs(130), borderRadius: rs(65),
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderWidth: 2.5, borderColor: 'rgba(192,132,252,0.30)',
    alignItems: 'center', justifyContent: 'center',
  },
  swipeL: { position: 'absolute', left: rp(16), top: '38%' },
  swipeR: { position: 'absolute', right: rp(16), top: '38%' },
  levelRow: {
    flexDirection: 'row', gap: rp(10), marginTop: rp(24),
    flexWrap: 'wrap', justifyContent: 'center',
  },
  levelPill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    borderRadius: rs(24), paddingHorizontal: rp(20), paddingVertical: rp(18),
    backgroundColor: 'rgba(40,30,60,0.7)',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.2)',
  },

  /* Session member row */
  sRow: {
    flexDirection: 'row', 
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.8)', 
    borderRadius: rs(16), 
    paddingHorizontal: rp(14), 
    paddingVertical: rp(12),
    marginBottom: rp(10),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.15,
    shadowRadius: rs(6),
    elevation: 4,
  },
  sAv: {
    width: rs(44), 
    height: rs(44), 
    borderRadius: rs(14),
    borderWidth: 2, 
    alignItems: 'center', 
    justifyContent: 'center',
    overflow: 'hidden',
  },
  sfBtn: {
    width: rs(38), 
    height: rs(38), 
    borderRadius: rs(12),
    backgroundColor: 'rgba(40,30,60,0.9)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
  },

  /* Chat - Modern Minimalist */
  bblModern: {
    maxWidth: wp(75), borderRadius: rs(16),
    paddingHorizontal: rp(14), paddingVertical: rp(10),
  },
  bblMeModern: {
    backgroundColor: '#C084FC',
    borderBottomRightRadius: rs(4),
  },
  bblOtherModern: {
    backgroundColor: 'rgba(40,30,60,0.9)',
    borderBottomLeftRadius: rs(4),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  sysMsgModern: {
    alignSelf: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: rs(12),
    paddingHorizontal: rp(14), paddingVertical: rp(8), marginVertical: rp(10),
  },
  cheersMsgModern: { alignSelf: 'center', alignItems: 'center', marginVertical: rp(14) },
  chatListModern: {
    paddingHorizontal: rp(16), paddingTop: rp(12),
    paddingBottom: rp(10), flexGrow: 1,
  },
  chatEmptyModern: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: hp(10) },
  chatEmptyIconModern: {
    width: rs(64), height: rs(64), borderRadius: rs(20),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chatBarModern: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    paddingHorizontal: rp(16), paddingTop: rp(12),
    paddingBottom: safeBottom + rp(12),
    backgroundColor: 'transparent',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  chatInputWrapModern: {
    flex: 1, height: rs(44), borderRadius: rs(14),
    backgroundColor: 'rgba(40,30,60,0.9)',
    paddingHorizontal: rp(14), justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  chatInputModern: { color: '#FFFFFF', fontSize: rf(14), fontWeight: '400' },
  sendBtnModern: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    backgroundColor: '#C084FC',
    alignItems: 'center', justifyContent: 'center',
  },
  micBtnModern: {
    width: rs(44), height: rs(44), borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.25)',
  },

  /* Chat */
  bbl: {
    maxWidth: wp(78), borderRadius: rs(20),
    paddingHorizontal: rp(20), paddingVertical: rp(16),
  },
  bblMe: {
    backgroundColor: '#C084FC',
    borderBottomRightRadius: rs(5),
  },
  bblOther: {
    backgroundColor: 'rgba(40,30,60,0.8)',
    borderBottomLeftRadius: rs(5),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
  },
  sysMsg: {
    alignSelf: 'center',
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(20),
    paddingHorizontal: rp(20), paddingVertical: rp(18), marginVertical: rp(12),
    borderWidth: 1, borderColor: 'rgba(192,132,252,0.20)',
  },
  cheersMsg: { alignSelf: 'center', alignItems: 'center', marginVertical: rp(16) },
  chatList: {
    paddingHorizontal: rp(20), paddingTop: rp(16),
    paddingBottom: rp(12), flexGrow: 1,
  },
  chatEmpty: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chatEmptyIcon: {
    width: rs(80), height: rs(80), borderRadius: rs(24),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  chatBar: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12),
    paddingHorizontal: rp(18), paddingTop: rp(14),
    paddingBottom: safeBottom + rp(14),
    backgroundColor: 'transparent',
    borderTopWidth: 1.5, borderTopColor: 'rgba(192,132,252,0.12)',
  },
  chatInputWrap: {
    flex: 1, height: rs(50), borderRadius: rs(20),
    backgroundColor: 'rgba(40,30,60,0.8)',
    paddingHorizontal: rp(18), justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.2)',
  },
  chatInput: { color: '#FFFFFF', fontSize: rf(15), fontWeight: '400' },
  sendBtn: {
    width: rs(50), height: rs(50), borderRadius: rs(20),
    backgroundColor: '#C084FC',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.4)',
  },
  micBtn: {
    width: rs(50), height: rs(50), borderRadius: rs(20),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.20)',
  },

  /* Recording */
  recBar: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(14) },
  recCancelBtn: {
    width: rs(50), height: rs(50), borderRadius: rs(20),
    backgroundColor: 'rgba(239,68,68,0.15)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.25)',
  },
  recInfo: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(12) },
  recDot: { width: rs(14), height: rs(14), borderRadius: rs(7), backgroundColor: '#EF4444' },
  recSendBtn: {
    width: rs(50), height: rs(50), borderRadius: rs(20),
    backgroundColor: '#C084FC',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.4)',
  },

  /* Requests */
  emptyReqs: { alignItems: 'center', paddingTop: hp(10) },
  emptyReqIcon: {
    width: rs(84), height: rs(84), borderRadius: rs(26),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)',
  },
  reqCard: {
    flexDirection: 'row', 
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.8)', 
    borderRadius: rs(16), 
    paddingHorizontal: rp(14), 
    paddingVertical: rp(12),
    marginBottom: rp(10),
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.25)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  reqAv: {
    width: rs(48), 
    height: rs(48), 
    borderRadius: rs(16),
    backgroundColor: 'rgba(192,132,252,0.15)',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.3)',
    alignItems: 'center', 
    justifyContent: 'center', 
    overflow: 'hidden',
  },
  accBtn: {
    width: rs(44), 
    height: rs(44), 
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.3)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2, 
    borderColor: 'rgba(192,132,252,0.5)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(2) },
    shadowOpacity: 0.3,
    shadowRadius: rs(6),
    elevation: 4,
  },
  denBtn: {
    width: rs(48), height: rs(48), borderRadius: rs(18),
    backgroundColor: 'rgba(239,68,68,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.20)',
  },

  /* Bottom Bar */
  bottomBar: {
    paddingHorizontal: rp(18), paddingTop: rp(18),
    paddingBottom: safeBottom + rp(22),
    backgroundColor: 'transparent',
    borderTopWidth: 1.5, borderTopColor: 'rgba(192,132,252,0.12)',
  },
  actionBtn: {
    height: rs(62), borderRadius: rs(18), backgroundColor: '#C084FC',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(14),
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.5)',
  },
  endBtn: { backgroundColor: '#EF4444', borderColor: 'rgba(255,107,107,0.5)' },
  readyChip: {
    backgroundColor: 'rgba(0,0,0,0.18)', borderRadius: rs(20),
    paddingHorizontal: rp(18), paddingVertical: rp(6),
    borderWidth: 1, borderColor: 'rgba(0,0,0,0.2)',
  },
  waitBar: {
    height: rs(62), borderRadius: rs(18),
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderWidth: 1.5, borderColor: 'rgba(192,132,252,0.25)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(14),
  },
  endedBar: {
    height: rs(62), borderRadius: rs(18),
    backgroundColor: 'rgba(34,197,94,0.12)',
    borderWidth: 1.5, borderColor: 'rgba(34,197,94,0.25)',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(14),
  },

  /* New Session Tab Styles - Non-Scrollable */
  sessionLiveBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.15)',
    paddingHorizontal: rp(14),
    paddingVertical: rp(6),
    borderRadius: rs(20),
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  sessionLiveDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
  },
  sessionDrinkInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.8)',
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    borderRadius: rs(20),
    marginTop: rp(12),
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  sessionDrinkInfoCompact: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.9)',
    paddingHorizontal: rp(14),
    paddingVertical: rp(8),
    borderRadius: rs(16),
    marginTop: rp(10),
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.25)',
    gap: rp(6),
    maxWidth: wp(85),
  },
  sessionQtyBadge: {
    backgroundColor: 'rgba(192,132,252,0.2)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(10),
    marginLeft: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  sessionCounterCircle: {
    width: rs(220),
    height: rs(220),
    borderRadius: rs(110),
    backgroundColor: 'rgba(40,30,60,0.9)',
    borderWidth: 3,
    borderColor: 'rgba(192,132,252,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(8) },
    shadowOpacity: 0.4,
    shadowRadius: rs(24),
    elevation: 12,
  },
  sessionCounterCircleCompact: {
    width: rs(180),
    height: rs(180),
    borderRadius: rs(90),
    backgroundColor: 'rgba(40,30,60,0.95)',
    borderWidth: 3,
    borderColor: 'rgba(192,132,252,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.4,
    shadowRadius: rs(20),
    elevation: 10,
  },
  sessionGlowRing: {
    position: 'absolute',
    width: rs(240),
    height: rs(240),
    borderRadius: rs(120),
    backgroundColor: 'transparent',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: rs(40),
    elevation: 20,
  },
  sessionGlowRingCompact: {
    position: 'absolute',
    width: rs(200),
    height: rs(200),
    borderRadius: rs(100),
    backgroundColor: 'transparent',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: rs(30),
    elevation: 15,
  },
  sessionSwipeL: {
    position: 'absolute',
    left: rp(20),
  },
  sessionSwipeR: {
    position: 'absolute',
    right: rp(20),
  },
  sessionSwipeLCompact: {
    position: 'absolute',
    left: rp(16),
  },
  sessionSwipeRCompact: {
    position: 'absolute',
    right: rp(16),
  },
  sessionMembersSection: {
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(20),
    padding: rp(16),
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  sessionMembersSectionCompact: {
    backgroundColor: 'rgba(40,30,60,0.8)',
    borderRadius: rs(16),
    padding: rp(12),
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.25)',
  },
  sessionMemberCard: {
    alignItems: 'center',
    width: rs(80),
  },
  sessionMemberCardCompact: {
    alignItems: 'center',
    width: rs(64),
  },
  sessionMemberAvatar: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },
  sessionMemberAvatarCompact: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(22),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  /* Modern Lobby Tab Styles */
  roomHeaderModern: {
    marginBottom: rp(16),
  },
  joinCodeModern: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(192,132,252,0.15)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  drinkCardModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.9)',
    borderRadius: rs(16),
    padding: rp(14),
    marginBottom: rp(12),
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.25)',
    gap: rp(12),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.2,
    shadowRadius: rs(8),
    elevation: 5,
  },
  drinkIconModern: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.3)',
  },
  qtyBadgeModern: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.4)',
  },
  progressModern: {
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(14),
    padding: rp(12),
    marginBottom: rp(16),
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  progressBarModern: {
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: 'rgba(0,0,0,0.3)',
    overflow: 'hidden',
  },
  progressFillModern: {
    height: '100%',
    backgroundColor: '#C084FC',
    borderRadius: rs(3),
  },
  memberCardModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(14),
    padding: rp(10),
    marginBottom: rp(8),
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    gap: rp(10),
  },
  memberCardModernMe: {
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderColor: 'rgba(192,132,252,0.3)',
    borderWidth: 2,
  },
  avatarModern: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    overflow: 'hidden',
  },
  crownBadgeModern: {
    position: 'absolute',
    top: -rp(3),
    right: -rp(3),
    width: rs(16),
    height: rs(16),
    borderRadius: rs(8),
    backgroundColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#231A38',
  },
  hostBadgeModern: {
    backgroundColor: 'rgba(192,132,252,0.2)',
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderRadius: rs(6),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.4)',
  },
  emptySlotModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.3)',
    borderRadius: rs(14),
    padding: rp(10),
    marginBottom: rp(8),
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
    borderStyle: 'dashed',
    gap: rp(10),
  },
  emptyAvatarModern: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(192,132,252,0.06)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    borderStyle: 'dashed',
  },
  safetyNoteModern: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderRadius: rs(12),
    padding: rp(12),
    marginTop: rp(16),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
    gap: rp(10),
  },
});
