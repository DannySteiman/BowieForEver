# Bowie Forever — Remaining Sprints Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Complete 14 sprints that transform Bowie Forever from a basic memorial feed into a full emotional memorial platform with reactions, comments, profiles, timeline, tags, albums, map, presence screen, animations, AI chat, and memory book export.

**Architecture:** Expo Router file-based routing with NativeWind styling, Firebase Firestore (real-time subscriptions) + Storage, Zustand for auth state. All UI text in Portuguese. Each sprint is self-contained — complete one before starting the next.

**Tech Stack:** Expo 55, React Native 0.83, expo-router, NativeWind/Tailwind, Firebase v12, Zustand, react-native-reanimated 4.2.1, expo-image-picker, expo-image, expo-linear-gradient, expo-sharing

**Color tokens:** `bg-cream` (background), `text-bowie-900` (headings), `bg-bowie-900` (primary buttons), `text-bowie-500` (secondary), `bg-bowie-50/100` (surfaces)

---

## Sprint 4 — Memory Detail Screen

**Goal:** Tap a memory card → opens a full-screen detail view with large media, author, timestamp, like count, and AI response.

### Task 4.1: Add memory detail route

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/memory/[memoryId].tsx`

**Step 1: Create the screen file**

```tsx
import { useLocalSearchParams, useRouter } from 'expo-router';
import { View, Text, ScrollView, Pressable, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import { useState, useEffect } from 'react';
import { getMemory, toggleLike } from '@bowie/firebase';
import { useAuthStore } from '../../../../../stores/authStore';
import type { Memory } from '@bowie/firebase';

export default function MemoryDetailScreen() {
  const { id: memorialId, memoryId } = useLocalSearchParams<{ id: string; memoryId: string }>();
  const [memory, setMemory] = useState<Memory | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    if (!memoryId) return;
    getMemory(memorialId, memoryId).then((m) => {
      setMemory(m);
      setLoading(false);
    });
  }, [memoryId, memorialId]);

  async function handleLike() {
    if (!user || !memory) return;
    const liked = memory.likes.includes(user.uid);
    await toggleLike(memorialId, memoryId, user.uid, liked);
    setMemory((prev) => prev ? {
      ...prev,
      likes: liked
        ? prev.likes.filter((id) => id !== user.uid)
        : [...prev.likes, user.uid],
    } : prev);
  }

  if (loading) {
    return (
      <SafeAreaView className="flex-1 bg-cream items-center justify-center">
        <ActivityIndicator color="#1e3a5f" />
      </SafeAreaView>
    );
  }

  if (!memory) {
    return (
      <SafeAreaView className="flex-1 bg-cream items-center justify-center">
        <Text className="text-gray-400">Memória não encontrada.</Text>
      </SafeAreaView>
    );
  }

  const liked = user ? memory.likes.includes(user.uid) : false;
  const date = memory.createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  }) ?? '';

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <ScrollView className="flex-1" contentContainerStyle={{ paddingBottom: 40 }}>
        {/* Header */}
        <View className="px-4 py-3 flex-row items-center gap-3">
          <Pressable onPress={() => router.back()}>
            <Text className="text-bowie-500 text-base">← Voltar</Text>
          </Pressable>
        </View>

        {/* Media */}
        {memory.mediaUrls.length > 0 && (
          <ScrollView horizontal pagingEnabled className="w-full h-72" showsHorizontalScrollIndicator={false}>
            {memory.mediaUrls.map((item, i) => (
              <Image
                key={i}
                source={{ uri: item.url }}
                style={{ width: 400, height: 288 }}
                contentFit="cover"
              />
            ))}
          </ScrollView>
        )}

        <View className="px-5 pt-5">
          {/* Author + timestamp */}
          <View className="flex-row items-center justify-between mb-3">
            <View className="flex-row items-center gap-2">
              <View className="w-9 h-9 rounded-full bg-bowie-100 items-center justify-center">
                <Text className="text-bowie-900 font-bold text-sm">
                  {memory.authorName.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View>
                <Text className="text-bowie-900 font-semibold text-sm">{memory.authorName}</Text>
                <Text className="text-gray-400 text-xs">{date}</Text>
              </View>
            </View>
            {/* Like button */}
            <Pressable onPress={handleLike} className="flex-row items-center gap-1.5 px-4 py-2 rounded-full bg-white border border-gray-200">
              <Text className="text-base">{liked ? '❤️' : '🤍'}</Text>
              <Text className="text-bowie-900 font-semibold text-sm">{memory.likes.length}</Text>
            </Pressable>
          </View>

          {/* Memory text */}
          <Text className="text-gray-700 text-base leading-6 mb-5">{memory.text}</Text>

          {/* AI response */}
          {memory.aiResponse && (
            <View className="bg-bowie-50 border border-bowie-100 rounded-2xl p-4">
              <Text className="text-bowie-500 font-semibold text-xs mb-2 uppercase tracking-wide">
                Resposta do memorial ✨
              </Text>
              <Text className="text-bowie-900 text-sm leading-5">{memory.aiResponse.text}</Text>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
```

**Step 2: Add `getMemory` to Firebase package**

Modify: `packages/firebase/src/memories.ts` — add this function:

```typescript
export async function getMemory(memorialId: string, memoryId: string): Promise<Memory | null> {
  const snap = await getDoc(doc(db, 'memorials', memorialId, 'memories', memoryId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as Memory;
}
```

Also add `getDoc` to the import at the top of memories.ts if not already there (check — it imports from `firebase/firestore`).

**Step 3: Export from index**

Modify: `packages/firebase/src/index.ts` — add `getMemory` to the memories export line.

**Step 4: Make memory cards tappable**

Modify: `packages/ui/src/MemoryCard.tsx`

Add `onPress` prop and wrap the card in a `Pressable`:

```tsx
// Add to props:
onPress?: () => void;

// Wrap the outer View in:
<Pressable onPress={onPress} className="active:opacity-80">
  {/* existing card content */}
</Pressable>
```

**Step 5: Wire up navigation in memorial detail screen**

Modify: `apps/mobile/app/(app)/memorial/[id].tsx`

In the FlatList `renderItem`, pass `onPress`:

```tsx
<MemoryCard
  key={item.id}
  memory={item}
  petName={memorial?.name ?? ''}
  currentUserId={user?.uid ?? ''}
  onLike={() => handleLike(item)}
  onPress={() => router.push(`/(app)/memorial/${id}/memory/${item.id}`)}
/>
```

**Step 6: Verify it works**
- Open the app at http://localhost:8083
- Navigate to a memorial → tap a memory card
- Should navigate to the detail screen showing the full memory

---

## Sprint 5 — Memory Reactions System

**Goal:** Replace simple likes with 4 emotional reactions: ❤️ Love, 😢 Miss you, 😂 Funny, 👍 Like.

### Task 5.1: Update Firestore data model

**Files:**
- Modify: `packages/firebase/src/types.ts`
- Modify: `packages/firebase/src/memories.ts`
- Modify: `packages/firebase/src/index.ts`

**Step 1: Add reactions type**

In `types.ts`, add after the Memory interface:

```typescript
export type ReactionType = 'love' | 'missYou' | 'funny' | 'like';

export interface Reactions {
  love: string[];     // user IDs
  missYou: string[];
  funny: string[];
  like: string[];
}
```

Update `Memory` interface — replace `likes: string[]` with:

```typescript
likes: string[];          // keep for backwards compat during migration
reactions?: Reactions;    // new reactions map
```

**Step 2: Add `toggleReaction` function to memories.ts**

```typescript
import type { ReactionType } from './types';

export async function toggleReaction(
  memorialId: string,
  memoryId: string,
  userId: string,
  reaction: ReactionType
): Promise<void> {
  const memoryRef = doc(db, 'memorials', memorialId, 'memories', memoryId);
  const snap = await getDoc(memoryRef);
  if (!snap.exists()) return;

  const data = snap.data();
  const reactions: Record<string, string[]> = data.reactions ?? {
    love: [], missYou: [], funny: [], like: [],
  };

  const currentList: string[] = reactions[reaction] ?? [];
  const alreadyReacted = currentList.includes(userId);

  // Remove from all reaction types first (one reaction per user)
  const updated: Record<string, string[]> = {
    love: (reactions.love ?? []).filter((id: string) => id !== userId),
    missYou: (reactions.missYou ?? []).filter((id: string) => id !== userId),
    funny: (reactions.funny ?? []).filter((id: string) => id !== userId),
    like: (reactions.like ?? []).filter((id: string) => id !== userId),
  };

  // Then add if not already on this reaction
  if (!alreadyReacted) {
    updated[reaction] = [...updated[reaction], userId];
  }

  await updateDoc(memoryRef, { reactions: updated });
}
```

Add `toggleReaction` and `ReactionType` to `index.ts` exports.

### Task 5.2: Build ReactionBar component

**Files:**
- Create: `packages/ui/src/ReactionBar.tsx`

```tsx
import { View, Text, Pressable } from 'react-native';
import type { Reactions, ReactionType } from '@bowie/firebase';

const REACTIONS: { type: ReactionType; emoji: string; label: string }[] = [
  { type: 'love',    emoji: '❤️',  label: 'Amor' },
  { type: 'missYou', emoji: '😢',  label: 'Saudades' },
  { type: 'funny',   emoji: '😂',  label: 'Engraçado' },
  { type: 'like',    emoji: '👍',  label: 'Curtir' },
];

interface ReactionBarProps {
  reactions?: Reactions;
  currentUserId: string;
  onReact: (type: ReactionType) => void;
}

export function ReactionBar({ reactions, currentUserId, onReact }: ReactionBarProps) {
  const r = reactions ?? { love: [], missYou: [], funny: [], like: [] };

  const userReaction = REACTIONS.find(({ type }) =>
    (r[type] ?? []).includes(currentUserId)
  )?.type;

  return (
    <View className="flex-row gap-2 mt-2">
      {REACTIONS.map(({ type, emoji, label }) => {
        const count = (r[type] ?? []).length;
        const active = userReaction === type;
        return (
          <Pressable
            key={type}
            onPress={() => onReact(type)}
            className={`flex-row items-center gap-1 px-3 py-1.5 rounded-full border ${
              active
                ? 'bg-bowie-100 border-bowie-300'
                : 'bg-white border-gray-200'
            }`}
          >
            <Text className="text-sm">{emoji}</Text>
            {count > 0 && (
              <Text className={`text-xs font-semibold ${active ? 'text-bowie-900' : 'text-gray-500'}`}>
                {count}
              </Text>
            )}
          </Pressable>
        );
      })}
    </View>
  );
}
```

Export from `packages/ui/src/index.ts`:
```typescript
export { ReactionBar } from './ReactionBar';
```

### Task 5.3: Wire reactions into MemoryCard and MemoryDetail

**Modify: `packages/ui/src/MemoryCard.tsx`**

Add props:
```tsx
onReact?: (type: ReactionType) => void;
```

Replace the existing like button section with `<ReactionBar>`:
```tsx
import { ReactionBar } from './ReactionBar';

// Inside card, replace like button with:
<ReactionBar
  reactions={memory.reactions}
  currentUserId={currentUserId}
  onReact={onReact ?? (() => {})}
/>
```

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

Add `handleReact` function:
```typescript
async function handleReact(memory: Memory, reactionType: ReactionType) {
  if (!user) return;
  await toggleReaction(id, memory.id, user.uid, reactionType);
}
```

Pass to MemoryCard:
```tsx
onReact={(type) => handleReact(item, type)}
```

**Modify: `apps/mobile/app/(app)/memorial/[id]/memory/[memoryId].tsx`**

Replace the like button with `<ReactionBar>` the same way.

---

## Sprint 6 — Comments on Memories

**Goal:** Tap "Comentar" on a memory detail → see and post threaded comments in real-time.

### Task 6.1: Add comments Firestore functions

**Files:**
- Modify: `packages/firebase/src/memories.ts`
- Modify: `packages/firebase/src/types.ts`
- Modify: `packages/firebase/src/index.ts`

**Step 1: Add Comment type to types.ts**

```typescript
export interface Comment {
  id: string;
  memoryId: string;
  authorId: string;
  authorName: string;
  text: string;
  createdAt: Timestamp;
}
```

**Step 2: Add comment functions to memories.ts**

```typescript
export async function addComment(
  memorialId: string,
  memoryId: string,
  data: { authorId: string; authorName: string; text: string }
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'memories', memoryId, 'comments'),
    { ...data, memoryId, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export function subscribeToComments(
  memorialId: string,
  memoryId: string,
  cb: (comments: Comment[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'memories', memoryId, 'comments'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Comment)))
  );
}
```

Ensure `orderBy` is imported from `firebase/firestore`.

Export `addComment`, `subscribeToComments`, `Comment` from `index.ts`.

### Task 6.2: Add comments section to Memory Detail screen

**Modify: `apps/mobile/app/(app)/memorial/[id]/memory/[memoryId].tsx`**

Add comments state and subscription:

```typescript
const [comments, setComments] = useState<Comment[]>([]);
const [commentText, setCommentText] = useState('');
const [sendingComment, setSendingComment] = useState(false);

useEffect(() => {
  if (!memoryId || !memorialId) return;
  return subscribeToComments(memorialId, memoryId, setComments);
}, [memorialId, memoryId]);

async function handleAddComment() {
  if (!user || !commentText.trim()) return;
  setSendingComment(true);
  await addComment(memorialId, memoryId, {
    authorId: user.uid,
    authorName: user.displayName ?? 'Anônimo',
    text: commentText.trim(),
  });
  setCommentText('');
  setSendingComment(false);
}
```

Add to the ScrollView after the AI response section:

```tsx
{/* Comments */}
<View className="mt-6">
  <Text className="text-bowie-900 font-semibold text-sm mb-3">
    Comentários ({comments.length})
  </Text>

  {comments.length === 0 && (
    <Text className="text-gray-400 text-sm mb-3">Seja o primeiro a comentar.</Text>
  )}

  {comments.map((c) => {
    const cDate = c.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') ?? '';
    return (
      <View key={c.id} className="flex-row gap-3 mb-4">
        <View className="w-8 h-8 rounded-full bg-bowie-100 items-center justify-center flex-shrink-0">
          <Text className="text-bowie-900 font-bold text-xs">
            {c.authorName.charAt(0).toUpperCase()}
          </Text>
        </View>
        <View className="flex-1 bg-white rounded-xl p-3">
          <Text className="text-bowie-900 font-semibold text-xs mb-0.5">{c.authorName}</Text>
          <Text className="text-gray-700 text-sm">{c.text}</Text>
          <Text className="text-gray-400 text-xs mt-1">{cDate}</Text>
        </View>
      </View>
    );
  })}

  {/* Comment input */}
  <View className="flex-row items-center gap-2 mt-2">
    <TextInput
      className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm text-gray-800"
      placeholder="Adicionar comentário..."
      placeholderTextColor="#9ca3af"
      value={commentText}
      onChangeText={setCommentText}
      multiline
    />
    <Pressable
      onPress={handleAddComment}
      disabled={!commentText.trim() || sendingComment}
      className="bg-bowie-900 rounded-xl px-4 py-2 disabled:opacity-50"
    >
      <Text className="text-white text-sm font-semibold">
        {sendingComment ? '...' : 'Enviar'}
      </Text>
    </Pressable>
  </View>
</View>
```

Add `TextInput` to RN imports at top of file.

---

## Sprint 7 — AI Toggle per Memorial

**Goal:** Add a Settings screen within a memorial where the owner can toggle AI responses on/off.

### Task 7.1: Add updateMemorial function

**Files:**
- Modify: `packages/firebase/src/memorials.ts`
- Modify: `packages/firebase/src/index.ts`

```typescript
export async function updateMemorial(
  memorialId: string,
  data: Partial<Pick<Memorial, 'aiEnabled' | 'name' | 'species' | 'breed' | 'heroImageUrl'>>
): Promise<void> {
  await updateDoc(doc(db, 'memorials', memorialId), data);
}
```

Export `updateMemorial` from index.ts.

### Task 7.2: Create Memorial Settings screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/settings.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, Pressable, Switch, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMemorial, updateMemorial, deleteMemorial } from '@bowie/firebase';
import { useAuthStore } from '../../../../../stores/authStore';
import type { Memorial } from '@bowie/firebase';

export default function MemorialSettingsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();

  useEffect(() => {
    getMemorial(id).then((m) => { setMemorial(m); setLoading(false); });
  }, [id]);

  async function toggleAI(value: boolean) {
    if (!memorial) return;
    setMemorial({ ...memorial, aiEnabled: value });
    await updateMemorial(id, { aiEnabled: value });
  }

  if (loading) return (
    <SafeAreaView className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </SafeAreaView>
  );

  const isOwner = memorial?.ownerId === user?.uid;

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 py-4">
        <Pressable onPress={() => router.back()} className="mb-5">
          <Text className="text-bowie-500 text-sm">← Voltar</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-bowie-900 mb-6">Configurações</Text>

        {/* AI Toggle */}
        <View className="bg-white rounded-2xl p-5 mb-4">
          <View className="flex-row items-center justify-between">
            <View className="flex-1 mr-4">
              <Text className="text-bowie-900 font-semibold text-base">Companheiro de Memória IA</Text>
              <Text className="text-gray-500 text-sm mt-1">
                Quando ativado, o memorial responde às memórias com uma mensagem carinhosa.
              </Text>
            </View>
            <Switch
              value={memorial?.aiEnabled ?? false}
              onValueChange={isOwner ? toggleAI : undefined}
              trackColor={{ false: '#e5e7eb', true: '#93c5fd' }}
              thumbColor={memorial?.aiEnabled ? '#1e3a5f' : '#9ca3af'}
              disabled={!isOwner}
            />
          </View>
          {!isOwner && (
            <Text className="text-gray-400 text-xs mt-3">
              Apenas o criador do memorial pode alterar esta configuração.
            </Text>
          )}
        </View>

        {/* Memorial info */}
        <View className="bg-white rounded-2xl p-5 mb-4">
          <Text className="text-bowie-900 font-semibold mb-1">{memorial?.name}</Text>
          <Text className="text-gray-500 text-sm">{memorial?.species}{memorial?.breed ? ` · ${memorial.breed}` : ''}</Text>
        </View>
      </View>
    </SafeAreaView>
  );
}
```

### Task 7.3: Add Settings button to memorial header

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

Add a settings gear button in the header area (near the back button):

```tsx
{/* In the header overlay area, add alongside the back button: */}
{user?.uid === memorial?.ownerId && (
  <Pressable
    onPress={() => router.push(`/(app)/memorial/${id}/settings`)}
    className="absolute top-12 right-4 w-9 h-9 rounded-full bg-black/30 items-center justify-center"
  >
    <Text className="text-white text-base">⚙️</Text>
  </Pressable>
)}
```

---

## Sprint 8 — User Profile System

**Goal:** Create a profile screen where users can see their name, avatar, and memorials they've contributed to.

### Task 8.1: Add avatar upload to Firebase

**Files:**
- Modify: `packages/firebase/src/auth.ts`
- Modify: `packages/firebase/src/index.ts`

```typescript
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { updateProfile } from 'firebase/auth';
import { auth, storage } from './config';

export async function uploadAvatar(userId: string, uri: string): Promise<string> {
  const response = await fetch(uri);
  const blob = await response.blob();
  const storageRef = ref(storage, `users/${userId}/avatar.jpg`);
  await uploadBytes(storageRef, blob);
  const url = await getDownloadURL(storageRef);

  // Update Firebase Auth profile
  if (auth.currentUser) {
    await updateProfile(auth.currentUser, { photoURL: url });
  }
  // Update Firestore user doc
  await updateDoc(doc(db, 'users', userId), { avatarUrl: url });
  return url;
}

export async function getUser(userId: string): Promise<User | null> {
  const snap = await getDoc(doc(db, 'users', userId));
  if (!snap.exists()) return null;
  return { id: snap.id, ...snap.data() } as User;
}
```

Import `updateProfile` from `firebase/auth`, `ref/uploadBytes/getDownloadURL` from `firebase/storage`, `storage` from `./config`. Export `uploadAvatar`, `getUser` from index.ts.

Note: `auth.ts` already imports `db` from `./config` for the user doc — verify this, and add if missing.

### Task 8.2: Create Profile screen

**Files:**
- Create: `apps/mobile/app/(app)/profile.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, Pressable, Alert, ActivityIndicator, ScrollView } from 'react-native';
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
```

### Task 8.3: Add Profile link to Home screen

**Modify: `apps/mobile/app/(app)/home.tsx`**

Add profile button in the header:

```tsx
<Pressable onPress={() => router.push('/(app)/profile')} className="w-9 h-9 rounded-full bg-bowie-100 items-center justify-center">
  <Text className="text-bowie-900 font-bold text-sm">
    {user?.displayName?.charAt(0).toUpperCase() ?? '?'}
  </Text>
</Pressable>
```

Place it next to the `+ Novo` button in the header row.

---

## Sprint 9 — Timeline View

**Goal:** Add a Timeline tab to the memorial showing memories grouped by year/month in chronological order.

### Task 9.1: Create Timeline screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/timeline.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, FlatList, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToMemories } from '@bowie/firebase';
import type { Memory } from '@bowie/firebase';

interface TimelineGroup {
  label: string;       // e.g. "Março 2024"
  memories: Memory[];
}

function groupByMonth(memories: Memory[]): TimelineGroup[] {
  // Sort oldest first for timeline
  const sorted = [...memories].sort(
    (a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0)
  );

  const groups: Record<string, Memory[]> = {};
  for (const m of sorted) {
    const date = m.createdAt?.toDate?.() ?? new Date();
    const label = date.toLocaleDateString('pt-BR', { month: 'long', year: 'numeric' });
    const key = `${date.getFullYear()}-${String(date.getMonth()).padStart(2, '0')}`;
    if (!groups[key]) groups[key] = [];
    groups[key].push(m);
  }

  return Object.entries(groups)
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([, memories]) => ({
      label: memories[0].createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
        month: 'long', year: 'numeric',
      }) ?? '',
      memories,
    }));
}

export default function TimelineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [groups, setGroups] = useState<TimelineGroup[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    return subscribeToMemories(id, (memories) => {
      setGroups(groupByMonth(memories));
      setLoading(false);
    });
  }, [id]);

  if (loading) return (
    <View className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </View>
  );

  if (groups.length === 0) return (
    <View className="flex-1 bg-cream items-center justify-center px-8">
      <Text className="text-4xl mb-3">⏳</Text>
      <Text className="text-bowie-900 font-semibold text-center">Nenhuma lembrança ainda.</Text>
      <Text className="text-gray-400 text-sm text-center mt-1">
        As lembranças aparecerão aqui organizadas por período.
      </Text>
    </View>
  );

  return (
    <FlatList
      data={groups}
      keyExtractor={(g) => g.label}
      contentContainerStyle={{ paddingVertical: 16, paddingHorizontal: 20 }}
      renderItem={({ item: group }) => (
        <View className="mb-6">
          {/* Month label */}
          <View className="flex-row items-center gap-3 mb-3">
            <View className="w-3 h-3 rounded-full bg-bowie-500" />
            <Text className="text-bowie-900 font-bold text-base capitalize">{group.label}</Text>
            <View className="flex-1 h-px bg-bowie-100" />
          </View>

          {/* Memory thumbnails */}
          {group.memories.map((m) => (
            <View key={m.id} className="ml-6 mb-3 bg-white rounded-xl p-3 flex-row gap-3">
              {m.mediaUrls[0] && (
                <Image
                  source={{ uri: m.mediaUrls[0].url }}
                  style={{ width: 56, height: 56, borderRadius: 8 }}
                  contentFit="cover"
                />
              )}
              <View className="flex-1">
                <Text className="text-gray-700 text-sm" numberOfLines={2}>{m.text}</Text>
                <Text className="text-gray-400 text-xs mt-1">
                  {m.createdAt?.toDate?.()?.toLocaleDateString('pt-BR') ?? ''}
                  {' · '}{m.authorName}
                </Text>
              </View>
            </View>
          ))}
        </View>
      )}
    />
  );
}
```

### Task 9.2: Add Timeline tab to memorial navigation

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

The memorial detail screen has a manual tab bar (Lembranças | Galeria | Membros). Add a fourth tab:

```tsx
// In the tabs array / tab bar section, add:
<Pressable
  onPress={() => router.push(`/(app)/memorial/${id}/timeline`)}
  className="flex-1 py-3 items-center"
