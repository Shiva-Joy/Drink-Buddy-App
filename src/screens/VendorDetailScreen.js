import React, { useMemo, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, Image, FlatList,
} from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Star, MapPin, Heart, Share2, Wine, Beer, Sparkles,
  Tag, Percent, Gift, Clock, Package, ChevronRight,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

// ─── Mock data for products / combos / offers ───
const buildVendorMock = (v) => {
  const cat = (v?.category || '').toLowerCase();
  const isWine = cat.includes('wine');
  const isBeer = cat.includes('beer') || cat.includes('brew');
  const isWhiskey = cat.includes('whiskey');
  const isCocktail = cat.includes('cocktail') || cat.includes('rooftop') || cat.includes('club');

  const products = isWine ? [
    { id: 'p1', name: 'House Red — Cabernet Sauvignon', price: 450, unit: 'per glass',  image: 'https://images.unsplash.com/photo-1474722883778-792e7990302f?w=400&h=400&fit=crop', tag: 'Bestseller' },
    { id: 'p2', name: 'Sauvignon Blanc, Marlborough',     price: 520, unit: 'per glass',  image: 'https://images.unsplash.com/photo-1510812431401-41d2bd2722f3?w=400&h=400&fit=crop' },
    { id: 'p3', name: 'Champagne Brut',                   price: 1800, unit: 'per bottle',image: 'https://images.unsplash.com/photo-1547595628-c61a29f496f0?w=400&h=400&fit=crop', tag: 'Premium' },
    { id: 'p4', name: 'Pinot Noir, Burgundy',             price: 680, unit: 'per glass',  image: 'https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?w=400&h=400&fit=crop' },
  ] : isBeer ? [
    { id: 'p1', name: 'Hazy IPA — 6.2% ABV',     price: 280, unit: 'pint',    image: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400&h=400&fit=crop', tag: 'On Tap' },
    { id: 'p2', name: 'Belgian Wit — 5.0% ABV',  price: 250, unit: 'pint',    image: 'https://images.unsplash.com/photo-1518133910546-b6c2fb7d79e3?w=400&h=400&fit=crop' },
    { id: 'p3', name: 'Stout — 7.0% ABV',        price: 320, unit: 'pint',    image: 'https://images.unsplash.com/photo-1571613914063-4c7c1f57b97e?w=400&h=400&fit=crop' },
    { id: 'p4', name: 'Lager Tasting Flight (4×)',price: 480, unit: 'flight',  image: 'https://images.unsplash.com/photo-1559526324-4b87b5e36e44?w=400&h=400&fit=crop', tag: 'Bestseller' },
  ] : isWhiskey ? [
    { id: 'p1', name: 'Macallan 12 Double Cask', price: 850, unit: '60ml',    image: 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=400&h=400&fit=crop', tag: 'Premium' },
    { id: 'p2', name: 'Glenfiddich 15 Solera',   price: 720, unit: '60ml',    image: 'https://images.unsplash.com/photo-1514362545857-3bc16c4c7d1b?w=400&h=400&fit=crop' },
    { id: 'p3', name: 'Yamazaki Distillers Reserve', price: 1100, unit: '60ml', image: 'https://images.unsplash.com/photo-1582819509237-d6f6e8c3a4dc?w=400&h=400&fit=crop', tag: 'Rare' },
    { id: 'p4', name: 'Indri Single Malt',       price: 480, unit: '60ml',    image: 'https://images.unsplash.com/photo-1569529465841-dfecdab7503b?w=400&h=400&fit=crop' },
  ] : isCocktail ? [
    { id: 'p1', name: 'Old Fashioned',           price: 550, unit: 'glass',   image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=400&fit=crop', tag: 'Classic' },
    { id: 'p2', name: 'Negroni',                 price: 520, unit: 'glass',   image: 'https://images.unsplash.com/photo-1569924995012-c4c706bfcd51?w=400&h=400&fit=crop' },
    { id: 'p3', name: 'Espresso Martini',        price: 480, unit: 'glass',   image: 'https://images.unsplash.com/photo-1551538827-9c037cb4f32a?w=400&h=400&fit=crop', tag: 'Bestseller' },
    { id: 'p4', name: 'Spicy Margarita',         price: 460, unit: 'glass',   image: 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?w=400&h=400&fit=crop' },
  ] : [
    { id: 'p1', name: 'Signature Cocktail',  price: 480, unit: 'glass', image: 'https://images.unsplash.com/photo-1551024601-bec78aea704b?w=400&h=400&fit=crop', tag: 'Bestseller' },
    { id: 'p2', name: 'Craft Beer Pint',     price: 280, unit: 'pint',  image: 'https://images.unsplash.com/photo-1535958636474-b021ee887b13?w=400&h=400&fit=crop' },
    { id: 'p3', name: 'Premium Whiskey',     price: 720, unit: '60ml',  image: 'https://images.unsplash.com/photo-1527281400683-1aae777175f8?w=400&h=400&fit=crop' },
    { id: 'p4', name: 'House Wine',          price: 420, unit: 'glass', image: 'https://images.unsplash.com/photo-1474722883778-792e7990302f?w=400&h=400&fit=crop' },
  ];

  const combos = [
    {
      id: 'c1', name: 'Date Night Special',
      desc: '1× Wine bottle + 2× tapas plates + dessert platter',
      price: 2400, originalPrice: 3000, savings: 600,
      image: 'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?w=600&h=400&fit=crop',
      items: 4,
    },
    {
      id: 'c2', name: 'Squad Pack',
      desc: '6× Beer pints + jumbo wings + nachos platter',
      price: 1800, originalPrice: 2400, savings: 600,
      image: 'https://images.unsplash.com/photo-1551024709-8f23befc6f87?w=600&h=400&fit=crop',
      items: 8,
    },
    {
      id: 'c3', name: 'Tasting Flight',
      desc: '4× different premium spirits with cheese pairing',
      price: 1500, originalPrice: 1900, savings: 400,
      image: 'https://images.unsplash.com/photo-1568213816046-0ee1c42bd559?w=600&h=400&fit=crop',
      items: 4,
    },
  ];

  const offers = [
    { id: 'o1', code: 'HAPPY30',  title: '30% OFF Happy Hour',     desc: 'Mon-Fri, 5-7 PM on all drinks',  discount: '30%', color: '#FF5C00', exp: 'Daily' },
    { id: 'o2', code: 'WEEKEND15', title: '15% OFF Weekend Brunch', desc: 'Saturday & Sunday, 11 AM - 3 PM', discount: '15%', color: '#A78BFA', exp: 'Weekends' },
    { id: 'o3', code: 'FIRST200',  title: '₹200 OFF First Order',  desc: 'New customers · Min order ₹800',   discount: '₹200', color: '#10B981', exp: 'New users' },
    { id: 'o4', code: 'BIRTHDAY',  title: 'Free Drink on Birthday', desc: 'Show ID · One per customer',       discount: '🎂',   color: '#EC4899', exp: 'Birthday only' },
  ];

  return { products, combos, offers };
};

export default function VendorDetailScreen({ vendor, onBack }) {
  const [tab, setTab] = useState('products');
  const [liked, setLiked] = useState(false);
  const data = useMemo(() => buildVendorMock(vendor), [vendor]);
  const logoUri = api.resolveImageUrl(vendor?.logo || vendor?.logoUrl);
  const coverUri = api.resolveImageUrl(vendor?.coverImage);

  if (!vendor) return null;

  const TABS = [
    { id: 'products', label: 'Products', count: data.products.length, Ic: Wine,    color: '#FF5C00' },
    { id: 'combos',   label: 'Combos',   count: data.combos.length,   Ic: Package, color: '#A78BFA' },
    { id: 'offers',   label: 'Offers',   count: data.offers.length,   Ic: Gift,    color: '#EC4899' },
  ];

  return (
    <View style={S.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safeBottom + rp(40) }}>
        {/* HERO — cinematic full-bleed cover */}
        <View style={S.hero}>
          {coverUri ? (
            <>
              <Image source={{ uri: coverUri }} style={[StyleSheet.absoluteFill, { opacity: 0.4 }]} resizeMode="cover" blurRadius={30} />
              <Image source={{ uri: coverUri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
            </>
          ) : (
            <View style={[StyleSheet.absoluteFill, { backgroundColor: '#1E2230' }]} />
          )}
          <LinearGradient
            colors={['rgba(14,14,20,0.55)', 'rgba(14,14,20,0.25)', 'rgba(14,14,20,0.45)', 'rgba(14,14,20,1)']}
            locations={[0, 0.35, 0.7, 1]}
            style={StyleSheet.absoluteFill}
          />
          {/* Decorative orbs */}
          <View style={S.heroOrb1} />
          <View style={S.heroOrb2} />
          {/* Top buttons */}
          <View style={[S.heroTopRow, { top: safeTop + rp(10) }]}>
            <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.heroBtn}>
              <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={{ flexDirection: 'row', alignItems: 'center', flex: 1, marginLeft: rp(14) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: rp(10), paddingVertical: rp(5), borderRadius: 999, backgroundColor: 'rgba(0,0,0,0.45)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)' }}>
                <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: '#10B981', marginRight: 5 }} />
                <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="900" letterSpacing={0.6} style={{ fontFamily: F.bold }}>VERIFIED VENDOR</Text>
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8 }}>
              <TouchableOpacity activeOpacity={0.7} style={S.heroBtn}>
                <Share2 size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.7} onPress={() => setLiked(l => !l)} style={[S.heroBtn, liked && { backgroundColor: 'rgba(239,68,68,0.45)', borderColor: 'rgba(239,68,68,0.7)' }]}>
                <Heart size={rs(18)} color="#FFFFFF" fill={liked ? '#EF4444' : 'transparent'} strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          </View>
        </View>

        {/* Floating profile card */}
        <View style={S.profileCard}>
          <View style={S.logoWrap}>
            {logoUri ? (
              <Image source={{ uri: logoUri }} style={{ width: '100%', height: '100%' }} />
            ) : (
              <Text color="#FF5C00" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.bold }}>
                {(vendor.businessName || vendor.name || '?').charAt(0).toUpperCase()}
              </Text>
            )}
          </View>
          <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" letterSpacing={-0.5} style={{ fontFamily: F.bold, marginTop: rp(10) }} numberOfLines={2}>
            {vendor.businessName || vendor.name}
          </Text>
          <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', justifyContent: 'center', gap: 4, marginTop: rp(6) }}>
            {vendor.category ? (
              <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 999, backgroundColor: 'rgba(168,139,250,0.18)', borderWidth: 1, borderColor: 'rgba(168,139,250,0.36)' }}>
                <Text color="#A78BFA" fontSize={rf(10)} fontWeight="900" style={{ fontFamily: F.bold }}>{vendor.category}</Text>
              </View>
            ) : null}
            {vendor.city ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: 6 }}>
                <MapPin size={rs(11)} color="rgba(255,255,255,0.55)" />
                <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>
                  {vendor.city}{vendor.state ? ', ' + vendor.state : ''}
                </Text>
              </View>
            ) : null}
          </View>
          {vendor.description ? (
            <Text color="rgba(255,255,255,0.78)" fontSize={rf(12.5)} textAlign="center" style={{ fontFamily: F.regular, lineHeight: rf(18), marginTop: rp(10), paddingHorizontal: rp(10) }}>
              {vendor.description}
            </Text>
          ) : null}
          {/* Quick stats */}
          <View style={S.statsRow}>
            <View style={S.statCol}>
              <Text color="#FBBF24" fontSize={rf(17)} fontWeight="900" style={{ fontFamily: F.bold }}>★ {vendor.rating ? Number(vendor.rating).toFixed(1) : '—'}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="800" letterSpacing={0.6} style={{ fontFamily: F.bold, marginTop: 2 }}>RATING</Text>
            </View>
            <View style={S.statSep} />
            <View style={S.statCol}>
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="900" style={{ fontFamily: F.bold }}>{vendor.reviewCount || 0}</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="800" letterSpacing={0.6} style={{ fontFamily: F.bold, marginTop: 2 }}>REVIEWS</Text>
            </View>
            <View style={S.statSep} />
            <View style={S.statCol}>
              <Text color="#10B981" fontSize={rf(17)} fontWeight="900" style={{ fontFamily: F.bold }}>OPEN</Text>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="800" letterSpacing={0.6} style={{ fontFamily: F.bold, marginTop: 2 }}>STATUS</Text>
            </View>
          </View>
        </View>

        {/* Quick action row */}
        <View style={S.quickActions}>
          <TouchableOpacity activeOpacity={0.85} style={[S.quickAction, { backgroundColor: '#FF5C00' }]}>
            <Text color="#100A03" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>📋  Order Online</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} style={S.quickActionAlt}>
            <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>📅  Reserve</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} style={S.quickActionAlt}>
            <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>📞</Text>
          </TouchableOpacity>
        </View>

        {/* TABS */}
        <View style={S.tabBar}>
          {TABS.map(t => {
            const on = tab === t.id;
            return (
              <TouchableOpacity key={t.id} activeOpacity={0.85} onPress={() => setTab(t.id)} style={[S.tab, on && { backgroundColor: t.color }]}>
                <t.Ic size={rs(13)} color={on ? '#100A03' : t.color} strokeWidth={2.5} />
                <Text color={on ? '#100A03' : 'rgba(255,255,255,0.85)'} fontSize={rf(12)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: 0.2 }}>
                  {t.label}
                </Text>
                <View style={{ paddingHorizontal: 6, paddingVertical: 1, borderRadius: 999, backgroundColor: on ? 'rgba(16,10,3,0.2)' : 'rgba(255,255,255,0.12)', minWidth: 18, alignItems: 'center' }}>
                  <Text color={on ? '#100A03' : '#FFFFFF'} fontSize={rf(9.5)} fontWeight="900" style={{ fontFamily: F.bold }}>{t.count}</Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* CONTENT */}
        {tab === 'products' && (
          <View style={S.tabContent}>
            <Text style={S.sectionLabel}>FEATURED PRODUCTS</Text>
            {data.products.map(p => (
              <TouchableOpacity key={p.id} activeOpacity={0.88} style={S.productCard}>
                <Image source={{ uri: p.image }} style={S.productImg} />
                <View style={{ flex: 1, padding: rp(12) }}>
                  {p.tag ? (
                    <View style={S.productTag}>
                      <Sparkles size={rs(9)} color="#FF5C00" strokeWidth={3} />
                      <Text color="#FF5C00" fontSize={rf(9.5)} fontWeight="900" letterSpacing={0.4} style={{ fontFamily: F.bold, marginLeft: 3 }}>{p.tag.toUpperCase()}</Text>
                    </View>
                  ) : null}
                  <Text color="#FFFFFF" fontSize={rf(13.5)} fontWeight="900" numberOfLines={2} style={{ fontFamily: F.bold, marginTop: 4, letterSpacing: -0.2 }}>
                    {p.name}
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)} fontWeight="600" style={{ fontFamily: F.regular, marginTop: 2 }}>{p.unit}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: rp(8) }}>
                    <Text color="#FF5C00" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>₹{p.price}</Text>
                    <View style={S.addBtn}>
                      <Text color="#100A03" fontSize={rf(11)} fontWeight="900" style={{ fontFamily: F.bold }}>+ ADD</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab === 'combos' && (
          <View style={S.tabContent}>
            <Text style={S.sectionLabel}>SAVE WITH COMBOS</Text>
            {data.combos.map(c => (
              <TouchableOpacity key={c.id} activeOpacity={0.88} style={S.comboCard}>
                <Image source={{ uri: c.image }} style={S.comboImg} />
                <LinearGradient colors={['transparent', 'rgba(0,0,0,0.85)']} style={S.comboGradient} />
                <View style={S.savingsBadge}>
                  <Text color="#FFFFFF" fontSize={rf(10)} fontWeight="900" style={{ fontFamily: F.bold }}>SAVE ₹{c.savings}</Text>
                </View>
                <View style={S.comboBody}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 5 }}>
                    <Package size={rs(11)} color="#A78BFA" strokeWidth={3} />
                    <Text color="#A78BFA" fontSize={rf(10)} fontWeight="900" letterSpacing={0.6} style={{ fontFamily: F.bold }}>{c.items} ITEMS COMBO</Text>
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.3 }}>{c.name}</Text>
                  <Text color="rgba(255,255,255,0.85)" fontSize={rf(11.5)} numberOfLines={2} style={{ fontFamily: F.regular, marginTop: 4 }}>{c.desc}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: rp(8) }}>
                    <Text color="#FF5C00" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold }}>₹{c.price}</Text>
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} style={{ fontFamily: F.regular, textDecorationLine: 'line-through' }}>₹{c.originalPrice}</Text>
                    <View style={{ flex: 1 }} />
                    <View style={{ paddingHorizontal: 11, paddingVertical: 5, borderRadius: 999, backgroundColor: '#FF5C00' }}>
                      <Text color="#100A03" fontSize={rf(11)} fontWeight="900" style={{ fontFamily: F.bold }}>ORDER NOW ›</Text>
                    </View>
                  </View>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        )}

        {tab === 'offers' && (
          <View style={S.tabContent}>
            <Text style={S.sectionLabel}>EXCLUSIVE OFFERS</Text>
            {data.offers.map(o => (
              <View key={o.id} style={[S.offerCard, { borderColor: o.color + '50' }]}>
                {/* Left tag */}
                <View style={[S.offerTag, { backgroundColor: o.color }]}>
                  <Percent size={rs(20)} color="#FFFFFF" strokeWidth={3} />
                  <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: 4 }}>{o.discount}</Text>
                  <Text color="rgba(255,255,255,0.85)" fontSize={rf(8.5)} fontWeight="800" letterSpacing={0.4} style={{ fontFamily: F.bold, marginTop: 2 }}>OFF</Text>
                </View>
                {/* Body */}
                <View style={{ flex: 1, padding: rp(12), justifyContent: 'center' }}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="900" numberOfLines={1} style={{ fontFamily: F.bold, letterSpacing: -0.3 }}>{o.title}</Text>
                  <Text color="rgba(255,255,255,0.7)" fontSize={rf(11.5)} numberOfLines={2} style={{ fontFamily: F.regular, marginTop: 4, lineHeight: rf(16) }}>{o.desc}</Text>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: rp(8) }}>
                    <View style={[S.codeChip, { borderColor: o.color }]}>
                      <Tag size={rs(10)} color={o.color} strokeWidth={3} />
                      <Text color={o.color} fontSize={rf(10.5)} fontWeight="900" letterSpacing={0.6} style={{ fontFamily: F.bold, marginLeft: 4 }}>{o.code}</Text>
                    </View>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
                      <Clock size={rs(10)} color="rgba(255,255,255,0.5)" strokeWidth={2.5} />
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.regular }}>{o.exp}</Text>
                    </View>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  hero: { height: rs(260), position: 'relative', overflow: 'hidden' },
  heroOrb1: { position: 'absolute', top: -50, right: -60, width: 220, height: 220, borderRadius: 110, backgroundColor: 'rgba(255,159,67,0.16)' },
  heroOrb2: { position: 'absolute', bottom: -40, left: -30, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(168,139,250,0.14)' },
  heroTopRow: {
    position: 'absolute', left: 0, right: 0,
    paddingHorizontal: rp(16),
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    zIndex: 10,
  },
  heroBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.55)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.18)',
    alignItems: 'center', justifyContent: 'center',
  },

  profileCard: {
    marginHorizontal: rp(16), marginTop: -rp(60),
    paddingTop: rp(16), paddingBottom: rp(18), paddingHorizontal: rp(16),
    borderRadius: rs(20),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center',
    shadowColor: '#000', shadowOpacity: 0.5, shadowRadius: 20, shadowOffset: { width: 0, height: 12 }, elevation: 10,
  },
  logoWrap: {
    width: rs(76), height: rs(76), borderRadius: rs(22),
    backgroundColor: '#0E0E0E',
    borderWidth: 2.5, borderColor: '#FF5C00',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
    marginTop: -rp(48),
  },
  statsRow: {
    flexDirection: 'row', alignItems: 'center',
    marginTop: rp(14), paddingTop: rp(12),
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)',
    width: '100%',
  },
  statCol: { flex: 1, alignItems: 'center' },
  statSep: { width: 1, height: rs(28), backgroundColor: 'rgba(255,255,255,0.08)' },

  /* Quick actions */
  quickActions: {
    flexDirection: 'row', gap: rp(8),
    marginHorizontal: rp(16), marginTop: rp(14),
  },
  quickAction: {
    flex: 1, height: rs(44), borderRadius: rs(12),
    alignItems: 'center', justifyContent: 'center',
  },
  quickActionAlt: {
    minWidth: rs(50), height: rs(44), paddingHorizontal: rp(14),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Tabs */
  tabBar: {
    flexDirection: 'row',
    marginTop: rp(20), marginHorizontal: rp(16),
    padding: 4, borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
  },
  tab: {
    flex: 1, height: rs(40), borderRadius: 999,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 5,
  },

  tabContent: { paddingHorizontal: rp(16), marginTop: rp(20) },
  sectionLabel: {
    fontSize: rf(10), fontWeight: '900', color: 'rgba(255,255,255,0.55)',
    letterSpacing: 1.4, fontFamily: F.bold,
    marginBottom: rp(10), marginLeft: 2,
  },

  /* Product card */
  productCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(16),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: rp(10),
    overflow: 'hidden',
  },
  productImg: { width: rs(110), height: '100%', minHeight: rs(110), backgroundColor: 'rgba(255,255,255,0.04)' },
  productTag: {
    flexDirection: 'row', alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 7, paddingVertical: 2,
    borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.32)',
  },
  addBtn: {
    paddingHorizontal: rp(11), paddingVertical: rp(5),
    borderRadius: 999,
    backgroundColor: '#FF5C00',
  },

  /* Combo card */
  comboCard: {
    height: rs(180), borderRadius: rs(18), overflow: 'hidden',
    marginBottom: rp(12),
    borderWidth: 1, borderColor: 'rgba(168,139,250,0.28)',
  },
  comboImg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, width: '100%', height: '100%' },
  comboGradient: { position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 },
  savingsBadge: {
    position: 'absolute', top: rp(12), right: rp(12),
    paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderRadius: 999, backgroundColor: '#10B981',
    shadowColor: '#10B981', shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 2 }, elevation: 6,
  },
  comboBody: { position: 'absolute', left: 0, right: 0, bottom: 0, padding: rp(14) },

  /* Offer card */
  offerCard: {
    flexDirection: 'row', height: rs(110),
    borderRadius: rs(16), overflow: 'hidden',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1.5,
    marginBottom: rp(10),
  },
  offerTag: {
    width: rs(90),
    alignItems: 'center', justifyContent: 'center',
  },
  codeChip: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(8), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1.2,
  },
});
