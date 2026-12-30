import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import {
  ActivityIndicator,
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

import { ConfirmDialog } from '../components/ConfirmDialog';
import { ScreenHeader } from '../components/ScreenHeader';
import { SegmentedControl } from '../components/SegmentedControl';
import { useDataVersion } from '../db/dataVersion';
import { backupCounts } from '../db/expenses';
import { getSupabase } from '../db/supabase';
import { subscribeSyncStatus, syncPendingExpenses, uploadCount } from '../db/sync';
import { useAuthUser, type AuthUser } from '../hooks/useAuthUser';
import { useSyncFailing } from '../hooks/useSyncFailing';
import { Observe } from '../observe';
import { font, radius, space, type, themed, useColors } from '../theme';
import { friendlyAuthError, isExistingAccount, validateCredentials } from '../utils/authErrors';

export default function AccountScreen() {
  const styles = useStyles();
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
  const styles = useStyles();
  const colors = useColors();
  const db = useSQLiteContext();
  const failing = useSyncFailing();
  const uploads = useSyncExternalStore(subscribeSyncStatus, uploadCount);
  const version = useDataVersion(); // a restore landing in the background changes the totals
  const [counts, setCounts] = useState<{ pending: number; total: number } | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Re-count whenever a backup uploads something, fails or recovers, or the expense data changes.
  useEffect(() => {
    let active = true;
    backupCounts(db)
      .then((c) => active && setCounts(c))
      .catch((e) => Observe.reportError(e)); // the status line just stays hidden
    return () => {
      active = false;
    };
  }, [db, failing, uploads, version]);

  async function backUpNow() {
    setSyncing(true);
    try {
      await syncPendingExpenses(db, user.id);
      setCounts(await backupCounts(db));
    } catch (e) {
      Observe.reportError(e);
    } finally {
      setSyncing(false); // never leave the button stuck on its spinner
    }
  }

  async function signOut() {
    setConfirming(false);
    setError(null);
    // Local scope signs out this device without the network, so it works offline too. The default
    // (global) scope fails and keeps the session when the server can't be reached.
    const { error: err } = (await getSupabase()?.auth.signOut({ scope: 'local' })) ?? {};
    if (err) setError(friendlyAuthError(err));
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

        <View style={styles.divider} />

        <Text style={styles.section} accessibilityRole="header">
          Backup
        </Text>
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
            accessibilityLabel={syncing ? 'Backing up' : 'Back up now'}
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

      <Pressable style={styles.signOut} onPress={() => setConfirming(true)} accessibilityRole="button">
        <Text style={styles.signOutText}>Sign out</Text>
      </Pressable>
      {error ? (
        <Text style={styles.error} accessibilityRole="alert">
          {error}
        </Text>
      ) : null}

      <ConfirmDialog
        visible={confirming}
        title="Sign out?"
        message="Your expenses stay on this device and stop backing up. If you sign in with a different account, they are copied to it."
        confirmLabel="Sign out"
        onConfirm={signOut}
        onCancel={() => setConfirming(false)}
      />
    </>
  );
}

function SignInForm() {
  const styles = useStyles();
  const colors = useColors();
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [focus, setFocus] = useState<'email' | 'password' | null>(null);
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
      <SegmentedControl
        options={[
          { key: 'in', label: 'Sign in' },
          { key: 'up', label: 'Create account' },
        ]}
        value={creating ? 'up' : 'in'}
        onChange={(key) => switchMode(key === 'up')}
      />
      <Text style={styles.hint}>
        Back up your expenses and restore them on a new phone. The app works fully without an account.
      </Text>

      <View style={styles.fields}>
        <TextInput
          style={[styles.input, focus === 'email' && styles.inputFocused]}
          onFocus={() => setFocus('email')}
          onBlur={() => setFocus(null)}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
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
            style={[styles.input, styles.passwordInput, focus === 'password' && styles.inputFocused]}
            onFocus={() => setFocus('password')}
            onBlur={() => setFocus(null)}
            value={password}
            onChangeText={setPassword}
            placeholder="Password"
            accessibilityLabel="Password"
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
      </View>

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
        accessibilityLabel={busy ? 'Working' : creating ? 'Create account' : 'Sign in'}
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

const useStyles = themed((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: space.xl },
    scroll: { flex: 1 },
    card: { gap: space.lg, backgroundColor: colors.card, borderRadius: radius.card, padding: space.lg },
    fields: { gap: space.sm },
    divider: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    section: { ...type.caption, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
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
    avatarText: { ...type.title, color: colors.accent },
    label: { ...type.caption, color: colors.muted },
    email: { ...type.headline, color: colors.text },
    statusRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
    dot: { width: 8, height: 8, borderRadius: 4 },
    statusText: { ...type.small },
    hint: { ...type.small, color: colors.muted },
    // The border keeps the field's edge visible against the card.
    input: {
      ...type.body,
      backgroundColor: colors.elevated,
      borderWidth: 1,
      borderColor: colors.outline,
      color: colors.text,
      borderRadius: radius.control,
      paddingHorizontal: space.lg,
      minHeight: 52,
    },
    inputFocused: { borderColor: colors.accent },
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
    showText: { ...type.label, color: colors.accent },
    primary: {
      backgroundColor: colors.accentFill,
      borderRadius: radius.pill,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryDisabled: { backgroundColor: colors.disabled },
    primaryText: { ...type.body, fontFamily: font.semibold, color: colors.onAccent },
    primaryTextDisabled: { color: colors.muted },
    secondary: {
      borderRadius: radius.pill,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      backgroundColor: colors.elevated,
    },
    secondaryText: { ...type.label, color: colors.text },
    disabled: { opacity: 0.6 },
    signOut: {
      marginTop: space.lg,
      minHeight: 52,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.card,
      backgroundColor: colors.card,
    },
    signOutText: { ...type.body, color: colors.danger },
    footnote: { ...type.caption, color: colors.muted, marginTop: space.sm, paddingHorizontal: space.lg },
    error: { ...type.small, color: colors.danger },
    notice: { ...type.small, color: colors.accent },
  }),
);
