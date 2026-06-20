import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import {
  Platform, Image, ImageBackground, Modal, TouchableOpacity, View,
  FlatList, TextInput, StyleSheet, KeyboardAvoidingView, Animated,
  ActivityIndicator, Pressable, Alert, PanResponder, ScrollView, Dimensions,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Send, Phone, Video, Check, CheckCheck,
  Camera, Paperclip, X, Film, Mic, Image as ImageIcon, StopCircle,
  Play, Pause, User as UserIcon, Edit3, Trash2, Reply,
  MoreVertical, Info, BellOff, Bell, Search as SearchIcon,
  Pin, PinOff, Clock, Star, Forward, AlertTriangle, Ban, Download, MoreHorizontal,
  Copy, Languages,
} from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';
import { Audio, Video as ExpoVideo, ResizeMode } from 'expo-av';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';
import { downloadAndSave, getCachedUri } from '../utils/mediaDownload';
import Svg, { Circle as SvgCircle } from 'react-native-svg';

import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import FriendInfoScreen from './FriendInfoScreen';
import MessageInfoScreen from './MessageInfoScreen';
import GroupInfoScreen from './GroupInfoScreen';

const MAX_BUBBLE = wp(75);

// Categorized emoji set for the full reaction keyboard
const EMOJI_GROUPS = [
  { label: 'Smileys',  emojis: ['😀','😃','😄','😁','😆','😅','😂','🤣','😊','😇','🙂','🙃','😉','😌','😍','🥰','😘','😗','😙','😚','😋','😛','😝','😜','🤪','🤨','🧐','🤓','😎','🥸','🤩','🥳','😏','😒','😞','😔','😟','😕','🙁','☹️','😣','😖','😫','😩','🥺','😢','😭','😤','😠','😡','🤬'] },
  { label: 'Hearts',   emojis: ['❤️','🧡','💛','💚','💙','💜','🤎','🖤','🤍','💔','❣️','💕','💞','💓','💗','💖','💘','💝','💟'] },
  { label: 'Hand',     emojis: ['👍','👎','👌','🤌','🤏','✌️','🤞','🤟','🤘','🤙','👈','👉','👆','🖕','👇','☝️','👋','🤚','🖐️','✋','🖖','👏','🙌','🙏','💪','🫶'] },
  { label: 'Animals',  emojis: ['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🐤'] },
  { label: 'Food',     emojis: ['🍎','🍐','🍊','🍋','🍌','🍉','🍇','🍓','🥑','🍔','🍟','🍕','🌭','🥪','🌮','🍿','🍩','🍪','🎂','🍰','🍷','🍸','🍹','🍺','🥃','🥂','🍻','☕','🧋'] },
  { label: 'Activity', emojis: ['⚽','🏀','🏈','⚾','🎾','🎱','🏓','🏸','🥊','🎳','🥁','🎸','🎺','🎮','🎲','🎯','🎤','🎧','🎬'] },
  { label: 'Objects',  emojis: ['💡','🔥','💧','✨','⭐','🌟','💫','🎉','🎊','🎁','🏆','🥇','🥈','🥉','🎖️','💎','🔔','📌','📍'] },
  { label: 'Symbols',  emojis: ['❌','✅','⚠️','🚫','💯','💥','💢','💨','💭','🗯️','🚀','🌈','☀️','⛅','🌙','⭐','💤'] },
];

/* ═══ Attachment Menu Modal ═══ */
function AttachmentMenu({ visible, onClose, onSelectPhoto, onSelectVideo, onSelectCamera }) {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.spring(slideAnim, {
          toValue: 1,
          useNativeDriver: true,
          tension: 50,
          friction: 8,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.parallel([
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 0,
          duration: 200,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [visible]);

  if (!visible) return null;

  const translateY = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [400, 0],
  });

  const scale = slideAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.9, 1],
  });

  const tile = (Icon, label, onPress, key) => (
    <TouchableOpacity
      key={key}
      activeOpacity={0.85}
      onPress={() => { onClose(); onPress(); }}
      style={{ flex: 1, alignItems: 'center', paddingVertical: rp(10) }}
    >
      <View style={{
        width: rs(56), height: rs(56), borderRadius: rs(18),
        backgroundColor: 'rgba(255,159,67,0.14)',
        borderWidth: 1, borderColor: 'rgba(255,159,67,0.28)',
        alignItems: 'center', justifyContent: 'center',
        marginBottom: rp(8),
      }}>
        <Icon size={rs(24)} color="#FF5C00" strokeWidth={2.4} />
      </View>
      <Text color="#FFFFFF" fontSize={rf(12.5)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 0.2 }}>
        {label}
      </Text>
    </TouchableOpacity>
  );

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', opacity: fadeAnim }}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={onClose}
          style={{ flex: 1, justifyContent: 'flex-end' }}
        >
          <Animated.View
            // Stop tap propagation so taps inside the sheet don't close it
            onStartShouldSetResponder={() => true}
            style={{
              transform: [{ translateY }, { scale }],
              backgroundColor: '#111111',
              borderTopLeftRadius: rs(24),
              borderTopRightRadius: rs(24),
              paddingTop: rp(8),
              paddingBottom: safeBottom,
              borderTopWidth: 1,
              borderColor: 'rgba(255,255,255,0.08)',
            }}
          >
            {/* Drag handle */}
            <View style={{ alignItems: 'center', paddingVertical: rp(8) }}>
              <View style={{ width: rs(36), height: rs(4), borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.22)' }} />
            </View>

            {/* Three minimal tile row */}
            <View style={{ flexDirection: 'row', paddingHorizontal: rp(8), paddingBottom: rp(8) }}>
              {tile(Camera,    'Camera', onSelectCamera, 'cam')}
              {tile(ImageIcon, 'Photo',  onSelectPhoto,  'pho')}
              {tile(Film,      'Video',  onSelectVideo,  'vid')}
            </View>
          </Animated.View>
        </TouchableOpacity>
      </Animated.View>
    </Modal>
  );
}

/* ═══ Avatar Component ═══ */
/* ═══ Voice Message Player ═══ */
function VoicePlayer({ uri, duration, fromMe }) {
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [position, setPosition] = useState(0);
  const [loading, setLoading] = useState(false);
  const totalMs = (duration || 0) * 1000;

  // Clean up on unmount
  useEffect(() => () => { sound?.unloadAsync?.().catch(() => {}); }, [sound]);

  const togglePlay = async () => {
    try {
      if (!sound) {
        setLoading(true);
        // Configure audio mode so playback works through speaker
        await Audio.setAudioModeAsync({
          allowsRecordingIOS: false,
          playsInSilentModeIOS: true,
          staysActiveInBackground: false,
          shouldDuckAndroid: true,
        });
        const { sound: s } = await Audio.Sound.createAsync(
          { uri },
          { shouldPlay: true, progressUpdateIntervalMillis: 100 },
          (status) => {
            if (status.isLoaded) {
              setPosition(status.positionMillis || 0);
              setIsPlaying(status.isPlaying);
              if (status.didJustFinish) {
                setIsPlaying(false);
                setPosition(0);
                s.setPositionAsync(0).catch(() => {});
              }
            }
          }
        );
        setSound(s);
        setLoading(false);
        return;
      }
      if (isPlaying) {
        await sound.pauseAsync();
      } else {
        // If finished, restart from zero
        if (position >= totalMs - 100 && totalMs > 0) {
          await sound.setPositionAsync(0);
        }
        await sound.playAsync();
      }
    } catch (err) {
      setLoading(false);
      console.warn('[VoicePlayer] error:', err?.message);
    }
  };

  const progress = totalMs > 0 ? Math.min(position / totalMs, 1) : 0;
  const remaining = Math.max(0, Math.ceil((totalMs - position) / 1000));
  const displaySecs = isPlaying || position > 0 ? remaining : (duration || 0);

  const iconColor = fromMe ? '#FFFFFF' : '#FF5C00';
  const btnBg = fromMe ? 'rgba(255,255,255,0.2)' : 'rgba(255,159,67,0.2)';
  const trackBg = fromMe ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)';
  const fillBg = fromMe ? '#FFFFFF' : '#FF5C00';

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), minWidth: wp(45), maxWidth: wp(55) }}>
      <TouchableOpacity onPress={togglePlay} activeOpacity={0.7}
        style={{ width: rs(38), height: rs(38), borderRadius: rs(19), backgroundColor: btnBg, alignItems: 'center', justifyContent: 'center' }}>
        {loading ? (
          <Spinner size="small" color={iconColor} />
        ) : isPlaying ? (
          <Pause size={rs(18)} color={iconColor} fill={iconColor} />
        ) : (
          <Play size={rs(18)} color={iconColor} fill={iconColor} style={{ marginLeft: 2 }} />
        )}
      </TouchableOpacity>
      <View style={{ flex: 1 }}>
        {/* Waveform-style progress bar */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 2, height: rs(24) }}>
          {Array.from({ length: 24 }).map((_, i) => {
            const barHeight = 4 + ((i * 37) % 16); // pseudo-random heights
            const filled = i / 24 <= progress;
            return (
              <View key={i} style={{
                width: 2, height: barHeight,
                borderRadius: 1,
                backgroundColor: filled ? fillBg : trackBg,
              }} />
            );
          })}
        </View>
        <Text color={fromMe ? 'rgba(255,255,255,0.75)' : 'rgba(255,255,255,0.5)'}
          fontSize={rf(10)} style={{ fontFamily: F.medium, marginTop: rp(2) }}>
          {displaySecs}s
        </Text>
      </View>
    </View>
  );
}

/* ═══ Circular SVG download-progress ring ═══ */
function CircleProgress({ progress = 0, size = 52, color = '#FFFFFF', trackColor = 'rgba(255,255,255,0.25)' }) {
  const strokeWidth = 3.5;
  const r = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * r;
  const offset = circumference * (1 - Math.min(Math.max(progress, 0), 1));
  const cx = size / 2;
  const cy = size / 2;
  return (
    <Svg width={size} height={size}>
      {/* Track */}
      <SvgCircle cx={cx} cy={cy} r={r} stroke={trackColor} strokeWidth={strokeWidth} fill="none" />
      {/* Progress arc — rotated so it starts at the top */}
      <SvgCircle
        cx={cx} cy={cy} r={r}
        stroke={color}
        strokeWidth={strokeWidth}
        fill="none"
        strokeDasharray={`${circumference} ${circumference}`}
        strokeDashoffset={offset}
        strokeLinecap="round"
        rotation="-90"
        origin={`${cx}, ${cy}`}
      />
    </Svg>
  );
}

/* ═══ Animated 3-dot typing indicator ═══ */
function TypingDots({ color = '#FFFFFF' }) {
  const dot1 = useRef(new Animated.Value(0)).current;
  const dot2 = useRef(new Animated.Value(0)).current;
  const dot3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const make = (val, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(val, { toValue: 1, duration: 380, useNativeDriver: true }),
          Animated.timing(val, { toValue: 0, duration: 380, useNativeDriver: true }),
          Animated.delay(380 - delay),
        ])
      );
    const a1 = make(dot1, 0);
    const a2 = make(dot2, 140);
    const a3 = make(dot3, 280);
    a1.start(); a2.start(); a3.start();
    return () => { a1.stop(); a2.stop(); a3.stop(); };
  }, []);

  const dotStyle = (val) => ({
    width: 6, height: 6, borderRadius: 3,
    backgroundColor: color,
    marginHorizontal: 2,
    transform: [
      { translateY: val.interpolate({ inputRange: [0, 1], outputRange: [0, -5] }) },
      { scale: val.interpolate({ inputRange: [0, 1], outputRange: [0.85, 1.15] }) },
    ],
    opacity: val.interpolate({ inputRange: [0, 1], outputRange: [0.5, 1] }),
  });

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 12 }}>
      <Animated.View style={dotStyle(dot1)} />
      <Animated.View style={dotStyle(dot2)} />
      <Animated.View style={dotStyle(dot3)} />
    </View>
  );
}

/* ═══ Swipe-to-reply row wrapper ═══ */
function SwipeableMsgRow({ children, fromMe, onSwipeReply }) {
  const tx = useRef(new Animated.Value(0)).current;
  const [triggered, setTriggered] = useState(false);

  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        // Friend's messages → swipe right; own messages → swipe left
        const allowed = fromMe ? Math.min(0, g.dx) : Math.max(0, g.dx);
        const clamped = Math.max(-100, Math.min(100, allowed));
        tx.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        const triggerThreshold = 60;
        const passed = fromMe ? g.dx < -triggerThreshold : g.dx > triggerThreshold;
        if (passed) {
          setTriggered(true);
          onSwipeReply?.();
        }
        Animated.spring(tx, { toValue: 0, useNativeDriver: true, tension: 300, friction: 18 }).start(() => setTriggered(false));
      },
    })
  ).current;

  return (
    <Animated.View {...pan.panHandlers} style={{ transform: [{ translateX: tx }] }}>
      {/* Reply hint icon revealed during swipe */}
      <Animated.View
        pointerEvents="none"
        style={{
          position: 'absolute',
          top: 0, bottom: 0,
          [fromMe ? 'right' : 'left']: -40,
          justifyContent: 'center',
          opacity: tx.interpolate({
            inputRange: fromMe ? [-100, 0] : [0, 100],
            outputRange: fromMe ? [1, 0] : [0, 1],
          }),
        }}
      >
        <View style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: 'rgba(255,159,67,0.25)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,159,67,0.5)' }}>
          <Reply size={16} color="#FF5C00" strokeWidth={2.5} />
        </View>
      </Animated.View>
      {children}
    </Animated.View>
  );
}

function ChatAvatar({ name, size = rs(40), profileImage, avatarEmoji, avatarColor, withRing = false }) {
  const imgUri = api.resolveImageUrl(profileImage);
  const inner = imgUri ? (
    <Image source={{ uri: imgUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
  ) : avatarEmoji ? (
    <View style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
      <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.65 }}>{avatarEmoji}</Text>
    </View>
  ) : (
    <View style={{ width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FF5C00' }}>
      <UserIcon size={size * 0.6} color="#FFFFFF" fill="#FFFFFF" strokeWidth={2} style={{ marginTop: size * 0.06 }} />
    </View>
  );

  if (withRing) {
    // Premium gradient ring for the header
    const { LinearGradient: LG } = require('expo-linear-gradient');
    return (
      <LG
        colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{ width: size + rs(4), height: size + rs(4), borderRadius: (size + rs(4)) / 2, padding: rs(2), alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', backgroundColor: '#0E0E0E' }}>
          {inner}
        </View>
      </LG>
    );
  }

  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
      borderWidth: 1.5,
      borderColor: 'rgba(255,159,67,0.35)',
      backgroundColor: avatarColor || '#1A1A1A',
    }}>
      {inner}
    </View>
  );
}

