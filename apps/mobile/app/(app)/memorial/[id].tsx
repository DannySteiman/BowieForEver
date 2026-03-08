import { useEffect, useState } from 'react';
import { View, Text, FlatList, Alert, StatusBar, Pressable, ScrollView } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  getMemorial,
  subscribeToMemories,
  addMemory,
  toggleLike,
  toggleReaction,
} from '@bowie/firebase';
import type { Memorial, Memory, ReactionType } from '@bowie/firebase';
import { MemoryCard, MemoryInput } from '@bowie/ui';
import { useAuthStore } from '../../../stores/authStore';

export default function MemorialScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [activeTab, setActiveTab] = useState<'feed' | 'gallery' | 'members' | 'timeline' | 'albums' | 'map'>('feed');
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    getMemorial(id).then(setMemorial);
    return subscribeToMemories(id, setMemories);
  }, [id]);

  async function handleSend(
    text: string,
    mediaUris: { uri: string; type: 'photo' | 'video' }[],
    tags: string[] = [],
    location?: { lat: number; lng: number; name?: string }
  ) {
    if (!user || !id) return;
    try {
      await addMemory({
        memorialId: id,
        authorId: user.uid,
        authorName: user.displayName || 'Anônimo',
        text,
        mediaUris,
        tags,
        location,
      });
    } catch (e: any) {
      Alert.alert('Erro ao enviar', e.message);
    }
  }

  function handleLike(memory: Memory) {
    if (!user || !id) return;
    const liked = memory.likes.includes(user.uid);
    toggleLike(id, memory.id, user.uid, liked).catch(() => {});
  }

  async function handleReact(memory: Memory, reactionType: ReactionType) {
    if (!user || !id) return;
    await toggleReaction(id, memory.id, user.uid, reactionType);
  }

  return (
    <View className="flex-1 bg-cream">
      <StatusBar barStyle="dark-content" />

      {/* Hero section */}
      <View style={{ height: 260 }}>
        {memorial?.heroImageUrl ? (
          <Image
            source={{ uri: memorial.heroImageUrl }}
            style={{ width: '100%', height: '100%' }}
            contentFit="cover"
          />
        ) : (
          <View className="flex-1 bg-bowie-100 items-center justify-center">
            <Text className="text-7xl">🐾</Text>
          </View>
        )}
        <LinearGradient
          colors={['transparent', 'rgba(250,248,245,0.97)']}
          style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: 100 }}
        />
        {/* Pet name overlay */}
        <View className="absolute bottom-3 left-0 right-0 items-center">
          <Text className="text-4xl font-bold text-bowie-900">
            {memorial?.name ?? ''}
          </Text>
          <Text className="text-xs tracking-widest uppercase text-gray-400 mt-1">
            — Living Memorial —
          </Text>
        </View>
        {/* Back button */}
        <SafeAreaView className="absolute top-0 left-0 right-0">
          <View className="flex-row items-center justify-between px-4 mt-2">
            <Pressable onPress={() => router.back()} className="w-10 h-10 items-center justify-center rounded-full bg-white/80">
              <Text className="text-bowie-900 font-bold text-lg">←</Text>
            </Pressable>
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => router.push(`/(app)/memorial/${id}/chat` as any)}
                className="w-9 h-9 rounded-full bg-black/30 items-center justify-center"
              >
                <Text className="text-white text-base">💬</Text>
              </Pressable>
              {user?.uid === memorial?.ownerId && (
                <Pressable
                  onPress={() => router.push(`/(app)/memorial/${id}/settings` as any)}
                  className="w-9 h-9 rounded-full bg-black/30 items-center justify-center"
                >
                  <Text className="text-white text-base">⚙️</Text>
                </Pressable>
              )}
            </View>
          </View>
        </SafeAreaView>
      </View>

      {/* Tab bar */}
      <View className="bg-white border-b border-gray-100">
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ flexDirection: 'row' }}>
          {(
            [
              { key: 'feed', label: 'Lembranças' },
              { key: 'gallery', label: 'Galeria' },
              { key: 'timeline', label: 'Linha do Tempo' },
              { key: 'albums', label: 'Álbuns' },
              { key: 'map', label: 'Mapa' },
              { key: 'members', label: 'Membros' },
            ] as const
          ).map(({ key, label }) => (
            <Pressable
              key={key}
              onPress={() => {
                if (key === 'gallery') {
                  router.push(`/(app)/memorial/${id}/gallery`);
                } else if (key === 'members') {
                  router.push(`/(app)/memorial/${id}/members`);
                } else if (key === 'timeline') {
                  router.push(`/(app)/memorial/${id}/timeline` as any);
                } else if (key === 'albums') {
                  router.push(`/(app)/memorial/${id}/albums` as any);
                } else if (key === 'map') {
                  router.push(`/(app)/memorial/${id}/map` as any);
                } else {
                  setActiveTab(key);
                }
              }}
              className={`px-4 py-3 border-b-2 ${
                activeTab === key ? 'border-bowie-900' : 'border-transparent'
              }`}
            >
              <Text
                className={`text-sm font-medium ${
                  activeTab === key ? 'text-bowie-900' : 'text-gray-400'
                }`}
              >
                {label}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      </View>

      {/* Tag filter bar */}
      {(() => {
        const allTags = Array.from(new Set(memories.flatMap((m) => (m as any).tags ?? []))) as string[];
        if (allTags.length === 0) return null;
        return (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 py-2 bg-cream">
            <View className="flex-row gap-2">
              <Pressable
                onPress={() => setActiveTag(null)}
                className={`px-3 py-1.5 rounded-full border ${!activeTag ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'}`}
              >
                <Text className={`text-xs font-medium ${!activeTag ? 'text-white' : 'text-gray-600'}`}>Todas</Text>
              </Pressable>
              {allTags.map((tag) => (
                <Pressable
                  key={tag}
                  onPress={() => setActiveTag(activeTag === tag ? null : tag)}
                  className={`px-3 py-1.5 rounded-full border ${activeTag === tag ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'}`}
                >
                  <Text className={`text-xs font-medium ${activeTag === tag ? 'text-white' : 'text-gray-600'}`}>#{tag}</Text>
                </Pressable>
              ))}
            </View>
          </ScrollView>
        );
      })()}

      {/* Memory feed */}
      <FlatList
        data={activeTag ? memories.filter((m) => ((m as any).tags ?? []).includes(activeTag)) : memories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MemoryCard
            memory={item}
            petName={memorial?.name ?? 'Memorial'}
            currentUserId={user?.uid ?? ''}
            onLike={() => handleLike(item)}
            onPress={() => router.push(`/(app)/memorial/${id}/memory/${item.id}`)}
            onReact={(type) => handleReact(item, type)}
          />
        )}
        contentContainerStyle={{ paddingTop: 16, paddingBottom: 16 }}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <View className="items-center py-12 px-6">
            <Text className="text-gray-400 text-base text-center">
              Seja o primeiro a compartilhar uma lembrança. 🐾
            </Text>
          </View>
        }
      />

      {/* Memory input */}
      <MemoryInput onSend={handleSend} />
    </View>
  );
}
