import React, { useState, useEffect, useRef, useCallback, useImperativeHandle, forwardRef } from 'react';
import { ScrollView, Pressable, Image, Animated, View, StyleSheet } from 'react-native';
import { Text, Spinner } from 'tamagui';
import { Plus, Camera } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from './Toast';
import { rs, rf, rp } from '../utils/responsive';

/* Gradient ring palettes for unseen stories */
const RING_GRADIENTS = [
  ['#FF5C00', '#FF3D00'],
  ['#3B82F6', '#47D4FF'],
  ['#A78BFA', '#EC4899'],
  ['#10B981', '#06B6D4'],
  ['#F59E0B', '#EF4444'],
  ['#8B5CF6', '#3B82F6'],
];

const AVATAR_SIZE = rs(62);
const RING_SIZE   = AVATAR_SIZE + rs(6);

/* ─────────────────────────────────────────
   Story Avatar Item
───────────────────────────────────────── */
function StoryAvatar({ name, gradientColors, seen, profileImage, isAdd, uploading, storyCount, isOwn }) {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const fadeAnim  = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Entrance fade-in
    Animated.timing(fadeAnim, { toValue: 1, duration: 350, useNativeDriver: true }).start();
    // Pulse glow for unseen
    if (!seen && !isAdd) {
      Animated.loop(
        Animated.sequence([
          Animated.timing(pulseAnim, { toValue: 1.05, duration: 1600, useNativeDriver: true }),
          Animated.timing(pulseAnim, { toValue: 1,    duration: 1600, useNativeDriver: true }),
        ])
      ).start();
    }
  }, [seen, isAdd]);

  const initial = name?.charAt(0)?.toUpperCase() || '?';
  const ringColor = gradientColors?.[0] || '#FF5C00';

  return (
    <Animated.View style={[SA.wrapper, { opacity: fadeAnim }]}>
      {/* Outer glow for unseen */}
      {!seen && !isAdd && (
        <Animated.View style={[
          SA.glowHalo,
          { backgroundColor: `${ringColor}22`, transform: [{ scale: pulseAnim }] },
        ]} />
      )}

      {/* Gradient ring or dashed add ring */}
      {isAdd ? (
        <View style={SA.addRing}>
          <View style={SA.addInner}>
            {uploading ? (
              <Spinner size="small" color="#FF5C00" />
            ) : (
              <>
                <Camera size={rs(20)} color="#FF5C00" strokeWidth={2} />
                <View style={SA.addPlusBadge}>
                  <Plus size={rs(9)} color="#FFF" strokeWidth={3.5} />
                </View>
              </>
            )}
          </View>
        </View>
      ) : (
        <LinearGradient
          colors={seen ? ['rgba(255,255,255,0.12)', 'rgba(255,255,255,0.06)'] : gradientColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={SA.gradientRing}
        >
          <View style={SA.avatarInner}>
            {profileImage ? (
              <Image source={{ uri: profileImage }} style={SA.avatarImage} />
            ) : (
              <LinearGradient
                colors={seen ? ['#2A2A2A', '#1A1A1A'] : [`${ringColor}30`, `${ringColor}10`]}
                style={SA.initialBg}
              >
                <Text
                  color={seen ? 'rgba(255,255,255,0.4)' : ringColor}
                  fontSize={rf(22)}
                  fontWeight="900"
                  style={{ letterSpacing: -0.5 }}
                >
                  {initial}
                </Text>
              </LinearGradient>
            )}

            {/* Dim overlay for seen */}
            {seen && profileImage && (
              <View style={SA.seenOverlay} />
            )}
          </View>
        </LinearGradient>
      )}

      {/* Story count badge */}
      {!isAdd && storyCount > 1 && (
        <View style={[SA.countBadge, { backgroundColor: ringColor }]}>
          <Text color="#FFF" fontSize={rf(8)} fontWeight="900">{storyCount}</Text>
        </View>
      )}

      {/* Own story add overlay */}
      {isOwn && !isAdd && (
        <View style={SA.ownAddBadge}>
          <Plus size={rs(9)} color="#FFF" strokeWidth={3.5} />
        </View>
      )}

      {/* Name label */}
      <Text
        numberOfLines={1}
        style={[
          SA.nameText,
          { color: seen ? 'rgba(255,255,255,0.35)' : isAdd ? 'rgba(255,159,67,0.8)' : 'rgba(255,255,255,0.85)' },
        ]}
      >
        {isAdd ? 'Add story' : isOwn ? 'Your story' : name}
      </Text>
    </Animated.View>
  );
}

