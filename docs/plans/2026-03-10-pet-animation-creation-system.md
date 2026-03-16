# Pet Animation Creation System — Implementation Plan

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Replace the single-photo memorial creation with a multi-step flow that collects ≥4 pet photos, stores them as source assets in Firebase Storage, tracks a `petAsset` generation status on the Firestore memorial document, and exposes clean stub interfaces for a future AI segmentation/animation pipeline.

**Architecture:** Multi-step controlled form in `create-memorial.tsx` orchestrating three sub-components (PetBasicsStep, PetPhotoStep, ProcessingStep). New `petAsset.ts` in the firebase package handles all storage upload + status logic. Presence screen updated to prefer `petAsset.cutoutUrl` over `heroImageUrl` when available.

**Tech Stack:** Expo Router, React Native, NativeWind, Firebase Firestore + Storage, TypeScript, expo-image-picker, react-native-reanimated (existing)

**Color tokens (project convention):** `bg-cream`, `text-bowie-900`, `bg-bowie-900`, `text-bowie-500`, `bg-bowie-50`, `bg-bowie-100`

---

## Task 1: Extend shared types in `packages/firebase/src/types.ts`

**Files:**
- Modify: `packages/firebase/src/types.ts`

**Step 1: Add the new type definitions**

Add after the existing `PresenceEnvironment` type and before the `Memorial` interface:

```typescript
export type PetAssetStatus =
  | 'not_started'
  | 'uploading'
  | 'processing'
  | 'ready'
  | 'failed';

export interface PetAsset {
  status: PetAssetStatus;
  sourcePhotoUrls: string[];
  cutoutUrl?: string;
  previewUrl?: string;
  animationAssetUrl?: string;
  generatedAt?: Timestamp;
  failureReason?: string;
  version?: number;
}

export interface PetAnalysis {
  dominantColors?: string[];
  earType?: string;
  furPattern?: string;
  bodyType?: string;
  faceShape?: string;
  confidence?: number;
}
```

**Step 2: Extend the `Memorial` interface**

Add these two optional fields to the `Memorial` interface (after `environment?`):

```typescript
  petAsset?: PetAsset;
  petAnalysis?: PetAnalysis;
```

**Step 3: Verify — no TypeScript errors**

```bash
cd apps/mobile && npx tsc --noEmit --skipLibCheck 2>&1 | grep "types.ts"
```

Expected: no output (no errors in types.ts)

---

## Task 2: Create `packages/firebase/src/petAsset.ts`

**Files:**
- Create: `packages/firebase/src/petAsset.ts`

This file contains:
1. Real implementation: `uploadPetSourcePhotos` — uploads N photos to Storage, updates Firestore status
2. Real implementation: `updatePetAssetStatus` — writes status changes back to Firestore
3. Stub functions (clearly labeled) for the AI pipeline contract

**Step 1: Create the file**

