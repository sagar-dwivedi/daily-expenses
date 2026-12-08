import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  type TextInputInstance,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ScreenHeader } from '../components/ScreenHeader';
import { pendingCount } from '../db/expenses';
import { supabase } from '../db/supabase';
import { syncPendingExpenses } from '../db/sync';
import { useAuthUser, type AuthUser } from '../hooks/useAuthUser';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { colors, font, radius, space } from '../theme';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthUser();

  return (
    <ScrollView
      style={styles.screen}
      contentContainerStyle={{
        paddingTop: insets.top + space.md,
        paddingBottom: insets.bottom + space.xxl,
        paddingHorizontal: space.xl,
      }}
      keyboardShouldPersistTaps="handled"
    >
      <ScreenHeader title="Account" />
      {user === undefined ? null : user ? <SignedIn user={user} /> : <SignInForm />}
    </ScrollView>
  );
}

function SignedIn({ user }: { user: AuthUser }) {
  const db = useSQLiteContext();
  const failing = useSyncFailing();
  const [pending, setPending] = useState<number | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-count whenever a backup pass succeeds or fails.
  useEffect(() => {
    let active = true;
    void pendingCount(db).then((n) => active && setPending(n));
    return () => {
      active = false;
    };
  }, [db, failing]);

  async function backUpNow() {
    setSyncing(true);
    await syncPendingExpenses(db, user.id);
    setPending(await pendingCount(db));
    setSyncing(false);
  }

  async function signOut() {
    const { error: err } = await supabase.auth.signOut();
    if (err) setError(err.message);
  }

  const status = failing
    ? { text: 'Backup paused · will retry', color: colors.danger }
    : pending
      ? { text: `${pending} waiting to back up`, color: colors.muted }
      : { text: 'All expenses backed up', color: colors.accent };

  return (
    <>
      <View style={styles.card}>
        <View style={styles.profile}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{(user.email[0] ?? '?').toUpperCase()}</Text>
          </View>
          <View style={styles.profileText}>
            <Text style={styles.label}>Signed in as</Text>
            <Text style={styles.email} numberOfLines={1}>
              {user.email}
            </Text>
          </View>
        </View>
        {pending === null ? null : (
          <View style={styles.statusRow} accessibilityLiveRegion="polite">
            <View style={[styles.dot, { backgroundColor: status.color }]} />
            <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
          </View>
        )}
        {failing || pending ? (
          <Pressable
            style={[styles.secondary, syncing && styles.disabled]}
            disabled={syncing}
            onPress={backUpNow}
            accessibilityRole="button"
          >
            {syncing ? (
              <ActivityIndicator color={colors.text} />
            ) : (
              <Text style={styles.secondaryText}>Back up now</Text>
            )}
          </Pressable>
        ) : null}
      </View>

      <Pressable style={styles.signOut} onPress={signOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
      <Text style={styles.footnote}>Signing out keeps your expenses on this device.</Text>
      {error ? <Text style={styles.error}>{error}</Text> : null}
    </>
  );
}

function SignInForm() {
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const passwordRef = useRef<TextInputInstance>(null);

  const canSubmit = !busy && email.trim().length > 0 && password.length > 0;

  function switchMode(next: boolean) {
    setCreating(next);
    setError(null);
    setNotice(null);
  }

  async function submit() {
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    setNotice(null);
    const credentials = { email: email.trim(), password };
    const { data, error: err } = creating
      ? await supabase.auth.signUp(credentials)
      : await supabase.auth.signInWithPassword(credentials);
    setBusy(false);
    if (err) return setError(err.message);
    // With "Confirm email" on, sign-up returns no session until the link in the email is opened.
    if (!data.session) return setNotice('Check your email to confirm your account, then sign in.');
    router.back();
  }

  return (
    <View style={styles.card}>
      <View style={styles.tabs} accessibilityRole="tablist">
        {[false, true].map((isCreate) => (
          <Pressable
            key={String(isCreate)}
            style={[styles.tab, creating === isCreate && styles.tabActive]}
            onPress={() => switchMode(isCreate)}
            accessibilityRole="tab"
            accessibilityState={{ selected: creating === isCreate }}
          >
            <Text style={[styles.tabText, creating === isCreate && styles.tabTextActive]}>
              {isCreate ? 'Create account' : 'Sign in'}
            </Text>
          </Pressable>
        ))}
      </View>
      <Text style={styles.hint}>Back up your expenses to your account.</Text>

      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor={colors.muted}
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        returnKeyType="next"
        submitBehavior="submit"
        onSubmitEditing={() => passwordRef.current?.focus()}
      />
      <View style={styles.passwordRow}>
        <TextInput
          ref={passwordRef}
          style={[styles.input, styles.passwordInput]}
          value={password}
          onChangeText={setPassword}
          placeholder="Password"
          placeholderTextColor={colors.muted}
          secureTextEntry={!showPassword}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete={creating ? 'new-password' : 'current-password'}
          textContentType={creating ? 'newPassword' : 'password'}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={styles.show}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
        >
          <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
        </Pressable>
      </View>
      {creating ? <Text style={styles.hint}>At least 6 characters.</Text> : null}

      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
      {notice ? <Text style={styles.notice}>{notice}</Text> : null}

      <Pressable
        style={[styles.primary, !canSubmit && styles.primaryDisabled]}
        disabled={!canSubmit}
        onPress={submit}
        accessibilityRole="button"
      >
        {busy ? (
          <ActivityIndicator color={colors.onAccent} />
        ) : (
          <Text style={[styles.primaryText, !canSubmit && styles.primaryTextDisabled]}>
            {creating ? 'Create account' : 'Sign in'}
          </Text>
        )}
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  profile: { flexDirection: 'row', alignItems: 'center', gap: space.lg },
  profileText: { flex: 1 },
  avatar: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { color: colors.accent, fontSize: 22, fontFamily: font.bold },
  label: { color: colors.muted, fontSize: 13, fontFamily: font.regular },
  email: { color: colors.text, fontSize: 17, fontFamily: font.semibold },
  statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 4 },
  statusText: { fontSize: 14, fontFamily: font.regular },
  hint: { color: colors.muted, fontSize: 14, lineHeight: 20, fontFamily: font.regular },
  tabs: { flexDirection: 'row', backgroundColor: colors.elevated, borderRadius: 14, padding: 4 },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: colors.card },
  tabText: { color: colors.muted, fontSize: 15, fontFamily: font.semibold },
  tabTextActive: { color: colors.text },
  input: {
    backgroundColor: colors.elevated,
    color: colors.text,
    borderRadius: 14,
    paddingHorizontal: space.lg,
    minHeight: 52,
    fontSize: 16,
    fontFamily: font.regular,
  },
  passwordRow: { justifyContent: 'center' },
  passwordInput: { paddingRight: 72 },
  show: { position: 'absolute', right: space.lg },
  showText: { color: colors.accent, fontSize: 14, fontFamily: font.semibold },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: 14,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDisabled: { backgroundColor: colors.disabled },
  primaryText: { color: colors.onAccent, fontSize: 16, fontFamily: font.bold },
  primaryTextDisabled: { color: colors.muted },
  secondary: {
    borderRadius: 14,
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.elevated,
  },
  secondaryText: { color: colors.text, fontSize: 15, fontFamily: font.semibold },
  disabled: { opacity: 0.6 },
  signOut: {
    marginTop: space.lg,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { color: colors.danger, fontSize: 16, fontFamily: font.semibold },
  footnote: {
    color: colors.muted,
    fontSize: 13,
    fontFamily: font.regular,
    textAlign: 'center',
    marginTop: space.md,
  },
  error: { color: colors.danger, fontSize: 14, fontFamily: font.regular },
  notice: { color: colors.accent, fontSize: 14, fontFamily: font.regular },
});
