import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  View, Text, ScrollView, Pressable, ActivityIndicator,
  TextInput, KeyboardAvoidingView, Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useState, useEffect } from 'react';
import {
  getMemory, toggleReaction, addComment, subscribeToComments,
} from '@bowie/firebase';
import { ReactionBar } from '@bowie/ui';
import { useAuthStore } from '../../../../../stores/authStore';
import type { Memory, ReactionType, Comment } from '@bowie/firebase';

export default function MemoryDetailScreen() {
  const { id: memorialId, memoryId } = useLocalSearchParams<{ id: string; memoryId: string }>();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentText, setCommentText] = useState('');
  const [sendingComment, setSendingComment] = useState(false);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!memoryId) return;
    getMemory(memorialId, memoryId).then((m) => {
      setMemory(m);
      setLoading(false);
    });
    return subscribeToComments(memorialId, memoryId, setComments);
  }, [memoryId, memorialId]);

  async function handleReact(reaction: ReactionType) {
    if (!user || !memory) return;
    await toggleReaction(memorialId, memoryId, user.uid, reaction);
    const updated = await getMemory(memorialId, memoryId);
    if (updated) setMemory(updated);
  }

  async function handleAddComment() {
    if (!user || !commentText.trim()) return;
    setSendingComment(true);
    await addComment(memorialId, memoryId, {
      authorId: user.uid,
      authorName: user.displayName ?? 'Anônimo',
      text: commentText.trim(),
    });
    setCommentText('');
    setSendingComment(false);
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-cream items-center justify-center">
        <ActivityIndicator color="#1e3a5f" />
      </SafeAreaView>
    );
  }

  if (!memory) {
    return (
      <SafeAreaView className="flex-1 bg-cream items-center justify-center">
        <Text className="text-gray-400">Memória não encontrada.</Text>
      </SafeAreaView>
    );
  }

  const date = memory.createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  }) ?? '';

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
          {/* Header */}
          <View className="px-4 py-3 flex-row items-center gap-3">
            <Pressable onPress={() => router.back()}>
              <Text className="text-bowie-500 text-base">← Voltar</Text>
            </Pressable>
          </View>

          {/* Media */}
          {memory.mediaUrls.length > 0 && (
            <ScrollView horizontal pagingEnabled className="w-full h-72" showsHorizontalScrollIndicator={false}>
              {memory.mediaUrls.map((item, i) => (
                <Image
                  key={i}
                  source={{ uri: item.url }}
                  style={{ width: 400, height: 288 }}
                  contentFit="cover"
                />
              ))}
            </ScrollView>
          )}

          <View className="px-5 pt-5">
            {/* Author + timestamp */}
            <View className="flex-row items-center gap-2 mb-3">
              <View className="w-9 h-9 rounded-full bg-bowie-100 items-center justify-center">
                <Text className="text-bowie-900 font-bold text-sm">
                  {memory.authorName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text className="text-bowie-900 font-semibold text-sm">{memory.authorName}</Text>
                <Text className="text-gray-400 text-xs">{date}</Text>
              </View>
            </View>

            {/* Memory text */}
            <Text className="text-gray-700 text-base leading-6 mb-4">{memory.text}</Text>

            {/* Reaction bar */}
            <ReactionBar
              reactions={memory.reactions}
              currentUserId={user?.uid ?? ''}
              onReact={handleReact}
            />

            {/* AI response */}
            {memory.aiResponse && (
              <View className="bg-bowie-50 border border-bowie-100 rounded-2xl p-4 mt-5">
                <Text className="text-bowie-500 font-semibold text-xs mb-2 uppercase tracking-wide">
                  Resposta do memorial ✨
                </Text>
                <Text className="text-bowie-900 text-sm leading-5">{memory.aiResponse.text}</Text>
              </View>
            )}

            {/* Comments */}
            <View className="mt-6">
              <Text className="text-bowie-900 font-semibold text-sm mb-3">
                Comentários ({comments.length})
              </Text>

              {comments.length === 0 && (
                <Text className="text-gray-400 text-sm mb-3">Seja o primeiro a comentar.</Text>
              )}

              {comments.map((c) => {
                const cDate = c.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') ?? '';
                return (
                  <View key={c.id} className="flex-row gap-3 mb-4">
                    <View className="w-8 h-8 rounded-full bg-bowie-100 items-center justify-center flex-shrink-0">
                      <Text className="text-bowie-900 font-bold text-xs">
                        {c.authorName.charAt(0).toUpperCase()}
                      </Text>
                    </View>
                    <View className="flex-1 bg-white rounded-xl p-3">
                      <Text className="text-bowie-900 font-semibold text-xs mb-0.5">{c.authorName}</Text>
                      <Text className="text-gray-700 text-sm">{c.text}</Text>
                      <Text className="text-gray-400 text-xs mt-1">{cDate}</Text>
                    </View>
                  </View>
                );
              })}

              {/* Comment input */}
              <View className="flex-row items-center gap-2 mt-2">
                <TextInput
                  className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800"
                  placeholder="Adicionar comentário..."
                  placeholderTextColor="#9ca3af"
                  value={commentText}
                  onChangeText={setCommentText}
                  multiline
                />
                <Pressable
                  onPress={handleAddComment}
                  disabled={!commentText.trim() || sendingComment}
                  className="bg-bowie-900 rounded-xl px-4 py-2"
                  style={{ opacity: !commentText.trim() || sendingComment ? 0.5 : 1 }}
                >
                  <Text className="text-white text-sm font-semibold">
                    {sendingComment ? '...' : 'Enviar'}
                  </Text>
                </Pressable>
              </View>
            </View>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