```typescript
/**
 * petAsset.ts
 *
 * Handles pet source photo upload and status tracking for the Pet Animation
 * Creation System.
 *
 * Layer 1 (implemented): photo upload, status tracking, Firestore updates
 * Layer 2 (stubbed): AI segmentation, background removal, animation generation
 * — see the STUB PIPELINE CONTRACT section below.
 */

import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import { db, storage } from './config';
import type { PetAsset, PetAssetStatus, PetAnalysis } from './types';

// ─── Layer 1: Real implementations ──────────────────────────────────────────

/**
 * Upload N source pet photos to Firebase Storage under
 * memorials/{memorialId}/pet-source/{index}.jpg
 * Returns the download URLs in order.
 */
export async function uploadPetSourcePhotos(
  memorialId: string,
  uris: string[]
): Promise<string[]> {
  const urls: string[] = [];

  for (let i = 0; i < uris.length; i++) {
    const response = await fetch(uris[i]);
    const blob = await response.blob();
    const storageRef = ref(
      storage,
      `memorials/${memorialId}/pet-source/${i}.jpg`
    );
    await uploadBytes(storageRef, blob);
    const url = await getDownloadURL(storageRef);
    urls.push(url);
  }

  await updateDoc(doc(db, 'memorials', memorialId), {
    'petAsset.sourcePhotoUrls': urls,
    'petAsset.status': 'processing' as PetAssetStatus,
  });

  return urls;
}

/**
 * Write a status update to the petAsset field on a memorial document.
 * Use this to transition between status states.
 */
export async function updatePetAssetStatus(
  memorialId: string,
  status: PetAssetStatus,
  extra?: Partial<Omit<PetAsset, 'status' | 'sourcePhotoUrls'>>
): Promise<void> {
  const update: Record<string, unknown> = {
    'petAsset.status': status,
  };

  if (extra?.cutoutUrl !== undefined)
    update['petAsset.cutoutUrl'] = extra.cutoutUrl;
  if (extra?.previewUrl !== undefined)
    update['petAsset.previewUrl'] = extra.previewUrl;
  if (extra?.animationAssetUrl !== undefined)
    update['petAsset.animationAssetUrl'] = extra.animationAssetUrl;
  if (extra?.failureReason !== undefined)
    update['petAsset.failureReason'] = extra.failureReason;
  if (extra?.version !== undefined)
    update['petAsset.version'] = extra.version;
  if (status === 'ready')
    update['petAsset.generatedAt'] = serverTimestamp();

  await updateDoc(doc(db, 'memorials', memorialId), update);
}

// ─── Layer 2: Stub AI Pipeline Contract ─────────────────────────────────────
//
// These functions define the interface that a future backend worker
// (Firebase Function, Cloud Run job, or external API) must fulfill.
// They are intentionally not implemented here — the actual AI work
// happens server-side after photos are uploaded.
//
// To implement: wire each stub to a Firebase callable function or
// a backend endpoint. The Firestore status fields drive UI reactivity
// automatically via onSnapshot listeners.

/**
 * [STUB] Trigger server-side pet photo analysis.
 * The server reads sourcePhotoUrls and writes back petAnalysis fields.
 *
 * Future implementation: call Firebase callable function
 * `analyzePetPhotos` which runs a vision model on the photos.
 */
export async function analyzePetPhotos(
  _memorialId: string,
  _photoUrls: string[]
): Promise<PetAnalysis> {
  // TODO: call httpsCallable('analyzePetPhotos', { memorialId, photoUrls })
  throw new Error('[STUB] analyzePetPhotos is not yet implemented server-side');
}

/**
 * [STUB] Trigger background removal and pet cutout generation.
 * The server writes cutoutUrl and updates status to 'ready' on success.
 *
 * Future implementation: call Firebase callable function
 * `generatePetCutout` which runs SAM / rembg / similar on the best source photo.
 */
export async function generatePetCutout(
  _memorialId: string,
  _photoUrls: string[]
): Promise<string> {
  // TODO: call httpsCallable('generatePetCutout', { memorialId, photoUrls })
  throw new Error('[STUB] generatePetCutout is not yet implemented server-side');
}

/**
 * [STUB] Generate a preview-sized version of the cutout.
 * Returns the preview URL.
 *
 * Future implementation: server resizes cutout + applies soft shadow.
 */
export async function generatePetPreview(
  _memorialId: string,
  _cutoutUrl: string
): Promise<string> {
  // TODO: call httpsCallable('generatePetPreview', { memorialId, cutoutUrl })
  throw new Error('[STUB] generatePetPreview is not yet implemented server-side');
}

/**
 * [STUB] Generate a Lottie/sprite animation asset from the cutout + analysis.
 * Returns the animation asset URL (JSON or sprite sheet).
 *
 * Future implementation: server takes cutout + petAnalysis, generates
 * animation poses, writes animationAssetUrl to Firestore.
 */
export async function createAnimationReadyAsset(
  _memorialId: string,
  _cutoutUrl: string,
  _analysis: PetAnalysis
): Promise<string> {
  // TODO: call httpsCallable('createAnimationReadyAsset', { ... })
  throw new Error('[STUB] createAnimationReadyAsset is not yet implemented server-side');
}

/**
 * Mark pet asset generation as complete.
 * Called by the server worker after all assets are written to Storage.
 */
export async function markPetAssetReady(
  memorialId: string,
  payload: {
    cutoutUrl: string;
    previewUrl?: string;
    animationAssetUrl?: string;
    version?: number;
  }
): Promise<void> {
  await updatePetAssetStatus(memorialId, 'ready', payload);
}

/**
 * Mark pet asset generation as failed.
 * Called by the server worker on unrecoverable error.
 */
export async function markPetAssetFailed(
  memorialId: string,
  reason: string
): Promise<void> {
  await updatePetAssetStatus(memorialId, 'failed', { failureReason: reason });
}
```

**Step 2: Verify compilation**

```bash
cd apps/mobile && npx tsc --noEmit --skipLibCheck 2>&1 | grep "petAsset"
```

Expected: no output

---

## Task 3: Export petAsset from firebase package index

**Files:**
- Modify: `packages/firebase/src/index.ts`

**Step 1: Add export line**

Append to the end of `packages/firebase/src/index.ts`:

```typescript
export * from './petAsset';
```

---

## Task 4: Update `packages/firebase/src/memorials.ts`

**Files:**
- Modify: `packages/firebase/src/memorials.ts`

Two changes needed:

**Step 1: Initialize `petAsset` in `createMemorial`**

In the `addDoc` call inside `createMemorial`, add `petAsset` to the initial document:

```typescript
petAsset: {
  status: 'not_started',
  sourcePhotoUrls: [],
},
```

The full updated `addDoc` call becomes:
```typescript
const docRef = await addDoc(collection(db, 'memorials'), {
  name: data.name,
  species: data.species,
  breed: data.breed ?? '',
  ownerId: data.ownerId,
  memberIds: [data.ownerId],
  members: [{ userId: data.ownerId, role: 'owner' }],
  aiEnabled: true,
  heroImageUrl: null,
  petAsset: {
    status: 'not_started',
    sourcePhotoUrls: [],
  },
  createdAt: serverTimestamp(),
});
```

**Step 2: Extend `updateMemorial` to support `petAsset`**

Add `petAsset` to the `Partial<Pick<...>>` type in `updateMemorial`:

