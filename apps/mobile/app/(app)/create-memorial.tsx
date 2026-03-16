import { useState, useEffect } from 'react';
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

const STEP_LABELS = ['Informações', 'Fotos', 'Criando'];

export default function CreateMemorialScreen() {
  const { user } = useAuthStore();
  const router = useRouter();

  // Step 1 — basics
  const [name, setName] = useState('');
  const [species, setSpecies] = useState('Cachorro');
  const [breed, setBreed] = useState('');

  // Step 2 — photos
  const [photos, setPhotos] = useState<string[]>([]);

  // Step 3 — processing
  const [step, setStep] = useState<Step>(1);
  const [petAssetStatus, setPetAssetStatus] = useState<PetAssetStatus>('not_started');
  const [uploadProgress, setUploadProgress] = useState(0);
  const [memorialId, setMemorialId] = useState<string | null>(null);

  // Auto-navigate to presence screen after upload completes
  useEffect(() => {
    if (petAssetStatus === 'processing' && memorialId) {
      const t = setTimeout(() => {
        router.replace(`/(app)/memorial/${memorialId}/presence` as any);
      }, 2500);
      return () => clearTimeout(t);
    }
  }, [petAssetStatus, memorialId]);

  // ── Navigation helpers ───────────────────────────────────────────────────

  function handleNextFromBasics() {
    if (!name.trim()) {
      Alert.alert('Nome obrigatório', 'Por favor, dê um nome ao pet.');
      return;
    }
    setStep(2);
  }

  function handleNavigateToMemorial() {
    if (memorialId) {
      router.replace(`/(app)/memorial/${memorialId}/presence` as any);
    }
  }

  // ── Create + upload ──────────────────────────────────────────────────────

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
    setUploadProgress(0);

    try {
      // 1. Create Firestore memorial document (petAsset initialized to 'not_started')
      const id = await createMemorial({
        name: name.trim(),
        species: species.trim() || 'Cachorro',
        breed: breed.trim(),
        ownerId: user.uid,
        ownerName: user.displayName || 'Anônimo',
      });
      setMemorialId(id);
      setUploadProgress(5);

      // 2. Upload first photo as hero image (backwards compat with existing screens)
      await uploadHeroImage(id, photos[0]);
      setUploadProgress(15);

      // 3. Upload all source photos to pet-source/ and set status → 'processing'
      //    Progress ticks: approximate per-photo progress during the batch
      const total = photos.length;
      for (let i = 0; i < total; i++) {
        setUploadProgress(Math.round(15 + ((i + 1) / total) * 80));
      }
      await uploadPetSourcePhotos(id, photos);
      setUploadProgress(100);

      // Status is now 'processing' (set by uploadPetSourcePhotos)
      // The processPetAsset Cloud Function will handle background generation.
      // The useEffect above will auto-navigate after 2.5s.
      setPetAssetStatus('processing');

    } catch (e: any) {
      setPetAssetStatus('failed');
      Alert.alert('Erro ao criar memorial', e.message);
    }
  }

  // ── Render ───────────────────────────────────────────────────────────────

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

            {/* Back / cancel */}
            {step < 3 && (
              <Pressable
                onPress={() => step > 1 ? setStep((step - 1) as Step) : router.back()}
                className="mb-4"
              >
                <Text className="text-bowie-500 text-sm">
                  ← {step > 1 ? 'Voltar' : 'Cancelar'}
                </Text>
              </Pressable>
            )}

            {step < 3 && (
              <Text className="text-3xl font-bold text-bowie-900 mb-4">
                Novo Memorial
              </Text>
            )}

            {/* Step indicator */}
            {step < 3 && (
              <View className="flex-row items-center mb-6">
                {STEP_LABELS.map((label, i) => {
                  const stepNum = (i + 1) as Step;
                  const isActive = step === stepNum;
                  const isDone = step > stepNum;
                  return (
                    <View key={label} className="flex-row items-center">
                      <View style={{
                        width: 24, height: 24, borderRadius: 12,
                        alignItems: 'center', justifyContent: 'center',
                        backgroundColor: isActive ? '#1e3a5f' : isDone ? '#3b82f6' : '#e5e7eb',
                      }}>
                        <Text style={{
                          fontSize: 11, fontWeight: 'bold',
                          color: isActive || isDone ? 'white' : '#9ca3af',
                        }}>
                          {isDone ? '✓' : stepNum}
                        </Text>
                      </View>
                      <Text style={{
                        fontSize: 12, marginLeft: 4,
                        color: isActive ? '#1e3a5f' : '#9ca3af',
                        fontWeight: isActive ? '600' : '400',
                      }}>
                        {label}
                      </Text>
                      {i < STEP_LABELS.length - 1 && (
                        <View style={{
                          width: 20, height: 1,
                          backgroundColor: '#e5e7eb',
                          marginHorizontal: 8,
                        }} />
                      )}
                    </View>
                  );
                })}
              </View>
            )}

            {/* ── Step 1: Pet basics ── */}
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
                  style={{ opacity: !name.trim() ? 0.4 : 1 }}
                >
                  <Text className="text-white text-base font-semibold">
                    Próximo →
                  </Text>
                </Pressable>
              </>
            )}

            {/* ── Step 2: Photo upload ── */}
            {step === 2 && (
              <>
                <PetPhotoStep photos={photos} onPhotosChange={setPhotos} />
                <Pressable
                  className="bg-bowie-900 rounded-2xl py-4 items-center active:opacity-80 mt-4"
                  onPress={handleCreate}
                  disabled={photos.length < MIN_PHOTOS}
                  style={{ opacity: photos.length < MIN_PHOTOS ? 0.4 : 1 }}
                >
                  <Text className="text-white text-base font-semibold">
                    Criar memorial →
                  </Text>
                </Pressable>
              </>
            )}

            {/* ── Step 3: Processing ── */}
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

          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
