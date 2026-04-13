import React, { useState, useRef } from 'react';
import {
  Animated,
  TextInput,
  StyleSheet,
  Platform,
  View,
  TouchableOpacity,
  KeyboardAvoidingView,
  ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { Eye, EyeOff, Mail, Lock, User, Calendar } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

export default function RegisterScreen({ onGoLogin, onRegister, onNeedVerification }) {
  const { register } = useAuth();
  const { showToast } = useToast();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [dateOfBirth, setDateOfBirth] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

  React.useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 800,
        useNativeDriver: true,
      }),
      Animated.spring(slideAnim, {
        toValue: 0,
        tension: 30,
        friction: 8,
        useNativeDriver: true,
      }),
    ]).start();
  }, []);

  const handleRegister = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      showToast('Please enter your full name', 'error');
      return;
    }
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      showToast('Please enter a valid email', 'error');
      return;
    }
    if (!password || password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    if (!dateOfBirth.trim()) {
      showToast('Please enter your date of birth', 'error');
      return;
    }

    const dob = new Date(dateOfBirth);
    if (isNaN(dob.getTime())) {
      showToast('Invalid date format. Use YYYY-MM-DD', 'error');
      return;
    }

    const age = Math.floor((Date.now() - dob.getTime()) / (365.25 * 24 * 60 * 60 * 1000));
    if (age < 21) {
      showToast('You must be 21 or older', 'error');
      return;
    }

    setLoading(true);
    try {
      const data = await register({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        email: email.trim().toLowerCase(),
        password,
        dateOfBirth,
      });

      if (data.requiresVerification) {
        showToast('Check your email for verification code!', 'success');
        onNeedVerification?.(email.trim().toLowerCase());
      } else {
        showToast('Welcome to DrinkBuddy!', 'success');
        onRegister();
      }
    } catch (error) {
      const msg = error?.message || '';
      const lmsg = msg.toLowerCase();
      
      if (lmsg.includes('exist') || lmsg.includes('duplicate')) {
        showToast('Email already registered', 'error');
      } else {
        showToast(msg || 'Registration failed', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={S.root}>
      <LiquidWave height={hp(35)} color1="#FF9F43" color2="#FF8C1A" waveColor="#1A1A1A" />

      <View style={S.patternOverlay}>
        <View style={[S.patternShape, { top: hp(10), left: '15%' }]} />
        <View style={[S.patternShape, { top: hp(20), right: '20%' }]} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={S.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
          bounces={false}
        >
          <Animated.View
            style={[
              S.contentSection,
              {
                opacity: fadeAnim,
                transform: [{ translateY: slideAnim }],
              },
            ]}
          >
              <Text style={S.contentTitle}>Sign up</Text>
              <View style={S.titleUnderline} />

              <View style={S.nameRow}>
                <View style={[S.inputGroup, { flex: 1, marginRight: rp(12) }]}>
                  <Text style={S.inputLabel}>First Name</Text>
                  <View style={S.inputWrapper}>
                    <User size={rs(18)} color="#999" style={S.inputIcon} />
                    <TextInput
                      style={S.input}
                      placeholder="John"
                      placeholderTextColor="#CCC"
                      value={firstName}
                      onChangeText={setFirstName}
                      editable={!loading}
                      selectionColor="#FF9F43"
                    />
                  </View>
                </View>

                <View style={[S.inputGroup, { flex: 1 }]}>
                  <Text style={S.inputLabel}>Last Name</Text>
                  <View style={S.inputWrapper}>
                    <User size={rs(18)} color="#999" style={S.inputIcon} />
                    <TextInput
                      style={S.input}
                      placeholder="Doe"
                      placeholderTextColor="#CCC"
                      value={lastName}
                      onChangeText={setLastName}
                      editable={!loading}
                      selectionColor="#FF9F43"
                    />
                  </View>
                </View>
              </View>

              <View style={S.inputGroup}>
                <Text style={S.inputLabel}>Email</Text>
                <View style={S.inputWrapper}>
                  <Mail size={rs(18)} color="#999" style={S.inputIcon} />
                  <TextInput
                    style={S.input}
                    placeholder="your@email.com"
                    placeholderTextColor="#CCC"
                    value={email}
                    onChangeText={setEmail}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                    selectionColor="#FF9F43"
                  />
                </View>
              </View>

              <View style={S.inputGroup}>
                <Text style={S.inputLabel}>Password</Text>
                <View style={S.inputWrapper}>
                  <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                  <TextInput
                    style={S.input}
                    placeholder="min 6 characters"
                    placeholderTextColor="#CCC"
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry={!showPassword}
                    editable={!loading}
                    selectionColor="#FF9F43"
                  />
                  <TouchableOpacity
                    onPress={() => setShowPassword(!showPassword)}
                    style={S.eyeButton}
                    activeOpacity={0.7}
                  >
                    {showPassword ? (
                      <EyeOff size={rs(18)} color="#999" />
                    ) : (
                      <Eye size={rs(18)} color="#999" />
                    )}
                  </TouchableOpacity>
                </View>
              </View>

              <View style={S.inputGroup}>
                <Text style={S.inputLabel}>Date of Birth (21+)</Text>
                <View style={S.inputWrapper}>
                  <Calendar size={rs(18)} color="#999" style={S.inputIcon} />
                  <TextInput
                    style={S.input}
                    placeholder="YYYY-MM-DD"
                    placeholderTextColor="#CCC"
                    value={dateOfBirth}
                    onChangeText={setDateOfBirth}
                    keyboardType="numbers-and-punctuation"
                    editable={!loading}
                    selectionColor="#FF9F43"
                  />
                </View>
              </View>

              <TouchableOpacity
                onPress={handleRegister}
                activeOpacity={0.85}
                disabled={loading}
                style={S.loginButton}
              >
                {loading ? (
                  <Spinner size="small" color="#FFFFFF" />
                ) : (
                  <Text style={S.loginButtonText}>Create Account</Text>
                )}
              </TouchableOpacity>

              <View style={S.signupRow}>
                <Text style={S.signupText}>Already have an Account? </Text>
                <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7}>
                  <Text style={S.signupLink}>Sign in</Text>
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
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(35) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: { backgroundColor: '#1A1A1A', borderTopLeftRadius: rs(32), borderTopRightRadius: rs(32), paddingTop: rp(40), paddingHorizontal: rp(28), paddingBottom: safeBottom + rp(30), minHeight: hp(70) },
  contentTitle: { fontSize: rf(32), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8) },
  titleUnderline: { width: rs(50), height: rs(3), backgroundColor: '#FF9F43', borderRadius: rs(2), marginBottom: rp(28) },
  nameRow: { flexDirection: 'row', marginBottom: 0 },
  inputGroup: { marginBottom: rp(18) },
  inputLabel: { fontSize: rf(14), fontFamily: F.medium, color: '#999', marginBottom: rp(10) },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2A2A2A', borderRadius: rs(12), borderWidth: rs(1), borderColor: '#3A3A3A', paddingHorizontal: rp(16), height: rs(52) },
  inputIcon: { marginRight: rp(12) },
  input: { flex: 1, fontSize: rf(15), fontFamily: F.regular, color: '#FFFFFF', paddingVertical: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) },
  eyeButton: { padding: rp(8) },
  loginButton: { height: rs(56), backgroundColor: '#FF9F43', borderRadius: rs(16), alignItems: 'center', justifyContent: 'center', marginTop: rp(12), marginBottom: rp(24), ...Platform.select({ ios: { shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  loginButtonText: { fontSize: rf(16), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },
  signupRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signupText: { fontSize: rf(14), fontFamily: F.regular, color: '#999' },
  signupLink: { fontSize: rf(14), fontFamily: F.bold, color: '#FF9F43' },
});
