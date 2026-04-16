import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  View, StyleSheet, ScrollView, TouchableOpacity, Image,
  Animated, RefreshControl, Dimensions,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Camera, Plus, Play, Eye } from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import StoryViewerScreen from './StoryViewerScreen';

const { width: SW } = Dimensions.get('window');

// Rainbow gradient for unseen stories (Instagram-style)
const UNSEEN_GRADIENT = ['#C084FC', '#EC4899', '#EC4899', '#8B5CF6'];
const SEEN_GRADIENT = ['rgba(255,255,255,0.15)', 'rgba(255,255,255,0.08)'];

// Pastel background colors for avatar fallback (when no profile image)
const AVATAR_COLORS = [
  '#C084FC', '#3B82F6', '#10B981', '#8B5CF6', '#EC4899',
  '#F59E0B', '#06B6D4', '#EF4444', '#6366F1', '#14B8A6',
];
function colorForName(name = '') {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) | 0;
  return AVATAR_COLORS[Math.abs(h) % AVATAR_COLORS.length];
}

function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);
  if (diffMins < 1) return 'now';
  if (diffMins < 60) return `${diffMins}m`;
  if (diffHrs < 24) return `${diffHrs}h`;
  if (diffDays === 1) return '1d';
  return `${diffDays}d`;
}

/* ═══ Circular Story Item ═══ */
function StoryCircle({ group, isMine, userId, onPress, onAddPress, delay = 0 }) {
  const name = isMine
    ? 'Your story'
    : `${group.user?.firstName || ''} ${group.user?.lastName || ''}`.trim() || 'Friend';
  const avatarUri = isMine ? group?.user?.profileImage : group?.user?.profileImage;
  const color = colorForName(name);

  // Check if all stories in this group have been viewed
  const allSeen = !isMine && group.stories?.every(story =>
    story.viewers?.some(viewerId => String(viewerId) === String(userId))
  );

  const count = group?.stories?.length || 0;
  const firstStory = group?.stories?.[0];
  const isVideo = firstStory?.mediaType === 'video';
  const preview = firstStory?.mediaUrl;
  const timeAgo = firstStory?.createdAt ? getTimeAgo(new Date(firstStory.createdAt)) : '';

  // Entrance animation
  const fadeIn = useRef(new Animated.Value(0)).current;
  const scaleIn = useRef(new Animated.Value(0.85)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 400, delay, useNativeDriver: true }),
      Animated.spring(scaleIn, { toValue: 1, tension: 60, friction: 8, delay, useNativeDriver: true }),
    ]).start();
  }, []);

  const initial = name.charAt(0).toUpperCase();

  return (
    <Animated.View style={{ opacity: fadeIn, transform: [{ scale: scaleIn }], width: CIRCLE_SIZE + rp(8), alignItems: 'center' }}>
      <TouchableOpacity
        activeOpacity={0.8}
        onPress={() => {
          if (isMine && !count && onAddPress) onAddPress();
          else onPress?.();
        }}
      >
        {/* Ring — gradient for unseen, grey for seen */}
        <LinearGradient
          colors={allSeen ? SEEN_GRADIENT : UNSEEN_GRADIENT}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={S.ring}
        >
          <View style={S.ringInner}>
            {/* Avatar preview — use first story thumbnail if available, else profile image, else initial */}
            {preview ? (
              <View style={S.avatarCircle}>
                <Image source={{ uri: preview }} style={S.avatarImg} resizeMode="cover" />
                {/* subtle dark overlay so avatar image reads well */}
                <View style={S.imageDim} />
                {/* Show profile pic badge on top-left if available */}
                {avatarUri && (
                  <View style={S.profileBadge}>
                    <Image source={{ uri: avatarUri }} style={S.profileBadgeImg} />
                  </View>
                )}
                {/* Video play icon */}
                {isVideo && (
                  <View style={S.videoPill}>
                    <Play size={rs(10)} color="#FFF" fill="#FFF" />
                  </View>
                )}
              </View>
            ) : avatarUri ? (
              <Image source={{ uri: avatarUri }} style={S.avatarImg} />
            ) : (
              <View style={[S.avatarCircle, { backgroundColor: `${color}20` }]}>
                <Text style={[S.avatarInitial, { color }]}>{initial}</Text>
              </View>
            )}

            {/* "+" button for "Your story" when no story exists */}
            {isMine && !count && (
              <View style={S.addBadge}>
                <Plus size={rs(14)} color="#FFF" strokeWidth={3} />
              </View>
            )}

            {/* Multi-story count */}
            {count > 1 && (
              <View style={S.countBadge}>
                <Text style={S.countText}>{count}</Text>
              </View>
            )}
          </View>
        </LinearGradient>
      </TouchableOpacity>

      {/* Name + time */}
      <Text numberOfLines={1} style={S.name}>{name}</Text>
      {timeAgo ? (
        <Text style={S.time}>{timeAgo}</Text>
      ) : isMine && !count ? (
        <Text style={[S.time, { color: '#C084FC' }]}>Add story</Text>
      ) : null}
    </Animated.View>
  );
}

