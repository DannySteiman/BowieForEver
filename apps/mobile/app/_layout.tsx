import '../global.css';
import { Stack, useRouter, useSegments } from 'expo-router';
import { useEffect } from 'react';
import { onAuthChanged } from '@bowie/firebase';
import { useAuthStore } from '../stores/authStore';
import { registerForPushNotifications } from '../utils/notifications';

export default function RootLayout() {
  const { setUser, setLoading, user, loading } = useAuthStore();
  const router = useRouter();
  const segments = useSegments();

  useEffect(() => {
    const unsub = onAuthChanged((u) => {
      setUser(u);
      setLoading(false);
      if (u) {
        registerForPushNotifications(u.uid).catch(console.error);
      }
    });
    return unsub;
  }, []);

  useEffect(() => {
    if (loading) return;
    const inAuth = segments[0] === '(auth)';
    if (!user && !inAuth) {
      router.replace('/(auth)/welcome');
    } else if (user && inAuth) {
      router.replace('/(app)/home');
    }
  }, [user, loading, segments]);

  return <Stack screenOptions={{ headerShown: false }} />;
}
