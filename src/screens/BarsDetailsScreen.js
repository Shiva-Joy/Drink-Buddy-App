import React, { useState, useEffect } from 'react';
import { TouchableOpacity, Platform, View, ScrollView, StyleSheet, Image, Modal, Dimensions } from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Wine, Star, MapPin, Phone, Compass, Heart,
  Music, Armchair, UtensilsCrossed, GlassWater, Clock, DollarSign,
  User, BookOpen, Sparkles, MessageSquare, Share2, Wifi, Zap,
  ChevronRight, Globe, Navigation, Bookmark, X, Images, Camera,
} from '@tamagui/lucide-icons';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const SCREEN_W = Dimensions.get('window').width;
const SCREEN_H = Dimensions.get('window').height;

export default function BarsDetailsScreen({ bar, onBack }) {
  const { showToast } = useToast();
  const [saved, setSaved] = useState(false);
  const [favId, setFavId] = useState(null);
  const [savingFav, setSavingFav] = useState(false);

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

  const isOpen = bar.status === 'Open';
  const gallery = bar.gallery || [];
  const heroImage = bar.image || null;
  const ratingNum = parseFloat(bar.rating) || 0;

  const amenities = [
    { Icon: Music, label: 'Live Music', color: '#C084FC' },
    { Icon: Armchair, label: 'Seating', color: '#E67A30' },
    { Icon: UtensilsCrossed, label: 'Food', color: '#C084FC' },
    { Icon: GlassWater, label: 'Cocktails', color: '#3B82F6' },
    { Icon: Wifi, label: 'Wi-Fi', color: '#D8B4FE' },
    { Icon: Zap, label: 'Charging', color: '#C084FC' },
  ];

  const amenityItemWidth = (wp(100) - rp(36) - rp(20)) / 3;

  const menu = [
    { name: 'House Red Wine', price: '$12', desc: 'Full-bodied, rich berry notes', color: '#C084FC' },
    { name: 'Craft Cocktail', price: '$15', desc: 'Signature blend, seasonal fruits', color: '#E67A30' },
    { name: 'Whiskey Sour', price: '$14', desc: 'Classic, smooth finish', color: '#C084FC' },
    { name: 'Cheese Platter', price: '$18', desc: 'Artisan selection, paired crackers', color: '#C084FC' },
  ];

  const reviews = [
    { title: 'Amazing atmosphere', rating: 5, text: 'Fantastic place with great vibes. Staff is incredibly knowledgeable.', author: 'Sarah M.', time: '2 weeks ago' },
    { title: 'Perfect night out', rating: 5, text: 'Cozy environment with an excellent wine selection.', author: 'Michael T.', time: '1 week ago' },
    { title: 'Highly recommended', rating: 4, text: 'Great place to spend an evening. Food matches perfectly.', author: 'Jessica L.', time: '3 days ago' },
  ];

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
                      <Heart size={rs(17)} color="#fff" fill={saved ? '#C084FC' : 'transparent'} />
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
              style={[S.heroBackBtn, { top: safeTop + rp(8), backgroundColor: 'rgba(37,41,54,0.8)' }]}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={S.heroIconWrap}>
              <Wine size={rs(40)} color="#C084FC" />
            </View>
          </View>
        )}

        {/* === FLOATING NAME CARD (overlaps hero) === */}
        <View style={S.nameCard}>
          {/* Bar name */}
          <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.5 }}>
            {bar.name}
          </Text>

          {/* Rating row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10), marginTop: rp(8) }}>
            <View style={S.ratingGoldenBadge}>
              <Star size={rs(12)} color="#FFFFFF" fill="#FFFFFF" />
              <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>
                {bar.rating}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: rp(2) }}>
              {[1, 2, 3, 4, 5].map((s) => (
                <Star key={s} size={rs(14)} color={s <= Math.round(ratingNum) ? '#C084FC' : '#E5E7EB'}
                  fill={s <= Math.round(ratingNum) ? '#C084FC' : 'transparent'} />
              ))}
            </View>
            <Text color="#9CA3AF" fontSize={rf(12)} style={{ fontFamily: F.regular }}>({reviews.length} reviews)</Text>
          </View>

          {/* Address row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(8) }}>
            <View style={S.addressDot} />
            <Text color="rgba(255,255,255,0.7)" fontSize={rf(13)} fontWeight="500" style={{ fontFamily: F.regular }}>
              {bar.distance} away - {bar.type}
            </Text>
          </View>
        </View>

        <View style={{ paddingHorizontal: 0 }}>

          {/* === INFO PILLS ROW === */}
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), marginBottom: rp(22), paddingHorizontal: rp(20) }}>
            <View style={S.infoPill}>
              <View style={[S.infoPillIcon, { backgroundColor: 'rgba(34,197,94,0.12)' }]}>
                <DollarSign size={rs(12)} color="#C084FC" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{bar.price || '$$'}</Text>
            </View>
            <View style={S.infoPill}>
              <View style={[S.infoPillIcon, { backgroundColor: 'rgba(59,130,246,0.12)' }]}>
                <MapPin size={rs(12)} color="#3B82F6" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{bar.distance}</Text>
            </View>
            <View style={S.infoPill}>
              <View style={[S.infoPillIcon, { backgroundColor: 'rgba(192,132,252,0.12)' }]}>
                <Clock size={rs(12)} color="#C084FC" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>10AM - 12AM</Text>
            </View>
            {bar.status && (
              <View style={[S.infoPill, { backgroundColor: isOpen ? 'rgba(34,197,94,0.08)' : 'rgba(255,107,107,0.08)' }]}>
                <View style={{ width: rs(7), height: rs(7), borderRadius: rs(3.5), backgroundColor: isOpen ? '#C084FC' : '#EF4444' }} />
                <Text color={isOpen ? '#C084FC' : '#EF4444'} fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{bar.status}</Text>
              </View>
            )}
          </View>

          {/* === ABOUT === */}
          <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
            <View style={S.sectionHeader}>
              <View style={S.sectionAccent} />
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>About</Text>
            </View>
            <View style={S.aboutCard}>
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(14)} lineHeight={rf(23)} style={{ fontFamily: F.regular }}>
                Discover {bar.name}, your ultimate destination for {bar.type.toLowerCase()}. We offer a curated selection of premium wines and spirits in an elegant, welcoming atmosphere. Perfect for enthusiasts and casual drinkers alike.
              </Text>
            </View>
          </View>

          {/* === AMENITIES GRID === */}
          <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
            <View style={S.sectionHeader}>
              <View style={S.sectionAccent} />
              <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Amenities</Text>
            </View>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: rp(10) }}>
              {amenities.map(({ Icon, label, color }) => (
                <View key={label} style={[S.amenityItem, { width: amenityItemWidth }]}>
                  <View style={[S.amenityIcon, { backgroundColor: `${color}20` }]}>
                    <Icon size={rs(22)} color={color} />
                  </View>
                  <Text color="rgba(255,255,255,0.8)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(6) }}>{label}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* === GALLERY === */}
          {gallery.length > 0 && (
            <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(16) }}>
                <View style={S.sectionHeader}>
                  <View style={S.sectionAccent} />
                  <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Gallery</Text>
                </View>
                <View style={S.galleryCountBadge}>
                  <Camera size={rs(11)} color="#C084FC" />
                  <Text color="#C084FC" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>{gallery.length}</Text>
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

          {/* === MENU HIGHLIGHTS === */}
          <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(16) }}>
              <View style={S.sectionHeader}>
                <View style={S.sectionAccent} />
                <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Menu Highlights</Text>
              </View>
              <TouchableOpacity activeOpacity={0.7}>
                <View style={S.seeAllBtn}>
                  <Text color="#C084FC" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>Full menu</Text>
                  <ChevronRight size={rs(12)} color="#C084FC" />
                </View>
              </TouchableOpacity>
            </View>
            <View style={{ gap: rp(10) }}>
              {menu.map((item) => (
                <View key={item.name} style={S.menuRow}>
                  <View style={S.menuAccentLine}>
                    <View style={[S.menuAccentDot, { backgroundColor: item.color }]} />
                  </View>
                  <View style={[S.menuIcon, { backgroundColor: `${item.color}20` }]}>
                    <GlassWater size={rs(18)} color={item.color} />
                  </View>
                  <View style={{ flex: 1, gap: rp(2) }}>
                    <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.semibold }}>{item.name}</Text>
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>{item.desc}</Text>
                  </View>
                  <View style={S.pricePill}>
                    <Text color="#C084FC" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>{item.price}</Text>
                  </View>
                </View>
              ))}
            </View>

          </View>

          {/* === REVIEWS === */}
          <View style={{ marginBottom: rp(24), paddingHorizontal: rp(20) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(16) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
                <View style={S.sectionHeader}>
                  <View style={S.sectionAccent} />
                  <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>Reviews</Text>
                </View>
                <View style={S.ratingBadge}>
                  <Star size={rs(10)} color="#C084FC" fill="#C084FC" />
                  <Text color="#C084FC" fontSize={rf(12)} fontWeight="800" style={{ fontFamily: F.bold }}>{bar.rating}</Text>
                </View>
              </View>
              <TouchableOpacity activeOpacity={0.7}>
                <View style={S.seeAllBtn}>
                  <Text color="#C084FC" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>See all</Text>
                  <ChevronRight size={rs(12)} color="#C084FC" />
                </View>
              </TouchableOpacity>
            </View>
            <View style={{ gap: rp(12) }}>
              {reviews.map((review, idx) => (
                <View key={idx} style={S.reviewCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(12) }}>
                    <View style={S.reviewAvatar}>
                      <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>
                        {review.author.charAt(0)}
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.semibold }}>{review.author}</Text>
                      <View style={{ flexDirection: 'row', gap: rp(2), marginTop: rp(3) }}>
                        {[...Array(5)].map((_, j) => (
                          <Star key={j} size={rs(10)} color={j < review.rating ? '#C084FC' : 'rgba(255,255,255,0.2)'} fill={j < review.rating ? '#C084FC' : 'transparent'} />
                        ))}
                      </View>
                    </View>
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>{review.time}</Text>
                  </View>
                  <View style={S.reviewQuote}>
                    <View style={S.reviewQuoteMark} />
                    <Text color="rgba(255,255,255,0.8)" fontSize={rf(13)} lineHeight={rf(21)} style={{ fontFamily: F.regular, flex: 1 }}>
                      {review.text}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          </View>

        </View>
      </ScrollView>

      {/* === BOTTOM ACTION BUTTONS === */}
      <View style={S.bottomBar}>
        <View style={S.bottomBarInner}>
          <TouchableOpacity activeOpacity={0.8} style={S.directionsBtn}>
            <Compass size={rs(17)} color="#FFFFFF" />
            <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }}>Get Directions</Text>
          </TouchableOpacity>
          <TouchableOpacity activeOpacity={0.8} style={S.callBtn}>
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
    backgroundColor: '#1A1D29',
  },

  /* Hero - Modern Minimalistic */
  heroWrap: {
    height: rs(280),
    position: 'relative',
    overflow: 'hidden',
    backgroundColor: '#252936',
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
    backgroundColor: 'rgba(26,29,41,0.6)',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  heroIconWrap: {
    width: rs(80),
    height: rs(80),
    borderRadius: rs(20),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },

  /* Floating Name Card - Modern */
  nameCard: {
    marginHorizontal: rp(18),
    marginTop: -rs(50),
    backgroundColor: 'rgba(26,29,41,0.95)',
    borderRadius: rs(16),
    padding: rp(18),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
    marginBottom: rp(20),
    zIndex: 5,
  },
  ratingGoldenBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: '#C084FC',
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(10),
  },
  addressDot: {
    width: rs(5),
    height: rs(5),
    borderRadius: rs(3),
    backgroundColor: '#C084FC',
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
    backgroundColor: '#C084FC',
  },

  /* Info Pills - Modern */
  infoPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(12),
    paddingHorizontal: rp(12),
    paddingVertical: rp(10),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    padding: rp(16),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(192,132,252,0.15)',
    borderLeftColor: '#C084FC',
  },

  /* Amenities - Modern Cards */
  amenityItem: {
    alignItems: 'center',
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(6),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(192,132,252,0.12)',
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
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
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
    backgroundColor: 'rgba(192,132,252,0.12)',
    borderRadius: rs(10),
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
  },

  /* Reviews - Modern */
  ratingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(192,132,252,0.12)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
  },
  reviewCard: {
    backgroundColor: 'rgba(26,29,41,0.6)',
    borderRadius: rs(14),
    paddingVertical: rp(14),
    paddingHorizontal: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  reviewAvatar: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    backgroundColor: '#C084FC',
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
    backgroundColor: 'rgba(192,132,252,0.3)',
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
    backgroundColor: 'rgba(26,29,41,0.95)',
    borderTopWidth: 1,
    borderTopColor: 'rgba(192,132,252,0.15)',
  },
  bottomBarInner: {
    flexDirection: 'row',
    gap: rp(10),
  },
  directionsBtn: {
    flex: 1,
    height: rs(50),
    borderRadius: rs(14),
    backgroundColor: '#C084FC',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
  },
  callBtn: {
    flex: 1,
    height: rs(50),
    borderRadius: rs(14),
    backgroundColor: 'rgba(26,29,41,0.6)',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },

  /* Modal - Modern */
  modalBg: {
    flex: 1,
    backgroundColor: 'rgba(26,29,41,0.98)',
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
    borderColor: '#C084FC',
  },
});