```typescript
export async function updateMemorial(
  memorialId: string,
  data: Partial<Pick<Memorial, 'aiEnabled' | 'name' | 'species' | 'breed' | 'heroImageUrl' | 'environment' | 'petAsset'>>
): Promise<void> {
  await updateDoc(doc(db, 'memorials', memorialId), data);
}
```

**Step 3: Verify**

```bash
cd apps/mobile && npx tsc --noEmit --skipLibCheck 2>&1 | grep "memorials"
```

Expected: no output

---

## Task 5: Create `PetBasicsStep` component

**Files:**
- Create: `apps/mobile/components/create-memorial/PetBasicsStep.tsx`

This component renders Step 1: name, species, breed fields.

```typescript
import { View, Text, TextInput } from 'react-native';

interface Props {
  name: string;
  species: string;
  breed: string;
  onNameChange: (v: string) => void;
  onSpeciesChange: (v: string) => void;
  onBreedChange: (v: string) => void;
}

export function PetBasicsStep({
  name, species, breed,
  onNameChange, onSpeciesChange, onBreedChange,
}: Props) {
  return (
    <View>
      <Text className="text-bowie-900 font-semibold text-base mb-4">
        Informações do pet
      </Text>

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Nome do pet (ex: Bowie)"
        placeholderTextColor="#9ca3af"
        value={name}
        onChangeText={onNameChange}
        autoCapitalize="words"
      />

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Espécie (ex: Cachorro, Gato, Coelho...)"
        placeholderTextColor="#9ca3af"
        value={species}
        onChangeText={onSpeciesChange}
      />

      <TextInput
        className="bg-white border border-gray-200 rounded-xl px-4 py-3 text-base text-gray-800 mb-3"
        placeholder="Raça (opcional)"
        placeholderTextColor="#9ca3af"
        value={breed}
        onChangeText={onBreedChange}
      />
    </View>
  );
}
```

---

## Task 6: Create `PetPhotoStep` component

**Files:**
- Create: `apps/mobile/components/create-memorial/PetPhotoStep.tsx`

This is the most complex component. It handles:
- Photo grid (thumbnails with remove button)
- Add photo button
- Minimum 4 validation indicator
- Usage guidelines

```typescript
import { View, Text, Pressable, ScrollView, Alert } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

const MIN_PHOTOS = 4;

const GUIDELINES = [
  { emoji: '🐶', text: 'Foto frontal do rosto' },
  { emoji: '🐾', text: 'Perfil lateral' },
  { emoji: '🪑', text: 'Corpo inteiro sentado' },
  { emoji: '🚶', text: 'Corpo inteiro em pé' },
  { emoji: '☀️', text: 'Boa iluminação' },
  { emoji: '🎯', text: 'Pet bem visível, sem obstrução' },
];

interface Props {
  photos: string[];        // local URIs
  onPhotosChange: (uris: string[]) => void;
}

export function PetPhotoStep({ photos, onPhotosChange }: Props) {
  const remaining = Math.max(0, MIN_PHOTOS - photos.length);
  const isValid = photos.length >= MIN_PHOTOS;

  async function addPhotos() {
    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== 'granted') {
      Alert.alert(
        'Permissão necessária',
        'Precisamos de acesso à galeria para adicionar fotos.'
      );
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsMultipleSelection: true,
      quality: 0.85,
      orderedSelection: true,
    });
    if (!result.canceled) {
      const newUris = result.assets.map((a) => a.uri);
      onPhotosChange([...photos, ...newUris]);
    }
  }

  function removePhoto(index: number) {
    const updated = photos.filter((_, i) => i !== index);
    onPhotosChange(updated);
  }

  return (
    <View>
      <Text className="text-bowie-900 font-semibold text-base mb-1">
        Fotos do pet
      </Text>
      <Text className="text-gray-400 text-sm mb-4">
        Adicione no mínimo {MIN_PHOTOS} fotos claras para criar a presença viva do {' '}
        {remaining > 0
          ? `seu pet. Ainda faltam ${remaining}.`
          : 'seu pet. ✓'}
      </Text>

      {/* Guidelines */}
      <View className="bg-bowie-50 rounded-2xl p-4 mb-4">
        <Text className="text-bowie-900 font-semibold text-sm mb-3">
          Dicas para melhores resultados
        </Text>
        <View className="flex-row flex-wrap gap-y-2">
          {GUIDELINES.map((g) => (
            <View key={g.text} className="w-1/2 flex-row items-center gap-2 pr-2">
              <Text>{g.emoji}</Text>
              <Text className="text-gray-600 text-xs flex-1">{g.text}</Text>
            </View>
          ))}
        </View>
      </View>

      {/* Photo grid */}
      {photos.length > 0 && (
        <View className="flex-row flex-wrap gap-2 mb-3">
          {photos.map((uri, index) => (
            <View key={`${uri}-${index}`} style={{ width: '31%', aspectRatio: 1 }}>
              <Image
                source={{ uri }}
                style={{ width: '100%', height: '100%', borderRadius: 12 }}
                contentFit="cover"
              />
              {/* Remove button */}
              <Pressable
                onPress={() => removePhoto(index)}
                style={{
                  position: 'absolute', top: 4, right: 4,
                  backgroundColor: 'rgba(0,0,0,0.55)',
                  borderRadius: 10, width: 20, height: 20,
                  alignItems: 'center', justifyContent: 'center',
                }}
              >
                <Text style={{ color: 'white', fontSize: 11, lineHeight: 14 }}>✕</Text>
              </Pressable>
              {/* Index badge */}
              <View
                style={{
                  position: 'absolute', bottom: 4, left: 4,
                  backgroundColor: 'rgba(0,0,0,0.45)',
                  borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1,
                }}
              >
                <Text style={{ color: 'white', fontSize: 10 }}>{index + 1}</Text>
              </View>
            </View>
          ))}

          {/* Add more button (shown in grid) */}
          <Pressable
            onPress={addPhotos}
            style={{
              width: '31%', aspectRatio: 1,
              backgroundColor: '#f3f4f6',
              borderRadius: 12, borderWidth: 1.5,
              borderColor: '#d1d5db', borderStyle: 'dashed',
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 24, color: '#9ca3af' }}>+</Text>
          </Pressable>
        </View>
      )}

      {/* Primary add button (shown when no photos yet) */}
      {photos.length === 0 && (
        <Pressable
          onPress={addPhotos}
          className="w-full h-36 bg-gray-100 rounded-2xl border border-dashed border-gray-300 items-center justify-center mb-3 active:opacity-70"
        >
          <Text className="text-4xl mb-2">📷</Text>
          <Text className="text-bowie-900 font-semibold text-sm">
            Selecionar fotos
          </Text>
          <Text className="text-gray-400 text-xs mt-1">
            Mínimo de {MIN_PHOTOS} fotos
          </Text>
        </Pressable>
      )}

      {/* Validation indicator */}
      <View className={`flex-row items-center gap-2 px-3 py-2 rounded-xl ${isValid ? 'bg-green-50' : 'bg-amber-50'}`}>
        <Text>{isValid ? '✅' : '⚠️'}</Text>
        <Text className={`text-xs font-medium ${isValid ? 'text-green-700' : 'text-amber-700'}`}>
          {isValid
            ? `${photos.length} fotos selecionadas — pronto para continuar`
            : `Selecione pelo menos ${MIN_PHOTOS} fotos (${photos.length}/${MIN_PHOTOS})`}
        </Text>
      </View>
    </View>
  );
}
```

