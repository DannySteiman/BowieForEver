import { Text, View } from 'react-native';

export default function HomeScreen() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#faf8f5' }}>
      <Text style={{ fontSize: 32, fontWeight: 'bold', color: '#1e3a5f' }}>Bowie Forever</Text>
      <Text style={{ fontSize: 14, color: '#9ca3af', marginTop: 8, letterSpacing: 2 }}>LIVING MEMORIAL</Text>
    </View>
  );
}
