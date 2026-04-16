import React, { useRef, useEffect, useState } from 'react';
import { Animated, TouchableOpacity, Platform, View, StyleSheet, ScrollView } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Heart, Wine, Star, MapPin, Grape, Beer, Martini,
  Coffee, GlassWater, UtensilsCrossed,
} from '@tamagui/lucide-icons';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const ICON_MAP = {
  'Wine Bar': Wine,
  'Whiskey Bar': Grape,
  'Rooftop Bar': Martini,
  'Restaurant': UtensilsCrossed,
  'Craft Beer': Beer,
  'Cocktail Bar': Martini,
  'Cafe': Coffee,
  'Lounge': GlassWater,
};

function AnimEntry({ children, index }) {
  const scale = useRef(new Animated.Value(0.95)).current;
  const op = useRef(new Animated.Value(0)).current;
  
  useEffect(() => {
    Animated.parallel([
      Animated.spring(scale, { toValue: 1, friction: 8, tension: 60, delay: index * 40, useNativeDriver: true }),
      Animated.timing(op, { toValue: 1, duration: 250, delay: index * 40, useNativeDriver: true }),
    ]).start();
  }, []);
  
  return <Animated.View style={{ transform: [{ scale }], opacity: op }}>{children}</Animated.View>;
}

function FavBarCard({ bar, index, onRemove }) {
  const IconComp = ICON_MAP[bar.type] || Wine;

  return (
    <AnimEntry index={index}>
      <View style={S.card}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(14) }}>
          {/* Icon */}
          <View style={S.iconCircle}>
            <IconComp size={rs(22)} color="#C084FC" />
          </View>

          {/* Info */}
          <View style={{ flex: 1 }}>
            <Text
              color="#FFFFFF"
              fontSize={rf(15)}
              fontWeight="600"
              style={{ fontFamily: F.semibold, marginBottom: rp(4) }}
              numberOfLines={1}
            >
              {bar.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), flexWrap: 'wrap' }}>
              <View style={S.typePill}>
                <Text
                  color="rgba(255,255,255,0.6)"
                  fontSize={rf(11)}
                  style={{ fontFamily: F.medium }}
                >
                  {bar.type}
                </Text>
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                <MapPin size={rs(11)} color="rgba(255,255,255,0.4)" />
                <Text
                  color="rgba(255,255,255,0.5)"
                  fontSize={rf(11)}
                  style={{ fontFamily: F.regular }}
                >
                  {bar.distance}
                </Text>
              </View>
            </View>
          </View>

          {/* Rating & Remove */}
          <View style={{ alignItems: 'flex-end', gap: rp(8) }}>
            <View style={S.ratingBadge}>
              <Star size={rs(11)} color="#C084FC" fill="#C084FC" />
              <Text
                color="#FFFFFF"
                fontSize={rf(13)}
                fontWeight="700"
                style={{ fontFamily: F.bold }}
              >
                {bar.rating}
              </Text>
            </View>
            <TouchableOpacity
              activeOpacity={0.6}
              onPress={() => onRemove(bar.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={S.removeBtn}
            >
              <Heart size={rs(14)} color="#C084FC" fill="#C084FC" />
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </AnimEntry>
  );
}

function FavDrinkCard({ drink, index, onRemove }) {
  return (
    <AnimEntry index={index}>
      <View style={S.card}>
        <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: rp(14) }}>
          {/* Icon */}
          <View style={S.iconCircle}>
            <Wine size={rs(22)} color="#C084FC" />
          </View>

          {/* Info */}
          <View style={{ flex: 1 }}>
            <Text
              color="#FFFFFF"
              fontSize={rf(15)}
              fontWeight="600"
              style={{ fontFamily: F.semibold, marginBottom: rp(4) }}
              numberOfLines={1}
            >
              {drink.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(8) }}>
              <View style={S.typePill}>
                <Text
                  color="rgba(255,255,255,0.6)"
                  fontSize={rf(11)}
                  style={{ fontFamily: F.medium }}
                >
                  {drink.type}
                </Text>
              </View>
              {drink.brand && (
                <Text
                  color="rgba(255,255,255,0.5)"
                  fontSize={rf(11)}
                  style={{ fontFamily: F.regular }}
                  numberOfLines={1}
                >
                  {drink.brand}
                </Text>
              )}
            </View>

            {/* Rating */}
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
              {[...Array(5)].map((_, i) => (
                <Star
                  key={i}
                  size={rs(13)}
                  color={i < drink.rating ? '#C084FC' : 'rgba(255,255,255,0.2)'}
                  fill={i < drink.rating ? '#C084FC' : 'transparent'}
                />
              ))}
              <Text
                color="rgba(255,255,255,0.6)"
                fontSize={rf(12)}
                fontWeight="600"
                style={{ fontFamily: F.semibold, marginLeft: rp(4) }}
              >
                {drink.rating}.0
              </Text>
            </View>

            {/* Notes */}
            {drink.notes && (
              <View style={S.notesBox}>
                <Text
                  color="rgba(255,255,255,0.6)"
                  fontSize={rf(12)}
                  style={{ fontFamily: F.regular, fontStyle: 'italic', lineHeight: rf(18) }}
                >
                  "{drink.notes}"
                </Text>
              </View>
            )}
          </View>

          {/* Remove */}
          <TouchableOpacity
            activeOpacity={0.6}
            onPress={() => onRemove(drink.id)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={S.removeBtn}
          >
            <Heart size={rs(14)} color="#C084FC" fill="#C084FC" />
          </TouchableOpacity>
        </View>
      </View>
    </AnimEntry>
  );
}

