import React, { useState, useEffect, useRef } from 'react';
import { TouchableOpacity, Platform, View, Switch, StyleSheet, ScrollView, TextInput, Animated, Alert } from 'react-native';
import { Text, Spinner } from 'tamagui';
import {
  ArrowLeft, Shield, Lock, Eye, EyeOff, Bell, BellOff,
  UserX, Trash2, Download, Fingerprint, KeyRound,
  MapPin, Phone, Image as ImgIcon, MessageCircle,
  ChevronRight, AlertTriangle, CheckCircle, Clock,
  X, Check, Smartphone, LogOut, User, Sparkles,
} from '@tamagui/lucide-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import api from '../services/api';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';

/* ── Toggle Row ── */
function ToggleRow({ label, desc, Icon, color, value, onToggle, loading }) {
  return (
    <View style={S.settingsRow}>
      <View style={[S.rowIcon, { backgroundColor: `${color}25`, borderWidth: 1.5, borderColor: `${color}30` }]}>
        <Icon size={rs(20)} color={color} />
      </View>
      <View style={{ flex: 1, gap: rp(3), marginLeft: rp(4) }}>
        <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold, letterSpacing: 0.3 }}>{label}</Text>
        {desc ? <Text color="rgba(255,255,255,0.55)" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, lineHeight: rf(16) }}>{desc}</Text> : null}
      </View>
      {loading ? (
        <Spinner size="small" color={color} />
      ) : (
        <Switch
          value={value} onValueChange={onToggle}
          trackColor={{ false: 'rgba(255,255,255,0.15)', true: '#C084FC' }}
          thumbColor="#FFFFFF"
          style={{ transform: [{ scale: 0.95 }] }}
        />
      )}
    </View>
  );
}

/* ── Action Row ── */
function ActionRow({ label, desc, Icon, color, onPress, danger }) {
  return (
    <TouchableOpacity activeOpacity={0.65} onPress={onPress}>
      <View style={[S.settingsRow, danger && { backgroundColor: 'rgba(255,107,107,0.1)' }]}>
        <View style={[S.rowIcon, { backgroundColor: danger ? 'rgba(255,107,107,0.2)' : `${color}25`, borderWidth: 1.5, borderColor: danger ? 'rgba(255,107,107,0.3)' : `${color}30` }]}>
          <Icon size={rs(20)} color={danger ? '#EF4444' : color} />
        </View>
        <View style={{ flex: 1, gap: rp(3), marginLeft: rp(4) }}>
          <Text color={danger ? '#EF4444' : '#FFFFFF'} fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold, letterSpacing: 0.3 }}>{label}</Text>
          {desc ? <Text color={danger ? 'rgba(255,107,107,0.65)' : 'rgba(255,255,255,0.55)'} fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, lineHeight: rf(16) }}>{desc}</Text> : null}
        </View>
        <View style={[S.chevronWrap, danger && { backgroundColor: 'rgba(255,107,107,0.2)', borderColor: 'rgba(255,107,107,0.3)' }]}>
          <ChevronRight size={rs(16)} color={danger ? 'rgba(255,107,107,0.7)' : 'rgba(255,255,255,0.4)'} />
        </View>
      </View>
    </TouchableOpacity>
  );
}

