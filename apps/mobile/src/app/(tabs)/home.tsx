import { router } from 'expo-router';
import { View } from 'react-native';

import {
  AppScreen,
  Badge,
  BodyText,
  Card,
  CardImage,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  SectionTitle,
  palette,
} from '@/components/ui';
import { clubInfo } from '@/content/club';
import { useAsync } from '@/hooks/use-async';
import {
  fetchPublishedAnnouncements,
  fetchPublishedEvents,
  fetchPublishedNews,
  fetchPublishedProjects,
  formatDateTime,
  relativeTime,
  splitEventsByTime,
} from '@/lib/api';
import { useAuth } from '@/providers/auth-provider';

export default function HomeScreen() {
  const { profile } = useAuth();
  const state = useAsync(
    async () => {
      const [projects, news, events, announcements] = await Promise.all([
        fetchPublishedProjects(),
        fetchPublishedNews(),
        fetchPublishedEvents(),
        fetchPublishedAnnouncements(),
      ]);
      return { projects, news, events, announcements };
    },
    {
      projects: [] as Awaited<ReturnType<typeof fetchPublishedProjects>>,
      news: [] as Awaited<ReturnType<typeof fetchPublishedNews>>,
      events: [] as Awaited<ReturnType<typeof fetchPublishedEvents>>,
      announcements: [] as Awaited<ReturnType<typeof fetchPublishedAnnouncements>>,
    },
  );

  const { upcoming } = splitEventsByTime(state.data.events);
  const nextEvent = upcoming[0];
  const pinned = state.data.announcements[0];
  const latestNews = state.data.news.slice(0, 2);
  const recentProjects = state.data.projects.slice(0, 2);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow={clubInfo.shortName}
        title={`Welcome, ${profile?.display_name ?? 'Member'}`}
        subtitle={
          profile
            ? `${profile.role === 'super_admin' ? 'Super Admin' : profile.role === 'admin' ? 'Club Admin' : 'Member'} · ${profile.email}`
            : undefined
        }
      />
      <View style={{ padding: 16 }}>
        <Card style={{ backgroundColor: palette.navy, borderColor: palette.navy }}>
          <Badge label="Weekly meeting" tone="warning" />
          <BodyText style={{ color: palette.white, fontSize: 18, fontWeight: '700', marginTop: 8 }}>
            {clubInfo.meetingDay} · {clubInfo.meetingTime}
          </BodyText>
          <BodyText style={{ color: '#C9D6E6', marginTop: 4 }}>
            {clubInfo.meetingVenue}
          </BodyText>
        </Card>

        {state.loading && !state.data.projects.length ? (
          <LoadingState label="Loading club content…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : (
          <>
            <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
              <Card style={{ flex: 1, marginBottom: 0 }}>
                <BodyText style={{ color: palette.royal, fontSize: 24, fontWeight: '700' }}>
                  {state.data.projects.length}
                </BodyText>
                <BodyText muted>Projects</BodyText>
              </Card>
              <Card style={{ flex: 1, marginBottom: 0 }}>
                <BodyText style={{ color: palette.royal, fontSize: 24, fontWeight: '700' }}>
                  {upcoming.length}
                </BodyText>
                <BodyText muted>Upcoming events</BodyText>
              </Card>
              <Card style={{ flex: 1, marginBottom: 0 }}>
                <BodyText style={{ color: palette.royal, fontSize: 24, fontWeight: '700' }}>
                  {state.data.announcements.length}
                </BodyText>
                <BodyText muted>Notices</BodyText>
              </Card>
            </View>

            <SectionTitle>Latest announcement</SectionTitle>
            {pinned ? (
              <Card onPress={() => router.push('/announcements')}>
                <Badge label={pinned.pinned ? 'Pinned' : 'Notice'} tone="royal" />
                <BodyText style={{ color: palette.navy, fontWeight: '700', marginTop: 8 }}>
                  {pinned.title}
                </BodyText>
                <BodyText numberOfLines={3}>{pinned.body}</BodyText>
                <BodyText muted style={{ marginTop: 6 }}>
                  {relativeTime(pinned.published_at)}
                </BodyText>
              </Card>
            ) : (
              <EmptyState title="No announcements yet" message="Club notices will appear here." />
            )}

            <SectionTitle>Next event</SectionTitle>
            {nextEvent ? (
              <Card
                onPress={() =>
                  router.push({ pathname: '/event/[slug]', params: { slug: nextEvent.slug } })
                }
              >
                <Badge label={formatDateTime(nextEvent.starts_at)} tone="royal" />
                <BodyText style={{ color: palette.navy, fontWeight: '700', marginTop: 8 }}>
                  {nextEvent.title}
                </BodyText>
                {nextEvent.location ? <BodyText muted>{nextEvent.location}</BodyText> : null}
              </Card>
            ) : (
              <EmptyState title="No upcoming events" message="New events will appear here." />
            )}

            <SectionTitle>Latest news</SectionTitle>
            {latestNews.length === 0 ? (
              <EmptyState title="No news yet" message="Published articles will appear here." />
            ) : (
              latestNews.map((article) => (
                <Card
                  key={article.id}
                  onPress={() =>
                    router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })
                  }
                >
                  <CardImage uri={article.cover_image_url} label="No cover" />
                  <Badge label={article.category} tone="royal" />
                  <BodyText style={{ color: palette.navy, fontWeight: '700', marginTop: 8 }}>
                    {article.title}
                  </BodyText>
                  <BodyText numberOfLines={2}>{article.summary}</BodyText>
                </Card>
              ))
            )}

            <SectionTitle>Recent projects</SectionTitle>
            {recentProjects.length === 0 ? (
              <EmptyState title="No projects yet" message="Published projects will appear here." />
            ) : (
              recentProjects.map((project) => (
                <Card
                  key={project.id}
                  onPress={() =>
                    router.push({ pathname: '/project/[slug]', params: { slug: project.slug } })
                  }
                >
                  <CardImage uri={project.image_url} label="No image" />
                  <Badge label={project.category} tone="royal" />
                  <BodyText style={{ color: palette.navy, fontWeight: '700', marginTop: 8 }}>
                    {project.title}
                  </BodyText>
                  <BodyText numberOfLines={2}>{project.summary}</BodyText>
                </Card>
              ))
            )}
          </>
        )}
      </View>
    </AppScreen>
  );
}
