import React, { useState, useEffect } from 'react';
import {
  View, ScrollView, TouchableOpacity, Image, Platform,
  TextInput, StyleSheet, Alert,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Camera, Edit3, Check, X, Phone, Video,
  Shield, Image as ImgIcon, Film, Bell, BellOff,
  Archive, Trash2, Ban, UserX, MapPin, Calendar,
} from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';

import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';
import { DS_COLORS, DS_SIZES, DS_SPACING, DS_TYPOGRAPHY } from '../theme/designSystem';

const MEDIA_SIZE = (wp(100) - rp(52)) / 3;

export default function FriendInfoScreen({ friend, onBack, isOwnProfile, onRemoveFriend }) {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();

  const [bio, setBio] = useState(friend?.bio || '');
  const [editingBio, setEditingBio] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [profileImg, setProfileImg] = useState(friend?.profileImage || null);
  const [sharedMedia, setSharedMedia] = useState([]);
  const [loadingMedia, setLoadingMedia] = useState(true);
  const [friendData, setFriendData] = useState(null);
  const [muted, setMuted] = useState(false);
  const [actionLoading, setActionLoading] = useState(null);

  const name = friend?.name || friend?.firstName || 'Unknown';
  const online = friend?.online || false;

  // Fetch profile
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

  // Load shared media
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

  const imgUri = profileImg?.startsWith?.('http') ? profileImg : profileImg ? `${api.baseUrl?.replace('/api', '')}${profileImg}` : null;

  return (
    <View style={S.root}>
      {/* Header */}
      <View style={S.header}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.backBtn}>
          <ArrowLeft size={DS_SIZES.icon.sm} color={DS_COLORS.text.primary} />
        </TouchableOpacity>
        <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.lg} fontWeight="700" style={{ fontFamily: F.bold, flex: 1, textAlign: 'center' }}>
          {isOwnProfile ? 'My Profile' : name}
        </Text>
        <View style={{ width: DS_SIZES.icon.lg }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: safeBottom + DS_SPACING.xl }}>
        {/* Profile Card */}
        <View style={S.profileCard}>
          {/* Avatar */}
          <TouchableOpacity
            onPress={isOwnProfile ? handleChangeImage : undefined}
            activeOpacity={isOwnProfile ? 0.7 : 1}
            style={S.avatarContainer}
          >
            <View style={S.avatar}>
              {uploading ? (
                <Spinner size="large" color={DS_COLORS.primary.main} />
              ) : imgUri ? (
                <Image source={{ uri: imgUri }} style={S.avatarImg} />
              ) : (
                <Text color={DS_COLORS.primary.main} fontSize={rf(56)} fontWeight="900" style={{ fontFamily: F.bold }}>
                  {name.charAt(0).toUpperCase()}
                </Text>
              )}
            </View>

            {/* Status Badge */}
            {!isOwnProfile && (
              <View style={[S.statusBadge, { backgroundColor: online ? DS_COLORS.primary.main : DS_COLORS.text.tertiary }]}>
                <View style={S.statusDot} />
              </View>
            )}

            {/* Edit Button */}
            {isOwnProfile && (
              <View style={S.editBadge}>
                <Camera size={rs(16)} color={DS_COLORS.text.primary} strokeWidth={2.5} />
              </View>
            )}
          </TouchableOpacity>

          {/* Name & Status */}
          <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.xxl} fontWeight="700" style={{ fontFamily: F.bold, marginTop: DS_SPACING.lg }}>
            {name}
          </Text>

          {!isOwnProfile && (
            <View style={S.statusRow}>
              <View style={[S.statusIndicator, { backgroundColor: online ? DS_COLORS.primary.main : DS_COLORS.text.tertiary }]} />
              <Text color={DS_COLORS.text.secondary} fontSize={DS_TYPOGRAPHY.fontSize.sm} style={{ fontFamily: F.medium }}>
                {online ? 'Active now' : 'Offline'}
              </Text>
            </View>
          )}

          {/* Bio */}
          {editingBio ? (
            <View style={S.bioEditContainer}>
              <View style={S.bioInputWrap}>
                <TextInput
                  value={bio}
                  onChangeText={setBio}
                  placeholder="Write your bio..."
                  placeholderTextColor={DS_COLORS.text.tertiary}
                  style={S.bioInput}
                  multiline
                  maxLength={150}
                  autoFocus
                />
              </View>
              <View style={S.bioActions}>
                <TouchableOpacity onPress={handleSaveBio} style={[S.bioActionBtn, S.bioSaveBtn]}>
                  {saving ? <Spinner size="small" color={DS_COLORS.text.primary} /> : <Check size={rs(18)} color={DS_COLORS.text.primary} />}
                </TouchableOpacity>
                <TouchableOpacity onPress={() => { setEditingBio(false); setBio(friend?.bio || user?.bio || ''); }} style={[S.bioActionBtn, S.bioCancelBtn]}>
                  <X size={rs(18)} color={DS_COLORS.text.secondary} />
                </TouchableOpacity>
              </View>
            </View>
          ) : (
            <TouchableOpacity
              onPress={isOwnProfile ? () => setEditingBio(true) : undefined}
              activeOpacity={isOwnProfile ? 0.7 : 1}
              style={S.bioContainer}
            >
              <Text color={DS_COLORS.text.secondary} fontSize={DS_TYPOGRAPHY.fontSize.sm} textAlign="center" style={{ fontFamily: F.regular, lineHeight: rf(20) }}>
                {bio || (isOwnProfile ? 'Add a bio to tell others about yourself' : 'No bio yet')}
              </Text>
              {isOwnProfile && <Edit3 size={rs(14)} color={DS_COLORS.text.tertiary} style={{ marginLeft: DS_SPACING.xs }} />}
            </TouchableOpacity>
          )}

          {/* Action Buttons */}
          {!isOwnProfile && (
            <View style={S.actionRow}>
              <TouchableOpacity activeOpacity={0.8} style={S.primaryAction}>
                <Phone size={rs(20)} color={DS_COLORS.text.primary} strokeWidth={2.5} />
                <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.sm} fontWeight="700" style={{ fontFamily: F.bold }}>Audio Call</Text>
              </TouchableOpacity>
              <TouchableOpacity activeOpacity={0.8} style={S.secondaryAction}>
                <Video size={rs(20)} color={DS_COLORS.primary.main} strokeWidth={2.5} />
                <Text color={DS_COLORS.primary.main} fontSize={DS_TYPOGRAPHY.fontSize.sm} fontWeight="700" style={{ fontFamily: F.bold }}>Video Call</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        {/* Shared Media Section */}
        <View style={S.section}>
          <View style={S.sectionHeader}>
            <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.md} fontWeight="700" style={{ fontFamily: F.bold }}>
              Shared Media
            </Text>
            <View style={S.countBadge}>
              <Text color={DS_COLORS.primary.main} fontSize={DS_TYPOGRAPHY.fontSize.xs} fontWeight="700" style={{ fontFamily: F.bold }}>
                {sharedMedia.length}
              </Text>
            </View>
          </View>

          {loadingMedia ? (
            <View style={S.emptyState}>
              <Spinner size="small" color={DS_COLORS.primary.main} />
            </View>
          ) : sharedMedia.length > 0 ? (
            <View style={S.mediaGrid}>
              {sharedMedia.slice(0, 9).map(m => (
                <View key={m.id} style={S.mediaItem}>
                  <Image source={{ uri: m.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                  {m.type === 'video' && (
                    <View style={S.videoTag}>
                      <Film size={rs(12)} color={DS_COLORS.text.primary} strokeWidth={2.5} />
                    </View>
                  )}
                </View>
              ))}
              {sharedMedia.length > 9 && (
                <View style={[S.mediaItem, S.mediaMore]}>
                  <Text color={DS_COLORS.primary.main} fontSize={DS_TYPOGRAPHY.fontSize.lg} fontWeight="900" style={{ fontFamily: F.bold }}>
                    +{sharedMedia.length - 9}
                  </Text>
                </View>
              )}
            </View>
          ) : (
            <View style={S.emptyState}>
              <View style={S.emptyIcon}>
                <ImgIcon size={rs(28)} color={DS_COLORS.text.tertiary} strokeWidth={2} />
              </View>
              <Text color={DS_COLORS.text.secondary} fontSize={DS_TYPOGRAPHY.fontSize.sm} marginTop={DS_SPACING.sm} style={{ fontFamily: F.regular }}>
                No shared media yet
              </Text>
            </View>
          )}
        </View>

        {/* Settings (friends only) */}
        {!isOwnProfile && (
          <>
            <View style={S.section}>
              <Text color={DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.md} fontWeight="700" style={{ fontFamily: F.bold, paddingHorizontal: DS_SPACING.lg, marginBottom: DS_SPACING.md }}>
                Chat Settings
              </Text>

              <SettingItem
                icon={muted ? BellOff : Bell}
                label={muted ? 'Unmute Notifications' : 'Mute Notifications'}
                onPress={() => { setMuted(!muted); showToast(muted ? 'Unmuted' : 'Muted', 'success'); }}
                right={<View style={[S.switch, muted && S.switchActive]}><View style={[S.switchThumb, muted && S.switchThumbActive]} /></View>}
              />

              <SettingItem
                icon={Archive}
                label="Archive Chat"
                onPress={() => showToast('Chat archived', 'success')}
              />

              <SettingItem
                icon={Trash2}
                label="Clear History"
                loading={actionLoading === 'clear'}
                onPress={() => Alert.alert('Clear History', `Delete all messages with ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Clear', style: 'destructive', onPress: async () => {
                    setActionLoading('clear');
                    try {
                      await api.request(`/chat/messages/${friend.id}/clear`, { method: 'DELETE', auth: true });
                      showToast('Cleared', 'success');
                    } catch {
                      showToast('Cleared locally', 'info');
                    }
                    setActionLoading(null);
                  }},
                ])}
              />
            </View>

            {/* Danger Zone */}
            <View style={S.section}>
              <Text color="#EF4444" fontSize={DS_TYPOGRAPHY.fontSize.md} fontWeight="700" style={{ fontFamily: F.bold, paddingHorizontal: DS_SPACING.lg, marginBottom: DS_SPACING.md }}>
                Danger Zone
              </Text>

              <SettingItem
                icon={Ban}
                label="Block User"
                danger
                loading={actionLoading === 'block'}
                onPress={() => Alert.alert('Block User', `Block ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Block', style: 'destructive', onPress: async () => {
                    setActionLoading('block');
                    try {
                      await api.blockUser(friend.id);
                      showToast(`${name} blocked`, 'info');
                      onBack?.();
                    } catch {
                      showToast('Failed to block', 'error');
                    }
                    setActionLoading(null);
                  }},
                ])}
              />

              <SettingItem
                icon={UserX}
                label="Remove Friend"
                danger
                loading={actionLoading === 'remove'}
                onPress={() => Alert.alert('Remove Friend', `Remove ${name}?`, [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Remove', style: 'destructive', onPress: async () => {
                    setActionLoading('remove');
                    try {
                      await api.removeFriend(friend.id);
                      showToast('Removed', 'info');
                      onRemoveFriend?.(friend.id);
                      onBack?.();
                    } catch {
                      showToast('Failed', 'error');
                    }
                    setActionLoading(null);
                  }},
                ])}
              />
            </View>
          </>
        )}

        {/* Security Note */}
        <View style={S.securityNote}>
          <View style={S.securityIcon}>
            <Shield size={rs(16)} color={DS_COLORS.primary.main} strokeWidth={2.5} />
          </View>
          <Text color={DS_COLORS.text.secondary} fontSize={DS_TYPOGRAPHY.fontSize.xs} style={{ fontFamily: F.regular, flex: 1, lineHeight: rf(18) }}>
            Messages are end-to-end encrypted. No one outside of this chat can read them.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

