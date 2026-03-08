import { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import { signOut, uploadAvatar, getUser } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';
import type { User } from '@bowie/firebase';

export default function ProfileScreen() {
  const { user, setUser } = useAuthStore();
  const [profile, setProfile] = useState<User | null>(null);
  const [uploading, setUploading] = useState(false);
  const router = useRouter();

  useEffect(() => {
    if (user) getUser(user.uid).then(setProfile);
  }, [user?.uid]);

  async function handlePickAvatar() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') return;
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
      allowsEditing: true,
      aspect: [1, 1],
    });
    if (result.canceled || !user) return;
    setUploading(true);
    try {
      const url = await uploadAvatar(user.uid, result.assets[0].uri);
      setProfile((prev) => prev ? { ...prev, avatarUrl: url } : prev);
    } finally {
      setUploading(false);
    }
  }

  async function handleSignOut() {
    await signOut();
    setUser(null);
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <View className="px-5 py-4">
          <Pressable onPress={() => router.back()} className="mb-5">
            <Text className="text-bowie-500 text-sm">← Voltar</Text>
          </Pressable>

          <Text className="text-3xl font-bold text-bowie-900 mb-8">Perfil</Text>

          {/* Avatar */}
          <View className="items-center mb-8">
            <Pressable onPress={handlePickAvatar} className="relative">
              {profile?.avatarUrl ? (
                <Image
                  source={{ uri: profile.avatarUrl }}
                  style={{ width: 96, height: 96, borderRadius: 48 }}
                  contentFit="cover"
                />
              ) : (
                <View className="w-24 h-24 rounded-full bg-bowie-100 items-center justify-center">
                  <Text className="text-bowie-900 text-3xl font-bold">
                    {user?.displayName?.charAt(0).toUpperCase() ?? '?'}
                  </Text>
                </View>
              )}
              {uploading && (
                <View className="absolute inset-0 rounded-full bg-black/40 items-center justify-center">
                  <ActivityIndicator color="white" />
                </View>
              )}
              <View className="absolute bottom-0 right-0 w-7 h-7 bg-bowie-900 rounded-full items-center justify-center">
                <Text className="text-white text-xs">✏️</Text>
              </View>
            </Pressable>
            <Text className="text-bowie-900 font-bold text-xl mt-3">{user?.displayName}</Text>
            <Text className="text-gray-500 text-sm">{user?.email}</Text>
          </View>

          {/* Sign out */}
          <Pressable
            onPress={handleSignOut}
            className="bg-white border border-red-200 rounded-2xl py-4 items-center"
          >
            <Text className="text-red-500 font-semibold">Sair da conta</Text>
          </Pressable>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
