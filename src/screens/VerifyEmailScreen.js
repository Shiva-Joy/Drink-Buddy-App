import React, { useState, useEffect, useRef } from 'react';
import {
  Animated, TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, RefreshCw, Mail, Check } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

const OTP_LEN = 6;

export default function VerifyEmailScreen({ email, prefilledOtp, onVerified, onGoLogin }) {
  const { showToast } = useToast();

  // If the backend returned a fallback OTP (email delivery failed), pre-fill the boxes
  const initialDigits = (() => {
    if (prefilledOtp && /^\d{6}$/.test(String(prefilledOtp))) {
      return String(prefilledOtp).split('');
    }
    return Array(OTP_LEN).fill('');
  })();

  const [digits, setDigits] = useState(initialDigits);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const [verified, setVerified] = useState(false);
  const [shownFallback, setShownFallback] = useState(!!prefilledOtp);

  const inputRefs = useRef([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // ── Entrance animations ──
  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 30, friction: 8, useNativeDriver: true }),
    ]).start();

    // Pulse loop on icon
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, { toValue: 1.08, duration: 1000, useNativeDriver: true }),
        Animated.timing(pulseAnim, { toValue: 1, duration: 1000, useNativeDriver: true }),
      ])
    ).start();

    // Focus first box after mount
    setTimeout(() => inputRefs.current[0]?.focus(), 300);
  }, []);

  // ── Countdown ──
  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(t);
    }
    setCanResend(true);
  }, [countdown]);

  // ── Auto-submit when all 6 filled ──
  useEffect(() => {
    if (digits.every(d => d !== '') && !loading && !verified) {
      handleVerify(digits.join(''));
    }
  }, [digits]);

  // ── Shake on error ──
  const shake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  // ── Handle a single box change ──
  const handleDigitChange = (text, idx) => {
    // Handle paste (user pastes 6 digits into any box)
    if (text.length > 1) {
      const pasted = text.replace(/\D/g, '').substring(0, OTP_LEN);
      if (pasted.length === OTP_LEN) {
        const next = pasted.split('');
        setDigits(next);
        inputRefs.current[OTP_LEN - 1]?.focus();
        return;
      }
      // Partial paste starting from this index
      const next = [...digits];
      for (let i = 0; i < pasted.length && idx + i < OTP_LEN; i++) {
        next[idx + i] = pasted[i];
      }
      setDigits(next);
      const focusAt = Math.min(idx + pasted.length, OTP_LEN - 1);
      inputRefs.current[focusAt]?.focus();
      return;
    }

    // Single character input
    const char = text.replace(/\D/g, '');
    const next = [...digits];
    next[idx] = char;
    setDigits(next);

    // Auto-advance
    if (char && idx < OTP_LEN - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

  // ── Handle backspace (jump to previous box) ──
  const handleKeyPress = (e, idx) => {
    if (e.nativeEvent.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
      const next = [...digits];
      next[idx - 1] = '';
      setDigits(next);
    }
  };

  const clearDigits = () => {
    setDigits(Array(OTP_LEN).fill(''));
    inputRefs.current[0]?.focus();
  };

  const handleVerify = async (codeOverride) => {
    const code = codeOverride || digits.join('');
    if (code.length !== OTP_LEN) {
      showToast('Please enter the full 6-digit code', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.verifyEmail(email, code);
      setVerified(true);
      showToast('Email verified! Welcome to DrinkBuddy', 'success');
      setTimeout(() => onVerified?.(), 800);
    } catch (err) {
      shake();
      clearDigits();
      showToast(err?.message || 'Invalid code, try again', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendLoading || !canResend) return;
    setResendLoading(true);
    try {
      const result = await api.resendVerification(email);
      // Check for fallback OTP from backend
      const fallbackOtp = result?.data?.fallbackOtp || result?.fallbackOtp;
      if (fallbackOtp && /^\d{6}$/.test(String(fallbackOtp))) {
        // Email delivery is unavailable — auto-fill the code from the response
        setDigits(String(fallbackOtp).split(''));
        setShownFallback(true);
        showToast('Email unavailable — your new code is shown above', 'info');
      } else {
        showToast('New verification code sent!', 'success');
        clearDigits();
        setShownFallback(false);
      }
      setCountdown(60);
      setCanResend(false);
    } catch (err) {
      showToast(err?.message || 'Failed to resend code', 'error');
    } finally {
      setResendLoading(false);
    }
  };

  const maskedEmail = email ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : 'your email';

  return (
    <View style={S.root}>
      <LiquidWave height={hp(35)} color1="#C084FC" color2="#A855F7" waveColor="#1A1A1A" />

      <View style={S.patternOverlay}>
        <View style={[S.patternShape, { top: hp(8), left: '15%' }]} />
        <View style={[S.patternShape, { top: hp(16), right: '20%' }]} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={S.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
          <Animated.View style={[S.contentSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>

            {/* Back button */}
            <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7} style={S.backButton} disabled={loading}>
              <ArrowLeft size={rs(20)} color="#CCC" />
            </TouchableOpacity>

            {/* Icon */}
            <View style={S.iconContainer}>
              <Animated.View style={[S.iconCircle, { transform: [{ scale: pulseAnim }] }]}>
                {verified ? (
                  <Check size={rs(40)} color="#10B981" />
                ) : (
                  <Mail size={rs(36)} color="#C084FC" />
                )}
              </Animated.View>
            </View>

            {/* Title */}
            <Text style={S.contentTitle}>
              {verified ? 'Verified!' : shownFallback ? 'Almost there!' : 'Check your email'}
            </Text>
            <Text style={S.contentSubtitle}>
              {verified
                ? 'Logging you in...'
                : shownFallback
                  ? <>Email delivery is temporarily unavailable.{'\n'}Your code is filled in below — just tap verify.</>
                  : <>We sent a 6-digit code to{'\n'}<Text style={{ color: '#FFF', fontFamily: F.semibold }}>{maskedEmail}</Text></>
              }
            </Text>

            {/* Fallback OTP banner — visible when backend couldn't send email */}
            {!verified && shownFallback && (
              <View style={S.fallbackBanner}>
                <Text style={S.fallbackBannerLabel}>YOUR CODE</Text>
                <Text style={S.fallbackBannerCode}>{digits.join('')}</Text>
              </View>
            )}

            {/* ═══ 6 OTP boxes ═══ */}
            {!verified && (
              <Animated.View style={[S.otpRow, { transform: [{ translateX: shakeAnim }] }]}>
                {digits.map((d, i) => (
                  <View key={i} style={[S.otpBox, d && S.otpBoxFilled, loading && S.otpBoxLoading]}>
                    <TextInput
                      ref={ref => { inputRefs.current[i] = ref; }}
                      style={S.otpInput}
                      value={d}
                      onChangeText={(t) => handleDigitChange(t, i)}
                      onKeyPress={(e) => handleKeyPress(e, i)}
                      keyboardType="number-pad"
                      maxLength={i === 0 ? OTP_LEN : 1}  // allow paste in first box
                      editable={!loading}
                      selectionColor="#C084FC"
                      textContentType="oneTimeCode"
                      autoComplete="sms-otp"
                    />
                  </View>
                ))}
              </Animated.View>
            )}

            {/* Timer / Resend */}
            {!verified && (
              <View style={S.timerSection}>
                {canResend ? (
                  <TouchableOpacity onPress={handleResend} disabled={resendLoading} activeOpacity={0.7} style={S.resendButton}>
                    {resendLoading ? (
                      <Spinner size="small" color="#C084FC" />
                    ) : (
                      <>
                        <RefreshCw size={rs(15)} color="#C084FC" />
                        <Text style={S.resendText}>Resend Code</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={S.timerRow}>
                    <Text style={S.timerText}>Resend in </Text>
                    <Text style={S.timerCount}>{countdown}s</Text>
                  </View>
                )}
              </View>
            )}

            {/* Manual verify button (fallback if auto-submit misses) */}
            {!verified && (
              <TouchableOpacity
                onPress={() => handleVerify()}
                activeOpacity={0.85}
                disabled={loading || digits.some(d => !d)}
                style={[S.submitBtn, { opacity: digits.some(d => !d) || loading ? 0.5 : 1 }]}
              >
                {loading ? <Spinner size="small" color="#FFFFFF" /> : <Text style={S.submitBtnText}>Verify Email</Text>}
              </TouchableOpacity>
            )}

            {/* Change email link */}
            {!verified && (
              <View style={S.changeRow}>
                <Text style={S.changeText}>Wrong email? </Text>
                <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7} disabled={loading}>
                  <Text style={S.changeLink}>Go back</Text>
                </TouchableOpacity>
              </View>
            )}

          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1A1A' },
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(35) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: {
    backgroundColor: '#1A1A1A', borderTopLeftRadius: rs(32), borderTopRightRadius: rs(32),
    paddingTop: rp(36), paddingHorizontal: rp(28), paddingBottom: safeBottom + rp(30),
    minHeight: hp(65), alignItems: 'center',
  },
  backButton: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(16), alignSelf: 'flex-start',
  },

  iconContainer: { marginBottom: rp(20) },
  iconCircle: {
    width: rs(80), height: rs(80), borderRadius: rs(40),
    backgroundColor: 'rgba(192,132,252,0.12)', alignItems: 'center', justifyContent: 'center',
    borderWidth: rs(2), borderColor: 'rgba(192,132,252,0.3)',
  },

  contentTitle: { fontSize: rf(26), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8), textAlign: 'center' },
  contentSubtitle: { fontSize: rf(13), fontFamily: F.regular, color: '#888', textAlign: 'center', marginBottom: rp(28), lineHeight: rf(20) },

  // ── 6 OTP boxes ──
  // ── Fallback OTP banner (shown when backend email delivery fails) ──
  fallbackBanner: {
    width: '100%',
    backgroundColor: 'rgba(192,132,252,0.1)',
    borderRadius: rs(16),
    borderWidth: 1.5,
    borderColor: 'rgba(192,132,252,0.35)',
    paddingVertical: rp(14),
    alignItems: 'center',
    marginBottom: rp(20),
  },
  fallbackBannerLabel: {
    color: 'rgba(192,132,252,0.7)',
    fontSize: rf(10),
    fontWeight: '800',
    fontFamily: F.bold,
    letterSpacing: 2,
    marginBottom: rp(6),
  },
  fallbackBannerCode: {
    color: '#C084FC',
    fontSize: rf(28),
    fontWeight: '900',
    fontFamily: F.extrabold,
    letterSpacing: rs(8),
  },
  otpRow: { flexDirection: 'row', justifyContent: 'center', gap: rp(8), marginBottom: rp(24), width: '100%', paddingHorizontal: rp(4) },
  otpBox: {
    flex: 1, maxWidth: rs(52), height: rs(60),
    backgroundColor: '#2A2A2A', borderRadius: rs(12),
    borderWidth: rs(1.5), borderColor: '#3A3A3A',
    alignItems: 'center', justifyContent: 'center',
  },
  otpBoxFilled: { borderColor: '#C084FC', backgroundColor: 'rgba(192,132,252,0.08)' },
  otpBoxLoading: { opacity: 0.6 },
  otpInput: {
    width: '100%', height: '100%',
    fontSize: rf(22), fontFamily: F.bold, color: '#FFFFFF', textAlign: 'center',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // ── Timer / Resend ──
  timerSection: { alignItems: 'center', marginBottom: rp(24), minHeight: rs(40), justifyContent: 'center' },
  timerRow: { flexDirection: 'row', alignItems: 'baseline' },
  timerText: { fontSize: rf(13), fontFamily: F.regular, color: '#888' },
  timerCount: { fontSize: rf(14), fontFamily: F.bold, color: '#C084FC' },
  resendButton: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(12),
    paddingHorizontal: rp(18), paddingVertical: rp(10),
    borderWidth: rs(1), borderColor: 'rgba(192,132,252,0.3)',
  },
  resendText: { fontSize: rf(13), fontFamily: F.semibold, color: '#C084FC' },

  // ── Submit button ──
  submitBtn: {
    width: '100%', height: rs(54), backgroundColor: '#C084FC',
    borderRadius: rs(16), alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(18),
    ...Platform.select({
      ios: { shadowColor: '#C084FC', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  submitBtnText: { fontSize: rf(15), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },

  changeRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  changeText: { fontSize: rf(13), fontFamily: F.regular, color: '#888' },
  changeLink: { fontSize: rf(13), fontFamily: F.bold, color: '#C084FC' },
});
