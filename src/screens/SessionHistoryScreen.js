import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { ActivityIndicator, TouchableOpacity, View, Dimensions, StyleSheet, Animated, Platform, ScrollView } from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Wine, GlassWater, Star, Timer, Calendar,
  ChevronDown, ChevronRight, X, ChevronLeft, Heart,
  Clock, TrendingUp, Flame, BarChart3, Filter,
  MapPin, Palette, FileText,
} from '@tamagui/lucide-icons';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import SessionDetailsScreen from './SessionDetailsScreen';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DRINK_COLORS = { Wine: '#FF9F43', Whiskey: '#FF9F43', Beer: '#FF9F43', Vodka: '#3B82F6', Rum: '#FF9F43', Tequila: '#EF4444', Gin: '#A78BFA', Cocktail: '#FF9F43' };
const DRINK_ICONS = { Wine: Wine, default: GlassWater };

const MOODS = ['', ':(', ':|', ':)', ':D', 'XD'];

/* ── Session Card ── */
function SessionCard({ session: s, index, color, onPress, isFaved, onToggleFav, savingFav }) {
  const slideIn = useRef(new Animated.Value(30)).current;
  const opIn = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(1)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideIn, { toValue: 0, tension: 50, friction: 9, delay: index * 50, useNativeDriver: true }),
      Animated.timing(opIn, { toValue: 1, duration: 300, delay: index * 50, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isFaved) {
      Animated.sequence([
        Animated.spring(heartScale, { toValue: 1.4, tension: 300, friction: 5, useNativeDriver: true }),
        Animated.spring(heartScale, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
      ]).start();
    }
  }, [isFaved]);

  const date = new Date(s.startTime || s.createdAt);
  const now = new Date();
  const isToday = date.toDateString() === now.toDateString();
  const yesterday = new Date(now);
  yesterday.setDate(yesterday.getDate() - 1);
  const isYesterday = date.toDateString() === yesterday.toDateString();
  const dateLabel = isToday ? 'Today' : isYesterday ? 'Yesterday' : `${MONTHS[date.getMonth()]} ${date.getDate()}`;

  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const dur = s.duration || 0;
  const drinkType = s.alcoholType || 'Drink';
  const c = DRINK_COLORS[drinkType] || color;

  return (
    <Animated.View style={{ transform: [{ translateX: slideIn }], opacity: opIn }}>
      <TouchableOpacity activeOpacity={0.6} onPress={onPress}>
        <View style={S.sessionCard}>
          {/* Color accent bar on left */}
          <View style={[S.cardAccent, { backgroundColor: c }]} />

          <View style={S.cardBody}>
            {/* Top row: drink type + time */}
            <View style={S.cardTopRow}>
              <View style={S.cardDrinkBadge}>
                <View style={[S.cardDrinkIcon, { backgroundColor: c + '18' }]}>
                  <GlassWater size={rs(14)} color={c} />
                </View>
                <View>
                  <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="700" style={{ fontFamily: F.bold }}>{s.sessionName || drinkType}</Text>
                  {s.sessionName ? <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>{drinkType}</Text> : null}
                </View>
              </View>
              <View style={S.cardTimeBadge}>
                <Clock size={rs(11)} color="rgba(255,255,255,0.6)" />
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>{time}</Text>
              </View>
            </View>

            {/* Middle row: stats chips */}
            <View style={S.cardChipsRow}>
              <View style={[S.cardChip, { backgroundColor: c + '15' }]}>
                <GlassWater size={rs(12)} color={c} />
                <Text color={c} fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>{s.drinkCount || 0} drinks</Text>
              </View>
              {dur > 0 && (
                <View style={[S.cardChip, { backgroundColor: 'rgba(255,255,255,0.08)' }]}>
                  <Timer size={rs(12)} color="rgba(255,255,255,0.6)" />
                  <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="500" style={{ fontFamily: F.medium }}>{dur}m</Text>
                </View>
              )}
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>{dateLabel}</Text>
            </View>

            {/* Extra details: theme, location, notes, budget */}
            {(s.theme || s.location || s.notes || s.budget > 0) && (
              <View style={S.cardExtras}>
                {s.theme ? (
                  <View style={S.cardExtraRow}>
                    <Palette size={rs(11)} color="#A78BFA" />
                    <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} style={{ fontFamily: F.regular, flex: 1 }} numberOfLines={1}>{s.theme}</Text>
                  </View>
                ) : null}
                {s.location ? (
                  <View style={S.cardExtraRow}>
                    <MapPin size={rs(11)} color="#10B981" />
                    <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} style={{ fontFamily: F.regular, flex: 1 }} numberOfLines={1}>{s.location}</Text>
                  </View>
                ) : null}
                {s.budget > 0 ? (
                  <View style={S.cardExtraRow}>
                    <Text color="#FFB347" fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold, width: rs(11), textAlign: 'center' }}>₹</Text>
                    <Text color="#FFB347" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1 }} numberOfLines={1}>
                      Budget ₹{s.budget}{s.actualSpent > 0 ? ` · spent ₹${s.actualSpent}` : ''}
                    </Text>
                  </View>
                ) : null}
                {s.notes ? (
                  <View style={S.cardExtraRow}>
                    <FileText size={rs(11)} color="#3B82F6" />
                    <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)} style={{ fontFamily: F.regular, flex: 1 }} numberOfLines={1}>{s.notes}</Text>
                  </View>
                ) : null}
              </View>
            )}

            {/* Bottom row: rating + fav */}
            <View style={S.cardBottomRow}>
              {/* Rating stars */}
              <View style={S.cardStars}>
                {s.rating > 0 ? (
                  [1, 2, 3, 4, 5].map(j => (
                    <Star key={j} size={rs(15)} color={j <= s.rating ? '#FF9F43' : 'rgba(255,255,255,0.2)'} fill={j <= s.rating ? '#FF9F43' : 'transparent'} />
                  ))
                ) : (
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>No rating</Text>
                )}
              </View>

              {/* Fav button */}
              <TouchableOpacity
                activeOpacity={0.6}
                onPress={(e) => { e.stopPropagation?.(); onToggleFav(); }}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={S.cardFavBtn}
              >
                {savingFav ? (
                  <ActivityIndicator size={rs(16)} color="#FF9F43" />
                ) : (
                  <Animated.View style={{ transform: [{ scale: heartScale }] }}>
                    <Heart size={rs(18)} color={isFaved ? '#FF9F43' : 'rgba(255,255,255,0.4)'} fill={isFaved ? '#FF9F43' : 'transparent'} />
                  </Animated.View>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ═══ MAIN SCREEN ═══ */
export default function SessionHistoryScreen({ onBack }) {
  const { showToast } = useToast();
  const [sessions, setSessions] = useState([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loading, setLoading] = useState(true);
  const [favedDrinks, setFavedDrinks] = useState({});
  const [savingFavId, setSavingFavId] = useState(null);
  const [selectedSession, setSelectedSession] = useState(null);
  const [filterOpen, setFilterOpen] = useState(false);
  const [filterYear, setFilterYear] = useState(new Date().getFullYear());
  const [filterMonth, setFilterMonth] = useState(null);
  const [activeTab, setActiveTab] = useState('history');

  const filterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(filterAnim, { toValue: filterOpen ? 1 : 0, tension: 80, friction: 12, useNativeDriver: true }).start();
  }, [filterOpen]);

  // Load favorites
  useEffect(() => {
    (async () => {
      try {
        const result = await api.getFavorites('drink');
        const favs = Array.isArray(result) ? result : result?.favorites || [];
        const map = {};
        favs.forEach(f => { if (f.drinkName) map[f.drinkName] = f._id; });
        setFavedDrinks(map);
      } catch (e) { console.warn('[SessionHistory] load drink favorites failed:', e?.message); }
    })();
  }, []);

  const toggleDrinkFav = async (s) => {
    const drinkName = s.alcoholName || s.alcoholType || 'Custom Drink';
    if (savingFavId) return;
    setSavingFavId(s._id);
    try {
      if (favedDrinks[drinkName]) {
        await api.removeFavorite(favedDrinks[drinkName]);
        setFavedDrinks(prev => { const n = { ...prev }; delete n[drinkName]; return n; });
        showToast('Removed from favorites', 'info');
      } else {
        const result = await api.addFavorite({
          type: 'drink', drinkName,
          drinkType: s.alcoholType || 'Other',
          drinkBrand: s.alcoholName || '',
          drinkRating: s.rating || 4,
          drinkNotes: s.notes || `${s.drinkCount || 0} glasses`,
          drinkColor: DRINK_COLORS[s.alcoholType] || '#FF9F43',
        });
        const newFav = result?.favorite || result;
        setFavedDrinks(prev => ({ ...prev, [drinkName]: newFav?._id || 'temp' }));
        showToast('Added to favorites!', 'success');
      }
    } catch { showToast('Failed', 'error'); }
    setSavingFavId(null);
  };

  const loadSessions = useCallback(async (p = 1) => {
    try {
      setLoading(true);
      const result = await api.getSessionHistory(p, 50);
      let list;
      if (Array.isArray(result)) {
        list = result;
      } else if (Array.isArray(result?.sessions)) {
        list = result.sessions;
      } else if (Array.isArray(result?.data)) {
        list = result.data;
      } else {
        list = [];
      }
      console.log('[SessionHistory] Loaded', list.length, 'sessions (page', p, ')');
      if (p === 1) setSessions(list);
      else setSessions(prev => [...prev, ...list]);
      setHasMore(list.length >= 50);
    } catch (e) {
      console.log('[SessionHistory] Error:', e?.message || e);
      if (p === 1) setSessions([]);
    } finally { setLoading(false); }
  }, []);

  useEffect(() => { loadSessions(1); }, [loadSessions]);

  const loadMore = () => {
    if (!loading && hasMore) { const next = page + 1; setPage(next); loadSessions(next); }
  };

  const filteredSessions = useMemo(() => {
    if (filterMonth === null && !filterYear) return sessions;
    return sessions.filter(s => {
      const d = new Date(s.startTime || s.createdAt);
      if (d.getFullYear() !== filterYear) return false;
      if (filterMonth !== null && d.getMonth() !== filterMonth) return false;
      return true;
    });
  }, [sessions, filterYear, filterMonth]);

  // Stats
  const totalDrinks = useMemo(() => filteredSessions.reduce((a, s) => a + (s.drinkCount || 0), 0), [filteredSessions]);
  const totalTime = useMemo(() => filteredSessions.reduce((a, s) => a + (s.duration || 0), 0), [filteredSessions]);
  const avgRating = useMemo(() => {
    const rated = filteredSessions.filter(s => s.rating > 0);
    return rated.length > 0 ? (rated.reduce((a, s) => a + s.rating, 0) / rated.length).toFixed(1) : '0';
  }, [filteredSessions]);

  const groupByMonth = (list) => {
    const groups = {};
    list.forEach(s => {
      const d = new Date(s.startTime || s.createdAt);
      const key = `${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    });
    return Object.entries(groups);
  };

  const grouped = groupByMonth(filteredSessions);
  const colors = ['#FF9F43', '#FF9F43', '#FF9F43', '#3B82F6', '#A78BFA', '#FF9F43'];

  if (selectedSession) {
    return <SessionDetailsScreen session={selectedSession} onBack={() => { setSelectedSession(null); loadSessions(1); }} />;
  }

  const TABS = [
    { key: 'history', label: 'History' },
    { key: 'stats', label: 'Stats' },
    { key: 'calendar', label: 'Calendar' },
  ];

  const isFilterActive = filterMonth !== null;

  return (
    <View style={S.root}>
      <View style={S.root}>
        {/* ── Header ── */}
        <View style={S.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={S.headerCenter}>
          <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" style={{ fontFamily: F.bold }}>Sessions</Text>
          {filteredSessions.length > 0 && !loading && (
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>
              {filteredSessions.length} total
            </Text>
          )}
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={() => setFilterOpen(!filterOpen)} style={[S.filterIconBtn, filterOpen && S.filterIconBtnActive]}>
          {isFilterActive && <View style={S.filterDot} />}
          <Filter size={rs(18)} color={filterOpen ? '#FF9F43' : 'rgba(255,255,255,0.8)'} />
        </TouchableOpacity>
      </View>

      {/* ── Tabs ── */}
      <View style={S.tabContainer}>
        <View style={S.tabRow}>
          {TABS.map(tab => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity key={tab.key} activeOpacity={0.6} onPress={() => setActiveTab(tab.key)} style={{ flex: 1 }}>
                <View style={[S.tab, active && S.tabActive]}>
                  <Text color={active ? '#FFFFFF' : '#8E8EA0'} fontSize={rf(13)} fontWeight={active ? '700' : '500'}
                    style={{ fontFamily: active ? F.semibold : F.medium }}>{tab.label}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* ── Year/Month Filter ── */}
      {filterOpen && (
        <Animated.View style={[S.filterPanel, {
          opacity: filterAnim,
          transform: [{ translateY: filterAnim.interpolate({ inputRange: [0, 1], outputRange: [-10, 0] }) }],
        }]}>
          {/* Year selector */}
          <View style={S.yearRow}>
            <TouchableOpacity onPress={() => { setFilterYear(y => y - 1); setFilterMonth(null); }} style={S.yearArrow}>
              <ChevronLeft size={rs(18)} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
            <View style={S.yearBadge}>
              <Calendar size={rs(14)} color="#FF9F43" />
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" style={{ fontFamily: F.bold }}>{filterYear}</Text>
            </View>
            <TouchableOpacity onPress={() => { setFilterYear(y => y + 1); setFilterMonth(null); }} style={S.yearArrow}>
              <ChevronRight size={rs(18)} color="rgba(255,255,255,0.6)" />
            </TouchableOpacity>
          </View>

          {/* Month grid */}
          <View style={S.monthGrid}>
            <TouchableOpacity onPress={() => setFilterMonth(null)}>
              <View style={[S.monthChip, filterMonth === null && S.monthChipActive]}>
                <Text color={filterMonth === null ? '#FFFFFF' : 'rgba(255,255,255,0.6)'} fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>All</Text>
              </View>
            </TouchableOpacity>
            {MONTHS.map((m, idx) => (
              <TouchableOpacity key={m} onPress={() => setFilterMonth(idx)}>
                <View style={[S.monthChip, filterMonth === idx && S.monthChipActive]}>
                  <Text color={filterMonth === idx ? '#FFFFFF' : 'rgba(255,255,255,0.6)'} fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>{m}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>

          {filterMonth !== null && (
            <TouchableOpacity onPress={() => setFilterMonth(null)} style={{ alignSelf: 'center', marginTop: rp(4) }}>
              <View style={S.clearMonthRow}>
                <X size={rs(12)} color="#FF9F43" />
                <Text color="#FF9F43" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>Clear month filter</Text>
              </View>
            </TouchableOpacity>
          )}
        </Animated.View>
      )}

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: rp(20), paddingTop: rp(16), paddingBottom: rp(40) }}>

        {/* ── Summary Stats Row ── */}
        {!loading && filteredSessions.length > 0 && (
          <View style={S.statsCard}>
            <View style={S.statItem}>
              <View style={[S.statIconWrap, { backgroundColor: 'rgba(255,159,67,0.12)' }]}>
                <BarChart3 size={rs(16)} color="#FF9F43" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="800" style={{ fontFamily: F.bold }}>{filteredSessions.length}</Text>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>Sessions</Text>
            </View>
            <View style={S.statDivider} />
            <View style={S.statItem}>
              <View style={[S.statIconWrap, { backgroundColor: 'rgba(59,130,246,0.12)' }]}>
                <Clock size={rs(16)} color="#3B82F6" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="800" style={{ fontFamily: F.bold }}>{totalTime}m</Text>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>Total Time</Text>
            </View>
            <View style={S.statDivider} />
            <View style={S.statItem}>
              <View style={[S.statIconWrap, { backgroundColor: 'rgba(34,197,94,0.12)' }]}>
                <Flame size={rs(16)} color="#FF9F43" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="800" style={{ fontFamily: F.bold }}>{totalDrinks}</Text>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>Drinks</Text>
            </View>
          </View>
        )}

        {/* ── Content ── */}
        {loading && sessions.length === 0 ? (
          <View style={S.loadingWrap}>
            <View style={S.loadingCircle}>
              <Spinner size="large" color="#FF9F43" />
            </View>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} marginTop={rp(16)} style={{ fontFamily: F.medium }}>Loading sessions...</Text>
          </View>
        ) : filteredSessions.length === 0 ? (
          <View style={S.emptyWrap}>
            <View style={S.emptyIcon}>
              <Timer size={rs(40)} color="rgba(255,255,255,0.4)" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold, marginTop: rp(16) }}>
              {sessions.length > 0 ? 'No sessions found' : 'No sessions yet'}
            </Text>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} textAlign="center" style={{ fontFamily: F.regular, paddingHorizontal: rp(40), marginTop: rp(8) }}>
              {sessions.length > 0 ? 'Try selecting a different time period' : 'Your drinking sessions will appear here'}
            </Text>
            {sessions.length > 0 && filterMonth !== null && (
              <TouchableOpacity onPress={() => setFilterMonth(null)} style={{ marginTop: rp(16) }}>
                <View style={S.clearFilterBtn}>
                  <X size={rs(13)} color="#FFFFFF" />
                  <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>Show all sessions</Text>
                </View>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            {grouped.map(([month, items]) => (
              <View key={month} style={{ marginBottom: rp(24) }}>
                {/* Month header */}
                <View style={S.monthHeader}>
                  <View style={S.monthHeaderLine} />
                  <View style={S.monthHeaderLabel}>
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" letterSpacing={0.5}
                      style={{ fontFamily: F.bold, textTransform: 'uppercase' }}>{month}</Text>
                    <View style={S.monthCountBadge}>
                      <Text color="#FF9F43" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.bold }}>{items.length}</Text>
                    </View>
                  </View>
                  <View style={S.monthHeaderLine} />
                </View>

                {/* Session cards */}
                <View style={{ gap: rp(12) }}>
                  {items.map((s, i) => (
                    <SessionCard
                      key={s._id || i} session={s} index={i}
                      color={colors[i % colors.length]}
                      onPress={() => setSelectedSession(s)}
                      isFaved={!!favedDrinks[s.alcoholName || s.alcoholType]}
                      onToggleFav={() => toggleDrinkFav(s)}
                      savingFav={savingFavId === s._id}
                    />
                  ))}
                </View>
              </View>
            ))}

            {/* Load more */}
            {hasMore && (
              <TouchableOpacity activeOpacity={0.6} onPress={loadMore} disabled={loading}>
                <View style={S.loadMoreBtn}>
                  {loading ? <Spinner size="small" color="#FF9F43" /> : (
                    <>
                      <View style={S.loadMoreIconWrap}>
                        <ChevronDown size={rs(14)} color="#FF9F43" />
                      </View>
                      <Text color="#FF9F43" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>Load more sessions</Text>
                    </>
                  )}
                </View>
              </TouchableOpacity>
            )}
          </>
        )}
      </ScrollView>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
    paddingTop: safeTop,
  },

  /* Header - Minimalistic */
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
  headerCenter: {
    flex: 1,
    gap: rp(2),
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterIconBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterIconBtnActive: {
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },
  filterDot: {
    position: 'absolute',
    top: rp(6),
    right: rp(6),
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#FF9F43',
    zIndex: 1,
  },

  /* Tabs - Minimalistic */
  tabContainer: {
    backgroundColor: '#1A1D29',
    paddingVertical: rp(12),
    paddingHorizontal: rp(20),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  tabRow: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(12),
    padding: rp(2),
  },
  tab: {
    paddingVertical: rp(10),
    alignItems: 'center',
    borderRadius: rs(10),
  },
  tabActive: {
    backgroundColor: 'rgba(255,159,67,0.15)',
  },

  /* Filter Panel - Minimalistic */
  filterPanel: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginHorizontal: rp(20),
    marginTop: rp(12),
    borderRadius: rs(16),
    paddingHorizontal: rp(16),
    paddingVertical: rp(16),
    gap: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(16),
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  yearArrow: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.05)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(6),
    justifyContent: 'center',
  },
  monthChip: {
    width: wp(16),
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(8),
    borderRadius: rs(8),
    backgroundColor: 'rgba(255,255,255,0.05)',
  },
  monthChipActive: {
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },
  clearMonthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },

  /* Stats Card - Minimalistic */
  statsCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    paddingVertical: rp(20),
    marginBottom: rp(20),
    alignItems: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    gap: rp(4),
  },
  statIconWrap: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(4),
  },
  statDivider: {
    width: 1,
    height: rs(40),
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  /* Session Card - Minimalistic */
  sessionCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    flexDirection: 'row',
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardAccent: {
    width: rs(3),
  },
  cardBody: {
    flex: 1,
    padding: rp(16),
    gap: rp(10),
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  cardDrinkBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  cardDrinkIcon: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTimeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
  },
  cardChipsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    flexWrap: 'wrap',
  },
  cardChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(8),
  },
  cardBarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
  },
  cardBarDot: {
    width: rs(4),
    height: rs(4),
    borderRadius: rs(2),
    backgroundColor: '#FF9F43',
  },
  cardExtras: {
    marginTop: rp(6),
    gap: rp(4),
    paddingTop: rp(6),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  cardExtraRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
  },
  cardBottomRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: rp(4),
  },
  cardStars: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(3),
  },
  cardFavBtn: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Month Header - Minimalistic */
  monthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(14),
    gap: rp(10),
  },
  monthHeaderLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },
  monthHeaderLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  monthCountBadge: {
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(2),
    borderRadius: rs(6),
  },

  /* Loading - Minimalistic */
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: rp(80),
  },
  loadingCircle: {
    width: rs(60),
    height: rs(60),
    borderRadius: rs(30),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Empty - Minimalistic */
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: rp(60),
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
  clearFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderRadius: rs(12),
    paddingHorizontal: rp(20),
    paddingVertical: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.3)',
  },

  /* Load More - Minimalistic */
  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    height: rs(48),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.03)',
    marginTop: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  loadMoreIconWrap: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(8),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
