import React, { useState } from 'react';
import {
  TextInput, StyleSheet, Platform, View,
  TouchableOpacity, KeyboardAvoidingView, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowLeft, Eye, EyeOff } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

export default function LoginScreen({ onGoRegister, onGoForgotPassword, onLogin, onNeedVerification }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async () => {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      showToast('Please enter a valid email', 'error');
      return;
    }
    if (!password || password.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }
    setLoading(true);
    try {
      await login(email.trim().toLowerCase(), password);
      showToast('Welcome back!', 'success');
      onLogin();
    } catch (error) {
      const msg = error?.message || '';
      const lmsg = msg.toLowerCase();
      if (lmsg.includes('verify') || error?.requiresVerification) {
        showToast('Please verify your email first', 'warning');
        const userEmail = error?.data?.email || error?.email || email.trim().toLowerCase();
        setTimeout(() => onNeedVerification?.(userEmail), 1000);
      } else if (lmsg.includes('invalid') || lmsg.includes('incorrect')) {
        showToast('Incorrect email or password', 'error');
      } else {
        showToast(msg || 'Login failed', 'error');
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
            <TouchableOpacity activeOpacity={0.7} style={S.backBtn} onPress={onGoRegister}>
              <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
            </TouchableOpacity>
            <View style={S.headerIcons}>
              <View style={S.headerIconDot} />
              <View style={S.headerIconDot} />
            </View>
          </View>

          {/* Title */}
          <Text style={S.title}>Welcome Back!</Text>

          {/* Email */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Email Address</Text>
            <View style={S.inputBox}>
              <TextInput
                style={S.input}
                placeholder="Email Address"
                placeholderTextColor="#555"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                editable={!loading}
                selectionColor="#FF5C00"
              />
            </View>
          </View>

          {/* Password */}
          <View style={S.fieldWrap}>
            <Text style={S.fieldLabel}>Password</Text>
            <View style={S.inputBox}>
              <TextInput
                style={[S.input, { flex: 1 }]}
                placeholder="Password"
                placeholderTextColor="#555"
                value={password}
                onChangeText={setPassword}
                secureTextEntry={!showPassword}
                editable={!loading}
                selectionColor="#FF5C00"
              />
              <TouchableOpacity onPress={() => setShowPassword(!showPassword)} activeOpacity={0.7} style={S.eyeBtn}>
                {showPassword
                  ? <EyeOff size={rs(18)} color="#666" strokeWidth={2} />
                  : <Eye size={rs(18)} color="#666" strokeWidth={2} />}
              </TouchableOpacity>
            </View>
          </View>

          {/* Forgot password */}
          <TouchableOpacity onPress={onGoForgotPassword} activeOpacity={0.7} style={S.forgotWrap}>
            <Text style={S.forgotText}>Forgot Password</Text>
          </TouchableOpacity>

          {/* Login button */}
          <TouchableOpacity
            onPress={handleLogin}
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
                : <Text style={S.ctaText}>Login</Text>}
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
            <TouchableOpacity activeOpacity={0.7} style={S.socialBtn}>
              <Text style={S.socialBtnText}>G</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={S.socialBtn}>
              <Text style={S.socialBtnText}>f</Text>
            </TouchableOpacity>
            <TouchableOpacity activeOpacity={0.7} style={S.socialBtn}>
              <Text style={[S.socialBtnText, { color: '#E1306C' }]}>◎</Text>
            </TouchableOpacity>
          </View>

          {/* Sign up link */}
          <View style={[S.bottomRow, { paddingBottom: safeBottom + rp(28) }]}>
            <Text style={S.bottomText}>Don't have an account? </Text>
            <TouchableOpacity onPress={onGoRegister} activeOpacity={0.7}>
              <Text style={S.bottomLink}>Sign up</Text>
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
    marginBottom: rp(32),
    letterSpacing: -0.5,
  },

  // Fields
  fieldWrap: {
    marginBottom: rp(16),
  },
  fieldLabel: {
    fontSize: rf(12),
    fontFamily: F.medium,
    color: '#777',
    marginBottom: rp(8),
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

  // Forgot
  forgotWrap: {
    alignSelf: 'flex-end',
    marginBottom: rp(28),
    marginTop: rp(4),
  },
  forgotText: {
    fontSize: rf(13),
    fontFamily: F.medium,
    color: '#FF5C00',
  },

  // CTA
  ctaOuter: {
    borderRadius: rs(14),
    overflow: 'hidden',
    marginBottom: rp(28),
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
    marginBottom: rp(24),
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
    marginBottom: rp(36),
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
