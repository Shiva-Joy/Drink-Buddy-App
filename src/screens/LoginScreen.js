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
import { Eye, EyeOff, Mail, Lock } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

export default function LoginScreen({ onGoRegister, onGoForgotPassword, onLogin, onNeedVerification }) {
  const { login } = useAuth();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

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
      {/* Liquid Wave Background */}
      <LiquidWave height={hp(45)} color1="#FF9F43" color2="#FF8C1A" waveColor="#1A1A1A" />

      {/* Decorative patterns */}
      <View style={S.patternOverlay}>
        <View style={[S.patternShape, { top: hp(10), left: '15%' }]} />
        <View style={[S.patternShape, { top: hp(20), right: '20%' }]} />
        <View style={[S.patternShape, { top: hp(30), left: '70%' }]} />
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
          {/* Content Section - No Card, Direct on White Background */}
          <Animated.View
            style={[
              S.contentSection,
              { opacity: fadeAnim },
            ]}
          >
            <Text style={S.contentTitle}>Sign in</Text>
            <View style={S.titleUnderline} />

            {/* Email Input */}
            <View style={S.inputGroup}>
              <Text style={S.inputLabel}>Email</Text>
              <View style={S.inputWrapper}>
                <Mail size={rs(18)} color="#999" style={S.inputIcon} />
                <TextInput
                  style={S.input}
                  placeholder="demo@email.com"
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

            {/* Password Input */}
            <View style={S.inputGroup}>
              <View style={S.labelRow}>
                <Text style={S.inputLabel}>Password</Text>
                <TouchableOpacity onPress={onGoForgotPassword} activeOpacity={0.7}>
                  <Text style={S.forgotLink}>Forgot Password?</Text>
                </TouchableOpacity>
              </View>
              <View style={S.inputWrapper}>
                <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                <TextInput
                  style={S.input}
                  placeholder="enter your password"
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

            {/* Remember Me */}
            <TouchableOpacity
              onPress={() => setRememberMe(!rememberMe)}
              activeOpacity={0.7}
              style={S.rememberRow}
            >
              <View style={[S.checkbox, rememberMe && S.checkboxActive]} />
              <Text style={S.rememberText}>Remember Me</Text>
            </TouchableOpacity>

            {/* Login Button */}
            <TouchableOpacity
              onPress={handleLogin}
              activeOpacity={0.85}
              disabled={loading}
              style={S.loginButton}
            >
              {loading ? (
                <Spinner size="small" color="#FFFFFF" />
              ) : (
                <Text style={S.loginButtonText}>Login</Text>
              )}
            </TouchableOpacity>

            {/* Sign Up Link */}
            <View style={S.signupRow}>
              <Text style={S.signupText}>Don't have an Account? </Text>
              <TouchableOpacity onPress={onGoRegister} activeOpacity={0.7}>
                <Text style={S.signupLink}>Sign up</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1A1A',
  },
  patternOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: hp(45),
  },
  patternShape: {
    position: 'absolute',
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    borderWidth: rs(1.5),
    borderColor: 'rgba(255,255,255,0.2)',
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'flex-end',
  },
  contentSection: {
    backgroundColor: '#1A1A1A',
    borderTopLeftRadius: rs(32),
    borderTopRightRadius: rs(32),
    paddingTop: rp(40),
    paddingHorizontal: rp(28),
    paddingBottom: safeBottom + rp(30),
    minHeight: hp(60),
  },
  contentTitle: {
    fontSize: rf(32),
    fontFamily: F.bold,
    color: '#FFFFFF',
    marginBottom: rp(8),
  },
  titleUnderline: {
    width: rs(50),
    height: rs(3),
    backgroundColor: '#FF9F43',
    borderRadius: rs(2),
    marginBottom: rp(32),
  },
  inputGroup: {
    marginBottom: rp(20),
  },
  inputLabel: {
    fontSize: rf(14),
    fontFamily: F.medium,
    color: '#999',
    marginBottom: rp(10),
  },
  labelRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: rp(10),
  },
  forgotLink: {
    fontSize: rf(13),
    fontFamily: F.medium,
    color: '#FF9F43',
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2A2A2A',
    borderRadius: rs(12),
    borderWidth: rs(1),
    borderColor: '#3A3A3A',
    paddingHorizontal: rp(16),
    height: rs(52),
  },
  inputIcon: {
    marginRight: rp(12),
  },
  input: {
    flex: 1,
    fontSize: rf(15),
    fontFamily: F.regular,
    color: '#FFFFFF',
    paddingVertical: 0,
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  eyeButton: {
    padding: rp(8),
  },
  rememberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(28),
  },
  checkbox: {
    width: rs(18),
    height: rs(18),
    borderRadius: rs(4),
    borderWidth: rs(2),
    borderColor: '#FF9F43',
    marginRight: rp(10),
    backgroundColor: '#2A2A2A',
  },
  checkboxActive: {
    backgroundColor: '#FF9F43',
  },
  rememberText: {
    fontSize: rf(14),
    fontFamily: F.regular,
    color: '#CCC',
  },
  loginButton: {
    height: rs(56),
    backgroundColor: '#FF9F43',
    borderRadius: rs(16),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(24),
    ...Platform.select({
      ios: {
        shadowColor: '#FF9F43',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 4,
      },
    }),
  },
  loginButtonText: {
    fontSize: rf(16),
    fontFamily: F.bold,
    color: '#FFFFFF',
    letterSpacing: rs(0.5),
  },
  signupRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
  },
  signupText: {
    fontSize: rf(14),
    fontFamily: F.regular,
    color: '#999',
  },
  signupLink: {
    fontSize: rf(14),
    fontFamily: F.bold,
    color: '#FF9F43',
  },
});
