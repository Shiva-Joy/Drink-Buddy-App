import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Animated, StyleSheet, Platform, View, TouchableOpacity,
  Image, Keyboard, PanResponder, TextInput as RNTextInput,
} from 'react-native';
import { YStack, XStack, Text, Input, Button, ScrollView } from 'tamagui';
import {
  Home, Wine, Target, User,
  Grape, Heart, ClipboardList, MessageCircle, ShoppingCart, Camera,
  Star, Map, Play, BarChart3, Zap, TrendingUp, Award, Clock,
  Sparkles, ArrowRight, GlassWater, Timer, Bell, ChevronRight,
  Activity, Shield, Flame, Users, Plus, MapPin,
} from '@tamagui/lucide-icons';

import { useAuth } from '../context/AuthContext';
import api from '../services/api';
import socketService from '../services/socket';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { safeTop, safeBottom, rs, rf, rp, wp, hp, isSmallDevice, isTablet, tabBarHeight } from '../utils/responsive';

import SessionScreen from './SessionScreen';
import CallScreen from './CallScreen';
import ChatBotScreen from './ChatBotScreen';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BarsScreen from './BarsScreen';
import BarsDetailsScreen from './BarsDetailsScreen';
import RoomCreateScreen from './RoomCreateScreen';
import RoomScreen from './RoomScreen';
import ProfileScreen from './ProfileScreen';
import FriendsScreen from './FriendsScreen';
import StoryViewerScreen from './StoryViewerScreen';
import SessionHistoryScreen from './SessionHistoryScreen';
import NotificationScreen from './NotificationScreen';
import AchievementsScreen from './AchievementsScreen';
import HealthReportScreen from './HealthReportScreen';
import FavoritesScreen from './FavoritesScreen';
import AllStoriesScreen from './AllStoriesScreen';
import StoriesBar from '../components/StoriesBar';

/* ═══════════════════════════════════════
   ═══  TAB BAR CONFIG  ═══
   ═══════════════════════════════════════ */
const TABS = [
  { key: 'Home', Icon: Home, label: 'Home' },
  { key: 'Rooms', Icon: Users, label: 'Rooms' },
  { key: 'Add', Icon: Plus, label: '', isCenter: true },
  { key: 'Bars', Icon: Wine, label: 'Bars' },
  { key: 'Profile', Icon: User, label: 'Profile' },
];

/* ═══════════════════════════════════════
   ═══  FLOATING BOTTOM TAB BAR  ═══
   ═══════════════════════════════════════ */
