import React, { useEffect, useRef, useState } from 'react';
import {
  View, FlatList, TextInput, TouchableOpacity, StyleSheet, ImageBackground,
  KeyboardAvoidingView, Platform, ActivityIndicator, Image,
} from 'react-native';
import WineGlassLoader from '../components/WineGlassLoader';
import { Text } from 'tamagui';
import {
  ArrowLeft, Send, Users, MoreVertical, CheckCheck,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import socketService from '../services/socket';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../components/Toast';
import { F } from '../utils/fonts';
import { rs, rf, rp, safeTop, safeBottom, wp } from '../utils/responsive';
import GroupInfoScreen from './GroupInfoScreen';

function GAvatar({ size, profileImage, avatarEmoji, avatarColor, name }) {
  const uri = api.resolveImageUrl(profileImage);
  if (uri) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, overflow: 'hidden', borderWidth: 1.5, borderColor: 'rgba(255,159,67,0.3)' }}>
        <Image source={{ uri }} style={{ width: '100%', height: '100%' }} />
      </View>
    );
  }
  if (avatarEmoji) {
    return (
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: avatarColor || '#1E3A8A', alignItems: 'center', justifyContent: 'center' }}>
        <Text style={{ fontSize: size * 0.6, lineHeight: size * 0.7 }}>{avatarEmoji}</Text>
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

