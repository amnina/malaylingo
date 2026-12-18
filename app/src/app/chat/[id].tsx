import { router, Stack } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';

import { HelpSheet } from '@/components/help-sheet';
import { KancilAvatar } from '@/components/kancil-avatar';
import { api, type KancilReply, type WordPair } from '@/lib/api';
import { useSession } from '@/lib/session';
import { speakMalay, stopSpeaking, useSpeechInput } from '@/lib/speech';
import { colors, radius, space } from '@/lib/theme';

type Bubble =
  | { speaker: 'kancil'; ms: string; en: string; newWords: WordPair[] }
  | { speaker: 'child'; text: string; recast: KancilReply['recast'] };

export default function Chat() {
  const { scenario, level, turns, stats, addTurn } = useSession();
  const [bubbles, setBubbles] = useState<Bubble[]>(() =>
    scenario ? [{ speaker: 'kancil', ms: scenario.opener_ms, en: scenario.opener_en, newWords: [] }] : [],
  );
  const [suggestions, setSuggestions] = useState<WordPair[]>(() =>
    (scenario?.target_phrases ?? []).slice(0, 2).map((p) => ({ ms: p, en: '' })),
  );
  const [thinking, setThinking] = useState(false);
  // Kancil starts by reading the opener aloud.
  const [talking, setTalking] = useState(!!scenario);
  const [typed, setTyped] = useState('');
  const [showHelp, setShowHelp] = useState(false);
  const [grownUp, setGrownUp] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const scroll = useRef<ScrollViewInstance>(null);

  // Starters see English under Kancil's lines by default; others tap to reveal.
  const showEnglishByDefault = level === 'pemula';

  const say = (text: string) => {
    setTalking(true);
    speakMalay(text, () => setTalking(false));
  };

  useEffect(() => {
    if (scenario) speakMalay(scenario.opener_ms, () => setTalking(false));
    return () => stopSpeaking();
    // Only on first open.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const send = async (utterance: string) => {
    if (!scenario || thinking || !utterance.trim()) return;
    setProblem(null);
    setTyped('');
    const history = turns; // before this utterance
    addTurn({ speaker: 'child', text: utterance });
    setBubbles((b) => [...b, { speaker: 'child', text: utterance, recast: null }]);
    setThinking(true);
    try {
      const reply = await api.chat({ scenarioId: scenario.id, level, history, utterance });
      addTurn({ speaker: 'kancil', text: reply.reply_ms }, reply.child_malay_share);
      setBubbles((b) => {
        const next = [...b];
        const last = next[next.length - 1];
        if (last?.speaker === 'child') next[next.length - 1] = { ...last, recast: reply.recast };
        next.push({ speaker: 'kancil', ms: reply.reply_ms, en: reply.reply_en, newWords: reply.new_words });
        return next;
      });
      setSuggestions(reply.suggested_replies);
      if (reply.needs_grown_up) setGrownUp(true);
      say(reply.reply_ms);
    } catch {
      setProblem("Kancil couldn't hear the server. Check your connection and try again.");
    } finally {
      setThinking(false);
    }
  };

  const mic = useSpeechInput(send);

  useEffect(() => {
    setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
  }, [bubbles.length, thinking]);

  if (!scenario) {
    return (
      <View style={styles.center}>
        <Text>Pick a place to go first.</Text>
        <Pressable onPress={() => router.replace('/')}>
          <Text style={styles.link}>Back home</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Stack.Screen
        options={{
          title: scenario.title_ms,
          headerRight: () => (
            <Pressable
              onPress={() => router.push('/summary')}
              disabled={stats.childTurns === 0}
              accessibilityRole="button">
              <Text style={[styles.finish, stats.childTurns === 0 && { opacity: 0.4 }]}>Selesai ✓</Text>
            </Pressable>
          ),
        }}
      />

      <View style={styles.starBar}>
        <Text style={styles.stars}>⭐ {stats.childTurns}</Text>
        <Text style={styles.starHint}>
          {stats.childTurns === 0 ? 'Every time you talk, you get a star!' : 'Bagus! Keep talking!'}
        </Text>
      </View>

      <ScrollView ref={scroll} contentContainerStyle={styles.thread}>
        {bubbles.map((b, i) =>
          b.speaker === 'kancil' ? (
            <KancilBubble
              key={i}
              bubble={b}
              showEnglish={showEnglishByDefault}
              talking={talking && i === bubbles.length - 1}
              onReplay={() => say(b.ms)}
            />
          ) : (
            <ChildBubble key={i} bubble={b} onHear={say} />
          ),
        )}
        {thinking && (
          <View style={styles.row}>
            <KancilAvatar />
            <View style={[styles.bubble, styles.kancilBubble]}>
              <ActivityIndicator color={colors.kancil} />
            </View>
          </View>
        )}
        {grownUp && (
          <View style={styles.grownUp}>
            <Text style={styles.grownUpText}>
              💛 It&apos;s a good idea to talk to a grown-up you trust, like a parent or teacher.
            </Text>
          </View>
        )}
        {problem && <Text style={styles.problem}>{problem}</Text>}
      </ScrollView>

      <View style={styles.dock}>
        {suggestions.length > 0 && (
          <View>
            <Text style={styles.dockLabel}>You could say… (tap to hear it)</Text>
            <View style={styles.chips}>
              {suggestions.map((s) => (
                <Pressable
                  key={s.ms}
                  style={styles.chip}
                  onPress={() => {
                    say(s.ms);
                    if (!mic.available) setTyped(s.ms);
                  }}>
                  <Text style={styles.chipMs}>{s.ms}</Text>
                  {!!s.en && <Text style={styles.chipEn}>{s.en}</Text>}
                </Pressable>
              ))}
            </View>
          </View>
        )}

        <View style={styles.controls}>
          <Pressable style={styles.helpBtn} onPress={() => setShowHelp(true)} accessibilityRole="button">
            <Text style={styles.helpText}>🤔 Help me say it</Text>
          </Pressable>

          {mic.available && (
            <Pressable
              onPress={mic.listening ? mic.stop : mic.start}
              disabled={thinking}
              accessibilityRole="button"
              accessibilityLabel={mic.listening ? 'Stop listening' : 'Talk to Kancil'}
              style={[styles.mic, mic.listening && styles.micOn, thinking && { opacity: 0.5 }]}>
              <Text style={styles.micIcon}>{mic.listening ? '■' : '🎤'}</Text>
            </Pressable>
          )}
        </View>
        {mic.listening && <Text style={styles.partial}>{mic.partial || 'Kancil is listening…'}</Text>}
        {mic.error && <Text style={styles.problem}>{mic.error}</Text>}

        <View style={styles.typeRow}>
          <TextInput
            value={typed}
            onChangeText={setTyped}
            onSubmitEditing={() => send(typed)}
            placeholder={mic.available ? 'or type here…' : 'Type what you want to say…'}
            placeholderTextColor={colors.inkSoft}
            style={styles.input}
            returnKeyType="send"
            editable={!thinking}
          />
          <Pressable
            style={[styles.send, (!typed.trim() || thinking) && { opacity: 0.4 }]}
            onPress={() => send(typed)}
            disabled={!typed.trim() || thinking}
            accessibilityRole="button">
            <Text style={styles.sendText}>Hantar</Text>
          </Pressable>
        </View>
      </View>

      <HelpSheet
        visible={showHelp}
        onClose={() => setShowHelp(false)}
        scenarioId={scenario.id}
        level={level}
        onUse={(ms) => {
          setShowHelp(false);
          say(ms);
          if (!mic.available) setTyped(ms);
        }}
      />
    </KeyboardAvoidingView>
  );
}

function KancilBubble({
  bubble,
  showEnglish,
  talking,
  onReplay,
}: {
  bubble: Extract<Bubble, { speaker: 'kancil' }>;
  showEnglish: boolean;
  talking: boolean;
  onReplay: () => void;
}) {
  const [english, setEnglish] = useState(showEnglish);
  return (
    <View style={styles.row}>
      <KancilAvatar talking={talking} />
      <View style={[styles.bubble, styles.kancilBubble]}>
        <Text style={styles.ms}>{bubble.ms}</Text>
        {english && <Text style={styles.en}>{bubble.en}</Text>}
        <View style={styles.bubbleActions}>
          <Pressable onPress={onReplay} accessibilityLabel="Hear it again">
            <Text style={styles.action}>🔊 Dengar</Text>
          </Pressable>
          <Pressable onPress={() => setEnglish((e) => !e)}>
            <Text style={styles.action}>{english ? 'Hide English' : 'English?'}</Text>
          </Pressable>
        </View>
        {bubble.newWords.length > 0 && (
          <View style={styles.words}>
            {bubble.newWords.map((w) => (
              <Text key={w.ms} style={styles.word}>
                <Text style={{ fontWeight: '700' }}>{w.ms}</Text> = {w.en}
              </Text>
            ))}
          </View>
        )}
      </View>
    </View>
  );
}

function ChildBubble({
  bubble,
  onHear,
}: {
  bubble: Extract<Bubble, { speaker: 'child' }>;
  onHear: (ms: string) => void;
}) {
  return (
    <View style={{ alignItems: 'flex-end', gap: space.xs }}>
      <View style={[styles.bubble, styles.childBubble]}>
        <Text style={styles.childText}>{bubble.text}</Text>
      </View>
      {bubble.recast && (
        <Pressable style={styles.recast} onPress={() => onHear(bubble.recast!.better_ms)}>
          <Text style={styles.recastMs}>💡 {bubble.recast.better_ms} 🔊</Text>
          <Text style={styles.recastTip}>{bubble.recast.tip_en}</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md },
  link: { color: colors.sky, fontWeight: '700' },
  finish: { color: colors.leaf, fontWeight: '800', fontSize: 16, paddingHorizontal: space.sm },
  starBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    backgroundColor: colors.kancilSoft,
  },
  stars: { fontSize: 20, fontWeight: '800', color: colors.ink },
  starHint: { fontSize: 13, color: colors.inkSoft, flex: 1 },
  thread: { padding: space.lg, gap: space.md, maxWidth: 640, width: '100%', alignSelf: 'center' },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'flex-start' },
  bubble: { padding: space.md, borderRadius: radius.md, maxWidth: '85%' },
  kancilBubble: { backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, flexShrink: 1 },
  childBubble: { backgroundColor: colors.sky },
  ms: { fontSize: 19, color: colors.ink, fontWeight: '600', lineHeight: 26 },
  en: { fontSize: 14, color: colors.inkSoft, marginTop: 4, fontStyle: 'italic' },
  bubbleActions: { flexDirection: 'row', gap: space.lg, marginTop: space.sm },
  action: { color: colors.kancil, fontWeight: '700', fontSize: 13 },
  words: { marginTop: space.sm, gap: 2, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: space.sm },
  word: { fontSize: 13, color: colors.ink },
  childText: { fontSize: 18, color: '#fff' },
  recast: {
    backgroundColor: colors.leafSoft,
    borderRadius: radius.md,
    padding: space.sm,
    maxWidth: '85%',
  },
  recastMs: { fontSize: 16, fontWeight: '700', color: colors.leaf },
  recastTip: { fontSize: 13, color: colors.ink, marginTop: 2 },
  grownUp: { backgroundColor: '#FFF3C4', padding: space.md, borderRadius: radius.md },
  grownUpText: { color: colors.ink, fontSize: 15 },
  problem: { color: colors.danger, textAlign: 'center' },
  dock: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    backgroundColor: colors.card,
    padding: space.md,
    gap: space.sm,
  },
  dockLabel: { fontSize: 12, color: colors.inkSoft, marginBottom: space.xs },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
  chip: {
    backgroundColor: colors.leafSoft,
    borderRadius: radius.md,
    paddingHorizontal: space.md,
    paddingVertical: space.sm,
  },
  chipMs: { fontSize: 15, fontWeight: '700', color: colors.leaf },
  chipEn: { fontSize: 11, color: colors.inkSoft },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  helpBtn: {
    backgroundColor: colors.kancilSoft,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    borderRadius: radius.pill,
  },
  helpText: { fontWeight: '700', color: colors.ink },
  mic: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: colors.kancil,
    alignItems: 'center',
    justifyContent: 'center',
  },
  micOn: { backgroundColor: colors.danger },
  micIcon: { fontSize: 30, color: '#fff' },
  partial: { textAlign: 'center', color: colors.inkSoft, fontStyle: 'italic' },
  typeRow: { flexDirection: 'row', gap: space.sm },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.bg,
  },
  send: {
    backgroundColor: colors.leaf,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
  },
  sendText: { color: '#fff', fontWeight: '700' },
});
