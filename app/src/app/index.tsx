import { router } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { KancilAvatar } from '@/components/kancil-avatar';
import { api, type Level, type Scenario } from '@/lib/api';
import { useSession } from '@/lib/session';
import { colors, radius, space } from '@/lib/theme';

const LEVELS: { id: Level; label: string; hint: string }[] = [
  { id: 'pemula', label: 'Pemula', hint: 'Just starting' },
  { id: 'boleh', label: 'Boleh', hint: 'Getting there' },
  { id: 'hebat', label: 'Hebat', hint: 'Confident' },
];

export default function Home() {
  const { level, setLevel, start } = useSession();
  const [scenarios, setScenarios] = useState<Scenario[] | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    api
      .scenarios()
      .then(setScenarios)
      .catch(() => setFailed(true));
  }, []);
  useEffect(load, [load]);
  const retry = () => {
    setFailed(false);
    load();
  };

  const open = (s: Scenario) => {
    start(s);
    router.push({ pathname: '/chat/[id]', params: { id: s.id } });
  };

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.hero}>
        <KancilAvatar size={72} />
        <View style={{ flex: 1 }}>
          <Text style={styles.hello}>Hai! Saya Kancil.</Text>
          <Text style={styles.sub}>Let&apos;s practise speaking Malay together. Mistakes are okay!</Text>
        </View>
      </View>

      <Text style={styles.section}>How much Malay do you know?</Text>
      <View style={styles.levels}>
        {LEVELS.map((l) => {
          const selected = l.id === level;
          return (
            <Pressable
              key={l.id}
              onPress={() => setLevel(l.id)}
              accessibilityRole="radio"
              accessibilityState={{ selected }}
              style={[styles.level, selected && styles.levelSelected]}>
              <Text style={[styles.levelLabel, selected && styles.levelLabelSelected]}>{l.label}</Text>
              <Text style={[styles.levelHint, selected && styles.levelLabelSelected]}>{l.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={styles.section}>Where shall we go today?</Text>
      {failed ? (
        <View style={styles.notice}>
          <Text style={styles.noticeText}>
            Kancil can&apos;t reach the server. Is it running? (See the README for EXPO_PUBLIC_API_URL.)
          </Text>
          <Pressable onPress={retry} style={styles.retry}>
            <Text style={styles.retryText}>Try again</Text>
          </Pressable>
        </View>
      ) : !scenarios ? (
        <ActivityIndicator color={colors.kancil} style={{ marginTop: space.xl }} />
      ) : (
        scenarios.map((s) => (
          <Pressable
            key={s.id}
            onPress={() => open(s)}
            accessibilityRole="button"
            style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }]}>
            <Text style={styles.cardEmoji}>{s.emoji}</Text>
            <View style={{ flex: 1 }}>
              <Text style={styles.cardTitle}>{s.title_ms}</Text>
              <Text style={styles.cardSub}>{s.title_en}</Text>
              <Text style={styles.cardGoal}>{s.goal_en}</Text>
            </View>
          </Pressable>
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  hero: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginBottom: space.sm },
  hello: { fontSize: 26, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 15, color: colors.inkSoft, marginTop: 2 },
  section: { fontSize: 17, fontWeight: '700', color: colors.ink, marginTop: space.md },
  levels: { flexDirection: 'row', gap: space.sm },
  level: {
    flex: 1,
    padding: space.md,
    borderRadius: radius.md,
    backgroundColor: colors.card,
    borderWidth: 2,
    borderColor: colors.border,
    alignItems: 'center',
  },
  levelSelected: { backgroundColor: colors.leaf, borderColor: colors.leaf },
  levelLabel: { fontSize: 16, fontWeight: '700', color: colors.ink },
  levelHint: { fontSize: 12, color: colors.inkSoft, marginTop: 2 },
  levelLabelSelected: { color: '#fff' },
  card: {
    flexDirection: 'row',
    gap: space.md,
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.card,
    borderWidth: 1,
    borderColor: colors.border,
    alignItems: 'center',
  },
  cardEmoji: { fontSize: 40 },
  cardTitle: { fontSize: 18, fontWeight: '800', color: colors.ink },
  cardSub: { fontSize: 14, color: colors.kancil, fontWeight: '600' },
  cardGoal: { fontSize: 13, color: colors.inkSoft, marginTop: 4 },
  notice: { padding: space.lg, borderRadius: radius.md, backgroundColor: colors.kancilSoft, gap: space.md },
  noticeText: { color: colors.ink, fontSize: 14 },
  retry: {
    alignSelf: 'flex-start',
    backgroundColor: colors.kancil,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    borderRadius: radius.pill,
  },
  retryText: { color: '#fff', fontWeight: '700' },
});
