import { useState } from 'react';
import { View, Text, Pressable, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { createInviteLink } from '@bowie/firebase';

export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [link, setLink] = useState('');
  const [generating, setGenerating] = useState(false);
  const router = useRouter();

  async function handleGenerateLink() {
    if (!id) return;
    setGenerating(true);
    try {
      const url = await createInviteLink(id);
      setLink(url);
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setGenerating(false);
    }
  }

  async function handleShare() {
    try {
      await Share.share({
        message: `Venha compartilhar lembranças neste memorial: ${link}`,
        title: 'Convite para memorial',
      });
    } catch (e: any) {
      Alert.alert('Erro ao compartilhar', e.message);
    }
  }

  async function handleCopy() {
    await Clipboard.setStringAsync(link);
    Alert.alert('Copiado!', 'Link copiado para a área de transferência.');
  }

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView className="flex-1">
        <View className="flex-1 px-6 py-4">
          <Pressable onPress={() => router.back()} className="mb-4">
            <Text className="text-bowie-500 text-sm">← Voltar</Text>
          </Pressable>

          <Text className="text-3xl font-bold text-bowie-900 mb-2">Convidar pessoas</Text>
          <Text className="text-gray-500 text-sm mb-8">
            Compartilhe o link para que amigos e família possam contribuir com lembranças.
          </Text>

          <Pressable
            className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80"
            onPress={handleGenerateLink}
            disabled={generating}
          >
            <Text className="text-white font-semibold text-base">
              {generating ? 'Gerando...' : 'Gerar link de convite'}
            </Text>
          </Pressable>

          {link !== '' && (
            <View className="mt-6 bg-white rounded-2xl p-4 gap-3 shadow-sm">
              <Text className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                Link gerado (válido por 7 dias)
              </Text>
              <Text
                className="text-sm text-gray-600 bg-gray-50 rounded-xl px-3 py-2"
                numberOfLines={2}
              >
                {link}
              </Text>
              <View className="flex-row gap-3">
                <Pressable
                  className="flex-1 bg-gray-100 rounded-xl py-3 items-center active:opacity-80"
                  onPress={handleCopy}
                >
                  <Text className="font-semibold text-gray-700 text-sm">Copiar</Text>
                </Pressable>
                <Pressable
                  className="flex-1 bg-bowie-900 rounded-xl py-3 items-center active:opacity-80"
                  onPress={handleShare}
                >
                  <Text className="font-semibold text-white text-sm">Compartilhar</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
