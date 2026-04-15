import { useState, useCallback, useRef, useEffect } from 'react';
import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';

export function useHomeTabs() {
  const { user, refreshUser } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [allSessions, setAllSessions] = useState([]);
  const [notifCount, setNotifCount] = useState(0);
  const [messageCount, setMessageCount] = useState(0);
  const [favCount, setFavCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [roomCount, setRoomCount] = useState(0);
  const [activeCall, setActiveCall] = useState(null);
  const [callReturnFriend, setCallReturnFriend] = useState(null);
  const [lastMissedCall, setLastMissedCall] = useState(null);

  const loadingRef = useRef(false);
  const storiesRef = useRef(null);

  const loadSessions = useCallback(async () => {
    try {
      const parseList = (r) => {
        if (Array.isArray(r)) return r;
        if (Array.isArray(r?.sessions)) return r.sessions;
        if (Array.isArray(r?.data)) return r.data;
        return [];
      };
      const result = await api.getSessionHistory(1, 5);
      setSessions(parseList(result));
      const allResult = await api.getSessionHistory(1, 200);
      setAllSessions(parseList(allResult));
    } catch (error) {
      if (__DEV__) console.warn('[useHomeTabs] Failed to load sessions:', error?.message);
    }
  }, []);

  const loadNotifCount = useCallback(async () => {
    try {
      const result = await api.getUnreadCount();
      setNotifCount(result?.count ?? result?.unreadCount ?? 0);
    } catch (error) {
      if (__DEV__) console.warn('[useHomeTabs] Notif count error:', error?.message);
      setNotifCount(0);
    }
  }, []);

  const loadMessageCount = useCallback(async () => {
    try {
      const convResult = await api.getConversations();
      const conversations = Array.isArray(convResult)
        ? convResult
        : (convResult?.data || convResult?.conversations || []);
      const total = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setMessageCount(total);
    } catch (err) {
      if (__DEV__) console.warn('[useHomeTabs] Message count error:', err?.message);
      setMessageCount(0);
    }
  }, []);

  const loadCounts = useCallback(async () => {
    try {
      const favResult = await api.getFavorites();
      const favs = Array.isArray(favResult) ? favResult : favResult?.favorites || [];
      setFavCount(favs.length);
    } catch (e) {
      if (__DEV__) console.warn('[useHomeTabs] Favorites error:', e?.message);
    }
    try {
      const roomResult = await api.getRooms();
      const rooms = roomResult?.rooms || (Array.isArray(roomResult) ? roomResult : []);
      setRoomCount(rooms.length);
    } catch (e) {
      if (__DEV__) console.warn('[useHomeTabs] Rooms error:', e?.message);
    }
    setFriendCount(user?.friends?.filter(f => f.status === 'accepted')?.length || 0);
  }, [user]);

  const refreshHomeData = useCallback(() => {
    refreshUser();
    loadSessions();
    loadNotifCount();
    loadMessageCount();
    loadCounts();
    storiesRef.current?.refresh?.();
  }, [refreshUser, loadSessions, loadNotifCount, loadMessageCount, loadCounts]);

  // Initial data load
  useEffect(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    refreshHomeData();
  }, []);

  // ── Socket.io setup + live count updates ──
  useEffect(() => {
    socketService.connect();

    // Incoming call
    const unsubIncoming = socketService.on('callIncoming', (data) => {
      setActiveCall({
        callId: data.callId,
        type: data.type,
        isIncoming: true,
        callerName: `${data.caller.firstName} ${data.caller.lastName}`,
        callerImage: data.caller.profileImage,
      });
    });

    // New notification → increment badge
    const unsubNotif = socketService.on('notification', () => {
      setNotifCount(prev => prev + 1);
    });

    // New chat message → increment message badge (live)
    const unsubChat = socketService.on('chatReceive', () => {
      setMessageCount(prev => prev + 1);
    });

    // Messages marked as read (by this user on another device, or when opening chat) → reload count
    const unsubRead = socketService.on('chatRead', () => {
      loadMessageCount();
    });

    return () => {
      unsubIncoming?.();
      unsubNotif?.();
      unsubChat?.();
      unsubRead?.();
      socketService.disconnect();
    };
  }, [loadMessageCount]);

  const handleCall = useCallback((callData) => {
    setCallReturnFriend({
      id: callData.receiverId || callData.callerId,
      name: callData.receiverName || callData.callerName,
      color: callData.receiverColor,
      profileImage: callData.receiverImage,
    });
    setActiveCall(callData);
  }, []);

  const stats = user?.drinkingStats || {};
  const computedTotalSessions = stats.totalSessions || allSessions.length || sessions.length || 0;
  const computedTotalDrinks = stats.totalDrinks || allSessions.reduce((sum, s) => sum + (s.drinkCount || 0), 0) || 0;

  const weekAgo = Date.now() - 7 * 86400000;
  const weekSessions = (allSessions.length > 0 ? allSessions : sessions).filter(s => {
    const d = new Date(s.startTime || s.createdAt);
    return d >= new Date(weekAgo);
  }).length;

  return {
    user,
    sessions,
    allSessions,
    notifCount,
    messageCount,
    favCount,
    friendCount,
    roomCount,
    activeCall,
    callReturnFriend,
    lastMissedCall,
    storiesRef,
    stats: {
      totalSessions: computedTotalSessions,
      totalDrinks: computedTotalDrinks,
      weekSessions,
      friendCount,
    },
    actions: {
      setActiveCall,
      setCallReturnFriend,
      setLastMissedCall,
      setNotifCount,
      setMessageCount,
      handleCall,
      refreshHomeData,
      loadNotifCount,
      loadMessageCount,
      loadCounts,
    },
  };
}
