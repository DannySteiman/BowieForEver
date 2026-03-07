import { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, Share } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import { createInviteLink, getMemorial } from '@bowie/firebase';
import type { Memorial } from '@bowie/firebase';

export default function MembersScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [link, setLink] = useState('');
  const [generating, setGenerating] = useState(false);
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const router = useRouter();

  useEffect(() => {
    if (!id) return;
    getMemorial(id).then(setMemorial);
  }, [id]);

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

  const roleLabel = (role: string) => {
    if (role === 'owner') return 'Criador';
    if (role === 'contributor') return 'Colaborador';
    return 'Visualizador';
  };

  return (
    <View className="flex-1 bg-cream">
      <SafeAreaView className="flex-1">
        <View className="flex-1 px-6 py-4">
          <Pressable onPress={() => router.back()} className="mb-4">
            <Text className="text-bowie-500 text-sm">← Voltar</Text>
          </Pressable>

          <Text className="text-3xl font-bold text-bowie-900 mb-6">Membros</Text>

          {memorial && memorial.members.length > 0 && (
            <View className="mb-6">
              <Text className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
                Membros atuais ({memorial.members.length})
              </Text>
              {memorial.members.map((member, i) => (
                <View
                  key={i}
                  className="flex-row items-center justify-between bg-white rounded-xl px-4 py-3 mb-2"
                >
                  <Text className="text-gray-700 text-sm flex-1 mr-2" numberOfLines={1}>
                    {member.userId}
                  </Text>
                  <View
                    className={`px-2 py-1 rounded-full ${
                      member.role === 'owner' ? 'bg-bowie-900' : 'bg-gray-100'
                    }`}
                  >
                    <Text
                      className={`text-xs font-medium ${
                        member.role === 'owner' ? 'text-white' : 'text-gray-500'
                      }`}
                    >
                      {roleLabel(member.role)}
                    </Text>
                  </View>
                </View>
              ))}
            </View>
          )}

          <Text className="text-xs font-semibold text-gray-400 uppercase tracking-wider mb-3">
            Convidar pessoas
          </Text>
          <Text className="text-gray-500 text-sm mb-4">
            O link é válido por 7 dias e permite que a pessoa contribua com lembranças.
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
            <View className="mt-4 bg-white rounded-2xl p-4 gap-3 shadow-sm">
              <Text className="text-xs text-gray-400 font-medium uppercase tracking-wider">
                Link gerado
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
                  <Text className="font-semibold text-gray-700 text-sm">📋 Copiar</Text>
                </Pressable>
                <Pressable
                  className="flex-1 bg-bowie-900 rounded-xl py-3 items-center active:opacity-80"
                  onPress={handleShare}
                >
                  <Text className="font-semibold text-white text-sm">↗ Compartilhar</Text>
                </Pressable>
              </View>
            </View>
          )}
        </View>
      </SafeAreaView>
    </View>
  );
}
