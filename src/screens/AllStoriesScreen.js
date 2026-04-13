import React, { useState, useEffect, useCallback, useRef } from 'react';
import { View, StyleSheet, ScrollView, TouchableOpacity, Image, Animated, RefreshControl } from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Camera, Plus, Play, Eye, Clock } from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import StoryViewerScreen from './StoryViewerScreen';

const RING_COLORS = ['#FF9F43', '#3B82F6', '#10B981', '#FFB347', '#EF4444', '#A78BFA'];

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
      let data;
      if (Array.isArray(result)) {
        data = result;
      } else if (Array.isArray(result?.data)) {
        data = result.data;
      } else {
        data = [];
      }
      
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
      console.log('[AllStories] Error:', e?.message || e);
      setMyStory(null);
      setStories([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [user]);

  useEffect(() => {
    loadStories();
  }, [loadStories]);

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
          <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>
            {stories.length + (myStory ? 1 : 0)} active
          </Text>
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={handleAddStory} style={S.addBtn}>
          {uploading ? (
            <Spinner size="small" color="#FFFFFF" />
          ) : (
            <Camera size={rs(20)} color="#FFFFFF" />
          )}
        </TouchableOpacity>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={handleRefresh} tintColor="#FF9F43" />
        }
      >
        {loading ? (
          <View style={S.loadingWrap}>
            <Spinner size="large" color="#FF9F43" />
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} marginTop={rp(16)} style={{ fontFamily: F.medium }}>
              Loading stories...
            </Text>
          </View>
        ) : (
          <Animated.View style={{ opacity: fadeAnim }}>
            {/* My Story Section */}
            {myStory && (
              <View style={S.section}>
                <View style={S.sectionHeader}>
                  <View style={S.sectionDot} />
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.bold }}>
                    Your Story
                  </Text>
                </View>
                <TouchableOpacity
                  activeOpacity={0.7}
                  onPress={() => handleViewStory(myStory, 0)}
                  style={S.storyCard}
                >
                  <View style={S.storyImageWrap}>
                    {myStory.stories[0]?.mediaType === 'video' ? (
                      <>
                        <Image
                          source={{ uri: myStory.stories[0].mediaUrl }}
                          style={S.storyImage}
                          resizeMode="cover"
                        />
                        <View style={S.videoOverlay}>
                          <Play size={rs(24)} color="#FFFFFF" />
                        </View>
                      </>
                    ) : (
                      <Image
                        source={{ uri: myStory.stories[0]?.mediaUrl }}
                        style={S.storyImage}
                        resizeMode="cover"
                      />
                    )}
                    <View style={S.storyGradient} />
                  </View>
                  <View style={S.storyInfo}>
                    <View style={S.storyUserRow}>
                      <View style={[S.storyAvatar, { borderColor: '#FF9F43' }]}>
                        {user?.profileImage ? (
                          <Image source={{ uri: user.profileImage }} style={S.avatarImage} />
                        ) : (
                          <Text color="#FF9F43" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>
                            {user?.firstName?.charAt(0)?.toUpperCase()}
                          </Text>
                        )}
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.bold }}>
                          Your Story
                        </Text>
                        <View style={S.storyMeta}>
                          <Eye size={rs(12)} color="rgba(255,255,255,0.6)" />
                          <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>
                            {myStory.stories[0]?.viewers?.length || 0} views
                          </Text>
                        </View>
                      </View>
                      {myStory.stories.length > 1 && (
                        <View style={S.countBadge}>
                          <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.bold }}>
                            {myStory.stories.length}
                          </Text>
                        </View>
                      )}
                    </View>
                  </View>
                </TouchableOpacity>
              </View>
            )}

            {/* Friends Stories Section */}
            {stories.length > 0 && (
              <View style={S.section}>
                <View style={S.sectionHeader}>
                  <View style={S.sectionDot} />
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.bold }}>
                    Friends
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} style={{ fontFamily: F.regular, marginLeft: rp(8) }}>
                    {stories.length}
                  </Text>
                </View>
                <View style={S.storiesGrid}>
                  {stories.map((group, i) => {
                    const userName = `${group.user?.firstName || ''} ${group.user?.lastName || ''}`.trim();
                    const color = RING_COLORS[i % RING_COLORS.length];
                    const allStoriesSeen = group.stories?.every(story =>
                      story.viewers?.some(viewerId => String(viewerId) === String(userId))
                    ) || false;
                    const adjustedIndex = myStory ? i + 1 : i;
                    const timeAgo = group.stories[0]?.createdAt
                      ? getTimeAgo(new Date(group.stories[0].createdAt))
                      : 'Just now';

                    return (
                      <TouchableOpacity
                        key={group.user?.id || group.user?._id || i}
                        activeOpacity={0.7}
                        onPress={() => handleViewStory(group, adjustedIndex)}
                        style={S.storyCard}
                      >
                        <View style={S.storyImageWrap}>
                          {group.stories[0]?.mediaType === 'video' ? (
                            <>
                              <Image
                                source={{ uri: group.stories[0].mediaUrl }}
                                style={S.storyImage}
                                resizeMode="cover"
                              />
                              <View style={S.videoOverlay}>
                                <Play size={rs(24)} color="#FFFFFF" />
                              </View>
                            </>
                          ) : (
                            <Image
                              source={{ uri: group.stories[0]?.mediaUrl }}
                              style={S.storyImage}
                              resizeMode="cover"
                            />
                          )}
                          <View style={S.storyGradient} />
                        </View>
                        <View style={S.storyInfo}>
                          <View style={S.storyUserRow}>
                            <View style={[S.storyAvatar, { borderColor: allStoriesSeen ? 'rgba(255,255,255,0.3)' : color }]}>
                              {group.user?.profileImage ? (
                                <Image source={{ uri: group.user.profileImage }} style={S.avatarImage} />
                              ) : (
                                <Text color={color} fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>
                                  {userName.charAt(0)?.toUpperCase()}
                                </Text>
                              )}
                            </View>
                            <View style={{ flex: 1 }}>
                              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" numberOfLines={1} style={{ fontFamily: F.bold }}>
                                {userName}
                              </Text>
                              <View style={S.storyMeta}>
                                <Clock size={rs(12)} color="rgba(255,255,255,0.6)" />
                                <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>
                                  {timeAgo}
                                </Text>
                              </View>
                            </View>
                            {group.stories.length > 1 && (
                              <View style={S.countBadge}>
                                <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.bold }}>
                                  {group.stories.length}
                                </Text>
                              </View>
                            )}
                          </View>
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>
            )}

            {/* Empty State */}
            {!myStory && stories.length === 0 && (
              <View style={S.emptyWrap}>
                <View style={S.emptyIcon}>
                  <Camera size={rs(40)} color="rgba(255,255,255,0.4)" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold, marginTop: rp(16) }}>
                  No Stories Yet
                </Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} textAlign="center" style={{ fontFamily: F.regular, paddingHorizontal: rp(40), marginTop: rp(8) }}>
                  Be the first to share a moment with your friends
                </Text>
                <TouchableOpacity activeOpacity={0.7} onPress={handleAddStory} style={{ marginTop: rp(20) }}>
                  <View style={S.emptyAddBtn}>
                    <Plus size={rs(16)} color="#FFFFFF" />
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.bold }}>
                      Add Story
                    </Text>
                  </View>
                </TouchableOpacity>
              </View>
            )}
          </Animated.View>
        )}
      </ScrollView>
    </View>
  );
}

