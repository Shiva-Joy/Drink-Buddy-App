
import React, { useState, useRef, useEffect } from 'react';
import {
  TouchableOpacity, Platform, Image, View,
  StyleSheet, Animated, ScrollView, TextInput, KeyboardAvoidingView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, User, MapPin, FileText, Camera,
  Check, Mail, Trash2, Save, X,
} from '@tamagui/lucide-icons';
import * as ImagePicker from 'expo-image-picker';

import { useToast } from '../components/Toast';
import { useAuth } from '../context/AuthContext';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import api from '../services/api';
import { F } from '../utils/fonts';

/* ── Animated Input Field ── */
function Field({ label, icon: Icon, value, onChangeText, placeholder, multiline, maxLength, readOnly, hint }) {
  const [focused, setFocused] = useState(false);
  const glowAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(glowAnim, { toValue: focused ? 1 : 0, duration: 250, useNativeDriver: false }).start();
  }, [focused]);

  const bdr = glowAnim.interpolate({
    inputRange: [0, 1], outputRange: ['rgba(255,255,255,0.12)', 'rgba(255,159,67,0.45)'],
  });
  const bg = glowAnim.interpolate({
    inputRange: [0, 1], outputRange: ['rgba(255,255,255,0.06)', 'rgba(255,159,67,0.06)'],
  });

  return (
    <View style={{ gap: rp(8) }}>
      {/* Label row */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(8) }}>
          <View style={[ES.labelIcon, focused && { backgroundColor: 'rgba(255,159,67,0.12)', borderColor: 'rgba(255,159,67,0.25)' }]}>
            <Icon size={rs(12)} color={focused ? '#FF9F43' : '#6B7280'} />
          </View>
          <Text color={focused ? '#FF9F43' : '#6B7280'} fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 0.3 }}>{label}</Text>
        </View>
        {maxLength && (
          <Text color={value.length > maxLength * 0.9 ? '#E53935' : 'rgba(255,255,255,0.2)'} fontSize={rf(9)} fontWeight="700"
            style={{ fontFamily: F.semibold }}>{value.length}/{maxLength}</Text>
        )}
        {readOnly && (
          <View style={ES.readOnlyBadge}>
            <Text color="rgba(255,255,255,0.3)" fontSize={rf(7)} fontWeight="900" style={{ fontFamily: F.bold }}>LOCKED</Text>
          </View>
        )}
      </View>

      {/* Input */}
      <Animated.View style={{
        backgroundColor: bg, borderRadius: rs(20), borderWidth: 1.5, borderColor: bdr,
        minHeight: multiline ? rs(110) : rs(52),
        paddingHorizontal: rp(18), paddingVertical: multiline ? rp(16) : 0,
        justifyContent: multiline ? 'flex-start' : 'center',
      }}>
        {readOnly ? (
          <View style={{ height: rs(52), justifyContent: 'center' }}>
            <Text color="rgba(255,255,255,0.35)" fontSize={rf(15)} fontWeight="500" style={{ fontFamily: F.regular }}>{value}</Text>
          </View>
        ) : (
          <TextInput
            value={value} onChangeText={onChangeText}
            onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
            placeholder={placeholder} placeholderTextColor="rgba(255,255,255,0.2)"
            multiline={multiline} maxLength={maxLength}
            textAlignVertical={multiline ? 'top' : 'center'}
            style={{
              color: '#F8F9FA', fontSize: rf(15), fontWeight: '600',
              fontFamily: F.semibold,
              minHeight: multiline ? rs(80) : rs(52),
              padding: 0,
            }}
          />
        )}
      </Animated.View>


      
      {hint && <Text color="rgba(255,255,255,0.25)" fontSize={rf(9)} fontWeight="500" style={{ fontFamily: F.regular, paddingHorizontal: rp(4) }}>{hint}</Text>}
    </View>
  );
}

