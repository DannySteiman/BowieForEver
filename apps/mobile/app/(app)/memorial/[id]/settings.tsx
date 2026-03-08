import { useState, useEffect } from 'react';
import { View, Text, Pressable, Switch, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMemorial, updateMemorial } from '@bowie/firebase';
import { useAuthStore } from '../../../../../stores/authStore';
import type { Memorial } from '@bowie/firebase';

export default function MemorialSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    getMemorial(id).then((m) => { setMemorial(m); setLoading(false); });
  }, [id]);

  async function toggleAI(value: boolean) {
    if (!memorial) return;
    setMemorial({ ...memorial, aiEnabled: value });
    await updateMemorial(id, { aiEnabled: value });
  }

  if (loading) return (
    <SafeAreaView className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </SafeAreaView>
  );

  const isOwner = memorial?.ownerId === user?.uid;

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 py-4">
        <Pressable onPress={() => router.back()} className="mb-5">
          <Text className="text-bowie-500 text-sm">← Voltar</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-bowie-900 mb-6">Configurações</Text>

        {/* AI Toggle */}
        <View className="bg-white rounded-2xl p-5 mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <Text className="text-bowie-900 font-semibold text-base">Companheiro de Memória IA</Text>
              <Text className="text-gray-500 text-sm mt-1">
                Quando ativado, o memorial responde às memórias com uma mensagem carinhosa.
              </Text>
            </View>
            <Switch
              value={memorial?.aiEnabled ?? false}
              onValueChange={isOwner ? toggleAI : undefined}
              trackColor={{ false: '#e5e7eb', true: '#93c5fd' }}
              thumbColor={memorial?.aiEnabled ? '#1e3a5f' : '#9ca3af'}
              disabled={!isOwner}
            />
          </View>
          {!isOwner && (
            <Text className="text-gray-400 text-xs mt-3">
              Apenas o criador do memorial pode alterar esta configuração.
            </Text>
          )}
        </View>

        {/* Memorial info */}
        <View className="bg-white rounded-2xl p-5 mb-4">
          <Text className="text-bowie-900 font-semibold mb-1">{memorial?.name}</Text>
          <Text className="text-gray-500 text-sm">
            {memorial?.species}{memorial?.breed ? ` · ${memorial.breed}` : ''}
          </Text>
        </View>

        {/* Memory Book entry */}
        <Pressable
          onPress={() => router.push(`/(app)/memorial/${id}/book` as any)}
          className="bg-white rounded-2xl p-5 mb-4 flex-row items-center justify-between"
        >
          <View className="flex-row items-center gap-3">
            <Text className="text-2xl">📖</Text>
            <View>
              <Text className="text-bowie-900 font-semibold">Livro de Memórias</Text>
              <Text className="text-gray-500 text-sm">Gerar PDF para compartilhar</Text>
            </View>
          </View>
          <Text className="text-gray-400">›</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}