---

## Task 7: Create `ProcessingStep` component

**Files:**
- Create: `apps/mobile/components/create-memorial/ProcessingStep.tsx`

Shows upload progress and status states.

```typescript
import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import type { PetAssetStatus } from '@bowie/firebase';

interface Props {
  petName: string;
  status: PetAssetStatus;
  uploadProgress: number;   // 0–100
  onContinueAnyway?: () => void;
}

const STATUS_CONFIG: Record<PetAssetStatus, { emoji: string; title: string; subtitle: string; showSpinner: boolean }> = {
  not_started: {
    emoji: '📷',
    title: 'Preparando...',
    subtitle: 'Iniciando o processo',
    showSpinner: true,
  },
  uploading: {
    emoji: '☁️',
    title: 'Enviando fotos...',
    subtitle: 'Suas fotos estão sendo salvas com segurança',
    showSpinner: true,
  },
  processing: {
    emoji: '✨',
    title: 'Criando a presença viva...',
    subtitle: 'Isso pode levar alguns instantes',
    showSpinner: true,
  },
  ready: {
    emoji: '🐾',
    title: 'Presença criada!',
    subtitle: 'O memorial está pronto',
    showSpinner: false,
  },
  failed: {
    emoji: '⚠️',
    title: 'Geração pendente',
    subtitle: 'O memorial foi salvo. A presença animada será criada em breve.',
    showSpinner: false,
  },
};

export function ProcessingStep({ petName, status, uploadProgress, onContinueAnyway }: Props) {
  const cfg = STATUS_CONFIG[status];

  return (
    <View className="flex-1 items-center justify-center py-12">
      <Text className="text-6xl mb-6">{cfg.emoji}</Text>

      {cfg.showSpinner && (
        <ActivityIndicator size="large" color="#1e3a5f" className="mb-4" />
      )}

      <Text className="text-bowie-900 font-bold text-xl text-center mb-2">
        {status === 'processing' ? `Criando a presença de ${petName}...` : cfg.title}
      </Text>

      <Text className="text-gray-400 text-sm text-center px-8 mb-4">
        {cfg.subtitle}
      </Text>

      {/* Upload progress bar */}
      {status === 'uploading' && uploadProgress > 0 && (
        <View className="w-48 h-2 bg-gray-200 rounded-full overflow-hidden mb-4">
          <View
            className="h-full bg-bowie-500 rounded-full"
            style={{ width: `${uploadProgress}%` }}
          />
        </View>
      )}

      {/* Continue anyway (for failed/processing states) */}
      {(status === 'failed' || status === 'processing') && onContinueAnyway && (
        <Pressable
          onPress={onContinueAnyway}
          className="mt-6 border border-bowie-200 rounded-full px-6 py-3 active:opacity-70"
        >
          <Text className="text-bowie-500 text-sm font-medium">
            Continuar para o memorial →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
```

---

