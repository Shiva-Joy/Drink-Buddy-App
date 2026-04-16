import React, { useState, useEffect, useCallback } from 'react';
import { TextInput, Platform, StyleSheet, View, TouchableOpacity, Image, ScrollView, Animated } from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  Search, UserPlus, UserCheck, UserX, X,
  MessageCircle, Clock, Check, Users, Mail, MapPin, ArrowLeft,
} from '@tamagui/lucide-icons';

import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import socketService from '../services/socket';
import ChatScreen from './ChatScreen';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { DS_COLORS, DS_TYPOGRAPHY, DS_SPACING, DS_SIZES } from '../theme/designSystem';
import DSHeader from '../components/DSHeader';
import DSButton from '../components/DSButton';
import DSCard from '../components/DSCard';

/* ═══════════════════════════════════════
   ═══  FRIEND AVATAR COMPONENT  ═══
   ═══════════════════════════════════════ */
function FriendAvatar({ name, size = rs(48), profileImage, isOnline }) {
  const initial = name ? name.charAt(0).toUpperCase() : '?';
  return (
    <View style={{ position: 'relative' }}>
      {profileImage ? (
        <View style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          overflow: 'hidden',
          borderWidth: 2,
          borderColor: isOnline ? DS_COLORS.primary.main : DS_COLORS.border.primary,
        }}>
          <Image source={{ uri: profileImage }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
        </View>
      ) : (
        <View style={{
          width: size,
          height: size,
          borderRadius: size / 2,
          backgroundColor: DS_COLORS.primary.light,
          alignItems: 'center',
          justifyContent: 'center',
          borderWidth: 2,
          borderColor: isOnline ? DS_COLORS.primary.main : DS_COLORS.border.primary,
        }}>
          <Text color={DS_COLORS.primary.main} fontSize={size * 0.4} fontWeight={DS_TYPOGRAPHY.fontWeight.bold}>
            {initial}
          </Text>
        </View>
      )}
      {isOnline && (
        <View style={{
          position: 'absolute',
          bottom: 0,
          right: 0,
          width: rs(14),
          height: rs(14),
          borderRadius: rs(7),
          backgroundColor: DS_COLORS.status.success,
          borderWidth: 3,
          borderColor: DS_COLORS.background.primary,
        }} />
      )}
    </View>
  );
}

