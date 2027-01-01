import { router } from 'expo-router';
import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/theme';

export const palette = Colors.brand;

export function AppScreen({
  children,
  refreshing,
  onRefresh,
  scroll = true,
}: {
  children: ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  scroll?: boolean;
}) {
  if (!scroll) {
    return <SafeAreaView style={styles.safe}>{children}</SafeAreaView>;
  }
  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          onRefresh ? (
            <RefreshControl
              refreshing={Boolean(refreshing)}
              onRefresh={onRefresh}
              tintColor={palette.royal}
              colors={[palette.royal]}
            />
          ) : undefined
        }
      >
        {children}
      </ScrollView>
    </SafeAreaView>
  );
}

export function PageHeader({
  eyebrow,
  title,
  subtitle,
  showBack,
}: {
  eyebrow: string;
  title: string;
  subtitle?: string;
  showBack?: boolean;
}) {
  return (
    <View style={styles.hero}>
      {showBack ? (
        <Pressable onPress={() => router.back()} style={styles.backButton} hitSlop={12}>
          <Text style={styles.backText}>← Back</Text>
        </Pressable>
      ) : null}
      <Text style={styles.eyebrow}>{eyebrow}</Text>
      <Text style={styles.heroTitle}>{title}</Text>
      {subtitle ? <Text style={styles.heroSubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

export function BodyText({
  children,
  muted,
  style,
  numberOfLines,
}: {
  children: ReactNode;
  muted?: boolean;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
}) {
  return (
    <Text numberOfLines={numberOfLines} style={[styles.body, muted && styles.mutedText, style]}>
      {children}
    </Text>
  );
}

export function Card({
  children,
  style,
  onPress,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
}) {
  if (onPress) {
    return (
      <Pressable onPress={onPress} style={({ pressed }) => [styles.card, style, pressed && styles.pressed]}>
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Badge({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'neutral' | 'success' | 'warning' | 'royal' | 'danger';
}) {
  const toneStyle = {
    neutral: { backgroundColor: palette.surface, color: palette.muted },
    success: { backgroundColor: '#E5F3EE', color: palette.success },
    warning: { backgroundColor: '#FFF3DD', color: palette.warning },
    royal: { backgroundColor: palette.surface, color: palette.royal },
    danger: { backgroundColor: '#FDECEA', color: palette.error },
  }[tone];

  return (
    <View style={[styles.badge, { backgroundColor: toneStyle.backgroundColor }]}>
      <Text style={[styles.badgeText, { color: toneStyle.color }]}>{label}</Text>
    </View>
  );
}

export function PrimaryButton({
  label,
  onPress,
  disabled,
  loading,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled || loading}
      style={({ pressed }) => [
        styles.primaryButton,
        (disabled || loading) && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.navy} />
      ) : (
        <Text style={styles.primaryButtonText}>{label}</Text>
      )}
    </Pressable>
  );
}

export function SecondaryButton({
  label,
  onPress,
  disabled,
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.secondaryButton,
        disabled && styles.disabled,
        pressed && styles.pressed,
      ]}
    >
      <Text style={styles.secondaryButtonText}>{label}</Text>
    </Pressable>
  );
}

export function TextField({
  label,
  value,
  onChangeText,
  placeholder,
  secureTextEntry,
  keyboardType,
  autoCapitalize = 'none',
  multiline,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  secureTextEntry?: boolean;
  keyboardType?: 'default' | 'email-address';
  autoCapitalize?: 'none' | 'sentences' | 'words';
  multiline?: boolean;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.muted}
        secureTextEntry={secureTextEntry}
        keyboardType={keyboardType}
        autoCapitalize={autoCapitalize}
        autoCorrect={false}
        multiline={multiline}
        style={[styles.input, multiline && styles.multilineInput]}
      />
    </View>
  );
}

export function LoadingState({ label = 'Loading…' }: { label?: string }) {
  return (
    <View style={styles.state}>
      <ActivityIndicator color={palette.royal} />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

export function EmptyState({
  title,
  message,
}: {
  title: string;
  message: string;
}) {
  return (
    <Card style={styles.stateCard}>
      <Text style={styles.stateTitle}>{title}</Text>
      <Text style={styles.stateText}>{message}</Text>
    </Card>
  );
}

export function ErrorState({
  message,
  offline,
  onRetry,
}: {
  message: string;
  offline?: boolean;
  onRetry: () => void;
}) {
  return (
    <Card style={styles.stateCard}>
      <Text style={styles.stateTitle}>
        {offline ? "You're offline" : 'Something went wrong'}
      </Text>
      <Text style={styles.stateText}>
        {offline
          ? 'Check your internet connection and try again.'
          : message}
      </Text>
      <View style={{ marginTop: 12 }}>
        <SecondaryButton label="Try again" onPress={onRetry} />
      </View>
    </Card>
  );
}

export function StatusMessage({
  tone,
  children,
}: {
  tone: 'error' | 'success';
  children: ReactNode;
}) {
  return (
    <View
      style={[
        styles.message,
        tone === 'error' ? styles.messageError : styles.messageSuccess,
      ]}
    >
      <Text
        style={[
          styles.messageText,
          { color: tone === 'error' ? palette.error : palette.success },
        ]}
      >
        {children}
      </Text>
    </View>
  );
}

export function ImagePlaceholder({ label }: { label: string }) {
  return (
    <View style={styles.imagePlaceholder}>
      <Text style={styles.imagePlaceholderText}>{label}</Text>
    </View>
  );
}

export function CardImage({
  uri,
  label = 'No image',
}: {
  uri: string | null | undefined;
  label?: string;
}) {
  if (!uri) {
    return <ImagePlaceholder label={label} />;
  }
  return (
    <Image
      source={{ uri }}
      style={styles.cardImage}
      contentFit="cover"
      transition={150}
    />
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: palette.paper },
  scrollContent: { paddingBottom: 36 },
  hero: {
    backgroundColor: palette.navy,
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 26,
  },
  eyebrow: {
    color: palette.gold,
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 1.4,
    textTransform: 'uppercase',
  },
  heroTitle: {
    color: palette.white,
    fontSize: 26,
    fontWeight: '700',
    lineHeight: 32,
    marginTop: 8,
  },
  heroSubtitle: {
    color: '#C9D6E6',
    fontSize: 14,
    lineHeight: 21,
    marginTop: 8,
  },
  backButton: { alignSelf: 'flex-start', marginBottom: 10 },
  backText: { color: palette.gold, fontSize: 14, fontWeight: '600' },
  sectionTitle: {
    color: palette.navy,
    fontSize: 18,
    fontWeight: '700',
    marginBottom: 10,
  },
  body: { color: palette.body, fontSize: 15, lineHeight: 23 },
  mutedText: { color: palette.muted, fontSize: 13, lineHeight: 19 },
  card: {
    backgroundColor: palette.white,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: palette.border,
    padding: 16,
    marginBottom: 12,
  },
  pressed: { opacity: 0.75 },
  badge: {
    alignSelf: 'flex-start',
    borderRadius: 99,
    paddingHorizontal: 9,
    paddingVertical: 3,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
    letterSpacing: 0.4,
  },
  primaryButton: {
    minHeight: 48,
    borderRadius: 4,
    backgroundColor: palette.gold,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  primaryButtonText: { color: palette.navy, fontSize: 15, fontWeight: '700' },
  secondaryButton: {
    minHeight: 44,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: palette.navy,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  secondaryButtonText: { color: palette.navy, fontSize: 14, fontWeight: '600' },
  disabled: { opacity: 0.55 },
  field: { marginBottom: 14 },
  fieldLabel: {
    color: palette.navy,
    fontSize: 13,
    fontWeight: '600',
    marginBottom: 6,
  },
  input: {
    minHeight: 46,
    borderWidth: 1,
    borderColor: '#CBD2DC',
    borderRadius: 4,
    backgroundColor: palette.white,
    paddingHorizontal: 12,
    paddingVertical: 10,
    fontSize: 15,
    color: palette.navy,
  },
  multilineInput: { minHeight: 96, textAlignVertical: 'top' },
  state: { alignItems: 'center', paddingVertical: 28, gap: 10 },
  stateText: { color: palette.muted, fontSize: 14, lineHeight: 20, textAlign: 'center' },
  stateTitle: {
    color: palette.navy,
    fontSize: 16,
    fontWeight: '700',
    marginBottom: 4,
    textAlign: 'center',
  },
  stateCard: { alignItems: 'center', paddingVertical: 22, marginTop: 8 },
  message: {
    borderRadius: 4,
    borderWidth: 1,
    padding: 10,
    marginBottom: 12,
  },
  messageError: { backgroundColor: '#FDECEA', borderColor: '#F3B8B2' },
  messageSuccess: { backgroundColor: '#E5F3EE', borderColor: '#B5DFD0' },
  messageText: { fontSize: 13, lineHeight: 19, fontWeight: '600' },
  imagePlaceholder: {
    height: 140,
    borderRadius: 6,
    backgroundColor: palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  cardImage: {
    height: 140,
    borderRadius: 6,
    backgroundColor: palette.surface,
    marginBottom: 12,
  },
  imagePlaceholderText: {
    color: palette.royal,
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
});