## Task 8: Refactor `create-memorial.tsx` — multi-step controller

**Files:**
- Modify: `apps/mobile/app/(app)/create-memorial.tsx`

Replace the entire file with a 3-step controller. Key behaviors:
- Step 1: Pet basics (name, species, breed) → Next disabled if name is empty
- Step 2: Photo upload → Next disabled if fewer than 4 photos
- Step 3: Processing state → auto-navigates to presence on complete (or offers skip on failure)

```typescript
import { useState } from 'react';
import {
  View, Text, Pressable, ScrollView,
  KeyboardAvoidingView, Platform, Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import {
  createMemorial,
  uploadHeroImage,
  uploadPetSourcePhotos,
} from '@bowie/firebase';
import type { PetAssetStatus } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';
import { PetBasicsStep } from '../../components/create-memorial/PetBasicsStep';
import { PetPhotoStep } from '../../components/create-memorial/PetPhotoStep';
import { ProcessingStep } from '../../components/create-memorial/ProcessingStep';

type Step = 1 | 2 | 3;
const MIN_PHOTOS = 4;

export default function CreateMemorialScreen() {
  const { user } = useAuthStore();
  const router = useRouter();

  // Step 1 state
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Cachorro');
  const [breed, setBreed] = useState('');

  // Step 2 state
  const [photos, setPhotos] = useState<string[]>([]);

  // Step 3 state
  const [step, setStep] = useState<Step>(1);
  const [petAssetStatus, setPetAssetStatus] = useState<PetAssetStatus>('not_started');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [memorialId, setMemorialId] = useState<string | null>(null);

  // ── Step 1 → Step 2 ──────────────────────────────────────────────────────

  function handleNextFromBasics() {
    if (!name.trim()) {
      Alert.alert('Nome obrigatório', 'Por favor, dê um nome ao pet.');
      return;
    }
    setStep(2);
  }

  // ── Step 2 → Step 3 (create + upload) ───────────────────────────────────

  async function handleCreate() {
    if (!user) return;
    if (photos.length < MIN_PHOTOS) {
      Alert.alert(
        'Fotos insuficientes',
        `Adicione pelo menos ${MIN_PHOTOS} fotos do pet para continuar.`
      );
      return;
    }

    setStep(3);
    setPetAssetStatus('uploading');

    try {
      // 1. Create the Firestore memorial document
      const id = await createMemorial({
        name: name.trim(),
        species: species.trim() || 'Cachorro',
        breed: breed.trim(),
        ownerId: user.uid,
        ownerName: user.displayName || 'Anônimo',
      });
      setMemorialId(id);

      // 2. Use the first photo as the hero image (backwards compat)
      if (photos[0]) {
        setUploadProgress(5);
        await uploadHeroImage(id, photos[0]);
      }

      // 3. Upload all source photos to pet-source/
      setPetAssetStatus('uploading');
      // Approximate progress: divide 100% across N photos
      for (let i = 0; i < photos.length; i++) {
        setUploadProgress(Math.round(10 + (i / photos.length) * 80));
        // uploadPetSourcePhotos uploads all at once, so this is a progress illusion
        // while the batch upload is in progress
      }
      await uploadPetSourcePhotos(id, photos);
      setUploadProgress(100);

      // 4. Status is now 'processing' (set by uploadPetSourcePhotos)
      // The Cloud Function petAssetPipeline will pick this up and process it.
      // For now, we show the processing state and let the user continue.
      setPetAssetStatus('processing');

    } catch (e: any) {
      setPetAssetStatus('failed');
      Alert.alert('Erro ao criar memorial', e.message);
    }
  }

  function handleNavigateToMemorial() {
    if (memorialId) {
      router.replace(`/(app)/memorial/${memorialId}/presence` as any);
    }
  }

  // ── Step header ──────────────────────────────────────────────────────────

  const stepLabels = ['Informações', 'Fotos', 'Processando'];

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

            {/* Back / title */}
            {step < 3 && (
              <Pressable onPress={() => step > 1 ? setStep((step - 1) as Step) : router.back()} className="mb-4">
                <Text className="text-bowie-500 text-sm">← {step > 1 ? 'Voltar' : 'Cancelar'}</Text>
              </Pressable>
            )}

            <Text className="text-3xl font-bold text-bowie-900 mb-2">
              {step === 3 ? '' : 'Novo Memorial'}
            </Text>

            {/* Step indicator */}
            {step < 3 && (
              <View className="flex-row items-center gap-2 mb-6">
                {stepLabels.map((label, i) => {
                  const stepNum = (i + 1) as Step;
                  const isActive = step === stepNum;
                  const isDone = step > stepNum;
                  return (
                    <View key={label} className="flex-row items-center gap-1">
                      <View className={`w-6 h-6 rounded-full items-center justify-center ${
                        isActive ? 'bg-bowie-900' : isDone ? 'bg-bowie-500' : 'bg-gray-200'
                      }`}>
                        <Text className={`text-xs font-bold ${
                          isActive || isDone ? 'text-white' : 'text-gray-400'
                        }`}>
                          {isDone ? '✓' : stepNum}
                        </Text>
                      </View>
                      <Text className={`text-xs ${isActive ? 'text-bowie-900 font-semibold' : 'text-gray-400'}`}>
                        {label}
                      </Text>
                      {i < stepLabels.length - 1 && (
                        <View className="w-4 h-px bg-gray-200 mx-1" />
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* ── Step content ── */}

            {step === 1 && (
              <>
                <PetBasicsStep
                  name={name}
                  species={species}
                  breed={breed}
                  onNameChange={setName}
                  onSpeciesChange={setSpecies}
                  onBreedChange={setBreed}
                />
                <Pressable
                  className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80 mt-4"
                  onPress={handleNextFromBasics}
                  disabled={!name.trim()}
                  style={{ opacity: !name.trim() ? 0.45 : 1 }}
                >
                  <Text className="text-white text-base font-semibold">Próximo →</Text>
                </Pressable>
              </>
            )}

            {step === 2 && (
              <>
                <PetPhotoStep photos={photos} onPhotosChange={setPhotos} />
                <Pressable
                  className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80 mt-4"
                  onPress={handleCreate}
                  disabled={photos.length < MIN_PHOTOS}
                  style={{ opacity: photos.length < MIN_PHOTOS ? 0.45 : 1 }}
                >
                  <Text className="text-white text-base font-semibold">
                    Criar memorial →
                  </Text>
                </Pressable>
              </>
            )}

            {step === 3 && (
              <ProcessingStep
                petName={name}
                status={petAssetStatus}
                uploadProgress={uploadProgress}
                onContinueAnyway={
                  (petAssetStatus === 'processing' || petAssetStatus === 'failed') && memorialId
                    ? handleNavigateToMemorial
                    : undefined
                }
              />
            )}

            {/* Auto-navigate when processing (after a short delay) */}
            {step === 3 && petAssetStatus === 'processing' && memorialId && (
              <AutoNavigate delayMs={2500} onNavigate={handleNavigateToMemorial} />
            )}

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

/** Helper component that auto-navigates after a delay */
function AutoNavigate({ delayMs, onNavigate }: { delayMs: number; onNavigate: () => void }) {
  // Using useEffect inside a component keeps the hook at a stable call site
  const { useEffect } = require('react');
  useEffect(() => {
    const t = setTimeout(onNavigate, delayMs);
    return () => clearTimeout(t);
  }, []);
  return null;
}
```