const SA = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    width: rs(78),
  },
  glowHalo: {
    position: 'absolute',
    top: rs(-5),
    width: RING_SIZE + rs(10),
    height: RING_SIZE + rs(10),
    borderRadius: (RING_SIZE + rs(10)) / 2,
  },
  gradientRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    padding: rs(2.5),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 10,
    elevation: 8,
  },
  avatarInner: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    overflow: 'hidden',
    borderWidth: rs(2),
    borderColor: '#0E0E0E',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  initialBg: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  seenOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.45)',
  },
  /* Add story ring */
  addRing: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: RING_SIZE / 2,
    borderWidth: rs(2),
    borderColor: 'rgba(255,159,67,0.35)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,159,67,0.06)',
  },
  addInner: {
    width: AVATAR_SIZE,
    height: AVATAR_SIZE,
    borderRadius: AVATAR_SIZE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addPlusBadge: {
    position: 'absolute',
    bottom: rs(2),
    right: rs(2),
    width: rs(16),
    height: rs(16),
    borderRadius: rs(8),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: rs(1.5),
    borderColor: '#0E0E0E',
  },
  /* Badges */
  countBadge: {
    position: 'absolute',
    top: rs(2),
    right: rs(4),
    minWidth: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    paddingHorizontal: rs(4),
    borderWidth: rs(2),
    borderColor: '#0E0E0E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ownAddBadge: {
    position: 'absolute',
    bottom: rs(18),
    right: rs(4),
    width: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    backgroundColor: '#FF5C00',
    borderWidth: rs(2),
    borderColor: '#0E0E0E',
    alignItems: 'center',
    justifyContent: 'center',
  },
  nameText: {
    marginTop: rp(7),
    fontSize: rf(10),
    fontWeight: '700',
    letterSpacing: 0.1,
    maxWidth: rs(72),
    textAlign: 'center',
  },
});

/* ─────────────────────────────────────────
   Main StoriesBar
───────────────────────────────────────── */
const StoriesBar = forwardRef(function StoriesBar({ onViewStory }, ref) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [stories, setStories]   = useState([]);
  const [uploading, setUploading] = useState(false);
  const [myStory, setMyStory]   = useState(null);

  const loadStories = useCallback(async () => {
    try {
      const result = await api.getFriendsStories();
      let data = Array.isArray(result) ? result : (Array.isArray(result?.data) ? result.data : []);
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
      setMyStory(null);
      setStories([]);
    }
  }, []);

  useEffect(() => { loadStories(); }, []);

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
          await api.createStory(asset.uri, isVideo ? 'video' : 'image', '');
          showToast('Story added!', 'success');
          setTimeout(() => loadStories(), 500);
        } catch {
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
    const allGroups = myStory ? [myStory, ...stories] : [...stories];
    const adjustedIndex = i === -1 ? 0 : (myStory ? i + 1 : i);
    onViewStory?.(group, adjustedIndex, allGroups, loadStories);
  };

  const userId = user?._id || user?.id;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={SB.scrollContent}
    >
      {/* Your Story / Add */}
      <Pressable
        onPress={myStory ? () => handleViewStory(myStory, -1) : handleAddStory}
        onLongPress={myStory ? handleAddStory : undefined}
        style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
      >
        {myStory ? (
          <StoryAvatar
            name="You"
            gradientColors={['#FF5C00', '#FF3D00']}
            seen={false}
            profileImage={user?.profileImage}
            storyCount={myStory.stories?.length || 1}
            isOwn
          />
        ) : (
          <StoryAvatar isAdd uploading={uploading} gradientColors={['#FF5C00', '#FF3D00']} />
        )}
      </Pressable>

      {/* Friends */}
      {stories.map((group, i) => {
        const gName = `${group.user?.firstName || ''}`.trim() || 'Friend';
        const [c1, c2] = RING_GRADIENTS[i % RING_GRADIENTS.length];
        const allSeen = group.stories?.every(story =>
          story.viewers?.some(v => String(v) === String(userId))
        ) ?? false;
        return (
          <Pressable
            key={group.user?.id || group.user?._id || i}
            onPress={() => handleViewStory(group, i)}
            style={({ pressed }) => ({ opacity: pressed ? 0.75 : 1 })}
          >
            <StoryAvatar
              name={gName}
              gradientColors={[c1, c2]}
              seen={allSeen}
              profileImage={group.user?.profileImage}
              storyCount={group.stories?.length || 1}
            />
          </Pressable>
        );
      })}

      {/* Empty state */}
      {stories.length === 0 && !myStory && (
        <View style={SB.emptyState}>
          <Text color="rgba(255,255,255,0.25)" fontSize={rf(11)} fontWeight="600" letterSpacing={0.3}>
            No stories yet — be the first!
          </Text>
        </View>
      )}
    </ScrollView>
  );
});

const SB = StyleSheet.create({
  scrollContent: {
    gap: rs(10),
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(8),
  },
});

export default StoriesBar;
