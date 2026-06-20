import React, { useState, useEffect, useRef } from 'react';
import {
  Animated, TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

const OTP_LEN = 6;
const RESEND_SECONDS = 180; // 3 minutes — matches screenshot "03:00"

function fmtTime(s) {
  const m = String(Math.floor(s / 60)).padStart(2, '0');
  const sec = String(s % 60).padStart(2, '0');
  return `${m}:${sec}`;
}

export default function VerifyEmailScreen({ email, prefilledOtp, onVerified, onGoLogin }) {
  const { showToast } = useToast();

  const initialDigits = (() => {
    if (prefilledOtp && /^\d{6}$/.test(String(prefilledOtp))) {
      return String(prefilledOtp).split('');
    }
    return Array(OTP_LEN).fill('');
  })();

  const [digits, setDigits] = useState(initialDigits);
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(RESEND_SECONDS);
  const [canResend, setCanResend] = useState(false);
  const [verified, setVerified] = useState(false);
  const [shownFallback, setShownFallback] = useState(!!prefilledOtp);

  const inputRefs = useRef([]);
  const shakeAnim = useRef(new Animated.Value(0)).current;

  // Countdown timer
  useEffect(() => {
    if (countdown > 0) {
      const t = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(t);
    }
    setCanResend(true);
  }, [countdown]);

  // Focus first box on mount
  useEffect(() => {
    setTimeout(() => inputRefs.current[0]?.focus(), 300);
  }, []);

  // Auto-submit when all 6 filled
  useEffect(() => {
    if (digits.every(d => d !== '') && !loading && !verified) {
      handleVerify(digits.join(''));
    }
  }, [digits]);

  const shake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  const handleDigitChange = (text, idx) => {
    if (text.length > 1) {
      const pasted = text.replace(/\D/g, '').substring(0, OTP_LEN);
      if (pasted.length === OTP_LEN) {
        setDigits(pasted.split(''));
        inputRefs.current[OTP_LEN - 1]?.focus();
        return;
      }
      const next = [...digits];
      for (let i = 0; i < pasted.length && idx + i < OTP_LEN; i++) {
        next[idx + i] = pasted[i];
      }
      setDigits(next);
      inputRefs.current[Math.min(idx + pasted.length, OTP_LEN - 1)]?.focus();
      return;
    }
    const char = text.replace(/\D/g, '');
    const next = [...digits];
    next[idx] = char;
    setDigits(next);
    if (char && idx < OTP_LEN - 1) {
      inputRefs.current[idx + 1]?.focus();
    }
  };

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
      const fallbackOtp = result?.data?.fallbackOtp || result?.fallbackOtp;
      if (fallbackOtp && /^\d{6}$/.test(String(fallbackOtp))) {
        setDigits(String(fallbackOtp).split(''));
        setShownFallback(true);
        showToast('Email unavailable — your new code is shown above', 'info');
      } else {
        showToast('New verification code sent!', 'success');
        clearDigits();
        setShownFallback(false);
      }
      setCountdown(RESEND_SECONDS);
      setCanResend(false);
    } catch (err) {
      showToast(err?.message || 'Failed to resend code', 'error');
    } finally {
      setResendLoading(false);
    }
  };

  const maskedEmail = email
    ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3')
    : 'your email';

  return (
    <View style={S.root}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={[S.scroll, { paddingTop: safeTop + rp(16) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          {/* Header row */}
          <View style={S.headerRow}>
            <TouchableOpacity activeOpacity={0.7} style={S.backBtn} onPress={onGoLogin} disabled={loading}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={S.headerIcons}>
              <View style={S.headerIconDot} />
              <View style={S.headerIconDot} />
            </View>
          </View>

          {/* Title */}
          <Text style={S.title}>
            {verified ? 'Verified! ✓' : 'Verify Your Email'}
          </Text>

          {/* Subtitle */}
          <Text style={S.subtitle}>
            {verified
              ? 'Logging you in…'
              : shownFallback
              ? `Email delivery is temporarily unavailable.\nYour code is filled in below — just tap verify.`
              : `Enter the 6-digit code we\nsent to `}
            {!verified && !shownFallback
              ? <Text style={S.emailHighlight}>{maskedEmail}</Text>
              : null}
          </Text>

          {/* Fallback banner */}
          {!verified && shownFallback && (
            <View style={S.fallbackBanner}>
              <Text style={S.fallbackLabel}>YOUR CODE</Text>
              <Text style={S.fallbackCode}>{digits.join('')}</Text>
            </View>
          )}

          {/* OTP boxes */}
          {!verified && (
            <Animated.View style={[S.otpRow, { transform: [{ translateX: shakeAnim }] }]}>
              {digits.map((d, i) => (
                <View key={i} style={[S.otpBox, d && S.otpBoxFilled, loading && { opacity: 0.6 }]}>
                  <TextInput
                    ref={ref => { inputRefs.current[i] = ref; }}
                    style={S.otpInput}
                    value={d}
                    onChangeText={t => handleDigitChange(t, i)}
                    onKeyPress={e => handleKeyPress(e, i)}
                    keyboardType="number-pad"
                    maxLength={i === 0 ? OTP_LEN : 1}
                    editable={!loading}
                    selectionColor="#FF5C00"
                    textContentType="oneTimeCode"
                    autoComplete="sms-otp"
                  />
                </View>
              ))}
            </Animated.View>
          )}

          {/* Verify button */}
          {!verified && (
            <TouchableOpacity
              onPress={() => handleVerify()}
              activeOpacity={0.88}
              disabled={loading || digits.some(d => !d)}
              style={[S.ctaOuter, (digits.some(d => !d) || loading) && { opacity: 0.5 }]}
            >
              <LinearGradient
                colors={['#FF5C00', '#FF3D00']}
                start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                style={S.ctaGradient}
              >
                {loading
                  ? <Spinner size="small" color="#FFFFFF" />
                  : <Text style={S.ctaText}>Verify</Text>}
              </LinearGradient>
            </TouchableOpacity>
          )}

          {/* Resend / timer */}
          {!verified && (
            <View style={S.resendWrap}>
              {canResend ? (
                <TouchableOpacity onPress={handleResend} disabled={resendLoading} activeOpacity={0.7}>
                  {resendLoading
                    ? <Spinner size="small" color="#FF5C00" />
                    : <Text style={S.resendActiveText}>Resend Code</Text>}
                </TouchableOpacity>
              ) : (
                <Text style={S.resendTimerText}>
                  Resend Code in{' '}
                  <Text style={S.resendTimerAccent}>{fmtTime(countdown)}</Text>
                </Text>
              )}
            </View>
          )}

          {/* Change email */}
          {!verified && (
            <View style={[S.changeRow, { paddingBottom: safeBottom + rp(28) }]}>
              <Text style={S.changeText}>Wrong email? </Text>
              <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7} disabled={loading}>
                <Text style={S.changeLink}>Go back</Text>
              </TouchableOpacity>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#0E0E0E',
  },
  scroll: {
    flexGrow: 1,
    paddingHorizontal: rp(24),
  },

  // Header
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: rp(36),
  },
  backBtn: {
    width: rs(38), height: rs(38), borderRadius: rs(11),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  headerIcons: {
    flexDirection: 'row',
    gap: rp(8),
  },
  headerIconDot: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: '#2A2A2A',
  },

  // Title
  title: {
    fontSize: rf(30),
    fontFamily: F.bold,
    color: '#FFFFFF',
    marginBottom: rp(14),
    letterSpacing: -0.5,
  },

  // Subtitle
  subtitle: {
    fontSize: rf(14),
    fontFamily: F.regular,
    color: '#777',
    lineHeight: rf(22),
    marginBottom: rp(36),
    textAlign: 'center',
  },
  emailHighlight: {
    color: '#FFFFFF',
    fontFamily: F.semibold,
  },

  // Fallback banner
  fallbackBanner: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(14),
    borderWidth: 1.5,
    borderColor: 'rgba(255,159,67,0.3)',
    paddingVertical: rp(14),
    alignItems: 'center',
    marginBottom: rp(24),
  },
  fallbackLabel: {
    color: 'rgba(255,159,67,0.7)',
    fontSize: rf(10),
    fontWeight: '800',
    fontFamily: F.bold,
    letterSpacing: 2,
    marginBottom: rp(6),
  },
  fallbackCode: {
    color: '#FF5C00',
    fontSize: rf(28),
    fontWeight: '900',
    fontFamily: F.bold,
    letterSpacing: rs(8),
  },

  // OTP row
  otpRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: rp(10),
    marginBottom: rp(32),
  },
  otpBox: {
    flex: 1,
    maxWidth: rs(52),
    height: rs(62),
    backgroundColor: '#1A1A1A',
    borderRadius: rs(12),
    borderWidth: 1.5,
    borderColor: '#2A2A2A',
    alignItems: 'center',
    justifyContent: 'center',
  },
  otpBoxFilled: {
    borderColor: '#FF5C00',
    backgroundColor: 'rgba(255,159,67,0.07)',
  },
  otpInput: {
    width: '100%',
    height: '100%',
    fontSize: rf(24),
    fontFamily: F.bold,
    color: '#FFFFFF',
    textAlign: 'center',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // CTA
  ctaOuter: {
    borderRadius: rs(14),
    overflow: 'hidden',
    marginBottom: rp(20),
    shadowColor: '#FF5C00',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.35,
    shadowRadius: rs(16),
    elevation: 8,
  },
  ctaGradient: {
    height: rs(54),
    alignItems: 'center',
    justifyContent: 'center',
  },
  ctaText: {
    fontSize: rf(16),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: 0.5,
  },

  // Resend
  resendWrap: {
    alignItems: 'center',
    marginBottom: rp(32),
    minHeight: rs(36),
    justifyContent: 'center',
  },
  resendTimerText: {
    fontSize: rf(13),
    fontFamily: F.regular,
    color: '#666',
  },
  resendTimerAccent: {
    color: '#FF5C00',
    fontFamily: F.semibold,
  },
  resendActiveText: {
    fontSize: rf(14),
    fontFamily: F.semibold,
    color: '#FF5C00',
  },

  // Change email
  changeRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  changeText: {
    fontSize: rf(13),
    fontFamily: F.regular,
    color: '#666',
  },
  changeLink: {
    fontSize: rf(13),
    fontFamily: F.bold,
    color: '#FF5C00',
  },
});
