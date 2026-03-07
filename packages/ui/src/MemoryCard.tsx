import { useEffect, useState } from 'react';
import { View, Text, Image, Pressable, ScrollView } from 'react-native';
import type { Memory } from '@bowie/firebase';

interface Props {
  memory: Memory;
  petName: string;
  currentUserId: string;
  onLike: () => void;
}

function useTypingText(text: string, speed = 25): string {
  const [displayed, setDisplayed] = useState('');

  useEffect(() => {
    setDisplayed('');
    if (!text) return;
    let i = 0;
    const interval = setInterval(() => {
      i++;
      setDisplayed(text.slice(0, i));
      if (i >= text.length) clearInterval(interval);
    }, speed);
    return () => clearInterval(interval);
  }, [text, speed]);

  return displayed;
}

export function MemoryCard({ memory, petName, currentUserId, onLike }: Props) {
  const liked = memory.likes.includes(currentUserId);
  const typedResponse = useTypingText(memory.aiResponse?.text ?? '');

  const date = memory.createdAt
    ? new Date((memory.createdAt as any).seconds * 1000).toLocaleDateString('pt-BR', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      })
    : '';

  return (
    <View className="mb-5 px-4">
      {/* User memory bubble */}
      <View className="bg-white rounded-2xl rounded-tl-sm p-4 shadow-sm">
        <View className="flex-row justify-between items-center mb-2">
          <Text className="text-sm font-semibold text-bowie-900">{memory.authorName}</Text>
          <Text className="text-xs text-gray-400">{date}</Text>
        </View>

        <Text className="text-base text-gray-700 leading-6">{memory.text}</Text>

        {/* Media thumbnails */}
        {memory.mediaUrls.length > 0 && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            className="mt-3"
            contentContainerStyle={{ gap: 8 }}
          >
            {memory.mediaUrls.map((m, i) => (
              <Image
                key={i}
                source={{ uri: m.url }}
                style={{ width: 96, height: 96, borderRadius: 12 }}
                resizeMode="cover"
              />
            ))}
          </ScrollView>
        )}

        {/* Like row */}
        <Pressable
          onPress={onLike}
          className="flex-row items-center gap-1 mt-3 self-start"
        >
          <Text className="text-lg">{liked ? '❤️' : '🤍'}</Text>
          {memory.likes.length > 0 && (
            <Text className="text-sm text-gray-400">{memory.likes.length}</Text>
          )}
        </Pressable>
      </View>

      {/* AI response bubble — only shown when aiResponse exists */}
      {memory.aiResponse && (
        <View className="mt-2 ml-8 bg-bowie-50 border border-bowie-100 rounded-2xl rounded-tr-sm p-4 shadow-sm">
          <Text className="text-xs font-semibold text-bowie-500 mb-1">{petName}</Text>
          <Text className="text-base text-bowie-900 leading-6 italic">
            "{typedResponse}
            {typedResponse.length < (memory.aiResponse.text.length) ? (
              <Text className="text-bowie-300">|</Text>
            ) : (
              '"'
            )}
          </Text>
        </View>
      )}
    </View>
  );
}
