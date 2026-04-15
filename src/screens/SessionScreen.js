import React, { useEffect, useRef, useState, useMemo } from 'react';
import {
  Animated, Easing, Platform, StyleSheet, View, Modal,
  TouchableOpacity, ScrollView, PanResponder, Vibration,
} from 'react-native';
import { Text, Input, Spinner } from 'tamagui';
import {
  ArrowLeft, Star, Wine, Timer, GlassWater, Shield, X,
  Plus, Minus, Lock, AlertTriangle, Target, Zap, Edit3,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { useToast } from '../components/Toast';
import api from '../services/api';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

const isWeb = Platform.OS === 'web';
const useND = !isWeb;
const DRINK_GAP = 120;
const SWIPE_T = 80; // swipe threshold px

// ── Cooldown warning messages (shown when user tries to add too fast) ──
const COOLDOWN_WARNINGS = [
  'Be patient — your body needs time to process.',
  'Drink slowly. Slow sips save lives.',
  'Hold on! Give yourself 2 minutes between drinks.',
  'Warning: rushing can lead to health issues.',
  'Take it easy — hydrate with water between drinks.',
  'Slow down, champ. Enjoy each sip.',
  'Safety first: wait for the cooldown.',
  'Your liver will thank you. Just wait.',
  'Easy there! Pacing protects you.',
  'Too fast! Health matters more than speed.',
];
let _lastWarnIdx = -1;
function pickWarning() {
  let idx = Math.floor(Math.random() * COOLDOWN_WARNINGS.length);
  // Avoid showing the same warning twice in a row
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
  const formats = [
    `${adj} ${timeWord} ${noun}`,
    `${day} ${adj} ${noun}`,
    `${adj} ${noun}`,
    `${day} ${timeWord} Sip`,
    `The ${adj} ${noun}`,
  ];
  return formats[Math.floor(Math.random() * formats.length)];
}

// ── Zone palette ──
const Z = {
  green:  { a: '#10B981', b: '#059669', bg1: '#0B1F17', bg2: '#0F2922', label: 'Safe Zone' },
  yellow: { a: '#F59E0B', b: '#D97706', bg1: '#1F1B0F', bg2: '#29220F', label: 'Caution' },
  red:    { a: '#EF4444', b: '#DC2626', bg1: '#1F0F0F', bg2: '#290F0F', label: 'Danger Zone' },
};
function getZone(c, lim) {
  if (lim > 0) { const p = c / lim; return p <= 0.5 ? 'green' : p <= 0.8 ? 'yellow' : 'red'; }
  return c <= 3 ? 'green' : c <= 6 ? 'yellow' : 'red';
}
function getProg(c, lim) { return lim > 0 ? Math.min(c / lim, 1.2) : Math.min(c / 10, 1); }
const pad = n => String(n).padStart(2, '0');

// ═══════════════════════════════════════
export default function SessionScreen({ drinkType, brand, onBack }) {
  const { showToast } = useToast();

  const [sid, setSid] = useState(null);
  const [count, setCount] = useState(0);
  const [limit, setLimit] = useState(0);
  const [start, setStart] = useState(null);
  const [end, setEnd] = useState(null);
  const [now, setNow] = useState(() => new Date());
  const [lastDrink, setLastDrink] = useState(null);
  const [cooldown, setCooldown] = useState(0);
  const [sessionName, setSessionName] = useState(() => autoName());
  const [rating, setRating] = useState(0);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(false);
  const [adding, setAdding] = useState(false);
  const [phase, setPhase] = useState('setup');
  const [customLim, setCustomLim] = useState('');
  const [showEndModal, setShowEndModal] = useState(false);
  const [showRemoveModal, setShowRemoveModal] = useState(false);
  const [removing, setRemoving] = useState(false);

  // ── Animations ──
  const scaleA    = useRef(new Animated.Value(1)).current;
  const glowA     = useRef(new Animated.Value(0)).current;
  const rippleA   = useRef(new Animated.Value(0)).current;
  const progA     = useRef(new Animated.Value(0)).current;
  const pulseA    = useRef(new Animated.Value(1)).current;
  const ringRotA  = useRef(new Animated.Value(0)).current;
  const orbDx     = useRef(new Animated.Value(0)).current;
  const ring2RotA = useRef(new Animated.Value(0)).current;
  const innerPulseA = useRef(new Animated.Value(0)).current;
  const arrowOpA  = useRef(new Animated.Value(1)).current;

  // ── Refs for PanResponder ──
  const addRef = useRef(null);
  const canAddRef = useRef(true);
  const countRef = useRef(0);

  // ── Refs for PanResponder (avoid stale closures) ──
  const removeRef = useRef(null);
  const warnRef = useRef(null);
  const cooldownRef = useRef(0);

  // ── Swipe on ORB — RIGHT = +1 drink, LEFT = confirm -1 ──
  const orbPan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_, g) => Math.abs(g.dx) > 10,
      onPanResponderGrant: () => { orbDx.setValue(0); },
      onPanResponderMove: (_, g) => {
        // Allow both directions, clamped
        const clamped = Math.max(-SWIPE_T - 30, Math.min(SWIPE_T + 30, g.dx));
        orbDx.setValue(clamped);
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx >= SWIPE_T) {
          // Right swipe → add drink (or warning if cooldown)
          if (canAddRef.current) {
            addRef.current?.();
          } else if (cooldownRef.current > 0) {
            warnRef.current?.();
          }
        } else if (g.dx <= -SWIPE_T && countRef.current > 0) {
          // Left swipe → show remove confirmation
          removeRef.current?.();
        }
        Animated.spring(orbDx, { toValue: 0, friction: 5, tension: 120, useNativeDriver: useND }).start();
      },
    })
  ).current;

  // ── Computed ──
  const zone = useMemo(() => getZone(count, limit), [count, limit]);
  const zc = Z[zone];
  const prog = useMemo(() => getProg(count, limit), [count, limit]);
  const elapsed = start ? Math.floor(((end || now) - new Date(start)) / 1000) : 0;
  const hrs = Math.floor(elapsed / 3600);
  const mins = Math.floor((elapsed % 3600) / 60);
  const secs = elapsed % 60;
  const canAdd = cooldown === 0 && !adding;

  // ── Timer ──
  useEffect(() => { if (phase !== 'active') return; const id = setInterval(() => setNow(new Date()), 1000); return () => clearInterval(id); }, [phase]);

  // ── Cooldown ──
  useEffect(() => {
    if (!lastDrink || phase !== 'active') { setCooldown(0); return; }
    const tick = () => setCooldown(Math.ceil(Math.max(0, DRINK_GAP - (Date.now() - new Date(lastDrink).getTime()) / 1000)));
    tick(); const id = setInterval(tick, 500); return () => clearInterval(id);
  }, [lastDrink, phase]);

  // ── Cooldown pulse ──
  useEffect(() => {
    if (cooldown > 0) { const l = Animated.loop(Animated.sequence([Animated.timing(pulseA, { toValue: 0.4, duration: 700, useNativeDriver: useND }), Animated.timing(pulseA, { toValue: 1, duration: 700, useNativeDriver: useND })])); l.start(); return () => l.stop(); }
    pulseA.setValue(1);
  }, [cooldown > 0]);

  // ── Glow breathing ──
  useEffect(() => { if (phase !== 'active') return; const l = Animated.loop(Animated.sequence([Animated.timing(glowA, { toValue: 1, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: useND }), Animated.timing(glowA, { toValue: 0, duration: 2000, easing: Easing.inOut(Easing.sin), useNativeDriver: useND })])); l.start(); return () => l.stop(); }, [phase]);

  // ── Ring rotations (opposite directions) ──
  useEffect(() => { if (phase !== 'active') return; const l1 = Animated.loop(Animated.timing(ringRotA, { toValue: 1, duration: 18000, easing: Easing.linear, useNativeDriver: useND })); const l2 = Animated.loop(Animated.timing(ring2RotA, { toValue: 1, duration: 25000, easing: Easing.linear, useNativeDriver: useND })); l1.start(); l2.start(); return () => { l1.stop(); l2.stop(); }; }, [phase]);

  // ── Inner pulse (on count change) ──
  useEffect(() => {
    if (count > 0 && phase === 'active') {
      innerPulseA.setValue(0);
      Animated.sequence([
        Animated.timing(innerPulseA, { toValue: 1, duration: 400, easing: Easing.out(Easing.cubic), useNativeDriver: useND }),
        Animated.timing(innerPulseA, { toValue: 0, duration: 600, easing: Easing.in(Easing.cubic), useNativeDriver: useND }),
      ]).start();
    }
  }, [count]);

  // ── Arrow hint animation ──
  useEffect(() => {
    if (phase !== 'active' || cooldown > 0) return;
    const l = Animated.loop(Animated.sequence([
      Animated.timing(arrowOpA, { toValue: 0.2, duration: 1200, useNativeDriver: useND }),
      Animated.timing(arrowOpA, { toValue: 0.8, duration: 1200, useNativeDriver: useND }),
    ]));
    l.start(); return () => l.stop();
  }, [phase, cooldown > 0]);

  // ── Progress ──
  useEffect(() => { Animated.timing(progA, { toValue: prog, duration: 700, easing: Easing.out(Easing.cubic), useNativeDriver: false }).start(); }, [prog]);

  const bump = () => { scaleA.setValue(0.75); Animated.spring(scaleA, { toValue: 1, friction: 3, tension: 250, useNativeDriver: useND }).start(); };
  const ripple = () => { rippleA.setValue(0); Animated.timing(rippleA, { toValue: 1, duration: 1000, useNativeDriver: useND }).start(); };

  // ═══ API ═══
  const doStart = async () => {
    setLoading(true);
    try {
      const lim = parseInt(customLim) || 0;
      const r = await api.startSession({ alcoholType: drinkType, alcoholName: brand, drinkLimit: lim, sessionName: sessionName.trim() });
      const s = r.session || r; setSid(s._id); setStart(new Date(s.startTime)); setLimit(s.drinkLimit || lim); setCount(s.drinkCount || 0); setPhase('active');
    } catch (err) {
      if (err?.message?.includes('already have an active')) {
        try { const r = await api.getActiveSession(); const s = r.session || r; setSid(s._id); setStart(new Date(s.startTime)); setLimit(s.drinkLimit || 0); setCount(s.drinkCount || 0); setLastDrink(s.lastDrinkAt ? new Date(s.lastDrinkAt) : null); setSessionName(s.sessionName || autoName()); setPhase('active'); showToast('Resumed active session', 'info'); } catch (e) { showToast(e?.message || 'Failed', 'error'); }
      } else showToast(err?.message || 'Failed', 'error');
    } finally { setLoading(false); }
  };

  const doAddDrink = async () => {
    if (!sid) return;
    // If in cooldown, show a rotating warning message instead of failing silently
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
      bump(); ripple();
      if (!isWeb) try { Vibration.vibrate(50); } catch {}
    } catch (err) {
      if (err?.status === 429) {
        setCooldown(err?.data?.remainingSeconds || DRINK_GAP);
        showToast(pickWarning(), 'warning');
      } else {
        showToast(err?.message || 'Failed', 'error');
      }
    } finally { setAdding(false); }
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
    } finally { setRemoving(false); }
  };

  const showCooldownWarning = () => {
    if (cooldown > 0) showToast(pickWarning(), 'warning');
  };

  addRef.current = doAddDrink;
  removeRef.current = doRemoveDrink;
  warnRef.current = showCooldownWarning;
  canAddRef.current = canAdd;
  countRef.current = count;
  cooldownRef.current = cooldown;

  const doEnd = () => { if (sid) setShowEndModal(true); };
  const confirmEnd = async () => {
    setShowEndModal(false);
    try { const r = await api.endSession(sid); setEnd(new Date((r.session || r).endTime)); setPhase('review'); showToast('Session ended!', 'info'); }
    catch (err) { showToast(err?.message || 'Failed', 'error'); }
  };

  const doSave = async () => {
    if (!rating) { showToast('Rate your experience first', 'warning'); return; }
    setSaving(true);
    try {
      const exp = ['Terrible', 'Bad', 'Okay', 'Good', 'Great'];
      await api.finalizeSession(sid, { rating, experience: exp[rating - 1], sessionName: sessionName.trim() });
      showToast('Session saved!', 'success'); setPhase('done');
      setTimeout(() => onBack?.(), 1800);
    } catch (err) { showToast(err?.message || 'Failed', 'error'); }
    finally { setSaving(false); }
  };

  // ═══ INTERPOLATIONS ═══
  const glowOp = glowA.interpolate({ inputRange: [0, 1], outputRange: [0.2, 0.7] });
  const ripSc = rippleA.interpolate({ inputRange: [0, 1], outputRange: [1, 1.8] });
  const ripOp = rippleA.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0.6, 0.25, 0] });
  const progW = progA.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  const ring1 = ringRotA.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] });
  const ring2 = ring2RotA.interpolate({ inputRange: [0, 1], outputRange: ['360deg', '0deg'] });
  const iPulseScale = innerPulseA.interpolate({ inputRange: [0, 1], outputRange: [1, 1.15] });
  const iPulseOp = innerPulseA.interpolate({ inputRange: [0, 0.5, 1], outputRange: [0, 0.4, 0] });
  const orbShift = orbDx;
  const orbBorderColor = orbDx.interpolate({ inputRange: [-SWIPE_T, 0, SWIPE_T], outputRange: ['#EF444480', `${zc.a}50`, '#10B98180'], extrapolate: 'clamp' });
  const rightHintOp = orbDx.interpolate({ inputRange: [0, 30, SWIPE_T], outputRange: [0, 0.6, 1], extrapolate: 'clamp' });
  const leftHintOp = orbDx.interpolate({ inputRange: [-SWIPE_T, -30, 0], outputRange: [1, 0.6, 0], extrapolate: 'clamp' });
  const coolPct = cooldown > 0 ? `${Math.round((1 - cooldown / DRINK_GAP) * 100)}%` : '100%';

  // ═══ SETUP ═══
  if (phase === 'setup') return (
    <View style={S.root}>
      <LinearGradient colors={['#1A1D29', '#13151E']} style={StyleSheet.absoluteFill} />
      <View style={S.container}>
        <View style={S.hdr}>
          <TouchableOpacity onPress={onBack} style={S.hdrBtn}><ArrowLeft size={rs(20)} color="#FFF" /></TouchableOpacity>
          <Text color="#FFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold, flex: 1, textAlign: 'center' }}>New Session</Text>
          <View style={{ width: rs(44) }} />
        </View>
        <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: 'center', padding: rp(24) }} keyboardShouldPersistTaps="handled">
          <View style={{ alignItems: 'center', marginBottom: rp(28) }}>
            <View style={S.setupIcon}><Wine size={rs(36)} color="#FF9F43" /></View>
            <Text color="#FFF" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(14) }}>{brand || drinkType || 'Your Drink'}</Text>
            {drinkType ? <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(4) }}>{drinkType}</Text> : null}
          </View>
          {/* Auto-generated name */}
          <View style={[S.card, { marginBottom: rp(12) }]}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(10) }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                <Edit3 size={rs(14)} color="#FF9F43" />
                <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>Session Name</Text>
              </View>
              <TouchableOpacity onPress={() => setSessionName(autoName())} style={S.regenBtn}>
                <Text color="#FF9F43" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>↻ New</Text>
              </TouchableOpacity>
            </View>
            <View style={S.nameBox}>
              <Text color="#FFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>{sessionName}</Text>
            </View>
          </View>
          {/* Limit */}
          <View style={S.card}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8), marginBottom: rp(10) }}>
              <Target size={rs(14)} color="#FF9F43" />
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>Drink Limit</Text>
              <Text color="rgba(255,255,255,0.2)" fontSize={rf(10)} style={{ fontFamily: F.regular }}>(optional)</Text>
            </View>
            <View style={S.chipRow}>
              {[{ v: 0, l: 'None' }, { v: 3, l: '3' }, { v: 4, l: '4' }, { v: 6, l: '6' }, { v: 8, l: '8' }].map(({ v, l }) => {
                const sel = (v === 0 && !customLim) || customLim === String(v);
                return (<TouchableOpacity key={v} onPress={() => setCustomLim(v === 0 ? '' : String(v))} style={[S.chip, sel && S.chipSel]}>
                  <Text color={sel ? '#FF9F43' : 'rgba(255,255,255,0.4)'} fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold }}>{l}</Text>
                </TouchableOpacity>);
              })}
            </View>
          </View>
        </ScrollView>
        <View style={S.foot}>
          <TouchableOpacity onPress={doStart} disabled={loading} style={S.mainBtn}>
            {loading ? <Spinner size="small" color="#1A1D29" /> : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
                <Zap size={rs(18)} color="#1A1D29" />
                <Text color="#1A1D29" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>Start Session</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );

  // ═══ ACTIVE ═══
  if (phase === 'active') return (
    <View style={S.root}>
      <LinearGradient colors={[zc.bg1, zc.bg2, '#0A0A0F']} style={StyleSheet.absoluteFill} />
      <View style={S.container}>
        {/* Header */}
        <View style={S.hdr}>
          <View style={{ width: rs(44) }} />
          <View style={{ flex: 1, alignItems: 'center' }}>
            <View style={[S.badge, { backgroundColor: `${zc.a}12`, borderColor: `${zc.a}35` }]}>
              <View style={[S.dot, { backgroundColor: zc.a }]} />
              <Text color={zc.a} fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1 }}>{zc.label.toUpperCase()}</Text>
            </View>
          </View>
          <TouchableOpacity onPress={doEnd} style={[S.hdrBtn, { backgroundColor: 'rgba(239,68,68,0.1)', borderColor: 'rgba(239,68,68,0.2)' }]}>
            <X size={rs(18)} color="#EF4444" />
          </TouchableOpacity>
        </View>
        {/* Progress */}
        <View style={S.progOuter}><Animated.View style={[S.progInner, { width: progW, backgroundColor: zc.a }]} />{limit > 0 && <View style={S.progMark} />}</View>

        {/* Center */}
        <View style={S.center}>
          {/* Name + drink */}
          <View style={{ alignItems: 'center', marginBottom: rp(16) }}>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>{sessionName}</Text>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6), marginTop: rp(4) }}>
              <Wine size={rs(16)} color={zc.a} />
              <Text color="#FFF" fontSize={rf(16)} fontWeight="800" style={{ fontFamily: F.bold }}>{brand || drinkType || 'Session'}</Text>
            </View>
            {limit > 0 && <Text color="rgba(255,255,255,0.25)" fontSize={rf(10)} style={{ fontFamily: F.regular, marginTop: rp(2) }}>Limit: {limit}</Text>}
          </View>

          {/* ═══ SWIPABLE ORB ═══ */}
          <View style={{ alignItems: 'center', justifyContent: 'center', height: rs(300) }}>
            {/* Left hint — appears on left swipe */}
            <Animated.View style={[S.hintArrow, S.hintLeft, { opacity: count > 0 ? leftHintOp : 0 }]}>
              <Minus size={rs(20)} color="#EF4444" />
            </Animated.View>
            {/* Right hint — appears on right swipe */}
            <Animated.View style={[S.hintArrow, S.hintRight, { opacity: rightHintOp }]}>
              <Plus size={rs(20)} color={canAdd ? '#10B981' : '#F59E0B'} />
            </Animated.View>

            {/* Outer ripple */}
            <Animated.View style={[S.ripple, { borderColor: zc.a, opacity: ripOp, transform: [{ scale: ripSc }] }]} />

            {/* Ring 1 — clockwise dashed */}
            <Animated.View style={[S.ring, S.ring1, { borderColor: `${zc.a}15`, transform: [{ rotate: ring1 }] }]}>
              <View style={[S.ringDot, { backgroundColor: zc.a, top: -rs(4) }]} />
              <View style={[S.ringDot, { backgroundColor: `${zc.a}60`, bottom: -rs(4) }]} />
            </Animated.View>

            {/* Ring 2 — counter-clockwise solid thin */}
            <Animated.View style={[S.ring, S.ring2, { borderColor: `${zc.a}0A`, transform: [{ rotate: ring2 }] }]}>
              <View style={[S.ringDot2, { backgroundColor: `${zc.a}40`, right: -rs(3) }]} />
            </Animated.View>

            {/* Inner pulse (on drink add) */}
            <Animated.View style={[S.innerPulse, { backgroundColor: zc.a, opacity: iPulseOp, transform: [{ scale: iPulseScale }] }]} />

            {/* Glow */}
            <Animated.View style={[S.glow, { opacity: glowOp, shadowColor: zc.a }]} />

            {/* ─── THE ORB (swipeable) ─── */}
            <Animated.View
              style={[S.orb, { borderColor: orbBorderColor, shadowColor: zc.a, transform: [{ scale: scaleA }, { translateX: orbShift }] }]}
              {...orbPan.panHandlers}
            >
              {/* Cooldown overlay */}
              {cooldown > 0 && (
                <View style={S.coolOverlay}>
                  <Animated.View style={{ opacity: pulseA }}>
                    <Timer size={rs(20)} color="rgba(255,255,255,0.3)" />
                    <Text color="rgba(255,255,255,0.3)" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(4) }}>
                      {Math.floor(cooldown / 60)}:{pad(cooldown % 60)}
                    </Text>
                  </Animated.View>
                  {/* Cool progress ring */}
                  <View style={S.coolRingBg}><View style={[S.coolRingFill, { width: coolPct, backgroundColor: `${zc.a}30` }]} /></View>
                </View>
              )}
              {/* Count */}
              {cooldown === 0 && (
                <>
                  <Text color={zc.a} fontSize={rf(68)} fontWeight="900" style={{ fontFamily: F.extrabold, lineHeight: rf(68) }}>{count}</Text>
                  <Text color="rgba(255,255,255,0.35)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 3, marginTop: rp(4) }}>DRINKS</Text>
                </>
              )}
            </Animated.View>

            {/* Swipe hints below orb */}
            {cooldown === 0 && !adding && !removing && (
              <Animated.View style={[S.swipeHints, { opacity: arrowOpA }]}>
                <Text color="rgba(255,255,255,0.2)" fontSize={rf(10)} style={{ fontFamily: F.regular }}>
                  {count > 0 ? '← remove   swipe   add →' : 'swipe right to add →'}
                </Text>
              </Animated.View>
            )}
            {(adding || removing) && <View style={S.swipeHints}><Spinner size="small" color={zc.a} /></View>}
          </View>

          {/* Warning */}
          {zone === 'red' && (
            <View style={S.warn}>
              <AlertTriangle size={rs(13)} color="#EF4444" />
              <Text color="#EF4444" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, marginLeft: rp(6), flex: 1 }}>Please drink responsibly.</Text>
            </View>
          )}
        </View>

        {/* Stats */}
        <View style={S.stats}>
          <View style={S.statCard}>
            <Timer size={rs(15)} color="#6EE7B7" />
            <Text color="#6EE7B7" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(3) }}>{pad(hrs)}:{pad(mins)}:{pad(secs)}</Text>
            <Text color="rgba(255,255,255,0.25)" fontSize={rf(8)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5 }}>ELAPSED</Text>
          </View>
          <View style={{ width: 1, height: rs(40), backgroundColor: 'rgba(255,255,255,0.05)' }} />
          <View style={S.statCard}>
            <Shield size={rs(15)} color="#3B82F6" />
            <Text color="#3B82F6" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.extrabold, marginTop: rp(3) }}>{Math.max(0, (count * 0.02) - (elapsed / 3600) * 0.015).toFixed(2)}%</Text>
            <Text color="rgba(255,255,255,0.25)" fontSize={rf(8)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5 }}>EST. BAC</Text>
          </View>
        </View>

        {/* ═══ THEMED END SESSION MODAL ═══ */}
        <Modal visible={showEndModal} transparent animationType="fade" onRequestClose={() => setShowEndModal(false)}>
          <View style={S.modalOverlay}>
            <View style={S.modalCard}>
              <LinearGradient colors={['#1F2233', '#181B28']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
              {/* Icon */}
              <View style={S.modalIcon}>
                <Wine size={rs(32)} color="#EF4444" />
              </View>
              {/* Title */}
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(16), textAlign: 'center' }}>
                End Session?
              </Text>
              {/* Description */}
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', lineHeight: rf(19) }}>
                Your session will be finalized with {count} drink{count !== 1 ? 's' : ''} in {pad(hrs)}:{pad(mins)}:{pad(secs)}.{'\n'}This action cannot be undone.
              </Text>
              {/* Session info chip */}
              <View style={S.modalChip}>
                <GlassWater size={rs(14)} color={zc.a} />
                <Text color={zc.a} fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{count} drinks</Text>
                <View style={{ width: 1, height: rs(12), backgroundColor: 'rgba(255,255,255,0.1)', marginHorizontal: rp(6) }} />
                <Timer size={rs(14)} color="#6EE7B7" />
                <Text color="#6EE7B7" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>{pad(hrs)}:{pad(mins)}:{pad(secs)}</Text>
              </View>
              {/* Buttons */}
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

        {/* ═══ THEMED REMOVE DRINK MODAL ═══ */}
        <Modal visible={showRemoveModal} transparent animationType="fade" onRequestClose={() => setShowRemoveModal(false)}>
          <View style={S.modalOverlay}>
            <View style={S.modalCard}>
              <LinearGradient colors={['#1F2233', '#181B28']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
              {/* Icon */}
              <View style={[S.modalIcon, { backgroundColor: 'rgba(245,158,11,0.12)', borderColor: 'rgba(245,158,11,0.25)' }]}>
                <Minus size={rs(32)} color="#F59E0B" />
              </View>
              {/* Title */}
              <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(16), textAlign: 'center' }}>
                Remove Last Drink?
              </Text>
              {/* Description */}
              <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', lineHeight: rf(19) }}>
                This will decrease your count from {count} to {Math.max(0, count - 1)}.{'\n'}Only use this to fix a mistake.
              </Text>
              {/* Count preview chip */}
              <View style={S.modalChip}>
                <GlassWater size={rs(14)} color="#F59E0B" />
                <Text color="#F59E0B" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>{count}</Text>
                <Text color="rgba(255,255,255,0.3)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.medium, marginHorizontal: rp(6) }}>→</Text>
                <Text color="#10B981" fontSize={rf(13)} fontWeight="800" style={{ fontFamily: F.bold }}>{Math.max(0, count - 1)}</Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, marginLeft: rp(4) }}>drinks</Text>
              </View>
              {/* Buttons */}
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

  // ═══ REVIEW ═══
  if (phase === 'review') return (
    <View style={S.root}>
      <LinearGradient colors={['#1A1D29', '#13151E']} style={StyleSheet.absoluteFill} />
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
              <Text color="#FFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(4) }}>{sessionName}</Text>
            </View>
            {/* Stats */}
            <View style={S.statsRow}>
              <View style={S.statBlock}>
                <View style={S.lockRow}><GlassWater size={rs(18)} color="#FF9F43" /><Lock size={rs(10)} color="rgba(255,255,255,0.2)" /></View>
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
            {/* Rating */}
            <View style={[S.card, { alignItems: 'center', marginTop: rp(16) }]}>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 2, marginBottom: rp(14) }}>RATE YOUR EXPERIENCE</Text>
              <View style={{ flexDirection: 'row', gap: rp(8) }}>
                {[1, 2, 3, 4, 5].map(s => (
                  <TouchableOpacity key={s} onPress={() => setRating(s)} activeOpacity={0.7}
                    style={[S.starBtn, { backgroundColor: rating >= s ? 'rgba(255,159,67,0.15)' : 'rgba(255,255,255,0.03)', borderColor: rating >= s ? 'rgba(255,159,67,0.4)' : 'rgba(255,255,255,0.06)' }]}>
                    <Star size={rs(22)} color={rating >= s ? '#FF9F43' : 'rgba(255,255,255,0.2)'} fill={rating >= s ? '#FF9F43' : 'transparent'} />
                  </TouchableOpacity>
                ))}
              </View>
              <Text color={rating > 0 ? '#FF9F43' : 'rgba(255,255,255,0.3)'} fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(10) }}>
                {rating === 0 ? 'Tap to rate' : ['Terrible', 'Not Great', 'Okay', 'Good', 'Amazing!'][rating - 1]}
              </Text>
            </View>
            <View style={{ alignItems: 'center', marginTop: rp(16) }}>
              <Text color="rgba(255,255,255,0.2)" fontSize={rf(11)} style={{ fontFamily: F.regular, textAlign: 'center' }}>Add theme, location & notes from Session History</Text>
            </View>
          </View>
          <View style={S.foot}>
            <TouchableOpacity onPress={doSave} disabled={saving || !rating} style={[S.mainBtn, { opacity: !rating ? 0.4 : 1 }]}>
              {saving ? <Spinner size="small" color="#1A1D29" /> : <Text color="#1A1D29" fontSize={rf(16)} fontWeight="900" style={{ fontFamily: F.bold }}>Save Session</Text>}
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>
    </View>
  );

  // ═══ DONE ═══
  return (
    <View style={S.root}>
      <LinearGradient colors={['#1A1D29', '#0F1118']} style={StyleSheet.absoluteFill} />
      <View style={[S.container, { justifyContent: 'center', alignItems: 'center' }]}>
        <View style={S.doneCircle}><Star size={rs(56)} color="#FF9F43" fill="#FF9F43" /></View>
        <Text color="#FFF" fontSize={rf(26)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(20) }}>Session Saved!</Text>
        <Text color="rgba(255,255,255,0.4)" fontSize={rf(14)} style={{ fontFamily: F.regular, marginTop: rp(8) }}>Your session has been recorded</Text>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1D29' },
  container: { flex: 1 },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: rp(20) },
  hdr: { flexDirection: 'row', alignItems: 'center', paddingTop: safeTop + rp(8), paddingHorizontal: rp(16), paddingBottom: rp(8) },
  hdrBtn: { width: rs(42), height: rs(42), borderRadius: rs(13), backgroundColor: 'rgba(255,255,255,0.05)', alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: rp(6), paddingHorizontal: rp(12), paddingVertical: rp(5), borderRadius: rs(10), borderWidth: 1.5 },
  dot: { width: rs(6), height: rs(6), borderRadius: rs(3) },
  progOuter: { height: rs(3), backgroundColor: 'rgba(255,255,255,0.04)' },
  progInner: { height: '100%', borderRadius: 2 },
  progMark: { position: 'absolute', right: 0, top: -1, width: 2, height: rs(5), backgroundColor: 'rgba(255,255,255,0.3)', borderRadius: 1 },

  // Orb system
  ripple: { position: 'absolute', width: rs(260), height: rs(260), borderRadius: rs(130), borderWidth: 2 },
  ring: { position: 'absolute', alignItems: 'center', justifyContent: 'center' },
  ring1: { width: rs(240), height: rs(240), borderRadius: rs(120), borderWidth: 1, borderStyle: 'dashed' },
  ring2: { width: rs(220), height: rs(220), borderRadius: rs(110), borderWidth: 0.5 },
  ringDot: { position: 'absolute', width: rs(8), height: rs(8), borderRadius: rs(4), left: '50%', marginLeft: -rs(4) },
  ringDot2: { position: 'absolute', width: rs(6), height: rs(6), borderRadius: rs(3), top: '50%', marginTop: -rs(3) },
  innerPulse: { position: 'absolute', width: rs(200), height: rs(200), borderRadius: rs(100) },
  glow: { position: 'absolute', width: rs(200), height: rs(200), borderRadius: rs(100), shadowOffset: { width: 0, height: 0 }, shadowOpacity: 0.6, shadowRadius: rs(45), elevation: 20 },
  orb: {
    width: rs(190), height: rs(190), borderRadius: rs(95),
    backgroundColor: 'rgba(12,14,20,0.95)', borderWidth: 2.5,
    alignItems: 'center', justifyContent: 'center',
    shadowOffset: { width: 0, height: rs(6) }, shadowOpacity: 0.5, shadowRadius: rs(20), elevation: 15,
  },
  coolOverlay: { alignItems: 'center', justifyContent: 'center' },
  coolRingBg: { width: rs(120), height: rs(3), backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 2, marginTop: rp(8), overflow: 'hidden' },
  coolRingFill: { height: '100%', borderRadius: 2 },

  // Hint arrows
  hintArrow: { position: 'absolute', width: rs(40), height: rs(40), borderRadius: rs(20), alignItems: 'center', justifyContent: 'center', backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)' },
  hintLeft: { left: rp(16), zIndex: 5 },
  hintRight: { right: rp(16), zIndex: 5 },
  swipeHints: { marginTop: rp(12), alignItems: 'center' },

  warn: { flexDirection: 'row', alignItems: 'center', marginTop: rp(12), backgroundColor: 'rgba(239,68,68,0.06)', paddingHorizontal: rp(12), paddingVertical: rp(6), borderRadius: rs(8), borderWidth: 1, borderColor: 'rgba(239,68,68,0.12)' },
  stats: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: rp(14), paddingHorizontal: rp(20), paddingBottom: safeBottom + rp(14), borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.04)' },
  statCard: { flex: 1, alignItems: 'center' },

  // Setup
  setupIcon: { width: rs(72), height: rs(72), borderRadius: rs(24), backgroundColor: 'rgba(255,159,67,0.1)', borderWidth: 2, borderColor: 'rgba(255,159,67,0.2)', alignItems: 'center', justifyContent: 'center' },
  card: { backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(16), padding: rp(16), borderWidth: 1, borderColor: 'rgba(255,255,255,0.05)' },
  nameBox: { backgroundColor: 'rgba(255,159,67,0.06)', borderRadius: rs(12), borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)', paddingHorizontal: rp(16), paddingVertical: rp(14), alignItems: 'center' },
  regenBtn: { backgroundColor: 'rgba(255,159,67,0.1)', paddingHorizontal: rp(12), paddingVertical: rp(5), borderRadius: rs(8), borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)' },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), justifyContent: 'center' },
  chip: { paddingHorizontal: rp(16), paddingVertical: rp(9), borderRadius: rs(10), borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.08)', backgroundColor: 'rgba(255,255,255,0.03)' },
  chipSel: { borderColor: 'rgba(255,159,67,0.4)', backgroundColor: 'rgba(255,159,67,0.1)' },

  // Review
  statsRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', marginBottom: rp(4) },
  statBlock: { flex: 1, alignItems: 'center', paddingVertical: rp(12) },
  lockRow: { flexDirection: 'row', alignItems: 'center', gap: rp(4) },
  starBtn: { width: rs(44), height: rs(44), borderRadius: rs(12), alignItems: 'center', justifyContent: 'center', borderWidth: 1.5 },
  foot: { paddingHorizontal: rp(20), paddingBottom: safeBottom + rp(14), paddingTop: rp(12) },
  mainBtn: { backgroundColor: '#FF9F43', borderRadius: rs(16), paddingVertical: rp(15), alignItems: 'center', justifyContent: 'center', shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  doneCircle: { width: rs(110), height: rs(110), borderRadius: rs(55), backgroundColor: 'rgba(255,159,67,0.1)', borderWidth: 2.5, borderColor: 'rgba(255,159,67,0.25)', alignItems: 'center', justifyContent: 'center' },

  // Themed modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', alignItems: 'center', paddingHorizontal: rp(28) },
  modalCard: { width: '100%', borderRadius: rs(24), padding: rp(28), alignItems: 'center', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)', overflow: 'hidden' },
  modalIcon: { width: rs(64), height: rs(64), borderRadius: rs(20), backgroundColor: 'rgba(239,68,68,0.12)', borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.2)', alignItems: 'center', justifyContent: 'center' },
  modalChip: { flexDirection: 'row', alignItems: 'center', gap: rp(6), backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: rs(12), paddingHorizontal: rp(16), paddingVertical: rp(10), marginTop: rp(16), borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)' },
  modalBtns: { flexDirection: 'row', gap: rp(10), marginTop: rp(24), width: '100%' },
  modalBtnCancel: { flex: 1, paddingVertical: rp(14), borderRadius: rs(14), backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center' },
  modalBtnEnd: { flex: 1, paddingVertical: rp(14), borderRadius: rs(14), backgroundColor: '#EF4444', flexDirection: 'row', alignItems: 'center', justifyContent: 'center', shadowColor: '#EF4444', shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.3, shadowRadius: 8, elevation: 6 },
});
