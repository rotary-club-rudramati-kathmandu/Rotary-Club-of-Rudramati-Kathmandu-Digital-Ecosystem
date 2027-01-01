import { useState } from 'react';
import { View } from 'react-native';

import {
  AppScreen,
  Badge,
  BodyText,
  Card,
  PageHeader,
  PrimaryButton,
  StatusMessage,
  TextField,
  palette,
} from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

export default function ProfileScreen() {
  const { profile, updateDisplayName } = useAuth();
  const [name, setName] = useState(profile?.display_name ?? '');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const save = async () => {
    setBusy(true);
    setMessage(null);
    const result = await updateDisplayName(name);
    setBusy(false);
    if (result.error) setMessage({ tone: 'error', text: result.error });
    else setMessage({ tone: 'success', text: 'Profile updated.' });
  };

  const roleLabel =
    profile?.role === 'super_admin'
      ? 'Super Admin'
      : profile?.role === 'admin'
        ? 'Club Admin'
        : 'Member';

  return (
    <AppScreen>
      <PageHeader eyebrow="Member area" title="My profile" showBack />
      <View style={{ padding: 16 }}>
        <Card>
          <BodyText muted>Verified email</BodyText>
          <BodyText style={{ color: palette.navy, fontWeight: '700', marginTop: 2 }}>
            {profile?.email ?? '—'}
          </BodyText>
          <View style={{ flexDirection: 'row', gap: 6, marginTop: 10 }}>
            <Badge label={roleLabel} tone="royal" />
            <Badge label={profile?.status ?? 'active'} tone="success" />
          </View>
        </Card>
        <Card>
          <TextField
            label="Display name"
            value={name}
            onChangeText={setName}
            placeholder="Your name"
            autoCapitalize="words"
          />
          {message ? <StatusMessage tone={message.tone}>{message.text}</StatusMessage> : null}
          <PrimaryButton label="Save profile" onPress={save} loading={busy} />
        </Card>
        <BodyText muted>
          Membership status and roles are controlled by club administrators.
        </BodyText>
      </View>
    </AppScreen>
  );
}