>
  <Text className="text-sm font-semibold text-gray-400">Linha do Tempo</Text>
</Pressable>
```

Note: If the current implementation renders tabs as inline in `[id].tsx` with a `selectedTab` state, add `'timeline'` as an option. If each tab is a separate route, create the file as above and link. Check the actual implementation first — the current app has tabs rendered inline.

**Looking at the current `[id].tsx`:** The tabs (Lembranças, Galeria, Membros) navigate to separate routes. Galeria → `/(app)/memorial/[id]/gallery`, Membros → `/(app)/memorial/[id]/members`. So the Timeline tab just needs to `router.push` to the new route. Done.

---

## Sprint 10 — Memory Tags & Moments

**Goal:** Users can tag memories (e.g. "parque", "sofá", "engraçado") and filter the feed by tag.

### Task 10.1: Update Memory type with tags

**Modify: `packages/firebase/src/types.ts`**

Add `tags?: string[]` to the Memory interface:

```typescript
interface Memory {
  // ... existing fields ...
  tags?: string[];    // e.g. ['parque', 'engraçado', 'amigos']
}
```

### Task 10.2: Update addMemory to accept tags

**Modify: `packages/firebase/src/memories.ts`**

In the `addMemory` function signature and Firestore write, add:
```typescript
// In the data parameter type:
tags?: string[];

