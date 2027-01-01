import { Redirect, Tabs } from 'expo-router';
import { Text, type ColorValue } from 'react-native';

import { palette } from '@/components/ui';
import { useAuth } from '@/providers/auth-provider';

function tabIcon(symbol: string) {
  return function TabIcon({ color }: { color: ColorValue }) {
    return <Text style={{ color, fontSize: 18, lineHeight: 22 }}>{symbol}</Text>;
  };
}

export default function TabsLayout() {
  const { loading, access } = useAuth();

  if (loading) return null;
  if (access !== 'active') {
    return <Redirect href="/" />;
  }

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.royal,
        tabBarInactiveTintColor: palette.muted,
        tabBarStyle: {
          backgroundColor: palette.white,
          borderTopColor: palette.border,
          height: 62,
          paddingTop: 6,
          paddingBottom: 8,
        },
        tabBarLabelStyle: { fontSize: 11, fontWeight: '600' },
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: tabIcon('⌂') }} />
      <Tabs.Screen name="projects" options={{ title: 'Projects', tabBarIcon: tabIcon('▦') }} />
      <Tabs.Screen name="news" options={{ title: 'News', tabBarIcon: tabIcon('✎') }} />
      <Tabs.Screen name="events" options={{ title: 'Events', tabBarIcon: tabIcon('▣') }} />
      <Tabs.Screen name="more" options={{ title: 'More', tabBarIcon: tabIcon('⋯') }} />
    </Tabs>
  );
}
