import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { Linking } from 'react-native';
import { useRouter } from 'expo-router';
import { acceptInvite } from '@bowie/firebase';
import { useAuthStore } from '../../stores/authStore';

export default function AppLayout() {
  const router = useRouter();
  const { user } = useAuthStore();

  useEffect(() => {
    // Handle deep links when app is already open
    const sub = Linking.addEventListener('url', ({ url }) => {
      handleInviteUrl(url);
    });

    // Handle deep link that launched the app
    Linking.getInitialURL().then((url) => {
      if (url) handleInviteUrl(url);
    });

    return () => sub.remove();
  }, [user]);

  async function handleInviteUrl(url: string) {
    if (!url.includes('invite') || !user) return;
    try {
      const parsed = new URL(url);
      const token = parsed.searchParams.get('token');
      if (!token) return;
      const memorialId = await acceptInvite(token, user.uid);
      if (memorialId) {
        router.push(`/(app)/memorial/${memorialId}`);
      }
    } catch {
      // Silently ignore parse errors
    }
  }

  return <Stack screenOptions={{ headerShown: false }} />;
}
