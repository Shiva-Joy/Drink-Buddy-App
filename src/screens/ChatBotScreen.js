import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
  View, StyleSheet, TouchableOpacity, FlatList, TextInput,
  KeyboardAvoidingView, Platform, Animated, Easing, ScrollView,
} from 'react-native';
import { Text, Spinner } from 'tamagui';
import { ArrowLeft, Send, Trash2 } from '@tamagui/lucide-icons';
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

    // Smart local fallback — used when API is unavailable or errors.
    // Handles typos, casual chat, and always gives a useful response.
    const localFallback = (userText) => {
      const lower = userText.toLowerCase().trim();
      // Greetings
      if (/^(hi+|hey+|hello+|yo+|sup|howdy|hola)/i.test(lower))
        return "Hey there! 👋 I'm DrinkBot, your drink advisor. Ask me about cocktails, health tips, safety, or the Drink Buddy app!";
      // Thanks
      if (/thank|thx|thnx|appreciate/i.test(lower))
        return "You're welcome! 😊 Happy to help. Ask me anything else anytime!";
      // Bye
      if (/bye|goodbye|later|cya|see ya/i.test(lower))
        return "See you later! 👋 Stay safe and drink responsibly. Cheers! 🥂";
      // Confirmations
      if (/^(ok+|okay|done|got|sure|fine|nice|cool|great|awesome|perfect|alright|right)\b/i.test(lower))
        return "Great! 👍 Ask me anything else — drinks, recipes, health, or app help!";
      // Yes
      if (/^(yes|yeah|yep|yup|yea|correct)\b/i.test(lower))
        return "Awesome! 🎉 What else would you like to know?";
      // No
      if (/^(no+|nope|nah|nothing|never)\b/i.test(lower))
        return "No worries! 😊 I'm here whenever you need me.";
      // Name questions
      if (/your.*name|who.*are|about.*you|introduce/i.test(lower))
        return "I'm DrinkBot! 🤖 Your AI drink advisor inside Drink Buddy. I know about cocktail recipes, health effects, safety tips, and all the app features. Ask me anything!";
      // Relationship / personal
      if (/girlfriend|boyfriend|relationship|breakup|cheat|dating|crush|love|wife|husband|partner|ex\b/i.test(lower))
        return "I hear you 💙 Relationships can be tough. I'm a drink advisor so I can't give relationship advice, but I can tell you: drinking to cope isn't healthy. Talk to someone you trust. You deserve real support! ❤️";
      // Emotional
      if (/lonely|alone|stressed|anxiety|angry|mad|frustrated|worried/i.test(lower))
        return "I can feel that you're going through something 💙 While I'm best at drink advice, I want you to know: alcohol isn't a healthy coping mechanism. Talk to a friend or professional. You're stronger than you think! 💪";
      // Random topics (weather, food, music)
      if (/weather|rain|sunny|cold|hot\b/i.test(lower))
        return "Great weather chat! ☀️ I'm more of a drink expert 😄 Cold day? Try a hot toddy. Hot day? Frozen margarita. What sounds good?";
      if (/food|eat|hungry|dinner|lunch/i.test(lower))
        return "Food + drinks = 🤝\n🍷 Wine → cheese, steak\n🍺 Beer → pizza, burgers\n🥃 Whiskey → chocolate\n\nAlways eat before drinking!";
      if (/music|song|playlist/i.test(lower))
        return "Music + drinks = perfect! 🎵 Wine → jazz. Beer → rock. Cocktails → lounge. Shots → EDM. What's your vibe?";
      // My name
      if (/my.*name|call.*me|i.*am/i.test(lower))
        return "Nice to meet you! 😊 I'm DrinkBot. How can I help you today? Ask me about drinks, recipes, or the app!";
      // Age
      if (/how.*old|your.*age/i.test(lower))
        return "I'm as old as the latest app update! 😄 But I know thousands of years of drink history. What would you like to know?";
      // Drunk/safety
      if (/drunk|wasted|tipsy|hammered|buzzed/i.test(lower))
        return "Hey, take it easy! 🛑\n\n1. Stop drinking NOW\n2. Drink water\n3. Eat something\n4. DON'T drive — call a cab\n5. Rest somewhere safe\n\nStay safe! ❤️";
      // Help
      if (/help|what.*can|feature|option/i.test(lower))
        return "I can help with:\n\n🍷 Drink types & cocktail recipes\n💪 Health effects & BAC info\n🛡️ Safety tips & responsible drinking\n📱 App features (sessions, friends, rooms)\n💬 General conversation\n\nJust ask!";
      // Recipes
      if (/recipe|make|mix|cocktail|drink.*make/i.test(lower))
        return "I have recipes for:\n🍸 Martini\n🍹 Margarita\n🥃 Old Fashioned\n🌿 Mojito\n🍷 Cosmopolitan\n\nAsk for any one like 'How to make a Mojito?'";
      // App
      if (/session|friend|room|call|profile|story|chat|notif|budget|theme/i.test(lower))
        return "Great app question! 📱 Try asking:\n• 'How to start a session?'\n• 'How to add friends?'\n• 'How do rooms work?'\n• 'How to edit profile?'\n\nBe specific and I'll guide you step by step!";
      // Health
      if (/health|liver|calor|heart|sleep|medic|pregnan/i.test(lower))
        return "Health is important! 💪 Ask me about:\n• Alcohol & liver effects\n• Calories in drinks\n• Alcohol & sleep\n• Medication interactions\n• BAC levels\n\nWhat specifically concerns you?";
      // Random/unrecognized
      return "Hmm, I didn't quite get that 🤔 Try asking about:\n\n🍷 'What is whiskey?'\n🍸 'Martini recipe'\n💪 'How does alcohol affect the liver?'\n📱 'How to start a session?'\n\nOr just say hi! 👋";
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
      <LinearGradient colors={['#231A38', '#1E1630', '#100A18']} style={StyleSheet.absoluteFill} />

      {/* ─── Minimal Header ─── */}
      <View style={S.header}>
        <TouchableOpacity activeOpacity={0.7} onPress={onBack} style={S.backBtn}>
          <ArrowLeft size={rs(20)} color="#FFF" />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text color="#FFF" fontSize={rf(18)} fontWeight="900" style={{ fontFamily: F.bold }}>DrinkBot</Text>
        </View>
        {messages.length > 0 && (
          <TouchableOpacity activeOpacity={0.7} onPress={clearChat} style={S.clearBtn}>
            <Trash2 size={rs(15)} color="rgba(255,255,255,0.4)" />
          </TouchableOpacity>
        )}
      </View>

      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }} keyboardVerticalOffset={0}>
        {showWelcome ? (
          /* ─── Clean welcome — just quick chips ─── */
          <View style={S.welcomeWrap}>
            <View style={S.welcomeChipsArea}>
              <Text color="rgba(255,255,255,0.25)" fontSize={rf(10)} fontWeight="700" style={{ fontFamily: F.semibold, letterSpacing: 1.5, textTransform: 'uppercase', marginBottom: rp(12) }}>
                Try asking
              </Text>
              <View style={S.chipsList}>
                {QUICK_QUESTIONS.map((q, i) => (
                  <TouchableOpacity key={i} activeOpacity={0.8} onPress={() => handleSend(q)}>
                    <View style={S.chip}>
                      <Text color="#C084FC" fontSize={rf(12)} fontWeight="600" style={{ fontFamily: F.medium }}>{q}</Text>
                    </View>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </View>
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
              selectionColor="#C084FC"
            />
          </View>
          <TouchableOpacity
            activeOpacity={0.7}
            onPress={() => handleSend()}
            disabled={!input.trim() || typing}
            style={[S.sendBtn, { opacity: input.trim() && !typing ? 1 : 0.35 }]}
          >
            <LinearGradient colors={['#C084FC', '#EC4899']} style={[StyleSheet.absoluteFill, { borderRadius: rs(24) }]} />
            <Send size={rs(18)} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </View>
  );
}

const S = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#1A1028' },

  header: {
    flexDirection: 'row', alignItems: 'center', gap: rp(12),
    paddingTop: safeTop + rp(10), paddingBottom: rp(12), paddingHorizontal: rp(16),
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.04)',
  },
  backBtn: {
    width: rs(40), height: rs(40), borderRadius: rs(12),
    backgroundColor: 'rgba(255,255,255,0.05)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center', justifyContent: 'center',
  },
  clearBtn: {
    width: rs(34), height: rs(34), borderRadius: rs(10),
    backgroundColor: 'rgba(255,255,255,0.04)', borderWidth: 1, borderColor: 'rgba(255,255,255,0.06)',
    alignItems: 'center', justifyContent: 'center',
  },

  // Welcome — minimal, just chips
  welcomeWrap: { flex: 1, justifyContent: 'flex-end', paddingBottom: rp(16) },
  welcomeChipsArea: { paddingHorizontal: rp(20), alignItems: 'center' },
  chipsList: { flexDirection: 'row', flexWrap: 'wrap', gap: rp(8), justifyContent: 'center' },
  chip: {
    backgroundColor: 'rgba(192,132,252,0.08)', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)',
    borderRadius: rs(18), paddingHorizontal: rp(14), paddingVertical: rp(8),
  },

  // Messages
  msgList: { paddingHorizontal: rp(14), paddingTop: rp(14), paddingBottom: rp(8) },
  msgRow: { flexDirection: 'row', marginBottom: rp(12), alignItems: 'flex-end', gap: rp(8) },
  msgRowMe: { flexDirection: 'row-reverse' },
  botBubbleAvatar: {
    width: rs(30), height: rs(30), borderRadius: rs(15),
    backgroundColor: 'rgba(192,132,252,0.12)', borderWidth: 1, borderColor: 'rgba(192,132,252,0.2)',
    alignItems: 'center', justifyContent: 'center',
  },
  bubble: { borderRadius: rs(18), paddingHorizontal: rp(14), paddingVertical: rp(10) },
  bubbleMe: { backgroundColor: '#C084FC', borderBottomRightRadius: rs(6) },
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
  typingDot: { width: rs(8), height: rs(8), borderRadius: rs(4), backgroundColor: '#C084FC' },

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
