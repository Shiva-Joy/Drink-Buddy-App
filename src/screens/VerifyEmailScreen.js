import React, { useState, useEffect, useRef } from 'react';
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
import { ArrowLeft, RefreshCw, Mail } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeTop, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

export default function VerifyEmailScreen({ email, onVerified, onGoLogin }) {
  const { showToast } = useToast();
  const [code, setCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [resendLoading, setResendLoading] = useState(false);
  const [countdown, setCountdown] = useState(60);
  const [canResend, setCanResend] = useState(false);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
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

    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.08,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, []);

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    } else {
      setCanResend(true);
    }
  }, [countdown]);

  const handleVerify = async () => {
    if (!code.trim() || code.length < 4) {
      showToast('Please enter the verification code', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.verifyEmail(email, code.trim());
      showToast('Email verified successfully!', 'success');
      onVerified();
    } catch (err) {
      showToast(err?.message || 'Invalid verification code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    setResendLoading(true);
    try {
      const result = await api.resendVerification(email);
      if (result?.data?.otp) {
        showToast(`Your code: ${result.data.otp}`, 'success');
      } else {
        showToast('Verification code resent!', 'success');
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
      <LiquidWave height={hp(40)} color1="#FF9F43" color2="#FF8C1A" waveColor="#1A1A1A" />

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
              <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7} style={S.backButton}>
                <ArrowLeft size={rs(20)} color="#CCC" />
              </TouchableOpacity>

              <View style={S.iconContainer}>
                <View style={S.iconCircle}>
                  <Mail size={rs(36)} color="#FF9F43" />
                </View>
              </View>

              <Text style={S.contentTitle}>Verify Email</Text>
              <Text style={S.contentSubtitle}>
                Code sent to {maskedEmail}
              </Text>

              <View style={S.inputGroup}>
                <View style={S.inputWrapper}>
                  <TextInput
                    style={S.otpInput}
                    placeholder="000000"
                    placeholderTextColor="#CCC"
                    value={code}
                    onChangeText={(t) => setCode(t.replace(/[^0-9]/g, ''))}
                    keyboardType="number-pad"
                    maxLength={6}
                    editable={!loading}
                    selectionColor="#FF9F43"
                  />
                </View>
              </View>

              <View style={S.timerSection}>
                {canResend ? (
                  <TouchableOpacity
                    onPress={handleResend}
                    disabled={resendLoading}
                    activeOpacity={0.7}
                    style={S.resendButton}
                  >
                    {resendLoading ? (
                      <Spinner size="small" color="#FF9F43" />
                    ) : (
                      <>
                        <RefreshCw size={rs(16)} color="#FF9F43" />
                        <Text style={S.resendText}>Resend Code</Text>
                      </>
                    )}
                  </TouchableOpacity>
                ) : (
                  <View style={S.timerContainer}>
                    <Animated.View
                      style={[
                        S.timerCircle,
                        {
                          transform: [{ scale: pulseAnim }],
                        },
                      ]}
                    >
                      <Text style={S.timerNumber}>{countdown}</Text>
                    </Animated.View>
                    <Text style={S.timerLabel}>seconds remaining</Text>
                  </View>
                )}
              </View>

              <TouchableOpacity
                onPress={handleVerify}
                activeOpacity={0.85}
                disabled={loading}
                style={S.loginButton}
              >
                {loading ? (
                  <Spinner size="small" color="#FFFFFF" />
                ) : (
                  <Text style={S.loginButtonText}>Verify Email</Text>
                )}
              </TouchableOpacity>

              <View style={S.signupRow}>
                <Text style={S.signupText}>Wrong email? </Text>
                <TouchableOpacity onPress={onGoLogin} activeOpacity={0.7}>
                  <Text style={S.signupLink}>Go Back</Text>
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
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(40) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: { backgroundColor: '#1A1A1A', borderTopLeftRadius: rs(32), borderTopRightRadius: rs(32), paddingTop: rp(40), paddingHorizontal: rp(28), paddingBottom: safeBottom + rp(30), minHeight: hp(60), alignItems: 'center' },
  backButton: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center', marginBottom: rp(20), alignSelf: 'flex-start' },
  iconContainer: { marginBottom: rp(24) },
  iconCircle: { width: rs(80), height: rs(80), borderRadius: rs(40), backgroundColor: 'rgba(255,159,67,0.15)', alignItems: 'center', justifyContent: 'center', borderWidth: rs(2), borderColor: 'rgba(255,159,67,0.3)' },
  contentTitle: { fontSize: rf(28), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8), textAlign: 'center' },
  contentSubtitle: { fontSize: rf(14), fontFamily: F.regular, color: '#999', textAlign: 'center', marginBottom: rp(32) },
  inputGroup: { width: '100%', marginBottom: rp(24) },
  inputWrapper: { backgroundColor: '#2A2A2A', borderRadius: rs(12), borderWidth: rs(1), borderColor: '#3A3A3A', paddingHorizontal: rp(16), height: rs(60), justifyContent: 'center' },
  otpInput: { fontSize: rf(22), fontFamily: F.bold, color: '#FFFFFF', textAlign: 'center', letterSpacing: rs(12), paddingVertical: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) },
  timerSection: { alignItems: 'center', marginBottom: rp(28) },
  timerContainer: { alignItems: 'center', gap: rp(10) },
  timerCircle: { width: rs(60), height: rs(60), borderRadius: rs(30), backgroundColor: 'rgba(255,159,67,0.2)', alignItems: 'center', justifyContent: 'center', borderWidth: rs(3), borderColor: '#FF9F43' },
  timerNumber: { fontSize: rf(20), fontFamily: F.extrabold, color: '#FF9F43' },
  timerLabel: { fontSize: rf(12), fontFamily: F.medium, color: '#999' },
  resendButton: { flexDirection: 'row', alignItems: 'center', gap: rp(8), backgroundColor: 'rgba(255,159,67,0.15)', borderRadius: rs(12), paddingHorizontal: rp(20), paddingVertical: rp(12), borderWidth: rs(1), borderColor: 'rgba(255,159,67,0.3)' },
  resendText: { fontSize: rf(14), fontFamily: F.semibold, color: '#FF9F43' },
  loginButton: { width: '100%', height: rs(56), backgroundColor: '#FF9F43', borderRadius: rs(16), alignItems: 'center', justifyContent: 'center', marginBottom: rp(24), ...Platform.select({ ios: { shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  loginButtonText: { fontSize: rf(16), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },
  signupRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signupText: { fontSize: rf(14), fontFamily: F.regular, color: '#999' },
  signupLink: { fontSize: rf(14), fontFamily: F.bold, color: '#FF9F43' },
});
