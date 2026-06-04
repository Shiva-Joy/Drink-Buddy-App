import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import {
  TouchableOpacity, View, ScrollView, Image, StyleSheet,
  TextInput, RefreshControl, ActivityIndicator, Animated,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text, Spinner } from 'tamagui';
import {
  MapPin, Flame, Star, Wine, UtensilsCrossed, Beer, Coffee,
  Grape, Heart, Search, X as XIcon,
} from '@tamagui/lucide-icons';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, safeTop } from '../utils/responsive';

// ── Type display labels ──────────────────────────────────────────────────────
const TYPE_LABELS = {
  bar: 'Bar', pub: 'Pub', lounge: 'Lounge', nightclub: 'Night Club',
  restaurant: 'Restaurant', brewery: 'Brewery', winery: 'Wine Bar',
  cafe: 'Cafe', other: 'Bar',
};

// ── Icon per venue type ──────────────────────────────────────────────────────
const ICON_MAP = {
  bar: Wine, pub: Beer, lounge: Wine, nightclub: Wine,
  restaurant: UtensilsCrossed, brewery: Beer, winery: Grape, cafe: Coffee, other: Wine,
};

const ACCENT = [
  { c: '#FF5C00', bg: 'rgba(255,159,67,0.12)', ring: 'rgba(255,159,67,0.25)' },
  { c: '#E67A30', bg: 'rgba(230,122,48,0.12)', ring: 'rgba(230,122,48,0.25)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.12)', ring: 'rgba(59,130,246,0.25)' },
  { c: '#FF5C00', bg: 'rgba(34,197,94,0.12)',  ring: 'rgba(34,197,94,0.25)'  },
  { c: '#FF7A2E', bg: 'rgba(255,179,71,0.12)', ring: 'rgba(255,179,71,0.25)' },
];

// ── Helpers ──────────────────────────────────────────────────────────────────
function isVenueOpen(hours) {
  if (!hours || !hours.length) return null;
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const now = new Date();
  const todayHours = hours.find(h => h.day === DAYS[now.getDay()]);
  if (!todayHours || todayHours.closed) return false;
  if (!todayHours.open || !todayHours.close) return null;
  const toMins = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
  const nowM = now.getHours() * 60 + now.getMinutes();
  const openM = toMins(todayHours.open);
  const closeM = toMins(todayHours.close);
  return closeM < openM
    ? nowM >= openM || nowM <= closeM
    : nowM >= openM && nowM <= closeM;
}

function mapVenue(v) {
  const openStatus = isVenueOpen(v.hours);
  const amenObj = {};
  (v.amenities || []).forEach(a => {
    const n = (a || '').toLowerCase().replace(/[-\s]/g, '');
    if (n.includes('wifi'))                        amenObj.wifi = true;
    else if (n.includes('outdoor') || n.includes('seating')) amenObj.outdoorSeating = true;
    else if (n.includes('delivery'))               amenObj.delivery = true;
    else if (n.includes('takeaway') || n.includes('takeout')) amenObj.takeaway = true;
    else if (n.includes('veg'))                    amenObj.vegetarian = true;
    else if (n.includes('card') || n.includes('payment'))     amenObj.acceptsCards = true;
  });

  const city = v.address?.city || '';
  const state = v.address?.state || '';
  const shortAddress = [city, state].filter(Boolean).join(', ');
  const rawType = v.type || 'bar';
  const typeLabel = TYPE_LABELS[rawType] || rawType;
  const tags = Array.isArray(v.tags) ? v.tags : [];

  return {
    id:           v._id,
    _id:          v._id,
    name:         v.name || 'Unnamed Bar',
    type:         typeLabel,
    rawType,
    image:        v.coverPhoto || (v.photos && v.photos[0]) || null,
    photos:       v.photos || [],
    description:  v.description || '',
    shortAddress,
    cuisineLabel: tags.slice(0, 3).join(' · '),
    amenities:    amenObj,
    tags,
    isOpen:       openStatus === true,
    hasStatusInfo: openStatus !== null,
    ratingValue:  v.rating || 0,
    rating:       v.rating || 0,
    reviewCount:  v.reviewCount || 0,
    priceLevel:   v.priceLevel || 2,
    hours:        v.hours || [],
    contact:      v.contact || {},
    dietTag:      tags.includes('vegetarian') ? 'veg' : tags.includes('non-vegetarian') ? 'nonveg' : null,
    _venue:       v,
  };
}