function BottomTabBar({ activeIndex, onTabPress, user, onCenterPress }) {
  const scaleAnims = useRef(TABS.map((_, i) => new Animated.Value(i === 0 ? 1 : 0))).current;
  const bounceAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    TABS.forEach((_, i) => {
      if (TABS[i].isCenter) return;
      Animated.spring(scaleAnims[i], {
        toValue: i === activeIndex ? 1 : 0,
        tension: 180, 
        friction: 10, 
        useNativeDriver: true,
      }).start();
    });
  }, [activeIndex]);

  const handleCenterPress = () => {
    Animated.sequence([
      Animated.spring(bounceAnim, {
        toValue: 0.8,
        tension: 400,
        friction: 8,
        useNativeDriver: true,
      }),
      Animated.spring(bounceAnim, {
        toValue: 1,
        tension: 400,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
    onCenterPress();
  };

  return (
    <View style={S.tabBarContainer}>
      <View style={S.tabBarFloating}>
        {/* Floating Background */}
        <View style={S.tabBarBg} />
        
        <View style={S.tabBarContent}>
          {TABS.map((tab, index) => {
            const active = activeIndex === index;

            if (tab.isCenter) {
              return (
                <View key={tab.key} style={S.centerBtnContainer}>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={handleCenterPress}
                  >
                    <Animated.View style={[S.centerFloatingBtn, { transform: [{ scale: bounceAnim }] }]}>
                      {/* Glow Rings */}
                      <View style={S.centerBtnRing1} />
                      <View style={S.centerBtnRing2} />
                      
                      {/* Main Button */}
                      <View style={S.centerBtnInner}>
                        <Wine size={rs(28)} color="#FFFFFF" strokeWidth={3} />
                      </View>
                    </Animated.View>
                  </TouchableOpacity>
                </View>
              );
            }

            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.7}
                onPress={() => onTabPress(index)}
                style={S.tabItem}
              >
                <Animated.View 
                  style={[
                    S.tabItemInner,
                    active && S.tabItemActive,
                    { 
                      transform: [
                        { 
                          scale: scaleAnims[index].interpolate({
                            inputRange: [0, 1],
                            outputRange: [1, 1.08]
                          })
                        }
                      ] 
                    },
                  ]}
                >
                  <tab.Icon
                    size={rs(24)}
                    color={active ? '#FF9F43' : 'rgba(255,255,255,0.4)'}
                    strokeWidth={active ? 2.8 : 2.2}
                  />
                  <Animated.View style={{ opacity: scaleAnims[index] }}>
                    <Text 
                      color={active ? '#FF9F43' : 'rgba(255,255,255,0.4)'}
                      fontSize={rf(9)} 
                      fontWeight="700"
                      marginTop={rp(4)}
                      style={{ fontFamily: F.bold }}
                    >
                      {tab.label}
                    </Text>
                  </Animated.View>
                </Animated.View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════
   ═══  MAIN COMPONENT  ═══
   ═══════════════════════════════════════ */
export default function HomeTabs({ onLogout }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [pickerOpen, setPickerOpen] = useState(false);

  // ── Keyboard tracking for picker ──
  const [pickerKbHeight, setPickerKbHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillShow' : 'keyboardDidShow',
      (e) => setPickerKbHeight(e.endCoordinates.height)
    );
    const hideSub = Keyboard.addListener(
      Platform.OS === 'ios' ? 'keyboardWillHide' : 'keyboardDidHide',
      () => setPickerKbHeight(0)
    );
    return () => { showSub.remove(); hideSub.remove(); };
  }, []);

  // (old fabPan removed — replaced by chatbot FAB below)
  const [customType, setCustomType] = useState('');
  const [customBrand, setCustomBrand] = useState('');
  const pickerAnim = useRef(new Animated.Value(0)).current;
  const [brandPickerOpen, setBrandPickerOpen] = useState(false);
  const brandPickerAnim = useRef(new Animated.Value(0)).current;
  const [selectedDrinkType, setSelectedDrinkType] = useState('');
  const [selectedBrand, setSelectedBrand] = useState('');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [selectedBar, setSelectedBar] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const roomDrinkCb = useRef(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [allStoriesOpen, setAllStoriesOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatBotOpen, setChatBotOpen] = useState(false);
  const [chatBotFabVisible, setChatBotFabVisible] = useState(true);

  // ── Draggable FAB state ──
  const fabPos = useRef(new Animated.ValueXY({ x: 0, y: 0 })).current;
  const fabScale = useRef(new Animated.Value(0)).current;
  const fabGlow = useRef(new Animated.Value(0)).current;
  const fabDragActive = useRef(false);

  const fabPanResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 5 || Math.abs(g.dy) > 5,
      onPanResponderGrant: () => {
        fabDragActive.current = false;
        fabPos.setOffset({ x: fabPos.x._value, y: fabPos.y._value });
        fabPos.setValue({ x: 0, y: 0 });
        Animated.spring(fabScale, { toValue: 0.9, tension: 200, friction: 8, useNativeDriver: true }).start();
      },
      onPanResponderMove: (_, g) => {
        if (Math.abs(g.dx) > 8 || Math.abs(g.dy) > 8) fabDragActive.current = true;
        Animated.event([null, { dx: fabPos.x, dy: fabPos.y }], { useNativeDriver: false })(_, g);
      },
      onPanResponderRelease: () => {
        fabPos.flattenOffset();
        Animated.spring(fabScale, { toValue: 1, tension: 100, friction: 6, useNativeDriver: true }).start();
        // If barely moved, treat as a tap
        if (!fabDragActive.current) {
          setChatBotOpen(true);
        }
      },
    })
  ).current;

  // Read chatbot toggle from AsyncStorage
  const refreshChatBotToggle = useCallback(() => {
    AsyncStorage.getItem('drinkbot_enabled').then(val => {
      setChatBotFabVisible(val === null ? true : val === 'true');
    }).catch(() => {});
  }, []);

  useEffect(() => { refreshChatBotToggle(); }, []);

  // FAB entrance animation + glow pulse
  useEffect(() => {
    Animated.spring(fabScale, { toValue: 1, tension: 50, friction: 6, delay: 800, useNativeDriver: true }).start();
    const glowLoop = Animated.loop(Animated.sequence([
      Animated.timing(fabGlow, { toValue: 1, duration: 1500, useNativeDriver: true }),
      Animated.timing(fabGlow, { toValue: 0, duration: 1500, useNativeDriver: true }),
    ]));
    glowLoop.start();
    return () => glowLoop.stop();
  }, []);
  const [achievementsOpen, setAchievementsOpen] = useState(false);
  const [healthReportOpen, setHealthReportOpen] = useState(false);
  const [favoritesOpen, setFavoritesOpen] = useState(false);
  const [storyViewer, setStoryViewer] = useState(null);
  const storiesRef = useRef(null);
  const { user, refreshUser } = useAuth();
  const [sessions, setSessions] = useState([]);
  const [allSessions, setAllSessions] = useState([]);
  const [notifCount, setNotifCount] = useState(0);
  const [messageCount, setMessageCount] = useState(0);
  const [favCount, setFavCount] = useState(0);
  const [friendCount, setFriendCount] = useState(0);
  const [roomCount, setRoomCount] = useState(0);
  const [activeCall, setActiveCall] = useState(null);
  const stats = user?.drinkingStats || {};
  
  // Debug logging for stats
  useEffect(() => {
    console.log('[HomeTabs] User stats:', JSON.stringify(stats));
    console.log('[HomeTabs] Sessions loaded:', sessions.length);
    console.log('[HomeTabs] All sessions loaded:', allSessions.length);
  }, [stats, sessions, allSessions]);

  // Header animation
  const headerFade = useRef(new Animated.Value(0)).current;
  const cardsFade = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.stagger(150, [
      Animated.timing(headerFade, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.timing(cardsFade, { toValue: 1, duration: 600, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Socket.io connect/disconnect ──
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
    // Live message count: new incoming chat
    const unsubChat = socketService.on('chatReceive', () => {
      setMessageCount(prev => prev + 1);
    });
    // When messages get marked read on another device (or in ChatScreen), refresh count
    const unsubRead = socketService.on('chatRead', () => {
      // Reload from API to get accurate server-side count
      (async () => {
        try {
          const r = await api.getConversations();
          const list = Array.isArray(r) ? r : (r?.data || []);
          setMessageCount(list.reduce((s, c) => s + (c.unreadCount || 0), 0));
        } catch (_) { /* ignore */ }
      })();
    });
    return () => {
      unsubIncoming?.();
      unsubNotif?.();
      unsubChat?.();
      unsubRead?.();
      socketService.disconnect();
    };
  }, []);

  const [callReturnFriend, setCallReturnFriend] = useState(null);
  const [lastMissedCall, setLastMissedCall] = useState(null);

  const handleCall = (friendOrCallData, type) => {
    // Accept both call shapes:
    //  (a) ChatScreen/FriendsScreen: onCall(friend, 'audio'|'voice'|'video')
    //  (b) Legacy:                   onCall(callData) already with callId
    // Normalize the type — backend Call model enum is ['voice', 'video'], NOT 'audio'.
    const normalizeType = (t) => (t === 'audio' ? 'voice' : t);

    let baseData;
    if (type) {
      const friend = friendOrCallData;
      baseData = {
        receiverId: friend.id || friend._id,
        receiverName: friend.name || `${friend.firstName || ''} ${friend.lastName || ''}`.trim(),
        receiverImage: friend.profileImage,
        receiverColor: friend.color || '#FF9F43',
        type: normalizeType(type),
        isIncoming: false,
      };
    } else {
      baseData = { ...friendOrCallData, type: normalizeType(friendOrCallData?.type) };
    }

    setCallReturnFriend({
      id: baseData.receiverId || baseData.callerId,
      name: baseData.receiverName || baseData.callerName,
      color: baseData.receiverColor,
      profileImage: baseData.receiverImage,
    });

    // If the call already has a callId (incoming call / legacy shape), render immediately
    if (baseData.callId || baseData.isIncoming) {
      setActiveCall(baseData);
      return;
    }

    // ── OUTGOING CALL: place the call on the backend first, then render ──
    // Show the CallScreen immediately so the user sees "Calling..." while waiting
    setActiveCall({ ...baseData, callId: null });

    socketService.initiateCall(baseData.receiverId, baseData.type, (res) => {
      if (res?.error) {
        console.warn('[Call] initiate failed:', res.error);
        setActiveCall(null);
        if (res.error.toLowerCase().includes('busy')) {
          setLastMissedCall({
            type: baseData.type,
            name: baseData.receiverName,
            reason: 'busy',
            time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            at: Date.now(),
          });
        }
        return;
      }
      // Server assigned a callId — update activeCall so CallScreen can emit/receive events
      if (res?.callId) {
        setActiveCall(prev => prev ? { ...prev, callId: res.callId } : null);
      }
    });
  };

  // ── Data loading ──
  const loadingRef = useRef(false);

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
    } catch { /* ignore */ }
  }, []);

  const loadNotifCount = useCallback(async () => {
    try {
      console.log('[HomeTabs] Loading notification count...');
      const result = await api.getUnreadCount();
      console.log('[HomeTabs] Notification count API response:', JSON.stringify(result, null, 2));
      
      const count = result?.count ?? result?.unreadCount ?? 0;
      console.log('[HomeTabs] Parsed notification count:', count);
      setNotifCount(count);
    } catch (error) {
      console.error('[HomeTabs] Error loading notification count:', error);
      setNotifCount(0);
    }
  }, []);

  const loadCounts = useCallback(async () => {
    try {
      const favResult = await api.getFavorites();
      const favs = Array.isArray(favResult) ? favResult : favResult?.favorites || [];
      setFavCount(favs.length);
    } catch (e) { console.warn('[HomeTabs] load favorites count failed:', e?.message); }
    try {
      const roomResult = await api.getRooms();
      const rooms = roomResult?.rooms || (Array.isArray(roomResult) ? roomResult : []);
      setRoomCount(rooms.length);
    } catch (e) { console.warn('[HomeTabs] load room count failed:', e?.message); }
    try {
      const convResult = await api.getConversations();
      // Backend returns { success, data: [{ user, lastMessage, unreadCount }, ...] }
      // api.getConversations() already unwraps .data → so convResult is the array
      const conversations = Array.isArray(convResult) ? convResult : (convResult?.data || convResult?.conversations || []);
      const totalUnread = conversations.reduce((sum, c) => sum + (c.unreadCount || 0), 0);
      setMessageCount(totalUnread);
    } catch (err) {
      if (__DEV__) console.warn('[HomeTabs] Load messages failed:', err?.message);
      setMessageCount(0);
    }
    try {
      console.log('[HomeTabs] Loading friends count...');
      const friendsResult = await api.getFriends('accepted');
      console.log('[HomeTabs] Friends result:', JSON.stringify(friendsResult));
      const friends = Array.isArray(friendsResult) ? friendsResult : friendsResult?.friends || [];
      console.log('[HomeTabs] Accepted friends count:', friends.length);
      setFriendCount(friends.length);
    } catch (err) {
      console.log('[HomeTabs] Error loading friends:', err?.message || err);
      // Fallback to user object
      setFriendCount(user?.friends?.filter(f => f.status === 'accepted')?.length || 0);
    }
  }, [user]);

  useEffect(() => {
    if (loadingRef.current) return;
    loadingRef.current = true;
    refreshUser();
    loadSessions();
    loadNotifCount();
    loadCounts();
  }, []);

  useEffect(() => {
    if (activeIndex !== 0) return;
    const interval = setInterval(() => {
      loadNotifCount();
      loadCounts();
    }, 60000);
    return () => clearInterval(interval);
  }, [activeIndex]);

  // Re-check the chatbot toggle whenever the user switches tabs (catches settings changes)
  useEffect(() => { refreshChatBotToggle(); }, [activeIndex]);

  const refreshHomeData = useCallback(() => {
    refreshUser();
    loadSessions();
    loadNotifCount();
    loadCounts();
    storiesRef.current?.refresh?.();
  }, []);

  const closeTypePicker = () => new Promise((resolve) => {
    setPickerOpen(false);
    Animated.timing(pickerAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
      resolve();
    });
  });

  const openBrandPicker = () => {
    setBrandPickerOpen(true);
    Animated.spring(brandPickerAnim, { toValue: 1, tension: 65, friction: 11, useNativeDriver: true }).start();
  };

  const closeBrandPicker = () => new Promise((resolve) => {
    setBrandPickerOpen(false);
    Animated.timing(brandPickerAnim, { toValue: 0, duration: 250, useNativeDriver: true }).start(() => {
      resolve();
    });
  });

  const handleSelectType = async (type) => {
    setSelectedDrinkType(type);
    setSelectedBrand('');
    await closeTypePicker();
    openBrandPicker();
  };

  const VALID_DRINK_TYPES = ['beer', 'wine', 'whiskey', 'vodka', 'rum', 'tequila', 'gin', 'cocktail', 'mocktail', 'other'];
  const mapDrinkType = (t) => { const low = (t || '').toLowerCase(); return VALID_DRINK_TYPES.includes(low) ? low : 'other'; };

  const handleSelectBrand = async (brand) => {
    setSelectedBrand(brand);
    await closeBrandPicker();
    if (roomDrinkCb.current) {
      const cb = roomDrinkCb.current;
      roomDrinkCb.current = null;
      cb({ drinkType: mapDrinkType(selectedDrinkType), brandName: brand, quantity: 1, isReady: true });
    } else {
      setSessionOpen(true);
    }
  };

  const getBrandsForType = (type) => {
    const t = (type || '').toLowerCase();
    if (t.includes('wine')) return ['Concha y Toro', 'Barefoot', 'Yellow Tail', 'Local'];
    if (t.includes('whiskey') || t.includes('waskey')) return ["Jack Daniel's", 'Jameson', 'Chivas Regal', 'Local'];
    if (t.includes('beer') || t.includes('bear')) return ['Heineken', 'Budweiser', 'Corona', 'Local'];
    if (t.includes('vodka') || t.includes('wodka')) return ['Absolut', 'Smirnoff', 'Grey Goose', 'Local'];
    return ['Brand A', 'Brand B', 'Brand C', 'Local'];
  };

  const activeTab = TABS[activeIndex].key;
  const isHome = activeTab === 'Home';
  const isBars = activeTab === 'Bars';
  const isRooms = activeTab === 'Rooms';

  // Call screen is rendered as an overlay at the root level (below),
  // not as an early return — this way ChatScreen / FriendsScreen keep
  // their state and don't unmount during the call.

  // ── Full-screen sub-screens ──
  if (chatBotOpen) return <ChatBotScreen onBack={() => { setChatBotOpen(false); refreshChatBotToggle(); }} />;
  if (notifOpen) return <NotificationScreen onBack={() => { setNotifOpen(false); loadNotifCount(); }} onCountChange={setNotifCount} onOpenSessionHistory={() => { setNotifOpen(false); setHistoryOpen(true); }} />;
  if (allStoriesOpen) return <AllStoriesScreen onBack={() => { setAllStoriesOpen(false); refreshHomeData(); }} />;
  if (storyViewer) {
    return (
      <StoryViewerScreen
        storyGroups={storyViewer.groups}
        initialIndex={storyViewer.index}
        onClose={() => {
          setStoryViewer(null);
          storiesRef.current?.refresh?.();
        }}
      />
    );
  }
  if (favoritesOpen) return <FavoritesScreen onBack={() => { setFavoritesOpen(false); refreshHomeData(); }} onCall={handleCall} />;
  if (achievementsOpen) return <AchievementsScreen onBack={() => setAchievementsOpen(false)} />;
  if (healthReportOpen) return <HealthReportScreen onBack={() => setHealthReportOpen(false)} />;
  if (friendsOpen) return <FriendsScreen
    onBack={() => { setFriendsOpen(false); setCallReturnFriend(null); setLastMissedCall(null); refreshHomeData(); }}
    onCall={handleCall}
    returnToFriend={callReturnFriend}
    missedCall={lastMissedCall}
    onMissedCallShown={() => setLastMissedCall(null)}
    onViewStory={(group, index, allGroups, refreshCb) => {
      setStoryViewer({ groups: allGroups || [group], index: Math.max(0, index), refreshCb });
    }}
  />;
  if (historyOpen) return <SessionHistoryScreen onBack={() => { setHistoryOpen(false); refreshHomeData(); }} />;
  if (sessionOpen) return <SessionScreen drinkType={selectedDrinkType} brand={selectedBrand} onBack={() => { setSessionOpen(false); refreshHomeData(); }} />;

  // ── Computed stats ──
  const greetHr = new Date().getHours();
  const greeting = greetHr < 12 ? 'Good Morning' : greetHr < 18 ? 'Good Afternoon' : 'Good Evening';
  const greetEmoji = greetHr < 12 ? '☀️' : greetHr < 18 ? '🌤️' : '🌙';
  const computedTotalSessions = stats.totalSessions || allSessions.length || sessions.length || 0;
  const computedTotalDrinks = stats.totalDrinks || allSessions.reduce((sum, s) => sum + (s.drinkCount || 0), 0) || 0;
  const weekAgo = Date.now() - 7 * 86400000;
  const weekSessions = (allSessions.length > 0 ? allSessions : sessions).filter(s => {
    const d = new Date(s.startTime || s.createdAt);
    return d >= new Date(weekAgo);
  }).length;

  const activityItems = [
    { title: 'Health Report', Icon: Activity, count: '', color: '#22C55E', bg: 'rgba(34,197,94,0.15)', sub: 'BAC · risk · tips', action: () => setHealthReportOpen(true) },
    { title: 'Favorites', Icon: Heart, count: String(favCount), color: '#FF9F43', bg: 'rgba(255,159,67,0.15)', sub: 'Your saved places', action: () => setFavoritesOpen(true) },
    { title: 'Achievements', Icon: Award, count: String(Math.min(computedTotalSessions, 10)), color: '#FFB347', bg: 'rgba(255,179,71,0.15)', sub: 'Badges & rewards', action: () => setAchievementsOpen(true) },
  ];

  const renderContent = () => {
    if (isHome) {
      const shortcuts = [
        { label: 'Room', Icon: Users, color: '#FF9F43', action: () => setActiveIndex(1) },
        { label: 'Bars', Icon: MapPin, color: '#3B82F6', action: () => setActiveIndex(3) },
        { label: 'Friends', Icon: Users, color: '#FF9F43', action: () => setFriendsOpen(true) },
      ];

      const recentActivity = sessions.slice(0, 4).map((s, i) => {
        const date = new Date(s.startTime || s.createdAt);
        const now = new Date();
        const diffMs = now - date;
        const diffMins = Math.floor(diffMs / 60000);
        const diffHrs = Math.floor(diffMins / 60);
        let timeAgo = '';
        if (diffMins < 1) timeAgo = 'Just now';
        else if (diffMins < 60) timeAgo = `${diffMins}m ago`;
        else if (diffHrs < 24) timeAgo = `${diffHrs}h ago`;
        else timeAgo = date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });

        const emojis = ['🍷', '🍺', '🥃', '🍸'];
        return {
          id: s._id || String(i),
          emoji: emojis[i % emojis.length],
          text: `${s.alcoholType || 'Drink'} session${s.drinkCount ? ` - ${s.drinkCount} drinks` : ''}`,
          time: timeAgo,
          action: () => setHistoryOpen(true),
        };
      });

      return (
        <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safeBottom + tabBarHeight + rp(30) }}>

          {/* ═══ HEADER - Compact Clean Design ═══ */}
          <Animated.View style={[S.headerWrap, { opacity: headerFade }]}>
            {/* Minimal Background */}
            <View style={S.headerBg}>
              <View style={S.headerGradientBase} />
              <View style={S.headerGlowOrb1} />
              <View style={S.headerGlowOrb2} />
            </View>
            
            {/* Content Layer */}
            <View style={S.headerContent}>
              <View style={S.headerRow}>
                {/* Left: Greeting */}
                <View style={{ flex: 1 }}>
                  <Text 
                    color="rgba(255,159,67,0.9)" 
                    fontSize={rf(10)} 
                    fontWeight="700" 
                    letterSpacing={1.2} 
                    marginBottom={rp(4)}
                    style={{ fontFamily: F.bold, textTransform: 'uppercase' }}
                  >
                    {greeting}
                  </Text>
                  <Text 
                    color="#FFFFFF" 
                    fontSize={rf(22)} 
                    fontWeight="900" 
                    letterSpacing={-0.5} 
                    style={{ 
                      fontFamily: F.bold,
                      textShadowColor: 'rgba(0,0,0,0.3)',
                      textShadowOffset: { width: 0, height: 2 },
                      textShadowRadius: 4,
                    }}
                  >
                    Hey, {user?.firstName || 'Friend'}! {greetEmoji}
                  </Text>
                </View>

                {/* Right: Action Buttons */}
                <View style={S.headerActions}>
                  <TouchableOpacity activeOpacity={0.7} onPress={() => setFriendsOpen(true)}>
                    <View style={S.headerIconBtn}>
                      <MessageCircle size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
                      {messageCount > 0 && (
                        <View style={S.notifBadge}>
                          <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold }}>
                            {messageCount > 99 ? '99+' : messageCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                  
                  <TouchableOpacity activeOpacity={0.7} onPress={() => setNotifOpen(true)}>
                    <View style={S.headerIconBtn}>
                      <Bell size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
                      {notifCount > 0 && (
                        <View style={S.notifBadge}>
                          <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold }}>
                            {notifCount > 99 ? '99+' : notifCount}
                          </Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                </View>
              </View>
            </View>
          </Animated.View>

          {/* ═══ STORIES SECTION ═══ */}
          <Animated.View style={[S.sectionWrap, { opacity: cardsFade, marginTop: rp(16) }]}>
            <View style={S.sectionHeader}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>
                Stories
              </Text>
              <View style={{ flex: 1 }} />
              <TouchableOpacity activeOpacity={0.7} onPress={() => setAllStoriesOpen(true)}>
                <Text color="#FF9F43" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  View All
                </Text>
              </TouchableOpacity>
            </View>
            <StoriesBar
              ref={storiesRef}
              onViewStory={(group, index, allGroups, refreshCb) => {
                setStoryViewer({ groups: allGroups || [group], index: Math.max(0, index), refreshCb });
              }}
            />
          </Animated.View>

          {/* ═══ STATS ROW - Compact Horizontal Design ═══ */}
          <Animated.View style={[S.statsRow, { opacity: cardsFade }]}>
            {[
              { n: computedTotalSessions, l: 'Sessions', c: '#FF9F43', Icon: Wine },
              { n: computedTotalDrinks, l: 'Drinks', c: '#3B82F6', Icon: GlassWater },
              { n: weekSessions, l: 'Week', c: '#FFB347', Icon: Flame },
              { n: friendCount, l: 'Friends', c: '#10B981', Icon: Users },
            ].map(({ n, l, c, Icon }, idx) => (
              <View key={l} style={S.statItem}>
                <View style={[S.statIconSmall, { backgroundColor: `${c}12` }]}>
                  <Icon size={rs(16)} color={c} strokeWidth={2.5} />
                </View>
                <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="900" marginTop={rp(6)} style={{ fontFamily: F.bold }}>{n}</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="600" marginTop={rp(2)} style={{ fontFamily: F.medium }}>{l}</Text>
              </View>
            ))}
          </Animated.View>

          {/* Live session card removed — session is now fullscreen only */}

          {/* ═══ QUICK ACCESS - Modern Cards ═══ */}
          <Animated.View style={[S.sectionWrap, { opacity: cardsFade, transform: [{ translateY: cardsFade.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }], marginTop: rp(20) }]}>
            <View style={S.sectionHeader}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>
                Quick Access
              </Text>
            </View>
            <View style={S.quickAccessGrid}>
              {shortcuts.map(({ label, Icon, color, action }) => (
                <TouchableOpacity key={label} activeOpacity={0.75} onPress={action} style={S.quickAccessCard}>
                  <View style={[S.quickAccessIconWrap, { backgroundColor: `${color}15` }]}>
                    <View style={[S.quickAccessIconGlow, { backgroundColor: `${color}08` }]} />
                    <Icon size={rs(24)} color={color} strokeWidth={2.5} />
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" textAlign="center" marginTop={rp(8)} style={{ fontFamily: F.bold }}>
                    {label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </Animated.View>

          {/* ═══ FEATURED - Premium Cards ═══ */}
          <View style={[S.sectionWrap, { marginTop: rp(24) }]}>
            <View style={S.sectionHeader}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>
                Featured
              </Text>
            </View>
            <View style={S.featuredGrid}>
              {activityItems.map(({ title, Icon, count, color, bg, sub, action }) => (
                <TouchableOpacity key={title} activeOpacity={0.75} onPress={action} style={S.featuredCard}>
                  <View style={S.featuredCardBg} />
                  <View style={S.featuredHeader}>
                    <View style={[S.featuredIconCircle, { backgroundColor: `${color}15` }]}>
                      <Icon size={rs(20)} color={color} strokeWidth={2.5} />
                    </View>
                    {count !== '0' && (
                      <View style={[S.featuredBadge, { backgroundColor: color }]}>
                        <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="900" style={{ fontFamily: F.bold }}>{count}</Text>
                      </View>
                    )}
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" marginTop={rp(12)} style={{ fontFamily: F.bold }}>{title}</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} marginTop={rp(4)} numberOfLines={1} style={{ fontFamily: F.regular }}>{sub}</Text>
                  <View style={S.featuredArrow}>
                    <ArrowRight size={rs(14)} color="rgba(255,255,255,0.3)" />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          </View>

          {/* ═══ RECENT ACTIVITY - Enhanced List ═══ */}
          <View style={[S.sectionWrap, { marginTop: rp(24) }]}>
            <View style={S.sectionHeader}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>
                Recent Activity
              </Text>
              <View style={{ flex: 1 }} />
              <TouchableOpacity activeOpacity={0.7} onPress={() => setHistoryOpen(true)}>
                <View style={S.seeAllBtn}>
                  <Text color="#FF9F43" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>See All</Text>
                  <ChevronRight size={rs(12)} color="#FF9F43" />
                </View>
              </TouchableOpacity>
            </View>
            {recentActivity.length > 0 ? (
              <View style={S.activityList}>
                {recentActivity.map((item, i) => (
                  <TouchableOpacity key={item.id} activeOpacity={0.7} onPress={item.action}>
                    <View style={[S.activityItem, i < recentActivity.length - 1 && S.activityItemBorder]}>
                      <View style={S.activityEmoji}>
                        <Text fontSize={rs(18)}>{item.emoji}</Text>
                      </View>
                      <View style={{ flex: 1 }}>
                        <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>{item.text}</Text>
                        <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} marginTop={rp(2)} style={{ fontFamily: F.regular }}>{item.time}</Text>
                      </View>
                      <View style={S.activityChevron}>
                        <ChevronRight size={rs(14)} color="rgba(255,159,67,0.5)" />
                      </View>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={S.emptyActivity}>
                <View style={S.emptyIconWrap}>
                  <Wine size={rs(24)} color="rgba(255,159,67,0.5)" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" marginTop={rp(10)} style={{ fontFamily: F.semibold }}>No activity yet</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} textAlign="center" marginTop={rp(4)} style={{ fontFamily: F.regular }}>Tap + to start your first session</Text>
              </View>
            )}
          </View>

        </ScrollView>
      );
    }
    if (isRooms) {
      return currentRoom
        ? <RoomScreen
            roomData={currentRoom}
            onBack={() => setCurrentRoom(null)}
            onPickDrink={(callback) => {
              if (pickerOpen || brandPickerOpen) return;
              roomDrinkCb.current = callback;
              setPickerOpen(true);
              Animated.spring(pickerAnim, { toValue: 1, tension: 65, friction: 11, useNativeDriver: true }).start();
            }}
            onStartSession={(room) => {
              setSelectedDrinkType('Wine');
              setSelectedBrand(room.name || 'Room Tasting');
              setSessionOpen(true);
            }}
            onSessionEnd={() => {
              setCurrentRoom(null);
              setActiveIndex(0);
              refreshHomeData();
              setTimeout(() => { loadNotifCount(); }, 2000);
            }}
          />
        : <RoomCreateScreen onRoomCreated={(room) => setCurrentRoom(room)} />;
    }
    if (isBars) {
      return selectedBar
        ? <BarsDetailsScreen bar={selectedBar} onBack={() => setSelectedBar(null)} />
        : <BarsScreen onSelectBar={(bar) => setSelectedBar(bar)} />;
    }
    if (activeTab === 'Profile') {
      return <ProfileScreen onLogout={onLogout} />;
    }
    return null;
  };

  const showTabBar = !currentRoom;
  const showFab = !currentRoom && !selectedBar && !sessionOpen && !friendsOpen && !historyOpen && !notifOpen && !achievementsOpen && !favoritesOpen && !storyViewer && !chatBotOpen;

  return (
    <View style={S.root}>

      {/* Content Area */}
      <View style={{ flex: 1, zIndex: 1, paddingBottom: showTabBar ? rs(75) : 0 }}>
        {renderContent()}
      </View>

      {/* ── DrinkBot AI FAB — draggable, animated, toggleable from Settings ── */}
      {showFab && chatBotFabVisible && (
        <Animated.View
          {...fabPanResponder.panHandlers}
          style={{
            position: 'absolute',
            bottom: safeBottom + rs(85),
            right: rp(16),
            zIndex: 50,
            transform: [
              { translateX: fabPos.x },
              { translateY: fabPos.y },
              { scale: fabScale },
            ],
          }}
        >
          {/* Outer glow ring (pulsing) */}
          <Animated.View style={{
            position: 'absolute',
            top: -rs(6), left: -rs(6), right: -rs(6), bottom: -rs(6),
            borderRadius: rs(34),
            borderWidth: 2,
            borderColor: '#FF9F43',
            opacity: fabGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.5] }),
          }} />
          {/* Main button */}
          <View style={{
            width: rs(56),
            height: rs(56),
            borderRadius: rs(28),
            alignItems: 'center',
            justifyContent: 'center',
            shadowColor: '#FF9F43',
            shadowOffset: { width: 0, height: 6 },
            shadowOpacity: 0.5,
            shadowRadius: 16,
            elevation: 12,
            borderWidth: 2.5,
            borderColor: 'rgba(255,255,255,0.2)',
            overflow: 'hidden',
          }}>
            <LinearGradient colors={['#FF9F43', '#FF6B35']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <Text style={{ fontSize: rf(26) }}>🤖</Text>
          </View>
        </Animated.View>
      )}

      {/* ── Call Screen overlay (kept out of the main tree so sub-screens don't unmount) ── */}
      {activeCall && (
        <View style={StyleSheet.absoluteFill} pointerEvents="auto">
          <CallScreen
            callData={activeCall}
            onEnd={(info) => {
              if (info) {
                setLastMissedCall({
                  type: info.type,
                  name: info.receiverName || activeCall.receiverName,
                  reason: info.reason || (info.missed ? 'missed' : 'ended'),
                  duration: info.duration || 0,
                  time: info.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  at: info.at || Date.now(),
                });
              }
              setActiveCall(null);
            }}
          />
        </View>
      )}

      {/* ── Modern Floating Bottom Tab Bar ── */}
      {showTabBar && (
        <BottomTabBar
          activeIndex={activeIndex}
          onTabPress={setActiveIndex}
          user={user}
          onCenterPress={() => {
            if (brandPickerOpen || pickerOpen) return;
            setPickerOpen(true);
            Animated.spring(pickerAnim, { toValue: 1, tension: 65, friction: 11, useNativeDriver: true }).start();
          }}
        />
      )}

      {/* ── Drink Type Picker ── */}
      <Animated.View
        pointerEvents={pickerOpen ? 'auto' : 'none'}
        style={[S.pickerOverlay, {
          opacity: pickerAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
        }]}
        onTouchEnd={async () => { if (pickerOpen) { Keyboard.dismiss(); await closeTypePicker(); } }}
      >
        <Animated.View
          onTouchEnd={(e) => e.stopPropagation()}
          style={[S.pickerSheet, {
            transform: [
              { translateY: pickerAnim.interpolate({ inputRange: [0, 1], outputRange: [300, 0] }) },
              { translateY: -pickerKbHeight },
            ],
          }]}
        >
          {/* Handle */}
          <View style={S.pickerHandle}>
            <View style={S.pickerHandleBar} />
          </View>

          {/* Header */}
          <View style={S.pickerHeader}>
            <View style={S.pickerHeaderIcon}>
              <Wine size={rs(20)} color="#FF9F43" />
            </View>
            <View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>Choose your drink</Text>
              <Text color="rgba(255,255,255,0.75)" fontSize={rf(11)} fontWeight="500">What are you in the mood for?</Text>
            </View>
          </View>

          {/* Drink grid */}
          {pickerKbHeight === 0 && (
            <XStack flexWrap="wrap" gap={rp(10)} marginTop={rp(16)} marginBottom={rp(16)}>
              {[
                { type: 'Wine', icon: Wine, color: '#FF9F43', bg: 'rgba(255,159,67,0.15)', emoji: '🍷' },
                { type: 'Whiskey', icon: Grape, color: '#FFB347', bg: 'rgba(255,179,71,0.15)', emoji: '🥃' },
                { type: 'Beer', icon: Star, color: '#FF9F43', bg: 'rgba(134,239,172,0.15)', emoji: '🍺' },
                { type: 'Vodka', icon: Sparkles, color: '#5CB8FF', bg: 'rgba(103,194,255,0.15)', emoji: '🍸' },
              ].map(({ type, icon: Icon, color, bg, emoji }) => (
                <Button
                  key={type}
                  width="47%" flexGrow={1} height={rs(90)}
                  backgroundColor="rgba(255,255,255,0.12)" borderRadius={rs(20)}
                  borderWidth={1.5} borderColor="rgba(255,255,255,0.15)"
                  onPress={() => handleSelectType(type)}
                  pressStyle={{ backgroundColor: `${color}20`, scale: 0.97, borderColor: `${color}40` }}
                >
                  <YStack alignItems="center" gap={rp(8)}>
                    <YStack width={rs(42)} height={rs(42)} borderRadius={rs(14)} backgroundColor={bg} alignItems="center" justifyContent="center">
                      <Icon size={rs(20)} color={color} />
                    </YStack>
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700">{type}</Text>
                  </YStack>
                </Button>
              ))}
            </XStack>
          )}

          {/* Custom input */}
          <Text color="rgba(255,255,255,0.75)" fontSize={rf(10)} fontWeight="600" marginBottom={rp(8)} marginTop={pickerKbHeight > 0 ? rp(16) : 0}>
            Or type your own
          </Text>
          <View style={{ flexDirection: 'row', gap: rp(10) }}>
            <View style={[S.pickerInput, pickerKbHeight > 0 && S.pickerInputFocused]}>
              <RNTextInput
                placeholder="Type drink name..."
                placeholderTextColor="rgba(255,255,255,0.5)"
                style={S.pickerInputText}
                value={customType}
                onChangeText={setCustomType}
                selectionColor="#FF9F43"
                returnKeyType="go"
                onSubmitEditing={() => {
                  if (customType.trim()) { handleSelectType(customType.trim()); setCustomType(''); }
                }}
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => { if (customType.trim()) { handleSelectType(customType.trim()); setCustomType(''); } }}
              style={S.pickerGoBtn}
            >
              <Text color="#FFFFFF" fontWeight="800" fontSize={rf(14)}>Go</Text>
            </TouchableOpacity>
          </View>
        </Animated.View>
      </Animated.View>

      {/* ── Brand Picker ── */}
      <Animated.View
        pointerEvents={brandPickerOpen ? 'auto' : 'none'}
        style={[S.pickerOverlay, {
          opacity: brandPickerAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] }),
        }]}
        onTouchEnd={async () => { if (brandPickerOpen) { Keyboard.dismiss(); await closeBrandPicker(); } }}
      >
        <Animated.View
          onTouchEnd={(e) => e.stopPropagation()}
          style={[S.pickerSheet, {
            transform: [
              { translateY: brandPickerAnim.interpolate({ inputRange: [0, 1], outputRange: [300, 0] }) },
              { translateY: -pickerKbHeight },
            ],
          }]}
        >
          <View style={S.pickerHandle}>
            <View style={S.pickerHandleBar} />
          </View>

          <View style={S.pickerHeader}>
            <View style={[S.pickerHeaderIcon, { backgroundColor: 'rgba(255,159,67,0.2)' }]}>
              <Award size={rs(20)} color="#FF9F43" />
            </View>
            <View style={{ flex: 1 }}>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>Select brand</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(2) }}>
                <View style={S.selectedTypeBadge}>
                  <Text color="#FF9F43" fontSize={rf(10)} fontWeight="700">{selectedDrinkType}</Text>
                </View>
                <Text color="rgba(255,255,255,0.75)" fontSize={rf(10)}>selected</Text>
              </View>
            </View>
          </View>

          {/* Brand options */}
          {pickerKbHeight === 0 && (
            <YStack gap={rp(8)} marginBottom={rp(14)}>
              {getBrandsForType(selectedDrinkType).map((brand, idx) => {
                const colors = ['#FF9F43', '#FFB347', '#5CB8FF', '#FF9F43'];
                const bgs = ['rgba(255,159,67,0.15)', 'rgba(255,179,71,0.15)', 'rgba(103,194,255,0.15)', 'rgba(134,239,172,0.15)'];
                const c = colors[idx % colors.length];
                const bg = bgs[idx % bgs.length];
                return (
                  <Button
                    key={brand} height={rs(56)}
                    backgroundColor="rgba(255,255,255,0.12)" borderRadius={rs(18)}
                    borderWidth={1.5} borderColor="rgba(255,255,255,0.15)"
                    onPress={() => handleSelectBrand(brand)}
                    pressStyle={{ backgroundColor: `${c}20`, scale: 0.98, borderColor: `${c}40` }}
                  >
                    <XStack flex={1} alignItems="center" gap={rp(14)} paddingHorizontal={rp(6)}>
                      <YStack width={rs(36)} height={rs(36)} borderRadius={rs(12)} backgroundColor={bg} alignItems="center" justifyContent="center">
                        <Text color={c} fontSize={rf(15)} fontWeight="900">{brand.charAt(0)}</Text>
                      </YStack>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" flex={1}>{brand}</Text>
                      <ArrowRight size={rs(14)} color="rgba(255,255,255,0.8)" />
                    </XStack>
                  </Button>
                );
              })}
            </YStack>
          )}

          {/* Custom brand input */}
          <Text color="rgba(255,255,255,0.75)" fontSize={rf(10)} fontWeight="600" marginBottom={rp(8)} marginTop={pickerKbHeight > 0 ? rp(12) : 0}>
            Or type your own brand
          </Text>
          <View style={{ flexDirection: 'row', gap: rp(10), marginBottom: rp(12) }}>
            <View style={[S.pickerInput, pickerKbHeight > 0 && { borderColor: 'rgba(255,159,67,0.4)' }]}>
              <RNTextInput
                placeholder="Type brand name..."
                placeholderTextColor="rgba(255,255,255,0.5)"
                style={S.pickerInputText}
                value={customBrand}
                onChangeText={setCustomBrand}
                selectionColor="#FF9F43"
                returnKeyType="go"
                onSubmitEditing={() => {
                  if (customBrand.trim()) { handleSelectBrand(customBrand.trim()); setCustomBrand(''); }
                }}
              />
            </View>
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => { if (customBrand.trim()) { handleSelectBrand(customBrand.trim()); setCustomBrand(''); } }}
              style={[S.pickerGoBtn, { backgroundColor: '#FF9F43' }]}
            >
              <Text color="#FFFFFF" fontWeight="800" fontSize={rf(14)}>Go</Text>
            </TouchableOpacity>
          </View>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={async () => { Keyboard.dismiss(); await closeBrandPicker(); }}
            style={S.pickerCancelBtn}
          >
            <Text color="rgba(255,255,255,0.75)" fontWeight="600" fontSize={rf(13)}>Cancel</Text>
          </TouchableOpacity>
        </Animated.View>
      </Animated.View>

      {/* FAB removed — use center tab button or shortcuts instead */}
    </View>
  );
}

