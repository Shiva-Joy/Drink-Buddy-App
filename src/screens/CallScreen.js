import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Animated, Easing, Dimensions, Platform, View, TouchableOpacity, StyleSheet } from 'react-native';
import { Text } from 'tamagui';
import {
  Phone, PhoneOff, Mic, MicOff, Video, VideoOff,
  Volume2, VolumeX, RotateCcw, CameraIcon,
} from '@tamagui/lucide-icons';
import { rs, rf, rp } from '../utils/responsive';
import { colors } from '../theme/responsive';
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

function CallAvatar({ name, size = 110, color = '#C084FC' }) {
  return (
    <View style={[styles.avatar, {
      width: rs(size),
      height: rs(size),
      borderRadius: rs(size) / 2,
      borderColor: `${color}25`,
      backgroundColor: `${color}10`,
    }]}>
      <View style={[styles.avatarInner, {
        width: rs(size) - rs(8),
        height: rs(size) - rs(8),
        borderRadius: (rs(size) - rs(8)) / 2,
        backgroundColor: `${color}18`,
      }]}>
        <Text color={color} fontSize={rf(size * 0.35)} fontWeight="900" letterSpacing={-0.5}>
          {name ? name.charAt(0).toUpperCase() : '?'}
        </Text>
      </View>
    </View>
  );
}

