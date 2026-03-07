import { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, Platform } from 'react-native';
import { useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  GoogleSignin,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import * as AppleAuthentication from 'expo-apple-authentication';
import { signInWithGoogle, signInWithApple } from '@bowie/firebase';

export default function WelcomeScreen() {
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);

  useEffect(() => {
    GoogleSignin.configure({
      webClientId: process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID,
    });
  }, []);

  async function handleGoogle() {
    setGoogleLoading(true);
    try {
      await GoogleSignin.hasPlayServices();
      const response = await GoogleSignin.signIn();
      const idToken = response.data?.idToken;
      if (idToken) {
        await signInWithGoogle(idToken);
      }
    } catch (e: any) {
      if (e.code !== statusCodes.SIGN_IN_CANCELLED) {
        Alert.alert('Erro ao entrar com Google', e.message);
      }
    } finally {
      setGoogleLoading(false);
    }
  }

  async function handleApple() {
    try {
      const cred = await AppleAuthentication.signInAsync({
        requestedScopes: [
          AppleAuthentication.AppleAuthenticationScope.FULL_NAME,
          AppleAuthentication.AppleAuthenticationScope.EMAIL,
        ],
      });
      if (cred.identityToken) {
        await signInWithApple(cred.identityToken);
      }
    } catch (e: any) {
      if (e.code !== 'ERR_REQUEST_CANCELED') {
        Alert.alert('Erro ao entrar com Apple', e.message);
      }
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="flex-1 items-center justify-center px-8 gap-6">
        <View className="items-center gap-2">
          <Text className="text-6xl font-bold text-bowie-900">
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

          <View className="flex-row items-center gap-3 my-1">
            <View className="flex-1 h-px bg-gray-200" />
            <Text className="text-gray-400 text-xs">ou continue com</Text>
            <View className="flex-1 h-px bg-gray-200" />
          </View>

          <Pressable
            className="bg-white border border-gray-200 rounded-2xl py-4 items-center active:opacity-80"
            onPress={handleGoogle}
            disabled={googleLoading}
          >
            <Text className="text-gray-700 text-base font-semibold">
              {googleLoading ? 'Entrando...' : 'Continuar com Google'}
            </Text>
          </Pressable>

          {Platform.OS === 'ios' && (
            <AppleAuthentication.AppleAuthenticationButton
              buttonType={AppleAuthentication.AppleAuthenticationButtonType.SIGN_IN}
              buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.BLACK}
              cornerRadius={16}
              style={{ width: '100%', height: 52 }}
              onPress={handleApple}
            />
          )}
        </View>
      </View>
    </SafeAreaView>
  );
}
