import { router } from 'expo-router';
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
  SectionTitle,
  palette,
} from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { fetchPublishedEvents, formatDateTime, splitEventsByTime } from '@/lib/api';

export default function EventsScreen() {
  const state = useAsync(fetchPublishedEvents, []);
  const { upcoming, past } = splitEventsByTime(state.data);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow="Events & Meetings"
        title="Club calendar"
        subtitle="Meetings, service activities and member events."
      />
      <View style={{ padding: 16 }}>
        {state.loading && state.data.length === 0 ? (
          <LoadingState label="Loading events…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : state.data.length === 0 ? (
          <EmptyState
            title="No published events yet"
            message="Events published by administrators will appear here."
          />
        ) : (
          <>
            <SectionTitle>Upcoming</SectionTitle>
            {upcoming.length === 0 ? (
              <EmptyState title="No upcoming events" message="Check back later for new events." />
            ) : (
              upcoming.map((event) => <EventCard key={event.id} event={event} />)
            )}
            {past.length > 0 ? (
              <>
                <SectionTitle>Past events</SectionTitle>
                {past.map((event) => (
                  <EventCard key={event.id} event={event} muted />
                ))}
              </>
            ) : null}
          </>
        )}
      </View>
    </AppScreen>
  );
}

function EventCard({
  event,
  muted,
}: {
  event: Awaited<ReturnType<typeof fetchPublishedEvents>>[number];
  muted?: boolean;
}) {
  return (
    <Card
      onPress={() =>
        router.push({ pathname: '/event/[slug]', params: { slug: event.slug } })
      }
    >
      <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
        <Badge label={formatDateTime(event.starts_at)} tone={muted ? 'neutral' : 'royal'} />
        {event.visibility === 'members' ? (
          <Badge label="Members only" tone="warning" />
        ) : null}
      </View>
      <BodyText style={{ color: palette.navy, fontSize: 17, fontWeight: '700', marginTop: 8 }}>
        {event.title}
      </BodyText>
      {event.location ? <BodyText muted>{event.location}</BodyText> : null}
      <BodyText numberOfLines={3} style={{ marginTop: 4 }}>
        {event.description}
      </BodyText>
    </Card>
  );
}
