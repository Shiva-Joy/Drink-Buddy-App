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
  Activity, Shield, Flame, Users, Plus, MapPin, Compass,
  PartyPopper,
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
import ExploreScreen from './ExploreScreen';
import DrinkDetailScreen from './DrinkDetailScreen';
import { LinearGradient } from 'expo-linear-gradient';
import AsyncStorage from '@react-native-async-storage/async-storage';
import BarsScreen from './BarsScreen';
import BarsDetailsScreen from './BarsDetailsScreen';
import VendorDetailScreen from './VendorDetailScreen';
import { useFeatures } from '../hooks/useFeature';
import FeatureDisabled from '../components/FeatureDisabled';
import RoomCreateScreen from './RoomCreateScreen';
import RoomScreen from './RoomScreen';
import ProfileScreen from './ProfileScreen';
import FriendsScreen from './FriendsScreen';
import SessionHistoryScreen from './SessionHistoryScreen';
import NotificationScreen from './NotificationScreen';
import AchievementsScreen from './AchievementsScreen';
import HealthReportScreen from './HealthReportScreen';
import FavoritesScreen from './FavoritesScreen';
import StoryViewerScreen from './StoryViewerScreen';
import AllStoriesScreen from './AllStoriesScreen';
import StoriesBar from '../components/StoriesBar';

/* ═══════════════════════════════════════
   ═══  TAB BAR CONFIG  ═══
   ═══════════════════════════════════════ */
const TABS = [
  { key: 'Home', Icon: Home, label: 'Home' },
  { key: 'Rooms', Icon: PartyPopper, label: 'Rooms' },
  { key: 'Add', Icon: Plus, label: '', isCenter: true },
  { key: 'Bars', Icon: Wine, label: 'Bars' },
  { key: 'Friends', Icon: Users, label: 'Friends' },
];

/* ═══════════════════════════════════════
   ═══  FLOATING BOTTOM TAB BAR  ═══
   ═══════════════════════════════════════ */
