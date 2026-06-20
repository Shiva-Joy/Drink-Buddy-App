import React, { useEffect, useState } from 'react';
import {
  View, ScrollView, TouchableOpacity, StyleSheet, Image, ActivityIndicator, TextInput,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';
import {
  ArrowLeft, Users, Crown, Shield, User as UserIcon, Calendar, Info, Trash2,
  Edit3, Camera, Check, X, MessageCircle, LogOut,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';

function MemberAvatar({ size, profileImage, avatarEmoji, avatarColor, name }) {
  const uri = api.resolveImageUrl(profileImage);
  if (uri) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.28)' }}>
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      </View>
    );
  }
  if (avatarEmoji) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor || '#1E3A8A', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: size * 0.55, lineHeight: size * 0.65 }}>{avatarEmoji}</Text>
      </View>
    );
  }
  return (
    <LinearGradient
      colors={['#FF7A2E', '#FF5C00']}
      style={{ width: size, height: size, borderRadius: size / 2, alignItems: 'center', justifyContent: 'center' }}
    >
      <Text color="#FFFFFF" fontSize={size * 0.42} fontWeight="900" style={{ fontFamily: F.bold }}>
        {(name || '?').charAt(0).toUpperCase()}
      </Text>
    </LinearGradient>
  );
}

