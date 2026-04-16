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
import { rs, rf, rp, hp, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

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
      <LiquidWave height={hp(35)} color1="#C084FC" color2="#A855F7" waveColor="#1A1028" />

      <View style={S.patternOverlay}>
        <View style={[S.patternShape, { top: hp(8), left: '15%' }]} />
        <View style={[S.patternShape, { top: hp(16), right: '20%' }]} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView
          contentContainerStyle={S.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View style={[S.contentSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <TouchableOpacity
              onPress={() => (step === 2 ? setStep(1) : onGoLogin?.())}
              activeOpacity={0.7}
              style={S.backButton}
            >
              <ArrowLeft size={rs(20)} color="#CCC" />
            </TouchableOpacity>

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
                      selectionColor="#C084FC"
                      onSubmitEditing={handleSendOtp}
                      returnKeyType="send"
                    />
                  </View>
                </View>

                <TouchableOpacity
                  onPress={handleSendOtp}
                  activeOpacity={0.85}
                  disabled={loading}
                  style={[S.primaryBtn, loading && { opacity: 0.7 }]}
                >
                  {loading ? (
                    <Spinner size="small" color="#FFFFFF" />
                  ) : (
                    <Text style={S.primaryBtnText}>Send Reset Code</Text>
                  )}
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
                        selectionColor="#C084FC"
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
                      <RefreshCw size={rs(13)} color="#C084FC" />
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
                      selectionColor="#C084FC"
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
                  style={[S.primaryBtn, (loading || digits.some(d => !d) || !newPassword) && { opacity: 0.5 }]}
                >
                  {loading ? (
                    <Spinner size="small" color="#FFFFFF" />
                  ) : (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                      <Check size={rs(18)} color="#FFFFFF" />
                      <Text style={S.primaryBtnText}>Reset Password</Text>
                    </View>
                  )}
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
  root: { flex: 1, backgroundColor: '#1A1028' },
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(35) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: {
    backgroundColor: '#1A1028',
    borderTopLeftRadius: rs(32),
    borderTopRightRadius: rs(32),
    paddingTop: rp(36),
    paddingHorizontal: rp(28),
    paddingBottom: safeBottom + rp(30),
    minHeight: hp(70),
  },
  backButton: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#2E2248', alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(20),
  },
  contentTitle: { fontSize: rf(28), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8) },
  titleUnderline: { width: rs(40), height: rs(3), backgroundColor: '#C084FC', borderRadius: rs(2), marginBottom: rp(16) },
  contentSubtitle: { fontSize: rf(13), fontFamily: F.regular, color: '#888', marginBottom: rp(24), lineHeight: rf(20) },

  inputGroup: { marginBottom: rp(18) },
  inputLabel: { fontSize: rf(13), fontFamily: F.medium, color: '#999', marginBottom: rp(8) },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: '#2E2248', borderRadius: rs(12),
    borderWidth: rs(1.5), borderColor: '#3D2F55',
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
    fontSize: rf(10), fontWeight: '800', fontFamily: F.bold,
    letterSpacing: 2, marginBottom: rp(6),
  },
  fallbackBannerCode: {
    color: '#C084FC',
    fontSize: rf(28), fontWeight: '900', fontFamily: F.extrabold,
    letterSpacing: rs(8),
  },

  // ── 6 OTP boxes ──
  otpRow: {
    flexDirection: 'row', justifyContent: 'center', gap: rp(8),
    marginBottom: rp(16), width: '100%', paddingHorizontal: rp(4),
  },
  otpBox: {
    flex: 1, maxWidth: rs(52), height: rs(58),
    backgroundColor: '#2E2248', borderRadius: rs(12),
    borderWidth: rs(1.5), borderColor: '#3D2F55',
    alignItems: 'center', justifyContent: 'center',
  },
  otpBoxFilled: { borderColor: '#C084FC', backgroundColor: 'rgba(192,132,252,0.08)' },
  otpBoxLoading: { opacity: 0.6 },
  otpInput: {
    width: '100%', height: '100%',
    fontSize: rf(20), fontFamily: F.bold, color: '#FFFFFF', textAlign: 'center',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },

  // ── Timer / Resend ──
  timerSection: { alignItems: 'center', marginBottom: rp(20), minHeight: rs(34), justifyContent: 'center' },
  timerRow: { flexDirection: 'row', alignItems: 'baseline' },
  timerLabel: { fontSize: rf(12), fontFamily: F.regular, color: '#888' },
  timerCount: { fontSize: rf(13), fontFamily: F.bold, color: '#C084FC' },
  resendButton: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    backgroundColor: 'rgba(192,132,252,0.12)', borderRadius: rs(12),
    paddingHorizontal: rp(16), paddingVertical: rp(8),
    borderWidth: rs(1), borderColor: 'rgba(192,132,252,0.3)',
  },
  resendText: { fontSize: rf(12), fontFamily: F.semibold, color: '#C084FC' },

  // ── Primary action button ──
  primaryBtn: {
    height: rs(54), backgroundColor: '#C084FC', borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center',
    marginTop: rp(8), marginBottom: rp(20),
    ...Platform.select({
      ios: { shadowColor: '#C084FC', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  primaryBtnText: { fontSize: rf(15), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },

  signinRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signinText: { fontSize: rf(13), fontFamily: F.regular, color: '#888' },
  signinLink: { fontSize: rf(13), fontFamily: F.bold, color: '#C084FC' },
});