/* ─── Animated header icon — staggered entrance + idle pulse ─── */
function HeaderIconBtn({ Icon, onPress, delay = 0, badgeCount = 0 }) {
  const scale = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(0)).current;
  const pulse = useRef(new Animated.Value(1)).current;
  const press = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    // Entrance — fade + scale-in
    Animated.parallel([
      Animated.timing(opacity, { toValue: 1, duration: 360, delay, useNativeDriver: true }),
      Animated.spring(scale, { toValue: 1, tension: 110, friction: 7, delay, useNativeDriver: true }),
    ]).start();
    // Subtle continuous pulse
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulse, { toValue: 1.04, duration: 1400, useNativeDriver: true }),
        Animated.timing(pulse, { toValue: 1, duration: 1400, useNativeDriver: true }),
      ])
    ).start();
  }, []);

  const handlePressIn = () => {
    Animated.spring(press, { toValue: 0.92, tension: 300, friction: 12, useNativeDriver: true }).start();
  };
  const handlePressOut = () => {
    Animated.spring(press, { toValue: 1, tension: 300, friction: 12, useNativeDriver: true }).start();
  };

  return (
    <TouchableOpacity
      activeOpacity={0.85}
      onPress={onPress}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
    >
      <Animated.View
        style={[
          S.headerIconBtn,
          { opacity, transform: [{ scale: Animated.multiply(scale, Animated.multiply(pulse, press)) }] },
        ]}
      >
        <Icon size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
        {badgeCount > 0 && (
          <View style={S.notifBadge}>
            <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold }}>
              {badgeCount > 99 ? '99+' : badgeCount}
            </Text>
          </View>
        )}
      </Animated.View>
    </TouchableOpacity>
  );
}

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
                    color={active ? '#FF5C00' : 'rgba(255,255,255,0.4)'}
                    strokeWidth={active ? 2.8 : 2.2}
                  />
                  <Animated.View style={{ opacity: scaleAnims[index] }}>
                    <Text 
                      color={active ? '#FF5C00' : 'rgba(255,255,255,0.4)'}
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
  const [showAllActivity, setShowAllActivity] = useState(false);
  const [isChatOpen, setIsChatOpen] = useState(false);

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
  const [brandsList, setBrandsList] = useState([]);
  const [brandsLoading, setBrandsLoading] = useState(false);
  const [brandSearch, setBrandSearch] = useState('');
  const [sessionOpen, setSessionOpen] = useState(false);
  const [selectedBar, setSelectedBar] = useState(null);
  const [selectedHomeVendor, setSelectedHomeVendor] = useState(null);
  const [currentRoom, setCurrentRoom] = useState(null);
  const roomDrinkCb = useRef(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [chatBotOpen, setChatBotOpen] = useState(false);
  const [chatBotFabVisible, setChatBotFabVisible] = useState(true);
  const [exploreOpen, setExploreOpen] = useState(false);
  const [selectedDrinkId, setSelectedDrinkId] = useState(null);
  const [selectedDrink, setSelectedDrink] = useState(null);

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
  const [allStoriesOpen, setAllStoriesOpen] = useState(false);
  const [storyViewer, setStoryViewer] = useState(null);
  const storiesRef = useRef(null);
  const { user, refreshUser } = useAuth();
  const features = useFeatures();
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
      console.log('[Call] incoming →', data?.caller);
      setActiveCall({
        callId: data.callId,
        type: data.type,
        isIncoming: true,
        callerId: data.caller?._id,
        callerName: `${data.caller?.firstName || ''} ${data.caller?.lastName || ''}`.trim() || 'User',
        callerImage: data.caller?.profileImage || null,
        callerEmoji: data.caller?.avatarEmoji || null,
        callerColor: data.caller?.avatarColor || '#FF5C00',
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
    // Block calls in Expo Go — no native WebRTC available
    try {
      const { isWebRTCAvailable } = require('../services/webrtc');
      const incoming = friendOrCallData?.isIncoming || friendOrCallData?.callId;
      if (!isWebRTCAvailable() && !incoming) {
        // Lazy use of Alert since useToast isn't wired here
        require('react-native').Alert.alert(
          'Calls unavailable in Expo Go',
          'Voice and video calls require the installed app. Please install the latest APK to use this feature.',
          [{ text: 'OK', style: 'default' }]
        );
        return;
      }
    } catch {}

    // Accept both call shapes:
    //  (a) ChatScreen/FriendsScreen: onCall(friend, 'audio'|'voice'|'video')
    //  (b) Legacy:                   onCall(callData) already with callId
    // Normalize the type — backend Call model enum is ['voice', 'video'], NOT 'audio'.
    const normalizeType = (t) => (t === 'audio' ? 'voice' : t);

    let baseData;
    if (type) {
      const friend = friendOrCallData;
      const friendUser = friend.user || friend; // some lists nest the user object
      baseData = {
        receiverId: friendUser.id || friendUser._id || friend.id || friend._id,
        receiverName: friend.name
          || `${friendUser.firstName || friend.firstName || ''} ${friendUser.lastName || friend.lastName || ''}`.trim()
          || 'User',
        receiverImage: friendUser.profileImage || friend.profileImage || friend.image || null,
        receiverEmoji: friendUser.avatarEmoji || friend.avatarEmoji || null,
        receiverColor: friend.color || friendUser.avatarColor || friend.avatarColor || '#FF5C00',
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
      // Server assigned a callId — update activeCall so CallScreen can emit/receive events.
      // Also pass through receiverOnline/delivered so the screen starts on the right status.
      if (res?.callId) {
        setActiveCall(prev => prev ? {
          ...prev,
          callId: res.callId,
          receiverOnline: !!res.receiverOnline,
          delivered: !!res.delivered,
        } : null);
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
      // 401 = session expired (AuthContext handles logout automatically)
      // 0   = no network
      // 502/503/504 = Render cold-start (already auto-retried in api layer)
      const status = error?.status;
      if (status && ![0, 401, 502, 503, 504].includes(status)) {
        console.error('[HomeTabs] Error loading notification count:', error);
      } else {
        console.log('[HomeTabs] Notification count unavailable (status:', status, ')');
      }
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
    setBrandSearch('');
    setBrandsList([]);
    await closeTypePicker();
    openBrandPicker();
    // Fetch real brands for this category from the backend
    setBrandsLoading(true);
    try {
      const brands = await api.getAlcoholBrands({ category: type, limit: 60 });
      setBrandsList(brands);
    } catch (_) {
      setBrandsList([]);
    } finally {
      setBrandsLoading(false);
    }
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
  const isFriends = activeTab === 'Friends';

  // Call screen is rendered as an overlay at the root level (below),
  // not as an early return — this way ChatScreen / FriendsScreen keep
  // their state and don't unmount during the call.

  // ── Full-screen sub-screens ──
  if (chatBotOpen) {
    if (!features.chatbot) return <FeatureDisabled feature="DrinkBot Support" description="The AI chat assistant is disabled for your account." onBack={() => setChatBotOpen(false)} />;
    return <ChatBotScreen onBack={() => { setChatBotOpen(false); refreshChatBotToggle(); }} />;
  }
  if (selectedDrinkId) return <DrinkDetailScreen drinkId={selectedDrinkId} drink={selectedDrink} onBack={() => { setSelectedDrinkId(null); setSelectedDrink(null); }} />;
  if (exploreOpen) return <ExploreScreen onBack={() => setExploreOpen(false)} onSelectDrink={(d) => { setSelectedDrink(d); setSelectedDrinkId(d.id); }} />;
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
  if (achievementsOpen) {
    if (!features.achievements) return <FeatureDisabled feature="Achievements" description="Badges and milestones are disabled for your account." onBack={() => setAchievementsOpen(false)} />;
    return <AchievementsScreen onBack={() => setAchievementsOpen(false)} />;
  }
  if (healthReportOpen) return <HealthReportScreen onBack={() => setHealthReportOpen(false)} />;
  // NOTE: friendsOpen is intentionally NOT an early return.
  // It must stay inside the main return so the activeCall overlay (CallScreen)
  // can render on top when the user taps call from ChatScreen.
  if (historyOpen) return <SessionHistoryScreen onBack={() => { setHistoryOpen(false); refreshHomeData(); }} />;
  if (profileOpen) return <ProfileScreen onBack={() => setProfileOpen(false)} onLogout={onLogout} />;
  if (sessionOpen) {
    if (!features.sessions) return <FeatureDisabled feature="Drinking Sessions" description="Creating drinking sessions is disabled for your account." onBack={() => setSessionOpen(false)} />;
    return <SessionScreen drinkType={selectedDrinkType} brand={selectedBrand} onBack={() => { setSessionOpen(false); refreshHomeData(); }} />;
  }

  // Venue card tapped from the Home tab → open VendorDetailScreen and return to Home on back
  if (selectedHomeVendor) {
    if (!features.vendors) return <FeatureDisabled feature="Vendor Profiles" description="Viewing vendor products and offers is disabled for your account." onBack={() => setSelectedHomeVendor(null)} />;
    return <VendorDetailScreen vendor={selectedHomeVendor} onBack={() => setSelectedHomeVendor(null)} />;
  }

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
    { title: 'Health Report', Icon: Activity,      count: '',                                         color: '#22C55E', bg: 'rgba(34,197,94,0.15)',   sub: 'BAC · risk · tips',  action: () => setHealthReportOpen(true)  },
    { title: 'Favorites',     Icon: Heart,          count: String(favCount),                           color: '#FF5C00', bg: 'rgba(255,159,67,0.15)', sub: 'Your saved places',  action: () => setFavoritesOpen(true)     },
    { title: 'Achievements',  Icon: Award,          count: String(Math.min(computedTotalSessions, 10)),color: '#FF7A2E', bg: 'rgba(255,179,71,0.15)', sub: 'Badges & rewards',   action: () => setAchievementsOpen(true)  },
    { title: 'History',       Icon: ClipboardList,  count: String(allSessions.length),                 color: '#60A5FA', bg: 'rgba(96,165,250,0.15)', sub: `${allSessions.length} sessions`, action: () => setHistoryOpen(true) },
  ];

  const renderContent = () => {
    if (isHome) {

      const openDrinkPicker = () => {
        setPickerOpen(true);
        Animated.spring(pickerAnim, { toValue: 1, tension: 65, friction: 11, useNativeDriver: true }).start();
      };

      const QUICK_ACTIONS = [
        { label: 'Session',  Icon: Wine,        color: '#FF5C00', sub: 'Track your drinks',    action: openDrinkPicker          },
        { label: 'Rooms',    Icon: PartyPopper, color: '#A78BFA', sub: 'Join a drink room',    action: () => setActiveIndex(1)  },
        { label: 'Bars',     Icon: MapPin,      color: '#3B82F6', sub: 'Find nearby bars',     action: () => setActiveIndex(3)  },
        { label: 'Friends',  Icon: Users,       color: '#10B981', sub: 'Chat & call friends',  action: () => setFriendsOpen(true) },
      ];

      const VENDORS = [
        { id:'v1', name:'Sunset Rooftop Bar', category:'Rooftop Lounge', rating:4.9, reviews:2103, city:'Delhi',  priceLevel:'$$$', cover:'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=400&fit=crop', rank:1, accent:'#FBBF24', accent2:'#F59E0B', tag:'CHAMPION' },
        { id:'v2', name:'The Velvet Cork',    category:'Wine Bar',        rating:4.8, reviews:1247, city:'Mumbai', priceLevel:'$$',  cover:'https://images.unsplash.com/photo-1546171753-97d7676e4602?w=800&h=400&fit=crop', rank:2, accent:'#A78BFA', accent2:'#8B5CF6', tag:'ELITE'    },
        { id:'v3', name:'Garden Tap House',   category:'Beer Garden',     rating:4.7, reviews:1432, city:'Goa',    priceLevel:'$$',  cover:'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=800&h=400&fit=crop', rank:3, accent:'#FF5C00', accent2:'#FF3D00', tag:'TOP PICK'  },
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
          text: `${s.alcoholType || 'Drink'} session${s.drinkCount ? ` · ${s.drinkCount} drinks` : ''}`,
          time: timeAgo,
          action: () => setHistoryOpen(true),
        };
      });

      // Profile avatar renderer
      const avatarImgUri = user?.profileImage
        ? (user.profileImage.startsWith('http') ? user.profileImage : `${api.baseUrl.replace('/api', '')}${user.profileImage}`)
        : null;
      const renderAvatar = () => {
        if (avatarImgUri) return <Image source={{ uri: avatarImgUri }} style={S.profileAvatarImage} resizeMode="cover" />;
        if (user?.avatarEmoji || user?.emoji) return <Text style={S.profileAvatarEmoji}>{user.avatarEmoji || user.emoji}</Text>;
        return <View style={S.profileAvatarFallback}><User size={rs(20)} color="#FF5C00" strokeWidth={2.5} /></View>;
      };

      return (
        <ScrollView flex={1} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safeBottom + tabBarHeight + rp(30) }}>

          {/* ══════════════════════════════════════
              HEADER — avatar + greeting + icons
          ══════════════════════════════════════ */}
          <Animated.View style={[S.headerWrap, { opacity: headerFade }]}>
            <View style={S.headerBg}>
              <View style={S.headerGradientBase} />
              <View style={S.headerGlowOrb1} />
              <View style={S.headerGlowOrb2} />
            </View>
            <View style={S.headerContent}>
              <View style={S.headerRow}>
                {/* Avatar + greeting (taps to profile) */}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => setProfileOpen(true)}
                  style={{ flexDirection: 'row', alignItems: 'center', flex: 1 }}
                >
                  <View style={S.profileAvatarOuter}>
                    <LinearGradient
                      colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
                      style={S.profileAvatarRing}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                    />
                    <View style={S.profileAvatarInner}>{renderAvatar()}</View>
                    <View style={S.profileBadge}><View style={S.profileBadgeDot} /></View>
                  </View>
                  <View style={{ marginLeft: rp(12) }}>
                    <Text
                      color="rgba(255,159,67,0.9)"
                      fontSize={rf(10)}
                      fontWeight="700"
                      letterSpacing={1.2}
                      marginBottom={rp(2)}
                      style={{ fontFamily: F.bold, textTransform: 'uppercase' }}
                    >
                      {greeting} {greetEmoji}
                    </Text>
                    <Text
                      color="#FFFFFF"
                      fontSize={rf(20)}
                      fontWeight="900"
                      letterSpacing={-0.4}
                      style={{ fontFamily: F.bold }}
                    >
                      Hey, {user?.firstName || 'Friend'}!
                    </Text>
                  </View>
                </TouchableOpacity>

                {/* Notification icon buttons */}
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

          {/* ══════════════════════════════════════
              STORIES
          ══════════════════════════════════════ */}
          <Animated.View style={{
            opacity: cardsFade,
            marginTop: rp(20),
            marginHorizontal: rp(18),
            borderRadius: rs(20),
            backgroundColor: 'rgba(255,255,255,0.04)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.07)',
            overflow: 'hidden',
          }}>
            {/* Header row */}
            <View style={{
              flexDirection: 'row',
              alignItems: 'center',
              paddingHorizontal: rp(16),
              paddingTop: rp(14),
              paddingBottom: rp(10),
            }}>
              {/* Animated accent bar */}
              <View style={{
                width: rs(3),
                height: rs(16),
                borderRadius: rs(2),
                backgroundColor: '#FF5C00',
                marginRight: rp(10),
                shadowColor: '#FF5C00',
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.8,
                shadowRadius: 6,
              }} />
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 0.2 }}>
                Stories
              </Text>
              {/* Live dot */}
              <View style={{
                marginLeft: rp(8),
                flexDirection: 'row',
                alignItems: 'center',
                backgroundColor: 'rgba(16,185,129,0.12)',
                borderRadius: rs(10),
                paddingHorizontal: rp(7),
                paddingVertical: rp(3),
                borderWidth: 1,
                borderColor: 'rgba(16,185,129,0.25)',
              }}>
                <View style={{
                  width: rs(5),
                  height: rs(5),
                  borderRadius: rs(3),
                  backgroundColor: '#10B981',
                  marginRight: rp(4),
                  shadowColor: '#10B981',
                  shadowOffset: { width: 0, height: 0 },
                  shadowOpacity: 1,
                  shadowRadius: 4,
                }} />
                <Text color="#10B981" fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 0.8 }}>LIVE</Text>
              </View>
            </View>

            {/* Divider */}
            <View style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.05)', marginHorizontal: rp(16) }} />

            {/* StoriesBar */}
            <StoriesBar
              ref={storiesRef}
              onViewStory={(group, index, allGroups, refreshCb) => {
                setStoryViewer({ groups: allGroups || [group], index: Math.max(0, index), refreshCb });
              }}
            />
          </Animated.View>

          {/* ══ STATS STRIP ══ */}
          <Animated.View style={{ opacity: cardsFade, marginTop: rp(20) }}>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: rp(18), paddingRight: rp(8), gap: rp(10), paddingVertical: rp(4) }}
            >
              {[
                { n: computedTotalSessions, l: 'Sessions',  c: '#FF5C00', Icon: Wine,       bg: 'rgba(255,159,67,0.12)',  action: () => setHistoryOpen(true)       },
                { n: computedTotalDrinks,   l: 'Drinks',    c: '#60A5FA', Icon: GlassWater, bg: 'rgba(96,165,250,0.12)',  action: () => openDrinkPicker()          },
                { n: weekSessions,          l: 'This Week', c: '#A78BFA', Icon: Flame,      bg: 'rgba(167,139,250,0.12)', action: () => setHealthReportOpen(true)  },
                { n: friendCount,           l: 'Friends',   c: '#34D399', Icon: Users,      bg: 'rgba(52,211,153,0.12)',  action: () => setFriendsOpen(true)       },
              ].map(({ n, l, c, Icon, bg, action }) => (
                <TouchableOpacity key={l} activeOpacity={0.75} onPress={action} style={[newS.statPill, { backgroundColor: bg, borderColor: `${c}30` }]}>
                  <View style={[newS.statPillIcon, { backgroundColor: `${c}25` }]}>
                    <Icon size={rs(16)} color={c} strokeWidth={2.5} />
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.5, marginTop: rp(8) }}>{n}</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="600" marginTop={rp(3)} style={{ fontFamily: F.medium }}>{l}</Text>
                  <ChevronRight size={rs(10)} color={`${c}80`} strokeWidth={2.5} style={{ marginTop: rp(4) }} />
                </TouchableOpacity>
              ))}
            </ScrollView>
          </Animated.View>

          {/* ══════════════════════════════════════
              TOP RATED VENUES — vendor profile cards
          ══════════════════════════════════════ */}
          <View style={{ marginTop: rp(26) }}>
            <View style={[S.sectionHeader, S.sectionWrap]}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>Top Rated Venues</Text>
              <View style={S.trendingChip}>
                <TrendingUp size={rs(9)} color="#FF5C00" strokeWidth={3} />
                <Text color="#FF5C00" fontSize={rf(9)} fontWeight="800" marginLeft={rp(3)} style={{ fontFamily: F.bold, letterSpacing: 0.8 }}>HOT</Text>
              </View>
              <View style={{ flex: 1 }} />
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: rp(18), paddingRight: rp(8), gap: rp(14), paddingVertical: rp(4) }}
              decelerationRate="fast"
              snapToInterval={rs(220) + rp(14)}
              snapToAlignment="start"
            >
              {VENDORS.map(v => (
                <TouchableOpacity
                  key={v.id}
                  activeOpacity={0.9}
                  onPress={() => setSelectedHomeVendor({
                    ...v,
                    isVendor: true,
                    businessName: v.name,
                    coverImage: v.cover,
                    reviewCount: v.reviews,
                  })}
                  style={S.vendorCardWrap}
                >
                  <View style={[S.vendorCardGlow, { shadowColor: v.accent }]} />
                  <View style={S.vendorCard}>
                    <Image source={{ uri: v.cover }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                    <LinearGradient
                      colors={['rgba(0,0,0,0.45)', 'transparent', 'rgba(0,0,0,0.2)', 'rgba(0,0,0,0.95)']}
                      locations={[0, 0.28, 0.55, 1]}
                      style={StyleSheet.absoluteFill}
                    />
                    <LinearGradient
                      colors={['transparent', `${v.accent}28`]}
                      style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: rs(60) }}
                    />
                    <View style={S.vendorTopRow}>
                      <LinearGradient
                        colors={[v.accent, v.accent2]}
                        start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                        style={S.vendorRankMedal}
                      >
                        <Award size={rs(10)} color="#100A03" fill="#100A03" strokeWidth={3} />
                        <Text color="#100A03" fontSize={rf(10)} fontWeight="900" marginLeft={rp(4)} style={{ fontFamily: F.bold }}>
                          #{v.rank} {v.tag}
                        </Text>
                      </LinearGradient>
                      <View style={S.vendorRatingPill}>
                        <Star size={rs(9)} color="#FBBF24" fill="#FBBF24" strokeWidth={0} />
                        <Text color="#FBBF24" fontSize={rf(11)} fontWeight="800" marginLeft={rp(3)} style={{ fontFamily: F.bold }}>{v.rating}</Text>
                      </View>
                    </View>
                    <View style={S.vendorOpenPill}>
                      <View style={S.vendorOpenDot} />
                      <Text color="#10B981" fontSize={rf(9)} fontWeight="800" marginLeft={rp(5)} style={{ fontFamily: F.bold, letterSpacing: 0.8 }}>OPEN NOW</Text>
                    </View>
                    <View style={S.vendorBody}>
                      <LinearGradient
                        colors={['transparent', 'rgba(0,0,0,0.6)']}
                        style={{ borderRadius: rs(12), padding: rp(10) }}
                        start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
                      >
                        <Text color={v.accent} fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1, marginBottom: rp(3) }}>
                          {v.category.toUpperCase()} · {v.priceLevel}
                        </Text>
                        <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="900" numberOfLines={1} style={{ fontFamily: F.bold, marginBottom: rp(6) }}>
                          {v.name}
                        </Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                          <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, gap: rp(4) }}>
                            <MapPin size={rs(10)} color="rgba(255,255,255,0.6)" strokeWidth={2.5} />
                            <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} numberOfLines={1} style={{ fontFamily: F.regular, flex: 1 }}>
                              {v.city} · {(v.reviews / 1000).toFixed(1)}k reviews
                            </Text>
                          </View>
                          <LinearGradient
                            colors={[v.accent, v.accent2]}
                            start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                            style={S.vendorArrowBtn}
                          >
                            <ArrowRight size={rs(13)} color="#100A03" strokeWidth={3} />
                          </LinearGradient>
                        </View>
                      </LinearGradient>
                    </View>
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* ══ EXPLORE FEATURES — horizontal scroll ══ */}
          <View style={{ marginTop: rp(26) }}>
            <View style={[S.sectionHeader, S.sectionWrap]}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>Explore Features</Text>
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingLeft: rp(18), paddingRight: rp(8), gap: rp(12), paddingVertical: rp(4) }}
            >
              {activityItems.map(({ title, Icon, count, color, sub, action }) => (
                <TouchableOpacity key={title} activeOpacity={0.75} onPress={action} style={newS.featureCard}>
                  <LinearGradient
                    colors={[`${color}20`, `${color}08`]}
                    start={{ x: 0, y: 0 }} end={{ x: 0, y: 1 }}
                    style={StyleSheet.absoluteFill}
                  />
                  <View style={{ position: 'absolute', top: 0, left: 0, right: 0, height: rs(2), backgroundColor: color, opacity: 0.9, borderTopLeftRadius: rs(18), borderTopRightRadius: rs(18) }} />
                  <View style={[newS.featureIconWrap, { backgroundColor: `${color}22` }]}>
                    <Icon size={rs(26)} color={color} strokeWidth={2.5} />
                  </View>
                  {count !== '' && count !== '0' && (
                    <View style={[newS.featureCountBadge, { backgroundColor: color }]}>
                      <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="900" style={{ fontFamily: F.bold }}>{count}</Text>
                    </View>
                  )}
                  <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="800" marginTop={rp(14)} style={{ fontFamily: F.bold }}>{title}</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} marginTop={rp(3)} numberOfLines={2} style={{ fontFamily: F.regular }}>{sub}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginTop: rp(14) }}>
                    <Text color={color} fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>Open</Text>
                    <ArrowRight size={rs(11)} color={color} strokeWidth={2.5} />
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* ══ RECENT SESSIONS ══ */}
          <View style={[S.sectionWrap, { marginTop: rp(26), marginBottom: rp(8) }]}>
            <View style={S.sectionHeader}>
              <View style={S.sectionDot} />
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>Recent Sessions</Text>
              <View style={{ flex: 1 }} />
              <TouchableOpacity activeOpacity={0.7} onPress={() => setHistoryOpen(true)}>
                <View style={S.seeAllBtn}>
                  <Text color="#FF5C00" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>See All</Text>
                  <ChevronRight size={rs(12)} color="#FF5C00" />
                </View>
              </TouchableOpacity>
            </View>
            {recentActivity.length > 0 ? (
              <View style={{ gap: rp(10) }}>
                {recentActivity.map((item) => (
                  <TouchableOpacity key={item.id} activeOpacity={0.7} onPress={item.action} style={newS.sessionItem}>
                    <LinearGradient
                      colors={['rgba(255,159,67,0.08)', 'transparent']}
                      start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                      style={StyleSheet.absoluteFill}
                    />
                    <View style={newS.sessionItemIcon}>
                      <Text style={{ fontSize: rf(20) }}>{item.emoji}</Text>
                    </View>
                    <View style={{ flex: 1, marginLeft: rp(14) }}>
                      <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }} numberOfLines={1}>{item.text}</Text>
                      <Text color="rgba(255,255,255,0.35)" fontSize={rf(10)} marginTop={rp(3)} style={{ fontFamily: F.regular }}>{item.time}</Text>
                    </View>
                    <View style={newS.sessionItemArrow}>
                      <ChevronRight size={rs(14)} color="rgba(255,159,67,0.5)" strokeWidth={2.5} />
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            ) : (
              <View style={S.emptyActivity}>
                <View style={S.emptyIconWrap}>
                  <Wine size={rs(28)} color="rgba(255,159,67,0.5)" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" marginTop={rp(12)} style={{ fontFamily: F.semibold }}>No sessions yet</Text>
                <Text color="rgba(255,255,255,0.45)" fontSize={rf(10)} textAlign="center" marginTop={rp(4)} paddingHorizontal={rp(20)} style={{ fontFamily: F.regular }}>
                  Tap Start Session above to track your first drink
                </Text>
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={openDrinkPicker}
                  style={{ marginTop: rp(16), backgroundColor: '#FF5C00', paddingHorizontal: rp(24), paddingVertical: rp(10), borderRadius: rs(12) }}
                >
                  <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>Start First Session</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

        </ScrollView>
      );
    }
    if (isRooms) {
      if (!features.rooms) return <FeatureDisabled feature="Rooms" description="Hosting and joining rooms is disabled for your account." onBack={() => setActiveIndex(0)} />;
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
      if (!features.bars) return <FeatureDisabled feature="Bars & Vendors" description="Browsing nearby bars and vendor profiles is disabled for your account." onBack={() => setActiveIndex(0)} />;
      if (selectedBar) {
        // Vendor profile → premium VendorDetailScreen with Products/Combos/Offers tabs
        if (selectedBar.isVendor) {
          if (!features.vendors) return <FeatureDisabled feature="Vendor Profiles" description="Viewing vendor products and offers is disabled for your account." onBack={() => setSelectedBar(null)} />;
          return <VendorDetailScreen vendor={selectedBar} onBack={() => setSelectedBar(null)} />;
        }
        return <BarsDetailsScreen bar={selectedBar} onBack={() => setSelectedBar(null)} />;
      }
      return <BarsScreen onSelectBar={(bar) => setSelectedBar(bar)} />;
    }
    if (isFriends) {
      if (!features.chat) return <FeatureDisabled feature="Chat & Calls" description="Real-time chat with friends is disabled for your account." onBack={() => setActiveIndex(0)} />;
      return <FriendsScreen
        onBack={() => setActiveIndex(0)}
        onCall={handleCall}
        returnToFriend={callReturnFriend}
        missedCall={lastMissedCall}
        onMissedCallShown={() => setLastMissedCall(null)}
        onChatOpen={setIsChatOpen}
      />;
    }
    return null;
  };

  const showTabBar = !currentRoom && !isChatOpen && !friendsOpen;
  const showFab = features.chatbot && !currentRoom && !selectedBar && !sessionOpen && !friendsOpen && !historyOpen && !notifOpen && !achievementsOpen && !favoritesOpen && !storyViewer && !chatBotOpen && !exploreOpen && !selectedDrinkId && !profileOpen;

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
            borderColor: '#FF5C00',
            opacity: fabGlow.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.5] }),
          }} />
          {/* Main button */}
          <View style={{
            width: rs(56),
            height: rs(56),
            borderRadius: rs(28),
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 2.5,
            borderColor: 'rgba(255,255,255,0.2)',
            overflow: 'hidden',
          }}>
            <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <Text style={{ fontSize: rf(26) }}>🤖</Text>
          </View>
        </Animated.View>
      )}

      {/* ── FriendsScreen overlay — rendered here (not as early return) so the
           CallScreen overlay below can appear on top when a call is started
           from ChatScreen inside FriendsScreen. ── */}
      {friendsOpen && (
        <View style={[StyleSheet.absoluteFill, { zIndex: 20 }]}>
          <FriendsScreen
            onBack={() => { setFriendsOpen(false); setCallReturnFriend(null); setLastMissedCall(null); refreshHomeData(); }}
            onCall={handleCall}
            returnToFriend={callReturnFriend}
            missedCall={lastMissedCall}
            onMissedCallShown={() => setLastMissedCall(null)}
          />
        </View>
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
                  name: info.receiverName || activeCall?.receiverName,
                  reason: info.reason || (info.missed ? 'missed' : 'ended'),
                  duration: info.duration || 0,
                  time: info.time || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
                  at: info.at || Date.now(),
                });
              }

              // ── Save call record as a chat message ──
              // Determine the peer's user ID from the call that just ended.
              const peerId = activeCall?.isIncoming
                ? activeCall?.callerId
                : activeCall?.receiverId;

              if (peerId) {
                const callStatus = info?.missed
                  ? (info?.reason === 'declined' ? 'declined' : 'missed')
                  : (info?.reason === 'no_webrtc' || info?.reason === 'audio_failed'
                      ? 'missed'
                      : 'ended');

                api.sendChatMessage(peerId, '', 'call', {
                  callType:     activeCall?.type     || info?.type     || 'voice',
                  callDuration: info?.duration       || 0,
                  callStatus,
                }).catch((e) => console.warn('[HomeTabs] call record save failed:', e?.message));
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
          style={[S.typePickerSheet, {
            transform: [
              { translateY: pickerAnim.interpolate({ inputRange: [0, 1], outputRange: [500, 0] }) },
              { translateY: -pickerKbHeight },
            ],
          }]}
        >
          {/* Handle */}
          <View style={S.pickerHandle}><View style={S.pickerHandleBar} /></View>

          {/* Header */}
          <View style={{ paddingHorizontal: rp(4), marginBottom: rp(20) }}>
            <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.4 }}>
              What are you drinking?
            </Text>
            <Text color="rgba(255,255,255,0.45)" fontSize={rf(12)} fontWeight="500" marginTop={rp(3)}>
              Pick a drink type to find your brand
            </Text>
          </View>

          {/* Drink type grid */}
          {pickerKbHeight === 0 && (
            <View style={S.typeGrid}>
              {[
                { type: 'Beer',      emoji: '🍺', color: '#F59E0B' },
                { type: 'Wine',      emoji: '🍷', color: '#EC4899' },
                { type: 'Whiskey',   emoji: '🥃', color: '#D97706' },
                { type: 'Vodka',     emoji: '🫙', color: '#3B82F6' },
                { type: 'Rum',       emoji: '🍹', color: '#8B5CF6' },
                { type: 'Gin',       emoji: '🌿', color: '#14B8A6' },
                { type: 'Tequila',   emoji: '🌵', color: '#22C55E' },
                { type: 'Brandy',    emoji: '🥂', color: '#EF4444' },
                { type: 'Champagne', emoji: '🍾', color: '#FBBF24' },
                { type: 'Liqueur',   emoji: '🍸', color: '#A855F7' },
                { type: 'Cider',     emoji: '🍏', color: '#FB923C' },
                { type: 'Other',     emoji: '🍶', color: '#94A3B8' },
              ].map(({ type, emoji, color }) => (
                <TouchableOpacity
                  key={type}
                  activeOpacity={0.7}
                  onPress={() => handleSelectType(type)}
                  style={[S.typeCard, { borderColor: `${color}30` }]}
                >
                  <View style={[S.typeCardIconBg, { backgroundColor: `${color}18` }]}>
                    <Text style={{ fontSize: rs(26) }}>{emoji}</Text>
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(11.5)} fontWeight="800"
                    style={{ fontFamily: F.bold, marginTop: rp(6), letterSpacing: -0.2 }}>
                    {type}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}

          {/* Custom type input */}
          <View style={{ marginTop: rp(16) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(10) }}>
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
              <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="700">OR TYPE CUSTOM</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
            </View>
            <View style={{ flexDirection: 'row', gap: rp(10) }}>
              <View style={[S.pickerInput, pickerKbHeight > 0 && S.pickerInputFocused, { flex: 1 }]}>
                <RNTextInput
                  placeholder="e.g. Champagne, Cider…"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={S.pickerInputText}
                  value={customType}
                  onChangeText={setCustomType}
                  selectionColor="#FF5C00"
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
          style={[S.brandPickerSheet, {
            transform: [
              { translateY: brandPickerAnim.interpolate({ inputRange: [0, 1], outputRange: [500, 0] }) },
              { translateY: -pickerKbHeight },
            ],
          }]}
        >
          {/* Handle */}
          <View style={S.pickerHandle}><View style={S.pickerHandleBar} /></View>

          {/* Header */}
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(4), marginBottom: rp(14) }}>
            <YStack flex={1}>
              <Text color="#FFFFFF" fontSize={rf(21)} fontWeight="900"
                style={{ fontFamily: F.bold, letterSpacing: -0.4 }}>
                Select Brand
              </Text>
              <XStack alignItems="center" gap={rp(6)} marginTop={rp(3)}>
                <View style={S.selectedTypeBadge}>
                  <Text color="#FF5C00" fontSize={rf(10)} fontWeight="700">{selectedDrinkType}</Text>
                </View>
                {brandsLoading ? (
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)}>Loading brands…</Text>
                ) : brandsList.length > 0 ? (
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)}>
                    {brandsList.length} brand{brandsList.length !== 1 ? 's' : ''} found
                  </Text>
                ) : (
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)}>No brands yet — type below</Text>
                )}
              </XStack>
            </YStack>
            <TouchableOpacity
              onPress={async () => { Keyboard.dismiss(); await closeBrandPicker(); }}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={S.brandCloseBtn}
            >
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(17)} fontWeight="700">✕</Text>
            </TouchableOpacity>
          </View>

          {/* Search bar */}
          <View style={S.brandSearchBox}>
            <Text style={{ fontSize: rs(15), marginRight: rp(8) }}>🔍</Text>
            <RNTextInput
              placeholder={`Search ${selectedDrinkType} brands…`}
              placeholderTextColor="rgba(255,255,255,0.3)"
              style={[S.pickerInputText, { flex: 1, paddingVertical: 0, fontSize: rf(13) }]}
              value={brandSearch}
              onChangeText={setBrandSearch}
              selectionColor="#FF5C00"
              returnKeyType="search"
              autoCorrect={false}
            />
            {brandSearch.length > 0 && (
              <TouchableOpacity onPress={() => setBrandSearch('')}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
                <View style={S.brandSearchClear}>
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="700">✕</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>

          {/* Scrollable brand list */}
          <ScrollView
            style={S.brandScroll}
            contentContainerStyle={{ paddingBottom: rp(12), paddingTop: rp(4) }}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            {/* ── Skeleton loading ── */}
            {brandsLoading && (
              <YStack gap={rp(8)}>
                {[1, 0.75, 0.55, 0.35].map((op, i) => (
                  <View key={i} style={[S.brandRow, { opacity: op }]}>
                    <View style={[S.brandAvatar, { backgroundColor: 'rgba(255,255,255,0.06)' }]} />
                    <YStack flex={1} gap={rp(6)}>
                      <View style={{ height: rs(13), width: `${50 + i * 8}%`, borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.07)' }} />
                      <View style={{ height: rs(10), width: '30%', borderRadius: 6, backgroundColor: 'rgba(255,255,255,0.04)' }} />
                    </YStack>
                  </View>
                ))}
              </YStack>
            )}

            {/* ── Brand rows ── */}
            {!brandsLoading && (() => {
              const q = brandSearch.trim().toLowerCase();
              const filtered = q
                ? brandsList.filter(b =>
                    b.name.toLowerCase().includes(q) ||
                    (b.country || '').toLowerCase().includes(q) ||
                    (b.description || '').toLowerCase().includes(q)
                  )
                : brandsList;

              if (filtered.length === 0) {
                return (
                  <YStack alignItems="center" paddingVertical={rp(28)} gap={rp(8)}>
                    <Text style={{ fontSize: rs(40) }}>🔍</Text>
                    <Text color="rgba(255,255,255,0.55)" fontSize={rf(14)} fontWeight="700" textAlign="center">
                      {q ? `No results for "${brandSearch}"` : `No ${selectedDrinkType} brands yet`}
                    </Text>
                    <Text color="rgba(255,255,255,0.3)" fontSize={rf(11.5)} textAlign="center">
                      Type a name in the box below to continue
                    </Text>
                  </YStack>
                );
              }

              return (
                <YStack gap={rp(9)}>
                  {filtered.map((brand) => {
                    const catEmoji = {
                      Beer:'🍺', Wine:'🍷', Whiskey:'🥃', Vodka:'🫙', Rum:'🍹',
                      Gin:'🌿', Tequila:'🌵', Champagne:'🍾', Liqueur:'🍸',
                      Cider:'🍏', Brandy:'🥂', Other:'🍶',
                    }[brand.category] || '🍶';
                    return (
                      <TouchableOpacity
                        key={brand._id}
                        activeOpacity={0.72}
                        onPress={() => handleSelectBrand(brand.name)}
                        style={S.brandRow}
                      >
                        <View style={S.brandAvatar}>
                          {brand.image ? (
                            <Image
                              source={{ uri: brand.image }}
                              style={{ width: '100%', height: '100%', borderRadius: rs(13) }}
                              resizeMode="contain"
                            />
                          ) : (
                            <Text style={{ fontSize: rs(24) }}>{catEmoji}</Text>
                          )}
                        </View>
                        <YStack flex={1} gap={rp(3)}>
                          <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" numberOfLines={1}
                            style={{ fontFamily: F.bold }}>
                            {brand.name}
                          </Text>
                          <XStack alignItems="center" gap={rp(8)}>
                            {brand.country ? (
                              <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)}>
                                📍 {brand.country}
                              </Text>
                            ) : null}
                            {brand.abv != null ? (
                              <View style={S.abvBadge}>
                                <Text color="#FF9F43" fontSize={rf(10)} fontWeight="700">
                                  {brand.abv}% ABV
                                </Text>
                              </View>
                            ) : null}
                          </XStack>
                        </YStack>
                        <View style={S.brandArrow}>
                          <ArrowRight size={rs(13)} color="rgba(255,255,255,0.5)" />
                        </View>
                      </TouchableOpacity>
                    );
                  })}
                </YStack>
              );
            })()}

            {/* ── Divider ── */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), marginVertical: rp(16) }}>
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.07)' }} />
              <Text color="rgba(255,255,255,0.28)" fontSize={rf(10)} fontWeight="700">OR TYPE CUSTOM</Text>
              <View style={{ flex: 1, height: 1, backgroundColor: 'rgba(255,255,255,0.07)' }} />
            </View>

            {/* ── Custom brand input ── */}
            <View style={{ flexDirection: 'row', gap: rp(10) }}>
              <View style={[S.pickerInput, { flex: 1 }]}>
                <RNTextInput
                  placeholder="Type any brand name…"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  style={S.pickerInputText}
                  value={customBrand}
                  onChangeText={setCustomBrand}
                  selectionColor="#FF5C00"
                  returnKeyType="go"
                  onSubmitEditing={() => {
                    if (customBrand.trim()) { handleSelectBrand(customBrand.trim()); setCustomBrand(''); }
                  }}
                />
              </View>
              <TouchableOpacity
                activeOpacity={0.8}
                onPress={() => { if (customBrand.trim()) { handleSelectBrand(customBrand.trim()); setCustomBrand(''); } }}
                style={[S.pickerGoBtn, { backgroundColor: '#FF5C00' }]}
              >
                <Text color="#FFFFFF" fontWeight="800" fontSize={rf(14)}>Go</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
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
  root: { flex: 1, backgroundColor: '#0E0E0E', overflow: 'hidden', maxWidth: '100%', width: '100%' },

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
    backgroundColor: '#111111',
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
    backgroundColor: 'rgba(255,159,67,0.14)',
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
    borderColor: 'rgba(255,159,67,0.16)',
    backgroundColor: 'transparent',
  },
  centerBtnInner: {
    width: rs(66),
    height: rs(66),
    borderRadius: rs(33),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: '#0E0E0E',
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
    backgroundColor: '#111111',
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
    backgroundColor: 'rgba(255,159,67,0.14)',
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
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.14)',
  },
  notifBadge: {
    position: 'absolute', 
    top: -rs(5), 
    right: -rs(5),
    minWidth: rs(20), 
    height: rs(20), 
    borderRadius: rs(10),
    backgroundColor: '#FF5C00', 
    alignItems: 'center', 
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#111111',
    paddingHorizontal: rp(4),
    ...Platform.select({
      ios: {
        shadowColor: '#FF5C00',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.4,
        shadowRadius: 6,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  
  /* Profile Avatar — premium gradient ring */
  profileAvatarOuter: {
    width: rs(46),
    height: rs(46),
    borderRadius: rs(23),
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...Platform.select({
      ios: {
        shadowColor: '#FF5C00',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.45,
        shadowRadius: 10,
      },
      android: { elevation: 8 },
    }),
  },
  profileAvatarRing: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: rs(23),
  },
  profileAvatarInner: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    backgroundColor: '#111111',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileAvatarImage: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
  },
  profileAvatarEmoji: {
    fontSize: rf(20),
  },
  profileAvatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,159,67,0.16)',
  },
  profileBadge: {
    position: 'absolute',
    bottom: -rs(1),
    right: -rs(1),
    width: rs(14),
    height: rs(14),
    borderRadius: rs(7),
    backgroundColor: '#111111',
    borderWidth: 2,
    borderColor: '#111111',
    alignItems: 'center',
    justifyContent: 'center',
  },
  profileBadgeDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#10B981',
  },

  /* ── Top Rated Vendors — premium cards ── */
  trendingChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(7),
    paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.35)',
    marginLeft: rp(8),
  },
  viewAllPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.14)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.28)',
  },
  vendorCardWrap: {
    width: rs(220),
    height: rs(160),
    borderRadius: rs(22),
    position: 'relative',
  },
  vendorCardGlow: {
    position: 'absolute',
    top: 4, left: 4, right: 4, bottom: 4,
    borderRadius: rs(22),
    ...Platform.select({
      ios: {
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.35,
        shadowRadius: 18,
      },
      android: { elevation: 10 },
    }),
  },
  vendorCard: {
    flex: 1,
    borderRadius: rs(22),
    overflow: 'hidden',
    backgroundColor: '#111111',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  vendorTopRow: {
    position: 'absolute',
    top: rp(11),
    left: rp(11),
    right: rp(11),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vendorRankMedal: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(9),
    paddingVertical: rp(4.5),
    borderRadius: 999,
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.3,
        shadowRadius: 6,
      },
      android: { elevation: 5 },
    }),
  },
  vendorRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.45)',
  },
  vendorOpenPill: {
    position: 'absolute',
    top: rp(48),
    left: rp(11),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(8),
    paddingVertical: rp(3.5),
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.4)',
  },
  vendorOpenDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#10B981',
  },
  vendorBody: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: rp(13),
    paddingVertical: rp(13),
  },
  vendorArrowBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 3 },
        shadowOpacity: 0.35,
        shadowRadius: 6,
      },
      android: { elevation: 4 },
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
    backgroundColor: '#1A1A1A',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.14)',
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
    backgroundColor: '#1A1A1A',
    borderRadius: rs(18),
    padding: rp(18),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(255,159,67,0.16)',
    borderLeftColor: '#FF5C00',
    position: 'relative',
    overflow: 'hidden',
  },
  sessionCardGradient: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(255,159,67,0.04)',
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
    backgroundColor: 'rgba(255,159,67,0.14)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(6),
    borderRadius: rs(10),
  },
  livePulse: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#FF5C00',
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
    backgroundColor: '#FF5C00',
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
    backgroundColor: '#FF5C00',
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
    backgroundColor: '#1A1A1A',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.12)',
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
    backgroundColor: '#1A1A1A',
    borderRadius: rs(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.12)',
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
    backgroundColor: 'rgba(255,159,67,0.04)',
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
    backgroundColor: 'rgba(255,159,67,0.14)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(8),
  },

  /* ── Activity Cards - Individual Cards with Gaps ── */
  activityCardsContainer: {
    gap: rp(10),
  },
  activityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(16),
    paddingHorizontal: rp(16),
    backgroundColor: '#1A1A1A',
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.16)',
    position: 'relative',
    overflow: 'hidden',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.15,
        shadowRadius: 8,
      },
      android: {
        elevation: 3,
      },
    }),
  },
  activityCardGlow: {
    position: 'absolute',
    top: -rs(20),
    right: -rs(20),
    width: rs(80),
    height: rs(80),
    borderRadius: rs(40),
    backgroundColor: 'rgba(255,159,67,0.05)',
  },
  activityEmojiLarge: {
    width: rs(52),
    height: rs(52),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,159,67,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.25)',
  },
  activityTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rp(6),
    backgroundColor: 'rgba(255,159,67,0.10)',
    alignSelf: 'flex-start',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
  },
  activityChevronLarge: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  viewAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
    marginTop: rp(14),
    paddingVertical: rp(16),
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
    ...Platform.select({
      ios: {
        shadowColor: '#FF5C00',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 6,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  /* ── Activity List ── */
  activityList: {
    backgroundColor: 'rgba(17,17,17,0.8)',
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
    paddingVertical: rp(40),
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.14)',
  },
  emptyIconWrap: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,159,67,0.16)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Picker Modals - Modern ── */
  pickerOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.72)',
    justifyContent: 'flex-end', alignItems: 'center',
    zIndex: 100,
  },

  /* ── Type Picker Sheet ── */
  typePickerSheet: {
    width: '100%', maxWidth: rs(480),
    backgroundColor: '#111318',
    borderTopLeftRadius: rs(28), borderTopRightRadius: rs(28),
    paddingHorizontal: rp(20), paddingTop: rp(6),
    paddingBottom: safeBottom + rp(24),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)', borderBottomWidth: 0,
  },

  /* ── Type grid ── */
  typeGrid: {
    flexDirection: 'row', flexWrap: 'wrap', gap: rp(10),
  },
  typeCard: {
    width: '30%', flexGrow: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(18), borderWidth: 1.5,
    paddingVertical: rp(14), paddingHorizontal: rp(8),
    alignItems: 'center',
  },
  typeCardIconBg: {
    width: rs(50), height: rs(50), borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center',
  },

  /* ── Brand Picker Sheet — fixed height so ScrollView works ── */
  brandPickerSheet: {
    width: '100%', maxWidth: rs(480),
    height: hp(78),
    backgroundColor: '#111318',
    borderTopLeftRadius: rs(28), borderTopRightRadius: rs(28),
    paddingHorizontal: rp(20), paddingTop: rp(6),
    paddingBottom: safeBottom + rp(16),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)', borderBottomWidth: 0,
  },
  brandCloseBtn: {
    width: rs(36), height: rs(36), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
  },
  brandSearchBox: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: rs(16), borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.1)',
    paddingHorizontal: rp(14), height: rs(48),
    marginBottom: rp(12),
  },
  brandSearchClear: {
    width: rs(22), height: rs(22), borderRadius: rs(11),
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center', justifyContent: 'center',
  },
  brandScroll: {
    flex: 1,
  },
  brandRow: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(16), borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: rp(14), paddingVertical: rp(11),
  },
  brandAvatar: {
    width: rs(48), height: rs(48), borderRadius: rs(14),
    backgroundColor: 'rgba(255,255,255,0.07)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden', flexShrink: 0,
  },
  brandArrow: {
    width: rs(28), height: rs(28), borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center', justifyContent: 'center',
  },
  abvBadge: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(7), borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.22)',
    paddingHorizontal: rp(6), paddingVertical: rp(2),
  },

  /* ── Shared picker inputs ── */
  pickerHandle: { alignItems: 'center', paddingVertical: rp(10), marginBottom: rp(4) },
  pickerHandleBar: {
    width: rs(36), height: rs(4), borderRadius: rs(2),
    backgroundColor: 'rgba(255,255,255,0.15)',
  },
  pickerHeader: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12), marginBottom: rp(10),
  },
  pickerHeaderIcon: {
    width: rs(44), height: rs(44), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.25)',
    alignItems: 'center', justifyContent: 'center',
  },
  selectedTypeBadge: {
    backgroundColor: 'rgba(255,92,0,0.2)', borderRadius: rs(9),
    paddingHorizontal: rp(10), paddingVertical: rp(3),
    borderWidth: 1, borderColor: 'rgba(255,92,0,0.35)',
  },
  pickerInput: {
    backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: rs(14),
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)',
    paddingHorizontal: rp(14), height: rs(52), justifyContent: 'center',
  },
  pickerInputFocused: { borderColor: 'rgba(255,159,67,0.45)', backgroundColor: 'rgba(255,255,255,0.10)' },
  pickerInputText: {
    color: '#FFFFFF', fontSize: rf(14), paddingVertical: rp(8),
    backgroundColor: 'transparent', borderWidth: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  pickerGoBtn: {
    height: rs(52), borderRadius: rs(14), backgroundColor: '#FF5C00',
    paddingHorizontal: rp(24), alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.5, shadowRadius: rs(10), elevation: 6,
  },
});

