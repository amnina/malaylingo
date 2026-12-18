import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { api, type ParentSummary } from '@/lib/api';
import { averageMalayShare, useSession } from '@/lib/session';
import { speakMalay } from '@/lib/speech';
import { colors, radius, space } from '@/lib/theme';

/** The end-of-session note for parents, in English. */
export default function Summary() {
  const { scenario, level, turns, stats } = useSession();
  const [summary, setSummary] = useState<ParentSummary | null>(null);
  const [failed, setFailed] = useState(false);

  const load = () => {
    if (!scenario) return;
    api
      .summary({ scenarioId: scenario.id, level, history: turns })
      .then(setSummary)
      .catch(() => setFailed(true));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  const malay = averageMalayShare(stats);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.celebrate}>
        <Text style={styles.big}>🎉 Syabas!</Text>
        <Text style={styles.celebrateText}>
          You earned {stats.childTurns} {stats.childTurns === 1 ? 'star' : 'stars'} today.
        </Text>
        <Text style={styles.handOver}>Now pass the phone to a grown-up 👇</Text>
      </View>

      <View style={styles.statsRow}>
        <Stat label="Times spoken" value={String(stats.childTurns)} />
        <Stat label="Malay used" value={malay === null ? '–' : `${Math.round(malay * 100)}%`} />
      </View>

      {failed ? (
        <Pressable
          onPress={() => {
            setFailed(false);
            load();
          }}
          style={styles.card}>
          <Text style={styles.error}>Couldn&apos;t write the summary. Tap to try again.</Text>
        </Pressable>
      ) : !summary ? (
        <View style={styles.card}>
          <ActivityIndicator color={colors.kancil} />
          <Text style={styles.muted}>Kancil is writing your summary…</Text>
        </View>
      ) : (
        <>
          <View style={styles.card}>
            <Text style={styles.headline}>{summary.headline}</Text>
            {summary.what_they_did.map((d) => (
              <Text key={d} style={styles.bullet}>
                • {d}
              </Text>
            ))}
          </View>

          <View style={styles.card}>
            <Text style={styles.h}>Speaking confidence</Text>
            <Text style={styles.body}>{summary.confidence_notes}</Text>
            <Text style={styles.h}>Next time</Text>
            <Text style={styles.body}>{summary.next_step}</Text>
          </View>

          {summary.new_words.length > 0 && (
            <View style={styles.card}>
              <Text style={styles.h}>Words from today</Text>
              {summary.new_words.map((w) => (
                <Pressable key={w.ms} onPress={() => speakMalay(w.ms)}>
                  <Text style={styles.body}>
                    🔊 <Text style={{ fontWeight: '700' }}>{w.ms}</Text>: {w.en}
                  </Text>
                </Pressable>
              ))}
            </View>
          )}

          <View style={[styles.card, { backgroundColor: colors.leafSoft }]}>
            <Text style={styles.h}>Try it in real life this week</Text>
            <Pressable onPress={() => speakMalay(summary.try_at_home.ms)}>
              <Text style={styles.tryMs}>🔊 {summary.try_at_home.ms}</Text>
            </Pressable>
            <Text style={styles.body}>{summary.try_at_home.en}</Text>
            <Text style={styles.muted}>{summary.try_at_home.how}</Text>
          </View>
        </>
      )}

      <Pressable style={styles.home} onPress={() => router.dismissAll()}>
        <Text style={styles.homeText}>Back to Kancil</Text>
      </Pressable>
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.muted}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { padding: space.lg, gap: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  celebrate: { alignItems: 'center', padding: space.lg, gap: space.xs },
  big: { fontSize: 34, fontWeight: '900', color: colors.kancil },
  celebrateText: { fontSize: 17, color: colors.ink },
  handOver: { fontSize: 14, color: colors.inkSoft, marginTop: space.sm },
  statsRow: { flexDirection: 'row', gap: space.md },
  stat: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.md,
    padding: space.lg,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: colors.border,
  },
  statValue: { fontSize: 28, fontWeight: '800', color: colors.ink },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.lg,
    padding: space.lg,
    gap: space.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  headline: { fontSize: 17, fontWeight: '700', color: colors.ink },
  bullet: { fontSize: 15, color: colors.ink },
  h: { fontSize: 15, fontWeight: '800', color: colors.kancil, marginTop: space.xs },
  body: { fontSize: 15, color: colors.ink, lineHeight: 22 },
  muted: { fontSize: 13, color: colors.inkSoft },
  tryMs: { fontSize: 22, fontWeight: '800', color: colors.leaf },
  error: { color: colors.danger },
  home: {
    backgroundColor: colors.kancil,
    borderRadius: radius.pill,
    padding: space.md,
    alignItems: 'center',
    marginTop: space.sm,
  },
  homeText: { color: '#fff', fontWeight: '800', fontSize: 16 },
});
