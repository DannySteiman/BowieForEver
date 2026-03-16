import { useEffect, useState } from 'react';
import {
  View, Text, Pressable, StatusBar, TextInput,
  ActivityIndicator, StyleSheet, Platform, Alert,
} from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import * as ImagePicker from 'expo-image-picker';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {
  getMemorial, updateMemorial,
  addChatMessage, subscribeToChat,
  addMemory,
  getIdlePresenceMessage,
} from '@bowie/firebase';
import { useAuthStore } from '../../../../stores/authStore';
import { usePetAnimation } from './usePetAnimation';
import { useAtmosphere, type ParticleData } from './useAtmosphere';
import { ENVIRONMENTS } from './environments';
import type { Memorial, ChatMessage } from '@bowie/firebase';

// ─── Particle component (each calls its own useAnimatedStyle) ───────────────

function Particle({ left, size, color, opacity, translateY }: ParticleData & { color: string }) {
  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));
  return (
    <Animated.View
      style={[{
        position: 'absolute',
        left,
        bottom: 160,
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: color,
      }, style]}
    />
  );
}

// ─── Action definitions ──────────────────────────────────────────────────────

const PRIMARY_ACTIONS = (id: string, router: ReturnType<typeof useRouter>) => [
  { icon: '💬', label: 'Conversar',  onPress: () => router.push(`/(app)/memorial/${id}/chat` as any) },
  { icon: '🕊️', label: 'Lembranças', onPress: () => router.push(`/(app)/memorial/${id}` as any) },
  { icon: '🖼️', label: 'Galeria',    onPress: () => router.push(`/(app)/memorial/${id}/gallery` as any) },
];

const MORE_ACTIONS = (id: string, router: ReturnType<typeof useRouter>, close: () => void) => [
  { icon: '📅', label: 'Linha do Tempo',   onPress: () => { close(); router.push(`/(app)/memorial/${id}/timeline` as any); } },
  { icon: '📷', label: 'Álbuns',           onPress: () => { close(); router.push(`/(app)/memorial/${id}/albums` as any); } },
  { icon: '📍', label: 'Mapa',             onPress: () => { close(); router.push(`/(app)/memorial/${id}/map` as any); } },
  { icon: '👥', label: 'Membros',          onPress: () => { close(); router.push(`/(app)/memorial/${id}/members` as any); } },
  { icon: '⚙️', label: 'Configurações',   onPress: () => { close(); router.push(`/(app)/memorial/${id}/settings` as any); } },
  { icon: '📖', label: 'Livro de Memórias', onPress: () => { close(); router.push(`/(app)/memorial/${id}/book` as any); } },
];

// ─── Main screen ────────────────────────────────────────────────────────────

