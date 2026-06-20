
import React, { useEffect, useMemo, useState, useCallback } from 'react';
import {
  View, ScrollView, TouchableOpacity, Image, FlatList, RefreshControl,
  ActivityIndicator, TextInput, StyleSheet, StatusBar,
  Text as RNText, Dimensions,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import {
  ChevronLeft, Search, Star, Wine,
  Sparkles, X, RefreshCw, AlertCircle, TrendingUp, Flame, Globe2,
  SlidersHorizontal,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { F } from '../utils/fonts';
import { safeTop, safeBottom, rs, rf, rp } from '../utils/responsive';

const BRAND = '#FF5C00';
const COCKTAIL_DB = 'https://www.thecocktaildb.com/api/json/v1/1';
const SAMPLE_BASE = 'https://api.sampleapis.com';
const { width: SCREEN_W } = Dimensions.get('window');
const CARD_W = (SCREEN_W - rp(14) * 2 - rp(10)) / 2;

const SOURCES = [
  { id: 'cocktails',  label: 'Cocktails',  emoji: '🍸' },
  { id: 'beverages',  label: 'Worldwide',  emoji: '🌍' },
];

const CATEGORIES = [
  { id: 'all',           label: 'All',       emoji: '🍹', tone: '#FF5C00' },
  { id: 'Cocktail',      label: 'Cocktails', emoji: '🍸', tone: '#A855F7' },
  { id: 'Ordinary Drink',label: 'Classics',  emoji: '🥃', tone: '#F59E0B' },
  { id: 'Shot',          label: 'Shots',     emoji: '🥂', tone: '#3B82F6' },
  { id: 'Beer',          label: 'Beer',      emoji: '🍺', tone: '#EAB308' },
  { id: 'Punch / Party Drink', label: 'Party', emoji: '🎉', tone: '#EC4899' },
  { id: 'Other / Unknown', label: 'Other',   emoji: '✨', tone: '#10B981' },
];

const OFF_CATEGORIES = [
  { id: 'all',          label: 'All',         emoji: '🍾', tone: '#FF5C00', endpoints: ['beers/ale','beers/stouts','wines/reds','wines/whites','wines/sparkling','wines/rose'] },
  { id: 'beers/ale',    label: 'Ales',        emoji: '🍺', tone: '#EAB308', endpoints: ['beers/ale'] },
  { id: 'beers/stouts', label: 'Stouts',      emoji: '🍺', tone: '#78350F', endpoints: ['beers/stouts'] },
  { id: 'wines/reds',   label: 'Red Wine',    emoji: '🍷', tone: '#DC2626', endpoints: ['wines/reds'] },
  { id: 'wines/whites', label: 'White Wine',  emoji: '🥂', tone: '#FCD34D', endpoints: ['wines/whites'] },
  { id: 'wines/sparkling', label: 'Sparkling', emoji: '🍾', tone: '#FBBF24', endpoints: ['wines/sparkling'] },
  { id: 'wines/rose',   label: 'Rosé',        emoji: '🌹', tone: '#F472B6', endpoints: ['wines/rose'] },
  { id: 'wines/dessert',label: 'Dessert',     emoji: '🍰', tone: '#A855F7', endpoints: ['wines/dessert'] },
  { id: 'wines/port',   label: 'Port',        emoji: '🍷', tone: '#7F1D1D', endpoints: ['wines/port'] },
];

const ALCOHOL_TYPES = [
  { id: 'all',         label: 'All',         emoji: '🍾' },
  { id: 'Vodka',       label: 'Vodka',       emoji: '🍶' },
  { id: 'Rum',         label: 'Rum',         emoji: '🥃' },
  { id: 'Gin',         label: 'Gin',         emoji: '🍸' },
  { id: 'Tequila',     label: 'Tequila',     emoji: '🌵' },
  { id: 'Whiskey',     label: 'Whiskey',     emoji: '🥃' },
  { id: 'Bourbon',     label: 'Bourbon',     emoji: '🥃' },
  { id: 'Brandy',      label: 'Brandy',      emoji: '🍷' },
  { id: 'Champagne',   label: 'Champagne',   emoji: '🍾' },
  { id: 'Wine',        label: 'Wine',        emoji: '🍷' },
  { id: 'Beer',        label: 'Beer',        emoji: '🍺' },
  { id: 'Cognac',      label: 'Cognac',      emoji: '🥃' },
  { id: 'Scotch',      label: 'Scotch',      emoji: '🥃' },
];

export default function ExploreScreen({ onBack, onSelectDrink }) {
  const [drinks, setDrinks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [search, setSearch] = useState('');
  const [activeCat, setActiveCat] = useState('all');
  const [activeSpirit, setActiveSpirit] = useState('all');
  const [activeOffCat, setActiveOffCat] = useState('all');
  const [dataSource, setDataSource] = useState('cocktails');

  const fetchDrinks = useCallback(async (source, cat, spirit, offCat, q) => {
    try {
      setError(null);

      if (source === 'beverages') {
        const safeJson = async (u) => {
          try {
            const res = await fetch(u, { headers: { Accept: 'application/json' } });
            const text = await res.text();
            if (res.ok && text && (text.trim().startsWith('[') || text.trim().startsWith('{'))) {
              return JSON.parse(text);
            }
          } catch (e) {}
          return [];
        };
        const cc = OFF_CATEGORIES.find(c => c.id === offCat) || OFF_CATEGORIES[0];
        const all = await Promise.all(cc.endpoints.map(ep => safeJson(`${SAMPLE_BASE}/${ep}`)));
        let list = [];
        all.forEach((arr, i) => {
          const ep = cc.endpoints[i];
          const isBeer = ep.startsWith('beers');
          (Array.isArray(arr) ? arr : []).forEach(p => {
            list.push({
              id: 'sa:' + ep + ':' + p.id,
              source: 'beverages',
              name: p.name || p.wine || 'Unknown',
              image: p.image,
              category: isBeer
                ? (ep.endsWith('stouts') ? 'Stout' : 'Ale')
                : ({ 'wines/reds': 'Red Wine', 'wines/whites': 'White Wine', 'wines/sparkling': 'Sparkling', 'wines/rose': 'Rosé', 'wines/dessert': 'Dessert Wine', 'wines/port': 'Port' }[ep] || 'Wine'),
              brand: p.winery || p.name,
              countries: p.location,
              rating: p.rating?.average,
              reviews: p.rating?.reviews,
              price: p.price,
              alcoholic: 'Alcoholic',
            });
          });
        });
        if (q && q.trim()) {
          const needle = q.trim().toLowerCase();
          list = list.filter(p =>
            (p.name || '').toLowerCase().includes(needle) ||
            (p.brand || '').toLowerCase().includes(needle)
          );
        }
        return list.filter(p => !!p.image);
      }

      let url;
      if (q && q.trim()) url = `${COCKTAIL_DB}/search.php?s=${encodeURIComponent(q.trim())}`;
      else if (spirit && spirit !== 'all') url = `${COCKTAIL_DB}/filter.php?i=${encodeURIComponent(spirit)}`;
      else if (cat && cat !== 'all') url = `${COCKTAIL_DB}/filter.php?c=${encodeURIComponent(cat)}`;
      else url = `${COCKTAIL_DB}/filter.php?a=Alcoholic`;
      const res = await fetch(url);
      const data = await res.json();
      return (data.drinks || []).map(d => ({
        id: d.idDrink,
        source: 'cocktails',
        name: d.strDrink,
        image: d.strDrinkThumb,
        category: d.strCategory || cat || 'Cocktail',
        alcoholic: d.strAlcoholic || (spirit !== 'all' ? 'Alcoholic' : undefined),
        glass: d.strGlass,
        instructions: d.strInstructions,
      }));
    } catch (e) {
      console.error('[Explore] fetch failed', e);
      setError('Could not load drinks. Check your connection.');
      return [];
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    fetchDrinks(dataSource, activeCat, activeSpirit, activeOffCat, search).then(list => {
      if (!cancelled) { setDrinks(list); setLoading(false); }
    });
    return () => { cancelled = true; };
  }, [dataSource, activeCat, activeSpirit, activeOffCat, fetchDrinks]);

  useEffect(() => {
    const t = setTimeout(() => {
      setLoading(true);
      fetchDrinks(dataSource, activeCat, activeSpirit, activeOffCat, search).then(list => {
        setDrinks(list); setLoading(false);
      });
    }, 400);
    return () => clearTimeout(t);
  }, [search]);

  const onRefresh = async () => {
    setRefreshing(true);
    const list = await fetchDrinks(dataSource, activeCat, activeSpirit, activeOffCat, search);
    setDrinks(list); setRefreshing(false);
  };

  const featured = useMemo(() => drinks.slice(0, 5), [drinks]);
  const grid = useMemo(() => {
    const rest = drinks.slice(5);
    return rest.length % 2 === 0 ? rest : rest.slice(0, -1);
  }, [drinks]);

  // Stable pseudo-random rating from id (so it doesn't change on re-render)
  const ratingFor = (it) => {
    if (it.rating) return Number(it.rating).toFixed(1);
    const seed = String(it.id).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return (4.0 + ((seed % 10) / 10)).toFixed(1);
  };
  const reviewsFor = (it) => {
    if (it.reviews) return it.reviews;
    const seed = String(it.id).split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return 50 + (seed % 950);
  };

  const renderFeatured = ({ item, index }) => (
    <TouchableOpacity
      activeOpacity={0.88}
      style={S.featCard}
      onPress={() => onSelectDrink && onSelectDrink(item)}
    >
      {item.image ? (
        <Image source={{ uri: item.image }} style={S.featImg} />
      ) : (
        <View style={[S.featImg, S.cardImagePh]}>
          <Wine size={rs(36)} color="rgba(255,255,255,0.4)" />
        </View>
      )}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.4)', 'rgba(0,0,0,0.95)']}
        locations={[0, 0.45, 1]}
        style={S.featGradient}
      />
      {/* Trending badge */}
      <View style={S.featBadge}>
        <Flame size={rs(11)} color="#FFFFFF" strokeWidth={3} />
        <RNText allowFontScaling={false} style={S.featBadgeTxt}>
          #{index + 1} TRENDING
        </RNText>
      </View>
      {/* Rating */}
      <View style={S.featRating}>
        <Star size={rs(11)} color="#FBBF24" fill="#FBBF24" strokeWidth={0} />
        <RNText allowFontScaling={false} style={S.featRatingTxt}>
          {ratingFor(item)}
        </RNText>
      </View>
      <View style={S.featBody}>
        <RNText allowFontScaling={false} style={S.featCat}>
          {item.category?.toUpperCase()}
        </RNText>
        <RNText allowFontScaling={false} numberOfLines={2} style={S.featTitle}>
          {item.name}
        </RNText>
        {(item.brand || item.glass) && (
          <RNText allowFontScaling={false} numberOfLines={1} style={S.featSub}>
            {item.brand?.split(',')[0] || item.glass}
          </RNText>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderItem = ({ item, index }) => (
    <TouchableOpacity
      activeOpacity={0.88}
      style={[S.card, { marginLeft: index % 2 === 0 ? 0 : rp(10) }]}
      onPress={() => onSelectDrink && onSelectDrink(item)}
    >
      <View style={S.cardImageWrap}>
        {item.image ? (
          <Image source={{ uri: item.image }} style={S.cardImage} />
        ) : (
          <View style={[S.cardImage, S.cardImagePh]}>
            <Wine size={rs(28)} color="rgba(255,255,255,0.5)" />
          </View>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(10,10,11,0.92)']}
          locations={[0.4, 1]}
          style={S.cardGradient}
        />
        {/* Top-left ALC badge */}
        {item.alcoholic && (
          <View style={S.cardBadge}>
            <Sparkles size={rs(8)} color={BRAND} strokeWidth={3} />
            <RNText allowFontScaling={false} style={S.cardBadgeTxt}>
              {item.alcoholic === 'Alcoholic' ? 'ALC' : 'NO ALC'}
            </RNText>
          </View>
        )}
        {/* Top-right rating pill */}
        <View style={S.cardRating}>
          <Star size={rs(9)} color="#FBBF24" fill="#FBBF24" strokeWidth={0} />
          <RNText allowFontScaling={false} style={S.cardRatingTxt}>
            {ratingFor(item)}
          </RNText>
        </View>
        {/* Title overlay */}
        <View style={S.cardOverlay}>
          <RNText allowFontScaling={false} numberOfLines={1} style={S.cardTitle}>
            {item.name}
          </RNText>
          <RNText allowFontScaling={false} numberOfLines={1} style={S.cardCat}>
            {item.category}
          </RNText>
        </View>
      </View>
      <View style={S.cardBody}>
        {item.brand ? (
          <RNText allowFontScaling={false} numberOfLines={1} style={S.cardBrand}>
            {item.brand.split(',')[0]}
          </RNText>
        ) : item.glass ? (
          <RNText allowFontScaling={false} numberOfLines={1} style={S.cardBrand}>
            🥃  {item.glass}
          </RNText>
        ) : (
          <RNText allowFontScaling={false} numberOfLines={1} style={S.cardBrand}>
            🍸  Cocktail
          </RNText>
        )}
        <View style={S.cardFoot}>
          <RNText allowFontScaling={false} style={S.cardFootTxt}>
            👥 {reviewsFor(item)} reviews
          </RNText>
          {item.countries ? (
            <RNText allowFontScaling={false} numberOfLines={1} style={S.cardCountry}>
              🌍 {item.countries.split(',')[0]}
            </RNText>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );

  const activeChipSet = dataSource === 'cocktails' ? CATEGORIES : OFF_CATEGORIES;
  const activeChipId = dataSource === 'cocktails' ? activeCat : activeOffCat;
  const setActiveChip = (id) => {
    if (dataSource === 'cocktails') { setActiveCat(id); if (id !== 'all') setActiveSpirit('all'); }
    else setActiveOffCat(id);
  };

  return (
    <View style={S.root}>
      <StatusBar barStyle="light-content" />

      {/* ─── PREMIUM HEADER ─── */}
      <View style={[S.header, { paddingTop: safeTop + rp(14) }]}>
        <View style={S.headerBg}>
          <View style={S.headerOrb1} />
          <View style={S.headerOrb2} />
          <View style={S.headerOrb3} />
        </View>

        <View style={S.headerRow}>
          <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.iconBtn}>
            <ChevronLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <View style={{ flex: 1, marginLeft: rp(14) }}>
            <View style={S.kickerRow}>
              <View style={S.kickerDot} />
              <RNText allowFontScaling={false} style={S.kicker}>
                EXPLORE • LIVE
              </RNText>
            </View>
            <RNText allowFontScaling={false} style={S.title}>
              Discover Drinks
            </RNText>
          </View>
          <TouchableOpacity activeOpacity={0.7} onPress={onRefresh} style={S.iconBtn}>
            <RefreshCw size={rs(17)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* Search */}
        <View style={S.searchWrap}>
          <Search size={rs(16)} color="rgba(255,255,255,0.55)" strokeWidth={2.5} />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder={dataSource === 'beverages' ? 'Search by brand or name…' : 'Search cocktails, spirits…'}
            placeholderTextColor="rgba(255,255,255,0.4)"
            style={S.searchInput}
            returnKeyType="search"
          />
          {search ? (
            <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7} style={S.searchClear}>
              <X size={rs(13)} color="rgba(255,255,255,0.7)" strokeWidth={3} />
            </TouchableOpacity>
          ) : (
            <View style={S.searchFilter}>
              <SlidersHorizontal size={rs(13)} color={BRAND} strokeWidth={2.5} />
            </View>
          )}
        </View>

        {/* Source toggle */}
        <View style={S.sourceToggle}>
          {SOURCES.map(s => {
            const on = dataSource === s.id;
            return (
              <TouchableOpacity
                key={s.id}
                activeOpacity={0.85}
                onPress={() => setDataSource(s.id)}
                style={[S.sourceBtn, on && S.sourceBtnOn]}
              >
                <RNText allowFontScaling={false} style={[S.sourceBtnTxt, { color: on ? '#100A03' : 'rgba(255,255,255,0.85)' }]}>
                  {s.emoji}  {s.label}
                </RNText>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: safeBottom + rp(28) }}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={BRAND} colors={[BRAND]} />}
      >
        {/* Category chips — premium pill design */}
        <View style={S.chipsBlock}>
          <View style={S.chipsHead}>
            <RNText allowFontScaling={false} style={S.chipsHeadLabel}>
              {dataSource === 'cocktails' ? 'CATEGORIES' : 'TYPES • WORLDWIDE'}
            </RNText>
            <RNText allowFontScaling={false} style={S.chipsHeadCount}>
              {drinks.length} found
            </RNText>
          </View>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={S.chips}
          >
            {activeChipSet.map(c => {
              const on = activeChipId === c.id;
              return (
                <TouchableOpacity
                  key={c.id}
                  activeOpacity={0.85}
                  onPress={() => setActiveChip(c.id)}
                  style={[
                    S.chip,
                    on && {
                      backgroundColor: c.tone,
                      borderColor: c.tone,
                      shadowColor: c.tone,
                      shadowOpacity: 0.55,
                      shadowRadius: 14,
                      shadowOffset: { width: 0, height: 8 },
                      elevation: 8,
                    },
                  ]}
                >
                  <View style={[S.chipEmojiWrap, on && S.chipEmojiWrapOn]}>
                    <RNText allowFontScaling={false} style={S.chipEmoji}>{c.emoji}</RNText>
                  </View>
                  <RNText
                    allowFontScaling={false}
                    numberOfLines={1}
                    style={[S.chipLabel, { color: on ? '#100A03' : '#FFFFFF' }]}
                  >
                    {c.label}
                  </RNText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>

        {/* Spirit row (cocktails only) */}
        {dataSource === 'cocktails' && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={S.spiritChips}
          >
            {ALCOHOL_TYPES.map(s => {
              const on = activeSpirit === s.id;
              return (
                <TouchableOpacity
                  key={s.id}
                  activeOpacity={0.8}
                  onPress={() => { setActiveSpirit(s.id); if (s.id !== 'all') setActiveCat('all'); }}
                  style={[S.spiritChip, on && S.spiritChipOn]}
                >
                  <RNText allowFontScaling={false} numberOfLines={1} style={[S.spiritChipTxt, { color: on ? '#100A03' : 'rgba(255,255,255,0.92)' }]}>
                    {s.emoji}  {s.label}
                  </RNText>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        )}

        {/* Body */}
        {loading ? (
          <View style={S.center}>
            <WineGlassLoader size="large" color={BRAND} />
            <RNText allowFontScaling={false} style={S.centerTxt}>Loading drinks…</RNText>
          </View>
        ) : error ? (
          <View style={S.center}>
            <View style={S.errorIcon}>
              <AlertCircle size={rs(28)} color="#EF4444" />
            </View>
            <RNText allowFontScaling={false} style={S.centerTitle}>Something went wrong</RNText>
            <RNText allowFontScaling={false} style={S.centerSub}>{error}</RNText>
            <TouchableOpacity activeOpacity={0.85} onPress={onRefresh} style={S.retryBtn}>
              <RefreshCw size={rs(13)} color="#100A03" strokeWidth={2.5} />
              <RNText allowFontScaling={false} style={S.retryBtnTxt}>Try again</RNText>
            </TouchableOpacity>
          </View>
        ) : drinks.length === 0 ? (
          <View style={S.center}>
            <View style={S.emptyIcon}><Wine size={rs(28)} color="rgba(255,255,255,0.4)" /></View>
            <RNText allowFontScaling={false} style={S.centerTitle}>No drinks found</RNText>
            <RNText allowFontScaling={false} style={S.centerSub}>Try a different category or search term.</RNText>
          </View>
        ) : (
          <>
            {/* Featured carousel */}
            {featured.length > 0 && (
              <View style={S.featSection}>
                <View style={S.sectionHead}>
                  <View style={S.sectionHeadLeft}>
                    <View style={S.sectionHeadIc}>
                      <TrendingUp size={rs(13)} color={BRAND} strokeWidth={3} />
                    </View>
                    <View>
                      <RNText allowFontScaling={false} style={S.sectionHeadTitle}>Trending Now</RNText>
                      <RNText allowFontScaling={false} style={S.sectionHeadSub}>Top picks this week</RNText>
                    </View>
                  </View>
                  <RNText allowFontScaling={false} style={S.sectionHeadSee}>SEE ALL ›</RNText>
                </View>
                <FlatList
                  horizontal
                  showsHorizontalScrollIndicator={false}
                  data={featured}
                  keyExtractor={item => 'f-' + item.id}
                  renderItem={renderFeatured}
                  contentContainerStyle={S.featList}
                />
              </View>
            )}

            {/* Grid section */}
            <View style={S.sectionHead}>
              <View style={S.sectionHeadLeft}>
                <View style={[S.sectionHeadIc, { backgroundColor: 'rgba(168,85,247,0.14)' }]}>
                  <Globe2 size={rs(13)} color="#A855F7" strokeWidth={3} />
                </View>
                <View>
                  <RNText allowFontScaling={false} style={S.sectionHeadTitle}>
                    {dataSource === 'beverages' ? 'Worldwide Selection' : 'All Drinks'}
                  </RNText>
                  <RNText allowFontScaling={false} style={S.sectionHeadSub}>
                    {grid.length} {dataSource === 'beverages' ? 'beverages' : 'recipes'}
                  </RNText>
                </View>
              </View>
            </View>

            <FlatList
              data={grid}
              keyExtractor={item => item.id}
              renderItem={renderItem}
              numColumns={2}
              scrollEnabled={false}
              contentContainerStyle={S.gridContent}
              columnWrapperStyle={{ marginBottom: rp(12) }}
            />
          </>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  /* Header */
  header: {
    paddingHorizontal: rp(18),
    paddingBottom: rp(16),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  headerBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  headerOrb1: { position: 'absolute', top: -50, left: -50, width: 180, height: 180, borderRadius: 90, backgroundColor: 'rgba(255,159,67,0.20)', opacity: 0.7 },
  headerOrb2: { position: 'absolute', top: -30, right: -70, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(168,85,247,0.16)', opacity: 0.6 },
  headerOrb3: { position: 'absolute', top: 60, right: 80, width: 90, height: 90, borderRadius: 45, backgroundColor: 'rgba(236,72,153,0.10)' },

  headerRow: { flexDirection: 'row', alignItems: 'center', marginBottom: rp(16) },
  iconBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  kickerRow: { flexDirection: 'row', alignItems: 'center' },
  kickerDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginRight: 6, shadowColor: '#10B981', shadowOpacity: 0.8, shadowRadius: 4 },
  kicker: { fontSize: 10, fontWeight: '900', color: BRAND, letterSpacing: 1.6, fontFamily: F.bold },
  title: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.6, marginTop: 2, fontFamily: F.bold },

  searchWrap: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.07)',
    borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    paddingHorizontal: rp(14), height: rs(48),
  },
  searchInput: { flex: 1, color: '#FFFFFF', marginLeft: rp(10), fontSize: rf(13), fontFamily: F.regular, padding: 0 },
  searchClear: { width: rs(22), height: rs(22), borderRadius: rs(11), backgroundColor: 'rgba(255,255,255,0.10)', alignItems: 'center', justifyContent: 'center' },
  searchFilter: { width: rs(28), height: rs(28), borderRadius: rs(8), backgroundColor: 'rgba(255,159,67,0.16)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)' },

  sourceToggle: {
    flexDirection: 'row', marginTop: rp(14), padding: 4,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: 999, borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  sourceBtn: { flex: 1, height: 42, borderRadius: 999, alignItems: 'center', justifyContent: 'center' },
  sourceBtnOn: { backgroundColor: BRAND, shadowColor: BRAND, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 6 },
  sourceBtnTxt: { fontSize: 13.5, fontWeight: '800', letterSpacing: 0.3, fontFamily: F.bold },

  /* Chips block */
  chipsBlock: { marginTop: rp(16) },
  chipsHead: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: rp(18), marginBottom: rp(10) },
  chipsHeadLabel: { fontSize: 10, fontWeight: '900', color: 'rgba(255,255,255,0.55)', letterSpacing: 1.6, fontFamily: F.bold },
  chipsHeadCount: { fontSize: 10.5, fontWeight: '800', color: BRAND, fontFamily: F.bold },

  chips: { paddingHorizontal: rp(14), paddingVertical: 4, alignItems: 'center' },
  chip: {
    flexDirection: 'row', alignItems: 'center',
    paddingLeft: 8, paddingRight: 16, height: 48,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.10)',
    marginRight: 9,
  },
  chipEmojiWrap: {
    width: 32, height: 32, borderRadius: 16,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: 9,
  },
  chipEmojiWrapOn: { backgroundColor: 'rgba(0,0,0,0.18)' },
  chipEmoji: { fontSize: 16, lineHeight: 20 },
  chipLabel: { fontSize: 13.5, fontWeight: '800', letterSpacing: 0.2, fontFamily: F.bold },

  /* Spirit row */
  spiritChips: { paddingHorizontal: rp(14), paddingVertical: rp(8), alignItems: 'center' },
  spiritChip: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingHorizontal: 14, height: 36,
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginRight: 7,
  },
  spiritChipOn: {
    backgroundColor: '#FFFFFF',
    borderColor: '#FFFFFF',
  },
  spiritChipTxt: { fontSize: 12.5, lineHeight: 18, fontWeight: '800', letterSpacing: 0.2, fontFamily: F.bold },

  /* Section heads */
  sectionHead: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: rp(18), marginTop: rp(22), marginBottom: rp(12),
  },
  sectionHeadLeft: { flexDirection: 'row', alignItems: 'center' },
  sectionHeadIc: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
    alignItems: 'center', justifyContent: 'center',
    marginRight: rp(10),
  },
  sectionHeadTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.3, fontFamily: F.bold },
  sectionHeadSub: { fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.5)', marginTop: 1, fontFamily: F.regular },
  sectionHeadSee: { fontSize: 11, fontWeight: '900', color: BRAND, letterSpacing: 1, fontFamily: F.bold },

  /* Featured */
  featSection: {},
  featList: { paddingHorizontal: rp(18), paddingBottom: rp(2) },
  featCard: {
    width: rs(250), height: rs(320),
    borderRadius: rs(24), overflow: 'hidden',
    marginRight: rp(14),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.22)',
    shadowColor: '#FF5C00', shadowOpacity: 0.25, shadowRadius: 22, shadowOffset: { width: 0, height: 14 }, elevation: 12,
  },
  featImg: { position: 'absolute', inset: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  featGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  featBadge: {
    position: 'absolute', top: rp(14), left: rp(14),
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderRadius: 999, backgroundColor: '#EF4444',
    gap: rp(5),
  },
  featBadgeTxt: { fontSize: 9.5, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.6, fontFamily: F.bold },
  featRating: {
    position: 'absolute', top: rp(14), right: rp(14),
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(9), paddingVertical: rp(5),
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.62)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)', gap: rp(4),
  },
  featRatingTxt: { fontSize: 11, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold },
  featBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: rp(18) },
  featCat: { fontSize: 9.5, fontWeight: '900', color: BRAND, letterSpacing: 1.4, fontFamily: F.bold, marginBottom: 4 },
  featTitle: { fontSize: 19, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.5, lineHeight: 23, fontFamily: F.bold },
  featSub: { fontSize: 12, fontWeight: '600', color: 'rgba(255,255,255,0.75)', marginTop: 4, fontFamily: F.medium },

  /* Grid card */
  gridContent: { paddingHorizontal: rp(14) },
  card: {
    width: CARD_W,
    backgroundColor: '#111111',
    borderRadius: rs(22), overflow: 'hidden',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    shadowColor: '#000', shadowOpacity: 0.4, shadowRadius: 14, shadowOffset: { width: 0, height: 8 }, elevation: 6,
  },
  cardImageWrap: { position: 'relative', width: '100%', aspectRatio: 0.95, backgroundColor: 'rgba(255,255,255,0.04)' },
  cardImage: { width: '100%', height: '100%', resizeMode: 'cover' },
  cardImagePh: { alignItems: 'center', justifyContent: 'center' },
  cardGradient: { position: 'absolute', left: 0, right: 0, bottom: 0, height: '70%' },

  cardBadge: {
    position: 'absolute', top: rp(9), left: rp(9),
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.62)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.4)',
    gap: rp(3),
  },
  cardBadgeTxt: { fontSize: 8.5, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.4, fontFamily: F.bold },
  cardRating: {
    position: 'absolute', top: rp(9), right: rp(9),
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3.5),
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.62)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.4)', gap: rp(3),
  },
  cardRatingTxt: { fontSize: 10, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold },

  cardOverlay: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: rp(11) },
  cardTitle: { fontSize: 14, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.3, fontFamily: F.bold },
  cardCat: { fontSize: 9.5, fontWeight: '800', color: BRAND, letterSpacing: 1, marginTop: 3, fontFamily: F.bold, textTransform: 'uppercase' },

  cardBody: { paddingHorizontal: rp(11), paddingTop: rp(9), paddingBottom: rp(11) },
  cardBrand: { fontSize: 11.5, fontWeight: '700', color: 'rgba(255,255,255,0.78)', fontFamily: F.medium, marginBottom: 6 },
  cardFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  cardFootTxt: { fontSize: 9.5, fontWeight: '700', color: 'rgba(255,255,255,0.5)', fontFamily: F.medium },
  cardCountry: { fontSize: 9.5, fontWeight: '700', color: 'rgba(255,255,255,0.55)', maxWidth: '55%', fontFamily: F.medium },

  /* States */
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: rp(20), paddingTop: rp(60) },
  centerTxt: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 12, fontFamily: F.medium },
  centerTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 12, fontFamily: F.bold },
  centerSub: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 6, textAlign: 'center', paddingHorizontal: 40, fontFamily: F.regular },
  errorIcon: { width: rs(56), height: rs(56), borderRadius: rs(16), backgroundColor: 'rgba(239,68,68,0.14)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', alignItems: 'center', justifyContent: 'center' },
  emptyIcon: { width: rs(56), height: rs(56), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', alignItems: 'center', justifyContent: 'center' },
  retryBtn: {
    marginTop: rp(20), flexDirection: 'row', alignItems: 'center',
    backgroundColor: BRAND, paddingHorizontal: rp(20), paddingVertical: rp(10),
    borderRadius: rs(10),
  },
  retryBtnTxt: { color: '#100A03', fontSize: 12, fontWeight: '900', marginLeft: 6, fontFamily: F.bold },
});
