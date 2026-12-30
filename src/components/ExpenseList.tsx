import { useRef } from 'react';
import {
  type FlatListInstance,
  Image,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import ReanimatedSwipeable, {
  SwipeDirection,
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  type SharedValue,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { haptics } from '../haptics';
import { useSwipeHint } from '../hooks/useSwipeHint';
import { useTabBarSpace } from '../hooks/useTabBarSpace';
import { font, HIT, motion, radius, space, type, themed, useColors } from '../theme';
import type { Expense } from '../types/expense';
import { countLabel, formatPaise } from '../utils/money';
import { ScrollToTop } from './ScrollToTop';

type Props = {
  expenses: Expense[];
  onDelete: (expense: Expense) => Promise<boolean>;
  onMoveToYesterday: (expense: Expense) => Promise<boolean>;
};

const icons = {
  left: require('../../assets/swipe/yesterday.png'),
  right: require('../../assets/swipe/trash.png'),
};

const receipt = require('../../assets/receipt.png');

const FADE = space.xxl; // also the gap above the list, so at rest nothing is faded
const SLOT = 76; // room for the button when a row rests open
const FULL_SWIPE = 0.5; // of the screen's width: letting go beyond this does the action

// When a row is added, deleted or moved to yesterday, the others slide to their new places.
const rowLayout = LinearTransition.springify(motion.duration).dampingRatio(motion.dampingRatio);

// Built once: toLocaleTimeString makes a new formatter on every call, and each row formats twice.
const timeFormat = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });

function formatTime(iso: string) {
  return timeFormat.format(new Date(iso));
}

// How far a row is pulled: not at all, enough to show its button, or so far that letting go does it.
type Pull = 0 | 1 | 2;

type ActionProps = {
  side: 'left' | 'right';
  translation: SharedValue<number>; // how far the row has moved, negative to the left
  leaving: SharedValue<number>; // and how much further it has gone, once the action is under way
  label: string;
  onPress: () => void;
  onPull: (pull: Pull) => void;
};

// The button uncovered by a swipe. As on iOS, it grows in with the row, stretches as the row is pulled
// further, and its icon swells once letting go would do it.
function SwipeAction({ side, translation, leaving, label, onPress, onPull }: ActionProps) {
  const styles = useStyles();
  const colors = useColors();
  const direction = side === 'left' ? 1 : -1;
  const full = useWindowDimensions().width * FULL_SWIPE;
  useAnimatedReaction(
    (): Pull => {
      const pulled = translation.get() * direction;
      return pulled > full ? 2 : pulled > 0 ? 1 : 0;
    },
    (pull, before) => {
      if (before !== null && pull !== before) scheduleOnRN(onPull, pull);
    },
  );
  const pill = useAnimatedStyle(() => {
    const pulled = (translation.get() + leaving.get()) * direction;
    const shown = Math.min(1, Math.max(0, pulled / SLOT));
    return {
      width: Math.max(SLOT, pulled) - 2 * space.sm,
      opacity: shown,
      transform: [{ scale: 0.7 + 0.3 * shown }],
    };
  });
  const icon = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(translation.get() * direction > full ? 1.3 : 1, motion) }],
  }));

  return (
    <View style={styles.slot}>
      <Animated.View
        style={[styles.action, side === 'left' ? styles.yesterdayAction : styles.deleteAction, pill]}
      >
        <Pressable
          onPress={onPress}
          style={styles.actionPressable}
          accessibilityRole="button"
          accessibilityLabel={label}
        >
          <Animated.View style={icon}>
            <Image source={icons[side]} style={styles.actionIcon} tintColor={colors.onAccent} />
          </Animated.View>
        </Pressable>
      </Animated.View>
    </View>
  );
}

type RowProps = Omit<Props, 'expenses'> & {
  item: Expense;
  first: boolean;
  last: boolean;
  onOpening: (row: SwipeableMethods | null) => void; // so the list can close any other open row
  onUsed: () => void;
};

