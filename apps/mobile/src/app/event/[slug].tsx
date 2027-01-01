import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import {
  AppScreen,
  Badge,
  BodyText,
  Card,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  palette,
} from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { fetchEventBySlug, formatDateTime } from '@/lib/api';

export default function EventDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const state = useAsync(() => fetchEventBySlug(String(slug)), null);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader eyebrow="Event" title="Event details" showBack />
      <View style={{ padding: 16 }}>
        {state.loading ? (
          <LoadingState label="Loading event…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : !state.data ? (
          <EmptyState title="Event not found" message="This event is not published or does not exist." />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Badge label="Club event" tone="royal" />
              {state.data.visibility === 'members' ? (
                <Badge label="Members only" tone="warning" />
              ) : null}
            </View>
            <BodyText style={{ color: palette.navy, fontSize: 24, fontWeight: '700', marginTop: 10 }}>
              {state.data.title}
            </BodyText>
            <Card style={{ marginTop: 14 }}>
              <BodyText style={{ color: palette.navy, fontWeight: '700' }}>
                {formatDateTime(state.data.starts_at)}
                {state.data.ends_at ? ` — ${formatDateTime(state.data.ends_at)}` : ''}
              </BodyText>
              {state.data.location ? (
                <BodyText muted style={{ marginTop: 4 }}>
                  {state.data.location}
                </BodyText>
              ) : null}
            </Card>
            <BodyText style={{ fontSize: 15 }}>{state.data.description}</BodyText>
          </>
        )}
      </View>
    </AppScreen>
  );
}
