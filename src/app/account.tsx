import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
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
import { useDataVersion } from '../db/dataVersion';
import { backupCounts } from '../db/expenses';
import { getSupabase } from '../db/supabase';
import { syncPendingExpenses } from '../db/sync';
import { useAuthUser, type AuthUser } from '../hooks/useAuthUser';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { colors, font, radius, space } from '../theme';
import { friendlyAuthError, isExistingAccount, validateCredentials } from '../utils/authErrors';

export default function AccountScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthUser();

  return (
    // Android is edge-to-edge, so the window doesn't resize for the keyboard: it needs padding too.
    <KeyboardAvoidingView style={[styles.screen, { paddingTop: insets.top + space.md }]} behavior="padding">
      <ScreenHeader title="Account" />
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: insets.bottom + space.xxl }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {user === undefined ? null : user ? <SignedIn user={user} /> : <SignInForm />}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function SignedIn({ user }: { user: AuthUser }) {
  const db = useSQLiteContext();
  const failing = useSyncFailing();
  const version = useDataVersion(); // a restore landing in the background changes the totals
  const [counts, setCounts] = useState<{ pending: number; total: number } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-count whenever a backup pass succeeds or fails, or the expense data changes.
  useEffect(() => {
    let active = true;
    void backupCounts(db).then((c) => active && setCounts(c));
    return () => {
      active = false;
    };
  }, [db, failing, version]);

  async function backUpNow() {
    setSyncing(true);
    try {
      await syncPendingExpenses(db, user.id);
      setCounts(await backupCounts(db));
    } finally {
      setSyncing(false); // never leave the button stuck on its spinner
    }
  }

  function confirmSignOut() {
    Alert.alert('Sign out?', 'Your expenses stay on this device. Backup stops until you sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Sign out',
        style: 'destructive',
        onPress: async () => {
          // Local scope signs out this device without the network, so it works offline too. The default
          // (global) scope fails and keeps the session when the server can't be reached.
          const { error: err } = (await getSupabase()?.auth.signOut({ scope: 'local' })) ?? {};
          if (err) setError(friendlyAuthError(err));
        },
      },
    ]);
  }

  const status = !counts
    ? null
    : failing
      ? { text: 'Backup paused. Will retry on its own.', color: colors.danger }
      : counts.pending > 0
        ? { text: `${counts.pending} waiting to back up`, color: colors.muted }
        : counts.total === 0
          ? { text: 'Nothing to back up yet', color: colors.muted }
          : {
              text: counts.total === 1 ? '1 expense backed up' : `All ${counts.total} expenses backed up`,
              color: colors.accent,
            };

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

        {status ? (
          <View style={styles.statusRow} accessibilityLiveRegion="polite">
            <View style={[styles.dot, { backgroundColor: status.color }]} />
            <Text style={[styles.statusText, { color: status.color }]}>{status.text}</Text>
          </View>
        ) : null}

        {failing || (counts && counts.pending > 0) ? (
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

      <Text style={styles.footnote}>
        New phone? Install the app and sign in with this email to restore your expenses.
      </Text>

      <Pressable style={styles.signOut} onPress={confirmSignOut} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}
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
    const problem = validateCredentials(email, password, creating);
    if (problem) {
      setError(problem);
      return;
    }
    setBusy(true);
    setError(null);
    setNotice(null);
    const credentials = { email: email.trim(), password };
    const supabase = getSupabase();
    if (!supabase) {
      setBusy(false);
      setError('Backup is not set up in this build.');
      return;
    }
    let result;
    try {
      result = creating
        ? await supabase.auth.signUp(credentials)
        : await supabase.auth.signInWithPassword(credentials);
    } catch {
      // auth-js normally returns failures as `error`; this is the unexpected throw. Never leave the
      // button on its spinner.
      setBusy(false);
      setError('Something went wrong. Try again.');
      return;
    }
    setBusy(false);
    const { data, error: err } = result;

    if (err) {
      if (creating && isExistingAccount(err)) {
        // Keep what was typed and move to the right tab, so the next tap is just "Sign in".
        switchMode(false);
        setNotice('That email already has an account. Sign in with your password.');
      } else {
        setError(friendlyAuthError(err));
      }
      return;
    }
    // With "Confirm email" on, sign-up returns no session until the link in the email is opened.
    if (!data.session) {
      switchMode(false);
      setNotice('Account created. Open the link we emailed you, then sign in here.');
      return;
    }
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
      <Text style={styles.hint}>
        Back up your expenses and restore them on a new phone. The app works fully without an account.
      </Text>

      <TextInput
        style={styles.input}
        value={email}
        onChangeText={setEmail}
        placeholder="Email"
        placeholderTextColor={colors.muted}
        autoFocus
        autoCapitalize="none"
        autoCorrect={false}
        autoComplete="email"
        keyboardType="email-address"
        textContentType="emailAddress"
        selectionColor={colors.accent}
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
          selectionColor={colors.accent}
          returnKeyType="go"
          onSubmitEditing={submit}
        />
        <Pressable
          onPress={() => setShowPassword(!showPassword)}
          style={styles.show}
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
      {notice ? (
        <Text style={styles.notice} accessibilityLiveRegion="polite">
          {notice}
        </Text>
      ) : null}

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
  screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: space.xl },
  scroll: { flex: 1 },
  card: {
    backgroundColor: colors.card,
    borderRadius: radius.card,
    padding: space.xl,
    gap: space.md,
    borderWidth: 1,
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
  tabs: {
    flexDirection: 'row',
    backgroundColor: colors.elevated,
    borderRadius: radius.control,
    padding: space.xs,
  },
  tab: { flex: 1, minHeight: 44, alignItems: 'center', justifyContent: 'center', borderRadius: 10 },
  tabActive: { backgroundColor: colors.card },
  tabText: { color: colors.muted, fontSize: 15, fontFamily: font.semibold },
  tabTextActive: { color: colors.text },
  input: {
    backgroundColor: colors.elevated,
    borderWidth: 1,
    borderColor: colors.border,
    color: colors.text,
    borderRadius: radius.control,
    paddingHorizontal: space.lg,
    minHeight: 52,
    fontSize: 16,
    fontFamily: font.regular,
  },
  passwordRow: { justifyContent: 'center' },
  passwordInput: { paddingRight: 80 },
  // Fills the input's height, so the tap target is the full 52dp row rather than just the word.
  show: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    paddingHorizontal: space.lg,
    justifyContent: 'center',
  },
  showText: { color: colors.accent, fontSize: 14, fontFamily: font.semibold },
  primary: {
    backgroundColor: colors.accent,
    borderRadius: radius.control,
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryDisabled: { backgroundColor: colors.disabled },
  primaryText: { color: colors.onAccent, fontSize: 16, fontFamily: font.bold },
  primaryTextDisabled: { color: colors.muted },
  secondary: {
    borderRadius: radius.control,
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
    borderRadius: radius.control,
    borderWidth: 1,
    borderColor: colors.border,
  },
  signOutText: { color: colors.danger, fontSize: 16, fontFamily: font.semibold },
  footnote: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 18,
    fontFamily: font.regular,
    textAlign: 'center',
    marginTop: space.lg,
  },
  error: { color: colors.danger, fontSize: 14, lineHeight: 20, fontFamily: font.regular },
  notice: { color: colors.accent, fontSize: 14, lineHeight: 20, fontFamily: font.regular },
});
