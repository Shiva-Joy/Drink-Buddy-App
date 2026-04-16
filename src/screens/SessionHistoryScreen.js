import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import { TouchableOpacity, View, StyleSheet, Animated, ScrollView } from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Wine, GlassWater, Star, Timer, Calendar,
  ChevronDown, ChevronRight, X, ChevronLeft, Heart,
  Clock, Flame, BarChart3, Filter,
  MapPin, Palette, FileText,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import SessionDetailsScreen from './SessionDetailsScreen';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

// Drink type → accent color (for the left bar)
const DRINK_COLORS = {
  Wine: '#C084FC', Whiskey: '#D97706', Beer: '#FBBF24',
  Vodka: '#3B82F6', Rum: '#A16207', Tequila: '#EF4444',
  Gin: '#A78BFA', Cocktail: '#EC4899',
};

function getColor(drinkType) {
  return DRINK_COLORS[drinkType] || '#C084FC';
}

function timeAgo(date) {
  const now = new Date();
  const diff = now - date;
  const mins = Math.floor(diff / 60000);
  const hrs = Math.floor(mins / 60);
  const days = Math.floor(hrs / 24);
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  if (hrs < 24) return `${hrs}h ago`;
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return null;
}

/* ═══════════════════════════════════════
   SESSION CARD — minimalistic, creative
   ═══════════════════════════════════════ */
function SessionCard({ session: s, index, onPress, isFaved, onToggleFav, savingFav }) {
  const slideIn = useRef(new Animated.Value(20)).current;
  const opIn = useRef(new Animated.Value(0)).current;
  const heartA = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideIn, { toValue: 0, tension: 50, friction: 9, delay: index * 40, useNativeDriver: true }),
      Animated.timing(opIn, { toValue: 1, duration: 350, delay: index * 40, useNativeDriver: true }),
    ]).start();
  }, []);

  useEffect(() => {
    if (isFaved) {
      Animated.sequence([
        Animated.spring(heartA, { toValue: 1.4, tension: 300, friction: 5, useNativeDriver: true }),
        Animated.spring(heartA, { toValue: 1, tension: 200, friction: 8, useNativeDriver: true }),
      ]).start();
    }
  }, [isFaved]);

  const date = new Date(s.startTime || s.createdAt);
  const time = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });
  const ago = timeAgo(date);
  const drinkType = s.alcoholType || 'Drink';
  const c = getColor(drinkType);
  const dur = s.duration || 0;
  const dh = Math.floor(dur / 60);
  const dm = dur % 60;
  const durText = dh > 0 ? `${dh}h ${dm}m` : `${dm}m`;
  const title = s.sessionName || `${drinkType} Session`;

  // Extras to show inline
  const hasExtras = s.theme || s.location || s.notes || s.budget > 0;

  return (
    <Animated.View style={{ transform: [{ translateY: slideIn }], opacity: opIn }}>
      <TouchableOpacity activeOpacity={0.88} onPress={onPress}>
        <View style={S.card}>

          {/* ── Top section: drink icon + title + fav ── */}
          <View style={S.cardTop}>
            <View style={[S.drinkIcon, { backgroundColor: `${c}18` }]}>
              <GlassWater size={rs(18)} color={c} />
            </View>
            <View style={{ flex: 1 }}>
              <Text color="#FFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }} numberOfLines={1}>{title}</Text>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                {drinkType} · {time}{ago ? ` · ${ago}` : ''}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.7}
              onPress={(e) => { e.stopPropagation?.(); onToggleFav(); }}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            >
              {savingFav ? (
                <Spinner size="small" color="#C084FC" />
              ) : (
                <Animated.View style={{ transform: [{ scale: heartA }] }}>
                  <Heart size={rs(18)} color={isFaved ? '#C084FC' : 'rgba(255,255,255,0.25)'} fill={isFaved ? '#C084FC' : 'transparent'} />
                </Animated.View>
              )}
            </TouchableOpacity>
          </View>

          {/* ── Stats row: large numbers with colored accents ── */}
          <View style={S.cardStatsRow}>
            <View style={S.cardStatItem}>
              <Text color={c} fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{s.drinkCount || 0}</Text>
              <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5 }}>DRINKS</Text>
            </View>
            {dur > 0 && (
              <>
                <View style={S.cardStatDivider} />
                <View style={S.cardStatItem}>
                  <Text color="#6EE7B7" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{durText}</Text>
                  <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5 }}>DURATION</Text>
                </View>
              </>
            )}
            {s.rating > 0 && (
              <>
                <View style={S.cardStatDivider} />
                <View style={S.cardStatItem}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(3) }}>
                    <Star size={rs(14)} color="#D8B4FE" fill="#D8B4FE" />
                    <Text color="#D8B4FE" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{s.rating}</Text>
                  </View>
                  <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5 }}>RATING</Text>
                </View>
              </>
            )}
            {s.budget > 0 && (
              <>
                <View style={S.cardStatDivider} />
                <View style={S.cardStatItem}>
                  <Text color="#D8B4FE" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.extrabold }}>₹{s.budget}</Text>
                  <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5 }}>BUDGET</Text>
                </View>
              </>
            )}
          </View>

          {/* ── Bottom row: extras as tags ── */}
          {hasExtras && (
            <View style={S.cardTagsRow}>
              {s.theme ? (
                <View style={[S.cardTag, { backgroundColor: 'rgba(167,139,250,0.1)', borderColor: 'rgba(167,139,250,0.25)' }]}>
                  <Palette size={rs(10)} color="#A78BFA" />
                  <Text color="#A78BFA" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }} numberOfLines={1}>{s.theme}</Text>
                </View>
              ) : null}
              {s.location ? (
                <View style={[S.cardTag, { backgroundColor: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.25)' }]}>
                  <MapPin size={rs(10)} color="#10B981" />
                  <Text color="#10B981" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }} numberOfLines={1}>{s.location}</Text>
                </View>
              ) : null}
              {s.notes ? (
                <View style={[S.cardTag, { backgroundColor: 'rgba(59,130,246,0.08)', borderColor: 'rgba(59,130,246,0.2)' }]}>
                  <FileText size={rs(10)} color="#3B82F6" />
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} style={{ fontFamily: F.regular, fontStyle: 'italic' }} numberOfLines={1}>{s.notes}</Text>
                </View>
              ) : null}
            </View>
          )}

          {/* Bottom accent bar */}
          <View style={[S.cardBottomBar, { backgroundColor: c }]} />
        </View>
      </TouchableOpacity>
    </Animated.View>
  );
}

