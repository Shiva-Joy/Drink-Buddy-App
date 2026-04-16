import React, { useState, useRef, useEffect } from 'react';
import {
  Platform, Image, Modal, TouchableOpacity, View,
  FlatList, TextInput, StyleSheet, KeyboardAvoidingView, Animated,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Send, Phone, Video, Check, CheckCheck,
  Camera, Paperclip, X, Film, Mic, Image as ImageIcon, StopCircle,
  Play, Pause,
} from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';
import { Audio } from 'expo-av';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';

import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import FriendInfoScreen from './FriendInfoScreen';

const MAX_BUBBLE = wp(75);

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

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View 
        style={{ 
          flex: 1, 
          backgroundColor: 'rgba(0,0,0,0.7)',
          opacity: fadeAnim,
        }}
      >
        <TouchableOpacity 
          activeOpacity={1} 
          onPress={onClose}
          style={{ flex: 1, justifyContent: 'flex-end' }}
        >
          <Animated.View 
            style={{ 
              transform: [{ translateY }, { scale }],
              backgroundColor: '#1F222E', 
              borderTopLeftRadius: rs(32), 
              borderTopRightRadius: rs(32),
              paddingBottom: safeBottom + rp(24),
              paddingTop: rp(8),
              shadowColor: '#000',
              shadowOffset: { width: 0, height: -4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 20,
            }}
          >
            {/* Drag Handle */}
            <View style={{ alignItems: 'center', paddingVertical: rp(12) }}>
              <View style={{ width: rs(40), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(255,255,255,0.2)' }} />
            </View>

            {/* Header */}
            <View style={{ paddingHorizontal: rp(24), marginBottom: rp(24), marginTop: rp(8) }}>
              <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="700" style={{ fontFamily: F.bold }}>
                Send Media
              </Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(4) }}>
                Choose what you want to share
              </Text>
            </View>

            {/* Options Grid */}
            <View style={{ paddingHorizontal: rp(24), gap: rp(14) }}>
              {/* Camera Option */}
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => { onClose(); onSelectCamera(); }}
                style={{ 
                  flexDirection: 'row', 
                  alignItems: 'center', 
                  gap: rp(16), 
                  backgroundColor: 'rgba(192,132,252,0.08)', 
                  borderRadius: rs(20), 
                  padding: rp(18),
                  borderWidth: 1.5,
                  borderColor: 'rgba(192,132,252,0.2)',
                }}
              >
                <View style={{ 
                  width: rs(56), 
                  height: rs(56), 
                  borderRadius: rs(16), 
                  backgroundColor: '#C084FC',
                  alignItems: 'center', 
                  justifyContent: 'center',
                  shadowColor: '#C084FC',
                  shadowOffset: { width: 0, height: 4 },
                  shadowOpacity: 0.3,
                  shadowRadius: 8,
                  elevation: 6,
                }}>
                  <Camera size={rs(26)} color="#FFFFFF" strokeWidth={2.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="700" style={{ fontFamily: F.bold }}>
                    Camera
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(3) }}>
                    Take a photo instantly
                  </Text>
                </View>
                <View style={{ width: rs(32), height: rs(32), borderRadius: rs(10), backgroundColor: 'rgba(192,132,252,0.15)', alignItems: 'center', justifyContent: 'center' }}>
                  <Text color="#C084FC" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>›</Text>
                </View>
              </TouchableOpacity>

              {/* Photo & Video Row */}
              <View style={{ flexDirection: 'row', gap: rp(14) }}>
                {/* Photo Option */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => { onClose(); onSelectPhoto(); }}
                  style={{ 
                    flex: 1,
                    backgroundColor: 'rgba(192,132,252,0.08)', 
                    borderRadius: rs(20), 
                    padding: rp(18),
                    borderWidth: 1.5,
                    borderColor: 'rgba(192,132,252,0.2)',
                    alignItems: 'center',
                    gap: rp(12),
                  }}
                >
                  <View style={{ 
                    width: rs(56), 
                    height: rs(56), 
                    borderRadius: rs(16), 
                    backgroundColor: '#C084FC',
                    alignItems: 'center', 
                    justifyContent: 'center',
                    shadowColor: '#C084FC',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 6,
                  }}>
                    <ImageIcon size={rs(26)} color="#FFFFFF" strokeWidth={2.5} />
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>
                      Photo
                    </Text>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: rp(2), textAlign: 'center' }}>
                      From gallery
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Video Option */}
                <TouchableOpacity
                  activeOpacity={0.8}
                  onPress={() => { onClose(); onSelectVideo(); }}
                  style={{ 
                    flex: 1,
                    backgroundColor: 'rgba(192,132,252,0.08)', 
                    borderRadius: rs(20), 
                    padding: rp(18),
                    borderWidth: 1.5,
                    borderColor: 'rgba(192,132,252,0.2)',
                    alignItems: 'center',
                    gap: rp(12),
                  }}
                >
                  <View style={{ 
                    width: rs(56), 
                    height: rs(56), 
                    borderRadius: rs(16), 
                    backgroundColor: '#C084FC',
                    alignItems: 'center', 
                    justifyContent: 'center',
                    shadowColor: '#C084FC',
                    shadowOffset: { width: 0, height: 4 },
                    shadowOpacity: 0.3,
                    shadowRadius: 8,
                    elevation: 6,
                  }}>
                    <Film size={rs(26)} color="#FFFFFF" strokeWidth={2.5} />
                  </View>
                  <View style={{ alignItems: 'center' }}>
                    <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>
                      Video
                    </Text>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: rp(2), textAlign: 'center' }}>
                      From gallery
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            </View>

            {/* Cancel Button */}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onClose}
              style={{ 
                marginHorizontal: rp(24),
                marginTop: rp(20),
                backgroundColor: 'rgba(255,255,255,0.05)',
                borderRadius: rs(16),
                paddingVertical: rp(16),
                alignItems: 'center',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.1)',
              }}
            >
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(15)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                Cancel
              </Text>
            </TouchableOpacity>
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

  const iconColor = fromMe ? '#FFFFFF' : '#C084FC';
  const btnBg = fromMe ? 'rgba(255,255,255,0.2)' : 'rgba(192,132,252,0.2)';
  const trackBg = fromMe ? 'rgba(255,255,255,0.2)' : 'rgba(255,255,255,0.08)';
  const fillBg = fromMe ? '#FFFFFF' : '#C084FC';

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

