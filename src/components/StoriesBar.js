import React, { useState, useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import { ScrollView, Pressable, Image, Animated, View, StyleSheet } from 'react-native';
import { Text, Spinner } from 'tamagui';
import { Plus } from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import { rs, rf, rp } from '../utils/responsive';

const RING_COLORS = [
  ['#C084FC', '#C084FC'],
  ['#3B82F6', '#47D4FF'],
  ['#C084FC', '#86EFAC'],
  ['#C084FC', '#FFA500'],
  ['#EF4444', '#FF8C94'],
  ['#A78BFA', '#C4B5FD'],
];

/* ── Story Avatar ── */
function StoryAvatar({ name, color, size = 64, seen, profileImage, isAdd, uploading, storyCount, isOwn }) {
  const ringColor = seen ? 'rgba(156,163,175,0.3)' : color || '#C084FC';
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (!seen && !isAdd) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.06, duration: 1500, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1, duration: 1500, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [seen, isAdd]);

  return (
    <View style={SA.wrapper}>
      {/* Soft glow behind unseen stories */}
      {!seen && !isAdd && (
        <View style={[SA.glowRing, { backgroundColor: `${ringColor}18` }]} />
      )}

      <Animated.View style={[
        SA.ringOuter,
        {
          width: rs(size + 10),
          height: rs(size + 10),
          borderRadius: rs((size + 10) / 2),
          borderWidth: isAdd ? 0 : rs(2.5),
          borderColor: ringColor,
          backgroundColor: isAdd ? 'transparent' : `${ringColor}08`,
        },
        !seen && !isAdd && { transform: [{ scale: pulseAnim }] },
      ]}>
        <View style={[
          SA.avatarContainer,
          {
            width: rs(size),
            height: rs(size),
            borderRadius: rs(size / 2),
            backgroundColor: isAdd ? 'rgba(192,132,252,0.04)' : `${color}08`,
          },
        ]}>
          {profileImage ? (
            <Image source={{ uri: profileImage }} style={SA.avatarImage} />
          ) : isAdd ? (
            <View style={SA.addCenter}>
              {uploading ? (
                <Spinner size="small" color="#C084FC" />
              ) : (
                <View style={SA.addIcon}>
                  <Plus size={rf(15)} color="#FFFFFF" strokeWidth={3} />
                </View>
              )}
            </View>
          ) : (
            <View style={SA.initialCenter}>
              <Text color={color} fontSize={rf(size * 0.38)} fontWeight="900" letterSpacing={-0.5}>
                {name?.charAt(0)?.toUpperCase() || '?'}
              </Text>
            </View>
          )}

          {/* Subtle gradient overlay on images */}
          {profileImage && !isAdd && (
            <View style={SA.imageOverlay} />
          )}
        </View>

        {/* Story count badge */}
        {!isAdd && storyCount > 1 && (
          <View style={SA.countBadge}>
            <Text color="#FFFFFF" fontSize={rf(7)} fontWeight="900" letterSpacing={0.2}>
              {storyCount}
            </Text>
          </View>
        )}

        {/* "+" overlay on own story */}
        {isOwn && (
          <View style={SA.addOverlay}>
            <Plus size={rf(10)} color="#FFFFFF" strokeWidth={3.5} />
          </View>
        )}
      </Animated.View>

      <Text
        color={isAdd ? '#8A8595' : seen ? '#9CA3AF' : '#2E2248'}
        fontSize={rf(10)}
        fontWeight={isAdd || seen ? '600' : '700'}
        numberOfLines={1}
        style={SA.nameText}
        letterSpacing={0.1}
      >
        {isAdd ? 'Add' : isOwn ? 'Your story' : name}
      </Text>
    </View>
  );
}

const SA = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    width: rs(80),
  },
  glowRing: {
    position: 'absolute',
    top: rs(-3),
    width: rs(78),
    height: rs(78),
    borderRadius: rs(39),
  },
  ringOuter: {
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.35,
    shadowRadius: 14,
    elevation: 6,
  },
  avatarContainer: {
    borderWidth: rs(2.5),
    borderColor: '#FFFFFF',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  imageOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  addCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  initialCenter: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addIcon: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(18),
    backgroundColor: '#C084FC',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 8,
  },
  countBadge: {
    position: 'absolute',
    bottom: rs(-1),
    right: rs(-1),
    minWidth: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    backgroundColor: '#C084FC',
    borderWidth: rs(2),
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rs(3),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.25,
    shadowRadius: 14,
    elevation: 6,
  },
  addOverlay: {
    position: 'absolute',
    bottom: rs(-1),
    right: rs(-1),
    width: rs(20),
    height: rs(20),
    borderRadius: rs(10),
    backgroundColor: '#C084FC',
    borderWidth: rs(2),
    borderColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 6,
  },
  nameText: {
    marginTop: rp(6),
    maxWidth: rs(72),
  },
});

