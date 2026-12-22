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
  palette,
} from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { fetchPublishedProjects, formatDate } from '@/lib/api';

export default function ProjectsScreen() {
  const state = useAsync(fetchPublishedProjects, []);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow="Projects & Impact"
        title="Service in action"
        subtitle="Published projects and reported activities from the club."
      />
      <View style={{ padding: 16 }}>
        {state.loading && state.data.length === 0 ? (
          <LoadingState label="Loading projects…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : state.data.length === 0 ? (
          <EmptyState
            title="No published projects yet"
            message="Project records published by administrators will appear here."
          />
        ) : (
          state.data.map((project) => (
            <Card
              key={project.id}
              onPress={() =>
                router.push({ pathname: '/project/[slug]', params: { slug: project.slug } })
              }
            >
              <CardImage uri={project.image_url} label="No image" />
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={project.category} tone="royal" />
                {project.visibility === 'members' ? (
                  <Badge label="Members only" tone="warning" />
                ) : null}
              </View>
              <BodyText style={{ color: palette.navy, fontSize: 17, fontWeight: '700', marginTop: 8 }}>
                {project.title}
              </BodyText>
              <BodyText numberOfLines={3}>{project.summary}</BodyText>
              <BodyText muted style={{ marginTop: 6 }}>
                {project.project_date ? formatDate(project.project_date) : 'Club project'}
                {project.location ? ` · ${project.location}` : ''}
              </BodyText>
            </Card>
          ))
        )}
      </View>
    </AppScreen>
  );
}
