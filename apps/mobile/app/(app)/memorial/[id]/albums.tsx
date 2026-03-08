import { useState, useEffect } from 'react';
import {
  View, Text, FlatList, Pressable, Modal, TextInput, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToAlbums, createAlbum } from '@bowie/firebase';
import type { Album } from '@bowie/firebase';

export default function AlbumsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    return subscribeToAlbums(id, (a) => { setAlbums(a); setLoading(false); });
  }, [id]);

  async function handleCreate() {
    if (!newName.trim()) return;
    await createAlbum(id, newName.trim());
    setNewName('');
    setShowCreate(false);
  }

  if (loading) return (
    <View className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 pt-4 pb-2 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-bowie-900">Álbuns</Text>
        <Pressable onPress={() => setShowCreate(true)} className="bg-bowie-900 rounded-xl px-4 py-2">
          <Text className="text-white text-sm font-semibold">+ Novo álbum</Text>
        </Pressable>
      </View>

      {albums.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-4xl mb-3">🗂️</Text>
          <Text className="text-bowie-900 font-semibold text-center">Nenhum álbum ainda.</Text>
          <Text className="text-gray-400 text-sm text-center mt-1">Crie álbuns para organizar as fotos.</Text>
        </View>
      ) : (
        <FlatList
          data={albums}
          keyExtractor={(a) => a.id}
          numColumns={2}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <View className="flex-1 rounded-2xl overflow-hidden bg-white">
              {item.coverUrl ? (
                <Image
                  source={{ uri: item.coverUrl }}
                  style={{ width: '100%', height: 120 }}
                  contentFit="cover"
                />
              ) : (
                <View className="h-28 bg-bowie-50 items-center justify-center">
                  <Text className="text-4xl">🖼️</Text>
                </View>
              )}
              <View className="p-3">
                <Text className="text-bowie-900 font-semibold text-sm">{item.name}</Text>
                <Text className="text-gray-400 text-xs">{item.mediaUrls.length} fotos</Text>
              </View>
            </View>
          )}
        />
      )}

      {/* Create album modal */}
      <Modal visible={showCreate} transparent animationType="fade">
        <Pressable
          className="flex-1 bg-black/40 items-center justify-center"
          onPress={() => setShowCreate(false)}
        >
          <Pressable className="bg-white rounded-2xl p-6 mx-6 w-80">
            <Text className="text-bowie-900 font-bold text-lg mb-4">Novo Álbum</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base mb-4"
              placeholder="Nome do álbum..."
              placeholderTextColor="#9ca3af"
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />
            <View className="flex-row gap-3">
              <Pressable
                onPress={() => setShowCreate(false)}
                className="flex-1 border border-gray-200 rounded-xl py-3 items-center"
              >
                <Text className="text-gray-600 font-semibold">Cancelar</Text>
              </Pressable>
              <Pressable
                onPress={handleCreate}
                className="flex-1 bg-bowie-900 rounded-xl py-3 items-center"
              >
                <Text className="text-white font-semibold">Criar</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
