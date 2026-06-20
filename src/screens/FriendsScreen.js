import React, { useState, useEffect, useCallback } from 'react';
import {
  TextInput, Platform, StyleSheet, View, TouchableOpacity,
  Image, ScrollView, Animated, ActivityIndicator,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';

// ─── Inline error boundary so a child render failure shows a small inline
// message instead of crashing the whole screen with the global :( fallback.
class SafeBlock extends React.Component {
  state = { error: null };
  static getDerivedStateFromError(error) { return { error }; }
  componentDidCatch(error, info) { console.warn('[SafeBlock]', error?.message, info?.componentStack?.slice(0, 200)); }
  render() {
    if (this.state.error) {
      return (
        <View style={{ padding: 16, margin: 12, borderRadius: 12, backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)' }}>
          <Text color="#FCA5A5" fontSize={12} fontWeight="700">Couldn't render this section</Text>
          <Text color="rgba(252,165,165,0.7)" fontSize={11} marginTop={4}>{String(this.state.error?.message || this.state.error)}</Text>
        </View>
      );
    }
    return this.props.children;
  }
}

import {
  Search, UserPlus, UserCheck, UserX, X,
  MessageCircle, Clock, Check, Users, Mail, MapPin, ArrowLeft, Plus, Star,
  ChevronRight,
} from '@tamagui/lucide-icons';

import { LinearGradient } from 'expo-linear-gradient';
import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import socketService from '../services/socket';
import ChatScreen from './ChatScreen';
import GroupCreateScreen from './GroupCreateScreen';
import GroupChatScreen from './GroupChatScreen';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';

/* ═══════════════════════════════════════
   ═══  FRIEND AVATAR COMPONENT  ═══
   ═══════════════════════════════════════ */
function FriendAvatar({ name, size = rs(52), profileImage, avatarEmoji, avatarColor, isOnline }) {
  const imgUri = api.resolveImageUrl(profileImage);
  const ringSize = size + rs(6);

  const avatarContent = imgUri ? (
    <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden' }}>
      <Image source={{ uri: imgUri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
    </View>
  ) : avatarEmoji ? (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: avatarColor || '#1E1E1E',
      alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden',
    }}>
      <Text style={{ fontSize: size * 0.5, lineHeight: size * 0.6 }}>{avatarEmoji}</Text>
    </View>
  ) : (
    <View style={{
      width: size, height: size, borderRadius: size / 2,
      backgroundColor: '#FF5C00',
      alignItems: 'center', justifyContent: 'center',
      overflow: 'hidden',
    }}>
      <Text style={{ color: '#FFFFFF', fontSize: size * 0.42, fontFamily: F.bold }}>
        {(name || '?').charAt(0).toUpperCase()}
      </Text>
    </View>
  );

  return (
    <View style={{ position: 'relative', width: ringSize, height: ringSize, alignItems: 'center', justifyContent: 'center' }}>
      {isOnline ? (
        <LinearGradient
          colors={['#FF5C00', '#FF3D00']}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={{
            width: ringSize,
            height: ringSize,
            borderRadius: ringSize / 2,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <View style={{ width: size - rs(2), height: size - rs(2), borderRadius: (size - rs(2)) / 2, overflow: 'hidden', backgroundColor: '#0E0E0E', alignItems: 'center', justifyContent: 'center' }}>
            {avatarContent}
          </View>
        </LinearGradient>
      ) : (
        <View style={{
          width: ringSize, height: ringSize, borderRadius: ringSize / 2,
          borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)',
          alignItems: 'center', justifyContent: 'center',
        }}>
          {avatarContent}
        </View>
      )}
      {isOnline && (
        <View style={{
          position: 'absolute',
          bottom: rs(1),
          right: rs(1),
          width: rs(13),
          height: rs(13),
          borderRadius: rs(6.5),
          backgroundColor: '#22C55E',
          borderWidth: 2.5,
          borderColor: '#0E0E0E',
        }} />
      )}
    </View>
  );
}

export default function FriendsScreen({ onBack, onCall, returnToFriend, missedCall, onMissedCallShown, onViewStory, onChatOpen }) {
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
  const [favoriteFriends, setFavoriteFriends] = useState(new Set());
  // Main search bar visible on friends/online/favorites tabs
  const [mainSearchQuery, setMainSearchQuery] = useState('');

  // Notify parent when chat opens/closes
  useEffect(() => {
    if (onChatOpen) {
      onChatOpen(!!chatFriend);
    }
  }, [chatFriend, onChatOpen]);

  // Toggle favorite
  const toggleFavorite = (friendId) => {
    setFavoriteFriends(prev => {
      const newSet = new Set(prev);
      if (newSet.has(friendId)) {
        newSet.delete(friendId);
      } else {
        newSet.add(friendId);
      }
      return newSet;
    });
  };
  const [groups, setGroups] = useState([]);
  const [groupCreateOpen, setGroupCreateOpen] = useState(false);
  const [activeGroup, setActiveGroup] = useState(null);

  // Load groups
  useEffect(() => {
    (async () => {
      try { setGroups(await api.listGroups()); }
      catch (e) { console.warn('[Friends] groups load failed:', e?.message); }
    })();
  }, []);

  useEffect(() => {
    if (returnToFriend && !chatFriend) {
      setChatFriend({
        id: returnToFriend.id,
        name: returnToFriend.name,
        color: returnToFriend.color || '#FF5C00',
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
        let list = [];
        if (!res) return [];
        if (Array.isArray(res)) list = res;
        else if (Array.isArray(res.friends)) list = res.friends;
        else if (Array.isArray(res.data?.friends)) list = res.data.friends;
        else if (Array.isArray(res.data)) list = res.data;
        else if (res.user?.friends && Array.isArray(res.user.friends)) list = res.user.friends;
        // Drop any null/undefined entries — they crash downstream helpers
        return list.filter(Boolean);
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
      const result = await api.searchUsers('', 1, 10);
      const raw = Array.isArray(result) ? result : result?.users || [];
      const users = raw.filter(u => u && (u._id || u.id));

      const friendIds = new Set([
        ...friends.map(f => getFriendId(f)).filter(Boolean),
        ...pending.map(f => getFriendId(f)).filter(Boolean),
      ]);

      const suggested = users.filter(u => !friendIds.has(String(u._id || u.id)));
      setSuggestedFriends(suggested.slice(0, 5));
    } catch (err) {
      console.log('[Suggested] Failed to load:', err?.message);
      setSuggestedFriends([]);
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
      avatarEmoji: userObj.avatarEmoji,
      avatarColor: userObj.avatarColor,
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
    if (!f) return 'Unknown';
    const u = f.user || f;
    if (!u || typeof u !== 'object') return 'Unknown';
    return u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
  };

  function getFriendId(f) {
    if (!f) return '';
    if (typeof f === 'string') return f;
    if (typeof f.user === 'string') return f.user;
    if (f.user?._id) return String(f.user._id);
    if (f.user?.id) return String(f.user.id);
    if (f._id) return String(f._id);
    if (f.id) return String(f.id);
    return '';
  }

  const isIncoming = (f) => {
    if (!f) return false;
    const friendUserId = f.user?._id || f._id;
    return friendUserId && friendUserId !== user?._id;
  };

  if (groupCreateOpen) {
    return <GroupCreateScreen
      onBack={() => setGroupCreateOpen(false)}
      onCreated={(g) => {
        setGroupCreateOpen(false);
        setGroups(prev => [g, ...prev]);
        setActiveGroup(g);
      }}
    />;
  }
  if (activeGroup) {
    return <ChatScreen group={activeGroup} onBack={() => setActiveGroup(null)} />;
  }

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

  const onlineFriends = (friends || []).filter(f => {
    if (!f) return false;
    const id = getFriendId(f);
    const fu = f.user || f;
    return onlineStatus[id] ?? fu?.isOnline ?? false;
  });

  const tabs = [
    { key: 'friends', label: 'All', count: friends.length },
    { key: 'online', label: 'Online', count: onlineFriends.length },
    { key: 'favorites', label: 'Favorites', count: favoriteFriends.size },
    { key: 'groups', label: 'Groups', count: groups.length },
    { key: 'requests', label: 'Requests', count: pending.length },
    { key: 'search', label: 'Find', count: null },
  ];

  // Sort: unread messages first (desc), then online, then by name
  const sortFriends = (list) => {
    if (!list || !Array.isArray(list)) return [];
    return [...list].sort((a, b) => {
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
  };

  const rawDisplayFriends = sortFriends(
    tab === 'online'
      ? onlineFriends
      : tab === 'favorites'
      ? (friends || []).filter(f => favoriteFriends.has(getFriendId(f)))
      : friends
  );

  // Filter by main search bar
  const displayFriends = mainSearchQuery.trim().length > 0
    ? rawDisplayFriends.filter(f => {
        const name = getFriendName(f).toLowerCase();
        return name.includes(mainSearchQuery.trim().toLowerCase());
      })
    : rawDisplayFriends;

  const renderFriendRow = (f, idx) => {
    const friendName = getFriendName(f);
    const friendUser = f.user || f;
    const id = getFriendId(f);
    const isOnline = onlineStatus[id] ?? friendUser.isOnline ?? false;
    const unread = unreadCounts[id] || 0;
    const isFavorite = favoriteFriends.has(id);

    const openChat = () => {
      setUnreadCounts(prev => ({ ...prev, [id]: 0 }));
      setChatFriend({
        name: friendName, online: isOnline, id,
        bio: friendUser.bio || '',
        profileImage: friendUser.profileImage || null,
        avatarEmoji: friendUser.avatarEmoji || null,
        avatarColor: friendUser.avatarColor || null,
        email: friendUser.email || '',
        location: friendUser.location || '',
        firstName: friendUser.firstName || '',
        lastName: friendUser.lastName || '',
        createdAt: friendUser.createdAt || null,
      });
    };

    return (
      <View key={id || idx} style={S.friendRow}>
        {/* Tappable area: avatar + content */}
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={openChat}
          style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
        >
          {/* Avatar */}
          <FriendAvatar
            name={friendName}
            size={rs(52)}
            isOnline={isOnline}
            profileImage={friendUser.profileImage}
            avatarEmoji={friendUser.avatarEmoji}
            avatarColor={friendUser.avatarColor}
          />

          {/* Content */}
          <View style={S.friendRowContent}>
            <Text numberOfLines={1} style={{ color: '#FFFFFF', fontSize: rf(15), fontFamily: F.bold }}>
              {friendName}
            </Text>
            <Text
              numberOfLines={1}
              style={{
                color: isOnline ? '#22C55E' : 'rgba(255,255,255,0.45)',
                fontSize: rf(12),
                fontFamily: F.regular,
                marginTop: rp(2),
              }}
            >
              {isOnline ? 'Online' : 'Last seen recently'}
            </Text>
          </View>
        </TouchableOpacity>

        {/* Star favourite button */}
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => toggleFavorite(id)}
          style={S.starBtn}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <Star
            size={rs(20)}
            color={isFavorite ? '#FF5C00' : 'rgba(255,255,255,0.25)'}
            fill={isFavorite ? '#FF5C00' : 'transparent'}
            strokeWidth={2}
          />
        </TouchableOpacity>

        {/* Right chevron / online pill */}
        {isOnline ? (
          <View style={S.onlinePill}>
            <Text style={{ color: '#FF5C00', fontSize: rf(11), fontFamily: F.semibold }}>Online</Text>
          </View>
        ) : (
          <ChevronRight size={rs(18)} color="rgba(255,255,255,0.3)" strokeWidth={2} />
        )}
      </View>
    );
  };

  const isListTab = tab === 'friends' || tab === 'online' || tab === 'favorites';

  return (
    <View style={S.root}>
      {/* ── Header ── */}
      <View style={S.header}>
        {/* Back button */}
        <TouchableOpacity activeOpacity={0.75} onPress={onBack} style={S.headerBackBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={S.headerTitle}>Friends</Text>
        <TouchableOpacity activeOpacity={0.85} onPress={() => setTab('search')} style={S.headerPlusBtn}>
          <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.headerPlusGrad}>
            <Plus size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
          </LinearGradient>
        </TouchableOpacity>
      </View>

      {/* ── Filter Tabs ── */}
      <View style={S.tabsWrapper}>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={S.tabsScrollContent}
        >
          {tabs.map((t) => {
            const active = tab === t.key;
            return (
              <TouchableOpacity
                key={t.key}
                activeOpacity={0.75}
                onPress={() => setTab(t.key)}
                style={[S.pillTab, active && S.pillTabActive]}
              >
                <Text style={[S.pillTabText, active && S.pillTabTextActive]}>
                  {t.label}
                </Text>
                {t.count !== null && t.count > 0 && (
                  <View style={[S.pillCount, active && S.pillCountActive]}>
                    <Text style={[S.pillCountText, active && S.pillCountTextActive]}>
                      {t.count > 99 ? '99+' : t.count}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      {/* ── Main Search Bar (shown on list tabs) ── */}
      {isListTab && (
        <View style={S.mainSearchWrap}>
          <View style={S.mainSearchBar}>
            <Search size={rs(16)} color="rgba(255,255,255,0.35)" strokeWidth={2} />
            <TextInput
              style={S.mainSearchInput}
              placeholder="Search friends..."
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={mainSearchQuery}
              onChangeText={setMainSearchQuery}
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="search"
              selectionColor="#FF5C00"
            />
            {mainSearchQuery.length > 0 && (
              <TouchableOpacity onPress={() => setMainSearchQuery('')} style={{ padding: rp(4) }}>
                <X size={rs(14)} color="rgba(255,255,255,0.4)" />
              </TouchableOpacity>
            )}
          </View>
        </View>
      )}

      {/* ── Content ── */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={S.scrollContent}
        keyboardShouldPersistTaps="handled"
      >
        {loading && tab !== 'search' ? (
          <View style={S.loadingState}>
            <WineGlassLoader size="large" color="#FF5C00" />
            <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(14), fontFamily: F.medium, marginTop: rp(12) }}>
              Loading...
            </Text>
          </View>
        ) : (
          <>
            {/* Friends / Online / Favorites Tab */}
            {isListTab && (
              displayFriends.length === 0 ? (
                <View style={S.emptyState}>
                  <View style={S.emptyIcon}>
                    <Users size={rs(40)} color="rgba(255,255,255,0.3)" />
                  </View>
                  <Text style={{ color: '#FFFFFF', fontSize: rf(17), fontFamily: F.bold, marginTop: rp(16) }}>
                    {tab === 'online' ? 'No friends online' : tab === 'favorites' ? 'No favorites yet' : 'No friends yet'}
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(13), fontFamily: F.regular, textAlign: 'center', marginTop: rp(8) }}>
                    {tab === 'online'
                      ? 'None of your friends are online'
                      : tab === 'favorites'
                      ? 'Star your favorite friends to see them here'
                      : 'Find people to connect with'}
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

            {/* ═══ Groups Tab ═══ */}
            {tab === 'groups' && (() => {
              const totalMembers = groups.reduce((sum, g) => sum + (g.members?.length || 0), 0);
              const totalOnline  = groups.reduce((sum, g) => sum + (g.members || []).filter(m => m.user?.isOnline).length, 0);
              const activeToday  = groups.filter(g => {
                if (!g.lastMessageAt) return false;
                return Date.now() - new Date(g.lastMessageAt).getTime() < 24 * 3600 * 1000;
              }).length;

              return (
                <View style={{ paddingTop: rp(4) }}>

                  {/* ══ STAT CARDS row ══ */}
                  <View style={{ flexDirection: 'row', gap: rp(10), paddingHorizontal: rp(16), marginBottom: rp(18) }}>
                    {/* Groups card */}
                    <View style={{ flex: 1.1, borderRadius: rs(20), overflow: 'hidden' }}>
                      <LinearGradient colors={['#1C1408', '#120E05']} style={{ padding: rp(14) }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(10) }}>
                          <LinearGradient colors={['#FF5C00', '#FF3D00']} style={{ width: rs(34), height: rs(34), borderRadius: rs(10), alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={rs(16)} color="#FFFFFF" strokeWidth={2.5} />
                          </LinearGradient>
                          <Text style={{ color: 'rgba(255,159,67,0.5)', fontSize: rf(9), fontFamily: F.bold, letterSpacing: 1 }}>TOTAL</Text>
                        </View>
                        <Text style={{ color: '#FF5C00', fontSize: rf(28), fontFamily: F.bold, letterSpacing: -1 }}>{groups.length}</Text>
                        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(11), fontFamily: F.medium, marginTop: 2 }}>Groups</Text>
                      </LinearGradient>
                    </View>

                    {/* Right column: Members + Online stacked */}
                    <View style={{ flex: 1, gap: rp(10) }}>
                      <View style={{ borderRadius: rs(16), overflow: 'hidden' }}>
                        <LinearGradient colors={['#110E1C', '#0C0A14']} style={{ paddingHorizontal: rp(12), paddingVertical: rp(10), flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                          <View style={{ width: rs(28), height: rs(28), borderRadius: rs(8), backgroundColor: 'rgba(167,139,250,0.22)', alignItems: 'center', justifyContent: 'center' }}>
                            <Users size={rs(13)} color="#A78BFA" strokeWidth={2.5} />
                          </View>
                          <View>
                            <Text style={{ color: '#A78BFA', fontSize: rf(18), fontFamily: F.bold, letterSpacing: -0.5 }}>{totalMembers}</Text>
                            <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(9), fontFamily: F.bold, letterSpacing: 0.8 }}>MEMBERS</Text>
                          </View>
                        </LinearGradient>
                      </View>
                      <View style={{ borderRadius: rs(16), overflow: 'hidden' }}>
                        <LinearGradient colors={['#0A1810', '#071209']} style={{ paddingHorizontal: rp(12), paddingVertical: rp(10), flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                          <View style={{ width: rs(28), height: rs(28), borderRadius: rs(8), backgroundColor: 'rgba(16,185,129,0.22)', alignItems: 'center', justifyContent: 'center' }}>
                            <MessageCircle size={rs(13)} color="#10B981" strokeWidth={2.5} />
                          </View>
                          <View>
                            <Text style={{ color: '#10B981', fontSize: rf(18), fontFamily: F.bold, letterSpacing: -0.5 }}>{totalOnline}</Text>
                            <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(9), fontFamily: F.bold, letterSpacing: 0.8 }}>ONLINE</Text>
                          </View>
                        </LinearGradient>
                      </View>
                    </View>
                  </View>

                  {/* ══ CREATE GROUP CARD ══ */}
                  <TouchableOpacity
                    activeOpacity={0.88}
                    onPress={() => setGroupCreateOpen(true)}
                    style={{ marginHorizontal: rp(16), marginBottom: rp(22), borderRadius: rs(24), overflow: 'hidden' }}
                  >
                    <View style={{ backgroundColor: '#111111', borderWidth: 1, borderColor: 'rgba(255,159,67,0.20)', borderRadius: rs(24) }}>
                      {/* top gradient strip */}
                      <LinearGradient
                        colors={['rgba(255,159,67,0.18)', 'transparent']}
                        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: rs(80), borderTopLeftRadius: rs(24), borderTopRightRadius: rs(24) }}
                        pointerEvents="none"
                      />
                      {/* big watermark icon */}
                      <View style={{ position: 'absolute', right: rp(-10), top: rp(-10), width: rs(120), height: rs(120), borderRadius: rs(60), backgroundColor: 'rgba(255,159,67,0.07)' }} pointerEvents="none" />
                      <View style={{ position: 'absolute', right: rp(16), top: rp(14), width: rs(80), height: rs(80), borderRadius: rs(40), backgroundColor: 'rgba(255,159,67,0.06)', alignItems: 'center', justifyContent: 'center' }} pointerEvents="none">
                        <Users size={rs(34)} color="rgba(255,159,67,0.25)" strokeWidth={2} />
                      </View>

                      <View style={{ padding: rp(18), paddingRight: rp(110) }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), marginBottom: rp(10) }}>
                          <LinearGradient colors={['#FF5C00', '#FF3D00']} style={{ width: rs(42), height: rs(42), borderRadius: rs(13), alignItems: 'center', justifyContent: 'center' }}>
                            <Plus size={rs(20)} color="#FFFFFF" strokeWidth={3} />
                          </LinearGradient>
                          <View>
                            <Text style={{ color: 'rgba(255,159,67,0.8)', fontSize: rf(9.5), fontFamily: F.bold, letterSpacing: 1.5 }}>NEW</Text>
                            <Text style={{ color: '#FFFFFF', fontSize: rf(17), fontFamily: F.bold, letterSpacing: -0.3, marginTop: 1 }}>Create Group</Text>
                          </View>
                        </View>
                        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(12), fontFamily: F.regular, lineHeight: rf(17) }}>
                          Start a group chat with your friends
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(12) }}>
                          <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(14), paddingVertical: rp(8), borderRadius: rs(10), gap: rp(5) }}>
                            <Text style={{ color: '#FFFFFF', fontSize: rf(12.5), fontFamily: F.bold }}>Get Started</Text>
                            <ChevronRight size={rs(13)} color="#FFFFFF" strokeWidth={3} />
                          </LinearGradient>
                        </View>
                      </View>
                    </View>
                  </TouchableOpacity>

                  {/* ══ EMPTY STATE ══ */}
                  {groups.length === 0 ? (
                    <View style={{ marginHorizontal: rp(16), paddingVertical: rp(48), alignItems: 'center', borderRadius: rs(24), backgroundColor: '#111111', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' }}>
                      {/* glow orb */}
                      <View style={{ width: rs(90), height: rs(90), borderRadius: rs(45), backgroundColor: 'rgba(255,159,67,0.10)', alignItems: 'center', justifyContent: 'center', marginBottom: rp(16) }}>
                        <View style={{ width: rs(64), height: rs(64), borderRadius: rs(32), backgroundColor: 'rgba(255,159,67,0.16)', alignItems: 'center', justifyContent: 'center' }}>
                          <Users size={rs(28)} color="#FF5C00" strokeWidth={2} />
                        </View>
                      </View>
                      <Text style={{ color: '#FFFFFF', fontSize: rf(16), fontFamily: F.bold, letterSpacing: -0.3 }}>No Groups Yet</Text>
                      <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(12.5), fontFamily: F.regular, textAlign: 'center', paddingHorizontal: rp(36), lineHeight: rf(19), marginTop: rp(7) }}>
                        Use the card above to create your first group chat
                      </Text>
                    </View>

                  ) : (
                    /* ══ GROUP LIST ══ */
                    <View style={{ paddingHorizontal: rp(16) }}>
                      {/* section header */}
                      <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: rp(12) }}>
                        <View style={{ width: 3, height: rs(14), borderRadius: 2, backgroundColor: '#FF5C00', marginRight: rp(8) }} />
                        <Text style={{ color: 'rgba(255,255,255,0.55)', fontSize: rf(10.5), fontFamily: F.bold, letterSpacing: 1.3, flex: 1 }}>YOUR GROUPS</Text>
                        <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: rf(10.5), fontFamily: F.medium }}>{groups.length}</Text>
                      </View>

                      {groups.map((g, gIdx) => {
                        const memberCount   = g.members?.length || 0;
                        const memberAvatars = (g.members || []).slice(0, 4);
                        const onlineCount   = (g.members || []).filter(m => m.user?.isOnline).length;
                        const isActive      = onlineCount > 0;
                        const isLast        = gIdx === groups.length - 1;

                        const lastMsgTime = g.lastMessageAt
                          ? (() => {
                              const diff = Date.now() - new Date(g.lastMessageAt).getTime();
                              const mn = Math.floor(diff / 60000);
                              if (mn < 1) return 'now';
                              if (mn < 60) return mn + 'm';
                              const h = Math.floor(mn / 60);
                              if (h < 24) return h + 'h';
                              return Math.floor(h / 24) + 'd';
                            })()
                          : null;

                        return (
                          <TouchableOpacity
                            key={g._id || g.id}
                            activeOpacity={0.82}
                            onPress={() => setActiveGroup(g)}
                            style={{
                              marginBottom: isLast ? 0 : rp(10),
                              borderRadius: rs(20),
                              backgroundColor: '#111111',
                              borderWidth: 1,
                              borderColor: isActive ? 'rgba(16,185,129,0.22)' : 'rgba(255,255,255,0.07)',
                              flexDirection: 'row',
                              overflow: 'hidden',
                              shadowColor: isActive ? '#10B981' : '#FF5C00',
                              shadowOpacity: 0.10,
                              shadowRadius: 10,
                              shadowOffset: { width: 0, height: 4 },
                              elevation: 3,
                            }}
                          >
                            {/* ── Left colour bar (Discord style) ── */}
                            <LinearGradient
                              colors={isActive ? ['#10B981', '#059669'] : ['#FF5C00', '#FF3D00']}
                              start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
                              style={{ width: 4, borderTopLeftRadius: rs(20), borderBottomLeftRadius: rs(20) }}
                            />

                            {/* ── Avatar ── */}
                            <View style={{ justifyContent: 'center', paddingLeft: rp(12), paddingVertical: rp(14), flexShrink: 0 }}>
                              <View style={{ position: 'relative' }}>
                                <View style={{
                                  width: rs(56), height: rs(56), borderRadius: rs(18),
                                  backgroundColor: '#1A1A1A',
                                  borderWidth: 2,
                                  borderColor: isActive ? 'rgba(16,185,129,0.5)' : 'rgba(255,159,67,0.4)',
                                  alignItems: 'center', justifyContent: 'center',
                                  overflow: 'hidden',
                                  shadowColor: isActive ? '#10B981' : '#FF5C00',
                                  shadowOpacity: 0.35,
                                  shadowRadius: 8,
                                  shadowOffset: { width: 0, height: 0 },
                                }}>
                                  {g.image ? (
                                    <Image source={{ uri: api.resolveImageUrl(g.image) }} style={{ width: '100%', height: '100%' }} />
                                  ) : (
                                    <Users size={rs(22)} color={isActive ? '#10B981' : '#FF5C00'} strokeWidth={2.5} />
                                  )}
                                </View>
                                {isActive && (
                                  <View style={{ position: 'absolute', bottom: -1, right: -1, width: rs(14), height: rs(14), borderRadius: rs(7), backgroundColor: '#10B981', borderWidth: 2, borderColor: '#111111' }} />
                                )}
                              </View>
                            </View>

                            {/* ── Body ── */}
                            <View style={{ flex: 1, paddingHorizontal: rp(12), paddingVertical: rp(13), minWidth: 0 }}>
                              {/* name + time */}
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: rp(3) }}>
                                <Text style={{ color: '#FFFFFF', fontSize: rf(15.5), fontFamily: F.bold, flex: 1, letterSpacing: -0.3 }} numberOfLines={1}>
                                  {g.name}
                                </Text>
                                {lastMsgTime && (
                                  <Text style={{ color: isActive ? '#10B981' : 'rgba(255,255,255,0.35)', fontSize: rf(11), fontFamily: F.medium, marginLeft: rp(6), flexShrink: 0 }}>
                                    {lastMsgTime}
                                  </Text>
                                )}
                              </View>

                              {/* last message */}
                              <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(12.5), fontFamily: F.regular }} numberOfLines={1}>
                                {g.lastMessage || (isActive ? `${onlineCount} member${onlineCount > 1 ? 's' : ''} online now 🟢` : `${memberCount} members · tap to chat`)}
                              </Text>

                              {/* bottom info row */}
                              <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: rp(9), gap: rp(6) }}>
                                {/* stacked avatars */}
                                <View style={{ flexDirection: 'row' }}>
                                  {memberAvatars.map((m, i) => {
                                    const u   = m.user || {};
                                    const uri = api.resolveImageUrl(u.profileImage);
                                    const ini = (u.fullName || u.firstName || '?').charAt(0).toUpperCase();
                                    return (
                                      <View
                                        key={u._id || i}
                                        style={{
                                          marginLeft: i === 0 ? 0 : -9,
                                          width: rs(20), height: rs(20), borderRadius: rs(10),
                                          borderWidth: 1.5, borderColor: '#111111',
                                          backgroundColor: u.avatarColor || '#FF5C00',
                                          alignItems: 'center', justifyContent: 'center',
                                          overflow: 'hidden', zIndex: memberAvatars.length - i,
                                        }}
                                      >
                                        {uri ? (
                                          <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
                                        ) : u.avatarEmoji ? (
                                          <Text style={{ fontSize: rs(10) }}>{u.avatarEmoji}</Text>
                                        ) : (
                                          <Text style={{ color: '#FFFFFF', fontSize: rf(8.5), fontFamily: F.bold }}>{ini}</Text>
                                        )}
                                      </View>
                                    );
                                  })}
                                  {memberCount > 4 && (
                                    <View style={{ marginLeft: -9, width: rs(20), height: rs(20), borderRadius: rs(10), borderWidth: 1.5, borderColor: '#111111', backgroundColor: '#222', alignItems: 'center', justifyContent: 'center' }}>
                                      <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: rf(8.5), fontFamily: F.bold }}>+{memberCount - 4}</Text>
                                    </View>
                                  )}
                                </View>

                                <Text style={{ color: 'rgba(255,255,255,0.3)', fontSize: rf(10.5), fontFamily: F.medium, flex: 1 }}>
                                  {memberCount} member{memberCount !== 1 ? 's' : ''}
                                </Text>

                                {/* open pill */}
                                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: rp(8), paddingVertical: rp(4), borderRadius: 999, backgroundColor: isActive ? 'rgba(16,185,129,0.14)' : 'rgba(255,159,67,0.14)', borderWidth: 1, borderColor: isActive ? 'rgba(16,185,129,0.28)' : 'rgba(255,159,67,0.28)' }}>
                                  <MessageCircle size={rs(10)} color={isActive ? '#10B981' : '#FF5C00'} strokeWidth={2.5} />
                                  <Text style={{ color: isActive ? '#10B981' : '#FF5C00', fontSize: rf(10), fontFamily: F.bold }}>Chat</Text>
                                </View>
                              </View>
                            </View>
                          </TouchableOpacity>
                        );
                      })}
                    </View>
                  )}

                  <View style={{ height: rp(16) }} />
                </View>
              );
            })()}

            {/* Requests Tab */}
            {tab === 'requests' && (
              pending.length === 0 ? (
                <View style={S.emptyState}>
                  <View style={S.emptyIcon}>
                    <Clock size={rs(40)} color="rgba(255,255,255,0.3)" />
                  </View>
                  <Text style={{ color: '#FFFFFF', fontSize: rf(17), fontFamily: F.bold, marginTop: rp(16) }}>
                    No requests
                  </Text>
                  <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(13), fontFamily: F.regular, marginTop: rp(8) }}>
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
                      <View key={id || idx} style={S.requestRow}>
                        <View style={S.requestRowTop}>
                          <FriendAvatar
                            name={name}
                            size={rs(52)}
                            profileImage={friendUser.profileImage}
                            avatarEmoji={friendUser.avatarEmoji}
                            avatarColor={friendUser.avatarColor}
                          />
                          <View style={S.requestInfo}>
                            <Text style={{ color: '#FFFFFF', fontSize: rf(15), fontFamily: F.bold }} numberOfLines={1}>
                              {name}
                            </Text>
                            <Text style={{ color: incoming ? '#FF5C00' : 'rgba(255,255,255,0.45)', fontSize: rf(12), fontFamily: F.regular, marginTop: rp(2) }}>
                              {incoming ? 'Wants to connect' : 'Request sent'}
                            </Text>
                          </View>
                        </View>

                        {incoming ? (
                          <View style={S.requestActions}>
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => handleRespond(id, 'accept')}
                              style={S.acceptBtn}
                            >
                              {actionLoading === `${id}-accept`
                                ? <ActivityIndicator size="small" color="#FFFFFF" />
                                : <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold }}>Accept</Text>
                              }
                            </TouchableOpacity>
                            <TouchableOpacity
                              activeOpacity={0.8}
                              onPress={() => handleRespond(id, 'decline')}
                              style={S.declineBtn}
                            >
                              {actionLoading === `${id}-decline`
                                ? <ActivityIndicator size="small" color="rgba(255,255,255,0.7)" />
                                : <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: rf(13), fontFamily: F.semibold }}>Decline</Text>
                              }
                            </TouchableOpacity>
                          </View>
                        ) : (
                          <View style={S.pendingBadge}>
                            <Clock size={rs(11)} color="#FF5C00" />
                            <Text style={{ color: '#FF5C00', fontSize: rf(11), fontFamily: F.medium }}>Pending</Text>
                          </View>
                        )}
                      </View>
                    );
                  })}
                </View>
              )
            )}

            {/* Search / Find Tab */}
            {tab === 'search' && (
              <>
                <View style={S.searchBarWrap}>
                  <View style={S.searchBar}>
                    <Search size={rs(16)} color="rgba(255,255,255,0.35)" strokeWidth={2} />
                    <TextInput
                      style={S.searchInput}
                      placeholder="Search by name or email..."
                      placeholderTextColor="rgba(255,255,255,0.3)"
                      value={searchQuery}
                      onChangeText={setSearchQuery}
                      onSubmitEditing={() => handleSearch()}
                      autoCapitalize="none"
                      autoCorrect={false}
                      returnKeyType="search"
                      selectionColor="#FF5C00"
                    />
                    {searchQuery.length > 0 && (
                      <TouchableOpacity
                        onPress={() => { setSearchQuery(''); setSearchResults([]); }}
                        style={{ padding: rp(4) }}
                      >
                        <X size={rs(14)} color="rgba(255,255,255,0.4)" />
                      </TouchableOpacity>
                    )}
                  </View>
                  <TouchableOpacity onPress={() => handleSearch()} activeOpacity={0.8} style={S.searchGoBtn}>
                    {searching ? (
                      <ActivityIndicator size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.semibold }}>Search</Text>
                    )}
                  </TouchableOpacity>
                </View>

                {/* Recent Searches */}
                {!searchQuery && recentSearches.length > 0 && (
                  <View style={S.recentSection}>
                    <View style={S.sectionHeader}>
                      <Clock size={rs(14)} color="rgba(255,255,255,0.5)" />
                      <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(12), fontFamily: F.bold }}>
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
                          <Text style={{ color: '#FFFFFF', fontSize: rf(12), fontFamily: F.regular }}>{term}</Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </View>
                )}

                {/* Suggested Friends */}
                {!searchQuery && suggestedFriends.length > 0 && (
                  <SafeBlock>
                    <View style={S.suggestedSection}>
                      <View style={S.sectionHeader}>
                        <Users size={rs(14)} color="rgba(255,255,255,0.5)" />
                        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(12), fontFamily: F.bold }}>
                          People You May Know
                        </Text>
                      </View>
                      <View style={S.friendsList}>
                        {suggestedFriends.map((u, idx) => {
                          const name = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
                          return (
                            <View key={u._id || idx} style={S.searchResultRow}>
                              <FriendAvatar
                                name={name}
                                size={rs(48)}
                                profileImage={u.profileImage}
                                avatarEmoji={u.avatarEmoji}
                                avatarColor={u.avatarColor}
                                isOnline={u.isOnline}
                              />
                              <View style={S.searchResultInfo}>
                                <Text style={{ color: '#FFFFFF', fontSize: rf(15), fontFamily: F.bold }} numberOfLines={1}>{name}</Text>
                                {u.location ? (
                                  <View style={S.locationRow}>
                                    <MapPin size={rs(11)} color="rgba(255,255,255,0.4)" />
                                    <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(12), fontFamily: F.regular }} numberOfLines={1}>{u.location}</Text>
                                  </View>
                                ) : u.bio ? (
                                  <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(12), fontFamily: F.regular, marginTop: rp(2) }} numberOfLines={1}>{u.bio}</Text>
                                ) : null}
                              </View>
                              <TouchableOpacity
                                activeOpacity={0.8}
                                onPress={() => handleSendRequest(u._id)}
                                style={S.addBtn}
                              >
                                {actionLoading === u._id
                                  ? <ActivityIndicator size="small" color="#FFFFFF" />
                                  : <UserPlus size={rs(16)} color="#FFFFFF" strokeWidth={2} />
                                }
                              </TouchableOpacity>
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </SafeBlock>
                )}

                {/* Search Results */}
                {searchQuery && searchResults.length === 0 && !searching && (
                  <View style={S.emptyState}>
                    <View style={S.emptyIcon}>
                      <Search size={rs(40)} color="rgba(255,255,255,0.3)" />
                    </View>
                    <Text style={{ color: '#FFFFFF', fontSize: rf(17), fontFamily: F.bold, marginTop: rp(16) }}>
                      No results found
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(13), fontFamily: F.regular, textAlign: 'center', marginTop: rp(8) }}>
                      Try searching with a different name or email
                    </Text>
                  </View>
                )}

                {searchQuery && searchResults.length > 0 && (
                  <SafeBlock>
                    <View style={S.resultsSection}>
                      <View style={S.sectionHeader}>
                        <Search size={rs(14)} color="rgba(255,255,255,0.5)" />
                        <Text style={{ color: 'rgba(255,255,255,0.5)', fontSize: rf(12), fontFamily: F.bold }}>
                          Search Results ({searchResults.length})
                        </Text>
                      </View>
                      <View style={S.friendsList}>
                        {searchResults.map((u, idx) => {
                          const name = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Unknown';
                          const uid = String(u._id || u.id || '');
                          const isFriend = friends.some(f => getFriendId(f) === uid);
                          const isPending = pending.some(f => getFriendId(f) === uid);

                          return (
                            <View key={u._id || idx} style={S.searchResultRow}>
                              <FriendAvatar
                                name={name}
                                size={rs(48)}
                                profileImage={u.profileImage}
                                avatarEmoji={u.avatarEmoji}
                                avatarColor={u.avatarColor}
                                isOnline={u.isOnline}
                              />
                              <View style={S.searchResultInfo}>
                                <Text style={{ color: '#FFFFFF', fontSize: rf(15), fontFamily: F.bold }} numberOfLines={1}>{name}</Text>
                                {u.location ? (
                                  <View style={S.locationRow}>
                                    <MapPin size={rs(11)} color="rgba(255,255,255,0.4)" />
                                    <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(12), fontFamily: F.regular }} numberOfLines={1}>{u.location}</Text>
                                  </View>
                                ) : u.bio ? (
                                  <Text style={{ color: 'rgba(255,255,255,0.4)', fontSize: rf(12), fontFamily: F.regular, marginTop: rp(2) }} numberOfLines={1}>{u.bio}</Text>
                                ) : u.email ? (
                                  <View style={S.locationRow}>
                                    <Mail size={rs(11)} color="rgba(255,255,255,0.35)" />
                                    <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: rf(11), fontFamily: F.regular }} numberOfLines={1}>{u.email}</Text>
                                  </View>
                                ) : null}
                              </View>

                              {isFriend ? (
                                <View style={S.friendBadge}>
                                  <UserCheck size={rs(13)} color="#22C55E" />
                                  <Text style={{ color: '#22C55E', fontSize: rf(11), fontFamily: F.bold }}>Friends</Text>
                                </View>
                              ) : isPending ? (
                                <View style={S.pendingBadge}>
                                  <Clock size={rs(11)} color="#FF5C00" />
                                  <Text style={{ color: '#FF5C00', fontSize: rf(11), fontFamily: F.medium }}>Pending</Text>
                                </View>
                              ) : (
                                <TouchableOpacity
                                  activeOpacity={0.8}
                                  onPress={() => handleSendRequest(u._id)}
                                  style={S.addBtn}
                                >
                                  {actionLoading === u._id
                                    ? <ActivityIndicator size="small" color="#FFFFFF" />
                                    : <UserPlus size={rs(16)} color="#FFFFFF" strokeWidth={2} />
                                  }
                                </TouchableOpacity>
                              )}
                            </View>
                          );
                        })}
                      </View>
                    </View>
                  </SafeBlock>
                )}

                {/* Empty State - No Search Yet */}
                {!searchQuery && suggestedFriends.length === 0 && recentSearches.length === 0 && (
                  <View style={S.emptyState}>
                    <View style={S.emptyIcon}>
                      <Search size={rs(40)} color="rgba(255,255,255,0.3)" />
                    </View>
                    <Text style={{ color: '#FFFFFF', fontSize: rf(17), fontFamily: F.bold, marginTop: rp(16) }}>
                      Find People
                    </Text>
                    <Text style={{ color: 'rgba(255,255,255,0.45)', fontSize: rf(13), fontFamily: F.regular, textAlign: 'center', marginTop: rp(8) }}>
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
    backgroundColor: '#0E0E0E',
  },

  // ── Header ──
  header: {
    paddingTop: safeTop + rp(16),
    paddingHorizontal: rp(20),
    paddingBottom: rp(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#0E0E0E',
  },
  headerBackBtn: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.09)',
  },
  headerTitle: {
    color: '#FFFFFF',
    fontSize: rf(26),
    fontFamily: F.bold,
    letterSpacing: -0.5,
    flex: 1,
    textAlign: 'center',
  },
  // ── Filter Tabs ──
  tabsWrapper: {
    backgroundColor: '#0E0E0E',
    paddingBottom: rp(12),
  },
  tabsScrollContent: {
    paddingHorizontal: rp(16),
    gap: rp(8),
  },
  pillTab: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(9),
    borderRadius: rs(24),
    backgroundColor: '#1A1A1A',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    gap: rp(5),
  },
  pillTabActive: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 4,
  },
  pillTabText: {
    color: 'rgba(255,255,255,0.5)',
    fontSize: rf(13.5),
    fontFamily: F.semibold,
  },
  pillTabTextActive: {
    color: '#FFFFFF',
  },
  pillCount: {
    minWidth: rs(18),
    height: rs(18),
    borderRadius: rs(9),
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rp(4),
  },
  pillCountActive: {
    backgroundColor: 'rgba(255,255,255,0.25)',
  },
  pillCountText: {
    color: 'rgba(255,255,255,0.6)',
    fontSize: rf(10),
    fontFamily: F.bold,
  },
  pillCountTextActive: {
    color: '#FFFFFF',
  },

  // ── Main Search Bar ──
  mainSearchWrap: {
    paddingHorizontal: rp(16),
    paddingBottom: rp(10),
    backgroundColor: '#0E0E0E',
  },
  mainSearchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: rs(14),
    paddingHorizontal: rp(14),
    height: rs(44),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    gap: rp(10),
  },
  mainSearchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(14),
    fontFamily: F.regular,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // ── Scroll Content ──
  scrollContent: {
    paddingBottom: safeBottom + rp(24),
  },

  // ── Friends List ──
  friendsList: {
    backgroundColor: '#0E0E0E',
  },

  // ── Friend Row ──
  friendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(20),
    paddingVertical: rp(14),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: rp(12),
  },
  friendRowContent: {
    flex: 1,
  },
  starBtn: {
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    justifyContent: 'center',
    alignItems: 'center',
  },
  onlinePill: {
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },

  // ── Request Row ──
  requestRow: {
    paddingHorizontal: rp(20),
    paddingVertical: rp(16),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: rp(12),
  },
  requestRowTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
  },
  requestInfo: {
    flex: 1,
  },
  requestActions: {
    flexDirection: 'row',
    gap: rp(10),
    marginTop: rp(4),
  },
  acceptBtn: {
    flex: 1,
    height: rs(38),
    borderRadius: rs(12),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },
  declineBtn: {
    flex: 1,
    height: rs(38),
    borderRadius: rs(12),
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Badges ──
  pendingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    alignSelf: 'flex-start',
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(10),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.25)',
  },
  friendBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    backgroundColor: 'rgba(34,197,94,0.1)',
    borderRadius: rs(10),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(34,197,94,0.2)',
  },

  // ── Search Tab ──
  searchBarWrap: {
    flexDirection: 'row',
    gap: rp(10),
    paddingHorizontal: rp(16),
    paddingTop: rp(8),
    paddingBottom: rp(16),
  },
  searchBar: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: '#1A1A1A',
    borderRadius: rs(14),
    paddingHorizontal: rp(14),
    height: rs(46),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  searchInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(14),
    fontFamily: F.regular,
    paddingVertical: 0,
    backgroundColor: 'transparent',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  searchGoBtn: {
    backgroundColor: '#FF5C00',
    borderRadius: rs(14),
    paddingHorizontal: rp(16),
    height: rs(46),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },

  // ── Section Headers ──
  recentSection: {
    paddingHorizontal: rp(16),
    marginBottom: rp(20),
  },
  suggestedSection: {
    marginBottom: rp(20),
  },
  resultsSection: {
    marginBottom: rp(20),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(7),
    marginBottom: rp(12),
    paddingHorizontal: rp(16),
  },

  // ── Recent Chips ──
  recentChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(8),
  },
  recentChip: {
    backgroundColor: '#1A1A1A',
    borderRadius: rs(20),
    paddingHorizontal: rp(14),
    paddingVertical: rp(7),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },

  // ── Search Result Row ──
  searchResultRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    gap: rp(12),
  },
  searchResultInfo: {
    flex: 1,
  },
  locationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    marginTop: rp(2),
  },
  addBtn: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(12),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 3,
  },

  // ── Loading & Empty States ──
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(80),
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(80),
    paddingHorizontal: rp(40),
  },
  emptyIcon: {
    width: rs(96),
    height: rs(96),
    borderRadius: rs(48),
    backgroundColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.10)',
  },

  // ── Header Plus Button ──
  headerPlusBtn: {
    borderRadius: rs(14),
    overflow: 'hidden',
  },
  headerPlusGrad: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF3D00',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 8,
    elevation: 5,
  },
});
