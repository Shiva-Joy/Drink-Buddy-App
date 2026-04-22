import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { TouchableOpacity, Platform, View, ScrollView, Image, StyleSheet, TextInput, RefreshControl, ActivityIndicator } from 'react-native';
import { Text, Spinner } from 'tamagui';
import { MapPin, Flame, Star, Wine, UtensilsCrossed, ChevronRight, Beer, Martini, Coffee, Grape, Heart, Search, SlidersHorizontal, X as XIcon, Navigation } from '@tamagui/lucide-icons';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { getCurrentLocation, FALLBACK_LOCATION } from '../utils/location';
import { fetchNearbyPlaces } from '../services/places';
import VegIcon from '../components/VegIcon';

const ICON_MAP = {
  'Wine Bar': Wine, 'Whiskey Bar': Grape, 'Rooftop Bar': Martini,
  'Restaurant': UtensilsCrossed, 'Craft Beer': Beer, 'Bar & Grill': UtensilsCrossed,
  'Cocktail Bar': Martini, 'Cafe': Coffee, 'Premium Lounge': Wine,
};

const ACCENT = [
  { c: '#FF9F43', bg: 'rgba(255,159,67,0.12)', ring: 'rgba(255,159,67,0.25)' },
  { c: '#E67A30', bg: 'rgba(230,122,48,0.12)', ring: 'rgba(230,122,48,0.25)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.12)', ring: 'rgba(59,130,246,0.25)' },
  { c: '#FF9F43', bg: 'rgba(34,197,94,0.12)', ring: 'rgba(34,197,94,0.25)' },
  { c: '#FFB347', bg: 'rgba(255,179,71,0.12)', ring: 'rgba(255,179,71,0.25)' },
];

const TAG_LABELS = {
  'Wine Bar': ['Wine', 'Lounge'],
  'Whiskey Bar': ['Whiskey', 'Craft'],
  'Rooftop Bar': ['Rooftop', 'Views'],
  'Restaurant': ['Food', 'Dining'],
  'Craft Beer': ['Craft Beer', 'Tap'],
  'Bar & Grill': ['Food', 'Live Music'],
  'Cocktail Bar': ['Cocktails', 'Mixology'],
  'Cafe': ['Coffee', 'Chill'],
  'Premium Lounge': ['Premium', 'VIP'],
};

/* --- Section Divider - Modern Minimalistic --- */
function SectionDivider({ label, icon }) {
  return (
    <View style={S.sectionDivider}>
      <View style={S.sectionDividerLine} />
      <View style={S.sectionDividerLabel}>
        {icon}
        <Text color="#FF9F43" fontSize={rf(11)} fontWeight="700"
          letterSpacing={1} style={{ fontFamily: F.bold, textTransform: 'uppercase' }}>{label}</Text>
      </View>
      <View style={S.sectionDividerLine} />
    </View>
  );
}