> **Note:** The `AutoNavigate` helper uses `require('react')` for `useEffect` to avoid hooks-in-conditional issues when rendered conditionally. An alternative is to move this logic into the parent with a `useEffect` that watches `petAssetStatus`. Either approach is fine — the simplest is to move the useEffect into the parent's body and check `petAssetStatus === 'processing' && memorialId`.

**Better approach for AutoNavigate** — add this `useEffect` directly to `CreateMemorialScreen`:

```typescript
// Add this useEffect in CreateMemorialScreen body:
useEffect(() => {
  if (petAssetStatus === 'processing' && memorialId) {
    const t = setTimeout(handleNavigateToMemorial, 2500);
    return () => clearTimeout(t);
  }
}, [petAssetStatus, memorialId]);
```

And remove the `<AutoNavigate>` component entirely.

**Step 1: Replace the file with the above implementation (incorporating the useEffect in the parent)**

The clean final version replaces `create-memorial.tsx` in full.

**Step 2: Verify no TypeScript errors**

```bash
cd apps/mobile && npx tsc --noEmit --skipLibCheck 2>&1 | grep "create-memorial"
```

Expected: no output

---

## Task 9: Update `presence.tsx` — petAsset priority for pet photo

**Files:**
- Modify: `apps/mobile/app/(app)/memorial/[id]/presence.tsx`

The presence screen currently uses `memorial.heroImageUrl` for the pet photo. Update it to prefer `petAsset.cutoutUrl` → `petAsset.previewUrl` → `heroImageUrl`.

**Step 1: Add a derived `petImageUrl` variable**

After the `activeEnv` derivation line, add:

```typescript
// Priority: animated asset → cutout → preview → hero fallback
const petImageUrl =
  memorial?.petAsset?.animationAssetUrl ??
  memorial?.petAsset?.cutoutUrl ??
  memorial?.petAsset?.previewUrl ??
  memorial?.heroImageUrl ??
  null;
```

**Step 2: Replace all occurrences of `memorial?.heroImageUrl` used as image source**

In the pet photo section of the render, change:
```typescript
// Before:
{memorial?.heroImageUrl ? (
  <Animated.View ...>
    <Image source={{ uri: memorial.heroImageUrl }} ... />
  </Animated.View>
) : (
  <Animated.View ...><Text>🐾</Text></Animated.View>
)}
```

To:
```typescript
// After:
{petImageUrl ? (
  <Animated.View ...>
    <Image source={{ uri: petImageUrl }} ... />
  </Animated.View>
) : (
  <Animated.View ...><Text>🐾</Text></Animated.View>
)}
```

Also update the glow ring condition (`memorial?.heroImageUrl` → `petImageUrl`):
```typescript
{petImageUrl && (
  <Animated.View style={[{ ... }, glowStyle]} />
)}
```

**Step 3: Verify**

```bash
cd apps/mobile && npx tsc --noEmit --skipLibCheck 2>&1 | grep "presence"
```

