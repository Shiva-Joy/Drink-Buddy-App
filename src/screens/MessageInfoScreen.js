import React from 'react';
import { View, ScrollView, TouchableOpacity, StyleSheet, Image } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, Info, Clock, Check, CheckCheck, Edit3, Pin,
  User as UserIcon, MessageCircle, Camera, Film, Mic,
  Eye, Send, Hash, Calendar, Tag, ArrowDownRight,
} from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

const TYPE_META = {
  text:  { label: 'Text Message',  Icon: MessageCircle, color: '#FF5C00', grad: ['#FF5C00','#FF3D00'],  bg: 'rgba(255,159,67,0.14)',  border: 'rgba(255,159,67,0.28)' },
  photo: { label: 'Photo',         Icon: Camera,        color: '#60A5FA', grad: ['#60A5FA','#3B82F6'],  bg: 'rgba(96,165,250,0.14)',  border: 'rgba(96,165,250,0.28)' },
  video: { label: 'Video',         Icon: Film,          color: '#EC4899', grad: ['#EC4899','#DB2777'],  bg: 'rgba(236,72,153,0.14)',  border: 'rgba(236,72,153,0.28)' },
  voice: { label: 'Voice Message', Icon: Mic,           color: '#A78BFA', grad: ['#A78BFA','#7C3AED'],  bg: 'rgba(167,139,250,0.14)', border: 'rgba(167,139,250,0.28)' },
};

const formatDT = (d) => {
  if (!d) return '—';
  try {
    return new Date(d).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  } catch { return String(d); }
};