/* ── Main StoriesBar ── */
const StoriesBar = forwardRef(function StoriesBar({ onViewStory }, ref) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stories, setStories] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [myStory, setMyStory] = useState(null);

  const loadStories = useCallback(async () => {
    try {
      const result = await api.getFriendsStories();
      // result could be: array directly, or { data: [...] }, or { success, data: [...] }
      let data;
      if (Array.isArray(result)) {
        data = result;
      } else if (Array.isArray(result?.data)) {
        data = result.data;
      } else {
        data = [];
      }
      console.log('[StoriesBar] Loaded', data.length, 'story groups');
      const uid = user?._id || user?.id;
      const own = data.find(s => {
        const sid = s.user?.id || s.user?._id;
        return sid && uid && String(sid) === String(uid);
      });
      const others = data.filter(s => {
        const sid = s.user?.id || s.user?._id;
        return !sid || !uid || String(sid) !== String(uid);
      });
      console.log('[StoriesBar] Own story:', !!own, 'Others:', others.length);
      setMyStory(own && own.stories?.length > 0 ? own : null);
      setStories(others);
    } catch (e) {
      console.log('[StoriesBar] Error:', e?.message || e);
      setMyStory(null);
      setStories([]);
    }
  }, []); // Empty deps — reads user via closure

  useEffect(() => { loadStories(); }, []); // Load once on mount

  // Expose refresh to parent
  useImperativeHandle(ref, () => ({ refresh: loadStories }), [loadStories]);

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
          const result = await api.createStory(asset.uri, isVideo ? 'video' : 'image', '');
          console.log('Story created:', JSON.stringify(result));
          showToast('Story added!', 'success');
          // Wait briefly for backend to save, then reload
          setTimeout(() => loadStories(), 500);
        } catch (err) {
          console.log('Story upload error:', JSON.stringify(err));
          showToast('Failed to upload story', 'error');
        } finally {
          setUploading(false);
        }
      }
    } catch {
      showToast('Could not open gallery', 'error');
    }
  };

  const handleViewStory = (group, i) => {
    // Combine all story groups for swiping through
    const allGroups = myStory ? [myStory, ...stories] : [...stories];
    let adjustedIndex;
    if (i === -1) {
      // Viewing own story — it's at index 0
      adjustedIndex = 0;
    } else {
      adjustedIndex = myStory ? i + 1 : i;
    }
    onViewStory?.(group, adjustedIndex, allGroups, loadStories);
  };

  return (
    <View style={SB.container}>
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={SB.scrollContent}
      >
        {/* Your Story / Add */}
        <Pressable
          onPress={myStory ? () => handleViewStory(myStory, -1) : handleAddStory}
          onLongPress={myStory ? handleAddStory : undefined}
          style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
        >
          {myStory ? (
            <StoryAvatar
              name="You"
              color="#C084FC"
              seen={false}
              profileImage={user?.profileImage}
              storyCount={myStory.stories?.length || 1}
              isOwn
            />
          ) : (
            <StoryAvatar isAdd uploading={uploading} color="#C084FC" />
          )}
        </Pressable>

        {/* Friends */}
        {stories.map((group, i) => {
          const gName = group.user?.firstName || '';
          const [c1] = RING_COLORS[i % RING_COLORS.length];
          // Check if all stories in this group have been viewed by current user
          const userId = user?._id || user?.id;
          const allStoriesSeen = group.stories?.every(story => 
            story.viewers?.some(viewerId => String(viewerId) === String(userId))
          ) || false;
          const seen = allStoriesSeen;
          return (
            <Pressable
              key={group.user?.id || group.user?._id || i}
              onPress={() => handleViewStory(group, i)}
              style={({ pressed }) => ({ opacity: pressed ? 0.8 : 1 })}
            >
              <StoryAvatar
                name={gName}
                color={c1}
                seen={seen}
                profileImage={group.user?.profileImage}
                storyCount={group.stories?.length || 1}
              />
            </Pressable>
          );
        })}

        {/* Empty state hint */}
        {stories.length === 0 && !myStory && (
          <View style={SB.emptyState}>
            <Text color="#9CA3AF" fontSize={rf(11)} fontWeight="600" letterSpacing={0.2}>
              No stories yet
            </Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
});

const SB = StyleSheet.create({
  container: {
    marginBottom: rp(18),
    paddingTop: rp(4),
  },
  scrollContent: {
    gap: rs(6),
    paddingRight: rp(16),
    paddingLeft: rp(2),
    paddingVertical: rp(4),
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rp(20),
  },
});

export default StoriesBar;
