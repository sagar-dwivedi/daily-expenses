import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import Storage from 'expo-sqlite/kv-store';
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
import { GUTTER, radius, space, type, themed, useColors } from '../theme';
import { friendlyAuthError, isExistingAccount, validateCredentials } from '../utils/authErrors';

const ROW = 52; // the height of a row, a field and a button
// Filled in for the next sign-in. Only the email: passwords are left to the phone's password manager.
const LAST_EMAIL = 'last-email';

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
    rememberEmail(user.email); // for anyone who signed in before the app remembered it
    // Local scope signs out this device without the network, so it works offline too. The default
    // (global) scope fails and keeps the session when the server can't be reached.
    const { error: err } = (await getSupabase()?.auth.signOut({ scope: 'local' })) ?? {};
    if (err) setError(friendlyAuthError(err));
  }

  const status = !counts
    ? ''
    : failing
      ? 'Backup paused. Will retry on its own.'
      : counts.pending > 0
        ? `${counts.pending} waiting to back up`
        : counts.total === 0
          ? 'Nothing to back up yet'
          : counts.total === 1
            ? '1 expense backed up'
            : `All ${counts.total} expenses backed up`;

  return (
    <>
      <View style={styles.profile}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText} maxFontSizeMultiplier={1.3}>
            {(user.email[0] ?? '?').toUpperCase()}
          </Text>
        </View>
        <Text style={styles.email} accessibilityLabel={`Signed in as ${user.email}`} numberOfLines={2}>
          {user.email}
        </Text>
      </View>

      <Text style={styles.sectionTitle} accessibilityRole="header">
        Backup
      </Text>
      <View style={styles.group}>
        {/* Holds its place while the count loads, so nothing below it jumps. */}
        <View style={styles.row} accessibilityLiveRegion="polite">
          <Text style={[styles.rowText, failing && styles.danger]}>{status}</Text>
        </View>
        {failing || (counts && counts.pending > 0) ? (
          <Pressable
            style={({ pressed }) => [styles.row, styles.rowLine, pressed && styles.pressed]}
            disabled={syncing}
            onPress={backUpNow}
            accessibilityRole="button"
            accessibilityLabel={syncing ? 'Backing up' : 'Back up now'}
          >
            <Text style={[styles.rowText, styles.action]}>Back up now</Text>
            {syncing ? <ActivityIndicator color={colors.muted} /> : null}
          </Pressable>
        ) : null}
      </View>
      <Text style={styles.footnote}>
        New phone? Install the app and sign in with this email to restore your expenses.
      </Text>

      <Pressable
        style={({ pressed }) => [styles.signOut, pressed && styles.pressed]}
        onPress={() => setConfirming(true)}
        accessibilityRole="button"
      >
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

// Remembering is a convenience: a storage failure must not get in the way of signing in or out.
function rememberEmail(email: string) {
  try {
    Storage.setItemSync(LAST_EMAIL, email);
  } catch (e) {
    Observe.reportError(e);
  }
}

function lastEmail() {
  try {
    return Storage.getItemSync(LAST_EMAIL) ?? '';
  } catch {
    return '';
  }
}

function SignInForm() {
  const styles = useStyles();
  const colors = useColors();
  const [creating, setCreating] = useState(false);
  const [savedEmail] = useState(lastEmail);
  const [email, setEmail] = useState(savedEmail);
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
    rememberEmail(credentials.email);
    router.back();
  }

  return (
    <>
      <Text style={styles.intro}>
        Back up your expenses and restore them on a new phone. The app works fully without an account.
      </Text>
      <SegmentedControl
        options={[
          { key: 'in', label: 'Sign in' },
          { key: 'up', label: 'Create account' },
        ]}
        value={creating ? 'up' : 'in'}
        onChange={(key) => switchMode(key === 'up')}
      />

      <View style={[styles.group, styles.fields]}>
        <TextInput
          style={styles.input}
          value={email}
          onChangeText={setEmail}
          placeholder="Email"
          accessibilityLabel="Email"
          placeholderTextColor={colors.muted}
          autoFocus={!savedEmail}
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
        <View style={[styles.passwordRow, styles.rowLine]}>
          <TextInput
            ref={passwordRef}
            autoFocus={!!savedEmail}
            style={[styles.input, !showPassword && password.length > 0 && styles.dots]}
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
            style={({ pressed }) => [styles.show, pressed && styles.pressed]}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
          >
            <Text style={styles.showText}>{showPassword ? 'Hide' : 'Show'}</Text>
          </Pressable>
        </View>
      </View>
      {creating ? <Text style={styles.footnote}>At least 6 characters.</Text> : null}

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
        style={({ pressed }) => [
          styles.primary,
          !canSubmit && styles.primaryDisabled,
          pressed && styles.primaryPressed,
        ]}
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
    </>
  );
}

