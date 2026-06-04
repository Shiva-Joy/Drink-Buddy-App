import React, { useState, useEffect } from 'react';
import {
  TouchableOpacity, Platform, View, ScrollView, StyleSheet,
  Image, Modal, Dimensions, Linking, Alert,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Wine, Star, MapPin, Phone, Compass, Heart,
  Music, Armchair, UtensilsCrossed, GlassWater, Clock, DollarSign,
  User, BookOpen, Sparkles, MessageSquare, Share2, Wifi, Zap,
  ChevronRight, Globe, Navigation, Bookmark, X, Images, Camera,
} from '@tamagui/lucide-icons';

import api from '../services/api';
import { useToast } from '../components/Toast';
import VegIcon from '../components/VegIcon';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

// ── Venue type display labels (matches backend enum) ──────────────────────────
const TYPE_LABELS = {
  bar: 'Bar', pub: 'Pub', lounge: 'Lounge', nightclub: 'Night Club',
  restaurant: 'Restaurant', brewery: 'Brewery', winery: 'Wine Bar',
  cafe: 'Cafe', other: 'Bar',
};

/** Convert backend address object OR OSM string → display string */
function formatAddress(address) {
  if (!address) return '';
  if (typeof address === 'string') return address;
  return [address.line1, address.line2, address.city, address.state, address.country]
    .filter(Boolean).join(', ');
}

/** Format backend hours array → display strings */
function formatHours(hours) {
  if (!Array.isArray(hours) || hours.length === 0) return [];
  const DAY_LABELS = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
  return hours.map(h => {
    const day = DAY_LABELS[h.day] || h.day;
    if (h.closed) return { day, text: 'Closed', isClosed: true };
    if (h.open && h.close) return { day, text: `${h.open} – ${h.close}`, isClosed: false };
    return { day, text: 'Open', isClosed: false };
  });
}

/** Get today's day key */
function getTodayKey() {
  const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  return DAYS[new Date().getDay()];
}

const SCREEN_W = Dimensions.get('window').width;
const SCREEN_H = Dimensions.get('window').height;

// ── Section Header component ──────────────────────────────────────────────────
function SectionTitle({ label }) {
  return (
    <View style={Sd.sectionTitle}>
      <View style={Sd.sectionTitleBar} />
      <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800"
        style={{ fontFamily: F.bold }}>{label}</Text>
    </View>
  );
}

