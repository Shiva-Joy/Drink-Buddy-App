import React, { useRef, useEffect, useState, useCallback } from 'react';
import {
  TouchableOpacity, View, StyleSheet, ScrollView, Animated, TextInput,
  KeyboardAvoidingView, Platform, Keyboard,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Wine, GlassWater, Star, Timer, Calendar,
  Clock, FileText, MapPin, Edit3, Check, X, Palette,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';
import api from '../services/api';
import { useToast } from '../components/Toast';

/* ═══════════════════════════════════════
   EDITABLE SECTION — defined OUTSIDE the main
   component so React doesn't recreate it on every
   render (which was killing keyboard focus).
   ═══════════════════════════════════════ */
function EditableSection({
  field, icon, iconColor, iconBg, title, value,
  isEditing, onStartEdit, onCancel, onSave, saving,
  val, onChange, placeholder, multiline = false, numeric = false, prefix,
  onLayout,
}) {
  const inputRef = useRef(null);

  // Auto-focus when entering edit mode
  useEffect(() => {
    if (isEditing) {
      const t = setTimeout(() => inputRef.current?.focus(), 250);
      return () => clearTimeout(t);
    }
  }, [isEditing]);

  return (
    <View style={[ST.sectionCard, isEditing && { borderColor: `${iconColor}25`, backgroundColor: 'rgba(255,255,255,0.04)' }]} onLayout={onLayout}>
      {/* Color accent line on left */}
      <View style={[ST.sectionAccent, { backgroundColor: iconColor }]} />

      <View style={ST.sectionContent}>
        {/* Header: icon + title + edit/save buttons */}
        <View style={ST.sectionHeader}>
          <View style={[ST.sectionIconBg, { backgroundColor: `${iconColor}15` }]}>{icon}</View>
          <View style={{ flex: 1 }}>
            <Text color={isEditing ? iconColor : 'rgba(255,255,255,0.5)'} fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1, textTransform: 'uppercase' }}>
              {title}
            </Text>
          </View>
          {!isEditing ? (
            <TouchableOpacity onPress={onStartEdit} activeOpacity={0.7} hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}>
              <Text color={iconColor} fontSize={rf(11)} fontWeight="800" style={{ fontFamily: F.bold }}>Edit</Text>
            </TouchableOpacity>
          ) : (
            <View style={{ flexDirection: 'row', gap: rp(8) }}>
              <TouchableOpacity onPress={onSave} disabled={saving} style={[ST.actionBtn, { backgroundColor: '#10B981' }]}>
                {saving ? <Spinner size="small" color="#FFF" /> : <Check size={rs(14)} color="#FFF" />}
              </TouchableOpacity>
              <TouchableOpacity onPress={onCancel} style={[ST.actionBtn, { backgroundColor: 'rgba(239,68,68,0.8)' }]}>
                <X size={rs(14)} color="#FFF" />
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Value / Input */}
        {isEditing ? (
          <View style={[ST.editInputWrap, { borderColor: `${iconColor}30` }, multiline && { minHeight: rs(80) }]}>
            {prefix ? (
              <Text color={iconColor} fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold, marginRight: rp(6) }}>{prefix}</Text>
            ) : null}
            <TextInput
              ref={inputRef}
              style={[ST.editInput, multiline && { textAlignVertical: 'top', minHeight: rs(60) }]}
              value={val}
              onChangeText={onChange}
              placeholder={placeholder}
              placeholderTextColor="rgba(255,255,255,0.2)"
              maxLength={multiline ? 500 : numeric ? 10 : 100}
              multiline={multiline}
              keyboardType={numeric ? 'number-pad' : 'default'}
              selectionColor={iconColor}
            />
          </View>
        ) : value ? (
          <TouchableOpacity onPress={onStartEdit} activeOpacity={0.8} style={{ marginTop: rp(6) }}>
            {multiline ? (
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(14)} lineHeight={rf(22)} style={{ fontFamily: F.regular }}>{value}</Text>
            ) : (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(6) }}>
                {prefix ? <Text color={iconColor} fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold }}>{prefix}</Text> : null}
                <Text color="#FFFFFF" fontSize={rf(16)} fontWeight="700" style={{ fontFamily: F.semibold }}>{value.replace(prefix || '', '')}</Text>
              </View>
            )}
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={onStartEdit} activeOpacity={0.7} style={{ marginTop: rp(6) }}>
            <Text color="rgba(255,255,255,0.2)" fontSize={rf(13)} style={{ fontFamily: F.regular }}>
              Tap to add {title.toLowerCase()}...
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

