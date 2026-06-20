import React, { useEffect, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, TextInput,
  ActivityIndicator, Image,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';
import {
  ArrowLeft, Check, Users, X, Camera, Search as SearchIcon, User as UserIcon,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

function PickAvatar({ name, size, profileImage, avatarEmoji, avatarColor }) {
  const uri = api.resolveImageUrl(profileImage);
  if (uri) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.4)' }}>
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
      </View>
    );
  }
  if (avatarEmoji) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor || '#1E3A8A', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.18)' }}>
        <Text style={{ fontSize: size * 0.6, lineHeight: size * 0.7 }}>{avatarEmoji}</Text>
      </View>
    );
  }
  return (
    <LinearGradient
      colors={['#FF7A2E', '#FF5C00']}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
    >
      <UserIcon size={size * 0.45} color="#FFFFFF" strokeWidth={2.5} />
    </LinearGradient>
  );
}

export default function GroupCreateScreen({ onBack, onCreated }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [search, setSearch] = useState('');
  const [friends, setFriends] = useState([]);
  const [selected, setSelected] = useState(new Set());
  const [imageUri, setImageUri] = useState(null);
  const [creating, setCreating] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const res = await api.getFriends('accepted');
        const list = res?.friends || res?.data?.friends || (Array.isArray(res) ? res : []);
        const flat = list.filter(Boolean).map(f => f.user || f).filter(u => u && (u._id || u.id));
        setFriends(flat);
      } catch (e) {
        console.warn('[GroupCreate] load friends', e?.message);
      } finally { setLoading(false); }
    })();
  }, []);

  const filtered = search.trim().length >= 1
    ? friends.filter(u => {
        const n = (u.fullName || `${u.firstName || ''} ${u.lastName || ''}`).toLowerCase();
        return n.includes(search.trim().toLowerCase());
      })
    : friends;

  const toggle = (id) => {
    setSelected(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  };

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return showToast('Permission needed', 'error');
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (!r.canceled && r.assets?.[0]) setImageUri(r.assets[0].uri);
    } catch {}
  };

  const create = async () => {
    if (!name.trim()) return showToast('Group name required', 'error');
    if (selected.size === 0) return showToast('Pick at least one member', 'error');
    setCreating(true);
    try {
      const memberIds = Array.from(selected);
      let imageUrl = null;
      if (imageUri) {
        try {
          const uploaded = await api.uploadChatImage(imageUri);
          imageUrl = uploaded?.imageUri || null;
        } catch (uploadErr) {
          console.warn('[GroupCreate] image upload failed, creating without image:', uploadErr?.message);
        }
      }
      const group = await api.createGroup({ name: name.trim(), description: desc.trim(), memberIds, image: imageUrl });
      showToast('Group created!', 'success');
      onCreated?.(group);
    } catch (e) {
      showToast(e?.message || 'Failed to create group', 'error');
    } finally { setCreating(false); }
  };

  const canCreate = !creating && name.trim().length > 0 && selected.size > 0;

  return (
    <View style={S.root}>

      {/* ── Header ── */}
      <View style={[S.header, { paddingTop: safeTop + rp(10) }]}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.iconBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <View style={{ flex: 1, marginLeft: rp(14) }}>
          <Text color="rgba(255,159,67,0.9)" fontSize={rf(10)} fontWeight="900" letterSpacing={1.4} style={{ fontFamily: F.bold, textTransform: 'uppercase' }}>
            New
          </Text>
          <Text color="#FFFFFF" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: 1, letterSpacing: -0.4 }}>
            Create Group
          </Text>
        </View>
        <TouchableOpacity
          onPress={create}
          activeOpacity={0.85}
          disabled={!canCreate}
          style={{ borderRadius: rs(13), overflow: 'hidden', opacity: canCreate ? 1 : 0.35 }}
        >
          <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.createBtn}>
            {creating
              ? <ActivityIndicator size="small" color="#FFFFFF" />
              : <Check size={rs(18)} color="#FFFFFF" strokeWidth={3} />}
          </LinearGradient>
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={{ paddingBottom: safeBottom + rp(40) }} showsVerticalScrollIndicator={false}>

        {/* ── Cover hero ── */}
        <View style={S.coverHero}>
          <LinearGradient
            colors={['rgba(255,159,67,0.18)', 'rgba(255,107,53,0.08)', 'transparent']}
            style={StyleSheet.absoluteFill}
          />
          <View style={S.coverOrbL} />
          <View style={S.coverOrbR} />

          <TouchableOpacity activeOpacity={0.85} onPress={pickImage} style={S.coverWrap}>
            {/* gradient ring */}
            <LinearGradient colors={['#FF7A2E', '#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.coverRing}>
              <View style={S.coverInner}>
                {imageUri ? (
                  <Image source={{ uri: imageUri }} style={{ width: '100%', height: '100%', borderRadius: rs(48) }} />
                ) : (
                  <Users size={rs(38)} color="#FF5C00" strokeWidth={2} />
                )}
              </View>
            </LinearGradient>
            <View style={S.cameraChip}>
              <Camera size={rs(13)} color="#FFFFFF" strokeWidth={3} />
            </View>
          </TouchableOpacity>
          <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} marginTop={rp(10)} style={{ fontFamily: F.medium }}>
            Tap to add group photo
          </Text>
        </View>

        {/* ── Fields card ── */}
        <View style={S.card}>
          <Text style={S.fieldLabel}>GROUP NAME</Text>
          <View style={S.inputBox}>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="My Squad"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={S.inputText}
              maxLength={60}
            />
          </View>

          <Text style={[S.fieldLabel, { marginTop: rp(18) }]}>DESCRIPTION <Text style={{ color: 'rgba(255,255,255,0.35)', fontFamily: F.regular }}>(optional)</Text></Text>
          <View style={S.inputBox}>
            <TextInput
              value={desc}
              onChangeText={setDesc}
              placeholder="What's this group about?"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={S.inputText}
              maxLength={250}
            />
          </View>
        </View>

        {/* ── Member picker ── */}
        <View style={S.section}>
          {/* header row */}
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: rp(12) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
              <View style={S.sectionIc}>
                <Users size={rs(14)} color="#FF5C00" strokeWidth={2.5} />
              </View>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold }}>Add Members</Text>
            </View>
            {selected.size > 0 && (
              <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={S.selectedChip}>
                <Text color="#FFFFFF" fontSize={rf(11)} fontWeight="900" style={{ fontFamily: F.bold }}>
                  {selected.size} SELECTED
                </Text>
              </LinearGradient>
            )}
          </View>

          {/* search */}
          <View style={S.searchBox}>
            <SearchIcon size={rs(15)} color="rgba(255,255,255,0.45)" strokeWidth={2.5} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder="Search friends…"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={S.searchInput}
            />
            {search.length > 0 && (
              <TouchableOpacity onPress={() => setSearch('')} activeOpacity={0.7}>
                <X size={rs(14)} color="rgba(255,255,255,0.45)" strokeWidth={2.5} />
              </TouchableOpacity>
            )}
          </View>

          {/* list */}
          <View style={S.memberCard}>
            {loading ? (
              <View style={{ paddingVertical: rp(40), alignItems: 'center' }}>
                <ActivityIndicator color="#FF5C00" />
              </View>
            ) : filtered.length === 0 ? (
              <View style={{ paddingVertical: rp(36), alignItems: 'center' }}>
                <Text color="rgba(255,255,255,0.45)" fontSize={rf(13)} style={{ fontFamily: F.regular }}>
                  {friends.length === 0 ? 'Add friends first to create a group' : 'No friends found'}
                </Text>
              </View>
            ) : (
              filtered.map((u, idx) => {
                const id = String(u._id || u.id);
                const checked = selected.has(id);
                const fullName = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Friend';
                const isLast = idx === filtered.length - 1;
                return (
                  <TouchableOpacity
                    key={id}
                    activeOpacity={0.75}
                    onPress={() => toggle(id)}
                    style={[S.memberRow, isLast && { borderBottomWidth: 0 }, checked && S.memberRowOn]}
                  >
                    <PickAvatar
                      name={fullName}
                      size={rs(44)}
                      profileImage={u.profileImage}
                      avatarEmoji={u.avatarEmoji}
                      avatarColor={u.avatarColor}
                    />
                    <View style={{ flex: 1, marginLeft: rp(12) }}>
                      <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" style={{ fontFamily: F.bold }} numberOfLines={1}>
                        {fullName}
                      </Text>
                      {u.username ? (
                        <Text color="rgba(255,255,255,0.45)" fontSize={rf(11.5)} style={{ fontFamily: F.regular, marginTop: 1 }}>
                          @{u.username}
                        </Text>
                      ) : null}
                    </View>
                    <View style={[S.checkBox, checked && S.checkBoxOn]}>
                      {checked && <Check size={rs(13)} color="#FFFFFF" strokeWidth={3.2} />}
                    </View>
                  </TouchableOpacity>
                );
              })
            )}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  // ── Header ──
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(18), paddingBottom: rp(14),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  iconBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },
  createBtn: {
    width: rs(42), height: rs(42), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Cover hero ──
  coverHero: {
    alignItems: 'center',
    paddingVertical: rp(28),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    overflow: 'hidden',
  },
  coverOrbL: { position: 'absolute', top: -40, left: -40, width: 160, height: 160, borderRadius: 80, backgroundColor: 'rgba(255,159,67,0.06)' },
  coverOrbR: { position: 'absolute', bottom: -30, right: -30, width: 120, height: 120, borderRadius: 60, backgroundColor: 'rgba(255,107,53,0.05)' },
  coverWrap: { alignItems: 'center', justifyContent: 'center' },
  coverRing: {
    width: rs(112), height: rs(112), borderRadius: rs(56),
    padding: rs(3),
    alignItems: 'center', justifyContent: 'center',
  },
  coverInner: {
    width: '100%', height: '100%', borderRadius: rs(53),
    backgroundColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  cameraChip: {
    position: 'absolute', bottom: rs(2), right: rs(2),
    width: rs(30), height: rs(30), borderRadius: rs(15),
    backgroundColor: '#FF5C00',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2.5, borderColor: '#0E0E0E',
  },

  // ── Card / Fields ──
  card: {
    marginHorizontal: rp(16), marginTop: rp(20),
    backgroundColor: '#111111',
    borderRadius: rs(20),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    padding: rp(16),
  },
  fieldLabel: {
    fontSize: rf(10), fontWeight: '900', color: 'rgba(255,255,255,0.5)',
    letterSpacing: 1.3, fontFamily: F.bold, marginBottom: rp(8),
  },
  inputBox: {
    backgroundColor: '#1A1A1A',
    borderRadius: rs(13),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(14), height: rs(48),
    justifyContent: 'center',
  },
  inputText: { color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, padding: 0 },

  // ── Member section ──
  section: { marginHorizontal: rp(16), marginTop: rp(22) },
  sectionIc: {
    width: rs(30), height: rs(30), borderRadius: rs(9),
    backgroundColor: 'rgba(255,159,67,0.16)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.3)',
    alignItems: 'center', justifyContent: 'center',
  },
  selectedChip: {
    paddingHorizontal: rp(10), paddingVertical: rp(4),
    borderRadius: 999,
  },
  searchBox: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    paddingHorizontal: rp(12), height: rs(44),
    borderRadius: rs(13),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    marginBottom: rp(12),
  },
  searchInput: { flex: 1, color: '#FFFFFF', fontSize: rf(13), fontFamily: F.regular, padding: 0 },

  memberCard: {
    backgroundColor: '#111111',
    borderRadius: rs(18),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
    marginBottom: rp(8),
  },
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(11), paddingHorizontal: rp(14),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  memberRowOn: { backgroundColor: 'rgba(255,159,67,0.07)' },
  checkBox: {
    width: rs(24), height: rs(24), borderRadius: rs(7),
    borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center', justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  checkBoxOn: {
    backgroundColor: '#FF5C00', borderColor: '#FF5C00',
    shadowColor: '#FF5C00', shadowOpacity: 0.4, shadowRadius: 6, shadowOffset: { width: 0, height: 2 },
  },
});
