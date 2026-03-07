import { useEffect, useState } from 'react';
import { View, FlatList, Dimensions, Pressable, Text } from 'react-native';
import { Image } from 'expo-image';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { subscribeToMemories } from '@bowie/firebase';

const NUM_COLS = 3;
const ITEM_SIZE = Math.floor(Dimensions.get('window').width / NUM_COLS);

interface MediaItem {
  url: string;
  type: string;
}

export default function GalleryScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [allMedia, setAllMedia] = useState<MediaItem[]>([]);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    return subscribeToMemories(id, (memories) => {
      const media = memories.flatMap((m) => m.mediaUrls);
      setAllMedia(media);
    });
  }, [id]);

  return (
    <View className="flex-1 bg-black">
      <SafeAreaView>
        <View className="flex-row items-center px-4 py-3">
          <Pressable onPress={() => router.back()} className="mr-3">
            <Text className="text-white text-base">← Voltar</Text>
          </Pressable>
          <Text className="text-white font-semibold text-base">Galeria</Text>
        </View>
      </SafeAreaView>

      <FlatList
        data={allMedia}
        numColumns={NUM_COLS}
        keyExtractor={(_, i) => String(i)}
        renderItem={({ item }) => (
          <Image
            source={{ uri: item.url }}
            style={{ width: ITEM_SIZE, height: ITEM_SIZE }}
            contentFit="cover"
          />
        )}
        ListEmptyComponent={
          <View className="flex-1 items-center justify-center py-20">
            <Text className="text-gray-500 text-base">Nenhuma foto ou vídeo ainda.</Text>
          </View>
        }
      />
    </View>
  );
}
