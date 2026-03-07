import { useState } from 'react';
import {
  View,
  TextInput,
  Pressable,
  Text,
  Image,
  ScrollView,
  Alert,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

export interface MediaPreview {
  uri: string;
  type: 'photo' | 'video';
}

interface Props {
  onSend: (text: string, media: MediaPreview[]) => Promise<void>;
}

export function MemoryInput({ onSend }: Props) {
  const [text, setText] = useState('');
  const [media, setMedia] = useState<MediaPreview[]>([]);
  const [sending, setSending] = useState(false);

  async function pickMedia() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.All,
      allowsMultipleSelection: true,
      selectionLimit: 4,
      quality: 0.8,
    });
    if (!result.canceled) {
      const picked: MediaPreview[] = result.assets.map((a) => ({
        uri: a.uri,
        type: a.type === 'video' ? 'video' : 'photo',
      }));
      setMedia((prev) => [...prev, ...picked].slice(0, 4));
    }
  }

  function removeMedia(index: number) {
    setMedia((prev) => prev.filter((_, i) => i !== index));
  }

  async function handleSend() {
    if (!text.trim() && media.length === 0) return;
    setSending(true);
    try {
      await onSend(text.trim(), media);
      setText('');
      setMedia([]);
    } finally {
      setSending(false);
    }
  }

  const canSend = (text.trim().length > 0 || media.length > 0) && !sending;

  return (
    <View className="border-t border-gray-100 bg-white">
      {/* Media preview strip */}
      {media.length > 0 && (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          className="px-4 py-2"
          contentContainerStyle={{ gap: 8 }}
        >
          {media.map((m, i) => (
            <View key={i} className="relative">
              <Image
                source={{ uri: m.uri }}
                style={{ width: 64, height: 64, borderRadius: 10 }}
                resizeMode="cover"
              />
              {m.type === 'video' && (
                <View className="absolute inset-0 items-center justify-center">
                  <Text className="text-white text-lg">▶</Text>
                </View>
              )}
              <Pressable
                onPress={() => removeMedia(i)}
                className="absolute -top-1.5 -right-1.5 bg-gray-700 rounded-full w-5 h-5 items-center justify-center"
              >
                <Text className="text-white text-xs font-bold">×</Text>
              </Pressable>
            </View>
          ))}
        </ScrollView>
      )}

      {/* Input row */}
      <View className="flex-row items-end gap-3 px-4 py-3">
        <Pressable onPress={pickMedia} className="pb-2 active:opacity-60">
          <Text className="text-2xl">📷</Text>
        </Pressable>
        <TextInput
          className="flex-1 bg-gray-50 rounded-xl px-4 py-3 text-base text-gray-800"
          placeholder="Escreva uma lembrança..."
          placeholderTextColor="#9ca3af"
          value={text}
          onChangeText={setText}
          multiline
          style={{ maxHeight: 120 }}
        />
        <Pressable
          onPress={handleSend}
          disabled={!canSend}
          className="bg-bowie-900 rounded-xl px-4 py-3 active:opacity-80"
          style={{ opacity: canSend ? 1 : 0.4 }}
        >
          <Text className="text-white font-semibold text-sm">
            {sending ? '...' : 'Enviar'}
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