// In addDoc call, include:
tags: data.tags ?? [],
```

### Task 10.3: Build TagSelector component

**Files:**
- Create: `packages/ui/src/TagSelector.tsx`

```tsx
import { useState } from 'react';
import { View, Text, Pressable, TextInput, ScrollView } from 'react-native';

const SUGGESTED_TAGS = [
  'parque', 'sofá', 'passeio', 'brincadeira', 'comida',
  'amigos', 'família', 'engraçado', 'carinhoso', 'protetor',
  'praia', 'viagem', 'veterinário', 'filhote',
];

interface TagSelectorProps {
  selected: string[];
  onChange: (tags: string[]) => void;
}

export function TagSelector({ selected, onChange }: TagSelectorProps) {
  const [custom, setCustom] = useState('');

  function toggleTag(tag: string) {
    if (selected.includes(tag)) {
      onChange(selected.filter((t) => t !== tag));
    } else if (selected.length < 5) {
      onChange([...selected, tag]);
    }
  }

  function addCustom() {
    const t = custom.trim().toLowerCase();
    if (t && !selected.includes(t) && selected.length < 5) {
      onChange([...selected, t]);
      setCustom('');
    }
  }

  return (
    <View className="mt-2">
      <Text className="text-gray-500 text-xs mb-2">Tags (máx. 5)</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="mb-2">
        <View className="flex-row gap-2 pr-4">
          {SUGGESTED_TAGS.map((tag) => {
            const active = selected.includes(tag);
            return (
              <Pressable
                key={tag}
                onPress={() => toggleTag(tag)}
                className={`px-3 py-1.5 rounded-full border ${
                  active ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'
                }`}
              >
                <Text className={`text-xs font-medium ${active ? 'text-white' : 'text-gray-600'}`}>
                  #{tag}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>
      {/* Custom tag input */}
      <View className="flex-row gap-2">
        <TextInput
          className="flex-1 bg-white border border-gray-200 rounded-xl px-3 py-2 text-sm"
          placeholder="Tag personalizada..."
          placeholderTextColor="#9ca3af"
          value={custom}
          onChangeText={setCustom}
          onSubmitEditing={addCustom}
          returnKeyType="done"
        />
        <Pressable onPress={addCustom} className="bg-bowie-100 rounded-xl px-3 py-2">
          <Text className="text-bowie-900 font-semibold text-sm">+</Text>
        </Pressable>
      </View>
    </View>
  );
}
```

Export from `packages/ui/src/index.ts`.

### Task 10.4: Add TagSelector to MemoryInput

**Modify: `packages/ui/src/MemoryInput.tsx`**

Add tags state and TagSelector below the text input area:

```tsx
const [tags, setTags] = useState<string[]>([]);
const [showTags, setShowTags] = useState(false);

// In the onSend call, pass tags:
await onSend(text, media, tags);
// Reset: setTags([]);
```

Update `onSend` prop type:
```typescript
onSend: (text: string, media: MediaItem[], tags: string[]) => Promise<void>;
```

Add tag toggle button next to media picker:
```tsx
<Pressable onPress={() => setShowTags(!showTags)}>
  <Text className="text-base">{showTags ? '🏷️' : '🏷'}</Text>
</Pressable>

{showTags && <TagSelector selected={tags} onChange={setTags} />}
```

### Task 10.5: Add tag filtering to memorial feed

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

Add a horizontal scrollable tag filter bar above the memories list:

```tsx
// State:
const [activeTag, setActiveTag] = useState<string | null>(null);

// Derive all unique tags from memories:
const allTags = Array.from(new Set(memories.flatMap((m) => m.tags ?? [])));

// Filter memories:
const filteredMemories = activeTag
  ? memories.filter((m) => m.tags?.includes(activeTag))
  : memories;

// Tag filter bar (above FlatList):
{allTags.length > 0 && (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} className="px-4 mb-2">
    <View className="flex-row gap-2">
      <Pressable
        onPress={() => setActiveTag(null)}
        className={`px-3 py-1.5 rounded-full border ${!activeTag ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'}`}
      >
        <Text className={`text-xs font-medium ${!activeTag ? 'text-white' : 'text-gray-600'}`}>Todas</Text>
      </Pressable>
      {allTags.map((tag) => (
        <Pressable
          key={tag}
          onPress={() => setActiveTag(activeTag === tag ? null : tag)}
          className={`px-3 py-1.5 rounded-full border ${activeTag === tag ? 'bg-bowie-900 border-bowie-900' : 'bg-white border-gray-200'}`}
        >
          <Text className={`text-xs font-medium ${activeTag === tag ? 'text-white' : 'text-gray-600'}`}>#{tag}</Text>
        </Pressable>
      ))}
    </View>
  </ScrollView>
)}
```

Update `onSend` handler to pass tags to `addMemory`.

---

## Sprint 11 — Album System

**Goal:** A curated Albums tab in the gallery where users can organize photos into named collections.

### Task 11.1: Add album Firestore functions

**Files:**
- Create: `packages/firebase/src/albums.ts`
- Modify: `packages/firebase/src/index.ts`
- Modify: `packages/firebase/src/types.ts`

**Add Album type to types.ts:**

```typescript
export interface Album {
  id: string;
  memorialId: string;
  name: string;
  coverUrl?: string;
  mediaUrls: MediaItem[];
  createdAt: Timestamp;
}
```

**Create albums.ts:**

```typescript
import {
  collection, doc, addDoc, updateDoc, deleteDoc,
  onSnapshot, serverTimestamp, query, orderBy,
} from 'firebase/firestore';
import { db } from './config';
import type { Album, MediaItem } from './types';

export async function createAlbum(
  memorialId: string,
  name: string
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'albums'),
    { memorialId, name, mediaUrls: [], coverUrl: null, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export async function addToAlbum(
  memorialId: string,
  albumId: string,
  items: MediaItem[]
): Promise<void> {
  const ref = doc(db, 'memorials', memorialId, 'albums', albumId);
  const snap = await (await import('firebase/firestore')).getDoc(ref);
  if (!snap.exists()) return;
  const existing: MediaItem[] = snap.data().mediaUrls ?? [];
  const merged = [...existing, ...items.filter(
    (i) => !existing.some((e) => e.url === i.url)
  )];
  await updateDoc(ref, {
    mediaUrls: merged,
    coverUrl: merged[0]?.url ?? null,
  });
}

export function subscribeToAlbums(
  memorialId: string,
  cb: (albums: Album[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'albums'),
    orderBy('createdAt', 'asc')
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Album)))
  );
}

export async function deleteAlbum(memorialId: string, albumId: string): Promise<void> {
  await deleteDoc(doc(db, 'memorials', memorialId, 'albums', albumId));
}
```

Export all from index.ts.

### Task 11.2: Create Albums screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/albums.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, FlatList, Pressable, Modal, TextInput, Alert, ActivityIndicator } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToAlbums, createAlbum } from '@bowie/firebase';
import type { Album } from '@bowie/firebase';

export default function AlbumsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [albums, setAlbums] = useState<Album[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCreate, setShowCreate] = useState(false);
  const [newName, setNewName] = useState('');

  useEffect(() => {
    return subscribeToAlbums(id, (a) => { setAlbums(a); setLoading(false); });
  }, [id]);

  async function handleCreate() {
    if (!newName.trim()) return;
    await createAlbum(id, newName.trim());
    setNewName('');
    setShowCreate(false);
  }

  if (loading) return (
    <View className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 pt-4 pb-2 flex-row items-center justify-between">
        <Text className="text-xl font-bold text-bowie-900">Álbuns</Text>
        <Pressable onPress={() => setShowCreate(true)} className="bg-bowie-900 rounded-xl px-4 py-2">
          <Text className="text-white text-sm font-semibold">+ Novo álbum</Text>
        </Pressable>
      </View>

      {albums.length === 0 ? (
        <View className="flex-1 items-center justify-center px-8">
          <Text className="text-4xl mb-3">🗂️</Text>
          <Text className="text-bowie-900 font-semibold text-center">Nenhum álbum ainda.</Text>
          <Text className="text-gray-400 text-sm text-center mt-1">Crie álbuns para organizar as fotos.</Text>
        </View>
      ) : (
        <FlatList
          data={albums}
          keyExtractor={(a) => a.id}
          numColumns={2}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          columnWrapperStyle={{ gap: 12 }}
          renderItem={({ item }) => (
            <View className="flex-1 rounded-2xl overflow-hidden bg-white">
              {item.coverUrl ? (
                <Image
                  source={{ uri: item.coverUrl }}
                  style={{ width: '100%', height: 120 }}
                  contentFit="cover"
                />
              ) : (
                <View className="h-28 bg-bowie-50 items-center justify-center">
                  <Text className="text-4xl">🖼️</Text>
                </View>
              )}
              <View className="p-3">
                <Text className="text-bowie-900 font-semibold text-sm">{item.name}</Text>
                <Text className="text-gray-400 text-xs">{item.mediaUrls.length} fotos</Text>
              </View>
            </View>
          )}
        />
      )}

      {/* Create album modal */}
      <Modal visible={showCreate} transparent animationType="fade">
        <Pressable className="flex-1 bg-black/40 items-center justify-center" onPress={() => setShowCreate(false)}>
          <Pressable className="bg-white rounded-2xl p-6 mx-6 w-80">
            <Text className="text-bowie-900 font-bold text-lg mb-4">Novo Álbum</Text>
            <TextInput
              className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-base mb-4"
              placeholder="Nome do álbum..."
              placeholderTextColor="#9ca3af"
              value={newName}
              onChangeText={setNewName}
              autoFocus
            />
            <View className="flex-row gap-3">
              <Pressable onPress={() => setShowCreate(false)} className="flex-1 border border-gray-200 rounded-xl py-3 items-center">
                <Text className="text-gray-600 font-semibold">Cancelar</Text>
              </Pressable>
              <Pressable onPress={handleCreate} className="flex-1 bg-bowie-900 rounded-xl py-3 items-center">
                <Text className="text-white font-semibold">Criar</Text>
              </Pressable>
            </View>
          </Pressable>
        </Pressable>
      </Modal>
    </SafeAreaView>
  );
}
```

### Task 11.3: Link Albums from gallery tab

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

Add "Álbuns" as a new tab option linking to the albums screen, same way Gallery and Members are linked.

---

## Sprint 12 — Map Memories

**Goal:** Display memories with location data on an interactive map with pins.

### Task 12.1: Install react-native-maps

```bash
cd apps/mobile
npx expo install react-native-maps
```

This installs the Expo-compatible map package.

### Task 12.2: Update Memory type with location

**Modify: `packages/firebase/src/types.ts`**

```typescript
export interface MemoryLocation {
  lat: number;
  lng: number;
  name?: string;   // e.g. "Parque Ibirapuera"
}

// In Memory interface, add:
location?: MemoryLocation;
```

### Task 12.3: Add location picker to MemoryInput

**Modify: `packages/ui/src/MemoryInput.tsx`**

Add a location toggle button. On web, use the browser Geolocation API. On native, use expo-location.

Install: `cd apps/mobile && npx expo install expo-location`

```tsx
import * as Location from 'expo-location';
import { Platform } from 'react-native';

const [location, setLocation] = useState<{ lat: number; lng: number; name: string } | null>(null);

async function handleAddLocation() {
  if (location) { setLocation(null); return; }
  if (Platform.OS === 'web') {
    navigator.geolocation.getCurrentPosition(
      (pos) => setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'Local atual' }),
      () => Alert.alert('Erro', 'Não foi possível obter localização.')
    );
    return;
  }
  const { status } = await Location.requestForegroundPermissionsAsync();
  if (status !== 'granted') return;
  const pos = await Location.getCurrentPositionAsync({});
  setLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude, name: 'Local atual' });
}
```

Add location button to input row. Show location pill when set:
```tsx
{location && (
  <View className="flex-row items-center gap-1 px-2 py-1 bg-bowie-50 rounded-full">
    <Text className="text-xs">📍</Text>
    <Text className="text-xs text-bowie-900">{location.name}</Text>
    <Pressable onPress={() => setLocation(null)}><Text className="text-xs text-gray-400">×</Text></Pressable>
  </View>
)}
```

Update `onSend` prop type to include location:
```typescript
onSend: (text: string, media: MediaItem[], tags: string[], location?: MemoryLocation) => Promise<void>;
```

### Task 12.4: Update addMemory to store location

**Modify: `packages/firebase/src/memories.ts`**

In `addMemory` data type and addDoc call:
```typescript
location?: MemoryLocation;
// In addDoc: location: data.location ?? null,
```

### Task 12.5: Create Map screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/map.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { subscribeToMemories } from '@bowie/firebase';
import type { Memory } from '@bowie/firebase';

export default function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    return subscribeToMemories(id, (m) => { setMemories(m); setLoading(false); });
  }, [id]);

  const located = memories.filter((m) => m.location);

  if (loading) return (
    <View className="flex-1 bg-cream items-center justify-center">
      <ActivityIndicator color="#1e3a5f" />
    </View>
  );

  if (Platform.OS === 'web') {
    return (
      <View className="flex-1 bg-cream items-center justify-center px-8">
        <Text className="text-4xl mb-3">🗺️</Text>
        <Text className="text-bowie-900 font-semibold text-center">Mapa disponível no app móvel.</Text>
        <Text className="text-gray-400 text-sm text-center mt-1">
          {located.length} memória(s) com localização.
        </Text>
      </View>
    );
  }

  // Dynamic import only on native (react-native-maps not web-compatible)
  const MapView = require('react-native-maps').default;
  const { Marker, Callout } = require('react-native-maps');

  const hasLocation = located.length > 0;
  const initialRegion = hasLocation ? {
    latitude: located[0].location!.lat,
    longitude: located[0].location!.lng,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
  } : {
    latitude: -23.55,
    longitude: -46.63,
    latitudeDelta: 0.1,
    longitudeDelta: 0.1,
  };

  return (
    <MapView style={{ flex: 1 }} initialRegion={initialRegion}>
      {located.map((m) => (
        <Marker
          key={m.id}
          coordinate={{ latitude: m.location!.lat, longitude: m.location!.lng }}
          title={m.location?.name ?? 'Memória'}
          description={m.text.slice(0, 60)}
        />
      ))}
    </MapView>
  );
}
```

Add Map tab to memorial navigation same as other tabs.

---

## Sprint 13 — Presence Screen

**Goal:** The memorial opens to an emotional "presence" landing screen: Bowie's name, a calm atmosphere, minimal UI, entry to the feed.

### Task 13.1: Create Presence screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

```tsx
import { useEffect } from 'react';
import { View, Text, Pressable, StatusBar } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Image } from 'expo-image';
import { LinearGradient } from 'expo-linear-gradient';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';
import { getMemorial } from '@bowie/firebase';
import { useState } from 'react';
import type { Memorial } from '@bowie/firebase';

