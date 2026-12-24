import { Pressable, StyleSheet, Text, View } from 'react-native';
import ReanimatedSwipeable from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  type SharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';

import { useSwipeHint } from '../hooks/useSwipeHint';
import { colors, font, HIT, motion, radius, space, type } from '../theme';
import type { Expense } from '../types/expense';
import { countLabel, formatPaise } from '../utils/money';

type Props = {
  expenses: Expense[];
  onDelete: (expense: Expense) => Promise<void>;
  onMoveToYesterday: (expense: Expense) => Promise<void>;
  onOpenHistory: () => void;
};

// When a row is added, deleted or moved to yesterday, the others slide to their new places.
const rowLayout = LinearTransition.springify(motion.duration).dampingRatio(motion.dampingRatio);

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
          <Text style={styles.deleteText} maxFontSizeMultiplier={1.3}>
            Delete
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

// Revealed by swiping right: fixes an expense logged on the wrong day.
function YesterdayAction({ progress, onPress }: { progress: SharedValue<number>; onPress: () => void }) {
  const animated = useAnimatedStyle(() => ({
    opacity: progress.value,
    transform: [{ scale: 0.85 + 0.15 * progress.value }],
  }));

  return (
    <View style={styles.deleteSlot}>
      <Animated.View style={[styles.deletePill, styles.yesterdayPill, animated]}>
        <Pressable
          onPress={onPress}
          style={styles.deletePressable}
          accessibilityRole="button"
          accessibilityLabel="Move expense to yesterday"
        >
          <Text style={styles.yesterdayText} maxFontSizeMultiplier={1.3}>
            Yesterday
          </Text>
        </Pressable>
      </Animated.View>
    </View>
  );
}

export function ExpenseList({ expenses, onDelete, onMoveToYesterday, onOpenHistory }: Props) {
  const hint = useSwipeHint();

  return (
    <View style={styles.wrapper}>
      {/* History is one tap from here even on a day with nothing logged yet. */}
      <View style={styles.sectionHeader}>
        <Text
          style={styles.sectionTitle}
          accessibilityRole="header"
          accessibilityLabel={`Today, ${countLabel(expenses.length)}`}
        >
          {expenses.length > 0 ? `Today · ${countLabel(expenses.length)}` : 'Today'}
        </Text>
        <Pressable
          onPress={onOpenHistory}
          style={({ pressed }) => [styles.historyButton, pressed && styles.pressed]}
          accessibilityRole="link"
          accessibilityLabel="Open history"
        >
          <Text style={styles.historyLink}>History ›</Text>
        </Pressable>
      </View>
      <Animated.FlatList
        data={expenses}
        itemLayoutAnimation={rowLayout}
        // Rows already there when the screen opens just appear; only changes animate.
        skipEnteringExitingAnimations
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        // Leave room at the bottom so the undo bar never covers the last row.
        contentContainerStyle={styles.listContent}
        ItemSeparatorComponent={Separator}
        // Below the rows, so nothing moves when it goes away for good.
        ListFooterComponent={
          hint.show && expenses.length > 0 ? (
            <Text style={styles.hint}>Swipe left to delete, right to move to yesterday</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={styles.emptyTitle}>Nothing logged yet</Text>
            <Text style={styles.emptyBody}>Type an amount above and tap + to add your first expense.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <ReanimatedSwipeable
            containerStyle={styles.swipeContainer}
            friction={2}
            rightThreshold={40}
            leftThreshold={40}
            renderLeftActions={(progress, _translation, methods) => (
              <YesterdayAction
                progress={progress}
                onPress={() => {
                  methods.close();
                  hint.dismiss();
                  void onMoveToYesterday(item);
                }}
              />
            )}
            renderRightActions={(progress, _translation, methods) => (
              <DeleteAction
                progress={progress}
                onPress={() => {
                  methods.close();
                  hint.dismiss();
                  void onDelete(item);
                }}
              />
            )}
          >
            <Animated.View
              entering={FadeIn.duration(motion.fade)}
              exiting={FadeOut.duration(motion.fade)}
              style={styles.row}
              accessible
              accessibilityLabel={`${item.description || 'No description'}, ${formatPaise(item.amountPaise)}, ${formatTime(item.createdAt)}`}
              accessibilityActions={[
                { name: 'delete', label: 'Delete expense' },
                { name: 'yesterday', label: 'Move to yesterday' },
              ]}
              onAccessibilityAction={(e) => {
                if (e.nativeEvent.actionName === 'delete') void onDelete(item);
                if (e.nativeEvent.actionName === 'yesterday') void onMoveToYesterday(item);
              }}
            >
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
            </Animated.View>
          </ReanimatedSwipeable>
        )}
      />
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  wrapper: { flex: 1 },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  // A full-size target, with the text's right edge still lining up with the page.
  historyButton: { minHeight: HIT, minWidth: HIT, paddingLeft: space.lg, justifyContent: 'center' },
  historyLink: { ...type.label, color: colors.accent },
  pressed: { opacity: 0.6 },
  sectionTitle: { ...type.caption, color: colors.muted, textTransform: 'uppercase', letterSpacing: 0.8 },
  hint: { ...type.caption, color: colors.muted, paddingTop: space.lg, textAlign: 'center' },
  swipeContainer: { backgroundColor: colors.background },
  // Leave room at the bottom so the undo bar never covers the last row.
  listContent: { paddingBottom: 96 },
  deleteSlot: {
    width: 104,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.background,
  },
  deletePill: {
    height: HIT,
    width: 88,
    borderRadius: radius.control,
    backgroundColor: colors.danger,
    overflow: 'hidden',
  },
  deletePressable: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  deleteText: { ...type.label, color: colors.onAccent },
  yesterdayPill: { backgroundColor: colors.accent },
  yesterdayText: { ...type.label, color: colors.onAccent },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: space.md,
    backgroundColor: colors.background,
  },
  separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
  rowMain: { flex: 1, marginRight: space.md },
  rowDescription: { ...type.body, color: colors.text },
  // A placeholder should recede behind real descriptions.
  rowDescriptionEmpty: { color: colors.muted },
  rowTime: { ...type.caption, color: colors.muted },
  rowAmount: { ...type.body, fontFamily: font.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
  empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
  emptyTitle: { ...type.headline, color: colors.text },
  emptyBody: { ...type.body, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
});
