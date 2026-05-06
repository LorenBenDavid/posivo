import { useState, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TextInput,
  TouchableOpacity, KeyboardAvoidingView, Platform,
  ActivityIndicator,
} from 'react-native';
import { Colors, Typography, Spacing, Radius, Shadow } from '../../../src/constants/theme';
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
  "Why these weights for Week 1?",
  "What is RPE?",
  "I have knee pain",
  "Skip tomorrow's session",
];

export default function ChatScreen() {
  const [messages, setMessages] = useState<ChatMessage[]>(MOCK_MESSAGES);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const flatListRef = useRef<FlatList>(null);
  const coachName = 'Coach Rex';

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

    // TODO: replace with actual API call to /chat/message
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
      <View style={[styles.messageRow, isUser && styles.messageRowUser]}>
        {!isUser && (
          <View style={styles.rexAvatar}>
            <Text style={styles.rexAvatarText}>R</Text>
          </View>
        )}
        <View style={[styles.bubble, isUser ? styles.bubbleUser : styles.bubbleRex]}>
          <Text style={[styles.bubbleText, isUser && styles.bubbleTextUser]}>
            {item.content}
          </Text>
        </View>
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
          <View style={styles.rexHeaderAvatar}>
            <Text style={styles.rexAvatarText}>R</Text>
          </View>
          <View>
            <Text style={styles.headerTitle}>{coachName}</Text>
            <Text style={styles.headerSub}>AI Powerlifting Coach</Text>
          </View>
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
          <View style={styles.typingIndicator}>
            <View style={styles.rexAvatar}>
              <Text style={styles.rexAvatarText}>R</Text>
            </View>
            <View style={styles.typingBubble}>
              <ActivityIndicator size="small" color={Colors.textSecondary} />
            </View>
          </View>
        ) : null}
      />

      {/* Quick replies */}
      <View style={styles.quickReplies}>
        {QUICK_REPLIES.map(r => (
          <TouchableOpacity key={r} style={styles.quickReplyBtn} onPress={() => sendMessage(r)}>
            <Text style={styles.quickReplyText}>{r}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Input bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.input}
          placeholder={`Ask ${coachName}...`}
          placeholderTextColor={Colors.textSecondary}
          value={input}
          onChangeText={setInput}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          style={[styles.sendBtn, (!input.trim() || loading) && styles.sendBtnDisabled]}
          onPress={() => sendMessage(input)}
          disabled={!input.trim() || loading}
        >
          <Text style={styles.sendBtnText}>↑</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.disclaimer}>
        <Text style={styles.disclaimerText}>
          {coachName} is an AI. For medical concerns, consult a healthcare professional.
        </Text>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: Colors.background },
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
  headerLeft: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  rexHeaderAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  headerTitle: { ...Typography.h3, color: Colors.textPrimary },
  headerSub: { ...Typography.caption, color: Colors.textSecondary },
  messageList: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  messageRowUser: { justifyContent: 'flex-end' },
  rexAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
    flexShrink: 0,
  },
  rexAvatarText: { color: Colors.surface, fontWeight: '700', fontSize: 14 },
  bubble: {
    maxWidth: '75%',
    borderRadius: Radius.lg,
    padding: Spacing.sm + 4,
    ...Shadow.sm,
  },
  bubbleRex: {
    backgroundColor: Colors.surface,
    borderBottomLeftRadius: 4,
  },
  bubbleUser: {
    backgroundColor: Colors.primary,
    borderBottomRightRadius: 4,
  },
  bubbleText: { ...Typography.body, color: Colors.textPrimary, lineHeight: 22 },
  bubbleTextUser: { color: Colors.surface },
  typingIndicator: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.sm,
    marginBottom: Spacing.sm,
  },
  typingBubble: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.lg,
    borderBottomLeftRadius: 4,
    padding: Spacing.sm + 4,
    paddingHorizontal: Spacing.md,
    ...Shadow.sm,
  },
  quickReplies: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    gap: Spacing.sm,
  },
  quickReplyBtn: {
    backgroundColor: Colors.surface,
    borderRadius: Radius.pill,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm - 2,
    borderWidth: 1.5,
    borderColor: Colors.primary,
  },
  quickReplyText: { ...Typography.caption, color: Colors.primary, fontWeight: '500' },
  inputBar: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    backgroundColor: Colors.surface,
    borderTopWidth: 1,
    borderTopColor: Colors.border,
    gap: Spacing.sm,
  },
  input: {
    flex: 1,
    minHeight: 44,
    maxHeight: 120,
    backgroundColor: Colors.neutral,
    borderRadius: 22,
    paddingHorizontal: Spacing.md,
    paddingVertical: 10,
    fontSize: 16,
    color: Colors.textPrimary,
  },
  sendBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: Colors.primary,
    justifyContent: 'center',
    alignItems: 'center',
  },
  sendBtnDisabled: { opacity: 0.4 },
  sendBtnText: { color: Colors.surface, fontSize: 20, fontWeight: '700' },
  disclaimer: {
    paddingHorizontal: Spacing.xl,
    paddingBottom: 8,
    paddingTop: 4,
    backgroundColor: Colors.surface,
  },
  disclaimerText: {
    ...Typography.small,
    color: Colors.textSecondary,
    textAlign: 'center',
  },
});
