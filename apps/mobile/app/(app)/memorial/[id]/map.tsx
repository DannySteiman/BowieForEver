import { useState, useEffect } from 'react';
import { View, Text, ActivityIndicator, Platform } from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { subscribeToMemories } from '@bowie/firebase';
import type { Memory } from '@bowie/firebase';

export default function MapScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [memories, setMemories] = useState<Memory[]>([]);
  const [loading, setLoading] = useState(true);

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

  if (located.length === 0) {
    return (
      <View className="flex-1 bg-cream items-center justify-center px-8">
        <Text className="text-4xl mb-3">📍</Text>
        <Text className="text-bowie-900 font-semibold text-center">Nenhuma memória com localização.</Text>
        <Text className="text-gray-400 text-sm text-center mt-1">
          Adicione localização ao enviar uma lembrança.
        </Text>
      </View>
    );
  }

  // Dynamic import only on native (react-native-maps not web-compatible)
  const MapView = require('react-native-maps').default;
  const { Marker } = require('react-native-maps');

  const initialRegion = {
    latitude: located[0].location!.lat,
    longitude: located[0].location!.lng,
    latitudeDelta: 0.05,
    longitudeDelta: 0.05,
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
