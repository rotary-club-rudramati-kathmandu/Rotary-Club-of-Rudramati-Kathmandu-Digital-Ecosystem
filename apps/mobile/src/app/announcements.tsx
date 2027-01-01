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
import { fetchPublishedAnnouncements, relativeTime } from '@/lib/api';

export default function AnnouncementsScreen() {
  const state = useAsync(fetchPublishedAnnouncements, []);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow="Club notices"
        title="Announcements"
        subtitle="News and notices published for members."
        showBack
      />
      <View style={{ padding: 16 }}>
        {state.loading && state.data.length === 0 ? (
          <LoadingState label="Loading announcements…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : state.data.length === 0 ? (
          <EmptyState title="No announcements" message="Club announcements will appear here." />
        ) : (
          state.data.map((announcement) => (
            <Card key={announcement.id}>
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                {announcement.pinned ? <Badge label="Pinned" tone="royal" /> : null}
                {announcement.visibility === 'members' ? (
                  <Badge label="Members only" tone="warning" />
                ) : null}
              </View>
              <BodyText style={{ color: palette.navy, fontSize: 17, fontWeight: '700', marginTop: 8 }}>
                {announcement.title}
              </BodyText>
              <BodyText style={{ marginTop: 6 }}>{announcement.body}</BodyText>
              <BodyText muted style={{ marginTop: 6 }}>
                {relativeTime(announcement.published_at)}
              </BodyText>
            </Card>
          ))
        )}
      </View>
    </AppScreen>
  );
}
