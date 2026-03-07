import { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { registerWithEmail } from '@bowie/firebase';

export default function RegisterScreen() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleRegister() {
    if (!name.trim() || !email.trim() || !password.trim()) {
      Alert.alert('Campos obrigatórios', 'Por favor, preencha todos os campos.');
      return;
    }
    if (password.length < 6) {
      Alert.alert('Senha fraca', 'A senha precisa ter pelo menos 6 caracteres.');
      return;
    }
    setLoading(true);
    try {
      await registerWithEmail(email.trim(), password, name.trim());
      // _layout auth listener handles redirect
    } catch (e: any) {
      const msg =
        e.code === 'auth/email-already-in-use'
          ? 'Este email já está cadastrado.'
          : e.message;
      Alert.alert('Erro ao criar conta', msg);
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
          <View className="flex-1 px-8 justify-center gap-4 py-8">
            <Pressable onPress={() => router.back()} className="mb-2">
              <Text className="text-bowie-500 text-sm">← Voltar</Text>
            </Pressable>

            <Text className="text-3xl font-bold text-bowie-900 mb-2">Criar conta</Text>

            <TextInput
              className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800"
              placeholder="Seu nome"
              placeholderTextColor="#9ca3af"
              value={name}
              onChangeText={setName}
              autoCapitalize="words"
            />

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
              placeholder="Senha (mín. 6 caracteres)"
              placeholderTextColor="#9ca3af"
              value={password}
              onChangeText={setPassword}
              secureTextEntry
            />

            <Pressable
              className="bg-bowie-900 rounded-2xl py-4 items-center mt-2 active:opacity-80"
              onPress={handleRegister}
              disabled={loading}
            >
              <Text className="text-white text-base font-semibold">
                {loading ? 'Criando...' : 'Criar conta'}
              </Text>
            </Pressable>

            <Pressable onPress={() => router.push('/(auth)/login')}>
              <Text className="text-center text-gray-500 text-sm mt-2">
                Já tem conta?{' '}
                <Text className="text-bowie-500 font-semibold">Entrar</Text>
              </Text>
            </Pressable>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