/* --- Bar Card — Real OSM data only (no fake ratings/prices) --- */
function BarCard({ item, index, onPress, isFav, onToggleFav, savingFav }) {
  const a = ACCENT[index % ACCENT.length];
  const IC = ICON_MAP[item.type] || Wine;
  const isOpen = item.isOpen || item.status === 'Open';
  const hasStatus = item.hasStatusInfo || item.status === 'Open' || item.status === 'Closed';

  // Build amenity badges from REAL OSM tags
  const amenityBadges = [];
  if (item.amenities?.wifi) amenityBadges.push({ label: 'Wi-Fi', color: '#3B82F6' });
  if (item.amenities?.delivery) amenityBadges.push({ label: 'Delivery', color: '#FF9F43' });
  if (item.amenities?.takeaway) amenityBadges.push({ label: 'Takeaway', color: '#FB923C' });
  if (item.amenities?.outdoorSeating) amenityBadges.push({ label: 'Outdoor', color: '#22C55E' });
  if (item.amenities?.vegetarian) amenityBadges.push({ label: 'Veg', color: '#22C55E' });
  if (item.amenities?.acceptsCards) amenityBadges.push({ label: 'Cards', color: '#A78BFA' });

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={{ width: '100%' }}>
      <View style={S.barItem}>
        {/* Image */}
        <View style={S.cardImageWrap}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={S.cardImage} resizeMode="cover" />
          ) : (
            <View style={[S.cardImagePlaceholder, { backgroundColor: `${a.c}08` }]}>
              <View style={[S.cardPlaceholderIcon, { backgroundColor: `${a.c}20` }]}>
                <IC size={rs(32)} color={a.c} />
              </View>
            </View>
          )}

          {item.image && <View style={[S.cardImageOverlay, { backgroundColor: 'rgba(0,0,0,0.4)' }]} />}

          {/* Status badge — only shown when we have REAL opening_hours data */}
          {hasStatus && (
            <View style={[S.statusBadgeOverlay, { backgroundColor: isOpen ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)' }]}>
              <View style={S.statusDot} />
              <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold }}>
                {isOpen ? 'Open' : 'Closed'}
              </Text>
            </View>
          )}

          {/* Category badge top-left */}
          <View style={[S.statusBadgeOverlay, { backgroundColor: 'rgba(0,0,0,0.55)', right: 'auto', left: rp(12), top: rp(12) }]}>
            <IC size={rs(10)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold }}>
              {item.type}
            </Text>
          </View>

          {/* Heart button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={(e) => { e.stopPropagation?.(); onToggleFav?.(item); }}
            style={[S.cardHeart, isFav && S.cardHeartActive, { top: rp(54) }]}
          >
            {savingFav ? <Spinner size="small" color="#fff" /> : <Heart size={rs(16)} color="#fff" fill={isFav ? '#fff' : 'transparent'} />}
          </TouchableOpacity>

          {/* Veg/Non-Veg indicator on image — bottom-left corner */}
          {item.dietTag && item.image && (
            <View style={{ position: 'absolute', left: rp(12), bottom: rp(48), backgroundColor: 'rgba(255,255,255,0.95)', paddingHorizontal: rp(5), paddingVertical: rp(3), borderRadius: 4 }}>
              <VegIcon dietTag={item.dietTag} size={rs(12)} />
            </View>
          )}

          {/* Name + distance overlay */}
          {item.image && (
            <View style={S.cardImageTextOverlay}>
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
                style={{ fontFamily: F.bold, flex: 1, marginRight: rp(8) }}>{item.name}</Text>
              {item.distance && (
                <View style={S.distancePill}>
                  <MapPin size={rs(9)} color="#FFFFFF" />
                  <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>{item.distance}</Text>
                </View>
              )}
            </View>
          )}
        </View>

        {/* Info below image */}
        <View style={S.barBody}>
          {!item.image && (
            <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
              style={{ fontFamily: F.bold, marginBottom: rp(6) }}>{item.name}</Text>
          )}

          {/* Row 1: distance (always) + cuisine (if available) */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), flexWrap: 'wrap' }}>
            {item.distance && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                <MapPin size={rs(11)} color="#FF9F43" />
                <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{item.distance}</Text>
              </View>
            )}
            {item.cuisineLabel && (
              <>
                <View style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: 'rgba(255,255,255,0.3)' }} />
                <Text color="rgba(255,255,255,0.65)" fontSize={rf(11.5)} numberOfLines={1} style={{ fontFamily: F.regular, flex: 1 }}>
                  {item.cuisineLabel}
                </Text>
              </>
            )}
          </View>

          {/* Row 2: Address (if real) */}
          {item.shortAddress && (
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} numberOfLines={1}
              style={{ fontFamily: F.regular, marginTop: rp(6) }}>
              {item.shortAddress}
            </Text>
          )}

          {/* Row 3: Real amenity badges */}
          {amenityBadges.length > 0 && (
            <View style={{ flexDirection: 'row', gap: rp(5), marginTop: rp(8), flexWrap: 'wrap' }}>
              {amenityBadges.slice(0, 4).map((b) => (
                <View key={b.label} style={[S.tag, { backgroundColor: `${b.color}12`, borderColor: `${b.color}25` }]}>
                  <Text color={b.color} fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>{b.label}</Text>
                </View>
              ))}
            </View>
          )}
        </View>
        <View style={S.barDivider} />
      </View>
    </TouchableOpacity>
  );
}

