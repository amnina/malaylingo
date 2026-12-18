import { StyleSheet, Text, View } from 'react-native';

import { colors } from '@/lib/theme';

/** Placeholder mascot until we have real Kancil artwork. */
export function KancilAvatar({ size = 44, talking = false }: { size?: number; talking?: boolean }) {
  return (
    <View
      accessibilityLabel="Kancil the mousedeer"
      style={[
        styles.circle,
        { width: size, height: size, borderRadius: size / 2 },
        talking && styles.talking,
      ]}>
      <Text style={{ fontSize: size * 0.55 }}>🦌</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    backgroundColor: colors.kancilSoft,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: colors.kancilSoft,
  },
  talking: { borderColor: colors.kancil },
});
