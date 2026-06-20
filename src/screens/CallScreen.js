import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Animated, Easing, Dimensions, Platform, View,
  TouchableOpacity, StyleSheet, Image, StatusBar,
} from 'react-native';
import { Text } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Phone, PhoneOff, Mic, MicOff, Video, VideoOff,
  Volume2, VolumeX, RotateCcw, MoreHorizontal, UserPlus,
  Minimize2, MessageSquare, CameraOff,
} from '@tamagui/lucide-icons';
import api from '../services/api';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';

// RTCView + WebRTC loaded dynamically — only works in native builds, not Expo Go
let RTCView = null;
try { RTCView = require('react-native-webrtc').RTCView; } catch (e) {
  console.warn('[Call] react-native-webrtc not available:', e?.message);
}
let webrtcService = null;
try { webrtcService = require('../services/webrtc').default; } catch (e) {
  console.warn('[Call] webrtc service not available:', e?.message);
}
import socketService from '../services/socket';

const { width: SW, height: SH } = Dimensions.get('window');

/* ─── Avatar with orange gradient ring ─── */
function CallAvatar({ name, size = 130, image, emoji, color = '#FF5C00', withRing = true }) {
  const inner = image ? (
    <Image source={{ uri: image }} style={{ width: size, height: size, borderRadius: size / 2 }} resizeMode="cover" />
  ) : emoji ? (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}20` }}>
      <Text style={{ fontSize: rf(size * 0.44), lineHeight: rf(size * 0.55) }}>{emoji}</Text>
    </View>
  ) : (
    <View style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center', backgroundColor: `${color}20` }}>
      <Text style={{ fontSize: rf(size * 0.42), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: -1 }}>
        {name ? name.charAt(0).toUpperCase() : '?'}
      </Text>
    </View>
  );

  if (withRing) {
    const ringSize = size + rs(8);
    return (
      <LinearGradient
        colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
        style={{
          width: ringSize, height: ringSize, borderRadius: ringSize / 2,
          padding: rs(3), alignItems: 'center', justifyContent: 'center',
          shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 8 },
          shadowOpacity: 0.55, shadowRadius: 20, elevation: 14,
        }}
      >
        <View style={{
          width: size, height: size, borderRadius: size / 2,
          overflow: 'hidden', backgroundColor: '#0E0E0E',
        }}>
          {inner}
        </View>
      </LinearGradient>
    );
  }
  return (
    <View style={{
      width: size, height: size, borderRadius: size / 2, overflow: 'hidden',
      backgroundColor: `${color}18`,
      borderWidth: 2.5, borderColor: `${color}40`,
      shadowColor: color, shadowOffset: { width: 0, height: 6 },
      shadowOpacity: 0.35, shadowRadius: 16, elevation: 10,
    }}>
      {inner}
    </View>
  );
}

/* ─── Control dot button ─── */
function Dot({ icon, label, onPress, active, danger, white, big }) {
  return (
    <TouchableOpacity activeOpacity={0.75} onPress={onPress} style={S.dotWrap}>
      <View style={[
        S.dotBtn,
        big && S.dotBig,
        active && S.dotActive,
        white && S.dotWhite,
        danger && S.dotDanger,
      ]}>
        {icon}
      </View>
      {!!label && (
        <Text style={[S.dotLabel, danger && { color: '#FF5F5F' }, white && { color: '#FFFFFF' }]}>
          {label}
        </Text>
      )}
    </TouchableOpacity>
  );
}

export default function CallScreen({ callData, onEnd }) {
  const {
    callId, type, isIncoming,
    callerName, receiverName,
    callerId, receiverId,
    offer, receiverOnline, delivered,
    callerImage, receiverImage,
    callerEmoji, receiverEmoji,
    callerColor, receiverColor,
  } = callData;

  const rawImage   = isIncoming ? callerImage : receiverImage;
  const otherImage = rawImage ? api.resolveImageUrl(rawImage) : null;
  const otherEmoji = isIncoming ? callerEmoji : receiverEmoji;
  const otherName  = isIncoming ? callerName : receiverName;
  const otherColor = (isIncoming ? callerColor : receiverColor) || '#FF5C00';

  // Start as 'calling' always — backend will confirm online status shortly
  // and the useEffect below will flip to 'ringing' when props update.
  const [status, setStatus] = useState(isIncoming ? 'incoming' : 'calling');
  const [duration, setDuration]     = useState(0);
  const [muted, setMuted]           = useState(false);
  // Default to speaker-on so audio is audible without holding phone to ear.
  // webrtc.js also calls setForceSpeakerphoneOn(true) on ICE connect.
  const [speakerOn, setSpeakerOn]   = useState(true);
  const [videoEnabled, setVideoEnabled] = useState(type === 'video');
  const [localStreamURL, setLocalStreamURL]   = useState(null);
  const [remoteStreamURL, setRemoteStreamURL] = useState(null);
  const [remoteVideoOff, setRemoteVideoOff]   = useState(false);
  const [connectionState, setConnectionState] = useState('new');

  const timerRef      = useRef(null);
  const pulseAnim     = useRef(new Animated.Value(1)).current;
  const pulseOpacity  = useRef(new Animated.Value(0.5)).current;
  const fadeAnim      = useRef(new Animated.Value(0)).current;
  const slideAnim     = useRef(new Animated.Value(60)).current;

  // ── callIdRef: always holds the latest callId without re-registering listeners ──
  // Outgoing calls start with callId=null (rendered immediately so user sees
  // "Calling…") then get the real ID from the backend callback.  Keeping a ref
  // that tracks the prop means socket listeners set up once always have the
  // current value — avoiding the race where callAccepted arrives during the
  // brief listener-teardown/re-add window caused by useEffect([callId]) deps.
  const callIdRef = useRef(callId);
  useEffect(() => { callIdRef.current = callId; }, [callId]);

  // ── React when backend tells us the receiver is online (prop arrives after mount) ──
  // HomeTabs first renders CallScreen with callId=null / receiverOnline=undefined,
  // then a moment later updates the props once the backend responds.
  // useState ignores subsequent initial values so we watch the props here.
  useEffect(() => {
    if (!isIncoming && (receiverOnline || delivered)) {
      setStatus(s => s === 'calling' ? 'ringing' : s);
    }
  }, [receiverOnline, delivered]);

  // Entrance
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 420, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 55, friction: 12 }),
    ]).start();
  }, []);

  // Pulse while ringing / connecting
  // 'calling' (offline) → slow calm pulse (1600ms)
  // 'ringing' (online)  → faster urgent pulse (900ms) like WhatsApp
  // 'incoming'          → medium pulse (1100ms)
  useEffect(() => {
    if (status === 'calling' || status === 'ringing' || status === 'incoming' || status === 'connecting') {
      const speed = status === 'ringing' ? 900 : status === 'calling' ? 1600 : 1100;
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim,    { toValue: status === 'ringing' ? 1.14 : 1.08, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulseAnim,    { toValue: 1, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      const fade = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseOpacity, { toValue: status === 'ringing' ? 1 : 0.7, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulseOpacity, { toValue: 0.15, duration: speed, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      pulse.start(); fade.start();
      return () => { pulse.stop(); fade.stop(); };
    }
  }, [status]);

  // Ringing timeout
  useEffect(() => {
    if (status === 'calling' || status === 'ringing') {
      const t = setTimeout(() => {
        setStatus('unavailable');
        webrtcService?.endCall();
        setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'unavailable' }), 3000);
      }, 45000);
      return () => clearTimeout(t);
    }
  }, [status]);

  // Duration timer
  useEffect(() => {
    if (status === 'connected') {
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  // WebRTC callbacks
  useEffect(() => {
    if (!webrtcService) return;
    webrtcService.onLocalStream  = (stream) => setLocalStreamURL(stream.toURL());
    webrtcService.onRemoteStream = (stream) => setRemoteStreamURL(stream.toURL());
    webrtcService.onCallEnded    = () => { setStatus('ended'); setTimeout(() => onEnd?.(), 2000); };
    webrtcService.onConnectionStateChange = (state) => {
      setConnectionState(state);
      // 'checking'  → ICE is negotiating  → show 'connecting' spinner
      // 'connected' → ICE path confirmed   → show live call UI + start timer
      // 'completed' → ICE fully settled    → same as connected
      if (state === 'checking') setStatus(s => (s === 'connecting' || s === 'ringing' || s === 'calling') ? 'connecting' : s);
      if (state === 'connected' || state === 'completed') setStatus('connected');
    };
    return () => {
      if (!webrtcService) return;
      webrtcService.onLocalStream = null;
      webrtcService.onRemoteStream = null;
      webrtcService.onCallEnded = null;
      webrtcService.onConnectionStateChange = null;
    };
  }, []);

  // Socket signaling
  // ⚑ IMPORTANT: callId is NOT in the dep array. Outgoing calls start with
  // callId=null and get the real ID a moment later via prop update. Including
  // callId in deps caused the effect to tear-down/re-add every listener during
  // that transition — creating a window where callAccepted could be missed and
  // startCall() would be called with null callId.
  // Instead we read callIdRef.current inside every listener (always fresh).
  useEffect(() => {
    const cleanup = webrtcService?.setupListeners({
      onCallEnded: () => { setStatus('ended'); setTimeout(() => onEnd?.(), 2000); },
      onMediaToggle: (data) => { if (data.mediaType === 'video') setRemoteVideoOff(!data.enabled); },
    });
    const unsubs = [];

    if (!isIncoming && receiverId) {
      // Flip calling → ringing whenever we learn the receiver is online
      const flipToRinging = () => setStatus(s => (s === 'calling' ? 'ringing' : s));

      unsubs.push(socketService.on('onlineStatus', (d) => {
        if (d.userId === receiverId && d.isOnline) flipToRinging();
      }));
      unsubs.push(socketService.on('callDelivered', (d) => {
        // callId may still be null when this fires — use ref
        if (!d.callId || d.callId === callIdRef.current) flipToRinging();
      }));
      // Check immediately if receiver is already online
      socketService.socket?.emit('user:check-online', { userId: receiverId }, (res) => {
        if (res?.isOnline) flipToRinging();
      });
    }

    unsubs.push(socketService.on('callAccepted', async (data) => {
      // Do NOT set 'connected' here — the call isn't actually connected yet.
      // ICE negotiation still needs to happen. onConnectionStateChange will
      // set 'connected' when ICE truly establishes a media path.
      setStatus('connecting');
      if (!isIncoming) {
        const cid = callIdRef.current;
        if (!cid) {
          console.warn('[Call] callAccepted — callId not yet set, aborting startCall');
          return;
        }
        try {
          await webrtcService?.startCall(cid, data.userId || receiverId, type);
        } catch (e) {
          showSnack(`⚠️ ${e?.message || 'Audio setup failed'}`);
          setStatus('ended');
          setTimeout(() => onEnd?.({ reason: 'audio_failed' }), 2500);
        }
      }
    }));

    unsubs.push(socketService.on('callDeclined', () => {
      setStatus('declined');
      webrtcService?.endCall();
      setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'declined' }), 2500);
    }));

    // NOTE: callEnded is handled exclusively via webrtcService.setupListeners()
    // (onCallEnded callback). Do NOT add a second listener here — it would fire
    // onEnd() twice and emit call:end to backend twice (double-dismiss loop).

    unsubs.push(socketService.on('callMissed', () => {
      setStatus('missed');
      webrtcService?.endCall();
      setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'no_answer' }), 3000);
    }));

    unsubs.push(socketService.on('callOffer', async (data) => {
      // Incoming side receives the offer from the caller after accepting.
      const cid = callIdRef.current;
      try {
        await webrtcService?.acceptCall(cid, data.callerId || callerId, type, data.offer);
      } catch (e) {
        showSnack(`⚠️ ${e?.message || 'Audio setup failed'}`);
        setStatus('ended');
        setTimeout(() => onEnd?.({ reason: 'audio_failed', missed: true }), 2500);
      }
    }));

    return () => { cleanup?.(); unsubs.forEach(u => u?.()); };
  // type and isIncoming are fixed for a call's lifetime — safe to use as deps.
  // callId is intentionally excluded — use callIdRef.current inside listeners.
  }, [isIncoming, type]);

  const formatDuration = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const handleAccept = useCallback(() => {
    try {
      const { isWebRTCAvailable } = require('../services/webrtc');
      if (!isWebRTCAvailable()) {
        showSnack('⚠️ Calls require the installed app');
        try { socketService.declineCall(callId); } catch {}
        setStatus('ended');
        setTimeout(() => onEnd?.({ reason: 'no_webrtc' }), 2500);
        return;
      }
    } catch {}
    socketService.acceptCall(callId, async (res) => {
      if (res?.success) {
        // Move to 'connecting' — NOT 'connected'. The call is accepted but
        // ICE negotiation hasn't started yet. onConnectionStateChange will
        // flip to 'connected' when the media path is actually established.
        setStatus('connecting');
        // Pre-warm microphone/camera while waiting for the offer.
        // The full WebRTC handshake happens in the callOffer listener.
        try {
          if (webrtcService && !webrtcService.localStream) {
            await webrtcService.getMedia(type === 'video' ? 'video' : 'voice');
          }
        } catch (e) {
          showSnack(`⚠️ ${e?.message || 'Microphone access required'}`);
          setStatus('ended');
          setTimeout(() => onEnd?.({ reason: 'no_media' }), 2000);
        }
      } else {
        showSnack(`⚠️ ${res?.error || 'Failed to accept'}`);
      }
    });
  }, [callId, type]);

  const handleDecline = useCallback(() => {
    socketService.declineCall(callId);
    webrtcService?.endCall();
    setStatus('ended');
    setTimeout(() => onEnd?.(), 1500);
  }, [callId]);

  const handleEnd = useCallback(() => {
    webrtcService?.endCall();
    setStatus('ended');
    setTimeout(() => onEnd?.({
      missed: false, type, receiverName: otherName,
      reason: 'ended', duration,
      at: Date.now(),
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    }), 1500);
  }, [duration, type, otherName]);

  const [snack, setSnack] = useState('');
  const snackTimer = useRef(null);
  const showSnack = useCallback((msg) => {
    setSnack(msg);
    if (snackTimer.current) clearTimeout(snackTimer.current);
    snackTimer.current = setTimeout(() => setSnack(''), 1800);
  }, []);

  const handleMute = useCallback(() => {
    setMuted(prev => {
      const next = !prev;
      try { webrtcService?.toggleMute(); } catch {}
      showSnack(next ? '🔇 Muted' : '🎤 Unmuted');
      return next;
    });
  }, [showSnack]);

  const handleToggleVideo = useCallback(() => {
    if (type !== 'video') { showSnack('📹 Video call only'); return; }
    setVideoEnabled(prev => {
      const next = !prev;
      try { webrtcService?.toggleCamera(); } catch {}
      showSnack(next ? '📹 Camera on' : '📷 Camera off');
      return next;
    });
  }, [type, showSnack]);

  const handleSwitchCamera = useCallback(() => {
    try { webrtcService?.switchCamera(); } catch {}
    showSnack('🔄 Camera flipped');
  }, [showSnack]);

  const handleToggleSpeaker = useCallback(() => {
    setSpeakerOn(prev => {
      const next = !prev;
      try { webrtcService?.toggleSpeaker(next); } catch {}
      showSnack(next ? '🔊 Speaker on' : '🔈 Earpiece');
      return next;
    });
  }, [showSnack]);

  const statusText = {
    incoming:    `Incoming ${type === 'video' ? 'Video' : 'Voice'} Call`,
    calling:     'Calling…',
    ringing:     'Ringing…',
    connecting:  'Connecting…',
    connected:   formatDuration(duration),
    ended:       'Call ended',
    missed:      'No answer',
    declined:    'Call declined',
    unavailable: `${otherName} is unavailable`,
  }[status] || 'Calling…';

  // WhatsApp-style sub-status shown below the main status
  const statusSub = {
    calling:    'Waiting for response…',
    ringing:    `${otherName?.split(' ')[0] || 'User'}'s phone is ringing`,
    connecting: 'Setting up call…',
    connected:  null,
    incoming:   null,
  }[status] ?? null;

  const isActive  = status === 'connected';
  const isEnded   = ['ended','unavailable','missed','declined'].includes(status);
  const isRinging = ['calling','ringing','incoming','connecting'].includes(status);
  const showVideo = type === 'video' && isActive;

  /* ─── Doodle background pattern ─── */
  const Doodle = () => (
    <View pointerEvents="none" style={S.doodleWrap}>
      {Array.from({ length: 14 }).map((_, row) => (
        <View key={row} style={S.doodleRow}>
          {['🍷','💬','📞','🎵','✨','🎉','🥂','🎤','💌','🍺','📱','💫'].map((e, col) => (
            <Text key={col} style={S.doodleEmoji}>{e}</Text>
          ))}
        </View>
      ))}
    </View>
  );

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" backgroundColor="#0E0E0E" translucent />

      {!webrtcService && (
        <View style={[S.expoGoBanner, { top: safeTop + rs(4) }]}>
          <Text style={{ color: '#FFFFFF', fontSize: rf(11), fontFamily: F.bold, textAlign: 'center' }}>
            📱 Audio/video requires a standalone build. Signaling only in Expo Go.
          </Text>
        </View>
      )}

      <Animated.View style={[S.container, { opacity: fadeAnim }]}>

        {/* ─── HIDDEN AUDIO ACTIVATOR ───────────────────────────────────────────
             react-native-webrtc requires a stream to be attached to an RTCView
             before audio tracks start playing. For voice-only calls we render a
             0×0 hidden view so the audio engine activates even though there is
             no visible video. Without this the remote audio is silent.          */}
        {remoteStreamURL && !showVideo && RTCView && (
          <RTCView
            streamURL={remoteStreamURL}
            style={{ width: 0, height: 0, position: 'absolute' }}
            objectFit="cover"
            mirror={false}
            zOrder={-1}
          />
        )}

        {/* ─── VIDEO MODE — remote stream ─── */}
        {showVideo && remoteStreamURL && !remoteVideoOff && (
          <RTCView streamURL={remoteStreamURL} style={S.remoteVideo} objectFit="cover" mirror={false} />
        )}
        {showVideo && (!remoteStreamURL || remoteVideoOff) && (
          <View style={S.remoteVideoOff}>
            <CameraOff size={rs(32)} color="rgba(255,255,255,0.35)" strokeWidth={1.8} />
            <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(13), fontFamily: F.medium, marginTop: rp(10) }}>
              Camera off
            </Text>
          </View>
        )}

        {/* Local PiP */}
        {showVideo && localStreamURL && videoEnabled && (
          <View style={S.pipWrap}>
            <RTCView streamURL={localStreamURL} style={S.pipVideo} objectFit="cover" mirror zOrder={1} />
            <TouchableOpacity style={S.pipFlip} onPress={handleSwitchCamera}>
              <RotateCcw size={rs(14)} color="#fff" strokeWidth={2.5} />
            </TouchableOpacity>
          </View>
        )}

        {/* ─── VOICE MODE ─── */}
        {!showVideo && (
          <>
            <View style={S.bgDark} />
            <Doodle />

            {/* Gradient overlay — top fade */}
            <View pointerEvents="none" style={S.topFade} />
            {/* Gradient overlay — bottom fade */}
            <View pointerEvents="none" style={S.bottomFade} />

            {/* ══ INCOMING LAYOUT ══ */}
            {status === 'incoming' ? (
              <>
                {/* Top: name + badge */}
                <View style={[S.inHeader, { paddingTop: safeTop + rp(44) }]}>
                  <View style={S.callTypePill}>
                    {type === 'video'
                      ? <Video size={rs(12)} color="#FF5C00" strokeWidth={2.5} />
                      : <Phone size={rs(12)} color="#FF5C00" strokeWidth={2.5} />}
                    <Text style={S.callTypeTxt}>
                      Incoming {type === 'video' ? 'Video' : 'Voice'} Call
                    </Text>
                  </View>
                  <Text style={S.inName}>{otherName || 'Unknown'}</Text>
                  <Text style={S.inSub}>DrinkBuddy</Text>
                </View>

                {/* Center avatar with pulse */}
                <Animated.View style={[S.inAvatarWrap, { transform: [{ scale: pulseAnim }] }]}>
                  <Animated.View style={[S.pulseRingA, { opacity: pulseOpacity }]} />
                  <Animated.View style={[S.pulseRingB, { opacity: pulseOpacity }]} />
                  <Animated.View style={[S.pulseRingC, { opacity: pulseOpacity }]} />
                  <CallAvatar
                    name={otherName} size={rs(140)}
                    image={otherImage} emoji={otherEmoji}
                    color={otherColor}
                  />
                </Animated.View>

                {/* Bottom: Decline / Accept / Message */}
                <View style={[S.inActions, { paddingBottom: safeBottom + rp(36) }]}>
                  {/* Decline */}
                  <TouchableOpacity activeOpacity={0.82} onPress={handleDecline} style={S.inActionItem}>
                    <View style={[S.inActionBtn, { backgroundColor: '#E83A3A' }]}>
                      <PhoneOff size={rs(26)} color="#FFFFFF" strokeWidth={2.5} />
                    </View>
                    <Text style={[S.inActionLbl, { color: '#FF5F5F' }]}>Decline</Text>
                  </TouchableOpacity>

                  {/* Accept */}
                  <TouchableOpacity activeOpacity={0.82} onPress={handleAccept} style={S.inActionItem}>
                    <LinearGradient
                      colors={['#4ADE80', '#22C55E']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                      style={S.inActionBtnGrad}
                    >
                      <Phone size={rs(26)} color="#FFFFFF" strokeWidth={2.5} />
                    </LinearGradient>
                    <Text style={[S.inActionLbl, { color: '#4ADE80' }]}>Accept</Text>
                  </TouchableOpacity>

                  {/* Message */}
                  <TouchableOpacity activeOpacity={0.82} onPress={handleDecline} style={S.inActionItem}>
                    <View style={S.inActionBtnGhost}>
                      <MessageSquare size={rs(24)} color="#FFFFFF" strokeWidth={2} />
                    </View>
                    <Text style={[S.inActionLbl, { color: 'rgba(255,255,255,0.55)' }]}>Message</Text>
                  </TouchableOpacity>
                </View>
              </>
            ) : (
              /* ══ ACTIVE / CALLING LAYOUT ══ */
              <>
                {/* Top bar */}
                <View style={[S.topBar, { paddingTop: safeTop + rp(10) }]}>
                  <TouchableOpacity activeOpacity={0.7} onPress={handleEnd} style={S.topBtn}>
                    <Minimize2 size={rs(17)} color="#FFFFFF" strokeWidth={2.5} />
                  </TouchableOpacity>
                  <View style={{ flex: 1, alignItems: 'center' }}>
                    <Text style={S.topName}>{otherName || 'Unknown'}</Text>
                    <Text style={[
                      S.topStatus,
                      isActive && { color: '#4ADE80' },
                      isEnded  && { color: '#FF5F5F' },
                      status === 'ringing' && { color: '#FF5C00' },
                    ]}>
                      {statusText}
                    </Text>
                    {statusSub ? (
                      <Text style={S.topSubStatus}>{statusSub}</Text>
                    ) : null}
                  </View>
                  <TouchableOpacity activeOpacity={0.7} style={S.topBtn}>
                    <UserPlus size={rs(17)} color="#FFFFFF" strokeWidth={2.5} />
                  </TouchableOpacity>
                </View>

                {/* Center avatar */}
                <Animated.View style={[
                  S.centerAvatar,
                  { transform: [{ scale: isRinging ? pulseAnim : 1 }, { translateY: slideAnim }] },
                ]}>
                  {isRinging && (
                    <>
                      <Animated.View style={[S.pulseRingA, { opacity: pulseOpacity }]} />
                      <Animated.View style={[S.pulseRingB, { opacity: pulseOpacity }]} />
                      <Animated.View style={[S.pulseRingC, { opacity: pulseOpacity }]} />
                    </>
                  )}
                  <CallAvatar
                    name={otherName} size={rs(148)}
                    image={otherImage} emoji={otherEmoji}
                    color={otherColor}
                    withRing={!isEnded}
                  />

                  {/* Call type badge below avatar */}
                  <View style={[S.callTypeBadge, status === 'ringing' && { borderColor: 'rgba(255,92,0,0.4)', backgroundColor: 'rgba(255,92,0,0.14)' }]}>
                    {type === 'video'
                      ? <Video size={rs(12)} color="#FF5C00" strokeWidth={2.5} />
                      : <Phone size={rs(12)} color="#FF5C00" strokeWidth={2.5} />}
                    <Text style={S.callTypeBadgeTxt}>
                      {type === 'video' ? 'Video' : 'Voice'} Call
                    </Text>
                    {status === 'ringing' && (
                      <View style={{ width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: '#FF5C00', marginLeft: rp(4) }} />
                    )}
                  </View>
                  {/* Sub-status below the badge */}
                  {statusSub ? (
                    <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(12), fontFamily: F.regular, marginTop: rp(8), textAlign: 'center' }}>
                      {statusSub}
                    </Text>
                  ) : null}
                </Animated.View>

                {/* Bottom control bar */}
                <Animated.View style={[S.bottomBarWrap, { paddingBottom: safeBottom + rp(24), transform: [{ translateY: slideAnim }] }]}>
                  <View style={S.bottomBar}>
                    {/* Row 1: secondary controls */}
                    <View style={S.dotRow}>
                      <Dot
                        icon={<MoreHorizontal size={rs(20)} color="rgba(255,255,255,0.85)" strokeWidth={2} />}
                        label="More"
                        onPress={() => showSnack('More options — coming soon')}
                      />
                      <Dot
                        icon={type === 'video' && !videoEnabled
                          ? <VideoOff size={rs(20)} color="#FF5C00" strokeWidth={2} />
                          : <Video size={rs(20)} color="rgba(255,255,255,0.85)" strokeWidth={2} />}
                        label="Video"
                        onPress={handleToggleVideo}
                        active={type === 'video' && !videoEnabled}
                      />
                      <Dot
                        icon={<Volume2 size={rs(20)} color={speakerOn ? '#0E0E0E' : 'rgba(255,255,255,0.85)'} strokeWidth={2} />}
                        label="Speaker"
                        onPress={handleToggleSpeaker}
                        white={speakerOn}
                      />
                      <Dot
                        icon={muted
                          ? <MicOff size={rs(20)} color="#FF5C00" strokeWidth={2} />
                          : <Mic size={rs(20)} color="rgba(255,255,255,0.85)" strokeWidth={2} />}
                        label={muted ? 'Unmute' : 'Mute'}
                        onPress={handleMute}
                        active={muted}
                      />
                    </View>

                    {/* Divider */}
                    <View style={S.barDivider} />

                    {/* End call button — full width */}
                    <TouchableOpacity activeOpacity={0.82} onPress={handleEnd} style={S.endCallBtn}>
                      <LinearGradient
                        colors={['#FF4545', '#E83A3A']}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                        style={S.endCallGrad}
                      >
                        <PhoneOff size={rs(22)} color="#FFFFFF" strokeWidth={2.5} />
                        <Text style={S.endCallTxt}>End Call</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  </View>
                </Animated.View>
              </>
            )}
          </>
        )}

        {/* ─── VIDEO MODE overlay UI ─── */}
        {showVideo && (
          <>
            {/* Top gradient fade for readability */}
            <View pointerEvents="none" style={S.videoTopFade} />
            <View pointerEvents="none" style={S.videoBottomFade} />

            <View style={[S.topBar, S.topBarVideo, { paddingTop: safeTop + rp(10) }]}>
              <TouchableOpacity activeOpacity={0.7} onPress={handleEnd} style={S.topBtn}>
                <Minimize2 size={rs(17)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <View style={{ flex: 1, alignItems: 'center' }}>
                <Text style={S.topName}>{otherName}</Text>
                <Text style={[S.topStatus, isActive && { color: '#4ADE80' }]}>{statusText}</Text>
              </View>
              <TouchableOpacity activeOpacity={0.7} style={S.topBtn}>
                <UserPlus size={rs(17)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>

            <View style={[S.bottomBarWrap, { paddingBottom: safeBottom + rp(24) }]}>
              <View style={[S.bottomBar, S.bottomBarVideo]}>
                <View style={S.dotRow}>
                  <Dot
                    icon={<RotateCcw size={rs(20)} color="rgba(255,255,255,0.9)" strokeWidth={2} />}
                    label="Flip"
                    onPress={handleSwitchCamera}
                  />
                  <Dot
                    icon={videoEnabled
                      ? <Video size={rs(20)} color="rgba(255,255,255,0.9)" strokeWidth={2} />
                      : <VideoOff size={rs(20)} color="#FF5C00" strokeWidth={2} />}
                    label="Camera"
                    onPress={handleToggleVideo}
                    active={!videoEnabled}
                  />
                  <Dot
                    icon={<Volume2 size={rs(20)} color={speakerOn ? '#0E0E0E' : 'rgba(255,255,255,0.9)'} strokeWidth={2} />}
                    label="Speaker"
                    onPress={handleToggleSpeaker}
                    white={speakerOn}
                  />
                  <Dot
                    icon={muted
                      ? <MicOff size={rs(20)} color="#FF5C00" strokeWidth={2} />
                      : <Mic size={rs(20)} color="rgba(255,255,255,0.9)" strokeWidth={2} />}
                    label={muted ? 'Unmute' : 'Mute'}
                    onPress={handleMute}
                    active={muted}
                  />
                </View>
                <View style={S.barDivider} />
                <TouchableOpacity activeOpacity={0.82} onPress={handleEnd} style={S.endCallBtn}>
                  <LinearGradient
                    colors={['#FF4545', '#E83A3A']}
                    start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                    style={S.endCallGrad}
                  >
                    <PhoneOff size={rs(22)} color="#FFFFFF" strokeWidth={2.5} />
                    <Text style={S.endCallTxt}>End Call</Text>
                  </LinearGradient>
                </TouchableOpacity>
              </View>
            </View>
          </>
        )}

        {/* Snackbar */}
        {!!snack && (
          <View pointerEvents="none" style={[S.snack, { top: safeTop + rs(76) }]}>
            <View style={S.snackInner}>
              <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold }}>{snack}</Text>
            </View>
          </View>
        )}

      </Animated.View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  expoGoBanner: {
    position: 'absolute', left: rp(12), right: rp(12),
    zIndex: 100, backgroundColor: 'rgba(239,68,68,0.85)',
    borderRadius: rs(10), paddingHorizontal: rp(14), paddingVertical: rp(8),
  },

  container: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 999, backgroundColor: '#0E0E0E',
  },

  /* ── Voice background ── */
  bgDark: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#0E0E0E',
  },
  doodleWrap: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    opacity: 0.04, flexDirection: 'column', justifyContent: 'space-around',
  },
  doodleRow: { flexDirection: 'row', justifyContent: 'space-around' },
  doodleEmoji: { fontSize: rf(20), color: '#FF5C00' },

  topFade: {
    position: 'absolute', top: 0, left: 0, right: 0, height: SH * 0.28,
    backgroundColor: 'transparent',
    // soft fade handled by bgDark behind it
  },
  bottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: SH * 0.35,
    backgroundColor: 'transparent',
  },

  /* ── Top bar ── */
  topBar: {
    position: 'absolute', top: 0, left: 0, right: 0,
    paddingHorizontal: rp(14), paddingBottom: rp(14),
    flexDirection: 'row', alignItems: 'center', gap: rp(10), zIndex: 10,
  },
  topBarVideo: {
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  topBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(20),
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  topName: {
    fontSize: rf(18), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: -0.3,
  },
  topStatus: {
    fontSize: rf(13), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.55)', marginTop: rs(2),
  },
  topSubStatus: {
    fontSize: rf(11), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.35)', marginTop: rs(2),
  },

  /* ── Incoming header ── */
  inHeader: {
    position: 'absolute', top: 0, left: 0, right: 0,
    alignItems: 'center', zIndex: 6, paddingHorizontal: rp(20),
  },
  callTypePill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    backgroundColor: 'rgba(255,92,0,0.12)',
    borderRadius: rs(20), paddingHorizontal: rp(14), paddingVertical: rp(6),
    borderWidth: 1, borderColor: 'rgba(255,92,0,0.25)',
    marginBottom: rp(16),
  },
  callTypeTxt: {
    fontSize: rf(12), fontFamily: F.semibold, color: '#FF5C00', letterSpacing: 0.3,
  },
  inName: {
    fontSize: rf(30), fontFamily: F.bold, color: '#FFFFFF',
    letterSpacing: -0.5, marginBottom: rp(6), textAlign: 'center',
  },
  inSub: {
    fontSize: rf(14), fontFamily: F.regular, color: 'rgba(255,255,255,0.45)',
  },

  /* ── Pulse rings ── */
  pulseRingA: {
    position: 'absolute',
    width: rs(230), height: rs(230), borderRadius: rs(115),
    borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.25)',
  },
  pulseRingB: {
    position: 'absolute',
    width: rs(285), height: rs(285), borderRadius: rs(143),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.13)',
  },
  pulseRingC: {
    position: 'absolute',
    width: rs(340), height: rs(340), borderRadius: rs(170),
    borderWidth: 0.5, borderColor: 'rgba(255,159,67,0.07)',
  },

  /* ── Incoming avatar wrap ── */
  inAvatarWrap: {
    position: 'absolute', top: '38%', left: 0, right: 0,
    alignItems: 'center', justifyContent: 'center', zIndex: 4,
  },

  /* ── Incoming actions ── */
  inActions: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-around', paddingHorizontal: rp(24), zIndex: 5,
  },
  inActionItem: { alignItems: 'center', minWidth: rs(76) },
  inActionBtn: {
    width: rs(68), height: rs(68), borderRadius: rs(34),
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.45, shadowRadius: 16 },
      android: { elevation: 12 },
    }),
  },
  inActionBtnGrad: {
    width: rs(68), height: rs(68), borderRadius: rs(34),
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#22C55E', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.5, shadowRadius: 18 },
      android: { elevation: 12 },
    }),
  },
  inActionBtnGhost: {
    width: rs(68), height: rs(68), borderRadius: rs(34),
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  inActionLbl: {
    fontSize: rf(12), fontFamily: F.semibold, marginTop: rp(10), letterSpacing: 0.2,
  },

  /* ── Center avatar (calling/active) ── */
  centerAvatar: {
    position: 'absolute', top: '28%', left: 0, right: 0,
    alignItems: 'center', justifyContent: 'center', zIndex: 4,
  },

  callTypeBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    marginTop: rp(20),
    backgroundColor: 'rgba(255,159,67,0.10)',
    borderRadius: rs(16), paddingHorizontal: rp(14), paddingVertical: rp(6),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },
  callTypeBadgeTxt: {
    fontSize: rf(12), fontFamily: F.semibold, color: '#FF5C00',
  },

  /* ── Bottom control bar ── */
  bottomBarWrap: {
    position: 'absolute', bottom: 0, left: 0, right: 0,
    paddingHorizontal: rp(16), alignItems: 'center', zIndex: 10,
  },
  bottomBar: {
    width: '100%',
    backgroundColor: 'rgba(22,22,22,0.94)',
    borderRadius: rs(28),
    paddingHorizontal: rp(18),
    paddingVertical: rp(18),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: -4 }, shadowOpacity: 0.3, shadowRadius: 20 },
      android: { elevation: 16 },
    }),
  },
  bottomBarVideo: {
    backgroundColor: 'rgba(14,14,14,0.88)',
  },
  dotRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  barDivider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.07)', marginVertical: rp(14),
  },

  /* Dot button */
  dotWrap: { alignItems: 'center', flex: 1 },
  dotBtn: {
    width: rs(52), height: rs(52), borderRadius: rs(26),
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  dotBig:    { width: rs(60), height: rs(60), borderRadius: rs(30) },
  dotActive: { backgroundColor: 'rgba(255,159,67,0.18)', borderColor: 'rgba(255,159,67,0.3)' },
  dotWhite:  { backgroundColor: '#FFFFFF', borderColor: '#FFFFFF' },
  dotDanger: {
    backgroundColor: '#E83A3A', borderColor: '#E83A3A',
    ...Platform.select({
      ios: { shadowColor: '#E83A3A', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.5, shadowRadius: 12 },
      android: { elevation: 8 },
    }),
  },
  dotLabel: {
    fontSize: rf(10), fontFamily: F.medium,
    color: 'rgba(255,255,255,0.5)', marginTop: rp(6), letterSpacing: 0.2,
  },

  /* End call button */
  endCallBtn: {
    borderRadius: rs(18), overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#E83A3A', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.45, shadowRadius: 14 },
      android: { elevation: 8 },
    }),
  },
  endCallGrad: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: rp(10), height: rs(52), borderRadius: rs(18),
  },
  endCallTxt: {
    fontSize: rf(15), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: 0.3,
  },

  /* ── Video streams ── */
  remoteVideo: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#000',
  },
  remoteVideoOff: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#0A0A0A', alignItems: 'center', justifyContent: 'center',
  },
  pipWrap: {
    position: 'absolute',
    top: Platform.OS === 'web' ? rs(20) : rs(64),
    right: rp(14),
    width: rs(110), height: rs(152),
    borderRadius: rs(18), overflow: 'hidden',
    borderWidth: 2.5, borderColor: '#FF5C00',
    zIndex: 20,
    ...Platform.select({
      ios: { shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 14 },
      android: { elevation: 10 },
    }),
  },
  pipVideo: { width: '100%', height: '100%' },
  pipFlip: {
    position: 'absolute', bottom: rs(8), right: rs(8),
    width: rs(30), height: rs(30), borderRadius: rs(15),
    backgroundColor: 'rgba(0,0,0,0.5)', alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
  },

  videoTopFade: {
    position: 'absolute', top: 0, left: 0, right: 0, height: rs(120),
    backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 5,
  },
  videoBottomFade: {
    position: 'absolute', bottom: 0, left: 0, right: 0, height: rs(220),
    backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 5,
  },

  /* ── Snackbar ── */
  snack: {
    position: 'absolute', left: 0, right: 0,
    alignItems: 'center', zIndex: 50,
  },
  snackInner: {
    paddingHorizontal: rp(18), paddingVertical: rp(9),
    borderRadius: rs(22), backgroundColor: 'rgba(0,0,0,0.72)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.18)',
  },
});