/* ── Change Password Modal ── */
function PasswordModal({ visible, onClose, onSave }) {
  const [current, setCurrent] = useState('');
  const [newPw, setNewPw] = useState('');
  const [confirm, setConfirm] = useState('');
  const [saving, setSaving] = useState(false);
  const { showToast } = useToast();
  const anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(anim, { toValue: visible ? 1 : 0, duration: 250, useNativeDriver: true }).start();
  }, [visible]);

  if (!visible) return null;

  const handleSave = async () => {
    if (!current || !newPw) { showToast('Fill all fields', 'error'); return; }
    if (newPw.length < 6) { showToast('Min 6 characters', 'error'); return; }
    if (newPw !== confirm) { showToast('Passwords do not match', 'error'); return; }
    setSaving(true);
    try {
      await onSave(current, newPw);
      setCurrent(''); setNewPw(''); setConfirm('');
    } catch (e) { console.warn('[PrivacySecurity] change password failed:', e?.message); }
    setSaving(false);
  };

  return (
    <Animated.View style={[S.modalOverlay, { opacity: anim }]}>
      <View style={S.modalCard}>
        {/* Header with icon */}
        <View style={{ alignItems: 'center', marginBottom: rp(20) }}>
          <View style={S.modalHeaderIcon}>
            <KeyRound size={rs(22)} color="#C084FC" />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: rp(12) }}>
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>Change Password</Text>
            <TouchableOpacity onPress={onClose} style={S.closeBtn}>
              <X size={rs(14)} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
          </View>
          <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} style={{ fontFamily: F.regular, marginTop: rp(4), alignSelf: 'flex-start' }}>Keep your account secure with a strong password</Text>
        </View>

        {[
          { label: 'Current Password', value: current, set: setCurrent, ph: 'Enter current password' },
          { label: 'New Password', value: newPw, set: setNewPw, ph: 'Min 6 characters' },
          { label: 'Confirm Password', value: confirm, set: setConfirm, ph: 'Re-enter new password' },
        ].map((f, i) => (
          <View key={i} style={{ gap: rp(6), marginBottom: rp(14) }}>
            <Text color="rgba(255,255,255,0.7)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium, letterSpacing: 0.5, textTransform: 'uppercase' }}>{f.label}</Text>
            <View style={S.premiumInputWrap}>
              <Lock size={rs(14)} color="rgba(255,255,255,0.5)" />
              <TextInput
                value={f.value} onChangeText={f.set}
                placeholder={f.ph} placeholderTextColor="rgba(255,255,255,0.4)"
                secureTextEntry style={S.premiumInput}
              />
            </View>
          </View>
        ))}
        <TouchableOpacity activeOpacity={0.7} onPress={handleSave} disabled={saving} style={{ marginTop: rp(4) }}>
          <View style={S.modalSaveBtn}>
            {saving ? <Spinner size="small" color="#FFFFFF" /> : (
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>Update Password</Text>
            )}
          </View>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

