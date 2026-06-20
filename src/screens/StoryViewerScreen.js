import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Animated, Dimensions, Pressable, Image, Platform,
  View, TouchableOpacity, TextInput, KeyboardAvoidingView,
} from 'react-native';
import { Text } from 'tamagui';
import {
  X, ChevronLeft, ChevronRight, Trash2, Eye,
  Play, Pause, Heart, Camera, Send,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

let AVVideo = null;
let ResizeMode = { CONTAIN: 'contain' };
try { const av = require('expo-av'); AVVideo = av.Video; ResizeMode = av.ResizeMode; } catch {}

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { safeTop, safeBottom, rs, rf, rp } from '../utils/responsive';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const STORY_DURATION = 5000;
const VIDEO_DURATION = 15000;

const AVATAR_COLORS = ['#FF5C00', '#FF5C00', '#3B82F6', '#FF5C00', '#FF5C00'];

const DEMO_MEDIA = [
  { color: '#FF5C00', label: 'Wine Night' },
  { color: '#FF5C00', label: 'Cheers' },
  { color: '#3B82F6', label: 'New Discovery' },
  { color: '#FF5C00', label: 'Tasting Notes' },
];

export default function StoryViewerScreen({ storyGroups, initialIndex = 0, onClose }) {
  const { user } = useAuth();
  const [groupIndex, setGroupIndex] = useState(initialIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mediaLoaded, setMediaLoaded] = useState(false);
  const [msgText, setMsgText] = useState('');
  const [liked, setLiked] = useState(false);
  const likeAnim = useRef(new Animated.Value(1)).current;
  const progressAnim = useRef(new Animated.Value(0)).current;
  const timerRef = useRef(null);
  const videoRef = useRef(null);

  const currentGroup = storyGroups?.[groupIndex];
  const stories = currentGroup?.stories || [];
  const currentStory = stories[storyIndex];
  const isVideo = currentStory?.mediaType === 'video';
  const hasMedia = !!currentStory?.mediaUrl;
  const duration = isVideo ? VIDEO_DURATION : STORY_DURATION;
  const userName = `${currentGroup?.user?.firstName || ''} ${currentGroup?.user?.lastName || ''}`.trim();
  const isMyStory = String(currentGroup?.user?.id || currentGroup?.user?._id || '') === String(user?._id || user?.id || '');

  const startProgress = useCallback(() => {
    progressAnim.setValue(0);
    if (timerRef.current) timerRef.current.stop();
    const anim = Animated.timing(progressAnim, {
      toValue: 1, duration, useNativeDriver: false,
    });
    timerRef.current = anim;
    anim.start(({ finished }) => { if (finished) goNext(); });
  }, [groupIndex, storyIndex, duration]);

  useEffect(() => {
    setMediaLoaded(false);
    if (!paused) {
      if (!hasMedia) startProgress();
    }
    return () => { if (timerRef.current) timerRef.current.stop(); };
  }, [groupIndex, storyIndex, paused]);

  useEffect(() => {
    if (mediaLoaded && !paused) startProgress();
  }, [mediaLoaded]);

  useEffect(() => {
    const ownerId = currentGroup?.user?.id || currentGroup?.user?._id;
    if (currentStory?._id && ownerId && !isMyStory) {
      api.viewStory(ownerId, currentStory._id).catch(() => {});
    }
  }, [groupIndex, storyIndex]);

  const goNext = () => {
    if (storyIndex < stories.length - 1) {
      setStoryIndex(s => s + 1);
    } else if (groupIndex < storyGroups.length - 1) {
      setGroupIndex(g => g + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  };

  const goPrev = () => {
    if (storyIndex > 0) {
      setStoryIndex(s => s - 1);
    } else if (groupIndex > 0) {
      setGroupIndex(g => g - 1);
      setStoryIndex(0);
    }
  };

  const togglePause = () => {
    if (paused) {
      startProgress();
      if (isVideo && videoRef.current) videoRef.current.playAsync().catch(() => {});
    } else {
      if (timerRef.current) timerRef.current.stop();
      if (isVideo && videoRef.current) videoRef.current.pauseAsync().catch(() => {});
    }
    setPaused(p => !p);
  };

  const handleDelete = async () => {
    if (currentStory?._id) {
      try {
        await api.deleteStory(currentStory._id);
        if (stories.length <= 1) onClose();
        else goNext();
      } catch (e) { console.warn('[StoryViewer] delete story failed:', e?.message); }
    }
  };

  const handleLike = () => {
    setLiked(l => !l);
    Animated.sequence([
      Animated.spring(likeAnim, { toValue: 1.35, tension: 280, friction: 5, useNativeDriver: true }),
      Animated.spring(likeAnim, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
    ]).start();
  };

  const demoIdx = (groupIndex * 3 + storyIndex) % DEMO_MEDIA.length;
  const demoMedia = DEMO_MEDIA[demoIdx];
  const avatarColor = AVATAR_COLORS[groupIndex % AVATAR_COLORS.length];
  const time = currentStory?.createdAt
    ? new Date(currentStory.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : '2h ago';

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: '#0E0E0E' }}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      keyboardVerticalOffset={0}
    >
      <View style={{ flex: 1 }}>

        {/* ── Story Content (tap zones) ── */}
        <Pressable
          style={{ flex: 1 }}
          onPress={(e) => {
            const x = e.nativeEvent?.locationX || SCREEN_W / 2;
            if (x < SCREEN_W * 0.3) goPrev();
            else if (x > SCREEN_W * 0.7) goNext();
            else togglePause();
          }}
          onLongPress={() => {
            setPaused(true);
            if (timerRef.current) timerRef.current.stop();
            if (isVideo && videoRef.current) videoRef.current.pauseAsync().catch(() => {});
          }}
          onPressOut={() => { if (paused) setPaused(false); }}
          delayLongPress={300}
        >
          <View style={{ flex: 1 }}>

            {/* MEDIA CONTENT */}
            {hasMedia ? (
              isVideo ? (
                <AVVideo
                  ref={videoRef}
                  source={{ uri: currentStory.mediaUrl }}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
                  resizeMode={ResizeMode.COVER}
                  shouldPlay={!paused}
                  isLooping={false}
                  isMuted={false}
                  volume={1.0}
                  onLoad={() => setMediaLoaded(true)}
                  onError={() => setMediaLoaded(true)}
                  onPlaybackStatusUpdate={(status) => { if (status.didJustFinish) goNext(); }}
                />
              ) : (
                <Image
                  source={{ uri: currentStory.mediaUrl }}
                  style={{ width: '100%', height: '100%', position: 'absolute' }}
                  resizeMode="cover"
                  onLoad={() => setMediaLoaded(true)}
                  onError={() => setMediaLoaded(true)}
                />
              )
            ) : (
              /* Placeholder */
              <View style={{ flex: 1, backgroundColor: '#0E0E0E', alignItems: 'center', justifyContent: 'center' }}>
                <View style={{
                  position: 'absolute',
                  width: SCREEN_W * 0.8, height: SCREEN_W * 0.8,
                  borderRadius: SCREEN_W * 0.4,
                  backgroundColor: demoMedia.color + '06',
                }} />
                <View style={{
                  width: rs(120), height: rs(120), borderRadius: rs(60),
                  backgroundColor: demoMedia.color + '12',
                  borderWidth: 1.5, borderColor: demoMedia.color + '20',
                  alignItems: 'center', justifyContent: 'center',
                  shadowColor: demoMedia.color, shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 0.3, shadowRadius: 30, elevation: 12,
                }}>
                  {isVideo ? (
                    <Play size={rs(48)} color={demoMedia.color} />
                  ) : (
                    <Text color={demoMedia.color} fontSize={rf(46)} fontWeight="900" letterSpacing={-1}>
                      {userName.charAt(0)}
                    </Text>
                  )}
                </View>
                <Text
                  color="rgba(255,255,255,0.4)"
                  fontSize={rf(13)} fontWeight="700"
                  letterSpacing={2} textTransform="uppercase" marginTop={rp(28)}
                >
                  {demoMedia.label}
                </Text>
              </View>
            )}

            {/* Video badge */}
            {isVideo && hasMedia && (
              <View style={{
                position: 'absolute',
                top: Platform.OS === 'web' ? 100 : safeTop + rs(72),
                right: rp(16), zIndex: 15,
                backgroundColor: 'rgba(0,0,0,0.55)',
                borderRadius: rs(20), paddingHorizontal: rp(12), paddingVertical: rp(6),
                flexDirection: 'row', alignItems: 'center', gap: rp(6),
                borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.1)',
              }}>
                {paused ? <Pause size={rs(11)} color="#fff" /> : <Play size={rs(11)} color="#fff" />}
                <Text color="#fff" fontSize={rf(9)} fontWeight="800" letterSpacing={1.5}>VIDEO</Text>
              </View>
            )}

            {/* ── TOP OVERLAY ── */}
            <View style={{
              position: 'absolute', top: 0, left: 0, right: 0, zIndex: 10,
              paddingBottom: rp(16),
            }}>
              {/* Progress bars */}
              <LinearGradient
                colors={['rgba(0,0,0,0.6)', 'transparent']}
                style={{ paddingTop: safeTop + rp(8), paddingBottom: rp(10), paddingHorizontal: rp(12) }}
              >
                <View style={{ flexDirection: 'row', gap: rp(5) }}>
                  {stories.map((_, i) => (
                    <View
                      key={i}
                      style={{
                        flex: 1, height: rs(3), borderRadius: rs(3),
                        backgroundColor: 'rgba(255,255,255,0.25)', overflow: 'hidden',
                      }}
                    >
                      {i < storyIndex ? (
                        <View style={{ width: '100%', height: '100%', backgroundColor: '#FFFFFF', borderRadius: rs(3) }} />
                      ) : i === storyIndex ? (
                        <Animated.View style={{
                          height: '100%', borderRadius: rs(3),
                          backgroundColor: '#FFFFFF',
                          shadowColor: '#fff', shadowOffset: { width: 0, height: 0 },
                          shadowOpacity: 0.6, shadowRadius: rs(8),
                          width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                        }} />
                      ) : null}
                    </View>
                  ))}
                </View>

                {/* User info row */}
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), marginTop: rp(12) }}>
                  {/* Avatar */}
                  <View style={{
                    width: rs(44), height: rs(44), borderRadius: rs(22),
                    backgroundColor: avatarColor + '20',
                    borderWidth: 2, borderColor: avatarColor,
                    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
                    shadowColor: avatarColor, shadowOffset: { width: 0, height: 2 },
                    shadowOpacity: 0.4, shadowRadius: rs(10), elevation: 6,
                  }}>
                    {currentGroup?.user?.profileImage ? (
                      <Image
                        source={{ uri: currentGroup.user.profileImage }}
                        style={{ width: rs(40), height: rs(40), borderRadius: rs(20) }}
                      />
                    ) : (
                      <Text color={avatarColor} fontSize={rf(17)} fontWeight="900">
                        {userName.charAt(0)?.toUpperCase()}
                      </Text>
                    )}
                  </View>

                  <View style={{ flex: 1 }}>
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" letterSpacing={0.1}>
                      {userName}
                    </Text>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500" marginTop={rp(1)}>
                      {time}
                    </Text>
                  </View>

                  {/* Paused pill */}
                  {paused && (
                    <View style={{
                      backgroundColor: 'rgba(0,0,0,0.55)', borderRadius: rs(16),
                      paddingHorizontal: rp(10), paddingVertical: rp(5),
                      borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.1)',
                    }}>
                      <Pause size={rs(13)} color="rgba(255,255,255,0.55)" />
                    </View>
                  )}

                  {/* My story controls */}
                  {isMyStory && (
                    <>
                      <View style={{
                        flexDirection: 'row', alignItems: 'center', gap: rp(5),
                        backgroundColor: 'rgba(0,0,0,0.5)', borderRadius: rs(16),
                        paddingHorizontal: rp(10), paddingVertical: rp(6),
                        borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.1)',
                      }}>
                        <Eye size={rs(13)} color="rgba(255,255,255,0.5)" />
                        <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="700">
                          {currentStory?.viewers?.length || 0}
                        </Text>
                      </View>
                      <TouchableOpacity onPress={handleDelete} activeOpacity={0.7}
                        style={{
                          width: rs(38), height: rs(38), borderRadius: rs(19),
                          backgroundColor: 'rgba(239,68,68,0.12)',
                          borderWidth: 0.5, borderColor: 'rgba(239,68,68,0.2)',
                          alignItems: 'center', justifyContent: 'center',
                        }}>
                        <Trash2 size={rs(16)} color="#EF4444" />
                      </TouchableOpacity>
                    </>
                  )}

                  {/* Close button */}
                  <TouchableOpacity onPress={onClose} activeOpacity={0.7}
                    style={{
                      width: rs(38), height: rs(38), borderRadius: rs(19),
                      backgroundColor: 'rgba(0,0,0,0.5)',
                      borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.12)',
                      alignItems: 'center', justifyContent: 'center',
                    }}>
                    <X size={rs(18)} color="rgba(255,255,255,0.9)" />
                  </TouchableOpacity>
                </View>
              </LinearGradient>
            </View>

            {/* ── CAPTION ── */}
            {(currentStory?.caption || (!hasMedia && demoMedia?.label)) && (
              <View style={{
                position: 'absolute', bottom: rp(88), left: 0, right: 0,
                paddingHorizontal: rp(24), zIndex: 10, alignItems: 'center',
              }}>
                <View style={{
                  backgroundColor: 'rgba(0,0,0,0.55)',
                  borderRadius: rs(24), paddingHorizontal: rp(22), paddingVertical: rp(14),
                  borderWidth: 0.5, borderColor: 'rgba(255,255,255,0.1)',
                  maxWidth: SCREEN_W * 0.85,
                }}>
                  <Text
                    color="rgba(255,255,255,0.92)" fontSize={rf(14)} fontWeight="600"
                    textAlign="center" lineHeight={rf(21)} letterSpacing={0.1}
                  >
                    {currentStory?.caption || demoMedia?.label}
                  </Text>
                </View>
              </View>
            )}

            {/* Bottom gradient fade */}
            <LinearGradient
              colors={['transparent', 'rgba(0,0,0,0.7)']}
              style={{
                position: 'absolute', bottom: 0, left: 0, right: 0, height: rs(120), zIndex: 4,
              }}
            />

          </View>
        </Pressable>

        {/* ── BOTTOM MESSAGE BAR ── */}
        <View style={{
          flexDirection: 'row', alignItems: 'center',
          paddingHorizontal: rp(16), paddingTop: rp(12),
          paddingBottom: safeBottom + rp(14),
          backgroundColor: 'rgba(14,14,14,0.92)',
          borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)',
          gap: rp(10),
        }}>
          {/* Input */}
          <View style={{
            flex: 1, height: rs(48), borderRadius: rs(24),
            backgroundColor: '#1A1A1A',
            borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
            paddingHorizontal: rp(18), justifyContent: 'center',
          }}>
            <TextInput
              placeholder="Send Message..."
              placeholderTextColor="rgba(255,255,255,0.35)"
              value={msgText}
              onChangeText={setMsgText}
              style={{ color: '#FFFFFF', fontSize: rf(14), fontWeight: '400' }}
              returnKeyType="send"
              onFocus={() => {
                if (timerRef.current) timerRef.current.stop();
                setPaused(true);
              }}
              onBlur={() => {
                if (paused) {
                  setPaused(false);
                  startProgress();
                }
              }}
            />
          </View>

          {/* Heart / Like button */}
          <TouchableOpacity activeOpacity={0.8} onPress={handleLike}>
            <View style={{
              width: rs(48), height: rs(48), borderRadius: rs(24),
              backgroundColor: liked ? 'rgba(239,68,68,0.15)' : '#1A1A1A',
              borderWidth: 1, borderColor: liked ? 'rgba(239,68,68,0.3)' : 'rgba(255,255,255,0.1)',
              alignItems: 'center', justifyContent: 'center',
            }}>
              <Animated.View style={{ transform: [{ scale: likeAnim }] }}>
                <Heart
                  size={rs(20)}
                  color={liked ? '#EF4444' : 'rgba(255,255,255,0.6)'}
                  fill={liked ? '#EF4444' : 'transparent'}
                />
              </Animated.View>
            </View>
          </TouchableOpacity>

          {/* Camera / send reaction button */}
          <TouchableOpacity activeOpacity={0.8} onPress={() => {}}>
            <View style={{
              width: rs(48), height: rs(48), borderRadius: rs(24),
              backgroundColor: '#1A1A1A',
              borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
              alignItems: 'center', justifyContent: 'center',
            }}>
              {msgText.trim() ? (
                <Send size={rs(20)} color="#FF5C00" />
              ) : (
                <Camera size={rs(20)} color="rgba(255,255,255,0.6)" />
              )}
            </View>
          </TouchableOpacity>
        </View>

      </View>
    </KeyboardAvoidingView>
  );
}