/* ═══ Image Viewer (full-screen overlay, NOT RN Modal — more reliable z-order) ═══ */
function ImageViewerModal({ visible, uri, caption, onClose }) {
  if (!visible) return null;

  return (
    <View
      style={{
        position: 'absolute',
        top: 0, left: 0, right: 0, bottom: 0,
        backgroundColor: 'rgba(0,0,0,0.97)',
        justifyContent: 'center',
        alignItems: 'center',
        zIndex: 9999,
        elevation: 9999,
      }}
    >
      {/* Tap-anywhere-to-close backdrop */}
      <TouchableOpacity
        activeOpacity={1}
        onPress={onClose}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
      />
      {/* Close button */}
      <TouchableOpacity
        onPress={onClose}
        style={{
          position: 'absolute',
          top: safeTop + rp(16), right: rp(20),
          width: rs(44), height: rs(44),
          borderRadius: rs(22),
          backgroundColor: 'rgba(255,255,255,0.15)',
          alignItems: 'center', justifyContent: 'center',
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
          zIndex: 10000,
        }}
      >
        <X size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
      </TouchableOpacity>

      {/* Image (above the backdrop) */}
      <View style={{ zIndex: 10000 }} pointerEvents="box-none">
        {uri ? (
          <Image source={{ uri }} style={{ width: wp(95), height: hp(80) }} resizeMode="contain" />
        ) : (
          <View style={{ width: wp(80), height: hp(60), backgroundColor: 'rgba(255,159,67,0.05)', borderRadius: rs(16), alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={rs(48)} color="rgba(255,255,255,0.3)" />
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} marginTop={rp(12)} style={{ fontFamily: F.medium }}>Photo Preview</Text>
          </View>
        )}
      </View>

        {/* Caption */}
      {caption ? (
        <View style={{ position: 'absolute', bottom: safeBottom + rp(30), left: rp(20), right: rp(20), backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)', zIndex: 10000 }}>
          <Text color="#FFFFFF" fontSize={rf(13)} textAlign="center" style={{ fontFamily: F.medium }}>{caption}</Text>
        </View>
      ) : null}
    </View>
  );
}

/* ═══ Map Backend Message ═══ */
const mapBackendMsg = (msg, currentUserId) => {
  const senderId = (msg.sender?._id || msg.sender || '').toString();
  const myId = (currentUserId || '').toString();
  const fromMe = senderId === myId;
  const time = new Date(msg.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  
  const base = {
    id: msg._id,
    backendId: msg._id,
    fromMe,
    time,
    at: new Date(msg.createdAt).getTime(),
    read: msg.isRead || false,
    edited: !!msg.edited || !!msg.isEdited || !!msg.editedAt,
    editedAt: msg.editedAt || null,
    replyText: msg.replyText || null,
    replySender: msg.replySender || null,
    replyTo: msg.replyTo || null,
    isPinned: !!msg.isPinned,
    readAt: msg.readAt || null,
    createdAt: msg.createdAt || null,
    // Normalize reactions: backend stores { '❤️': [userId, ...] } as Map → plain object
    reactions: (() => {
      const r = msg.reactions;
      if (!r) return null;
      if (r instanceof Map) {
        const obj = {};
        for (const [k, v] of r.entries()) obj[k] = v.map(u => String(u._id || u));
        return obj;
      }
      if (typeof r === 'object') {
        const obj = {};
        Object.keys(r).forEach(k => {
          obj[k] = (r[k] || []).map(u => String(u._id || u));
        });
        return Object.keys(obj).length > 0 ? obj : null;
      }
      return null;
    })(),
  };

  switch (msg.type) {
    case 'image':
      return { ...base, type: 'photo', uri: api.resolveImageUrl(msg.imageUri), caption: msg.content || '' };
    case 'voice':
      return { ...base, type: 'voice', dur: msg.voiceDuration || 0, uri: api.resolveImageUrl(msg.voiceUri) };
    case 'video':
      return { ...base, type: 'video', uri: api.resolveImageUrl(msg.videoUri || msg.content), dur: msg.videoDuration || 0, caption: msg.content || '' };
    case 'call':
      return {
        ...base,
        type: 'call',
        callType:     msg.callType     || 'voice',   // 'voice' | 'video'
        callDuration: msg.callDuration || 0,          // seconds
        callStatus:   msg.callStatus   || 'ended',    // 'ended' | 'missed' | 'declined'
      };
    default:
      return { ...base, type: 'text', text: msg.content || '' };
  }
};

/* ═══════════════════════════════════════════════════
   MAIN CHAT SCREEN - Modern Minimalist Design
   ═══════════════════════════════════════════════════ */
export default function ChatScreen({ friend, group, onBack, onCall }) {
  const groupMode = !!group;
  const { user } = useAuth();
  const { showToast } = useToast();

  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  // Message selection (WhatsApp-style)
  const [selectedMessages, setSelectedMessages] = useState(new Set());
  // Header overflow menu (3-dot icon)
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const [chatMuted, setChatMuted] = useState(false);
  // Long-press action menu for own messages: { msg, x, y } | null
  const [actionMenu, setActionMenu] = useState(null);
  // Selected message (highlighted on long-press; tap 3-dot to see actions)
  const [selectedMsg, setSelectedMsg] = useState(null);
  // Whether the action sheet for the selected message is open
  const [selectedMenuOpen, setSelectedMenuOpen] = useState(false);
  // Window-relative position of the selected bubble for anchoring the reaction picker
  const [selectedBubblePos, setSelectedBubblePos] = useState(null);
  // Animated entrance values for the reaction picker (scale + opacity)
  const reactPickerScale   = useRef(new Animated.Value(0.6)).current;
  const reactPickerOpacity = useRef(new Animated.Value(0)).current;
  // Full emoji keyboard sheet
  const [emojiSheetOpen, setEmojiSheetOpen] = useState(false);
  // Message Info screen (full page, not modal)
  const [infoMsg, setInfoMsg] = useState(null);

  // ── Forward modal state ──
  const [forwardOpen, setForwardOpen] = useState(false);
  const [forwardMsgs, setForwardMsgs] = useState([]); // array of msg objects to forward
  const [forwardFriends, setForwardFriends] = useState([]);
  const [forwardSelected, setForwardSelected] = useState(new Set());
  const [forwardSearch, setForwardSearch] = useState('');
  const [forwardSending, setForwardSending] = useState(false);
  const [forwardLoading, setForwardLoading] = useState(false);

  const openForward = useCallback(async (msgs) => {
    const arr = Array.isArray(msgs) ? msgs : [msgs];
    setForwardMsgs(arr.filter(Boolean));
    setForwardSelected(new Set());
    setForwardSearch('');
    setForwardOpen(true);
    setForwardLoading(true);
    try {
      const list = await api.getFriends('accepted');
      const friends = (Array.isArray(list) ? list : list?.data || [])
        .map(f => f.user || f)
        .filter(Boolean);
      setForwardFriends(friends);
    } catch (e) {
      console.warn('[Forward] load friends failed:', e?.message);
      setForwardFriends([]);
    }
    setForwardLoading(false);
  }, []);

  const toggleForwardTarget = useCallback((id) => {
    setForwardSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }, []);

  const performForward = useCallback(async () => {
    if (forwardSelected.size === 0 || forwardMsgs.length === 0) return;
    setForwardSending(true);
    try {
      const targets = Array.from(forwardSelected);
      let okCount = 0, failCount = 0;
      for (const targetId of targets) {
        for (const m of forwardMsgs) {
          try {
            const t = m.type || (m.imageUri ? 'image' : m.videoUri ? 'video' : m.voiceUri ? 'voice' : 'text');
            if (t === 'text') {
              await api.sendChatMessage(targetId, m.text || '', 'text', { forwarded: true });
            } else if (t === 'image') {
              await api.sendChatMessage(targetId, m.caption || '', 'image', { imageUri: m.imageUri, forwarded: true });
            } else if (t === 'video') {
              await api.sendChatMessage(targetId, m.caption || '', 'video', { videoUri: m.videoUri, forwarded: true });
            } else if (t === 'voice') {
              await api.sendChatMessage(targetId, '', 'voice', { voiceUri: m.voiceUri, voiceDuration: m.voiceDuration || 0, forwarded: true });
            }
            okCount++;
          } catch (err) {
            console.warn('[Forward] send failed:', err?.message);
            failCount++;
          }
        }
      }
      if (okCount > 0) {
        showToast(`Forwarded to ${targets.length} ${targets.length === 1 ? 'chat' : 'chats'}`, 'success');
      }
      if (failCount > 0 && okCount === 0) {
        showToast('Failed to forward', 'error');
      }
    } finally {
      setForwardSending(false);
      setForwardOpen(false);
      setForwardMsgs([]);
      setForwardSelected(new Set());
      clearSelection?.();
      setSelectedMsg(null);
      setSelectedMenuOpen(false);
    }
  }, [forwardSelected, forwardMsgs]);

  // Search mode
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState(null); // null = idle, array = results
  const [searching, setSearching] = useState(false);
  // Currently editing message: { id, text } | null  (text shown in input)
  const [editingMsg, setEditingMsg] = useState(null);
  // Currently replying to message: { id, text, fromMe, name } | null
  const [replyingTo, setReplyingTo] = useState(null);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  // Tracks ACTIVE media upload — null when idle, otherwise emoji label like "📷"
  const [uploadingMedia, setUploadingMedia] = useState(null);
  const [imageViewer, setImageViewer] = useState({ visible: false, uri: null, caption: '' });

  // ── WhatsApp-style auto-download state ──
  // dlStates: { [msgId]: { status: 'downloading'|'saved'|'failed', progress: 0..1, localUri: string|null } }
  const [dlStates, setDlStates] = useState({});
  // Track which message IDs we've already triggered downloads for (avoids re-triggering on re-renders)
  const dlTriggeredRef = useRef(new Set());
  // Video player modal
  const [videoPlayer, setVideoPlayer] = useState({ visible: false, uri: null });
  const [infoOpen, setInfoOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  
  const name = groupMode ? (group?.name || 'Group') : (friend?.name || 'Unknown');
  const friendId = groupMode ? (group?._id || group?.id) : (friend?.id || friend?._id);
  const currentUserId = user?._id || user?.id;
  const [friendOnline, setFriendOnline] = useState(friend?.online || false);
  const [isTyping, setIsTyping] = useState(false);

  // ── Fetch current user's profile to get the latest avatar info ──
  const [myProfileImage, setMyProfileImage] = useState(user?.profileImage || null);
  const [myAvatarEmoji, setMyAvatarEmoji] = useState(user?.avatarEmoji || null);
  const [myAvatarColor, setMyAvatarColor] = useState(user?.avatarColor || null);
  const [myName, setMyName] = useState(
    user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'You'
  );

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const profile = await api.getProfile();
        const u = profile?.user || profile || {};
        if (cancelled) return;
        // 1. Photo
        if (u.profileImage) setMyProfileImage(u.profileImage);
        // 2. Emoji avatar (used when no photo)
        if (u.avatarEmoji) setMyAvatarEmoji(u.avatarEmoji);
        if (u.avatarColor) setMyAvatarColor(u.avatarColor);
        const fullName = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim();
        if (fullName) setMyName(fullName);
      } catch (e) {
        console.log('[ChatScreen] getProfile fallback:', e?.message);
      }
    })();
    return () => { cancelled = true; };
  }, []);

  // ── Live friend record — fetched fresh on mount so bio/avatar/online are current ──
  const [liveFriend, setLiveFriend] = useState(friend);

  // ── Group typing/online state ──
  const [groupTypingUser, setGroupTypingUser] = useState(null); // name of typing user (or null)
  const groupTypingTimerRef = useRef(null);
  const groupOnlineCount = groupMode
    ? (group?.members || []).filter(m => m.user?.isOnline && String(m.user?._id || m.user) !== String(currentUserId)).length
    : 0;

  // ── Typing indicator emit (debounced) ──
  const typingActiveRef = useRef(false);
  const typingTimerRef = useRef(null);
  const handleTypingChange = (text) => {
    if (!friendId) return;
    const myShortName = (user?.firstName || user?.fullName?.split(' ')?.[0] || 'Someone');
    const emit = (on) => {
      if (groupMode) socketService.sendGroupTyping(friendId, on, myShortName);
      else socketService.sendTyping(friendId, on);
    };
    if (text && text.length > 0) {
      if (!typingActiveRef.current) {
        typingActiveRef.current = true;
        emit(true);
      }
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      typingTimerRef.current = setTimeout(() => {
        typingActiveRef.current = false;
        emit(false);
      }, 2000);
    } else if (typingActiveRef.current) {
      typingActiveRef.current = false;
      if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
      emit(false);
    }
  };
  // Cleanup on unmount
  useEffect(() => () => {
    if (typingTimerRef.current) clearTimeout(typingTimerRef.current);
    if (typingActiveRef.current && friendId) socketService.sendTyping(friendId, false);
  }, [friendId]);

  // ── Message actions: long-press menu, edit, delete, reply ──
  // Edit window: 5 minutes AND must not be read by recipient
  const EDIT_WINDOW_MS = 5 * 60 * 1000;
  const canEditMsg = (msg) => {
    if (!msg || !msg.fromMe) return false;
    if (msg.type !== 'text') return false;
    if (msg.read) return false;
    if (typeof msg.id === 'string' && String(msg.id).startsWith('temp_')) return false;
    if (!msg.at) return false;
    return Date.now() - msg.at < EDIT_WINDOW_MS;
  };

  const handleLongPressMsg = (msg, bubbleRef) => {
    // Show single message selection toolbar (for Copy, Star, Delete, Forward, More)
    setSelectedMsg(msg);
    setSelectedMenuOpen(false);
    setEmojiSheetOpen(false);
    // Reset picker animation so it plays fresh each time
    reactPickerScale.setValue(0.6);
    reactPickerOpacity.setValue(0);
    // Measure bubble position so the reaction picker can anchor near it
    if (bubbleRef?.current?.measureInWindow) {
      bubbleRef.current.measureInWindow((x, y, w, h) => {
        setSelectedBubblePos({ x, y, w, h });
        // Pop-in animation: scale 0.6 → 1 + fade in
        Animated.parallel([
          Animated.spring(reactPickerScale, {
            toValue: 1,
            useNativeDriver: true,
            tension: 220,
            friction: 12,
          }),
          Animated.timing(reactPickerOpacity, {
            toValue: 1,
            duration: 160,
            useNativeDriver: true,
          }),
        ]).start();
      });
    } else {
      setSelectedBubblePos(null);
      Animated.parallel([
        Animated.spring(reactPickerScale,   { toValue: 1, useNativeDriver: true, tension: 220, friction: 12 }),
        Animated.timing(reactPickerOpacity, { toValue: 1, duration: 160, useNativeDriver: true }),
      ]).start();
    }
  };

  const toggleMessageSelection = (msgId) => {
    setSelectedMessages(prev => {
      const newSet = new Set(prev);
      if (newSet.has(msgId)) {
        newSet.delete(msgId);
      } else {
        newSet.add(msgId);
      }
      return newSet;
    });
  };

  const clearSelection = () => {
    setSelectedMessages(new Set());
    setSelectedMsg(null);
    setSelectedMenuOpen(false);
    setSelectedBubblePos(null);
    setEmojiSheetOpen(false);
  };

  const handleStarSelected = () => {
    showToast(`⭐ ${selectedMessages.size} message(s) starred`, 'success');
    clearSelection();
  };

  const handleDeleteSelected = () => {
    Alert.alert(
      'Delete messages?',
      `Delete ${selectedMessages.size} message(s) for everyone?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const idsToDelete = Array.from(selectedMessages);
            setMsgs(prev => prev.filter(m => !idsToDelete.includes(m.id)));
            clearSelection();
            try {
              await Promise.all(idsToDelete.map(id => api.deleteChatMessage(id)));
            } catch {
              showToast('Some messages failed to delete', 'error');
            }
          },
        },
      ]
    );
  };

  const handleForwardSelected = () => {
    const ids = Array.from(selectedMessages);
    const picked = msgs.filter(m => ids.includes(m.id) || ids.includes(m.backendId));
    if (picked.length === 0) { showToast('No messages selected', 'warning'); return; }
    openForward(picked);
  };

  const handleCopyMessage = (msg) => {
    if (msg.type === 'text' && msg.text) {
      // In a real app, use Clipboard.setString(msg.text)
      showToast('📋 Message copied', 'success');
    } else {
      showToast('Cannot copy this message type', 'info');
    }
    setSelectedMsg(null);
    setSelectedMenuOpen(false);
  };

  const handleStarMessage = (msg) => {
    showToast('⭐ Message starred', 'success');
    setSelectedMsg(null);
    setSelectedMenuOpen(false);
  };

  const handleForwardMessage = (msg) => {
    if (!msg) return;
    openForward([msg]);
  };

  const handleTranslateMessage = (msg) => {
    showToast('🌐 Translate - Coming soon!', 'info');
    setSelectedMenuOpen(false);
  };

  const handleReportMessage = (msg) => {
    setSelectedMenuOpen(false);
    Alert.alert(
      'Report message?',
      'Report this message for inappropriate content?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Report',
          style: 'destructive',
          onPress: () => {
            showToast('⚠️ Message reported', 'success');
            setSelectedMsg(null);
          },
        },
      ]
    );
  };

  const startEdit = (msg) => {
    setEditingMsg({ id: msg.backendId || msg.id, originalText: msg.text });
    setInput(msg.text || '');
    setActionMenu(null);
    setReplyingTo(null);
    clearSelection();
    setTimeout(() => inputRef.current?.focus?.(), 50);
  };

  const cancelEdit = () => {
    setEditingMsg(null);
    setInput('');
  };

  const startReply = (msg) => {
    setReplyingTo({
      id: msg.backendId || msg.id,
      text: msg.text || (msg.type === 'photo' ? '📷 Photo' : msg.type === 'video' ? '🎬 Video' : msg.type === 'voice' ? '🎤 Voice' : 'Message'),
      fromMe: msg.fromMe,
      name: msg.fromMe ? 'You' : name,
    });
    setActionMenu(null);
    clearSelection();
    setTimeout(() => inputRef.current?.focus?.(), 50);
  };

  const cancelReply = () => setReplyingTo(null);

  const submitEdit = async () => {
    if (!editingMsg || !input.trim()) return;
    const text = input.trim();
    const id = editingMsg.id;
    const originalText = editingMsg.originalText;

    // Don't try to edit a temp/optimistic message that hasn't been saved yet
    if (typeof id === 'string' && id.startsWith('temp_')) {
      showToast('Wait for the message to send, then try again', 'info');
      return;
    }

    // Optimistic update
    setMsgs(prev => prev.map(m => (m.backendId === id || m.id === id) ? { ...m, text, edited: true } : m));
    setEditingMsg(null);
    setInput('');
    try {
      await api.editChatMessage(id, text);
    } catch (err) {
      // Roll back the optimistic edit and show the real reason
      setMsgs(prev => prev.map(m => (m.backendId === id || m.id === id) ? { ...m, text: originalText, edited: m.edited } : m));
      const reason = err?.message || 'Edit failed';
      showToast(reason, 'error');
    }
  };

  // ── React to message with emoji (WhatsApp-style) ──
  const handleReact = async (msg, emoji) => {
    if (!msg || !emoji) return;
    const id = msg.backendId || msg.id;
    if (typeof id === 'string' && id.startsWith('temp_')) {
      showToast('Wait for the message to send', 'info');
      return;
    }
    // Optimistic — update local reactions map
    setMsgs(prev => prev.map(m => {
      if (m.backendId !== id && m.id !== id) return m;
      const current = { ...(m.reactions || {}) };
      const existing = current[emoji] || [];
      const myId = String(currentUserId);
      const had = existing.some(u => String(u) === myId);
      const next = had ? existing.filter(u => String(u) !== myId) : [...existing, myId];
      if (next.length === 0) delete current[emoji]; else current[emoji] = next;
      return { ...m, reactions: current };
    }));
    clearSelection();
    try {
      await api.reactToMessage(id, emoji);
    } catch (e) {
      showToast('Failed to react', 'error');
    }
  };

  const togglePin = async (msg) => {
    const id = msg.backendId || msg.id;
    if (typeof id === 'string' && id.startsWith('temp_')) {
      showToast('Wait for the message to send', 'info');
      return;
    }
    const newPinned = !msg.isPinned;
    setMsgs(prev => prev.map(m => (m.backendId === id || m.id === id) ? { ...m, isPinned: newPinned } : m));
    clearSelection();
    try {
      await api.pinChatMessage(id);
      showToast(newPinned ? '📌 Message pinned' : 'Pin removed', 'success');
    } catch (err) {
      // Roll back
      setMsgs(prev => prev.map(m => (m.backendId === id || m.id === id) ? { ...m, isPinned: !newPinned } : m));
      showToast(err?.message || 'Pin failed', 'error');
    }
  };

  const showInfo = (msg) => {
    setInfoMsg(msg);
    clearSelection();
    setSelectedMenuOpen(false);
  };

  // ── Search messages (debounced) ──
  useEffect(() => {
    if (!searchOpen) return;
    const q = searchQuery.trim();
    if (q.length < 2) { setSearchResults(null); setSearching(false); return; }
    setSearching(true);
    const t = setTimeout(async () => {
      try {
        const res = await api.searchChatMessages(friendId, q);
        const list = (res?.messages || []).map(m => mapBackendMsg(m, currentUserId));
        setSearchResults(list);
      } catch (e) {
        showToast('Search failed', 'error');
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 350);
    return () => clearTimeout(t);
  }, [searchQuery, searchOpen, friendId, currentUserId]);

  const closeSearch = () => {
    setSearchOpen(false);
    setSearchQuery('');
    setSearchResults(null);
  };

  const confirmDelete = (msg) => {
    setActionMenu(null);
    clearSelection();
    Alert.alert('Delete message?', 'This message will be removed for both of you.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        const id = msg.backendId || msg.id;
        // Optimistic
        setMsgs(prev => prev.filter(m => m.backendId !== id && m.id !== id));
        try { await api.deleteChatMessage(id); }
        catch { showToast('Delete failed', 'error'); }
      } },
    ]);
  };

  useEffect(() => {
    if (groupMode) return; // Groups don't have a single friend profile to fetch
    let cancelled = false;
    (async () => {
      if (!friendId) return;
      try {
        const result = await api.request(`/user/${friendId}`, { auth: true });
        const u = result?.data?.user || result?.user || result?.data || result;
        if (!cancelled && u && (u._id || u.id)) {
          setLiveFriend(prev => ({
            ...prev,
            bio: u.bio ?? prev?.bio,
            location: u.location ?? prev?.location,
            profileImage: u.profileImage ?? prev?.profileImage,
            avatarEmoji: u.avatarEmoji ?? prev?.avatarEmoji,
            avatarColor: u.avatarColor ?? prev?.avatarColor,
            online: typeof u.isOnline === 'boolean' ? u.isOnline : prev?.online,
          }));
          if (typeof u.isOnline === 'boolean') setFriendOnline(u.isOnline);
        }
      } catch (e) {
        console.log('[ChatScreen] friend profile fetch failed:', e?.message);
      }

      // Live socket probe — most reliable signal for "is this user connected right now"
      try {
        socketService.socket?.emit('user:check-online', { userId: friendId }, (res) => {
          if (cancelled) return;
          if (res && typeof res.isOnline === 'boolean') {
            setFriendOnline(res.isOnline);
          }
        });
      } catch {}
    })();
    return () => { cancelled = true; };
  }, [friendId, groupMode]);

  // Load messages from backend
  useEffect(() => {
    if (!friendId) return;
    loadMessages();
  }, [friendId]);

  const loadMessages = async () => {
    // Safety timeout: force loading off after 10s even if the request hangs,
    // so the UI never gets stuck on the spinner.
    const safetyTimer = setTimeout(() => setLoading(false), 10000);
    try {
      setLoading(true);
      let messages;
      if (groupMode) {
        messages = await api.getGroupMessages(friendId);
      } else {
        const result = await api.request(`/chat/messages/${friendId}`, { auth: true });
        messages = result?.data || result?.messages || [];
      }
      const mapped = messages.map(m => mapBackendMsg(m, currentUserId));
      setMsgs(mapped);
    } catch (err) {
      if (__DEV__) console.warn('[Chat] Load error:', err?.message);
      setMsgs([]);
    } finally {
      clearTimeout(safetyTimer);
      setLoading(false);
    }
  };

  // ── Auto-download: trigger for a single message ──
  const triggerDownload = useCallback((msg) => {
    const msgId = msg.id || msg.backendId;
    if (!msgId || !msg.uri || msg.fromMe) return;
    if (!['photo', 'video'].includes(msg.type)) return;
    if (dlTriggeredRef.current.has(msgId)) return;   // already triggered
    dlTriggeredRef.current.add(msgId);

    // Check if already in the local cache first (free, instant)
    getCachedUri(msgId, msg.type).then(cachedUri => {
      if (cachedUri) {
        // Already cached — mark as saved without re-downloading
        setDlStates(prev => ({ ...prev, [msgId]: { status: 'saved', progress: 1, localUri: cachedUri } }));
        return;
      }

      // Not cached → start download
      setDlStates(prev => ({ ...prev, [msgId]: { status: 'downloading', progress: 0, localUri: null } }));

      downloadAndSave(msg.uri, msgId, msg.type, {
        onProgress: (pct) => {
          setDlStates(prev => {
            const cur = prev[msgId];
            if (!cur || cur.status !== 'downloading') return prev;
            return { ...prev, [msgId]: { ...cur, progress: pct } };
          });
        },
        onComplete: (localUri, savedToGallery) => {
          setDlStates(prev => ({ ...prev, [msgId]: { status: 'saved', progress: 1, localUri } }));
          if (savedToGallery) {
            showToast('📥 Saved to gallery', 'success');
          }
        },
        onError: () => {
          dlTriggeredRef.current.delete(msgId); // allow retry
          setDlStates(prev => ({ ...prev, [msgId]: { status: 'failed', progress: 0, localUri: null } }));
        },
      });
    });
  }, [showToast]);

  // ── Auto-download: fire for all received media messages whenever msgs changes ──
  useEffect(() => {
    msgs.forEach(msg => {
      if (!msg.fromMe && ['photo', 'video'].includes(msg.type) && msg.uri) {
        triggerDownload(msg);
      }
    });
  }, [msgs, triggerDownload]);

  // Socket listeners
  useEffect(() => {
    if (!friendId) return;

    const unsubs = [];

    // Group socket — incoming group message
    if (groupMode) {
      unsubs.push(socketService.on('group:message', (data) => {
        if (data?.groupId !== friendId) return;
        const m = mapBackendMsg(data.message, currentUserId);
        setMsgs(prev => prev.some(x => x.backendId === m.backendId) ? prev : [...prev, m]);
      }));
    }

    // Receive new message
    unsubs.push(socketService.on('chatReceive', (message) => {
      if (groupMode) return;
      const senderId = (message.sender?._id || message.sender || '').toString();
      if (senderId === friendId) {
        const mapped = mapBackendMsg(message, currentUserId);
        setMsgs(p => {
          if (p.find(m => m.id === mapped.id)) return p;
          return [...p, mapped];
        });
        socketService.markRead(friendId);
      }
    }));

    // Typing indicator
    unsubs.push(socketService.on('chatTyping', ({ userId, isTyping: typing }) => {
      if (groupMode) return;
      if (userId === friendId) setIsTyping(typing);
    }));

    // Group typing — show whichever member is currently typing
    if (groupMode) {
      unsubs.push(socketService.on('groupTyping', ({ groupId: gid, isTyping: typing, name: typerName }) => {
        if (String(gid) !== String(friendId)) return;
        if (typing) {
          setGroupTypingUser(typerName || 'Someone');
          // Auto-clear after 4 seconds (failsafe)
          if (groupTypingTimerRef.current) clearTimeout(groupTypingTimerRef.current);
          groupTypingTimerRef.current = setTimeout(() => setGroupTypingUser(null), 4000);
        } else {
          setGroupTypingUser(null);
          if (groupTypingTimerRef.current) clearTimeout(groupTypingTimerRef.current);
        }
      }));
    }

    // Edited message — update text + edited flag
    unsubs.push(socketService.on('chatEdited', ({ messageId, content }) => {
      setMsgs(prev => prev.map(m => (m.backendId === messageId || m.id === messageId) ? { ...m, text: content, edited: true } : m));
    }));

    // Deleted message — remove from list
    unsubs.push(socketService.on('chatDeleted', ({ messageId }) => {
      setMsgs(prev => prev.filter(m => m.backendId !== messageId && m.id !== messageId));
    }));

    // Pinned/unpinned message
    unsubs.push(socketService.on('chatPinned', ({ messageId, isPinned }) => {
      setMsgs(prev => prev.map(m => (m.backendId === messageId || m.id === messageId) ? { ...m, isPinned } : m));
    }));

    // Reaction updated (live, both directions)
    unsubs.push(socketService.on('chatReaction', ({ messageId, reactions }) => {
      setMsgs(prev => prev.map(m => (m.backendId === messageId || m.id === messageId) ? { ...m, reactions: reactions || {} } : m));
    }));

    // Online status
    unsubs.push(socketService.on('onlineStatus', ({ userId, isOnline }) => {
      if (userId === friendId) setFriendOnline(isOnline);
    }));

    // Mark read
    socketService.markRead(friendId);

    return () => unsubs.forEach(u => u());
  }, [friendId, currentUserId]);

  // Send text message
  const handleSend = async () => {
    if (!input.trim() || sending) return;

    // Edit mode → call edit API
    if (editingMsg) {
      submitEdit();
      return;
    }

    const text = input.trim();
    const reply = replyingTo;
    setInput('');
    setReplyingTo(null);
    setSending(true);

    // Optimistic UI
    const tempMsg = {
      id: `temp_${Date.now()}`,
      type: 'text',
      text,
      fromMe: true,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      at: Date.now(),
      read: false,
      replyText: reply?.text,
      replySender: reply?.fromMe ? 'You' : reply?.name,
    };
    setMsgs(p => [...p, tempMsg]);

    try {
      const extra = reply ? { replyData: { messageId: reply.id, replyText: reply.text, replySender: reply.fromMe ? 'You' : reply.name } } : {};
      let result;
      if (groupMode) {
        result = await api.sendGroupMessage(friendId, { content: text, type: 'text', ...extra });
      } else {
        result = await api.sendChatMessage(friendId, text, 'text', extra);
      }
      const sent = result?.data || result?.message || result;
      const mapped = mapBackendMsg(sent, currentUserId);

      // Replace temp with real
      setMsgs(p => p.map(m => m.id === tempMsg.id ? mapped : m));
    } catch (err) {
      showToast('Failed to send', 'error');
      setMsgs(p => p.filter(m => m.id !== tempMsg.id));
    } finally {
      setSending(false);
    }
  };

  // Send photo
  const handleSendPhoto = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        quality: 0.8,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);
      setUploadingMedia('📷 Photo');

      // Upload to backend
      const uploaded = await api.uploadChatImage(uri);
      const imageUri = uploaded?.imageUri || uploaded?.url;

      if (!imageUri) throw new Error('Upload failed');

      // Send message — group or DM
      if (groupMode) {
        await api.sendGroupMessage(friendId, { type: 'image', imageUri });
      } else {
        await api.sendChatMessage(friendId, '', 'image', { imageUri });
      }

      // Reload messages
      await loadMessages();
      showToast('Photo sent!', 'success');
    } catch (err) {
      showToast('Failed to send photo', 'error');
    } finally {
      setSending(false);
      setUploadingMedia(null);
    }
  };

  // Send video
  const handleSendVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        quality: 0.8,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);
      setUploadingMedia('🎬 Video');

      // Upload to backend (you'll need to implement this endpoint)
      const uploaded = await api.uploadChatVideo?.(uri);
      const videoUri = uploaded?.videoUri || uploaded?.url;

      if (!videoUri) throw new Error('Upload failed');

      // Send message — group or DM
      if (groupMode) {
        await api.sendGroupMessage(friendId, { type: 'video', videoUri });
      } else {
        await api.sendChatMessage(friendId, '', 'video', { videoUri });
      }
      
      // Reload messages
      await loadMessages();
      showToast('Video sent!', 'success');
    } catch (err) {
      showToast('Failed to send video', 'error');
    } finally {
      setSending(false);
      setUploadingMedia(null);
    }
  };

  // Take photo with camera
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        showToast('Camera permission required', 'error');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        quality: 0.8,
        allowsEditing: false,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);
      setUploadingMedia('📸 Camera');

      // Upload to backend
      const uploaded = await api.uploadChatImage(uri);
      const imageUri = uploaded?.imageUri || uploaded?.url;

      if (!imageUri) throw new Error('Upload failed');

      // Send message — group or DM
      if (groupMode) {
        await api.sendGroupMessage(friendId, { type: 'image', imageUri });
      } else {
        await api.sendChatMessage(friendId, '', 'image', { imageUri });
      }

      // Reload messages
      await loadMessages();
      showToast('Photo sent!', 'success');
    } catch (err) {
      showToast('Failed to send photo', 'error');
    } finally {
      setSending(false);
      setUploadingMedia(null);
    }
  };

  // Start voice recording
  const startRecording = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      if (status !== 'granted') {
        showToast('Microphone permission required', 'error');
        return;
      }

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
      });

      const { recording: newRecording } = await Audio.Recording.createAsync(
        Audio.RecordingOptionsPresets.HIGH_QUALITY
      );

      setRecording(newRecording);
      setIsRecording(true);
      setRecordingDuration(0);

      // Update duration every second
      const interval = setInterval(() => {
        setRecordingDuration(prev => prev + 1);
      }, 1000);

      newRecording._interval = interval;
    } catch (err) {
      console.log('[Voice] Recording error:', err);
      showToast('Failed to start recording', 'error');
    }
  };

  // Stop voice recording
  const stopRecording = async () => {
    if (!recording) return;

    // ── Capture duration BEFORE clearing state (avoid stale closure on 0) ──
    const capturedDuration = recordingDuration;

    try {
      clearInterval(recording._interval);
      setIsRecording(false);

      await recording.stopAndUnloadAsync();
      const uri = recording.getURI();

      setRecording(null);
      setRecordingDuration(0);

      if (!uri) return;

      // Skip super-short accidental taps (< 1 second)
      if (capturedDuration < 1) {
        showToast('Hold longer to record', 'info');
        return;
      }

      setSending(true);
      setUploadingMedia('🎤 Voice');

      // Upload raw file
      const uploaded = await api.uploadChatVoice?.(uri, capturedDuration);
      const voiceUri = uploaded?.voiceUri || uploaded?.url;
      if (!voiceUri) throw new Error('Upload failed');

      // Send message with correct duration — group or DM
      if (groupMode) {
        await api.sendGroupMessage(friendId, { type: 'voice', voiceUri, voiceDuration: capturedDuration });
      } else {
        await api.sendChatMessage(friendId, '', 'voice', { voiceUri, voiceDuration: capturedDuration });
      }

      await loadMessages();
      showToast('Voice message sent!', 'success');
    } catch (err) {
      console.warn('[Voice] Stop error:', err?.message);
      showToast(err?.message || 'Failed to send voice message', 'error');
    } finally {
      setSending(false);
      setUploadingMedia(null);
    }
  };

  // Cancel recording
  const cancelRecording = async () => {
    if (!recording) return;

    try {
      clearInterval(recording._interval);
      setIsRecording(false);
      await recording.stopAndUnloadAsync();
      setRecording(null);
      setRecordingDuration(0);
    } catch (err) {
      console.log('[Voice] Cancel error:', err);
    }
  };

  // WhatsApp-style read-receipt ticks:
  //   read       → ✓✓ blue
  //   delivered  → ✓✓ white  (friend is online so message reached them)
  //   sent       → ✓ white   (friend is offline, message stored on server)
  const renderTicks = (msg) => {
    // On the orange "me" bubble, dark ticks read better than white
    const onOrange = '#100A03';
    if (msg.read) {
      return <CheckCheck size={rs(11)} color="#3B82F6" strokeWidth={2.8} />;
    }
    if (friendOnline) {
      return <CheckCheck size={rs(11)} color={onOrange} strokeWidth={2.8} />;
    }
    return <Check size={rs(11)} color={onOrange} strokeWidth={2.8} />;
  };

  // Render message bubble
  const renderMessage = ({ item: msg }) => {
    const fromMe = msg.fromMe;
    // When search is active, mark matched messages so the bubble shows a highlight
    const highlightSearch = searchOpen && !!searchResults;
    const isInSelectionMode = selectedMessages.size > 0;
    const isSelected = selectedMessages.has(msg.id);

    const myAvatar = myProfileImage;

  const handleMessagePress = () => {
      if (isInSelectionMode) {
        toggleMessageSelection(msg.id);
      } else if (selectedMsg) {
        clearSelection();
      }
    };

    // Per-row ref so we can measure bubble position for the reaction picker
    const bubbleRef = React.createRef();

    const handleMessageLongPress = () => {
      // Always show single message toolbar on long press (not multi-select)
      handleLongPressMsg(msg, bubbleRef);
    };

    // Text message
    if (msg.type === 'text') {
      const isOldSelected = selectedMsg && (selectedMsg.id === msg.id || selectedMsg.backendId === msg.backendId);
      return (
        <SwipeableMsgRow fromMe={fromMe} onSwipeReply={() => startReply(msg)}>
          <View style={[S.msgRow, fromMe && S.msgRowMe]}>
            {!fromMe && <ChatAvatar name={name} size={rs(28)} profileImage={friend?.profileImage} avatarEmoji={friend?.avatarEmoji} avatarColor={friend?.avatarColor} />}

            <Pressable
              ref={bubbleRef}
              onLongPress={handleMessageLongPress}
              onPress={handleMessagePress}
              delayLongPress={250}
              style={({ pressed }) => [
                S.bubble,
                fromMe ? S.bubbleMe : S.bubbleOther,
                (isOldSelected || isSelected) && S.bubbleSelected,
                highlightSearch && S.bubbleSearchHit,
                pressed && { opacity: 0.85 },
              ]}
            >
              {/* Selection checkbox */}
              {isInSelectionMode && (
                <View style={S.selectionCheckbox}>
                  <View style={[S.checkbox, isSelected && S.checkboxSelected]}>
                    {isSelected && <Check size={rs(14)} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              )}
              {/* Pin badge — sits at the top edge when pinned */}
              {msg.isPinned && (
                <View style={S.pinBadge}>
                  <Pin size={rs(10)} color="#10B981" fill="#10B981" strokeWidth={2.5} />
                  <Text color="#10B981" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.5 }}>PINNED</Text>
                </View>
              )}
              {/* Reply preview inside the bubble */}
              {msg.replyText ? (
                <View style={S.replyInBubble}>
                  <Text color={fromMe ? 'rgba(255,255,255,0.85)' : '#FF5C00'} fontSize={rf(10.5)} fontWeight="800" style={{ fontFamily: F.bold }} numberOfLines={1}>
                    {msg.replySender || 'Reply'}
                  </Text>
                  <Text color="rgba(255,255,255,0.7)" fontSize={rf(11.5)} numberOfLines={2} style={{ fontFamily: F.regular, marginTop: 2 }}>
                    {msg.replyText}
                  </Text>
                </View>
              ) : null}
              <Text color="#FFFFFF" fontSize={rf(12.5)} style={{ fontFamily: F.regular, lineHeight: rf(16.5) }}>
                {msg.text}
                {msg.edited ? (
                  <Text color="rgba(255,255,255,0.45)" fontSize={rf(9)} style={{ fontFamily: F.regular }}>  · edited</Text>
                ) : null}
              </Text>
              <View style={S.bubbleFooter}>
                <Text color={fromMe ? 'rgba(16,10,3,0.6)' : 'rgba(255,255,255,0.45)'} fontSize={rf(8.5)} fontWeight="500" style={{ fontFamily: F.medium, letterSpacing: 0.1 }}>
                  {msg.time}
                </Text>
                {fromMe && (
                  <View style={{ marginLeft: 3 }}>
                    {renderTicks(msg)}
                  </View>
                )}
              </View>
              {/* Reactions chip row */}
              {msg.reactions && Object.keys(msg.reactions).length > 0 && (
                <View style={[S.reactionsRow, fromMe ? { left: -rp(6) } : { right: -rp(6) }]}>
                  {Object.entries(msg.reactions).map(([emoji, users]) => (
                    <View key={emoji} style={S.reactionChip}>
                      <Text style={{ fontSize: rf(12) }}>{emoji}</Text>
                      {users.length > 1 && (
                        <Text color="rgba(255,255,255,0.85)" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: 3 }}>
                          {users.length}
                        </Text>
                      )}
                    </View>
                  ))}
                </View>
              )}
            </Pressable>

            {fromMe && <ChatAvatar name={myName} size={rs(28)} profileImage={myAvatar} avatarEmoji={myAvatarEmoji} avatarColor={myAvatarColor} />}
          </View>
        </SwipeableMsgRow>
      );
    }

    // Photo message — WhatsApp-style with auto-download overlay
    if (msg.type === 'photo') {
      const isOldSelected = selectedMsg && (selectedMsg.id === msg.id || selectedMsg.backendId === msg.backendId);
      const msgId = msg.id || msg.backendId;
      const dlState = !msg.fromMe ? dlStates[msgId] : null;
      const isDownloading = dlState?.status === 'downloading';
      const isSaved       = dlState?.status === 'saved';
      const hasFailed     = dlState?.status === 'failed';
      // Show from local cache when available, fall back to remote URL
      const displayUri = dlState?.localUri || msg.uri;

      return (
        <SwipeableMsgRow fromMe={fromMe} onSwipeReply={() => startReply(msg)}>
          <View style={[S.msgRow, fromMe && S.msgRowMe]}>
            {!fromMe && <ChatAvatar name={name} size={rs(28)} profileImage={friend?.profileImage} avatarEmoji={friend?.avatarEmoji} avatarColor={friend?.avatarColor} />}

            <Pressable
              onLongPress={handleMessageLongPress}
              onPress={() => {
                if (isInSelectionMode) { toggleMessageSelection(msg.id); return; }
                if (selectedMsg) { clearSelection(); return; }
                // If failed, retry download on tap
                if (hasFailed) { triggerDownload(msg); return; }
                // Otherwise open full-screen viewer
                if (displayUri) setImageViewer({ visible: true, uri: displayUri, caption: msg.caption });
              }}
              delayLongPress={250}
              style={({ pressed }) => [
                S.mediaBubble,
                fromMe ? S.bubbleMe : S.bubbleOther,
                (isOldSelected || isSelected) && S.bubbleSelected,
                pressed && { opacity: 0.85 },
              ]}
            >
              {/* Selection checkbox */}
              {isInSelectionMode && (
                <View style={[S.selectionCheckbox, { position: 'absolute', top: rp(8), left: rp(8), zIndex: 6 }]}>
                  <View style={[S.checkbox, isSelected && S.checkboxSelected]}>
                    {isSelected && <Check size={rs(14)} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              )}
              {/* Pin badge */}
              {msg.isPinned && (
                <View style={[S.pinBadge, { position: 'absolute', top: rp(8), left: rp(8), zIndex: 5 }]}>
                  <Pin size={rs(10)} color="#10B981" fill="#10B981" strokeWidth={2.5} />
                  <Text color="#10B981" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.5 }}>PINNED</Text>
                </View>
              )}

              {/* Image — always show from URL so user sees content immediately */}
              {displayUri ? (
                <Image source={{ uri: displayUri }} style={S.mediaImage} resizeMode="cover" />
              ) : (
                <View style={[S.mediaImage, { backgroundColor: 'rgba(255,159,67,0.1)', alignItems: 'center', justifyContent: 'center' }]}>
                  <Camera size={rs(32)} color="rgba(255,255,255,0.4)" />
                </View>
              )}

              {/* ── WhatsApp-style download overlay (received messages only) ── */}
              {!msg.fromMe && (
                <>
                  {isDownloading && (
                    <View style={S.dlOverlay} pointerEvents="none">
                      <View style={S.dlCircleWrap}>
                        <CircleProgress progress={dlState.progress} size={rs(48)} color="#FFFFFF" />
                        <View style={S.dlIconCenter}>
                          <Download size={rs(14)} color="#FFFFFF" strokeWidth={2.5} />
                        </View>
                      </View>
                    </View>
                  )}
                  {hasFailed && (
                    <View style={S.dlOverlay} pointerEvents="none">
                      <View style={[S.dlCircleWrap, { backgroundColor: 'rgba(239,68,68,0.7)' }]}>
                        <Download size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
                      </View>
                      <Text style={S.dlRetryText}>Tap to retry</Text>
                    </View>
                  )}
                  {isSaved && (
                    <View style={S.dlSavedBadge} pointerEvents="none">
                      <Check size={rs(10)} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  )}
                </>
              )}

              {msg.caption ? (
                <View style={S.mediaCaption} pointerEvents="none">
                  <Text color="#FFFFFF" fontSize={rf(13)} style={{ fontFamily: F.regular }}>{msg.caption}</Text>
                </View>
              ) : null}
              <View style={[S.bubbleFooter, { position: 'absolute', bottom: rp(8), right: rp(10) }]} pointerEvents="none">
                <Text color="rgba(255,255,255,0.8)" fontSize={rf(10)} style={{ fontFamily: F.medium, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>
                  {msg.time}
                </Text>
              </View>
            </Pressable>

            {fromMe && <ChatAvatar name={myName} size={rs(28)} profileImage={myAvatar} avatarEmoji={myAvatarEmoji} avatarColor={myAvatarColor} />}
          </View>
        </SwipeableMsgRow>
      );
    }

    // Video message — WhatsApp-style with auto-download + inline player
    if (msg.type === 'video') {
      const isOldSelected = selectedMsg && (selectedMsg.id === msg.id || selectedMsg.backendId === msg.backendId);
      const msgId = msg.id || msg.backendId;
      const dlState = !msg.fromMe ? dlStates[msgId] : null;
      const isDownloading = dlState?.status === 'downloading';
      const isSaved       = dlState?.status === 'saved';
      const hasFailed     = dlState?.status === 'failed';
      // Use cached local URI for playback once downloaded; fall back to remote for my own sent videos
      const videoUri = dlState?.localUri || (msg.fromMe ? msg.uri : null);
      const canPlay = !!(videoUri);
      const durLabel = msg.dur ? `${msg.dur}s` : '';

      return (
        <SwipeableMsgRow fromMe={fromMe} onSwipeReply={() => startReply(msg)}>
          <View style={[S.msgRow, fromMe && S.msgRowMe]}>
            {!fromMe && <ChatAvatar name={name} size={rs(28)} profileImage={friend?.profileImage} avatarEmoji={friend?.avatarEmoji} avatarColor={friend?.avatarColor} />}

            <Pressable
              onLongPress={handleMessageLongPress}
              onPress={() => {
                if (isInSelectionMode) { toggleMessageSelection(msg.id); return; }
                if (selectedMsg) { clearSelection(); return; }
                if (hasFailed) { triggerDownload(msg); return; }
                if (canPlay) { setVideoPlayer({ visible: true, uri: videoUri }); return; }
                // Not yet downloaded — show info
                if (isDownloading) showToast('⏬ Downloading…', 'info');
              }}
              delayLongPress={250}
              style={({ pressed }) => [
                S.mediaBubble,
                fromMe ? S.bubbleMe : S.bubbleOther,
                (isOldSelected || isSelected) && S.bubbleSelected,
                pressed && { opacity: 0.85 },
              ]}
            >
              {/* Selection checkbox */}
              {isInSelectionMode && (
                <View style={[S.selectionCheckbox, { position: 'absolute', top: rp(8), left: rp(8), zIndex: 6 }]}>
                  <View style={[S.checkbox, isSelected && S.checkboxSelected]}>
                    {isSelected && <Check size={rs(14)} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              )}
              {msg.isPinned && (
                <View style={[S.pinBadge, { position: 'absolute', top: rp(8), left: rp(8), zIndex: 5 }]}>
                  <Pin size={rs(10)} color="#10B981" fill="#10B981" strokeWidth={2.5} />
                  <Text color="#10B981" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.5 }}>PINNED</Text>
                </View>
              )}

              {/* Video thumbnail background */}
              <View style={[S.mediaImage, S.videoThumb]}>
                <Film size={rs(32)} color="rgba(255,255,255,0.55)" strokeWidth={1.8} />
                {durLabel ? (
                  <View style={S.videoDurBadge}>
                    <Text style={{ color: '#FFFFFF', fontSize: rf(10), fontFamily: F.semibold }}>{durLabel}</Text>
                  </View>
                ) : null}

                {/* Play button — green when ready, grey while waiting */}
                {(canPlay || msg.fromMe) && !isDownloading && !hasFailed && (
                  <View style={[S.videoPlayBtn, canPlay && S.videoPlayBtnReady]}>
                    <Play size={rs(20)} color="#FFFFFF" fill="#FFFFFF" style={{ marginLeft: 2 }} />
                  </View>
                )}
              </View>

              {/* ── WhatsApp-style download overlay (received messages only) ── */}
              {!msg.fromMe && (
                <>
                  {isDownloading && (
                    <View style={S.dlOverlay} pointerEvents="none">
                      <View style={S.dlCircleWrap}>
                        <CircleProgress progress={dlState.progress} size={rs(52)} color="#FFFFFF" />
                        <View style={S.dlIconCenter}>
                          <Download size={rs(14)} color="#FFFFFF" strokeWidth={2.5} />
                        </View>
                      </View>
                      <Text style={S.dlPctText}>{Math.round((dlState.progress || 0) * 100)}%</Text>
                    </View>
                  )}
                  {hasFailed && (
                    <View style={S.dlOverlay} pointerEvents="none">
                      <View style={[S.dlCircleWrap, { backgroundColor: 'rgba(239,68,68,0.75)' }]}>
                        <Download size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
                      </View>
                      <Text style={S.dlRetryText}>Tap to retry</Text>
                    </View>
                  )}
                  {isSaved && (
                    <View style={S.dlSavedBadge} pointerEvents="none">
                      <Check size={rs(10)} color="#FFFFFF" strokeWidth={3} />
                    </View>
                  )}
                </>
              )}

              {msg.caption ? (
                <View style={S.mediaCaption}>
                  <Text color="#FFFFFF" fontSize={rf(13)} style={{ fontFamily: F.regular }}>{msg.caption}</Text>
                </View>
              ) : null}
              <View style={[S.bubbleFooter, { position: 'absolute', bottom: rp(8), right: rp(10) }]} pointerEvents="none">
                <Text color="rgba(255,255,255,0.8)" fontSize={rf(10)} style={{ fontFamily: F.medium }}>
                  {msg.time}
                </Text>
              </View>
            </Pressable>

            {fromMe && <ChatAvatar name={myName} size={rs(28)} profileImage={myAvatar} avatarEmoji={myAvatarEmoji} avatarColor={myAvatarColor} />}
          </View>
        </SwipeableMsgRow>
      );
    }

    // ── Call history bubble ──
    if (msg.type === 'call') {
      const isOldSelected = selectedMsg && (selectedMsg.id === msg.id || selectedMsg.backendId === msg.backendId);
      const missed   = msg.callStatus === 'missed' || msg.callStatus === 'declined';
      const isVideo  = msg.callType === 'video';

      // Format duration: e.g. 125s → "2:05"
      const fmtDuration = (secs) => {
        if (!secs) return null;
        const m = Math.floor(secs / 60);
        const s = secs % 60;
        return `${m}:${s < 10 ? '0' : ''}${s}`;
      };

      const dur = fmtDuration(msg.callDuration);

      // Label text
      const label = missed
        ? `Missed ${isVideo ? 'video' : 'voice'} call`
        : `${isVideo ? 'Video' : 'Voice'} call${dur ? ` · ${dur}` : ''}`;

      // Colours — missed = red tint, ended = orange/green
      const iconColor  = missed ? '#EF4444' : (fromMe ? '#FFFFFF' : '#FF5C00');
      const labelColor = missed ? '#EF4444' : (fromMe ? 'rgba(255,255,255,0.9)' : '#FFFFFF');

      return (
        <SwipeableMsgRow fromMe={fromMe} onSwipeReply={() => startReply(msg)}>
          <View style={[S.msgRow, fromMe && S.msgRowMe]}>
            {!fromMe && <ChatAvatar name={name} size={rs(28)} profileImage={friend?.profileImage} avatarEmoji={friend?.avatarEmoji} avatarColor={friend?.avatarColor} />}

            <Pressable
              ref={bubbleRef}
              onLongPress={handleMessageLongPress}
              onPress={handleMessagePress}
              delayLongPress={250}
              style={({ pressed }) => [
                S.bubble,
                S.callBubble,
                fromMe ? S.bubbleMe : S.bubbleOther,
                (isOldSelected || isSelected) && S.bubbleSelected,
                pressed && { opacity: 0.85 },
              ]}
            >
              {/* Selection checkbox */}
              {isInSelectionMode && (
                <View style={S.selectionCheckbox}>
                  <View style={[S.checkbox, isSelected && S.checkboxSelected]}>
                    {isSelected && <Check size={rs(14)} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              )}

              <View style={S.callBubbleRow}>
                {/* Icon circle */}
                <View style={[S.callIconCircle, missed && S.callIconCircleMissed]}>
                  {isVideo
                    ? <Video size={rs(16)} color={iconColor} strokeWidth={2.5} />
                    : <Phone size={rs(16)} color={iconColor} strokeWidth={2.5} />}
                </View>

                {/* Label + sub-label */}
                <View style={{ flex: 1 }}>
                  <Text style={[S.callBubbleLabel, { color: labelColor }]}>
                    {label}
                  </Text>
                  {/* Arrow direction hint — ↗ outgoing, ↙ incoming */}
                  <Text style={S.callBubbleSub}>
                    {fromMe ? '↗ Outgoing' : '↙ Incoming'}
                  </Text>
                </View>

                {/* Time + ticks */}
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={[S.callBubbleTime, fromMe && { color: 'rgba(16,10,3,0.55)' }]}>
                    {msg.time}
                  </Text>
                  {fromMe && <View style={{ marginTop: 2 }}>{renderTicks(msg)}</View>}
                </View>
              </View>
            </Pressable>

            {fromMe && <ChatAvatar name={myName} size={rs(28)} profileImage={myAvatar} avatarEmoji={myAvatarEmoji} avatarColor={myAvatarColor} />}
          </View>
        </SwipeableMsgRow>
      );
    }

    // Voice message — with real playback
    if (msg.type === 'voice') {
      const isOldSelected = selectedMsg && (selectedMsg.id === msg.id || selectedMsg.backendId === msg.backendId);
      return (
        <SwipeableMsgRow fromMe={fromMe} onSwipeReply={() => startReply(msg)}>
          <View style={[S.msgRow, fromMe && S.msgRowMe]}>
            {!fromMe && <ChatAvatar name={name} size={rs(28)} profileImage={friend?.profileImage} avatarEmoji={friend?.avatarEmoji} avatarColor={friend?.avatarColor} />}

            <Pressable
              onLongPress={handleMessageLongPress}
              onPress={handleMessagePress}
              delayLongPress={250}
              style={({ pressed }) => [
                S.bubble,
                fromMe ? S.bubbleMe : S.bubbleOther,
                (isOldSelected || isSelected) && S.bubbleSelected,
                pressed && { opacity: 0.85 },
              ]}
            >
              {/* Selection checkbox */}
              {isInSelectionMode && (
                <View style={S.selectionCheckbox}>
                  <View style={[S.checkbox, isSelected && S.checkboxSelected]}>
                    {isSelected && <Check size={rs(14)} color="#FFFFFF" strokeWidth={3} />}
                  </View>
                </View>
              )}
              {msg.isPinned && (
                <View style={[S.pinBadge, { marginBottom: rp(6) }]}>
                  <Pin size={rs(10)} color="#10B981" fill="#10B981" strokeWidth={2.5} />
                  <Text color="#10B981" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.5 }}>PINNED</Text>
                </View>
              )}
              <VoicePlayer uri={msg.uri} duration={msg.dur} fromMe={fromMe} />
              <View style={[S.bubbleFooter, { marginTop: rp(4) }]}>
                <Text color={fromMe ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.5)'} fontSize={rf(10)} style={{ fontFamily: F.medium }}>
                  {msg.time}
                </Text>
                {fromMe && (
                  <View style={{ marginLeft: rp(4) }}>
                    {renderTicks(msg)}
                  </View>
                )}
              </View>
            </Pressable>

            {fromMe && <ChatAvatar name={myName} size={rs(28)} profileImage={myAvatar} avatarEmoji={myAvatarEmoji} avatarColor={myAvatarColor} />}
          </View>
        </SwipeableMsgRow>
      );
    }

    return null;
  };

  // ── Early return: Message Info full-screen page ──
  if (infoMsg) {
    return (
      <MessageInfoScreen
        message={infoMsg}
        friendName={name}
        friendOnline={friendOnline}
        onBack={() => setInfoMsg(null)}
      />
    );
  }

  return (
    <View style={S.root}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
      >
        {/* Particles */}
        <View style={S.particle1} />
        <View style={S.particle2} />
        <View style={S.particle3} />

        {/* Search header (replaces normal header when active) */}
        {searchOpen ? (
          <View style={S.header}>
            <TouchableOpacity onPress={closeSearch} activeOpacity={0.7} style={S.backBtn}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={S.searchInputWrap}>
              <SearchIcon size={rs(15)} color="rgba(255,255,255,0.55)" strokeWidth={2.5} />
              <TextInput
                value={searchQuery}
                onChangeText={setSearchQuery}
                placeholder="Search messages…"
                placeholderTextColor="rgba(255,255,255,0.4)"
                autoFocus
                style={S.searchInputField}
                returnKeyType="search"
              />
              {searching ? (
                <ActivityIndicator size="small" color="#FF5C00" />
              ) : searchQuery ? (
                <TouchableOpacity onPress={() => setSearchQuery('')} activeOpacity={0.7}>
                  <X size={rs(14)} color="rgba(255,255,255,0.6)" />
                </TouchableOpacity>
              ) : null}
            </View>
          </View>
        ) : (
        /* Header */
        <View style={S.header}>
          {selectedMessages.size > 0 ? (
            /* Selection Mode Header */
            <>
              <TouchableOpacity onPress={clearSelection} activeOpacity={0.7} style={S.backBtn}>
                <X size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>

              <View style={{ flex: 1 }}>
                <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="700" style={{ fontFamily: F.bold }}>
                  {selectedMessages.size} selected
                </Text>
              </View>

              <View style={{ flexDirection: 'row', gap: rp(12) }}>
                <TouchableOpacity onPress={handleStarSelected} activeOpacity={0.7} style={S.iconBtn}>
                  <Star size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleDeleteSelected} activeOpacity={0.7} style={S.iconBtn}>
                  <Trash2 size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
                <TouchableOpacity onPress={handleForwardSelected} activeOpacity={0.7} style={S.iconBtn}>
                  <Forward size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
                </TouchableOpacity>
              </View>
            </>
          ) : (
            /* Normal Header */
            <>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setInfoOpen(true)} activeOpacity={0.7} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(12) }}>
            {groupMode ? (
              <View style={{ width: rs(40), height: rs(40), borderRadius: rs(20), backgroundColor: 'rgba(255,159,67,0.18)', borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.4)', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                {group?.image ? (
                  <Image source={{ uri: api.resolveImageUrl(group.image) }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Text style={{ fontSize: rf(18) }}>👥</Text>
                )}
              </View>
            ) : (
              <ChatAvatar name={name} size={rs(40)} profileImage={liveFriend?.profileImage} avatarEmoji={liveFriend?.avatarEmoji} avatarColor={liveFriend?.avatarColor} withRing />
            )}
            <View style={{ flex: 1 }}>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }} numberOfLines={1}>
                {name}
              </Text>
              {groupMode ? (
                groupTypingUser ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                    <Text color="#10B981" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }} numberOfLines={1}>
                      {groupTypingUser} typing
                    </Text>
                    <TypingDots color="#10B981" />
                  </View>
                ) : (
                  <Text
                    color={groupOnlineCount > 0 ? '#10B981' : 'rgba(255,255,255,0.55)'}
                    fontSize={rf(11)}
                    fontWeight="600"
                    style={{ fontFamily: F.medium }}
                  >
                    {groupOnlineCount > 0 ? `● ${groupOnlineCount} online` : 'Tap for info'}
                  </Text>
                )
              ) : (
                <>
                  {isTyping ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 1 }}>
                      <Text color="#10B981" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>typing</Text>
                      <TypingDots color="#10B981" />
                    </View>
                  ) : (
                    <Text color={friendOnline ? '#10B981' : 'rgba(255,255,255,0.45)'} fontSize={rf(11.5)} fontWeight="600" style={{ fontFamily: F.medium }}>
                      {friendOnline ? 'Online' : 'Offline'}
                    </Text>
                  )}
                  {liveFriend?.bio ? (
                    <Text color="rgba(255,255,255,0.55)" fontSize={rf(10.5)} numberOfLines={1} style={{ fontFamily: F.regular, marginTop: 1 }}>
                      💬 {liveFriend.bio}
                    </Text>
                  ) : null}
                </>
              )}
            </View>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: rp(8) }}>
            <TouchableOpacity
              onPress={() => showToast('Voice calls coming soon! 🎙️', 'info')}
              activeOpacity={0.7}
              style={S.iconBtn}
            >
              <Phone size={rs(16)} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => showToast('Video calls coming soon! 📹', 'info')}
              activeOpacity={0.7}
              style={S.iconBtn}
            >
              <Video size={rs(16)} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => setHeaderMenuOpen(true)} activeOpacity={0.7} style={S.iconBtn}>
              <MoreVertical size={rs(16)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
            </>
          )}
        </View>
        )}

        {/* Search results banner */}
        {searchOpen && searchResults && (
          <View style={S.searchHitsBanner}>
            <SearchIcon size={rs(13)} color="#FBBF24" strokeWidth={2.5} />
            <Text color="#FBBF24" fontSize={rf(12)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: 0.4 }}>
              {searchResults.length} {searchResults.length === 1 ? 'match' : 'matches'}{searchQuery ? ` for "${searchQuery}"` : ''}
            </Text>
          </View>
        )}

        {/* Messages section (with chat wallpaper) */}
        <ImageBackground
          source={require('../../assets/ChatBg.png')}
          style={S.bgWrap}
          resizeMode="cover"
          imageStyle={S.bgImageStyle}
        >
          {/* Dark tint for legibility — covers ONLY the messages area */}
          <View style={S.bgOverlay} pointerEvents="none" />

        {loading ? (
          <View style={S.loadingState}>
            <Spinner size="large" color="#FF5C00" />
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} marginTop={rp(14)} style={{ fontFamily: F.regular }}>Loading messages...</Text>
          </View>
        ) : (
          <FlatList
            ref={scrollRef}
            data={searchOpen && searchResults ? searchResults : msgs}
            renderItem={renderMessage}
            keyExtractor={(item) => item.id}
            contentContainerStyle={{ paddingHorizontal: rp(16), paddingTop: rp(16), paddingBottom: rp(20) }}
            showsVerticalScrollIndicator={false}
            onContentSizeChange={() => scrollRef.current?.scrollToEnd?.({ animated: true })}
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              <View style={S.emptyState}>
                <View style={S.emptyIcon}>
                  <Send size={rs(32)} color="rgba(255,255,255,0.3)" />
                </View>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(15)} fontWeight="600" style={{ fontFamily: F.semibold, marginTop: rp(16) }}>
                  No messages yet
                </Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(6) }}>
                  Start the conversation
                </Text>
              </View>
            }
            ListFooterComponent={
              (isTyping || groupTypingUser) ? (
                <View style={[S.msgRow, { paddingHorizontal: rp(16) }]}>
                  <ChatAvatar name={groupMode ? (groupTypingUser || 'G') : name} size={rs(32)} profileImage={liveFriend?.profileImage} avatarEmoji={liveFriend?.avatarEmoji} avatarColor={liveFriend?.avatarColor} />
                  <View style={S.typingBubble}>
                    {groupMode && groupTypingUser ? (
                      <Text color="rgba(255,255,255,0.7)" fontSize={rf(10.5)} fontWeight="700" style={{ fontFamily: F.semibold, marginRight: rp(8) }}>
                        {groupTypingUser}
                      </Text>
                    ) : null}
                    <TypingDots color="#FFFFFF" />
                  </View>
                </View>
              ) : null
            }
          />
        )}
        </ImageBackground>

        {/* Typing indicator label — shown below chat, above input */}
        {(isTyping || groupTypingUser) && (
          <View style={S.typingLabel}>
            <View style={S.typingLabelDot} />
            <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: rf(12), fontFamily: F.regular, fontStyle: 'italic' }}>
              {groupMode && groupTypingUser ? `${groupTypingUser} is typing...` : `${name} is typing...`}
            </Text>
          </View>
        )}

        {/* Reply / Edit preview above input */}
        {(replyingTo || editingMsg) && (
          <View style={S.replyPreview}>
            <View style={S.replyAccent} />
            <View style={{ flex: 1, marginLeft: rp(10) }}>
              <Text color={editingMsg ? '#FBBF24' : '#FF5C00'} fontSize={rf(11)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: 0.4 }}>
                {editingMsg ? 'Editing message' : `Replying to ${replyingTo.fromMe ? 'yourself' : replyingTo.name}`}
              </Text>
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(12)} numberOfLines={1} style={{ fontFamily: F.regular, marginTop: 2 }}>
                {editingMsg ? editingMsg.originalText : replyingTo.text}
              </Text>
            </View>
            <TouchableOpacity onPress={editingMsg ? cancelEdit : cancelReply} style={S.replyClose} activeOpacity={0.7}>
              <X size={rs(14)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        )}

        {/* Input Bar */}
        <View style={S.inputBar}>
          {isRecording ? (
            // Recording UI
            <>
              <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(12), backgroundColor: 'rgba(255,100,100,0.1)', borderRadius: rs(12), paddingHorizontal: rp(14), paddingVertical: rp(12), borderWidth: 1, borderColor: 'rgba(255,100,100,0.3)' }}>
                <View style={{ width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: '#FF6464' }} />
                <Text color="#FF6464" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                  Recording... {Math.floor(recordingDuration / 60)}:{(recordingDuration % 60).toString().padStart(2, '0')}
                </Text>
              </View>
              
              <TouchableOpacity onPress={cancelRecording} activeOpacity={0.7} style={[S.attachBtn, { backgroundColor: 'rgba(255,100,100,0.1)', borderColor: 'rgba(255,100,100,0.3)' }]}>
                <X size={rs(18)} color="#FF6464" />
              </TouchableOpacity>

              <TouchableOpacity onPress={stopRecording} activeOpacity={0.7} style={[S.sendBtn, { backgroundColor: '#FF6464' }]}>
                <StopCircle size={rs(16)} color="#FFFFFF" />
              </TouchableOpacity>
            </>
          ) : (
            // Normal UI
            <>
              <View style={S.inputWrap}>
                <TextInput
                  ref={inputRef}
                  style={S.input}
                  placeholder="Type a message..."
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  value={input}
                  onChangeText={(t) => { setInput(t); handleTypingChange(t); }}
                  multiline
                  maxLength={1000}
                  editable={!sending}
                  selectionColor="#FF5C00"
                  onFocus={() => {
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd?.({ animated: true });
                    }, 100);
                  }}
                />
                {/* Camera / attach — inside input on right */}
                <TouchableOpacity onPress={() => setAttachMenuOpen(true)} activeOpacity={0.7} style={S.inputAttachInner}>
                  <Camera size={rs(19)} color="rgba(255,255,255,0.45)" strokeWidth={2} />
                </TouchableOpacity>
              </View>

              {input.trim() ? (
                <TouchableOpacity
                  onPress={handleSend}
                  activeOpacity={0.7}
                  disabled={sending}
                  style={[S.sendBtn, sending && S.sendBtnDisabled]}
                >
                  {sending ? (
                    <Spinner size="small" color="#FFFFFF" />
                  ) : (
                    <Send size={rs(17)} color="#FFFFFF" style={{ marginLeft: rs(2) }} />
                  )}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity onPress={startRecording} activeOpacity={0.7} style={S.sendBtn}>
                  <Mic size={rs(17)} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
        {/* Bottom safe-area spacer below the input bar */}
        <View style={S.inputBarSafeArea} />
      </KeyboardAvoidingView>

      {/* ── Minimal sending loader — pure spinner, no background ── */}
      {uploadingMedia && (
        <View style={S.sendingOverlay} pointerEvents="auto">
          <WineGlassLoader size="large" color="#FF5C00" />
        </View>
      )}

      {/* Attachment Menu */}
      <AttachmentMenu
        visible={attachMenuOpen}
        onClose={() => setAttachMenuOpen(false)}
        onSelectPhoto={handleSendPhoto}
        onSelectVideo={handleSendVideo}
        onSelectCamera={handleTakePhoto}
      />

      {/* ── Header overflow menu (3-dot dropdown) ── */}
      {headerMenuOpen && (
        <Pressable onPress={() => setHeaderMenuOpen(false)} style={S.headerMenuBackdrop}>
          <View style={[S.headerMenuCard, { top: safeTop + rs(58), right: rp(12) }]}>
            {/* Menu title */}
            <View style={{ paddingHorizontal: rp(14), paddingTop: rp(10), paddingBottom: rp(6), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', marginBottom: rp(4) }}>
              <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(10), fontFamily: F.bold, letterSpacing: 1.2 }}>OPTIONS</Text>
            </View>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => { setHeaderMenuOpen(false); setSearchOpen(true); }}
              style={S.headerMenuRow}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(167,139,250,0.14)' }]}>
                <SearchIcon size={rs(16)} color="#A78BFA" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Search Messages</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => { setHeaderMenuOpen(false); showToast('📄 Export chat - Coming soon!', 'info'); }}
              style={S.headerMenuRow}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(96,165,250,0.14)' }]}>
                <Download size={rs(16)} color="#60A5FA" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Export Chat</Text>
            </TouchableOpacity>

            <View style={S.headerMenuDivider} />

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setHeaderMenuOpen(false);
                Alert.alert('Report ' + name + '?', 'Report this user for inappropriate behavior?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Report', style: 'destructive', onPress: () => showToast('⚠️ User reported', 'success') },
                ]);
              }}
              style={S.headerMenuRow}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(245,158,11,0.14)' }]}>
                <AlertTriangle size={rs(16)} color="#F59E0B" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Report User</Text>
            </TouchableOpacity>

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setHeaderMenuOpen(false);
                Alert.alert('Block ' + name + '?', 'Blocked users cannot send you messages or see your profile.', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Block', style: 'destructive', onPress: () => showToast('🚫 User blocked', 'success') },
                ]);
              }}
              style={S.headerMenuRow}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(239,68,68,0.14)' }]}>
                <Ban size={rs(16)} color="#EF4444" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#EF4444', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Block User</Text>
            </TouchableOpacity>

            <View style={S.headerMenuDivider} />

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => {
                setHeaderMenuOpen(false);
                Alert.alert('Clear chat history?', 'Delete all messages with ' + name + '?', [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: async () => {
                    try {
                      await api.request(`/chat/messages/${friendId}/clear`, { method: 'DELETE', auth: true });
                      setMsgs([]);
                      showToast('Chat history cleared', 'success');
                    } catch { showToast('Failed to clear history', 'error'); }
                  }},
                ]);
              }}
              style={S.headerMenuRow}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(239,68,68,0.10)' }]}>
                <Trash2 size={rs(16)} color="#EF4444" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#EF4444', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Clear History</Text>
            </TouchableOpacity>

            <View style={S.headerMenuDivider} />

            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => { setHeaderMenuOpen(false); showToast('More options - Coming soon!', 'info'); }}
              style={[S.headerMenuRow, { marginBottom: rp(4) }]}
            >
              <View style={[S.headerMenuIc, { backgroundColor: 'rgba(156,163,175,0.10)' }]}>
                <MoreHorizontal size={rs(16)} color="#9CA3AF" strokeWidth={2.5} />
              </View>
              <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>More Options</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      )}

      {/* ── WhatsApp-style emoji reaction picker — anchored ABOVE or BELOW bubble, never overlapping ── */}
      {selectedMsg && (() => {
        const PICKER_W = rs(310);
        const PICKER_H = rs(52);
        const GAP      = rp(10);          // gap between bubble edge and picker
        const screenW  = Dimensions.get('window').width;
        const screenH  = Dimensions.get('window').height;
        let pickerY;
        let pickerX;
        if (selectedBubblePos) {
          const bubbleMidY    = selectedBubblePos.y + selectedBubblePos.h / 2;
          const belowY        = selectedBubblePos.y + selectedBubblePos.h + GAP;
          const aboveY        = selectedBubblePos.y - PICKER_H - GAP;
          // If the bubble is in the lower half of the screen, show picker ABOVE it
          // so it never covers the message; otherwise show it below.
          if (bubbleMidY > screenH / 2) {
            pickerY = Math.max(safeTop + rp(4), aboveY);
          } else {
            pickerY = Math.min(belowY, screenH - PICKER_H - rp(8));
          }
          // Horizontally center on the bubble, then clamp to screen edges
          const bubbleCenterX = selectedBubblePos.x + selectedBubblePos.w / 2;
          pickerX = bubbleCenterX - PICKER_W / 2;
          pickerX = Math.max(rp(10), Math.min(pickerX, screenW - PICKER_W - rp(10)));
        } else {
          pickerY = safeTop + rs(60);
          pickerX = (screenW - PICKER_W) / 2;
        }
        return (
          <Animated.View
            pointerEvents="box-none"
            style={{
              position: 'absolute',
              top: pickerY,
              left: pickerX,
              width: PICKER_W,
              zIndex: 8500,
              elevation: 8500,
              opacity: reactPickerOpacity,
              transform: [{ scale: reactPickerScale }],
            }}
          >
            <View style={S.reactPickerCard}>
              {['❤️', '👍', '😂', '😮', '😢', '🙏'].map(e => (
                <TouchableOpacity key={e} activeOpacity={0.7} onPress={() => handleReact(selectedMsg, e)} style={S.reactBtn}>
                  <Text style={{ fontSize: rf(22) }}>{e}</Text>
                </TouchableOpacity>
              ))}
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={() => setEmojiSheetOpen(true)}
                style={[S.reactBtn, S.reactBtnPlus]}
              >
                <Text color="rgba(255,255,255,0.85)" fontSize={rf(20)} fontWeight="800" style={{ fontFamily: F.bold }}>＋</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        );
      })()}

      {/* ── Full emoji keyboard bottom sheet (opens when + is tapped) ── */}
      {selectedMsg && emojiSheetOpen && (
        <Pressable onPress={() => setEmojiSheetOpen(false)} style={S.emojiSheetBackdrop}>
          <Pressable onPress={(e) => e.stopPropagation?.()} style={[S.emojiSheet, { paddingBottom: safeBottom + rp(14) }]}>
            <View style={S.emojiSheetHandle} />
            <View style={S.emojiSheetHead}>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>Choose Reaction</Text>
              <TouchableOpacity onPress={() => setEmojiSheetOpen(false)} activeOpacity={0.7} style={S.emojiSheetClose}>
                <X size={rs(15)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: rs(380) }}>
              {EMOJI_GROUPS.map(group => (
                <View key={group.label} style={{ marginBottom: rp(14) }}>
                  <Text color="rgba(255,255,255,0.55)" fontSize={rf(10)} fontWeight="900" letterSpacing={1.2} style={{ fontFamily: F.bold, marginBottom: rp(8), paddingHorizontal: rp(2) }}>
                    {group.label.toUpperCase()}
                  </Text>
                  <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                    {group.emojis.map(e => (
                      <TouchableOpacity
                        key={e}
                        activeOpacity={0.7}
                        onPress={() => { handleReact(selectedMsg, e); setEmojiSheetOpen(false); }}
                        style={S.emojiCell}
                      >
                        <Text style={{ fontSize: rf(22) }}>{e}</Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>
              ))}
            </ScrollView>
          </Pressable>
        </Pressable>
      )}

      {/* ── Selection toolbar — WhatsApp-style 5 icons: Star · Delete · Copy · Forward · More ── */}
      {selectedMsg && (
        <View style={[S.selectionBar, { paddingTop: safeTop + rp(10) }]}>
          <TouchableOpacity activeOpacity={0.7} onPress={clearSelection} style={S.selBarBtn}>
            <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: rp(14), flex: 1 }}>
            1
          </Text>

          {/* 5-icon action row — Star, Delete, Copy, Forward, More */}
          <View style={{ flexDirection: 'row', gap: rp(6) }}>
            <TouchableOpacity activeOpacity={0.7} onPress={() => togglePin(selectedMsg)} style={S.selBarBtn}>
              <Star
                size={rs(19)}
                color={selectedMsg?.isPinned ? '#FBBF24' : '#FFFFFF'}
                fill={selectedMsg?.isPinned ? '#FBBF24' : 'transparent'}
                strokeWidth={2.5}
              />
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.7} onPress={() => confirmDelete(selectedMsg)} style={S.selBarBtn}>
              <Trash2 size={rs(19)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>

            {/* Copy button - always visible for text messages */}
            {selectedMsg.type === 'text' && (
              <TouchableOpacity activeOpacity={0.7} onPress={() => handleCopyMessage(selectedMsg)} style={S.selBarBtn}>
                <Copy size={rs(19)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            )}

            <TouchableOpacity activeOpacity={0.7} onPress={() => handleForwardMessage(selectedMsg)} style={S.selBarBtn}>
              <Forward size={rs(19)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>

            <TouchableOpacity activeOpacity={0.7} onPress={() => setSelectedMenuOpen(v => !v)} style={S.selBarBtn}>
              <MoreVertical size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Selection 3-dot dropdown menu (More options) ── */}
      {selectedMsg && selectedMenuOpen && (
        <Pressable onPress={() => setSelectedMenuOpen(false)} style={S.selMenuBackdrop}>
          <View style={[S.selMenuCard, { top: safeTop + rs(60), right: rp(10) }]}>
            {/* Pin/Unpin */}
            <TouchableOpacity activeOpacity={0.75} onPress={() => togglePin(selectedMsg)} style={S.selMenuRow}>
              <View style={[S.selMenuIc, selectedMsg.isPinned ? { backgroundColor: 'rgba(245,158,11,0.14)' } : { backgroundColor: 'rgba(34,197,94,0.12)' }]}>
                {selectedMsg.isPinned
                  ? <PinOff size={rs(16)} color="#F59E0B" strokeWidth={2.5} />
                  : <Pin    size={rs(16)} color="#22C55E" strokeWidth={2.5} />}
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>
                {selectedMsg.isPinned ? 'Unpin' : 'Pin Message'}
              </Text>
            </TouchableOpacity>

            {/* Translate */}
            <TouchableOpacity activeOpacity={0.75} onPress={() => handleTranslateMessage(selectedMsg)} style={S.selMenuRow}>
              <View style={[S.selMenuIc, { backgroundColor: 'rgba(96,165,250,0.12)' }]}>
                <Languages size={rs(16)} color="#60A5FA" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Translate</Text>
            </TouchableOpacity>

            {/* Report */}
            <TouchableOpacity activeOpacity={0.75} onPress={() => handleReportMessage(selectedMsg)} style={S.selMenuRow}>
              <View style={[S.selMenuIc, { backgroundColor: 'rgba(245,158,11,0.12)' }]}>
                <AlertTriangle size={rs(16)} color="#F59E0B" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Report</Text>
            </TouchableOpacity>

            <View style={S.selMenuDivider} />

            {/* Message Info */}
            <TouchableOpacity activeOpacity={0.75} onPress={() => showInfo(selectedMsg)} style={S.selMenuRow}>
              <View style={[S.selMenuIc, { backgroundColor: 'rgba(156,163,175,0.10)' }]}>
                <Info size={rs(16)} color="#9CA3AF" strokeWidth={2.5} />
              </View>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold, flex: 1 }}>Message Info</Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      )}

      {/* ── Message Info modal — DISABLED (replaced with full-screen MessageInfoScreen) ── */}
      {false && infoMsg && (
        <Pressable onPress={() => setInfoMsg(null)} style={S.infoBackdrop}>
          <View style={S.infoCard}>
            <View style={S.infoHead}>
              <View style={S.infoHeadIc}>
                <Info size={rs(18)} color="#3B82F6" strokeWidth={2.5} />
              </View>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>
                Message Info
              </Text>
              <View style={{ flex: 1 }} />
              <TouchableOpacity onPress={() => setInfoMsg(null)} activeOpacity={0.7} style={S.infoClose}>
                <X size={rs(16)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            <View style={S.infoBodyBox}>
              <Text color="rgba(255,255,255,0.95)" fontSize={rf(13.5)} numberOfLines={6} style={{ fontFamily: F.regular, lineHeight: rf(20) }}>
                {infoMsg.text || (infoMsg.type === 'photo' ? '📷 Photo' : infoMsg.type === 'video' ? '🎬 Video' : '🎤 Voice')}
              </Text>
            </View>

            {[
              { label: 'From',       value: infoMsg.fromMe ? 'You' : name,                                  color: '#FF5C00' },
              { label: 'Type',       value: infoMsg.type[0].toUpperCase() + infoMsg.type.slice(1),          color: '#A78BFA' },
              { label: 'Sent',       value: infoMsg.createdAt ? new Date(infoMsg.createdAt).toLocaleString() : infoMsg.time, color: '#FFFFFF' },
              { label: 'Status',     value: infoMsg.read ? 'Read' : friendOnline ? 'Delivered' : 'Sent',    color: infoMsg.read ? '#3B82F6' : '#10B981' },
              ...(infoMsg.readAt ? [{ label: 'Read at',    value: new Date(infoMsg.readAt).toLocaleString(),    color: '#3B82F6' }] : []),
              ...(infoMsg.edited && infoMsg.editedAt ? [{ label: 'Edited at',  value: new Date(infoMsg.editedAt).toLocaleString(),  color: '#FBBF24' }] : []),
              ...(infoMsg.isPinned ? [{ label: 'Pinned',     value: 'Yes',                                          color: '#10B981' }] : []),
            ].map((row, i) => (
              <View key={i} style={S.infoRow}>
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(11.5)} fontWeight="800" letterSpacing={0.4} style={{ fontFamily: F.bold, textTransform: 'uppercase', width: rs(80) }}>
                  {row.label}
                </Text>
                <Text color={row.color} fontSize={rf(12.5)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1 }} numberOfLines={2}>
                  {row.value}
                </Text>
              </View>
            ))}
          </View>
        </Pressable>
      )}

      {/* ── Long-press message popup (3-dot style menu) — kept for legacy actionMenu state, no longer used ── */}
      {actionMenu && (
        <Pressable onPress={() => setActionMenu(null)} style={S.msgPopupBackdrop}>
          <View style={S.msgPopupCard}>
            {/* Header — shows the 3-dot icon + message preview */}
            <View style={S.msgPopupHead}>
              <View style={S.msgPopupDots}>
                <MoreVertical size={rs(16)} color="#FF5C00" strokeWidth={3} />
              </View>
              <View style={{ flex: 1 }}>
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(10)} fontWeight="900" letterSpacing={1.2} style={{ fontFamily: F.bold }}>
                  MESSAGE OPTIONS
                </Text>
                <Text color="#FFFFFF" fontSize={rf(12)} numberOfLines={1} style={{ fontFamily: F.regular, marginTop: 2 }}>
                  {actionMenu.msg.text || (actionMenu.msg.type === 'photo' ? '📷 Photo' : actionMenu.msg.type === 'video' ? '🎬 Video' : '🎤 Voice')}
                </Text>
              </View>
            </View>

            <View style={S.msgPopupDivider} />

            {/* Reply */}
            <TouchableOpacity activeOpacity={0.75} onPress={() => startReply(actionMenu.msg)} style={S.msgPopupRow}>
              <View style={[S.msgPopupIc, { backgroundColor: 'rgba(59,130,246,0.18)' }]}>
                <Reply size={rs(16)} color="#3B82F6" strokeWidth={2.5} />
              </View>
              <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1, marginLeft: rp(12) }}>
                Reply to message
              </Text>
            </TouchableOpacity>

            {/* Edit — only if eligible (5min window + not read) */}
            {canEditMsg(actionMenu.msg) && (
              <TouchableOpacity activeOpacity={0.75} onPress={() => startEdit(actionMenu.msg)} style={S.msgPopupRow}>
                <View style={[S.msgPopupIc, { backgroundColor: 'rgba(251,191,36,0.18)' }]}>
                  <Edit3 size={rs(16)} color="#FBBF24" strokeWidth={2.5} />
                </View>
                <View style={{ flex: 1, marginLeft: rp(12) }}>
                  <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                    Edit message
                  </Text>
                  <Text color="rgba(255,255,255,0.45)" fontSize={rf(10.5)} style={{ fontFamily: F.regular, marginTop: 1 }}>
                    Within 5 min · before read
                  </Text>
                </View>
              </TouchableOpacity>
            )}

            {/* Delete — only own messages */}
            {actionMenu.msg.fromMe && (
              <>
                <View style={S.msgPopupDivider} />
                <TouchableOpacity activeOpacity={0.75} onPress={() => confirmDelete(actionMenu.msg)} style={S.msgPopupRow}>
                  <View style={[S.msgPopupIc, { backgroundColor: 'rgba(239,68,68,0.18)' }]}>
                    <Trash2 size={rs(16)} color="#EF4444" strokeWidth={2.5} />
                  </View>
                  <Text color="#EF4444" fontSize={rf(13.5)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1, marginLeft: rp(12) }}>
                    Delete selected message
                  </Text>
                </TouchableOpacity>
              </>
            )}

            {/* Cancel */}
            <View style={S.msgPopupDivider} />
            <TouchableOpacity activeOpacity={0.75} onPress={() => setActionMenu(null)} style={[S.msgPopupRow, { justifyContent: 'center' }]}>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                Cancel
              </Text>
            </TouchableOpacity>
          </View>
        </Pressable>
      )}

      {/* Image Viewer */}
      <ImageViewerModal
        visible={imageViewer.visible}
        uri={imageViewer.uri}
        caption={imageViewer.caption}
        onClose={() => setImageViewer({ visible: false, uri: null, caption: '' })}
      />

      {/* ── Full-Screen Video Player ── */}
      <Modal
        visible={videoPlayer.visible}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setVideoPlayer({ visible: false, uri: null })}
      >
        <View style={{
          flex: 1, backgroundColor: '#000',
          alignItems: 'center', justifyContent: 'center',
        }}>
          {/* Close button */}
          <TouchableOpacity
            onPress={() => setVideoPlayer({ visible: false, uri: null })}
            style={{
              position: 'absolute', top: safeTop + rp(16), right: rp(20), zIndex: 10,
              width: rs(44), height: rs(44), borderRadius: rs(22),
              backgroundColor: 'rgba(255,255,255,0.15)',
              alignItems: 'center', justifyContent: 'center',
              borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
            }}
          >
            <X size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>

          {videoPlayer.uri ? (
            <ExpoVideo
              source={{ uri: videoPlayer.uri }}
              style={{ width: wp(100), height: hp(70) }}
              useNativeControls
              resizeMode={ResizeMode.CONTAIN}
              shouldPlay
            />
          ) : null}
        </View>
      </Modal>

      {/* ── Forward Modal ── */}
      <Modal visible={forwardOpen} transparent animationType="slide" onRequestClose={() => !forwardSending && setForwardOpen(false)}>
        <View style={S.fwdBackdrop}>
          <View style={S.fwdSheet}>
            <View style={S.fwdHandle} />

            {/* Header */}
            <View style={S.fwdHeader}>
              <View style={S.fwdHeaderIc}>
                <Forward size={rs(18)} color="#FF5C00" strokeWidth={2.5} />
              </View>
              <View style={{ flex: 1 }}>
                <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>
                  Forward to...
                </Text>
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: 2 }}>
                  {forwardMsgs.length} {forwardMsgs.length === 1 ? 'message' : 'messages'} · pick recipients
                </Text>
              </View>
              <TouchableOpacity onPress={() => !forwardSending && setForwardOpen(false)} activeOpacity={0.7} style={S.fwdCloseBtn}>
                <X size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            {/* Search */}
            <View style={S.fwdSearchWrap}>
              <SearchIcon size={rs(15)} color="rgba(255,255,255,0.5)" strokeWidth={2.5} />
              <TextInput
                value={forwardSearch}
                onChangeText={setForwardSearch}
                placeholder="Search friends"
                placeholderTextColor="rgba(255,255,255,0.4)"
                style={S.fwdSearchInput}
                autoCorrect={false}
              />
            </View>

            {/* Friend list */}
            {forwardLoading ? (
              <View style={{ paddingVertical: rp(40), alignItems: 'center' }}>
                <WineGlassLoader size="small" color="#FF5C00" />
              </View>
            ) : (
              <FlatList
                data={(forwardFriends || []).filter(f => {
                  if (!forwardSearch) return true;
                  const q = forwardSearch.toLowerCase();
                  const fn = (f.firstName || f.name || '').toLowerCase();
                  const ln = (f.lastName || '').toLowerCase();
                  return fn.includes(q) || ln.includes(q);
                })}
                keyExtractor={(item, i) => String(item._id || item.id || i)}
                contentContainerStyle={{ paddingBottom: rp(80) }}
                style={{ maxHeight: hp(50) }}
                keyboardShouldPersistTaps="handled"
                ListEmptyComponent={
                  <View style={{ paddingVertical: rp(40), alignItems: 'center' }}>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} style={{ fontFamily: F.regular }}>
                      No friends found
                    </Text>
                  </View>
                }
                renderItem={({ item }) => {
                  const id = item._id || item.id;
                  const checked = forwardSelected.has(id);
                  const fName = `${item.firstName || ''} ${item.lastName || ''}`.trim() || item.name || 'User';
                  const imgUri = api.resolveImageUrl(item.profileImage);
                  return (
                    <TouchableOpacity activeOpacity={0.75} onPress={() => toggleForwardTarget(id)} style={S.fwdRow}>
                      <View style={S.fwdAvatar}>
                        {imgUri ? (
                          <Image source={{ uri: imgUri }} style={{ width: '100%', height: '100%' }} />
                        ) : item.avatarEmoji ? (
                          <Text fontSize={rf(20)}>{item.avatarEmoji}</Text>
                        ) : (
                          <Text color="#FF5C00" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>
                            {fName.charAt(0).toUpperCase()}
                          </Text>
                        )}
                      </View>
                      <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1 }} numberOfLines={1}>
                        {fName}
                      </Text>
                      <View style={[S.fwdCheck, checked && S.fwdCheckOn]}>
                        {checked && <Check size={rs(13)} color="#100A03" strokeWidth={3.5} />}
                      </View>
                    </TouchableOpacity>
                  );
                }}
              />
            )}

            {/* Footer */}
            <View style={S.fwdFooter}>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                {forwardSelected.size} selected
              </Text>
              <TouchableOpacity
                activeOpacity={0.85}
                disabled={forwardSelected.size === 0 || forwardSending}
                onPress={performForward}
                style={[S.fwdSendBtn, (forwardSelected.size === 0 || forwardSending) && { opacity: 0.5 }]}
              >
                {forwardSending ? (
                  <ActivityIndicator size="small" color="#100A03" />
                ) : (
                  <>
                    <Forward size={rs(15)} color="#100A03" strokeWidth={3} />
                    <Text color="#100A03" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 6 }}>
                      Forward
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Friend / Group Info Screen */}
      {infoOpen && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0E0E0E', zIndex: 1000 }}>
          {groupMode ? (
            <GroupInfoScreen
              group={group}
              onBack={() => setInfoOpen(false)}
              onLeave={() => { setInfoOpen(false); onBack?.(); }}
            />
          ) : (
            <FriendInfoScreen
              friend={friend}
              onBack={() => setInfoOpen(false)}
              isOwnProfile={false}
              onCall={onCall}
              onChatCleared={() => {
                setMsgs([]);
                setInfoOpen(false);
                loadMessages();
              }}
            />
          )}
        </View>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E', paddingTop: safeTop },
  bgWrap: { flex: 1, width: '100%' },
  bgImageStyle: { opacity: 0.35 },
  bgOverlay: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(10,10,10,0.62)' },

  particle1: { position: 'absolute', top: hp(15), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(255,159,67,0.2)', zIndex: 0 },
  particle2: { position: 'absolute', top: hp(40), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(255,140,26,0.15)', zIndex: 0 },
  particle3: { position: 'absolute', bottom: hp(30), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)', zIndex: 0 },

  header: { height: rs(62), paddingHorizontal: rp(12), flexDirection: 'row', alignItems: 'center', gap: rp(10), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)', backgroundColor: '#0E0E0E', zIndex: 1 },
  backBtn: { width: rs(38), height: rs(38), borderRadius: rs(19), backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  iconBtn: { width: rs(38), height: rs(38), borderRadius: rs(19), backgroundColor: 'rgba(255,255,255,0.07)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },

  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingTop: rp(80) },
  emptyIcon: { width: rs(80), height: rs(80), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },

  msgRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: rp(5),
    marginBottom: rp(3),
    maxWidth: '88%',
  },
  msgRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },

  bubble: {
    borderRadius: rs(18),
    paddingHorizontal: rp(12),
    paddingTop: rp(8),
    paddingBottom: rp(6),
    maxWidth: MAX_BUBBLE,
  },
  bubbleMe: {
    backgroundColor: '#FF5C00',
    borderBottomRightRadius: rs(4),
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 4,
  },
  bubbleOther: {
    backgroundColor: '#1C1C1C',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    borderBottomLeftRadius: rs(4),
  },
  typingBubble: {
    flexDirection: 'row',
    backgroundColor: '#1C1C1C',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(14), paddingVertical: rp(12),
    borderRadius: rs(18),
    borderBottomLeftRadius: rs(4),
    marginLeft: rp(8),
    minHeight: rs(36),
    alignItems: 'center', justifyContent: 'center',
  },

  /* Reply preview inside a message bubble */
  replyInBubble: {
    paddingLeft: rp(8), paddingVertical: rp(4), paddingRight: rp(6), marginBottom: rp(4),
    borderLeftWidth: 2.5,
    borderLeftColor: 'rgba(255,159,67,0.7)',
    backgroundColor: 'rgba(0,0,0,0.18)',
    borderRadius: 5,
  },

  /* Reply / Edit preview above the input bar */
  replyPreview: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(10), paddingHorizontal: rp(14),
    backgroundColor: 'rgba(255,159,67,0.10)',
    borderTopWidth: 1, borderTopColor: 'rgba(255,159,67,0.22)',
  },
  replyAccent: { width: 3, alignSelf: 'stretch', borderRadius: 2, backgroundColor: '#FF5C00' },
  replyClose: {
    width: rs(28), height: rs(28), borderRadius: rs(14),
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },

  /* Search input inside header */
  searchInputWrap: {
    flex: 1,
    flexDirection: 'row', alignItems: 'center',
    height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: rp(12),
    marginLeft: rp(12),
    gap: rp(8),
  },
  searchInputField: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(13),
    fontFamily: F.regular,
    padding: 0,
  },

  /* Pin badge on bubble */
  pinBadge: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: rp(7), paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.18)',
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.4)',
    marginBottom: rp(6),
  },

  /* Selection checkbox */
  selectionCheckbox: {
    position: 'absolute',
    top: rp(8),
    right: rp(8),
    zIndex: 10,
  },
  checkbox: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    borderWidth: 2,
    borderColor: 'rgba(255,255,255,0.4)',
    backgroundColor: 'rgba(0,0,0,0.3)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxSelected: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
  },

  /* Selected bubble highlight */
  bubbleSelected: {
    borderColor: '#FF5C00',
    borderWidth: 2,
    shadowColor: '#FF5C00',
    shadowOpacity: 0.35,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
  },
  /* Search-result match highlight */
  bubbleSearchHit: {
    borderColor: '#FBBF24',
    borderWidth: 2,
    shadowColor: '#FBBF24',
    shadowOpacity: 0.4,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
    elevation: 8,
    backgroundColor: 'rgba(251,191,36,0.10)',
  },
  /* Search results banner */
  searchHitsBanner: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(16), paddingVertical: rp(10),
    backgroundColor: 'rgba(251,191,36,0.10)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(251,191,36,0.30)',
    gap: rp(8),
  },

  /* Full emoji keyboard bottom sheet */
  emojiSheetBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
    zIndex: 9000, elevation: 9000,
  },
  emojiSheet: {
    backgroundColor: '#111111',
    borderTopLeftRadius: rs(22), borderTopRightRadius: rs(22),
    paddingHorizontal: rp(16), paddingTop: rp(8),
    borderTopWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
  },
  emojiSheetHandle: {
    alignSelf: 'center',
    width: rs(36), height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.22)',
    marginBottom: rp(8),
  },
  emojiSheetHead: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingVertical: rp(6), marginBottom: rp(8),
  },
  emojiSheetClose: {
    width: rs(28), height: rs(28), borderRadius: rs(14),
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  emojiCell: {
    width: rs(40), height: rs(40),
    borderRadius: rs(11),
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Reaction chips on a message bubble */
  reactionsRow: {
    position: 'absolute', bottom: -rs(13),
    flexDirection: 'row', gap: 3,
  },
  reactionChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: 6, paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.14)',
  },

  /* WhatsApp-style emoji reaction picker — floats above selection bar */
  reactPicker: {
    position: 'absolute', left: 0, right: 0,
    alignItems: 'center',
    zIndex: 8500, elevation: 8500,
  },
  reactPickerCard: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(8), paddingVertical: rp(6),
    borderRadius: 999,
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 12,
  },
  reactBtn: {
    width: rs(40), height: rs(40),
    borderRadius: rs(20),
    alignItems: 'center', justifyContent: 'center',
  },
  reactBtnPlus: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginLeft: 4,
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },

  /* Selection toolbar (overlays the regular header) */
  selectionBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(14), paddingBottom: rp(12),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,159,67,0.3)',
    zIndex: 8000, elevation: 8000,
  },
  selBarBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Selection 3-dot dropdown */
  selMenuBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 9000, elevation: 9000,
  },
  selMenuCard: {
    position: 'absolute',
    minWidth: rs(230),
    paddingVertical: rp(6),
    borderRadius: rs(18),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 16,
  },
  selMenuRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(11), paddingHorizontal: rp(12),
    gap: rp(10),
  },
  selMenuIc: {
    width: rs(34), height: rs(34), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  selMenuDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: rp(3), marginHorizontal: rp(10) },

  /* Message Info modal */
  infoBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: rp(24),
    zIndex: 9999, elevation: 9999,
  },
  infoCard: {
    width: '100%', maxWidth: rs(360),
    padding: rp(18), borderRadius: rs(20),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 16,
  },
  infoHead: { flexDirection: 'row', alignItems: 'center', marginBottom: rp(14) },
  infoHeadIc: {
    width: rs(36), height: rs(36), borderRadius: rs(10),
    backgroundColor: 'rgba(59,130,246,0.18)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rp(10),
  },
  infoClose: {
    width: rs(28), height: rs(28), borderRadius: rs(14),
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  infoBodyBox: {
    padding: rp(12), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    marginBottom: rp(14),
  },
  infoRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(7),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },

  /* Long-press message popup — 3-dot style list menu */
  msgPopupBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: rp(28),
    zIndex: 9999, elevation: 9999,
  },
  msgPopupCard: {
    width: '100%', maxWidth: rs(340),
    borderRadius: rs(20),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 18,
  },
  msgPopupHead: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(14), paddingVertical: rp(14),
    backgroundColor: 'rgba(255,159,67,0.07)',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,159,67,0.12)',
  },
  msgPopupDots: {
    width: rs(38), height: rs(38), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rp(12),
  },
  msgPopupDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)' },
  msgPopupRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(14), paddingVertical: rp(13),
    gap: rp(12),
  },
  msgPopupIc: {
    width: rs(38), height: rs(38), borderRadius: rs(11),
    alignItems: 'center', justifyContent: 'center',
  },

  /* Header 3-dot dropdown menu */
  headerMenuBackdrop: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 9000, elevation: 9000,
  },
  headerMenuCard: {
    position: 'absolute',
    minWidth: rs(224),
    paddingVertical: rp(6),
    borderRadius: rs(18),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 10 }, elevation: 16,
    overflow: 'hidden',
  },
  headerMenuRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(10), paddingHorizontal: rp(12),
    gap: rp(10),
  },
  headerMenuIc: {
    width: rs(34), height: rs(34), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  headerMenuDivider: { height: 1, backgroundColor: 'rgba(255,255,255,0.06)', marginVertical: rp(3), marginHorizontal: rp(10) },
  bubbleFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-end',
    marginTop: rp(1),
    marginRight: -rp(1),
  },

  mediaBubble: { borderRadius: rs(16), overflow: 'hidden', maxWidth: wp(70), position: 'relative' },
  mediaImage: { width: wp(65), height: wp(65), borderRadius: rs(12) },

  /* ── WhatsApp-style download overlay ── */
  dlOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.42)',
    alignItems: 'center', justifyContent: 'center',
    borderRadius: rs(12),
    zIndex: 4,
  },
  dlCircleWrap: {
    width: rs(52), height: rs(52), borderRadius: rs(26),
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center', justifyContent: 'center',
  },
  dlIconCenter: {
    position: 'absolute',
    alignItems: 'center', justifyContent: 'center',
  },
  dlPctText: {
    color: '#FFFFFF', fontSize: rf(11), fontFamily: F.semibold,
    marginTop: rp(6),
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  dlRetryText: {
    color: '#FFFFFF', fontSize: rf(11), fontFamily: F.medium,
    marginTop: rp(6),
    textShadowColor: 'rgba(0,0,0,0.6)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 3,
  },
  dlSavedBadge: {
    position: 'absolute', bottom: rp(32), right: rp(10),
    width: rs(20), height: rs(20), borderRadius: rs(10),
    backgroundColor: '#22C55E',
    alignItems: 'center', justifyContent: 'center',
    zIndex: 5,
  },

  /* ── Video thumbnail tile ── */
  videoThumb: {
    backgroundColor: '#0A0A14',
    alignItems: 'center', justifyContent: 'center',
  },
  videoDurBadge: {
    position: 'absolute', bottom: rp(8), left: rp(8),
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: rs(8), backgroundColor: 'rgba(0,0,0,0.62)',
  },
  videoPlayBtn: {
    position: 'absolute',
    width: rs(52), height: rs(52), borderRadius: rs(26),
    backgroundColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.45)',
  },
  videoPlayBtnReady: {
    backgroundColor: 'rgba(34,197,94,0.8)',
    borderColor: '#22C55E',
  },

  tapHintBadge: {
    position: 'absolute', top: rp(8), right: rp(8),
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.5)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
  },
  mediaCaption: { padding: rp(12), backgroundColor: 'rgba(0,0,0,0.3)' },

  /* ── Call history bubble ── */
  callBubble: {
    paddingVertical: rp(10),
    paddingHorizontal: rp(12),
    minWidth: wp(52),
  },
  callBubbleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
  },
  callIconCircle: {
    width: rs(36), height: rs(36), borderRadius: rs(18),
    backgroundColor: 'rgba(255,159,67,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  callIconCircleMissed: {
    backgroundColor: 'rgba(239,68,68,0.15)',
    borderColor: 'rgba(239,68,68,0.3)',
  },
  callBubbleLabel: {
    fontSize: rf(13),
    fontFamily: F.semibold,
    letterSpacing: 0.1,
  },
  callBubbleSub: {
    fontSize: rf(10),
    fontFamily: F.regular,
    color: 'rgba(255,255,255,0.45)',
    marginTop: rp(2),
  },
  callBubbleTime: {
    fontSize: rf(9),
    fontFamily: F.medium,
    color: 'rgba(255,255,255,0.45)',
  },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: rp(10),
    paddingHorizontal: rp(14),
    paddingTop: rp(10),
    paddingBottom: safeBottom > 0 ? safeBottom : rp(12),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
    backgroundColor: '#0E0E0E',
  },
  inputBarSafeArea: { height: 0 },

  /* Minimal sending loader — no card, just spinner */
  sendingOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    alignItems: 'center', justifyContent: 'center',
    zIndex: 9999, elevation: 9999,
  },
  attachBtn: { width: rs(42), height: rs(42), borderRadius: rs(21), backgroundColor: 'rgba(255,159,67,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)' },
  inputWrap: { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: '#1A1A1A', borderRadius: rs(24), paddingLeft: rp(16), paddingRight: rp(8), paddingVertical: rp(10), minHeight: rs(46), maxHeight: rs(110), borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  inputAttachInner: { paddingHorizontal: rp(6), paddingVertical: rp(4), justifyContent: 'center', alignItems: 'center' },
  input: { flex: 1, color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, minHeight: rs(20), maxHeight: rs(80), paddingVertical: 0, textAlignVertical: 'center', ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) },
  sendBtn: { width: rs(46), height: rs(46), borderRadius: rs(23), backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center', shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.4, shadowRadius: 8, elevation: 5 },
  sendBtnDisabled: { backgroundColor: 'rgba(255,159,67,0.35)', shadowOpacity: 0 },

  /* Typing label — shown between chat and input bar */
  typingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    paddingHorizontal: rp(18),
    paddingVertical: rp(6),
    backgroundColor: '#0E0E0E',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  typingLabelDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#10B981',
  },

  /* ── Forward Modal ── */
  fwdBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.6)',
    justifyContent: 'flex-end',
  },
  fwdSheet: {
    backgroundColor: '#0E0E0E',
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    paddingBottom: safeBottom + rp(14),
    maxHeight: hp(85),
    borderTopWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  fwdHandle: {
    width: rs(40), height: 4, borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.18)',
    alignSelf: 'center',
    marginTop: rp(8),
    marginBottom: rp(6),
  },
  fwdHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(10),
    gap: rp(10),
  },
  fwdHeaderIc: {
    width: rs(38), height: rs(38), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  fwdCloseBtn: {
    width: rs(34), height: rs(34), borderRadius: rs(11),
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  fwdSearchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginHorizontal: rp(16),
    marginTop: rp(6),
    marginBottom: rp(10),
    paddingHorizontal: rp(12),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
  },
  fwdSearchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(13),
    fontFamily: F.regular,
    padding: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  fwdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    paddingHorizontal: rp(16),
    paddingVertical: rp(10),
  },
  fwdAvatar: {
    width: rs(40), height: rs(40), borderRadius: rs(20),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  fwdCheck: {
    width: rs(22), height: rs(22), borderRadius: rs(11),
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.3)',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  fwdCheckOn: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
  },
  fwdFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(16),
    paddingTop: rp(12),
    paddingBottom: rp(6),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  fwdSendBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(20),
    paddingVertical: rp(11),
    borderRadius: rs(14),
    backgroundColor: '#FF5C00',
  },
});
