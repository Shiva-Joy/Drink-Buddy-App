import React, { useMemo, useState, useEffect, useCallback } from 'react';
import { TouchableOpacity, Platform, View, ScrollView, Image, StyleSheet, TextInput } from 'react-native';
import { Text, Spinner } from 'tamagui';
import { MapPin, Flame, Star, Wine, UtensilsCrossed, ChevronRight, Beer, Martini, Coffee, Grape, Heart, Search, SlidersHorizontal } from '@tamagui/lucide-icons';
import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const ICON_MAP = {
  'Wine Bar': Wine, 'Whiskey Bar': Grape, 'Rooftop Bar': Martini,
  'Restaurant': UtensilsCrossed, 'Craft Beer': Beer, 'Bar & Grill': UtensilsCrossed,
  'Cocktail Bar': Martini, 'Cafe': Coffee, 'Premium Lounge': Wine,
};

const ACCENT = [
  { c: '#C084FC', bg: 'rgba(192,132,252,0.12)', ring: 'rgba(192,132,252,0.25)' },
  { c: '#E67A30', bg: 'rgba(230,122,48,0.12)', ring: 'rgba(230,122,48,0.25)' },
  { c: '#3B82F6', bg: 'rgba(59,130,246,0.12)', ring: 'rgba(59,130,246,0.25)' },
  { c: '#C084FC', bg: 'rgba(34,197,94,0.12)', ring: 'rgba(34,197,94,0.25)' },
  { c: '#D8B4FE', bg: 'rgba(216,180,254,0.12)', ring: 'rgba(216,180,254,0.25)' },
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
        <Text color="#C084FC" fontSize={rf(11)} fontWeight="700"
          letterSpacing={1} style={{ fontFamily: F.bold, textTransform: 'uppercase' }}>{label}</Text>
      </View>
      <View style={S.sectionDividerLine} />
    </View>
  );
}

/* --- Bar Card - Modern Minimalistic --- */
function BarCard({ item, index, onPress, isFav, onToggleFav, savingFav }) {
  const a = ACCENT[index % ACCENT.length];
  const IC = ICON_MAP[item.type] || Wine;
  const isOpen = item.status === 'Open';
  const tags = TAG_LABELS[item.type] || [item.type];
  const ratingNum = parseFloat(item.rating) || 0;

  return (
    <TouchableOpacity activeOpacity={0.88} onPress={onPress} style={{ width: '100%' }}>
      <View style={S.barItem}>
        {/* Image / Gradient placeholder */}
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

          {/* Bottom gradient overlay for text readability on images */}
          {item.image && (
            <View style={[S.cardImageOverlay, { backgroundColor: 'rgba(0,0,0,0.4)' }]} />
          )}

          {/* Status badge on image */}
          {item.status && (
            <View style={[
              S.statusBadgeOverlay,
              { backgroundColor: isOpen ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)' },
            ]}>
              <View style={S.statusDot} />
              <Text color="#FFFFFF" fontSize={rf(9)} fontWeight="800"
                style={{ fontFamily: F.bold }}>{item.status}</Text>
            </View>
          )}

          {/* Heart button overlay - glass effect */}
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={(e) => { e.stopPropagation?.(); onToggleFav?.(item); }}
            style={[S.cardHeart, isFav && S.cardHeartActive]}
          >
            {savingFav ? (
              <Spinner size="small" color="#fff" />
            ) : (
              <Heart size={rs(16)} color="#fff" fill={isFav ? '#fff' : 'transparent'} />
            )}
          </TouchableOpacity>

          {/* Name + distance overlay at bottom of image */}
          {item.image && (
            <View style={S.cardImageTextOverlay}>
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
                style={{ fontFamily: F.bold, flex: 1, marginRight: rp(8) }}>{item.name}</Text>
              <View style={S.distancePill}>
                <MapPin size={rs(9)} color="#FFFFFF" />
                <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="600"
                  style={{ fontFamily: F.semibold }}>{item.distance}</Text>
              </View>
            </View>
          )}
        </View>

        {/* Info below image */}
        <View style={S.barBody}>
          {/* Name row (only when no image, since name is on overlay) */}
          {!item.image && (
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(14) }}>
              <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="800" numberOfLines={1}
                style={{ flex: 1, marginRight: rp(8), fontFamily: F.bold }}>{item.name}</Text>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                {item.price && (
                  <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>{item.price}</Text>
                )}
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular }}>{item.distance}</Text>
              </View>
            </View>
          )}

          {/* Rating + Price row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(2) }}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <Star key={s} size={rs(12)} color={s <= Math.round(ratingNum) ? '#C084FC' : 'rgba(255,255,255,0.2)'}
                    fill={s <= Math.round(ratingNum) ? '#C084FC' : 'transparent'} />
                ))}
              </View>
              <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700"
                style={{ fontFamily: F.bold }}>{item.rating}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
              {item.price && item.image && (
                <Text color="rgba(255,255,255,0.7)" fontSize={rf(12)} fontWeight="700"
                  style={{ fontFamily: F.semibold }}>{item.price}</Text>
              )}
              {!item.image && item.status && (
                <View style={[S.statusBadgeInline, { backgroundColor: isOpen ? 'rgba(34,197,94,0.15)' : 'rgba(255,107,107,0.15)' }]}>
                  <View style={{ width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: isOpen ? '#C084FC' : '#EF4444' }} />
                  <Text color={isOpen ? '#C084FC' : '#EF4444'} fontSize={rf(10)} fontWeight="700"
                    style={{ fontFamily: F.semibold }}>{item.status}</Text>
                </View>
              )}
            </View>
          </View>

          {/* Tags */}
          <View style={{ flexDirection: 'row', gap: rp(5), marginTop: rp(8) }}>
            {tags.map((tag) => (
              <View key={tag} style={S.tag}>
                <Text color="#C084FC" fontSize={rf(10)} fontWeight="700"
                  style={{ fontFamily: F.semibold }}>{tag}</Text>
              </View>
            ))}
          </View>
        </View>
        <View style={S.barDivider} />
      </View>
    </TouchableOpacity>
  );
}

