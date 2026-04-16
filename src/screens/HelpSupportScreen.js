import React, { useState } from 'react';
import { TouchableOpacity, Platform, View, StyleSheet, Linking, ScrollView } from 'react-native';
import { Text } from 'tamagui';
import {
  ArrowLeft, HelpCircle, MessageCircle, Mail, Phone,
  ChevronDown, ChevronUp, ExternalLink, Star, Heart,
  BookOpen, Zap, Wine, Shield, Users, AlertTriangle,
  Send, Globe,
} from '@tamagui/lucide-icons';

import { useToast } from '../components/Toast';
import { rs, rf, rp, wp, hp, safeTop, safeBottom } from '../utils/responsive';
import { F } from '../utils/fonts';
import { colors } from '../theme/responsive';

const FAQS = [
  {
    q: 'How do I start a drinking session?',
    a: 'Go to the Home screen, tap the floating "+" button at the bottom, select your drink type and brand, then tap "Start Session". You can track your drinks using the counter.',
    icon: Wine, color: '#C084FC',
  },
  {
    q: 'How do I add friends?',
    a: 'Go to the Chat tab, tap "Add Friend" at the top, search for users by name or email, then send a friend request. Once accepted, you can chat and share sessions.',
    icon: Users, color: '#3B82F6',
  },
  {
    q: 'Are my messages encrypted?',
    a: 'Yes! All messages in Drink Buddy are end-to-end encrypted. Only you and the person you are chatting with can read them.',
    icon: Shield, color: '#C084FC',
  },
  {
    q: 'How do I share my location in chat?',
    a: 'In a chat, tap the paperclip icon, then select "Location". You can share your current location or live location for 15 minutes.',
    icon: Globe, color: '#C084FC',
  },
  {
    q: 'How do stories work?',
    a: 'Tap "Add Story" on the Home screen to share photos or short videos (max 15 seconds). Stories disappear after 24 hours. Friends can view and react to your stories.',
    icon: Zap, color: '#C084FC',
  },
  {
    q: 'Can I delete my account?',
    a: 'Yes. Go to Profile > Privacy & Security > Danger Zone > Delete Account. This action is permanent and will delete all your data, messages, and session history.',
    icon: AlertTriangle, color: '#ef4444',
  },
  {
    q: 'How do I change my profile photo?',
    a: 'Go to Profile, tap the Settings icon (top right), then tap your profile photo to change it. You can also update it from chat by tapping the header and editing your info.',
    icon: Star, color: '#C084FC',
  },
  {
    q: 'What are achievements?',
    a: 'Achievements are badges you earn by completing activities like tasting new drinks, making friends, and maintaining streaks. View them from the Home screen Achievements card.',
    icon: Heart, color: '#EF4444',
  },
];

