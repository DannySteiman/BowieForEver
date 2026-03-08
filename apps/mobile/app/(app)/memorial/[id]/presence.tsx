import { useEffect, useState } from 'react';
import { View, Text, Pressable, StatusBar } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, { useAnimatedStyle } from 'react-native-reanimated';
import { getMemorial, updateMemorial } from '@bowie/firebase';
import { usePetAnimation } from './usePetAnimation';
import { ENVIRONMENTS } from './environments';
import type { Memorial } from '@bowie/firebase';

export default function PresenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const router = useRouter();

  const { scale, rotate, translateY } = usePetAnimation();

  useEffect(() => {
    getMemorial(id).then(setMemorial);
  }, [id]);

  const activeEnv = ENVIRONMENTS.find((e) => e.id === (memorial?.environment ?? 'night'))
    ?? ENVIRONMENTS[0];

  const animStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: scale.value },
      { rotate: `${rotate.value}deg` },
      { translateY: translateY.value },
    ],
  }));

  async function handleEnvChange(envId: string) {
    if (!memorial) return;
    const env = envId as Memorial['environment'];
    setMemorial({ ...memorial, environment: env });
    await updateMemorial(id, { environment: env });
  }

  return (
    <View className="flex-1">
      <StatusBar barStyle="light-content" />

      <LinearGradient
        colors={activeEnv.gradient}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {/* Hero image with breathing animation */}
        {memorial?.heroImageUrl ? (
          <Animated.View
            style={[
              { width: 220, height: 220, borderRadius: 110, overflow: 'hidden', marginBottom: 32 },
              animStyle,
            ]}
          >
            <Image
              source={{ uri: memorial.heroImageUrl }}
              style={{ width: 220, height: 220 }}
              contentFit="cover"
            />
          </Animated.View>
        ) : (
          <Animated.View style={[{ width: 140, height: 140, marginBottom: 32 }, animStyle]}>
            <Text style={{ fontSize: 120 }}>🐾</Text>
          </Animated.View>
        )}

        {/* Name */}
        <Text style={{ color: 'white', fontSize: 48, fontWeight: 'bold', marginBottom: 8 }}>
          {memorial?.name ?? ''}
        </Text>
        <Text style={{ color: activeEnv.accentColor, fontSize: 12, letterSpacing: 4, textTransform: 'uppercase', marginBottom: 64 }}>
          — Living Memorial —
        </Text>

        {/* Enter button */}
        <Pressable
          onPress={() => router.push(`/(app)/memorial/${id}` as any)}
          style={{
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.3)',
            borderRadius: 999,
            paddingHorizontal: 40,
            paddingVertical: 12,
            marginBottom: 32,
          }}
        >
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 14, letterSpacing: 2 }}>Entrar</Text>
        </Pressable>

        {/* Environment switcher */}
        <View style={{ flexDirection: 'row', gap: 16 }}>
          {ENVIRONMENTS.map((env) => (
            <Pressable
              key={env.id}
              onPress={() => handleEnvChange(env.id)}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: activeEnv.id === env.id ? 'rgba(255,255,255,0.2)' : 'transparent',
                borderWidth: activeEnv.id === env.id ? 2 : 0,
                borderColor: 'rgba(255,255,255,0.6)',
              }}
            >
              <Text style={{ fontSize: 20 }}>{env.emoji}</Text>
            </Pressable>
          ))}
        </View>

        {/* Back */}
        <Pressable
          onPress={() => router.back()}
          style={{ position: 'absolute', top: 56, left: 20 }}
        >
          <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>← Voltar</Text>
        </Pressable>
      </LinearGradient>
    </View>
  );
}
