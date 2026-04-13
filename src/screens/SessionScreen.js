import React, { useEffect, useRef, useState, useCallback } from 'react';
import { Animated, Platform, StyleSheet, View, useWindowDimensions, TouchableOpacity, PanResponder } from 'react-native';
import { Text, Input, Spinner } from 'tamagui';

import {
  ArrowLeft, Star, Wine, Timer, GlassWater, Shield, X,
} from '@tamagui/lucide-icons';

import { useToast } from '../components/Toast';
import api from '../services/api';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const isWeb = Platform.OS === 'web';
const useND = !isWeb;

// ===============================================
// MAIN SESSION SCREEN - MINIMALISTIC DESIGN
// ===============================================
export default function SessionScreen({ drinkType, brand, onBack }) {
  const { width: W, height: H } = useWindowDimensions();

  const { showToast } = useToast();
  const [count, setCount] = useState(1);
  const [startedAt] = useState(() => new Date());
  const [endedAt, setEndedAt] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const countScale = useRef(new Animated.Value(1)).current;
  const glowAnim = useRef(new Animated.Value(0)).current;
  const rippleAnim = useRef(new Animated.Value(0)).current;

  // Increment and decrement functions
  const inc = useCallback(() => {
    setCount(prev => {
      const newCount = prev + 1;
      doBump();
      doRipple();
      return newCount;
    });
  }, []);

  const dec = useCallback(() => {
    setCount(prev => {
      if (prev > 0) {
        doBump();
        return prev - 1;
      }
      return prev;
    });
  }, []);

  // Swipe gesture responder
  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderRelease: (evt, gestureState) => {
        const { dx } = gestureState;
        const threshold = 50;

        if (dx > threshold) {
          inc();
        } else if (dx < -threshold) {
          dec();
        }
      },
    })
  ).current;

  // Timer
  useEffect(() => {
    if (endedAt) return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [endedAt]);

  // Glow breathing animation
  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(glowAnim, { toValue: 1, duration: 2500, useNativeDriver: useND }),
        Animated.timing(glowAnim, { toValue: 0, duration: 2500, useNativeDriver: useND }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, []);

  const elapsed = Math.floor(((endedAt || now) - startedAt) / 1000);
  const hrs = Math.floor(elapsed / 3600);
  const mins = Math.floor((elapsed % 3600) / 60);
  const secs = elapsed % 60;
  const pad = (n) => String(n).padStart(2, '0');

  const doBump = () => {
    countScale.setValue(0.85);
    Animated.spring(countScale, { toValue: 1, friction: 3, tension: 200, useNativeDriver: useND }).start();
  };

  const doRipple = () => {
    rippleAnim.setValue(0);
    Animated.timing(rippleAnim, { toValue: 1, duration: 800, useNativeDriver: useND }).start();
  };

  const handleEnd = () => {
    setEndedAt(new Date());
    showToast('Session ended! Rate your experience.', 'info');
  };

  const handleSave = async () => {
    if (rating === 0) { 
      showToast('Please rate your experience first', 'warning'); 
      return; 
    }
    setSaving(true);
    try {
      const exp = ['Terrible', 'Bad', 'Okay', 'Good', 'Great'];
      const sessionData = {
        startTime: startedAt.toISOString(),
        endTime: (endedAt || new Date()).toISOString(),
        drinkCount: count, 
        alcoholType: drinkType, 
        alcoholName: brand,
        duration: Math.floor(((endedAt || new Date()) - startedAt) / 60000),
        rating, 
        experience: exp[rating - 1], 
        notes: notes.trim(),
      };
      await api.saveSession(sessionData);
      showToast('Session saved!', 'success');
      setSaved(true);
      setTimeout(() => onBack?.(), 1500);
    } catch (err) {
      showToast(err?.message || 'Failed to save session', 'error');
    } finally { 
      setSaving(false); 
    }
  };

  const glowOpacity = glowAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.3, 0.7],
  });

  const rippleScale = rippleAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 1.5],
  });

  const rippleOpacity = rippleAnim.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0.6, 0.3, 0],
  });

  return (
    <View style={S.root}>
      {!endedAt ? (
        /* ====== ACTIVE SESSION - MINIMALISTIC VIEW ====== */
        <View style={S.container}>
          
          {/* Header */}
          <View style={S.header}>
            <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.headerBtn}>
              <ArrowLeft size={rs(22)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <View style={S.activeBadge}>
                <View style={S.activeDot} />
                <Text color="#FF9F43" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  ACTIVE
                </Text>
              </View>
            </View>
            <TouchableOpacity onPress={handleEnd} activeOpacity={0.7} style={S.endBtn}>
              <X size={rs(20)} color="#FFFFFF" />
            </TouchableOpacity>
          </View>

          {/* Center Content */}
          <View style={S.centerContent}>
            
            {/* Drink Name */}
            <View style={S.drinkNameSection}>
              <Wine size={rs(28)} color="#FF9F43" />
              <Text color="#FFFFFF" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(12) }}>
                {brand || drinkType || 'Session'}
              </Text>
            </View>

            {/* Main Counter Circle */}
            <View style={S.counterSection}>
              
              {/* Ripple Effect */}
              <Animated.View 
                style={[
                  S.ripple,
                  {
                    opacity: rippleOpacity,
                    transform: [{ scale: rippleScale }],
                  }
                ]}
              />

              {/* Glow Ring */}
              <Animated.View 
                style={[
                  S.glowRing,
                  {
                    opacity: glowOpacity,
                  }
                ]}
              />

              {/* Main Counter */}
              <Animated.View
                style={[
                  S.counterCircle,
                  {
                    transform: [{ scale: countScale }],
                  }
                ]}
                {...panResponder.panHandlers}
              >
                <Text color="#FF9F43" fontSize={rf(96)} fontWeight="900" style={{ fontFamily: F.extrabold, lineHeight: rf(96) }}>
                  {count}
                </Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(8), letterSpacing: 2 }}>
                  DRINKS
                </Text>
              </Animated.View>
            </View>

            {/* Swipe Hint */}
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(12)} fontWeight="500" style={{ fontFamily: F.regular, textAlign: 'center', marginTop: rp(32) }}>
              Swipe left or right to adjust
            </Text>

          </View>

          {/* Bottom Stats */}
          <View style={S.bottomStats}>
            
            {/* Timer */}
            <View style={S.statBox}>
              <Timer size={rs(24)} color="#6EE7B7" />
              <Text color="#6EE7B7" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                {pad(hrs)}:{pad(mins)}:{pad(secs)}
              </Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(4), letterSpacing: 1 }}>
                ELAPSED
              </Text>
            </View>

            {/* Divider */}
            <View style={S.statDivider} />

            {/* BAC Estimate */}
            <View style={S.statBox}>
              <Shield size={rs(24)} color="#3B82F6" />
              <Text color="#3B82F6" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(8) }}>
                {Math.max(0, (count * 0.02) - (elapsed / 3600) * 0.015).toFixed(2)}%
              </Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(4), letterSpacing: 1 }}>
                EST. BAC
              </Text>
            </View>

          </View>

        </View>
      ) : !saved ? (
        /* ====== SESSION ENDED - RATING VIEW ====== */
        <View style={S.container}>
          
          {/* Header */}
          <View style={S.header}>
            <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.headerBtn}>
              <ArrowLeft size={rs(22)} color="#FFFFFF" />
            </TouchableOpacity>
            <View style={{ flex: 1, alignItems: 'center' }}>
              <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold }}>
                Session Complete
              </Text>
            </View>
            <View style={{ width: rs(48) }} />
          </View>

          {/* Center Content */}
          <View style={S.centerContent}>
            
            {/* Summary */}
            <View style={S.summarySection}>
              <View style={S.summaryRow}>
                <View style={S.summaryItem}>
                  <GlassWater size={rs(32)} color="#FF9F43" />
                  <Text color="#FFFFFF" fontSize={rf(48)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(12) }}>
                    {count}
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(6) }}>
                    drinks
                  </Text>
                </View>
                
                <View style={S.summaryDivider} />
                
                <View style={S.summaryItem}>
                  <Timer size={rs(32)} color="#6EE7B7" />
                  <Text color="#FFFFFF" fontSize={rf(48)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(12) }}>
                    {pad(hrs)}:{pad(mins)}
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(6) }}>
                    duration
                  </Text>
                </View>
              </View>
            </View>

            {/* Rating */}
            <View style={S.ratingSection}>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 2, marginBottom: rp(24) }}>
                RATE YOUR EXPERIENCE
              </Text>
              
              <View style={S.starsRow}>
                {[1, 2, 3, 4, 5].map((s) => (
                  <TouchableOpacity 
                    key={s} 
                    onPress={() => setRating(s)} 
                    activeOpacity={0.7}
                    style={[
                      S.starBtn, 
                      {
                        backgroundColor: rating >= s ? 'rgba(255,159,67,0.2)' : 'rgba(37,41,54,0.6)',
                        borderColor: rating >= s ? 'rgba(255,159,67,0.5)' : 'rgba(255,255,255,0.1)',
                        transform: [{ scale: rating === s ? 1.1 : 1 }],
                      }
                    ]}
                  >
                    <Star 
                      size={rs(28)} 
                      color={rating >= s ? '#FF9F43' : 'rgba(255,255,255,0.3)'}
                      fill={rating >= s ? '#FF9F43' : 'transparent'} 
                    />
                  </TouchableOpacity>
                ))}
              </View>
              
              <Text color={rating > 0 ? '#FF9F43' : 'rgba(255,255,255,0.4)'} fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold, marginTop: rp(20) }}>
                {rating === 0 ? 'Tap to rate' : ['Terrible', 'Not Great', 'Okay', 'Good', 'Amazing!'][rating - 1]}
              </Text>
            </View>

            {/* Notes */}
            <View style={S.notesSection}>
              <Input
                backgroundColor="rgba(37,41,54,0.8)"
                borderRadius={rs(20)} 
                borderWidth={2} 
                borderColor="rgba(255,159,67,0.2)"
                color="#FFFFFF" 
                fontSize={rf(15)}
                placeholder="Add notes (optional)..." 
                placeholderTextColor="rgba(255,255,255,0.3)"
                value={notes} 
                onChangeText={setNotes}
                paddingHorizontal={rp(20)}
                paddingVertical={rp(16)}
                multiline
                numberOfLines={3}
                textAlignVertical="top"
                style={{ fontFamily: F.regular }}
              />
            </View>

          </View>

          {/* Save Button */}
          <View style={S.bottomAction}>
            <TouchableOpacity 
              onPress={handleSave} 
              activeOpacity={0.8} 
              disabled={saving || rating === 0}
              style={[
                S.saveBtn,
                {
                  opacity: rating === 0 ? 0.5 : 1,
                }
              ]}
            >
              {saving ? (
                <Spinner size="small" color="#1A1D29" />
              ) : (
                <Text color="#1A1D29" fontSize={rf(17)} fontWeight="900" style={{ fontFamily: F.bold }}>
                  Save Session
                </Text>
              )}
            </TouchableOpacity>
          </View>

        </View>
      ) : (
        /* ====== SAVED CONFIRMATION ====== */
        <View style={S.container}>
          <View style={S.centerContent}>
            <View style={S.successIcon}>
              <Star size={rs(64)} color="#FF9F43" fill="#FF9F43" />
            </View>
            <Text color="#FFFFFF" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(24) }}>
              Session Saved!
            </Text>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(15)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(12), textAlign: 'center' }}>
              Your session has been recorded
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
  },
  container: {
    flex: 1,
  },

  /* Header */
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: safeTop + rp(12),
    paddingHorizontal: rp(20),
    paddingBottom: rp(16),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  headerBtn: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(16),
    backgroundColor: 'rgba(37,41,54,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  endBtn: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(16),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.3)',
  },
  activeBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.15)',
    paddingHorizontal: rp(16),
    paddingVertical: rp(8),
    borderRadius: rs(20),
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.3)',
  },
  activeDot: {
    width: rs(8),
    height: rs(8),
    borderRadius: rs(4),
    backgroundColor: '#FF9F43',
  },

  /* Center Content */
  centerContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: rp(20),
  },

  /* Drink Name */
  drinkNameSection: {
    alignItems: 'center',
    marginBottom: rp(60),
  },

  /* Counter Section */
  counterSection: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  ripple: {
    position: 'absolute',
    width: rs(280),
    height: rs(280),
    borderRadius: rs(140),
    borderWidth: 2,
    borderColor: '#FF9F43',
  },
  glowRing: {
    position: 'absolute',
    width: rs(260),
    height: rs(260),
    borderRadius: rs(130),
    backgroundColor: 'transparent',
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 1,
    shadowRadius: rs(40),
    elevation: 20,
  },
  counterCircle: {
    width: rs(240),
    height: rs(240),
    borderRadius: rs(120),
    backgroundColor: 'rgba(37,41,54,0.9)',
    borderWidth: 3,
    borderColor: 'rgba(255,159,67,0.4)',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: rs(8) },
    shadowOpacity: 0.4,
    shadowRadius: rs(24),
    elevation: 12,
  },

  /* Bottom Stats */
  bottomStats: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(20),
    paddingBottom: safeBottom + rp(24),
    paddingTop: rp(24),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  statBox: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: 1,
    height: rs(80),
    backgroundColor: 'rgba(255,255,255,0.1)',
  },

  /* Summary Section */
  summarySection: {
    width: '100%',
    marginBottom: rp(48),
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryItem: {
    flex: 1,
    alignItems: 'center',
  },
  summaryDivider: {
    width: 1,
    height: rs(120),
    backgroundColor: 'rgba(255,255,255,0.1)',
    marginHorizontal: rp(24),
  },

  /* Rating Section */
  ratingSection: {
    alignItems: 'center',
    marginBottom: rp(32),
  },
  starsRow: {
    flexDirection: 'row',
    gap: rp(12),
  },
  starBtn: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
  },

  /* Notes Section */
  notesSection: {
    width: '100%',
  },

  /* Bottom Action */
  bottomAction: {
    paddingHorizontal: rp(20),
    paddingBottom: safeBottom + rp(20),
    paddingTop: rp(20),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.08)',
  },
  saveBtn: {
    backgroundColor: '#FF9F43',
    borderRadius: rs(20),
    paddingVertical: rp(18),
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#FF9F43',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.4,
    shadowRadius: rs(16),
    elevation: 8,
  },

  /* Success */
  successIcon: {
    width: rs(120),
    height: rs(120),
    borderRadius: rs(60),
    backgroundColor: 'rgba(255,159,67,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: 'rgba(255,159,67,0.3)',
  },
});