export default function EditProfileScreen({ onBack }) {
  const { showToast } = useToast();
  const { user, refreshUser } = useAuth();

  const [firstName, setFirstName] = useState(user?.firstName || '');
  const [lastName, setLastName] = useState(user?.lastName || '');
  const [bio, setBio] = useState(user?.bio || '');
  const [location, setLocation] = useState(user?.location || '');
  const [saving, setSaving] = useState(false);
  const [imageUri, setImageUri] = useState(null);
  const [removeImage, setRemoveImage] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [selectedAvatar, setSelectedAvatar] = useState(null);

  // Predefined avatars - 4 unique funny characters
  const avatars = [
    { id: 1, emoji: '🤡', name: 'Clown', color: '#FF9F43', bgColor: '#2A2A2A' },
    { id: 2, emoji: '🦄', name: 'Unicorn', color: '#8B5CF6', bgColor: '#2A2A2A' },
    { id: 3, emoji: '🤖', name: 'Robot', color: '#3B82F6', bgColor: '#2A2A2A' },
    { id: 4, emoji: '👽', name: 'Alien', color: '#10B981', bgColor: '#2A2A2A' },
  ];

  const slideIn = useRef(new Animated.Value(40)).current;
  const fadeIn = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    Animated.parallel([
      Animated.spring(slideIn, { toValue: 0, tension: 50, friction: 9, useNativeDriver: true }),
      Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }),
    ]).start();
  }, []);

  const currentImage = user?.profileImage || null;
  const hasChanges = imageUri !== null || removeImage || selectedAvatar !== null ||
    firstName !== (user?.firstName || '') || lastName !== (user?.lastName || '') ||
    bio !== (user?.bio || '') || location !== (user?.location || '');

  const pickImage = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') { showToast('Permission needed', 'error'); return; }
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.8,
      });
      if (!result.canceled && result.assets?.[0]) { setImageUri(result.assets[0].uri); setRemoveImage(false); }
    } catch { showToast('Failed to pick image', 'error'); }
  };

  const handleSave = async () => {
    if (!firstName.trim()) { showToast('First name required', 'error'); return; }
    setSaving(true);
    try {
      // Handle avatar selection
      if (selectedAvatar) {
        const avatar = avatars.find(a => a.id === selectedAvatar);
        if (avatar) {
          // Remove existing profile image if avatar is selected
          if (currentImage) {
            try { await api.deleteProfileImage(); } catch (e) { console.warn('[EditProfile] profile image deletion failed:', e?.message); }
          }
          // Store avatar selection in user profile
          await api.updateProfile({ 
            firstName: firstName.trim(), 
            lastName: lastName.trim(), 
            bio: bio.trim(), 
            location: location.trim(),
            avatarEmoji: avatar.emoji,
            avatarColor: avatar.color,
            avatarName: avatar.name,
            profileImage: null, // Clear profile image when using avatar
          });
        }
      } else {
        // Clear avatar data when using custom image
        if (removeImage && currentImage) try { await api.deleteProfileImage(); } catch (e) { console.warn('[EditProfile] profile image removal failed:', e?.message); }
        if (imageUri) {
          setUploadingImage(true);
          try { await api.uploadProfileImage(imageUri); }
          catch (err) { showToast(err.message || 'Upload failed', 'error'); setSaving(false); setUploadingImage(false); return; }
          setUploadingImage(false);
        }
        await api.updateProfile({ 
          firstName: firstName.trim(), 
          lastName: lastName.trim(), 
          bio: bio.trim(), 
          location: location.trim(),
          avatarEmoji: null,
          avatarColor: null,
          avatarName: null,
        });
      }
      await refreshUser();
      showToast('Profile updated!', 'success');
      onBack();
    } catch (err) { showToast(err.message || 'Failed', 'error'); }
    finally { setSaving(false); setUploadingImage(false); }
  };

  const initial = firstName ? firstName.charAt(0).toUpperCase() : '?';
  
  const getImg = () => {
    if (removeImage) return null;
    if (selectedAvatar) {
      // Show selected avatar emoji
      const avatar = avatars.find(a => a.id === selectedAvatar);
      return avatar ? { emoji: avatar.emoji, color: avatar.color } : null;
    }
    if (imageUri) return { uri: imageUri };
    if (currentImage) return { uri: currentImage.startsWith('http') ? currentImage : `${api.baseUrl.replace('/api', '')}${currentImage}` };
    return null;
  };
  const imgSrc = getImg();
  const canDelete = !removeImage && (imageUri || currentImage);

  return (
    <View style={ES.root}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <View style={ES.root}>

        {/* ── Header ── */}
        <View style={ES.header}>
          <TouchableOpacity activeOpacity={0.6} onPress={onBack} style={ES.backBtn}>
            <ArrowLeft size={rs(20)} color="#F8F9FA" />
          </TouchableOpacity>
          <View style={{ flex: 1, alignItems: 'center' }}>
            <Text color="#F8F9FA" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold, letterSpacing: 0.3 }}>Edit Profile</Text>
            <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(1) }}>Customize your identity</Text>
          </View>
          {hasChanges ? (
            <TouchableOpacity activeOpacity={0.6} onPress={handleSave} disabled={saving} style={ES.saveHeaderBtn}>
              {saving ? <Spinner size="small" color="#FF9F43" /> : (
                <>
                  <Save size={rs(13)} color="#FF9F43" />
                  <Text color="#FF9F43" fontSize={rf(12)} fontWeight="800" style={{ fontFamily: F.bold }}>Save</Text>
                </>
              )}
            </TouchableOpacity>
          ) : <View style={{ width: rs(60) }} />}
        </View>

        <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: rp(60) }} keyboardShouldPersistTaps="handled">

          {/* ── Avatar Section ── */}
          <Animated.View style={[ES.avatarSection, { opacity: fadeIn, transform: [{ translateY: slideIn }] }]}>
            {/* Decorative background elements */}
            <View style={ES.avatarBg}>
              <View style={[ES.avatarBlob, { top: rs(-30), right: rs(-10), width: rs(180), height: rs(180), backgroundColor: 'rgba(255,159,67,0.06)' }]} />
              <View style={[ES.avatarBlob, { bottom: rs(-20), left: rs(-20), width: rs(160), height: rs(160), backgroundColor: 'rgba(239,68,68,0.04)' }]} />
              <View style={[ES.avatarBlob, { top: rs(30), left: wp(50) - rs(40), width: rs(80), height: rs(80), backgroundColor: 'rgba(255,159,67,0.03)' }]} />
            </View>

            <View style={{ alignItems: 'center' }}>
              <TouchableOpacity activeOpacity={0.75} onPress={pickImage}>
                {/* Outer glow ring */}
                <View style={ES.avatarGlow}>
                  <View style={ES.avatarRing}>
                    <View style={ES.avatarInner}>
                      {imgSrc?.emoji ? (
                        <View style={[ES.avatarEmojiDisplay, { backgroundColor: `${imgSrc.color}20` }]}>
                          <Text style={ES.avatarEmojiLarge}>{imgSrc.emoji}</Text>
                        </View>
                      ) : imgSrc?.uri ? (
                        <Image source={{ uri: imgSrc.uri }} style={{ width: '100%', height: '100%' }} resizeMode="cover" />
                      ) : (
                        <Text color="#FF9F43" fontSize={rf(52)} fontWeight="900" style={{ fontFamily: F.bold }}>{initial}</Text>
                      )}
                    </View>
                  </View>
                </View>
              </TouchableOpacity>

              {/* Floating camera button */}
              <TouchableOpacity activeOpacity={0.7} onPress={pickImage} style={ES.camButton}>
                <Camera size={rs(16)} color="#FFFFFF" />
              </TouchableOpacity>
            </View>

            {/* Status */}
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="500" style={{ fontFamily: F.regular, marginTop: rp(16) }}>
              {selectedAvatar ? 'Avatar selected' : imageUri ? 'New photo selected' : removeImage ? 'Photo removed' : 'Tap photo to change'}
            </Text>

            {/* Photo action buttons */}
            <View style={{ flexDirection: 'row', gap: rp(10), marginTop: rp(14) }}>
              <TouchableOpacity activeOpacity={0.6} onPress={pickImage} style={ES.photoBtn}>
                <Camera size={rs(13)} color="#FF9F43" />
                <Text color="#FF9F43" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                  {imgSrc ? 'Change Photo' : 'Add Photo'}
                </Text>
              </TouchableOpacity>
              {canDelete && (
                <TouchableOpacity activeOpacity={0.6} onPress={() => { setImageUri(null); setRemoveImage(true); }}
                  style={[ES.photoBtn, { backgroundColor: 'rgba(239,68,68,0.08)', borderColor: 'rgba(239,68,68,0.2)' }]}>
                  <Trash2 size={rs(13)} color="#E53935" />
                  <Text color="#E53935" fontSize={rf(11)} fontWeight="700" style={{ fontFamily: F.semibold }}>Remove</Text>
                </TouchableOpacity>
              )}
            </View>

            {/* Upload overlay */}
            {uploadingImage && (
              <View style={ES.uploadOverlay}>
                <View style={ES.uploadCard}>
                  <Spinner size="small" color="#FF9F43" />
                  <Text color="#F8F9FA" fontSize={rf(12)} fontWeight="700" style={{ fontFamily: F.semibold }}>Uploading photo...</Text>
                  <View style={ES.uploadBar}>
                    <View style={ES.uploadBarFill} />
                  </View>
                </View>
              </View>
            )}
          </Animated.View>

          {/* ── Avatar Selection Grid ── */}
          <View style={{ paddingHorizontal: rp(22), marginBottom: rp(24) }}>
            <View style={ES.sectionHeader}>
              <View style={ES.sectionDot} />
              <View style={ES.sectionLine} />
              <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="900" letterSpacing={2}
                style={{ fontFamily: F.bold, textTransform: 'uppercase', marginHorizontal: rp(10) }}>Choose Your Vibe</Text>
              <View style={ES.sectionLine} />
            </View>

            <View style={ES.avatarGrid}>
              {avatars.map((avatar) => {
                const isSelected = selectedAvatar === avatar.id;
                return (
                  <TouchableOpacity
                    key={avatar.id}
                    activeOpacity={0.7}
                    onPress={() => {
                      setSelectedAvatar(avatar.id);
                      setImageUri(null);
                      setRemoveImage(false);
                    }}
                  >
                    <View style={[
                      ES.avatarCard,
                      { backgroundColor: avatar.bgColor },
                      isSelected && { borderColor: avatar.color, borderWidth: 2 },
                    ]}>
                      {isSelected && (
                        <View style={[ES.selectedBadge, { backgroundColor: avatar.color }]}>
                          <Check size={rs(12)} color="#FFFFFF" strokeWidth={3} />
                        </View>
                      )}
                      <View style={[ES.avatarEmojiCircle, { backgroundColor: `${avatar.color}20` }]}>
                        <Text style={ES.avatarEmoji}>{avatar.emoji}</Text>
                      </View>
                      <Text 
                        color={isSelected ? avatar.color : 'rgba(255,255,255,0.6)'} 
                        fontSize={rf(11)} 
                        fontWeight="700" 
                        style={{ fontFamily: F.semibold, marginTop: rp(8) }}
                      >
                        {avatar.name}
                      </Text>
                    </View>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          {/* ── Form ── */}
          <View style={{ paddingHorizontal: rp(22), gap: rp(22) }}>

            {/* Section header */}
            <View style={ES.sectionHeader}>
              <View style={ES.sectionDot} />
              <View style={ES.sectionLine} />
              <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="900" letterSpacing={2}
                style={{ fontFamily: F.bold, textTransform: 'uppercase', marginHorizontal: rp(10) }}>Personal Information</Text>
              <View style={ES.sectionLine} />
            </View>

            {/* Names */}
            <View style={{ flexDirection: 'row', gap: rp(12) }}>
              <View style={{ flex: 1 }}>
                <Field label="First Name" icon={User} value={firstName} onChangeText={setFirstName} placeholder="Your first name" />
              </View>
              <View style={{ flex: 1 }}>
                <Field label="Last Name" icon={User} value={lastName} onChangeText={setLastName} placeholder="Your last name" />
              </View>
            </View>

            <Field label="Bio" icon={FileText} value={bio} onChangeText={setBio}
              placeholder="Tell the world about your wine journey..." multiline maxLength={200}
              hint="A great bio helps others connect with you" />

            <Field label="Location" icon={MapPin} value={location} onChangeText={setLocation}
              placeholder="e.g. Mumbai, India" hint="Helps find nearby wine enthusiasts" />

            {/* Section header */}
            <View style={ES.sectionHeader}>
              <View style={[ES.sectionDot, { backgroundColor: '#3B82F6' }]} />
              <View style={[ES.sectionLine, { backgroundColor: 'rgba(59,130,246,0.15)' }]} />
              <Text color="rgba(255,255,255,0.35)" fontSize={rf(9)} fontWeight="900" letterSpacing={2}
                style={{ fontFamily: F.bold, textTransform: 'uppercase', marginHorizontal: rp(10) }}>Account Details</Text>
              <View style={[ES.sectionLine, { backgroundColor: 'rgba(59,130,246,0.15)' }]} />
            </View>

            <Field label="Email Address" icon={Mail} value={user?.email || 'Not set'} readOnly />

          </View>

          {/* ── Save / Cancel Buttons ── */}
          <View style={{ paddingHorizontal: rp(22), marginTop: rp(40) }}>
            <TouchableOpacity activeOpacity={0.75} onPress={handleSave} disabled={saving || !hasChanges}>
              <View style={[ES.saveBtn, !hasChanges && { opacity: 0.3 }]}>
                {saving ? (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
                    <Spinner size="small" color="#FFFFFF" />
                    <Text color="#FFFFFF" fontWeight="900" fontSize={rf(15)} style={{ fontFamily: F.bold }}>
                      {uploadingImage ? 'Uploading Photo...' : 'Saving Changes...'}
                    </Text>
                  </View>
                ) : (
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: rp(10) }}>
                    <Check size={rs(18)} color="#FFFFFF" />
                    <Text color="#FFFFFF" fontWeight="900" fontSize={rf(15)} style={{ fontFamily: F.bold, letterSpacing: 0.5 }}>Save Changes</Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>

            {/* Cancel */}
            <TouchableOpacity activeOpacity={0.6} onPress={onBack} style={{ marginTop: rp(14) }}>
              <View style={ES.cancelBtn}>
                <X size={rs(14)} color="rgba(255,255,255,0.4)" />
                <Text color="rgba(255,255,255,0.4)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>Discard Changes</Text>
              </View>
            </TouchableOpacity>
          </View>

        </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const ES = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#1A1D29',
    paddingTop: safeTop,
  },

  /* ── Header - Modern ── */
  header: {
    height: rs(60),
    paddingHorizontal: rp(18),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(26,29,41,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,159,67,0.15)',
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  saveHeaderBtn: {
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(255,159,67,0.12)',
    borderRadius: rs(12), paddingHorizontal: rp(14), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },

  /* ── Avatar Section - Modern ── */
  avatarSection: {
    alignItems: 'center', paddingTop: rp(28), paddingBottom: rp(24),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,159,67,0.1)',
    marginBottom: rp(24), overflow: 'hidden', position: 'relative',
  },
  avatarBg: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 },
  avatarBlob: { position: 'absolute', borderRadius: rs(90) },
  avatarGlow: {
    width: rs(120),
    height: rs(120),
    borderRadius: rs(60),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: rs(3),
  },
  avatarRing: {
    width: rs(114),
    height: rs(114),
    borderRadius: rs(57),
    borderWidth: rs(3),
    borderColor: '#FF9F43',
    padding: rs(2),
    backgroundColor: '#1A1D29',
    overflow: 'hidden',
  },
  avatarInner: {
    width: '100%', height: '100%', borderRadius: rs(57),
    backgroundColor: 'rgba(255,159,67,0.06)',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },
  avatarEmojiDisplay: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: rs(57),
  },
  avatarEmojiLarge: {
    fontSize: rf(60),
  },
  camButton: {
    position: 'absolute',
    bottom: 0,
    right: -rp(2),
    width: rs(36),
    height: rs(36),
    borderRadius: rs(18),
    backgroundColor: '#FF9F43',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: rs(3),
    borderColor: '#1A1D29',
  },
  photoBtn: {
    flexDirection: 'row', alignItems: 'center', gap: rp(6),
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderRadius: rs(12), paddingHorizontal: rp(14), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },

  /* ── Upload overlay - Modern ── */
  uploadOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(26,29,41,0.9)',
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  uploadCard: {
    backgroundColor: 'rgba(26,29,41,0.95)',
    borderRadius: rs(14),
    paddingHorizontal: rp(24),
    paddingVertical: rp(20),
    alignItems: 'center',
    gap: rp(10),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(255,159,67,0.2)',
  },
  uploadBar: {
    width: rs(120),
    height: rs(4),
    borderRadius: rs(2),
    backgroundColor: 'rgba(255,159,67,0.15)',
    overflow: 'hidden',
    marginTop: rp(4),
  },
  uploadBarFill: {
    width: '60%',
    height: '100%',
    borderRadius: rs(2),
    backgroundColor: '#FF9F43',
  },

  /* ── Section Headers - Modern ── */
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingBottom: rp(4),
  },
  sectionDot: {
    width: rs(5), height: rs(5), borderRadius: rs(3), backgroundColor: '#FF9F43',
  },
  sectionLine: {
    flex: 1, height: 1, backgroundColor: 'rgba(255,159,67,0.12)',
  },

  /* ── Label icon - Modern ── */
  labelIcon: {
    width: rs(24), height: rs(24), borderRadius: rs(8),
    backgroundColor: 'rgba(255,159,67,0.08)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },
  readOnlyBadge: {
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderRadius: rs(8), paddingHorizontal: rp(8), paddingVertical: rp(3),
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },

  /* ── Save Button - Modern ── */
  saveBtn: {
    alignItems: 'center', justifyContent: 'center',
    height: rs(50), borderRadius: rs(14),
    backgroundColor: '#FF9F43',
  },

  /* ── Cancel Button - Modern ── */
  cancelBtn: {
    flexDirection: 'row',
    alignItems: 'center', justifyContent: 'center',
    gap: rp(6),
    height: rs(44), borderRadius: rs(12),
    backgroundColor: 'rgba(255,159,67,0.08)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.15)',
  },

  /* ── Avatar Selection Grid ── */
  avatarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    marginTop: rp(16),
  },
  avatarCard: {
    width: (wp(100) - rp(44) - rp(12)) / 2,
    height: rs(120),
    borderRadius: rs(16),
    padding: rp(16),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(12),
    borderWidth: 2,
    borderColor: 'rgba(255,159,67,0.2)',
    ...Platform.select({
      ios: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.1,
        shadowRadius: 4,
      },
      android: {
        elevation: 2,
      },
    }),
  },
  selectedBadge: {
    position: 'absolute',
    top: rp(10),
    right: rp(10),
    width: rs(24),
    height: rs(24),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 10,
  },
  avatarEmojiCircle: {
    width: rs(70),
    height: rs(70),
    borderRadius: rs(35),
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarEmoji: {
    fontSize: rf(40),
  },
});