const useStyles = themed((colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background, paddingHorizontal: GUTTER },
    scroll: { flex: 1 },
    profile: { alignItems: 'center', gap: space.md, paddingTop: space.sm },
    avatar: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.accentSoft,
      alignItems: 'center',
      justifyContent: 'center',
    },
    avatarText: { ...type.largeTitle, color: colors.accent },
    email: { ...type.title3, color: colors.text, textAlign: 'center' },
    sectionTitle: {
      ...type.label,
      color: colors.muted,
      marginTop: space.xxl,
      paddingBottom: space.sm,
      paddingHorizontal: space.lg,
    },
    group: {
      backgroundColor: colors.card,
      borderRadius: radius.card,
      paddingLeft: space.lg, // left only, so the line between rows runs to the card's edge
      overflow: 'hidden',
    },
    row: {
      minHeight: ROW,
      flexDirection: 'row',
      alignItems: 'center',
      gap: space.md,
      paddingVertical: space.md,
      paddingRight: space.lg,
    },
    rowLine: { borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
    rowText: { ...type.body, flex: 1, color: colors.text },
    action: { color: colors.accent },
    danger: { color: colors.danger },
    pressed: { opacity: 0.6 },
    footnote: { ...type.caption, color: colors.muted, marginTop: space.sm, paddingHorizontal: space.lg },
    signOut: {
      marginTop: space.xxl,
      minHeight: ROW,
      alignItems: 'center',
      justifyContent: 'center',
      borderRadius: radius.card,
      backgroundColor: colors.card,
    },
    signOutText: { ...type.body, color: colors.danger },
    intro: {
      ...type.small,
      color: colors.muted,
      textAlign: 'center',
      paddingHorizontal: space.lg,
      marginBottom: space.xl,
    },
    fields: { marginTop: space.lg },
    input: {
      ...type.body,
      flex: 1,
      minHeight: ROW,
      color: colors.text,
      paddingLeft: 0, // Android indents a field by default
      paddingRight: space.lg,
      includeFontPadding: false,
      textAlignVertical: 'center',
    },
    // Inter draws its dot a little below the middle of its letters. Moved, not padded: changing the
    // padding while typing makes Android drop the text.
    dots: { transform: [{ translateY: -1 }] },
    passwordRow: { flexDirection: 'row' },
    // As tall as the row, so the tap target isn't just the word.
    show: { justifyContent: 'center', paddingHorizontal: space.lg },
    showText: { ...type.body, color: colors.accent },
    primary: {
      marginTop: space.xl,
      backgroundColor: colors.accentFill,
      borderRadius: radius.pill,
      minHeight: ROW,
      alignItems: 'center',
      justifyContent: 'center',
    },
    primaryDisabled: { backgroundColor: colors.disabled },
    primaryPressed: { backgroundColor: colors.accentPressed },
    primaryText: { ...type.headline, color: colors.onAccent },
    primaryTextDisabled: { color: colors.muted },
    error: { ...type.small, color: colors.danger, marginTop: space.md, paddingHorizontal: space.lg },
    notice: { ...type.small, color: colors.text, marginTop: space.md, paddingHorizontal: space.lg },
  }),
);
