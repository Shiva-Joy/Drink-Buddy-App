import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, StyleSheet, TouchableOpacity, FlatList, TextInput,
  KeyboardAvoidingView, Platform, Animated, Easing, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Send, Sparkles, Trash2 } from '@tamagui/lucide-icons';
import { LinearGradient } from 'expo-linear-gradient';

import api from '../services/api';
import { searchKnowledge, QUICK_QUESTIONS } from '../constants/drinkKnowledge';
import { F } from '../utils/fonts';
import { rs, rf, rp, wp, safeTop, safeBottom } from '../utils/responsive';

const SOURCE_CONFIG = {
  knowledge_base: { label: 'Instant Answer', color: '#10B981', icon: '📚' },
  ai: { label: 'AI Powered', color: '#3B82F6', icon: '🧠' },
  fallback: { label: 'Quick Reply', color: '#F59E0B', icon: '💡' },
};

// ── Typing indicator ──
function TypingDots() {
  const dots = [useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current, useRef(new Animated.Value(0)).current];
  useEffect(() => {
    const loops = dots.map((d, i) =>
      Animated.loop(Animated.sequence([
        Animated.delay(i * 200),
        Animated.timing(d, { toValue: 1, duration: 350, useNativeDriver: true }),
        Animated.timing(d, { toValue: 0, duration: 350, useNativeDriver: true }),
        Animated.delay(400),
      ]))
    );
    loops.forEach(l => l.start());
    return () => loops.forEach(l => l.stop());
  }, []);

  return (
    <View style={S.typingRow}>
      <View style={S.botBubbleAvatar}><Text style={{ fontSize: rf(14) }}>🤖</Text></View>
      <View style={S.typingBubble}>
        {dots.map((d, i) => (
          <Animated.View key={i} style={[S.typingDot, {
            opacity: d.interpolate({ inputRange: [0, 1], outputRange: [0.3, 1] }),
            transform: [{ translateY: d.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
          }]} />
        ))}
      </View>
    </View>
  );
}

// ── Single message bubble ──
function Bubble({ msg }) {
  const me = msg.fromMe;
  const src = SOURCE_CONFIG[msg.source];
  const fadeIn = useRef(new Animated.Value(0)).current;
  const slideIn = useRef(new Animated.Value(me ? 20 : -20)).current;

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeIn, { toValue: 1, duration: 300, useNativeDriver: true }),
      Animated.spring(slideIn, { toValue: 0, tension: 80, friction: 10, useNativeDriver: true }),
    ]).start();
  }, []);

  return (
    <Animated.View style={[S.msgRow, me && S.msgRowMe, { opacity: fadeIn, transform: [{ translateX: slideIn }] }]}>
      {!me && <View style={S.botBubbleAvatar}><Text style={{ fontSize: rf(14) }}>🤖</Text></View>}
      <View style={{ maxWidth: wp(78) }}>
        <View style={[S.bubble, me ? S.bubbleMe : S.bubbleBot]}>
          <Text color={me ? '#FFFFFF' : '#EEEEEE'} fontSize={rf(14)} lineHeight={rf(22)} style={{ fontFamily: F.regular }}>
            {msg.text}
          </Text>
        </View>
        <View style={[S.metaRow, me && { justifyContent: 'flex-end' }]}>
          {!me && src && (
            <View style={[S.srcBadge, { backgroundColor: `${src.color}15`, borderColor: `${src.color}30` }]}>
              <Text style={{ fontSize: rf(8) }}>{src.icon}</Text>
              <Text color={src.color} fontSize={rf(9)} fontWeight="700" style={{ fontFamily: F.semibold }}>{src.label}</Text>
            </View>
          )}
          <Text color="rgba(255,255,255,0.25)" fontSize={rf(9)} style={{ fontFamily: F.regular }}>{msg.time}</Text>
        </View>
      </View>
    </Animated.View>
  );
}