export default function CallScreen({ callData, onEnd }) {
  const { callId, type, isIncoming, callerName, receiverName, receiverColor, callerId, receiverId, offer } = callData;

  const otherName = isIncoming ? callerName : receiverName;
  const otherColor = receiverColor || '#C084FC';

  // Check if user is online to show "Ringing..." vs "Calling..."
  const [status, setStatus] = useState(isIncoming ? 'incoming' : 'calling');
  const [duration, setDuration] = useState(0);
  const [muted, setMuted] = useState(false);
  const [speakerOn, setSpeakerOn] = useState(false);
  const [videoEnabled, setVideoEnabled] = useState(type === 'video');
  const [localStreamURL, setLocalStreamURL] = useState(null);
  const [remoteStreamURL, setRemoteStreamURL] = useState(null);
  const [remoteVideoOff, setRemoteVideoOff] = useState(false);
  const [connectionState, setConnectionState] = useState('new');

  const timerRef = useRef(null);
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const pulseOpacity = useRef(new Animated.Value(0.6)).current;
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(50)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;

  // Entrance animation
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, useNativeDriver: true, tension: 50, friction: 12 }),
    ]).start();
  }, []);

  // Pulse while ringing
  useEffect(() => {
    if (status === 'calling' || status === 'ringing' || status === 'incoming') {
      const pulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.12, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      const opacityPulse = Animated.loop(
        Animated.sequence([
          Animated.timing(pulseOpacity, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(pulseOpacity, { toValue: 0.4, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      const glow = Animated.loop(
        Animated.sequence([
          Animated.timing(glowAnim, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
          Animated.timing(glowAnim, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        ])
      );
      pulse.start();
      opacityPulse.start();
      glow.start();
      return () => { pulse.stop(); opacityPulse.stop(); glow.stop(); };
    }
  }, [status]);

  // Ringing timeout — if no answer after 45s, show "Unavailable" then end
  useEffect(() => {
    if (status === 'calling' || status === 'ringing') {
      const timeout = setTimeout(() => {
        setStatus('unavailable');
        webrtcService?.endCall();
        setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'unavailable' }), 3000);
      }, 45000);
      return () => clearTimeout(timeout);
    }
  }, [status]);

  // Duration timer
  useEffect(() => {
    if (status === 'connected') {
      timerRef.current = setInterval(() => setDuration(d => d + 1), 1000);
    }
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, [status]);

  // Setup WebRTC callbacks
  useEffect(() => {
    if (!webrtcService) return;
    webrtcService.onLocalStream = (stream) => {
      console.log('[Call] Local stream ready');
      setLocalStreamURL(stream.toURL());
    };
    webrtcService.onRemoteStream = (stream) => {
      console.log('[Call] Remote stream ready');
      setRemoteStreamURL(stream.toURL());
    };
    webrtcService.onCallEnded = () => {
      setStatus('ended');
      setTimeout(() => onEnd?.(), 2000);
    };
    webrtcService.onConnectionStateChange = (state) => {
      setConnectionState(state);
      if (state === 'connected') setStatus('connected');
    };

    return () => {
      if (!webrtcService) return;
      webrtcService.onLocalStream = null;
      webrtcService.onRemoteStream = null;
      webrtcService.onCallEnded = null;
      webrtcService.onConnectionStateChange = null;
    };
  }, []);

  // Setup socket listeners for WebRTC signaling
  useEffect(() => {
    const cleanup = webrtcService?.setupListeners({
      onOffer: async (data) => {
        // For incoming calls, the offer comes with the call data
      },
      onCallEnded: () => {
        setStatus('ended');
        setTimeout(() => onEnd?.(), 2000);
      },
      onMediaToggle: (data) => {
        if (data.mediaType === 'video') setRemoteVideoOff(!data.enabled);
      },
    });

    const unsubs = [];

    // Check receiver online status to show "Ringing" vs "Calling"
    if (!isIncoming && receiverId) {
      unsubs.push(socketService.on('user:online-status', (data) => {
        if (data.userId === receiverId) {
          if (data.isOnline) setStatus(s => s === 'calling' ? 'ringing' : s);
        }
      }));
      // Request online status
      socketService.socket?.emit('user:check-online', { userId: receiverId }, (res) => {
        if (res?.isOnline) setStatus(s => s === 'calling' ? 'ringing' : s);
      });
    }
    unsubs.push(socketService.on('callAccepted', async (data) => {
      console.log('[Call] Accepted — starting WebRTC');
      setStatus('connected');
      if (!isIncoming) {
        try {
          await webrtcService?.startCall(callId, data.userId || callData.receiverId, type);
        } catch (e) { console.error('[Call] startCall error:', e); }
      }
    }));

    unsubs.push(socketService.on('callDeclined', () => {
      setStatus('declined');
      webrtcService?.endCall();
      setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'declined' }), 2500);
    }));

    unsubs.push(socketService.on('callEnded', () => {
      setStatus('ended');
      webrtcService?.endCall();
      setTimeout(() => onEnd?.(), 2000);
    }));

    unsubs.push(socketService.on('callMissed', () => {
      setStatus('missed');
      webrtcService?.endCall();
      setTimeout(() => onEnd?.({ missed: true, type, receiverName: otherName, reason: 'no_answer' }), 3000);
    }));

    // WebRTC offer (for the callee)
    unsubs.push(socketService.on('callOffer', async (data) => {
      console.log('[Call] Received WebRTC offer');
      try {
        await webrtcService?.acceptCall(callId, data.callerId, type, data.offer);
      } catch (e) { console.error('[Call] acceptCall error:', e); }
    }));

    return () => {
      cleanup?.();
      unsubs.forEach(u => u?.());
    };
  }, [callId, type, isIncoming]);

  const formatDuration = (s) => {
    const m = Math.floor(s / 60);
    const sec = s % 60;
    return `${m}:${sec < 10 ? '0' : ''}${sec}`;
  };

  const handleAccept = useCallback(() => {
    socketService.acceptCall(callId, async (res) => {
      if (res?.success) {
        setStatus('connected');
        // If we have the offer from the caller, set up WebRTC
        if (offer) {
          try {
            await webrtcService?.acceptCall(callId, callerId, type, offer);
          } catch (e) { console.error('[Call] acceptCall error:', e); }
        }
      }
    });
  }, [callId, callerId, type, offer]);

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

  const handleMute = useCallback(() => {
    const isMuted = webrtcService?.toggleMute();
    setMuted(isMuted);
  }, []);

  const handleToggleVideo = useCallback(() => {
    const isOff = webrtcService?.toggleCamera();
    setVideoEnabled(!isOff);
  }, []);

  const handleSwitchCamera = useCallback(() => {
    webrtcService?.switchCamera();
  }, []);

  const handleToggleSpeaker = useCallback(() => {
    const newState = !speakerOn;
    const result = webrtcService?.toggleSpeaker(newState);
    if (result !== false) {
      setSpeakerOn(newState);
    }
  }, [speakerOn]);

  const statusText = {
    incoming: 'Incoming call...',
    calling: 'Calling...',
    ringing: 'Ringing...',
    connected: formatDuration(duration),
    ended: 'Call ended',
    missed: 'No answer',
    declined: 'Call declined',
    unavailable: `${otherName} is unavailable`,
  }[status] || 'Calling...';

  const isActive = status === 'connected';
  const isEnded = status === 'ended' || status === 'unavailable' || status === 'missed' || status === 'declined';
  const isRinging = status === 'calling' || status === 'ringing' || status === 'incoming';
  const showVideo = type === 'video' && isActive;

  return (
    <View style={styles.root}>
      <Animated.View style={[styles.container, { opacity: fadeAnim }]}>
      {/* Video streams */}
      {showVideo && remoteStreamURL && !remoteVideoOff && (
        <RTCView
          streamURL={remoteStreamURL}
          style={styles.remoteVideo}
          objectFit="cover"
          mirror={false}
        />
      )}

      {/* Remote video off — show avatar */}
      {showVideo && (!remoteStreamURL || remoteVideoOff) && (
        <View style={styles.remoteVideoOff}>
          <CallAvatar name={otherName} size={80} color={otherColor} />
          <Text color="#9CA3AF" fontSize={rf(12)} marginTop={rs(12)} fontWeight="600">Camera off</Text>
        </View>
      )}

      {/* Local video (small PIP) */}
      {showVideo && localStreamURL && videoEnabled && (
        <View style={styles.localVideoContainer}>
          <RTCView
            streamURL={localStreamURL}
            style={styles.localVideo}
            objectFit="cover"
            mirror={true}
            zOrder={1}
          />
          <TouchableOpacity style={styles.switchCameraBtn} onPress={handleSwitchCamera}>
            <RotateCcw size={rs(14)} color="#fff" />
          </TouchableOpacity>
        </View>
      )}

      {/* Background gradient overlay */}
      {!showVideo && (
        <>
          <View style={styles.bgBase} />
          <View style={[styles.bgAccentTop, { backgroundColor: `${otherColor}05` }]} />
          <Animated.View style={[styles.bgGlowOrb, {
            backgroundColor: `${otherColor}08`,
            opacity: isRinging ? pulseOpacity : 0.3,
          }]} />
        </>
      )}

      <Animated.View style={[styles.content, { transform: [{ translateY: slideAnim }] }]}>
        {/* Call type badge */}
        <View style={styles.typeBadge}>
          <View style={styles.typeBadgeIcon}>
            {type === 'video' ? <Video size={rs(13)} color="#C084FC" /> : <Phone size={rs(13)} color="#C084FC" />}
          </View>
          <Text color="#6B7280" fontSize={rf(11)} fontWeight="700" letterSpacing={0.8} textTransform="uppercase">
            {type === 'video' ? 'Video Call' : 'Voice Call'}
          </Text>
        </View>

        {/* Avatar with pulse rings */}
        {(!showVideo || !isActive) && (
          <Animated.View style={[styles.avatarSection, { transform: [{ scale: pulseAnim }] }]}>
            {isRinging && (
              <>
                <Animated.View style={[styles.pulseRing1, { borderColor: `${otherColor}12`, opacity: pulseOpacity }]} />
                <Animated.View style={[styles.pulseRing2, { borderColor: `${otherColor}18`, opacity: pulseOpacity }]} />
                <Animated.View style={[styles.pulseRing3, { borderColor: `${otherColor}08`, opacity: pulseOpacity }]} />
              </>
            )}
            <CallAvatar name={otherName} size={110} color={otherColor} />
          </Animated.View>
        )}

        {/* Name */}
        <Text
          color="#252936"
          fontSize={rf(28)}
          fontWeight="900"
          marginBottom={rs(6)}
          letterSpacing={-0.5}
        >
          {otherName || 'Unknown'}
        </Text>

        {/* Status */}
        <View style={styles.statusRow}>
          {isActive && (
            <View style={styles.activeDotContainer}>
              <View style={styles.activeDotOuter} />
              <View style={styles.activeDot} />
            </View>
          )}
          <Text
            color={isActive ? '#C084FC' : isEnded ? '#EF4444' : status === 'ringing' ? '#3B82F6' : '#9CA3AF'}
            fontSize={rf(15)}
            fontWeight="700"
            letterSpacing={isActive ? 1.5 : 0.3}
          >
            {statusText}
          </Text>
        </View>

        {/* Connection quality */}
        {isActive && (
          <View style={styles.connectionBadge}>
            <View style={[styles.connectionDot, {
              backgroundColor: connectionState === 'connected' ? '#C084FC' : '#C084FC',
            }]} />
            <Text color="#9CA3AF" fontSize={rf(10)} fontWeight="600" letterSpacing={0.3}>
              {connectionState === 'connected' ? 'Stable connection' : connectionState === 'checking' ? 'Connecting...' : ''}
            </Text>
          </View>
        )}

        {/* Media controls (visible during ringing AND connected) */}
        {(isRinging || isActive) && (
          <View style={styles.controlsRow}>
            <ControlButton
              icon={muted ? <MicOff size={rs(22)} color="#EF4444" /> : <Mic size={rs(22)} color="#252936" />}
              label={muted ? 'Unmute' : 'Mute'}
              active={muted}
              activeColor="#FEE2E2"
              onPress={handleMute}
            />
            <ControlButton
              icon={speakerOn ? <Volume2 size={rs(22)} color="#C084FC" /> : <VolumeX size={rs(22)} color="#252936" />}
              label="Speaker"
              active={speakerOn}
              activeColor="#DCFCE7"
              onPress={handleToggleSpeaker}
            />
            {type === 'video' && (
              <ControlButton
                icon={videoEnabled ? <Video size={rs(22)} color="#252936" /> : <VideoOff size={rs(22)} color="#EF4444" />}
                label="Camera"
                active={!videoEnabled}
                activeColor="#FEE2E2"
                onPress={handleToggleVideo}
              />
            )}
          </View>
        )}

        {/* Bottom actions */}
        <View style={styles.bottomActions}>
          {status === 'incoming' ? (
            <View style={styles.incomingActions}>
              <ActionButton color="#EF4444" icon={<PhoneOff size={rs(26)} color="#fff" />} label="Decline" onPress={handleDecline} />
              <ActionButton color="#C084FC" icon={<Phone size={rs(26)} color="#FFFFFF" />} label="Accept" onPress={handleAccept} />
            </View>
          ) : isEnded ? (
            <View style={styles.endedActions}>
              {(status === 'unavailable' || status === 'missed' || status === 'declined') && (
                <View style={styles.missedBadge}>
                  <PhoneOff size={rs(13)} color="#EF4444" />
                  <Text color="#EF4444" fontSize={rf(12)} fontWeight="700">
                    {status === 'declined' ? 'Call declined' : 'No answer'}
                  </Text>
                </View>
              )}
              <ActionButton
                color="#F0F1F3"
                icon={<RotateCcw size={rs(22)} color="#252936" />}
                label="Close"
                onPress={() => onEnd?.({
                  missed: status !== 'ended',
                  type,
                  receiverName: otherName,
                  reason: status,
                  duration,
                })}
              />
            </View>
          ) : (
            <ActionButton color="#EF4444" icon={<PhoneOff size={rs(26)} color="#fff" />} label="End Call" onPress={handleEnd} />
          )}
        </View>
      </Animated.View>
    </Animated.View>
    </View>
  );
}

function ControlButton({ icon, label, active, activeColor, onPress }) {
  return (
    <TouchableOpacity activeOpacity={0.65} onPress={onPress} style={styles.controlBtnWrap}>
      <View style={[
        styles.controlBtn,
        active && { backgroundColor: activeColor, borderColor: 'transparent' },
      ]}>
        {icon}
      </View>
      <Text color={active ? '#252936' : '#9CA3AF'} fontSize={rf(10)} fontWeight="700" letterSpacing={0.2}>{label}</Text>
    </TouchableOpacity>
  );
}

function ActionButton({ color, icon, label, onPress }) {
  const isAccept = color === '#C084FC';
  const isDecline = color === '#EF4444';
  const isNeutral = !isAccept && !isDecline;

  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={styles.actionBtnWrap}>
      <View style={[
        styles.actionBtn,
        { backgroundColor: color },
        isAccept && styles.actionBtnAccept,
        isDecline && styles.actionBtnDecline,
        isNeutral && styles.actionBtnNeutral,
      ]}>
        {icon}
      </View>
      <Text
        color={isAccept ? '#16A34A' : isDecline ? '#DC2626' : '#6B7280'}
        fontSize={rf(12)}
        fontWeight="700"
        letterSpacing={0.2}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
  },
  container: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    zIndex: 999, backgroundColor: colors.bg.primary,
  },
  bgBase: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.bg.secondary,
  },
  bgAccentTop: {
    position: 'absolute', top: 0, left: 0, right: 0, height: SH * 0.45,
    borderBottomLeftRadius: rs(80),
    borderBottomRightRadius: rs(80),
  },
  bgGlowOrb: {
    position: 'absolute',
    top: SH * 0.15,
    left: SW * 0.15,
    width: SW * 0.7,
    height: SW * 0.7,
    borderRadius: SW * 0.35,
  },
  remoteVideo: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: '#000',
  },
  remoteVideoOff: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: colors.bg.secondary, alignItems: 'center', justifyContent: 'center',
  },
  localVideoContainer: {
    position: 'absolute',
    top: Platform.OS === 'web' ? rs(20) : rs(60),
    right: rp(16),
    width: rs(120),
    height: rs(165),
    borderRadius: rs(20),
    overflow: 'hidden',
    borderWidth: 3,
    borderColor: 'rgba(255,255,255,0.9)',
    zIndex: 10,
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  localVideo: { width: '100%', height: '100%' },
  switchCameraBtn: {
    position: 'absolute', bottom: rs(8), right: rs(8),
    width: rs(32), height: rs(32), borderRadius: rs(20),
    backgroundColor: 'rgba(0,0,0,0.45)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  content: {
    flex: 1, alignItems: 'center', justifyContent: 'center',
  },
  typeBadge: {
    position: 'absolute',
    top: Platform.OS === 'web' ? rs(30) : rs(60),
    backgroundColor: colors.bg.primary,
    borderRadius: rs(20),
    paddingHorizontal: rp(20),
    paddingVertical: rp(8),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
  typeBadgeIcon: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(18),
    backgroundColor: '#FFF5F0',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarSection: {
    marginBottom: rs(28),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pulseRing1: {
    position: 'absolute',
    top: -rs(28), left: -rs(28), right: -rs(28), bottom: -rs(28),
    borderRadius: rs(90),
    borderWidth: 2,
  },
  pulseRing2: {
    position: 'absolute',
    top: -rs(16), left: -rs(16), right: -rs(16), bottom: -rs(16),
    borderRadius: rs(78),
    borderWidth: 1.5,
  },
  pulseRing3: {
    position: 'absolute',
    top: -rs(40), left: -rs(40), right: -rs(40), bottom: -rs(40),
    borderRadius: rs(100),
    borderWidth: 1,
  },
  avatar: {
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 16,
    elevation: 6,
  },
  avatarInner: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(8),
    marginTop: rs(4),
  },
  activeDotContainer: {
    width: rs(12),
    height: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  activeDotOuter: {
    position: 'absolute',
    width: rs(12),
    height: rs(12),
    borderRadius: rs(6),
    backgroundColor: 'rgba(34,197,94,0.2)',
  },
  activeDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#C084FC',
  },
  connectionBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(5),
    marginTop: rs(8),
    backgroundColor: '#F8F9FA',
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: rs(10),
  },
  connectionDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
  },
  controlsRow: {
    flexDirection: 'row',
    gap: rs(28),
    marginTop: rs(48),
  },
  controlBtnWrap: {
    alignItems: 'center',
    gap: rs(8),
  },
  controlBtn: {
    width: rs(60),
    height: rs(60),
    borderRadius: rs(20),
    backgroundColor: colors.bg.primary,
    borderWidth: 1.5,
    borderColor: 'rgba(0,0,0,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  bottomActions: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? rs(50) : rs(80),
    left: 0, right: 0,
    alignItems: 'center',
  },
  incomingActions: {
    flexDirection: 'row',
    gap: rs(60),
    alignItems: 'center',
  },
  endedActions: {
    alignItems: 'center',
    gap: rs(16),
  },
  missedBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rs(6),
    backgroundColor: '#FEF2F2',
    borderRadius: rs(18),
    paddingHorizontal: rp(20),
    paddingVertical: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.1)',
  },
  actionBtnWrap: {
    alignItems: 'center',
    gap: rs(10),
  },
  actionBtn: {
    width: rs(68),
    height: rs(68),
    borderRadius: rs(24),
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnAccept: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  actionBtnDecline: {
    shadowColor: '#EF4444',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.35,
    shadowRadius: 16,
    elevation: 10,
  },
  actionBtnNeutral: {
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.04)',
  },
});
