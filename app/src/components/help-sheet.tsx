import { useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';

import { api, type HelpReply, type Level } from '@/lib/api';
import { speakMalay } from '@/lib/speech';
import { colors, radius, space } from '@/lib/theme';

/** "Help me say it": the child types (or says) it in English, Kancil gives the Malay. */
export function HelpSheet({
  visible,
  onClose,
  onUse,
  scenarioId,
  level,
}: {
  visible: boolean;
  onClose: () => void;
  onUse: (ms: string) => void;
  scenarioId: string;
  level: Level;
}) {
  const [english, setEnglish] = useState('');
  const [answer, setAnswer] = useState<HelpReply | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const ask = async () => {
    if (!english.trim()) return;
    setLoading(true);
    setFailed(false);
    try {
      const reply = await api.help({ scenarioId, level, english });
      setAnswer(reply);
      speakMalay(reply.ms);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  };

  const close = () => {
    setEnglish('');
    setAnswer(null);
    onClose();
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <Pressable style={styles.backdrop} onPress={close} />
      <View style={styles.sheet}>
        <Text style={styles.title}>What do you want to say?</Text>
        <Text style={styles.sub}>Type it in English. Kancil will help you say it in Malay.</Text>
        <View style={styles.row}>
          <TextInput
            value={english}
            onChangeText={setEnglish}
            onSubmitEditing={ask}
            placeholder="e.g. Can I have more ice?"
            placeholderTextColor={colors.inkSoft}
            style={styles.input}
            autoFocus
            returnKeyType="go"
          />
          <Pressable style={styles.askBtn} onPress={ask} disabled={loading}>
            {loading ? <ActivityIndicator color="#fff" /> : <Text style={styles.askText}>Tolong!</Text>}
          </Pressable>
        </View>

        {failed && <Text style={styles.error}>Kancil couldn&apos;t answer just now. Try again?</Text>}

        {answer && (
          <View style={styles.answer}>
            <Text style={styles.ms}>{answer.ms}</Text>
            <Text style={styles.syll}>{answer.say_it_like}</Text>
            <Text style={styles.note}>{answer.note_en}</Text>
            <View style={styles.row}>
              <Pressable style={styles.secondary} onPress={() => speakMalay(answer.ms)}>
                <Text style={styles.secondaryText}>🔊 Hear it</Text>
              </Pressable>
              <Pressable style={styles.primary} onPress={() => onUse(answer.ms)}>
                <Text style={styles.primaryText}>I&apos;ll say it!</Text>
              </Pressable>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.3)' },
  sheet: {
    backgroundColor: colors.card,
    padding: space.xl,
    gap: space.md,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
  },
  title: { fontSize: 20, fontWeight: '800', color: colors.ink },
  sub: { fontSize: 14, color: colors.inkSoft },
  row: { flexDirection: 'row', gap: space.sm, alignItems: 'center' },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    fontSize: 16,
    color: colors.ink,
  },
  askBtn: {
    backgroundColor: colors.kancil,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.md,
    minWidth: 90,
    alignItems: 'center',
  },
  askText: { color: '#fff', fontWeight: '800' },
  error: { color: colors.danger },
  answer: { backgroundColor: colors.leafSoft, padding: space.lg, borderRadius: radius.md, gap: space.sm },
  ms: { fontSize: 24, fontWeight: '800', color: colors.leaf },
  syll: { fontSize: 15, color: colors.ink, letterSpacing: 0.5 },
  note: { fontSize: 14, color: colors.inkSoft },
  secondary: {
    backgroundColor: colors.card,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  secondaryText: { fontWeight: '700', color: colors.ink },
  primary: {
    backgroundColor: colors.leaf,
    borderRadius: radius.pill,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  primaryText: { fontWeight: '800', color: '#fff' },
});