/* ── Sessions Modal ── */
function SessionsModal({ visible, onClose }) {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    if (visible) loadSessions();
  }, [visible]);

  const loadSessions = async () => {
    setLoading(true);
    try {
      const result = await api.getActiveSessions();
      setSessions(result.sessions || []);
    } catch { setSessions([]); }
    setLoading(false);
  };

  const removeSession = async (id) => {
    try {
      await api.removeSession(id);
      setSessions(s => s.filter(x => x.id !== id));
      showToast('Session removed', 'success');
    } catch { showToast('Failed to remove', 'error'); }
  };

  if (!visible) return null;

  return (
    <View style={S.modalOverlay}>
      <View style={[S.modalCard, { maxHeight: '70%' }]}>
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: rp(16) }}>
          <View style={[S.modalHeaderIcon, { backgroundColor: 'rgba(59,130,246,0.15)' }]}>
            <Smartphone size={rs(22)} color="#3B82F6" />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: rp(12) }}>
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>Active Sessions</Text>
            <TouchableOpacity onPress={onClose} style={S.closeBtn}>
              <X size={rs(14)} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
          </View>
        </View>
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: rp(30) }}>
            <Spinner size="large" color="#C084FC" />
          </View>
        ) : sessions.length === 0 ? (
          <View style={S.emptyState}>
            <View style={S.emptyIconWrap}>
              <Smartphone size={rs(28)} color="rgba(255,255,255,0.4)" />
            </View>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} style={{ fontFamily: F.medium }}>No active sessions</Text>
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>Your session history is empty</Text>
          </View>
        ) : (
          <ScrollView style={{ maxHeight: rs(300) }}>
            {sessions.map((s, i) => (
              <View key={s.id || i} style={S.sessionRow}>
                <View style={S.sessionIcon}>
                  <Smartphone size={rs(16)} color="#3B82F6" />
                </View>
                <View style={{ flex: 1, gap: rp(2) }}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>{s.device}</Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="400" style={{ fontFamily: F.regular }}>{s.createdAt ? new Date(s.createdAt).toLocaleDateString() : 'Unknown'}</Text>
                </View>
                <TouchableOpacity onPress={() => removeSession(s.id)} style={S.sessionRemoveBtn}>
                  <LogOut size={rs(14)} color="#EF4444" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

/* ── Blocked Users Modal ── */
function BlockedModal({ visible, onClose }) {
  const [blocked, setBlocked] = useState([]);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();

  useEffect(() => {
    if (visible) loadBlocked();
  }, [visible]);

  const loadBlocked = async () => {
    setLoading(true);
    try {
      const result = await api.getBlockedUsers();
      setBlocked(result.blockedUsers || []);
    } catch { setBlocked([]); }
    setLoading(false);
  };

  const unblock = async (userId) => {
    try {
      await api.unblockUser(userId);
      setBlocked(b => b.filter(u => u._id !== userId));
      showToast('User unblocked', 'success');
    } catch { showToast('Failed to unblock', 'error'); }
  };

  if (!visible) return null;

  return (
    <View style={S.modalOverlay}>
      <View style={[S.modalCard, { maxHeight: '70%' }]}>
        {/* Header */}
        <View style={{ alignItems: 'center', marginBottom: rp(16) }}>
          <View style={[S.modalHeaderIcon, { backgroundColor: 'rgba(255,107,107,0.15)' }]}>
            <UserX size={rs(22)} color="#EF4444" />
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', width: '100%', marginTop: rp(12) }}>
            <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>Blocked Users</Text>
            <TouchableOpacity onPress={onClose} style={S.closeBtn}>
              <X size={rs(14)} color="rgba(255,255,255,0.5)" />
            </TouchableOpacity>
          </View>
        </View>
        {loading ? (
          <View style={{ alignItems: 'center', paddingVertical: rp(30) }}><Spinner size="large" color="#C084FC" /></View>
        ) : blocked.length === 0 ? (
          <View style={S.emptyState}>
            <View style={[S.emptyIconWrap, { backgroundColor: 'rgba(255,107,107,0.15)' }]}>
              <UserX size={rs(28)} color="rgba(255,255,255,0.4)" />
            </View>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} style={{ fontFamily: F.medium }}>No blocked users</Text>
            <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>Your block list is empty</Text>
          </View>
        ) : (
          <ScrollView style={{ maxHeight: rs(300) }}>
            {blocked.map((u) => (
              <View key={u._id} style={S.sessionRow}>
                <View style={[S.sessionIcon, { backgroundColor: 'rgba(255,107,107,0.15)' }]}>
                  <User size={rs(16)} color="#EF4444" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                    {u.firstName} {u.lastName}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => unblock(u._id)} style={[S.sessionRemoveBtn, { backgroundColor: 'rgba(34,197,94,0.15)' }]}>
                  <Text color="#C084FC" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>Unblock</Text>
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

/* ===============================================
   MAIN SCREEN
   =============================================== */
export default function PrivacySecurityScreen({ onBack }) {
  const { user, refreshUser, logout } = useAuth();
  const { showToast } = useToast();

  const [readReceipts, setReadReceipts] = useState(true);
  const [locationSharing, setLocationSharing] = useState(false);
  const [chatBotEnabled, setChatBotEnabled] = useState(true);

  // Load chatbot toggle from local storage
  useEffect(() => {
    AsyncStorage.getItem('drinkbot_enabled').then(val => {
      if (val !== null) setChatBotEnabled(val === 'true');
    }).catch(() => {});
  }, []);

  const handleChatBotToggle = async (val) => {
    setChatBotEnabled(val);
    await AsyncStorage.setItem('drinkbot_enabled', String(val)).catch(() => {});
    showToast(val ? 'DrinkBot enabled on home screen' : 'DrinkBot hidden from home screen', 'success');
  };
  const [loadingToggles, setLoadingToggles] = useState({});
  const [pwModal, setPwModal] = useState(false);
  const [sessionsModal, setSessionsModal] = useState(false);
  const [blockedModal, setBlockedModal] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [deleteModal, setDeleteModal] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [deleteShowPw, setDeleteShowPw] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Load privacy settings from backend
  useEffect(() => {
    (async () => {
      try {
        const result = await api.getPrivacySettings();
        if (result.readReceipts !== undefined) setReadReceipts(result.readReceipts);
        if (result.locationSharing !== undefined) setLocationSharing(result.locationSharing);
      } catch (e) { console.warn('[PrivacySecurity] load privacy settings failed:', e?.message); }
    })();
  }, []);

  const handleToggle = async (key, value, setter) => {
    setter(value);
    setLoadingToggles(p => ({ ...p, [key]: true }));
    try {
      await api.updatePrivacySettings({ [key]: value });
      showToast(`${key === 'readReceipts' ? 'Read receipts' : 'Location sharing'} ${value ? 'enabled' : 'disabled'}`, 'success');
    } catch {
      setter(!value);
      showToast('Failed to update setting', 'error');
    }
    setLoadingToggles(p => ({ ...p, [key]: false }));
  };

  const handleChangePassword = async (current, newPw) => {
    try {
      const result = await api.changePassword(current, newPw);
      if (result.success) {
        showToast('Password changed!', 'success');
        setPwModal(false);
      } else {
        showToast(result.message || 'Failed', 'error');
      }
    } catch (err) {
      showToast(err.message || 'Failed to change password', 'error');
      throw err;
    }
  };

  const handleExportData = async () => {
    setExporting(true);
    try {
      const data = await api.exportMyData();
      showToast('Data exported! Check console for details.', 'success');
      console.log('Exported data:', JSON.stringify(data, null, 2));
    } catch {
      showToast('Failed to export data', 'error');
    }
    setExporting(false);
  };

  const handleDeleteAccount = () => {
    setDeletePassword('');
    setDeleteShowPw(false);
    setDeleteModal(true);
  };

  const confirmDeleteAccount = async () => {
    if (!deletePassword.trim()) {
      showToast('Please enter your password', 'warning');
      return;
    }
    setDeleting(true);
    try {
      await api.deleteMyAccount(deletePassword);
      showToast('Account deleted successfully', 'success');
      setDeleteModal(false);
      setTimeout(() => { logout(); }, 1000);
    } catch (error) {
      const msg = error?.message || '';
      if (msg.toLowerCase().includes('incorrect') || msg.toLowerCase().includes('password') || error?.status === 401) {
        showToast('Incorrect password', 'error');
      } else {
        showToast(msg || 'Failed to delete account', 'error');
      }
    } finally {
      setDeleting(false);
    }
  };

  return (
    <View style={S.root}>
      {/* Modals */}
      <PasswordModal visible={pwModal} onClose={() => setPwModal(false)} onSave={handleChangePassword} />
      <SessionsModal visible={sessionsModal} onClose={() => setSessionsModal(false)} />
      <BlockedModal visible={blockedModal} onClose={() => setBlockedModal(false)} />

      {/* Delete Account Modal */}
      {deleteModal && (
        <View style={S.modalOverlay}>
          <View style={[S.modalCard, { borderColor: 'rgba(255,107,107,0.25)', borderWidth: rs(1.5) }]}>
            {/* Red warning strip at top */}
            <View style={S.deleteWarningStrip} />

            <View style={{ alignItems: 'center', marginBottom: rp(20) }}>
              <View style={S.deleteIconCircle}>
                <View style={S.deleteIconInner}>
                  <AlertTriangle size={rs(26)} color="#EF4444" />
                </View>
              </View>
              <Text color="#EF4444" fontSize={rf(19)} fontWeight="700" style={{ fontFamily: F.bold, marginTop: rp(14) }}>Delete Account</Text>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(12)} textAlign="center" marginTop={rp(8)} lineHeight={rf(18)} style={{ fontFamily: F.regular, paddingHorizontal: rp(8) }}>
                This action is permanent. All your data, sessions, friends, and messages will be deleted forever.
              </Text>
            </View>

            {/* Warning box */}
            <View style={S.deleteWarningBox}>
              <AlertTriangle size={rs(14)} color="#EF4444" />
              <Text color="rgba(255,107,107,0.8)" fontSize={rf(11)} style={{ fontFamily: F.medium, flex: 1, lineHeight: rf(16) }}>
                This cannot be undone. Please be certain.
              </Text>
            </View>

            <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" marginBottom={rp(6)} style={{ fontFamily: F.medium, letterSpacing: 0.5, textTransform: 'uppercase' }}>Enter your password to confirm</Text>
            <View style={S.deleteInputRow}>
              <Lock size={rs(16)} color="#EF4444" />
              <TextInput
                value={deletePassword}
                onChangeText={setDeletePassword}
                placeholder="Your password"
                placeholderTextColor="rgba(255,255,255,0.3)"
                secureTextEntry={!deleteShowPw}
                style={{ flex: 1, color: '#FFFFFF', fontSize: rf(14), marginLeft: rp(10), fontFamily: F.regular }}
              />
              <TouchableOpacity onPress={() => setDeleteShowPw(!deleteShowPw)}>
                {deleteShowPw ? <EyeOff size={rs(16)} color="rgba(255,255,255,0.4)" /> : <Eye size={rs(16)} color="rgba(255,255,255,0.4)" />}
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              onPress={confirmDeleteAccount}
              disabled={deleting || !deletePassword.trim()}
              activeOpacity={0.7}
              style={[S.deleteBtn, { opacity: !deletePassword.trim() ? 0.4 : 1, backgroundColor: deleting ? 'rgba(255,107,107,0.25)' : '#EF4444' }]}
            >
              {deleting ? (
                <Spinner size="small" color="#fff" />
              ) : (
                <Text color="#fff" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>Delete My Account Forever</Text>
              )}
            </TouchableOpacity>

            <TouchableOpacity onPress={() => setDeleteModal(false)} activeOpacity={0.7} style={S.cancelBtn}>
              <Text color="rgba(255,255,255,0.6)" fontSize={rf(13)} fontWeight="600" style={{ fontFamily: F.semibold }}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Header ── */}
      <View style={S.header}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.6} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={{ flex: 1, alignItems: 'center' }}>
          <Text color="#FFFFFF" fontSize={rf(18)} fontWeight="700" style={{ fontFamily: F.bold }}>Privacy & Security</Text>
        </View>
        <View style={{ width: rs(40) }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ padding: rp(16), paddingBottom: rp(50) }}>

        {/* Shield badge at top */}
        <View style={S.shieldBanner}>
          <View style={S.shieldIconWrap}>
            <Shield size={rs(20)} color="#C084FC" />
          </View>
          <View style={{ flex: 1 }}>
            <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="700" style={{ fontFamily: F.bold }}>Your Privacy Matters</Text>
            <Text color="rgba(255,255,255,0.6)" fontSize={rf(11)} style={{ fontFamily: F.regular, lineHeight: rf(16), marginTop: rp(2) }}>Control who can see your activity and manage your data</Text>
          </View>
        </View>

        {/* CHAT PRIVACY */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#C084FC' }]} />
          <Text style={S.sectionTitle}>CHAT PRIVACY</Text>
        </View>
        <View style={S.sectionCard}>
          <ToggleRow label="Read Receipts" desc="Show when you've read messages" Icon={CheckCircle} color="#C084FC"
            value={readReceipts} onToggle={(v) => handleToggle('readReceipts', v, setReadReceipts)} loading={loadingToggles.readReceipts} />
          <ToggleRow label="Location Sharing" desc="Allow sharing location in chats" Icon={MapPin} color="#C084FC"
            value={locationSharing} onToggle={(v) => handleToggle('locationSharing', v, setLocationSharing)} loading={loadingToggles.locationSharing} />
        </View>

        {/* DRINKBOT AI */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#C084FC' }]} />
          <Text style={S.sectionTitle}>DRINKBOT AI</Text>
        </View>
        <View style={S.sectionCard}>
          <ToggleRow label="Show DrinkBot" desc="Display AI chatbot button on home screen" Icon={Sparkles} color="#C084FC"
            value={chatBotEnabled} onToggle={handleChatBotToggle} loading={false} />
        </View>

        {/* SECURITY */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#C084FC' }]} />
          <Text style={S.sectionTitle}>SECURITY</Text>
        </View>
        <View style={S.sectionCard}>
          <ActionRow label="Change Password" desc="Update your account password" Icon={KeyRound} color="#C084FC" onPress={() => setPwModal(true)} />
          <ActionRow label="Two-Factor Auth" desc="Extra security with 2FA (coming soon)" Icon={Fingerprint} color="#C084FC" onPress={() => showToast('2FA coming in next update!', 'info')} />
          <ActionRow label="Active Sessions" desc="View & manage logged-in devices" Icon={Smartphone} color="#3B82F6" onPress={() => setSessionsModal(true)} />
        </View>

        {/* DATA MANAGEMENT */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#3B82F6' }]} />
          <Text style={S.sectionTitle}>DATA MANAGEMENT</Text>
        </View>
        <View style={S.sectionCard}>
          <ActionRow
            label={exporting ? 'Exporting...' : 'Download My Data'}
            desc="Export all your personal data"
            Icon={Download} color="#3B82F6"
            onPress={handleExportData}
          />
          <ActionRow label="Blocked Users" desc="Manage blocked accounts" Icon={UserX} color="#EF4444"
            onPress={() => setBlockedModal(true)} />
        </View>

        {/* DANGER ZONE */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#ef4444' }]} />
          <Text style={[S.sectionTitle, { color: '#ef4444' }]}>DANGER ZONE</Text>
        </View>
        <View style={S.dangerCard}>
          <View style={S.dangerStripe} />
          <ActionRow label="Delete Account" desc="Permanently delete your account and all data" Icon={Trash2} color="#ef4444" danger onPress={handleDeleteAccount} />
        </View>

        <View style={S.footerWrap}>
          <Shield size={rs(12)} color="rgba(255,255,255,0.4)" />
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} fontWeight="400" style={{ fontFamily: F.regular, marginLeft: rp(6) }}>
            Drink Buddy takes your privacy seriously
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: '#231A38',
    paddingTop: safeTop,
  },
  header: {
    height: rs(60),
    paddingHorizontal: rp(18),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30,22,48,0.95)',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(192,132,252,0.15)',
  },
  backBtn: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.2)',
  },

  /* Shield banner - Modern */
  shieldBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(30,22,48,0.6)',
    borderRadius: rs(14),
    padding: rp(16),
    marginBottom: rp(20),
    gap: rp(12),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
    borderLeftColor: '#C084FC',
  },
  shieldIconWrap: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Section - Modern */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(12),
    marginTop: rp(24),
    paddingHorizontal: rp(4),
  },
  sectionDot: {
    width: rs(4),
    height: rs(18),
    borderRadius: rs(2),
    marginRight: rp(8),
  },
  sectionTitle: {
    fontSize: rf(11),
    fontWeight: '800',
    color: 'rgba(255,255,255,0.6)',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontFamily: F.bold,
  },
  sectionCard: {
    backgroundColor: 'rgba(30,22,48,0.6)',
    borderRadius: rs(14),
    marginBottom: rp(14),
    overflow: 'hidden',
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.15)',
  },

  /* Danger zone card - Modern */
  dangerCard: {
    backgroundColor: 'rgba(30,22,48,0.6)',
    borderRadius: rs(14),
    marginBottom: rp(14),
    overflow: 'hidden',
    borderWidth: 1,
    borderLeftWidth: 3,
    borderBottomWidth: 2,
    borderColor: 'rgba(229,57,53,0.2)',
    borderLeftColor: '#E53935',
  },
  dangerStripe: {
    height: rs(3),
    backgroundColor: 'rgba(229,57,53,0.3)',
  },

  /* Settings Row - Modern */
  settingsRow: {
    minHeight: rs(68),
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: rp(16),
    paddingVertical: rp(14),
    gap: rp(10),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.08)',
  },
  rowIcon: {
    width: rs(44),
    height: rs(44),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronWrap: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(10),
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Modal - Modern */
  modalOverlay: {
    position: 'absolute',
    top: 0, left: 0, right: 0, bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.85)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
    paddingHorizontal: rp(20),
  },
  modalCard: {
    width: '100%',
    maxWidth: rs(360),
    backgroundColor: 'rgba(30,22,48,0.95)',
    borderRadius: rs(16),
    borderWidth: 1,
    borderBottomWidth: 2,
    borderColor: 'rgba(192,132,252,0.2)',
    padding: rp(24),
  },
  modalHeaderIcon: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.25)',
  },
  closeBtn: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    backgroundColor: 'rgba(192,132,252,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },
  premiumInputWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
    height: rs(48),
    paddingHorizontal: rp(14),
    gap: rp(8),
  },
  premiumInput: {
    flex: 1,
    color: '#FFFFFF',
    fontSize: rf(13),
    fontWeight: '500',
    fontFamily: F.regular,
  },
  modalSaveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: rs(50),
    borderRadius: rs(14),
    marginTop: rp(10),
    backgroundColor: '#C084FC',
  },

  /* Empty state - Modern */
  emptyState: {
    alignItems: 'center',
    paddingVertical: rp(36),
    gap: rp(6),
  },
  emptyIconWrap: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(14),
    backgroundColor: 'rgba(192,132,252,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(12),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },

  /* Delete modal - Modern */
  deleteWarningStrip: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: rs(4),
    backgroundColor: '#E53935',
    borderTopLeftRadius: rs(16),
    borderTopRightRadius: rs(16),
  },
  deleteIconCircle: {
    width: rs(72),
    height: rs(72),
    borderRadius: rs(18),
    backgroundColor: 'rgba(229,57,53,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.25)',
  },
  deleteIconInner: {
    width: rs(56),
    height: rs(56),
    borderRadius: rs(14),
    backgroundColor: 'rgba(229,57,53,0.15)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(8),
    backgroundColor: 'rgba(229,57,53,0.08)',
    borderRadius: rs(12),
    padding: rp(12),
    marginBottom: rp(16),
    borderWidth: 1,
    borderLeftWidth: 3,
    borderColor: 'rgba(229,57,53,0.2)',
    borderLeftColor: '#E53935',
  },
  deleteInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(12),
    borderWidth: 1,
    borderColor: 'rgba(229,57,53,0.2)',
    height: rs(48),
    paddingHorizontal: rp(14),
    marginBottom: rp(16),
  },
  deleteBtn: {
    height: rs(50),
    borderRadius: rs(14),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: rp(10),
  },
  cancelBtn: {
    height: rs(44),
    borderRadius: rs(12),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(192,132,252,0.08)',
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
  },

  /* Sessions modal - Modern */
  sessionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(10),
    backgroundColor: 'rgba(40,30,60,0.6)',
    borderRadius: rs(12),
    padding: rp(12),
    marginBottom: rp(8),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.1)',
  },
  sessionIcon: {
    width: rs(40),
    height: rs(40),
    borderRadius: rs(12),
    backgroundColor: 'rgba(59,130,246,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  sessionRemoveBtn: {
    width: rs(32),
    height: rs(32),
    borderRadius: rs(10),
    backgroundColor: 'rgba(229,57,53,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* Footer */
  footerWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: rp(24),
    paddingVertical: rp(16),
  },
});
