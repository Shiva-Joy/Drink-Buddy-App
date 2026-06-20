import React, { useState, useMemo, useEffect, useCallback } from 'react';
import {
  TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Eye, EyeOff, Check } from '@tamagui/lucide-icons';
import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { F } from '../utils/fonts';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

// Required by expo-auth-session to properly close the browser on Android
WebBrowser.maybeCompleteAuthSession();

const GOOGLE_AUTH_URL = 'https://drink-buddy-b.onrender.com/api/auth/google/mobile';

// ── Password strength ──
function getPasswordStrength(pw) {
  if (!pw) return { score: 0, label: '', color: '#3A3A3A' };
  let score = 0;
  if (pw.length >= 8) score++;
  if (pw.length >= 12) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/[a-z]/.test(pw)) score++;
  if (/[0-9]/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  if (score <= 2) return { score, label: 'Weak', color: '#EF4444' };
  if (score <= 4) return { score, label: 'Fair', color: '#F59E0B' };
  return { score, label: 'Strong', color: '#10B981' };
}

function calcAge(dob) {
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  // Guard against JS Date overflow: "2000-06-31" silently becomes "2000-07-01"
  // so we verify the UTC components match what the user actually typed.
  const [year, month, day] = dob.split('-').map(Number);
  if (
    d.getUTCFullYear() !== year ||
    d.getUTCMonth() + 1 !== month ||
    d.getUTCDate() !== day
  ) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export default function RegisterScreen({ onGoLogin, onRegister, onNeedVerification }) {
  const { register, googleLogin } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');           // YYYY-MM-DD typed directly
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const pwStrength = useMemo(() => getPasswordStrength(password), [password]);
  const age = useMemo(() => calcAge(dob), [dob]);

  const clearErr = (key) => setFieldErrors(e => ({ ...e, [key]: undefined }));

  // ── Google Sign-In ──
  const handleGoogleCallback = useCallback(async (accessToken, refreshToken) => {
    setGoogleLoading(true);
    try {
      await googleLogin(accessToken, refreshToken);
      showToast('Welcome to DrinkBuddy!', 'success');
      onRegister();
    } catch (err) {
      showToast(err?.message || 'Google sign-in failed. Please try again.', 'error');
    } finally {
      setGoogleLoading(false);
    }
  }, [googleLogin, onRegister, showToast]);

  // Listen for deep-link callback (Android back-from-browser flow)
  useEffect(() => {
    const sub = Linking.addEventListener('url', ({ url }) => {
      const parsed = Linking.parse(url);
      const { accessToken, refreshToken } = parsed.queryParams || {};
      if (accessToken && refreshToken) {
        handleGoogleCallback(accessToken, refreshToken);
      }
    });
    return () => sub.remove();
  }, [handleGoogleCallback]);

  const handleGoogleSignIn = async () => {
    if (googleLoading || loading) return;
    try {
      setGoogleLoading(true);
      const redirectUri = Linking.createURL('auth/callback');
      const result = await WebBrowser.openAuthSessionAsync(GOOGLE_AUTH_URL, redirectUri);
      if (result.type === 'success' && result.url) {
        const parsed = Linking.parse(result.url);
        const { accessToken, refreshToken } = parsed.queryParams || {};
        if (accessToken && refreshToken) {
          await handleGoogleCallback(accessToken, refreshToken);
          return; // handleGoogleCallback sets loading=false
        }
      }
      // Dismissed or no tokens
      setGoogleLoading(false);
    } catch (err) {
      showToast('Google sign-in failed. Please try again.', 'error');
      setGoogleLoading(false);
    }
  };

  // Real-time name validation — fires on every keystroke
  const validateNameInline = (text) => {
    const nameOnlyLetters = /^[A-Za-z'-]+$/;
    const parts = text.trim().split(/\s+/);
    if (!text.trim()) { clearErr('fullName'); return; }
    if (parts.length >= 1 && parts[0] && !nameOnlyLetters.test(parts[0])) {
      setFieldErrors(e => ({ ...e, fullName: 'First name must contain letters only' }));
    } else if (parts.length >= 2 && !nameOnlyLetters.test(parts.slice(1).join(''))) {
      setFieldErrors(e => ({ ...e, fullName: 'Last name must contain letters only' }));
    } else {
      clearErr('fullName');
    }
  };

  const validate = () => {
    const errors = {};
    const nameParts = fullName.trim().split(/\s+/);
    const nameOnlyLetters = /^[A-Za-z'-]+$/;
    if (!fullName.trim() || nameParts.length < 2) {
      errors.fullName = 'Enter first and last name';
    } else if (!nameOnlyLetters.test(nameParts[0])) {
      errors.fullName = 'First name must contain letters only';
    } else if (!nameOnlyLetters.test(nameParts.slice(1).join(''))) {
      errors.fullName = 'Last name must contain letters only';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Invalid email';
    if (!password || password.length < 8) errors.password = 'Min 8 characters';
    else if (password.length > 64) errors.password = 'Max 64 characters allowed';
    else if (!/[A-Z]/.test(password)) errors.password = 'Need uppercase letter';
    else if (!/[0-9]/.test(password)) errors.password = 'Need a number';
    if (!confirmPassword) errors.confirmPassword = 'Required';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (!dob) errors.dob = 'Required (YYYY-MM-DD)';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) errors.dob = 'Format: YYYY-MM-DD';
    else if (age === null || isNaN(age)) errors.dob = 'Invalid date — day does not exist in this month';
    else if (age < 21) errors.dob = 'Must be 21+';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegister = async () => {
    if (!validate()) {
      showToast('Please fix the errors above', 'error');
      return;
    }
    setLoading(true);
    try {
      const nameParts = fullName.trim().split(/\s+/);
      const firstName = nameParts[0];
      const lastName = nameParts.slice(1).join(' ');
      const data = await register({
        firstName,
        lastName,
        email: email.trim().toLowerCase(),
        password,
        dateOfBirth: dob,
      });
      if (data.requiresVerification) {
        if (data.fallbackOtp) {
          showToast('Email delivery unavailable — your code is shown on the next screen', 'info');
        } else {
          showToast('Check your email for the verification code', 'success');
        }
        onNeedVerification?.(email.trim().toLowerCase(), data.fallbackOtp);
      } else {
        showToast('Welcome to DrinkBuddy!', 'success');
        onRegister();
      }
    } catch (err) {
      const msg = (err?.message || '').toLowerCase();
      if (msg.includes('exist') || msg.includes('duplicate') || msg.includes('already')) {
        setFieldErrors({ email: 'Already registered' });
        showToast('Email already registered', 'error');
      } else {
        showToast(err?.message || 'Registration failed. Please try again.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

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
            <TouchableOpacity activeOpacity={0.7} style={S.backBtn} onPress={onGoLogin}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={S.headerIcons}>
              <View style={S.headerIconDot} />
              <View style={S.headerIconDot} />
            </View>
          </View>

          {/* Title */}
          <Text style={S.title}>Create Account</Text>

          {/* Full Name */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Full Name</Text>
            <View style={[S.inputBox, fieldErrors.fullName && S.inputBoxError]}>
              <TextInput
                style={S.input}
                placeholder="Full Name"
                placeholderTextColor="#555"
                value={fullName}
                onChangeText={t => { setFullName(t); validateNameInline(t); }}
                autoCapitalize="words"
                editable={!loading}
                selectionColor="#FF5C00"
              />
            </View>
            {fieldErrors.fullName ? <Text style={S.errText}>{fieldErrors.fullName}</Text> : null}
          </View>

          {/* Email */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Email Address</Text>
            <View style={[S.inputBox, fieldErrors.email && S.inputBoxError]}>
              <TextInput
                style={S.input}
                placeholder="Email Address"
                placeholderTextColor="#555"
                value={email}
                onChangeText={t => { setEmail(t); clearErr('email'); }}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                selectionColor="#FF5C00"
              />
              {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !fieldErrors.email
                ? <Check size={rs(15)} color="#10B981" />
                : null}
            </View>
            {fieldErrors.email ? <Text style={S.errText}>{fieldErrors.email}</Text> : null}
          </View>

          {/* Password */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Password</Text>
            <View style={[S.inputBox, fieldErrors.password && S.inputBoxError]}>
              <TextInput
                style={[S.input, { flex: 1 }]}
                placeholder="Password"
                placeholderTextColor="#555"
                value={password}
                onChangeText={t => {
                  setPassword(t);
                  if (t.length > 64) {
                    setFieldErrors(e => ({ ...e, password: 'Max 64 characters allowed' }));
                  } else {
                    clearErr('password');
                  }
                }}
                secureTextEntry={!showPw}
                maxLength={64}
                editable={!loading}
                selectionColor="#FF5C00"
              />
              <TouchableOpacity onPress={() => setShowPw(!showPw)} activeOpacity={0.7} style={S.eyeBtn}>
                {showPw
                  ? <EyeOff size={rs(18)} color="#666" strokeWidth={2} />
                  : <Eye size={rs(18)} color="#666" strokeWidth={2} />}
              </TouchableOpacity>
            </View>
            {password ? (
              <View style={S.strengthRow}>
                <View style={S.strengthBg}>
                  <View style={[S.strengthFill, { width: `${(pwStrength.score / 6) * 100}%`, backgroundColor: pwStrength.color }]} />
                </View>
                <Text style={[S.strengthLabel, { color: pwStrength.color }]}>{pwStrength.label}</Text>
              </View>
            ) : null}
            {fieldErrors.password ? <Text style={S.errText}>{fieldErrors.password}</Text> : null}
          </View>

          {/* Confirm Password */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Confirm Password</Text>
            <View style={[S.inputBox, fieldErrors.confirmPassword && S.inputBoxError]}>
              <TextInput
                style={[S.input, { flex: 1 }]}
                placeholder="Confirm Password"
                placeholderTextColor="#555"
                value={confirmPassword}
                onChangeText={t => { setConfirmPassword(t); clearErr('confirmPassword'); }}
                secureTextEntry={!showConfirmPw}
                maxLength={64}
                editable={!loading}
                selectionColor="#FF5C00"
              />
              <TouchableOpacity onPress={() => setShowConfirmPw(!showConfirmPw)} activeOpacity={0.7} style={S.eyeBtn}>
                {showConfirmPw
                  ? <EyeOff size={rs(18)} color="#666" strokeWidth={2} />
                  : <Eye size={rs(18)} color="#666" strokeWidth={2} />}
              </TouchableOpacity>
              {confirmPassword && password === confirmPassword && !fieldErrors.confirmPassword
                ? <Check size={rs(15)} color="#10B981" style={{ marginLeft: rp(6) }} />
                : null}
            </View>
            {fieldErrors.confirmPassword ? <Text style={S.errText}>{fieldErrors.confirmPassword}</Text> : null}
          </View>

          {/* Date of Birth */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Date of Birth (Must be 21+)</Text>
            <View style={[S.inputBox, fieldErrors.dob && S.inputBoxError]}>
              <TextInput
                style={S.input}
                placeholder="YYYY-MM-DD"
                placeholderTextColor="#555"
                value={dob}
                onChangeText={t => {
                  setDob(t);
                  if (t.length === 10) {
                    // Full date typed — validate immediately
                    if (!/^\d{4}-\d{2}-\d{2}$/.test(t)) {
                      setFieldErrors(e => ({ ...e, dob: 'Format: YYYY-MM-DD' }));
                    } else {
                      const computedAge = calcAge(t);
                      if (computedAge === null || isNaN(computedAge)) {
                        setFieldErrors(e => ({ ...e, dob: 'Invalid date — day does not exist in this month' }));
                      } else if (computedAge < 21) {
                        setFieldErrors(e => ({ ...e, dob: 'Must be 21+' }));
                      } else {
                        clearErr('dob');
                      }
                    }
                  } else {
                    clearErr('dob');
                  }
                }}
                keyboardType="numbers-and-punctuation"
                maxLength={10}
                editable={!loading}
                selectionColor="#FF5C00"
              />
              {age !== null && age >= 21 && !fieldErrors.dob
                ? <Check size={rs(15)} color="#10B981" />
                : null}
            </View>
            {fieldErrors.dob
              ? <Text style={S.errText}>{fieldErrors.dob}</Text>
              : <Text style={S.hintText}>e.g. 1995-06-15</Text>}
          </View>

          {/* Sign Up button */}
          <TouchableOpacity
            onPress={handleRegister}
            activeOpacity={0.88}
            disabled={loading}
            style={S.ctaOuter}
          >
            <LinearGradient
              colors={['#FF5C00', '#FF3D00']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
              style={S.ctaGradient}
            >
              {loading
                ? <Spinner size="small" color="#FFFFFF" />
                : <Text style={S.ctaText}>Sign Up</Text>}
            </LinearGradient>
          </TouchableOpacity>

          {/* Divider */}
          <View style={S.dividerRow}>
            <View style={S.dividerLine} />
            <Text style={S.dividerLabel}>Or continue with</Text>
            <View style={S.dividerLine} />
          </View>

          {/* Social buttons */}
          <View style={S.socialRow}>
            {/* Google */}
            <TouchableOpacity
              activeOpacity={0.7}
              style={S.socialBtn}
              onPress={handleGoogleSignIn}
              disabled={googleLoading || loading}
            >
              {googleLoading ? (
                <Spinner size="small" color="#FF5C00" />
              ) : (
                <Text style={[S.socialBtnText, { color: '#EA4335', fontSize: rf(16) }]}>G</Text>
              )}
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={S.socialBtn}>
              <Text style={S.socialBtnText}>f</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={S.socialBtn}>
              <Text style={[S.socialBtnText, { color: '#E1306C' }]}>◎</Text>
            </TouchableOpacity>
          </View>

          {/* Sign in link */}
          <View style={[S.bottomRow, { paddingBottom: safeBottom + rp(28) }]}>
            <Text style={S.bottomText}>Already have an account? </Text>
            <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7}>
              <Text style={S.bottomLink}>Sign in</Text>
            </TouchableOpacity>
          </View>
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
    marginBottom: rp(32),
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
    marginBottom: rp(28),
    letterSpacing: -0.5,
  },

  // Fields
  fieldWrap: {
    marginBottom: rp(14),
  },
  fieldLabel: {
    fontSize: rf(12),
    fontFamily: F.medium,
    color: '#777',
    marginBottom: rp(7),
    letterSpacing: 0.3,
  },
  inputBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#1A1A1A',
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: '#282828',
    paddingHorizontal: rp(16),
    height: rs(52),
  },
  inputBoxError: {
    borderColor: '#EF4444',
  },
  input: {
    flex: 1,
    fontSize: rf(15),
    fontFamily: F.regular,
    color: '#FFFFFF',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeBtn: {
    paddingLeft: rp(10),
    paddingVertical: rp(6),
  },
  errText: {
    fontSize: rf(11),
    fontFamily: F.medium,
    color: '#EF4444',
    marginTop: rp(5),
    marginLeft: rp(4),
  },
  hintText: {
    fontSize: rf(11),
    fontFamily: F.regular,
    color: '#444',
    marginTop: rp(5),
    marginLeft: rp(4),
  },

  // Strength bar
  strengthRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rp(7),
    gap: rp(8),
  },
  strengthBg: {
    flex: 1,
    height: rs(3),
    backgroundColor: '#222',
    borderRadius: rs(2),
    overflow: 'hidden',
  },
  strengthFill: {
    height: '100%',
    borderRadius: rs(2),
  },
  strengthLabel: {
    fontSize: rf(10),
    fontFamily: F.semibold,
    minWidth: rs(44),
    textAlign: 'right',
  },

  // CTA
  ctaOuter: {
    borderRadius: rs(14),
    overflow: 'hidden',
    marginTop: rp(8),
    marginBottom: rp(26),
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

  // Divider
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginBottom: rp(22),
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: '#242424',
  },
  dividerLabel: {
    fontSize: rf(12),
    fontFamily: F.regular,
    color: '#555',
  },

  // Social
  socialRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: rp(16),
    marginBottom: rp(30),
  },
  socialBtn: {
    width: rs(52), height: rs(52), borderRadius: rs(26),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  socialBtnText: {
    fontSize: rf(17),
    fontFamily: F.bold,
    color: '#FFFFFF',
  },

  // Bottom
  bottomRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bottomText: {
    fontSize: rf(14),
    fontFamily: F.regular,
    color: '#666',
  },
  bottomLink: {
    fontSize: rf(14),
    fontFamily: F.bold,
    color: '#FF5C00',
  },
});