export default function BarsDetailsScreen({ bar: initialBar, onBack }) {
  const { showToast } = useToast();
  const [bar, setBar] = useState(initialBar);
  const [saved, setSaved] = useState(false);
  const [favId, setFavId] = useState(null);
  const [savingFav, setSavingFav] = useState(false);
  const [galleryViewer, setGalleryViewer] = useState({ visible: false, uri: null });

  // ── Get Directions ─────────────────────────────────────────────────────────
  const handleGetDirections = () => {
    const name = encodeURIComponent(bar?.name || '');
    const lat = bar?.location?.lat ?? bar?.location?.coordinates?.[1];
    const lng = bar?.location?.lng ?? bar?.location?.coordinates?.[0];
    let url;
    if (lat != null && lng != null && (lat !== 0 || lng !== 0)) {
      url = Platform.select({
        ios:     `http://maps.apple.com/?daddr=${lat},${lng}&q=${name}`,
        android: `geo:${lat},${lng}?q=${lat},${lng}(${name})`,
        default: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      });
    } else {
      const addr = encodeURIComponent(formatAddress(bar?.address) || bar?.name || '');
      url = `https://www.google.com/maps/search/?api=1&query=${addr}`;
    }
    Linking.openURL(url).catch(() => showToast('Unable to open maps', 'error'));
  };

  // ── Call ────────────────────────────────────────────────────────────────────
  const handleCall = () => {
    const phone = bar?.contact?.phone || bar?.phone || bar?.phoneIntl;
    if (!phone) { showToast('No phone number available', 'info'); return; }
    const url = `tel:${phone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(url).then(ok => {
      if (ok) Linking.openURL(url);
      else Alert.alert('Cannot make call', `Phone: ${phone}`);
    });
  };

  // ── Share ───────────────────────────────────────────────────────────────────
  const handleShare = () => {
    showToast('Share feature coming soon', 'info');
  };

  useEffect(() => {
    const checkFavorite = async () => {
      try {
        const result = await api.getFavorites('bar');
        const favs = Array.isArray(result) ? result : result?.favorites || [];
        const existing = favs.find(f => f.barName === bar?.name);
        if (existing) { setSaved(true); setFavId(existing._id); }
      } catch (e) { console.warn('[BarsDetails] check favorite failed:', e?.message); }
    };
    if (bar?.name) checkFavorite();
  }, [bar?.name]);

  const toggleFavorite = async () => {
    if (savingFav) return;
    setSavingFav(true);
    try {
      if (saved && favId) {
        await api.removeFavorite(favId);
        setSaved(false); setFavId(null);
        showToast('Removed from favorites', 'info');
      } else {
        const result = await api.addFavorite({
          type: 'bar', barName: bar.name, barType: bar.type || '',
          barDistance: bar.distance || '', barRating: bar.rating || '',
          barStatus: bar.status || '', barPrice: bar.price || '',
        });
        const newFav = result?.favorite || result;
        setSaved(true); setFavId(newFav?._id || null);
        showToast('Added to favorites!', 'success');
      }
    } catch {
      showToast('Failed to update favorite', 'error');
    }
    setSavingFav(false);
  };

  if (!bar) return null;

  // ── Normalise fields ─────────────────────────────────────────────────────────
  const typeLabel    = TYPE_LABELS[bar.type] || bar.type || 'Bar';
  const phone        = bar.contact?.phone  || bar.phone  || bar.phoneIntl || null;
  const website      = bar.contact?.website || bar.website || null;
  const instagram    = bar.contact?.instagram || null;
  const fullAddress  = formatAddress(bar.address) || bar.shortAddress || '';
  const displayAddr  = bar.shortAddress || fullAddress;

  const heroImage    = bar.coverPhoto || bar.image || (bar.photos && bar.photos[0]) || (bar.gallery && bar.gallery[0]) || null;
  const gallery      = (bar.photos && bar.photos.length > 0)
    ? bar.photos
    : (bar.gallery && bar.gallery.length > 0)
      ? bar.gallery
      : heroImage ? [heroImage] : [];

  const isOpen       = bar.isOpen === true || bar.status === 'Open';
  const hasStatusInfo = bar.hasStatusInfo === true || bar.status === 'Open' || bar.status === 'Closed' || (Array.isArray(bar.hours) && bar.hours.length > 0);
  const openLabel    = isOpen ? 'Open' : 'Closed';

  // Hours
  const rawDisplayHours = (bar.hours && bar.hours.length > 0)
    ? formatHours(bar.hours)
    : [];
  // If formatHours returns strings (legacy), convert them
  const displayHours = rawDisplayHours.map(h =>
    typeof h === 'string' ? { day: '', text: h, isClosed: h.includes('Closed') } : h
  );

  const todayKey = getTodayKey();
  const DAY_LABELS_MAP = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

  // Amenities
  const amenObj = (() => {
    if (bar.amenities && !Array.isArray(bar.amenities)) return bar.amenities;
    const obj = {};
    (bar.amenities || []).forEach(a => {
      const n = (a || '').toLowerCase().replace(/[-\s]/g, '');
      if (n.includes('wifi'))                                    obj.wifi = true;
      else if (n.includes('outdoor') || n.includes('seating'))  obj.outdoorSeating = true;
      else if (n.includes('delivery'))                          obj.delivery = true;
      else if (n.includes('takeaway') || n.includes('takeout')) obj.takeaway = true;
      else if (n.includes('veg'))                               obj.vegetarian = true;
      else if (n.includes('card') || n.includes('payment'))     obj.acceptsCards = true;
      else if (n.includes('parking'))                           obj.parking = true;
      else if (n.includes('wheelchair') || n.includes('accessible')) obj.wheelchair = true;
      else if (n.includes('reservation') || n.includes('booking'))   obj.reservation = true;
    });
    return obj;
  })();

  const amenityItemWidth = (wp(100) - rp(36) - rp(20)) / 3;

  const dynamicAmenities = [
    amenObj.wifi           && { Icon: Wifi,           label: 'Wi-Fi',        color: '#3B82F6' },
    amenObj.outdoorSeating && { Icon: Armchair,        label: 'Outdoor',      color: '#22C55E' },
    amenObj.takeaway       && { Icon: UtensilsCrossed, label: 'Takeaway',     color: '#FB923C' },
    amenObj.delivery       && { Icon: Zap,             label: 'Delivery',     color: '#FF5C00' },
    amenObj.vegetarian     && { Icon: Sparkles,         label: 'Veg',          color: '#22C55E' },
    amenObj.wheelchair     && { Icon: User,             label: 'Accessible',   color: '#A78BFA' },
    amenObj.acceptsCards   && { Icon: DollarSign,       label: 'Cards',        color: '#FF5C00' },
    amenObj.parking        && { Icon: MapPin,           label: 'Parking',      color: '#60A5FA' },
    amenObj.reservation    && { Icon: BookOpen,         label: 'Reservations', color: '#EC4899' },
  ].filter(Boolean);

  // Price level dots
  const priceLevel = bar.priceLevel || 0;
  const priceDots = priceLevel > 0 ? Array.from({ length: 4 }, (_, i) => i < priceLevel) : [];

  // Tags
  const tags = Array.isArray(bar.tags) ? bar.tags : [];

  // Rating
  const ratingValue = bar.rating || bar.ratingValue || 0;
  const reviewCount = bar.reviewCount || 0;

  const descriptionText = bar.description
    || (bar.cuisineLabel
      ? `${bar.name} is a ${typeLabel.toLowerCase()} specializing in ${bar.cuisineLabel}.${displayAddr ? ' Located at ' + displayAddr + '.' : ''}`
      : `${bar.name} is a ${typeLabel.toLowerCase()}.${displayAddr ? ' Located at ' + displayAddr + '.' : ''}`);

  return (
    <View style={Sd.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rs(120) }}>

        {/* ════════════════════════ HERO ════════════════════════ */}
        <View style={Sd.heroWrap}>
          {heroImage ? (
            <TouchableOpacity activeOpacity={0.95} onPress={() => setGalleryViewer({ visible: true, uri: heroImage })} style={{ flex: 1 }}>
              <Image source={{ uri: heroImage }} style={Sd.heroImg} resizeMode="cover" />
            </TouchableOpacity>
          ) : (
            <View style={Sd.heroFallback}>
              <View style={Sd.heroIconWrap}>
                <Wine size={rs(44)} color="#FF5C00" />
              </View>
            </View>
          )}

          {/* Gradient overlay — top subtle, bottom heavy */}
          <View style={Sd.heroGradientTop} />
          <View style={Sd.heroGradientBottom} />

          {/* Back button — top left glass pill */}
          <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={Sd.heroBackBtn}>
            <ArrowLeft size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>

          {/* Heart + Share — top right glass pills */}
          <View style={Sd.heroActions}>
            <TouchableOpacity activeOpacity={0.7} onPress={toggleFavorite} disabled={savingFav}
              style={Sd.heroActionBtn}>
              {savingFav
                ? <Spinner size="small" color="#fff" />
                : <Heart size={rs(17)} color="#fff" fill={saved ? '#FF5C00' : 'transparent'} />}
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} onPress={handleShare} style={Sd.heroActionBtn}>
              <Share2 size={rs(17)} color="#fff" />
            </TouchableOpacity>
          </View>

          {/* Gallery count badge */}
          {gallery.length > 0 && (
            <View style={Sd.galleryBadge}>
              <Images size={rs(12)} color="#fff" />
              <Text color="#fff" fontSize={rf(10)} fontWeight="800"
                style={{ fontFamily: F.bold }}>{gallery.length} photos</Text>
            </View>
          )}

          {/* Hero bottom: bar name + badges */}
          <View style={Sd.heroBottom}>
            <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" numberOfLines={2}
              style={{ fontFamily: F.bold, letterSpacing: -0.5, marginBottom: rp(8) }}>
              {bar.name}
            </Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), flexWrap: 'wrap' }}>
              <View style={Sd.typeBadge}>
                <Wine size={rs(10)} color="#FF5C00" />
                <Text color="#FF5C00" fontSize={rf(10.5)} fontWeight="800"
                  style={{ fontFamily: F.bold }}>{typeLabel}</Text>
              </View>
              {hasStatusInfo && (
                <View style={[Sd.statusBadge, { backgroundColor: isOpen ? 'rgba(34,197,94,0.9)' : 'rgba(239,68,68,0.9)' }]}>
                  <View style={{ width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#FFFFFF' }} />
                  <Text color="#FFFFFF" fontSize={rf(10.5)} fontWeight="800"
                    style={{ fontFamily: F.bold }}>{openLabel}</Text>
                </View>
              )}
              {bar.dietTag && (
                <View style={Sd.dietBadge}>
                  <VegIcon dietTag={bar.dietTag} size={rs(11)} />
                  <Text color="rgba(255,255,255,0.9)" fontSize={rf(10.5)} fontWeight="700"
                    style={{ fontFamily: F.semibold }}>
                    {bar.dietTag === 'pure-veg' ? 'Pure Veg' : bar.dietTag === 'veg' ? 'Veg' : bar.dietTag === 'non-veg' ? 'Non-Veg' : 'Veg + Non-Veg'}
                  </Text>
                </View>
              )}
            </View>
          </View>
        </View>

        {/* ════════════════════════ INFO CARD (floating, overlaps hero) ════════════════════════ */}
        <View style={Sd.infoCard}>

          {/* Address */}
          {displayAddr ? (
            <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: rp(8), marginBottom: rp(12) }}>
              <View style={Sd.infoIconCircle}>
                <MapPin size={rs(14)} color="#FF5C00" />
              </View>
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(13)} fontWeight="500"
                style={{ fontFamily: F.regular, flex: 1, lineHeight: rf(19) }}>
                {fullAddress && fullAddress !== displayAddr ? fullAddress : displayAddr}
              </Text>
            </View>
          ) : null}

          {/* Rating row */}
          {ratingValue > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(12) }}>
              <View style={Sd.infoIconCircle}>
                <Star size={rs(14)} color="#FBBF24" />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                {[1,2,3,4,5].map(n => (
                  <Star key={n} size={rs(13)} color={n <= Math.round(ratingValue) ? '#FBBF24' : 'rgba(255,255,255,0.15)'}
                    fill={n <= Math.round(ratingValue) ? '#FBBF24' : 'transparent'} />
                ))}
                <Text color="#FBBF24" fontSize={rf(13)} fontWeight="800"
                  style={{ fontFamily: F.bold }}>{ratingValue.toFixed(1)}</Text>
                {reviewCount > 0 && (
                  <Text color="rgba(255,255,255,0.45)" fontSize={rf(11.5)}
                    style={{ fontFamily: F.regular }}>({reviewCount} reviews)</Text>
                )}
              </View>
            </View>
          )}

          {/* Price level */}
          {priceDots.length > 0 && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(12) }}>
              <View style={Sd.infoIconCircle}>
                <DollarSign size={rs(14)} color="#FF5C00" />
              </View>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(3) }}>
                {priceDots.map((filled, i) => (
                  <Text key={i} color={filled ? '#FF5C00' : 'rgba(255,255,255,0.2)'}
                    fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>$</Text>
                ))}
              </View>
            </View>
          )}

          {/* Description */}
          <Text color="rgba(255,255,255,0.72)" fontSize={rf(13.5)} lineHeight={rf(21)}
            style={{ fontFamily: F.regular }}>
            {descriptionText}
          </Text>

          {/* Cuisine tags */}
          {bar.cuisineLabel ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(12) }}>
              <UtensilsCrossed size={rs(12)} color="rgba(255,255,255,0.4)" />
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(12)} style={{ fontFamily: F.regular }}>
                {bar.cuisineLabel}
              </Text>
            </View>
          ) : null}
        </View>

        {/* ════════════════════════ QUICK ACTIONS ════════════════════════ */}
        <View style={Sd.quickActions}>
          <TouchableOpacity activeOpacity={0.85} style={Sd.actionBtnPrimary} onPress={handleGetDirections}>
            <Compass size={rs(16)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="800"
              style={{ fontFamily: F.bold }}>Get Directions</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85}
            style={[Sd.actionBtnOutline, !phone && { opacity: 0.45 }]}
            onPress={handleCall}
            disabled={!phone}
          >
            <Phone size={rs(16)} color="#FF5C00" />
            <Text color="#FF5C00" fontSize={rf(13)} fontWeight="800"
              style={{ fontFamily: F.bold }}>Call</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.85} style={Sd.actionBtnOutline} onPress={handleShare}>
            <Share2 size={rs(16)} color="#FF5C00" />
            <Text color="#FF5C00" fontSize={rf(13)} fontWeight="800"
              style={{ fontFamily: F.bold }}>Share</Text>
          </TouchableOpacity>
        </View>

        <View style={{ paddingHorizontal: rp(0), marginTop: rp(4) }}>

          {/* ════════════════════════ OPENING HOURS ════════════════════════ */}
          {bar.hours && bar.hours.length > 0 && (
            <View style={{ marginBottom: rp(28), paddingHorizontal: rp(20) }}>
              <SectionTitle label="Opening Hours" />
              <View style={Sd.hoursCard}>
                {bar.hours.map((h, i) => {
                  const isToday = h.day === todayKey;
                  const dayLabel = DAY_LABELS_MAP[h.day] || h.day;
                  const timeText = h.closed ? 'Closed' : (h.open && h.close ? `${h.open} – ${h.close}` : 'Open');
                  const isClosed = !!h.closed;
                  return (
                    <View key={h.day || i}
                      style={[Sd.hoursRow, i > 0 && Sd.hoursRowBorder, isToday && Sd.hoursRowToday]}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                        <View style={[Sd.hoursDot, { backgroundColor: isClosed ? '#EF4444' : '#22C55E' }]} />
                        <Text
                          color={isToday ? '#FF5C00' : 'rgba(255,255,255,0.8)'}
                          fontSize={rf(13)}
                          fontWeight={isToday ? '800' : '500'}
                          style={{ fontFamily: isToday ? F.bold : F.regular }}
                        >{dayLabel}</Text>
                        {isToday && (
                          <View style={Sd.todayBadge}>
                            <Text color="#FF5C00" fontSize={rf(9)} fontWeight="800"
                              style={{ fontFamily: F.bold }}>Today</Text>
                          </View>
                        )}
                      </View>
                      <Text
                        color={isClosed ? '#EF4444' : isToday ? '#FF5C00' : 'rgba(255,255,255,0.65)'}
                        fontSize={rf(13)}
                        fontWeight={isToday ? '700' : '500'}
                        style={{ fontFamily: isToday ? F.semibold : F.regular }}
                      >{timeText}</Text>
                    </View>
                  );
                })}
              </View>
            </View>
          )}

          {/* ════════════════════════ AMENITIES ════════════════════════ */}
          {dynamicAmenities.length > 0 && (
            <View style={{ marginBottom: rp(28), paddingHorizontal: rp(20) }}>
              <SectionTitle label="Amenities" />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rp(10) }}>
                {dynamicAmenities.map(({ Icon, label, color }) => (
                  <View key={label} style={[Sd.amenityItem, { width: amenityItemWidth }]}>
                    <View style={[Sd.amenityIconCircle, { backgroundColor: `${color}20` }]}>
                      <Icon size={rs(22)} color={color} />
                    </View>
                    <Text color="rgba(255,255,255,0.8)" fontSize={rf(11)} fontWeight="600"
                      style={{ fontFamily: F.medium, marginTop: rp(6) }}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* ════════════════════════ GALLERY ════════════════════════ */}
          {gallery.length > 0 && (
            <View style={{ marginBottom: rp(28), paddingHorizontal: rp(20) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(14) }}>
                <SectionTitle label="Gallery" />
                <View style={Sd.galleryCountBadge}>
                  <Camera size={rs(11)} color="#FF5C00" />
                  <Text color="#FF5C00" fontSize={rf(11)} fontWeight="700"
                    style={{ fontFamily: F.semibold }}>{gallery.length}</Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: rp(10) }}>
                {gallery.map((uri, i) => (
                  <TouchableOpacity key={i} activeOpacity={0.85}
                    onPress={() => setGalleryViewer({ visible: true, uri })}>
                    <View style={Sd.galleryThumb}>
                      <Image source={{ uri }} style={Sd.galleryImg} resizeMode="cover" />
                      {i === gallery.length - 1 && gallery.length > 3 && (
                        <View style={Sd.galleryMoreOverlay}>
                          <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800"
                            style={{ fontFamily: F.bold }}>+{gallery.length - 3}</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* ════════════════════════ CONTACT ════════════════════════ */}
          {(phone || website || instagram) && (
            <View style={{ marginBottom: rp(28), paddingHorizontal: rp(20) }}>
              <SectionTitle label="Contact" />
              <View style={Sd.contactCard}>
                {phone && (
                  <TouchableOpacity activeOpacity={0.7}
                    onPress={() => Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`)}
                    style={Sd.contactRow}>
                    <View style={[Sd.contactIconCircle, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
                      <Phone size={rs(15)} color="#3B82F6" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)}
                        style={{ fontFamily: F.regular }}>Phone</Text>
                      <Text color="#3B82F6" fontSize={rf(13.5)} fontWeight="700"
                        style={{ fontFamily: F.semibold }}>{phone}</Text>
                    </View>
                    <ChevronRight size={rs(14)} color="rgba(59,130,246,0.5)" />
                  </TouchableOpacity>
                )}
                {website && (
                  <TouchableOpacity activeOpacity={0.7}
                    onPress={() => Linking.openURL(website)}
                    style={[Sd.contactRow, phone && Sd.contactRowBorder]}>
                    <View style={[Sd.contactIconCircle, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                      <Globe size={rs(15)} color="#22C55E" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)}
                        style={{ fontFamily: F.regular }}>Website</Text>
                      <Text color="#22C55E" fontSize={rf(13)} fontWeight="600" numberOfLines={1}
                        style={{ fontFamily: F.semibold }}>
                        {website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </Text>
                    </View>
                    <ChevronRight size={rs(14)} color="rgba(34,197,94,0.5)" />
                  </TouchableOpacity>
                )}
                {instagram && (
                  <TouchableOpacity activeOpacity={0.7}
                    onPress={() => Linking.openURL(`https://instagram.com/${instagram.replace('@', '')}`)}
                    style={[Sd.contactRow, (phone || website) && Sd.contactRowBorder]}>
                    <View style={[Sd.contactIconCircle, { backgroundColor: 'rgba(168,85,247,0.15)' }]}>
                      <Music size={rs(15)} color="#A855F7" />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)}
                        style={{ fontFamily: F.regular }}>Instagram</Text>
                      <Text color="#A855F7" fontSize={rf(13.5)} fontWeight="700"
                        style={{ fontFamily: F.semibold }}>{instagram.startsWith('@') ? instagram : `@${instagram}`}</Text>
                    </View>
                    <ChevronRight size={rs(14)} color="rgba(168,85,247,0.5)" />
                  </TouchableOpacity>
                )}
              </View>
            </View>
          )}

          {/* ════════════════════════ TAGS ════════════════════════ */}
          {tags.length > 0 && (
            <View style={{ marginBottom: rp(28), paddingHorizontal: rp(20) }}>
              <SectionTitle label="Tags" />
              <ScrollView horizontal showsHorizontalScrollIndicator={false}
                contentContainerStyle={{ gap: rp(8), paddingVertical: rp(2) }}>
                {tags.map(tag => (
                  <View key={tag} style={Sd.tagPill}>
                    <Text color="rgba(255,255,255,0.7)" fontSize={rf(12)} fontWeight="600"
                      style={{ fontFamily: F.medium }}>{tag}</Text>
                  </View>
                ))}
              </ScrollView>
            </View>
          )}

        </View>
      </ScrollView>

      {/* ════════════════════════ BOTTOM BAR ════════════════════════ */}
      <View style={Sd.bottomBar}>
        {phone ? (
          <View style={Sd.bottomBarInner}>
            <TouchableOpacity activeOpacity={0.85} style={[Sd.bottomBtnPrimary, { flex: 1.4 }]}
              onPress={handleGetDirections}>
              <Compass size={rs(17)} color="#FFFFFF" />
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800"
                style={{ fontFamily: F.bold }}>Get Directions</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.85} style={[Sd.bottomBtnOutline, { flex: 1 }]}
              onPress={handleCall}>
              <Phone size={rs(17)} color="#FFFFFF" />
              <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800"
                style={{ fontFamily: F.bold }}>Call</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <TouchableOpacity activeOpacity={0.85} style={[Sd.bottomBtnPrimary, { flex: 1 }]}
            onPress={handleGetDirections}>
            <Compass size={rs(17)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800"
              style={{ fontFamily: F.bold }}>Get Directions</Text>
          </TouchableOpacity>
        )}
      </View>

      {/* ════════════════════════ GALLERY VIEWER MODAL ════════════════════════ */}
      <Modal
        visible={galleryViewer.visible}
        transparent
        animationType="fade"
        onRequestClose={() => setGalleryViewer({ visible: false, uri: null })}
      >
        <View style={Sd.modalBg}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setGalleryViewer({ visible: false, uri: null })}
            style={Sd.modalClose}
          >
            <X size={rs(22)} color="#fff" />
          </TouchableOpacity>
          {galleryViewer.uri && (
            <Image source={{ uri: galleryViewer.uri }} style={Sd.modalImage} resizeMode="contain" />
          )}
          {gallery.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}
              style={Sd.modalStrip}
              contentContainerStyle={{ gap: rp(8), paddingHorizontal: rp(20) }}>
              {gallery.map((uri, i) => (
                <TouchableOpacity key={i} activeOpacity={0.7}
                  onPress={() => setGalleryViewer({ visible: true, uri })}>
                  <View style={[Sd.modalThumb, galleryViewer.uri === uri && Sd.modalThumbActive]}>
                    <Image source={{ uri }} style={{ width: '100%', height: '100%', borderRadius: rs(10) }} resizeMode="cover" />
                  </View>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}
        </View>
      </Modal>
    </View>
  );
}