export default function PresenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const { user } = useAuthStore();
  const router = useRouter();

  // UI state
  const [showMore, setShowMore] = useState(false);
  const [showQuickPost, setShowQuickPost] = useState(false);

  // Sprint 003 — inline chat
  const [quickMsg, setQuickMsg] = useState('');
  const [pendingReply, setPendingReply] = useState(false);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);

  // Speech bubble (shared by chat reply + idle message)
  const [bubbleText, setBubbleText] = useState<string | null>(null);
  const bubbleOpacity = useSharedValue(0);
  const bubbleStyle = useAnimatedStyle(() => ({ opacity: bubbleOpacity.value }));

  // Sprint 005 — quick post
  const [quickPostText, setQuickPostText] = useState('');
  const [quickPostPhoto, setQuickPostPhoto] = useState<string | null>(null);
  const [quickPosting, setQuickPosting] = useState(false);

  // Sprint 002 — glow ring
  const glowScale = useSharedValue(1);
  const glowStyle = useAnimatedStyle(() => ({
    transform: [{ scale: glowScale.value }],
  }));

  // Sprint 006 — env crossfade
  const [transitionGradient, setTransitionGradient] = useState<readonly [string, string, string] | null>(null);
  const envFade = useSharedValue(0);
  const envFadeStyle = useAnimatedStyle(() => ({ opacity: envFade.value }));

  // Pet animations
  const { scale, rotate, translateY, triggerTailWag, triggerLying } = usePetAnimation();
  const petAnimStyle = useAnimatedStyle(() => {
    'worklet';
    return {
      transform: [
        { scale: scale.value as number },
        { rotate: `${rotate.value}deg` as string },
        { translateY: translateY.value as number },
      ] as any,
    };
  });

  // Atmosphere particles
  const particles = useAtmosphere();

  // ── Data loading ────────────────────────────────────────────────────────────

  useEffect(() => {
    getMemorial(id).then(setMemorial);
  }, [id]);

  // Sprint 004 — idle presence message (fires once after memorial loads)
  useEffect(() => {
    if (!memorial) return;
    const timer = setTimeout(async () => {
      const msg = await getIdlePresenceMessage(id);
      if (msg) showBubble(msg);
    }, 1800);
    return () => clearTimeout(timer);
  }, [memorial?.id]);

  // Sprint 003 — subscribe to chat for reply detection
  useEffect(() => {
    return subscribeToChat(id, setChatMessages);
  }, [id]);

  // Detect incoming assistant reply when we're waiting for one
  useEffect(() => {
    if (!pendingReply || chatMessages.length === 0) return;
    const last = chatMessages[chatMessages.length - 1];
    if (last.role === 'assistant') {
      setPendingReply(false);
      showBubble(last.text);
    }
  }, [chatMessages, pendingReply]);

  // Sprint 002 — start glow animation after mount
  useEffect(() => {
    glowScale.value = withRepeat(withTiming(1.12, { duration: 4000 }), -1, true);
  }, []);

  // Auto-dismiss bubble after 8 seconds
  useEffect(() => {
    if (!bubbleText) return;
    const timer = setTimeout(() => {
      bubbleOpacity.value = withTiming(0, { duration: 500 });
      const clear = setTimeout(() => setBubbleText(null), 500);
      return () => clearTimeout(clear);
    }, 8000);
    return () => clearTimeout(timer);
  }, [bubbleText]);

  // ── Derived state ────────────────────────────────────────────────────────────

  const activeEnv = ENVIRONMENTS.find((e) => e.id === (memorial?.environment ?? 'night'))
    ?? ENVIRONMENTS[0];

  // On dark environments text is white; on the light "white" env use dark navy
  const textColor = activeEnv.id === 'white' ? '#1e3a5f' : '#ffffff';
  const subtitleColor = activeEnv.id === 'white' ? 'rgba(30,58,95,0.6)' : activeEnv.accentColor;

  // Pet image: prefer generated asset > cutout > preview > hero image
  const petImageUrl =
    memorial?.petAsset?.animationAssetUrl ??
    memorial?.petAsset?.cutoutUrl ??
    memorial?.petAsset?.previewUrl ??
    memorial?.heroImageUrl ??
    null;

  // ── Helpers ─────────────────────────────────────────────────────────────────

  function showBubble(text: string) {
    setBubbleText(text);
    bubbleOpacity.value = withTiming(1, { duration: 500 });
  }

  async function handleEnvChange(envId: string) {
    if (!memorial) return;
    const newEnv = ENVIRONMENTS.find(e => e.id === envId) ?? ENVIRONMENTS[0];

    // Sprint 006 — crossfade to new gradient
    setTransitionGradient(newEnv.gradient);
    envFade.value = 0;
    envFade.value = withTiming(1, { duration: 600 });
    setTimeout(() => setTransitionGradient(null), 700);

    const env = envId as Memorial['environment'];
    setMemorial({ ...memorial, environment: env });
    await updateMemorial(id, { environment: env });
  }

  // Sprint 003 — send quick chat message
  async function handleQuickSend() {
    if (!quickMsg.trim() || pendingReply) return;
    const msg = quickMsg.trim();
    setQuickMsg('');
    setPendingReply(true);
    await addChatMessage(id, 'user', msg);
  }

  // Sprint 005 — pick photo for quick post
  async function handlePickPhoto() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert('Permissão necessária', 'Precisamos de acesso à galeria.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 0.8,
    });
    if (!result.canceled) {
      setQuickPostPhoto(result.assets[0].uri);
    }
  }

  // Sprint 005 — submit quick memory post
  async function handleQuickPost() {
    if (!user || !quickPostText.trim() || quickPosting) return;
    setQuickPosting(true);
    try {
      await addMemory({
        memorialId: id,
        authorId: user.uid,
        authorName: user.displayName || 'Anônimo',
        text: quickPostText.trim(),
        mediaUris: quickPostPhoto ? [{ uri: quickPostPhoto, type: 'photo' }] : [],
      });
      setQuickPostText('');
      setQuickPostPhoto(null);
      setShowQuickPost(false);
    } catch {
      // fail silently on presence screen
    } finally {
      setQuickPosting(false);
    }
  }

  const primaryActions = PRIMARY_ACTIONS(id, router);
  const moreActions = MORE_ACTIONS(id, router, () => setShowMore(false));

  // ── Render ───────────────────────────────────────────────────────────────────

  return (
    <View style={{ flex: 1 }}>
      <StatusBar barStyle="light-content" />

      {/* ── Gradient layers (Sprint 006 crossfade) ── */}
      <LinearGradient colors={activeEnv.gradient} style={StyleSheet.absoluteFillObject} />
      {transitionGradient && (
        <Animated.View style={[StyleSheet.absoluteFillObject, envFadeStyle]}>
          <LinearGradient colors={transitionGradient} style={{ flex: 1 }} />
        </Animated.View>
      )}

      {/* ── Atmosphere particles (Sprint 002) ── */}
      {particles.map((p, i) => (
        <Particle key={i} {...p} color={activeEnv.accentColor} />
      ))}

      {/* ── Back button ── */}
      <Pressable
        onPress={() => router.back()}
        style={{ position: 'absolute', top: 56, left: 20, zIndex: 10 }}
      >
        <Text style={{ color: 'rgba(255,255,255,0.6)', fontSize: 14 }}>← Voltar</Text>
      </Pressable>

      {/* ── Quick post button (Sprint 005) ── */}
      <Pressable
        onPress={() => setShowQuickPost(true)}
        style={{ position: 'absolute', top: 52, right: 20, zIndex: 10 }}
      >
        <View style={{
          width: 36, height: 36, borderRadius: 18,
          backgroundColor: 'rgba(255,255,255,0.15)',
          borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 20, lineHeight: 22 }}>+</Text>
        </View>
      </Pressable>

      {/* ── Center content ── */}
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingBottom: 260 }}>

        {/* Glow ring + pet photo (Sprint 002 + Sprint 006 tap) */}
        <Pressable
          onPress={triggerTailWag}
          onLongPress={triggerLying}
          style={{ alignItems: 'center', justifyContent: 'center', marginBottom: 32 }}
        >
          {/* Glow ring behind photo */}
          {petImageUrl && (
            <Animated.View
              style={[{
                position: 'absolute',
                width: 264,
                height: 264,
                borderRadius: 132,
                backgroundColor: activeEnv.accentColor,
                opacity: 0.18,
              }, glowStyle]}
            />
          )}

          {/* Pet photo — priority: animationAssetUrl → cutoutUrl → previewUrl → heroImageUrl */}
          {petImageUrl ? (
            <Animated.View
              style={[{ width: 220, height: 220, borderRadius: 110, overflow: 'hidden' }, petAnimStyle]}
            >
              <Image
                source={{ uri: petImageUrl }}
                style={{ width: 220, height: 220 }}
                contentFit="cover"
              />
            </Animated.View>
          ) : (
            <Animated.View style={[{ width: 140, height: 140 }, petAnimStyle]}>
              <Text style={{ fontSize: 120 }}>🐾</Text>
            </Animated.View>
          )}
        </Pressable>

        {/* Pet name (Sprint 002 — larger typography + shadow) */}
        <Text style={{
          color: textColor,
          fontSize: 56,
          fontWeight: 'bold',
          marginBottom: 6,
          letterSpacing: 2,
          textShadowColor: activeEnv.accentColor,
          textShadowOffset: { width: 0, height: 0 },
          textShadowRadius: activeEnv.id === 'white' ? 0 : 16,
        }}>
          {memorial?.name ?? ''}
        </Text>
        <Text style={{
          color: subtitleColor,
          fontSize: 11,
          letterSpacing: 4,
          textTransform: 'uppercase',
          marginBottom: 20,
        }}>
          — Living Memorial —
        </Text>

        {/* Speech bubble (Sprint 003 + 004) */}
        {bubbleText && (
          <Animated.View style={[{
            backgroundColor: 'rgba(255,255,255,0.12)',
            borderWidth: 1,
            borderColor: 'rgba(255,255,255,0.22)',
            borderRadius: 20,
            paddingHorizontal: 20,
            paddingVertical: 12,
            maxWidth: 280,
            alignItems: 'center',
          }, bubbleStyle]}>
            <Text style={{ color: 'rgba(255,255,255,0.92)', fontSize: 14, lineHeight: 21, textAlign: 'center', fontStyle: 'italic' }}>
              "{bubbleText}"
            </Text>
            <Pressable onPress={() => {
              bubbleOpacity.value = withTiming(0, { duration: 300 });
              setTimeout(() => setBubbleText(null), 300);
            }}>
              <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: 10, marginTop: 8, letterSpacing: 1 }}>
                toque para fechar
              </Text>
            </Pressable>
          </Animated.View>
        )}
      </View>

      {/* ── Bottom dock ── */}
      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, paddingBottom: 44, paddingHorizontal: 20 }}>

        {/* Quick chat input (Sprint 003) */}
        <View style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          marginBottom: 12,
          backgroundColor: 'rgba(255,255,255,0.1)',
          borderWidth: 1,
          borderColor: 'rgba(255,255,255,0.18)',
          borderRadius: 99,
          paddingLeft: 18,
          paddingRight: 6,
          paddingVertical: 6,
        }}>
          <TextInput
            style={{ flex: 1, color: 'white', fontSize: 14, paddingVertical: 4 }}
            placeholder={`Falar com ${memorial?.name ?? 'seu pet'}...`}
            placeholderTextColor="rgba(255,255,255,0.38)"
            value={quickMsg}
            onChangeText={setQuickMsg}
            onSubmitEditing={handleQuickSend}
            returnKeyType="send"
          />
          <Pressable
            onPress={handleQuickSend}
            disabled={!quickMsg.trim() || pendingReply}
            style={({ pressed }) => ({
              width: 36, height: 36, borderRadius: 18,
              backgroundColor: pressed ? 'rgba(255,255,255,0.3)' : 'rgba(255,255,255,0.18)',
              alignItems: 'center', justifyContent: 'center',
              opacity: !quickMsg.trim() || pendingReply ? 0.4 : 1,
            })}
          >
            {pendingReply
              ? <ActivityIndicator size="small" color="white" />
              : <Text style={{ color: 'white', fontSize: 16 }}>↑</Text>
            }
          </Pressable>
        </View>

        {/* Primary action row */}
        <View style={{ flexDirection: 'row', gap: 10, marginBottom: 28 }}>
          {primaryActions.map((action) => (
            <Pressable
              key={action.label}
              onPress={action.onPress}
              style={({ pressed }) => ({
                flex: 1,
                backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)',
                borderWidth: 1,
                borderColor: 'rgba(255,255,255,0.18)',
                borderRadius: 18,
                paddingVertical: 14,
                alignItems: 'center',
                gap: 6,
                transform: [{ scale: pressed ? 0.95 : 1 }],
              })}
            >
              <Text style={{ fontSize: 22 }}>{action.icon}</Text>
              <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, letterSpacing: 0.3 }}>
                {action.label}
              </Text>
            </Pressable>
          ))}

          {/* Mais */}
          <Pressable
            onPress={() => setShowMore(true)}
            style={({ pressed }) => ({
              flex: 1,
              backgroundColor: pressed ? 'rgba(255,255,255,0.22)' : 'rgba(255,255,255,0.1)',
              borderWidth: 1,
              borderColor: 'rgba(255,255,255,0.18)',
              borderRadius: 18,
              paddingVertical: 14,
              alignItems: 'center',
              gap: 6,
              transform: [{ scale: pressed ? 0.95 : 1 }],
            })}
          >
            <Text style={{ fontSize: 22 }}>•••</Text>
            <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 11, letterSpacing: 0.3 }}>Mais</Text>
          </Pressable>
        </View>

        {/* Environment switcher */}
        <View style={{ flexDirection: 'row', justifyContent: 'center', gap: 16 }}>
          {ENVIRONMENTS.map((env) => (
            <Pressable
              key={env.id}
              onPress={() => handleEnvChange(env.id)}
              style={{
                width: 36, height: 36, borderRadius: 18,
                alignItems: 'center', justifyContent: 'center',
                backgroundColor: activeEnv.id === env.id ? 'rgba(255,255,255,0.2)' : 'transparent',
                borderWidth: activeEnv.id === env.id ? 2 : 0,
                borderColor: 'rgba(255,255,255,0.6)',
              }}
            >
              <Text style={{ fontSize: 18 }}>{env.emoji}</Text>
            </Pressable>
          ))}
        </View>
      </View>

      {/* ── "Mais" bottom sheet ── */}
      {showMore && (
        <View style={StyleSheet.absoluteFillObject}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setShowMore(false)} />
          <View style={{
            backgroundColor: '#0d1829',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 40,
          }}>
            <View style={{ width: 36, height: 4, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 2, alignSelf: 'center', marginBottom: 8 }} />
            <Text style={{ color: 'rgba(255,255,255,0.35)', fontSize: 11, letterSpacing: 3, textTransform: 'uppercase', textAlign: 'center', marginBottom: 12 }}>
              {memorial?.name ?? 'Memorial'}
            </Text>
            {moreActions.map((action, i) => (
              <Pressable
                key={action.label}
                onPress={action.onPress}
                style={({ pressed }) => ({
                  flexDirection: 'row', alignItems: 'center',
                  paddingHorizontal: 24, paddingVertical: 15, gap: 16,
                  backgroundColor: pressed ? 'rgba(255,255,255,0.05)' : 'transparent',
                  borderTopWidth: i === 0 ? 1 : 0,
                  borderTopColor: 'rgba(255,255,255,0.07)',
                  borderBottomWidth: 1,
                  borderBottomColor: 'rgba(255,255,255,0.07)',
                })}
              >
                <Text style={{ fontSize: 20, width: 28 }}>{action.icon}</Text>
                <Text style={{ color: 'rgba(255,255,255,0.85)', fontSize: 16 }}>{action.label}</Text>
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* ── Quick post sheet (Sprint 005) ── */}
      {showQuickPost && (
        <View style={StyleSheet.absoluteFillObject}>
          <Pressable style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.55)' }} onPress={() => setShowQuickPost(false)} />
          <View style={{
            backgroundColor: '#0d1829',
            borderTopLeftRadius: 24,
            borderTopRightRadius: 24,
            paddingTop: 12,
            paddingBottom: 40,
            paddingHorizontal: 20,
          }}>
            <View style={{ width: 36, height: 4, backgroundColor: 'rgba(255,255,255,0.18)', borderRadius: 2, alignSelf: 'center', marginBottom: 16 }} />
            <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 16, fontWeight: '600', marginBottom: 16 }}>
              Compartilhar uma lembrança
            </Text>

            <TextInput
              style={{
                backgroundColor: 'rgba(255,255,255,0.08)',
                borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
                borderRadius: 14, padding: 14,
                color: 'white', fontSize: 14, lineHeight: 20,
                minHeight: 90, textAlignVertical: 'top',
                marginBottom: 14,
              }}
              placeholder={`O que você se lembra de ${memorial?.name ?? 'seu pet'}?`}
              placeholderTextColor="rgba(255,255,255,0.3)"
              value={quickPostText}
              onChangeText={setQuickPostText}
              multiline
            />

            {/* Photo preview */}
            {quickPostPhoto && (
              <View style={{ marginBottom: 12 }}>
                <Image
                  source={{ uri: quickPostPhoto }}
                  style={{ width: 80, height: 80, borderRadius: 10 }}
                  contentFit="cover"
                />
                <Pressable
                  onPress={() => setQuickPostPhoto(null)}
                  style={{ position: 'absolute', top: -6, left: 68, backgroundColor: 'rgba(0,0,0,0.6)', borderRadius: 10, width: 20, height: 20, alignItems: 'center', justifyContent: 'center' }}
                >
                  <Text style={{ color: 'white', fontSize: 11 }}>✕</Text>
                </Pressable>
              </View>
            )}

            <View style={{ flexDirection: 'row', gap: 10 }}>
              <Pressable
                onPress={handlePickPhoto}
                style={({ pressed }) => ({
                  flex: 1,
                  backgroundColor: pressed ? 'rgba(255,255,255,0.12)' : 'rgba(255,255,255,0.07)',
                  borderWidth: 1, borderColor: 'rgba(255,255,255,0.15)',
                  borderRadius: 12, paddingVertical: 12,
                  alignItems: 'center', flexDirection: 'row', justifyContent: 'center', gap: 6,
                })}
              >
                <Text style={{ fontSize: 16 }}>📷</Text>
                <Text style={{ color: 'rgba(255,255,255,0.7)', fontSize: 13 }}>Foto</Text>
              </Pressable>

              <Pressable
                onPress={handleQuickPost}
                disabled={!quickPostText.trim() || quickPosting}
                style={({ pressed }) => ({
                  flex: 2,
                  backgroundColor: pressed ? 'rgba(255,255,255,0.25)' : 'rgba(255,255,255,0.15)',
                  borderWidth: 1, borderColor: 'rgba(255,255,255,0.25)',
                  borderRadius: 12, paddingVertical: 12,
                  alignItems: 'center',
                  opacity: !quickPostText.trim() || quickPosting ? 0.4 : 1,
                })}
              >
                {quickPosting
                  ? <ActivityIndicator size="small" color="white" />
                  : <Text style={{ color: 'white', fontSize: 14, fontWeight: '600' }}>Publicar →</Text>
                }
              </Pressable>
            </View>
          </View>
        </View>
      )}
    </View>
  );
}