/* --- MAIN SCREEN --- */
export default function BarsScreen({ onSelectBar }) {
  const { showToast } = useToast();
  const categories = useMemo(() => ['All', 'Bars', 'Restaurants', 'Wine', 'Cocktails', 'Whiskey', 'Beer'], []);
  const filters = useMemo(() => ['Nearby', 'Open Now', 'Top Rated'], []);
  const [activeCategory, setActiveCategory] = useState('All');
  const [activeFilter, setActiveFilter] = useState('Nearby');
  const [favBars, setFavBars] = useState({});
  const [savingBar, setSavingBar] = useState(null);

  useEffect(() => {
    const loadFavs = async () => {
      try {
        const result = await api.getFavorites('bar');
        const favs = Array.isArray(result) ? result : result?.favorites || [];
        const map = {};
        favs.forEach(f => { if (f.barName) map[f.barName] = f._id; });
        setFavBars(map);
      } catch (e) { console.warn('[BarsScreen] load favorites failed:', e?.message); }
    };
    loadFavs();
  }, []);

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
  }, [favBars, savingBar]);

  const featured = useMemo(() => [
    { name: 'The Velvet Room', type: 'Premium Lounge', distance: '0.5 km', rating: '4.9', status: 'Open', price: '$$$', image: 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=400&h=300&fit=crop', gallery: ['https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=600&fit=crop', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600&fit=crop', 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=600&fit=crop', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600&fit=crop'] },
    { name: 'Golden Hour', type: 'Rooftop Bar', distance: '1.0 km', rating: '4.8', status: 'Open', price: '$$', image: 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=400&h=300&fit=crop', gallery: ['https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600&fit=crop', 'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=600&fit=crop', 'https://images.unsplash.com/photo-1525268323446-0505b6fe7778?w=600&fit=crop'] },
    { name: 'La Maison', type: 'Wine Bar', distance: '0.7 km', rating: '4.8', status: 'Open', price: '$$$', image: 'https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=400&h=300&fit=crop', gallery: ['https://images.unsplash.com/photo-1543007630-9710e4a00a20?w=600&fit=crop', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600&fit=crop', 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=600&fit=crop'] },
  ], []);

  const nearMe = useMemo(() => [
    { name: 'Velvet Cork', type: 'Wine Bar', distance: '0.8 km', rating: '4.6', status: 'Open', price: '$$', image: 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600&fit=crop', 'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=600&fit=crop'] },
    { name: 'Copper & Oak', type: 'Whiskey Bar', distance: '1.2 km', rating: '4.5', status: 'Open', price: '$$', image: 'https://images.unsplash.com/photo-1525268323446-0505b6fe7778?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1525268323446-0505b6fe7778?w=600&fit=crop', 'https://images.unsplash.com/photo-1572116469696-31de0f17cc34?w=600&fit=crop'] },
    { name: 'Noir Terrace', type: 'Rooftop Bar', distance: '1.6 km', rating: '4.4', status: 'Closed', price: '$$', image: 'https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1566417713940-fe7c737a9ef2?w=600&fit=crop', 'https://images.unsplash.com/photo-1514933651103-005eec06c04b?w=600&fit=crop'] },
  ], []);

  const topPicks = useMemo(() => [
    { name: 'Grape & Grain', type: 'Restaurant', distance: '2.3 km', rating: '4.7', status: 'Open', price: '$$', image: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&fit=crop', 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&fit=crop'] },
    { name: 'Midnight Tap', type: 'Craft Beer', distance: '2.8 km', rating: '4.6', status: 'Open', price: '$', image: 'https://images.unsplash.com/photo-1436076863939-06870fe779c2?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1436076863939-06870fe779c2?w=600&fit=crop'] },
    { name: 'Saffron Lounge', type: 'Bar & Grill', distance: '3.1 km', rating: '4.5', status: 'Open', price: '$$', image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&fit=crop', 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&fit=crop'] },
    { name: 'Citrus Cellar', type: 'Cocktail Bar', distance: '3.5 km', rating: '4.6', status: 'Closed', price: '$$', image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=400&h=200&fit=crop', gallery: ['https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&fit=crop', 'https://images.unsplash.com/photo-1470337458703-46ad1756a187?w=600&fit=crop'] },
  ], []);

  const matchCategory = (item) => {
    if (activeCategory === 'All') return true;
    const c = activeCategory.toLowerCase();
    return item.type.toLowerCase().includes(c) || item.name.toLowerCase().includes(c);
  };

  const allBars = [...featured, ...nearMe, ...topPicks].filter(matchCategory);

  /* Split bars back into sections for dividers */
  const featuredFiltered = featured.filter(matchCategory);
  const nearMeFiltered = nearMe.filter(matchCategory);
  const topPicksFiltered = topPicks.filter(matchCategory);

  return (
    <View style={S.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rp(40) }}>

        {/* === HEADER - Modern Minimalistic === */}
        <View style={S.header}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
            <View style={S.headerIcon}>
              <MapPin size={rs(18)} color="#C084FC" />
            </View>
            <View>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} fontWeight="500"
                style={{ fontFamily: F.medium }}>Explore</Text>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" letterSpacing={-0.6}
                style={{ fontFamily: F.bold, marginTop: rp(-2) }}>Discover Bars</Text>
            </View>
          </View>
          <TouchableOpacity activeOpacity={0.7}>
            <View style={S.filterIconBtn}>
              <SlidersHorizontal size={rs(16)} color="#FFFFFF" />
            </View>
          </TouchableOpacity>
        </View>

        {/* === SEARCH BAR - Modern Card === */}
        <View style={{ paddingHorizontal: rp(18), marginBottom: rp(16) }}>
          <View style={S.searchBar}>
            <View style={S.searchIconWrap}>
              <Search size={rs(15)} color="#C084FC" />
            </View>
            <TextInput
              style={S.searchInput}
              placeholder="Search bars, locations..."
              placeholderTextColor="rgba(255,255,255,0.4)"
            />
          </View>
        </View>

        {/* === FILTER TABS - Modern Pills === */}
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
                  <Text color={active ? '#C084FC' : 'rgba(255,255,255,0.5)'} fontSize={rf(12)} fontWeight={active ? '700' : '600'}
                    style={{ fontFamily: active ? F.semibold : F.regular }}>{c}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {/* === BAR CARDS LIST WITH SECTION DIVIDERS === */}
        <View style={{ paddingHorizontal: 0 }}>
          {allBars.length > 0 ? (
            <View style={{ gap: 0 }}>
              {/* Featured Section */}
              {featuredFiltered.length > 0 && (
                <>
                  <SectionDivider label="Featured" icon={<Flame size={rs(13)} color="#C084FC" />} />
                  {featuredFiltered.map((item, i) => (
                    <BarCard
                      key={item.name}
                      item={item}
                      index={i}
                      onPress={() => onSelectBar?.(item)}
                      isFav={!!favBars[item.name]}
                      onToggleFav={toggleBarFav}
                      savingFav={savingBar === item.name}
                    />
                  ))}
                </>
              )}

              {/* Near Me Section */}
              {nearMeFiltered.length > 0 && (
                <>
                  <SectionDivider label="Near Me" icon={<MapPin size={rs(13)} color="#C084FC" />} />
                  {nearMeFiltered.map((item, i) => (
                    <BarCard
                      key={item.name}
                      item={item}
                      index={featuredFiltered.length + i}
                      onPress={() => onSelectBar?.(item)}
                      isFav={!!favBars[item.name]}
                      onToggleFav={toggleBarFav}
                      savingFav={savingBar === item.name}
                    />
                  ))}
                </>
              )}

              {/* Top Picks Section */}
              {topPicksFiltered.length > 0 && (
                <>
                  <SectionDivider label="Top Picks" icon={<Star size={rs(13)} color="#C084FC" />} />
                  {topPicksFiltered.map((item, i) => (
                    <BarCard
                      key={item.name}
                      item={item}
                      index={featuredFiltered.length + nearMeFiltered.length + i}
                      onPress={() => onSelectBar?.(item)}
                      isFav={!!favBars[item.name]}
                      onToggleFav={toggleBarFav}
                      savingFav={savingBar === item.name}
                    />
                  ))}
                </>
              )}
            </View>
          ) : (
            <View style={S.emptyState}>
              <View style={S.emptyIconWrap}>
                <Search size={rs(28)} color="#C084FC" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700"
                style={{ fontFamily: F.bold, marginTop: rp(14) }}>No Results</Text>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="500"
                style={{ fontFamily: F.regular, marginTop: rp(5), textAlign: 'center', lineHeight: rf(18) }}>
                No bars match "{activeCategory}". Try a different category.
              </Text>
            </View>
          )}
        </View>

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
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  filterIconBtn: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(14),
    backgroundColor: 'rgba(26,29,41,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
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
    borderColor: 'rgba(192,132,252,0.15)',
  },
  searchIconWrap: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.12)',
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
    borderColor: 'rgba(192,132,252,0.15)',
  },
  filterPillActive: {
    backgroundColor: '#C084FC',
    borderColor: 'rgba(192,132,252,0.3)',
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
    borderColor: 'rgba(192,132,252,0.15)',
  },
  categoryPillActive: {
    borderColor: 'rgba(192,132,252,0.3)',
    backgroundColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(192,132,252,0.1)',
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
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: '#C084FC',
    borderColor: 'rgba(192,132,252,0.3)',
  },

  /* Bar Body - Compact */
  barBody: {
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
  },

  /* Tags - Modern Pills */
  tag: {
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderRadius: rs(10),
    paddingHorizontal: rp(12),
    paddingVertical: rp(5),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },

  /* Empty State - Modern */
  emptyState: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(16),
    padding: rp(40),
    alignItems: 'center',
    marginHorizontal: rp(18),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  emptyIconWrap: {
    width: rs(72),
    height: rs(72),
    borderRadius: rs(18),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
