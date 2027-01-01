import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { View } from 'react-native';

import {
  AppScreen,
  Badge,
  BodyText,
  EmptyState,
  ErrorState,
  LoadingState,
  PageHeader,
  palette,
} from '@/components/ui';
import { useAsync } from '@/hooks/use-async';
import { fetchProjectBySlug, formatDate } from '@/lib/api';

export default function ProjectDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const state = useAsync(() => fetchProjectBySlug(String(slug)), null);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader eyebrow="Project" title="Project details" showBack />
      <View style={{ padding: 16 }}>
        {state.loading ? (
          <LoadingState label="Loading project…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : !state.data ? (
          <EmptyState title="Project not found" message="This project is not published or does not exist." />
        ) : (
          <>
            {state.data.image_url ? (
              <Image
                source={{ uri: state.data.image_url }}
                style={{ height: 190, borderRadius: 8, marginBottom: 14, backgroundColor: palette.surface }}
                contentFit="cover"
              />
            ) : null}
            <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
              <Badge label={state.data.category} tone="royal" />
              {state.data.visibility === 'members' ? (
                <Badge label="Members only" tone="warning" />
              ) : null}
            </View>
            <BodyText style={{ color: palette.navy, fontSize: 24, fontWeight: '700', marginTop: 10 }}>
              {state.data.title}
            </BodyText>
            <BodyText muted style={{ marginTop: 4 }}>
              {state.data.project_date ? formatDate(state.data.project_date) : ''}
              {state.data.location ? ` · ${state.data.location}` : ''}
            </BodyText>
            <BodyText style={{ fontSize: 16, marginTop: 14 }}>{state.data.summary}</BodyText>
            {state.data.body ? (
              <BodyText style={{ fontSize: 15, marginTop: 12 }}>{state.data.body}</BodyText>
            ) : null}
          </>
        )}
      </View>
    </AppScreen>
  );
}