/* --- Skeleton Loader Card --- */
function SkeletonCard() {
  return (
    <View style={S.barItem}>
      <View style={[S.cardImageWrap, { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
        <ActivityIndicator size="small" color="rgba(255,159,67,0.4)" style={{ position: 'absolute', top: '50%', left: '50%', marginTop: -10, marginLeft: -10 }} />
      </View>
      <View style={S.barBody}>
        <View style={{ height: rs(16), width: '60%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: rs(4), marginBottom: rp(8) }} />
        <View style={{ height: rs(12), width: '40%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(4), marginBottom: rp(10) }} />
        <View style={{ height: rs(14), width: '30%', backgroundColor: 'rgba(255,159,67,0.1)', borderRadius: rs(10) }} />
      </View>
      <View style={S.barDivider} />
    </View>
  );
}

/* --- MAIN SCREEN --- */
export default function BarsScreen({ onSelectBar }) {
  const { showToast } = useToast();
  const categories = useMemo(() => ['All', 'Bars', 'Clubs', 'Restaurants', 'Cafes', 'Liquor', 'Wine', 'Beer'], []);
  const filters = useMemo(() => ['Nearby', 'Open Now', 'Top Rated'], []);

  // ── State ──
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeFilter, setActiveFilter] = useState('Nearby');
  const [favBars, setFavBars] = useState({});
  const [savingBar, setSavingBar] = useState(null);
  const [location, setLocation] = useState(null);
  const [places, setPlaces] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [searchInput, setSearchInput] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const searchTimer = useRef(null);

  // Debounced search
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setSearchQuery(searchInput.trim()), 350);
    return () => searchTimer.current && clearTimeout(searchTimer.current);
  }, [searchInput]);

  // ── Load favorites once ──
  useEffect(() => {
    (async () => {
      try {
        const result = await api.getFavorites('bar');
        const favs = Array.isArray(result) ? result : result?.favorites || [];
        const map = {};
        favs.forEach(f => { if (f.barName) map[f.barName] = f._id; });
        setFavBars(map);
      } catch (e) { console.warn('[BarsScreen] load favorites failed:', e?.message); }
    })();
  }, []);

  // ── Fetch location + nearby places ──
  const loadNearby = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError(null);
    try {
      const loc = await getCurrentLocation();
      setLocation(loc);
      if (loc.isFallback) showToast('Location unavailable — showing sample area', 'info');
      const result = await fetchNearbyPlaces(
        { latitude: loc.latitude, longitude: loc.longitude },
        { radius: 3000 }
      );
      setPlaces(result.places || []);
      setSummary(result.summary || null);
    } catch (err) {
      console.warn('[BarsScreen] fetch error:', err?.message);
      setError(err?.message || 'Failed to load nearby places');
      setPlaces([]);
    }
    setLoading(false);
    setRefreshing(false);
  }, [showToast]);

  useEffect(() => { loadNearby(); }, [loadNearby]);

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadNearby(true);
  }, [loadNearby]);

  // ── Favorite toggle ──
  const toggleBarFav = useCallback(async (bar) => {
    if (savingBar) return;
    setSavingBar(bar.name);
    try {
      if (favBars[bar.name]) {
        await api.removeFavorite(favBars[bar.name]);
        setFavBars(prev => { const n = { ...prev }; delete n[bar.name]; return n; });
        showToast('Removed from favorites', 'info');
      } else {
        const result = await api.addFavorite({
          type: 'bar', barName: bar.name, barType: bar.type || '',
          barDistance: bar.distance || '', barRating: bar.rating || '',
          barStatus: bar.status || '', barPrice: bar.price || '',
        });
        const newFav = result?.favorite || result;
        setFavBars(prev => ({ ...prev, [bar.name]: newFav?._id || 'temp' }));
        showToast('Added to favorites!', 'success');
      }
    } catch {
      showToast('Failed to update favorite', 'error');
    }
    setSavingBar(null);
  }, [favBars, savingBar, showToast]);

  // ── Category matcher — maps chip label to item.category ──
  const matchCategory = useCallback((item) => {
    if (activeCategory === 'All') return true;
    const cat = item.category || '';
    const type = (item.type || '').toLowerCase();
    const cuisines = (item.cuisines || []).map(c => c.toLowerCase());
    const cuisineLabel = (item.cuisineLabel || '').toLowerCase();

    switch (activeCategory) {
      case 'Bars': return cat === 'bar';
      case 'Clubs': return cat === 'club';
      case 'Restaurants': return cat === 'restaurant';
      case 'Cafes': return cat === 'cafe';
      case 'Liquor': return cat === 'liquor';
      case 'Wine':
        return cat === 'liquor' || cat === 'bar' || cuisines.includes('wine') || cuisineLabel.includes('wine') || type.includes('wine');
      case 'Beer':
        return cat === 'liquor' || cat === 'bar' || cuisines.includes('beer') || cuisineLabel.includes('beer') || type.includes('beer');
      default:
        return true;
    }
  }, [activeCategory]);

  // ── Search matcher — super inclusive with keyword → category UNIONS ──
  const matchSearch = useCallback((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;

    // Keyword → array of categories. Typing "alcohol" finds BARS, LIQUOR, and CLUBS.
    const keywordMap = {
      // Bars
      'bar': ['bar'], 'bars': ['bar'], 'baar': ['bar'], 'pub': ['bar'], 'pubs': ['bar'],
      // Clubs / nightclubs
      'club': ['club'], 'clubs': ['club'], 'nightclub': ['club'], 'nightclubs': ['club'],
      'dance': ['club'], 'dj': ['club'], 'disco': ['club'], 'party': ['club', 'bar'],
      // Alcohol-related — match bars, clubs AND liquor shops
      'alcohol': ['bar', 'liquor', 'club'],
      'drink': ['bar', 'liquor', 'club'], 'drinks': ['bar', 'liquor', 'club'],
      'liquor': ['liquor', 'bar'],
      'wine': ['liquor', 'bar'],
      'beer': ['liquor', 'bar'],
      'whiskey': ['liquor', 'bar'], 'whisky': ['liquor', 'bar'],
      'cocktail': ['bar', 'club'], 'cocktails': ['bar', 'club'],
      'shop': ['liquor'], 'shops': ['liquor'], 'store': ['liquor'], 'stores': ['liquor'],
      // Food
      'cafe': ['cafe'], 'cafes': ['cafe'], 'caf': ['cafe'], 'coffee': ['cafe'],
      'tea': ['cafe'], 'chai': ['cafe'], 'bakery': ['cafe'],
      'restaurant': ['restaurant'], 'restaurants': ['restaurant'],
      'rastorant': ['restaurant'], 'restorant': ['restaurant'], 'restourant': ['restaurant'],
      'food': ['restaurant'], 'dining': ['restaurant'], 'hotel': ['restaurant'], 'dhaba': ['restaurant'],
      'veg': ['restaurant'], 'nonveg': ['restaurant'],
    };

    const keywordHit = keywordMap[q];
    if (keywordHit && keywordHit.includes(item.category)) return true;

    // General full-text search across fields
    return (item.name || '').toLowerCase().includes(q)
      || (item.type || '').toLowerCase().includes(q)
      || (item.category || '').toLowerCase().includes(q)
      || (item.address || '').toLowerCase().includes(q)
      || (item.shortAddress || '').toLowerCase().includes(q)
      || (item.cuisineLabel || '').toLowerCase().includes(q)
      || (item.cuisines || []).some(c => c.toLowerCase().includes(q));
  }, [searchQuery]);

  // Filtered + sorted list based on active filter
  const processed = useMemo(() => {
    let list = places.filter(p => matchCategory(p) && matchSearch(p));
    if (activeFilter === 'Open Now') list = list.filter(p => p.isOpen);
    if (activeFilter === 'Top Rated') {
      list = [...list].sort((a, b) => (b.ratingValue || 0) - (a.ratingValue || 0));
    } else {
      // Default: by distance
      list = [...list].sort((a, b) => (a.distanceMeters || 99999) - (b.distanceMeters || 99999));
    }
    return list;
  }, [places, matchCategory, matchSearch, activeFilter]);

  // Split into sections
  const { featuredItems, nearItems, topPickItems } = useMemo(() => {
    // Featured = top-3 rated with image
    const withImage = processed.filter(p => p.image);
    const byRating = [...withImage].sort((a, b) => (b.ratingValue || 0) - (a.ratingValue || 0));
    const featured = byRating.slice(0, 3);
    const featuredIds = new Set(featured.map(p => p.id));

    // Near Me = next 3 by distance (not in featured)
    const remaining = processed.filter(p => !featuredIds.has(p.id));
    const near = remaining.slice(0, 3);
    const nearIds = new Set(near.map(p => p.id));

    // Top Picks = rest, sorted by rating
    const picks = remaining
      .filter(p => !nearIds.has(p.id))
      .sort((a, b) => (b.ratingValue || 0) - (a.ratingValue || 0));

    return { featuredItems: featured, nearItems: near, topPickItems: picks };
  }, [processed]);

  const hasResults = processed.length > 0;

  return (
    <View style={S.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: rp(40) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF9F43" />}
      >

        {/* === HEADER === */}
        <View style={S.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
            <View style={S.headerIcon}>
              <MapPin size={rs(18)} color="#FF9F43" />
            </View>
            <View>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.medium }}>
                {location?.isFallback ? 'Sample area' : location ? 'Near you' : 'Locating…'}
              </Text>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" letterSpacing={-0.6}
                style={{ fontFamily: F.bold, marginTop: rp(-2) }}>Discover Places</Text>
            </View>
          </View>
          <TouchableOpacity activeOpacity={0.7} onPress={() => loadNearby(true)}>
            <View style={S.filterIconBtn}>
              <Navigation size={rs(16)} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>

        {/* === SEARCH BAR with debounce === */}
        <View style={{ paddingHorizontal: rp(18), marginBottom: rp(16) }}>
          <View style={S.searchBar}>
            <View style={S.searchIconWrap}>
              <Search size={rs(15)} color="#FF9F43" />
            </View>
            <TextInput
              style={S.searchInput}
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder="Search bars, restaurants…"
              placeholderTextColor="rgba(255,255,255,0.4)"
            />
            {searchInput.length > 0 && (
              <TouchableOpacity onPress={() => setSearchInput('')} style={{ padding: rp(6) }}>
                <XIcon size={rs(14)} color="rgba(255,255,255,0.5)" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* === SUMMARY STRIP === */}
        {summary && summary.total > 0 && !loading && (
          <View style={{ flexDirection: 'row', paddingHorizontal: rp(18), marginBottom: rp(14), gap: rp(8) }}>
            <View style={{ flex: 1, backgroundColor: 'rgba(255,159,67,0.08)', borderRadius: rs(10), paddingVertical: rp(10), alignItems: 'center' }}>
              <Text color="#FF9F43" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>{summary.total}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(1) }}>TOTAL</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: 'rgba(34,197,94,0.08)', borderRadius: rs(10), paddingVertical: rp(10), alignItems: 'center' }}>
              <Text color="#22C55E" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>{summary.open}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(1) }}>OPEN NOW</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: 'rgba(59,130,246,0.08)', borderRadius: rs(10), paddingVertical: rp(10), alignItems: 'center' }}>
              <Text color="#3B82F6" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>{summary.bars + (summary.clubs || 0)}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(1) }}>BARS</Text>
            </View>
            <View style={{ flex: 1, backgroundColor: 'rgba(167,139,250,0.08)', borderRadius: rs(10), paddingVertical: rp(10), alignItems: 'center' }}>
              <Text color="#A78BFA" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>{summary.restaurants}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(1) }}>FOOD</Text>
            </View>
          </View>
        )}

        {/* === FILTER TABS === */}
        <ScrollView horizontal showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: rp(18), gap: rp(6), marginBottom: rp(18) }}>
          {filters.map((f) => {
            const active = f === activeFilter;
            return (
              <TouchableOpacity key={f} activeOpacity={0.7} onPress={() => setActiveFilter(f)}>
                <View style={[S.filterPill, active && S.filterPillActive]}>
                  {active && <View style={S.filterPillDot} />}
                  <Text color={active ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)} fontWeight={active ? '700' : '600'}
                    style={{ fontFamily: active ? F.semibold : F.regular }}>{f}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
          <View style={S.filterDivider} />
          {categories.map((c) => {
            const active = c === activeCategory;
            return (
              <TouchableOpacity key={c} activeOpacity={0.7} onPress={() => setActiveCategory(c)}>
                <View style={[S.categoryPill, active && S.categoryPillActive]}>
                  <Text color={active ? '#FF9F43' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)} fontWeight={active ? '700' : '600'}
                    style={{ fontFamily: active ? F.semibold : F.regular }}>{c}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* === CONTENT === */}
        {loading ? (
          <View>
            {[0, 1, 2, 3].map(i => <SkeletonCard key={i} />)}
          </View>
        ) : error ? (
          <View style={S.emptyState}>
            <View style={[S.emptyIconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
              <XIcon size={rs(28)} color="#EF4444" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold, marginTop: rp(14) }}>
              {error.includes('API key not configured') ? 'Setup required' : 'Unable to load'}
            </Text>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="500"
              style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18), paddingHorizontal: rp(40) }}>
              {error.includes('API key not configured')
                ? 'The Google Places API key is not configured on the server yet. Ask the admin to add it to the Render environment variables.'
                : error.includes('Route not found') || error.includes('404')
                  ? 'The server is still deploying. Wait a minute and try again.'
                  : error}
            </Text>
            <TouchableOpacity onPress={() => loadNearby()} style={{ marginTop: rp(16) }}>
              <View style={{ backgroundColor: '#FF9F43', paddingHorizontal: rp(22), paddingVertical: rp(10), borderRadius: rs(999) }}>
                <Text color="#0F1118" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.bold }}>Try Again</Text>
              </View>
            </TouchableOpacity>
          </View>
        ) : hasResults ? (
          <View style={{ gap: 0 }}>
            {featuredItems.length > 0 && (
              <>
                <SectionDivider label="Featured" icon={<Flame size={rs(13)} color="#FF9F43" />} />
                {featuredItems.map((item, i) => (
                  <BarCard key={item.id || item.name} item={item} index={i}
                    onPress={() => onSelectBar?.(item)}
                    isFav={!!favBars[item.name]}
                    onToggleFav={toggleBarFav}
                    savingFav={savingBar === item.name} />
                ))}
              </>
            )}
            {nearItems.length > 0 && (
              <>
                <SectionDivider label="Near Me" icon={<MapPin size={rs(13)} color="#FF9F43" />} />
                {nearItems.map((item, i) => (
                  <BarCard key={item.id || item.name} item={item} index={featuredItems.length + i}
                    onPress={() => onSelectBar?.(item)}
                    isFav={!!favBars[item.name]}
                    onToggleFav={toggleBarFav}
                    savingFav={savingBar === item.name} />
                ))}
              </>
            )}
            {topPickItems.length > 0 && (
              <>
                <SectionDivider label="Top Picks" icon={<Star size={rs(13)} color="#FF9F43" />} />
                {topPickItems.map((item, i) => (
                  <BarCard key={item.id || item.name} item={item} index={featuredItems.length + nearItems.length + i}
                    onPress={() => onSelectBar?.(item)}
                    isFav={!!favBars[item.name]}
                    onToggleFav={toggleBarFav}
                    savingFav={savingBar === item.name} />
                ))}
              </>
            )}
          </View>
        ) : (
          <View style={S.emptyState}>
            <View style={S.emptyIconWrap}>
              <Search size={rs(28)} color="#FF9F43" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold, marginTop: rp(14) }}>
              {searchQuery ? 'No matches' : 'No places found'}
            </Text>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="500"
              style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18), paddingHorizontal: rp(40) }}>
              {searchQuery
                ? `Nothing matches "${searchQuery}". Try a different term.`
                : activeFilter === 'Open Now'
                  ? 'Nothing is open right now. Try "Nearby" instead.'
                  : 'No bars or restaurants found nearby. Pull down to refresh.'}
            </Text>
          </View>
        )}

      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
  },

  /* Header - Modern Minimalistic */
  header: {
    paddingTop: safeTop + rp(12),
    paddingHorizontal: rp(18),
    paddingBottom: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: 'transparent',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerIcon: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  filterIconBtn: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(14),
    backgroundColor: 'rgba(26,29,41,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },

  /* Search Bar - Modern Card Design */
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    height: rs(50),
    paddingHorizontal: rp(6),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  searchIconWrap: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: rf(14),
    color: '#FFFFFF',
    height: '100%',
    fontFamily: F.regular,
  },

  /* Filter Pills - Modern Pill Design */
  filterPill: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(12),
    height: rs(40),
    paddingHorizontal: rp(16),
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  filterPillActive: {
    backgroundColor: '#FF9F43',
    borderColor: 'rgba(255,159,67,0.3)',
  },
  filterPillDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    backgroundColor: '#FFFFFF',
  },
  filterDivider: {
    width: rs(1),
    height: rs(20),
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignSelf: 'center',
    marginHorizontal: rp(6),
  },
  categoryPill: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(12),
    height: rs(40),
    paddingHorizontal: rp(16),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  categoryPillActive: {
    borderColor: 'rgba(255,159,67,0.3)',
    backgroundColor: 'rgba(255,159,67,0.15)',
  },

  /* Section Divider - Cleaner Design */
  sectionDivider: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginTop: rp(20),
    marginBottom: rp(14),
    paddingHorizontal: rp(18),
  },
  sectionDividerLine: {
    flex: 1,
    height: rs(1),
    backgroundColor: 'rgba(255,255,255,0.1)',
  },
  sectionDividerLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(10),
  },

  /* Bar Item - Modern Card Design */
  barItem: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(16),
    overflow: 'hidden',
    marginHorizontal: rp(18),
    marginBottom: rp(12),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  barDivider: {
    display: 'none',
  },

  /* Card Image - Enhanced */
  cardImageWrap: {
    height: rs(200),
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cardImage: {
    width: '100%',
    height: '100%',
  },
  cardImageOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(120),
  },
  cardImagePlaceholder: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardPlaceholderIcon: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardImageTextOverlay: {
    position: 'absolute',
    bottom: rp(16),
    left: rp(16),
    right: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
  },
  distancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(6),
    borderRadius: rs(10),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },

  /* Status Badge - Modern */
  statusBadgeOverlay: {
    position: 'absolute',
    top: rp(12),
    left: rp(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(10),
    paddingVertical: rp(6),
    borderRadius: rs(10),
  },
  statusDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    backgroundColor: '#FFFFFF',
  },
  statusBadgeInline: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(8),
  },

  /* Heart Button - Modern Glass Effect */
  cardHeart: {
    position: 'absolute',
    top: rp(12),
    right: rp(12),
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cardHeartActive: {
    backgroundColor: '#FF9F43',
    borderColor: 'rgba(255,159,67,0.3)',
  },

  /* Bar Body - Compact */
  barBody: {
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
  },

  /* Tags - Modern Pills */
  tag: {
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderRadius: rs(10),
    paddingHorizontal: rp(12),
    paddingVertical: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },

  /* Empty State - Modern */
  emptyState: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(16),
    padding: rp(40),
    alignItems: 'center',
    marginHorizontal: rp(18),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  emptyIconWrap: {
    width: rs(72),
    height: rs(72),
    borderRadius: rs(18),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
