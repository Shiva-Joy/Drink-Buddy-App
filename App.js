import React, { useEffect, useState } from 'react';
import { Platform, StyleSheet, View, ActivityIndicator, LogBox as RNLogBox } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { TamaguiProvider, Spinner, YStack } from 'tamagui';
import { useFonts, Poppins_400Regular, Poppins_500Medium, Poppins_600SemiBold, Poppins_700Bold, Poppins_800ExtraBold, Poppins_900Black } from '@expo-google-fonts/poppins';

// Suppress zeego warning (not needed without native menus)
if (typeof RNLogBox !== 'undefined' && RNLogBox?.ignoreLogs) {
  RNLogBox.ignoreLogs(['Must call import', 'setup-zeego']);
}

import AsyncStorage from '@react-native-async-storage/async-storage';
import tamaguiConfig from './tamagui.config';
import { AuthProvider, useAuth } from './src/context/AuthContext';
import { ToastProvider } from './src/components/Toast';
import ErrorBoundary from './src/components/ErrorBoundary';
import OnboardingScreen, { ONBOARDING_KEY } from './src/screens/OnboardingScreen';
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ForgotPasswordScreen from './src/screens/ForgotPasswordScreen';
import VerifyEmailScreen from './src/screens/VerifyEmailScreen';
import HomeTabs from './src/screens/HomeTabs';
import { configureNotifications, subscribeToNotifications } from './src/services/notifications';

// Prevent horizontal scroll on web
if (Platform.OS === 'web' && typeof document !== 'undefined') {
  const style = document.createElement('style');
  style.textContent = 'html,body,#root{overflow-x:hidden!important;max-width:100vw!important;width:100%!important;}';
  document.head.appendChild(style);
}

function AppNavigator() {
  const { isAuthenticated, loading, logout } = useAuth();
  const [screen, setScreen] = useState('boot'); // boot → onboarding | login | home
  const [pendingEmail, setPendingEmail] = useState('');
  // Fallback OTP — populated when backend email delivery fails so the user can
  // still verify by seeing their code in the app
  const [pendingOtp, setPendingOtp] = useState(null);

  const goVerify = (email, otp) => {
    setPendingEmail(email);
    setPendingOtp(otp || null);
    setScreen('verify');
  };

  // On mount: check if onboarding was already completed
  useEffect(() => {
    (async () => {
      try {
        const done = await AsyncStorage.getItem(ONBOARDING_KEY);
        setScreen(done ? (isAuthenticated ? 'home' : 'login') : 'onboarding');
      } catch {
        setScreen(isAuthenticated ? 'home' : 'login');
      }
    })();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (loading || screen === 'boot') {
    return (
      <YStack flex={1} backgroundColor="#0B0D15" alignItems="center" justifyContent="center">
        <Spinner size="large" color="#FF9F43" />
      </YStack>
    );
  }

  // Onboarding — first launch only
  if (screen === 'onboarding') {
    return (
      <OnboardingScreen onDone={() => setScreen(isAuthenticated ? 'home' : 'login')} />
    );
  }

  if (isAuthenticated && (screen === 'home' || screen === 'login' || screen === 'register')) {
    return <HomeTabs onLogout={() => { logout(); setScreen('login'); }} />;
  }

  switch (screen) {
    case 'home':
      return <HomeTabs onLogout={() => { logout(); setScreen('login'); }} />;
    case 'login':
      return (
        <LoginScreen
          onGoRegister={() => setScreen('register')}
          onGoForgotPassword={() => setScreen('forgot')}
          onLogin={() => setScreen('home')}
          onNeedVerification={(email, otp) => goVerify(email, otp)}
        />
      );
    case 'register':
      return (
        <RegisterScreen
          onGoLogin={() => setScreen('login')}
          onRegister={() => setScreen('home')}
          onNeedVerification={(email, otp) => goVerify(email, otp)}
        />
      );
    case 'forgot':
      return <ForgotPasswordScreen onGoLogin={() => setScreen('login')} onSuccess={() => setScreen('login')} />;
    case 'verify':
      return (
        <VerifyEmailScreen
          email={pendingEmail}
          prefilledOtp={pendingOtp}
          onVerified={() => { setPendingOtp(null); setScreen('home'); }}
          onGoLogin={() => { setPendingOtp(null); setScreen('login'); }}
        />
      );
    default:
      return (
        <LoginScreen
          onGoRegister={() => setScreen('register')}
          onGoForgotPassword={() => setScreen('forgot')}
          onLogin={() => setScreen('home')}
          onNeedVerification={(email, otp) => goVerify(email, otp)}
        />
      );
  }
}

export default function App() {
  const [fontsLoaded, fontError] = useFonts({
    Poppins_400Regular,
    Poppins_500Medium,
    Poppins_600SemiBold,
    Poppins_700Bold,
    Poppins_800ExtraBold,
    Poppins_900Black,
  });

  // Timeout fallback
  const [fontTimeout, setFontTimeout] = useState(false);
  useEffect(() => {
    const timer = setTimeout(() => {
      if (!fontsLoaded) {
        console.log('[App] Font loading timeout - proceeding without custom fonts');
        setFontTimeout(true);
      }
    }, 5000);
    return () => clearTimeout(timer);
  }, [fontsLoaded]);

  useEffect(() => {
    if (fontError) console.log('[App] Font error:', fontError.message);
  }, [fontError]);

  // Configure push notifications once on app boot (handler + Android channels).
  useEffect(() => {
    configureNotifications();
    const unsub = subscribeToNotifications({
      onTap: (data) => {
        // Tap-to-deep-link payloads { kind: 'chat'|'call', ... }.
        // Stash on globalThis so HomeTabs can pick it up if it cares.
        try { globalThis.__pendingNotification = data; } catch {}
      },
    });
    return unsub;
  }, []);

  const ready = fontsLoaded || fontTimeout || fontError;

  if (!ready) {
    return (
      <View style={[styles.root, { alignItems: 'center', justifyContent: 'center' }]}>
        <ActivityIndicator size="large" color="#FF6B35" />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <StatusBar style="dark" />
      <ErrorBoundary>
        <TamaguiProvider config={tamaguiConfig} defaultTheme="light">
          <AuthProvider>
            <ToastProvider>
              <AppNavigator />
            </ToastProvider>
          </AuthProvider>
        </TamaguiProvider>
      </ErrorBoundary>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    maxWidth: '100%',
    width: '100%',
    backgroundColor: '#FFFFFF',
  },
});



