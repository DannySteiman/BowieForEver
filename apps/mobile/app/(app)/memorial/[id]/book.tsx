import { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMemorial, subscribeToMemories } from '@bowie/firebase';
import { generateMemoryBookHTML } from '../../../../../utils/memoryBookTemplate';
import type { Memorial, Memory } from '@bowie/firebase';

export default function MemoryBookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    return subscribeToMemories(id, (m) => { setMemories(m); setLoading(false); });
  }, [id]);

  async function handleGeneratePDF() {
    if (!memorial) return;
    setGenerating(true);
    try {
      const html = generateMemoryBookHTML(memorial, memories);

      if (Platform.OS === 'web') {
        const win = window.open('', '_blank');
        if (win) { win.document.write(html); win.document.close(); }
        setGenerating(false);
        return;
      }

      const Print = require('expo-print');
      const Sharing = require('expo-sharing');

      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Livro de Memórias de ${memorial.name}`,
        });
      } else {
        Alert.alert('PDF gerado', `Salvo em: ${uri}`);
      }
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 py-4">
        <Pressable onPress={() => router.back()} className="mb-6">
          <Text className="text-bowie-500 text-sm">← Voltar</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-bowie-900 mb-2">Livro de Memórias</Text>
        <Text className="text-gray-500 text-sm mb-8">
          Gere um livro em PDF com todas as lembranças de {memorial?.name ?? 'seu pet'}.
        </Text>

        {/* Preview card */}
        <View className="bg-white rounded-2xl p-6 mb-6 items-center">
          <Text className="text-5xl mb-4">📖</Text>
          <Text className="text-bowie-900 font-bold text-xl mb-1">
            A Vida de {memorial?.name ?? '...'}
          </Text>
          <Text className="text-gray-400 text-sm">{memorial?.species}</Text>
          <View className="flex-row gap-6 mt-4">
            <View className="items-center">
              <Text className="text-bowie-900 font-bold text-xl">{memories.length}</Text>
              <Text className="text-gray-400 text-xs">lembranças</Text>
            </View>
            <View className="items-center">
              <Text className="text-bowie-900 font-bold text-xl">
                {memories.reduce((sum, m) => sum + m.mediaUrls.length, 0)}
              </Text>
              <Text className="text-gray-400 text-xs">fotos</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color="#1e3a5f" />
        ) : (
          <Pressable
            onPress={handleGeneratePDF}
            disabled={generating || memories.length === 0}
            className="bg-bowie-900 rounded-2xl py-4 items-center"
            style={{ opacity: generating || memories.length === 0 ? 0.5 : 1 }}
          >
            {generating ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-base">
                {Platform.OS === 'web' ? '📖 Abrir livro no navegador' : '📄 Gerar PDF e compartilhar'}
              </Text>
            )}
          </Pressable>
        )}

        {memories.length === 0 && !loading && (
          <Text className="text-gray-400 text-sm text-center mt-3">
            Adicione lembranças ao memorial antes de gerar o livro.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}
