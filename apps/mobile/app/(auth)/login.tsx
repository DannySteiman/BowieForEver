import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { loginWithEmail } from '@bowie/firebase';

export default function LoginScreen() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleLogin() {
    if (!email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Por favor, preencha email e senha.');
      return;
    }
    setLoading(true);
    try {
      await loginWithEmail(email.trim(), password);
      // _layout auth listener handles redirect
    } catch (e: any) {
      const msg =
        e.code === 'auth/invalid-credential'
          ? 'Email ou senha incorretos.'
          : e.message;
      Alert.alert('Erro ao entrar', msg);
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
        <View className="flex-1 px-8 justify-center gap-4">
          <Pressable onPress={() => router.back()} className="mb-2">
            <Text className="text-bowie-500 text-sm">← Voltar</Text>
          </Pressable>

          <Text className="text-3xl font-bold text-bowie-900 mb-2">Entrar</Text>

          <TextInput
            className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800"
            placeholder="Email"
            placeholderTextColor="#9ca3af"
            value={email}
            onChangeText={setEmail}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
          />

          <TextInput
            className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800"
            placeholder="Senha"
            placeholderTextColor="#9ca3af"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
          />

          <Pressable
            className="bg-bowie-900 rounded-2xl py-4 items-center mt-2 active:opacity-80"
            onPress={handleLogin}
            disabled={loading}
          >
            <Text className="text-white text-base font-semibold">
              {loading ? 'Entrando...' : 'Entrar'}
            </Text>
          </Pressable>

          <Pressable onPress={() => router.push('/(auth)/register')}>
            <Text className="text-center text-gray-500 text-sm mt-2">
              Não tem conta?{' '}
              <Text className="text-bowie-500 font-semibold">Criar conta</Text>
            </Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