// ── Section Header with orange left border ───────────────────────────────────
function SectionHeader({ label }) {
  return (
    <View style={S.sectionHeader}>
      <View style={S.sectionHeaderBar} />
      <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800"
        style={{ fontFamily: F.bold, letterSpacing: -0.2 }}>{label}</Text>
    </View>
  );
}

// ── Bar Card — Premium redesign ──────────────────────────────────────────────
function BarCard({ item, index, onPress, isFav, onToggleFav, savingFav }) {
  const a = ACCENT[index % ACCENT.length];
  const IC = ICON_MAP[item.rawType] || Wine;
  const isOpen = item.isOpen;
  const hasStatus = item.hasStatusInfo;

  const amenityBadges = [];
  if (item.amenities?.wifi)           amenityBadges.push({ label: 'Wi-Fi',    color: '#3B82F6' });
  if (item.amenities?.delivery)       amenityBadges.push({ label: 'Delivery', color: '#FF5C00' });
  if (item.amenities?.takeaway)       amenityBadges.push({ label: 'Takeaway', color: '#FB923C' });
  if (item.amenities?.outdoorSeating) amenityBadges.push({ label: 'Outdoor',  color: '#22C55E' });
  if (item.amenities?.vegetarian)     amenityBadges.push({ label: 'Veg',      color: '#22C55E' });
  if (item.amenities?.acceptsCards)   amenityBadges.push({ label: 'Cards',    color: '#A78BFA' });

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={S.cardTouch}>
      <View style={S.barCard}>

        {/* ── Image block ── */}
        <View style={S.cardImageWrap}>
          {item.image ? (
            <Image source={{ uri: item.image }} style={S.cardImage} resizeMode="cover" />
          ) : (
            <View style={[S.cardImagePlaceholder, { backgroundColor: `${a.c}08` }]}>
              <View style={[S.cardPlaceholderIcon, { backgroundColor: `${a.c}20` }]}>
                <IC size={rs(36)} color={a.c} />
              </View>
            </View>
          )}

          {/* Bottom gradient fade */}
          {item.image && <View style={S.cardGradient} />}

          {/* Category pill — top left */}
          <View style={S.cardCategoryPill}>
            <IC size={rs(10)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(9.5)} fontWeight="800"
              style={{ fontFamily: F.bold }}>{item.type}</Text>
          </View>

          {/* Open/Closed status — top right, below heart */}
          {hasStatus && (
            <View style={[S.cardStatusBadge, {
              backgroundColor: isOpen ? 'rgba(34,197,94,0.92)' : 'rgba(239,68,68,0.92)',
              top: rp(46),
            }]}>
              <View style={S.statusDot} />
              <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800"
                style={{ fontFamily: F.bold }}>{isOpen ? 'Open' : 'Closed'}</Text>
            </View>
          )}

          {/* Heart button — top right */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={(e) => { e.stopPropagation?.(); onToggleFav?.(item); }}
            style={[S.cardHeart, isFav && S.cardHeartActive]}
          >
            {savingFav
              ? <Spinner size="small" color="#fff" />
              : <Heart size={rs(16)} color="#fff" fill={isFav ? '#fff' : 'transparent'} />}
          </TouchableOpacity>

          {/* Bar name overlay — bottom of image */}
          {item.image && (
            <View style={S.cardNameOverlay}>
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" numberOfLines={1}
                style={{ fontFamily: F.bold, flex: 1 }}>{item.name}</Text>
            </View>
          )}
        </View>

        {/* ── Info block ── */}
        <View style={S.cardBody}>
          {!item.image && (
            <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" numberOfLines={1}
              style={{ fontFamily: F.bold, marginBottom: rp(8) }}>{item.name}</Text>
          )}

          {/* Row 1: address + rating */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            {item.shortAddress ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4), flex: 1 }}>
                <MapPin size={rs(11)} color="#FF5C00" />
                <Text color="rgba(255,255,255,0.75)" fontSize={rf(12)} fontWeight="600"
                  style={{ fontFamily: F.semibold }} numberOfLines={1}>{item.shortAddress}</Text>
              </View>
            ) : <View style={{ flex: 1 }} />}
            {item.ratingValue > 0 && (
              <View style={S.ratingPill}>
                <Text color="#FBBF24" fontSize={rf(10.5)} fontWeight="800"
                  style={{ fontFamily: F.bold }}>★ {item.ratingValue.toFixed(1)}</Text>
              </View>
            )}
          </View>

          {/* Row 2: description */}
          {item.description ? (
            <Text color="rgba(255,255,255,0.48)" fontSize={rf(11.5)} numberOfLines={2}
              style={{ fontFamily: F.regular, marginTop: rp(6), lineHeight: rf(17) }}>
              {item.description}
            </Text>
          ) : null}

          {/* Row 3: amenity chips */}
          {amenityBadges.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(8), flexWrap: 'nowrap' }}>
              {amenityBadges.slice(0, 3).map(b => (
                <View key={b.label} style={[S.amenityChip, { backgroundColor: `${b.color}12`, borderColor: `${b.color}28` }]}>
                  <Text color={b.color} fontSize={rf(10)} fontWeight="700"
                    style={{ fontFamily: F.semibold }}>{b.label}</Text>
                </View>
              ))}
            </View>
          )}

          {/* View Details link */}
          <View style={S.cardViewDetails}>
            <View style={S.cardViewDetailsDivider} />
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
              <Text color="#FF5C00" fontSize={rf(12)} fontWeight="700"
                style={{ fontFamily: F.semibold }}>View Details</Text>
              <Text color="#FF5C00" fontSize={rf(12)} fontWeight="700"
                style={{ fontFamily: F.bold }}>→</Text>
            </View>
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── Skeleton Card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
  const anim = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(anim, { toValue: 1, duration: 800, useNativeDriver: true }),
        Animated.timing(anim, { toValue: 0.4, duration: 800, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [anim]);

  return (
    <Animated.View style={[S.barCard, S.cardTouch, { opacity: anim, marginHorizontal: rp(18), marginBottom: rp(14) }]}>
      <View style={[S.cardImageWrap, { backgroundColor: 'rgba(255,255,255,0.04)' }]} />
      <View style={S.cardBody}>
        <View style={{ height: rs(16), width: '65%', backgroundColor: 'rgba(255,255,255,0.07)', borderRadius: rs(6), marginBottom: rp(10) }} />
        <View style={{ height: rs(12), width: '45%', backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: rs(6), marginBottom: rp(10) }} />
        <View style={{ height: rs(11), width: '85%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(6) }} />
      </View>
    </Animated.View>
  );
}

// ── Empty State ───────────────────────────────────────────────────────────────
function EmptyState({ title, subtitle }) {
  return (
    <View style={S.emptyState}>
      <View style={S.emptyIconWrap}>
        <Wine size={rs(40)} color="#FF5C00" />
      </View>
      <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800"
        style={{ fontFamily: F.bold, marginTop: rp(16), letterSpacing: -0.3 }}>{title}</Text>
      <Text color="rgba(255,255,255,0.5)" fontSize={rf(12.5)} textAlign="center"
        style={{ fontFamily: F.regular, marginTop: rp(8), lineHeight: rf(19), paddingHorizontal: rp(20) }}>
        {subtitle}
      </Text>
    </View>
  );
}

// ── MAIN SCREEN ───────────────────────────────────────────────────────────────
export default function BarsScreen({ onSelectBar }) {
  const { showToast } = useToast();

  const CATEGORIES = useMemo(() => ['All', 'Bars', 'Clubs', 'Restaurants', 'Cafes', 'Brewery', 'Wine'], []);
  const FILTERS    = useMemo(() => ['All', 'Open Now', 'Top Rated'], []);

  // ── State ──────────────────────────────────────────────────────────────────
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeFilter,   setActiveFilter]   = useState('All');
  const [favBars,        setFavBars]        = useState({});
  const [savingBar,      setSavingBar]      = useState(null);
  const [bars,           setBars]           = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [error,          setError]          = useState(null);
  const [searchInput,    setSearchInput]    = useState('');
  const [searchQuery,    setSearchQuery]    = useState('');
  const [searchVisible,  setSearchVisible]  = useState(false);
  const searchTimer = useRef(null);
  const searchAnim  = useRef(new Animated.Value(0)).current;

  // Top tab: 'discover' | 'vendors'
  const [topTab,          setTopTab]          = useState('discover');
  const [vendors,         setVendors]         = useState([]);
  const [vendorsLoading,  setVendorsLoading]  = useState(false);

  // ── Search bar animation ───────────────────────────────────────────────────
  const toggleSearch = useCallback(() => {
    const toValue = searchVisible ? 0 : 1;
    Animated.spring(searchAnim, { toValue, useNativeDriver: false, bounciness: 4 }).start();
    setSearchVisible(v => !v);
    if (searchVisible) {
      setSearchInput('');
    }
  }, [searchVisible, searchAnim]);

  const searchBarHeight = searchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, rs(52)] });
  const searchBarOpacity = searchAnim.interpolate({ inputRange: [0, 1], outputRange: [0, 1] });

  // ── Debounced search ───────────────────────────────────────────────────────
  useEffect(() => {
    if (searchTimer.current) clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(() => setSearchQuery(searchInput.trim()), 350);
    return () => searchTimer.current && clearTimeout(searchTimer.current);
  }, [searchInput]);

  // ── Load vendors tab ───────────────────────────────────────────────────────
  const MOCK_VENDORS = useMemo(() => ([
    { _id: 'mv1', businessName: 'The Velvet Cork', description: 'Premium wine bar with a curated selection of 200+ wines.', category: 'Wine Bar', city: 'Mumbai', state: 'MH', rating: 4.8, reviewCount: 1247, logo: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1546171753-97d7676e4602?w=800&h=400&fit=crop' },
    { _id: 'mv2', businessName: 'Neon Lounge', description: 'High-energy nightclub with top DJs every weekend.', category: 'Club', city: 'Bangalore', state: 'KA', rating: 4.6, reviewCount: 892, logo: 'https://images.unsplash.com/photo-1571266028243-d220bc5fdfe1?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1566737236500-c8ac43014a67?w=800&h=400&fit=crop' },
    { _id: 'mv3', businessName: 'Brew House Co.', description: 'Craft brewery with 25+ in-house beers.', category: 'Brewery', city: 'Pune', state: 'MH', rating: 4.7, reviewCount: 654, logo: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1518133910546-b6c2fb7d79e3?w=800&h=400&fit=crop' },
    { _id: 'mv4', businessName: 'Sunset Rooftop Bar', description: 'Spectacular city views with handcrafted cocktails.', category: 'Rooftop', city: 'Delhi', state: 'DL', rating: 4.9, reviewCount: 2103, logo: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=400&fit=crop' },
    { _id: 'mv5', businessName: 'Whiskey & Co.', description: '100+ premium whiskeys with expert sommelier guidance.', category: 'Whiskey Bar', city: 'Chennai', state: 'TN', rating: 4.5, reviewCount: 437, logo: 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=800&h=400&fit=crop' },
    { _id: 'mv6', businessName: 'The Speakeasy', description: 'Hidden 1920s-themed cocktail bar. Reservation only.', category: 'Cocktail Bar', city: 'Hyderabad', state: 'TG', rating: 4.8, reviewCount: 985, logo: 'https://images.unsplash.com/photo-1560508180-03f285f67ded?w=200&h=200&fit=crop', coverImage: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=800&h=400&fit=crop' },
  ]), []);

  useEffect(() => {
    if (topTab !== 'vendors') return;
    let cancelled = false;
    (async () => {
      setVendorsLoading(true);
      try {
        const list = await api.listPublicVendors(searchQuery);
        if (cancelled) return;
        const q = searchQuery.trim().toLowerCase();
        const mockFiltered = q ? MOCK_VENDORS.filter(v =>
          v.businessName.toLowerCase().includes(q) || (v.category || '').toLowerCase().includes(q)
        ) : MOCK_VENDORS;
        setVendors(list && list.length > 0 ? list : mockFiltered);
      } catch {
        if (!cancelled) setVendors(MOCK_VENDORS);
      } finally {
        if (!cancelled) setVendorsLoading(false);
      }
    })();
    return () => { cancelled = true; };
  }, [topTab, searchQuery, MOCK_VENDORS]);

  // ── Load favorites ─────────────────────────────────────────────────────────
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

  // ── Load bars from backend ─────────────────────────────────────────────────
  const loadBars = useCallback(async (isRefresh = false) => {
    if (!isRefresh) setLoading(true);
    setError(null);
    try {
      const venues = await api.getBars();
      setBars(venues.map(mapVenue));
    } catch (err) {
      console.warn('[BarsScreen] fetch error:', err?.message);
      setError(err?.message || 'Failed to load bars');
      setBars([]);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadBars(); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadBars(true);
  }, [loadBars]);

  // ── Favorite toggle ────────────────────────────────────────────────────────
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
          barDistance: '', barRating: String(bar.rating || ''),
          barStatus: bar.isOpen ? 'Open' : 'Closed', barPrice: '',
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

  // ── Category matcher ───────────────────────────────────────────────────────
  const matchCategory = useCallback((item) => {
    switch (activeCategory) {
      case 'All':         return true;
      case 'Bars':        return ['bar', 'pub'].includes(item.rawType);
      case 'Clubs':       return ['nightclub', 'lounge'].includes(item.rawType);
      case 'Restaurants': return item.rawType === 'restaurant';
      case 'Cafes':       return item.rawType === 'cafe';
      case 'Brewery':     return item.rawType === 'brewery';
      case 'Wine':        return item.rawType === 'winery';
      default:            return true;
    }
  }, [activeCategory]);

  // ── Search matcher ─────────────────────────────────────────────────────────
  const matchSearch = useCallback((item) => {
    if (!searchQuery) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      item.name.toLowerCase().includes(q) ||
      item.type.toLowerCase().includes(q) ||
      item.rawType.toLowerCase().includes(q) ||
      item.shortAddress.toLowerCase().includes(q) ||
      item.cuisineLabel.toLowerCase().includes(q) ||
      item.description.toLowerCase().includes(q) ||
      item.tags.some(t => t.toLowerCase().includes(q))
    );
  }, [searchQuery]);

  // ── Filtered + sorted list ─────────────────────────────────────────────────
  const processed = useMemo(() => {
    let list = bars.filter(b => matchCategory(b) && matchSearch(b));
    if (activeFilter === 'Open Now')  list = list.filter(b => b.isOpen);
    if (activeFilter === 'Top Rated') list = [...list].sort((a, b) => b.ratingValue - a.ratingValue);
    return list;
  }, [bars, matchCategory, matchSearch, activeFilter]);

  // ── Split into sections ────────────────────────────────────────────────────
  const { featuredItems, recentItems, topPickItems } = useMemo(() => {
    const withImage = processed.filter(b => b.image);
    const byRating  = [...withImage].sort((a, b) => b.ratingValue - a.ratingValue);
    const featured  = byRating.slice(0, 3);
    const featuredIds = new Set(featured.map(b => b.id));
    const remaining = processed.filter(b => !featuredIds.has(b.id));
    const recent    = remaining.slice(0, 4);
    const recentIds = new Set(recent.map(b => b.id));
    const topPicks  = remaining.filter(b => !recentIds.has(b.id)).sort((a, b) => b.ratingValue - a.ratingValue);
    return { featuredItems: featured, recentItems: recent, topPickItems: topPicks };
  }, [processed]);

  // ─────────────────────────────────────────────────────────────────────────
  return (
    <View style={S.root}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: rp(40) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor="#FF5C00" />}
      >

        {/* ── HEADER ── */}
        <View style={S.header}>
          <View>
            <Text color="#FFFFFF" fontSize={rf(28)} fontWeight="900" letterSpacing={-0.8}
              style={{ fontFamily: F.bold }}>Discover</Text>
            <Text color="rgba(255,255,255,0.45)" fontSize={rf(12)} fontWeight="500"
              style={{ fontFamily: F.medium, marginTop: rp(2) }}>DrinkBuddy Curated</Text>
          </View>
          <TouchableOpacity
            activeOpacity={0.8}
            onPress={toggleSearch}
            style={[S.headerSearchBtn, searchVisible && S.headerSearchBtnActive]}
          >
            {searchVisible
              ? <XIcon size={rs(18)} color="#FFFFFF" />
              : <Search size={rs(18)} color="#FFFFFF" />}
          </TouchableOpacity>
        </View>

        {/* ── ANIMATED SEARCH BAR ── */}
        <Animated.View style={{ height: searchBarHeight, opacity: searchBarOpacity, overflow: 'hidden', paddingHorizontal: rp(18) }}>
          <View style={S.searchBar}>
            <View style={S.searchIconWrap}>
              <Search size={rs(14)} color="#FF5C00" />
            </View>
            <TextInput
              style={S.searchInput}
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder={topTab === 'vendors' ? 'Search vendors, businesses…' : 'Search bars, clubs, restaurants…'}
              placeholderTextColor="rgba(255,255,255,0.35)"
              autoFocus={searchVisible}
            />
            {searchInput.length > 0 && (
              <TouchableOpacity onPress={() => setSearchInput('')} style={{ padding: rp(6) }}>
                <XIcon size={rs(13)} color="rgba(255,255,255,0.45)" />
              </TouchableOpacity>
            )}
          </View>
        </Animated.View>

        {/* ── TOP TABS ── */}
        <View style={S.topTabsRow}>
          {[
            { id: 'discover', label: 'Discover', emoji: '🍻' },
            { id: 'vendors',  label: 'Vendors',  emoji: '🏢' },
          ].map(t => {
            const on = topTab === t.id;
            return (
              <TouchableOpacity
                key={t.id}
                activeOpacity={0.85}
                onPress={() => setTopTab(t.id)}
                style={[S.topTab, on && S.topTabActive]}
              >
                <Text style={{ fontSize: rf(14) }}>{t.emoji}</Text>
                <Text
                  color={on ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
                  fontSize={rf(13)}
                  fontWeight={on ? '800' : '600'}
                  style={{ fontFamily: on ? F.bold : F.medium }}
                >
                  {t.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* ── VENDORS TAB ── */}
        {topTab === 'vendors' && (
          <View style={{ paddingHorizontal: rp(18), paddingBottom: rp(40) }}>
            {vendorsLoading ? (
              <View style={{ paddingVertical: rp(60), alignItems: 'center' }}>
                <WineGlassLoader size="large" color="#FF5C00" />
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(12)} marginTop={rp(10)}
                  style={{ fontFamily: F.medium }}>Loading vendors…</Text>
              </View>
            ) : vendors.length === 0 ? (
              <EmptyState
                title="No vendors found"
                subtitle={searchQuery ? `No matches for "${searchQuery}"` : 'Approved vendors will appear here'}
              />
            ) : (
              vendors.map(v => {
                const logoUri = api.resolveImageUrl(v.logo || v.logoUrl);
                const cover   = api.resolveImageUrl(v.coverImage);
                return (
                  <TouchableOpacity key={v._id} activeOpacity={0.88}
                    onPress={() => onSelectBar?.({ ...v, name: v.businessName, isVendor: true })}
                    style={{ borderRadius: rs(18), backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', marginBottom: rp(12), overflow: 'hidden' }}
                  >
                    {cover
                      ? <Image source={{ uri: cover }} style={{ width: '100%', height: rs(90) }} resizeMode="cover" />
                      : <View style={{ width: '100%', height: rs(90), backgroundColor: 'rgba(255,159,67,0.08)' }} />}

                    <View style={{ padding: rp(14), flexDirection: 'row', alignItems: 'flex-start', gap: rp(12), marginTop: -rs(28) }}>
                      <View style={{ width: rs(56), height: rs(56), borderRadius: rs(16), backgroundColor: '#111111', borderWidth: 2, borderColor: '#FF5C00', alignItems: 'center', justifyContent: 'center', overflow: 'hidden' }}>
                        {logoUri
                          ? <Image source={{ uri: logoUri }} style={{ width: '100%', height: '100%' }} />
                          : <Text color="#FF5C00" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>{(v.businessName || '?').charAt(0).toUpperCase()}</Text>}
                      </View>
                      <View style={{ flex: 1, marginTop: rs(28) }}>
                        <Text color="#FFFFFF" fontSize={rf(15.5)} fontWeight="900" numberOfLines={1} style={{ fontFamily: F.bold, letterSpacing: -0.3 }}>{v.businessName}</Text>
                        <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: 4, marginTop: 4 }}>
                          {v.category ? <View style={{ paddingHorizontal: 7, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(168,139,250,0.16)', borderWidth: 1, borderColor: 'rgba(168,139,250,0.32)' }}><Text color="#A78BFA" fontSize={rf(9.5)} fontWeight="900" style={{ fontFamily: F.bold }}>{v.category}</Text></View> : null}
                          {v.city ? <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>📍 {v.city}{v.state ? ', ' + v.state : ''}</Text> : null}
                        </View>
                      </View>
                    </View>
                    {v.description ? <Text color="rgba(255,255,255,0.7)" fontSize={rf(12)} numberOfLines={2} style={{ fontFamily: F.regular, paddingHorizontal: rp(14), lineHeight: rf(17), marginTop: -rp(2) }}>{v.description}</Text> : null}
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: rp(14), paddingTop: rp(10), marginTop: rp(8), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                        <Text color="#FBBF24" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>★ {v.rating ? Number(v.rating).toFixed(1) : '—'}</Text>
                        <Text color="rgba(255,255,255,0.45)" fontSize={rf(10.5)} style={{ fontFamily: F.regular }}>· {v.reviewCount || 0} reviews</Text>
                      </View>
                      <View style={{ paddingHorizontal: rp(11), paddingVertical: rp(5), borderRadius: 999, backgroundColor: '#FF5C00' }}>
                        <Text color="#100A03" fontSize={rf(10.5)} fontWeight="900" letterSpacing={0.4} style={{ fontFamily: F.bold }}>VIEW PROFILE ›</Text>
                      </View>
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        )}

        {/* ── DISCOVER TAB ── */}
        {topTab === 'discover' && (
          <>
            {/* Filter + Category pills */}
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={S.filterRow}
            >
              {FILTERS.map(f => {
                const active = f === activeFilter;
                return (
                  <TouchableOpacity key={f} activeOpacity={0.7} onPress={() => setActiveFilter(f)}>
                    <View style={[S.filterPill, active && S.filterPillActive]}>
                      <Text
                        color={active ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
                        fontSize={rf(12)}
                        fontWeight={active ? '700' : '600'}
                        style={{ fontFamily: active ? F.semibold : F.regular }}
                      >{f}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}

              <View style={S.filterDivider} />

              {CATEGORIES.map(c => {
                const active = c === activeCategory;
                return (
                  <TouchableOpacity key={c} activeOpacity={0.7} onPress={() => setActiveCategory(c)}>
                    <View style={[S.categoryPill, active && S.categoryPillActive]}>
                      <Text
                        color={active ? '#FF5C00' : 'rgba(255,255,255,0.5)'}
                        fontSize={rf(12)}
                        fontWeight={active ? '700' : '600'}
                        style={{ fontFamily: active ? F.semibold : F.regular }}
                      >{c}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Content */}
            {loading ? (
              <View style={{ marginTop: rp(8) }}>
                {[0, 1, 2].map(i => <SkeletonCard key={i} />)}
              </View>
            ) : error ? (
              <View style={[S.emptyState, { marginTop: rp(8) }]}>
                <View style={[S.emptyIconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                  <XIcon size={rs(28)} color="#EF4444" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700"
                  style={{ fontFamily: F.bold, marginTop: rp(14) }}>Unable to load</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)}
                  style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18), paddingHorizontal: rp(30) }}>
                  {error}
                </Text>
                <TouchableOpacity onPress={() => loadBars()} style={{ marginTop: rp(16) }}>
                  <View style={S.retryBtn}>
                    <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700"
                      style={{ fontFamily: F.bold }}>Try Again</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : processed.length === 0 ? (
              <EmptyState
                title={searchQuery ? 'No matches' : bars.length === 0 ? 'No bars yet' : 'No results'}
                subtitle={
                  searchQuery
                    ? `Nothing matches "${searchQuery}".`
                    : bars.length === 0
                      ? 'The admin is curating the perfect selection for you.'
                      : activeFilter === 'Open Now'
                        ? 'No bars are open right now. Try "All" instead.'
                        : 'No bars match the selected category.'
                }
              />
            ) : (
              <View style={{ paddingTop: rp(4) }}>
                {featuredItems.length > 0 && (
                  <>
                    <SectionHeader label="🔥 Featured" />
                    {featuredItems.map((item, i) => (
                      <BarCard key={item.id} item={item} index={i}
                        onPress={() => onSelectBar?.(item)}
                        isFav={!!favBars[item.name]}
                        onToggleFav={toggleBarFav}
                        savingFav={savingBar === item.name} />
                    ))}
                  </>
                )}
                {recentItems.length > 0 && (
                  <>
                    <SectionHeader label="⭐ Recently Added" />
                    {recentItems.map((item, i) => (
                      <BarCard key={item.id} item={item} index={featuredItems.length + i}
                        onPress={() => onSelectBar?.(item)}
                        isFav={!!favBars[item.name]}
                        onToggleFav={toggleBarFav}
                        savingFav={savingBar === item.name} />
                    ))}
                  </>
                )}
                {topPickItems.length > 0 && (
                  <>
                    <SectionHeader label="📍 More Places" />
                    {topPickItems.map((item, i) => (
                      <BarCard key={item.id} item={item}
                        index={featuredItems.length + recentItems.length + i}
                        onPress={() => onSelectBar?.(item)}
                        isFav={!!favBars[item.name]}
                        onToggleFav={toggleBarFav}
                        savingFav={savingBar === item.name} />
                    ))}
                  </>
                )}
              </View>
            )}
          </>
        )}

      </ScrollView>
    </View>
  );
}

// ── Styles ─────────────────────────────────────────────────────────────────
const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  // Header
  header: {
    paddingTop: safeTop + rp(14),
    paddingHorizontal: rp(20),
    paddingBottom: rp(14),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerSearchBtn: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(22),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerSearchBtnActive: {
    backgroundColor: 'rgba(255,92,0,0.7)',
  },

  // Animated search bar
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: rs(14),
    height: rs(48),
    paddingHorizontal: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,92,0,0.2)',
    marginBottom: rp(4),
  },
  searchIconWrap: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,92,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  searchInput: {
    flex: 1,
    fontSize: rf(13.5),
    color: '#FFFFFF',
    height: '100%',
    fontFamily: F.regular,
  },

  // Top tabs
  topTabsRow: {
    flexDirection: 'row',
    marginHorizontal: rp(20),
    marginTop: rp(14),
    marginBottom: rp(16),
    gap: rp(10),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(16),
    padding: rp(4),
  },
  topTab: {
    flex: 1,
    height: rp(44),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
    borderRadius: rs(13),
    backgroundColor: 'transparent',
  },
  topTabActive: {
    backgroundColor: '#FF5C00',
  },

  // Filters
  filterRow: {
    paddingHorizontal: rp(20),
    gap: rp(8),
    paddingBottom: rp(16),
    alignItems: 'center',
  },
  filterPill: {
    height: rs(38),
    paddingHorizontal: rp(16),
    borderRadius: rs(999),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  filterPillActive: {
    backgroundColor: '#FF5C00',
    borderColor: '#FF5C00',
  },
  filterDivider: {
    width: rs(1),
    height: rs(22),
    backgroundColor: 'rgba(255,255,255,0.12)',
    alignSelf: 'center',
    marginHorizontal: rp(2),
  },
  categoryPill: {
    height: rs(38),
    paddingHorizontal: rp(16),
    borderRadius: rs(999),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  categoryPillActive: {
    backgroundColor: 'rgba(255,92,0,0.12)',
    borderColor: 'rgba(255,92,0,0.5)',
  },

  // Section header
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginHorizontal: rp(20),
    marginTop: rp(20),
    marginBottom: rp(12),
  },
  sectionHeaderBar: {
    width: rs(4),
    height: rs(20),
    borderRadius: rs(2),
    backgroundColor: '#FF5C00',
  },

  // Bar Card
  cardTouch: {
    marginHorizontal: rp(18),
    marginBottom: rp(14),
  },
  barCard: {
    backgroundColor: 'rgba(20,20,20,0.95)',
    borderRadius: rs(20),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  cardImageWrap: {
    height: rs(180),
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cardImage: { width: '100%', height: '100%' },
  cardGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(110),
    backgroundColor: 'rgba(0,0,0,0.65)',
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
  cardCategoryPill: {
    position: 'absolute',
    top: rp(12),
    left: rp(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(999),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.15)',
  },
  cardStatusBadge: {
    position: 'absolute',
    right: rp(12),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(999),
  },
  statusDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    backgroundColor: '#FFFFFF',
  },
  cardHeart: {
    position: 'absolute',
    top: rp(12),
    right: rp(12),
    width: rs(38),
    height: rs(38),
    borderRadius: rs(19),
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  cardHeartActive: {
    backgroundColor: '#FF5C00',
    borderColor: 'rgba(255,92,0,0.4)',
  },
  cardNameOverlay: {
    position: 'absolute',
    bottom: rp(14),
    left: rp(14),
    right: rp(14),
  },
  cardBody: {
    paddingHorizontal: rp(16),
    paddingTop: rp(14),
    paddingBottom: rp(4),
  },
  ratingPill: {
    backgroundColor: 'rgba(251,191,36,0.12)',
    borderRadius: rs(999),
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderWidth: 1,
    borderColor: 'rgba(251,191,36,0.22)',
  },
  amenityChip: {
    borderRadius: rs(999),
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderWidth: 1,
  },
  cardViewDetails: {
    marginTop: rp(12),
  },
  cardViewDetailsDivider: {
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginBottom: rp(10),
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    paddingVertical: rp(48),
    paddingHorizontal: rp(20),
    marginHorizontal: rp(18),
    marginTop: rp(8),
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  emptyIconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(20),
    backgroundColor: 'rgba(255,92,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,92,0,0.15)',
  },
  retryBtn: {
    backgroundColor: '#FF5C00',
    paddingHorizontal: rp(24),
    paddingVertical: rp(10),
    borderRadius: rs(999),
  },
});