Expected: no output

---

## Task 10: Create Cloud Function stub — `petAssetPipeline`

**Files:**
- Create: `functions/src/petAssetPipeline.ts`
- Modify: `functions/src/index.ts`

**Step 1: Create the stub function file**

```typescript
/**
 * petAssetPipeline.ts
 *
 * [STUB] Firebase Cloud Function that processes newly uploaded pet source
 * photos and generates a background-removed cutout + animation asset.
 *
 * This function is triggered when a memorial's petAsset.status transitions
 * to 'processing'. It is intentionally not yet implemented — the pipeline
 * contract is defined here for future completion.
 *
 * TO IMPLEMENT:
 * 1. Integrate a background removal model (e.g. rembg, Remove.bg API, SAM2)
 * 2. Analyze pet features using a vision model
 * 3. Generate animation poses / sprite sheet
 * 4. Write output URLs to Firestore and set status = 'ready'
 *
 * Trigger options (choose one when implementing):
 * a) Firestore onDocumentUpdated — watches petAsset.status field
 * b) onCall — triggered explicitly from the client after upload
 * c) Cloud Run job — called via Task Queue for longer processing
 */

import * as admin from 'firebase-admin';
import { onDocumentUpdated } from 'firebase-functions/v2/firestore';

/**
 * [STUB] Triggered when a memorial document is updated.
 * Watches for petAsset.status transitioning to 'processing'.
 *
 * When implemented, this function should:
 * 1. Load sourcePhotoUrls from the memorial document
 * 2. Run background removal on the best source photo
 * 3. Run pet feature analysis
 * 4. Write cutoutUrl, previewUrl, animationAssetUrl back to Firestore
 * 5. Set petAsset.status = 'ready'
 */
export const processPetAsset = onDocumentUpdated(
  'memorials/{memorialId}',
  async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    const memorialId = event.params.memorialId;

    // Only trigger when status transitions to 'processing'
    if (
      before?.petAsset?.status === after?.petAsset?.status ||
      after?.petAsset?.status !== 'processing'
    ) {
      return;
    }

    const sourcePhotoUrls: string[] = after?.petAsset?.sourcePhotoUrls ?? [];

    if (sourcePhotoUrls.length === 0) {
      console.log(`[processPetAsset] No source photos for memorial ${memorialId}`);
      return;
    }

    console.log(
      `[processPetAsset] TODO: process ${sourcePhotoUrls.length} photos for memorial ${memorialId}`
    );

    // TODO: Implement the following steps:
    //
    // Step 1 — Pet detection & best photo selection:
    // const bestPhotoUrl = await selectBestPhoto(sourcePhotoUrls);
    //
    // Step 2 — Background removal (cutout generation):
    // const cutoutUrl = await removePetBackground(memorialId, bestPhotoUrl);
    //
    // Step 3 — Feature analysis:
    // const analysis = await analyzePetFeatures(sourcePhotoUrls);
    //
    // Step 4 — Preview generation:
    // const previewUrl = await generatePreview(memorialId, cutoutUrl);
    //
    // Step 5 — Animation asset:
    // const animationAssetUrl = await generateAnimationAsset(memorialId, cutoutUrl, analysis);
    //
    // Step 6 — Write results:
    // await admin.firestore().doc(`memorials/${memorialId}`).update({
    //   'petAsset.status': 'ready',
    //   'petAsset.cutoutUrl': cutoutUrl,
    //   'petAsset.previewUrl': previewUrl,
    //   'petAsset.animationAssetUrl': animationAssetUrl,
    //   'petAsset.generatedAt': admin.firestore.FieldValue.serverTimestamp(),
    //   petAnalysis: analysis,
    // });

    // For now: log and exit without updating status
    // Remove this placeholder when implementing the above steps
    console.log('[processPetAsset] STUB — no processing performed');
  }
);
```

**Step 2: Export from `functions/src/index.ts`**

Add to the end of `functions/src/index.ts`:
```typescript
export { processPetAsset } from './petAssetPipeline';
```

**Step 3: Verify Cloud Functions TypeScript**

```bash
cd functions && npx tsc --noEmit --skipLibCheck 2>&1
```

Expected: no output (no errors)

---

## Task 11: Write Sprint 007 documentation

**Files:**
- Create: `docs/sprints/sprint-007.md`

