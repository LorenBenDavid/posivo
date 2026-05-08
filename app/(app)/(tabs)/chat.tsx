import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Colors, Typography, Spacing, Radius } from '../../../src/constants/theme';
import type { ChatMessage } from '../../../src/types';

const MOCK_MESSAGES: ChatMessage[] = [
  {
    id: '1',
    role: 'ASSISTANT',
    content: "Hey! I'm Coach Rex, your AI powerlifting coach. I've built your Week 1 program — ask me anything about your training, technique, or programming.",
    createdAt: new Date().toISOString(),
  },
];

const QUICK_REPLIES = [
  "Why these weights?",
  "What is RPE?",
  "I have knee pain",
  "Skip tomorrow",
];

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);

  const sendMessage = async (text: string) => {
    if (!text.trim() || loading) return;
    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'USER',
      content: text.trim(),
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    await new Promise(r => setTimeout(r, 1500));
    const rexMsg: ChatMessage = {
      id: (Date.now() + 1).toString(),
      role: 'ASSISTANT',
      content: "Great question! I'll give you a detailed answer based on your training data once the backend is connected.",
      createdAt: new Date().toISOString(),
    };
    setMessages(prev => [...prev, rexMsg]);
    setLoading(false);
    flatListRef.current?.scrollToEnd({ animated: true });
  };

  const renderMessage = ({ item }: { item: ChatMessage }) => {
    const isUser = item.role === 'USER';
    return (
      <View style={[msgStyles.row, isUser && msgStyles.rowUser]}>
        {!isUser && (
          <LinearGradient colors={['#818CF8', '#6366F1']} style={msgStyles.avatar}>
            <Text style={msgStyles.avatarText}>R</Text>
          </LinearGradient>
        )}
        {isUser ? (
          <LinearGradient
            colors={['#818CF8', '#6366F1', '#4F46E5']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={[msgStyles.bubble, msgStyles.bubbleUser]}
          >
            <Text style={[msgStyles.bubbleText, msgStyles.bubbleTextUser]}>{item.content}</Text>
          </LinearGradient>
        ) : (
          <View style={[msgStyles.bubble, msgStyles.bubbleRex]}>
            <Text style={msgStyles.bubbleText}>{item.content}</Text>
          </View>
        )}
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={88}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <LinearGradient
            colors={['#818CF8', '#6366F1']}
            style={styles.headerAvatar}
          >
            <Text style={styles.headerAvatarText}>R</Text>
          </LinearGradient>
          <View style={styles.headerAvatarGlow} />
          <View>
            <Text style={styles.headerTitle}>Coach Rex</Text>
            <View style={styles.headerStatusRow}>
              <View style={styles.statusDot} />
              <Text style={styles.headerSub}>AI Coach · Online</Text>
            </View>
          </View>
        </View>
        <View style={styles.headerBadge}>
          <Text style={styles.headerBadgeText}>AI</Text>
        </View>
      </View>

      {/* Messages */}
      <FlatList
        ref={flatListRef}
        data={messages}
        renderItem={renderMessage}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.messageList}
        showsVerticalScrollIndicator={false}
        onLayout={() => flatListRef.current?.scrollToEnd({ animated: false })}
        ListFooterComponent={loading ? (
          <View style={msgStyles.row}>
            <LinearGradient colors={['#818CF8', '#6366F1']} style={msgStyles.avatar}>
              <Text style={msgStyles.avatarText}>R</Text>
            </LinearGradient>
            <View style={[msgStyles.bubble, msgStyles.bubbleRex, styles.typingBubble]}>
              <ActivityIndicator size="small" color={Colors.primaryLight} />
              <Text style={styles.typingText}>Thinking...</Text>
            </View>
          </View>
        ) : null}
      />

      {/* Quick replies */}
      <View style={styles.quickRepliesContainer}>
        <FlatList
          horizontal
          data={QUICK_REPLIES}
          keyExtractor={r => r}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.quickRepliesList}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.quickReplyBtn}
              onPress={() => sendMessage(item)}
              activeOpacity={0.7}
            >
              <Text style={styles.quickReplyText}>{item}</Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Input */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder="Ask Coach Rex..."
          placeholderTextColor={Colors.textTertiary}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
          activeOpacity={0.85}
        >
          {input.trim() && !loading ? (
            <LinearGradient
              colors={['#818CF8', '#6366F1']}
              style={styles.sendBtn}
            >
              <Text style={styles.sendBtnText}>↑</Text>
            </LinearGradient>
          ) : (
            <View style={[styles.sendBtn, styles.sendBtnDisabled]}>
              <Text style={[styles.sendBtnText, { opacity: 0.3 }]}>↑</Text>
            </View>
          )}
        </TouchableOpacity>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          Coach Rex is an AI. For medical concerns, consult a professional.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.bg },

  header: {
    backgroundColor: Colors.surface,
    paddingTop: 60,
    paddingBottom: Spacing.md,
    paddingHorizontal: Spacing.xl,
    borderBottomWidth: 1,
    borderBottomColor: Colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  headerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.5,
    shadowRadius: 12,
  },
  headerAvatarGlow: {
    position: 'absolute',
    left: 0,
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primaryGlow,
  },
  headerAvatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 17 },
  headerTitle: { ...Typography.h3, color: Colors.textPrimary },
  headerStatusRow: { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: 2 },
  statusDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: Colors.success },
  headerSub: { ...Typography.small, color: Colors.textSecondary },
  headerBadge: {
    backgroundColor: Colors.primaryGlow,
    borderRadius: Radius.xs,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  headerBadgeText: { fontSize: 10, fontWeight: '800', color: Colors.primaryLight, letterSpacing: 1 },

  messageList: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
    gap: Spacing.sm,
  },
  typingBubble: { flexDirection: 'row', gap: 8, alignItems: 'center' },
  typingText: { ...Typography.caption, color: Colors.textSecondary },

  quickRepliesContainer: {
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
  },
  quickRepliesList: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  quickReplyBtn: {
    backgroundColor: Colors.surfaceElevated,
    borderRadius: Radius.pill,
    paddingHorizontal: 14,
    paddingVertical: 7,
    borderWidth: 1,
    borderColor: Colors.borderActive,
  },
  quickReplyText: { ...Typography.caption, color: Colors.primaryLight, fontWeight: '500' },

  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: Colors.surfaceElevated,
    borderRadius: 22,
    paddingHorizontal: Spacing.md,
    paddingVertical: 11,
    fontSize: 16,
    color: Colors.textPrimary,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { backgroundColor: Colors.surfaceElevated },
  sendBtnText: { color: '#FFFFFF', fontSize: 20, fontWeight: '700' },

  disclaimer: {
    backgroundColor: Colors.surface,
    paddingHorizontal: Spacing.xl,
    paddingBottom: 8,
    paddingTop: 4,
  },
  disclaimerText: { ...Typography.small, color: Colors.textTertiary, textAlign: 'center' },
});

const msgStyles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  rowUser: { justifyContent: 'flex-end' },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.4,
    shadowRadius: 8,
  },
  avatarText: { color: '#FFFFFF', fontWeight: '800', fontSize: 13 },
  bubble: {
    maxWidth: '74%',
    borderRadius: Radius.lg,
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  bubbleRex: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 4,
    borderWidth: 1,
    borderColor: Colors.border,
  },
  bubbleUser: {
    borderBottomRightRadius: 4,
    shadowColor: Colors.primary,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
  },
  bubbleText: { ...Typography.body, color: Colors.textPrimary, lineHeight: 22 },
  bubbleTextUser: { color: '#FFFFFF' },
});