function FAQItem({ item, isOpen, onToggle }) {
  return (
    <TouchableOpacity activeOpacity={0.7} onPress={onToggle}>
      <View style={[S.faqItem, isOpen && S.faqItemOpen]}>
        {/* Colored left accent bar when open */}
        {isOpen && (
          <View style={[S.faqAccent, { backgroundColor: item.color }]} />
        )}
        <View style={[S.faqHeader, isOpen && { paddingLeft: rp(20) }]}>
          <View style={[S.faqIcon, { backgroundColor: `${item.color}15` }]}>
            <item.icon size={rs(17)} color={item.color} />
          </View>
          <Text
            color="#2E2248"
            fontSize={rf(14)}
            fontWeight="600"
            style={{ fontFamily: F.semibold, flex: 1, lineHeight: rf(21) }}
          >
            {item.q}
          </Text>
          <View style={[S.chevronCircle, isOpen && { backgroundColor: `${item.color}12` }]}>
            {isOpen
              ? <ChevronUp size={rs(14)} color={item.color} />
              : <ChevronDown size={rs(14)} color="#C4C9D4" />
            }
          </View>
        </View>
        {isOpen && (
          <View style={S.faqAnswer}>
            <Text
              color="#6B7280"
              fontSize={rf(13)}
              fontWeight="400"
              style={{ fontFamily: F.regular, lineHeight: rf(21) }}
            >
              {item.a}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

export default function HelpSupportScreen({ onBack }) {
  const { showToast } = useToast();
  const [openFaq, setOpenFaq] = useState(null);

  const toggleFaq = (idx) => setOpenFaq(openFaq === idx ? null : idx);

  return (
    <View style={S.root}>
      <View style={S.root}>
        {/* ── Header ── */}
        <View style={S.header}>
        <TouchableOpacity onPress={onBack} activeOpacity={0.6} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#2E2248" />
        </TouchableOpacity>
        <Text
          color="#2E2248"
          fontSize={rf(20)}
          fontWeight="700"
          style={{ fontFamily: F.bold, flex: 1, textAlign: 'center' }}
        >
          Help & Support
        </Text>
        <View style={{ width: rs(40) }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: rp(18), paddingTop: rp(20), paddingBottom: rp(50) }}
      >
        {/* ── Help Hero Banner ── */}
        <View style={S.heroBanner}>
          <View style={S.heroBannerInner}>
            {/* Decorative circle accents */}
            <View style={S.heroCircle1} />
            <View style={S.heroCircle2} />
            <View style={S.heroIconOuter}>
              <View style={S.heroIconInner}>
                <HelpCircle size={rs(30)} color="#FFFFFF" />
              </View>
            </View>
            <Text
              color="#FFFFFF"
              fontSize={rf(22)}
              fontWeight="700"
              style={{ fontFamily: F.bold, marginTop: rp(16), textAlign: 'center' }}
            >
              How can we help?
            </Text>
            <Text
              color="rgba(255,255,255,0.8)"
              fontSize={rf(13)}
              fontWeight="400"
              style={{
                fontFamily: F.regular,
                textAlign: 'center',
                marginTop: rp(6),
                lineHeight: rf(20),
                maxWidth: wp(70),
              }}
            >
              Browse FAQs below or reach out to our support team anytime.
            </Text>
          </View>
        </View>

        {/* ── FAQs ── */}
        <View style={S.sectionHeader}>
          <View style={S.sectionDot} />
          <Text style={S.sectionTitle}>FREQUENTLY ASKED</Text>
        </View>
        <View style={S.faqCard}>
          {FAQS.map((faq, idx) => (
            <FAQItem
              key={idx}
              item={faq}
              isOpen={openFaq === idx}
              onToggle={() => toggleFaq(idx)}
            />
          ))}
        </View>

        {/* ── Contact ── */}
        <View style={S.sectionHeader}>
          <View style={[S.sectionDot, { backgroundColor: '#3B82F6' }]} />
          <Text style={S.sectionTitle}>CONTACT US</Text>
        </View>
        <View style={S.contactCard}>
          <TouchableOpacity activeOpacity={0.6} onPress={() => { Linking.openURL('mailto:support@winewizard.app').catch(() => {}); showToast('Opening email...', 'info'); }}>
            <View style={S.contactRow}>
              <View style={[S.contactIconCircle, { backgroundColor: 'rgba(192,132,252,0.12)' }]}>
                <Mail size={rs(19)} color="#C084FC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text color="#2E2248" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                  Email Support
                </Text>
                <Text color="#9CA3AF" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                  support@winewizard.app
                </Text>
              </View>
              <View style={S.contactArrow}>
                <ExternalLink size={rs(13)} color="#C4C9D4" />
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.6} onPress={() => showToast('Live chat coming soon!', 'info')}>
            <View style={S.contactRow}>
              <View style={[S.contactIconCircle, { backgroundColor: 'rgba(34,197,94,0.12)' }]}>
                <MessageCircle size={rs(19)} color="#C084FC" />
              </View>
              <View style={{ flex: 1 }}>
                <Text color="#2E2248" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                  Live Chat
                </Text>
                <Text color="#9CA3AF" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                  Chat with our team
                </Text>
              </View>
              <View style={S.contactArrow}>
                <ExternalLink size={rs(13)} color="#C4C9D4" />
              </View>
            </View>
          </TouchableOpacity>

          <TouchableOpacity activeOpacity={0.6} onPress={() => { Linking.openURL('tel:+18009463949').catch(() => {}); showToast('Opening dialer...', 'info'); }}>
            <View style={[S.contactRow, { borderBottomWidth: 0 }]}>
              <View style={[S.contactIconCircle, { backgroundColor: 'rgba(59,130,246,0.12)' }]}>
                <Phone size={rs(19)} color="#3B82F6" />
              </View>
              <View style={{ flex: 1 }}>
                <Text color="#2E2248" fontSize={rf(14)} fontWeight="600" style={{ fontFamily: F.semibold }}>
                  Call Us
                </Text>
                <Text color="#9CA3AF" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                  +1 (800) WINE-WIZ
                </Text>
              </View>
              <View style={S.contactArrow}>
                <ExternalLink size={rs(13)} color="#C4C9D4" />
              </View>
            </View>
          </TouchableOpacity>
        </View>

        {/* ── Rate Us ── */}
        <TouchableOpacity activeOpacity={0.6} onPress={() => showToast('Thanks for your love!', 'success')}>
          <View style={S.rateCard}>
            <View style={S.rateStarCircle}>
              <Star size={rs(22)} color="#C084FC" fill="#C084FC" />
            </View>
            <View style={{ flex: 1, marginLeft: rp(14) }}>
              <Text color="#2E2248" fontSize={rf(15)} fontWeight="700" style={{ fontFamily: F.bold }}>
                Rate Drink Buddy
              </Text>
              <Text color="#92800E" fontSize={rf(12)} fontWeight="400" style={{ fontFamily: F.regular, marginTop: rp(2) }}>
                Love the app? Leave us a review!
              </Text>
            </View>
            <ChevronDown size={rs(14)} color="#D4A017" style={{ transform: [{ rotate: '-90deg' }] }} />
          </View>
        </TouchableOpacity>

        <Text
          color="#C4C9D4"
          fontSize={rf(11)}
          textAlign="center"
          marginTop={rp(24)}
          fontWeight="400"
          style={{ fontFamily: F.regular, letterSpacing: 0.5 }}
        >
          Drink Buddy v1.0.0
        </Text>
      </ScrollView>
      </View>
    </View>
  );
}

const S = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg.primary,
    paddingTop: safeTop,
  },
  header: {
    height: rs(58),
    paddingHorizontal: rp(18),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(1) ,
    backdropFilter: 'blur(20px)',
  },
    shadowOpacity: 0.03,
    shadowRadius: rs(4),
    elevation: 8,
  },
  backBtn: {
    width: rs(40),
    height: rs(46),
    borderRadius: rs(18),
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Hero Banner ── */
  heroBanner: {
    borderRadius: rs(20),
    overflow: 'hidden',
    marginBottom: rp(24),
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(6) },
    shadowOpacity: 0.25,
    shadowRadius: rs(16),
    elevation: 8,
  },
  heroBannerInner: {
    backgroundColor: '#C084FC',
    paddingVertical: rp(32),
    paddingHorizontal: rp(24),
    alignItems: 'center',
    position: 'relative',
    overflow: 'hidden',
  },
  heroCircle1: {
    position: 'absolute',
    top: rs(-20),
    right: rs(-20),
    width: rs(100),
    height: rs(100),
    borderRadius: rs(50),
    backgroundColor: 'rgba(40,30,60,0.7)',
  },
  heroCircle2: {
    position: 'absolute',
    bottom: rs(-30),
    left: rs(-15),
    width: rs(80),
    height: rs(80),
    borderRadius: rs(40),
    backgroundColor: 'rgba(40,30,60,0.7)',
  },
  heroIconOuter: {
    width: rs(64),
    height: rs(64),
    borderRadius: rs(32),
    backgroundColor: 'rgba(40,30,60,0.8)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIconInner: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Section Header ── */
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: rp(14),
    paddingHorizontal: rp(4),
    backdropFilter: 'blur(20px)',
  },
  sectionDot: {
    width: rs(6),
    height: rs(6),
    borderRadius: rs(3),
    backgroundColor: '#C084FC',
    marginRight: rp(8),
  },
  sectionTitle: {
    fontSize: rf(11),
    fontWeight: '700',
    color: '#9CA3AF',
    letterSpacing: 1.2,
    textTransform: 'uppercase',
    fontFamily: F.semibold,
  },

  /* ── FAQ Card ── */
  faqCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rs(18),
    marginBottom: rp(24),
    overflow: 'hidden',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.35,
    shadowRadius: rs(12),
    elevation: 6,
  },

  /* ── FAQ Item ── */
  faqItem: {
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
    position: 'relative',
    overflow: 'hidden',
  },
  faqItemOpen: {
    backgroundColor: '#FAFBFD',
  },
  faqAccent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: rs(3),
    borderTopLeftRadius: rs(2),
    borderBottomLeftRadius: rs(2),
  },
  faqHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(15),
    paddingHorizontal: rp(20),
    gap: rp(12),
    backdropFilter: 'blur(20px)',
  },
  faqIcon: {
    width: rs(38),
    height: rs(50),
    borderRadius: rs(20),
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevronCircle: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(18),
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  faqAnswer: {
    paddingHorizontal: rp(20),
    paddingBottom: rp(16),
    paddingLeft: rp(66),
  },

  /* ── Contact Card ── */
  contactCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: rs(18),
    marginBottom: rp(24),
    overflow: 'hidden',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.35,
    shadowRadius: rs(12),
    elevation: 6,
  },
  contactRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: rp(16),
    paddingHorizontal: rp(18),
    gap: rp(14),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.04)',
  },
  contactIconCircle: {
    width: rs(44),
    height: rs(50),
    borderRadius: rs(22),
    alignItems: 'center',
    justifyContent: 'center',
  },
  contactArrow: {
    width: rs(28),
    height: rs(28),
    borderRadius: rs(18),
    backgroundColor: '#F5F6F8',
    alignItems: 'center',
    justifyContent: 'center',
  },

  /* ── Rate Card ── */
  rateCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFBEB',
    borderRadius: rs(18),
    padding: rp(18),
    borderWidth: 1,
    borderColor: 'rgba(192,132,252,0.15)',
    shadowColor: '#C084FC',
    shadowOffset: { width: 0, height: rs(3) },
    shadowOpacity: 0.1,
    shadowRadius: rs(10),
    elevation: 6,
  },
  rateStarCircle: {
    width: rs(48),
    height: rs(48),
    borderRadius: rs(24),
    backgroundColor: 'rgba(192,132,252,0.12)',
    alignItems: 'center',
    justifyContent: 'center',
  },
});