/* Setting Item Component */
function SettingItem({ icon: Icon, label, onPress, loading, right, danger }) {
  return (
    <TouchableOpacity activeOpacity={0.8} onPress={onPress} style={S.settingItem}>
      <View style={[S.settingIcon, danger && S.settingIconDanger]}>
        {loading ? (
          <Spinner size="small" color={danger ? '#EF4444' : DS_COLORS.primary.main} />
        ) : (
          <Icon size={rs(20)} color={danger ? '#EF4444' : DS_COLORS.primary.main} strokeWidth={2.5} />
        )}
      </View>
      <Text color={danger ? '#EF4444' : DS_COLORS.text.primary} fontSize={DS_TYPOGRAPHY.fontSize.sm} fontWeight="600" style={{ fontFamily: F.semibold, flex: 1 }}>
        {label}
      </Text>
      {right}
    </TouchableOpacity>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: DS_COLORS.background.primary, paddingTop: safeTop },

  header: { 
    height: DS_SIZES.header.height, 
    paddingHorizontal: DS_SPACING.lg, 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: DS_SPACING.md, 
    borderBottomWidth: 1, 
    borderBottomColor: DS_COLORS.border.primary,
    backgroundColor: DS_COLORS.background.primary,
  },
  backBtn: { 
    width: DS_SIZES.icon.lg, 
    height: DS_SIZES.icon.lg, 
    borderRadius: DS_SIZES.borderRadius.md, 
    backgroundColor: DS_COLORS.background.secondary, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1, 
    borderColor: DS_COLORS.border.primary,
  },

  profileCard: { 
    alignItems: 'center', 
    paddingVertical: DS_SPACING.xxl, 
    paddingHorizontal: DS_SPACING.lg,
    marginHorizontal: DS_SPACING.lg,
    marginTop: DS_SPACING.lg,
    backgroundColor: DS_COLORS.background.secondary,
    borderRadius: DS_SIZES.borderRadius.xl,
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },

  avatarContainer: { position: 'relative' },
  avatar: { 
    width: rs(140), 
    height: rs(140), 
    borderRadius: rs(70), 
    backgroundColor: DS_COLORS.background.tertiary, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 4, 
    borderColor: DS_COLORS.primary.light, 
    overflow: 'hidden',
  },
  avatarImg: { width: '100%', height: '100%' },

  statusBadge: { 
    position: 'absolute', 
    bottom: rs(8), 
    right: rs(8), 
    width: rs(24), 
    height: rs(24), 
    borderRadius: rs(12), 
    borderWidth: 4, 
    borderColor: DS_COLORS.background.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusDot: { 
    width: rs(8), 
    height: rs(8), 
    borderRadius: rs(4), 
    backgroundColor: DS_COLORS.text.primary,
  },

  editBadge: { 
    position: 'absolute', 
    bottom: rs(4), 
    right: rs(4), 
    width: rs(44), 
    height: rs(44), 
    borderRadius: rs(22), 
    backgroundColor: DS_COLORS.primary.main, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 4, 
    borderColor: DS_COLORS.background.secondary,
    shadowColor: DS_COLORS.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 6,
  },

  statusRow: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: DS_SPACING.xs, 
    marginTop: DS_SPACING.xs,
  },
  statusIndicator: { 
    width: rs(8), 
    height: rs(8), 
    borderRadius: rs(4),
  },

  bioEditContainer: { 
    width: '100%', 
    marginTop: DS_SPACING.lg, 
    gap: DS_SPACING.sm,
  },
  bioInputWrap: { 
    backgroundColor: DS_COLORS.background.tertiary, 
    borderRadius: DS_SIZES.borderRadius.md, 
    paddingHorizontal: DS_SPACING.md, 
    paddingVertical: DS_SPACING.sm, 
    borderWidth: 1, 
    borderColor: DS_COLORS.border.primary,
  },
  bioInput: { 
    color: DS_COLORS.text.primary, 
    fontSize: DS_TYPOGRAPHY.fontSize.sm, 
    fontFamily: F.regular, 
    minHeight: rs(60),
    padding: 0, 
    textAlignVertical: 'top',
    ...(Platform.OS === 'web' ? { outlineStyle: 'none' } : {}),
  },
  bioActions: { 
    flexDirection: 'row', 
    gap: DS_SPACING.sm,
  },
  bioActionBtn: { 
    flex: 1, 
    height: rs(44), 
    borderRadius: DS_SIZES.borderRadius.md, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1,
  },
  bioSaveBtn: { 
    backgroundColor: DS_COLORS.primary.main, 
    borderColor: DS_COLORS.primary.main,
  },
  bioCancelBtn: { 
    backgroundColor: DS_COLORS.background.tertiary, 
    borderColor: DS_COLORS.border.primary,
  },

  bioContainer: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    marginTop: DS_SPACING.md, 
    paddingHorizontal: DS_SPACING.lg, 
    paddingVertical: DS_SPACING.md, 
    backgroundColor: DS_COLORS.background.tertiary, 
    borderRadius: DS_SIZES.borderRadius.md, 
    borderWidth: 1, 
    borderColor: DS_COLORS.border.primary,
    minHeight: rs(60),
  },

  actionRow: { 
    flexDirection: 'row', 
    gap: DS_SPACING.md, 
    marginTop: DS_SPACING.xl, 
    width: '100%',
  },
  primaryAction: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: DS_SPACING.sm, 
    backgroundColor: DS_COLORS.primary.main, 
    borderRadius: DS_SIZES.borderRadius.md, 
    paddingVertical: DS_SPACING.md,
    shadowColor: DS_COLORS.primary.main,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  secondaryAction: { 
    flex: 1, 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'center', 
    gap: DS_SPACING.sm, 
    backgroundColor: DS_COLORS.background.tertiary, 
    borderRadius: DS_SIZES.borderRadius.md, 
    paddingVertical: DS_SPACING.md,
    borderWidth: 1.5,
    borderColor: DS_COLORS.primary.light,
  },

  section: { 
    marginTop: DS_SPACING.xl,
  },
  sectionHeader: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    justifyContent: 'space-between', 
    paddingHorizontal: DS_SPACING.lg, 
    marginBottom: DS_SPACING.md,
  },
  countBadge: { 
    backgroundColor: DS_COLORS.primary.light, 
    borderRadius: DS_SIZES.borderRadius.sm, 
    paddingHorizontal: DS_SPACING.sm, 
    paddingVertical: DS_SPACING.xs, 
    minWidth: rs(28),
    alignItems: 'center',
  },

  mediaGrid: { 
    flexDirection: 'row', 
    flexWrap: 'wrap', 
    gap: DS_SPACING.xs, 
    paddingHorizontal: DS_SPACING.lg,
  },
  mediaItem: { 
    width: MEDIA_SIZE, 
    height: MEDIA_SIZE, 
    borderRadius: DS_SIZES.borderRadius.md, 
    overflow: 'hidden', 
    backgroundColor: DS_COLORS.background.tertiary, 
    position: 'relative',
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },
  videoTag: { 
    position: 'absolute', 
    top: DS_SPACING.xs, 
    right: DS_SPACING.xs, 
    width: rs(28), 
    height: rs(28), 
    borderRadius: DS_SIZES.borderRadius.sm, 
    backgroundColor: 'rgba(0,0,0,0.7)', 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  mediaMore: { 
    alignItems: 'center', 
    justifyContent: 'center', 
    backgroundColor: DS_COLORS.primary.light,
  },

  emptyState: { 
    alignItems: 'center', 
    paddingVertical: DS_SPACING.xxl,
  },
  emptyIcon: { 
    width: rs(72), 
    height: rs(72), 
    borderRadius: DS_SIZES.borderRadius.lg, 
    backgroundColor: DS_COLORS.background.tertiary, 
    alignItems: 'center', 
    justifyContent: 'center', 
    borderWidth: 1, 
    borderColor: DS_COLORS.border.primary,
  },

  settingItem: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: DS_SPACING.md, 
    paddingHorizontal: DS_SPACING.lg, 
    paddingVertical: DS_SPACING.md, 
    backgroundColor: DS_COLORS.background.secondary, 
    marginHorizontal: DS_SPACING.lg, 
    marginBottom: DS_SPACING.xs, 
    borderRadius: DS_SIZES.borderRadius.md, 
    borderWidth: 1, 
    borderColor: DS_COLORS.border.primary,
  },
  settingIcon: { 
    width: rs(44), 
    height: rs(44), 
    borderRadius: DS_SIZES.borderRadius.md, 
    backgroundColor: DS_COLORS.primary.light, 
    alignItems: 'center', 
    justifyContent: 'center',
  },
  settingIconDanger: { 
    backgroundColor: 'rgba(239,68,68,0.1)',
  },

  switch: { 
    width: rs(48), 
    height: rs(28), 
    borderRadius: rs(14), 
    backgroundColor: DS_COLORS.background.tertiary, 
    padding: rp(2), 
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: DS_COLORS.border.primary,
  },
  switchActive: { 
    backgroundColor: DS_COLORS.primary.light, 
    alignItems: 'flex-end',
    borderColor: DS_COLORS.primary.main,
  },
  switchThumb: { 
    width: rs(24), 
    height: rs(24), 
    borderRadius: rs(12), 
    backgroundColor: DS_COLORS.text.tertiary,
  },
  switchThumbActive: { 
    backgroundColor: DS_COLORS.primary.main,
  },

  securityNote: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: DS_SPACING.md, 
    marginHorizontal: DS_SPACING.lg, 
    marginTop: DS_SPACING.xl, 
    padding: DS_SPACING.md, 
    backgroundColor: DS_COLORS.primary.light, 
    borderRadius: DS_SIZES.borderRadius.md, 
    borderWidth: 1, 
    borderColor: DS_COLORS.primary.light,
  },
  securityIcon: { 
    width: rs(36), 
    height: rs(36), 
    borderRadius: DS_SIZES.borderRadius.sm, 
    backgroundColor: DS_COLORS.background.secondary, 
    alignItems: 'center', 
    justifyContent: 'center',
  },
});
