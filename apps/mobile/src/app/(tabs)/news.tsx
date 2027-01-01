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
import { fetchPublishedNews, formatDate } from '@/lib/api';

export default function NewsScreen() {
  const state = useAsync(fetchPublishedNews, []);

  return (
    <AppScreen refreshing={state.loading} onRefresh={state.refresh}>
      <PageHeader
        eyebrow="News & Updates"
        title="Club newsroom"
        subtitle="News and project updates published by the club."
      />
      <View style={{ padding: 16 }}>
        {state.loading && state.data.length === 0 ? (
          <LoadingState label="Loading news…" />
        ) : state.error ? (
          <ErrorState message={state.error} offline={state.offline} onRetry={state.refresh} />
        ) : state.data.length === 0 ? (
          <EmptyState
            title="No published articles yet"
            message="News articles published by administrators will appear here."
          />
        ) : (
          state.data.map((article) => (
            <Card
              key={article.id}
              onPress={() =>
                router.push({ pathname: '/news/[slug]', params: { slug: article.slug } })
              }
            >
              <CardImage uri={article.cover_image_url} label="No cover" />
              <View style={{ flexDirection: 'row', gap: 6, flexWrap: 'wrap' }}>
                <Badge label={article.category} tone="royal" />
                {article.visibility === 'members' ? (
                  <Badge label="Members only" tone="warning" />
                ) : null}
              </View>
              <BodyText style={{ color: palette.navy, fontSize: 17, fontWeight: '700', marginTop: 8 }}>
                {article.title}
              </BodyText>
              <BodyText numberOfLines={3}>{article.summary}</BodyText>
              <BodyText muted style={{ marginTop: 6 }}>
                {formatDate(article.published_at)}
              </BodyText>
            </Card>
          ))
        )}
      </View>
    </AppScreen>
  );
}