export default function PresenceScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const router = useRouter();

  // Breathing animation
  const scale = useSharedValue(1);
  const opacity = useSharedValue(0.85);

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    scale.value = withRepeat(
      withTiming(1.04, { duration: 3000, easing: Easing.inOut(Easing.sine) }),
      -1,
      true
    );
    opacity.value = withRepeat(
      withTiming(1, { duration: 3000, easing: Easing.inOut(Easing.sine) }),
      -1,
      true
    );
  }, [id]);

  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
    opacity: opacity.value,
  }));

  return (
    <View className="flex-1">
      <StatusBar barStyle="light-content" />

      {/* Background */}
      <LinearGradient
        colors={['#0f2540', '#1e3a5f', '#2d5a8e']}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        {/* Hero image with breathing */}
        {memorial?.heroImageUrl ? (
          <Animated.View style={[{ width: 220, height: 220, borderRadius: 110, overflow: 'hidden', marginBottom: 32 }, animStyle]}>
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
        <Text className="text-white text-5xl font-bold mb-2">{memorial?.name ?? ''}</Text>
        <Text className="text-bowie-300 text-sm tracking-widest uppercase mb-16">— Living Memorial —</Text>

        {/* Enter button */}
        <Pressable
          onPress={() => router.push(`/(app)/memorial/${id}`)}
          className="border border-white/30 rounded-full px-10 py-3"
        >
          <Text className="text-white/80 text-sm tracking-wider">Entrar</Text>
        </Pressable>

        {/* Back */}
        <Pressable
          onPress={() => router.back()}
          className="absolute top-14 left-5"
        >
          <Text className="text-white/60 text-sm">← Voltar</Text>
        </Pressable>
      </LinearGradient>
    </View>
  );
}
```

### Task 13.2: Make memorial cards on home screen open presence screen

**Modify: `apps/mobile/app/(app)/home.tsx`**

Change the `onPress` of each memorial card from navigating to `/(app)/memorial/${id}` to `/(app)/memorial/${id}/presence`.

---

## Sprint 14 — Environment System

**Goal:** Users can switch between environment themes on the Presence screen (Open Field, Park, White Space).

### Task 14.1: Add environment preference to memorial

**Modify: `packages/firebase/src/types.ts`**

```typescript
export type PresenceEnvironment = 'field' | 'park' | 'white' | 'night';

// In Memorial interface, add:
environment?: PresenceEnvironment;
```

**Modify: `packages/firebase/src/memorials.ts`**

`updateMemorial` already accepts `Partial<Memorial>` — no changes needed if we add the field to types and pass it through.

### Task 14.2: Build environment themes

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/environments.ts`

```typescript
import type { PresenceEnvironment } from '@bowie/firebase';

export interface Environment {
  id: PresenceEnvironment;
  label: string;
  emoji: string;
  gradient: [string, string, string];
  accentColor: string;
}

export const ENVIRONMENTS: Environment[] = [
  {
    id: 'night',
    label: 'Noite Estrelada',
    emoji: '🌌',
    gradient: ['#0a0f1e', '#1a1f3e', '#2a2f5e'],
    accentColor: '#93c5fd',
  },
  {
    id: 'field',
    label: 'Campo Aberto',
    emoji: '🌿',
    gradient: ['#1a3a2a', '#2d5a3f', '#3d7a54'],
    accentColor: '#86efac',
  },
  {
    id: 'park',
    label: 'Parque',
    emoji: '🌳',
    gradient: ['#1e3a1e', '#2d5a2d', '#3d7a3d'],
    accentColor: '#bbf7d0',
  },
  {
    id: 'white',
    label: 'Espaço Memorial',
    emoji: '🕊️',
    gradient: ['#e8e8e8', '#f5f5f5', '#ffffff'],
    accentColor: '#1e3a5f',
  },
];
```

### Task 14.3: Update Presence screen to use environment

**Modify: `apps/mobile/app/(app)/memorial/[id]/presence.tsx`**

1. Fetch environment from memorial data
2. Look up the active `Environment` from `ENVIRONMENTS`
3. Pass gradient/colors from environment to `LinearGradient`
4. Add environment selector (small icons at bottom):

```tsx
import { ENVIRONMENTS } from './environments';
import { updateMemorial } from '@bowie/firebase';

// Derive active environment:
const activeEnv = ENVIRONMENTS.find((e) => e.id === (memorial?.environment ?? 'night'))
  ?? ENVIRONMENTS[0];

// Replace the hardcoded gradient with:
<LinearGradient colors={activeEnv.gradient} style={{ flex: 1, ... }}>

// Add environment switcher below the Enter button:
<View className="flex-row gap-4 mt-8">
  {ENVIRONMENTS.map((env) => (
    <Pressable
      key={env.id}
      onPress={async () => {
        if (!memorial) return;
        setMemorial({ ...memorial, environment: env.id });
        await updateMemorial(id, { environment: env.id });
      }}
      className={`w-10 h-10 rounded-full items-center justify-center ${
        activeEnv.id === env.id ? 'bg-white/20 border-2 border-white/60' : ''
      }`}
    >
      <Text className="text-xl">{env.emoji}</Text>
    </Pressable>
  ))}
</View>
```

---

## Sprint 15 — Bowie Animation System

**Goal:** On the Presence screen, the pet avatar cycles through life-like animation states.

### Task 15.1: Build animation state machine

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/usePetAnimation.ts`

```typescript
import { useEffect, useRef } from 'react';
import { useSharedValue, withRepeat, withTiming, withSequence, Easing, withDelay } from 'react-native-reanimated';

export type PetState = 'breathing' | 'tailWag' | 'lying' | 'observing';

export function usePetAnimation() {
  const scale = useSharedValue(1);
  const rotate = useSharedValue(0);
  const translateY = useSharedValue(0);
  const stateRef = useRef<PetState>('breathing');

  function breathe() {
    stateRef.current = 'breathing';
    scale.value = withRepeat(
      withTiming(1.04, { duration: 3000, easing: Easing.inOut(Easing.sine) }),
      -1, true
    );
    rotate.value = withTiming(0, { duration: 500 });
    translateY.value = withRepeat(
      withTiming(-4, { duration: 3000, easing: Easing.inOut(Easing.sine) }),
      -1, true
    );
  }

  function tailWag() {
    stateRef.current = 'tailWag';
    rotate.value = withRepeat(
      withSequence(
        withTiming(5, { duration: 150 }),
        withTiming(-5, { duration: 150 }),
      ),
      6, true
    );
  }

  function lying() {
    stateRef.current = 'lying';
    translateY.value = withTiming(20, { duration: 800, easing: Easing.out(Easing.cubic) });
    scale.value = withTiming(1.1, { duration: 800 });
    rotate.value = withTiming(0, { duration: 500 });
  }

  function observing() {
    stateRef.current = 'observing';
    translateY.value = withTiming(0, { duration: 500 });
    scale.value = withTiming(1, { duration: 300 });
    rotate.value = withSequence(
      withTiming(8, { duration: 600 }),
      withDelay(1500, withTiming(0, { duration: 600 }))
    );
  }

  useEffect(() => {
    breathe();
    // Cycle through states
    const interval = setInterval(() => {
      const states: PetState[] = ['breathing', 'tailWag', 'lying', 'observing', 'breathing', 'breathing'];
      const next = states[Math.floor(Math.random() * states.length)];
      if (next === 'tailWag') tailWag();
      else if (next === 'lying') lying();
      else if (next === 'observing') observing();
      else breathe();
    }, 6000);
    return () => clearInterval(interval);
  }, []);

  return { scale, rotate, translateY };
}
```

### Task 15.2: Integrate animation hook into Presence screen

**Modify: `apps/mobile/app/(app)/memorial/[id]/presence.tsx`**

Replace the manual `useSharedValue` setup with the hook:

```tsx
import { usePetAnimation } from './usePetAnimation';

// Replace existing animation values:
const { scale, rotate, translateY } = usePetAnimation();

// Update animStyle:
const animStyle = useAnimatedStyle(() => ({
  transform: [
    { scale: scale.value },
    { rotate: `${rotate.value}deg` },
    { translateY: translateY.value },
  ],
}));
```

---

## Sprint 16 — Memorial Chat Agent UI

**Goal:** A chat interface where users can talk about the pet — the AI uses stored memories as context.

### Task 16.1: Add chat messages Firestore functions

**Files:**
- Create: `packages/firebase/src/chat.ts`
- Modify: `packages/firebase/src/types.ts`
- Modify: `packages/firebase/src/index.ts`

**Add ChatMessage type to types.ts:**

```typescript
export interface ChatMessage {
  id: string;
  memorialId: string;
  role: 'user' | 'assistant';
  text: string;
  createdAt: Timestamp;
}
```

**Create chat.ts:**

```typescript
import {
  collection, addDoc, onSnapshot,
  query, orderBy, serverTimestamp, limit,
} from 'firebase/firestore';
import { db } from './config';
import type { ChatMessage } from './types';

export async function addChatMessage(
  memorialId: string,
  role: 'user' | 'assistant',
  text: string
): Promise<string> {
  const ref = await addDoc(
    collection(db, 'memorials', memorialId, 'chat'),
    { memorialId, role, text, createdAt: serverTimestamp() }
  );
  return ref.id;
}

export function subscribeToChat(
  memorialId: string,
  cb: (messages: ChatMessage[]) => void
): () => void {
  const q = query(
    collection(db, 'memorials', memorialId, 'chat'),
    orderBy('createdAt', 'asc'),
    limit(50)
  );
  return onSnapshot(q, (snap) =>
    cb(snap.docs.map((d) => ({ id: d.id, ...d.data() } as ChatMessage)))
  );
}
```

Export from index.ts.

### Task 16.2: Create Memorial Chat screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/chat.tsx`

```tsx
import { useState, useEffect, useRef } from 'react';
import {
  View, Text, FlatList, TextInput, Pressable,
  KeyboardAvoidingView, Platform, ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  addChatMessage, subscribeToChat, subscribeToMemories, getMemorial,
} from '@bowie/firebase';
import { useAuthStore } from '../../../../../stores/authStore';
import type { ChatMessage, Memory, Memorial } from '@bowie/firebase';

export default function ChatScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [input, setInput] = useState('');
  const [thinking, setThinking] = useState(false);
  const { user } = useAuthStore();
  const router = useRouter();
  const listRef = useRef<FlatList>(null);

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    const unsub1 = subscribeToChat(id, setMessages);
    const unsub2 = subscribeToMemories(id, setMemories);
    return () => { unsub1(); unsub2(); };
  }, [id]);

  async function handleSend() {
    if (!input.trim() || thinking) return;
    const userText = input.trim();
    setInput('');
    await addChatMessage(id, 'user', userText);

    setThinking(true);
    // Build context from memories for the AI prompt
    const memoryContext = memories
      .slice(0, 15)
      .map((m) => `- ${m.authorName}: "${m.text}"`)
      .join('\n');

    // Call a Cloud Function (or use a simple client-side placeholder)
    // For now, store a placeholder — replace with actual Cloud Function call when Blaze is active
    const aiText = `[Resposta da IA sobre ${memorial?.name} — configure Cloud Functions no plano Blaze para ativar.]`;
    await addChatMessage(id, 'assistant', aiText);
    setThinking(false);
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        {/* Header */}
        <View className="px-4 py-3 flex-row items-center gap-3 border-b border-gray-100 bg-white">
          <Pressable onPress={() => router.back()}>
            <Text className="text-bowie-500">←</Text>
          </Pressable>
          <View className="flex-1">
            <Text className="text-bowie-900 font-bold text-base">Conversar sobre {memorial?.name}</Text>
            <Text className="text-gray-400 text-xs">Guardian de memórias ✨</Text>
          </View>
        </View>

        {/* Messages */}
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          contentContainerStyle={{ padding: 16, gap: 12 }}
          onContentSizeChange={() => listRef.current?.scrollToEnd({ animated: true })}
          renderItem={({ item }) => (
            <View className={`flex-row ${item.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              <View
                className={`max-w-[80%] rounded-2xl px-4 py-3 ${
                  item.role === 'user'
                    ? 'bg-bowie-900 rounded-br-sm'
                    : 'bg-white border border-bowie-100 rounded-bl-sm'
                }`}
              >
                <Text className={`text-sm leading-5 ${item.role === 'user' ? 'text-white' : 'text-bowie-900'}`}>
                  {item.text}
                </Text>
              </View>
            </View>
          )}
          ListEmptyComponent={
            <View className="items-center py-12">
              <Text className="text-4xl mb-3">💬</Text>
              <Text className="text-bowie-900 font-semibold">Comece uma conversa</Text>
              <Text className="text-gray-400 text-sm mt-1 text-center">
                Pergunte sobre {memorial?.name}, peça uma homenagem ou relembre momentos especiais.
              </Text>
            </View>
          }
        />

        {/* Thinking indicator */}
        {thinking && (
          <View className="px-4 pb-2 flex-row items-center gap-2">
            <ActivityIndicator size="small" color="#3b82f6" />
            <Text className="text-bowie-500 text-sm italic">Pensando...</Text>
          </View>
        )}

        {/* Input */}
        <View className="flex-row items-center gap-2 px-4 py-3 bg-white border-t border-gray-100">
          <TextInput
            className="flex-1 bg-gray-50 border border-gray-200 rounded-2xl px-4 py-2.5 text-sm text-gray-800"
            placeholder={`Pergunte sobre ${memorial?.name ?? 'o pet'}...`}
            placeholderTextColor="#9ca3af"
            value={input}
            onChangeText={setInput}
            multiline
            onSubmitEditing={handleSend}
          />
          <Pressable
            onPress={handleSend}
            disabled={!input.trim() || thinking}
            className="w-10 h-10 bg-bowie-900 rounded-full items-center justify-center disabled:opacity-50"
          >
            <Text className="text-white text-base">↑</Text>
          </Pressable>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