function SectionLabel({ icon, iconBg, label, sub }) {
  return (
    <View style={S.sectionHead}>
      <View style={[S.sectionIc, { backgroundColor: iconBg || 'rgba(255,159,67,0.16)', borderColor: iconBg ? iconBg.replace('0.16', '0.32') : 'rgba(255,159,67,0.32)' }]}>
        {icon}
      </View>
      <View style={{ flex: 1 }}>
        <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.2 }}>
          {label}
        </Text>
        {sub ? (
          <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)} style={{ fontFamily: F.regular, marginTop: 1 }}>
            {sub}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export default function GroupInfoScreen({ group: initialGroup, onBack, onLeave }) {
  const { user } = useAuth();
  const { showToast } = useToast();
  const myId = String(user?._id || user?.id);

  const [group, setGroup] = useState(initialGroup);
  const [loading, setLoading] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  const [savingName, setSavingName] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const groupId = initialGroup?._id || initialGroup?.id;

  useEffect(() => {
    if (!groupId) return;
    (async () => {
      setLoading(true);
      try {
        const fresh = await api.getGroup(groupId);
        if (fresh) setGroup(fresh);
      } catch (e) { /* keep cached */ }
      finally { setLoading(false); }
    })();
  }, [groupId]);

  const members = (group?.members || []).filter(m => m.user);
  const creatorId = String(group?.createdBy || '');
  const admins = members.filter(m => m.role === 'admin' || String(m.user._id || m.user) === creatorId);
  const regulars = members.filter(m => !(m.role === 'admin' || String(m.user._id || m.user) === creatorId));
  const sortedAdmins = [...admins].sort((a, b) => {
    const aCreator = String(a.user._id || a.user) === creatorId ? 0 : 1;
    const bCreator = String(b.user._id || b.user) === creatorId ? 0 : 1;
    return aCreator - bCreator;
  });
  const ordered = [...sortedAdmins, ...regulars];
  const onlineCount = members.filter(m => m.user?.isOnline).length;

  const isCreator = creatorId === myId;
  const isAdmin = members.some(m => String(m.user._id || m.user) === myId && m.role === 'admin') || isCreator;

  const startEditName = () => {
    setDraftName(group?.name || '');
    setEditingName(true);
  };

  const saveName = async () => {
    if (!draftName.trim()) return showToast('Name required', 'error');
    setSavingName(true);
    try {
      const updated = await api.updateGroup(groupId, { name: draftName.trim() });
      if (updated) setGroup(updated);
      setEditingName(false);
      showToast('Group name updated', 'success');
    } catch (e) {
      showToast(e?.message || 'Failed to update', 'error');
    } finally { setSavingName(false); }
  };

  const changePhoto = async () => {
    if (!isAdmin) return;
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') return showToast('Permission needed', 'error');
      const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8 });
      if (r.canceled || !r.assets?.[0]) return;
      setUploadingPhoto(true);
      const uploaded = await api.uploadProfileImage(r.assets[0].uri);
      const url = uploaded?.profileImage || uploaded?.url;
      if (!url) throw new Error('Upload failed');
      const updated = await api.updateGroup(groupId, { image: url });
      if (updated) setGroup(updated);
      showToast('Group photo updated', 'success');
    } catch (e) {
      showToast(e?.message || 'Failed to update photo', 'error');
    } finally { setUploadingPhoto(false); }
  };

  const formatDate = (d) => {
    if (!d) return '—';
    try { return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }); }
    catch { return ''; }
  };

  const handleLeaveOrDelete = async () => {
    if (isCreator) {
      try {
        await api.deleteGroup(groupId);
        showToast('Group deleted', 'info');
        onLeave?.();
      } catch (e) { showToast('Failed to delete', 'error'); }
    } else {
      try {
        await api.updateGroup(groupId, { removeMembers: [myId] });
        showToast('Left group', 'info');
        onLeave?.();
      } catch (e) { showToast('Failed to leave', 'error'); }
    }
  };

  return (
    <View style={S.root}>

      {/* ── HERO ── */}
      <View style={[S.hero, { paddingTop: safeTop + rp(12) }]}>
        <LinearGradient
          colors={['rgba(255,159,67,0.28)', 'rgba(255,107,53,0.14)', 'transparent']}
          locations={[0, 0.5, 1]}
          style={StyleSheet.absoluteFill}
        />
        {/* decorative orbs */}
        <View style={{ position: 'absolute', top: -60, right: -50, width: 200, height: 200, borderRadius: 100, backgroundColor: 'rgba(255,159,67,0.06)' }} />
        <View style={{ position: 'absolute', bottom: -40, left: -30, width: 150, height: 150, borderRadius: 75, backgroundColor: 'rgba(255,107,53,0.04)' }} />

        {/* back row */}
        <View style={S.heroTop}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.iconBtn}>
            <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
          <Text
            color="rgba(255,159,67,0.9)"
            fontSize={rf(10)}
            fontWeight="900"
            letterSpacing={1.4}
            style={{ fontFamily: F.bold, textTransform: 'uppercase', marginLeft: rp(14) }}
          >
            Group Info
          </Text>
        </View>

        {/* Avatar block */}
        <View style={{ alignItems: 'center', paddingTop: rp(16), paddingBottom: rp(24) }}>
          <TouchableOpacity activeOpacity={isAdmin ? 0.85 : 1} onPress={isAdmin ? changePhoto : undefined}>
            {/* gradient ring */}
            <LinearGradient
              colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={S.avatarRing}
            >
              <View style={S.avatarInner}>
                {uploadingPhoto ? (
                  <WineGlassLoader size="large" color="#FF5C00" />
                ) : group?.image ? (
                  <Image source={{ uri: api.resolveImageUrl(group.image) }} style={{ width: '100%', height: '100%' }} />
                ) : (
                  <Users size={rs(46)} color="#FF5C00" strokeWidth={2} />
                )}
              </View>
            </LinearGradient>
            {isAdmin && (
              <View style={S.cameraBadge}>
                <Camera size={rs(13)} color="#FFFFFF" strokeWidth={3} />
              </View>
            )}
          </TouchableOpacity>

          {/* Name (edit or read) */}
          {editingName ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: rp(16), paddingHorizontal: rp(20), width: '100%' }}>
              <View style={S.nameEditBox}>
                <TextInput
                  value={draftName}
                  onChangeText={setDraftName}
                  autoFocus
                  maxLength={60}
                  placeholder="Group name"
                  placeholderTextColor="rgba(255,255,255,0.4)"
                  style={S.nameEditInput}
                />
              </View>
              <TouchableOpacity onPress={saveName} activeOpacity={0.85} style={S.nameEditSave}>
                {savingName
                  ? <ActivityIndicator size="small" color="#FFFFFF" />
                  : <Check size={rs(16)} color="#FFFFFF" strokeWidth={3} />}
              </TouchableOpacity>
              <TouchableOpacity onPress={() => setEditingName(false)} activeOpacity={0.85} style={S.nameEditCancel}>
                <X size={rs(16)} color="#FFFFFF" strokeWidth={2.5} />
              </TouchableOpacity>
            </View>
          ) : (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: rp(14) }}>
              <Text
                color="#FFFFFF"
                fontSize={rf(22)}
                fontWeight="900"
                letterSpacing={-0.5}
                style={{ fontFamily: F.bold }}
                numberOfLines={2}
              >
                {group?.name || 'Group'}
              </Text>
              {isAdmin && (
                <TouchableOpacity onPress={startEditName} activeOpacity={0.7} style={S.nameEditBtn}>
                  <Edit3 size={rs(13)} color="#FF5C00" strokeWidth={2.5} />
                </TouchableOpacity>
              )}
            </View>
          )}

          <Text
            color="rgba(255,255,255,0.55)"
            fontSize={rf(12)}
            fontWeight="600"
            marginTop={rp(4)}
            style={{ fontFamily: F.medium }}
          >
            {members.length} {members.length === 1 ? 'member' : 'members'} · Created {formatDate(group?.createdAt)}
          </Text>
          {group?.description ? (
            <Text
              color="rgba(255,255,255,0.72)"
              fontSize={rf(13)}
              textAlign="center"
              marginTop={rp(10)}
              style={{ fontFamily: F.regular, paddingHorizontal: rp(30), lineHeight: rf(19) }}
            >
              {group.description}
            </Text>
          ) : null}

          {/* Stat pills */}
          <View style={{ flexDirection: 'row', gap: rp(8), marginTop: rp(14) }}>
            <View style={S.statPill}>
              <View style={[S.statPillDot, { backgroundColor: '#FF5C00' }]} />
              <Text color="rgba(255,255,255,0.8)" fontSize={rf(11.5)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                {members.length} Members
              </Text>
            </View>
            {onlineCount > 0 && (
              <View style={[S.statPill, { backgroundColor: 'rgba(16,185,129,0.14)', borderColor: 'rgba(16,185,129,0.3)' }]}>
                <View style={[S.statPillDot, { backgroundColor: '#10B981' }]} />
                <Text color="rgba(255,255,255,0.8)" fontSize={rf(11.5)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  {onlineCount} Online
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: safeBottom + rp(40) }}
        showsVerticalScrollIndicator={false}
      >

        {/* ── Stats tiles ── */}
        <View style={S.statStrip}>
          <View style={[S.statTile, { borderColor: 'rgba(255,159,67,0.22)' }]}>
            <LinearGradient colors={['rgba(255,159,67,0.22)', 'rgba(255,159,67,0.10)']} style={S.statTileIc}>
              <Users size={rs(16)} color="#FF5C00" strokeWidth={2.5} />
            </LinearGradient>
            <Text color="#FF5C00" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>{members.length}</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="900" letterSpacing={0.8} style={{ fontFamily: F.bold, marginTop: 2 }}>MEMBERS</Text>
          </View>
          <View style={[S.statTile, { borderColor: 'rgba(16,185,129,0.22)' }]}>
            <LinearGradient colors={['rgba(16,185,129,0.22)', 'rgba(16,185,129,0.10)']} style={S.statTileIc}>
              <MessageCircle size={rs(16)} color="#10B981" strokeWidth={2.5} />
            </LinearGradient>
            <Text color="#10B981" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>{onlineCount}</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="900" letterSpacing={0.8} style={{ fontFamily: F.bold, marginTop: 2 }}>ONLINE</Text>
          </View>
          <View style={[S.statTile, { borderColor: 'rgba(251,191,36,0.22)' }]}>
            <LinearGradient colors={['rgba(251,191,36,0.22)', 'rgba(251,191,36,0.10)']} style={S.statTileIc}>
              <Crown size={rs(16)} color="#FBBF24" strokeWidth={2.5} />
            </LinearGradient>
            <Text color="#FBBF24" fontSize={rf(20)} fontWeight="900" style={{ fontFamily: F.bold }}>{admins.length}</Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(9)} fontWeight="900" letterSpacing={0.8} style={{ fontFamily: F.bold, marginTop: 2 }}>ADMINS</Text>
          </View>
        </View>

        {/* ── Members section ── */}
        <View style={S.section}>
          <SectionLabel
            icon={<Users size={rs(15)} color="#FF5C00" strokeWidth={2.5} />}
            iconBg="rgba(255,159,67,0.16)"
            label="Members"
            sub={`${members.length} total · ${admins.length} admin${admins.length === 1 ? '' : 's'}`}
          />

          <View style={S.card}>
            {loading ? (
              <View style={{ paddingVertical: rp(32), alignItems: 'center' }}>
                <ActivityIndicator size="small" color="#FF5C00" />
              </View>
            ) : (
              ordered.map((m, i) => {
                const u = m.user;
                const uid = String(u._id || u.id || '');
                const fullName = u.fullName || `${u.firstName || ''} ${u.lastName || ''}`.trim() || 'Member';
                const isCreatorBadge = uid === creatorId;
                const isAdminBadge = m.role === 'admin' || isCreatorBadge;
                const isSelf = uid === myId;
                const isLast = i === ordered.length - 1;
                return (
                  <View key={uid + '-' + i} style={[S.memberRow, isLast && { borderBottomWidth: 0 }]}>
                    <MemberAvatar
                      size={rs(46)}
                      profileImage={u.profileImage}
                      avatarEmoji={u.avatarEmoji}
                      avatarColor={u.avatarColor}
                      name={fullName}
                    />
                    <View style={{ flex: 1, marginLeft: rp(12) }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5) }}>
                        <Text
                          color="#FFFFFF"
                          fontSize={rf(14)}
                          fontWeight="800"
                          style={{ fontFamily: F.bold }}
                          numberOfLines={1}
                        >
                          {fullName}
                        </Text>
                        {isSelf && (
                          <View style={S.youPill}>
                            <Text color="rgba(255,255,255,0.7)" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold }}>YOU</Text>
                          </View>
                        )}
                      </View>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(5), marginTop: rp(4), flexWrap: 'wrap' }}>
                        {isCreatorBadge && (
                          <View style={S.badgeCreator}>
                            <Crown size={rs(9)} color="#FBBF24" strokeWidth={3} />
                            <Text color="#FBBF24" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.3 }}>CREATOR</Text>
                          </View>
                        )}
                        {isAdminBadge && !isCreatorBadge && (
                          <View style={S.badgeAdmin}>
                            <Shield size={rs(9)} color="#60A5FA" strokeWidth={3} />
                            <Text color="#60A5FA" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.3 }}>ADMIN</Text>
                          </View>
                        )}
                        {!isAdminBadge && (
                          <View style={S.badgeMember}>
                            <UserIcon size={rs(9)} color="rgba(255,255,255,0.55)" strokeWidth={3} />
                            <Text color="rgba(255,255,255,0.55)" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3, letterSpacing: 0.3 }}>MEMBER</Text>
                          </View>
                        )}
                        {u.isOnline && (
                          <View style={S.badgeOnline}>
                            <View style={{ width: 5, height: 5, borderRadius: 3, backgroundColor: '#10B981' }} />
                            <Text color="#10B981" fontSize={rf(9)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: 3 }}>ONLINE</Text>
                          </View>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </View>

        {/* ── About section ── */}
        <View style={S.section}>
          <SectionLabel
            icon={<Info size={rs(15)} color="#60A5FA" strokeWidth={2.5} />}
            iconBg="rgba(96,165,250,0.16)"
            label="About"
          />
          <View style={S.card}>
            <View style={S.aboutRow}>
              <View style={[S.aboutRowIc, { backgroundColor: 'rgba(255,159,67,0.14)' }]}>
                <Calendar size={rs(13)} color="#FF5C00" strokeWidth={2.5} />
              </View>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} fontWeight="900" letterSpacing={0.5} style={{ fontFamily: F.bold, width: rs(72), marginLeft: rp(10) }}>CREATED</Text>
              <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1 }}>
                {formatDate(group?.createdAt)}
              </Text>
            </View>
            <View style={[S.aboutRow, { borderBottomWidth: 0 }]}>
              <View style={[S.aboutRowIc, { backgroundColor: 'rgba(167,139,250,0.14)' }]}>
                <Users size={rs(13)} color="#A78BFA" strokeWidth={2.5} />
              </View>
              <Text color="rgba(255,255,255,0.55)" fontSize={rf(11)} fontWeight="900" letterSpacing={0.5} style={{ fontFamily: F.bold, width: rs(72), marginLeft: rp(10) }}>MEMBERS</Text>
              <Text color="#FFFFFF" fontSize={rf(13)} fontWeight="700" style={{ fontFamily: F.semibold, flex: 1 }}>
                {members.length}
              </Text>
            </View>
          </View>
        </View>

        {/* ── Danger zone ── */}
        <View style={S.section}>
          <TouchableOpacity activeOpacity={0.85} onPress={handleLeaveOrDelete} style={S.dangerBtn}>
            <View style={S.dangerIc}>
              {isCreator
                ? <Trash2 size={rs(16)} color="#EF4444" strokeWidth={2.5} />
                : <LogOut size={rs(16)} color="#EF4444" strokeWidth={2.5} />}
            </View>
            <Text color="#EF4444" fontSize={rf(14)} fontWeight="900" style={{ fontFamily: F.bold, marginLeft: rp(10) }}>
              {isCreator ? 'Delete Group' : 'Leave Group'}
            </Text>
          </TouchableOpacity>
        </View>

      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  // ── Hero ──
  hero: {
    paddingHorizontal: rp(18),
    overflow: 'hidden',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  heroTop: { flexDirection: 'row', alignItems: 'center' },
  iconBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },
  avatarRing: {
    width: rs(118), height: rs(118), borderRadius: rs(59),
    padding: rs(3.5),
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInner: {
    width: '100%', height: '100%', borderRadius: rs(55),
    backgroundColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  cameraBadge: {
    position: 'absolute', bottom: rs(2), right: rs(2),
    width: rs(34), height: rs(34), borderRadius: rs(17),
    backgroundColor: '#FF5C00',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 3, borderColor: '#0E0E0E',
  },
  nameEditBtn: {
    width: rs(28), height: rs(28), borderRadius: rs(8),
    backgroundColor: 'rgba(255,159,67,0.15)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.35)',
    alignItems: 'center', justifyContent: 'center',
  },
  nameEditBox: {
    flex: 1, height: rs(44), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.4)',
    paddingHorizontal: rp(12), justifyContent: 'center',
  },
  nameEditInput: { color: '#FFFFFF', fontSize: rf(15), fontWeight: '700', fontFamily: F.bold, padding: 0 },
  nameEditSave: {
    width: rs(40), height: rs(40), borderRadius: rs(11),
    backgroundColor: '#FF5C00', alignItems: 'center', justifyContent: 'center',
  },
  nameEditCancel: {
    width: rs(40), height: rs(40), borderRadius: rs(11),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
    alignItems: 'center', justifyContent: 'center',
  },
  statPill: {
    flexDirection: 'row', alignItems: 'center', gap: 5,
    paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderRadius: 999,
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.28)',
  },
  statPillDot: { width: 6, height: 6, borderRadius: 3 },

  // ── Stat tiles ──
  statStrip: {
    flexDirection: 'row', gap: rp(10),
    marginHorizontal: rp(16), marginTop: rp(16),
  },
  statTile: {
    flex: 1, alignItems: 'center', paddingVertical: rp(14),
    backgroundColor: '#111111',
    borderRadius: rs(16),
    borderWidth: 1,
  },
  statTileIc: {
    width: rs(36), height: rs(36), borderRadius: rs(11),
    alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(8),
  },

  // ── Section + cards ──
  section: { marginHorizontal: rp(16), marginTop: rp(22) },
  sectionHead: { flexDirection: 'row', alignItems: 'center', marginBottom: rp(12) },
  sectionIc: {
    width: rs(34), height: rs(34), borderRadius: rs(11),
    borderWidth: 1,
    alignItems: 'center', justifyContent: 'center',
    marginRight: rp(10),
  },

  card: {
    backgroundColor: '#111111',
    borderRadius: rs(18),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    overflow: 'hidden',
  },

  // ── Member rows ──
  memberRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(11), paddingHorizontal: rp(14),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  youPill: {
    paddingHorizontal: rp(6), paddingVertical: rp(2),
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.10)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
  },
  badgeCreator: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(251,191,36,0.14)',
    borderWidth: 1, borderColor: 'rgba(251,191,36,0.36)',
  },
  badgeAdmin: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(96,165,250,0.14)',
    borderWidth: 1, borderColor: 'rgba(96,165,250,0.36)',
  },
  badgeMember: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
  },
  badgeOnline: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(7), paddingVertical: rp(3),
    borderRadius: 999,
    backgroundColor: 'rgba(16,185,129,0.14)',
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.30)',
  },

  // ── About rows ──
  aboutRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(13), paddingHorizontal: rp(14),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
  },
  aboutRowIc: {
    width: rs(28), height: rs(28), borderRadius: rs(8),
    alignItems: 'center', justifyContent: 'center',
  },

  // ── Danger ──
  dangerBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    paddingVertical: rp(15), borderRadius: rs(16),
    backgroundColor: 'rgba(239,68,68,0.09)',
    borderWidth: 1.5, borderColor: 'rgba(239,68,68,0.28)',
  },
  dangerIc: {
    width: rs(32), height: rs(32), borderRadius: rs(9),
    backgroundColor: 'rgba(239,68,68,0.14)',
    alignItems: 'center', justifyContent: 'center',
  },
});
