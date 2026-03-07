import { View, Text, Pressable } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';

export default function WelcomeScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-8 gap-6">
        <View className="items-center gap-2">
          <Text className="text-6xl font-bold text-bowie-900" style={{ fontFamily: undefined }}>
            Bowie
          </Text>
          <Text className="text-xs text-gray-400 tracking-widest uppercase">
            — Living Memorial —
          </Text>
        </View>

        <Text className="text-base text-gray-500 text-center mt-4">
          Um espaço para guardar e reviver as memórias do seu pet para sempre.
        </Text>

        <View className="w-full gap-3 mt-8">
          <Pressable
            className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80"
            onPress={() => router.push('/(auth)/register')}
          >
            <Text className="text-white text-base font-semibold">Criar conta</Text>
          </Pressable>

          <Pressable
            className="border border-bowie-900 rounded-2xl py-4 items-center active:opacity-80"
            onPress={() => router.push('/(auth)/login')}
          >
            <Text className="text-bowie-900 text-base font-semibold">Já tenho conta</Text>
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
}
