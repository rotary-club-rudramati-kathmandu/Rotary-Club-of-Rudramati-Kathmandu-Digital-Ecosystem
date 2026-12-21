import { Redirect } from 'expo-router';

import { LoadingState, AppScreen } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

export default function EntryScreen() {
  const { loading, access } = useAuth();

  if (loading) {
    return (
      <AppScreen>
        <LoadingState label="Checking your session…" />
      </AppScreen>
    );
  }

  if (access === 'active') {
    return <Redirect href="/home" />;
  }
  if (access === 'unauthenticated') {
    return <Redirect href="/login" />;
  }
  return <Redirect href="/status" />;
}
