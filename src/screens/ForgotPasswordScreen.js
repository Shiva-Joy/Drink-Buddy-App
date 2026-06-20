import React, { useState, useRef, useEffect } from 'react';
import {
  Animated, TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Mail, Lock, Eye, EyeOff, Check, RefreshCw } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { LinearGradient } from 'expo-linear-gradient';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

const OTP_LEN = 6;

export default function ForgotPasswordScreen({ onGoLogin, onSuccess }) {
  const { showToast } = useToast();

  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [digits, setDigits] = useState(Array(OTP_LEN).fill(''));
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const [shownFallback, setShownFallback] = useState(false);

  const inputRefs = useRef([]);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const shakeAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 30, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  // Resend countdown
  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  // Focus first OTP box on step 2
  useEffect(() => {
    if (step === 2) {
      setTimeout(() => inputRefs.current[0]?.focus(), 250);
    }
  }, [step]);

  const shake = () => {
    shakeAnim.setValue(0);
    Animated.sequence([
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: -10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 10, duration: 50, useNativeDriver: true }),
      Animated.timing(shakeAnim, { toValue: 0, duration: 50, useNativeDriver: true }),
    ]).start();
  };

  // ── OTP box handling ──
  const handleDigitChange = (text, idx) => {
    if (text.length > 1) {
      // Paste
      const pasted = text.replace(/\D/g, '').substring(0, OTP_LEN);
      if (pasted.length === OTP_LEN) {
        setDigits(pasted.split(''));
        inputRefs.current[OTP_LEN - 1]?.focus();
        return;
      }
      const next = [...digits];
      for (let i = 0; i < pasted.length && idx + i < OTP_LEN; i++) next[idx + i] = pasted[i];
      setDigits(next);
      inputRefs.current[Math.min(idx + pasted.length, OTP_LEN - 1)]?.focus();
      return;
    }
    const char = text.replace(/\D/g, '');
    const next = [...digits];
    next[idx] = char;
    setDigits(next);
    if (char && idx < OTP_LEN - 1) inputRefs.current[idx + 1]?.focus();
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

  // ── Step 1: send OTP ──
  const handleSendOtp = async () => {
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      showToast('Please enter a valid email', 'error');
      return;
    }
    setLoading(true);
    try {
      const result = await api.forgotPassword(email.trim().toLowerCase());
      const fallbackOtp = result?.data?.fallbackOtp;
      if (fallbackOtp && /^\d{6}$/.test(String(fallbackOtp))) {
        setDigits(String(fallbackOtp).split(''));
        setShownFallback(true);
        showToast('Email unavailable — your code is shown below', 'info');
      } else {
        clearDigits();
        setShownFallback(false);
        showToast('Reset code sent to your email!', 'success');
      }
      setStep(2);
      setResendTimer(60);
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('no account') || msg.includes('not found')) {
        showToast('No account found with this email', 'error');
      } else {
        showToast(err?.message || 'Failed to send code', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Resend OTP ──
  const handleResend = async () => {
    if (resendTimer > 0 || loading) return;
    setLoading(true);
    try {
      const result = await api.forgotPassword(email.trim().toLowerCase());
      const fallbackOtp = result?.data?.fallbackOtp;
      if (fallbackOtp && /^\d{6}$/.test(String(fallbackOtp))) {
        setDigits(String(fallbackOtp).split(''));
        setShownFallback(true);
        showToast('Email unavailable — new code shown below', 'info');
      } else {
        clearDigits();
        setShownFallback(false);
        showToast('Code resent!', 'success');
      }
      setResendTimer(60);
    } catch (err) {
      showToast(err?.message || 'Failed to resend', 'error');
    } finally {
      setLoading(false);
    }
  };

  // ── Step 2: reset password ──
  const handleResetPassword = async () => {
    const otp = digits.join('');
    if (otp.length !== OTP_LEN) {
      showToast('Please enter the full 6-digit code', 'error');
      shake();
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    setLoading(true);
    try {
      await api.resetPassword(email.trim().toLowerCase(), otp, newPassword);
      showToast('Password reset successful! Sign in with your new password.', 'success');
      setTimeout(() => onSuccess?.(), 1200);
    } catch (err) {
      shake();
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('invalid') || msg.includes('expired')) {
        clearDigits();
        showToast('Invalid or expired code. Try again.', 'error');
      } else {
        showToast(err?.message || 'Failed to reset password', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const maskedEmail = email ? email.replace(/(.{2})(.*)(@.*)/, '$1***$3') : 'your email';

  return (
    <View style={S.root}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={[S.scrollContent, { paddingTop: safeTop + rp(16) }]}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View style={[S.contentSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Header row */}
            <View style={S.headerRow}>
              <TouchableOpacity
                onPress={() => (step === 2 ? setStep(1) : onGoLogin?.())}
                activeOpacity={0.7}
                style={S.backButton}
              >
                <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
              <View style={S.headerIcons}>
                <View style={S.headerIconDot} />
                <View style={S.headerIconDot} />
              </View>
            </View>

            {/* ─── STEP 1: Email entry ─── */}
            {step === 1 ? (
              <>
                <Text style={S.contentTitle}>Forgot Password</Text>
                <View style={S.titleUnderline} />
                <Text style={S.contentSubtitle}>
                  Enter your email and we'll send you a verification code to reset your password.
                </Text>

                <View style={S.inputGroup}>
                  <Text style={S.inputLabel}>Email Address</Text>
                  <View style={S.inputWrapper}>
                    <Mail size={rs(18)} color="#999" style={S.inputIcon} />
                    <TextInput
                      style={S.input}
                      placeholder="your@email.com"
                      placeholderTextColor="#4A4A4A"
                      value={email}
                      onChangeText={setEmail}
                      keyboardType="email-address"
                      autoCapitalize="none"
                      autoCorrect={false}
                      editable={!loading}
                      selectionColor="#FF5C00"
                      onSubmitEditing={handleSendOtp}
                      returnKeyType="send"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleSendOtp}
                  activeOpacity={0.85}
                  disabled={loading}
                  style={[S.ctaOuter, loading && { opacity: 0.7 }]}
                >
                  <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.ctaGradient}>
                    {loading ? <Spinner size="small" color="#FFFFFF" /> : <Text style={S.primaryBtnText}>Send Reset Code</Text>}
                  </LinearGradient>
                </TouchableOpacity>
              </>
            ) : (
              /* ─── STEP 2: OTP + new password ─── */
              <>
                <Text style={S.contentTitle}>
                  {shownFallback ? 'Almost there!' : 'Check your email'}
                </Text>
                <View style={S.titleUnderline} />
                <Text style={S.contentSubtitle}>
                  {shownFallback
                    ? <>Email delivery is temporarily unavailable.{'\n'}Your code is filled in below — set a new password.</>
                    : <>Enter the 6-digit code we sent to{'\n'}<Text style={{ color: '#FFF', fontFamily: F.semibold }}>{maskedEmail}</Text></>
                  }
                </Text>

                {/* Fallback OTP banner */}
                {shownFallback && (
                  <View style={S.fallbackBanner}>
                    <Text style={S.fallbackBannerLabel}>YOUR CODE</Text>
                    <Text style={S.fallbackBannerCode}>{digits.join('')}</Text>
                  </View>
                )}

                {/* 6 OTP boxes */}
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
                        maxLength={i === 0 ? OTP_LEN : 1}
                        editable={!loading}
                        selectionColor="#FF5C00"
                        textContentType="oneTimeCode"
                        autoComplete="sms-otp"
                      />
                    </View>
                  ))}
                </Animated.View>

                {/* Resend timer / button */}
                <View style={S.timerSection}>
                  {resendTimer > 0 ? (
                    <View style={S.timerRow}>
                      <Text style={S.timerLabel}>Resend in </Text>
                      <Text style={S.timerCount}>{resendTimer}s</Text>
                    </View>
                  ) : (
                    <TouchableOpacity onPress={handleResend} disabled={loading} activeOpacity={0.7} style={S.resendButton}>
                      <RefreshCw size={rs(13)} color="#FF5C00" />
                      <Text style={S.resendText}>Resend Code</Text>
                    </TouchableOpacity>
                  )}
                </View>

                {/* New password */}
                <View style={S.inputGroup}>
                  <Text style={S.inputLabel}>New Password</Text>
                  <View style={S.inputWrapper}>
                    <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                    <TextInput
                      style={S.input}
                      placeholder="At least 6 characters"
                      placeholderTextColor="#4A4A4A"
                      value={newPassword}
                      onChangeText={setNewPassword}
                      secureTextEntry={!showPassword}
                      editable={!loading}
                      selectionColor="#FF5C00"
                    />
                    <TouchableOpacity
                      onPress={() => setShowPassword(!showPassword)}
                      style={S.eyeButton}
                      activeOpacity={0.7}
                    >
                      {showPassword ? <EyeOff size={rs(18)} color="#999" /> : <Eye size={rs(18)} color="#999" />}
                    </TouchableOpacity>
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleResetPassword}
                  activeOpacity={0.85}
                  disabled={loading || digits.some(d => !d) || !newPassword}
                  style={[S.ctaOuter, (loading || digits.some(d => !d) || !newPassword) && { opacity: 0.5 }]}
                >
                  <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.ctaGradient}>
                    {loading ? <Spinner size="small" color="#FFFFFF" /> : (
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                        <Check size={rs(18)} color="#FFFFFF" />
                        <Text style={S.primaryBtnText}>Reset Password</Text>
                      </View>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </>
            )}

            <View style={S.signinRow}>
              <Text style={S.signinText}>Remember your password? </Text>
              <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7} disabled={loading}>
                <Text style={S.signinLink}>Sign in</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },
  scrollContent: { flexGrow: 1, paddingHorizontal: rp(24) },
  contentSection: { paddingBottom: safeBottom + rp(30) },

  // Header
  headerRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    marginBottom: rp(36),
  },
  backButton: {
    width: rs(38), height: rs(38), borderRadius: rs(11),
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  headerIcons: { flexDirection: 'row', gap: rp(8) },
  headerIconDot: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A',
  },

  contentTitle: { fontSize: rf(30), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8), letterSpacing: -0.5 },
  titleUnderline: { width: rs(40), height: rs(3), backgroundColor: '#FF5C00', borderRadius: rs(2), marginBottom: rp(16) },
  contentSubtitle: { fontSize: rf(13), fontFamily: F.regular, color: '#777', marginBottom: rp(24), lineHeight: rf(20) },

  inputGroup: { marginBottom: rp(16) },
  inputLabel: { fontSize: rf(12), fontFamily: F.medium, color: '#777', marginBottom: rp(7), letterSpacing: 0.3 },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#1A1A1A', borderRadius: rs(12),
    borderWidth: 1, borderColor: '#282828',
    paddingHorizontal: rp(14), height: rs(52),
  },
  inputIcon: { marginRight: rp(10) },
  input: {
    flex: 1, fontSize: rf(15), fontFamily: F.regular, color: '#FFFFFF', paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeButton: { padding: rp(6) },

  // ── Fallback OTP banner ──
  fallbackBanner: {
    width: '100%', backgroundColor: 'rgba(255,159,67,0.1)',
    borderRadius: rs(14), borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.3)',
    paddingVertical: rp(14), alignItems: 'center', marginBottom: rp(20),
  },
  fallbackBannerLabel: {
    color: 'rgba(255,159,67,0.7)', fontSize: rf(10), fontWeight: '800',
    fontFamily: F.bold, letterSpacing: 2, marginBottom: rp(6),
  },
  fallbackBannerCode: {
    color: '#FF5C00', fontSize: rf(28), fontWeight: '900',
    fontFamily: F.bold, letterSpacing: rs(8),
  },

  // ── OTP boxes ──
  otpRow: {
    flexDirection: 'row', justifyContent: 'center', gap: rp(10),
    marginBottom: rp(16), width: '100%',
  },
  otpBox: {
    flex: 1, maxWidth: rs(52), height: rs(60),
    backgroundColor: '#1A1A1A', borderRadius: rs(12),
    borderWidth: 1.5, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  otpBoxFilled: { borderColor: '#FF5C00', backgroundColor: 'rgba(255,159,67,0.07)' },
  otpBoxLoading: { opacity: 0.6 },
  otpInput: {
    width: '100%', height: '100%',
    fontSize: rf(22), fontFamily: F.bold, color: '#FFFFFF', textAlign: 'center',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // ── Timer / Resend ──
  timerSection: { alignItems: 'center', marginBottom: rp(20), minHeight: rs(34), justifyContent: 'center' },
  timerRow: { flexDirection: 'row', alignItems: 'baseline' },
  timerLabel: { fontSize: rf(12), fontFamily: F.regular, color: '#666' },
  timerCount: { fontSize: rf(13), fontFamily: F.bold, color: '#FF5C00' },
  resendButton: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(255,159,67,0.10)', borderRadius: rs(12),
    paddingHorizontal: rp(16), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.25)',
  },
  resendText: { fontSize: rf(12), fontFamily: F.semibold, color: '#FF5C00' },

  // ── CTA gradient button ──
  ctaOuter: {
    borderRadius: rs(14), overflow: 'hidden',
    marginTop: rp(8), marginBottom: rp(20),
    shadowColor: '#FF5C00', shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.35, shadowRadius: rs(16), elevation: 8,
  },
  ctaGradient: { height: rs(54), alignItems: 'center', justifyContent: 'center' },
  primaryBtnText: { fontSize: rf(15), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: 0.5 },

  signinRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signinText: { fontSize: rf(13), fontFamily: F.regular, color: '#666' },
  signinLink: { fontSize: rf(13), fontFamily: F.bold, color: '#FF5C00' },
});
