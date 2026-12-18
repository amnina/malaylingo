import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';

import { SessionProvider } from '@/lib/session';
import { colors } from '@/lib/theme';

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="dark" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.bg },
          headerTintColor: colors.ink,
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.bg },
        }}>
        <Stack.Screen name="index" options={{ title: 'MalayLingo' }} />
        <Stack.Screen name="chat/[id]" options={{ title: 'Jom cakap!' }} />
        <Stack.Screen name="summary" options={{ title: 'For grown-ups' }} />
      </Stack>
    </SessionProvider>
  );
}