/* ═══════════════════════════════════════
   MAIN COMPONENT
   ═══════════════════════════════════════ */
export default function SessionDetailsScreen({ session, onBack }) {
  const s = session || {};
  const { showToast } = useToast();

  // ── Local copy of the session for instant UI updates ──
  const [data, setData] = useState({
    sessionName: s.sessionName || '',
    theme: s.theme || '',
    location: s.location || '',
    notes: s.notes || '',
    budget: s.budget || 0,
  });

  // ── Edit state ──
  const [editField, setEditField] = useState(null);
  const [vals, setVals] = useState({
    sessionName: data.sessionName,
    theme: data.theme,
    location: data.location,
    notes: data.notes,
    budget: data.budget ? String(data.budget) : '',
  });
  const [saving, setSaving] = useState(false);

  const date = new Date(s.startTime || s.createdAt);
  const fmtDate = date.toLocaleDateString(undefined, { weekday: 'short', month: 'long', day: 'numeric', year: 'numeric' });
  const fmtTime = date.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit' });

  const dur = s.duration || 0;
  const dHours = Math.floor(dur / 60);
  const dMins = dur % 60;
  const durText = dHours > 0 ? `${dHours}h ${dMins}m` : `${dMins}m`;

  // ── Save handler ──
  const handleSave = useCallback(async (field) => {
    if (saving) return;
    setSaving(true);
    try {
      const payload = {};
      let updated = data[field];

      if (field === 'sessionName') {
        payload.sessionName = vals.sessionName.trim();
        updated = vals.sessionName.trim();
      } else if (field === 'theme') {
        payload.theme = vals.theme.trim();
        updated = vals.theme.trim();
      } else if (field === 'location') {
        payload.location = vals.location.trim();
        updated = vals.location.trim();
      } else if (field === 'notes') {
        payload.notes = vals.notes.trim();
        updated = vals.notes.trim();
      } else if (field === 'budget') {
        const num = parseInt(vals.budget) || 0;
        payload.budget = num;
        updated = num;
      }

      await api.editCompletedSession(s._id, payload);

      setData(prev => ({ ...prev, [field]: updated }));
      // Mutate the original session prop so the history list shows updated data on back
      s[field] = updated;
      setEditField(null);
      showToast('Saved', 'success');
    } catch (err) {
      showToast(err?.message || 'Failed to update', 'error');
    } finally {
      setSaving(false);
    }
  }, [saving, vals, data, s, showToast]);

  const handleCancel = useCallback((field) => {
    setVals(prev => ({
      ...prev,
      [field]: field === 'budget' ? (data.budget ? String(data.budget) : '') : (data[field] || ''),
    }));
    setEditField(null);
  }, [data]);

  const setVal = useCallback((field) => (text) => {
    setVals(prev => ({ ...prev, [field]: text }));
  }, []);

  const setNumericVal = useCallback((field) => (text) => {
    setVals(prev => ({ ...prev, [field]: text.replace(/[^0-9]/g, '') }));
  }, []);

  // ── Animations ──
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideIn = useRef(new Animated.Value(20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
      Animated.spring(slideIn, { toValue: 0, tension: 50, friction: 9, useNativeDriver: true }),
    ]).start();
  }, []);

  // ── Auto-scroll the editing field into view above the keyboard ──
  const scrollRef = useRef(null);
  // Map of field → measured y position in the scroll content
  const fieldOffsetsRef = useRef({});
  const registerFieldOffset = useCallback((field, y) => {
    fieldOffsetsRef.current[field] = y;
  }, []);
  // When editField changes, scroll to it
  useEffect(() => {
    if (!editField) return;
    const y = fieldOffsetsRef.current[editField];
    if (typeof y === 'number') {
      // Add a small delay so the keyboard has time to start opening
      setTimeout(() => {
        scrollRef.current?.scrollTo({ y: Math.max(0, y - rp(20)), animated: true });
      }, 120);
    }
  }, [editField]);

  // Also dismiss keyboard when leaving edit mode
  useEffect(() => {
    if (!editField) Keyboard.dismiss();
  }, [editField]);

  // ── Stat tiles (locked) ──
  const lockedStats = [
    { label: 'Drink Type', value: s.alcoholType || 'Unknown', Icon: Wine, color: '#C084FC' },
    { label: 'Brand', value: s.alcoholName || '—', Icon: Wine, color: '#C084FC' },
    { label: 'Glasses', value: String(s.drinkCount || 0), Icon: GlassWater, color: '#3B82F6' },
    { label: 'Duration', value: dur > 0 ? durText : '—', Icon: Timer, color: '#10B981' },
  ];

  return (
    <View style={ST.root}>
      <LinearGradient colors={['#1A1D29', '#13151E', '#0A0A0F']} style={StyleSheet.absoluteFill} />

      {/* ─── Header ─── */}
      <View style={ST.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={ST.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="800" style={{ fontFamily: F.bold, lineHeight: rf(22) }} numberOfLines={1}>
            Session Details
          </Text>
          <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(2) }} numberOfLines={1}>
            {fmtDate} · {fmtTime}
          </Text>
        </View>
        <View style={ST.headerAccent} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
        keyboardVerticalOffset={0}
      >
      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={ST.scrollContent}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
      >
        {/* ─── HERO: Session Name + Theme + Date ─── */}
        <Animated.View style={[ST.heroCard, { opacity: fadeIn, transform: [{ translateY: slideIn }] }]}>
          <View style={ST.heroAccent} />
          <View style={ST.heroContent}>
            <View style={ST.heroDateBadge}>
              <Calendar size={rs(11)} color="#C084FC" />
              <Text color="#C084FC" fontSize={rf(10)} fontWeight="800" style={{ fontFamily: F.bold, letterSpacing: 1 }}>
                {fmtDate.toUpperCase()}
              </Text>
            </View>

            <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(10), letterSpacing: -0.3 }} numberOfLines={2}>
              {data.sessionName || s.alcoholType || 'Untitled Session'}
            </Text>

            {data.theme ? (
              <View style={ST.heroThemeRow}>
                <Palette size={rs(11)} color="#A78BFA" />
                <Text color="#A78BFA" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>{data.theme}</Text>
              </View>
            ) : null}

            {/* Big drink/duration counters */}
            <View style={ST.heroCounters}>
              <View style={ST.heroCounter}>
                <Text color="#C084FC" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{s.drinkCount || 0}</Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(2), letterSpacing: 0.5, textTransform: 'uppercase' }}>Drinks</Text>
              </View>
              <View style={ST.heroDivider} />
              <View style={ST.heroCounter}>
                <Text color="#10B981" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{durText}</Text>
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(2), letterSpacing: 0.5, textTransform: 'uppercase' }}>Duration</Text>
              </View>
              {s.rating > 0 && (
                <>
                  <View style={ST.heroDivider} />
                  <View style={ST.heroCounter}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(4) }}>
                      <Star size={rs(20)} color="#D8B4FE" fill="#D8B4FE" />
                      <Text color="#D8B4FE" fontSize={rf(28)} fontWeight="900" style={{ fontFamily: F.extrabold }}>{s.rating}</Text>
                    </View>
                    <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium, marginTop: rp(2), letterSpacing: 0.5, textTransform: 'uppercase' }}>Rating</Text>
                  </View>
                </>
              )}
            </View>
          </View>
        </Animated.View>

        {/* ─── EDITABLE: Session Name ─── */}
        <EditableSection
          field="sessionName"
          icon={<Edit3 size={rs(15)} color="#C084FC" />}
          iconColor="#C084FC"
          iconBg="rgba(192,132,252,0.15)"
          title="Session Name"
          value={data.sessionName}
          isEditing={editField === 'sessionName'}
          onStartEdit={() => setEditField('sessionName')}
          onCancel={() => handleCancel('sessionName')}
          onSave={() => handleSave('sessionName')}
          saving={saving}
          val={vals.sessionName}
          onChange={setVal('sessionName')}
          placeholder="Name this session..."
          onLayout={(e) => registerFieldOffset('sessionName', e.nativeEvent.layout.y)}
        />

        {/* ─── LOCKED INFO grid ─── */}
        <View style={ST.dividerRow}>
          <View style={ST.dividerLine} />
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, textTransform: 'uppercase' }}>Locked Details</Text>
          <View style={ST.dividerLine} />
        </View>

        <View style={ST.lockedGrid}>
          {lockedStats.map((stat, idx) => (
            <View key={idx} style={ST.lockedCard}>
              <View style={[ST.lockedIconBg, { backgroundColor: `${stat.color}15` }]}>
                <stat.Icon size={rs(16)} color={stat.color} />
              </View>
              <Text color="rgba(255,255,255,0.4)" fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold, marginTop: rp(8), letterSpacing: 0.5, textTransform: 'uppercase' }}>{stat.label}</Text>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="800" style={{ fontFamily: F.bold, marginTop: rp(2) }} numberOfLines={1}>{stat.value}</Text>
            </View>
          ))}
        </View>

        {/* ─── EDITABLE sections ─── */}
        <View style={ST.dividerRow}>
          <View style={ST.dividerLine} />
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, textTransform: 'uppercase' }}>Editable Fields</Text>
          <View style={ST.dividerLine} />
        </View>

        <EditableSection
          field="theme"
          icon={<Palette size={rs(15)} color="#A78BFA" />}
          iconColor="#A78BFA"
          iconBg="rgba(167,139,250,0.15)"
          title="Theme"
          value={data.theme}
          isEditing={editField === 'theme'}
          onStartEdit={() => setEditField('theme')}
          onCancel={() => handleCancel('theme')}
          onSave={() => handleSave('theme')}
          saving={saving}
          val={vals.theme}
          onChange={setVal('theme')}
          placeholder="Birthday, Chill Night, Party..."
          onLayout={(e) => registerFieldOffset('theme', e.nativeEvent.layout.y)}
        />

        <EditableSection
          field="location"
          icon={<MapPin size={rs(15)} color="#10B981" />}
          iconColor="#10B981"
          iconBg="rgba(16,185,129,0.15)"
          title="Location"
          value={data.location}
          isEditing={editField === 'location'}
          onStartEdit={() => setEditField('location')}
          onCancel={() => handleCancel('location')}
          onSave={() => handleSave('location')}
          saving={saving}
          val={vals.location}
          onChange={setVal('location')}
          placeholder="Where were you?"
          onLayout={(e) => registerFieldOffset('location', e.nativeEvent.layout.y)}
        />

        <EditableSection
          field="budget"
          icon={<Text style={{ color: '#D8B4FE', fontSize: rf(14), fontWeight: '900', fontFamily: F.bold }}>₹</Text>}
          iconColor="#D8B4FE"
          iconBg="rgba(216,180,254,0.15)"
          title="Budget"
          value={data.budget > 0 ? `₹${data.budget}` : ''}
          isEditing={editField === 'budget'}
          onStartEdit={() => setEditField('budget')}
          onCancel={() => handleCancel('budget')}
          onSave={() => handleSave('budget')}
          saving={saving}
          val={vals.budget}
          onChange={setNumericVal('budget')}
          placeholder="e.g. 1500"
          numeric
          prefix="₹"
          onLayout={(e) => registerFieldOffset('budget', e.nativeEvent.layout.y)}
        />

        <EditableSection
          field="notes"
          icon={<FileText size={rs(15)} color="#3B82F6" />}
          iconColor="#3B82F6"
          iconBg="rgba(59,130,246,0.15)"
          title="Notes"
          value={data.notes}
          isEditing={editField === 'notes'}
          onStartEdit={() => setEditField('notes')}
          onCancel={() => handleCancel('notes')}
          onSave={() => handleSave('notes')}
          saving={saving}
          val={vals.notes}
          onChange={setVal('notes')}
          placeholder="How was your night?"
          multiline
          onLayout={(e) => registerFieldOffset('notes', e.nativeEvent.layout.y)}
        />

        {/* Spacer that grows when keyboard is open so the editing field stays visible */}
        <View style={{ height: editField ? rp(280) : rp(40) }} />
      </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const ST = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F1118' },

  // Header — no fixed height; lets the content + safe area determine size
  header: {
    paddingHorizontal: rp(20),
    paddingTop: safeTop + rp(10),
    paddingBottom: rp(14),
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  backBtn: {
    width: rs(42),
    height: rs(42),
    borderRadius: rs(13),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerAccent: { width: rs(4), height: rs(28), borderRadius: rs(2), backgroundColor: '#C084FC' },

  scrollContent: {
    paddingHorizontal: rp(20),
    paddingTop: rp(16),
    paddingBottom: rp(40) + safeBottom,
  },

  // ─── Hero card ───
  heroCard: {
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(20),
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
    marginBottom: rp(14),
  },
  heroAccent: {
    height: rs(3),
    backgroundColor: '#C084FC',
  },
  heroContent: {
    padding: rp(20),
  },
  heroDateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(6),
    backgroundColor: 'rgba(192,132,252,0.1)',
    paddingHorizontal: rp(10),
    paddingVertical: rp(4),
    borderRadius: rs(8),
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },
  heroThemeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(5),
    marginTop: rp(6),
  },
  heroCounters: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: rp(20),
    paddingTop: rp(16),
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
  },
  heroCounter: {
    flex: 1,
    alignItems: 'center',
  },
  heroDivider: {
    width: 1,
    height: rs(40),
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  // ─── Section dividers ───
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    marginVertical: rp(14),
    paddingHorizontal: rp(4),
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.06)',
  },

  // ─── Locked grid ───
  lockedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: rp(10),
  },
  lockedCard: {
    width: (wp(100) - rp(40) - rp(10)) / 2,
    backgroundColor: 'rgba(255,255,255,0.03)',
    borderRadius: rs(14),
    padding: rp(14),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.06)',
  },
  lockedIconBg: {
    width: rs(36),
    height: rs(36),
    borderRadius: rs(11),
    alignItems: 'center',
    justifyContent: 'center',
  },

  // ─── Editable section card — new left-accent design ───
  sectionCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,255,255,0.025)',
    borderRadius: rs(14),
    marginBottom: rp(10),
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  sectionAccent: {
    width: rs(4),
  },
  sectionContent: {
    flex: 1,
    padding: rp(14),
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
  },
  sectionIconBg: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },

  actionBtn: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(8),
    alignItems: 'center',
    justifyContent: 'center',
  },

  editInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,255,255,0.04)',
    borderRadius: rs(12),
    borderWidth: 1.5,
    paddingHorizontal: rp(14),
    paddingVertical: rp(10),
    marginTop: rp(10),
  },
  editInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(15),
    fontFamily: F.regular,
    fontWeight: '600',
    padding: 0,
  },
});