function getTimeAgo(date) {
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHrs = Math.floor(diffMins / 60);
  const diffDays = Math.floor(diffHrs / 24);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHrs < 24) return `${diffHrs}h ago`;
  if (diffDays === 1) return 'Yesterday';
  return `${diffDays}d ago`;
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
    paddingTop: safeTop,
  },

  /* Header */
  header: {
    height: rs(64),
    paddingHorizontal: rp(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    backgroundColor: '#1A1D29',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  addBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },

  scrollContent: {
    paddingHorizontal: rp(20),
    paddingTop: rp(20),
    paddingBottom: rp(40) + safeBottom,
  },

  /* Loading */
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: rp(80),
  },

  /* Section */
  section: {
    marginBottom: rp(24),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(12),
  },
  sectionDot: {
    width: rs(4),
    height: rs(4),
    borderRadius: rs(2),
    backgroundColor: '#FF9F43',
    marginRight: rp(8),
  },

  /* Story Cards */
  storiesGrid: {
    gap: rp(12),
  },
  storyCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  storyImageWrap: {
    width: '100%',
    height: rs(200),
    position: 'relative',
  },
  storyImage: {
    width: '100%',
    height: '100%',
  },
  storyGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(80),
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  videoOverlay: {
    position: 'absolute',
    top: rp(12),
    right: rp(12),
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  storyInfo: {
    padding: rp(12),
  },
  storyUserRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
  },
  storyAvatar: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  avatarImage: {
    width: '100%',
    height: '100%',
  },
  storyMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    marginTop: rp(2),
  },
  countBadge: {
    backgroundColor: 'rgba(255,159,67,0.15)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },

  /* Empty State */
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: rp(80),
  },
  emptyIcon: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.03)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  emptyAddBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.15)',
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },
});
