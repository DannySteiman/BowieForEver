import { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToMemories } from '@bowie/firebase';
import type { Memory } from '@bowie/firebase';

interface TimelineGroup {
  label: string;
  key: string;
  memories: Memory[];
}

function groupByMonth(memories: Memory[]): TimelineGroup[] {
  const sorted = [...memories].sort(
    (a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0)
  );

  const groups: Record<string, Memory[]> = {};
  for (const m of sorted) {
    const date = m.createdAt?.toDate?.() ?? new Date();
    const key = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  }

  return Object.entries(groups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([key, mems]) => ({
      key,
      label: mems[0].createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
        month: 'long', year: 'numeric',
      }) ?? '',
      memories: mems,
    }));
}

export default function TimelineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return subscribeToMemories(id, (memories) => {
      setGroups(groupByMonth(memories));
      setLoading(false);
    });
  }, [id]);

  if (loading) return (
    <View className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </View>
  );

  if (groups.length === 0) return (
    <View className="flex-1 bg-cream items-center justify-center px-8">
      <Text className="text-4xl mb-3">⏳</Text>
      <Text className="text-bowie-900 font-semibold text-center">Nenhuma lembrança ainda.</Text>
      <Text className="text-gray-400 text-sm text-center mt-1">
        As lembranças aparecerão aqui organizadas por período.
      </Text>
    </View>
  );

  return (
    <FlatList
      data={groups}
      keyExtractor={(g) => g.key}
      className="flex-1 bg-cream"
      contentContainerStyle={{ paddingVertical: 16, paddingHorizontal: 20 }}
      renderItem={({ item: group }) => (
        <View className="mb-6">
          <View className="flex-row items-center gap-3 mb-3">
            <View className="w-3 h-3 rounded-full bg-bowie-500" />
            <Text className="text-bowie-900 font-bold text-base capitalize">{group.label}</Text>
            <View className="flex-1 h-px bg-bowie-100" />
          </View>

          {group.memories.map((m) => (
            <View key={m.id} className="ml-6 mb-3 bg-white rounded-xl p-3 flex-row gap-3">
              {m.mediaUrls[0] && (
                <Image
                  source={{ uri: m.mediaUrls[0].url }}
                  style={{ width: 56, height: 56, borderRadius: 8 }}
                  contentFit="cover"
                />
              )}
              <View className="flex-1">
                <Text className="text-gray-700 text-sm" numberOfLines={2}>{m.text}</Text>
                <Text className="text-gray-400 text-xs mt-1">
                  {m.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') ?? ''}
                  {' · '}{m.authorName}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    />
  );
}
