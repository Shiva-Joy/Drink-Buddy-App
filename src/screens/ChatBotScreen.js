import React, { useState, useRef, useEffect } from 'react';
import {
  View, StyleSheet, TouchableOpacity, FlatList, TextInput,
  KeyboardAvoidingView, Platform, Animated, Easing,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Send, Sparkles, Bot, BookOpen, Zap } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { searchKnowledge, QUICK_QUESTIONS } from '../constants/drinkKnowledge';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

const SOURCE_LABELS = {
  knowledge_base: { label: 'Knowledge Base', color: '#FF9F43', icon: '📚' },
  ai: { label: 'AI Powered', color: '#3B82F6', icon: '🤖' },
  fallback: { label: 'Offline', color: 'rgba(255,255,255,0.4)', icon: '📖' },
  welcome: { label: '', color: 'transparent', icon: '' },
};

// ── Typing dots animation ──
function TypingDots() {
  const d1 = useRef(new Animated.Value(0)).current;
  const d2 = useRef(new Animated.Value(0)).current;
  const d3 = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    const make = (anim, delay) =>
      Animated.loop(
        Animated.sequence([
          Animated.delay(delay),
          Animated.timing(anim, { toValue: 1, duration: 300, useNativeDriver: true }),
          Animated.timing(anim, { toValue: 0, duration: 300, useNativeDriver: true }),
          Animated.delay(600 - delay),
        ])
      );
    const loops = [make(d1, 0), make(d2, 150), make(d3, 300)];
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, []);

  return (
    <View style={S.typingWrap}>
      <View style={S.botAvatar}><Text style={{ fontSize: rf(16) }}>🍷</Text></View>
      <View style={S.typingBubble}>
        {[d1, d2, d3].map((d, i) => (
          <Animated.View key={i} style={[S.typingDot, { opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }), transform: [{ scale: d.interpolate({ inputRange: [0, 1], outputRange: [0.8, 1.2] }) }] }]} />
        ))}
      </View>
    </View>
  );
}

// ── Message Bubble ──
function MessageBubble({ msg }) {
  const fromMe = msg.fromMe;
  const srcInfo = SOURCE_LABELS[msg.source] || SOURCE_LABELS.fallback;

  return (
    <View style={[S.msgRow, fromMe && S.msgRowMe]}>
      {!fromMe && <View style={S.botAvatar}><Text style={{ fontSize: rf(16) }}>🍷</Text></View>}
      <View style={{ maxWidth: wp(75) }}>
        <View style={[S.bubble, fromMe ? S.bubbleMe : S.bubbleBot]}>
          <Text color={fromMe ? '#FFFFFF' : '#F0F0F0'} fontSize={rf(14)} lineHeight={rf(21)} style={{ fontFamily: F.regular }}>
            {msg.text}
          </Text>
        </View>
        {/* Source badge + time */}
        <View style={[S.metaRow, fromMe && { justifyContent: 'flex-end' }]}>
          {!fromMe && msg.source !== 'welcome' && (
            <View style={S.sourceBadge}>
              <Text style={{ fontSize: rf(9) }}>{srcInfo.icon}</Text>
              <Text color={srcInfo.color} fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold }}>
                {srcInfo.label}
              </Text>
            </View>
          )}
          <Text color="rgba(255,255,255,0.3)" fontSize={rf(9)} style={{ fontFamily: F.regular }}>
            {msg.time}
          </Text>
        </View>
      </View>
    </View>
  );
}

