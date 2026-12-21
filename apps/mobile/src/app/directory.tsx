import { View, StyleSheet, Text } from 'react-native';

import {
  AppScreen,
  BodyText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  palette,
} from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { fetchMemberDirectory, formatDate } from '@/lib/api';

export default function DirectoryScreen() {
  const state = useAsync(fetchMemberDirectory, []);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow="Members"
        title="Member directory"
        subtitle="Active members of Rotary Club of Rudramati Kathmandu."
        showBack
      />
      <View style={{ padding: 16 }}>
        {state.loading && state.data.length === 0 ? (
          <LoadingState label="Loading members…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : state.data.length === 0 ? (
          <EmptyState title="No active members" message="Approved members will appear here." />
        ) : (
          <Card>
            {state.data.map((member, index) => (
              <View
                key={`${member.display_name}-${index}`}
                style={[styles.row, index < state.data.length - 1 && styles.rowBorder]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={styles.name}>{member.display_name}</Text>
                  <BodyText muted>
                    {member.role === 'super_admin'
                      ? 'Super Admin'
                      : member.role === 'admin'
                        ? 'Club Admin'
                        : 'Member'}
                  </BodyText>
                </View>
                {member.approved_at ? (
                  <Text style={styles.date}>{formatDate(member.approved_at)}</Text>
                ) : null}
              </View>
            ))}
          </Card>
        )}
      </View>
    </AppScreen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10 },
  rowBorder: { borderBottomWidth: 1, borderBottomColor: palette.border },
  name: { color: palette.navy, fontSize: 15, fontWeight: '600' },
  date: { color: palette.muted, fontSize: 11 },
});