const relativeTime = (d) => {
  if (!d) return '';
  const diff = Date.now() - new Date(d).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const days = Math.floor(h / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString();
};

const fmtDuration = (s) => {
  if (!s || isNaN(s)) return null;
  const sec = Math.floor(s);
  const mm = Math.floor(sec / 60).toString().padStart(2, '0');
  const ss = (sec % 60).toString().padStart(2, '0');
  return `${mm}:${ss}`;
};

export default function MessageInfoScreen({ message, friendName, friendOnline, onBack }) {
  if (!message) return null;
  const type = message.type || 'text';
  const meta = TYPE_META[type] || TYPE_META.text;

  const status      = message.read ? 'Read' : friendOnline ? 'Delivered' : 'Sent';
  const statusColor = message.read ? '#60A5FA' : '#4ADE80';
  const StatusIc    = message.read ? CheckCheck : message.fromMe ? Check : Eye;

  const charCount = type === 'text' && message.text ? message.text.length : null;
  const wordCount = type === 'text' && message.text ? message.text.trim().split(/\s+/).filter(Boolean).length : null;

  return (
    <View style={S.root}>

      {/* ── Fixed header ── */}
      <View style={[S.header, { paddingTop: safeTop + rp(6) }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(18)} color="#FFFFFF" strokeWidth={2.5} />
        </TouchableOpacity>
        <Text style={S.headerTitle}>Message Info</Text>
        <View style={[S.typeIcSmall, { backgroundColor: meta.bg, borderColor: meta.border }]}>
          <meta.Icon size={rs(15)} color={meta.color} strokeWidth={2.5} />
        </View>
      </View>

      <ScrollView
        contentContainerStyle={{ paddingBottom: safeBottom + rp(48) }}
        showsVerticalScrollIndicator={false}
      >

        {/* ── Hero ── */}
        <View style={S.heroWrap}>
          {/* Background glow */}
          <LinearGradient
            colors={[`${meta.color}22`, `${meta.color}08`, 'transparent']}
            locations={[0, 0.55, 1]}
            style={StyleSheet.absoluteFill}
          />

          {/* Type badge + label */}
          <View style={S.heroContent}>
            <LinearGradient
              colors={meta.grad}
              start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
              style={S.heroIconRing}
            >
              <View style={S.heroIconInner}>
                <meta.Icon size={rs(28)} color={meta.color} strokeWidth={2.5} />
              </View>
            </LinearGradient>

            <View style={S.heroTextWrap}>
              <Text style={[S.heroLabel, { color: meta.color }]}>{meta.label.toUpperCase()}</Text>
              <Text style={S.heroTitle}>Message Details</Text>
            </View>
          </View>

          {/* Status pills */}
          <View style={S.pillRow}>
            <View style={[S.pill, { backgroundColor: `${statusColor}18`, borderColor: `${statusColor}40` }]}>
              <StatusIc size={rs(12)} color={statusColor} strokeWidth={2.8} />
              <Text style={[S.pillTxt, { color: statusColor }]}>{status.toUpperCase()}</Text>
            </View>
            {message.isPinned && (
              <View style={[S.pill, { backgroundColor: 'rgba(74,222,128,0.14)', borderColor: 'rgba(74,222,128,0.35)' }]}>
                <Pin size={rs(11)} color="#4ADE80" strokeWidth={3} />
                <Text style={[S.pillTxt, { color: '#4ADE80' }]}>PINNED</Text>
              </View>
            )}
            {message.edited && (
              <View style={[S.pill, { backgroundColor: 'rgba(251,191,36,0.14)', borderColor: 'rgba(251,191,36,0.35)' }]}>
                <Edit3 size={rs(11)} color="#FBBF24" strokeWidth={3} />
                <Text style={[S.pillTxt, { color: '#FBBF24' }]}>EDITED</Text>
              </View>
            )}
          </View>
        </View>

        <View style={S.body}>

          {/* ── Content preview ── */}
          <SectionLabel label="Content" color={meta.color} />
          <View style={[S.card, { borderColor: meta.border }]}>
            {type === 'text' && (
              <Text style={S.previewText}>{message.text}</Text>
            )}
            {type === 'photo' && message.uri && (
              <View style={S.mediaWrap}>
                <Image source={{ uri: message.uri }} style={S.mediaImg} resizeMode="cover" />
                {message.caption ? (
                  <Text style={S.captionText}>{message.caption}</Text>
                ) : null}
              </View>
            )}
            {type === 'video' && (
              <View style={S.mediaWrap}>
                <View style={[S.mediaImg, { backgroundColor: 'rgba(236,72,153,0.1)', alignItems: 'center', justifyContent: 'center' }]}>
                  <Film size={rs(42)} color="#EC4899" strokeWidth={1.8} />
                  {message.dur ? (
                    <Text style={{ color: '#FFFFFF', fontSize: rf(13), fontFamily: F.bold, marginTop: rp(8) }}>
                      {fmtDuration(message.dur)}
                    </Text>
                  ) : null}
                </View>
                {message.caption ? <Text style={S.captionText}>{message.caption}</Text> : null}
              </View>
            )}
            {type === 'voice' && (
              <View style={S.voiceRow}>
                <LinearGradient
                  colors={['rgba(167,139,250,0.25)','rgba(167,139,250,0.08)']}
                  style={S.voiceIcWrap}
                >
                  <Mic size={rs(22)} color="#A78BFA" strokeWidth={2.5} />
                </LinearGradient>
                <View style={{ flex: 1, marginLeft: rp(14) }}>
                  <Text style={S.voiceTitle}>Voice Message</Text>
                  <Text style={S.voiceSub}>
                    Duration · {fmtDuration(message.dur) || 'unknown'}
                  </Text>
                </View>
              </View>
            )}
          </View>

          {/* ── Text stats ── */}
          {type === 'text' && (charCount || wordCount) ? (
            <>
              <SectionLabel label="Text Stats" />
              <View style={S.statsRow}>
                {wordCount != null && (
                  <StatTile value={wordCount} label="WORDS" color={meta.color} />
                )}
                {charCount != null && (
                  <StatTile value={charCount} label="CHARS" color="#60A5FA" />
                )}
                <StatTile
                  value={`~${Math.max(1, Math.ceil(wordCount / 200))}m`}
                  label="READ"
                  color="#A78BFA"
                />
              </View>
            </>
          ) : null}

          {/* ── Voice stats ── */}
          {type === 'voice' && message.dur ? (
            <>
              <SectionLabel label="Audio" />
              <View style={S.statsRow}>
                <StatTile value={fmtDuration(message.dur)} label="DURATION" color="#A78BFA" />
                <StatTile value={`${Math.floor(message.dur)}s`} label="SECONDS" color="#EC4899" />
              </View>
            </>
          ) : null}

          {/* ── Reply context ── */}
          {message.replyText ? (
            <>
              <SectionLabel label="Replying To" />
              <View style={S.replyCard}>
                <View style={S.replyBar} />
                <View style={{ flex: 1, marginLeft: rp(12) }}>
                  <Text style={S.replySender}>{message.replySender || 'Reply'}</Text>
                  <Text style={S.replyBody} numberOfLines={4}>{message.replyText}</Text>
                </View>
              </View>
            </>
          ) : null}

          {/* ── Timeline ── */}
          <SectionLabel label="Timeline" />
          <View style={S.card}>
            <TimelineRow Icon={Send}       color="#4ADE80" label="Sent"    date={message.createdAt} fallback={message.time} />
            {message.fromMe && message.read && message.readAt && (
              <TimelineRow Icon={CheckCheck} color="#60A5FA" label="Read"    date={message.readAt} />
            )}
            {message.edited && message.editedAt && (
              <TimelineRow Icon={Edit3}      color="#FBBF24" label="Edited"  date={message.editedAt} />
            )}
            {message.isPinned && (
              <TimelineRow Icon={Pin}        color="#4ADE80" label="Pinned"  date={message.pinnedAt || null} fallback="—" last />
            )}
            {!message.fromMe && (
              <TimelineRow
                Icon={CheckCheck}
                color={message.read ? '#60A5FA' : 'rgba(255,255,255,0.3)'}
                label="Status"
                value={message.read ? 'Seen by you' : 'Unread'}
                last
              />
            )}
          </View>

          {/* ── Participants ── */}
          <SectionLabel label="Participants" />
          <View style={S.card}>
            <View style={S.partyRow}>
              <LinearGradient colors={['#FF5C00','#FF3D00']} style={S.partyIcGrad}>
                <UserIcon size={rs(14)} color="#FFFFFF" strokeWidth={2.5} fill="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1, marginLeft: rp(12) }}>
                <Text style={S.partyCaption}>FROM</Text>
                <Text style={S.partyName}>{message.fromMe ? 'You' : (friendName || 'Friend')}</Text>
              </View>
              {message.fromMe && (
                <View style={[S.pill, { backgroundColor: 'rgba(255,159,67,0.12)', borderColor: 'rgba(255,159,67,0.25)' }]}>
                  <Text style={[S.pillTxt, { color: '#FF5C00' }]}>YOU</Text>
                </View>
              )}
            </View>

            <View style={S.partyDivider} />

            <View style={S.partyRow}>
              <LinearGradient colors={['#60A5FA','#3B82F6']} style={S.partyIcGrad}>
                <UserIcon size={rs(14)} color="#FFFFFF" strokeWidth={2.5} fill="#FFFFFF" />
              </LinearGradient>
              <View style={{ flex: 1, marginLeft: rp(12) }}>
                <Text style={S.partyCaption}>TO</Text>
                <Text style={S.partyName}>{message.fromMe ? (friendName || 'Friend') : 'You'}</Text>
              </View>
              {!message.fromMe && (
                <View style={[S.pill, { backgroundColor: 'rgba(96,165,250,0.12)', borderColor: 'rgba(96,165,250,0.25)' }]}>
                  <Text style={[S.pillTxt, { color: '#60A5FA' }]}>YOU</Text>
                </View>
              )}
            </View>
          </View>

          {/* ── Technical ── */}
          <SectionLabel label="Technical" />
          <View style={S.card}>
            <TechRow Icon={Hash}     color="#FF5C00" label="Message ID" value={(message.backendId || message.id || '').toString()} mono />
            <TechRow Icon={Tag}      color="#A78BFA" label="Type"       value={meta.label} />
            <TechRow Icon={Calendar} color="#4ADE80" label="Age"        value={relativeTime(message.createdAt) || '—'} last />
          </View>

        </View>
      </ScrollView>
    </View>
  );
}

/* ── Sub-components ── */

function SectionLabel({ label, color }) {
  return (
    <View style={S.sectionRow}>
      {color && <View style={[S.sectionAccent, { backgroundColor: color }]} />}
      <Text style={S.sectionLabel}>{label.toUpperCase()}</Text>
    </View>
  );
}

function StatTile({ value, label, color = '#FF5C00' }) {
  return (
    <View style={S.statTile}>
      <Text style={[S.statValue, { color }]}>{value}</Text>
      <Text style={S.statLabel}>{label}</Text>
    </View>
  );
}

function TimelineRow({ Icon, color, label, date, value, fallback, last }) {
  const display = value || (date ? formatDT(date) : (fallback || '—'));
  return (
    <View style={S.tlRow}>
      <View style={S.tlLeft}>
        <View style={[S.tlDot, { backgroundColor: color, shadowColor: color }]}>
          <Icon size={rs(10)} color="#FFFFFF" strokeWidth={3} />
        </View>
        {!last && <View style={S.tlLine} />}
      </View>
      <View style={[S.tlRight, last && { paddingBottom: 0 }]}>
        <Text style={S.tlLabel}>{label.toUpperCase()}</Text>
        <Text style={[S.tlValue, { color }]}>{display}</Text>
        {date ? <Text style={S.tlRelative}>{relativeTime(date)}</Text> : null}
      </View>
    </View>
  );
}

function TechRow({ Icon, color = 'rgba(255,255,255,0.55)', label, value, mono, last }) {
  return (
    <View style={[S.techRow, last && { borderBottomWidth: 0 }]}>
      <View style={[S.techIc, { backgroundColor: `${color}15` }]}>
        <Icon size={rs(13)} color={color} strokeWidth={2.5} />
      </View>
      <Text style={S.techLabel}>{label}</Text>
      <Text
        style={[S.techValue, mono && { fontFamily: 'monospace', fontSize: rf(11) }]}
        numberOfLines={1}
      >
        {value}
      </Text>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0E0E0E' },

  /* ── Header ── */
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(16), paddingBottom: rp(10),
    backgroundColor: '#0E0E0E',
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    gap: rp(12),
  },
  headerTitle: {
    flex: 1, fontSize: rf(15), fontFamily: F.bold,
    color: '#FFFFFF', letterSpacing: 0.2,
  },
  backBtn: {
    width: rs(38), height: rs(38), borderRadius: rs(12),
    backgroundColor: '#1A1A1A', borderWidth: 1, borderColor: '#2A2A2A',
    alignItems: 'center', justifyContent: 'center',
  },
  typeIcSmall: {
    width: rs(36), height: rs(36), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1,
  },

  /* ── Hero ── */
  heroWrap: {
    paddingHorizontal: rp(20),
    paddingTop: rp(20),
    paddingBottom: rp(22),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.06)',
    overflow: 'hidden',
  },
  heroContent: {
    flexDirection: 'row', alignItems: 'center', gap: rp(16),
  },
  heroIconRing: {
    width: rs(72), height: rs(72), borderRadius: rs(22),
    padding: rs(2.5),
    alignItems: 'center', justifyContent: 'center',
  },
  heroIconInner: {
    flex: 1, width: '100%', borderRadius: rs(20),
    backgroundColor: '#0E0E0E',
    alignItems: 'center', justifyContent: 'center',
  },
  heroTextWrap: { flex: 1 },
  heroLabel: {
    fontSize: rf(10), fontFamily: F.bold,
    letterSpacing: 1.4, marginBottom: rp(4),
  },
  heroTitle: {
    fontSize: rf(22), fontFamily: F.bold,
    color: '#FFFFFF', letterSpacing: -0.4,
  },

  /* Pills */
  pillRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), marginTop: rp(18),
  },
  pill: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(10), paddingVertical: rp(5),
    borderRadius: rs(20), borderWidth: 1, gap: rp(5),
  },
  pillTxt: {
    fontSize: rf(10), fontFamily: F.bold, letterSpacing: 0.6,
  },

  /* ── Body ── */
  body: { paddingHorizontal: rp(16) },

  /* Section label */
  sectionRow: {
    flexDirection: 'row', alignItems: 'center',
    gap: rp(7), marginTop: rp(24), marginBottom: rp(10),
  },
  sectionAccent: {
    width: rs(3), height: rs(13), borderRadius: rs(2),
  },
  sectionLabel: {
    fontSize: rf(10.5), fontFamily: F.bold,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 1.4,
  },

  /* ── Card (shared) ── */
  card: {
    backgroundColor: '#111111',
    borderRadius: rs(18),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
    marginBottom: rp(4),
    overflow: 'hidden',
  },

  /* Content preview */
  previewText: {
    color: '#FFFFFF', fontSize: rf(14.5),
    fontFamily: F.regular, lineHeight: rf(23),
    padding: rp(16),
  },
  mediaWrap: { alignItems: 'center', padding: rp(16) },
  mediaImg: {
    width: wp(72), height: wp(72),
    borderRadius: rs(14), backgroundColor: 'rgba(255,255,255,0.05)',
  },
  captionText: {
    color: 'rgba(255,255,255,0.75)', fontSize: rf(13),
    fontFamily: F.regular, marginTop: rp(10), textAlign: 'center',
  },
  voiceRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: rp(16),
  },
  voiceIcWrap: {
    width: rs(52), height: rs(52), borderRadius: rs(16),
    alignItems: 'center', justifyContent: 'center',
  },
  voiceTitle: {
    color: '#FFFFFF', fontSize: rf(14), fontFamily: F.bold,
  },
  voiceSub: {
    color: 'rgba(255,255,255,0.5)', fontSize: rf(12),
    fontFamily: F.regular, marginTop: rp(3),
  },

  /* Stats */
  statsRow: { flexDirection: 'row', gap: rp(10), marginBottom: rp(4) },
  statTile: {
    flex: 1, alignItems: 'center', paddingVertical: rp(16),
    borderRadius: rs(16), backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.07)',
  },
  statValue: {
    fontSize: rf(22), fontFamily: F.bold, letterSpacing: -0.5,
  },
  statLabel: {
    fontSize: rf(9.5), fontFamily: F.bold,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 1, marginTop: rp(3),
  },

  /* Reply context */
  replyCard: {
    flexDirection: 'row',
    padding: rp(14), borderRadius: rs(16),
    backgroundColor: '#111111',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
    marginBottom: rp(4),
  },
  replyBar: {
    width: rs(3), alignSelf: 'stretch',
    borderRadius: rs(2), backgroundColor: '#FF5C00',
  },
  replySender: {
    color: '#FF5C00', fontSize: rf(11.5),
    fontFamily: F.bold, letterSpacing: 0.4,
  },
  replyBody: {
    color: 'rgba(255,255,255,0.78)', fontSize: rf(13),
    fontFamily: F.regular, marginTop: rp(4), lineHeight: rf(18),
  },

  /* Timeline */
  tlRow: { flexDirection: 'row', paddingHorizontal: rp(16), paddingTop: rp(14) },
  tlLeft: { width: rs(26), alignItems: 'center' },
  tlDot: {
    width: rs(26), height: rs(26), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
    shadowOpacity: 0.5, shadowRadius: 8, shadowOffset: { width: 0, height: 0 },
    elevation: 6, zIndex: 2,
  },
  tlLine: {
    flex: 1, width: 2,
    backgroundColor: 'rgba(255,255,255,0.08)',
    marginVertical: rp(3),
  },
  tlRight: {
    flex: 1, paddingLeft: rp(14), paddingBottom: rp(14),
  },
  tlLabel: {
    fontSize: rf(9.5), fontFamily: F.bold,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 0.8,
  },
  tlValue: {
    fontSize: rf(13), fontFamily: F.semibold, marginTop: rp(2),
  },
  tlRelative: {
    fontSize: rf(11), fontFamily: F.regular,
    color: 'rgba(255,255,255,0.35)', marginTop: rp(1),
  },

  /* Participants */
  partyRow: {
    flexDirection: 'row', alignItems: 'center',
    padding: rp(14),
  },
  partyDivider: {
    height: 1, backgroundColor: 'rgba(255,255,255,0.06)',
    marginHorizontal: rp(14),
  },
  partyIcGrad: {
    width: rs(40), height: rs(40), borderRadius: rs(13),
    alignItems: 'center', justifyContent: 'center',
  },
  partyCaption: {
    fontSize: rf(9.5), fontFamily: F.bold,
    color: 'rgba(255,255,255,0.4)', letterSpacing: 0.8,
  },
  partyName: {
    fontSize: rf(14.5), fontFamily: F.bold,
    color: '#FFFFFF', marginTop: rp(2),
  },

  /* Technical */
  techRow: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: rp(14), paddingVertical: rp(13),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.05)',
    gap: rp(10),
  },
  techIc: {
    width: rs(32), height: rs(32), borderRadius: rs(10),
    alignItems: 'center', justifyContent: 'center',
    flexShrink: 0,
  },
  techLabel: {
    fontSize: rf(11.5), fontFamily: F.medium,
    color: 'rgba(255,255,255,0.5)', width: rs(100),
  },
  techValue: {
    flex: 1, fontSize: rf(12), fontFamily: F.semibold, color: '#FFFFFF',
  },
});
