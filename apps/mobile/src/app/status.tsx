import { useRouter } from 'expo-router';
import { View } from 'react-native';

import {
  AppScreen,
  BodyText,
  Card,
  PageHeader,
  PrimaryButton,
  SecondaryButton,
  StatusMessage,
} from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

const copy = {
  pending: {
    title: 'Your membership is waiting for approval',
    message:
      'Your account is registered. An administrator still needs to approve your membership before you can open the member area.',
  },
  rejected: {
    title: 'Your membership was declined',
    message:
      'Contact the club if you think this is a mistake. An administrator can send you a new invitation.',
  },
  revoked: {
    title: 'Your membership access is revoked',
    message:
      'Contact the club if you have questions. An administrator can send you a new invitation.',
  },
  missing: {
    title: 'No membership profile found',
    message:
      'Your sign-in worked, but there is no member profile for this account. Contact the club for help.',
  },
  error: {
    title: 'Your profile could not be loaded',
    message: 'Check your internet connection, then try again.',
  },
  unauthenticated: {
    title: 'You are signed out',
    message: 'Sign in with your approved member account.',
  },
} as const;

export default function StatusScreen() {
  const { access, profile, profileError, signOut, refreshProfile, loading } = useAuth();
  const router = useRouter();
  const entry = copy[access as keyof typeof copy] ?? copy.pending;

  return (
    <AppScreen scroll={false}>
      <PageHeader eyebrow="Membership status" title={entry.title} />
      <View style={{ padding: 16 }}>
        <Card>
          {profile ? (
            <BodyText muted>
              Signed in as {profile.display_name} · {profile.email}
            </BodyText>
          ) : null}
          <BodyText>{entry.message}</BodyText>
          {profileError ? (
            <View style={{ marginTop: 10 }}>
              <StatusMessage tone="error">{profileError}</StatusMessage>
            </View>
          ) : null}
          <View style={{ gap: 10, marginTop: 16 }}>
            <SecondaryButton
              label={loading ? 'Checking…' : 'Check status again'}
              onPress={() => void refreshProfile()}
              disabled={loading}
            />
            <PrimaryButton
              label="Sign out"
              onPress={() => {
                void signOut().then(() => router.replace('/login'));
              }}
            />
          </View>
        </Card>
      </View>
    </AppScreen>
  );
}
