import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Animated, Dimensions, Pressable, Image, Platform, View, TouchableOpacity } from 'react-native';
import { YStack, XStack, Text, Button } from 'tamagui';
import { X, ChevronLeft, ChevronRight, Trash2, Eye, Play, Pause } from '@tamagui/lucide-icons';
// expo-av removed - use Image fallback for video stories
let AVVideo = null;
let ResizeMode = { CONTAIN: 'contain' };
try { const av = require('expo-av'); AVVideo = av.Video; ResizeMode = av.ResizeMode; } catch {}

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { safeTop, safeBottom } from '../utils/responsive';
import { colors } from '../theme/responsive';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
const STORY_DURATION = 5000;
const VIDEO_DURATION = 15000;

const AVATAR_COLORS = ['#C084FC', '#C084FC', '#3B82F6', '#C084FC', '#C084FC'];

const DEMO_MEDIA = [
  { color: '#C084FC', label: 'Wine Night' },
  { color: '#C084FC', label: 'Cheers' },
  { color: '#3B82F6', label: 'New Discovery' },
  { color: '#C084FC', label: 'Tasting Notes' },
];

export default function StoryViewerScreen({ storyGroups, initialIndex = 0, onClose }) {
  const { user } = useAuth();
  const [groupIndex, setGroupIndex] = useState(initialIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [mediaLoaded, setMediaLoaded] = useState(false);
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
  const isMyStory = currentGroup?.user?.id === (user?._id || user?.id);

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
      // Delay start until media loads (or start immediately for demo)
      if (!hasMedia) startProgress();
    }
    return () => { if (timerRef.current) timerRef.current.stop(); };
  }, [groupIndex, storyIndex, paused]);

  // Start progress when media loads
  useEffect(() => {
    if (mediaLoaded && !paused) startProgress();
  }, [mediaLoaded]);

  // Mark as viewed
  useEffect(() => {
    if (currentStory?._id && currentGroup?.user?.id && !isMyStory) {
      api.viewStory(currentGroup.user.id, currentStory._id).catch(() => {});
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

  const demoIdx = (groupIndex * 3 + storyIndex) % DEMO_MEDIA.length;
  const demoMedia = DEMO_MEDIA[demoIdx];
  const avatarColor = AVATAR_COLORS[groupIndex % AVATAR_COLORS.length];
  const time = currentStory?.createdAt
    ? new Date(currentStory.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : 'Just now';

  return (
    <View style={S.root}>
      <View style={{ flex: 1, backgroundColor: '#050507' }}>
        {/* Story Content - Tap zones */}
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
              /* Video Story */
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
                onPlaybackStatusUpdate={(status) => {
                  if (status.didJustFinish) goNext();
                }}
              />
            ) : (
              /* Image Story */
              <Image
                source={{ uri: currentStory.mediaUrl }}
                style={{ width: '100%', height: '100%', position: 'absolute' }}
                resizeMode="cover"
                onLoad={() => setMediaLoaded(true)}
                onError={() => setMediaLoaded(true)}
              />
            )
          ) : (
            /* Demo / Placeholder */
            <View style={{
              flex: 1,
              backgroundColor: '#100A18',
              alignItems: 'center',
              justifyContent: 'center',
            }}>
              {/* Decorative radial glow */}
              <View style={{
                position: 'absolute',
                width: SCREEN_W * 0.8,
                height: SCREEN_W * 0.8,
                borderRadius: SCREEN_W * 0.4,
                backgroundColor: demoMedia.color + '08',
              }} />
              <View style={{
                width: 120,
                height: 120,
                borderRadius: 60,
                backgroundColor: demoMedia.color + '12',
                borderWidth: 1.5,
                borderColor: demoMedia.color + '20',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: demoMedia.color,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.3,
                shadowRadius: 30,
                elevation: 12,
              }}>
                {isVideo ? (
                  <Play size={48} color={demoMedia.color} />
                ) : (
                  <Text color={demoMedia.color} fontSize={46} fontWeight="900" letterSpacing={-1}>
                    {userName.charAt(0)}
                  </Text>
                )}
              </View>
              <Text
                color="rgba(255,255,255,0.45)"
                fontSize={15}
                fontWeight="700"
                letterSpacing={2}
                textTransform="uppercase"
                marginTop={28}
              >
                {demoMedia.label}
              </Text>
            </View>
          )}

          {/* Video indicator badge */}
          {isVideo && hasMedia && (
            <View style={{
              position: 'absolute',
              top: Platform.OS === 'web' ? 100 : safeTop + 72,
              right: 16,
              zIndex: 15,
              backgroundColor: 'rgba(0,0,0,0.55)',
              backdropFilter: 'blur(12px)',
              borderRadius: 20,
              paddingHorizontal: 12,
              paddingVertical: 6,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 6,
              borderWidth: 0.5,
              borderColor: 'rgba(255,255,255,0.1)',
            }}>
              {paused ? <Pause size={11} color="#fff" /> : <Play size={11} color="#fff" />}
              <Text color="#fff" fontSize={9} fontWeight="800" letterSpacing={1.5}>VIDEO</Text>
            </View>
          )}

          {/* TOP OVERLAY - Frosted glass header */}
          <View style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            zIndex: 10,
            paddingBottom: 18,
            backgroundColor: 'rgba(0,0,0,0.35)',
            backdropFilter: 'blur(20px)',
          }}>
            {/* Progress bars */}
            <View style={{
              flexDirection: 'row',
              paddingHorizontal: 12,
              gap: 5,
              paddingTop: safeTop + 6,
            }}>
              {stories.map((_, i) => (
                <View
                  key={i}
                  style={{
                    flex: 1,
                    height: 3,
                    borderRadius: 3,
                    backgroundColor: 'rgba(40,30,60,0.8)',
                    overflow: 'hidden',
                  }}
                >
                  {i < storyIndex ? (
                    <View style={{
                      width: '100%',
                      height: '100%',
                      borderRadius: 3,
                      backgroundColor: '#fff',
                    }} />
                  ) : i === storyIndex ? (
                    <Animated.View style={{
                      height: '100%',
                      borderRadius: 3,
                      backgroundColor: '#fff',
                      shadowColor: '#fff',
                      shadowOffset: { width: 0, height: 0 },
                      shadowOpacity: 0.6,
                      shadowRadius: 14,
                      width: progressAnim.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
                    }} />
                  ) : null}
                </View>
              ))}
            </View>

            {/* User info + controls */}
            <View style={{
              flexDirection: 'row',
              paddingHorizontal: 14,
              paddingTop: 14,
              alignItems: 'center',
              gap: 10,
            }}>
              {/* Avatar with gradient ring */}
              <View style={{
                width: 44,
                height: 44,
                borderRadius: 22,
                backgroundColor: avatarColor + '20',
                borderWidth: 2,
                borderColor: avatarColor + '50',
                alignItems: 'center',
                justifyContent: 'center',
                overflow: 'hidden',
                shadowColor: avatarColor,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.35,
                shadowRadius: 14,
                elevation: 6,
              }}>
                {currentGroup?.user?.profileImage ? (
                  <Image source={{ uri: currentGroup.user.profileImage }}
                    style={{ width: 40, height: 40, borderRadius: 20 }} />
                ) : (
                  <Text color={avatarColor} fontSize={17} fontWeight="900">
                    {userName.charAt(0)?.toUpperCase()}
                  </Text>
                )}
              </View>

              <View style={{ flex: 1 }}>
                <Text color="#fff" fontSize={15} fontWeight="800" letterSpacing={0.2}>
                  {userName}
                </Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={11} fontWeight="600" marginTop={1}>
                  {time}
                </Text>
              </View>

              {paused && (
                <View style={{
                  backgroundColor: 'rgba(40,30,60,0.7)',
                  borderRadius: 18,
                  paddingHorizontal: 10,
                  paddingVertical: 5,
                  borderWidth: 0.5,
                  borderColor: 'rgba(192,132,252,0.15)',
                }}>
                  <Pause size={13} color="rgba(255,255,255,0.5)" />
                </View>
              )}

              {isMyStory && (
                <>
                  <View style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    backgroundColor: 'rgba(40,30,60,0.7)',
                    borderRadius: 16,
                    paddingHorizontal: 11,
                    paddingVertical: 6,
                    borderWidth: 0.5,
                    borderColor: 'rgba(192,132,252,0.15)',
                  }}>
                    <Eye size={13} color="rgba(255,255,255,0.45)" />
                    <Text color="rgba(255,255,255,0.55)" fontSize={11} fontWeight="700">
                      {currentStory?.viewers?.length || 0}
                    </Text>
                  </View>
                  <TouchableOpacity onPress={handleDelete} activeOpacity={0.7}
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 19,
                      backgroundColor: 'rgba(255,60,80,0.12)',
                      borderWidth: 0.5,
                      borderColor: 'rgba(255,60,80,0.2)',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}>
                    <Trash2 size={16} color="#EF4444" />
                  </TouchableOpacity>
                </>
              )}

              <TouchableOpacity onPress={onClose} activeOpacity={0.7}
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: 'rgba(40,30,60,0.7)',
                  borderWidth: 0.5,
                  borderColor: 'rgba(255,255,255,0.1)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}>
                <X size={18} color="rgba(255,255,255,0.85)" />
              </TouchableOpacity>
            </View>
          </View>

          {/* Caption overlay - frosted glass pill */}
          {(currentStory?.caption || (!hasMedia && demoMedia?.label)) && (
            <View style={{
              position: 'absolute',
              bottom: 80,
              left: 0,
              right: 0,
              paddingHorizontal: 24,
              zIndex: 10,
              alignItems: 'center',
            }}>
              <View style={{
                backgroundColor: 'rgba(10,10,15,0.6)',
                backdropFilter: 'blur(16px)',
                borderRadius: 24,
                paddingHorizontal: 22,
                paddingVertical: 14,
                borderWidth: 0.5,
                borderColor: 'rgba(192,132,252,0.15)',
                maxWidth: SCREEN_W * 0.85,
                shadowColor: '#C084FC',
                shadowOffset: { width: 0, height: 8 },
                shadowOpacity: 0.3,
                shadowRadius: 16,
                elevation: 10,
              }}>
                <Text
                  color="rgba(255,255,255,0.92)"
                  fontSize={15}
                  fontWeight="600"
                  textAlign="center"
                  lineHeight={22}
                  letterSpacing={0.15}
                >
                  {currentStory?.caption || demoMedia?.label}
                </Text>
              </View>
            </View>
          )}

          {/* Bottom gradient fade for nav hints */}
          <View style={{
            position: 'absolute',
            bottom: 0,
            left: 0,
            right: 0,
            height: 80,
            zIndex: 4,
          }}>
            <View style={{
              flex: 1,
              backgroundColor: 'rgba(0,0,0,0.25)',
            }} />
          </View>

          {/* Nav hints */}
          <View style={{
            position: 'absolute',
            bottom: Platform.OS === 'ios' ? safeBottom + 8 : 22,
            left: 0,
            right: 0,
            flexDirection: 'row',
            justifyContent: 'center',
            alignItems: 'center',
            gap: 10,
            zIndex: 5,
          }}>
            <ChevronLeft size={12} color="rgba(255,255,255,0.18)" />
            <Text
              color="rgba(255,255,255,0.18)"
              fontSize={10}
              fontWeight="600"
              letterSpacing={1}
              textTransform="uppercase"
            >
              Tap sides to navigate
            </Text>
            <ChevronRight size={12} color="rgba(255,255,255,0.18)" />
          </View>
        </View>
      </Pressable>
      </View>
    </View>
  );
}

const S = {
  root: {
    flex: 1,
    backgroundColor: '#050507',
  },
};