// ═══════════════════════════════════════
export default function ChatBotScreen({ onBack }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);
  const [history, setHistory] = useState([]); // conversation turns for AI context
  const listRef = useRef(null);
  const inputRef = useRef(null);

  const timeNow = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const pushMsg = useCallback((text, fromMe, source = 'user') => {
    const msg = {
      id: `${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      text, fromMe, source, time: timeNow(),
    };
    setMessages(prev => [...prev, msg]);
    return msg;
  }, []);

  const scrollToEnd = useCallback(() => {
    setTimeout(() => listRef.current?.scrollToEnd?.({ animated: true }), 120);
  }, []);

  // ── Send handler ──
  const handleSend = useCallback(async (overrideText) => {
    const text = (overrideText || input).trim();
    if (!text || typing) return;
    setInput('');

    // 1) Show user message immediately
    pushMsg(text, true, 'user');
    setHistory(prev => [...prev, { role: 'user', content: text }]);
    scrollToEnd();

    // 2) Try local knowledge base FIRST (instant, free, offline)
    const match = searchKnowledge(text);
    if (match) {
      setTyping(true);
      scrollToEnd();
      // Natural delay (feels like the bot is "reading" the question)
      await new Promise(r => setTimeout(r, 500 + Math.random() * 500));
      pushMsg(match.answer, false, 'knowledge_base');
      setHistory(prev => [...prev, { role: 'assistant', content: match.answer }]);
      setTyping(false);
      scrollToEnd();
      return;
    }

    // 3) No local match → call backend (OpenAI or smart fallback)
    setTyping(true);
    scrollToEnd();

    // Smart local fallback — used when API is unavailable or errors
    const localFallback = (userText) => {
      const lower = userText.toLowerCase();
      if (/^(hi|hey|hello|yo|sup)/i.test(lower))
        return "Hey there! 👋 I'm DrinkBot. Ask me about drinks, cocktails, health, safety, or the app!";
      if (/thank|thx/i.test(lower))
        return "You're welcome! 😊 Anything else I can help with?";
      if (/bye|goodbye|later/i.test(lower))
        return "See you later! 👋 Stay safe and drink responsibly. Cheers! 🥂";
      if (/ok|okay|done|got|sure|fine|nice|cool|great|awesome/i.test(lower))
        return "Great! 👍 Let me know if you have any other questions about drinks, health, or the app!";
      if (/yes|yeah|yep|yup/i.test(lower))
        return "Awesome! 🎉 Need anything else? I'm here to help!";
      if (/no|nope|nah|nothing/i.test(lower))
        return "No problem! 😊 I'm here whenever you need me. Just ask anytime!";
      if (/drunk|wasted|tipsy/i.test(lower))
        return "Take it easy! 🛑 Stop drinking, have water, eat something, and DON'T drive. Call a cab or friend. Stay safe! ❤️";
      if (/help|what.*can|feature/i.test(lower))
        return "I can help with:\n\n🍷 Drink types & cocktail recipes\n💪 Health effects & BAC info\n🛡️ Safety tips\n📱 App features\n💬 General conversation\n\nJust ask anything!";
      if (/recipe|make|mix|cocktail/i.test(lower))
        return "I know recipes for Martini, Margarita, Old Fashioned, Mojito, Cosmopolitan and more! Try asking 'How do I make a Martini?' for step-by-step instructions 🍸";
      if (/session|friend|room|call|profile|story|chat/i.test(lower))
        return "Great app question! 📱 Try being more specific, like 'How do I start a session?' or 'How do I add friends?' and I'll give you step-by-step instructions!";
      return "I'm not sure about that one 🤔 But I can help with:\n\n🍷 Drink types & recipes\n💪 Health & safety tips\n📱 How to use the app\n💬 Casual chat\n\nTry asking something specific!";
    };

    try {
      const result = await api.askChatBot(text, history);
      const answer = result?.answer;
      const source = result?.source || 'fallback';

      if (answer && answer.length > 10 && !answer.includes('ran into an issue')) {
        pushMsg(answer, false, source);
        setHistory(prev => [...prev, { role: 'assistant', content: answer }]);
      } else {
        // API returned but with a weak/error answer → use local fallback
        const fb = localFallback(text);
        pushMsg(fb, false, 'knowledge_base');
        setHistory(prev => [...prev, { role: 'assistant', content: fb }]);
      }
    } catch (err) {
      // API completely failed → use smart local fallback (never show a scary error)
      const fb = localFallback(text);
      pushMsg(fb, false, 'knowledge_base');
      setHistory(prev => [...prev, { role: 'assistant', content: fb }]);
    } finally {
      setTyping(false);
      scrollToEnd();
    }
  }, [input, typing, history, pushMsg, scrollToEnd]);

  const clearChat = () => {
    setMessages([]);
    setHistory([]);
  };

  const showWelcome = messages.length === 0 && !typing;

  return (
    <View style={S.root}>
      <LinearGradient colors={['#1A1D29', '#13151E', '#0A0A0F']} style={StyleSheet.absoluteFill} />

      {/* ─── Header ─── */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFF" />
        </TouchableOpacity>
        <View style={S.headerAvatarWrap}>
          <LinearGradient colors={['#FF9F43', '#FF6B35']} style={[StyleSheet.absoluteFill, { borderRadius: rs(20) }]} />
          <Text style={{ fontSize: rf(20) }}>🤖</Text>
        </View>
        <View style={{ flex: 1 }}>
          <Text color="#FFF" fontSize={rf(17)} fontWeight="800" style={{ fontFamily: F.bold }}>DrinkBot AI</Text>
          <Text color="rgba(255,255,255,0.4)" fontSize={rf(11)} style={{ fontFamily: F.regular }}>55+ answers · AI powered</Text>
        </View>
        {messages.length > 0 && (
          <TouchableOpacity activeOpacity={0.7} onPress={clearChat} style={S.clearBtn}>
            <Trash2 size={rs(16)} color="rgba(255,255,255,0.5)" />
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        {showWelcome ? (
          /* ─── WELCOME STATE ─── */
          <ScrollView contentContainerStyle={S.welcomeScroll} showsVerticalScrollIndicator={false}>
            <View style={S.welcomeCenter}>
              {/* Big avatar */}
              <View style={S.welcomeAvatar}>
                <LinearGradient colors={['rgba(255,159,67,0.2)', 'rgba(255,107,53,0.08)']} style={[StyleSheet.absoluteFill, { borderRadius: rs(50) }]} />
                <Text style={{ fontSize: rf(56) }}>🤖</Text>
              </View>

              <Text color="#FFF" fontSize={rf(24)} fontWeight="900" style={{ fontFamily: F.bold, marginTop: rp(20) }}>Hey! I'm DrinkBot</Text>
              <Text color="rgba(255,255,255,0.5)" fontSize={rf(13)} style={{ fontFamily: F.regular, marginTop: rp(8), textAlign: 'center', lineHeight: rf(20), paddingHorizontal: rp(20) }}>
                Ask me anything about drinks, health, cocktails, safety tips, or the Drink Buddy app. I have 55+ instant answers + AI backup!
              </Text>

              {/* Category badges */}
              <View style={S.catRow}>
                {[
                  { emoji: '🍷', label: 'Drinks' },
                  { emoji: '💪', label: 'Health' },
                  { emoji: '🍸', label: 'Recipes' },
                  { emoji: '📱', label: 'App Help' },
                  { emoji: '🛡️', label: 'Safety' },
                  { emoji: '💬', label: 'Chat' },
                ].map((c, i) => (
                  <View key={i} style={S.catBadge}>
                    <Text style={{ fontSize: rf(16) }}>{c.emoji}</Text>
                    <Text color="rgba(255,255,255,0.6)" fontSize={rf(10)} fontWeight="600" style={{ fontFamily: F.medium }}>{c.label}</Text>
                  </View>
                ))}
              </View>

              {/* Quick chips */}
              <Text color="rgba(255,255,255,0.3)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, textTransform: 'uppercase', marginTop: rp(24), marginBottom: rp(10) }}>
                Quick questions
              </Text>
              <View style={S.chipsList}>
                {QUICK_QUESTIONS.map((q, i) => (
                  <TouchableOpacity key={i} activeOpacity={0.8} onPress={() => handleSend(q)}>
                    <View style={S.chip}>
                      <Text color="#FF9F43" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>{q}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </ScrollView>
        ) : (
          /* ─── MESSAGE LIST ─── */
          <FlatList
            ref={listRef}
            data={messages}
            renderItem={({ item }) => <Bubble msg={item} />}
            keyExtractor={item => item.id}
            contentContainerStyle={S.msgList}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            ListFooterComponent={typing ? <TypingDots /> : null}
            onContentSizeChange={scrollToEnd}
          />
        )}

        {/* ─── INPUT BAR ─── */}
        <View style={S.inputBar}>
          <View style={S.inputWrap}>
            <TextInput
              ref={inputRef}
              style={S.inputField}
              value={input}
              onChangeText={setInput}
              placeholder="Ask me anything..."
              placeholderTextColor="rgba(255,255,255,0.25)"
              onSubmitEditing={() => handleSend()}
              returnKeyType="send"
              editable={!typing}
              multiline={false}
              selectionColor="#FF9F43"
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleSend()}
            disabled={!input.trim() || typing}
            style={[S.sendBtn, { opacity: input.trim() && !typing ? 1 : 0.35 }]}
          >
            <LinearGradient colors={['#FF9F43', '#FF6B35']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
            <Send size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#0F1118' },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12),
    paddingTop: safeTop + rp(10), paddingBottom: rp(14), paddingHorizontal: rp(16),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  backBtn: {
    width: rs(42), height: rs(42), borderRadius: rs(13),
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  headerAvatarWrap: {
    width: rs(40), height: rs(40), borderRadius: rs(20),
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
  clearBtn: {
    width: rs(36), height: rs(36), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },

  // Welcome
  welcomeScroll: { flexGrow: 1, justifyContent: 'center', paddingBottom: rp(20) },
  welcomeCenter: { alignItems: 'center', paddingHorizontal: rp(20) },
  welcomeAvatar: {
    width: rs(100), height: rs(100), borderRadius: rs(50),
    alignItems: 'center', justifyContent: 'center',
    borderWidth: 2, borderColor: 'rgba(255,159,67,0.25)', overflow: 'hidden',
  },
  catRow: {
    flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), justifyContent: 'center', marginTop: rp(20),
  },
  catBadge: {
    alignItems: 'center', gap: rp(4),
    backgroundColor: 'rgba(255,255,255,0.03)', borderRadius: rs(12),
    paddingHorizontal: rp(12), paddingVertical: rp(8),
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
  },
  chipsList: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), justifyContent: 'center', paddingHorizontal: rp(10) },
  chip: {
    backgroundColor: 'rgba(255,159,67,0.08)', borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
    borderRadius: rs(18), paddingHorizontal: rp(14), paddingVertical: rp(8),
  },

  // Messages
  msgList: { paddingHorizontal: rp(14), paddingTop: rp(14), paddingBottom: rp(8) },
  msgRow: { flexDirection: 'row', marginBottom: rp(12), alignItems: 'flex-end', gap: rp(8) },
  msgRowMe: { flexDirection: 'row-reverse' },
  botBubbleAvatar: {
    width: rs(30), height: rs(30), borderRadius: rs(15),
    backgroundColor: 'rgba(255,159,67,0.12)', borderWidth: 1, borderColor: 'rgba(255,159,67,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  bubble: { borderRadius: rs(18), paddingHorizontal: rp(14), paddingVertical: rp(10) },
  bubbleMe: { backgroundColor: '#FF9F43', borderBottomRightRadius: rs(6) },
  bubbleBot: {
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderBottomLeftRadius: rs(6),
  },
  metaRow: { flexDirection: 'row', alignItems: 'center', gap: rp(8), marginTop: rp(4), paddingHorizontal: rp(4) },
  srcBadge: {
    flexDirection: 'row', alignItems: 'center', gap: rp(3),
    paddingHorizontal: rp(6), paddingVertical: rp(2),
    borderRadius: rs(6), borderWidth: 1,
  },

  // Typing
  typingRow: { flexDirection: 'row', alignItems: 'flex-end', gap: rp(8), marginBottom: rp(12) },
  typingBubble: {
    flexDirection: 'row', gap: rp(5),
    backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    borderRadius: rs(18), borderBottomLeftRadius: rs(6),
    paddingHorizontal: rp(16), paddingVertical: rp(14),
  },
  typingDot: { width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: '#FF9F43' },

  // Input
  inputBar: {
    flexDirection: 'row', alignItems: 'center', gap: rp(10),
    paddingHorizontal: rp(14), paddingTop: rp(10), paddingBottom: safeBottom + rp(10),
    borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.04)',
  },
  inputWrap: {
    flex: 1, backgroundColor: 'rgba(255,255,255,0.05)',
    borderRadius: rs(24), borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    paddingHorizontal: rp(16), height: rs(48), justifyContent: 'center',
  },
  inputField: { color: '#FFFFFF', fontSize: rf(14), fontFamily: F.regular, padding: 0 },
  sendBtn: {
    width: rs(48), height: rs(48), borderRadius: rs(24),
    alignItems: 'center', justifyContent: 'center', overflow: 'hidden',
  },
});
