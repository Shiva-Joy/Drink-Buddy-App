import React, { useState, useRef, useEffect } from 'react';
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
import { ArrowLeft, Mail, Lock, Eye, EyeOff } from '@tamagui/lucide-icons';
import { F } from '../utils/fonts';

import api from '../services/api';
import { useToast } from '../components/Toast';
import { rs, rf, rp, hp, safeTop, safeBottom } from '../utils/responsive';
import LiquidWave from '../components/LiquidWave';

export default function ForgotPasswordScreen({ onGoLogin, onSuccess }) {
  const { showToast } = useToast();
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [resendTimer, setResendTimer] = useState(0);
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;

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
  }, []);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const t = setTimeout(() => setResendTimer(r => r - 1), 1000);
    return () => clearTimeout(t);
  }, [resendTimer]);

  const handleSendOtp = async () => {
    if (!email.trim() || !/\S+@\S+\.\S+/.test(email)) {
      showToast('Please enter a valid email', 'error');
      return;
    }

    setLoading(true);
    try {
      const result = await api.forgotPassword(email.trim().toLowerCase());
      if (result?.data?.otp) {
        showToast(`Code: ${result.data.otp}`, 'success');
      } else {
        showToast('Reset code sent to your email!', 'success');
      }
      setStep(2);
      setResendTimer(60);
    } catch (err) {
      showToast(err?.message || 'Failed to send code', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (resendTimer > 0) return;
    setLoading(true);
    try {
      const result = await api.forgotPassword(email.trim().toLowerCase());
      if (result?.data?.otp) {
        showToast(`Code: ${result.data.otp}`, 'success');
      } else {
        showToast('Code resent!', 'success');
      }
      setResendTimer(60);
    } catch (err) {
      showToast(err?.message || 'Failed to resend', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp.trim() || otp.length < 4) {
      showToast('Please enter the verification code', 'error');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      showToast('Password must be at least 6 characters', 'error');
      return;
    }

    setLoading(true);
    try {
      await api.resetPassword(email.trim().toLowerCase(), otp.trim(), newPassword);
      showToast('Password reset successful!', 'success');
      setTimeout(() => onSuccess(), 1000);
    } catch (err) {
      showToast(err?.message || 'Failed to reset password', 'error');
    } finally {
      setLoading(false);
    }
  };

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

              <Text style={S.contentTitle}>{step === 1 ? 'Forgot Password' : 'Reset Password'}</Text>
              <View style={S.titleUnderline} />

              {step === 1 ? (
                <>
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

                  <TouchableOpacity
                    onPress={handleSendOtp}
                    activeOpacity={0.85}
                    disabled={loading}
                    style={S.loginButton}
                  >
                    {loading ? (
                      <Spinner size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={S.loginButtonText}>Send Code</Text>
                    )}
                  </TouchableOpacity>
                </>
              ) : (
                <>
                  <View style={S.inputGroup}>
                    <Text style={S.inputLabel}>Verification Code</Text>
                    <View style={S.inputWrapper}>
                      <TextInput
                        style={[S.input, S.otpInput]}
                        placeholder="000000"
                        placeholderTextColor="#CCC"
                        value={otp}
                        onChangeText={(t) => setOtp(t.replace(/[^0-9]/g, ''))}
                        keyboardType="number-pad"
                        maxLength={6}
                        editable={!loading}
                        selectionColor="#FF9F43"
                      />
                    </View>
                    {resendTimer > 0 ? (
                      <Text style={S.timerText}>Resend in {resendTimer}s</Text>
                    ) : (
                      <TouchableOpacity onPress={handleResend} disabled={loading} activeOpacity={0.7} style={S.resendBtn}>
                        <Text style={S.resendText}>Resend Code</Text>
                      </TouchableOpacity>
                    )}
                  </View>

                  <View style={S.inputGroup}>
                    <Text style={S.inputLabel}>New Password</Text>
                    <View style={S.inputWrapper}>
                      <Lock size={rs(18)} color="#999" style={S.inputIcon} />
                      <TextInput
                        style={S.input}
                        placeholder="min 6 characters"
                        placeholderTextColor="#CCC"
                        value={newPassword}
                        onChangeText={setNewPassword}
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

                  <TouchableOpacity
                    onPress={handleResetPassword}
                    activeOpacity={0.85}
                    disabled={loading}
                    style={S.loginButton}
                  >
                    {loading ? (
                      <Spinner size="small" color="#FFFFFF" />
                    ) : (
                      <Text style={S.loginButtonText}>Reset Password</Text>
                    )}
                  </TouchableOpacity>
                </>
              )}

              <View style={S.signupRow}>
                <Text style={S.signupText}>Remember password? </Text>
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
  patternOverlay: { position: 'absolute', top: 0, left: 0, right: 0, height: hp(40) },
  patternShape: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), borderWidth: rs(1.5), borderColor: 'rgba(255,255,255,0.2)' },
  scrollContent: { flexGrow: 1, justifyContent: 'flex-end' },
  contentSection: { backgroundColor: '#1A1A1A', borderTopLeftRadius: rs(32), borderTopRightRadius: rs(32), paddingTop: rp(40), paddingHorizontal: rp(28), paddingBottom: safeBottom + rp(30), minHeight: hp(60) },
  backButton: { width: rs(40), height: rs(40), borderRadius: rs(12), backgroundColor: '#2A2A2A', alignItems: 'center', justifyContent: 'center', marginBottom: rp(20) },
  contentTitle: { fontSize: rf(28), fontFamily: F.bold, color: '#FFFFFF', marginBottom: rp(8) },
  titleUnderline: { width: rs(50), height: rs(3), backgroundColor: '#FF9F43', borderRadius: rs(2), marginBottom: rp(32) },
  inputGroup: { marginBottom: rp(20) },
  inputLabel: { fontSize: rf(14), fontFamily: F.medium, color: '#999', marginBottom: rp(10) },
  inputWrapper: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#2A2A2A', borderRadius: rs(12), borderWidth: rs(1), borderColor: '#3A3A3A', paddingHorizontal: rp(16), height: rs(52) },
  inputIcon: { marginRight: rp(12) },
  input: { flex: 1, fontSize: rf(15), fontFamily: F.regular, color: '#FFFFFF', paddingVertical: 0, ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}) },
  otpInput: { textAlign: 'center', letterSpacing: rs(8), fontSize: rf(18), fontFamily: F.bold, color: '#FFFFFF' },
  eyeButton: { padding: rp(8) },
  timerText: { fontSize: rf(12), fontFamily: F.medium, color: '#999', marginTop: rp(8), marginLeft: rp(4) },
  resendBtn: { marginTop: rp(8), marginLeft: rp(4) },
  resendText: { fontSize: rf(13), fontFamily: F.semibold, color: '#FF9F43' },
  loginButton: { height: rs(56), backgroundColor: '#FF9F43', borderRadius: rs(16), alignItems: 'center', justifyContent: 'center', marginTop: rp(12), marginBottom: rp(24), ...Platform.select({ ios: { shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 8 }, android: { elevation: 4 } }) },
  loginButtonText: { fontSize: rf(16), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: rs(0.5) },
  signupRow: { flexDirection: 'row', justifyContent: 'center', alignItems: 'center' },
  signupText: { fontSize: rf(14), fontFamily: F.regular, color: '#999' },
  signupLink: { fontSize: rf(14), fontFamily: F.bold, color: '#FF9F43' },
});
