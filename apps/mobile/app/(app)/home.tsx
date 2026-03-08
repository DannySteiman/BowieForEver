import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { View, Text, FlatList, Pressable, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Ionicons } from '@expo/vector-icons';
import { subscribeToUserMemorials, uploadHeroImage, deleteMemorial } from '@bowie/firebase';
import type { Memorial } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function HomeScreen() {
  const [memorials, setMemorials] = useState<Memorial[]>([]);
  const [optionsMemorial, setOptionsMemorial] = useState<Memorial | null>(null);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!user) return;
    return subscribeToUserMemorials(user.uid, setMemorials);
  }, [user]);

  function showMemorialOptions(item: Memorial) {
    if (Platform.OS === 'web') {
      setOptionsMemorial(item);
    } else {
      Alert.alert(
        item.name,
        'O que deseja fazer?',
        [
          {
            text: 'Alterar foto principal',
            onPress: () => handleChangeHeroPhoto(item.id),
          },
          {
            text: 'Excluir memorial',
            style: 'destructive',
            onPress: () => handleDeleteMemorial(item),
          },
          { text: 'Cancelar', style: 'cancel' },
        ]
      );
    }
  }

  function closeOptions() {
    setOptionsMemorial(null);
  }

  async function handleChangeHeroPhoto(memorialId: string) {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria para alterar a foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      aspect: [16, 9],
      allowsEditing: true,
    });
    if (!result.canceled) {
      try {
        await uploadHeroImage(memorialId, result.assets[0].uri);
      } catch (e: unknown) {
        Alert.alert('Erro', (e as Error).message);
      }
    }
  }

  async function handleDeleteMemorial(item: Memorial) {
    if (Platform.OS === 'web') {
      const ok = window.confirm(
        `Tem certeza que deseja excluir "${item.name}"? Esta ação não pode ser desfeita.`
      );
      if (ok) {
        try {
          await deleteMemorial(item.id);
          closeOptions();
        } catch (e: unknown) {
          window.alert((e as Error).message);
        }
      }
    } else {
      Alert.alert(
        'Excluir memorial',
        `Tem certeza que deseja excluir "${item.name}"? Esta ação não pode ser desfeita.`,
        [
          { text: 'Cancelar', style: 'cancel' },
          {
            text: 'Excluir',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteMemorial(item.id);
              } catch (e: unknown) {
                Alert.alert('Erro ao excluir', (e as Error).message);
              }
            },
          },
        ]
      );
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 px-6">
        <View className="flex-row justify-between items-center py-5">
          <Text className="text-2xl font-bold text-bowie-900">Seus Memoriais</Text>
          <View className="flex-row items-center gap-3">
            <Pressable
              onPress={() => router.push('/(app)/profile' as any)}
              className="w-9 h-9 rounded-full bg-bowie-100 items-center justify-center"
            >
              <Text className="text-bowie-900 font-bold text-sm">
                {user?.displayName?.charAt(0).toUpperCase() ?? '?'}
              </Text>
            </Pressable>
            <Pressable
              className="bg-bowie-900 px-4 py-2 rounded-xl active:opacity-80"
              onPress={() => router.push('/(app)/create-memorial')}
            >
              <Text className="text-white font-semibold text-sm">+ Novo</Text>
            </Pressable>
          </View>
        </View>

        <FlatList
          data={memorials}
          keyExtractor={(item) => item.id}
          showsVerticalScrollIndicator={false}
          renderItem={({ item }) => (
            <View className="mb-4 rounded-2xl overflow-hidden bg-white shadow-sm">
              <Pressable
                onPress={() => router.push(`/(app)/memorial/${item.id}/presence` as any)}
                className="active:opacity-90"
              >
                {item.heroImageUrl ? (
                  <Image
                    source={{ uri: item.heroImageUrl }}
                    style={{ width: '100%', height: 160 }}
                    contentFit="cover"
                  />
                ) : (
                  <View className="w-full h-40 bg-bowie-50 items-center justify-center">
                    <Text className="text-4xl">🐾</Text>
                  </View>
                )}
              </Pressable>
              <View className="p-4 flex-row justify-between items-center">
                <Pressable
                  onPress={() => router.push(`/(app)/memorial/${item.id}/presence` as any)}
                  className="flex-1 mr-2 active:opacity-90"
                >
                  <Text className="text-xl font-bold text-bowie-900">{item.name}</Text>
                  <Text className="text-xs text-gray-400 tracking-widest uppercase mt-1">
                    Living Memorial
                  </Text>
                </Pressable>
                {Platform.OS === 'web' ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.preventDefault();
                      e.stopPropagation();
                      showMemorialOptions(item);
                    }}
                    style={{
                      background: 'none',
                      border: 'none',
                      padding: 8,
                      margin: -8,
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="settings-outline" size={22} color="#6b7280" />
                  </button>
                ) : (
                  <Pressable
                    onPress={() => showMemorialOptions(item)}
                    className="p-2 -m-2 active:opacity-70"
                    hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                  >
                    <View pointerEvents="none">
                      <Ionicons name="settings-outline" size={22} color="#6b7280" />
                    </View>
                  </Pressable>
                )}
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="flex-1 items-center justify-center py-24">
              <Text className="text-5xl mb-4">🐾</Text>
              <Text className="text-gray-500 text-base font-medium">Nenhum memorial ainda.</Text>
              <Text className="text-gray-400 text-sm mt-1">Crie o primeiro para começar.</Text>
            </View>
          }
        />
      </View>

      {/* Web options modal - Alert.alert and Modal don't work reliably on web */}
      {optionsMemorial ? (
        Platform.OS === 'web' ? (
          createPortal(
            <View
              pointerEvents="auto"
              style={{
                position: 'fixed',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                backgroundColor: 'rgba(0,0,0,0.5)',
                justifyContent: 'center',
                alignItems: 'center',
                zIndex: 9999,
              }}
            >
              <Pressable
                style={{ flex: 1, width: '100%', justifyContent: 'center', alignItems: 'center', padding: 24 }}
                onPress={closeOptions}
              >
                <Pressable
                  className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl"
                  onPress={(e: any) => e?.stopPropagation?.()}
                >
                  <View className="p-4 border-b border-gray-100">
                    <Text className="text-lg font-bold text-bowie-900">{optionsMemorial.name}</Text>
                    <Text className="text-sm text-gray-500 mt-1">O que deseja fazer?</Text>
                  </View>
                  <Pressable
                    className="p-4 border-b border-gray-100 active:bg-gray-50"
                    onPress={() => {
                      handleChangeHeroPhoto(optionsMemorial.id);
                      closeOptions();
                    }}
                  >
                    <Text className="text-base text-bowie-900">Alterar foto principal</Text>
                  </Pressable>
                  <Pressable
                    className="p-4 border-b border-gray-100 active:bg-red-50"
                    onPress={() => handleDeleteMemorial(optionsMemorial)}
                  >
                    <Text className="text-base text-red-600">Excluir memorial</Text>
                  </Pressable>
                  <Pressable className="p-4 active:bg-gray-50" onPress={closeOptions}>
                    <Text className="text-base text-gray-600 font-medium">Cancelar</Text>
                  </Pressable>
                </Pressable>
              </Pressable>
            </View>,
            document.body
          )
        ) : (
          <View
            pointerEvents="auto"
            className="absolute inset-0 justify-center items-center bg-black/50"
          >
            <Pressable
              className="flex-1 w-full justify-center items-center p-6"
              style={Platform.OS === 'web' ? { width: '100%' } : undefined}
              onPress={closeOptions}
            >
              <Pressable
                className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-xl"
                onPress={(e) => e?.stopPropagation?.()}
              >
                <View className="p-4 border-b border-gray-100">
                  <Text className="text-lg font-bold text-bowie-900">{optionsMemorial.name}</Text>
                  <Text className="text-sm text-gray-500 mt-1">O que deseja fazer?</Text>
                </View>
                <Pressable
                  className="p-4 border-b border-gray-100 active:bg-gray-50"
                  onPress={() => {
                    handleChangeHeroPhoto(optionsMemorial.id);
                    closeOptions();
                  }}
                >
                  <Text className="text-base text-bowie-900">Alterar foto principal</Text>
                </Pressable>
                <Pressable
                  className="p-4 border-b border-gray-100 active:bg-red-50"
                  onPress={() => handleDeleteMemorial(optionsMemorial)}
                >
                  <Text className="text-base text-red-600">Excluir memorial</Text>
                </Pressable>
                <Pressable
                  className="p-4 active:bg-gray-50"
                  onPress={closeOptions}
                >
                  <Text className="text-base text-gray-600 font-medium">Cancelar</Text>
                </Pressable>
              </Pressable>
            </Pressable>
          </View>
        )
      ) : null}
    </SafeAreaView>
  );
}
