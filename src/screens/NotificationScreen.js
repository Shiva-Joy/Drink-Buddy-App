import React, { useState, useEffect, useCallback, useRef } from 'react';
import { TouchableOpacity, Platform, Animated, RefreshControl, View, StyleSheet, ActivityIndicator } from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { YStack, XStack, Text, ScrollView } from 'tamagui';
import {
  ArrowLeft, Bell, Heart, MessageCircle, Wine, Star, UserPlus,
  Trophy, Camera, Check, Trash2, AlertCircle, Gift, Clock,
  CheckCheck, X, UserCheck, BellOff, Sparkles, Filter, MoreVertical,
} from '@tamagui/lucide-icons';

import api from '../services/api';
import socketService from '../services/socket';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import NotificationDetailsScreen from './NotificationDetailsScreen';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const useND = Platform.OS !== 'web';

const TYPE_CONFIG = {
  welcome:          { Icon: Gift,          color: '#FF5C00', bg: 'rgba(255,159,67,0.15)' },
  friend_request:   { Icon: UserPlus,      color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
  friend_accepted:  { Icon: UserCheck,     color: '#FF5C00', bg: 'rgba(34,197,94,0.15)' },
  message:          { Icon: MessageCircle, color: '#A78BFA', bg: 'rgba(167,139,250,0.15)' },
  like:             { Icon: Heart,         color: '#EF4444', bg: 'rgba(255,107,107,0.15)' },
  achievement:      { Icon: Trophy,        color: '#FF5C00', bg: 'rgba(255,159,67,0.15)' },
  bar_trending:     { Icon: Wine,          color: '#FF5C00', bg: 'rgba(255,159,67,0.15)' },
  session_reminder: { Icon: Clock,         color: '#FF5C00', bg: 'rgba(255,159,67,0.15)' },
  session_complete: { Icon: Check,         color: '#FF5C00', bg: 'rgba(34,197,94,0.15)' },
  story:            { Icon: Camera,        color: '#3B82F6', bg: 'rgba(59,130,246,0.15)' },
  system:           { Icon: AlertCircle,   color: '#9CA3AF', bg: 'rgba(156,163,175,0.15)' },
};

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(dateStr).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

function extractBoldName(title) {
  if (!title) return { name: '', rest: title || '' };
  const patterns = [
    /^New friend request from (.+)$/i,
    /^(.+?) wants to connect/i,
    /^New message from (.+)$/i,
    /^(.+?) started following you/i,
    /^(.+?) reacted to/i,
    /^(.+?) invited you/i,
    /^(.+?) liked your/i,
  ];
  for (const p of patterns) {
    const match = title.match(p);
    if (match) return { name: match[1], rest: title };
  }
  return { name: '', rest: title };
}

/* Notification Row */
function NotifRow({ n, onPress, onDelete, onAccept, onDecline }) {
  const slideAnim = useRef(new Animated.Value(0)).current;
  const config = TYPE_CONFIG[n.type] || TYPE_CONFIG.system;
  const IconComp = config.Icon;
  const isFriendReq = n.type === 'friend_request' && !n.read;

  useEffect(() => {
    Animated.spring(slideAnim, { toValue: 1, tension: 50, friction: 8, useNativeDriver: useND }).start();
  }, []);

  return (
    <Animated.View style={{
      opacity: slideAnim,
      transform: [{ translateX: slideAnim.interpolate({ inputRange: [0, 1], outputRange: [-20, 0] }) }],
    }}>
      <TouchableOpacity activeOpacity={0.7} onPress={() => onPress(n)}>
        <View>
          {/* Full-width row with dividers */}
          <View style={S.notifRow}>
            {/* Icon circle with tinted bg */}
            <View style={[S.notifIconOuter, { backgroundColor: config.bg }]}>
              <View style={[S.notifIconInner, { backgroundColor: config.bg }]}>
                <IconComp size={rs(28)} color={config.color} />
              </View>
            </View>

            {/* Content */}
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                <Text
                  color="#FFFFFF"
                  fontSize={rf(n.read ? 14 : 16)}
                  fontWeight={n.read ? '500' : '700'}
                  numberOfLines={2}
                  lineHeight={rf(n.read ? 19 : 22)}
                  style={{ fontFamily: n.read ? F.medium : F.bold, flex: 1 }}
                >
                  {n.title}
                </Text>
                <Text
                  color="rgba(255,255,255,0.5)"
                  fontSize={rf(12)}
                  style={{ fontFamily: F.medium, marginLeft: rp(4) }}
                >
                  {timeAgo(n.createdAt)}
                </Text>
              </View>

              <Text
                color="rgba(255,255,255,0.7)"
                fontSize={rf(14)}
                numberOfLines={2}
                marginTop={rp(4)}
                lineHeight={rf(19)}
                style={{ fontFamily: F.regular }}
              >
                {n.body}
              </Text>

              {/* Friend request actions */}
              {isFriendReq && (
                <View style={{ flexDirection: 'row', gap: rp(10), marginTop: rp(12) }}>
                  <TouchableOpacity activeOpacity={0.7} onPress={() => onAccept?.(n)} style={S.acceptBtn}>
                    <Check size={rs(16)} color="#FFFFFF" />
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>Accept</Text>
                  </TouchableOpacity>
                  <TouchableOpacity activeOpacity={0.7} onPress={() => onDecline?.(n)} style={S.declineBtn}>
                    <X size={rs(16)} color="rgba(255,255,255,0.7)" />
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>Decline</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>

            {/* Unread indicator with glow ring */}
            {!n.read && (
              <View style={S.unreadContainer}>
                <View style={S.unreadRing}>
                  <View style={S.unreadDot} />
                </View>
              </View>
            )}

            {/* Delete swipe hint */}
            <TouchableOpacity
              activeOpacity={0.6}
              onPress={() => onDelete?.(n._id)}
              style={S.deleteBtn}
              hitSlop={{ top: rp(8), bottom: rp(8), left: rp(8), right: rp(8) }}
            >
              <Trash2 size={rs(14)} color="rgba(255,255,255,0.4)" />
            </TouchableOpacity>
          </View>

          {/* Dividers */}
          <View style={S.notifDividerTop} />
          <View style={S.notifDividerBottom} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

export default function NotificationScreen({ onBack, onCountChange, onOpenSessionHistory }) {
  const { showToast } = useToast();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedNotif, setSelectedNotif] = useState(null);
  const [filter, setFilter] = useState('all'); // all | unread | social | activity
  const [confirmClear, setConfirmClear] = useState(false);

  const loadNotifications = useCallback(async () => {
    try {
      const result = await api.getNotifications(1, 50);
      const list = result?.notifications || (Array.isArray(result) ? result : []);
      setNotifications(list);
      // Prefer server-computed unreadCount when available (more accurate than filter)
      const unread = typeof result?.unreadCount === 'number'
        ? result.unreadCount
        : list.filter(n => !n.read).length;
      onCountChange?.(unread);
    } catch (error) {
      if (__DEV__) console.warn('[Notifications] Load error:', error?.message);
      setNotifications([]);
      onCountChange?.(0);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadNotifications(); }, [loadNotifications]);

  // Real-time socket listener for new notifications
  useEffect(() => {
    const unsub = socketService.on('notification', (notif) => {
      if (notif) {
        console.log('[Notifications] Received new notification via socket:', notif);
        setNotifications(prev => {
          const updated = [notif, ...prev];
          setTimeout(() => onCountChange?.(updated.filter(x => !x.read).length), 0);
          return updated;
        });
      }
    });
    return () => unsub?.();
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const markAllRead = async () => {
    try {
      await api.markAllNotificationsRead();
    } catch (error) {
      if (__DEV__) console.warn('[Notifications] markAllRead error:', error?.message);
      showToast('Failed to mark all as read', 'error');
      return;
    }
    setNotifications(prev => prev.map(n => ({ ...n, read: true })));
    onCountChange?.(0);
    showToast('All marked as read', 'success');
  };

  const markRead = async (n) => {
    if (!n.read) {
      try {
        await api.markNotificationRead(n._id);
      } catch (error) {
        if (__DEV__) console.warn('[Notifications] markRead error:', error?.message);
      }
      setNotifications(prev => {
        const updated = prev.map(x => x._id === n._id ? { ...x, read: true } : x);
        setTimeout(() => onCountChange?.(updated.filter(x => !x.read).length), 0);
        return updated;
      });
    }
    // Session complete notification -> open session history
    if (n.type === 'session_complete' && onOpenSessionHistory) {
      onOpenSessionHistory();
      return;
    }
    setSelectedNotif({ ...n, read: true });
  };

  const removeNotification = async (id) => {
    try {
      await api.deleteNotification(id);
    } catch (error) {
      if (__DEV__) console.warn('[Notifications] delete error:', error?.message);
      showToast('Failed to delete notification', 'error');
      return;
    }
    setNotifications(prev => {
      const updated = prev.filter(n => n._id !== id);
      setTimeout(() => onCountChange?.(updated.filter(x => !x.read).length), 0);
      return updated;
    });
    showToast('Notification deleted', 'info');
  };

  const clearAll = async () => {
    try {
      await api.deleteAllNotifications();
    } catch (error) {
      if (__DEV__) console.warn('[Notifications] clearAll error:', error?.message);
      showToast('Failed to clear notifications', 'error');
      return;
    }
    setNotifications([]);
    onCountChange?.(0);
    showToast('All notifications cleared', 'info');
  };

  // Friend request actions
  const handleAccept = async (n) => {
    const fromId = n.data?.fromUserId;
    if (fromId) {
      try {
        await api.respondToFriendRequest(fromId, 'accept');
        showToast('Friend request accepted!', 'success');
      } catch (error) {
        if (__DEV__) console.warn('[Notifications] accept friend request error:', error?.message);
        showToast('Failed to accept', 'error');
        return;
      }
    }
    removeNotification(n._id);
  };

  const handleDecline = async (n) => {
    const fromId = n.data?.fromUserId;
    if (fromId) {
      try {
        await api.respondToFriendRequest(fromId, 'decline');
      } catch (error) {
        if (__DEV__) console.warn('[Notifications] decline friend request error:', error?.message);
      }
    }
    removeNotification(n._id);
    showToast('Request declined', 'info');
  };

  const onRefresh = () => { setRefreshing(true); loadNotifications(); };

  // Group notifications
  const isToday = (d) => new Date(d).toDateString() === new Date().toDateString();
  const isYesterday = (d) => {
    const y = new Date(); y.setDate(y.getDate() - 1);
    return new Date(d).toDateString() === y.toDateString();
  };

  // Apply active filter
  const SOCIAL_TYPES = new Set(['friend_request', 'friend_accepted', 'message', 'like', 'story']);
  const ACTIVITY_TYPES = new Set(['session_reminder', 'session_complete', 'achievement', 'bar_trending', 'welcome', 'system']);
  const filtered = notifications.filter(n => {
    if (filter === 'unread') return !n.read;
    if (filter === 'social') return SOCIAL_TYPES.has(n.type);
    if (filter === 'activity') return ACTIVITY_TYPES.has(n.type);
    return true;
  });

  const newNotifs = filtered.filter(n => !n.read);
  const todayRead = filtered.filter(n => n.read && isToday(n.createdAt));
  const yesterdayNotifs = filtered.filter(n => n.read && isYesterday(n.createdAt));
  const olderNotifs = filtered.filter(n => n.read && !isToday(n.createdAt) && !isYesterday(n.createdAt));

  const filterTabs = [
    { id: 'all',      label: 'All',      count: notifications.length },
    { id: 'unread',   label: 'Unread',   count: notifications.filter(n => !n.read).length },
    { id: 'social',   label: 'Social',   count: notifications.filter(n => SOCIAL_TYPES.has(n.type)).length },
    { id: 'activity', label: 'Activity', count: notifications.filter(n => ACTIVITY_TYPES.has(n.type)).length },
  ];

  if (selectedNotif) {
    return <NotificationDetailsScreen notification={selectedNotif} onBack={() => setSelectedNotif(null)} />;
  }

  const renderGroup = (label, items) => {
    if (items.length === 0) return null;
    return (
      <View style={{ marginBottom: rp(16), paddingHorizontal: rp(20) }}>
        {/* Section header with full-width divider */}
        <View style={S.groupHeader}>
          <View style={S.groupDividerTop} />
          <Text style={S.groupHeaderText}>{label}</Text>
          <Text style={S.groupCountText}>{items.length}</Text>
        </View>

        {/* Full-width grouped items */}
        <View>
          {items.map((n) => (
            <NotifRow
              key={n._id}
              n={n}
              onPress={markRead}
              onDelete={removeNotification}
              onAccept={handleAccept}
              onDecline={handleDecline}
            />
          ))}
        </View>
      </View>
    );
  };

  return (
    <View style={S.root}>
      {/* Premium Header */}
      <View style={S.header}>
        <View style={S.headerInner}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
            <ArrowLeft size={rs(22)} color="#FFFFFF" />
          </TouchableOpacity>

          <View style={{ flex: 1, marginLeft: rp(14) }}>
            <Text
              color="#FFFFFF"
              fontSize={rf(28)}
              fontWeight="900"
              style={{ fontFamily: F.bold, letterSpacing: -0.5 }}
            >
              Notifications
            </Text>
          </View>

          {/* Notification count badge */}
          {unreadCount > 0 && (
            <View style={S.countBadge}>
              <Text style={S.countBadgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
            </View>
          )}

          {/* Clear All overflow button */}
          {notifications.length > 0 && (
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={() => setConfirmClear(true)}
              style={S.headerOverflow}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <MoreVertical size={rs(20)} color="#FFFFFF" />
            </TouchableOpacity>
          )}
        </View>

        {/* Action row: Mark-all + Filter chips */}
        <View style={S.actionRow}>
          {unreadCount > 0 && (
            <TouchableOpacity activeOpacity={0.7} onPress={markAllRead} style={S.markAllPill}>
              <CheckCheck size={rs(14)} color="#FF5C00" />
              <Text style={S.markAllText}>Mark all read</Text>
            </TouchableOpacity>
          )}
        </View>

        {/* Filter chips */}
        {notifications.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={S.filterChips}
            style={{ marginTop: rp(10) }}
          >
            {filterTabs.map(t => {
              const on = filter === t.id;
              return (
                <TouchableOpacity
                  key={t.id}
                  activeOpacity={0.85}
                  onPress={() => setFilter(t.id)}
                  style={[S.filterChip, on && S.filterChipOn]}
                >
                  <Text style={[S.filterChipTxt, { color: on ? '#100A03' : 'rgba(255,255,255,0.85)' }]}>
                    {t.label}
                  </Text>
                  {t.count > 0 && (
                    <View style={[S.filterChipCount, on && S.filterChipCountOn]}>
                      <Text style={[S.filterChipCountTxt, { color: on ? '#100A03' : '#FF5C00' }]}>
                        {t.count > 99 ? '99+' : t.count}
                      </Text>
                    </View>
                  )}
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}
      </View>

      {/* Clear-all confirmation sheet */}
      {confirmClear && (
        <View style={S.confirmOverlay}>
          <View style={S.confirmSheet}>
            <View style={S.confirmIcon}>
              <Trash2 size={rs(22)} color="#EF4444" />
            </View>
            <Text style={S.confirmTitle}>Clear all notifications?</Text>
            <Text style={S.confirmBody}>
              This will permanently delete all {notifications.length} notifications. This cannot be undone.
            </Text>
            <View style={S.confirmActions}>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => setConfirmClear(false)}
                style={S.confirmCancel}
              >
                <Text style={S.confirmCancelTxt}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setConfirmClear(false); clearAll(); }}
                style={S.confirmDelete}
              >
                <Trash2 size={rs(15)} color="#FFFFFF" />
                <Text style={S.confirmDeleteTxt}>Clear All</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Notifications List */}
      <ScrollView
        flex={1}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: rp(12), paddingBottom: safeBottom + rp(30) }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor="#FF5C00"
            colors={['#FF5C00']}
            progressBackgroundColor="#FFFFFF"
          />
        }
      >
        {loading ? (
          <YStack alignItems="center" paddingVertical={rp(80)}>
            <View style={S.loadingIconWrap}>
              <WineGlassLoader size="large" color="#FF5C00" />
            </View>
            <Text
              color="rgba(255,255,255,0.7)"
              fontSize={rf(14)}
              marginTop={rp(16)}
              style={{ fontFamily: F.medium }}
            >
              Loading notifications...
            </Text>
          </YStack>
        ) : notifications.length === 0 ? (
          <YStack alignItems="center" paddingVertical={rp(80)} gap={rp(16)}>
            {/* Premium empty state with animated-style icon */}
            <View style={S.emptyIconOuter}>
              <View style={S.emptyIconMiddle}>
                <View style={S.emptyIconInner}>
                  <BellOff size={rs(96)} color="#FF5C00" />
                </View>
              </View>
            </View>
            <Text
              color="#FFFFFF"
              fontSize={rf(20)}
              fontWeight="800"
              style={{ fontFamily: F.bold, letterSpacing: -0.3 }}
            >
              All caught up!
            </Text>
            <Text
              color="rgba(255,255,255,0.6)"
              fontSize={rf(14)}
              textAlign="center"
              lineHeight={rf(21)}
              style={{ fontFamily: F.regular, maxWidth: wp(70) }}
            >
              You have no notifications right now.{'\n'}Pull down to refresh.
            </Text>
            <TouchableOpacity activeOpacity={0.7} onPress={onRefresh} style={S.emptyRefreshBtn}>
              <Sparkles size={rs(16)} color="#FFFFFF" />
              <Text style={S.emptyRefreshText}>Refresh</Text>
            </TouchableOpacity>
          </YStack>
        ) : (
          <>
            {filtered.length === 0 ? (
              <YStack alignItems="center" paddingVertical={rp(60)} gap={rp(12)}>
                <View style={[S.loadingIconWrap, { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
                  <Filter size={rs(28)} color="rgba(255,255,255,0.4)" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>
                  No {filter === 'all' ? '' : filter + ' '}notifications
                </Text>
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(12)} textAlign="center" style={{ fontFamily: F.regular, paddingHorizontal: rp(40) }}>
                  Try a different filter or pull down to refresh.
                </Text>
              </YStack>
            ) : (
              <>
                {renderGroup('NEW', newNotifs)}
                {renderGroup('TODAY', todayRead)}
                {renderGroup('YESTERDAY', yesterdayNotifs)}
                {renderGroup('EARLIER', olderNotifs)}
              </>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  /* Particles */
  particle1: { position: 'absolute', top: hp(10), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(255,159,67,0.2)' },
  particle2: { position: 'absolute', top: hp(30), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(255,140,26,0.15)' },
  particle3: { position: 'absolute', bottom: hp(20), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)' },

  /* Header */
  header: {
    paddingTop: safeTop,
    paddingBottom: rp(12),
    paddingHorizontal: rp(20),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  headerInner: {
    flexDirection: 'row',
    alignItems: 'center',
    height: rs(56),
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  countBadge: {
    backgroundColor: '#FF5C00',
    minWidth: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rp(6),
  },
  countBadgeText: {
    color: '#FFFFFF',
    fontSize: rf(11),
    fontWeight: '700',
    fontFamily: F.bold,
  },
  headerOverflow: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
    marginLeft: rp(8),
  },
  actionRow: { marginTop: rp(10) },
  markAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: rp(6),
    paddingHorizontal: rp(14),
    paddingVertical: rp(8),
    borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.28)',
  },
  markAllText: {
    color: '#FF5C00',
    fontSize: rf(12),
    fontWeight: '700',
    fontFamily: F.semibold,
  },

  /* Filter chips */
  filterChips: { gap: rp(8), paddingRight: rp(8) },
  filterChip: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    paddingHorizontal: rp(14), height: rs(34),
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
  },
  filterChipOn: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
  },
  filterChipTxt: { fontSize: rf(12.5), fontWeight: '700', fontFamily: F.semibold, letterSpacing: 0.2 },
  filterChipCount: {
    paddingHorizontal: rp(7), paddingVertical: rp(1), borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
    minWidth: rs(20), alignItems: 'center',
  },
  filterChipCountOn: {
    backgroundColor: 'rgba(16,10,3,0.18)',
    borderColor: 'rgba(16,10,3,0.32)',
  },
  filterChipCountTxt: { fontSize: rf(10.5), fontWeight: '900', fontFamily: F.bold },

  /* Confirm overlay */
  confirmOverlay: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.7)',
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: rp(24),
    zIndex: 100,
  },
  confirmSheet: {
    width: '100%', maxWidth: rs(360),
    padding: rp(22),
    borderRadius: rs(20),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.24)',
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 10 }, elevation: 14,
  },
  confirmIcon: {
    width: rs(56), height: rs(56), borderRadius: rs(16),
    backgroundColor: 'rgba(239,68,68,0.16)',
    borderWidth: 1, borderColor: 'rgba(239,68,68,0.32)',
    alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(14),
  },
  confirmTitle: { color: '#FFFFFF', fontSize: rf(17), fontWeight: '900', fontFamily: F.bold, letterSpacing: -0.3, marginBottom: rp(6) },
  confirmBody: { color: 'rgba(255,255,255,0.65)', fontSize: rf(13), fontFamily: F.regular, lineHeight: rf(19), textAlign: 'center', marginBottom: rp(18) },
  confirmActions: { flexDirection: 'row', gap: rp(10), width: '100%' },
  confirmCancel: {
    flex: 1, height: rs(44), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },
  confirmCancelTxt: { color: '#FFFFFF', fontSize: rf(13.5), fontWeight: '800', fontFamily: F.semibold },
  confirmDelete: {
    flex: 1, height: rs(44), borderRadius: rs(12),
    backgroundColor: '#EF4444',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
  },
  confirmDeleteTxt: { color: '#FFFFFF', fontSize: rf(13.5), fontWeight: '900', fontFamily: F.bold },

  /* Group headers */
  groupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(12),
    marginTop: rp(8),
    gap: rp(8),
  },
  groupDividerTop: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  groupHeaderText: {
    fontSize: rf(10),
    fontWeight: '600',
    color: 'rgba(255,255,255,0.5)',
    letterSpacing: rs(1),
    textTransform: 'uppercase',
    fontFamily: F.semibold,
  },
  groupCountText: {
    fontSize: rf(10),
    fontWeight: '700',
    color: '#FF5C00',
    fontFamily: F.bold,
    backgroundColor: 'rgba(255,159,67,0.1)',
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderRadius: rs(6),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },

  /* Notification row - full width with dividers */
  notifRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingVertical: rp(18),
    paddingHorizontal: rp(20),
    gap: rp(14),
    minHeight: rs(80),
  },
  notifDividerTop: {
    height: 1,
    backgroundColor: 'rgba(17,17,17,0.9)',
  },
  notifDividerBottom: {
    height: 1,
    backgroundColor: 'rgba(17,17,17,0.9)',
  },

  /* Icon */
  notifIconOuter: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifIconInner: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Unread indicator with glow ring */
  unreadContainer: {
    alignSelf: 'flex-start',
    marginTop: rp(8),
  },
  unreadRing: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(20),
    backgroundColor: 'rgba(255,159,67,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    backgroundColor: '#FF5C00',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: rs(6),
    elevation: 8,
  },

  /* Friend request buttons */
  acceptBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    paddingHorizontal: rp(20),
    paddingVertical: rp(18),
    borderRadius: rs(20),
    backgroundColor: '#FF5C00',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.35,
    shadowRadius: rs(6),
    elevation: 6,
  },
  declineBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    paddingHorizontal: rp(20),
    paddingVertical: rp(18),
    borderRadius: rs(20),
    backgroundColor: 'rgba(17,17,17,0.9)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },

  /* Delete button */
  deleteBtn: {
    alignSelf: 'flex-start',
    marginTop: rp(6),
    padding: rp(8),
    borderRadius: rs(20),
    backgroundColor: 'rgba(17,17,17,0.9)',
  },

  /* Loading state */
  loadingIconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Empty state - premium concentric circles */
  emptyIconOuter: {
    width: rs(160),
    height: rs(160),
    borderRadius: rs(80),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconMiddle: {
    width: rs(116),
    height: rs(116),
    borderRadius: rs(58),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyIconInner: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(28),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyRefreshBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginTop: rp(12),
    paddingHorizontal: rp(24),
    paddingVertical: rp(16),
    borderRadius: rs(24),
    backgroundColor: 'rgba(17,17,17,0.8)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  emptyRefreshText: {
    color: '#FFFFFF',
    fontSize: rf(14),
    fontWeight: '700',
    fontFamily: F.semibold,
  },
});
