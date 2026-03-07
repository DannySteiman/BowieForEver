import { useState } from 'react';
import { View, TextInput, Pressable, Text } from 'react-native';

interface MediaPreview {
  uri: string;
  type: 'photo' | 'video';
}

interface Props {
  onSend: (text: string, media: MediaPreview[]) => Promise<void>;
  onPickMedia?: () => void;
}

export function MemoryInput({ onSend, onPickMedia }: Props) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);

  async function handleSend() {
    if (!text.trim()) return;
    setSending(true);
    try {
      await onSend(text.trim(), []);
      setText('');
    } finally {
      setSending(false);
    }
  }

  return (
    <View className="border-t border-gray-100 bg-white px-4 py-3 flex-row items-end gap-3">
      {onPickMedia && (
        <Pressable onPress={onPickMedia} className="pb-2 active:opacity-60">
          <Text className="text-2xl">📷</Text>
        </Pressable>
      )}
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
        disabled={sending || !text.trim()}
        className="bg-bowie-900 rounded-xl px-4 py-3 active:opacity-80"
        style={{ opacity: (!text.trim() || sending) ? 0.5 : 1 }}
      >
        <Text className="text-white font-semibold text-sm">
          {sending ? '...' : 'Enviar'}
        </Text>
      </Pressable>
    </View>
  );
}