// ═══════════════════════════════════════
export default function ChatBotScreen({ onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [conversationHistory, setConversationHistory] = useState([]);
  const scrollRef = useRef(null);
  const fadeIn = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(fadeIn, { toValue: 1, duration: 500, useNativeDriver: true }).start();
  }, []);

  const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const addMessage = (text, fromMe, source = 'user') => {
    const msg = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      text, fromMe, source,
      time: timeNow(),
    };
    setMessages(prev => [...prev, msg]);
    return msg;
  };

  const handleSend = async (overrideText) => {
    const text = (overrideText || input).trim();
    if (!text || isTyping) return;
    setInput('');

    // Add user message
    addMessage(text, true, 'user');
    setConversationHistory(prev => [...prev, { role: 'user', content: text }]);

    // 1. Try local knowledge base first
    const match = searchKnowledge(text);
    if (match) {
      // Small delay to feel natural
      setIsTyping(true);
      setTimeout(() => {
        addMessage(match.answer, false, 'knowledge_base');
        setConversationHistory(prev => [...prev, { role: 'assistant', content: match.answer }]);
        setIsTyping(false);
        setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
      }, 600 + Math.random() * 400);
      return;
    }

    // 2. No local match → call backend AI
    setIsTyping(true);
    try {
      const result = await api.askChatBot(text, conversationHistory);
      const answer = result?.answer || "I couldn't think of an answer. Try rephrasing!";
      const source = result?.source || 'fallback';
      addMessage(answer, false, source);
      setConversationHistory(prev => [...prev, { role: 'assistant', content: answer }]);
    } catch (err) {
      addMessage("Oops! Something went wrong. Try a simpler question about drinks, health, or safety.", false, 'fallback');
    } finally {
      setIsTyping(false);
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 100);
    }
  };

  // Auto scroll when new messages arrive
  useEffect(() => {
    if (messages.length > 0) {
      setTimeout(() => scrollRef.current?.scrollToEnd?.({ animated: true }), 150);
    }
  }, [messages.length]);

  const showWelcome = messages.length === 0;

  return (
    <View style={S.root}>
      <LinearGradient colors={['#1A1D29', '#13151E', '#0A0A0F']} style={StyleSheet.absoluteFill} />

      {/* Header */}
      <Animated.View style={[S.header, { opacity: fadeIn }]}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFFFFF" />
        </TouchableOpacity>
        <View style={S.headerAvatar}>
          <LinearGradient colors={['#FF9F43', '#FF6B35']} style={StyleSheet.absoluteFill} />
          <Sparkles size={rs(18)} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Text color="#FFFFFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>DrinkBot</Text>
          <Text color="rgba(255,255,255,0.45)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>Your drink advisor</Text>
        </View>
        <View style={S.headerBadge}>
          <View style={[S.statusDot, { backgroundColor: '#10B981' }]} />
          <Text color="#10B981" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold }}>Online</Text>
        </View>
      </Animated.View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        {/* Messages or Welcome */}
        {showWelcome ? (
          <Animated.View style={[S.welcomeWrap, { opacity: fadeIn }]}>
            <View style={S.welcomeIcon}>
              <LinearGradient colors={['rgba(255,159,67,0.2)', 'rgba(255,107,53,0.1)']} style={[StyleSheet.absoluteFill, { borderRadius: rs(40) }]} />
              <Text style={{ fontSize: rf(48) }}>🍷</Text>
            </View>
            <Text color="#FFFFFF" fontSize={rf(22)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(20) }}>
              Hey! I'm DrinkBot
            </Text>
            <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', paddingHorizontal: rp(30), lineHeight: rf(20) }}>
              Ask me anything about drinks, cocktails, health effects, safety tips, or BAC info.
            </Text>

            {/* Quick action chips */}
            <View style={S.chipsWrap}>
              <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: rp(10) }}>
                Try asking
              </Text>
              <View style={S.chipsList}>
                {QUICK_QUESTIONS.map((q, i) => (
                  <TouchableOpacity key={i} activeOpacity={0.7} onPress={() => handleSend(q)}>
                    <View style={S.chip}>
                      <Text color="#FF9F43" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>
                        {q}
                      </Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </Animated.View>
        ) : (
          <FlatList
            ref={scrollRef}
            data={messages}
            renderItem={({ item }) => <MessageBubble msg={item} />}
            keyExtractor={item => item.id}
            contentContainerStyle={S.msgList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={isTyping ? <TypingDots /> : null}
          />
        )}

        {/* Input bar */}
        <View style={S.inputBar}>
          <View style={S.inputWrap}>
            <TextInput
              style={S.inputField}
              value={input}
              onChangeText={setInput}
              placeholder="Ask about drinks, health, recipes..."
              placeholderTextColor="rgba(255,255,255,0.25)"
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              editable={!isTyping}
              multiline={false}
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleSend()}
            disabled={!input.trim() || isTyping}
            style={[S.sendBtn, { opacity: input.trim() && !isTyping ? 1 : 0.4 }]}
          >
            <Send size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F1118' },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: rp(12),
    paddingTop: safeTop + rp(10),
    paddingBottom: rp(14),
    paddingHorizontal: rp(16),
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  backBtn: {
    width: rs(42), height: rs(42), borderRadius: rs(13),
    backgroundColor: 'rgba(255,255,255,0.05)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerAvatar: {
    width: rs(40), height: rs(40), borderRadius: rs(20),
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  headerBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(16,185,129,0.1)',
    borderRadius: rs(8), paddingHorizontal: rp(8), paddingVertical: rp(4),
    borderWidth: 1, borderColor: 'rgba(16,185,129,0.2)',
  },
  statusDot: { width: rs(6), height: rs(6), borderRadius: rs(3) },

  // Welcome
  welcomeWrap: {
    flex: 1, justifyContent: 'center', alignItems: 'center', paddingHorizontal: rp(20),
  },
  welcomeIcon: {
    width: rs(96), height: rs(96), borderRadius: rs(48),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,159,67,0.2)',
    overflow: 'hidden',
  },
  chipsWrap: { marginTop: rp(32), alignItems: 'center', width: '100%' },
  chipsList: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), justifyContent: 'center', paddingHorizontal: rp(10) },
  chip: {
    backgroundColor: 'rgba(255,159,67,0.1)',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.25)',
    borderRadius: rs(16), paddingHorizontal: rp(14), paddingVertical: rp(8),
  },

  // Messages
  msgList: {
    paddingHorizontal: rp(16), paddingTop: rp(16), paddingBottom: rp(12),
  },
  msgRow: {
    flexDirection: 'row', marginBottom: rp(14), alignItems: 'flex-end', gap: rp(8),
  },
  msgRowMe: {
    flexDirection: 'row-reverse',
  },
  botAvatar: {
    width: rs(32), height: rs(32), borderRadius: rs(16),
    backgroundColor: 'rgba(255,159,67,0.12)',
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
  },
  bubble: {
    borderRadius: rs(18), paddingHorizontal: rp(14), paddingVertical: rp(10),
  },
  bubbleMe: {
    backgroundColor: '#FF9F43',
    borderBottomRightRadius: rs(6),
  },
  bubbleBot: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderBottomLeftRadius: rs(6),
  },
  metaRow: {
    flexDirection: 'row', alignItems: 'center', gap: rp(8),
    marginTop: rp(4), paddingHorizontal: rp(4),
  },
  sourceBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
  },

  // Typing indicator
  typingWrap: {
    flexDirection: 'row', alignItems: 'flex-end', gap: rp(8),
    marginBottom: rp(14),
  },
  typingBubble: {
    flexDirection: 'row', gap: rp(5),
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: rs(18), borderBottomLeftRadius: rs(6),
    paddingHorizontal: rp(16), paddingVertical: rp(12),
  },
  typingDot: {
    width: rs(8), height: rs(8), borderRadius: rs(4),
    backgroundColor: '#FF9F43',
  },

  // Input bar
  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    paddingHorizontal: rp(16), paddingTop: rp(10),
    paddingBottom: safeBottom + rp(10),
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.04)',
  },
  inputWrap: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: rs(24), borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(16), height: rs(48), justifyContent: 'center',
  },
  inputField: {
    color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, padding: 0,
  },
  sendBtn: {
    width: rs(46), height: rs(46), borderRadius: rs(23),
    backgroundColor: '#FF9F43', alignItems: 'center', justifyContent: 'center',
    shadowColor: '#FF9F43', shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3, shadowRadius: 8, elevation: 6,
  },
});
