import { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable,
  KeyboardAvoidingView, Platform, ActivityIndicator, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addChatMessage, subscribeToChat, getMemorial, clearChat,
} from '@bowie/firebase';
import { useAuthStore } from '../../../../stores/authStore';
import type { ChatMessage, Memorial } from '@bowie/firebase';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [input, setInput] = useState('');
  const { user } = useAuthStore();
  const router = useRouter();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    return subscribeToChat(id, setMessages);
  }, [id]);

  // Bowie is "thinking" when the last message is from the user (Cloud Function hasn't replied yet)
  const thinking = messages.length > 0 && messages[messages.length - 1].role === 'user';

  function handleClearChat() {
    Alert.alert(
      'Clear conversation',
      'This will permanently delete all messages. This cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear',
          style: 'destructive',
          onPress: async () => {
            await clearChat(id);
          },
        },
      ]
    );
  }

  async function handleSend() {
    if (!input.trim() || thinking) return;
    const userText = input.trim();
    setInput('');
    await addChatMessage(id, 'user', userText);
    // Cloud Function respondToChat writes Bowie's reply automatically via Firestore trigger.
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View className="px-4 py-3 flex-row items-center gap-3 border-b border-gray-100 bg-white">
          <Pressable onPress={() => router.back()}>
            <Text className="text-bowie-500">←</Text>
          </Pressable>
          <View className="flex-1">
            <Text className="text-bowie-900 font-bold text-base">
              Conversar com {memorial?.name}
            </Text>
            <Text className="text-gray-400 text-xs">Guardian de memórias ✨</Text>
          </View>
          <Pressable onPress={handleClearChat} hitSlop={8}>
            <Text className="text-gray-400 text-lg">🗑</Text>
          </Pressable>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View className={`flex-row ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <View
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  item.role === 'user'
                    ? 'bg-bowie-900 rounded-br-sm'
                    : 'bg-white border border-bowie-100 rounded-bl-sm'
                }`}
              >
                <Text className={`text-sm leading-5 ${item.role === 'user' ? 'text-white' : 'text-bowie-900'}`}>
                  {item.text}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">💬</Text>
              <Text className="text-bowie-900 font-semibold">Comece uma conversa</Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Pergunte sobre {memorial?.name ?? 'seu pet'}, peça uma homenagem ou relembre momentos especiais.
              </Text>
            </View>
          }
        />

        {/* Thinking indicator */}
        {thinking && (
          <View className="px-4 pb-2 flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#3b82f6" />
            <Text className="text-bowie-500 text-sm italic">{memorial?.name ?? 'Bowie'} está pensando...</Text>
          </View>
        )}

        {/* Input */}
        <View className="flex-row items-center gap-2 px-4 py-3 bg-white border-t border-gray-100">
          <TextInput
            className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm text-gray-800"
            placeholder={`Escreva para ${memorial?.name ?? 'o pet'}...`}
            placeholderTextColor="#9ca3af"
            value={input}
            onChangeText={setInput}
            multiline
            onSubmitEditing={handleSend}
          />
          <Pressable
            onPress={handleSend}
            disabled={!input.trim() || thinking}
            className="w-10 h-10 bg-bowie-900 rounded-full items-center justify-center"
            style={{ opacity: !input.trim() || thinking ? 0.5 : 1 }}
          >
            <Text className="text-white text-base">↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
