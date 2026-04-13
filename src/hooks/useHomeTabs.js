import { useState, useCallback, useRef, useEffect } from 'react';
import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';

export function useHomeTabs() {
  const { user, refreshUser } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [allSessions, setAllSessions] = useState([]);
  const [notifCount, setNotifCount] = useState(0);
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
      console.warn('[useHomeTabs] Failed to load sessions:', error);
    }
  }, []);

  const loadNotifCount = useCallback(async () => {
    try {
      const result = await api.getUnreadCount();
      const count = result?.count ?? result?.unreadCount ?? 0;
      setNotifCount(count);
    } catch (error) {
      console.error('[useHomeTabs] Error loading notification count:', error);
      setNotifCount(0);
    }
  }, []);

  const loadCounts = useCallback(async () => {
    try {
      const favResult = await api.getFavorites();
      const favs = Array.isArray(favResult) ? favResult : favResult?.favorites || [];
      setFavCount(favs.length);
    } catch (e) {
      console.warn('[useHomeTabs] Failed to load favorites:', e?.message);
    }

    try {
      const roomResult = await api.getRooms();
      const rooms = roomResult?.rooms || (Array.isArray(roomResult) ? roomResult : []);
      setRoomCount(rooms.length);
    } catch (e) {
      console.warn('[useHomeTabs] Failed to load rooms:', e?.message);
    }
    
    setFriendCount(user?.friends?.filter(f => f.status === 'accepted')?.length || 0);
  }, [user]);

  const refreshHomeData = useCallback(() => {
    refreshUser();
    loadSessions();
    loadNotifCount();
    loadCounts();
    storiesRef.current?.refresh?.();
  }, [refreshUser, loadSessions, loadNotifCount, loadCounts]);

  // Initial data load
  useEffect(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    refreshHomeData();
  }, []);

  // Socket.io setup
  useEffect(() => {
    socketService.connect();
    
    const unsubIncoming = socketService.on('callIncoming', (data) => {
      setActiveCall({
        callId: data.callId,
        type: data.type,
        isIncoming: true,
        callerName: `${data.caller.firstName} ${data.caller.lastName}`,
        callerImage: data.caller.profileImage,
      });
    });
    
    const unsubNotif = socketService.on('notification', () => {
      setNotifCount(prev => prev + 1);
    });
    
    return () => {
      unsubIncoming();
      unsubNotif();
      socketService.disconnect();
    };
  }, []);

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
      handleCall,
      refreshHomeData,
      loadNotifCount,
      loadCounts,
    },
  };
}