const Sd = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },

  // ── Hero ──────────────────────────────────────────────────────────────────
  heroWrap: {
    height: rs(320),
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#111111',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroFallback: {
    flex: 1,
    backgroundColor: 'rgba(14,14,14,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconWrap: {
    width: rs(90),
    height: rs(90),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,92,0,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,92,0,0.2)',
  },
  heroGradientTop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: rs(100),
    backgroundColor: 'rgba(0,0,0,0.3)',
  },
  heroGradientBottom: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(200),
    backgroundColor: 'rgba(0,0,0,0.72)',
  },
  heroBackBtn: {
    position: 'absolute',
    top: safeTop + rp(10),
    left: rp(18),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(0,0,0,0.55)',
    paddingHorizontal: rp(14),
    paddingVertical: rp(10),
    borderRadius: rs(999),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
    zIndex: 10,
  },
  heroActions: {
    position: 'absolute',
    top: safeTop + rp(10),
    right: rp(18),
    flexDirection: 'row',
    gap: rp(8),
    zIndex: 10,
  },
  heroActionBtn: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(21),
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  galleryBadge: {
    position: 'absolute',
    bottom: rp(58),
    right: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: rs(999),
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  heroBottom: {
    position: 'absolute',
    bottom: rp(20),
    left: rp(20),
    right: rp(20),
  },
  typeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    backgroundColor: 'rgba(255,92,0,0.15)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(999),
    borderWidth: 1,
    borderColor: 'rgba(255,92,0,0.3)',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(999),
  },
  dietBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    backgroundColor: 'rgba(0,0,0,0.5)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(999),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },

  // ── Info Card ─────────────────────────────────────────────────────────────
  infoCard: {
    marginHorizontal: rp(18),
    marginTop: -rs(1),
    backgroundColor: 'rgba(18,18,18,0.98)',
    borderTopLeftRadius: rs(24),
    borderTopRightRadius: rs(24),
    borderBottomLeftRadius: rs(18),
    borderBottomRightRadius: rs(18),
    padding: rp(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    marginBottom: rp(4),
    zIndex: 5,
  },
  infoIconCircle: {
    width: rs(30),
    height: rs(30),
    borderRadius: rs(10),
    backgroundColor: 'rgba(255,92,0,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: rp(1),
  },

  // ── Quick Actions ─────────────────────────────────────────────────────────
  quickActions: {
    flexDirection: 'row',
    gap: rp(10),
    paddingHorizontal: rp(18),
    marginTop: rp(14),
    marginBottom: rp(20),
  },
  actionBtnPrimary: {
    flex: 1.3,
    height: rs(46),
    borderRadius: rs(14),
    backgroundColor: '#FF5C00',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
  },
  actionBtnOutline: {
    flex: 1,
    height: rs(46),
    borderRadius: rs(14),
    backgroundColor: 'transparent',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(6),
    borderWidth: 1.5,
    borderColor: 'rgba(255,92,0,0.45)',
  },

  // ── Section title ─────────────────────────────────────────────────────────
  sectionTitle: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginBottom: rp(14),
  },
  sectionTitleBar: {
    width: rs(4),
    height: rs(20),
    borderRadius: rs(2),
    backgroundColor: '#FF5C00',
  },

  // ── Hours ─────────────────────────────────────────────────────────────────
  hoursCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },
  hoursRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: rp(16),
    paddingVertical: rp(12),
  },
  hoursRowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.05)',
  },
  hoursRowToday: {
    backgroundColor: 'rgba(255,92,0,0.08)',
  },
  hoursDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
  },
  todayBadge: {
    backgroundColor: 'rgba(255,92,0,0.15)',
    paddingHorizontal: rp(6),
    paddingVertical: rp(2),
    borderRadius: rs(999),
    borderWidth: 1,
    borderColor: 'rgba(255,92,0,0.3)',
  },

  // ── Amenities ─────────────────────────────────────────────────────────────
  amenityItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
  },
  amenityIconCircle: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Gallery ───────────────────────────────────────────────────────────────
  galleryCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,92,0,0.12)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(10),
  },
  galleryThumb: {
    width: rs(160),
    height: rs(120),
    borderRadius: rs(14),
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  galleryMoreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.62)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(14),
  },

  // ── Contact ───────────────────────────────────────────────────────────────
  contactCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(14),
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
  },
  contactRowBorder: {
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  contactIconCircle: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ── Tags ──────────────────────────────────────────────────────────────────
  tagPill: {
    paddingHorizontal: rp(14),
    paddingVertical: rp(7),
    borderRadius: rs(999),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.1)',
  },

  // ── Bottom Bar ────────────────────────────────────────────────────────────
  bottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: rp(18),
    paddingTop: rp(14),
    paddingBottom: safeBottom + rp(14),
    backgroundColor: 'rgba(14,14,14,0.97)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.07)',
  },
  bottomBarInner: {
    flexDirection: 'row',
    gap: rp(10),
  },
  bottomBtnPrimary: {
    height: rs(52),
    borderRadius: rs(16),
    backgroundColor: '#FF5C00',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
  },
  bottomBtnOutline: {
    height: rs(52),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,255,255,0.07)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.12)',
  },

  // ── Modal ─────────────────────────────────────────────────────────────────
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(10,10,10,0.98)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: Platform.OS === 'web' ? rp(20) : safeTop + rp(10),
    right: rp(20),
    width: rs(44),
    height: rs(44),
    borderRadius: rs(22),
    zIndex: 10,
    backgroundColor: 'rgba(255,255,255,0.1)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.18)',
  },
  modalImage: {
    width: wp(100) - rp(40),
    height: hp(60),
  },
  modalStrip: {
    position: 'absolute',
    bottom: Platform.OS === 'web' ? rp(30) : safeBottom + rp(20),
    left: 0,
    right: 0,
  },
  modalThumb: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(12),
    overflow: 'hidden',
    borderWidth: 2,
    borderColor: 'transparent',
  },
  modalThumbActive: {
    borderColor: '#FF5C00',
  },
});