function ChatAvatar({ name, size = rs(40), profileImage }) {
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  return (
    <View style={{ position: 'relative' }}>
      {profileImage ? (
        <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' }}>
          <Image source={{ uri: profileImage }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
      ) : (
        <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' }}>
          <Text color="#C084FC" fontSize={size * 0.4} fontWeight="700" style={{ fontFamily: F.bold }}>{initial}</Text>
        </View>
      )}
    </View>
  );
}

/* ═══ Image Viewer Modal ═══ */
function ImageViewerModal({ visible, uri, caption, onClose }) {
  if (!visible) return null;

  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <View style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.95)', justifyContent: 'center', alignItems: 'center' }}>
        {/* Close Button */}
        <TouchableOpacity onPress={onClose} style={{ position: 'absolute', top: safeTop + rp(16), right: rp(20), width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)', zIndex: 10 }}>
          <X size={rs(18)} color="#FFFFFF" />
        </TouchableOpacity>

        {/* Image */}
        {uri ? (
          <Image source={{ uri }} style={{ width: wp(90), height: hp(70) }} resizeMode="contain" />
        ) : (
          <View style={{ width: wp(80), height: hp(60), backgroundColor: 'rgba(192,132,252,0.05)', borderRadius: rs(16), alignItems: 'center', justifyContent: 'center' }}>
            <Camera size={rs(48)} color="rgba(255,255,255,0.3)" />
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} marginTop={rp(12)} style={{ fontFamily: F.medium }}>Photo Preview</Text>
          </View>
        )}

        {/* Caption */}
        {caption ? (
          <View style={{ position: 'absolute', bottom: safeBottom + rp(30), left: rp(20), right: rp(20), backgroundColor: 'rgba(0,0,0,0.7)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' }}>
            <Text color="#FFFFFF" fontSize={rf(13)} textAlign="center" style={{ fontFamily: F.medium }}>{caption}</Text>
          </View>
        ) : null}
      </View>
    </Modal>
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
  };

  switch (msg.type) {
    case 'image':
      return { ...base, type: 'photo', uri: msg.imageUri, caption: msg.content || '' };
    case 'voice':
      return { ...base, type: 'voice', dur: msg.voiceDuration || 0, uri: msg.voiceUri };
    case 'video':
      return { ...base, type: 'video', uri: msg.videoUri || msg.content, dur: msg.videoDuration || 0, caption: msg.content || '' };
    default:
      return { ...base, type: 'text', text: msg.content || '' };
  }
};