export default function GroupChatScreen({ group, onBack }) {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [msgs, setMsgs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const scrollRef = useRef(null);
  const myId = String(user?._id || user?.id);

  const groupId = group?._id || group?.id;
  const memberCount = group?.members?.length || 0;

  // Load messages
  useEffect(() => {
    if (!groupId) return;
    (async () => {
      setLoading(true);
      try {
        const list = await api.getGroupMessages(groupId);
        setMsgs(list || []);
      } catch (e) {
        showToast('Failed to load messages', 'error');
      } finally { setLoading(false); }
    })();
  }, [groupId]);

  // Live socket
  useEffect(() => {
    const unsub = socketService.on('group:message', (data) => {
      if (data?.groupId === groupId && data?.message) {
        setMsgs(prev => prev.some(m => String(m._id) === String(data.message._id)) ? prev : [...prev, data.message]);
      }
    });
    return () => unsub?.();
  }, [groupId]);

  const send = async () => {
    if (!input.trim() || sending) return;
    const text = input.trim();
    setInput('');
    setSending(true);
    const temp = {
      _id: 'temp_' + Date.now(),
      sender: {
        _id: myId,
        fullName: user?.fullName,
        firstName: user?.firstName,
        profileImage: user?.profileImage,
        avatarEmoji: user?.avatarEmoji,
        avatarColor: user?.avatarColor,
      },
      content: text, type: 'text', createdAt: new Date().toISOString(),
    };
    setMsgs(prev => [...prev, temp]);
    try {
      const real = await api.sendGroupMessage(groupId, { content: text, type: 'text' });
      setMsgs(prev => prev.map(m => m._id === temp._id ? real : m));
    } catch (e) {
      showToast('Failed to send', 'error');
      setMsgs(prev => prev.filter(m => m._id !== temp._id));
    } finally { setSending(false); }
  };

  const renderMsg = ({ item: m, index }) => {
    const senderId = String(m.sender?._id || m.sender || '');
    const fromMe = senderId === myId;
    const senderName = fromMe
      ? (user?.fullName || `${user?.firstName || ''} ${user?.lastName || ''}`.trim() || 'You')
      : (m.sender?.fullName || `${m.sender?.firstName || ''} ${m.sender?.lastName || ''}`.trim() || 'User');
    const time = new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    const prev = msgs[index - 1];
    const showHeader = !prev || String(prev.sender?._id || prev.sender) !== senderId;

    const senderAvatar = fromMe
      ? { profileImage: user?.profileImage, avatarEmoji: user?.avatarEmoji, avatarColor: user?.avatarColor }
      : { profileImage: m.sender?.profileImage, avatarEmoji: m.sender?.avatarEmoji, avatarColor: m.sender?.avatarColor };

    return (
      <View style={[S.row, fromMe && S.rowMe]}>
        {/* Sender avatar column (left) */}
        {!fromMe && (
          <View style={{ width: rs(32), marginRight: rp(8), alignSelf: 'flex-end' }}>
            {showHeader ? (
              <GAvatar size={rs(32)} {...senderAvatar} name={senderName} />
            ) : null}
          </View>
        )}

        <View style={{ maxWidth: wp(72) }}>
          {showHeader && !fromMe && (
            <Text
              color="#FF5C00"
              fontSize={rf(10.5)}
              fontWeight="900"
              letterSpacing={0.3}
              style={{ fontFamily: F.bold, marginBottom: rp(3), marginLeft: rp(2) }}
              numberOfLines={1}
            >
              {senderName}
            </Text>
          )}
          <View style={[S.bubble, fromMe ? S.bubbleMe : S.bubbleOther]}>
            {showHeader && fromMe && (
              <Text
                color="rgba(16,10,3,0.7)"
                fontSize={rf(10.5)}
                fontWeight="900"
                letterSpacing={0.3}
                style={{ fontFamily: F.bold, marginBottom: rp(3) }}
              >
                You
              </Text>
            )}
            <Text
              color={fromMe ? '#100A03' : '#FFFFFF'}
              fontSize={rf(14)}
              style={{ fontFamily: F.regular, lineHeight: rf(20) }}
            >
              {m.content || (m.type === 'image' ? '📷 Photo' : m.type === 'video' ? '🎬 Video' : m.type === 'voice' ? '🎤 Voice' : '')}
            </Text>
            <View style={S.meta}>
              <Text
                color={fromMe ? 'rgba(16,10,3,0.5)' : 'rgba(255,255,255,0.45)'}
                fontSize={rf(10)}
                style={{ fontFamily: F.medium }}
              >
                {time}
              </Text>
              {fromMe && (
                <View style={{ marginLeft: rp(4) }}>
                  <CheckCheck size={rs(12)} color="rgba(16,10,3,0.5)" strokeWidth={2.5} />
                </View>
              )}
            </View>
          </View>
        </View>

        {/* Own avatar column (right) */}
        {fromMe && (
          <View style={{ width: rs(32), marginLeft: rp(8), alignSelf: 'flex-end' }}>
            {showHeader ? (
              <GAvatar size={rs(32)} {...senderAvatar} name={senderName} />
            ) : null}
          </View>
        )}
      </View>
    );
  };

  return (
    <View style={S.root}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>

        {/* ── Header ── */}
        <View style={[S.header, { paddingTop: safeTop + rp(10) }]}>
          <TouchableOpacity onPress={onBack} activeOpacity={0.7} style={S.iconBtn}>
            <ArrowLeft size={rs(20)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>

          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => setInfoOpen(true)}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', marginHorizontal: rp(8) }}
          >
            {/* Group avatar with gradient ring */}
            <View style={S.groupAvatarWrap}>
              <LinearGradient
                colors={['#FF7A2E', '#FF5C00', '#FF3D00']}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 1 }}
                style={S.groupAvatarRing}
              >
                <View style={S.groupAvatarInner}>
                  {group?.image ? (
                    <Image source={{ uri: api.resolveImageUrl(group.image) }} style={{ width: '100%', height: '100%', borderRadius: rs(18) }} />
                  ) : (
                    <Users size={rs(18)} color="#FF5C00" strokeWidth={2.5} />
                  )}
                </View>
              </LinearGradient>
            </View>

            <View style={{ flex: 1, marginLeft: rp(10) }}>
              <Text color="#FFFFFF" fontSize={rf(15)} fontWeight="900" style={{ fontFamily: F.bold, letterSpacing: -0.3 }} numberOfLines={1}>
                {group?.name || 'Group'}
              </Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(11)} fontWeight="600" style={{ fontFamily: F.medium }}>
                {memberCount} member{memberCount === 1 ? '' : 's'} · tap for info
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.7} style={S.iconBtn} onPress={() => setInfoOpen(true)}>
            <MoreVertical size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
          </TouchableOpacity>
        </View>

        {/* ── Messages ── */}
        <ImageBackground
          source={require('../../assets/ChatBg.png')}
          style={{ flex: 1 }}
          resizeMode="cover"
          imageStyle={{ opacity: 0.35 }}
        >
          <View style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(14,14,14,0.62)' }} pointerEvents="none" />
          {loading ? (
            <View style={S.center}>
              <WineGlassLoader size="large" color="#FF5C00" />
            </View>
          ) : (
            <FlatList
              ref={scrollRef}
              data={msgs}
              renderItem={renderMsg}
              keyExtractor={m => String(m._id || m.id)}
              contentContainerStyle={{ padding: rp(14), paddingBottom: rp(20) }}
              onContentSizeChange={() => scrollRef.current?.scrollToEnd?.({ animated: true })}
              keyboardShouldPersistTaps="handled"
              ListEmptyComponent={
                <View style={S.center}>
                  <View style={S.emptyIc}>
                    <Users size={rs(28)} color="rgba(255,255,255,0.35)" strokeWidth={2} />
                  </View>
                  <Text color="#FFFFFF" fontSize={rf(14)} fontWeight="800" marginTop={rp(10)} style={{ fontFamily: F.bold }}>
                    No messages yet
                  </Text>
                  <Text color="rgba(255,255,255,0.5)" fontSize={rf(11.5)} marginTop={rp(4)} textAlign="center" style={{ fontFamily: F.regular }}>
                    Say hi to {memberCount - 1} other member{memberCount - 1 === 1 ? '' : 's'}
                  </Text>
                </View>
              }
            />
          )}
        </ImageBackground>

        {/* ── Input bar ── */}
        <View style={[S.inputBar, { paddingBottom: safeBottom + rp(10) }]}>
          <View style={S.inputBox}>
            <TextInput
              value={input}
              onChangeText={setInput}
              placeholder="Message the group…"
              placeholderTextColor="rgba(255,255,255,0.35)"
              style={S.inputField}
              multiline
              maxLength={1000}
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.85}
            disabled={!input.trim() || sending}
            onPress={send}
            style={{ borderRadius: rs(22), overflow: 'hidden', opacity: (!input.trim() || sending) ? 0.45 : 1 }}
          >
            <LinearGradient colors={['#FF5C00', '#FF3D00']} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={S.sendBtn}>
              {sending
                ? <ActivityIndicator size="small" color="#FFFFFF" />
                : <Send size={rs(16)} color="#FFFFFF" strokeWidth={3} />}
            </LinearGradient>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>

      {/* ── Group Info overlay ── */}
      {infoOpen && (
        <View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: '#0E0E0E', zIndex: 1000 }}>
          <GroupInfoScreen
            group={group}
            onBack={() => setInfoOpen(false)}
            onLeave={() => { setInfoOpen(false); onBack?.(); }}
          />
        </View>
      )}
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  // ── Header ──
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(14), paddingBottom: rp(12),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.07)',
  },
  iconBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },
  groupAvatarWrap: { flexShrink: 0 },
  groupAvatarRing: {
    width: rs(44), height: rs(44), borderRadius: rs(22),
    padding: rs(2),
    alignItems: 'center', justifyContent: 'center',
  },
  groupAvatarInner: {
    width: '100%', height: '100%', borderRadius: rs(20),
    backgroundColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
    overflow: 'hidden',
  },

  // ── Messages ──
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingTop: rp(80), paddingHorizontal: rp(20) },
  emptyIc: {
    width: rs(60), height: rs(60), borderRadius: rs(18),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.10)',
    alignItems: 'center', justifyContent: 'center',
  },

  row: { flexDirection: 'row', alignItems: 'flex-end', marginBottom: rp(6) },
  rowMe: { alignSelf: 'flex-end', flexDirection: 'row-reverse' },
  bubble: { borderRadius: rs(18), paddingHorizontal: rp(12), paddingVertical: rp(9) },
  bubbleMe: {
    backgroundColor: '#FF5C00',
    borderBottomRightRadius: rs(4),
    shadowColor: '#FF3D00', shadowOpacity: 0.25, shadowRadius: 6, shadowOffset: { width: 0, height: 3 }, elevation: 3,
  },
  bubbleOther: {
    backgroundColor: '#1A1A1A',
    borderBottomLeftRadius: rs(4),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)',
  },
  meta: { flexDirection: 'row', alignItems: 'center', alignSelf: 'flex-end', marginTop: rp(4) },

  // ── Input bar ──
  inputBar: {
    flexDirection: 'row', alignItems: 'flex-end',
    paddingHorizontal: rp(12), paddingTop: rp(10), gap: rp(8),
    backgroundColor: '#111111',
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.07)',
  },
  inputBox: {
    flex: 1, minHeight: rs(44), maxHeight: rs(120),
    borderRadius: rs(22), paddingHorizontal: rp(14), paddingVertical: rp(8),
    backgroundColor: '#1A1A1A',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.09)',
    justifyContent: 'center',
  },
  inputField: { color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, padding: 0 },
  sendBtn: {
    width: rs(44), height: rs(44), borderRadius: rs(22),
    alignItems: 'center', justifyContent: 'center',
  },
});