```

### Task 16.3: Add Chat entry point to memorial

**Modify: `apps/mobile/app/(app)/memorial/[id].tsx`**

Add a chat button (💬) in the memorial header, alongside the settings button, that navigates to the chat screen.

---

## Sprint 17 — Memory Book Generator

**Goal:** Generate a shareable memorial PDF/page summarizing the pet's life: photos, memories, timeline, tribute.

### Task 17.1: Install expo-print

```bash
cd apps/mobile && npx expo install expo-print expo-file-system
```

### Task 17.2: Build HTML template generator

**Files:**
- Create: `apps/mobile/utils/memoryBookTemplate.ts`

```typescript
import type { Memorial, Memory } from '@bowie/firebase';

export function generateMemoryBookHTML(memorial: Memorial, memories: Memory[]): string {
  const sorted = [...memories].sort(
    (a, b) => (a.createdAt?.seconds ?? 0) - (b.createdAt?.seconds ?? 0)
  );

  const memoriesHTML = sorted.map((m) => {
    const date = m.createdAt?.toDate?.()?.toLocaleDateString('pt-BR', {
      day: '2-digit', month: 'long', year: 'numeric',
    }) ?? '';
    const photoHTML = m.mediaUrls[0]
      ? `<img src="${m.mediaUrls[0].url}" style="width:100%;max-height:300px;object-fit:cover;border-radius:12px;margin-bottom:12px;" />`
      : '';
    return `
      <div style="page-break-inside:avoid;margin-bottom:32px;padding:24px;background:#faf8f5;border-radius:16px;">
        ${photoHTML}
        <p style="color:#6b7280;font-size:12px;margin-bottom:8px;">${date} · ${m.authorName}</p>
        <p style="color:#374151;font-size:16px;line-height:1.6;">${m.text}</p>
        ${m.aiResponse ? `<p style="color:#3b82f6;font-size:14px;margin-top:12px;padding:12px;background:#eff6ff;border-radius:8px;">${m.aiResponse.text}</p>` : ''}
      </div>
    `;
  }).join('');

  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        body { font-family: Georgia, serif; margin: 0; padding: 32px; background: white; color: #1e3a5f; }
        h1 { font-size: 48px; text-align: center; margin-bottom: 4px; }
        .subtitle { text-align: center; color: #6b7280; letter-spacing: 0.2em; text-transform: uppercase; font-size: 12px; margin-bottom: 8px; }
        .hero { width: 100%; max-height: 400px; object-fit: cover; border-radius: 16px; margin: 24px 0; }
        .section-title { font-size: 24px; margin: 32px 0 16px; border-bottom: 2px solid #dbeafe; padding-bottom: 8px; }
      </style>
    </head>
    <body>
      <h1>${memorial.name}</h1>
      <p class="subtitle">— Living Memorial —</p>
      ${memorial.heroImageUrl ? `<img class="hero" src="${memorial.heroImageUrl}" />` : ''}
      <p style="text-align:center;color:#6b7280;">${memorial.species}${memorial.breed ? ' · ' + memorial.breed : ''}</p>

      <h2 class="section-title">Lembranças</h2>
      ${memoriesHTML || '<p style="color:#9ca3af;">Nenhuma lembrança registrada.</p>'}

      <p style="text-align:center;color:#9ca3af;margin-top:48px;font-size:12px;">
        Gerado com Bowie Forever • ${new Date().toLocaleDateString('pt-BR')}
      </p>
    </body>
    </html>
  `;
}
```

### Task 17.3: Create Memory Book screen

**Files:**
- Create: `apps/mobile/app/(app)/memorial/[id]/book.tsx`

```tsx
import { useState, useEffect } from 'react';
import { View, Text, Pressable, ActivityIndicator, Alert, Platform } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { getMemorial, subscribeToMemories } from '@bowie/firebase';
import { generateMemoryBookHTML } from '../../../../../utils/memoryBookTemplate';
import type { Memorial, Memory } from '@bowie/firebase';

export default function MemoryBookScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memorial, setMemorial] = useState<Memorial | null>(null);
  const [memories, setMemories] = useState<Memory[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    getMemorial(id).then(setMemorial);
    return subscribeToMemories(id, (m) => { setMemories(m); setLoading(false); });
  }, [id]);

  async function handleGeneratePDF() {
    if (!memorial) return;
    setGenerating(true);
    try {
      const html = generateMemoryBookHTML(memorial, memories);

      if (Platform.OS === 'web') {
        // Web: open in new tab
        const win = window.open('', '_blank');
        if (win) { win.document.write(html); win.document.close(); }
        setGenerating(false);
        return;
      }

      const Print = require('expo-print');
      const Sharing = require('expo-sharing');

      const { uri } = await Print.printToFileAsync({ html });
      const canShare = await Sharing.isAvailableAsync();
      if (canShare) {
        await Sharing.shareAsync(uri, {
          mimeType: 'application/pdf',
          dialogTitle: `Livro de Memórias de ${memorial.name}`,
        });
      } else {
        Alert.alert('PDF gerado', `Salvo em: ${uri}`);
      }
    } catch (e: any) {
      Alert.alert('Erro', e.message);
    } finally {
      setGenerating(false);
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-cream">
      <View className="px-5 py-4">
        <Pressable onPress={() => router.back()} className="mb-6">
          <Text className="text-bowie-500 text-sm">← Voltar</Text>
        </Pressable>

        <Text className="text-3xl font-bold text-bowie-900 mb-2">Livro de Memórias</Text>
        <Text className="text-gray-500 text-sm mb-8">
          Gere um livro em PDF com todas as lembranças de {memorial?.name ?? 'seu pet'}.
        </Text>

        {/* Preview card */}
        <View className="bg-white rounded-2xl p-6 mb-6 items-center">
          <Text className="text-5xl mb-4">📖</Text>
          <Text className="text-bowie-900 font-bold text-xl mb-1">
            A Vida de {memorial?.name ?? '...'}
          </Text>
          <Text className="text-gray-400 text-sm">{memorial?.species}</Text>
          <View className="flex-row gap-6 mt-4">
            <View className="items-center">
              <Text className="text-bowie-900 font-bold text-xl">{memories.length}</Text>
              <Text className="text-gray-400 text-xs">lembranças</Text>
            </View>
            <View className="items-center">
              <Text className="text-bowie-900 font-bold text-xl">
                {memories.reduce((sum, m) => sum + m.mediaUrls.length, 0)}
              </Text>
              <Text className="text-gray-400 text-xs">fotos</Text>
            </View>
          </View>
        </View>

        {loading ? (
          <ActivityIndicator color="#1e3a5f" />
        ) : (
          <Pressable
            onPress={handleGeneratePDF}
            disabled={generating || memories.length === 0}
            className="bg-bowie-900 rounded-2xl py-4 items-center disabled:opacity-50"
          >
            {generating ? (
              <ActivityIndicator color="white" />
            ) : (
              <Text className="text-white font-semibold text-base">
                {Platform.OS === 'web' ? '📖 Abrir livro no navegador' : '📄 Gerar PDF e compartilhar'}
              </Text>
            )}
          </Pressable>
        )}

        {memories.length === 0 && !loading && (
          <Text className="text-gray-400 text-sm text-center mt-3">
            Adicione lembranças ao memorial antes de gerar o livro.
          </Text>
        )}
      </View>
    </SafeAreaView>
  );
}
```

### Task 17.4: Add Memory Book entry to memorial settings/menu

**Modify: `apps/mobile/app/(app)/memorial/[id]/settings.tsx`**

Add a "Livro de Memórias" row:

```tsx
<Pressable
  onPress={() => router.push(`/(app)/memorial/${id}/book`)}
  className="bg-white rounded-2xl p-5 mb-4 flex-row items-center justify-between"
>
  <View className="flex-row items-center gap-3">
    <Text className="text-2xl">📖</Text>
    <View>
      <Text className="text-bowie-900 font-semibold">Livro de Memórias</Text>
      <Text className="text-gray-500 text-sm">Gerar PDF para compartilhar</Text>
    </View>
  </View>
  <Text className="text-gray-400">›</Text>
</Pressable>
```

---

## Firestore Security Rules to Update

After completing sprints 6, 8, 11, 12, 16, 17 — update `firestore.rules` and redeploy. Key rules to add:

```
// Comments subcollection (Sprint 6)
match /memorials/{memId}/memories/{memId2}/comments/{commentId} {
  allow read: if request.auth != null;
  allow create: if request.auth != null && request.resource.data.authorId == request.auth.uid;
}

// Albums subcollection (Sprint 11)
match /memorials/{memId}/albums/{albumId} {
  allow read: if request.auth != null;
  allow write: if request.auth != null;
}

// Chat subcollection (Sprint 16)
match /memorials/{memId}/chat/{msgId} {
  allow read: if request.auth != null;
  allow create: if request.auth != null;
}
```

Deploy rules after each sprint that adds new collections using the script in `set-cors.mjs` as a pattern, but targeting Firestore rules via the REST API (same auth approach).

---

## Summary Table

| Sprint | Screen/Feature | New Files | Key Package |
|--------|---------------|-----------|-------------|
| 4 | Memory Detail | `memorial/[id]/memory/[memoryId].tsx` | — |
| 5 | Reactions | `packages/ui/src/ReactionBar.tsx` | — |
| 6 | Comments | (in memory detail) | — |
| 7 | AI Toggle | `memorial/[id]/settings.tsx` | — |
| 8 | Profile | `(app)/profile.tsx` | expo-image-picker |
| 9 | Timeline | `memorial/[id]/timeline.tsx` | — |
| 10 | Tags | `packages/ui/src/TagSelector.tsx` | — |
| 11 | Albums | `memorial/[id]/albums.tsx`, `packages/firebase/src/albums.ts` | — |
| 12 | Map | `memorial/[id]/map.tsx` | react-native-maps, expo-location |
| 13 | Presence | `memorial/[id]/presence.tsx` | react-native-reanimated |
| 14 | Environments | `memorial/[id]/environments.ts` | — |
| 15 | Pet Animations | `memorial/[id]/usePetAnimation.ts` | react-native-reanimated |
| 16 | Chat | `memorial/[id]/chat.tsx`, `packages/firebase/src/chat.ts` | — |
| 17 | Memory Book | `memorial/[id]/book.tsx`, `utils/memoryBookTemplate.ts` | expo-print |