// One expense. A short swipe uncovers its button; a full swipe does the action on letting go.
function ExpenseRow({ item, first, last, onDelete, onMoveToYesterday, onOpening, onUsed }: RowProps) {
  const styles = useStyles();
  const row = useRef<SwipeableMethods>(null);
  const pulled = useRef<{ to: SwipeDirection; pull: Pull }>({ to: SwipeDirection.LEFT, pull: 0 });
  const width = useWindowDimensions().width;
  const leaving = useSharedValue(0);
  const content = useAnimatedStyle(() => ({ transform: [{ translateX: leaving.get() }] }));
  const busy = useRef(false); // a second trigger must not move an expense two days back

  function track(to: SwipeDirection, pull: Pull) {
    if (pull === 0 && pulled.current.to !== to) return; // the other side has already taken over
    if (pull === 2) haptics.tick();
    pulled.current = { to, pull };
  }

  async function act(action: Props['onDelete'], direction: 1 | -1) {
    if (busy.current) return;
    busy.current = true;
    onUsed();
    leaving.set(withTiming(direction * width, { duration: motion.fade })); // on, off the screen
    if (await action(item)) return; // the list drops this row
    busy.current = false;
    leaving.set(withTiming(0, { duration: motion.fade }));
    row.current?.close();
  }

  const remove = () => void act(onDelete, -1);
  const move = () => void act(onMoveToYesterday, 1);

  return (
    <ReanimatedSwipeable
      ref={row}
      containerStyle={[styles.swipeContainer, first && styles.firstRow, last && styles.lastRow]}
      rightThreshold={SLOT / 2}
      leftThreshold={SLOT / 2}
      onSwipeableOpenStartDrag={() => onOpening(row.current)}
      // Sent as the finger lifts, before the row settles back and disarms.
      onSwipeableWillOpen={(direction) => {
        // Flicked back hard enough to tip over to the other side: that is a change of mind.
        if (direction !== pulled.current.to) row.current?.close();
        else if (pulled.current.pull < 2) return;
        else if (direction === SwipeDirection.LEFT) remove();
        else move();
      }}
      renderLeftActions={(_progress, translation) => (
        <SwipeAction
          side="left"
          translation={translation}
          leaving={leaving}
          label="Move expense to yesterday"
          onPress={move}
          onPull={(pull) => track(SwipeDirection.RIGHT, pull)}
        />
      )}
      renderRightActions={(_progress, translation) => (
        <SwipeAction
          side="right"
          translation={translation}
          leaving={leaving}
          label="Delete expense"
          onPress={remove}
          onPull={(pull) => track(SwipeDirection.LEFT, pull)}
        />
      )}
    >
      <Animated.View
        entering={FadeIn.duration(motion.fade)}
        exiting={FadeOut.duration(motion.fade)}
        style={[styles.row, content]}
        accessible
        accessibilityLabel={`${item.description || 'No description'}, ${formatPaise(item.amountPaise)}, ${formatTime(item.createdAt)}`}
        accessibilityActions={[
          { name: 'delete', label: 'Delete expense' },
          { name: 'yesterday', label: 'Move to yesterday' },
        ]}
        onAccessibilityAction={(e) => {
          if (e.nativeEvent.actionName === 'delete') remove();
          if (e.nativeEvent.actionName === 'yesterday') move();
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
  );
}

export function ExpenseList({ expenses, onDelete, onMoveToYesterday }: Props) {
  const styles = useStyles();
  const hint = useSwipeHint();
  const colors = useColors();
  const list = useRef<FlatListInstance>(null);
  const { clearance } = useTabBarSpace();
  // One row open at a time, and none while scrolling.
  const open = useRef<SwipeableMethods>(null);
  function closeOthers(row: SwipeableMethods | null) {
    if (open.current !== row) open.current?.close();
    open.current = row;
  }

  return (
    <View style={styles.wrapper}>
      <ScrollToTop target={list} />
      <Animated.FlatList
        ref={list}
        data={expenses}
        itemLayoutAnimation={rowLayout}
        // Rows already there when the screen opens just appear; only changes animate.
        skipEnteringExitingAnimations
        keyExtractor={(item) => item.id}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        fadingEdgeLength={{ start: FADE, end: 0 }} // rows melt away under the add card instead of being cut off
        onScrollBeginDrag={() => closeOthers(null)}
        // Leave room at the bottom so the undo bar and the tab bar never cover the last row.
        contentContainerStyle={{ paddingTop: FADE, paddingBottom: UNDO_ROOM + clearance }}
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          expenses.length > 0 ? (
            <Text
              style={styles.sectionTitle}
              accessibilityRole="header"
              accessibilityLabel={`Today, ${countLabel(expenses.length)}`}
            >
              {countLabel(expenses.length)}
            </Text>
          ) : undefined
        }
        // Below the rows, so nothing moves when it goes away for good.
        ListFooterComponent={
          hint.show && expenses.length > 0 ? (
            <Text style={styles.hint}>Swipe left to delete, right to move to yesterday</Text>
          ) : undefined
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Image source={receipt} style={styles.emptyIcon} tintColor={colors.muted} />
            <Text style={styles.emptyTitle}>No Expenses Today</Text>
            <Text style={styles.emptyBody}>Enter an amount above and tap + to add one.</Text>
          </View>
        }
        renderItem={({ item, index }) => (
          <ExpenseRow
            item={item}
            first={index === 0}
            last={index === expenses.length - 1}
            onDelete={onDelete}
            onMoveToYesterday={onMoveToYesterday}
            onOpening={closeOthers}
            onUsed={hint.dismiss}
          />
        )}
      />
    </View>
  );
}

function Separator() {
  const styles = useStyles();
  return (
    <View style={styles.separatorRow}>
      <View style={styles.separator} />
    </View>
  );
}

// The undo bar's height and a gap.
const UNDO_ROOM = 72;

const useStyles = themed((colors) =>
  StyleSheet.create({
    wrapper: { flex: 1 },
    sectionTitle: {
      ...type.label,
      color: colors.muted,
      paddingBottom: space.sm,
      paddingHorizontal: space.lg,
    },
    hint: { ...type.caption, color: colors.muted, paddingTop: space.lg, textAlign: 'center' },
    // The rows form one rounded group.
    swipeContainer: { backgroundColor: colors.background },
    firstRow: { borderTopLeftRadius: radius.card, borderTopRightRadius: radius.card },
    lastRow: { borderBottomLeftRadius: radius.card, borderBottomRightRadius: radius.card },
    slot: { width: SLOT, justifyContent: 'center' },
    // Pinned to the row's outer edge, so it stretches towards the middle.
    action: {
      position: 'absolute',
      height: HIT,
      borderRadius: radius.pill,
      overflow: 'hidden',
    },
    deleteAction: { right: space.sm, backgroundColor: colors.dangerFill },
    yesterdayAction: { left: space.sm, backgroundColor: colors.accentFill },
    actionPressable: { flex: 1, alignItems: 'center', justifyContent: 'center' },
    actionIcon: { width: 26, height: 26 },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: space.md,
      paddingHorizontal: space.lg,
      backgroundColor: colors.card,
    },
    separatorRow: { backgroundColor: colors.card, paddingLeft: space.lg },
    separator: { height: StyleSheet.hairlineWidth, backgroundColor: colors.border },
    rowMain: { flex: 1, marginRight: space.md },
    rowDescription: { ...type.body, color: colors.text },
    // A placeholder should recede behind real descriptions.
    rowDescriptionEmpty: { color: colors.muted },
    rowTime: { ...type.caption, color: colors.muted },
    rowAmount: { ...type.body, fontFamily: font.semibold, color: colors.text, fontVariant: ['tabular-nums'] },
    empty: { alignItems: 'center', paddingVertical: 48, paddingHorizontal: space.xxl },
    emptyIcon: { width: 52, height: 52, marginBottom: space.md },
    emptyTitle: { ...type.title3, color: colors.text },
    emptyBody: { ...type.small, color: colors.muted, marginTop: space.xs, textAlign: 'center' },
  }),
);