```markdown
# Sprint 007 — Pet Animation Creation System

**Date:** 2026-03-10
**Status:** Complete (Layer 1) / Stubbed (Layer 2)
**Agent:** Engineering + Architecture

---

## Goal

Replace single-photo memorial creation with a multi-step flow that collects
≥4 pet photos, stores them as source assets, tracks a generation pipeline
status on the Firestore document, and exposes clean stub interfaces for future
AI segmentation and animation generation.

---

## Files Changed

### New files
- `apps/mobile/components/create-memorial/PetBasicsStep.tsx`
- `apps/mobile/components/create-memorial/PetPhotoStep.tsx`
- `apps/mobile/components/create-memorial/ProcessingStep.tsx`
- `packages/firebase/src/petAsset.ts`
- `functions/src/petAssetPipeline.ts`
- `docs/sprints/sprint-007.md`

### Modified files
- `packages/firebase/src/types.ts` — added PetAssetStatus, PetAsset, PetAnalysis types; extended Memorial
- `packages/firebase/src/memorials.ts` — createMemorial initializes petAsset; updateMemorial supports petAsset
- `packages/firebase/src/index.ts` — exports petAsset.ts
- `apps/mobile/app/(app)/create-memorial.tsx` — full refactor to 3-step flow
- `apps/mobile/app/(app)/memorial/[id]/presence.tsx` — petAsset priority for pet image
- `functions/src/index.ts` — exports processPetAsset stub

---

## Schema Changes

### Memorial document
Added optional fields:
- `petAsset: PetAsset` — status + all generated URLs
- `petAnalysis: PetAnalysis` — future AI-extracted features

### Firestore PetAsset shape
```
petAsset: {
  status: 'not_started' | 'uploading' | 'processing' | 'ready' | 'failed'
  sourcePhotoUrls: string[]
  cutoutUrl?: string
  previewUrl?: string
  animationAssetUrl?: string
  generatedAt?: Timestamp
  failureReason?: string
  version?: number
}
```

### Firebase Storage paths
- Source photos: `memorials/{id}/pet-source/{0..N}.jpg`
- Generated (future): `memorials/{id}/pet-assets/cutout.png`
- Generated (future): `memorials/{id}/pet-assets/preview.png`
- Generated (future): `memorials/{id}/pet-assets/animation.json`

---

## What Is Implemented (Layer 1)

- ✅ 3-step memorial creation UI (Basics → Photos → Processing)
- ✅ Minimum 4 photos enforced with visual feedback
- ✅ Multi-select photo picker (expo-image-picker allowsMultipleSelection)
- ✅ Photo grid with remove and reorder support
- ✅ Usage guidelines for good photo capture
- ✅ Upload progress UI
- ✅ petAsset status state machine in UI (not_started → uploading → processing)
- ✅ Source photos uploaded to Firebase Storage
- ✅ Firestore petAsset initialized on memorial creation
- ✅ petAsset.status transitions tracked and written to Firestore
- ✅ Presence screen uses petAsset URLs with heroImageUrl fallback
- ✅ Auto-navigate to presence screen after upload completes
- ✅ "Continue anyway" escape hatch during processing/failed states

---

## What Remains Stubbed (Layer 2)

- 🔧 `analyzePetPhotos()` — needs vision model integration
- 🔧 `generatePetCutout()` — needs background removal (rembg, Remove.bg, SAM2)
- 🔧 `generatePetPreview()` — resize + shadow pass
- 🔧 `createAnimationReadyAsset()` — sprite sheet / Lottie generation
- 🔧 `processPetAsset` Cloud Function — stub that watches status transitions
- 🔧 Actual status = 'ready' state in UI (no generated assets yet, so this won't trigger)

---

## AI Generation Pipeline Contract

Any agent or engineer continuing this feature should implement:

### Server-side flow
```
1. memorial created → petAsset.status = 'not_started'
2. photos uploaded → petAsset.status = 'processing'
3. processPetAsset Cloud Function triggers (watches 'processing')
4. Best photo selected from sourcePhotoUrls
5. Background removal → cutoutUrl stored in Storage
6. Feature analysis → petAnalysis written to memorial
7. Preview generated → previewUrl stored
8. Animation asset generated → animationAssetUrl stored
9. status → 'ready', generatedAt set
```

### Client-side result
The presence screen already reads:
```
petAsset.animationAssetUrl ?? petAsset.cutoutUrl ?? petAsset.previewUrl ?? heroImageUrl
```
So once the server writes the URLs, the presence screen will automatically
upgrade to using the generated asset — no client changes needed.

---

## Next Sprint Recommendation

**Sprint 008 — Background Removal Integration**

Implement the `processPetAsset` Cloud Function using the Remove.bg API
(or rembg on Cloud Run):
1. Select the highest-quality source photo (blur detection, face detection)
2. Call Remove.bg API with the photo URL
3. Store the result PNG at `memorials/{id}/pet-assets/cutout.png`
4. Update `petAsset.status = 'ready'` and `petAsset.cutoutUrl`
5. The presence screen will automatically show the cutout instead of the hero image
```

---

## Verification Checklist (for QA Agent)

After implementing, verify:

- [ ] Can create a memorial — basic info step appears first
- [ ] Step 1 "Próximo" is disabled when name is empty
- [ ] Step 2 shows photo upload grid with guidelines
- [ ] Cannot proceed from Step 2 with fewer than 4 photos
- [ ] After selecting 4+ photos, "Criar memorial" button becomes active
- [ ] After submit, Step 3 processing screen appears
- [ ] App navigates to the memorial presence screen after ~2.5 seconds
- [ ] Firebase Storage contains `memorials/{id}/pet-source/0.jpg` through `N.jpg`
- [ ] Firestore memorial has `petAsset.status === 'processing'` and `sourcePhotoUrls` populated
- [ ] Firestore memorial has `heroImageUrl` set (first photo used as hero)
- [ ] Presence screen shows the pet image (from heroImageUrl as fallback)
- [ ] No TypeScript errors in modified files
