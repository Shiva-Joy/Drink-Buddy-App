import React, { useMemo, useState, useEffect, useCallback, useRef } from 'react';
import { TouchableOpacity, View, ScrollView, Image, StyleSheet, TextInput, RefreshControl, ActivityIndicator } from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text, Spinner } from 'tamagui';
import { MapPin, Flame, Star, Wine, UtensilsCrossed, Beer, Coffee, Grape, Heart, Search, X as XIcon } from '@tamagui/lucide-icons';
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
    ? nowM >= openM || nowM <= closeM   // overnight e.g. 22:00-03:00
    : nowM >= openM && nowM <= closeM;
}

function mapVenue(v) {
  const openStatus = isVenueOpen(v.hours);
  // Convert amenities array → object with bool flags for BarCard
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

// ── Section Divider ──────────────────────────────────────────────────────────
function SectionDivider({ label, icon }) {
  return (
    <View style={S.sectionDivider}>
      <View style={S.sectionDividerLine} />
      <View style={S.sectionDividerLabel}>
        {icon}
        <Text color="#FF5C00" fontSize={rf(11)} fontWeight="700"
          letterSpacing={1} style={{ fontFamily: F.bold, textTransform: 'uppercase' }}>{label}</Text>
      </View>
      <View style={S.sectionDividerLine} />
    </View>
  );
}

// ── Bar Card ─────────────────────────────────────────────────────────────────
function BarCard({ item, index, onPress, isFav, onToggleFav, savingFav }) {
  const a = ACCENT[index % ACCENT.length];
  const IC = ICON_MAP[item.rawType] || Wine;
  const isOpen = item.isOpen;
  const hasStatus = item.hasStatusInfo;

  // Amenity badges
  const amenityBadges = [];
  if (item.amenities?.wifi)          amenityBadges.push({ label: 'Wi-Fi',    color: '#3B82F6' });
  if (item.amenities?.delivery)      amenityBadges.push({ label: 'Delivery', color: '#FF5C00' });
  if (item.amenities?.takeaway)      amenityBadges.push({ label: 'Takeaway', color: '#FB923C' });
  if (item.amenities?.outdoorSeating)amenityBadges.push({ label: 'Outdoor',  color: '#22C55E' });
  if (item.amenities?.vegetarian)    amenityBadges.push({ label: 'Veg',      color: '#22C55E' });
  if (item.amenities?.acceptsCards)  amenityBadges.push({ label: 'Cards',    color: '#A78BFA' });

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

          {/* Status badge — only shown when hours are configured */}
          {hasStatus && (
            <View style={[S.statusBadgeOverlay, {
              backgroundColor: isOpen ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)',
              right: rp(12), left: 'auto',
            }]}>
              <View style={S.statusDot} />
              <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold }}>
                {isOpen ? 'Open' : 'Closed'}
              </Text>
            </View>
          )}

          {/* Category badge top-left */}
          <View style={[S.statusBadgeOverlay, { backgroundColor: 'rgba(0,0,0,0.55)' }]}>
            <IC size={rs(10)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800" style={{ fontFamily: F.bold }}>
              {item.type}
            </Text>
          </View>

          {/* Heart button */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={(e) => { e.stopPropagation?.(); onToggleFav?.(item); }}
            style={[S.cardHeart, isFav && S.cardHeartActive]}
          >
            {savingFav
              ? <Spinner size="small" color="#fff" />
              : <Heart size={rs(16)} color="#fff" fill={isFav ? '#fff' : 'transparent'} />}
          </TouchableOpacity>

          {/* Name + address overlay at bottom of image */}
          {item.image && (
            <View style={S.cardImageTextOverlay}>
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
                style={{ fontFamily: F.bold, flex: 1, marginRight: rp(8) }}>{item.name}</Text>
              {item.shortAddress ? (
                <View style={S.distancePill}>
                  <MapPin size={rs(9)} color="#FFFFFF" />
                  <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                    {item.shortAddress}
                  </Text>
                </View>
              ) : null}
            </View>
          )}
        </View>

        {/* Info below image */}
        <View style={S.barBody}>
          {!item.image && (
            <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
              style={{ fontFamily: F.bold, marginBottom: rp(6) }}>{item.name}</Text>
          )}

          {/* Row 1: address + cuisine tags */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), flexWrap: 'wrap' }}>
            {item.shortAddress ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                <MapPin size={rs(11)} color="#FF5C00" />
                <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  {item.shortAddress}
                </Text>
              </View>
            ) : null}
            {item.cuisineLabel ? (
              <>
                <View style={{ width: 3, height: 3, borderRadius: 1.5, backgroundColor: 'rgba(255,255,255,0.3)' }} />
                <Text color="rgba(255,255,255,0.65)" fontSize={rf(11.5)} numberOfLines={1}
                  style={{ fontFamily: F.regular, flex: 1 }}>
                  {item.cuisineLabel}
                </Text>
              </>
            ) : null}
          </View>

          {/* Row 2: description snippet */}
          {item.description ? (
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} numberOfLines={2}
              style={{ fontFamily: F.regular, marginTop: rp(6), lineHeight: rf(16) }}>
              {item.description}
            </Text>
          ) : null}

          {/* Row 3: rating + amenity badges */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(8), flexWrap: 'wrap' }}>
            {item.ratingValue > 0 && (
              <View style={[S.tag, { backgroundColor: 'rgba(251,191,36,0.1)', borderColor: 'rgba(251,191,36,0.25)', flexDirection: 'row', alignItems: 'center', gap: 3 }]}>
                <Text color="#FBBF24" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>★ {item.ratingValue.toFixed(1)}</Text>
              </View>
            )}
            {amenityBadges.slice(0, 3).map(b => (
              <View key={b.label} style={[S.tag, { backgroundColor: `${b.color}12`, borderColor: `${b.color}25` }]}>
                <Text color={b.color} fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>{b.label}</Text>
              </View>
            ))}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