/* ═══════════════════════════════════════
   ═══  STYLES  ═══
   ═══════════════════════════════════════ */
const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1D29', overflow: 'hidden', maxWidth: '100%', width: '100%' },

  /* ── Tab Bar - Full Width Design ── */
  tabBarContainer: {
    position: 'absolute', 
    bottom: 0, 
    left: 0, 
    right: 0, 
    zIndex: 10,
    paddingBottom: safeBottom,
    backgroundColor: 'transparent',
  },
  tabBarFloating: {
    position: 'relative',
    height: rs(70),
  },
  tabBarBg: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(70),
    backgroundColor: '#1F2937',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,159,67,0.2)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: -8 },
        shadowOpacity: 0.3,
        shadowRadius: 20,
      },
      android: {
        elevation: 20,
      },
    }),
  },
  tabBarContent: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-around',
    height: rs(70),
    paddingHorizontal: rp(8),
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(8),
  },
  tabItemInner: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(8),
    paddingHorizontal: rp(12),
    borderRadius: rs(16),
  },
  tabItemActive: {
    backgroundColor: 'rgba(255,159,67,0.12)',
  },
  
  /* Center Floating Button */
  centerBtnContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: -rs(40),
  },
  centerFloatingBtn: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerBtnRing1: {
    position: 'absolute',
    width: rs(90),
    height: rs(90),
    borderRadius: rs(45),
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.2)',
    backgroundColor: 'transparent',
  },
  centerBtnRing2: {
    position: 'absolute',
    width: rs(78),
    height: rs(78),
    borderRadius: rs(39),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
    backgroundColor: 'transparent',
  },
  centerBtnInner: {
    width: rs(66),
    height: rs(66),
    borderRadius: rs(33),
    backgroundColor: '#FF9F43',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#1A1D29',
    ...Platform.select({
      ios: {
        shadowColor: '#FF9F43',
        shadowOffset: { width: 0, height: 12 },
        shadowOpacity: 0.6,
        shadowRadius: 24,
      },
      android: {
        elevation: 16,
      },
    }),
  },

  /* ── Header - Compact Clean Design ── */
  headerWrap: {
    paddingTop: safeTop + rp(10),
    paddingBottom: rp(14),
    backgroundColor: 'transparent',
    position: 'relative',
    overflow: 'hidden',
    width: '100%',
  },
  
  /* Minimal Background */
  headerBg: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 0,
  },
  headerGradientBase: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: '#1F2937',
    borderBottomWidth: 1.5,
    borderBottomColor: 'rgba(255,159,67,0.25)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.15,
        shadowRadius: 12,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  headerGlowOrb1: {
    position: 'absolute',
    top: -rs(60),
    right: -rs(40),
    width: rs(140),
    height: rs(140),
    borderRadius: rs(70),
    backgroundColor: 'rgba(255,159,67,0.12)',
  },
  headerGlowOrb2: {
    position: 'absolute',
    bottom: -rs(50),
    left: -rs(30),
    width: rs(120),
    height: rs(120),
    borderRadius: rs(60),
    backgroundColor: 'rgba(255,179,71,0.08)',
  },
  
  /* Content */
  headerContent: {
    position: 'relative',
    zIndex: 1,
    paddingHorizontal: rp(18),
  },
  headerRow: {
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between',
  },
  
  /* Action Buttons */
  headerActions: {
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: rp(8),
  },
  headerIconBtn: {
    width: rs(42), 
    height: rs(42), 
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 1, 
    borderColor: 'rgba(255,159,67,0.25)',
    ...Platform.select({
      ios: {
        shadowColor: '#FF9F43',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 6,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  notifBadge: {
    position: 'absolute', 
    top: -rs(5), 
    right: -rs(5),
    minWidth: rs(20), 
    height: rs(20), 
    borderRadius: rs(10),
    backgroundColor: '#FF9F43', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2.5, 
    borderColor: '#1F2937', 
    paddingHorizontal: rp(4),
    ...Platform.select({
      ios: {
        shadowColor: '#FF9F43',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },

  /* ── Stats Row - Compact Horizontal Design ── */
  statsRow: {
    flexDirection: 'row',
    gap: rp(10),
    marginHorizontal: rp(18),
    marginTop: rp(18),
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: rp(14),
    paddingHorizontal: rp(6),
    backgroundColor: 'rgba(31,41,55,0.4)',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.08)',
  },
  statIconSmall: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Active Session Card - Compact Better Design ── */
  activeSessionCard: {
    backgroundColor: 'rgba(31,41,55,0.5)',
    borderRadius: rs(18),
    padding: rp(18),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(255,159,67,0.15)',
    borderLeftColor: '#FF9F43',
    position: 'relative',
    overflow: 'hidden',
  },
  sessionCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,159,67,0.02)',
  },
  sessionCardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rp(12),
  },
  liveIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(6),
    borderRadius: rs(10),
  },
  livePulse: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#FF9F43',
  },
  sessionTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(5),
    borderRadius: rs(10),
  },
  sessionStatsGrid: {
    flexDirection: 'row',
    gap: rp(8),
    marginBottom: rp(14),
  },
  sessionStatBox: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.02)',
    paddingVertical: rp(12),
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.04)',
  },
  sessionStatIcon: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.04)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FF9F43',
    paddingVertical: rp(12),
    borderRadius: rs(12),
  },

  /* ── Section Headers ── */
  sectionWrap: { 
    marginHorizontal: rp(18),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(16),
  },
  sectionDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(2.5),
    backgroundColor: '#FF9F43',
  },

  /* ── Quick Access Grid - Compact Better Design ── */
  quickAccessGrid: {
    flexDirection: 'row',
    gap: rp(10),
  },
  quickAccessCard: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: rp(14),
    paddingHorizontal: rp(8),
    backgroundColor: 'rgba(31,41,55,0.5)',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.1)',
  },
  quickAccessIconWrap: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  quickAccessIconGlow: {
    position: 'absolute',
    top: -rs(15),
    right: -rs(15),
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
  },

  /* ── Featured Cards - Compact Better Design ── */
  featuredGrid: {
    flexDirection: 'row',
    gap: rp(10),
  },
  featuredCard: {
    flex: 1,
    paddingVertical: rp(14),
    paddingHorizontal: rp(14),
    backgroundColor: 'rgba(31,41,55,0.5)',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.1)',
    position: 'relative',
    overflow: 'hidden',
    minHeight: rs(110),
  },
  featuredCardBg: {
    position: 'absolute',
    top: 0,
    right: 0,
    width: '50%',
    height: '100%',
    backgroundColor: 'rgba(255,159,67,0.02)',
    borderTopRightRadius: rs(14),
    borderBottomRightRadius: rs(14),
  },
  featuredHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  featuredIconCircle: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  featuredBadge: {
    minWidth: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: rp(8),
  },
  featuredArrow: {
    position: 'absolute',
    bottom: rp(12),
    right: rp(12),
  },

  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(8),
  },

  /* ── Activity List - Enhanced ── */
  activityList: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    marginTop: rp(14),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.15)',
    overflow: 'hidden',
  },
  activityItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(12),
    paddingHorizontal: rp(14),
    gap: rp(10),
  },
  activityItemBorder: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,159,67,0.1)',
  },
  activityEmoji: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityChevron: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(8),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyActivity: {
    paddingVertical: rp(32),
    alignItems: 'center',
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    marginTop: rp(14),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  emptyIconWrap: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Picker Modals - Modern ── */
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'flex-end', alignItems: 'center',
    zIndex: 100,
  },
  pickerSheet: {
    width: '100%', maxWidth: rs(440),
    backgroundColor: 'rgba(26,29,41,0.95)', borderTopLeftRadius: rs(20), borderTopRightRadius: rs(20),
    paddingHorizontal: rp(20), paddingTop: rp(14),
    paddingBottom: safeBottom + rp(18),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
    borderBottomWidth: 0,
  },
  pickerHandle: { alignItems: 'center', paddingVertical: rp(10), marginBottom: rp(6) },
  pickerHandleBar: {
    width: rs(40), height: rs(4), borderRadius: rs(2),
    backgroundColor: 'rgba(255,159,67,0.3)',
  },
  pickerHeader: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12), marginBottom: rp(10),
  },
  pickerHeaderIcon: {
    width: rs(44), height: rs(44), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  selectedTypeBadge: {
    backgroundColor: 'rgba(255,159,67,0.25)', borderRadius: rs(10),
    paddingHorizontal: rp(10), paddingVertical: rp(4),
    borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.4)',
  },
  pickerInput: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.08)', borderRadius: rs(16),
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.15)',
    paddingHorizontal: rp(16), height: rs(54), justifyContent: 'center',
  },
  pickerInputFocused: { borderColor: 'rgba(255,159,67,0.5)', backgroundColor: 'rgba(255,255,255,0.12)' },
  pickerInputText: {
    color: '#FFFFFF', fontSize: rf(14), paddingVertical: rp(8),
    backgroundColor: 'transparent', borderWidth: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  pickerGoBtn: {
    height: rs(56), borderRadius: rs(18), backgroundColor: '#FF9F43',
    paddingHorizontal: rp(32), alignItems: 'center', justifyContent: 'center',
    shadowColor: '#000', shadowOffset: { width: 0, height: rs(5) },
    shadowOpacity: 0.4, shadowRadius: rs(12), elevation: 6,
  },
  pickerCancelBtn: {
    height: rs(52), borderRadius: rs(18), backgroundColor: 'rgba(255,255,255,0.08)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
});
