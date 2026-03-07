import { useEffect, useState } from 'react';
import { View, Text, FlatList, Pressable } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { subscribeToUserMemorials } from '@bowie/firebase';
import type { Memorial } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function HomeScreen() {
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    return subscribeToUserMemorials(user.uid, setMemorials);
  }, [user]);

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6">
        <View className="flex-row justify-between items-center py-5">
          <Text className="text-2xl font-bold text-bowie-900">Seus Memoriais</Text>
          <Pressable
            className="bg-bowie-900 px-4 py-2 rounded-xl active:opacity-80"
            onPress={() => router.push('/(app)/create-memorial')}
          >
            <Text className="text-white font-semibold text-sm">+ Novo</Text>
          </Pressable>
        </View>

        <FlatList
          data={memorials}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <Pressable
              onPress={() => router.push(`/(app)/memorial/${item.id}`)}
              className="mb-4 rounded-2xl overflow-hidden bg-white shadow-sm active:opacity-90"
            >
              {item.heroImageUrl ? (
                <Image
                  source={{ uri: item.heroImageUrl }}
                  style={{ width: '100%', height: 160 }}
                  contentFit="cover"
                />
              ) : (
                <View className="w-full h-40 bg-bowie-50 items-center justify-center">
                  <Text className="text-4xl">🐾</Text>
                </View>
              )}
              <View className="p-4">
                <Text className="text-xl font-bold text-bowie-900">{item.name}</Text>
                <Text className="text-xs text-gray-400 tracking-widest uppercase mt-1">
                  Living Memorial
                </Text>
              </View>
            </Pressable>
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-24">
              <Text className="text-5xl mb-4">🐾</Text>
              <Text className="text-gray-500 text-base font-medium">Nenhum memorial ainda.</Text>
              <Text className="text-gray-400 text-sm mt-1">Crie o primeiro para começar.</Text>
            </View>
          }
        />
      </View>
    </SafeAreaView>
  );
}