export default function FriendsScreen({ onBack, onCall, returnToFriend, missedCall, onMissedCallShown, onViewStory }) {
  const { showToast } = useToast();
  const { user } = useAuth();
  const [tab, setTab] = useState('friends');
  const [friends, setFriends] = useState([]);
  const [pending, setPending] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [suggestedFriends, setSuggestedFriends] = useState([]);
  const [recentSearches, setRecentSearches] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);
  const [chatFriend, setChatFriend] = useState(null);
  const [unreadCounts, setUnreadCounts] = useState({});
  const [onlineStatus, setOnlineStatus] = useState({});

  useEffect(() => {
    if (returnToFriend && !chatFriend) {
      setChatFriend({
        id: returnToFriend.id,
        name: returnToFriend.name,
        color: returnToFriend.color || '#C084FC',
        profileImage: returnToFriend.profileImage,
        online: false,
      });
    }
  }, [returnToFriend]);

  const loadFriends = useCallback(async () => {
    try {
      setLoading(true);
      const [accepted, pendingRes] = await Promise.all([
        api.getFriends('accepted'),
        api.getFriends('pending'),
      ]);
      const extractList = (res) => {
        if (!res) return [];
        if (Array.isArray(res)) return res;
        if (Array.isArray(res.friends)) return res.friends;
        if (Array.isArray(res.data?.friends)) return res.data.friends;
        if (Array.isArray(res.data)) return res.data;
        if (res.user?.friends && Array.isArray(res.user.friends)) return res.user.friends;
        return [];
      };
      setFriends(extractList(accepted));
      setPending(extractList(pendingRes));
    } catch (err) {
      console.log('[Friends] ERROR:', err?.message || err);
      setFriends([]);
      setPending([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadFriends();
    loadSuggestedFriends();
    (async () => {
      try {
        const convos = await api.getConversations();
        const list = Array.isArray(convos) ? convos : (convos?.data || []);
        const counts = {};
        list.forEach(c => {
          // Backend returns { user: {_id, firstName, ...}, lastMessage, unreadCount }
          const otherId = (c.user?._id || c.user || '').toString();
          if (otherId && c.unreadCount > 0) counts[otherId] = c.unreadCount;
        });
        setUnreadCounts(counts);
      } catch (e) { console.warn('[FriendsScreen] load unread counts failed:', e?.message); }
    })();
  }, [loadFriends]);

  useEffect(() => {
    const statusMap = {};
    friends.forEach(f => {
      const fu = f.user || f;
      const fid = (fu._id || fu.id || '').toString();
      if (fid) statusMap[fid] = fu.isOnline || false;
    });
    setOnlineStatus(prev => ({ ...prev, ...statusMap }));
  }, [friends]);

  useEffect(() => {
    const unsubs = [];
    unsubs.push(socketService.on('onlineStatus', (data) => {
      const uid = (data?.userId || '').toString();
      if (uid) setOnlineStatus(prev => ({ ...prev, [uid]: data.isOnline }));
    }));
    unsubs.push(socketService.on('chatReceive', (msg) => {
      const senderId = (msg?.sender?._id || msg?.sender || '').toString();
      if (senderId) setUnreadCounts(prev => ({ ...prev, [senderId]: (prev[senderId] || 0) + 1 }));
    }));
    return () => unsubs.forEach(u => u?.());
  }, []);

  const handleSearch = async (overrideQuery) => {
    const q = (overrideQuery ?? searchQuery).trim();
    if (!q || q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    setSearching(true);
    try {
      const result = await api.searchUsers(q);
      const users = Array.isArray(result) ? result : result?.users || [];
      setSearchResults(users);

      // Save to recent searches (max 5) only on explicit submit (not live-typing spam)
      if (overrideQuery === undefined && users.length > 0) {
        const newRecent = [q, ...recentSearches.filter(s => s !== q)].slice(0, 5);
        setRecentSearches(newRecent);
      }
    } catch (err) {
      if (__DEV__) console.warn('[Friends] search failed:', err?.message);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  // ── Auto-suggest: debounced live search as user types ──
  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) {
      setSearchResults([]);
      setSearching(false);
      return;
    }
    // Show spinner immediately to indicate we're going to search
    setSearching(true);
    const timer = setTimeout(() => {
      handleSearch(q);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const loadSuggestedFriends = async () => {
    try {
      // Get random users who are not friends yet
      const result = await api.searchUsers('', 1, 10);
      const users = Array.isArray(result) ? result : result?.users || [];
      
      // Filter out existing friends and pending requests
      const friendIds = new Set([
        ...friends.map(f => getFriendId(f)),
        ...pending.map(f => getFriendId(f))
      ]);
      
      const suggested = users.filter(u => !friendIds.has(u._id));
      setSuggestedFriends(suggested.slice(0, 5));
    } catch (err) {
      console.log('[Suggested] Failed to load:', err?.message);
    }
  };

  const handleSendRequest = async (userId) => {
    setActionLoading(userId);
    try {
      await api.sendFriendRequest(userId);
      showToast('Friend request sent!', 'success');
      setSearchResults((prev) => prev.filter((u) => u._id !== userId));
      setSuggestedFriends((prev) => prev.filter((u) => u._id !== userId));
    } catch (err) {
      showToast(err.message || 'Failed to send request', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const handleViewProfile = (userId) => {
    showToast('Profile view coming soon', 'info');
  };

  const handleQuickMessage = (userObj) => {
    const name = userObj.fullName || `${userObj.firstName || ''} ${userObj.lastName || ''}`.trim() || 'Unknown';
    setChatFriend({
      id: userObj._id,
      name,
      profileImage: userObj.profileImage,
      bio: userObj.bio || '',
      location: userObj.location || '',
      email: userObj.email || '',
      online: userObj.isOnline || false,
    });
  };

  const handleRespond = async (userId, action) => {
    setActionLoading(`${userId}-${action}`);
    try {
      await api.respondToFriendRequest(userId, action);
      showToast(action === 'accept' ? 'Friend added!' : 'Request declined', action === 'accept' ? 'success' : 'info');
      await loadFriends();
    } catch (err) {
      showToast(err.message || 'Failed to respond', 'error');
    } finally {
      setActionLoading(null);
    }
  };

  const getFriendName = (f) => {
    const u = f.user || f;
    return u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
  };

  function getFriendId(f) {
    if (typeof f.user === 'string') return f.user;
    if (f.user?._id) return f.user._id.toString();
    if (f.user?.id) return f.user.id.toString();
    if (f._id) return f._id.toString();
    if (f.id) return f.id.toString();
    return '';
  }

  const isIncoming = (f) => {
    const friendUserId = f.user?._id || f._id;
    return friendUserId !== user?._id;
  };

  if (chatFriend) {
    return (
      <ChatScreen
        friend={chatFriend}
        onBack={() => { setChatFriend(null); onMissedCallShown?.(); }}
        onCall={onCall}
        missedCall={missedCall}
        onMissedCallShown={onMissedCallShown}
      />
    );
  }

  const onlineFriends = friends.filter(f => {
    const id = getFriendId(f);
    const fu = f.user || f;
    return onlineStatus[id] ?? fu.isOnline ?? false;
  });

  const tabs = [
    { key: 'friends', label: 'All', count: friends.length },
    { key: 'online', label: 'Online', count: onlineFriends.length },
    { key: 'requests', label: 'Requests', count: pending.length },
    { key: 'search', label: 'Find', count: null },
  ];

  // Sort: unread messages first (desc), then online, then by name
  const sortFriends = (list) => [...list].sort((a, b) => {
    const aId = getFriendId(a);
    const bId = getFriendId(b);
    const aUnread = unreadCounts[aId] || 0;
    const bUnread = unreadCounts[bId] || 0;
    if (aUnread !== bUnread) return bUnread - aUnread;
    const aOnline = onlineStatus[aId] ? 1 : 0;
    const bOnline = onlineStatus[bId] ? 1 : 0;
    if (aOnline !== bOnline) return bOnline - aOnline;
    return getFriendName(a).localeCompare(getFriendName(b));
  });

  const displayFriends = sortFriends(tab === 'online' ? onlineFriends : friends);

  const renderFriendRow = (f, idx) => {
    const friendName = getFriendName(f);
    const friendUser = f.user || f;
    const id = getFriendId(f);
    const isOnline = onlineStatus[id] ?? friendUser.isOnline ?? false;
    const unread = unreadCounts[id] || 0;

    const openChat = () => {
      setUnreadCounts(prev => ({ ...prev, [id]: 0 }));
      setChatFriend({
        name: friendName, online: isOnline, id,
        bio: friendUser.bio || '',
        profileImage: friendUser.profileImage || null,
        email: friendUser.email || '',
        location: friendUser.location || '',
        firstName: friendUser.firstName || '',
        lastName: friendUser.lastName || '',
        createdAt: friendUser.createdAt || null,
      });
    };

    return (
      <TouchableOpacity activeOpacity={0.8} onPress={openChat} style={S.friendCard}>
        <View style={S.friendCardInner}>
          <FriendAvatar
            name={friendName}
            size={rs(56)}
            isOnline={isOnline}
            profileImage={friendUser.profileImage}
          />
          
          <View style={S.friendInfo}>
            <View style={S.friendNameRow}>
              <Text
                color={DS_COLORS.text.primary}
                fontSize={DS_TYPOGRAPHY.fontSize.lg}
                fontWeight="700"
                numberOfLines={1}
                style={{ flex: 1, fontFamily: 'Poppins_700Bold' }}
              >
                {friendName}
              </Text>
              {unread > 0 && (
                <View style={S.unreadBadge}>
                  <Text
                    color={DS_COLORS.text.primary}
                    fontSize={DS_TYPOGRAPHY.fontSize.xs}
                    fontWeight="700"
                    style={{ fontFamily: 'Poppins_700Bold' }}
                  >
                    {unread > 99 ? '99+' : unread}
                  </Text>
                </View>
              )}
            </View>
            
            <View style={S.friendMeta}>
              {isOnline && (
                <View style={S.onlineIndicator}>
                  <View style={S.onlineDot} />
                  <Text
                    color={DS_COLORS.status.success}
                    fontSize={DS_TYPOGRAPHY.fontSize.xs}
                    fontWeight="600"
                    style={{ fontFamily: 'Poppins_600SemiBold' }}
                  >
                    Active now
                  </Text>
                </View>
              )}
              {!isOnline && friendUser.bio && (
                <Text
                  color={DS_COLORS.text.tertiary}
                  fontSize={DS_TYPOGRAPHY.fontSize.sm}
                  numberOfLines={1}
                  style={{ fontFamily: 'Poppins_400Regular' }}
                >
                  {friendUser.bio}
                </Text>
              )}
              {!isOnline && !friendUser.bio && friendUser.location && (
                <View style={S.locationIndicator}>
                  <MapPin size={DS_SIZES.icon.xs} color={DS_COLORS.text.tertiary} />
                  <Text
                    color={DS_COLORS.text.tertiary}
                    fontSize={DS_TYPOGRAPHY.fontSize.xs}
                    numberOfLines={1}
                    style={{ fontFamily: 'Poppins_400Regular' }}
                  >
                    {friendUser.location}
                  </Text>
                </View>
              )}
            </View>
          </View>

          <View style={S.chatIconBtn}>
            <MessageCircle size={DS_SIZES.icon.sm} color={DS_COLORS.primary.main} strokeWidth={2.5} />
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  return (
    <View style={S.root}>
      {/* Clean Header with Back Button */}
      <View style={S.header}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: DS_SPACING.md }}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={DS_SIZES.icon.sm} color={DS_COLORS.text.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.xxl} fontWeight="700" style={{ fontFamily: 'Poppins_700Bold' }}>
              Friends
            </Text>
            <Text color={DS_COLORS.text.tertiary} fontSize={DS_TYPOGRAPHY.fontSize.sm} style={{ fontFamily: 'Poppins_400Regular', marginTop: rp(2) }}>
              {friends.length} connection{friends.length !== 1 ? 's' : ''}
            </Text>
          </View>
        </View>
      </View>

      {/* Modern Tabs */}
      <View style={S.tabsContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={S.tabsScroll}>
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity key={t.key} activeOpacity={0.7} onPress={() => setTab(t.key)}>
                <View style={[S.modernTab, active && S.modernTabActive]}>
                  <Text
                    color={active ? DS_COLORS.text.primary : DS_COLORS.text.tertiary}
                    fontSize={DS_TYPOGRAPHY.fontSize.md}
                    fontWeight={active ? DS_TYPOGRAPHY.fontWeight.bold : DS_TYPOGRAPHY.fontWeight.medium}
                  >
                    {t.label}
                  </Text>
                  {t.count !== null && t.count > 0 && (
                    <View style={[S.modernTabBadge, active && S.modernTabBadgeActive]}>
                      <Text
                        color={active ? DS_COLORS.text.primary : DS_COLORS.text.tertiary}
                        fontSize={DS_TYPOGRAPHY.fontSize.xs}
                        fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                      >
                        {t.count}
                      </Text>
                    </View>
                  )}
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>  

      {/* Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
      >
        {loading && tab !== 'search' ? (
          <View style={S.loadingState}>
            <Spinner size="large" color={DS_COLORS.primary.main} />
            <Text
              color={DS_COLORS.text.secondary}
              fontSize={DS_TYPOGRAPHY.fontSize.md}
              marginTop={DS_SPACING.md}
            >
              Loading...
            </Text>
          </View>
        ) : (
          <>
            {/* Friends / Online Tab */}
            {(tab === 'friends' || tab === 'online') && (
              displayFriends.length === 0 ? (
                <View style={S.emptyState}>
                  <View style={S.emptyIcon}>
                    <Users size={DS_SIZES.icon.lg} color={DS_COLORS.text.disabled} />
                  </View>
                  <Text
                    color={DS_COLORS.text.secondary}
                    fontSize={DS_TYPOGRAPHY.fontSize.lg}
                    fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                    marginTop={DS_SPACING.lg}
                  >
                    {tab === 'online' ? 'No friends online' : 'No friends yet'}
                  </Text>
                  <Text
                    color={DS_COLORS.text.tertiary}
                    fontSize={DS_TYPOGRAPHY.fontSize.md}
                    textAlign="center"
                    marginTop={DS_SPACING.sm}
                  >
                    {tab === 'online' ? 'None of your friends are online' : 'Find people to connect with'}
                  </Text>
                </View>
              ) : (
                <View style={S.friendsList}>
                  {displayFriends.map((f, idx) => {
                    const id = getFriendId(f);
                    return <View key={id || idx}>{renderFriendRow(f, idx)}</View>;
                  })}
                </View>
              )
            )}

            {/* Requests Tab */}
            {tab === 'requests' && (
              pending.length === 0 ? (
                <View style={S.emptyState}>
                  <View style={S.emptyIcon}>
                    <Clock size={DS_SIZES.icon.lg} color={DS_COLORS.text.disabled} />
                  </View>
                  <Text

                  
                    color={DS_COLORS.text.secondary}
                    fontSize={DS_TYPOGRAPHY.fontSize.lg}
                    fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                    marginTop={DS_SPACING.lg}
                  >
                    No requests
                  </Text>
                  <Text
                    color={DS_COLORS.text.tertiary}
                    fontSize={DS_TYPOGRAPHY.fontSize.md}
                    marginTop={DS_SPACING.sm}
                  >
                    No pending friend requests
                  </Text>
                </View>
              ) : (
                <View style={S.friendsList}>
                  {pending.map((f, idx) => {
                    const name = getFriendName(f);
                    const id = getFriendId(f);
                    const incoming = isIncoming(f);
                    const friendUser = f.user || f;
                    
                    return (
                      <DSCard key={id || idx} variant="default" padding="medium" style={S.requestCard}>
                        <View style={S.friendCardContent}>
                          <FriendAvatar name={name} size={rs(52)} profileImage={friendUser.profileImage} />
                          <View style={S.friendInfo}>
                            <Text
                              color={DS_COLORS.text.primary}
                              fontSize={DS_TYPOGRAPHY.fontSize.lg}
                              fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                            >
                              {name}
                            </Text>
                            <Text
                              color={DS_COLORS.text.tertiary}
                              fontSize={DS_TYPOGRAPHY.fontSize.sm}
                              marginTop={DS_SPACING.xs}
                            >
                              {incoming ? 'Wants to connect' : 'Request sent'}
                            </Text>
                          </View>
                        </View>
                        
                        {incoming ? (
                          <View style={S.requestActions}>
                            <DSButton
                              title="Accept"
                              onPress={() => handleRespond(id, 'accept')}
                              variant="primary"
                              size="small"
                              icon={Check}
                              loading={actionLoading === `${id}-accept`}
                              style={{ flex: 1 }}
                            />
                            <DSButton
                              title="Decline"
                              onPress={() => handleRespond(id, 'decline')}
                              variant="outline"
                              size="small"
                              icon={X}
                              loading={actionLoading === `${id}-decline`}
                              style={{ flex: 1 }}
                            />
                          </View>
                        ) : (
                          <View style={S.pendingBadge}>
                            <Clock size={DS_SIZES.icon.xs} color={DS_COLORS.primary.main} />
                            <Text
                              color={DS_COLORS.primary.main}
                              fontSize={DS_TYPOGRAPHY.fontSize.xs}
                              fontWeight={DS_TYPOGRAPHY.fontWeight.medium}
                            >
                              Pending
                            </Text>
                          </View>
                        )}
                      </DSCard>
                    );
                  })}
                </View>
              )
            )}

            {/* Search Tab */}
            {tab === 'search' && (
              <>
                <View style={S.searchBarWrap}>
                  <View style={S.searchBar}>
                    <Search size={DS_SIZES.icon.sm} color={DS_COLORS.text.tertiary} />
                    <TextInput
                      style={S.searchInput}
                      placeholder="Search by name or email..."
                      placeholderTextColor={DS_COLORS.text.disabled}
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      onSubmitEditing={() => handleSearch()}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="search"
                      selectionColor={DS_COLORS.primary.main}
                      returnKeyType="search"
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => { setSearchQuery(''); setSearchResults([]); }}
                        style={{ padding: DS_SPACING.xs }}
                      >
                        <X size={DS_SIZES.icon.sm} color={DS_COLORS.text.tertiary} />
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleSearch()} activeOpacity={0.7} style={S.searchGoBtn}>
                    {searching ? (
                      <Spinner size="small" color={DS_COLORS.text.primary} />
                    ) : (
                      <Text
                        color={DS_COLORS.text.primary}
                        fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                        fontSize={DS_TYPOGRAPHY.fontSize.md}
                      >
                        Search
                      </Text>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Recent Searches */}
                {!searchQuery && recentSearches.length > 0 && (
                  <View style={S.recentSection}>
                    <View style={S.sectionHeader}>
                      <Clock size={DS_SIZES.icon.sm} color={DS_COLORS.text.secondary} />
                      <Text
                        color={DS_COLORS.text.secondary}
                        fontSize={DS_TYPOGRAPHY.fontSize.sm}
                        fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                        style={{ fontFamily: 'Poppins_700Bold' }}
                      >
                        Recent Searches
                      </Text>
                    </View>
                    <View style={S.recentChips}>
                      {recentSearches.map((term, idx) => (
                        <TouchableOpacity
                          key={idx}
                          onPress={() => setSearchQuery(term)}
                          style={S.recentChip}
                        >
                          <Text
                            color={DS_COLORS.text.primary}
                            fontSize={DS_TYPOGRAPHY.fontSize.sm}
                            style={{ fontFamily: 'Poppins_400Regular' }}
                          >
                            {term}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Suggested Friends */}
                {!searchQuery && suggestedFriends.length > 0 && (
                  <View style={S.suggestedSection}>
                    <View style={S.sectionHeader}>
                      <Users size={DS_SIZES.icon.sm} color={DS_COLORS.text.secondary} />
                      <Text
                        color={DS_COLORS.text.secondary}
                        fontSize={DS_TYPOGRAPHY.fontSize.sm}
                        fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                        style={{ fontFamily: 'Poppins_700Bold' }}
                      >
                        People You May Know
                      </Text>
                    </View>
                    <View style={S.friendsList}>
                      {suggestedFriends.map((u, idx) => {
                        const name = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
                        return (
                          <DSCard key={u._id || idx} variant="default" padding="medium">
                            <View style={S.friendCardContent}>
                              <FriendAvatar name={name} size={rs(56)} profileImage={u.profileImage} isOnline={u.isOnline} />
                              <View style={S.friendInfo}>
                                <Text
                                  color={DS_COLORS.text.primary}
                                  fontSize={DS_TYPOGRAPHY.fontSize.lg}
                                  fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                                  style={{ fontFamily: 'Poppins_700Bold' }}
                                >
                                  {name}
                                </Text>
                                {u.location && (
                                  <View style={S.locationIndicator}>
                                    <MapPin size={DS_SIZES.icon.xs} color={DS_COLORS.text.tertiary} />
                                    <Text
                                      color={DS_COLORS.text.tertiary}
                                      fontSize={DS_TYPOGRAPHY.fontSize.sm}
                                      numberOfLines={1}
                                      style={{ fontFamily: 'Poppins_400Regular' }}
                                    >
                                      {u.location}
                                    </Text>
                                  </View>
                                )}
                                {u.bio && !u.location && (
                                  <Text
                                    color={DS_COLORS.text.tertiary}
                                    fontSize={DS_TYPOGRAPHY.fontSize.sm}
                                    numberOfLines={1}
                                    marginTop={DS_SPACING.xs}
                                    style={{ fontFamily: 'Poppins_400Regular' }}
                                  >
                                    {u.bio}
                                  </Text>
                                )}
                              </View>
                              <DSButton
                                title=""
                                onPress={() => handleSendRequest(u._id)}
                                variant="primary"
                                size="small"
                                icon={UserPlus}
                                loading={actionLoading === u._id}
                                style={{ minWidth: 40 }}
                              />
                            </View>
                          </DSCard>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Search Results */}
                {searchQuery && searchResults.length === 0 && !searching && (
                  <View style={S.emptyState}>
                    <View style={S.emptyIcon}>
                      <Search size={DS_SIZES.icon.lg} color={DS_COLORS.text.disabled} />
                    </View>
                    <Text
                      color={DS_COLORS.text.secondary}
                      fontSize={DS_TYPOGRAPHY.fontSize.lg}
                      fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                      marginTop={DS_SPACING.lg}
                      style={{ fontFamily: 'Poppins_700Bold' }}
                    >
                      No results found
                    </Text>
                    <Text
                      color={DS_COLORS.text.tertiary}
                      fontSize={DS_TYPOGRAPHY.fontSize.md}
                      textAlign="center"
                      marginTop={DS_SPACING.sm}
                      style={{ fontFamily: 'Poppins_400Regular' }}
                    >
                      Try searching with a different name or email
                    </Text>
                  </View>
                )}

                {searchQuery && searchResults.length > 0 && (
                  <View style={S.resultsSection}>
                    <View style={S.sectionHeader}>
                      <Search size={DS_SIZES.icon.sm} color={DS_COLORS.text.secondary} />
                      <Text
                        color={DS_COLORS.text.secondary}
                        fontSize={DS_TYPOGRAPHY.fontSize.sm}
                        fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                        style={{ fontFamily: 'Poppins_700Bold' }}
                      >
                        Search Results ({searchResults.length})
                      </Text>
                    </View>
                    <View style={S.friendsList}>
                      {searchResults.map((u, idx) => {
                        const name = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
                        const isFriend = friends.some(f => getFriendId(f) === u._id);
                        const isPending = pending.some(f => getFriendId(f) === u._id);
                        
                        return (
                          <DSCard key={u._id || idx} variant="default" padding="medium">
                            <View style={S.friendCardContent}>
                              <FriendAvatar name={name} size={rs(56)} profileImage={u.profileImage} isOnline={u.isOnline} />
                              <View style={S.friendInfo}>
                                <Text
                                  color={DS_COLORS.text.primary}
                                  fontSize={DS_TYPOGRAPHY.fontSize.lg}
                                  fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                                  style={{ fontFamily: 'Poppins_700Bold' }}
                                >
                                  {name}
                                </Text>
                                {u.location && (
                                  <View style={S.locationIndicator}>
                                    <MapPin size={DS_SIZES.icon.xs} color={DS_COLORS.text.tertiary} />
                                    <Text
                                      color={DS_COLORS.text.tertiary}
                                      fontSize={DS_TYPOGRAPHY.fontSize.sm}
                                      numberOfLines={1}
                                      style={{ fontFamily: 'Poppins_400Regular' }}
                                    >
                                      {u.location}
                                    </Text>
                                  </View>
                                )}
                                {u.bio && !u.location && (
                                  <Text
                                    color={DS_COLORS.text.tertiary}
                                    fontSize={DS_TYPOGRAPHY.fontSize.sm}
                                    numberOfLines={1}
                                    marginTop={DS_SPACING.xs}
                                    style={{ fontFamily: 'Poppins_400Regular' }}
                                  >
                                    {u.bio}
                                  </Text>
                                )}
                                {u.email && (
                                  <View style={S.emailIndicator}>
                                    <Mail size={DS_SIZES.icon.xs} color={DS_COLORS.text.disabled} />
                                    <Text
                                      color={DS_COLORS.text.disabled}
                                      fontSize={DS_TYPOGRAPHY.fontSize.xs}
                                      numberOfLines={1}
                                      style={{ fontFamily: 'Poppins_400Regular' }}
                                    >
                                      {u.email}
                                    </Text>
                                  </View>
                                )}
                              </View>
                              
                              {isFriend ? (
                                <View style={S.friendBadge}>
                                  <UserCheck size={DS_SIZES.icon.xs} color={DS_COLORS.status.success} />
                                  <Text
                                    color={DS_COLORS.status.success}
                                    fontSize={DS_TYPOGRAPHY.fontSize.xs}
                                    fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                                    style={{ fontFamily: 'Poppins_700Bold' }}
                                  >
                                    Friends
                                  </Text>
                                </View>
                              ) : isPending ? (
                                <View style={S.pendingBadge}>
                                  <Clock size={DS_SIZES.icon.xs} color={DS_COLORS.primary.main} />
                                  <Text
                                    color={DS_COLORS.primary.main}
                                    fontSize={DS_TYPOGRAPHY.fontSize.xs}
                                    fontWeight={DS_TYPOGRAPHY.fontWeight.medium}
                                    style={{ fontFamily: 'Poppins_600SemiBold' }}
                                  >
                                    Pending
                                  </Text>
                                </View>
                              ) : (
                                <DSButton
                                  title=""
                                  onPress={() => handleSendRequest(u._id)}
                                  variant="primary"
                                  size="small"
                                  icon={UserPlus}
                                  loading={actionLoading === u._id}
                                  style={{ minWidth: 40 }}
                                />
                              )}
                            </View>
                          </DSCard>
                        );
                      })}
                    </View>
                  </View>
                )}

                {/* Empty State - No Search Yet */}
                {!searchQuery && suggestedFriends.length === 0 && recentSearches.length === 0 && (
                  <View style={S.emptyState}>
                    <View style={S.emptyIcon}>
                      <Search size={DS_SIZES.icon.lg} color={DS_COLORS.text.disabled} />
                    </View>
                    <Text
                      color={DS_COLORS.text.secondary}
                      fontSize={DS_TYPOGRAPHY.fontSize.lg}
                      fontWeight={DS_TYPOGRAPHY.fontWeight.bold}
                      marginTop={DS_SPACING.lg}
                      style={{ fontFamily: 'Poppins_700Bold' }}
                    >
                      Find People
                    </Text>
                    <Text
                      color={DS_COLORS.text.tertiary}
                      fontSize={DS_TYPOGRAPHY.fontSize.md}
                      textAlign="center"
                      marginTop={DS_SPACING.sm}
                      style={{ fontFamily: 'Poppins_400Regular' }}
                    >
                      Search for people by name or email to connect
                    </Text>
                  </View>
                )}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: DS_COLORS.background.primary,
    paddingTop: safeTop,
  },

  // Header
  header: {
    paddingHorizontal: DS_SPACING.lg,
    paddingTop: DS_SPACING.lg,
    paddingBottom: DS_SPACING.md,
  },
  backBtn: {
    width: rs(44),
    height: rs(44),
    borderRadius: DS_SIZES.borderRadius.md,
    backgroundColor: DS_COLORS.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },

  // Tabs
  tabsContainer: {
    borderBottomWidth: 1,
    borderBottomColor: DS_COLORS.border.primary,
    marginTop: DS_SPACING.sm,
  },
  tabsScroll: {
    paddingHorizontal: DS_SPACING.lg,
    paddingVertical: DS_SPACING.sm,
    gap: DS_SPACING.sm,
  },
  modernTab: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.sm,
    paddingHorizontal: DS_SPACING.lg,
    paddingVertical: DS_SPACING.sm,
    borderRadius: DS_SIZES.borderRadius.md,
    backgroundColor: 'transparent',
  },
  modernTabActive: {
    backgroundColor: DS_COLORS.primary.light,
  },
  modernTabBadge: {
    minWidth: rs(20),
    height: rs(20),
    borderRadius: rs(10),
    paddingHorizontal: DS_SPACING.xs,
    backgroundColor: DS_COLORS.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modernTabBadgeActive: {
    backgroundColor: DS_COLORS.primary.main,
  },

  // Content
  scrollContent: {
    padding: DS_SPACING.lg,
    paddingBottom: safeBottom + DS_SPACING.xl,
  },

  // Friend Card - Enhanced
  friendCard: {
    backgroundColor: DS_COLORS.background.secondary,
    borderRadius: DS_SIZES.borderRadius.lg,
    marginBottom: DS_SPACING.md,
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
    overflow: 'hidden',
  },
  friendCardInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.md,
    padding: DS_SPACING.md,
  },
  friendInfo: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.sm,
    marginBottom: rp(4),
  },
  friendMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.sm,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
  },
  onlineDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: DS_COLORS.status.success,
  },
  locationIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  chatIconBtn: {
    width: rs(44),
    height: rs(44),
    borderRadius: DS_SIZES.borderRadius.md,
    backgroundColor: DS_COLORS.primary.light,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DS_COLORS.border.accent,
  },
  unreadBadge: {
    minWidth: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    backgroundColor: DS_COLORS.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: DS_SPACING.xs,
    shadowColor: DS_COLORS.primary.main,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 3,
  },

  // Friends List
  friendsList: {
    gap: 0,
  },

  // Request Card
  requestCard: {
    gap: DS_SPACING.md,
  },
  requestActions: {
    flexDirection: 'row',
    gap: DS_SPACING.sm,
  },
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.xs,
    alignSelf: 'flex-start',
    backgroundColor: DS_COLORS.primary.light,
    borderRadius: DS_SIZES.borderRadius.sm,
    paddingHorizontal: DS_SPACING.md,
    paddingVertical: DS_SPACING.xs,
    borderWidth: 1,
    borderColor: DS_COLORS.border.accent,
  },

  // Search
  searchBarWrap: {
    flexDirection: 'row',
    gap: DS_SPACING.sm,
    marginBottom: DS_SPACING.lg,
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.md,
    backgroundColor: DS_COLORS.background.secondary,
    borderRadius: DS_SIZES.borderRadius.md,
    paddingHorizontal: DS_SPACING.md,
    height: DS_SIZES.button.md,
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },
  searchInput: {
    flex: 1,
    color: DS_COLORS.text.primary,
    fontSize: DS_TYPOGRAPHY.fontSize.md,
    fontFamily: 'Poppins_400Regular',
    paddingVertical: Platform.OS === 'ios' ? DS_SPACING.sm : DS_SPACING.xs,
    backgroundColor: 'transparent',
    borderWidth: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  searchGoBtn: {
    backgroundColor: DS_COLORS.primary.main,
    borderRadius: DS_SIZES.borderRadius.md,
    paddingHorizontal: DS_SPACING.xl,
    height: DS_SIZES.button.md,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: DS_COLORS.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },

  // Empty State
  loadingState: {
    alignItems: 'center',
    paddingTop: hp(15),
  },
  emptyState: {
    alignItems: 'center',
    paddingTop: hp(15),
  },
  emptyIcon: {
    width: rs(80),
    height: rs(80),
    borderRadius: DS_SIZES.borderRadius.lg,
    backgroundColor: DS_COLORS.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },

  // Sections
  recentSection: {
    marginBottom: DS_SPACING.xl,
  },
  suggestedSection: {
    marginBottom: DS_SPACING.xl,
  },
  resultsSection: {
    marginBottom: DS_SPACING.xl,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.sm,
    marginBottom: DS_SPACING.md,
    paddingHorizontal: DS_SPACING.xs,
  },

  // Recent Searches
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: DS_SPACING.sm,
  },
  recentChip: {
    backgroundColor: DS_COLORS.background.secondary,
    borderRadius: DS_SIZES.borderRadius.md,
    paddingHorizontal: DS_SPACING.md,
    paddingVertical: DS_SPACING.sm,
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },

  // Badges
  friendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.xs,
    backgroundColor: 'rgba(76, 175, 80, 0.1)',
    borderRadius: DS_SIZES.borderRadius.sm,
    paddingHorizontal: DS_SPACING.md,
    paddingVertical: DS_SPACING.xs,
    borderWidth: 1,
    borderColor: 'rgba(76, 175, 80, 0.2)',
  },
  emailIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    marginTop: rp(2),
  },

  // Friend Card Content
  friendCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: DS_SPACING.md,
  },
});
