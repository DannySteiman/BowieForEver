import { useEffect, useState } from 'react';
import { View, Text, FlatList, Alert, StatusBar, Pressable } from 'react-native';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  getMemorial,
  subscribeToMemories,
  addMemory,
  toggleLike,
} from '@bowie/firebase';
import type { Memorial, Memory } from '@bowie/firebase';
import { MemoryCard, MemoryInput } from '@bowie/ui';
import { useAuthStore } from '../../../stores/authStore';

export default function MemorialScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [activeTab, setActiveTab] = useState<'feed' | 'gallery' | 'members'>('feed');
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    getMemorial(id).then(setMemorial);
    return subscribeToMemories(id, setMemories);
  }, [id]);

  async function handleSend(
    text: string,
    mediaUris: { uri: string; type: 'photo' | 'video' }[]
  ) {
    if (!user || !id) return;
    try {
      await addMemory({
        memorialId: id,
        authorId: user.uid,
        authorName: user.displayName || 'Anônimo',
        text,
        mediaUris,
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
          <Pressable onPress={() => router.back()} className="ml-4 mt-2 w-10 h-10 items-center justify-center rounded-full bg-white/80">
            <Text className="text-bowie-900 font-bold text-lg">←</Text>
          </Pressable>
        </SafeAreaView>
      </View>

      {/* Tab bar */}
      <View className="flex-row bg-white border-b border-gray-100">
        {(['feed', 'gallery', 'members'] as const).map((tab) => (
          <Pressable
            key={tab}
            onPress={() => {
              if (tab === 'gallery') {
                router.push(`/(app)/memorial/${id}/gallery`);
              } else if (tab === 'members') {
                router.push(`/(app)/memorial/${id}/members`);
              } else {
                setActiveTab(tab);
              }
            }}
            className={`flex-1 py-3 items-center border-b-2 ${
              activeTab === tab ? 'border-bowie-900' : 'border-transparent'
            }`}
          >
            <Text
              className={`text-sm font-medium ${
                activeTab === tab ? 'text-bowie-900' : 'text-gray-400'
              }`}
            >
              {tab === 'feed' ? 'Lembranças' : tab === 'gallery' ? 'Galeria' : 'Membros'}
            </Text>
          </Pressable>
        ))}
      </View>

      {/* Memory feed */}
      <FlatList
        data={memories}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <MemoryCard
            memory={item}
            petName={memorial?.name ?? 'Memorial'}
            currentUserId={user?.uid ?? ''}
            onLike={() => handleLike(item)}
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
