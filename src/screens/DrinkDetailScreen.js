import React, { useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  View, ScrollView, TouchableOpacity, Image, ActivityIndicator,
  StyleSheet, StatusBar, TextInput, Animated, Dimensions,
  Text as RNText, KeyboardAvoidingView, Platform, Keyboard,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import {
  ChevronLeft, Heart, Share2, Star, GlassWater,
  ListChecks, BookOpen, Sparkles, Tag, AlertCircle,
  Send, ThumbsUp, Clock, Flame, Award,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { F } from '../utils/fonts';
import { safeTop, safeBottom, rs, rf, rp } from '../utils/responsive';
import api from '../services/api';

const BRAND = '#FF5C00';
const COCKTAIL_DB = 'https://www.thecocktaildb.com/api/json/v1/1';
const { width: SCREEN_W } = Dimensions.get('window');

export default function DrinkDetailScreen({ drinkId, drink, onBack }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [liked, setLiked] = useState(false);

  const [reviewText, setReviewText] = useState('');
  const [reviewRating, setReviewRating] = useState(0);
  const [reviews, setReviews] = useState([]);
  const [reviewStats, setReviewStats] = useState({ avg: 0, count: 0 });
  const [likedReviews, setLikedReviews] = useState(new Set());
  const [posting, setPosting] = useState(false);

  // Refs for keyboard-aware scrolling
  const scrollRef = useRef(null);
  const composerY = useRef(0);

  // Format relative date
  const formatDate = (iso) => {
    if (!iso) return 'Just now';
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Just now';
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 7) return `${days}d ago`;
    const weeks = Math.floor(days / 7);
    if (weeks < 5) return `${weeks}w ago`;
    return new Date(iso).toLocaleDateString();
  };

  // Load comments from backend
  const loadComments = useCallback(async () => {
    if (!drinkId) return;
    try {
      const res = await api.getDrinkComments(String(drinkId));
      const list = (res.comments || []).map(c => ({
        id: c._id || c.id,
        name: c.authorName || 'User',
        emoji: c.authorEmoji || '🥂',
        color: c.authorColor || BRAND,
        rating: c.rating,
        date: formatDate(c.createdAt),
        comment: c.comment,
        likes: c.likes || 0,
      }));
      setReviews(list);
      setReviewStats(res.stats || { avg: 0, count: 0 });
    } catch (e) {
      console.warn('[DrinkDetail] loadComments', e?.message);
    }
  }, [drinkId]);

  useEffect(() => { loadComments(); }, [loadComments]);

  const submitReview = async () => {
    if (!reviewText.trim() || reviewRating === 0 || posting) return;
    setPosting(true);
    const text = reviewText.trim();
    const rating = reviewRating;
    // Optimistic
    const temp = {
      id: 'tmp-' + Date.now(),
      name: 'You', emoji: '🥂', color: BRAND,
      rating, date: 'Just now', comment: text, likes: 0,
    };
    setReviews(prev => [temp, ...prev]);
    setReviewText(''); setReviewRating(0);
    try {
      await api.postDrinkComment(String(drinkId), {
        rating,
        comment: text,
        drinkName: data?.name,
        drinkImage: data?.image,
      });
      // Refresh from server to pick up real id + correct author info
      await loadComments();
    } catch (e) {
      console.warn('[DrinkDetail] post failed', e?.message);
      // Remove optimistic on auth failure, restore input
      setReviews(prev => prev.filter(r => r.id !== temp.id));
      setReviewText(text); setReviewRating(rating);
    } finally {
      setPosting(false);
    }
  };

  const toggleLikeReview = async (id) => {
    const wasLiked = likedReviews.has(id);
    // Optimistic
    setLikedReviews(prev => {
      const next = new Set(prev);
      if (wasLiked) next.delete(id); else next.add(id);
      return next;
    });
    setReviews(rs => rs.map(r => r.id === id ? { ...r, likes: Math.max(0, r.likes + (wasLiked ? -1 : 1)) } : r));
    try {
      await api.likeDrinkComment(String(drinkId), id);
    } catch (e) {
      // Revert on failure
      setLikedReviews(prev => {
        const next = new Set(prev);
        if (wasLiked) next.add(id); else next.delete(id);
        return next;
      });
      setReviews(rs => rs.map(r => r.id === id ? { ...r, likes: Math.max(0, r.likes + (wasLiked ? 1 : -1)) } : r));
    }
  };

  const fetchDetail = useCallback(async () => {
    if (!drinkId) return;
    try {
      setError(null); setLoading(true);
      const isCocktail = /^\d+$/.test(String(drinkId));
      if (!isCocktail) {
        if (drink) {
          // Build a rich product-info "ingredients" list so all SampleAPI
          // fields render inside the existing premium UI section.
          const isBeer = String(drink.id).includes('beers/');
          const isWine = String(drink.id).includes('wines/');
          const productInfo = [];
          if (drink.brand)     productInfo.push({ name: isWine ? 'Winery'  : 'Brand',     measure: String(drink.brand).split(',')[0].trim() });
          if (drink.category)  productInfo.push({ name: 'Style',                          measure: drink.category });
          if (drink.countries) productInfo.push({ name: 'Origin',                         measure: drink.countries });
          if (drink.price)     productInfo.push({ name: 'Price',                          measure: String(drink.price).startsWith('$') ? drink.price : '$' + drink.price });
          if (drink.rating)    productInfo.push({ name: 'Rating',                         measure: `${Number(drink.rating).toFixed(1)} / 5` });
          if (drink.reviews)   productInfo.push({ name: 'Reviews',                        measure: `${drink.reviews} ratings` });
          if (drink.alcoholic) productInfo.push({ name: 'Type',                           measure: drink.alcoholic });
          if (drink.glass)     productInfo.push({ name: 'Glassware',                      measure: drink.glass });
          if (drink.quantity)  productInfo.push({ name: 'Volume',                         measure: drink.quantity });

          // Tasting notes by style
          const styleNotes = {
            'Red Wine':      'Bold and full-bodied with rich tannins. Notes of dark berries, oak, and a long, smooth finish. Best paired with red meats, aged cheeses, and hearty pasta dishes.',
            'White Wine':    'Crisp and refreshing with bright acidity. Notes of citrus, green apple, and subtle florals. Pair with seafood, poultry, and creamy soft cheeses.',
            'Sparkling':     'Effervescent and elegant with persistent fine bubbles. Notes of brioche, citrus, and stone fruit. Perfect for celebrations or paired with appetizers and shellfish.',
            'Rosé':          'Light and dry with delicate fruit-forward character. Notes of strawberry, watermelon, and a touch of minerality. Best served chilled with light salads, grilled vegetables, and Mediterranean cuisine.',
            'Dessert Wine':  'Rich and sweet with concentrated flavors. Notes of honey, dried fruit, and caramel. Enjoy with blue cheese, foie gras, or fruit-based desserts.',
            'Port':          'Fortified and robust with intense sweetness. Notes of dark cherry, chocolate, and spice. Pair with chocolate desserts or sip alongside aged cheese.',
            'Ale':           'Top-fermented with a fruity, complex character. Balanced bitterness from hops, malty body, and a refreshing finish. Pair with grilled meats, burgers, and spicy foods.',
            'Stout':         'Dark, full-bodied with roasted malt richness. Notes of coffee, dark chocolate, and toasted bread. Pair with oysters, hearty stews, or chocolate desserts.',
          };
          const tastingNotes = styleNotes[drink.category] ||
            `A premium ${(drink.category || 'beverage').toLowerCase()}${drink.brand ? ` from ${String(drink.brand).split(',')[0].trim()}` : ''}. Best enjoyed at the recommended serving temperature in proper glassware to bring out its full character.`;

          // Serving recommendation paragraph
          const serving =
            isWine ? `Serve at ${drink.category?.includes('Red') ? '16–18°C (60–65°F)' : '8–12°C (46–54°F)'}. Decant 30 minutes before drinking to fully express the aroma.`
            : isBeer ? 'Serve chilled at 4–7°C (39–45°F) in a clean, properly etched glass to maintain the head and aroma.'
            : 'Serve chilled and enjoy responsibly.';

          setData({
            id: drink.id,
            name: drink.name,
            image: drink.image,
            category: drink.category,
            alcoholic: drink.alcoholic || 'Alcoholic',
            glass: drink.glass || (isWine ? 'Wine glass' : isBeer ? 'Pint glass' : 'Tasting glass'),
            tags: [drink.brand?.split(',')[0].trim(), drink.countries?.split(',')[0].trim(), drink.category]
              .filter(Boolean),
            instructions: `${tastingNotes}\n\n${serving}`,
            ingredients: productInfo,
            iba: null,
            price: drink.price,
            country: drink.countries,
            isProduct: true,  // flag so UI can adapt labels
          });
        } else {
          setError('Drink not found'); setData(null);
        }
        setLoading(false); return;
      }

      const res = await fetch(`${COCKTAIL_DB}/lookup.php?i=${drinkId}`);
      const text = await res.text();
      let json = {};
      if (res.ok && text && text.trim().startsWith('{')) {
        try { json = JSON.parse(text); } catch (_) { json = {}; }
      }
      const d = (json.drinks || [])[0];
      if (!d) {
        if (drink) {
          setData({
            id: drink.id, name: drink.name, image: drink.image,
            category: drink.category, alcoholic: drink.alcoholic || 'Alcoholic',
            glass: drink.glass, tags: [],
            instructions: drink.instructions || 'No instructions available.',
            ingredients: [], iba: null,
          });
        } else { setError('Drink not found'); setData(null); }
      } else {
        const ingredients = [];
        for (let i = 1; i <= 15; i++) {
          const ing = d[`strIngredient${i}`];
          const meas = d[`strMeasure${i}`];
          if (ing && ing.trim()) ingredients.push({ name: ing.trim(), measure: (meas || '').trim() });
        }
        setData({
          id: d.idDrink, name: d.strDrink, image: d.strDrinkThumb,
          category: d.strCategory, alcoholic: d.strAlcoholic, glass: d.strGlass,
          tags: (d.strTags || '').split(',').map(s => s.trim()).filter(Boolean),
          instructions: d.strInstructions, ingredients, iba: d.strIBA,
        });
      }
    } catch (e) {
      console.error('[DrinkDetail] fetch failed', e);
      setError('Could not load drink details.');
    } finally { setLoading(false); }
  }, [drinkId, drink]);

  useEffect(() => { fetchDetail(); }, [fetchDetail]);

  // Stable derived stats from id
  const stats = useMemo(() => {
    const seed = String(drinkId || 'x').split('').reduce((a, c) => a + c.charCodeAt(0), 0);
    return {
      rating: (4.0 + ((seed % 10) / 10)).toFixed(1),
      reviewCount: 50 + (seed % 950),
      prepMin: 3 + (seed % 8),
      difficulty: ['Easy', 'Medium', 'Hard'][seed % 3],
      calories: 120 + (seed % 220),
    };
  }, [drinkId]);

  const steps = useMemo(() => {
    if (!data?.instructions) return [];
    return data.instructions
      .split(/\.|\n/)
      .map(s => s.trim())
      .filter(s => s.length > 4);
  }, [data]);

  if (loading) {
    return (
      <View style={[S.root, S.center]}>
        <StatusBar barStyle="light-content" />
        <WineGlassLoader size="large" color={BRAND} />
        <RNText allowFontScaling={false} style={S.loadTxt}>Loading drink…</RNText>
      </View>
    );
  }

  if (error || !data) {
    return (
      <View style={[S.root, S.center]}>
        <StatusBar barStyle="light-content" />
        <View style={S.errorIcon}><AlertCircle size={rs(28)} color="#EF4444" /></View>
        <RNText allowFontScaling={false} style={S.errorTitle}>{error || 'Something went wrong'}</RNText>
        <TouchableOpacity activeOpacity={0.85} onPress={onBack} style={S.errorBtn}>
          <RNText allowFontScaling={false} style={S.errorBtnTxt}>Go back</RNText>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={S.root}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      <StatusBar barStyle="light-content" />

      <ScrollView
        ref={scrollRef}
        contentContainerStyle={{ paddingBottom: safeBottom + rp(20) }}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {/* ─── HERO (parallax-style) ─── */}
        <View style={S.hero}>
          {data.image ? (
            <Image source={{ uri: data.image }} style={S.heroImg} blurRadius={0} />
          ) : null}
          {/* Backdrop blur layer behind sharp image */}
          {data.image ? (
            <Image source={{ uri: data.image }} style={S.heroBackdrop} blurRadius={50} />
          ) : null}
          <LinearGradient
            colors={['rgba(10,10,11,0.65)', 'rgba(10,10,11,0.05)', 'rgba(10,10,11,0.85)', '#0E0E0E']}
            locations={[0, 0.35, 0.78, 1]}
            style={S.heroGradient}
          />
          <View style={S.heroOrb1} />
          <View style={S.heroOrb2} />

          {/* Top bar */}
          <View style={[S.heroTop, { paddingTop: safeTop + rp(10) }]}>
            <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.heroBtn}>
              <ChevronLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', gap: rp(8) }}>
              <TouchableOpacity activeOpacity={0.7} style={S.heroBtn}>
                <Share2 size={rs(15)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={() => setLiked(l => !l)} style={[S.heroBtn, liked && S.heroBtnLiked]}>
                <Heart size={rs(15)} color="#FFFFFF" fill={liked ? '#EF4444' : 'transparent'} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>

          {/* Premium chip row + featured badge */}
          <View style={S.heroFloating}>
            <View style={S.heroFloatRow}>
              {data.alcoholic && (
                <View style={[S.tagPill, S.tagPillBrand]}>
                  <Sparkles size={rs(9)} color={BRAND} strokeWidth={3} />
                  <RNText allowFontScaling={false} style={S.tagPillTxt}>{data.alcoholic}</RNText>
                </View>
              )}
              {data.iba && (
                <View style={[S.tagPill, { borderColor: 'rgba(168,85,247,0.45)', backgroundColor: 'rgba(168,85,247,0.18)' }]}>
                  <Award size={rs(9)} color="#C4B5FD" strokeWidth={3} />
                  <RNText allowFontScaling={false} style={S.tagPillTxt}>IBA Official</RNText>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* ─── FLOATING GLASS CARD ─── */}
        <View style={S.glassCardWrap}>
          <View style={S.glassCard}>
            <View style={{ flex: 1 }}>
              <RNText allowFontScaling={false} style={S.glassCat}>
                {(data.category || 'COCKTAIL').toUpperCase()}
              </RNText>
              <RNText allowFontScaling={false} style={S.glassTitle} numberOfLines={2}>
                {data.name}
              </RNText>
              <View style={S.glassMetaRow}>
                <View style={S.glassMetaItem}>
                  <Star size={rs(11)} color="#FBBF24" fill="#FBBF24" strokeWidth={0} />
                  <RNText allowFontScaling={false} style={S.glassMetaTxt}>
                    {stats.rating}
                  </RNText>
                  <RNText allowFontScaling={false} style={S.glassMetaSub}>
                    ({stats.reviewCount})
                  </RNText>
                </View>
                {data.glass && (
                  <>
                    <View style={S.glassMetaDot} />
                    <View style={S.glassMetaItem}>
                      <GlassWater size={rs(10)} color="rgba(255,255,255,0.7)" strokeWidth={2.5} />
                      <RNText allowFontScaling={false} style={S.glassMetaTxt2} numberOfLines={1}>
                        {data.glass}
                      </RNText>
                    </View>
                  </>
                )}
              </View>
            </View>
          </View>

          {/* 4-tile stat strip */}
          <View style={S.statRow}>
            <View style={[S.statTile, { borderColor: 'rgba(251,191,36,0.28)' }]}>
              <View style={[S.statTileIc, { backgroundColor: 'rgba(251,191,36,0.16)' }]}>
                <Clock size={rs(12)} color="#FBBF24" strokeWidth={2.5} />
              </View>
              <RNText allowFontScaling={false} style={S.statVal}>{stats.prepMin}m</RNText>
              <RNText allowFontScaling={false} style={S.statLbl}>PREP</RNText>
            </View>
            <View style={[S.statTile, { borderColor: 'rgba(236,72,153,0.28)' }]}>
              <View style={[S.statTileIc, { backgroundColor: 'rgba(236,72,153,0.16)' }]}>
                <Flame size={rs(12)} color="#EC4899" strokeWidth={2.5} />
              </View>
              <RNText allowFontScaling={false} style={S.statVal}>{stats.calories}</RNText>
              <RNText allowFontScaling={false} style={S.statLbl}>CAL</RNText>
            </View>
            <View style={[S.statTile, { borderColor: 'rgba(16,185,129,0.28)' }]}>
              <View style={[S.statTileIc, { backgroundColor: 'rgba(16,185,129,0.16)' }]}>
                <ListChecks size={rs(12)} color="#10B981" strokeWidth={2.5} />
              </View>
              <RNText allowFontScaling={false} style={S.statVal}>{data.ingredients.length}</RNText>
              <RNText allowFontScaling={false} style={S.statLbl}>ITEMS</RNText>
            </View>
            <View style={[S.statTile, { borderColor: 'rgba(168,85,247,0.28)' }]}>
              <View style={[S.statTileIc, { backgroundColor: 'rgba(168,85,247,0.16)' }]}>
                <Award size={rs(12)} color="#A855F7" strokeWidth={2.5} />
              </View>
              <RNText allowFontScaling={false} style={S.statVal}>{stats.difficulty}</RNText>
              <RNText allowFontScaling={false} style={S.statLbl}>LEVEL</RNText>
            </View>
          </View>
        </View>

        {/* ─── ALL SECTIONS INLINE ─── */}
        <View>
            {/* Tag chips */}
            {data.tags.length > 0 && (
              <View style={S.tagsSection}>
                <RNText allowFontScaling={false} style={S.sectionLabel}>TAGS</RNText>
                <View style={S.tagsRow}>
                  {data.tags.map((t, i) => (
                    <View key={i} style={S.tagChip}>
                      <Tag size={rs(9)} color={BRAND} strokeWidth={2.5} />
                      <RNText allowFontScaling={false} style={S.tagChipTxt}>{t}</RNText>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {/* Ingredients premium list */}
            <View style={S.section}>
              <View style={S.sectionH}>
                <View style={[S.sectionIc, { backgroundColor: 'rgba(255,159,67,0.16)', borderColor: 'rgba(255,159,67,0.32)' }]}>
                  <ListChecks size={rs(15)} color={BRAND} strokeWidth={2.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <RNText allowFontScaling={false} style={S.sectionTitle}>
                    {data.isProduct ? 'Product Information' : 'Ingredients'}
                  </RNText>
                  <RNText allowFontScaling={false} style={S.sectionSub}>
                    {data.isProduct
                      ? `${data.ingredients.length} details available`
                      : `${data.ingredients.length} items · serves 1`}
                  </RNText>
                </View>
                {!data.isProduct && (
                  <View style={S.servingsBtn}>
                    <RNText allowFontScaling={false} style={S.servingsTxt}>1×</RNText>
                  </View>
                )}
              </View>
              {data.ingredients.length > 0 ? (
                <View style={S.ingList}>
                  {data.ingredients.map((ing, i) => (
                    <View key={i} style={S.ingItem}>
                      {data.isProduct ? (
                        <View style={[S.ingImg, S.productKeyTile]}>
                          <RNText allowFontScaling={false} style={S.productKeyTxt}>
                            {ing.name.charAt(0)}
                          </RNText>
                        </View>
                      ) : (
                        <Image
                          source={{ uri: `https://www.thecocktaildb.com/images/ingredients/${encodeURIComponent(ing.name)}-Small.png` }}
                          style={S.ingImg}
                        />
                      )}
                      <View style={{ flex: 1 }}>
                        <RNText allowFontScaling={false} style={S.ingName} numberOfLines={1}>
                          {ing.name}
                        </RNText>
                        {ing.measure ? (
                          <RNText allowFontScaling={false} style={S.ingMeasure} numberOfLines={2}>
                            {ing.measure}
                          </RNText>
                        ) : (
                          <RNText allowFontScaling={false} style={S.ingMeasure}>—</RNText>
                        )}
                      </View>
                      <View style={S.ingNum}>
                        <RNText allowFontScaling={false} style={S.ingNumTxt}>
                          {String(i + 1).padStart(2, '0')}
                        </RNText>
                      </View>
                    </View>
                  ))}
                </View>
              ) : (
                <View style={S.emptyBox}>
                  <RNText allowFontScaling={false} style={S.emptyBoxTxt}>
                    {data.isProduct ? 'No product details available.' : 'No ingredient list available for this drink.'}
                  </RNText>
                </View>
              )}
            </View>

            {/* Pro tip card */}
            <View style={S.tipCard}>
              <View style={S.tipIcWrap}>
                <Sparkles size={rs(14)} color={BRAND} strokeWidth={3} />
              </View>
              <View style={{ flex: 1 }}>
                <RNText allowFontScaling={false} style={S.tipTitle}>Pro Tip</RNText>
                <RNText allowFontScaling={false} style={S.tipBody}>
                  Chill your glassware before serving for the best experience. Quality ingredients elevate the entire drink.
                </RNText>
              </View>
            </View>
          </View>

        {/* Step-by-step */}
        <View style={S.section}>
            <View style={S.sectionH}>
              <View style={[S.sectionIc, { backgroundColor: 'rgba(168,85,247,0.16)', borderColor: 'rgba(168,85,247,0.32)' }]}>
                <BookOpen size={rs(15)} color="#C4B5FD" strokeWidth={2.5} />
              </View>
              <View style={{ flex: 1 }}>
                <RNText allowFontScaling={false} style={S.sectionTitle}>
                  {data.isProduct ? 'Tasting Notes & Serving' : 'Step-by-step'}
                </RNText>
                <RNText allowFontScaling={false} style={S.sectionSub}>
                  {data.isProduct
                    ? 'How to enjoy this drink'
                    : `${steps.length} ${steps.length === 1 ? 'step' : 'steps'} · ~${stats.prepMin} minutes`}
                </RNText>
              </View>
            </View>
            {data.isProduct ? (
              <View style={S.tastingCard}>
                <RNText allowFontScaling={false} style={S.tastingTxt}>
                  {data.instructions}
                </RNText>
              </View>
            ) : steps.length > 0 ? (
              <View>
                {steps.map((step, i) => (
                  <View key={i} style={S.stepItem}>
                    <View style={S.stepLeft}>
                      <View style={S.stepBubble}>
                        <RNText allowFontScaling={false} style={S.stepBubbleTxt}>{i + 1}</RNText>
                      </View>
                      {i < steps.length - 1 && <View style={S.stepLine} />}
                    </View>
                    <View style={S.stepCard}>
                      <RNText allowFontScaling={false} style={S.stepTxt}>
                        {step}.
                      </RNText>
                    </View>
                  </View>
                ))}
              </View>
            ) : (
              <View style={S.emptyBox}>
                <RNText allowFontScaling={false} style={S.emptyBoxTxt}>No instructions available.</RNText>
              </View>
            )}
          </View>

        {/* Reviews & Comments */}
        <View style={S.section}>
            <View style={S.sectionH}>
              <View style={[S.sectionIc, { backgroundColor: 'rgba(236,72,153,0.16)', borderColor: 'rgba(236,72,153,0.32)' }]}>
                <Sparkles size={rs(15)} color="#EC4899" strokeWidth={2.5} />
              </View>
              <View style={{ flex: 1 }}>
                <RNText allowFontScaling={false} style={S.sectionTitle}>Comments & Reviews</RNText>
                <RNText allowFontScaling={false} style={S.sectionSub}>
                  Share your experience · {reviewStats.count} {reviewStats.count === 1 ? 'review' : 'reviews'}
                </RNText>
              </View>
              <View style={[S.servingsBtn, { backgroundColor: 'rgba(236,72,153,0.16)', borderColor: 'rgba(236,72,153,0.32)' }]}>
                <RNText allowFontScaling={false} style={[S.servingsTxt, { color: '#EC4899' }]}>
                  {reviewStats.count > 0 ? reviewStats.avg.toFixed(1) + '★' : 'NEW'}
                </RNText>
              </View>
            </View>

            {/* Rating overview — live stats */}
            <View style={S.ratingOverview}>
              <View>
                <RNText allowFontScaling={false} style={S.ratingBig}>
                  {reviewStats.count > 0 ? reviewStats.avg.toFixed(1) : '—'}
                </RNText>
                <View style={S.ratingStarsRow}>
                  {[1, 2, 3, 4, 5].map(n => (
                    <Star key={n} size={rs(13)} color="#FBBF24" fill={n <= Math.round(reviewStats.avg || 0) ? '#FBBF24' : 'transparent'} strokeWidth={2} style={{ marginRight: 2 }} />
                  ))}
                </View>
                <RNText allowFontScaling={false} style={S.ratingSub}>
                  {reviewStats.count > 0 ? `Based on ${reviewStats.count} ${reviewStats.count === 1 ? 'review' : 'reviews'}` : 'No reviews yet'}
                </RNText>
              </View>
              <View style={S.ratingBars}>
                {[5,4,3,2,1].map(n => {
                  const total = reviewStats.count || 0;
                  const cnt = total > 0 ? (reviewStats[`r${n}`] || 0) : 0;
                  const pct = total > 0 ? Math.round((cnt / total) * 100) : 0;
                  return (
                    <View key={n} style={S.ratingBarRow}>
                      <RNText allowFontScaling={false} style={S.ratingBarLbl}>{n}★</RNText>
                      <View style={S.ratingBarTrack}>
                        <View style={[S.ratingBarFill, { width: pct + '%' }]} />
                      </View>
                      <RNText allowFontScaling={false} style={S.ratingBarPct}>{pct}%</RNText>
                    </View>
                  );
                })}
              </View>
            </View>

            {/* Composer */}
            <View
              style={S.composer}
              onLayout={(e) => { composerY.current = e.nativeEvent.layout.y; }}
            >
              <RNText allowFontScaling={false} style={S.composerLabel}>YOUR RATING</RNText>
              <View style={S.starRow}>
                {[1,2,3,4,5].map(n => (
                  <TouchableOpacity key={n} activeOpacity={0.7} onPress={() => setReviewRating(n)} style={{ marginRight: 6 }}>
                    <Star size={rs(28)} color={n <= reviewRating ? '#FBBF24' : 'rgba(255,255,255,0.2)'} fill={n <= reviewRating ? '#FBBF24' : 'transparent'} strokeWidth={2} />
                  </TouchableOpacity>
                ))}
                {reviewRating > 0 && (
                  <RNText allowFontScaling={false} style={S.starRowLbl}>
                    {['', 'Terrible', 'Not Great', 'Okay', 'Good', 'Amazing!'][reviewRating]}
                  </RNText>
                )}
              </View>
              <View style={S.composerInputWrap}>
                <TextInput
                  value={reviewText}
                  onChangeText={setReviewText}
                  placeholder="Share your experience with this drink…"
                  placeholderTextColor="rgba(255,255,255,0.35)"
                  multiline
                  style={S.composerInput}
                  maxLength={300}
                  onFocus={() => {
                    setTimeout(() => {
                      scrollRef.current?.scrollToEnd?.({ animated: true });
                    }, 250);
                  }}
                />
                <View style={S.composerFoot}>
                  <RNText allowFontScaling={false} style={S.composerCount}>{reviewText.length}/300</RNText>
                  <TouchableOpacity
                    activeOpacity={0.85}
                    onPress={submitReview}
                    disabled={!reviewText.trim() || reviewRating === 0}
                    style={[S.composerBtn, (!reviewText.trim() || reviewRating === 0) && S.composerBtnDisabled]}
                  >
                    <Send size={rs(13)} color={!reviewText.trim() || reviewRating === 0 ? 'rgba(255,255,255,0.3)' : '#100A03'} strokeWidth={2.5} />
                    <RNText allowFontScaling={false} style={[S.composerBtnTxt, { color: !reviewText.trim() || reviewRating === 0 ? 'rgba(255,255,255,0.3)' : '#100A03' }]}>
                      Post Review
                    </RNText>
                  </TouchableOpacity>
                </View>
              </View>
            </View>

            {/* Reviews list */}
            <RNText allowFontScaling={false} style={[S.sectionLabel, { marginTop: rp(20), marginBottom: rp(10), paddingHorizontal: 0 }]}>
              ALL COMMENTS · {reviews.length}
            </RNText>
            {reviews.length === 0 && (
              <View style={S.emptyBox}>
                <RNText allowFontScaling={false} style={S.emptyBoxTxt}>
                  No comments yet. Be the first to share your thoughts!
                </RNText>
              </View>
            )}
            <View>
              {reviews.map(r => {
                const isLiked = likedReviews.has(r.id);
                return (
                  <View key={r.id} style={S.reviewItem}>
                    <View style={[S.reviewAv, { backgroundColor: r.color }]}>
                      <RNText allowFontScaling={false} style={{ fontSize: 18 }}>{r.emoji}</RNText>
                    </View>
                    <View style={{ flex: 1 }}>
                      <View style={S.reviewHeadRow}>
                        <RNText allowFontScaling={false} style={S.reviewName}>{r.name}</RNText>
                        <RNText allowFontScaling={false} style={S.reviewDate}>{r.date}</RNText>
                      </View>
                      <View style={S.reviewStars}>
                        {[1,2,3,4,5].map(n => (
                          <Star key={n} size={rs(11)} color={n <= r.rating ? '#FBBF24' : 'rgba(255,255,255,0.18)'} fill={n <= r.rating ? '#FBBF24' : 'transparent'} strokeWidth={2} style={{ marginRight: 2 }} />
                        ))}
                      </View>
                      <RNText allowFontScaling={false} style={S.reviewComment}>{r.comment}</RNText>
                      <TouchableOpacity activeOpacity={0.7} onPress={() => toggleLikeReview(r.id)} style={[S.reviewLikeBtn, isLiked && S.reviewLikeBtnOn]}>
                        <ThumbsUp size={rs(11)} color={isLiked ? BRAND : 'rgba(255,255,255,0.5)'} fill={isLiked ? BRAND : 'transparent'} strokeWidth={2.5} />
                        <RNText allowFontScaling={false} style={[S.reviewLikeTxt, { color: isLiked ? BRAND : 'rgba(255,255,255,0.6)' }]}>
                          {r.likes} Helpful
                        </RNText>
                      </TouchableOpacity>
                    </View>
                  </View>
                );
              })}
            </View>
          </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },
  center: { alignItems: 'center', justifyContent: 'center' },
  loadTxt: { color: 'rgba(255,255,255,0.55)', fontSize: 12, marginTop: 12, fontFamily: F.medium },
  errorTitle: { color: '#FFFFFF', fontSize: 14, fontWeight: '800', marginTop: 12, fontFamily: F.bold },
  errorBtn: { marginTop: 20, backgroundColor: BRAND, paddingHorizontal: 22, paddingVertical: 12, borderRadius: 12 },
  errorBtnTxt: { color: '#100A03', fontSize: 13, fontWeight: '900', fontFamily: F.bold },
  errorIcon: { width: rs(56), height: rs(56), borderRadius: rs(16), backgroundColor: 'rgba(239,68,68,0.14)', borderWidth: 1, borderColor: 'rgba(239,68,68,0.3)', alignItems: 'center', justifyContent: 'center' },

  /* HERO */
  hero: { position: 'relative', height: rs(440), backgroundColor: '#0E0E0E' },
  heroImg: { position: 'absolute', inset: 0, width: '100%', height: '100%', resizeMode: 'cover' },
  heroBackdrop: { position: 'absolute', inset: 0, width: '100%', height: '100%', resizeMode: 'cover', opacity: 0.4 },
  heroGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  heroOrb1: { position: 'absolute', top: -50, left: -50, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,159,67,0.18)' },
  heroOrb2: { position: 'absolute', bottom: 100, right: -60, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(168,85,247,0.16)' },
  heroTop: {
    position: 'absolute', top: 0, left: 0, right: 0, zIndex: 5,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: rp(16),
  },
  heroBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  heroBtnLiked: { backgroundColor: 'rgba(239,68,68,0.55)', borderColor: 'rgba(239,68,68,0.7)' },
  heroFloating: { position: 'absolute', left: 0, right: 0, bottom: rp(94), paddingHorizontal: rp(22) },
  heroFloatRow: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(6) },

  tagPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(11), paddingVertical: rp(5),
    borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.6)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    gap: rp(4),
  },
  tagPillBrand: { borderColor: 'rgba(255,159,67,0.5)', backgroundColor: 'rgba(255,159,67,0.18)' },
  tagPillTxt: { fontSize: 10, fontWeight: '900', color: '#FFFFFF', letterSpacing: 0.4, fontFamily: F.bold },

  /* GLASS CARD */
  glassCardWrap: { paddingHorizontal: rp(18), marginTop: -rp(72), zIndex: 10 },
  glassCard: {
    flexDirection: 'row', alignItems: 'flex-end',
    padding: rp(18), borderRadius: rs(22),
    backgroundColor: 'rgba(24,25,34,0.96)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.22)',
    shadowColor: '#000', shadowOpacity: 0.55, shadowRadius: 22, shadowOffset: { width: 0, height: 14 }, elevation: 14,
  },
  glassCat: { fontSize: 10, fontWeight: '900', color: BRAND, letterSpacing: 1.6, fontFamily: F.bold },
  glassTitle: { fontSize: 24, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.7, lineHeight: 28, marginTop: 4, fontFamily: F.bold },
  glassMetaRow: { flexDirection: 'row', alignItems: 'center', marginTop: 10, flexWrap: 'wrap' },
  glassMetaItem: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  glassMetaTxt: { fontSize: 12, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold },
  glassMetaTxt2: { fontSize: 11.5, fontWeight: '700', color: 'rgba(255,255,255,0.78)', fontFamily: F.medium, maxWidth: 120 },
  glassMetaSub: { fontSize: 11, fontWeight: '700', color: 'rgba(255,255,255,0.5)', fontFamily: F.medium },
  glassMetaDot: { width: 4, height: 4, borderRadius: 2, backgroundColor: 'rgba(255,255,255,0.3)', marginHorizontal: 10 },

  /* Stat row */
  statRow: { flexDirection: 'row', gap: rp(8), marginTop: rp(12) },
  statTile: {
    flex: 1, padding: rp(10),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(14), borderWidth: 1,
    alignItems: 'center',
  },
  statTileIc: {
    width: rs(28), height: rs(28), borderRadius: rs(9),
    alignItems: 'center', justifyContent: 'center', marginBottom: 6,
  },
  statVal: { fontSize: 14, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold },
  statLbl: { fontSize: 8.5, fontWeight: '900', color: 'rgba(255,255,255,0.55)', letterSpacing: 1, marginTop: 2, fontFamily: F.bold },

  /* Sections */
  sectionLabel: { fontSize: 10, fontWeight: '900', color: 'rgba(255,255,255,0.5)', letterSpacing: 1.6, paddingHorizontal: rp(18), fontFamily: F.bold },
  tagsSection: { marginTop: rp(20) },
  tagsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(7), paddingHorizontal: rp(18), marginTop: rp(8) },
  tagChip: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: rp(11), paddingVertical: rp(7),
    borderRadius: 999, backgroundColor: 'rgba(255,159,67,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.28)',
  },
  tagChipTxt: { fontSize: 10.5, fontWeight: '800', color: '#FFFFFF', fontFamily: F.bold },

  section: { marginTop: rp(18), marginHorizontal: rp(18) },
  sectionH: { flexDirection: 'row', alignItems: 'center', marginBottom: rp(14) },
  sectionIc: {
    width: rs(42), height: rs(42), borderRadius: rs(12),
    alignItems: 'center', justifyContent: 'center', marginRight: rp(12),
    borderWidth: 1,
  },
  sectionTitle: { fontSize: 16, fontWeight: '900', color: '#FFFFFF', letterSpacing: -0.3, fontFamily: F.bold },
  sectionSub: { fontSize: 11, fontWeight: '500', color: 'rgba(255,255,255,0.5)', marginTop: 2, fontFamily: F.regular },
  servingsBtn: {
    paddingHorizontal: rp(12), paddingVertical: rp(7),
    borderRadius: 999, backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
  },
  servingsTxt: { fontSize: 11, fontWeight: '900', color: BRAND, fontFamily: F.bold },

  /* Ingredients */
  ingList: { gap: rp(8) },
  ingItem: {
    flexDirection: 'row', alignItems: 'center',
    padding: rp(11),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  ingImg: {
    width: rs(48), height: rs(48), borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.06)',
    marginRight: rp(12),
  },
  ingName: { fontSize: 13.5, fontWeight: '800', color: '#FFFFFF', fontFamily: F.bold },
  ingMeasure: { fontSize: 11.5, fontWeight: '600', color: BRAND, marginTop: 3, fontFamily: F.medium },
  ingNum: {
    width: rs(32), height: rs(32), borderRadius: rs(9),
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
    alignItems: 'center', justifyContent: 'center',
  },
  ingNumTxt: { fontSize: 10, fontWeight: '900', color: BRAND, fontFamily: F.bold },

  /* Worldwide product info tile (replaces ingredient image) */
  productKeyTile: {
    backgroundColor: 'rgba(255,159,67,0.18)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
    alignItems: 'center', justifyContent: 'center',
  },
  productKeyTxt: { fontSize: 18, fontWeight: '900', color: BRAND, fontFamily: F.bold, letterSpacing: -0.5 },

  /* Tasting notes card for Worldwide products */
  tastingCard: {
    padding: rp(16),
    borderRadius: rs(14),
    backgroundColor: 'rgba(168,85,247,0.06)',
    borderWidth: 1, borderColor: 'rgba(168,85,247,0.20)',
    borderLeftWidth: 3, borderLeftColor: '#A855F7',
  },
  tastingTxt: { fontSize: 13, color: 'rgba(255,255,255,0.88)', lineHeight: 21, fontFamily: F.regular },

  /* Tip */
  tipCard: {
    flexDirection: 'row', alignItems: 'flex-start',
    marginTop: rp(14), marginHorizontal: rp(18), padding: rp(14),
    borderRadius: rs(14), gap: rp(11),
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.22)',
  },
  tipIcWrap: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    backgroundColor: 'rgba(255,159,67,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },
  tipTitle: { fontSize: 12, fontWeight: '900', color: BRAND, letterSpacing: 0.4, fontFamily: F.bold, marginBottom: 4 },
  tipBody: { fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.78)', lineHeight: 17, fontFamily: F.regular },

  /* Steps */
  stepItem: { flexDirection: 'row', marginBottom: rp(10) },
  stepLeft: { width: rs(40), alignItems: 'center' },
  stepBubble: {
    width: rs(36), height: rs(36), borderRadius: rs(18),
    backgroundColor: BRAND,
    alignItems: 'center', justifyContent: 'center',
    shadowColor: BRAND, shadowOpacity: 0.5, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6,
  },
  stepBubbleTxt: { fontSize: 14, fontWeight: '900', color: '#100A03', fontFamily: F.bold },
  stepLine: { flex: 1, width: 2, backgroundColor: 'rgba(255,159,67,0.35)', marginTop: 4 },
  stepCard: {
    flex: 1, marginLeft: rp(10), padding: rp(14),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  stepTxt: { fontSize: 13, fontWeight: '500', color: 'rgba(255,255,255,0.88)', lineHeight: 19, fontFamily: F.regular },

  /* Empty */
  emptyBox: { padding: rp(20), backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(12), alignItems: 'center' },
  emptyBoxTxt: { fontSize: 12, fontWeight: '500', color: 'rgba(255,255,255,0.55)', textAlign: 'center', fontFamily: F.regular },

  /* Reviews */
  ratingOverview: {
    flexDirection: 'row', alignItems: 'center',
    padding: rp(18), gap: rp(20),
    backgroundColor: 'rgba(251,191,36,0.05)',
    borderRadius: rs(18), marginBottom: rp(16),
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.16)',
  },
  ratingBig: { fontSize: 40, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold, letterSpacing: -1.5, lineHeight: 44 },
  ratingStarsRow: { flexDirection: 'row', marginTop: 6 },
  ratingSub: { fontSize: 10.5, fontWeight: '700', color: 'rgba(255,255,255,0.55)', marginTop: 8, fontFamily: F.medium, letterSpacing: 0.2 },
  ratingBars: { flex: 1, gap: 5 },
  ratingBarRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ratingBarLbl: { fontSize: 10, fontWeight: '900', color: '#FBBF24', width: 18, fontFamily: F.bold },
  ratingBarTrack: { flex: 1, height: 7, borderRadius: 4, backgroundColor: 'rgba(255,255,255,0.06)', overflow: 'hidden' },
  ratingBarFill: { height: '100%', borderRadius: 4, backgroundColor: '#FBBF24', shadowColor: '#FBBF24', shadowOpacity: 0.5, shadowRadius: 4 },
  ratingBarPct: { fontSize: 10, fontWeight: '800', color: 'rgba(255,255,255,0.55)', width: 30, textAlign: 'right', fontFamily: F.medium },

  composer: {
    padding: rp(16),
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderRadius: rs(18),
    borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.24)',
  },
  composerLabel: { fontSize: 10, fontWeight: '900', color: BRAND, letterSpacing: 1.2, marginBottom: rp(10), fontFamily: F.bold },
  starRow: { flexDirection: 'row', alignItems: 'center', marginBottom: rp(14) },
  starRowLbl: { fontSize: 12.5, fontWeight: '900', color: '#FBBF24', marginLeft: 10, fontFamily: F.bold, letterSpacing: 0.2 },
  composerInputWrap: {
    backgroundColor: 'rgba(0,0,0,0.4)',
    borderRadius: rs(14),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    padding: rp(14),
  },
  composerInput: { color: '#FFFFFF', fontSize: 13.5, minHeight: 72, maxHeight: 140, textAlignVertical: 'top', padding: 0, fontFamily: F.regular, lineHeight: 19 },
  composerFoot: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: rp(12), paddingTop: rp(10), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)' },
  composerCount: { fontSize: 10.5, fontWeight: '700', color: 'rgba(255,255,255,0.45)', fontFamily: F.medium },
  composerBtn: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: rp(16), paddingVertical: rp(10),
    borderRadius: rs(12), backgroundColor: BRAND,
  },
  composerBtnDisabled: { backgroundColor: 'rgba(255,255,255,0.06)' },
  composerBtnTxt: { fontSize: 12.5, fontWeight: '900', fontFamily: F.bold, letterSpacing: 0.3 },

  reviewItem: {
    flexDirection: 'row',
    padding: rp(15),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(16),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    marginBottom: rp(10),
  },
  reviewAv: {
    width: rs(44), height: rs(44), borderRadius: rs(22),
    alignItems: 'center', justifyContent: 'center', marginRight: rp(12),
    borderWidth: 2, borderColor: 'rgba(255,255,255,0.14)',
    shadowColor: '#000', shadowOpacity: 0.3, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
  reviewHeadRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 5 },
  reviewName: { fontSize: 13.5, fontWeight: '900', color: '#FFFFFF', fontFamily: F.bold, letterSpacing: -0.1 },
  reviewDate: { fontSize: 10.5, fontWeight: '600', color: 'rgba(255,255,255,0.42)', fontFamily: F.medium },
  reviewStars: { flexDirection: 'row', alignItems: 'center' },
  reviewComment: { fontSize: 13, color: 'rgba(255,255,255,0.88)', marginTop: 7, lineHeight: 19, fontFamily: F.regular },
  reviewLikeBtn: {
    alignSelf: 'flex-start', flexDirection: 'row', alignItems: 'center', gap: 6,
    paddingHorizontal: rp(12), paddingVertical: rp(7),
    borderRadius: 999, marginTop: rp(10),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  reviewLikeBtnOn: { backgroundColor: 'rgba(255,159,67,0.18)', borderColor: 'rgba(255,159,67,0.4)' },
  reviewLikeTxt: { fontSize: 11.5, fontWeight: '900', fontFamily: F.bold, letterSpacing: 0.2 },

});
