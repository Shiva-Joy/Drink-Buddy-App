import React, { useState, useEffect } from 'react';
import {
  View, ScrollView, TouchableOpacity, Image, Platform,
  TextInput, StyleSheet, Alert, ActivityIndicator,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';
import {
  ArrowLeft, Camera, Edit3, Check, X, Phone, Video,
  Shield, Image as ImgIcon, Film, Bell, BellOff,
  Archive, Trash2, Ban, UserX, MapPin, Calendar,
  ChevronRight, MessageCircle, Users, Star,
} from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';

export default function FriendInfoScreen({ friend, onBack, isOwnProfile, onRemoveFriend, onChatCleared, onCall }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [bio, setBio]               = useState(friend?.bio || '');
  const [editingBio, setEditingBio] = useState(false);
  const [saving, setSaving]         = useState(false);
  const [uploading, setUploading]   = useState(false);
  const [profileImg, setProfileImg] = useState(friend?.profileImage || null);
  const [sharedMedia, setSharedMedia] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [friendData, setFriendData] = useState(null);
  const [muted, setMuted]           = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const name   = friend?.name || friend?.firstName || 'Unknown';
  const online = friend?.online || false;

  useEffect(() => {
    (async () => {
      try {
        if (isOwnProfile) {
          setFriendData(user);
          setProfileImg(user?.profileImage || null);
          setBio(user?.bio || '');
        } else if (friend?.id) {
          const result = await api.request(`/user/${friend.id}`, { auth: true });
          const data = result?.data || result;
          if (data) {
            setFriendData(data);
            setProfileImg(data.profileImage || friend?.profileImage || null);
            setBio(data.bio || friend?.bio || '');
          }
        }
      } catch (e) { console.warn('[FriendInfo] load friend data failed:', e?.message); }
    })();
  }, [friend?.id]);

  useEffect(() => {
    (async () => {
      setLoadingMedia(true);
      try {
        if (friend?.id && !friend.id.startsWith?.('demo')) {
          const result = await api.getMessages(friend.id);
          const msgs = Array.isArray(result) ? result : result?.messages || [];
          setSharedMedia(
            msgs.filter(m => m.type === 'image' || m.type === 'video')
              .map(m => ({ id: m._id, type: m.type, uri: m.type === 'image' ? m.imageUri : m.videoUri }))
              .filter(m => m.uri)
          );
        }
      } catch (e) { console.warn('[FriendInfo] load shared media failed:', e?.message); }
      setLoadingMedia(false);
    })();
  }, [friend?.id]);

  const handleSaveBio = async () => {
    if (!isOwnProfile) return;
    setSaving(true);
    try {
      await api.updateProfile({ bio: bio.trim() });
      await refreshUser();
      setEditingBio(false);
      showToast('Bio updated!', 'success');
    } catch { showToast('Failed', 'error'); }
    setSaving(false);
  };

  const handleChangeImage = async () => {
    if (!isOwnProfile) return;
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], quality: 0.8, allowsEditing: true, aspect: [1, 1],
      });
      if (!res.canceled && res.assets?.[0]) {
        setUploading(true);
        try {
          const result = await api.uploadProfileImage(res.assets[0].uri);
          const newImg = result?.profileImage || result?.data?.profileImage;
          if (newImg) setProfileImg(newImg);
          await refreshUser();
          showToast('Photo updated!', 'success');
        } catch { showToast('Upload failed', 'error'); }
        setUploading(false);
      }
    } catch (e) { console.warn('[FriendInfo] image picker failed:', e?.message); }
  };

  const imgUri      = api.resolveImageUrl(profileImg);
  const avatarEmoji = friendData?.avatarEmoji || friend?.avatarEmoji || (isOwnProfile ? user?.avatarEmoji : null);
  const avatarColor = friendData?.avatarColor || friend?.avatarColor || (isOwnProfile ? user?.avatarColor : null);

  const joinedDate  = friendData?.createdAt
    ? new Date(friendData.createdAt).toLocaleDateString(undefined, { month: 'short', year: 'numeric' })
    : '—';
  const mutualCount = friendData?.mutualFriends?.length || friendData?.mutualFriendsCount || 0;
  const username    = friendData?.username || friend?.username || '';

  return (
    <View style={S.root}>

      {/* ── Fixed header ── */}
      <View style={[S.header, { paddingTop: safeTop + rp(6) }]}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={S.headerTitle}>
          {isOwnProfile ? 'My Profile' : 'Contact Info'}
        </Text>
        <View style={{ width: rs(40) }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: safeBottom + rp(48) }}
      >

        {/* ── Hero blurred backdrop ── */}
        <View style={S.heroWrap}>
          {imgUri ? (
            <Image source={{ uri: imgUri }} style={S.heroBlur} blurRadius={50} />
          ) : (
            <View style={[S.heroBlur, { backgroundColor: avatarColor || '#1A1A2E' }]} />
          )}
          {/* Dark gradient overlay */}
          <LinearGradient
            colors={['rgba(14,14,14,0)', 'rgba(14,14,14,0.6)', 'rgba(14,14,14,1)']}
            locations={[0, 0.5, 1]}
            style={StyleSheet.absoluteFill}
          />
          {/* Orange tint at the top */}
          <LinearGradient
            colors={['rgba(255,159,67,0.10)', 'transparent']}
            locations={[0, 1]}
            style={StyleSheet.absoluteFill}
          />
        </View>

        {/* ── Avatar + name section ── */}
        <View style={S.profileSection}>

          {/* Avatar with orange gradient ring */}
          <TouchableOpacity
            onPress={isOwnProfile ? handleChangeImage : undefined}
            activeOpacity={isOwnProfile ? 0.85 : 1}
            style={S.avatarOuter}
          >
            <LinearGradient
              colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={S.avatarRing}
            >
              <View style={[S.avatarInner, avatarEmoji && !imgUri ? { backgroundColor: avatarColor || '#1E1E2E' } : null]}>
                {uploading ? (
                  <WineGlassLoader size="large" color="#FF5C00" />
                ) : imgUri ? (
                  <Image source={{ uri: imgUri }} style={S.avatarImg} resizeMode="cover" />
                ) : avatarEmoji ? (
                  <Text style={{ fontSize: rf(58), lineHeight: rf(70) }}>{avatarEmoji}</Text>
                ) : (
                  <Text style={{ fontSize: rf(50), fontFamily: F.bold, color: '#FF5C00', letterSpacing: -1 }}>
                    {name.charAt(0).toUpperCase()}
                  </Text>
                )}
              </View>
            </LinearGradient>

            {/* Online dot */}
            {!isOwnProfile && online && (
              <View style={S.onlineDot}>
                <View style={S.onlineDotInner} />
              </View>
            )}
            {/* Camera badge */}
            {isOwnProfile && (
              <View style={S.cameraBadge}>
                <Camera size={rs(13)} color="#0E0E0E" strokeWidth={3} />
              </View>
            )}
          </TouchableOpacity>

          {/* Name */}
          <Text style={S.profileName}>{name}</Text>

          {/* Username + status */}
          <View style={S.profileMeta}>
            {username ? (
              <Text style={S.usernameText}>{username}</Text>
            ) : null}
            {!isOwnProfile && (
              <View style={[S.statusPill, online
                ? { backgroundColor: 'rgba(74,222,128,0.12)', borderColor: 'rgba(74,222,128,0.35)' }
                : { backgroundColor: 'rgba(255,255,255,0.06)', borderColor: 'rgba(255,255,255,0.1)' }
              ]}>
                <View style={[S.statusDot, { backgroundColor: online ? '#4ADE80' : '#6B7280' }]} />
                <Text style={[S.statusText, { color: online ? '#4ADE80' : 'rgba(255,255,255,0.45)' }]}>
                  {online ? 'Active Now' : 'Offline'}
                </Text>
              </View>
            )}
          </View>

          {/* Bio */}
          {editingBio ? (
            <View style={S.bioEditWrap}>
              <TextInput
                value={bio}
                onChangeText={setBio}
                placeholder="Write your bio…"
                placeholderTextColor="rgba(255,255,255,0.35)"
                style={S.bioInput}
                multiline
                maxLength={150}
                autoFocus
              />
              <View style={S.bioBtnRow}>
                <TouchableOpacity onPress={handleSaveBio} activeOpacity={0.85} style={S.bioBtnSave}>
                  {saving
                    ? <ActivityIndicator size="small" color="#0E0E0E" />
                    : <Check size={rs(14)} color="#0E0E0E" strokeWidth={3} />}
                  <Text style={S.bioBtnSaveTxt}>Save</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  onPress={() => { setEditingBio(false); setBio(friend?.bio || user?.bio || ''); }}
                  activeOpacity={0.85} style={S.bioBtnCancel}
                >
                  <X size={rs(14)} color="rgba(255,255,255,0.65)" strokeWidth={2.5} />
                  <Text style={S.bioBtnCancelTxt}>Cancel</Text>
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={isOwnProfile ? () => setEditingBio(true) : undefined}
              activeOpacity={0.75}
              style={S.bioWrap}
            >
              <Text style={S.bioText}>
                {bio || (isOwnProfile ? 'Tap to add a bio…' : 'No bio yet')}
              </Text>
              {isOwnProfile && (
                <Edit3 size={rs(11)} color="rgba(255,159,67,0.75)" style={{ marginLeft: rp(6) }} />
              )}
            </TouchableOpacity>
          )}

          {/* Action buttons */}
          {!isOwnProfile && (
            <View style={S.actionRow}>
              {/* Message — orange gradient */}
              <TouchableOpacity activeOpacity={0.85} onPress={onBack} style={S.actionItemMain}>
                <LinearGradient
                  colors={['#FF5C00', '#FF3D00']}
                  start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
                  style={S.actionIconGrad}
                >
                  <MessageCircle size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
                </LinearGradient>
                <Text style={S.actionLabelMain}>Message</Text>
              </TouchableOpacity>

              {/* Audio call */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { if (typeof onCall === 'function') { onBack?.(); onCall(friend, 'audio'); } else showToast('Unavailable', 'error'); }}
                style={S.actionItem}
              >
                <View style={[S.actionIcon, { backgroundColor: 'rgba(96,165,250,0.14)', borderColor: 'rgba(96,165,250,0.25)' }]}>
                  <Phone size={rs(19)} color="#60A5FA" strokeWidth={2.5} />
                </View>
                <Text style={S.actionLabel}>Audio</Text>
              </TouchableOpacity>

              {/* Video call */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { if (typeof onCall === 'function') { onBack?.(); onCall(friend, 'video'); } else showToast('Unavailable', 'error'); }}
                style={S.actionItem}
              >
                <View style={[S.actionIcon, { backgroundColor: 'rgba(167,139,250,0.14)', borderColor: 'rgba(167,139,250,0.25)' }]}>
                  <Video size={rs(19)} color="#A78BFA" strokeWidth={2.5} />
                </View>
                <Text style={S.actionLabel}>Video</Text>
              </TouchableOpacity>

              {/* Mute / Bell */}
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => { setMuted(m => !m); showToast(muted ? 'Unmuted' : 'Muted', 'success'); }}
                style={S.actionItem}
              >
                <View style={[S.actionIcon, { backgroundColor: 'rgba(34,197,94,0.12)', borderColor: 'rgba(34,197,94,0.22)' }]}>
                  {muted
                    ? <BellOff size={rs(19)} color="#22C55E" strokeWidth={2.5} />
                    : <Bell   size={rs(19)} color="#22C55E" strokeWidth={2.5} />}
                </View>
                <Text style={S.actionLabel}>{muted ? 'Unmute' : 'Mute'}</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* ── Stats strip ── */}
        <View style={S.statsCard}>
          <View style={S.statCell}>
            <LinearGradient colors={['rgba(255,159,67,0.18)','rgba(255,159,67,0.06)']} style={S.statIconWrap}>
              <Calendar size={rs(16)} color="#FF5C00" strokeWidth={2.5} />
            </LinearGradient>
            <Text style={S.statValue}>{joinedDate}</Text>
            <Text style={S.statLabel}>Joined</Text>
          </View>
          <View style={S.statDivider} />
          <View style={S.statCell}>
            <LinearGradient colors={['rgba(96,165,250,0.18)','rgba(96,165,250,0.06)']} style={S.statIconWrap}>
              <Users size={rs(16)} color="#60A5FA" strokeWidth={2.5} />
            </LinearGradient>
            <Text style={S.statValue}>{mutualCount}</Text>
            <Text style={S.statLabel}>Mutual</Text>
          </View>
          <View style={S.statDivider} />
          <View style={S.statCell}>
            <LinearGradient colors={['rgba(251,191,36,0.18)','rgba(251,191,36,0.06)']} style={S.statIconWrap}>
              <Star size={rs(16)} color="#FBBF24" strokeWidth={2.5} fill="#FBBF24" />
            </LinearGradient>
            <Text style={S.statValue}>{sharedMedia.length}</Text>
            <Text style={S.statLabel}>Media</Text>
          </View>
        </View>

        {/* ── Shared Media ── */}
        <SectionLabel label="Shared Media" right={sharedMedia.length > 0 ? `${sharedMedia.length} files` : null} />

        {loadingMedia ? (
          <View style={S.mediaLoading}>
            <WineGlassLoader size="small" color="#FF5C00" />
          </View>
        ) : sharedMedia.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={S.mediaScroll}
            decelerationRate="fast"
            snapToInterval={rs(126) + rp(12)}
            snapToAlignment="start"
          >
            {sharedMedia.map((m, idx) => (
              <TouchableOpacity key={m.id || idx} activeOpacity={0.82}
                style={[S.mediaCard, { marginLeft: idx === 0 ? rp(20) : 0 }]}>
                <Image source={{ uri: m.uri }} style={S.mediaImg} resizeMode="cover" />
                <LinearGradient
                  colors={['transparent', 'rgba(0,0,0,0.9)']}
                  style={S.mediaFade}
                />
                <View style={[S.mediaBadge,
                  m.type === 'video'
                    ? { backgroundColor: 'rgba(167,139,250,0.9)' }
                    : { backgroundColor: 'rgba(255,159,67,0.9)' }
                ]}>
                  {m.type === 'video'
                    ? <Film    size={rs(9)} color="#FFFFFF" strokeWidth={3} />
                    : <ImgIcon size={rs(9)} color="#FFFFFF" strokeWidth={3} />}
                </View>
              </TouchableOpacity>
            ))}
            <View style={{ width: rp(20) }} />
          </ScrollView>
        ) : (
          <View style={S.mediaEmpty}>
            <ImgIcon size={rs(26)} color="rgba(255,255,255,0.18)" strokeWidth={1.5} />
            <Text style={S.mediaEmptyTxt}>No shared media yet</Text>
          </View>
        )}

        {/* ── Chat Settings ── */}
        {!isOwnProfile && (
          <>
            <SectionLabel label="Chat Settings" />
            <View style={S.settingsCard}>
              <SettingsRow
                icon={muted ? BellOff : Bell}
                iconColor="#22C55E"
                label={muted ? 'Unmute notifications' : 'Mute notifications'}
                sub={muted ? 'Sounds are disabled' : 'Receive sounds & vibration'}
                onPress={() => { setMuted(!muted); showToast(muted ? 'Unmuted' : 'Muted', 'success'); }}
                right={
                  <View style={[S.toggle, muted && S.toggleOn]}>
                    <View style={[S.toggleDot, muted && S.toggleDotOn]} />
                  </View>
                }
              />
              <Hairline />
              <SettingsRow
                icon={Archive}
                iconColor="#60A5FA"
                label="Archive chat"
                sub="Hide from main list"
                onPress={() => showToast('Chat archived', 'success')}
              />
              <Hairline />
              <SettingsRow
                icon={Trash2}
                iconColor="#FBBF24"
                label="Clear history"
                sub="Delete all messages"
                loading={actionLoading === 'clear'}
                onPress={() => Alert.alert('Clear History', `Delete all messages with ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: async () => {
                    setActionLoading('clear');
                    let serverOk = false;
                    try {
                      await api.request(`/chat/messages/${friend.id}/clear`, { method: 'DELETE', auth: true });
                      serverOk = true;
                      showToast('Chat history cleared', 'success');
                    } catch { showToast('Cleared locally', 'info'); }
                    setActionLoading(null);
                    onChatCleared?.(serverOk);
                  }},
                ])}
              />
            </View>

            {/* ── Privacy ── */}
            <SectionLabel label="Privacy" tone="danger" />
            <View style={S.settingsCard}>
              <SettingsRow
                icon={Ban}
                iconColor="#EF4444"
                label="Block user"
                sub="They can't message or call you"
                danger
                loading={actionLoading === 'block'}
                onPress={() => Alert.alert('Block User', `Block ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Block', style: 'destructive', onPress: async () => {
                    setActionLoading('block');
                    try { await api.blockUser(friend.id); showToast(`${name} blocked`, 'info'); onBack?.(); }
                    catch { showToast('Failed to block', 'error'); }
                    setActionLoading(null);
                  }},
                ])}
              />
              <Hairline />
              <SettingsRow
                icon={UserX}
                iconColor="#EF4444"
                label="Remove friend"
                sub="Disconnect from your friend list"
                danger
                loading={actionLoading === 'remove'}
                onPress={() => Alert.alert('Remove Friend', `Remove ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: async () => {
                    setActionLoading('remove');
                    try { await api.removeFriend(friend.id); showToast('Removed', 'info'); onRemoveFriend?.(friend.id); onBack?.(); }
                    catch { showToast('Failed', 'error'); }
                    setActionLoading(null);
                  }},
                ])}
              />
            </View>
          </>
        )}

        {/* Encryption note */}
        <View style={S.encryptRow}>
          <Shield size={rs(12)} color="rgba(255,159,67,0.6)" strokeWidth={2.5} />
          <Text style={S.encryptTxt}>Messages are end-to-end encrypted</Text>
        </View>

      </ScrollView>
    </View>
  );
}

/* ─── Sub-components ─── */

function SectionLabel({ label, right, tone }) {
  return (
    <View style={S.sectionRow}>
      <Text style={[S.sectionLabel, tone === 'danger' && { color: '#EF4444' }]}>
        {label.toUpperCase()}
      </Text>
      {right ? <Text style={S.sectionRight}>{right}</Text> : null}
    </View>
  );
}

function SettingsRow({ icon: Icon, iconColor = '#FF5C00', label, sub, onPress, right, loading, danger }) {
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onPress} style={S.settingsRow}>
      <View style={[S.settingsRowIc, { backgroundColor: `${iconColor}15`, borderColor: `${iconColor}28` }]}>
        {loading
          ? <ActivityIndicator size="small" color={iconColor} />
          : <Icon size={rs(17)} color={iconColor} strokeWidth={2.5} />}
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[S.settingsRowLabel, danger && { color: '#EF4444' }]}>{label}</Text>
        {sub ? <Text style={S.settingsRowSub} numberOfLines={1}>{sub}</Text> : null}
      </View>
      {right || <ChevronRight size={rs(16)} color="rgba(255,255,255,0.2)" strokeWidth={2} />}
    </TouchableOpacity>
  );
}

function Hairline() {
  return <View style={S.hairline} />;
}

/* ─── Styles ─── */
const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  /* ── Header ── */
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(16), paddingBottom: rp(10),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    zIndex: 10,
  },
  headerTitle: {
    flex: 1, textAlign: 'center',
    fontSize: rf(15), fontFamily: F.bold,
    color: '#FFFFFF', letterSpacing: 0.2,
  },
  backBtn: {
    width: rs(38), height: rs(38), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },

  /* ── Hero ── */
  heroWrap: {
    height: rs(220),
    overflow: 'hidden',
  },
  heroBlur: {
    ...StyleSheet.absoluteFillObject,
    opacity: 0.5,
  },

  /* ── Profile section ── */
  profileSection: {
    alignItems: 'center',
    paddingHorizontal: rp(20),
    marginTop: -rs(70),
    paddingBottom: rp(4),
  },

  /* Avatar */
  avatarOuter: {
    position: 'relative',
    ...Platform.select({
      ios: { shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 10 }, shadowOpacity: 0.45, shadowRadius: 22 },
      android: { elevation: 14 },
    }),
  },
  avatarRing: {
    width: rs(128), height: rs(128), borderRadius: rs(64),
    padding: rs(3.5),
    alignItems: 'center', justifyContent: 'center',
  },
  avatarInner: {
    width: rs(121), height: rs(121), borderRadius: rs(60.5),
    backgroundColor: '#111111',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },

  onlineDot: {
    position: 'absolute', bottom: rs(5), right: rs(5),
    width: rs(22), height: rs(22), borderRadius: rs(11),
    backgroundColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
  },
  onlineDotInner: { width: rs(13), height: rs(13), borderRadius: rs(6.5), backgroundColor: '#4ADE80' },

  cameraBadge: {
    position: 'absolute', bottom: rs(2), right: rs(2),
    width: rs(34), height: rs(34), borderRadius: rs(17),
    backgroundColor: '#FF5C00',
    borderWidth: 3, borderColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
  },

  /* Name / meta */
  profileName: {
    fontSize: rf(24), fontFamily: F.bold, color: '#FFFFFF',
    letterSpacing: -0.5, marginTop: rp(14), textAlign: 'center',
  },
  profileMeta: {
    flexDirection: 'row', alignItems: 'center',
    gap: rp(8), marginTop: rp(6), flexWrap: 'wrap', justifyContent: 'center',
  },
  usernameText: {
    fontSize: rf(12), fontFamily: F.medium, color: 'rgba(255,255,255,0.45)',
  },
  statusPill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(10), paddingVertical: rp(4),
    borderRadius: rs(20), borderWidth: 1,
  },
  statusDot: { width: rs(7), height: rs(7), borderRadius: rs(3.5), marginRight: rp(5) },
  statusText: { fontSize: rf(11), fontFamily: F.semibold, letterSpacing: 0.3 },

  /* Bio */
  bioWrap: {
    flexDirection: 'row', alignItems: 'center',
    justifyContent: 'center',
    marginTop: rp(12),
    paddingHorizontal: rp(12),
    maxWidth: '88%',
  },
  bioText: {
    fontSize: rf(13), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.6)', textAlign: 'center', lineHeight: rf(20),
  },
  bioEditWrap: { width: '100%', marginTop: rp(14) },
  bioInput: {
    color: '#FFFFFF', fontSize: rf(13), fontFamily: F.regular,
    backgroundColor: '#111111',
    borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.35)',
    borderRadius: rs(14),
    paddingHorizontal: rp(14), paddingVertical: rp(12),
    minHeight: rs(76), textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  bioBtnRow: { flexDirection: 'row', gap: rp(10), marginTop: rp(10) },
  bioBtnSave: {
    flex: 1, height: rs(42), borderRadius: rs(12),
    backgroundColor: '#FF5C00',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
  },
  bioBtnSaveTxt: { fontSize: rf(13), fontFamily: F.bold, color: '#0E0E0E' },
  bioBtnCancel: {
    flex: 1, height: rs(42), borderRadius: rs(12),
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A',
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: rp(6),
  },
  bioBtnCancelTxt: { fontSize: rf(13), fontFamily: F.bold, color: 'rgba(255,255,255,0.65)' },

  /* ── Action buttons ── */
  actionRow: {
    flexDirection: 'row', alignItems: 'flex-start',
    justifyContent: 'space-between',
    width: '100%', marginTop: rp(24),
    paddingHorizontal: rp(4),
  },
  actionItemMain: { alignItems: 'center', flex: 1 },
  actionItem:     { alignItems: 'center', flex: 1 },
  actionIconGrad: {
    width: rs(52), height: rs(52), borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center',
    ...Platform.select({
      ios: { shadowColor: '#FF5C00', shadowOffset: { width: 0, height: 5 }, shadowOpacity: 0.45, shadowRadius: 12 },
      android: { elevation: 8 },
    }),
  },
  actionIcon: {
    width: rs(52), height: rs(52), borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  actionLabelMain: {
    fontSize: rf(11), fontFamily: F.semibold,
    color: '#FF5C00', marginTop: rp(7), letterSpacing: 0.2,
  },
  actionLabel: {
    fontSize: rf(11), fontFamily: F.semibold,
    color: 'rgba(255,255,255,0.6)', marginTop: rp(7), letterSpacing: 0.2,
  },

  /* ── Stats card ── */
  statsCard: {
    flexDirection: 'row', alignItems: 'stretch',
    marginHorizontal: rp(16), marginTop: rp(24),
    backgroundColor: '#111111',
    borderRadius: rs(20),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    paddingVertical: rp(18),
    overflow: 'hidden',
  },
  statCell: { flex: 1, alignItems: 'center', gap: rp(4) },
  statDivider: { width: 1, backgroundColor: 'rgba(255,255,255,0.07)' },
  statIconWrap: {
    width: rs(36), height: rs(36), borderRadius: rs(12),
    alignItems: 'center', justifyContent: 'center',
    marginBottom: rp(4),
  },
  statValue: {
    fontSize: rf(15), fontFamily: F.bold, color: '#FFFFFF', letterSpacing: -0.3,
  },
  statLabel: {
    fontSize: rf(10), fontFamily: F.medium,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 0.6,
  },

  /* ── Section label ── */
  sectionRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
    paddingHorizontal: rp(20), marginTop: rp(28), marginBottom: rp(10),
  },
  sectionLabel: {
    fontSize: rf(10.5), fontFamily: F.bold,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 1.4,
  },
  sectionRight: {
    fontSize: rf(10.5), fontFamily: F.medium, color: '#FF5C00',
  },

  /* ── Shared media ── */
  mediaScroll: { gap: rp(12), paddingVertical: rp(4) },
  mediaCard: {
    width: rs(126), height: rs(168),
    borderRadius: rs(16), overflow: 'hidden',
    backgroundColor: '#1A1A1A',
  },
  mediaImg: { width: '100%', height: '100%' },
  mediaFade: {
    position: 'absolute', left: 0, right: 0, bottom: 0, height: '45%',
  },
  mediaBadge: {
    position: 'absolute', top: rp(8), left: rp(8),
    width: rs(22), height: rs(22), borderRadius: rs(11),
    alignItems: 'center', justifyContent: 'center',
  },
  mediaLoading: { height: rs(110), alignItems: 'center', justifyContent: 'center' },
  mediaEmpty: {
    alignItems: 'center', justifyContent: 'center',
    marginHorizontal: rp(20), paddingVertical: rp(32),
    backgroundColor: '#111111',
    borderRadius: rs(16),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    marginTop: rp(4),
  },
  mediaEmptyTxt: {
    fontSize: rf(12), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.35)', marginTop: rp(8),
  },

  /* ── Settings card ── */
  settingsCard: {
    marginHorizontal: rp(16),
    backgroundColor: '#111111',
    borderRadius: rs(20),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    paddingHorizontal: rp(14),
    overflow: 'hidden',
  },
  settingsRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingVertical: rp(14), gap: rp(12),
  },
  settingsRowIc: {
    width: rs(40), height: rs(40), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },
  settingsRowLabel: {
    fontSize: rf(13.5), fontFamily: F.semibold, color: '#FFFFFF',
  },
  settingsRowSub: {
    fontSize: rf(11), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.4)', marginTop: rp(2),
  },
  hairline: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.05)',
    marginLeft: rs(52),
  },

  /* Toggle */
  toggle: {
    width: rs(42), height: rs(24), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.08)',
    padding: rs(3), justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.12)',
  },
  toggleOn: {
    backgroundColor: 'rgba(255,159,67,0.25)',
    borderColor: 'rgba(255,159,67,0.5)',
    alignItems: 'flex-end',
  },
  toggleDot: {
    width: rs(17), height: rs(17), borderRadius: rs(8.5),
    backgroundColor: '#666',
  },
  toggleDotOn: { backgroundColor: '#FF5C00' },

  /* Encrypt note */
  encryptRow: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    marginTop: rp(30),
    paddingHorizontal: rp(20), gap: rp(6),
  },
  encryptTxt: {
    fontSize: rf(11), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.35)', letterSpacing: 0.2,
  },
});