/* ═══════════════════════════════════════
   MAIN SCREEN
   ═══════════════════════════════════════ */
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

  const filterAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(filterAnim, { toValue: filterOpen ? 1 : 0, tension: 80, friction: 12, useNativeDriver: false }).start();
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
      } catch (e) {
        if (__DEV__) console.warn('[SessionHistory] favs load failed:', e?.message);
      }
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
          drinkColor: getColor(s.alcoholType),
        });
        const newFav = result?.favorite || result;
        setFavedDrinks(prev => ({ ...prev, [drinkName]: newFav?._id || 'temp' }));
        showToast('Added to favorites!', 'success');
      }
    } catch {
      showToast('Failed', 'error');
    }
    setSavingFavId(null);
  };

  const loadSessions = useCallback(async (p = 1) => {
    try {
      setLoading(true);
      const result = await api.getSessionHistory(p, 50);
      const list = Array.isArray(result)
        ? result
        : Array.isArray(result?.sessions)
          ? result.sessions
          : Array.isArray(result?.data)
            ? result.data
            : [];
      if (p === 1) setSessions(list);
      else setSessions(prev => [...prev, ...list]);
      setHasMore(list.length >= 50);
    } catch (e) {
      if (__DEV__) console.warn('[SessionHistory] load error:', e?.message);
      if (p === 1) setSessions([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadSessions(1); }, [loadSessions]);

  const loadMore = () => {
    if (!loading && hasMore) {
      const next = page + 1;
      setPage(next);
      loadSessions(next);
    }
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

  // Stats summary
  const totalDrinks = useMemo(() => filteredSessions.reduce((a, s) => a + (s.drinkCount || 0), 0), [filteredSessions]);
  const totalTime = useMemo(() => filteredSessions.reduce((a, s) => a + (s.duration || 0), 0), [filteredSessions]);
  const totalSpent = useMemo(() => filteredSessions.reduce((a, s) => a + (s.budget || 0), 0), [filteredSessions]);
  const avgRating = useMemo(() => {
    const rated = filteredSessions.filter(s => s.rating > 0);
    return rated.length > 0 ? (rated.reduce((a, s) => a + s.rating, 0) / rated.length).toFixed(1) : null;
  }, [filteredSessions]);

  // Group by month
  const grouped = useMemo(() => {
    const groups = {};
    filteredSessions.forEach(s => {
      const d = new Date(s.startTime || s.createdAt);
      const key = `${FULL_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
      if (!groups[key]) groups[key] = [];
      groups[key].push(s);
    });
    return Object.entries(groups);
  }, [filteredSessions]);

  // ─── If a session is selected, render the details screen ───
  if (selectedSession) {
    return (
      <SessionDetailsScreen
        session={selectedSession}
        onBack={() => { setSelectedSession(null); loadSessions(1); }}
      />
    );
  }

  const isFilterActive = filterMonth !== null;
  const filterPanelHeight = filterAnim.interpolate({ inputRange: [0, 1], outputRange: [0, rs(180)] });

  // ── Format total time in hours ──
  const tHours = Math.floor(totalTime / 60);
  const tMins = totalTime % 60;
  const totalTimeText = tHours > 0 ? `${tHours}h ${tMins}m` : `${tMins}m`;

  return (
    <View style={S.root}>
      <LinearGradient colors={['#231A38', '#1E1630', '#100A18']} style={StyleSheet.absoluteFill} />

      {/* ─── Header ─── */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="800" style={{ fontFamily: F.bold }}>
            Sessions
          </Text>
          {!loading && filteredSessions.length > 0 && (
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>
              {filteredSessions.length} {filteredSessions.length === 1 ? 'session' : 'sessions'}
              {isFilterActive ? ' · filtered' : ''}
            </Text>
          )}
        </View>
        <TouchableOpacity activeOpacity={0.7} onPress={() => setFilterOpen(!filterOpen)} style={[S.filterBtn, filterOpen && S.filterBtnActive]}>
          {isFilterActive && <View style={S.filterDot} />}
          <Filter size={rs(17)} color={filterOpen || isFilterActive ? '#C084FC' : 'rgba(255,255,255,0.7)'} />
        </TouchableOpacity>
      </View>

      {/* ─── Filter Panel (animated) ─── */}
      <Animated.View style={[S.filterPanel, { height: filterPanelHeight, opacity: filterAnim }]}>
        <View style={S.yearRow}>
          <TouchableOpacity onPress={() => { setFilterYear(y => y - 1); setFilterMonth(null); }} style={S.yearArrow}>
            <ChevronLeft size={rs(18)} color="rgba(255,255,255,0.6)" />
          </TouchableOpacity>
          <View style={S.yearBadge}>
            <Calendar size={rs(13)} color="#C084FC" />
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="800" style={{ fontFamily: F.bold }}>{filterYear}</Text>
          </View>
          <TouchableOpacity onPress={() => { setFilterYear(y => y + 1); setFilterMonth(null); }} style={S.yearArrow}>
            <ChevronRight size={rs(18)} color="rgba(255,255,255,0.6)" />
          </TouchableOpacity>
        </View>

        <View style={S.monthGrid}>
          <TouchableOpacity onPress={() => setFilterMonth(null)}>
            <View style={[S.monthChip, filterMonth === null && S.monthChipActive]}>
              <Text color={filterMonth === null ? '#C084FC' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={filterMonth === null ? '800' : '600'} style={{ fontFamily: filterMonth === null ? F.bold : F.medium }}>
                All
              </Text>
            </View>
          </TouchableOpacity>
          {MONTHS.map((m, idx) => (
            <TouchableOpacity key={m} onPress={() => setFilterMonth(idx)}>
              <View style={[S.monthChip, filterMonth === idx && S.monthChipActive]}>
                <Text color={filterMonth === idx ? '#C084FC' : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={filterMonth === idx ? '800' : '600'} style={{ fontFamily: filterMonth === idx ? F.bold : F.medium }}>
                  {m}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </Animated.View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={S.scrollContent}>
        {/* ─── Summary stats — minimal pill row ─── */}
        {!loading && filteredSessions.length > 0 && (
          <View style={S.statsRow}>
            <View style={S.statTile}>
              <View style={[S.statIcon, { backgroundColor: 'rgba(192,132,252,0.12)' }]}>
                <BarChart3 size={rs(15)} color="#C084FC" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                {filteredSessions.length}
              </Text>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2), letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Sessions
              </Text>
            </View>

            <View style={S.statTile}>
              <View style={[S.statIcon, { backgroundColor: 'rgba(59,130,246,0.12)' }]}>
                <Flame size={rs(15)} color="#3B82F6" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                {totalDrinks}
              </Text>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2), letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Drinks
              </Text>
            </View>

            <View style={S.statTile}>
              <View style={[S.statIcon, { backgroundColor: 'rgba(16,185,129,0.12)' }]}>
                <Clock size={rs(15)} color="#10B981" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                {totalTimeText}
              </Text>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2), letterSpacing: 0.8, textTransform: 'uppercase' }}>
                Total
              </Text>
            </View>

            {totalSpent > 0 && (
              <View style={S.statTile}>
                <View style={[S.statIcon, { backgroundColor: 'rgba(216,180,254,0.12)' }]}>
                  <Text color="#D8B4FE" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>₹</Text>
                </View>
                <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                  {totalSpent >= 1000 ? `${(totalSpent / 1000).toFixed(1)}k` : totalSpent}
                </Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(2), letterSpacing: 0.8, textTransform: 'uppercase' }}>
                  Spent
                </Text>
              </View>
            )}
          </View>
        )}

        {/* ─── Loading / Empty / Content ─── */}
        {loading && sessions.length === 0 ? (
          <View style={S.loadingWrap}>
            <Spinner size="large" color="#C084FC" />
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} style={{ fontFamily: F.medium, marginTop: rp(14) }}>
              Loading your sessions...
            </Text>
          </View>
        ) : filteredSessions.length === 0 ? (
          <View style={S.emptyWrap}>
            <View style={S.emptyIcon}>
              <Wine size={rs(40)} color="rgba(192,132,252,0.6)" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="800" style={{ fontFamily: F.bold, marginTop: rp(20) }}>
              {sessions.length > 0 ? 'No sessions found' : 'No sessions yet'}
            </Text>
            <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, paddingHorizontal: rp(40), marginTop: rp(8), textAlign: 'center', lineHeight: rf(20) }}>
              {sessions.length > 0
                ? 'Try a different month or year filter.'
                : 'Start tracking your drinking sessions and they\'ll appear here.'}
            </Text>
            {sessions.length > 0 && filterMonth !== null && (
              <TouchableOpacity onPress={() => setFilterMonth(null)} style={S.clearBtn}>
                <X size={rs(13)} color="#C084FC" />
                <Text color="#C084FC" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  Clear filter
                </Text>
              </TouchableOpacity>
            )}
          </View>
        ) : (
          <>
            {grouped.map(([month, items]) => (
              <View key={month} style={{ marginBottom: rp(20) }}>
                {/* Month header — minimal divider style */}
                <View style={S.monthHeaderRow}>
                  <View style={S.monthHeaderLine} />
                  <View style={S.monthHeaderLabel}>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1.5, textTransform: 'uppercase' }}>
                      {month}
                    </Text>
                    <View style={S.monthCountBadge}>
                      <Text color="#C084FC" fontSize={rf(10)} fontWeight="900" style={{ fontFamily: F.bold }}>
                        {items.length}
                      </Text>
                    </View>
                  </View>
                  <View style={S.monthHeaderLine} />
                </View>

                {/* Cards */}
                <View style={{ gap: rp(10) }}>
                  {items.map((s, i) => (
                    <SessionCard
                      key={s._id || i}
                      session={s}
                      index={i}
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
              <TouchableOpacity activeOpacity={0.7} onPress={loadMore} disabled={loading} style={S.loadMoreBtn}>
                {loading ? (
                  <Spinner size="small" color="#C084FC" />
                ) : (
                  <>
                    <ChevronDown size={rs(14)} color="#C084FC" />
                    <Text color="#C084FC" fontSize={rf(12)} fontWeight="800" style={{ fontFamily: F.bold }}>
                      Load more
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </>
        )}

        <View style={{ height: rp(40) }} />
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1028' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: safeTop + rp(8),
    paddingHorizontal: rp(20),
    paddingBottom: rp(12),
    gap: rp(12),
  },
  backBtn: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(13),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtn: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(13),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  filterBtnActive: {
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderColor: 'rgba(192,132,252,0.3)',
  },
  filterDot: {
    position: 'absolute',
    top: rs(8),
    right: rs(8),
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#C084FC',
    borderWidth: 1.5,
    borderColor: '#1A1028',
    zIndex: 2,
  },

  // Filter panel
  filterPanel: {
    overflow: 'hidden',
    paddingHorizontal: rp(20),
  },
  yearRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: rp(8),
  },
  yearArrow: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  yearBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.1)',
    paddingHorizontal: rp(16),
    paddingVertical: rp(8),
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.25)',
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(6),
    justifyContent: 'center',
    paddingTop: rp(8),
  },
  monthChip: {
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  monthChipActive: {
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderColor: 'rgba(192,132,252,0.4)',
  },

  scrollContent: {
    paddingHorizontal: rp(20),
    paddingTop: rp(8),
  },

  // Stats summary
  statsRow: {
    flexDirection: 'row',
    gap: rp(10),
    marginBottom: rp(20),
  },
  statTile: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
  },
  statIcon: {
    width: rs(34),
    height: rs(34),
    borderRadius: rs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Loading / Empty
  loadingWrap: {
    alignItems: 'center',
    paddingVertical: rp(80),
  },
  emptyWrap: {
    alignItems: 'center',
    paddingVertical: rp(60),
  },
  emptyIcon: {
    width: rs(96),
    height: rs(96),
    borderRadius: rs(48),
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderWidth: 2,
    borderColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  clearBtn: {
    marginTop: rp(20),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(192,132,252,0.12)',
    paddingHorizontal: rp(16),
    paddingVertical: rp(10),
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.3)',
  },

  // Month group header
  monthHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginBottom: rp(12),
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
    backgroundColor: 'rgba(192,132,252,0.12)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(2),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.25)',
    minWidth: rs(22),
    alignItems: 'center',
  },

  // ── SESSION CARD — premium design ──
  card: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(18),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  cardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    padding: rp(16),
    paddingBottom: rp(12),
  },
  drinkIcon: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(13),
    alignItems: 'center',
    justifyContent: 'center',
  },

  cardStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(12),
    marginHorizontal: rp(12),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.025)',
  },
  cardStatItem: {
    flex: 1,
    alignItems: 'center',
  },
  cardStatDivider: {
    width: 1,
    height: rs(28),
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  cardTagsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(6),
    paddingHorizontal: rp(16),
    paddingTop: rp(12),
  },
  cardTag: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
    borderWidth: 1,
  },

  cardBottomBar: {
    height: rs(3),
    marginTop: rp(14),
  },

  loadMoreBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
    paddingVertical: rp(14),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
    marginTop: rp(8),
  },
});
