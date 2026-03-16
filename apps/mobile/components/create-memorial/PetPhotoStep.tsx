import { View, Text, Pressable, Alert } from 'react-native';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';

const MIN_PHOTOS = 4;

const GUIDELINES = [
  { emoji: '🐶', text: 'Foto frontal do rosto' },
  { emoji: '🐾', text: 'Perfil lateral' },
  { emoji: '🪑', text: 'Corpo inteiro sentado' },
  { emoji: '🚶', text: 'Corpo inteiro em pé' },
  { emoji: '☀️', text: 'Boa iluminação' },
  { emoji: '🎯', text: 'Pet visível, sem obstrução' },
];

interface Props {
  photos: string[];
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
    onPhotosChange(photos.filter((_, i) => i !== index));
  }

  return (
    <View>
      <Text className="text-bowie-900 font-semibold text-base mb-1">
        Fotos do pet
      </Text>
      <Text className="text-gray-400 text-sm mb-4">
        {remaining > 0
          ? `Adicione no mínimo ${MIN_PHOTOS} fotos claras. Ainda faltam ${remaining}.`
          : `${photos.length} fotos selecionadas. ✓`}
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
              <View style={{
                position: 'absolute', bottom: 4, left: 4,
                backgroundColor: 'rgba(0,0,0,0.45)',
                borderRadius: 8, paddingHorizontal: 5, paddingVertical: 1,
              }}>
                <Text style={{ color: 'white', fontSize: 10 }}>{index + 1}</Text>
              </View>
            </View>
          ))}

          {/* Add more in-grid button */}
          <Pressable
            onPress={addPhotos}
            style={{
              width: '31%', aspectRatio: 1,
              backgroundColor: '#f3f4f6',
              borderRadius: 12, borderWidth: 1.5,
              borderColor: '#d1d5db',
              alignItems: 'center', justifyContent: 'center',
            }}
          >
            <Text style={{ fontSize: 24, color: '#9ca3af' }}>+</Text>
          </Pressable>
        </View>
      )}

      {/* Primary add button (empty state) */}
      {photos.length === 0 && (
        <Pressable
          onPress={addPhotos}
          className="w-full h-36 bg-gray-100 rounded-2xl items-center justify-center mb-3 active:opacity-70"
          style={{ borderWidth: 1.5, borderColor: '#d1d5db', borderStyle: 'dashed' }}
        >
          <Text className="text-4xl mb-2">📷</Text>
          <Text className="text-bowie-900 font-semibold text-sm">Selecionar fotos</Text>
          <Text className="text-gray-400 text-xs mt-1">Mínimo de {MIN_PHOTOS} fotos</Text>
        </Pressable>
      )}

      {/* Validation status bar */}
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
