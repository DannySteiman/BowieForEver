import { View, Text, ActivityIndicator, Pressable } from 'react-native';
import type { PetAssetStatus } from '@bowie/firebase';

interface Props {
  petName: string;
  status: PetAssetStatus;
  uploadProgress: number;       // 0–100
  onContinueAnyway?: () => void;
}

const STATUS_CONFIG: Record<
  PetAssetStatus,
  { emoji: string; title: (name: string) => string; subtitle: string; showSpinner: boolean }
> = {
  not_started: {
    emoji: '📷',
    title: () => 'Preparando...',
    subtitle: 'Iniciando o processo',
    showSpinner: true,
  },
  uploading: {
    emoji: '☁️',
    title: () => 'Enviando fotos...',
    subtitle: 'Suas fotos estão sendo salvas com segurança',
    showSpinner: true,
  },
  processing: {
    emoji: '✨',
    title: (name) => `Criando a presença de ${name}...`,
    subtitle: 'Isso pode levar alguns instantes',
    showSpinner: true,
  },
  ready: {
    emoji: '🐾',
    title: (name) => `${name} está pronto!`,
    subtitle: 'O memorial foi criado com sucesso',
    showSpinner: false,
  },
  failed: {
    emoji: '⚠️',
    title: () => 'Memorial salvo',
    subtitle: 'A presença animada será gerada em breve pelo sistema.',
    showSpinner: false,
  },
};

export function ProcessingStep({
  petName,
  status,
  uploadProgress,
  onContinueAnyway,
}: Props) {
  const cfg = STATUS_CONFIG[status];

  return (
    <View className="flex-1 items-center justify-center py-12">
      <Text className="text-7xl mb-6">{cfg.emoji}</Text>

      {cfg.showSpinner && (
        <ActivityIndicator size="large" color="#1e3a5f" style={{ marginBottom: 16 }} />
      )}

      <Text className="text-bowie-900 font-bold text-xl text-center mb-2">
        {cfg.title(petName)}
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

      {/* Photo count hint during upload */}
      {status === 'uploading' && (
        <Text className="text-gray-300 text-xs">{uploadProgress}%</Text>
      )}

      {/* Processing hint */}
      {status === 'processing' && (
        <Text className="text-bowie-300 text-xs mt-1 text-center px-10">
          Analisando as fotos e criando a versão viva do memorial...
        </Text>
      )}

      {/* Continue anyway button */}
      {(status === 'failed' || status === 'processing') && onContinueAnyway && (
        <Pressable
          onPress={onContinueAnyway}
          className="mt-8 border border-bowie-200 rounded-full px-6 py-3 active:opacity-70"
        >
          <Text className="text-bowie-500 text-sm font-medium">
            Ir para o memorial →
          </Text>
        </Pressable>
      )}
    </View>
  );
}
