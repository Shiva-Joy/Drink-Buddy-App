import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Platform, View, ScrollView, StyleSheet, Image, Modal, Dimensions, Linking, Alert } from 'react-native';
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
    if (h.closed) return `${day}: Closed`;
    if (h.open && h.close) return `${day}: ${h.open} – ${h.close}`;
    return `${day}: Open`;
  });
}

const SCREEN_W = Dimensions.get('window').width;
const SCREEN_H = Dimensions.get('window').height;

export default function BarsDetailsScreen({ bar: initialBar, onBack }) {
  const { showToast } = useToast();
  const [bar, setBar] = useState(initialBar);
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [saved, setSaved] = useState(false);
  const [favId, setFavId] = useState(null);
  const [savingFav, setSavingFav] = useState(false);

  // (no OSM/Places fetch needed — data comes directly from the backend)

  // ── Get Directions ─────────────────────────────────────────────────────────
  const handleGetDirections = () => {
    const name = encodeURIComponent(bar?.name || '');
    // Backend stores GeoJSON [lng, lat]; OSM stores { lat, lng }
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
    // Backend: bar.contact.phone  |  OSM: bar.phone / bar.phoneIntl
    const phone = bar?.contact?.phone || bar?.phone || bar?.phoneIntl;
    if (!phone) { showToast('No phone number available', 'info'); return; }
    const url = `tel:${phone.replace(/\s+/g, '')}`;
    Linking.canOpenURL(url).then(ok => {
      if (ok) Linking.openURL(url);
      else Alert.alert('Cannot make call', `Phone: ${phone}`);
    });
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

  const [galleryViewer, setGalleryViewer] = useState({ visible: false, uri: null });

  if (!bar) return null;

  // ── Normalise fields — handles both backend venue objects and OSM-mapped items ──
  const typeLabel    = TYPE_LABELS[bar.type] || bar.type || 'Bar';
  const phone        = bar.contact?.phone  || bar.phone  || bar.phoneIntl || null;
  const website      = bar.contact?.website || bar.website || null;
  const instagram    = bar.contact?.instagram || null;
  const fullAddress  = formatAddress(bar.address) || bar.shortAddress || '';
  const displayAddr  = bar.shortAddress || fullAddress;

  // Gallery: backend uses photos[] + coverPhoto; OSM used gallery[]
  const heroImage    = bar.coverPhoto || bar.image || (bar.photos && bar.photos[0]) || (bar.gallery && bar.gallery[0]) || null;
  const gallery      = (bar.photos && bar.photos.length > 0)
    ? bar.photos
    : (bar.gallery && bar.gallery.length > 0)
      ? bar.gallery
      : heroImage ? [heroImage] : [];

  // Open/closed status
  const isOpen       = bar.isOpen === true || bar.status === 'Open';
  const hasStatusInfo = bar.hasStatusInfo === true || bar.status === 'Open' || bar.status === 'Closed' || (Array.isArray(bar.hours) && bar.hours.length > 0);
  const openLabel    = isOpen ? 'Open' : 'Closed';

  // Hours: backend has hours[]; OSM had openingHours[]
  const displayHours = (bar.hours && bar.hours.length > 0)
    ? formatHours(bar.hours)
    : (bar.openingHours && bar.openingHours.length > 0)
      ? bar.openingHours
      : [];

  // Amenities: mapVenue already converts array → object; raw backend has array
  const amenObj = (() => {
    if (bar.amenities && !Array.isArray(bar.amenities)) return bar.amenities; // already object
    const obj = {};
    (bar.amenities || []).forEach(a => {
      const n = (a || '').toLowerCase().replace(/[-\s]/g, '');
      if (n.includes('wifi'))                                   obj.wifi = true;
      else if (n.includes('outdoor') || n.includes('seating')) obj.outdoorSeating = true;
      else if (n.includes('delivery'))                         obj.delivery = true;
      else if (n.includes('takeaway') || n.includes('takeout'))obj.takeaway = true;
      else if (n.includes('veg'))                              obj.vegetarian = true;
      else if (n.includes('card') || n.includes('payment'))    obj.acceptsCards = true;
      else if (n.includes('parking'))                          obj.parking = true;
      else if (n.includes('wheelchair') || n.includes('accessible')) obj.wheelchair = true;
      else if (n.includes('reservation') || n.includes('booking'))   obj.reservation = true;
    });
    return obj;
  })();

  const amenityItemWidth = (wp(100) - rp(36) - rp(20)) / 3;

  const dynamicAmenities = [
    amenObj.wifi          && { Icon: Wifi,          label: 'Wi-Fi',        color: '#3B82F6' },
    amenObj.outdoorSeating&& { Icon: Armchair,       label: 'Outdoor',      color: '#22C55E' },
    amenObj.takeaway      && { Icon: UtensilsCrossed,label: 'Takeaway',     color: '#FB923C' },
    amenObj.delivery      && { Icon: Zap,            label: 'Delivery',     color: '#FF5C00' },
    amenObj.vegetarian    && { Icon: Sparkles,        label: 'Veg',          color: '#22C55E' },
    amenObj.wheelchair    && { Icon: User,            label: 'Accessible',   color: '#A78BFA' },
    amenObj.acceptsCards  && { Icon: DollarSign,      label: 'Cards',        color: '#FF5C00' },
    amenObj.parking       && { Icon: MapPin,          label: 'Parking',      color: '#60A5FA' },
    amenObj.reservation   && { Icon: BookOpen,        label: 'Reservations', color: '#EC4899' },
  ].filter(Boolean);

  return (
    <View style={S.root}>
      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rs(120) }}>

        {/* === HERO IMAGE === */}
        {heroImage ? (
          <TouchableOpacity activeOpacity={0.9} onPress={() => setGalleryViewer({ visible: true, uri: heroImage })}>
            <View style={S.heroWrap}>
              <Image source={{ uri: heroImage }} style={S.heroImg} resizeMode="cover" />
              {/* Gradient overlay */}
              <View style={S.heroGradient} />
              {/* Back button overlay */}
              <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.heroBackBtn}>
                <ArrowLeft size={rs(18)} color="#FFFFFF" />
              </TouchableOpacity>
              {/* Actions overlay */}
              <View style={S.heroActions}>
                <TouchableOpacity activeOpacity={0.7} onPress={toggleFavorite} disabled={savingFav}>
                  <View style={S.heroActionBtn}>
                    {savingFav ? <Spinner size="small" color="#fff" /> : (
                      <Heart size={rs(17)} color="#fff" fill={saved ? '#FF5C00' : 'transparent'} />
                    )}
                  </View>
                </TouchableOpacity>
                <View style={S.heroActionBtn}>
                  <Share2 size={rs(17)} color="#fff" />
                </View>
              </View>
              {/* Gallery badge */}
              {gallery.length > 0 && (
                <View style={S.galleryBadge}>
                  <Images size={rs(12)} color="#fff" />
                  <Text color="#fff" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold }}>{gallery.length} photos</Text>
                </View>
              )}
            </View>
          </TouchableOpacity>
        ) : (
          <View style={S.heroFallback}>
            <TouchableOpacity activeOpacity={0.7} onPress={onBack}
              style={[S.heroBackBtn, { top: safeTop + rp(8), backgroundColor: '#111111' }]}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={S.heroIconWrap}>
              <Wine size={rs(40)} color="#FF5C00" />
            </View>
          </View>
        )}

        {/* === FLOATING NAME CARD (overlaps hero) === */}
        <View style={S.nameCard}>
          {/* Bar name */}
          <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.5 }}>
            {bar.name}
          </Text>

          {/* Type + status badge row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginTop: rp(10), flexWrap: 'wrap' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), backgroundColor: 'rgba(255,159,67,0.12)', paddingHorizontal: rp(10), paddingVertical: rp(5), borderRadius: rs(999) }}>
              <Wine size={rs(11)} color="#FF5C00" />
              <Text color="#FF5C00" fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold }}>{typeLabel}</Text>
            </View>
            {hasStatusInfo && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), backgroundColor: isOpen ? 'rgba(34,197,94,0.12)' : 'rgba(239,68,68,0.12)', paddingHorizontal: rp(10), paddingVertical: rp(5), borderRadius: rs(999) }}>
                <View style={{ width: rs(6), height: rs(6), borderRadius: rs(3), backgroundColor: isOpen ? '#22C55E' : '#EF4444' }} />
                <Text color={isOpen ? '#22C55E' : '#EF4444'} fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold }}>{openLabel}</Text>
              </View>
            )}
            {/* Veg / Non-Veg pill (Indian FSSAI-style) */}
            {bar.dietTag && (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), backgroundColor: bar.isPureVeg ? 'rgba(0,169,87,0.14)' : bar.dietTag === 'non-veg' ? 'rgba(229,57,53,0.14)' : 'rgba(255,255,255,0.08)', paddingHorizontal: rp(10), paddingVertical: rp(5), borderRadius: rs(999) }}>
                <VegIcon dietTag={bar.dietTag} size={rs(12)} />
                <Text color={bar.isPureVeg ? '#00A957' : bar.dietTag === 'non-veg' ? '#E53935' : 'rgba(255,255,255,0.85)'} fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold }}>
                  {bar.dietTag === 'pure-veg' ? 'Pure Veg' : bar.dietTag === 'veg' ? 'Veg' : bar.dietTag === 'non-veg' ? 'Non-Veg' : 'Veg + Non-Veg'}
                </Text>
              </View>
            )}
          </View>

          {/* Address row */}
          {displayAddr ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(8) }}>
              <View style={S.addressDot} />
              <Text color="rgba(255,255,255,0.7)" fontSize={rf(13)} fontWeight="500"
                style={{ fontFamily: F.regular, flex: 1 }} numberOfLines={1}>
                {displayAddr}
              </Text>
            </View>
          ) : null}

          {/* Cuisine tags */}
          {bar.cuisineLabel && (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(6) }}>
              <UtensilsCrossed size={rs(12)} color="rgba(255,255,255,0.5)" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} style={{ fontFamily: F.regular }}>{bar.cuisineLabel}</Text>
            </View>
          )}
        </View>

        <View style={{ paddingHorizontal: 0, marginTop: rp(16) }}>

          {/* === ABOUT === */}
          <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
            <View style={S.sectionHeader}>
              <View style={S.sectionAccent} />
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>About</Text>
            </View>
            <View style={S.aboutCard}>
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(14)} lineHeight={rf(23)} style={{ fontFamily: F.regular }}>
                {bar.description
                  || (bar.cuisineLabel
                    ? `${bar.name} is a ${typeLabel.toLowerCase()} specializing in ${bar.cuisineLabel}.${displayAddr ? ' Located at ' + displayAddr + '.' : ''}`
                    : `${bar.name} is a ${typeLabel.toLowerCase()}.${displayAddr ? ' Located at ' + displayAddr + '.' : ''}`)}
              </Text>

              {/* Full address (only if different from short display) */}
              {fullAddress && fullAddress !== displayAddr && (
                <View style={{ marginTop: rp(14), paddingTop: rp(14), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: rp(8) }}>
                    <MapPin size={rs(14)} color="#FF5C00" style={{ marginTop: rp(2) }} />
                    <Text color="rgba(255,255,255,0.75)" fontSize={rf(13)} style={{ fontFamily: F.regular, flex: 1 }}>
                      {fullAddress}
                    </Text>
                  </View>
                </View>
              )}

              {/* Opening hours */}
              {displayHours.length > 0 && (
                <View style={{ marginTop: rp(14), paddingTop: rp(14), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' }}>
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: rp(8) }}>
                    <Clock size={rs(14)} color="#FF5C00" style={{ marginTop: rp(2) }} />
                    <View style={{ flex: 1, gap: rp(3) }}>
                      {displayHours.map((h, i) => (
                        <Text key={i} color="rgba(255,255,255,0.75)" fontSize={rf(12.5)} style={{ fontFamily: F.regular }}>{h}</Text>
                      ))}
                    </View>
                  </View>
                </View>
              )}

              {/* Contact links */}
              {(phone || website) && (
                <View style={{ marginTop: rp(14), paddingTop: rp(14), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)', gap: rp(10) }}>
                  {phone && (
                    <TouchableOpacity activeOpacity={0.7}
                      onPress={() => Linking.openURL(`tel:${phone.replace(/\s+/g, '')}`)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                      <Phone size={rs(14)} color="#3B82F6" />
                      <Text color="#3B82F6" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>{phone}</Text>
                    </TouchableOpacity>
                  )}
                  {website && (
                    <TouchableOpacity activeOpacity={0.7}
                      onPress={() => Linking.openURL(website)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                      <Globe size={rs(14)} color="#22C55E" />
                      <Text color="#22C55E" fontSize={rf(13)} fontWeight="600" numberOfLines={1}
                        style={{ fontFamily: F.semibold, flex: 1 }}>
                        {website.replace(/^https?:\/\//, '').replace(/\/$/, '')}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              )}
            </View>
          </View>

          {/* === AMENITIES GRID === */}
          {dynamicAmenities.length > 0 && (
            <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
              <View style={S.sectionHeader}>
                <View style={S.sectionAccent} />
                <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Amenities</Text>
              </View>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rp(10) }}>
                {dynamicAmenities.map(({ Icon, label, color }) => (
                  <View key={label} style={[S.amenityItem, { width: amenityItemWidth }]}>
                    <View style={[S.amenityIcon, { backgroundColor: `${color}20` }]}>
                      <Icon size={rs(22)} color={color} />
                    </View>
                    <Text color="rgba(255,255,255,0.8)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(6) }}>{label}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* === GALLERY === */}
          {gallery.length > 0 && (
            <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(16) }}>
                <View style={S.sectionHeader}>
                  <View style={S.sectionAccent} />
                  <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Gallery</Text>
                </View>
                <View style={S.galleryCountBadge}>
                  <Camera size={rs(11)} color="#FF5C00" />
                  <Text color="#FF5C00" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>{gallery.length}</Text>
                </View>
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: rp(10) }}>
                {gallery.map((uri, i) => (
                  <TouchableOpacity key={i} activeOpacity={0.85} onPress={() => setGalleryViewer({ visible: true, uri })}>
                    <View style={S.galleryThumb}>
                      <Image source={{ uri }} style={S.galleryImg} resizeMode="cover" />
                      {i === gallery.length - 1 && gallery.length > 3 && (
                        <View style={S.galleryMoreOverlay}>
                          <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>+{gallery.length - 3}</Text>
                        </View>
                      )}
                    </View>
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          )}

          {/* === OPEN IN MAPS === */}
          {fullAddress || (bar.location?.coordinates?.[0] !== 0) ? (
            <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
              <TouchableOpacity
                activeOpacity={0.7}
                onPress={handleGetDirections}
                style={{
                  backgroundColor: 'rgba(255,255,255,0.03)',
                  borderRadius: rs(14), padding: rp(14),
                  flexDirection: 'row', alignItems: 'center', gap: rp(10),
                  borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)',
                }}
              >
                <View style={{ width: rs(36), height: rs(36), borderRadius: rs(10), backgroundColor: 'rgba(255,159,67,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                  <Navigation size={rs(16)} color="#FF5C00" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(12.5)} fontWeight="700" style={{ fontFamily: F.semibold }}>Open in Maps</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10.5)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                    {fullAddress || 'Get directions'}
                  </Text>
                </View>
                <ChevronRight size={rs(14)} color="rgba(255,255,255,0.4)" />
              </TouchableOpacity>
            </View>
          ) : null}

        </View>
      </ScrollView>

      {/* === BOTTOM ACTION BUTTONS === */}
      <View style={S.bottomBar}>
        <View style={S.bottomBarInner}>
          <TouchableOpacity activeOpacity={0.8} style={S.directionsBtn} onPress={handleGetDirections}>
            <Compass size={rs(17)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Get Directions</Text>
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.8}
            style={[S.callBtn, !phone && { opacity: 0.5 }]}
            onPress={handleCall}
            disabled={!phone}
          >
            <Phone size={rs(17)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Call</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* === Gallery Viewer Modal === */}
      <Modal visible={galleryViewer.visible} transparent animationType="fade" onRequestClose={() => setGalleryViewer({ visible: false, uri: null })}>
        <View style={S.modalBg}>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setGalleryViewer({ visible: false, uri: null })}
            style={S.modalClose}
          >
            <X size={rs(22)} color="#fff" />
          </TouchableOpacity>
          {galleryViewer.uri && (
            <Image source={{ uri: galleryViewer.uri }} style={S.modalImage} resizeMode="contain" />
          )}
          {gallery.length > 1 && (
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={S.modalStrip} contentContainerStyle={{ gap: rp(8), paddingHorizontal: rp(20) }}>
              {gallery.map((uri, i) => (
                <TouchableOpacity key={i} activeOpacity={0.7} onPress={() => setGalleryViewer({ visible: true, uri })}>
                  <View style={[S.modalThumb, galleryViewer.uri === uri && S.modalThumbActive]}>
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

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },

  /* Hero - Modern Minimalistic */
  heroWrap: {
    height: rs(280),
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#111111',
  },
  heroImg: {
    width: '100%',
    height: '100%',
  },
  heroGradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: rs(140),
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  heroBackBtn: {
    position: 'absolute',
    top: safeTop + rp(10),
    left: rp(18),
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroActions: {
    position: 'absolute',
    top: safeTop + rp(10),
    right: rp(18),
    flexDirection: 'row',
    gap: rp(6),
    zIndex: 10,
  },
  heroActionBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  galleryBadge: {
    position: 'absolute',
    bottom: rp(16),
    right: rp(16),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(0,0,0,0.6)',
    borderRadius: rs(10),
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
  },
  heroFallback: {
    height: rs(280),
    backgroundColor: 'rgba(14,14,14,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroIconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(20),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },

  /* Floating Name Card - Modern */
  nameCard: {
    marginHorizontal: rp(18),
    marginTop: -rs(50),
    backgroundColor: 'rgba(14,14,14,0.97)',
    borderRadius: rs(16),
    padding: rp(18),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.15)',
    marginBottom: rp(20),
    zIndex: 5,
  },
  ratingGoldenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: '#FF5C00',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(10),
  },
  addressDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    backgroundColor: '#FF5C00',
  },

  /* Section header - Cleaner */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    marginBottom: rp(14),
  },
  sectionAccent: {
    width: rs(4),
    height: rs(20),
    borderRadius: rs(2),
    backgroundColor: '#FF5C00',
  },

  /* Info Pills - Modern */
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(14,14,14,0.6)',
    borderRadius: rs(12),
    paddingHorizontal: rp(12),
    paddingVertical: rp(10),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  infoPillIcon: {
    width: rs(24),
    height: rs(24),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* About Card - Modern */
  aboutCard: {
    backgroundColor: 'rgba(14,14,14,0.6)',
    borderRadius: rs(14),
    padding: rp(16),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(255,159,67,0.15)',
    borderLeftColor: '#FF5C00',
  },

  /* Amenities - Modern Cards */
  amenityItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(14,14,14,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  amenityIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Gallery - Modern */
  galleryCountBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(10),
  },
  galleryThumb: {
    width: rs(130),
    height: rs(90),
    borderRadius: rs(14),
    overflow: 'hidden',
    backgroundColor: 'rgba(0,0,0,0.3)',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  galleryImg: {
    width: '100%',
    height: '100%',
  },
  galleryMoreOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(14),
  },

  /* See all button */
  seeAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(2),
  },

  /* Menu - Modern */
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(14,14,14,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  menuAccentLine: {
    width: rs(3),
    height: rs(40),
    backgroundColor: 'transparent',
    borderRadius: rs(2),
    alignItems: 'center',
    justifyContent: 'center',
  },
  menuAccentDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
  },
  menuIcon: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  pricePill: {
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderRadius: rs(10),
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
  },

  /* Reviews - Modern */
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(255,159,67,0.12)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
  },
  reviewCard: {
    backgroundColor: 'rgba(14,14,14,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },
  reviewAvatar: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    backgroundColor: '#FF5C00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  reviewQuote: {
    flexDirection: 'row',
    gap: rp(8),
    marginTop: rp(10),
    paddingTop: rp(10),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.1)',
  },
  reviewQuoteMark: {
    width: rs(3),
    height: '100%',
    minHeight: rs(20),
    backgroundColor: 'rgba(255,159,67,0.3)',
    borderRadius: rs(2),
  },

  /* Bottom Action Bar - Modern */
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
    borderTopColor: 'rgba(255,159,67,0.15)',
  },
  bottomBarInner: {
    flexDirection: 'row',
    gap: rp(10),
  },
  directionsBtn: {
    flex: 1,
    height: rs(50),
    borderRadius: rs(14),
    backgroundColor: '#FF5C00',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
  },
  callBtn: {
    flex: 1,
    height: rs(50),
    borderRadius: rs(14),
    backgroundColor: 'rgba(14,14,14,0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.15)',
  },

  /* Modal - Modern */
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(14,14,14,0.98)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalClose: {
    position: 'absolute',
    top: Platform.OS === 'web' ? rp(20) : safeTop + rp(10),
    right: rp(20),
    width: rs(42),
    height: rs(42),
    borderRadius: rs(12),
    zIndex: 10,
    backgroundColor: 'rgba(0,0,0,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.2)',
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