/* ═══════════════════════════════════════
   ═══  HOME SCREEN STYLES  ═══
   ═══════════════════════════════════════ */
const H = StyleSheet.create({
  // ── Header ──────────────────────────────
  header: {
    paddingHorizontal: rp(20),
    paddingBottom: rp(12),
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  avatarBtn: {
    position: 'relative',
  },
  avatarRing: {
    width: rs(46),
    height: rs(46),
    borderRadius: rs(23),
    padding: 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInner: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    backgroundColor: '#1A1A1A',
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarImg: {
    width: '100%',
    height: '100%',
    borderRadius: rs(21),
  },
  avatarEmoji: {
    fontSize: rf(22),
  },
  avatarFallback: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  onlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: rs(11),
    height: rs(11),
    borderRadius: rs(5.5),
    backgroundColor: '#22C55E',
    borderWidth: 2,
    borderColor: '#0E0E0E',
  },
  greetTag: {
    fontSize: rf(11),
    fontFamily: F.medium,
    color: '#666',
    marginBottom: rp(2),
    letterSpacing: 0.3,
  },
  greetName: {
    fontSize: rf(18),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: -0.3,
  },
  iconsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
  },

  // ── Hero Stats Card (legacy wrappers, heroCard defined at end) ──────────────────────
  heroWrap: {
    marginHorizontal: rp(20),
    marginBottom: rp(16),
    borderRadius: rs(20),
    overflow: 'hidden',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.18,
    shadowRadius: rs(20),
    elevation: 8,
  },
  heroStrip: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: rs(4),
  },
  heroGlow: {
    position: 'absolute',
    top: -rs(40),
    right: -rs(40),
    width: rs(140),
    height: rs(140),
    borderRadius: rs(70),
    backgroundColor: 'rgba(255,159,67,0.05)',
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rp(16),
  },
  heroLivePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: rs(20),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  heroPulse: {
    width: rs(7),
    height: rs(7),
    borderRadius: rs(3.5),
    backgroundColor: '#FF5C00',
  },
  heroLiveText: {
    fontSize: rf(10),
    fontFamily: F.bold,
    color: '#FF5C00',
    letterSpacing: 1.5,
  },
  heroHistBtn: {
    paddingHorizontal: rp(12),
    paddingVertical: rp(5),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },
  heroHistText: {
    fontSize: rf(11),
    fontFamily: F.medium,
    color: '#999',
  },
  heroGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  heroStat: {
    width: '50%',
    paddingRight: rp(8),
    paddingBottom: rp(4),
  },
  heroStatRight: {
    paddingRight: 0,
    paddingLeft: rp(8),
    borderLeftWidth: 1,
    borderLeftColor: 'rgba(255,255,255,0.06)',
  },
  heroStatBottom: {
    paddingBottom: 0,
    paddingTop: rp(14),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  heroStatIcon: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(6),
  },
  heroStatNum: {
    fontSize: rf(22),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: -0.5,
  },
  heroStatLabel: {
    fontSize: rf(11),
    fontFamily: F.regular,
    color: '#666',
    marginTop: rp(2),
  },

  // ── Quick Actions ────────────────────────
  qaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: rp(20),
    marginBottom: rp(20),
    gap: rp(8),
  },
  qaBtn: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: '#111111',
    borderRadius: rs(14),
    paddingVertical: rp(12),
    borderWidth: 1,
    borderColor: '#1E1E1E',
  },
  qaIconCircle: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    marginBottom: rp(6),
  },
  qaEmoji: {
    fontSize: rf(16),
  },
  qaLabel: {
    fontSize: rf(10),
    fontFamily: F.semibold,
    letterSpacing: 0.2,
  },

  // ── Section headers ──────────────────────
  section: {
    marginHorizontal: rp(20),
    marginBottom: rp(20),
  },
  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(12),
  },
  sectionAccent: {
    width: rs(3),
    height: rs(16),
    borderRadius: rs(2),
    backgroundColor: '#FF5C00',
  },
  sectionTitle: {
    fontSize: rf(15),
    fontFamily: F.bold,
    color: '#FFFFFF',
    flex: 1,
    letterSpacing: -0.2,
  },
  hotChip: {
    backgroundColor: 'rgba(255,159,67,0.15)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(3),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.25)',
  },
  hotChipText: {
    fontSize: rf(9),
    fontFamily: F.bold,
    color: '#FF5C00',
    letterSpacing: 1.2,
  },
  viewAllBtn: {
    paddingVertical: rp(3),
    paddingHorizontal: rp(6),
  },
  viewAllText: {
    fontSize: rf(12),
    fontFamily: F.medium,
    color: '#FF5C00',
  },

  // ── Featured Cards ───────────────────────
  featCard: {
    width: rs(140),
    borderRadius: rs(16),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    padding: rp(14),
    marginRight: rp(10),
    position: 'relative',
  },
  featBorderAccent: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: rs(3),
    borderTopLeftRadius: rs(16),
    borderTopRightRadius: rs(16),
  },
  featIconWrap: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(10),
    marginTop: rp(6),
  },
  featTitle: {
    fontSize: rf(13),
    fontFamily: F.bold,
    color: '#FFFFFF',
    marginBottom: rp(4),
    lineHeight: rf(18),
  },
  featSub: {
    fontSize: rf(10),
    fontFamily: F.regular,
    color: '#666',
    marginBottom: rp(10),
  },
  featArrow: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    alignSelf: 'flex-end',
  },

  // ── Vendor Cards ─────────────────────────
  vendorWrap: {
    width: rs(210),
    marginRight: rp(12),
    position: 'relative',
  },
  vendorGlow: {
    position: 'absolute',
    top: rs(10),
    left: rs(10),
    right: rs(10),
    bottom: -rs(4),
    borderRadius: rs(18),
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.2,
    shadowRadius: rs(14),
    elevation: 4,
  },
  vendorCard: {
    backgroundColor: '#111111',
    borderRadius: rs(18),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#1E1E1E',
  },
  vendorTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: rp(12),
    paddingBottom: rp(8),
  },
  vendorRankBadge: {
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: rs(10),
  },
  vendorRankText: {
    fontSize: rf(10),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },
  vendorRatingPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(3),
    backgroundColor: 'rgba(255,255,255,0.07)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(3),
    borderRadius: rs(8),
  },
  vendorRatingText: {
    fontSize: rf(11),
    fontFamily: F.semibold,
    color: '#FBBF24',
  },
  vendorOpenPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    marginHorizontal: rp(12),
    marginBottom: rp(8),
    backgroundColor: 'rgba(34,197,94,0.1)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(3),
    borderRadius: rs(8),
    alignSelf: 'flex-start',
  },
  vendorOpenDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#22C55E',
  },
  vendorOpenText: {
    fontSize: rf(9),
    fontFamily: F.bold,
    color: '#22C55E',
    letterSpacing: 0.8,
  },
  vendorInfo: {
    paddingHorizontal: rp(12),
    paddingBottom: rp(14),
  },
  vendorCategory: {
    fontSize: rf(9),
    fontFamily: F.bold,
    letterSpacing: 1,
    marginBottom: rp(3),
  },
  vendorName: {
    fontSize: rf(14),
    fontFamily: F.bold,
    color: '#FFFFFF',
    marginBottom: rp(6),
    letterSpacing: -0.2,
  },
  vendorMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  vendorMetaText: {
    fontSize: rf(10),
    fontFamily: F.regular,
    color: '#555',
    flex: 1,
  },
  vendorArrow: {
    width: rs(26),
    height: rs(26),
    borderRadius: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Recent Activity ───────────────────────
  actList: {
    gap: 0,
  },
  actRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
  },
  actTimeline: {
    width: rs(20),
    alignItems: 'center',
    marginRight: rp(10),
    paddingTop: rp(2),
  },
  actDot: {
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
    backgroundColor: '#FF5C00',
    borderWidth: 2,
    borderColor: 'rgba(255,159,67,0.3)',
  },
  actLine: {
    width: 1.5,
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    minHeight: rs(28),
    marginTop: rp(4),
  },
  actEmoji: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    backgroundColor: '#1A1A1A',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: rp(10),
    borderWidth: 1,
    borderColor: '#222',
  },
  actText: {
    fontSize: rf(13),
    fontFamily: F.medium,
    color: '#CCCCCC',
    flex: 1,
    lineHeight: rf(18),
  },
  actTimeBadge: {
    backgroundColor: '#111111',
    paddingHorizontal: rp(7),
    paddingVertical: rp(2),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: '#1E1E1E',
    marginLeft: rp(6),
  },
  actTimeText: {
    fontSize: rf(10),
    fontFamily: F.regular,
    color: '#555',
  },
  actChevron: {
    width: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: rp(2),
    marginLeft: rp(4),
  },
  actShowMore: {
    alignItems: 'center',
    paddingVertical: rp(10),
    marginTop: rp(4),
  },
  actShowMoreText: {
    fontSize: rf(12),
    fontFamily: F.medium,
    color: '#FF5C00',
  },

  // ── Empty State ──────────────────────────
  emptyWrap: {
    paddingVertical: rp(6),
  },
  emptyCard: {
    borderRadius: rs(20),
    padding: rp(28),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.12)',
  },
  emptyIconRing: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(32),
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(16),
  },
  emptyTitle: {
    fontSize: rf(17),
    fontFamily: F.bold,
    color: '#FFFFFF',
    marginBottom: rp(6),
  },
  emptySub: {
    fontSize: rf(12),
    fontFamily: F.regular,
    color: '#666',
    textAlign: 'center',
    lineHeight: rf(18),
    marginBottom: rp(20),
    paddingHorizontal: rp(8),
  },
  emptyCtaOuter: {
    borderRadius: rs(14),
    overflow: 'hidden',
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(4) },
    shadowOpacity: 0.3,
    shadowRadius: rs(12),
    elevation: 6,
  },
  emptyCta: {
    paddingHorizontal: rp(28),
    paddingVertical: rp(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCtaText: {
    fontSize: rf(14),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: 0.3,
  },

  // ── Hero Card ──
  heroCard: {
    borderRadius: rs(20),
    padding: rp(20),
    overflow: 'hidden',
    position: 'relative',
  },
  heroOrb1: {
    position: 'absolute', top: -rs(40), right: -rs(20),
    width: rs(160), height: rs(160), borderRadius: rs(80),
    backgroundColor: 'rgba(255,159,67,0.12)',
  },
  heroOrb2: {
    position: 'absolute', bottom: -rs(30), left: -rs(30),
    width: rs(120), height: rs(120), borderRadius: rs(60),
    backgroundColor: 'rgba(255,100,0,0.08)',
  },
  heroBorder: {
    position: 'absolute', top: 0, left: 0, right: 0, bottom: 0,
    borderRadius: rs(20), borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },
  heroStreakBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderRadius: rs(20), paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.25)',
  },
  heroCTA: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: rs(14), paddingHorizontal: rp(18), paddingVertical: rp(14),
    ...Platform.select({
      ios: { shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.45, shadowRadius: 16 },
      android: { elevation: 10 },
    }),
  },
  heroCTAArrow: {
    width: rs(28), height: rs(28), borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.2)', alignItems: 'center', justifyContent: 'center',
  },

  // ── Quick Actions new cards ──
  qaCard: {
    borderRadius: rs(16), padding: rp(16), minHeight: rs(110),
    overflow: 'hidden', position: 'relative',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.2, shadowRadius: 12 },
      android: { elevation: 4 },
    }),
  },
  qaIconWrap: {
    width: rs(46), height: rs(46), borderRadius: rs(14),
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Timeline Activity ──
  timelineDot: {
    width: rs(36), height: rs(36), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  activityItemNew: {
    flex: 1, paddingVertical: rp(2),
  },
});

