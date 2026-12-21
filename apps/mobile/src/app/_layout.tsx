import { Stack } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';

import { AuthProvider, useAuth } from '@/providers/auth-provider';

SplashScreen.preventAutoHideAsync();

function RootNavigator() {
  const { loading } = useAuth();

  useEffect(() => {
    if (!loading) {
      void SplashScreen.hideAsync();
    }
  }, [loading]);

  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: '#F7F6F2' } }}>
      <Stack.Screen name="index" />
      <Stack.Screen name="login" />
      <Stack.Screen name="status" />
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="project/[slug]" />
      <Stack.Screen name="news/[slug]" />
      <Stack.Screen name="event/[slug]" />
      <Stack.Screen name="profile" />
      <Stack.Screen name="directory" />
      <Stack.Screen name="club" />
      <Stack.Screen name="leadership" />
      <Stack.Screen name="announcements" />
    </Stack>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <StatusBar style="light" />
      <RootNavigator />
    </AuthProvider>
  );
}
