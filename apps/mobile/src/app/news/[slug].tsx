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
import { fetchNewsBySlug, formatDate } from '@/lib/api';

export default function NewsDetailScreen() {
  const { slug } = useLocalSearchParams<{ slug: string }>();
  const state = useAsync(() => fetchNewsBySlug(String(slug)), null);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader eyebrow="News" title="Article" showBack />
      <View style={{ padding: 16 }}>
        {state.loading ? (
          <LoadingState label="Loading article…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : !state.data ? (
          <EmptyState title="Article not found" message="This article is not published or does not exist." />
        ) : (
          <>
            {state.data.cover_image_url ? (
              <Image
                source={{ uri: state.data.cover_image_url }}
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
              {formatDate(state.data.published_at)}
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
