// expo-sqlite runs every query on one shared connection, so a write that happens while a transaction
// is open becomes part of it, and is undone if that transaction rolls back (see "Executing queries
// within an async transaction" in the expo-sqlite docs). Every write and every transaction goes
// through here, so they run one at a time and a failed sync can never take an expense with it.
// Never call this from inside a task it is running: that would wait on itself forever.
let tail: Promise<unknown> = Promise.resolve();

export function serialized<T>(task: () => Promise<T>): Promise<T> {
  const run = tail.then(task);
  tail = run.catch(() => undefined); // one failure must not block the writes queued behind it
  return run;
}
