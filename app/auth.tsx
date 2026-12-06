import { router } from 'expo-router';
import { useState } from 'react';
import {
  ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, TextInput, View,
} from 'react-native';

import { getContainer } from '@/src/di/container';
import { useAppPalette } from '@/src/presentation/theme';
import { useStore } from '@/src/store/useStore';

const services = getContainer();

export default function AuthScreen() {
  const palette = useAppPalette();
  const [registering, setRegistering] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (busy) return;
    setBusy(true);
    setError(null);
    try {
      const user = registering
        ? await services.registerUser.execute(username, password)
        : await services.loginUser.execute(username, password);
      useStore.getState().setUser(user);
      await useStore.getState().loadFavorites();
      setPassword('');
      if (router.canGoBack()) router.back(); else router.replace('/');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Nie udało się zalogować.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView contentContainerStyle={[styles.container, { backgroundColor: palette.background }]} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: palette.text }]}>{registering ? 'Rejestracja' : 'Logowanie'}</Text>
      <Text style={[styles.label, { color: palette.text }]}>Nazwa użytkownika</Text>
      <TextInput
        accessibilityLabel="Nazwa użytkownika"
        autoCapitalize="none"
        autoCorrect={false}
        value={username}
        onChangeText={setUsername}
        style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
      />
      <Text style={[styles.label, { color: palette.text }]}>Hasło</Text>
      <TextInput
        accessibilityLabel="Hasło"
        secureTextEntry
        value={password}
        onChangeText={setPassword}
        style={[styles.input, { backgroundColor: palette.surface, borderColor: palette.border, color: palette.text }]}
      />
      {error ? <Text style={[styles.error, { color: palette.danger }]}>{error}</Text> : null}
      <Pressable accessibilityRole="button" style={[styles.button, { backgroundColor: palette.accent }]} onPress={submit} disabled={busy}>
        {busy ? <ActivityIndicator color={palette.onAccent} /> : (
          <Text style={[styles.buttonText, { color: palette.onAccent }]}>{registering ? 'Zarejestruj' : 'Zaloguj'}</Text>
        )}
      </Pressable>
      <View style={styles.switchRow}>
        <Text style={{ color: palette.text }}>{registering ? 'Masz już konto?' : 'Nie masz konta?'}</Text>
        <Pressable accessibilityRole="button" onPress={() => { setRegistering((value) => !value); setError(null); }} disabled={busy}>
          <Text style={[styles.link, { color: palette.accent }]}>{registering ? ' Zaloguj się' : ' Zarejestruj się'}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flexGrow: 1, padding: 24 },
  title: { fontSize: 24, fontWeight: 'bold', marginBottom: 24 },
  label: { fontSize: 14, marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 8, padding: 12, marginBottom: 18 },
  error: { marginBottom: 12 },
  button: { borderRadius: 8, padding: 14, alignItems: 'center' },
  buttonText: { fontWeight: 'bold' },
  switchRow: { flexDirection: 'row', justifyContent: 'center', marginTop: 20 },
  link: { fontWeight: '600' },
});