export default function FavoritesScreen({ onBack }) {
  const { showToast } = useToast();
  const [activeSection, setActiveSection] = useState('bars');
  const [favBars, setFavBars] = useState([]);
  const [favDrinks, setFavDrinks] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadFavorites();
  }, []);

  const loadFavorites = async () => {
    try {
      const barsResult = await api.getFavorites('bar');
      const drinksResult = await api.getFavorites('drink');
      const barFavs = Array.isArray(barsResult) ? barsResult : barsResult?.favorites || [];
      const drinkFavs = Array.isArray(drinksResult) ? drinksResult : drinksResult?.favorites || [];
      
      if (barFavs.length > 0) {
        setFavBars(barFavs.map(f => ({
          id: f._id,
          name: f.barName,
          type: f.barType,
          distance: f.barDistance || '0 km',
          rating: f.barRating || '0',
          status: f.barStatus || 'Open',
          price: f.barPrice || '$',
          savedAt: new Date(f.createdAt).toLocaleDateString(),
        })));
      }
      
      if (drinkFavs.length > 0) {
        setFavDrinks(drinkFavs.map(f => ({
          id: f._id,
          name: f.drinkName,
          type: f.drinkType,
          brand: f.drinkBrand || '',
          rating: f.drinkRating || 4,
          notes: f.drinkNotes || '',
          color: f.drinkColor || '#C084FC',
          savedAt: new Date(f.createdAt).toLocaleDateString(),
        })));
      }
    } catch (err) {
      console.log('Error loading favorites:', err);
    }
    setLoading(false);
  };

  const removeBar = async (id) => {
    setFavBars(prev => prev.filter(b => b.id !== id));
    try {
      await api.removeFavorite(id);
      showToast('Removed from favorites', 'success');
    } catch (err) {
      console.log('Error removing bar:', err);
    }
  };

  const removeDrink = async (id) => {
    setFavDrinks(prev => prev.filter(d => d.id !== id));
    try {
      await api.removeFavorite(id);
      showToast('Removed from favorites', 'success');
    } catch (err) {
      console.log('Error removing drink:', err);
    }
  };

  const TABS = [
    { key: 'bars', label: 'Bars', count: favBars.length },
    { key: 'drinks', label: 'Drinks', count: favDrinks.length },
  ];

  const totalCount = favBars.length + favDrinks.length;

  return (
    <View style={S.root}>
      {/* Particles */}
      <View style={S.particle1} />
      <View style={S.particle2} />
      <View style={S.particle3} />
      <View style={S.particle4} />

      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.6} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" />
        </TouchableOpacity>
        <Text
          color="#FFFFFF"
          fontSize={rf(18)}
          fontWeight="700"
          style={{ fontFamily: F.bold, flex: 1 }}
        >
          Favorites
        </Text>
        <View style={S.countBadge}>
          <Heart size={rs(14)} color="#C084FC" fill="#C084FC" />
          <Text
            color="#C084FC"
            fontSize={rf(12)}
            fontWeight="700"
            style={{ fontFamily: F.bold }}
          >
            {totalCount}
          </Text>
        </View>
      </View>

      {/* Tabs */}
      <View style={S.tabsContainer}>
        {TABS.map(tab => {
          const active = activeSection === tab.key;
          return (
            <TouchableOpacity
              key={tab.key}
              activeOpacity={0.7}
              onPress={() => setActiveSection(tab.key)}
              style={[S.tab, active && S.tabActive]}
            >
              <Text
                color={active ? '#FFFFFF' : 'rgba(255,255,255,0.5)'}
                fontSize={rf(13)}
                fontWeight={active ? '600' : '500'}
                style={{ fontFamily: active ? F.semibold : F.regular }}
              >
                {tab.label}
              </Text>
              <View style={[S.tabCount, active && S.tabCountActive]}>
                <Text
                  color={active ? '#C084FC' : 'rgba(255,255,255,0.5)'}
                  fontSize={rf(11)}
                  fontWeight="700"
                  style={{ fontFamily: F.bold }}
                >
                  {tab.count}
                </Text>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* Content */}
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: rp(20), paddingTop: rp(20), paddingBottom: safeBottom + rp(30) }}
      >
        {activeSection === 'bars' && (
          <>
            {favBars.length > 0 ? (
              <View style={{ gap: rp(12) }}>
                {favBars.map((bar, i) => (
                  <FavBarCard key={bar.id} bar={bar} index={i} onRemove={removeBar} />
                ))}
              </View>
            ) : (
              <View style={S.emptyState}>
                <View style={S.emptyIcon}>
                  <MapPin size={rs(32)} color="rgba(255,255,255,0.3)" />
                </View>
                <Text
                  color="rgba(255,255,255,0.6)"
                  fontSize={rf(15)}
                  fontWeight="600"
                  style={{ fontFamily: F.semibold, marginTop: rp(16) }}
                >
                  No favorite bars yet
                </Text>
                <Text
                  color="rgba(255,255,255,0.4)"
                  fontSize={rf(13)}
                  style={{ fontFamily: F.regular, marginTop: rp(6), textAlign: 'center', lineHeight: rf(20) }}
                >
                  Tap the heart icon to save bars
                </Text>
              </View>
            )}
          </>
        )}

        {activeSection === 'drinks' && (
          <>
            {favDrinks.length > 0 ? (
              <View style={{ gap: rp(12) }}>
                {favDrinks.map((drink, i) => (
                  <FavDrinkCard key={drink.id} drink={drink} index={i} onRemove={removeDrink} />
                ))}
              </View>
            ) : (
              <View style={S.emptyState}>
                <View style={S.emptyIcon}>
                  <Wine size={rs(32)} color="rgba(255,255,255,0.3)" />
                </View>
                <Text
                  color="rgba(255,255,255,0.6)"
                  fontSize={rf(15)}
                  fontWeight="600"
                  style={{ fontFamily: F.semibold, marginTop: rp(16) }}
                >
                  No favorite drinks yet
                </Text>
                <Text
                  color="rgba(255,255,255,0.4)"
                  fontSize={rf(13)}
                  style={{ fontFamily: F.regular, marginTop: rp(6), textAlign: 'center', lineHeight: rf(20) }}
                >
                  Rate drinks 4+ stars to save them
                </Text>
              </View>
            )}
          </>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1D29', paddingTop: safeTop },

  particle1: { position: 'absolute', top: hp(10), left: wp(10), width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: 'rgba(192,132,252,0.2)' },
  particle2: { position: 'absolute', top: hp(30), right: wp(15), width: rs(4), height: rs(4), borderRadius: rs(2), backgroundColor: 'rgba(168,85,247,0.15)' },
  particle3: { position: 'absolute', top: hp(60), left: wp(20), width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: 'rgba(255,255,255,0.05)' },
  particle4: { position: 'absolute', bottom: hp(20), right: wp(10), width: rs(5), height: rs(5), borderRadius: rs(2.5), backgroundColor: 'rgba(192,132,252,0.15)' },

  header: { height: rs(56), paddingHorizontal: rp(20), flexDirection: 'row', alignItems: 'center', gap: rp(12), borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)' },
  backBtn: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  countBadge: { flexDirection: 'row', alignItems: 'center', gap: rp(6), backgroundColor: 'rgba(192,132,252,0.1)', paddingHorizontal: rp(12), paddingVertical: rp(6), borderRadius: rs(12), borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  tabsContainer: { flexDirection: 'row', gap: rp(8), paddingHorizontal: rp(20), paddingTop: rp(16), paddingBottom: rp(4) },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(8), paddingVertical: rp(10), borderRadius: rs(12), backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  tabActive: { backgroundColor: 'rgba(192,132,252,0.15)', borderColor: 'rgba(192,132,252,0.3)' },
  tabCount: { backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: rs(8), paddingHorizontal: rp(8), paddingVertical: rp(2), minWidth: rs(24), alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },
  tabCountActive: { backgroundColor: 'rgba(255,255,255,0.1)', borderColor: 'rgba(192,132,252,0.3)' },

  card: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },

  iconCircle: { width: rs(48), height: rs(48), borderRadius: rs(12), backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  typePill: { backgroundColor: 'rgba(255,255,255,0.05)', paddingHorizontal: rp(8), paddingVertical: rp(3), borderRadius: rs(6), borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)' },

  ratingBadge: { flexDirection: 'row', alignItems: 'center', gap: rp(4), backgroundColor: 'rgba(192,132,252,0.1)', paddingHorizontal: rp(8), paddingVertical: rp(4), borderRadius: rs(8), borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  removeBtn: { width: rs(32), height: rs(32), borderRadius: rs(10), backgroundColor: 'rgba(192,132,252,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)' },

  notesBox: { marginTop: rp(8), backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(8), padding: rp(10), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)', borderLeftWidth: rs(2), borderLeftColor: '#C084FC' },

  emptyState: { alignItems: 'center', paddingVertical: rp(60) },
  emptyIcon: { width: rs(80), height: rs(80), borderRadius: rs(16), backgroundColor: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
});