/* ═══════════════════════════════════════════════════
   MAIN CHAT SCREEN - Modern Minimalist Design
   ═══════════════════════════════════════════════════ */
export default function ChatScreen({ friend, onBack, onCall }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  
  const [msgs, setMsgs] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [imageViewer, setImageViewer] = useState({ visible: false, uri: null, caption: '' });
  const [infoOpen, setInfoOpen] = useState(false);
  const [attachMenuOpen, setAttachMenuOpen] = useState(false);
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingDuration, setRecordingDuration] = useState(0);
  
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  
  const name = friend?.name || 'Unknown';
  const friendId = friend?.id || friend?._id;
  const currentUserId = user?._id || user?.id;
  const [friendOnline, setFriendOnline] = useState(friend?.online || false);
  const [isTyping, setIsTyping] = useState(false);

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
      const result = await api.request(`/chat/messages/${friendId}`, { auth: true });
      const messages = result?.data || result?.messages || [];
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

  // Socket listeners
  useEffect(() => {
    if (!friendId) return;

    const unsubs = [];

    // Receive new message
    unsubs.push(socketService.on('chatReceive', (message) => {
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
      if (userId === friendId) setIsTyping(typing);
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
    
    const text = input.trim();
    setInput('');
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
    };
    setMsgs(p => [...p, tempMsg]);

    try {
      const result = await api.sendChatMessage(friendId, text, 'text', {});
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
        allowsEditing: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);

      // Upload to backend
      const uploaded = await api.uploadChatImage(uri);
      const imageUri = uploaded?.imageUri || uploaded?.url;

      if (!imageUri) throw new Error('Upload failed');

      // Send message
      await api.sendChatMessage(friendId, '', 'image', { imageUri });
      
      // Reload messages
      await loadMessages();
      showToast('Photo sent!', 'success');
    } catch (err) {
      showToast('Failed to send photo', 'error');
    } finally {
      setSending(false);
    }
  };

  // Send video
  const handleSendVideo = async () => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['videos'],
        quality: 0.8,
        allowsEditing: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);

      // Upload to backend (you'll need to implement this endpoint)
      const uploaded = await api.uploadChatVideo?.(uri);
      const videoUri = uploaded?.videoUri || uploaded?.url;

      if (!videoUri) throw new Error('Upload failed');

      // Send message
      await api.sendChatMessage(friendId, '', 'video', { videoUri });
      
      // Reload messages
      await loadMessages();
      showToast('Video sent!', 'success');
    } catch (err) {
      showToast('Failed to send video', 'error');
    } finally {
      setSending(false);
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
        allowsEditing: true,
      });

      if (result.canceled || !result.assets?.[0]) return;

      const uri = result.assets[0].uri;
      setSending(true);

      // Upload to backend
      const uploaded = await api.uploadChatImage(uri);
      const imageUri = uploaded?.imageUri || uploaded?.url;

      if (!imageUri) throw new Error('Upload failed');

      // Send message
      await api.sendChatMessage(friendId, '', 'image', { imageUri });
      
      // Reload messages
      await loadMessages();
      showToast('Photo sent!', 'success');
    } catch (err) {
      showToast('Failed to send photo', 'error');
    } finally {
      setSending(false);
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

      // Upload raw file
      const uploaded = await api.uploadChatVoice?.(uri, capturedDuration);
      const voiceUri = uploaded?.voiceUri || uploaded?.url;
      if (!voiceUri) throw new Error('Upload failed');

      // Send message with correct duration
      await api.sendChatMessage(friendId, '', 'voice', {
        voiceUri,
        voiceDuration: capturedDuration,
      });

      await loadMessages();
      showToast('Voice message sent!', 'success');
    } catch (err) {
      console.warn('[Voice] Stop error:', err?.message);
      showToast(err?.message || 'Failed to send voice message', 'error');
    } finally {
      setSending(false);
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

  // Render message bubble
  const renderMessage = ({ item: msg }) => {
    const fromMe = msg.fromMe;

    // Text message
    if (msg.type === 'text') {
      return (
        <View style={[S.msgRow, fromMe && S.msgRowMe]}>
          {!fromMe && <ChatAvatar name={name} size={rs(32)} profileImage={friend?.profileImage} />}
          
          <View style={[S.bubble, fromMe ? S.bubbleMe : S.bubbleOther]}>
            <Text color={fromMe ? '#FFFFFF' : '#FFFFFF'} fontSize={rf(14)} style={{ fontFamily: F.regular, lineHeight: rf(20) }}>
              {msg.text}
            </Text>
            <View style={S.bubbleFooter}>
              <Text color={fromMe ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.5)'} fontSize={rf(10)} style={{ fontFamily: F.medium }}>
                {msg.time}
              </Text>
              {fromMe && (
                <View style={{ marginLeft: rp(4) }}>
                  {msg.read ? (
                    <CheckCheck size={rs(12)} color="rgba(255,255,255,0.6)" />
                  ) : (
                    <Check size={rs(12)} color="rgba(255,255,255,0.6)" />
                  )}
                </View>
              )}
            </View>
          </View>
        </View>
      );
    }

    // Photo message
    if (msg.type === 'photo') {
      return (
        <View style={[S.msgRow, fromMe && S.msgRowMe]}>
          {!fromMe && <ChatAvatar name={name} size={rs(32)} profileImage={friend?.profileImage} />}
          
          <TouchableOpacity
            activeOpacity={0.9}
            onPress={() => setImageViewer({ visible: true, uri: msg.uri, caption: msg.caption })}
            style={[S.mediaBubble, fromMe ? S.bubbleMe : S.bubbleOther]}
          >
            {msg.uri ? (
              <Image source={{ uri: msg.uri }} style={S.mediaImage} resizeMode="cover" />
            ) : (
              <View style={[S.mediaImage, { backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center' }]}>
                <Camera size={rs(32)} color="rgba(255,255,255,0.4)" />
              </View>
            )}
            {msg.caption ? (
              <View style={S.mediaCaption}>
                <Text color="#FFFFFF" fontSize={rf(13)} style={{ fontFamily: F.regular }}>{msg.caption}</Text>
              </View>
            ) : null}
            <View style={[S.bubbleFooter, { position: 'absolute', bottom: rp(8), right: rp(10) }]}>
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(10)} style={{ fontFamily: F.medium, textShadowColor: 'rgba(0,0,0,0.5)', textShadowOffset: { width: 0, height: 1 }, textShadowRadius: 2 }}>
                {msg.time}
              </Text>
            </View>
          </TouchableOpacity>
        </View>
      );
    }

    // Video message
    if (msg.type === 'video') {
      return (
        <View style={[S.msgRow, fromMe && S.msgRowMe]}>
          {!fromMe && <ChatAvatar name={name} size={rs(32)} profileImage={friend?.profileImage} />}
          
          <View style={[S.mediaBubble, fromMe ? S.bubbleMe : S.bubbleOther]}>
            <View style={[S.mediaImage, { backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center' }]}>
              <Film size={rs(32)} color="rgba(255,255,255,0.4)" />
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} marginTop={rp(6)} style={{ fontFamily: F.medium }}>
                Video {msg.dur ? `(${msg.dur}s)` : ''}
              </Text>
            </View>
            {msg.caption ? (
              <View style={S.mediaCaption}>
                <Text color="#FFFFFF" fontSize={rf(13)} style={{ fontFamily: F.regular }}>{msg.caption}</Text>
              </View>
            ) : null}
            <View style={[S.bubbleFooter, { position: 'absolute', bottom: rp(8), right: rp(10) }]}>
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(10)} style={{ fontFamily: F.medium }}>
                {msg.time}
              </Text>
            </View>
          </View>
        </View>
      );
    }

    // Voice message — with real playback
    if (msg.type === 'voice') {
      return (
        <View style={[S.msgRow, fromMe && S.msgRowMe]}>
          {!fromMe && <ChatAvatar name={name} size={rs(32)} profileImage={friend?.profileImage} />}

          <View style={[S.bubble, fromMe ? S.bubbleMe : S.bubbleOther]}>
            <VoicePlayer uri={msg.uri} duration={msg.dur} fromMe={fromMe} />
            <View style={[S.bubbleFooter, { marginTop: rp(4) }]}>
              <Text color={fromMe ? 'rgba(255,255,255,0.6)' : 'rgba(255,255,255,0.5)'} fontSize={rf(10)} style={{ fontFamily: F.medium }}>
                {msg.time}
              </Text>
              {fromMe && (
                <View style={{ marginLeft: rp(4) }}>
                  {msg.read ? <CheckCheck size={rs(12)} color="rgba(255,255,255,0.6)" /> : <Check size={rs(12)} color="rgba(255,255,255,0.6)" />}
                </View>
              )}
            </View>
          </View>
        </View>
      );
    }

    return null;
  };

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

        {/* Header */}
        <View style={S.header}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>

          <TouchableOpacity onPress={() => setInfoOpen(true)} activeOpacity={0.7} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: rp(12) }}>
            <ChatAvatar name={name} size={rs(40)} profileImage={friend?.profileImage} />
            <View style={{ flex: 1 }}>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="600" style={{ fontFamily: F.semibold }} numberOfLines={1}>
                {name}
              </Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>
                {isTyping ? 'typing...' : friendOnline ? 'online' : 'offline'}
              </Text>
            </View>
          </TouchableOpacity>

          <View style={{ flexDirection: 'row', gap: rp(8) }}>
            <TouchableOpacity onPress={() => onCall?.(friend, 'audio')} activeOpacity={0.7} style={S.iconBtn}>
              <Phone size={rs(16)} color="#FFFFFF" />
            </TouchableOpacity>
            <TouchableOpacity onPress={() => onCall?.(friend, 'video')} activeOpacity={0.7} style={S.iconBtn}>
              <Video size={rs(16)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Messages List */}
        {loading ? (
          <View style={S.loadingState}>
            <Spinner size="large" color="#C084FC" />
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} marginTop={rp(14)} style={{ fontFamily: F.regular }}>Loading messages...</Text>
          </View>
        ) : (
          <FlatList
            ref={scrollRef}
            data={msgs}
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
          />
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
              <TouchableOpacity onPress={() => setAttachMenuOpen(true)} activeOpacity={0.7} style={S.attachBtn}>
                <Paperclip size={rs(18)} color="#C084FC" />
              </TouchableOpacity>

              <View style={S.inputWrap}>
                <TextInput
                  ref={inputRef}
                  style={S.input}
                  placeholder="Type a message..."
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  value={input}
                  onChangeText={setInput}
                  multiline
                  maxLength={1000}
                  editable={!sending}
                  selectionColor="#C084FC"
                  onFocus={() => {
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd?.({ animated: true });
                    }, 100);
                  }}
                />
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
                    <Send size={rs(16)} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ) : (
                <TouchableOpacity
                  onPress={startRecording}
                  activeOpacity={0.7}
                  style={S.sendBtn}
                >
                  <Mic size={rs(16)} color="#FFFFFF" />
                </TouchableOpacity>
              )}
            </>
          )}
        </View>
      </KeyboardAvoidingView>

      {/* Attachment Menu */}
      <AttachmentMenu
        visible={attachMenuOpen}
        onClose={() => setAttachMenuOpen(false)}
        onSelectPhoto={handleSendPhoto}
        onSelectVideo={handleSendVideo}
        onSelectCamera={handleTakePhoto}
      />

      {/* Image Viewer */}
      <ImageViewerModal
        visible={imageViewer.visible}
        uri={imageViewer.uri}
        caption={imageViewer.caption}
        onClose={() => setImageViewer({ visible: false, uri: null, caption: '' })}
      />

      {/* Friend Info Screen */}
      {infoOpen && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#231A38', zIndex: 1000 }}>
          <FriendInfoScreen
            friend={friend}
            onBack={() => setInfoOpen(false)}
            isOwnProfile={false}
          />
        </View>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#231A38', paddingTop: safeTop },

  particle1: { position: 'absolute', top: hp(15), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(192,132,252,0.2)', zIndex: 0 },
  particle2: { position: 'absolute', top: hp(40), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(168,85,247,0.15)', zIndex: 0 },
  particle3: { position: 'absolute', bottom: hp(30), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)', zIndex: 0 },

  header: { height: rs(56), paddingHorizontal: rp(16), flexDirection: 'row', alignItems: 'center', gap: rp(12), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)', backgroundColor: '#231A38', zIndex: 1 },
  backBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  iconBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  loadingState: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  emptyState: { alignItems: 'center', paddingTop: rp(80) },
  emptyIcon: { width: rs(80), height: rs(80), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },

  msgRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rp(8), marginBottom: rp(12), maxWidth: '85%' },
  msgRowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },

  bubble: { borderRadius: rs(16), paddingHorizontal: rp(14), paddingVertical: rp(10), maxWidth: MAX_BUBBLE },
  bubbleMe: { backgroundColor: '#C084FC', borderBottomRightRadius: rs(4) },
  bubbleOther: { backgroundColor: 'rgba(255,255,255,0.08)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', borderBottomLeftRadius: rs(4) },
  bubbleFooter: { flexDirection: 'row', alignItems: 'center', marginTop: rp(4) },

  mediaBubble: { borderRadius: rs(16), overflow: 'hidden', maxWidth: wp(70), position: 'relative' },
  mediaImage: { width: wp(65), height: wp(65), borderRadius: rs(12) },
  mediaCaption: { padding: rp(12), backgroundColor: 'rgba(0,0,0,0.3)' },

  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: rp(10), paddingHorizontal: rp(16), paddingTop: rp(12), paddingBottom: Math.max(safeBottom, rp(12)), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)', backgroundColor: '#231A38' },
  attachBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },
  inputWrap: { flex: 1, backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: rs(12), paddingHorizontal: rp(14), paddingVertical: rp(10), minHeight: rs(40), maxHeight: rs(100), borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', justifyContent: 'center' },
  input: { color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, minHeight: rs(20), maxHeight: rs(80), paddingVertical: 0, textAlignVertical: 'center', ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) },
  sendBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: '#C084FC', alignItems: 'center', justifyContent: 'center' },
  sendBtnDisabled: { backgroundColor: 'rgba(192,132,252,0.3)' },
});