// Circle size — 3 columns with padding
const COL_COUNT = 3;
const CIRCLE_SIZE = (SW - rp(20) * 2 - rp(12) * (COL_COUNT - 1)) / COL_COUNT;

/* ═══ MAIN SCREEN ═══ */
export default function AllStoriesScreen({ onBack }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stories, setStories] = useState([]);
  const [myStory, setMyStory] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [storyViewer, setStoryViewer] = useState(null);

  const fadeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeAnim, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const loadStories = useCallback(async () => {
    try {
      const result = await api.getFriendsStories();
      const data = Array.isArray(result) ? result : (Array.isArray(result?.data) ? result.data : []);

      const uid = user?._id || user?.id;
      const own = data.find(s => {
        const sid = s.user?.id || s.user?._id;
        return sid && uid && String(sid) === String(uid);
      });
      const others = data.filter(s => {
        const sid = s.user?.id || s.user?._id;
        return !sid || !uid || String(sid) !== String(uid);
      });

      setMyStory(own && own.stories?.length > 0 ? own : null);
      setStories(others);
    } catch (e) {
      if (__DEV__) console.warn('[AllStories] Error:', e?.message);
      setMyStory(null);
      setStories([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => { loadStories(); }, [loadStories]);

  const handleRefresh = () => {
    setRefreshing(true);
    loadStories();
  };

  const handleAddStory = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images', 'videos'],
        quality: 0.8,
        videoMaxDuration: 15,
      });
      if (!res.canceled && res.assets?.[0]) {
        const asset = res.assets[0];
        const isVideo = asset.type === 'video';
        if (isVideo && asset.duration && asset.duration / 1000 > 15) {
          showToast('Video must be 15s or less', 'warning');
          return;
        }
        setUploading(true);
        try {
          await api.createStory(asset.uri, isVideo ? 'video' : 'image', '');
          showToast('Story added!', 'success');
          setTimeout(() => loadStories(), 500);
        } catch (err) {
          showToast('Failed to upload story', 'error');
        } finally {
          setUploading(false);
        }
      }
    } catch {
      showToast('Could not open gallery', 'error');
    }
  };

  const handleViewStory = (group, index) => {
    const allGroups = myStory ? [myStory, ...stories] : [...stories];
    setStoryViewer({ groups: allGroups, index, refreshCb: loadStories });
  };

  if (storyViewer) {
    return (
      <StoryViewerScreen
        storyGroups={storyViewer.groups}
        initialIndex={storyViewer.index}
        onClose={() => {
          setStoryViewer(null);
          loadStories();
        }}
      />
    );
  }

  const userId = user?._id || user?.id;
  const totalActive = stories.length + (myStory ? 1 : 0);

  // Build a placeholder "my story" for the first slot when user has no story
  const myStoryItem = myStory || {
    user: { ...user, _id: userId, id: userId },
    stories: [],
  };

  return (
    <View style={S.root}>
      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" style={{ fontFamily: F.bold }}>
            Stories
          </Text>
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
            {totalActive} active {totalActive === 1 ? 'story' : 'stories'}
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={handleAddStory} style={S.addBtnHeader}>
          {uploading ? (
            <Spinner size="small" color="#C084FC" />
          ) : (
            <Camera size={rs(18)} color="#C084FC" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#C084FC" />
        }
      >
        {loading ? (
          <View style={S.loadingWrap}>
            <Spinner size="large" color="#C084FC" />
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} marginTop={rp(16)} style={{ fontFamily: F.medium }}>
              Loading stories...
            </Text>
          </View>
        ) : (
          <Animated.View style={{ opacity: fadeAnim }}>
            {/* Section label — only show if we have stories */}
            {(myStory || stories.length > 0) && (
              <View style={S.sectionLabel}>
                <View style={S.accentBar} />
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="800"
                  style={{ fontFamily: F.bold, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                  Recent updates
                </Text>
              </View>
            )}

            {/* Circular grid */}
            <View style={S.grid}>
              {/* Your story always first */}
              <StoryCircle
                group={myStoryItem}
                isMine
                userId={userId}
                onPress={() => myStory && handleViewStory(myStory, 0)}
                onAddPress={handleAddStory}
                delay={0}
              />

              {/* Friends stories */}
              {stories.map((group, i) => (
                <StoryCircle
                  key={group.user?.id || group.user?._id || i}
                  group={group}
                  isMine={false}
                  userId={userId}
                  onPress={() => handleViewStory(group, myStory ? i + 1 : i)}
                  delay={(i + 1) * 50}
                />
              ))}
            </View>

            {/* Empty state — only shows if neither you nor friends have stories */}
            {!myStory && stories.length === 0 && (
              <View style={S.emptyWrap}>
                <View style={S.emptyIconBig}>
                  <Camera size={rs(40)} color="rgba(192,132,252,0.7)" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="800" style={{ fontFamily: F.bold, marginTop: rp(20) }}>
                  No Stories Yet
                </Text>
                <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, paddingHorizontal: rp(40), marginTop: rp(8), textAlign: 'center', lineHeight: rf(20) }}>
                  Share a moment with your friends.{'\n'}Tap your circle above to add one.
                </Text>
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1028',
    paddingTop: safeTop,
  },

  /* Header */
  header: {
    height: rs(64),
    paddingHorizontal: rp(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
  },
  backBtn: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtnHeader: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  scrollContent: {
    paddingHorizontal: rp(20),
    paddingTop: rp(20),
    paddingBottom: rp(40) + safeBottom,
  },

  loadingWrap: {
    alignItems: 'center',
    paddingVertical: rp(80),
  },

  /* Section label */
  sectionLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(18),
    marginLeft: rp(4),
  },
  accentBar: {
    width: rs(3),
    height: rs(12),
    borderRadius: rs(2),
    backgroundColor: '#C084FC',
  },

  /* Circular grid */
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(12),
    justifyContent: 'flex-start',
  },

  /* Gradient ring wrapper */
  ring: {
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
    padding: rs(3),
    alignItems: 'center',
    justifyContent: 'center',
  },
  ringInner: {
    width: '100%',
    height: '100%',
    borderRadius: CIRCLE_SIZE / 2,
    backgroundColor: '#1A1028',
    padding: rs(3),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
  },
  avatarCircle: {
    width: '100%',
    height: '100%',
    borderRadius: CIRCLE_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
    position: 'relative',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: CIRCLE_SIZE / 2,
  },
  imageDim: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.1)',
  },
  avatarInitial: {
    fontSize: rf(32),
    fontFamily: F.bold,
    fontWeight: '900',
  },

  /* Small profile-image badge on the preview (top-left) */
  profileBadge: {
    position: 'absolute',
    top: rs(4),
    left: rs(4),
    width: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    borderWidth: 2,
    borderColor: '#FFF',
    overflow: 'hidden',
    backgroundColor: '#333',
  },
  profileBadgeImg: {
    width: '100%',
    height: '100%',
  },

  /* Video indicator */
  videoPill: {
    position: 'absolute',
    bottom: rs(4),
    right: rs(4),
    width: rs(20),
    height: rs(20),
    borderRadius: rs(10),
    backgroundColor: 'rgba(0,0,0,0.65)',
    borderWidth: 1.5,
    borderColor: '#FFF',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Add (+) button badge for "Your story" */
  addBadge: {
    position: 'absolute',
    bottom: -2,
    right: -2,
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    backgroundColor: '#C084FC',
    borderWidth: 3,
    borderColor: '#1A1028',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Multi-story count badge */
  countBadge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: rs(22),
    height: rs(22),
    borderRadius: rs(11),
    paddingHorizontal: rs(6),
    backgroundColor: '#C084FC',
    borderWidth: 2,
    borderColor: '#1A1028',
    alignItems: 'center',
    justifyContent: 'center',
  },
  countText: {
    color: '#FFF',
    fontSize: rf(10),
    fontWeight: '900',
    fontFamily: F.bold,
  },

  /* Name + time */
  name: {
    fontSize: rf(11),
    fontWeight: '700',
    fontFamily: F.semibold,
    color: '#FFFFFF',
    marginTop: rp(8),
    textAlign: 'center',
    maxWidth: CIRCLE_SIZE + rp(8),
  },
  time: {
    fontSize: rf(9),
    fontWeight: '600',
    fontFamily: F.medium,
    color: 'rgba(255,255,255,0.4)',
    marginTop: rp(2),
  },

  /* Empty state */
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: rp(60),
  },
  emptyIconBig: {
    width: rs(96),
    height: rs(96),
    borderRadius: rs(48),
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
