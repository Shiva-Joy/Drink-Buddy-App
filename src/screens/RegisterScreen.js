import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Animated, TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { Eye, EyeOff, Mail, Lock, User, Calendar, Check } from '@tamagui/lucide-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { F } from '../utils/fonts';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

// ── Password strength checker ──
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

// ── Age calculator ──
function calcAge(dob) {
  const d = new Date(dob);
  if (isNaN(d.getTime())) return null;
  const now = new Date();
  let age = now.getFullYear() - d.getFullYear();
  const m = now.getMonth() - d.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < d.getDate())) age--;
  return age;
}

export default function RegisterScreen({ onGoLogin, onRegister, onNeedVerification }) {
  const { register } = useAuth();
  const { showToast } = useToast();

  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [dob, setDob] = useState('');
  const [datePickerDate, setDatePickerDate] = useState(new Date(1990, 0, 1)); // Default to 1990
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showPw, setShowPw] = useState(false);
  const [showConfirmPw, setShowConfirmPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 700, useNativeDriver: true }),
      Animated.spring(slideAnim, { toValue: 0, tension: 30, friction: 8, useNativeDriver: true }),
    ]).start();
  }, []);

  // Handle date change from picker
  const onDateChange = (event, selectedDate) => {
    if (Platform.OS === 'android') {
      setShowDatePicker(false);
    }
    
    if (event.type === 'set' && selectedDate) {
      setDatePickerDate(selectedDate);
      const year = selectedDate.getFullYear();
      const month = String(selectedDate.getMonth() + 1).padStart(2, '0');
      const day = String(selectedDate.getDate()).padStart(2, '0');
      const formatted = `${year}-${month}-${day}`;
      setDob(formatted);
      if (fieldErrors.dob) setFieldErrors(e => ({ ...e, dob: undefined }));
    } else if (event.type === 'dismissed') {
      setShowDatePicker(false);
    }
  };

  // ── Format date for display ──
  const formatDateDisplay = (dateStr) => {
    if (!dateStr) return '';
    const [year, month, day] = dateStr.split('-');
    if (!year || !month || !day) return dateStr;
    const date = new Date(year, month - 1, day);
    return date.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
  };

  const pwStrength = useMemo(() => getPasswordStrength(password), [password]);
  const age = useMemo(() => calcAge(dob), [dob]);

  const validate = () => {
    const errors = {};
    if (!firstName.trim()) errors.firstName = 'Required';
    else if (firstName.trim().length < 2) errors.firstName = 'Too short';
    if (!lastName.trim()) errors.lastName = 'Required';
    else if (lastName.trim().length < 2) errors.lastName = 'Too short';
    if (!email.trim()) errors.email = 'Required';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Invalid email';
    if (!password) errors.password = 'Required';
    else if (password.length < 8) errors.password = 'Min 8 characters';
    else if (!/[A-Z]/.test(password)) errors.password = 'Need uppercase letter';
    else if (!/[a-z]/.test(password)) errors.password = 'Need lowercase letter';
    else if (!/[0-9]/.test(password)) errors.password = 'Need a number';
    if (!confirmPassword) errors.confirmPassword = 'Required';
    else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match';
    if (!dob) errors.dob = 'Required';
    else if (!/^\d{4}-\d{2}-\d{2}$/.test(dob)) errors.dob = 'Use YYYY-MM-DD';
    else if (age === null || isNaN(age)) errors.dob = 'Invalid date';
    else if (age < 21) errors.dob = 'Must be 21+';
    else if (age > 120) errors.dob = 'Invalid age';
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
      const data = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        dateOfBirth: dob,
      });

      if (data.requiresVerification) {
        if (data.fallbackOtp) {
          // Email delivery is unavailable — pass the OTP through so the verify screen can show it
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
      } else if (msg.includes('valid')) {
        showToast(err.message, 'error');
      } else {
        showToast(err?.message || 'Registration failed. Please try again.', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  // ── Reusable input field ──
  const Field = ({ label, icon, value, onChangeText, error, ...rest }) => (
    <View style={S.inputGroup}>
      <Text style={S.inputLabel}>{label}</Text>
      <View style={[S.inputWrapper, error && S.inputWrapperError]}>
        {icon}
        <TextInput
          style={S.input}
          value={value}
          onChangeText={(t) => { onChangeText(t); if (error) setFieldErrors(e => ({ ...e, [rest.errKey]: undefined })); }}
          editable={!loading}
          selectionColor="#FF9F43"
          placeholderTextColor="#4A4A4A"
          {...rest}
        />
      </View>
      {error ? <Text style={S.errorText}>{error}</Text> : null}
    </View>
  );

  return (
    <View style={S.root}>
      <LiquidWave height={hp(30)} color1="#FF9F43" color2="#FF8C1A" waveColor="#1A1A1A" />

      <View style={S.patternOverlay}>
        <View style={[S.patternShape, { top: hp(8), left: '15%' }]} />
        <View style={[S.patternShape, { top: hp(16), right: '20%' }]} />
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
        <ScrollView contentContainerStyle={S.scrollContent} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} bounces={false}>
          <Animated.View style={[S.contentSection, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            <Text style={S.contentTitle}>Create account</Text>
            <Text style={S.contentSubtitle}>Join DrinkBuddy and track your sessions</Text>
            <View style={S.titleUnderline} />

            {/* Name row */}
            <View style={S.nameRow}>
              <View style={[{ flex: 1, marginRight: rp(12) }]}>
                <Text style={S.inputLabel}>First Name</Text>
                <View style={[S.inputWrapper, fieldErrors.firstName && S.inputWrapperError]}>
                  <User size={rs(18)} color="#999" style={S.inputIcon} />
                  <TextInput
                    style={S.input}
                    placeholder="John"
                    placeholderTextColor="#4A4A4A"
                    value={firstName}
                    onChangeText={(t) => { setFirstName(t); if (fieldErrors.firstName) setFieldErrors(e => ({ ...e, firstName: undefined })); }}
                    editable={!loading}
                    autoCapitalize="words"
                    selectionColor="#FF9F43"
                  />
                </View>
                {fieldErrors.firstName ? <Text style={S.errorText}>{fieldErrors.firstName}</Text> : null}
              </View>
              <View style={[{ flex: 1 }]}>
                <Text style={S.inputLabel}>Last Name</Text>
                <View style={[S.inputWrapper, fieldErrors.lastName && S.inputWrapperError]}>
                  <User size={rs(18)} color="#999" style={S.inputIcon} />
                  <TextInput
                    style={S.input}
                    placeholder="Doe"
                    placeholderTextColor="#4A4A4A"
                    value={lastName}
                    onChangeText={(t) => { setLastName(t); if (fieldErrors.lastName) setFieldErrors(e => ({ ...e, lastName: undefined })); }}
                    editable={!loading}
                    autoCapitalize="words"
                    selectionColor="#FF9F43"
                  />
                </View>
                {fieldErrors.lastName ? <Text style={S.errorText}>{fieldErrors.lastName}</Text> : null}
              </View>
            </View>

            {/* Email */}
            <View style={S.inputGroup}>
              <Text style={S.inputLabel}>Email</Text>
              <View style={[S.inputWrapper, fieldErrors.email && S.inputWrapperError]}>
                <Mail size={rs(18)} color="#999" style={S.inputIcon} />
                <TextInput
                  style={S.input}
                  placeholder="your@email.com"
                  placeholderTextColor="#4A4A4A"
                  value={email}
                  onChangeText={(t) => { setEmail(t); if (fieldErrors.email) setFieldErrors(e => ({ ...e, email: undefined })); }}
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!loading}
                  selectionColor="#FF9F43"
                />
                {email && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) && !fieldErrors.email ? (
                  <Check size={rs(16)} color="#10B981" />
                ) : null}
              </View>
              {fieldErrors.email ? <Text style={S.errorText}>{fieldErrors.email}</Text> : null}
            </View>

            {/* Password */}
            <View style={S.inputGroup}>
              <Text style={S.inputLabel}>Password</Text>
              <View style={[S.inputWrapper, fieldErrors.password && S.inputWrapperError]}>
                <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                <TextInput
                  style={S.input}
                  placeholder="At least 8 characters"
                  placeholderTextColor="#4A4A4A"
                  value={password}
                  onChangeText={(t) => { setPassword(t); if (fieldErrors.password) setFieldErrors(e => ({ ...e, password: undefined })); }}
                  secureTextEntry={!showPw}
                  editable={!loading}
                  selectionColor="#FF9F43"
                />
                <TouchableOpacity onPress={() => setShowPw(!showPw)} style={S.eyeButton} activeOpacity={0.7}>
                  {showPw ? <EyeOff size={rs(18)} color="#999" /> : <Eye size={rs(18)} color="#999" />}
                </TouchableOpacity>
              </View>
              {/* Strength bar */}
              {password ? (
                <View style={S.strengthRow}>
                  <View style={S.strengthBarBg}>
                    <View style={[S.strengthBarFill, { width: `${(pwStrength.score / 6) * 100}%`, backgroundColor: pwStrength.color }]} />
                  </View>
                  <Text style={[S.strengthLabel, { color: pwStrength.color }]}>{pwStrength.label}</Text>
                </View>
              ) : null}
              {fieldErrors.password ? <Text style={S.errorText}>{fieldErrors.password}</Text> : null}
            </View>

            {/* Confirm Password */}
            <View style={S.inputGroup}>
              <Text style={S.inputLabel}>Confirm Password</Text>
              <View style={[S.inputWrapper, fieldErrors.confirmPassword && S.inputWrapperError]}>
                <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                <TextInput
                  style={S.input}
                  placeholder="Re-enter your password"
                  placeholderTextColor="#4A4A4A"
                  value={confirmPassword}
                  onChangeText={(t) => { setConfirmPassword(t); if (fieldErrors.confirmPassword) setFieldErrors(e => ({ ...e, confirmPassword: undefined })); }}
                  secureTextEntry={!showConfirmPw}
                  editable={!loading}
                  selectionColor="#FF9F43"
                />
                <TouchableOpacity onPress={() => setShowConfirmPw(!showConfirmPw)} style={S.eyeButton} activeOpacity={0.7}>
                  {showConfirmPw ? <EyeOff size={rs(18)} color="#999" /> : <Eye size={rs(18)} color="#999" />}
                </TouchableOpacity>
                {confirmPassword && password === confirmPassword && !fieldErrors.confirmPassword ? (
                  <Check size={rs(16)} color="#10B981" style={{ marginLeft: rp(4) }} />
                ) : null}
              </View>
              {fieldErrors.confirmPassword ? <Text style={S.errorText}>{fieldErrors.confirmPassword}</Text> : null}
            </View>

            {/* Date of Birth - Native Picker */}
            <View style={S.inputGroup}>
              <Text style={S.inputLabel}>Date of Birth (Must be 21+)</Text>
              
              <TouchableOpacity 
                onPress={() => setShowDatePicker(true)} 
                activeOpacity={0.7}
                disabled={loading}
              >
                <View style={[S.inputWrapper, fieldErrors.dob && S.inputWrapperError]}>
                  <Calendar size={rs(18)} color="#FF9F43" style={S.inputIcon} />
                  <View style={{ flex: 1 }}>
                    {dob ? (
                      <Text style={S.dateText}>{formatDateDisplay(dob)}</Text>
                    ) : (
                      <Text style={S.datePlaceholder}>Select your date of birth</Text>
                    )}
                  </View>
                  {age !== null && age >= 21 && age <= 120 && !fieldErrors.dob ? (
                    <View style={S.ageChip}>
                      <Check size={rs(12)} color="#10B981" />
                      <Text style={S.ageChipText}>{age}</Text>
                    </View>
                  ) : null}
                </View>
              </TouchableOpacity>

              {fieldErrors.dob ? <Text style={S.errorText}>{fieldErrors.dob}</Text> : (
                <Text style={S.helperText}>Tap to select your date of birth</Text>
              )}
              
              {/* Native Date Picker */}
              {showDatePicker && (
                <DateTimePicker
                  value={datePickerDate}
                  mode="date"
                  display={Platform.OS === 'ios' ? 'spinner' : 'default'}
                  onChange={onDateChange}
                  maximumDate={new Date()}
                  minimumDate={new Date(1920, 0, 1)}
                  textColor="#FFFFFF"
                  themeVariant="dark"
                />
              )}
            </View>

            {/* Submit */}
            <TouchableOpacity onPress={handleRegister} activeOpacity={0.85} disabled={loading} style={[S.submitBtn, loading && { opacity: 0.7 }]}>
              {loading ? <Spinner size="small" color="#FFFFFF" /> : <Text style={S.submitBtnText}>Create Account</Text>}
            </TouchableOpacity>

            {/* Sign in link */}
            <View style={S.signinRow}>
              <Text style={S.signinText}>Already have an account? </Text>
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
  root: { flex: 1, backgroundColor: '#1A1A1A' },
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(30) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: { backgroundColor: '#1A1A1A', borderTopLeftRadius: rs(32), borderTopRightRadius: rs(32), paddingTop: rp(36), paddingHorizontal: rp(28), paddingBottom: safeBottom + rp(30), minHeight: hp(72) },
  contentTitle: { fontSize: rf(28), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(6) },
  contentSubtitle: { fontSize: rf(13), fontFamily: F.regular, color: '#888', marginBottom: rp(10) },
  titleUnderline: { width: rs(40), height: rs(3), backgroundColor: '#FF9F43', borderRadius: rs(2), marginBottom: rp(24) },

  nameRow: { flexDirection: 'row', marginBottom: rp(18) },
  inputGroup: { marginBottom: rp(18) },
  inputLabel: { fontSize: rf(13), fontFamily: F.medium, color: '#999', marginBottom: rp(8) },
  inputWrapper: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: '#2A2A2A',
    borderRadius: rs(12), borderWidth: rs(1.5), borderColor: '#3A3A3A',
    paddingHorizontal: rp(14), height: rs(52),
  },
  inputWrapperError: { borderColor: '#EF4444' },
  inputIcon: { marginRight: rp(10) },
  input: {
    flex: 1, fontSize: rf(15), fontFamily: F.regular, color: '#FFFFFF',
    paddingVertical: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeButton: { padding: rp(6) },
  errorText: { fontSize: rf(11), fontFamily: F.medium, color: '#EF4444', marginTop: rp(5), marginLeft: rp(4) },

  strengthRow: { flexDirection: 'row', alignItems: 'center', marginTop: rp(8), gap: rp(8) },
  strengthBarBg: { flex: 1, height: rs(4), backgroundColor: '#2A2A2A', borderRadius: rs(2), overflow: 'hidden' },
  strengthBarFill: { height: '100%', borderRadius: rs(2) },
  strengthLabel: { fontSize: rf(11), fontFamily: F.semibold, minWidth: rs(48), textAlign: 'right' },

  helperText: { fontSize: rf(11), fontFamily: F.regular, color: '#666', marginTop: rp(5), marginLeft: rp(4) },

  // Date Input
  dateText: {
    fontSize: rf(15),
    fontFamily: F.semibold,
    color: '#FFFFFF',
  },
  datePlaceholder: {
    fontSize: rf(14),
    fontFamily: F.regular,
    color: '#666',
  },
  ageChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
    backgroundColor: 'rgba(16,185,129,0.15)',
    paddingHorizontal: rp(8),
    paddingVertical: rp(4),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(16,185,129,0.3)',
  },
  ageChipText: {
    fontSize: rf(12),
    fontFamily: F.bold,
    color: '#10B981',
  },

  submitBtn: {
    height: rs(56), backgroundColor: '#FF9F43', borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center', marginTop: rp(8), marginBottom: rp(20),
    ...Platform.select({
      ios: { shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 },
      android: { elevation: 4 },
    }),
  },
  submitBtnText: { fontSize: rf(16), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },

  signinRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signinText: { fontSize: rf(14), fontFamily: F.regular, color: '#999' },
  signinLink: { fontSize: rf(14), fontFamily: F.bold, color: '#FF9F43' },
});