// ── Skeleton Card ─────────────────────────────────────────────────────────────
function SkeletonCard() {
  return (
    <View style={S.barItem}>
      <View style={[S.cardImageWrap, { backgroundColor: 'rgba(255,255,255,0.04)' }]}>
        <ActivityIndicator size="small" color="rgba(255,159,67,0.4)"
          style={{ position: 'absolute', top: '50%', left: '50%', marginTop: -10, marginLeft: -10 }} />
      </View>
      <View style={S.barBody}>
        <View style={{ height: rs(16), width: '60%', backgroundColor: 'rgba(255,255,255,0.06)', borderRadius: rs(4), marginBottom: rp(8) }} />
        <View style={{ height: rs(12), width: '40%', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(4), marginBottom: rp(10) }} />
        <View style={{ height: rs(14), width: '30%', backgroundColor: 'rgba(255,159,67,0.1)', borderRadius: rs(10) }} />
      </View>
    </View>
  );
}

// ── MAIN SCREEN ───────────────────────────────────────────────────────────────
export default function BarsScreen({ onSelectBar }) {
  const { showToast } = useToast();

  const CATEGORIES = useMemo(() => ['All', 'Bars', 'Clubs', 'Restaurants', 'Cafes', 'Brewery', 'Wine'], []);
  const FILTERS    = useMemo(() => ['Latest', 'Open Now', 'Top Rated'], []);

  // ── State ──────────────────────────────────────────────────────────────────
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeFilter,   setActiveFilter]   = useState('Latest');
  const [favBars,        setFavBars]        = useState({});
  const [savingBar,      setSavingBar]      = useState(null);
  const [bars,           setBars]           = useState([]);
  const [loading,        setLoading]        = useState(true);
  const [refreshing,     setRefreshing]     = useState(false);
  const [error,          setError]          = useState(null);
  const [searchInput,    setSearchInput]    = useState('');
  const [searchQuery,    setSearchQuery]    = useState('');
  const searchTimer = useRef(null);

  // Top tab: 'discover' | 'vendors'
  const [topTab,          setTopTab]          = useState('discover');
  const [vendors,         setVendors]         = useState([]);
  const [vendorsLoading,  setVendorsLoading]  = useState(false);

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
    if (activeFilter === 'Open Now')   list = list.filter(b => b.isOpen);
    if (activeFilter === 'Top Rated')  list = [...list].sort((a, b) => b.ratingValue - a.ratingValue);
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

        {/* HEADER */}
        <View style={S.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
            <View style={S.headerIcon}>
              <Wine size={rs(18)} color="#FF5C00" />
            </View>
            <View>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.medium }}>
                Curated by DrinkBuddy
              </Text>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" letterSpacing={-0.6}
                style={{ fontFamily: F.bold, marginTop: rp(-2) }}>Discover Places</Text>
            </View>
          </View>
        </View>

        {/* TOP TABS */}
        <View style={{ flexDirection: 'row', marginHorizontal: rp(16), marginBottom: rp(16), gap: rp(10) }}>
          {[
            { id: 'discover', label: 'Discover', sub: 'Curated bars & clubs', emoji: '🍻', color: '#FF5C00' },
            { id: 'vendors',  label: 'Vendors',  sub: 'Verified profiles',    emoji: '🏢', color: '#A78BFA' },
          ].map(t => {
            const on = topTab === t.id;
            return (
              <TouchableOpacity key={t.id} activeOpacity={0.88} onPress={() => setTopTab(t.id)}
                style={{
                  flex: 1, paddingVertical: rp(12), paddingHorizontal: rp(12),
                  borderRadius: rs(16),
                  backgroundColor: on ? t.color : 'rgba(255,255,255,0.04)',
                  borderWidth: 1.5,
                  borderColor: on ? t.color : 'rgba(255,255,255,0.08)',
                  flexDirection: 'row', alignItems: 'center', gap: rp(10),
                }}
              >
                <View style={{
                  width: rs(38), height: rs(38), borderRadius: rs(12),
                  backgroundColor: on ? 'rgba(16,10,3,0.18)' : `${t.color}20`,
                  borderWidth: 1, borderColor: on ? 'rgba(16,10,3,0.28)' : `${t.color}40`,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Text style={{ fontSize: rf(18) }}>{t.emoji}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text color={on ? '#100A03' : '#FFFFFF'} fontSize={rf(13.5)} fontWeight="900"
                    letterSpacing={-0.2} style={{ fontFamily: F.bold }}>{t.label}</Text>
                  <Text color={on ? 'rgba(16,10,3,0.65)' : 'rgba(255,255,255,0.5)'}
                    fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: 1 }}>
                    {t.sub}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* SEARCH BAR */}
        <View style={{ paddingHorizontal: rp(18), marginBottom: rp(16) }}>
          <View style={S.searchBar}>
            <View style={S.searchIconWrap}>
              <Search size={rs(15)} color="#FF5C00" />
            </View>
            <TextInput
              style={S.searchInput}
              value={searchInput}
              onChangeText={setSearchInput}
              placeholder={topTab === 'vendors' ? 'Search vendors, businesses…' : 'Search bars, clubs, restaurants…'}
              placeholderTextColor="rgba(255,255,255,0.4)"
            />
            {searchInput.length > 0 && (
              <TouchableOpacity onPress={() => setSearchInput('')} style={{ padding: rp(6) }}>
                <XIcon size={rs(14)} color="rgba(255,255,255,0.5)" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* VENDORS TAB */}
        {topTab === 'vendors' && (
          <View style={{ paddingHorizontal: rp(18), paddingBottom: rp(40) }}>
            {vendorsLoading ? (
              <View style={{ paddingVertical: rp(60), alignItems: 'center' }}>
                <WineGlassLoader size="large" color="#FF5C00" />
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(12)} marginTop={rp(10)} style={{ fontFamily: F.medium }}>Loading vendors…</Text>
              </View>
            ) : vendors.length === 0 ? (
              <View style={S.emptyState}>
                <Text color="#FFFFFF" fontSize={rf(14.5)} fontWeight="900" style={{ fontFamily: F.bold }}>No vendors found</Text>
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(11.5)} marginTop={rp(5)} textAlign="center"
                  style={{ fontFamily: F.regular, paddingHorizontal: rp(40) }}>
                  {searchQuery ? `No matches for "${searchQuery}"` : 'Approved vendors will appear here'}
                </Text>
              </View>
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

        {/* DISCOVER TAB */}
        {topTab === 'discover' && (
          <>
            {/* Filter + Category pills */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              contentContainerStyle={{ paddingHorizontal: rp(18), gap: rp(6), marginBottom: rp(18) }}>
              {FILTERS.map(f => {
                const active = f === activeFilter;
                return (
                  <TouchableOpacity key={f} activeOpacity={0.7} onPress={() => setActiveFilter(f)}>
                    <View style={[S.filterPill, active && S.filterPillActive]}>
                      {active && <View style={S.filterPillDot} />}
                      <Text color={active ? '#FFFFFF' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)}
                        fontWeight={active ? '700' : '600'}
                        style={{ fontFamily: active ? F.semibold : F.regular }}>{f}</Text>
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
                      <Text color={active ? '#FF5C00' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)}
                        fontWeight={active ? '700' : '600'}
                        style={{ fontFamily: active ? F.semibold : F.regular }}>{c}</Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </ScrollView>

            {/* Content */}
            {loading ? (
              <View>{[0,1,2,3].map(i => <SkeletonCard key={i} />)}</View>
            ) : error ? (
              <View style={S.emptyState}>
                <View style={[S.emptyIconWrap, { backgroundColor: 'rgba(239,68,68,0.08)' }]}>
                  <XIcon size={rs(28)} color="#EF4444" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700"
                  style={{ fontFamily: F.bold, marginTop: rp(14) }}>Unable to load</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)}
                  style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18), paddingHorizontal: rp(40) }}>
                  {error}
                </Text>
                <TouchableOpacity onPress={() => loadBars()} style={{ marginTop: rp(16) }}>
                  <View style={{ backgroundColor: '#FF5C00', paddingHorizontal: rp(22), paddingVertical: rp(10), borderRadius: rs(999) }}>
                    <Text color="#0F1118" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.bold }}>Try Again</Text>
                  </View>
                </TouchableOpacity>
              </View>
            ) : processed.length === 0 ? (
              <View style={S.emptyState}>
                <View style={S.emptyIconWrap}>
                  <Wine size={rs(28)} color="#FF5C00" />
                </View>
                <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700"
                  style={{ fontFamily: F.bold, marginTop: rp(14) }}>
                  {searchQuery ? 'No matches' : bars.length === 0 ? 'No bars yet' : 'No results'}
                </Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)}
                  style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18), paddingHorizontal: rp(40) }}>
                  {searchQuery
                    ? `Nothing matches "${searchQuery}".`
                    : bars.length === 0
                      ? 'The admin hasn\'t added any bars yet. Check back soon!'
                      : activeFilter === 'Open Now'
                        ? 'No bars are open right now. Try "Latest" instead.'
                        : 'No bars match the selected category.'}
                </Text>
              </View>
            ) : (
              <View style={{ gap: 0 }}>
                {featuredItems.length > 0 && (
                  <>
                    <SectionDivider label="Featured" icon={<Flame size={rs(13)} color="#FF5C00" />} />
                    {featuredItems.map((item, i) => (
                      <BarCard key={item.id} item={item} index={i}
                        onPress={() => onSelectBar?.(item._venue || item)}
                        isFav={!!favBars[item.name]}
                        onToggleFav={toggleBarFav}
                        savingFav={savingBar === item.name} />
                    ))}
                  </>
                )}
                {recentItems.length > 0 && (
                  <>
                    <SectionDivider label="Recently Added" icon={<Star size={rs(13)} color="#FF5C00" />} />
                    {recentItems.map((item, i) => (
                      <BarCard key={item.id} item={item} index={featuredItems.length + i}
                        onPress={() => onSelectBar?.(item._venue || item)}
                        isFav={!!favBars[item.name]}
                        onToggleFav={toggleBarFav}
                        savingFav={savingBar === item.name} />
                    ))}
                  </>
                )}
                {topPickItems.length > 0 && (
                  <>
                    <SectionDivider label="More Places" icon={<MapPin size={rs(13)} color="#FF5C00" />} />
                    {topPickItems.map((item, i) => (
                      <BarCard key={item.id} item={item}
                        index={featuredItems.length + recentItems.length + i}
                        onPress={() => onSelectBar?.(item._venue || item)}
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

  header: {
    paddingTop: safeTop + rp(12),
    paddingHorizontal: rp(18),
    paddingBottom: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.1)',
  },
  headerIcon: {
    width: rs(48), height: rs(48), borderRadius: rs(14),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },

  searchBar: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    backgroundColor: 'rgba(14,14,14,0.6)', borderRadius: rs(14),
    height: rs(50), paddingHorizontal: rp(6),
    borderWidth: 1, borderBottomWidth: 2, borderColor: 'rgba(255,159,67,0.15)',
  },
  searchIconWrap: {
    width: rs(38), height: rs(38), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  searchInput: {
    flex: 1, fontSize: rf(14), color: '#FFFFFF', height: '100%', fontFamily: F.regular,
  },

  filterPill: {
    backgroundColor: 'rgba(14,14,14,0.6)', borderRadius: rs(12), height: rs(40),
    paddingHorizontal: rp(16), alignItems: 'center', justifyContent: 'center',
    flexDirection: 'row', gap: rp(5),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },
  filterPillActive: { backgroundColor: '#FF5C00', borderColor: 'rgba(255,159,67,0.3)' },
  filterPillDot: { width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#FFFFFF' },
  filterDivider: { width: rs(1), height: rs(20), backgroundColor: 'rgba(255,255,255,0.1)', alignSelf: 'center', marginHorizontal: rp(6) },

  categoryPill: {
    backgroundColor: 'rgba(14,14,14,0.6)', borderRadius: rs(12), height: rs(40),
    paddingHorizontal: rp(16), alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },
  categoryPillActive: { borderColor: 'rgba(255,159,67,0.3)', backgroundColor: 'rgba(255,159,67,0.15)' },

  sectionDivider: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    marginTop: rp(20), marginBottom: rp(14), paddingHorizontal: rp(18),
  },
  sectionDividerLine: { flex: 1, height: rs(1), backgroundColor: 'rgba(255,255,255,0.1)' },
  sectionDividerLabel: {
    flexDirection: 'row', alignItems: 'center', gap: rp(5),
    paddingHorizontal: rp(12), paddingVertical: rp(6),
    backgroundColor: 'rgba(255,159,67,0.1)', borderRadius: rs(10),
  },

  barItem: {
    backgroundColor: 'rgba(14,14,14,0.6)', borderRadius: rs(16),
    overflow: 'hidden', marginHorizontal: rp(18), marginBottom: rp(12),
    borderWidth: 1, borderBottomWidth: 2, borderColor: 'rgba(255,159,67,0.15)',
  },

  cardImageWrap: {
    height: rs(200), position: 'relative', overflow: 'hidden', backgroundColor: 'rgba(0,0,0,0.3)',
  },
  cardImage: { width: '100%', height: '100%' },
  cardImageOverlay: { position: 'absolute', bottom: 0, left: 0, right: 0, height: rs(120) },
  cardImagePlaceholder: { width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' },
  cardPlaceholderIcon: { width: rs(80), height: rs(80), borderRadius: rs(20), alignItems: 'center', justifyContent: 'center' },
  cardImageTextOverlay: {
    position: 'absolute', bottom: rp(16), left: rp(16), right: rp(16),
    flexDirection: 'row', alignItems: 'center',
  },
  distancePill: {
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.6)', paddingHorizontal: rp(10), paddingVertical: rp(6),
    borderRadius: rs(10), borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },

  statusBadgeOverlay: {
    position: 'absolute', top: rp(12), left: rp(12),
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    paddingHorizontal: rp(10), paddingVertical: rp(6), borderRadius: rs(10),
  },
  statusDot: { width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#FFFFFF' },

  cardHeart: {
    position: 'absolute', top: rp(12), right: rp(12),
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.2)',
  },
  cardHeartActive: { backgroundColor: '#FF5C00', borderColor: 'rgba(255,159,67,0.3)' },

  barBody: { paddingHorizontal: rp(16), paddingVertical: rp(14) },

  tag: {
    borderRadius: rs(10), paddingHorizontal: rp(12), paddingVertical: rp(5),
    borderWidth: 1,
  },

  emptyState: {
    backgroundColor: 'rgba(14,14,14,0.6)', borderRadius: rs(16),
    padding: rp(40), alignItems: 'center',
    marginHorizontal: rp(18),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },
  emptyIconWrap: {
    width: rs(72), height: rs(72), borderRadius: rs(18),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
});
