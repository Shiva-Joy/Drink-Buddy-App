import React, { useEffect, useRef, useState, useMemo, useCallback } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import {
  Animated, Easing, Platform, StyleSheet, View, Modal,
  TouchableOpacity, ScrollView, PanResponder, Vibration, TextInput,
  ActivityIndicator,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text, Input } from 'tamagui';
import {
  ArrowLeft, Star, Wine, Timer, GlassWater, Shield, X,
  Plus, Minus, Lock, AlertTriangle, Target, Zap, Edit3,
  Trophy, DollarSign, Sparkles, Heart, Music,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { useToast } from '../components/Toast';
import FunnyMessagePopup from '../components/FunnyMessagePopup';
import api from '../services/api';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const isWeb = Platform.OS === 'web';
const useND = !isWeb;
const DEFAULT_DRINK_GAP = 120; // fallback — overridden by admin config
const APP_CONFIG_KEY = 'drink_app_config';
const SWIPE_T = 80;

// ── Cooldown warnings (kept from before) ──
const COOLDOWN_WARNINGS = [
  'Be patient — your body needs time to process.',
  'Drink slowly. Slow sips save lives.',
  'Hold on! Give yourself 2 minutes between drinks.',
  'Warning: rushing can lead to health issues.',
  'Take it easy — hydrate with water between drinks.',
  'Slow down, champ. Enjoy each sip.',
  'Safety first: wait for the cooldown.',
  'Your liver will thank you. Just wait.',
];
let _lastWarnIdx = -1;
function pickWarning() {
  let idx = Math.floor(Math.random() * COOLDOWN_WARNINGS.length);
  if (idx === _lastWarnIdx) idx = (idx + 1) % COOLDOWN_WARNINGS.length;
  _lastWarnIdx = idx;
  return COOLDOWN_WARNINGS[idx];
}

// ── Auto-name generator ──
const ADJECTIVES = ['Chill', 'Epic', 'Golden', 'Midnight', 'Sunset', 'Cozy', 'Wild', 'Smooth', 'Lit', 'Vibe', 'Late Night', 'Hype', 'Mellow', 'Fire', 'Classic'];
const NOUNS = ['Night', 'Session', 'Hangout', 'Vibes', 'Hour', 'Sip', 'Round', 'Toast', 'Cheers', 'Party', 'Gathering', 'Celebration', 'Moment', 'Evening', 'Kickback'];
function autoName() {
  const now = new Date();
  const hr = now.getHours();
  const timeWord = hr < 12 ? 'Morning' : hr < 17 ? 'Afternoon' : hr < 21 ? 'Evening' : 'Night';
  const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const day = days[now.getDay()];
  const adj = ADJECTIVES[Math.floor(Math.random() * ADJECTIVES.length)];
  const noun = NOUNS[Math.floor(Math.random() * NOUNS.length)];
  const formats = [`${adj} ${timeWord} ${noun}`, `${day} ${adj} ${noun}`, `${adj} ${noun}`, `${day} ${timeWord} Sip`, `The ${adj} ${noun}`];
  return formats[Math.floor(Math.random() * formats.length)];
}

// ── Zone palette (drink count → safety) ──
const Z = {
  green:  { a: '#10B981', label: 'Safe Zone' },
  yellow: { a: '#F59E0B', label: 'Caution' },
  red:    { a: '#EF4444', label: 'Danger Zone' },
};
function getZone(c, lim) {
  if (lim > 0) { const p = c / lim; return p <= 0.5 ? 'green' : p <= 0.8 ? 'yellow' : 'red'; }
  return c <= 3 ? 'green' : c <= 6 ? 'yellow' : 'red';
}
function getProg(c, lim) { return lim > 0 ? Math.min(c / lim, 1.2) : Math.min(c / 10, 1); }
const pad = n => String(n).padStart(2, '0');

// ═══════════════════════════════════════
// THEMES — controls the background gradient + accent particles
// ═══════════════════════════════════════
const THEMES = {
  classic: {
    id: 'classic', label: 'Classic', icon: '🍷',
    gradient: ['#1F1B0F', '#0E0E0E', '#0E0E0E'],
    accent: '#FF5C00',
    description: 'Calm orange vibes',
  },
  party: {
    id: 'party', label: 'Party', icon: '🎉',
    gradient: ['#2D0A3D', '#1A0826', '#0A0414'],
    accent: '#EC4899',
    description: 'Neon party glow',
  },
  chill: {
    id: 'chill', label: 'Chill', icon: '😌',
    gradient: ['#0F1B2D', '#0C1320', '#080A14'],
    accent: '#06B6D4',
    description: 'Soft warm tones',
  },
  club: {
    id: 'club', label: 'Club', icon: '🕺',
    gradient: ['#2A0814', '#1A0610', '#0A0408'],
    accent: '#F43F5E',
    description: 'Pulsing club lights',
  },
};
const THEME_LIST = Object.values(THEMES);

// ═══════════════════════════════════════
// MOODS — game-like vibe text under the counter
// ═══════════════════════════════════════
// ═══════════════════════════════════════
// ACHIEVEMENTS — milestones
// ═══════════════════════════════════════
const ACHIEVEMENTS = [
  { count: 1, title: 'First Sip 🍷', subtitle: 'Welcome to the session' },
  { count: 3, title: '3 Drinks Club 🥉', subtitle: "You're warming up" },
  { count: 5, title: 'Five Star 🌟', subtitle: 'Halfway hero' },
  { count: 7, title: 'Marathon Night 🏆', subtitle: 'Pace yourself, champ' },
];
function findAchievement(count) {
  return ACHIEVEMENTS.find(a => a.count === count);
}

// ═══════════════════════════════════════
// NOTE SUGGESTIONS — quick chips for review
// ═══════════════════════════════════════
const NOTE_SUGGESTIONS = [
  'Great vibe', 'Fun with friends', 'Chill night', 'Too strong drinks',
  'Best night ever', 'Kept it light', 'Perfect pacing', 'Live music was fire',
];

// ═══════════════════════════════════════
// MAIN COMPONENT
// ═══════════════════════════════════════
export default function SessionScreen({ drinkType, brand, onBack }) {
  const { showToast } = useToast();
  const tBg = '#0E0E0E';
  const tCardBg = '#0E0E0E';

  // ── Admin config (cooldown gap, default limit) ──
  const [drinkGap, setDrinkGap] = useState(DEFAULT_DRINK_GAP);

  // ── Apply a config object — only updates state if value is valid ──
  const applyConfig = useCallback((cfg) => {
    if (!cfg || typeof cfg !== 'object') return;
    if (typeof cfg.drinkCooldownSeconds === 'number' && cfg.drinkCooldownSeconds >= 10) {
      setDrinkGap(cfg.drinkCooldownSeconds);
    }
    if (typeof cfg.sessionMaxDrinks === 'number' && cfg.sessionMaxDrinks > 0) {
      setCustomLim(String(cfg.sessionMaxDrinks));
    }
  }, []);

  // ── Fetch live config from backend (runs on every screen focus) ──
  const fetchConfig = useCallback(async () => {
    // Step 1: Apply cached config instantly so UI doesn't flash
    try {
      const raw = await AsyncStorage.getItem(APP_CONFIG_KEY);
      if (raw) applyConfig(JSON.parse(raw));
    } catch {}

    // Step 2a: Try the dedicated /api/app-config endpoint (available once Render deploys)
    try {
      const cfg = await api.getAppConfig();
      if (cfg && typeof cfg.drinkCooldownSeconds === 'number' && cfg.drinkCooldownSeconds >= 10) {
        applyConfig(cfg);
        AsyncStorage.setItem(APP_CONFIG_KEY, JSON.stringify(cfg)).catch(() => {});
        return; // primary endpoint worked — done
      }
    } catch {}

    // Step 2b: Fallback — search active funny-messages for __APP_CONFIG__ entry
    // (works on the current live backend, no auth required on this endpoint)
    try {
      const msgs = await fetch(
        `${api.baseUrl}/funny-messages/active`,
        { headers: { 'Content-Type': 'application/json' } }
      ).then(r => r.json());
      const list = Array.isArray(msgs?.data) ? msgs.data :
                   Array.isArray(msgs)        ? msgs      : [];
      const hit  = list.find(m => m?.message?.startsWith('__APP_CONFIG__'));
      if (hit) {
        const parsed = JSON.parse(hit.message.replace('__APP_CONFIG__', ''));
        applyConfig(parsed);
        AsyncStorage.setItem(APP_CONFIG_KEY, JSON.stringify(parsed)).catch(() => {});
      }
    } catch {}
  }, [applyConfig]);

  // Re-fetch every time the screen comes into focus (catches admin changes instantly)
  useFocusEffect(
    useCallback(() => {
      fetchConfig();
    }, [fetchConfig])
  );

  // ── Core state ──
  const [sid, setSid] = useState(null);
  const [count, setCount] = useState(0);
  const [limit, setLimit] = useState(0);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [lastDrink, setLastDrink] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [sessionName, setSessionName] = useState(() => autoName());
  const [theme, setTheme] = useState('classic');
  const [budget, setBudget] = useState('');

  // ── Post-session state ──
  const [rating, setRating] = useState(0);
  const [notes, setNotes] = useState('');

  // ── UI state ──
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [phase, setPhase] = useState('setup');
  const [customLim, setCustomLim] = useState('');
  const [showEndModal, setShowEndModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [achievement, setAchievement] = useState(null); // { title, subtitle }
  const [shownAchievements, setShownAchievements] = useState({});
  const [shownTimerNudges, setShownTimerNudges] = useState({});

  // ── Funny messages state ──
  const [funnyMessage, setFunnyMessage] = useState(null);
  const [showFunnyMessage, setShowFunnyMessage] = useState(false);

  // ── Animations ──
  const scaleA = useRef(new Animated.Value(1)).current;
  const glowA = useRef(new Animated.Value(0)).current;
  const rippleA = useRef(new Animated.Value(0)).current;
  const progA = useRef(new Animated.Value(0)).current;
  const pulseA = useRef(new Animated.Value(1)).current;
  const ringRotA = useRef(new Animated.Value(0)).current;
  const orbDx = useRef(new Animated.Value(0)).current;
  // Liquid fill animation (0 → 1 = empty → full based on prog)
  const liquidA = useRef(new Animated.Value(0)).current;
  const waveA = useRef(new Animated.Value(0)).current;
  // Mood text animation
  const moodA = useRef(new Animated.Value(1)).current;
  // Achievement popup animation
  const achA = useRef(new Animated.Value(0)).current;
  // Done screen animations
  const doneScaleA = useRef(new Animated.Value(0)).current;
  const doneRotA = useRef(new Animated.Value(0)).current;
  // Particle confetti (review screen)
  const particlesA = useRef(Array.from({ length: 12 }, () => ({
    x: new Animated.Value(0), y: new Animated.Value(0), op: new Animated.Value(0),
  }))).current;

  // ── New: floating ambient bubbles around the orb (active phase) ──
  const ambientBubbles = useRef(Array.from({ length: 6 }, () => ({
    y: new Animated.Value(0),
    op: new Animated.Value(0),
    seed: Math.random(),
  }))).current;

  // ── New: count "pop" animation when count changes ──
  const countPopA = useRef(new Animated.Value(1)).current;

  // ── New: theme crossfade ──
  const themeFadeA = useRef(new Animated.Value(1)).current;

  // ── New: badge pulse (active phase header) ──
  const badgePulseA = useRef(new Animated.Value(1)).current;

  // ── Funny messages: trigger on drink add (see triggerFunnyMessage below) ──

  // ── Refs for PanResponder (avoid stale closures) ──
  const addRef = useRef(null);
  const removeRef = useRef(null);
  const warnRef = useRef(null);
  const canAddRef = useRef(true);
  const countRef = useRef(0);
  const cooldownRef = useRef(0);

  // ── Computed ──
  const themeObj = THEMES[theme] || THEMES.classic;
  const zone = useMemo(() => getZone(count, limit), [count, limit]);
  const zc = Z[zone];
  const prog = useMemo(() => getProg(count, limit), [count, limit]);
  const elapsed = start ? Math.floor(((end || now) - new Date(start)) / 1000) : 0;
  const hrs = Math.floor(elapsed / 3600);
  const mins = Math.floor((elapsed % 3600) / 60);
  const secs = elapsed % 60;
  const canAdd = cooldown === 0 && !adding;

  // ── Swipe pan responder (right = add, left = remove confirm) ──
  const orbPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10,
      onPanResponderGrant: () => { orbDx.setValue(0); },
      onPanResponderMove: (_, g) => {
        const clamped = Math.max(-SWIPE_T - 30, Math.min(SWIPE_T + 30, g.dx));
        orbDx.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx >= SWIPE_T) {
          if (canAddRef.current) addRef.current?.();
          else if (cooldownRef.current > 0) warnRef.current?.();
        } else if (g.dx <= -SWIPE_T && countRef.current > 0) {
          removeRef.current?.();
        }
        Animated.spring(orbDx, { toValue: 0, friction: 5, tension: 120, useNativeDriver: useND }).start();
      },
    })
  ).current;

  // ── Timer ──
  useEffect(() => {
    if (phase !== 'active') return;
    const id = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(id);
  }, [phase]);

  // ── Funny message trigger (called after a successful drink add) ──
  // Debounced via showFunnyMessage flag — rapid-fire adds don't stack popups.
  const triggerFunnyMessage = async (newCount) => {
    try {
      if (showFunnyMessage) return; // one on screen already
      const msg = await api.getRandomFunnyMessageByCount(newCount);
      if (!msg || !msg.message) return;
      const trigger = Number(msg.triggerAfterDrinks) || 1;
      // Show every `trigger` drinks (default 1 = every drink).
      if (trigger > 1 && newCount % trigger !== 0) return;
      if (showFunnyMessage) return;
      setFunnyMessage(msg);
      setShowFunnyMessage(true);
    } catch {
      // Silent failure — never break drink logging.
    }
  };

  // ── Cooldown ──
  useEffect(() => {
    if (!lastDrink || phase !== 'active') { setCooldown(0); return; }
    const tick = () => setCooldown(Math.ceil(Math.max(0, drinkGap - (Date.now() - new Date(lastDrink).getTime()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [lastDrink, phase, drinkGap]);

  // ── Cooldown pulse ──
  useEffect(() => {
    if (cooldown > 0) {
      const l = Animated.loop(Animated.sequence([
        Animated.timing(pulseA, { toValue: 0.5, duration: 700, useNativeDriver: useND }),
        Animated.timing(pulseA, { toValue: 1, duration: 700, useNativeDriver: useND }),
      ]));
      l.start();
      return () => l.stop();
    }
    pulseA.setValue(1);
  }, [cooldown > 0]);

  // ── Glow breathing ──
  useEffect(() => {
    if (phase !== 'active') return;
    const l = Animated.loop(Animated.sequence([
      Animated.timing(glowA, { toValue: 1, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: useND }),
      Animated.timing(glowA, { toValue: 0, duration: 2200, easing: Easing.inOut(Easing.sin), useNativeDriver: useND }),
    ]));
    l.start();
    return () => l.stop();
  }, [phase]);

  // ── Ring rotation ──
  useEffect(() => {
    if (phase !== 'active') return;
    const l = Animated.loop(Animated.timing(ringRotA, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: useND }));
    l.start();
    return () => l.stop();
  }, [phase]);

  // ── Wave animation (inside the orb, when filled) ──
  useEffect(() => {
    if (phase !== 'active') return;
    const l = Animated.loop(Animated.timing(waveA, { toValue: 1, duration: 3000, easing: Easing.linear, useNativeDriver: useND }));
    l.start();
    return () => l.stop();
  }, [phase]);

  // ── Liquid fill animation when count or limit changes ──
  useEffect(() => {
    Animated.timing(liquidA, {
      toValue: prog,
      duration: 1000,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [prog]);

  // ── Mood text "pop" animation when count changes ──
  useEffect(() => {
    moodA.setValue(0.7);
    Animated.spring(moodA, { toValue: 1, friction: 4, tension: 200, useNativeDriver: useND }).start();
  }, [count]);

  // ── Count number "bounce" when count changes ──
  useEffect(() => {
    countPopA.setValue(1.3);
    Animated.spring(countPopA, { toValue: 1, friction: 3.5, tension: 220, useNativeDriver: useND }).start();
  }, [count]);

  // ── Ambient bubbles floating up around orb (active only) ──
  useEffect(() => {
    if (phase !== 'active') return;
    const loops = ambientBubbles.map((b, i) => {
      const dur = 4500 + (i * 600);
      const start = () => {
        b.y.setValue(0);
        b.op.setValue(0);
        Animated.parallel([
          Animated.timing(b.y, { toValue: 1, duration: dur, easing: Easing.out(Easing.quad), useNativeDriver: useND }),
          Animated.sequence([
            Animated.timing(b.op, { toValue: 0.8, duration: dur * 0.25, useNativeDriver: useND }),
            Animated.timing(b.op, { toValue: 0, duration: dur * 0.75, useNativeDriver: useND }),
          ]),
        ]).start(({ finished }) => { if (finished) start(); });
      };
      const t = setTimeout(start, i * 700);
      return () => clearTimeout(t);
    });
    return () => loops.forEach(stop => stop && stop());
  }, [phase]);

  // ── Theme crossfade on switch ──
  useEffect(() => {
    themeFadeA.setValue(0);
    Animated.timing(themeFadeA, { toValue: 1, duration: 600, easing: Easing.out(Easing.cubic), useNativeDriver: useND }).start();
  }, [theme]);

  // ── Header zone badge gentle pulse ──
  useEffect(() => {
    if (phase !== 'active') return;
    const l = Animated.loop(Animated.sequence([
      Animated.timing(badgePulseA, { toValue: 1.08, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: useND }),
      Animated.timing(badgePulseA, { toValue: 1, duration: 1100, easing: Easing.inOut(Easing.sin), useNativeDriver: useND }),
    ]));
    l.start();
    return () => l.stop();
  }, [phase]);

  // ── Progress bar ──
  useEffect(() => {
    Animated.timing(progA, { toValue: prog, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start();
  }, [prog]);

  // ── Smart timer nudges ──
  useEffect(() => {
    if (phase !== 'active' || !start) return;
    const elapsedHrs = elapsed / 3600;

    if (elapsedHrs >= 1 && !shownTimerNudges['1h']) {
      setShownTimerNudges(prev => ({ ...prev, '1h': true }));
      showToast('You\'ve been going for a while ⏳', 'info');
    }
    if (elapsedHrs >= 2 && !shownTimerNudges['2h']) {
      setShownTimerNudges(prev => ({ ...prev, '2h': true }));
      showToast('Hydrate reminder 💧 — drink some water', 'warning');
    }
    if (elapsedHrs >= 3 && !shownTimerNudges['3h']) {
      setShownTimerNudges(prev => ({ ...prev, '3h': true }));
      showToast('Long session — consider wrapping up 🛑', 'warning');
    }
  }, [elapsed, phase, start]);

  // ── Achievement popup animation ──
  const showAchievement = (ach) => {
    setAchievement(ach);
    achA.setValue(0);
    Animated.sequence([
      Animated.spring(achA, { toValue: 1, friction: 5, tension: 100, useNativeDriver: useND }),
      Animated.delay(2500),
      Animated.timing(achA, { toValue: 0, duration: 400, useNativeDriver: useND }),
    ]).start(() => setAchievement(null));
  };

  // ── Done screen entrance animation ──
  useEffect(() => {
    if (phase !== 'done') return;
    Animated.parallel([
      Animated.spring(doneScaleA, { toValue: 1, friction: 5, tension: 50, useNativeDriver: useND }),
      Animated.timing(doneRotA, { toValue: 1, duration: 800, easing: Easing.out(Easing.cubic), useNativeDriver: useND }),
    ]).start();

    // Particle confetti
    particlesA.forEach((p, i) => {
      const angle = (i / particlesA.length) * Math.PI * 2;
      const dist = 80 + Math.random() * 60;
      Animated.parallel([
        Animated.timing(p.x, {
          toValue: Math.cos(angle) * dist,
          duration: 900 + i * 30,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useND,
        }),
        Animated.timing(p.y, {
          toValue: Math.sin(angle) * dist,
          duration: 900 + i * 30,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: useND,
        }),
        Animated.sequence([
          Animated.timing(p.op, { toValue: 1, duration: 200, useNativeDriver: useND }),
          Animated.delay(500),
          Animated.timing(p.op, { toValue: 0, duration: 400, useNativeDriver: useND }),
        ]),
      ]).start();
    });
  }, [phase]);

  const bump = () => {
    scaleA.setValue(0.78);
    Animated.spring(scaleA, { toValue: 1, friction: 3, tension: 220, useNativeDriver: useND }).start();
  };
  const ripple = () => {
    rippleA.setValue(0);
    Animated.timing(rippleA, { toValue: 1, duration: 1000, useNativeDriver: useND }).start();
  };

  // ═══ API CALLS ═══
  const doStart = async () => {
    setLoading(true);
    try {
      const lim = parseInt(customLim) || 0;
      const r = await api.startSession({
        alcoholType: drinkType,
        alcoholName: brand,
        drinkLimit: lim,
        sessionName: sessionName.trim(),
        theme,
        budget: parseInt(budget) || 0,
      });
      const s = r.session || r;
      setSid(s._id);
      setStart(new Date(s.startTime));
      setLimit(s.drinkLimit || lim);
      setCount(s.drinkCount || 0);
      setPhase('active');
    } catch (err) {
      if (err?.message?.includes('already have an active')) {
        try {
          const r = await api.getActiveSession();
          const s = r.session || r;
          setSid(s._id);
          setStart(new Date(s.startTime));
          setLimit(s.drinkLimit || 0);
          setCount(s.drinkCount || 0);
          setLastDrink(s.lastDrinkAt ? new Date(s.lastDrinkAt) : null);
          setSessionName(s.sessionName || autoName());
          setTheme(s.theme || 'classic');
          setBudget(s.budget ? String(s.budget) : '');
          setPhase('active');
          showToast('Resumed active session', 'info');
        } catch (e) {
          showToast(e?.message || 'Failed to recover session', 'error');
        }
      } else {
        showToast(err?.message || 'Failed to start', 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  const doAddDrink = async () => {
    if (!sid) return;
    if (cooldown > 0) {
      showToast(pickWarning(), 'warning');
      return;
    }
    if (adding) return;
    setAdding(true);
    try {
      const r = await api.addDrink(sid);
      const newCount = r.drinkCount ?? r.session?.drinkCount ?? count + 1;
      setCount(newCount);
      setLastDrink(new Date(r.lastDrinkAt || r.session?.lastDrinkAt || Date.now()));
      bump();
      ripple();
      if (!isWeb) try { Vibration.vibrate(50); } catch {}

      // Check for new achievement
      const ach = findAchievement(newCount);
      if (ach && !shownAchievements[newCount]) {
        setShownAchievements(prev => ({ ...prev, [newCount]: true }));
        setTimeout(() => showAchievement(ach), 400);
      }

      // Fire-and-forget funny message popup (silent on failure).
      triggerFunnyMessage(newCount);
    } catch (err) {
      if (err?.status === 429) {
        setCooldown(err?.data?.remainingSeconds || drinkGap);
        showToast(pickWarning(), 'warning');
      } else {
        showToast(err?.message || 'Failed', 'error');
      }
    } finally {
      setAdding(false);
    }
  };

  const doRemoveDrink = () => {
    if (!sid || count <= 0 || removing) return;
    setShowRemoveModal(true);
  };

  const confirmRemoveDrink = async () => {
    setShowRemoveModal(false);
    setRemoving(true);
    try {
      const r = await api.removeDrink(sid);
      const newCount = r.drinkCount ?? r.session?.drinkCount ?? Math.max(0, count - 1);
      setCount(newCount);
      setLastDrink(r.lastDrinkAt ? new Date(r.lastDrinkAt) : null);
      bump();
      if (!isWeb) try { Vibration.vibrate(30); } catch {}
      showToast('Drink removed', 'info');
    } catch (err) {
      showToast(err?.message || 'Failed to remove', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const showCooldownWarning = () => { if (cooldown > 0) showToast(pickWarning(), 'warning'); };

  addRef.current = doAddDrink;
  removeRef.current = doRemoveDrink;
  warnRef.current = showCooldownWarning;
  canAddRef.current = canAdd;
  countRef.current = count;
  cooldownRef.current = cooldown;

  const doEnd = () => { if (sid) setShowEndModal(true); };
  const confirmEnd = async () => {
    setShowEndModal(false);
    try {
      const r = await api.endSession(sid);
      setEnd(new Date((r.session || r).endTime));
      setPhase('review');
      showToast('Session ended!', 'info');
    } catch (err) {
      showToast(err?.message || 'Failed', 'error');
    }
  };

  const doSave = async () => {
    if (!rating) {
      showToast('Rate your experience first', 'warning');
      return;
    }
    setSaving(true);
    try {
      const exp = ['Terrible', 'Bad', 'Okay', 'Good', 'Great'];
      await api.finalizeSession(sid, {
        rating,
        experience: exp[rating - 1],
        sessionName: sessionName.trim(),
        notes: notes.trim(),
      });
      showToast('Session saved!', 'success');
      setPhase('done');
      setTimeout(() => onBack?.(), 2400);
    } catch (err) {
      showToast(err?.message || 'Save failed', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleNoteSuggestion = (suggestion) => {
    const cur = notes.trim();
    if (cur.includes(suggestion)) {
      // Remove it
      setNotes(cur.split(',').map(s => s.trim()).filter(s => s !== suggestion).join(', '));
    } else {
      setNotes(cur ? `${cur}, ${suggestion}` : suggestion);
    }
  };

  // ═══ INTERPOLATIONS ═══
  const glowOp = glowA.interpolate({ inputRange: [0, 1], outputRange: [0.25, 0.65] });
  const ripSc = rippleA.interpolate({ inputRange: [0, 1], outputRange: [1, 1.6] });
  const ripOp = rippleA.interpolate({ inputRange: [0, 0.4, 1], outputRange: [0.5, 0.2, 0] });
  const progW = progA.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const ring1 = ringRotA.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  // Liquid fill: bottom 0 → top 100% inside the orb (200px diameter)
  const liquidH = liquidA.interpolate({ inputRange: [0, 1], outputRange: [0, 200] });
  // Wave horizontal shift
  const waveX = waveA.interpolate({ inputRange: [0, 1], outputRange: [0, -200] });
  const orbBorderColor = orbDx.interpolate({
    inputRange: [-SWIPE_T, 0, SWIPE_T],
    outputRange: ['#EF444480', `${zc.a}50`, '#10B98180'],
    extrapolate: 'clamp',
  });
  const rightHintOp = orbDx.interpolate({ inputRange: [0, 30, SWIPE_T], outputRange: [0, 0.6, 1], extrapolate: 'clamp' });
  const leftHintOp = orbDx.interpolate({ inputRange: [-SWIPE_T, -30, 0], outputRange: [1, 0.6, 0], extrapolate: 'clamp' });
  const coolPct = cooldown > 0 ? `${Math.round((1 - cooldown / drinkGap) * 100)}%` : '100%';
  const achTranslateY = achA.interpolate({ inputRange: [0, 1], outputRange: [-100, 0] });
  const doneRot = doneRotA.interpolate({ inputRange: [0, 1], outputRange: ['-60deg', '0deg'] });

  // ════════════════════════════════════
  // PHASE: SETUP — Simple stacked layout (no overlap)
  // ════════════════════════════════════
  if (phase === 'setup') return (
    <View style={{ flex: 1, backgroundColor: tBg }}>
      {/* Header */}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingTop: safeTop + rp(10), paddingHorizontal: rp(16), paddingBottom: rp(12), backgroundColor: tBg }}>
        <TouchableOpacity onPress={onBack} style={S.hdrBtn}><ArrowLeft size={rs(20)} color="#FFF" /></TouchableOpacity>
        <Text color="#FFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: rp(12) }}>New Session</Text>
      </View>

      {/* Scrollable content */}
      <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: rp(20), paddingBottom: rp(120) }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>

        {/* Drink name */}
        <Text color="#FFF" fontSize={rf(26)} fontWeight="900" style={{ fontFamily: F.bold, marginBottom: rp(4) }}>
          {brand || drinkType || 'Your Drink'}
        </Text>
        {drinkType ? <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginBottom: rp(24) }}>{drinkType}</Text> : <View style={{ height: rp(24) }} />}

        {/* Session Name */}
        <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, marginBottom: rp(8) }}>SESSION NAME</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(12), padding: rp(14), borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', marginBottom: rp(16) }}>
          <Text color="#FFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold, flex: 1 }}>{sessionName}</Text>
          <TouchableOpacity onPress={() => setSessionName(autoName())} activeOpacity={0.7} style={{ backgroundColor: `${themeObj.accent}15`, paddingHorizontal: rp(10), paddingVertical: rp(5), borderRadius: rs(8) }}>
            <Text color={themeObj.accent} fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold }}>↻ New</Text>
          </TouchableOpacity>
        </View>

        {/* Theme */}
        <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, marginBottom: rp(8) }}>THEME</Text>
        <View style={{ flexDirection: 'row', gap: rp(8), marginBottom: rp(16) }}>
          {THEME_LIST.map(t => {
            const sel = theme === t.id;
            return (
              <TouchableOpacity key={t.id} onPress={() => setTheme(t.id)} activeOpacity={0.8}
                style={{ flex: 1, alignItems: 'center', paddingVertical: rp(12), backgroundColor: sel ? `${t.accent}15` : 'rgba(255,255,255,0.03)', borderRadius: rs(12), borderWidth: 1.5, borderColor: sel ? t.accent : 'rgba(255,255,255,0.06)' }}>
                <Text style={{ fontSize: rf(22) }}>{t.icon}</Text>
                <Text color={sel ? '#FFF' : 'rgba(255,255,255,0.4)'} fontSize={rf(10)} fontWeight={sel ? '800' : '600'} style={{ fontFamily: sel ? F.bold : F.medium, marginTop: rp(4) }}>{t.label}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Budget */}
        <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, marginBottom: rp(8) }}>BUDGET (OPTIONAL)</Text>
        <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(12), paddingHorizontal: rp(14), paddingVertical: rp(10), borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)', marginBottom: rp(8) }}>
          <Text color={themeObj.accent} fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>₹</Text>
          <TextInput value={budget} onChangeText={t => setBudget(t.replace(/\D/g, ''))} placeholder="0" placeholderTextColor="rgba(255,255,255,0.15)" keyboardType="number-pad" selectionColor={themeObj.accent}
            style={{ flex: 1, color: '#FFF', fontSize: rf(20), fontWeight: '900', fontFamily: F.bold, padding: 0, marginLeft: rp(6) }} />
        </View>
        <View style={{ flexDirection: 'row', gap: rp(8), marginBottom: rp(16) }}>
          {[500, 1000, 1500, 2500].map(v => (
            <TouchableOpacity key={v} onPress={() => setBudget(String(v))} style={{ paddingHorizontal: rp(12), paddingVertical: rp(6), borderRadius: rs(8), borderWidth: 1, borderColor: budget === String(v) ? themeObj.accent : 'rgba(255,255,255,0.06)', backgroundColor: budget === String(v) ? `${themeObj.accent}12` : 'rgba(255,255,255,0.03)' }}>
              <Text color={budget === String(v) ? themeObj.accent : 'rgba(255,255,255,0.35)'} fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>₹{v}</Text>
            </TouchableOpacity>
          ))}
        </View>

        {/* Drink Limit */}
        <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, marginBottom: rp(8) }}>DRINK LIMIT (OPTIONAL)</Text>
        <View style={{ flexDirection: 'row', gap: rp(8), marginBottom: rp(16) }}>
          {[{ v: 0, l: 'No limit' }, { v: 3, l: '3' }, { v: 4, l: '4' }, { v: 6, l: '6' }, { v: 8, l: '8' }].map(({ v, l }) => {
            const sel = (v === 0 && !customLim) || customLim === String(v);
            return (
              <TouchableOpacity key={v} onPress={() => setCustomLim(v === 0 ? '' : String(v))}
                style={{ paddingHorizontal: v === 0 ? rp(14) : rp(12), paddingVertical: rp(10), borderRadius: rs(10), borderWidth: 1.5, borderColor: sel ? themeObj.accent : 'rgba(255,255,255,0.06)', backgroundColor: sel ? `${themeObj.accent}12` : 'rgba(255,255,255,0.03)' }}>
                <Text color={sel ? themeObj.accent : 'rgba(255,255,255,0.35)'} fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>{l}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

      </ScrollView>

      {/* Fixed Start button at bottom */}
      <View style={{ paddingHorizontal: rp(20), paddingBottom: safeBottom + rp(14), paddingTop: rp(12), backgroundColor: tBg, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.05)' }}>
        <TouchableOpacity onPress={doStart} disabled={loading} activeOpacity={0.9}
          style={{ backgroundColor: themeObj.accent, borderRadius: rs(16), paddingVertical: rp(16), alignItems: 'center', shadowColor: themeObj.accent, shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 }}>
          {loading ? <ActivityIndicator size="small" color="#0F1118" /> : (
            <Text color="#0F1118" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>Start Session</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );

  // ════════════════════════════════════
  // PHASE: ACTIVE
  // ════════════════════════════════════
  if (phase === 'active') return (
    <View style={S.root}>
      <Animated.View style={[StyleSheet.absoluteFill, { opacity: themeFadeA }]}>
        <LinearGradient colors={themeObj.gradient} style={StyleSheet.absoluteFill} />
      </Animated.View>
      <View style={S.container}>
        {/* Header */}
        <View style={S.hdr}>
          <View style={{ width: rs(44) }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Animated.View style={[S.badge, { backgroundColor: `${zc.a}12`, borderColor: `${zc.a}35`, transform: [{ scale: badgePulseA }] }]}>
              <View style={[S.dot, { backgroundColor: zc.a }]} />
              <Text color={zc.a} fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1 }}>{zc.label.toUpperCase()}</Text>
            </Animated.View>
          </View>
          <TouchableOpacity onPress={doEnd} style={[S.hdrBtn, { backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.2)' }]}>
            <X size={rs(18)} color="#EF4444" />
          </TouchableOpacity>
        </View>

        {/* Progress bar */}
        <View style={S.progOuter}>
          <Animated.View style={[S.progInner, { width: progW, backgroundColor: zc.a }]} />
          {limit > 0 && <View style={S.progMark} />}
        </View>

        {/* ═══ ACHIEVEMENT POPUP (top overlay) ═══ */}
        {achievement && (
          <Animated.View style={[S.achPopup, { transform: [{ translateY: achTranslateY }], opacity: achA }]}>
            <View style={[S.achInner, { borderColor: `${themeObj.accent}50` }]}>
              <Trophy size={rs(20)} color={themeObj.accent} />
              <View style={{ flex: 1, marginLeft: rp(10) }}>
                <Text color="#FFF" fontSize={rf(13)} fontWeight="900" style={{ fontFamily: F.bold }}>{achievement.title}</Text>
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} style={{ fontFamily: F.regular }}>{achievement.subtitle}</Text>
              </View>
            </View>
          </Animated.View>
        )}

        {/* Main content */}
        <View style={S.center}>
          {/* Name + drink */}
          <View style={{ alignItems: 'center', marginBottom: rp(12) }}>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>{sessionName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(4) }}>
              <Wine size={rs(15)} color={themeObj.accent} />
              <Text color="#FFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold }}>{brand || drinkType || 'Session'}</Text>
              <Text color="rgba(255,255,255,0.3)" fontSize={rf(13)}>·</Text>
              <Text style={{ fontSize: rf(13) }}>{themeObj.icon}</Text>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>{themeObj.label}</Text>
            </View>
            {limit > 0 && (
              <Text color="rgba(255,255,255,0.25)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                Limit: {limit} drinks
              </Text>
            )}
          </View>

          {/* ═══ ORB with LIQUID FILL ═══ */}
          <View style={{ alignItems: 'center', justifyContent: 'center', height: rs(280) }}>
            {/* Left hint arrow */}
            <Animated.View style={[S.hintArrow, S.hintLeft, { opacity: count > 0 ? leftHintOp : 0 }]}>
              <Minus size={rs(20)} color="#EF4444" />
            </Animated.View>
            {/* Right hint arrow */}
            <Animated.View style={[S.hintArrow, S.hintRight, { opacity: rightHintOp }]}>
              <Plus size={rs(20)} color={canAdd ? '#10B981' : '#F59E0B'} />
            </Animated.View>

            {/* Outer ripple */}
            <Animated.View style={[S.ripple, { borderColor: zc.a, opacity: ripOp, transform: [{ scale: ripSc }] }]} />

            {/* Rotating dashed ring */}
            <Animated.View style={[S.ring1, { borderColor: `${zc.a}18`, transform: [{ rotate: ring1 }] }]}>
              <View style={[S.ringDot, { backgroundColor: zc.a, top: -rs(4) }]} />
              <View style={[S.ringDot, { backgroundColor: `${zc.a}60`, bottom: -rs(4) }]} />
            </Animated.View>

            {/* Glow */}
            <Animated.View style={[S.glow, { opacity: glowOp, shadowColor: zc.a, backgroundColor: `${zc.a}05` }]} />

            {/* THE ORB — swipeable, with liquid fill inside */}
            <Animated.View
              style={[S.orb, { borderColor: orbBorderColor, shadowColor: zc.a, transform: [{ scale: scaleA }, { translateX: orbDx }] }]}
              {...orbPan.panHandlers}
            >
              {/* Liquid fill — clipped by overflow:hidden on the orb */}
              <Animated.View
                style={[
                  S.liquidContainer,
                  { height: liquidH, backgroundColor: `${zc.a}30` },
                ]}
              >
                {/* Wave shapes inside the liquid (two circles offset for an animated wave illusion) */}
                <Animated.View style={[S.waveCircle, { backgroundColor: `${zc.a}50`, transform: [{ translateX: waveX }] }]} />
                <Animated.View style={[S.waveCircle, S.waveCircle2, { backgroundColor: `${zc.a}40`, transform: [{ translateX: waveX }] }]} />
              </Animated.View>

              {/* Cooldown overlay */}
              {cooldown > 0 && (
                <View style={S.coolOverlay}>
                  <Animated.View style={{ opacity: pulseA, alignItems: 'center' }}>
                    <Timer size={rs(20)} color="rgba(255,255,255,0.4)" />
                    <Text color="rgba(255,255,255,0.4)" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(4) }}>
                      {Math.floor(cooldown / 60)}:{pad(cooldown % 60)}
                    </Text>
                  </Animated.View>
                  <View style={S.coolRingBg}>
                    <View style={[S.coolRingFill, { width: coolPct, backgroundColor: `${zc.a}40` }]} />
                  </View>
                </View>
              )}

              {/* Count */}
              {cooldown === 0 && (
                <>
                  <Animated.Text
                    style={{
                      color: zc.a,
                      fontSize: rf(72),
                      fontWeight: '900',
                      fontFamily: F.extrabold,
                      lineHeight: rf(72),
                      transform: [{ scale: countPopA }],
                      textShadowColor: `${zc.a}66`,
                      textShadowRadius: 14,
                      textShadowOffset: { width: 0, height: 0 },
                    }}
                  >
                    {count}
                  </Animated.Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 3, marginTop: rp(4) }}>DRINKS</Text>
                </>
              )}
            </Animated.View>

            {/* Floating ambient bubbles around the orb */}
            {ambientBubbles.map((b, i) => {
              const offsetX = (b.seed - 0.5) * rs(220);
              return (
                <Animated.View
                  key={'bub-' + i}
                  pointerEvents="none"
                  style={{
                    position: 'absolute',
                    width: rs(8 + i),
                    height: rs(8 + i),
                    borderRadius: rs(8 + i) / 2,
                    backgroundColor: `${zc.a}55`,
                    transform: [
                      { translateX: offsetX },
                      { translateY: b.y.interpolate({ inputRange: [0, 1], outputRange: [rs(110), -rs(140)] }) },
                    ],
                    opacity: b.op,
                  }}
                />
              );
            })}
          </View>

          {/* Swipe hints */}
          {cooldown === 0 && !adding && !removing && (
            <Text color="rgba(255,255,255,0.2)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(8) }}>
              {count > 0 ? '← swipe remove   ·   add swipe →' : 'swipe right to add →'}
            </Text>
          )}

          {/* ═══ FUNNY MESSAGE (below counter) ═══ */}
          {showFunnyMessage && funnyMessage && (
            <FunnyMessagePopup
              data={funnyMessage}
              onDismiss={() => {
                setShowFunnyMessage(false);
                setFunnyMessage(null);
              }}
            />
          )}

          {/* Danger zone warning */}
          {zone === 'red' && (
            <View style={S.warn}>
              <AlertTriangle size={rs(13)} color="#EF4444" />
              <Text color="#EF4444" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, marginLeft: rp(6), flex: 1 }}>
                Consider stopping. Your safety matters.
              </Text>
            </View>
          )}
        </View>

        {/* Bottom stats — now includes budget if set */}
        <View style={S.stats}>
          <View style={S.statCard}>
            <Timer size={rs(14)} color="#6EE7B7" />
            <Text color="#6EE7B7" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(3) }}>{pad(hrs)}:{pad(mins)}:{pad(secs)}</Text>
            <Text color="rgba(255,255,255,0.25)" fontSize={rf(8)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5 }}>ELAPSED</Text>
          </View>
          <View style={{ width: 1, height: rs(40), backgroundColor: 'rgba(255,255,255,0.05)' }} />
          <View style={S.statCard}>
            <Shield size={rs(14)} color="#3B82F6" />
            <Text color="#3B82F6" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(3) }}>
              {Math.max(0, (count * 0.02) - (elapsed / 3600) * 0.015).toFixed(2)}%
            </Text>
            <Text color="rgba(255,255,255,0.25)" fontSize={rf(8)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5 }}>EST. BAC</Text>
          </View>
          {budget && parseInt(budget) > 0 && (
            <>
              <View style={{ width: 1, height: rs(40), backgroundColor: 'rgba(255,255,255,0.05)' }} />
              <View style={S.statCard}>
                <DollarSign size={rs(14)} color={themeObj.accent} />
                <Text color={themeObj.accent} fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(3) }}>₹{budget}</Text>
                <Text color="rgba(255,255,255,0.25)" fontSize={rf(8)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5 }}>BUDGET</Text>
              </View>
            </>
          )}
        </View>

        {/* End modal */}
        <Modal visible={showEndModal} transparent animationType="fade" onRequestClose={() => setShowEndModal(false)}>
          <View style={S.modalOverlay}>
            <View style={S.modalCard}>
              <LinearGradient colors={['#111111', '#0E0E0E']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
              <View style={S.modalIcon}><Wine size={rs(32)} color="#EF4444" /></View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(16), textAlign: 'center' }}>End Session?</Text>
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', lineHeight: rf(19) }}>
                Your session will be finalized with {count} drink{count !== 1 ? 's' : ''} in {pad(hrs)}:{pad(mins)}:{pad(secs)}.{'\n'}This action cannot be undone.
              </Text>
              <View style={S.modalChip}>
                <GlassWater size={rs(14)} color={zc.a} />
                <Text color={zc.a} fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{count} drinks</Text>
                <View style={{ width: 1, height: rs(12), backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: rp(6) }} />
                <Timer size={rs(14)} color="#6EE7B7" />
                <Text color="#6EE7B7" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{pad(hrs)}:{pad(mins)}:{pad(secs)}</Text>
              </View>
              <View style={S.modalBtns}>
                <TouchableOpacity onPress={() => setShowEndModal(false)} style={S.modalBtnCancel}>
                  <Text color="rgba(255,255,255,0.7)" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.semibold }}>Keep Going</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmEnd} style={S.modalBtnEnd}>
                  <X size={rs(16)} color="#FFF" />
                  <Text color="#FFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: rp(6) }}>End Session</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>

        {/* Remove modal */}
        <Modal visible={showRemoveModal} transparent animationType="fade" onRequestClose={() => setShowRemoveModal(false)}>
          <View style={S.modalOverlay}>
            <View style={S.modalCard}>
              <LinearGradient colors={['#111111', '#0E0E0E']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
              <View style={[S.modalIcon, { backgroundColor: 'rgba(245,158,11,0.12)', borderColor: 'rgba(245,158,11,0.25)' }]}>
                <Minus size={rs(32)} color="#F59E0B" />
              </View>
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(16), textAlign: 'center' }}>Remove Last Drink?</Text>
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', lineHeight: rf(19) }}>
                This will decrease your count from {count} to {Math.max(0, count - 1)}.{'\n'}Only use this to fix a mistake.
              </Text>
              <View style={S.modalChip}>
                <GlassWater size={rs(14)} color="#F59E0B" />
                <Text color="#F59E0B" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>{count}</Text>
                <Text color="rgba(255,255,255,0.3)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.medium, marginHorizontal: rp(6) }}>→</Text>
                <Text color="#10B981" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>{Math.max(0, count - 1)}</Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginLeft: rp(4) }}>drinks</Text>
              </View>
              <View style={S.modalBtns}>
                <TouchableOpacity onPress={() => setShowRemoveModal(false)} style={S.modalBtnCancel}>
                  <Text color="rgba(255,255,255,0.7)" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.semibold }}>Cancel</Text>
                </TouchableOpacity>
                <TouchableOpacity onPress={confirmRemoveDrink} style={[S.modalBtnEnd, { backgroundColor: '#F59E0B', shadowColor: '#F59E0B' }]}>
                  <Minus size={rs(16)} color="#FFF" />
                  <Text color="#FFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold, marginLeft: rp(6) }}>Remove</Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </Modal>
      </View>
    </View>
  );

  // ════════════════════════════════════
  // PHASE: REVIEW
  // ════════════════════════════════════
  if (phase === 'review') {
    const exp = ['Terrible', 'Not Great', 'Okay', 'Good', 'Amazing!'];
    const ratingEmojis = ['😞', '😕', '😐', '😊', '🤩'];
    return (
      <View style={S.root}>
        <LinearGradient colors={themeObj.gradient} style={StyleSheet.absoluteFill} />
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View style={S.container}>
            <View style={S.hdr}>
              <View style={{ width: rs(44) }} />
              <Text color="#FFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold, flex: 1, textAlign: 'center' }}>Session Complete</Text>
              <View style={{ width: rs(44) }} />
            </View>

            <View style={{ padding: rp(20), flex: 1 }}>
              {/* Name */}
              <View style={[S.card, { marginBottom: rp(12), alignItems: 'center' }]}>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1 }}>SESSION</Text>
                <Text color="#FFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(4), textAlign: 'center' }}>{sessionName}</Text>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4), marginTop: rp(4) }}>
                  <Text style={{ fontSize: rf(12) }}>{themeObj.icon}</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>{themeObj.label} theme</Text>
                </View>
              </View>

              {/* Locked stats */}
              <View style={S.statsRow}>
                <View style={S.statBlock}>
                  <View style={S.lockRow}><GlassWater size={rs(18)} color="#FF5C00" /><Lock size={rs(10)} color="rgba(255,255,255,0.2)" /></View>
                  <Text color="#FFF" fontSize={rf(36)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{count}</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.medium }}>drinks</Text>
                </View>
                <View style={{ width: 1, height: rs(70), backgroundColor: 'rgba(255,255,255,0.06)' }} />
                <View style={S.statBlock}>
                  <View style={S.lockRow}><Timer size={rs(18)} color="#6EE7B7" /><Lock size={rs(10)} color="rgba(255,255,255,0.2)" /></View>
                  <Text color="#FFF" fontSize={rf(36)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{pad(hrs)}:{pad(mins)}</Text>
                  <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.medium }}>duration</Text>
                </View>
              </View>

              {/* Budget summary if set */}
              {budget && parseInt(budget) > 0 && (
                <View style={[S.card, { marginTop: rp(16), alignItems: 'center' }]}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(6) }}>
                    <DollarSign size={rs(14)} color={themeObj.accent} />
                    <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1 }}>BUDGET FOR THIS NIGHT</Text>
                  </View>
                  <Text color={themeObj.accent} fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold }}>₹{budget}</Text>
                  <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(4) }}>You can update actual spent in History</Text>
                </View>
              )}

              {/* Rating with dynamic emoji */}
              <View style={[S.card, { alignItems: 'center', marginTop: rp(16) }]}>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 2, marginBottom: rp(14) }}>RATE YOUR EXPERIENCE</Text>
                {/* Big emoji that changes with rating */}
                {rating > 0 && (
                  <Text style={{ fontSize: rf(42), marginBottom: rp(8) }}>{ratingEmojis[rating - 1]}</Text>
                )}
                <View style={{ flexDirection: 'row', gap: rp(8) }}>
                  {[1, 2, 3, 4, 5].map(s => (
                    <TouchableOpacity key={s} onPress={() => setRating(s)} activeOpacity={0.7}
                      style={[S.starBtn, { backgroundColor: rating >= s ? `${themeObj.accent}15` : 'rgba(255,255,255,0.03)', borderColor: rating >= s ? `${themeObj.accent}40` : 'rgba(255,255,255,0.06)' }]}>
                      <Star size={rs(22)} color={rating >= s ? themeObj.accent : 'rgba(255,255,255,0.2)'} fill={rating >= s ? themeObj.accent : 'transparent'} />
                    </TouchableOpacity>
                  ))}
                </View>
                <Text color={rating > 0 ? themeObj.accent : 'rgba(255,255,255,0.3)'} fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(10) }}>
                  {rating === 0 ? 'Tap to rate' : exp[rating - 1]}
                </Text>
              </View>

              {/* Notes with auto-suggest chips */}
              <View style={[S.card, { marginTop: rp(12) }]}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(10) }}>
                  <Edit3 size={rs(13)} color="rgba(255,255,255,0.5)" />
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1 }}>NOTES</Text>
                </View>
                <Input
                  backgroundColor="rgba(255,255,255,0.04)"
                  borderRadius={rs(12)}
                  borderWidth={1}
                  borderColor="rgba(255,255,255,0.06)"
                  color="#FFF"
                  fontSize={rf(13)}
                  placeholder="Describe your night..."
                  placeholderTextColor="rgba(255,255,255,0.18)"
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  paddingHorizontal={rp(14)}
                  paddingVertical={rp(11)}
                  style={{ fontFamily: F.regular, minHeight: rs(60) }}
                />
                <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(10), marginBottom: rp(6) }}>QUICK SUGGESTIONS</Text>
                <View style={S.suggestRow}>
                  {NOTE_SUGGESTIONS.map(s => {
                    const sel = notes.includes(s);
                    return (
                      <TouchableOpacity
                        key={s}
                        onPress={() => toggleNoteSuggestion(s)}
                        activeOpacity={0.7}
                        style={[S.suggestChip, sel && { backgroundColor: `${themeObj.accent}15`, borderColor: `${themeObj.accent}40` }]}
                      >
                        <Text color={sel ? themeObj.accent : 'rgba(255,255,255,0.5)'} fontSize={rf(11)} fontWeight={sel ? '800' : '600'} style={{ fontFamily: sel ? F.bold : F.semibold }}>
                          {s}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>
              </View>

              <View style={{ alignItems: 'center', marginTop: rp(16) }}>
                <Text color="rgba(255,255,255,0.2)" fontSize={rf(11)} style={{ fontFamily: F.regular, textAlign: 'center' }}>
                  Add theme, location & notes from Session History
                </Text>
              </View>
            </View>

            <View style={S.foot}>
              <TouchableOpacity onPress={doSave} disabled={saving || !rating} style={[S.mainBtn, { backgroundColor: themeObj.accent, shadowColor: themeObj.accent, opacity: !rating ? 0.4 : 1 }]}>
                {saving ? <ActivityIndicator size="small" color="#FFFFFF" /> : <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>Save Session</Text>}
              </TouchableOpacity>
            </View>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ════════════════════════════════════
  // PHASE: DONE — celebration
  // ════════════════════════════════════
  return (
    <View style={S.root}>
      <LinearGradient colors={themeObj.gradient} style={StyleSheet.absoluteFill} />
      <View style={[S.container, { justifyContent: 'center', alignItems: 'center' }]}>
        {/* Particle confetti */}
        {particlesA.map((p, i) => {
          const colors = [themeObj.accent, '#FF7A2E', '#10B981', '#3B82F6', '#A78BFA', '#EC4899'];
          const color = colors[i % colors.length];
          return (
            <Animated.View
              key={i}
              style={[
                S.particle,
                {
                  backgroundColor: color,
                  opacity: p.op,
                  transform: [{ translateX: p.x }, { translateY: p.y }],
                },
              ]}
            />
          );
        })}

        <Animated.View style={[S.doneCircle, { borderColor: `${themeObj.accent}40`, backgroundColor: `${themeObj.accent}10`, transform: [{ scale: doneScaleA }, { rotate: doneRot }] }]}>
          <Star size={rs(56)} color={themeObj.accent} fill={themeObj.accent} />
        </Animated.View>

        <Text color="#FFF" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(20) }}>
          Session Saved!
        </Text>

        {/* Quick stats */}
        <View style={S.doneStatsRow}>
          <View style={S.doneStat}>
            <Text color={themeObj.accent} fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{count}</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium }}>drinks</Text>
          </View>
          <View style={{ width: 1, height: rs(32), backgroundColor: 'rgba(255,255,255,0.1)' }} />
          <View style={S.doneStat}>
            <Text color="#6EE7B7" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{pad(hrs)}:{pad(mins)}</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium }}>duration</Text>
          </View>
          {rating > 0 && (
            <>
              <View style={{ width: 1, height: rs(32), backgroundColor: 'rgba(255,255,255,0.1)' }} />
              <View style={S.doneStat}>
                <Text color="#FF7A2E" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{rating}.0</Text>
                <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium }}>rating</Text>
              </View>
            </>
          )}
        </View>

        <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(20), textAlign: 'center', paddingHorizontal: rp(40) }}>
          Cheers! Add details anytime from Session History.
        </Text>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: rp(20) },

  hdr: { flexDirection: 'row', alignItems: 'center', paddingTop: safeTop + rp(8), paddingHorizontal: rp(16), paddingBottom: rp(8) },
  hdrBtn: { width: rs(42), height: rs(42), borderRadius: rs(13), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: rp(6), paddingHorizontal: rp(12), paddingVertical: rp(5), borderRadius: rs(10), borderWidth: 1.5 },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3) },

  progOuter: { height: rs(3), backgroundColor: 'rgba(255,255,255,0.04)' },
  progInner: { height: '100%', borderRadius: 2 },
  progMark: { position: 'absolute', right: 0, top: -1, width: 2, height: rs(5), backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },

  // ── Achievement popup ──
  achPopup: {
    position: 'absolute',
    top: safeTop + rs(70),
    left: rp(20),
    right: rp(20),
    zIndex: 100,
  },
  achInner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(15,17,24,0.95)',
    borderRadius: rs(16),
    borderWidth: 1.5,
    paddingHorizontal: rp(16),
    paddingVertical: rp(12),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 12,
    elevation: 8,
  },

  // ── Funny message popup ──
  funnyMsgPopup: {
    position: 'absolute',
    bottom: safeBottom + rs(120),
    left: rp(20),
    right: rp(20),
    zIndex: 99,
  },
  funnyMsgInner: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: rs(16),
    borderWidth: 1.5,
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.4,
    shadowRadius: 16,
    elevation: 10,
  },

  // ── Orb system ──
  ripple: { position: 'absolute', width: rs(240), height: rs(240), borderRadius: rs(120), borderWidth: 2 },
  ring1: { position: 'absolute', width: rs(220), height: rs(220), borderRadius: rs(110), borderWidth: 1, borderStyle: 'dashed', alignItems: 'center', justifyContent: 'center' },
  ringDot: { position: 'absolute', width: rs(8), height: rs(8), borderRadius: rs(4), left: '50%', marginLeft: -rs(4) },
  glow: { position: 'absolute', width: rs(200), height: rs(200), borderRadius: rs(100), shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: rs(45), elevation: 20 },
  orb: {
    width: rs(190),
    height: rs(190),
    borderRadius: rs(95),
    backgroundColor: 'rgba(12,14,20,0.95)',
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.5,
    shadowRadius: rs(20),
    elevation: 15,
    overflow: 'hidden',
  },

  // ── Liquid fill ──
  liquidContainer: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    overflow: 'hidden',
  },
  waveCircle: {
    position: 'absolute',
    width: rs(400),
    height: rs(40),
    borderRadius: rs(20),
    top: -rs(20),
    left: 0,
  },
  waveCircle2: {
    width: rs(380),
    top: -rs(18),
    left: rs(20),
  },

  coolOverlay: { alignItems: 'center', justifyContent: 'center' },
  coolRingBg: { width: rs(120), height: rs(3), backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 2, marginTop: rp(8), overflow: 'hidden' },
  coolRingFill: { height: '100%', borderRadius: 2 },

  // ── Hint arrows ──
  hintArrow: {
    position: 'absolute',
    width: rs(40),
    height: rs(40),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  hintLeft: { left: rp(16), zIndex: 5 },
  hintRight: { right: rp(16), zIndex: 5 },

  // ── Mood text ──
  moodWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(20),
    paddingHorizontal: rp(16),
    paddingVertical: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    marginTop: rp(20),
  },
  moodEmoji: { fontSize: rf(20) },

  warn: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rp(12),
    backgroundColor: 'rgba(239,68,68,0.06)',
    paddingHorizontal: rp(12),
    paddingVertical: rp(6),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(239,68,68,0.12)',
  },

  stats: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: rp(14),
    paddingHorizontal: rp(20),
    paddingBottom: safeBottom + rp(14),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.04)',
  },
  statCard: { flex: 1, alignItems: 'center' },

  // ── Setup — modern minimalist fields ──
  setupField: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(14),
    padding: rp(16),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    marginBottom: rp(10),
  },

  themeRow: { flexDirection: 'row', gap: rp(8) },
  themeChip: {
    flex: 1,
    backgroundColor: 'rgba(255,255,255,0.025)',
    borderRadius: rs(12),
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
    paddingVertical: rp(10),
    alignItems: 'center',
  },
  themeDot: { width: rs(4), height: rs(4), borderRadius: rs(2), marginTop: rp(4) },

  budgetRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(4),
  },
  budgetInput: {
    flex: 1,
    color: '#FFF',
    fontSize: rf(20),
    fontFamily: F.bold,
    padding: 0,
    fontWeight: '900',
  },
  budgetChips: { flexDirection: 'row', gap: rp(6), marginTop: rp(10) },
  miniChip: {
    paddingHorizontal: rp(10),
    paddingVertical: rp(5),
    borderRadius: rs(8),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.025)',
  },
  limitChip: {
    width: rs(38),
    height: rs(38),
    borderRadius: rs(12),
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.06)',
    backgroundColor: 'rgba(255,255,255,0.025)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  // Legacy card style (used in other phases)
  card: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(16), padding: rp(16), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },

  // ── Review ──
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: rp(4) },
  statBlock: { flex: 1, alignItems: 'center', paddingVertical: rp(12) },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: rp(4) },
  starBtn: { width: rs(44), height: rs(44), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },

  // ── Note suggestions ──
  suggestRow: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(6) },
  suggestChip: {
    paddingHorizontal: rp(12),
    paddingVertical: rp(7),
    borderRadius: rs(14),
    borderWidth: 1.5,
    borderColor: 'rgba(255,255,255,0.08)',
    backgroundColor: 'rgba(255,255,255,0.03)',
  },

  foot: { paddingHorizontal: rp(20), paddingBottom: safeBottom + rp(14), paddingTop: rp(12), backgroundColor: '#0E0E0E', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.04)' },
  mainBtn: { borderRadius: rs(16), paddingVertical: rp(15), alignItems: 'center', justifyContent: 'center', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },

  // ── Done ──
  doneCircle: {
    width: rs(120),
    height: rs(120),
    borderRadius: rs(60),
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  doneStatsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(20),
    marginTop: rp(24),
    backgroundColor: 'rgba(255,255,255,0.04)',
    paddingHorizontal: rp(24),
    paddingVertical: rp(16),
    borderRadius: rs(20),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
  },
  doneStat: { alignItems: 'center' },
  particle: {
    position: 'absolute',
    width: rs(10),
    height: rs(10),
    borderRadius: rs(5),
  },

  // ── Modals ──
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: rp(28) },
  modalCard: { width: '100%', borderRadius: rs(24), padding: rp(28), alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  modalIcon: { width: rs(64), height: rs(64), borderRadius: rs(20), backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.2)', alignItems: 'center', justifyContent: 'center' },
  modalChip: { flexDirection: 'row', alignItems: 'center', gap: rp(6), backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(12), paddingHorizontal: rp(16), paddingVertical: rp(10), marginTop: rp(16), borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  modalBtns: { flexDirection: 'row', gap: rp(10), marginTop: rp(24), width: '100%' },
  modalBtnCancel: { flex: 1, paddingVertical: rp(14), borderRadius: rs(14), backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  modalBtnEnd: { flex: 1, paddingVertical: rp(14), borderRadius: rs(14), backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#EF4444', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
});
