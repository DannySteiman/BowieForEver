import { useState } from 'react';
import { View, Text, TextInput, Pressable, Image, Alert, ScrollView, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { useRouter } from 'expo-router';
import { createMemorial, uploadHeroImage } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function CreateMemorialScreen() {
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Cachorro');
  const [breed, setBreed] = useState('');
  const [heroUri, setHeroUri] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();

  async function pickHero() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria para adicionar uma foto.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      aspect: [16, 9],
      allowsEditing: true,
    });
    if (!result.canceled) {
      setHeroUri(result.assets[0].uri);
    }
  }

  async function handleCreate() {
    if (!name.trim() || !user) {
      Alert.alert('Nome obrigatório', 'Por favor, dê um nome ao memorial.');
      return;
    }
    setLoading(true);
    try {
      const id = await createMemorial({
        name: name.trim(),
        species: species.trim() || 'Cachorro',
        breed: breed.trim(),
        ownerId: user.uid,
        ownerName: user.displayName || 'Anônimo',
      });
      if (heroUri) {
        await uploadHeroImage(id, heroUri);
      }
      router.replace(`/(app)/memorial/${id}`);
    } catch (e: any) {
      Alert.alert('Erro ao criar memorial', e.message);
    } finally {
      setLoading(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          className="flex-1"
          contentContainerStyle={{ flexGrow: 1 }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="flex-1 px-6 py-4">
            <Pressable onPress={() => router.back()} className="mb-4">
              <Text className="text-bowie-500 text-sm">← Voltar</Text>
            </Pressable>

            <Text className="text-3xl font-bold text-bowie-900 mb-6">Novo Memorial</Text>

            {/* Hero photo picker */}
            <Pressable
              onPress={pickHero}
              className="w-full h-48 bg-gray-100 rounded-2xl overflow-hidden items-center justify-center mb-4 active:opacity-80"
            >
              {heroUri ? (
                <Image
                  source={{ uri: heroUri }}
                  style={{ width: '100%', height: '100%' }}
                  resizeMode="cover"
                />
              ) : (
                <View className="items-center gap-2">
                  <Text className="text-4xl">📷</Text>
                  <Text className="text-gray-400 text-sm">Adicionar foto principal</Text>
                </View>
              )}
            </Pressable>

            <TextInput
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
              placeholder="Nome do pet (ex: Bowie)"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />

            <TextInput
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
              placeholder="Espécie (ex: Cachorro, Gato, Coelho...)"
              placeholderTextColor="#9ca3af"
              value={species}
              onChangeText={setSpecies}
            />

            <TextInput
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-6"
              placeholder="Raça (opcional)"
              placeholderTextColor="#9ca3af"
              value={breed}
              onChangeText={setBreed}
            />

            <Pressable
              className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80"
              onPress={handleCreate}
              disabled={loading || !name.trim()}
            >
              <Text className="text-white text-base font-semibold">
                {loading ? 'Criando memorial...' : 'Criar memorial'}
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
