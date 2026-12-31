export interface ActiveTime {
  /** Wall-clock time of the last update, ms. */
  lastTickMs: number;
  /** Time the person was really using the app, ms. */
  activeMs: number;
}

export interface TickInput {
  nowMs: number;
  /** The tab is visible. */
  visible: boolean;
  /** Last tap, key press or pointer movement, ms. */
  lastInteractionMs: number;
}

/** No input for this long means the person stepped away; their time stops counting. */
export const IDLE_LIMIT_MS = 90_000;
/** A single update never adds more than this, so a throttled or suspended tab cannot jump ahead. */
const MAX_STEP_MS = 2_000;

/**
 * Adds the time since the previous update to the active time, but only while the app is visible
 * and the person recently interacted. Hidden tabs and idle periods are not counted.
 */
export function advanceActiveTime(state: ActiveTime, input: TickInput): ActiveTime {
  const elapsed = Math.max(0, input.nowMs - state.lastTickMs);
  const active = input.visible && input.nowMs - input.lastInteractionMs <= IDLE_LIMIT_MS;
  return {
    lastTickMs: input.nowMs,
    activeMs: state.activeMs + (active ? Math.min(elapsed, MAX_STEP_MS) : 0),
  };
}

export interface ReminderInput {
  /** Interval in minutes; 0 means reminders are off. */
  intervalMinutes: number;
  activeMs: number;
  /** Active time when the last reminder was shown or dismissed. */
  lastReminderActiveMs: number;
  nowMs: number;
  snoozedUntilMs: number;
  /** Recording, scoring or sound is in progress. */
  busy: boolean;
}

/** A reminder is due once a full interval of active time passed, unless something is in progress. */
export function shouldRemind(input: ReminderInput): boolean {
  if (input.intervalMinutes <= 0 || input.busy) return false;
  if (input.nowMs < input.snoozedUntilMs) return false;
  return input.activeMs - input.lastReminderActiveMs >= input.intervalMinutes * 60_000;
}

export const REMINDER_MESSAGE_COUNT = 3;

/** Picks the next message so the same text is never shown twice in a row. */
export function nextMessageIndex(
  previous: number | null,
  random: () => number = Math.random,
): number {
  const pick = Math.floor(random() * REMINDER_MESSAGE_COUNT) % REMINDER_MESSAGE_COUNT;
  return previous !== null && pick === previous ? (pick + 1) % REMINDER_MESSAGE_COUNT : pick;
}
