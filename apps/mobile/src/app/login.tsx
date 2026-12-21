import { useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import {
  AppScreen,
  Card,
  PageHeader,
  PrimaryButton,
  StatusMessage,
  TextField,
  palette,
} from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

export default function LoginScreen() {
  const { access, signIn } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (access === 'active') router.replace('/home');
  }, [access, router]);

  const submit = async () => {
    setError(null);
    if (!email.trim() || !password) {
      setError('Enter your email address and password.');
      return;
    }
    setBusy(true);
    const result = await signIn(email, password);
    setBusy(false);
    if (result.error) {
      setError(result.error);
      return;
    }
    const next = await import('@/lib/supabase').then(({ supabase }) => supabase.auth.getUser());
    if (next.data.user) router.replace('/home');
  };

  return (
    <AppScreen scroll={false}>
      <PageHeader
        eyebrow="Rotary Club of Rudramati Kathmandu"
        title="Member sign in"
        subtitle="Use the invite-only account approved by the club."
      />
      <View style={styles.body}>
        <Card>
          <TextField
            label="Email address"
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
          />
          <TextField
            label="Password"
            value={password}
            onChangeText={setPassword}
            placeholder="Your password"
            secureTextEntry
          />
          {error ? <StatusMessage tone="error">{error}</StatusMessage> : null}
          <PrimaryButton label="Sign in" onPress={submit} loading={busy} />
        </Card>
        <Text style={styles.note}>
          Membership is by invitation. For a new invitation or a password reset, contact the club at
          rotary.rudramati@gmail.com.
        </Text>
        <Text style={styles.noteSmall}>
          Pending members can sign in to check their approval status.
        </Text>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16 },
  note: {
    color: palette.body,
    fontSize: 13,
    lineHeight: 20,
    marginTop: 8,
    textAlign: 'center',
  },
  noteSmall: {
    color: palette.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
    textAlign: 'center',
  },
});