const newS = StyleSheet.create({
  /* ── Vibe Banner ── */
  vibeBanner: {
    borderRadius: rs(22),
    padding: rp(22),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.2)',
    ...Platform.select({
      ios: { shadowColor: '#A78BFA', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.25, shadowRadius: 20 },
      android: { elevation: 10 },
    }),
  },
  vibeOrb1: {
    position: 'absolute', top: -rs(40), right: -rs(20),
    width: rs(160), height: rs(160), borderRadius: rs(80),
    backgroundColor: 'rgba(167,139,250,0.18)',
  },
  vibeOrb2: {
    position: 'absolute', bottom: -rs(50), left: -rs(30),
    width: rs(130), height: rs(130), borderRadius: rs(65),
    backgroundColor: 'rgba(255,107,53,0.1)',
  },
  vibeBorder: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: rs(22),
    borderWidth: 1,
    borderColor: 'rgba(167,139,250,0.15)',
  },
  vibeDayRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
  },
  vibeDayPill: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(167,139,250,0.14)',
    borderRadius: 999, paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderWidth: 1, borderColor: 'rgba(167,139,250,0.25)',
    gap: rp(6),
  },
  vibePulse: {
    width: rs(6), height: rs(6), borderRadius: rs(3),
    backgroundColor: '#A78BFA',
  },
  streakBadge: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,159,67,0.14)',
    borderRadius: 999, paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
  },
  vibeBtnRow: {
    flexDirection: 'row', gap: rp(10),
  },
  vibeCTA: {
    flex: 1.3, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: rs(48), borderRadius: rs(14), overflow: 'hidden',
    ...Platform.select({
      ios: { shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.4, shadowRadius: 10 },
      android: { elevation: 6 },
    }),
  },
  vibeCTASecondary: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    height: rs(48), borderRadius: rs(14),
    backgroundColor: 'rgba(167,139,250,0.14)',
    borderWidth: 1.5, borderColor: 'rgba(167,139,250,0.3)',
  },

  /* ── Stats Strip ── */
  statPill: {
    width: rs(100), borderRadius: rs(18), padding: rp(16),
    alignItems: 'center',
    borderWidth: 1,
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.15, shadowRadius: 10 },
      android: { elevation: 4 },
    }),
  },
  statPillIcon: {
    width: rs(40), height: rs(40), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
  },

  /* ── Quick Actions List ── */
  qaListItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#161616',
    borderRadius: rs(16), paddingVertical: rp(14), paddingHorizontal: rp(16),
    overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.12, shadowRadius: 6 },
      android: { elevation: 3 },
    }),
  },
  qaListIcon: {
    width: rs(44), height: rs(44), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
  },
  qaListArrow: {
    width: rs(34), height: rs(34), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
  },

  /* ── Explore Feature Cards ── */
  featureCard: {
    width: rs(140), borderRadius: rs(18), padding: rp(16),
    backgroundColor: '#161616',
    overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    minHeight: rs(160),
    position: 'relative',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.18, shadowRadius: 10 },
      android: { elevation: 5 },
    }),
  },
  featureIconWrap: {
    width: rs(50), height: rs(50), borderRadius: rs(15),
    alignItems: 'center', justifyContent: 'center',
  },
  featureCountBadge: {
    position: 'absolute', top: rp(12), right: rp(12),
    minWidth: rs(22), height: rs(22), borderRadius: rs(11),
    alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: rp(6),
  },

  /* ── Recent Sessions ── */
  sessionItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#161616',
    borderRadius: rs(16), paddingVertical: rp(14), paddingHorizontal: rp(16),
    overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.1)',
    ...Platform.select({
      ios: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 6 },
      android: { elevation: 2 },
    }),
  },
  sessionItemIcon: {
    width: rs(44), height: rs(44), borderRadius: rs(13),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.18)',
  },
  sessionItemArrow: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
});
