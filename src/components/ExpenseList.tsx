import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, { type SharedValue, useAnimatedStyle } from 'react-native-reanimated';

import { colors, font, radius, space } from '../theme';
import type { Expense } from '../types/expense';
import { formatPaise } from '../utils/money';

const AVATAR = 36;

type Props = {
  expenses: Expense[];
  onDelete: (expense: Expense) => Promise<void>;
};

// Built once: toLocaleTimeString makes a new formatter on every call, and each row formats twice.
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function formatTime(iso: string) {
  return timeFormat.format(new Date(iso));
}

// Revealed by swiping left. Fades and scales in with the swipe, so the action
// feels tied to the gesture rather than appearing all at once.
function DeleteAction({ progress, onPress }: { progress: SharedValue<number>; onPress: () => void }) {
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.85 + 0.15 * progress.value }],
  }));

  return (
    <View style={styles.deleteSlot}>
      <Animated.View style={[styles.deletePill, animated]}>
        <Pressable
          onPress={onPress}
          style={styles.deletePressable}
          accessibilityRole="button"
          accessibilityLabel="Delete expense"
        >
          <Text style={styles.deleteText}>Delete</Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function ExpenseList({ expenses, onDelete }: Props) {
  return (
    <View style={styles.wrapper}>
      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Recent today</Text>
        {expenses.length > 0 ? <Text style={styles.hint}>Swipe left to delete</Text> : null}
      </View>

      <View style={styles.card}>
        <FlatList
          data={expenses}
          keyExtractor={(item) => item.id}
          keyboardShouldPersistTaps="handled"
          // Leave room at the bottom so the undo bar never covers the last row.
          contentContainerStyle={styles.listContent}
          ItemSeparatorComponent={Separator}
          ListEmptyComponent={
            <View style={styles.empty}>
              <View style={styles.emptyIcon}>
                <Text style={styles.emptyIconText}>₹</Text>
              </View>
              <Text style={styles.emptyTitle}>Nothing logged yet</Text>
              <Text style={styles.emptyBody}>Your expenses for today will show up here.</Text>
            </View>
          }
          renderItem={({ item }) => (
            <ReanimatedSwipeable
              containerStyle={styles.swipeContainer}
              friction={2}
              rightThreshold={40}
              renderRightActions={(progress, _translation, methods) => (
                <DeleteAction
                  progress={progress}
                  onPress={() => {
                    methods.close();
                    void onDelete(item);
                  }}
                />
              )}
            >
              <View
                style={styles.row}
                accessible
                accessibilityLabel={`${item.description || 'No description'}, ${formatPaise(item.amountPaise)}, ${formatTime(item.createdAt)}`}
                accessibilityActions={[{ name: 'delete', label: 'Delete expense' }]}
                onAccessibilityAction={(e) => {
                  if (e.nativeEvent.actionName === 'delete') void onDelete(item);
                }}
              >
                <View style={styles.avatar}>
                  <Text style={styles.avatarText}>
                    {(Array.from(item.description.trim())[0] ?? '₹').toUpperCase()}
                  </Text>
                </View>
                <View style={styles.rowMain}>
                  <Text
                    style={[styles.rowDescription, !item.description && styles.rowDescriptionEmpty]}
                    numberOfLines={1}
                  >
                    {item.description || 'No description'}
                  </Text>
                  <Text style={styles.rowTime}>{formatTime(item.createdAt)}</Text>
                </View>
                <Text style={styles.rowAmount}>{formatPaise(item.amountPaise)}</Text>
              </View>
            </ReanimatedSwipeable>
          )}
        />
      </View>
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  wrapper: { flex: 1, marginTop: space.lg },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'baseline',
    marginBottom: space.md,
  },
  sectionTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  hint: { fontSize: 14, fontFamily: font.regular, color: colors.muted },
  card: {
    flex: 1,
    backgroundColor: colors.card,
    borderRadius: radius.card,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    overflow: 'hidden',
  },
  swipeContainer: { backgroundColor: colors.card },
  listContent: { paddingBottom: 96 },
  deleteSlot: {
    width: 104,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.card,
  },
  deletePill: {
    height: 44,
    width: 88,
    borderRadius: radius.control,
    backgroundColor: colors.danger,
    overflow: 'hidden',
  },
  deletePressable: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  deleteText: { color: colors.onAccent, fontSize: 16, fontFamily: font.semibold },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    backgroundColor: colors.card,
  },
  separator: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: colors.border,
    marginLeft: space.lg + AVATAR + space.md, // lines up with the text, past the avatar
  },
  avatar: {
    width: AVATAR,
    height: AVATAR,
    borderRadius: AVATAR / 2,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: space.md,
  },
  avatarText: { fontSize: 16, fontFamily: font.semibold, color: colors.accent },
  rowMain: { flex: 1, marginRight: space.md },
  rowDescription: { fontSize: 16, fontFamily: font.regular, color: colors.text },
  // A placeholder should recede behind real descriptions.
  rowDescriptionEmpty: { color: colors.muted },
  rowTime: { fontSize: 14, fontFamily: font.regular, color: colors.muted, marginTop: 2 },
  rowAmount: {
    fontSize: 16,
    fontFamily: font.semibold,
    color: colors.text,
    fontVariant: ['tabular-nums'],
  },
  empty: { alignItems: 'center', paddingVertical: 36, paddingHorizontal: space.xxl },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  emptyIconText: { fontSize: 20, fontFamily: font.semibold, color: colors.accent },
  emptyTitle: { fontSize: 16, fontFamily: font.semibold, color: colors.text },
  emptyBody: {
    color: colors.muted,
    marginTop: space.xs,
    fontSize: 15,
    fontFamily: font.regular,
    textAlign: 'center',
  },
});
