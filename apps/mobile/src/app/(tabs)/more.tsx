import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AppScreen, BodyText, Card, PageHeader, palette } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

const links = [
  { label: 'My profile', detail: 'Account details and display name', href: '/profile' },
  { label: 'Member directory', detail: 'Active club members', href: '/directory' },
  { label: 'Announcements', detail: 'Notices for members', href: '/announcements' },
  { label: 'Club information', detail: 'About the club and meeting details', href: '/club' },
  { label: 'Leadership', detail: 'Club board for 2026–27', href: '/leadership' },
] as const;

export default function MoreScreen() {
  const { profile, signOut } = useAuth();

  return (
    <AppScreen>
      <PageHeader
        eyebrow="Member area"
        title="More"
        subtitle={profile ? `${profile.display_name} · ${profile.email}` : undefined}
      />
      <View style={{ padding: 16 }}>
        {links.map((link) => (
          <Pressable
            key={link.href}
            onPress={() => router.push(link.href)}
            style={({ pressed }) => [styles.row, pressed && { opacity: 0.7 }]}
          >
            <View style={{ flex: 1 }}>
              <Text style={styles.rowTitle}>{link.label}</Text>
              <BodyText muted>{link.detail}</BodyText>
            </View>
            <Text style={styles.chevron}>›</Text>
          </Pressable>
        ))}

        <Card style={{ marginTop: 12 }}>
          <BodyText muted>
            Rotary Club of Rudramati Kathmandu · Powered by Supabase
          </BodyText>
        </Card>

        <Pressable
          onPress={() => {
            void signOut().then(() => router.replace('/login'));
          }}
          style={({ pressed }) => [styles.signOut, pressed && { opacity: 0.7 }]}
        >
          <Text style={styles.signOutText}>Sign out</Text>
        </Pressable>
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: palette.white,
    borderWidth: 1,
    borderColor: palette.border,
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 14,
    marginBottom: 10,
  },
  rowTitle: { color: palette.navy, fontSize: 16, fontWeight: '700', marginBottom: 2 },
  chevron: { color: palette.royal, fontSize: 24, fontWeight: '600', marginLeft: 8 },
  signOut: {
    marginTop: 8,
    minHeight: 48,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: palette.error,
    alignItems: 'center',
    justifyContent: 'center',
  },
  signOutText: { color: palette.error, fontSize: 15, fontWeight: '700' },
});
