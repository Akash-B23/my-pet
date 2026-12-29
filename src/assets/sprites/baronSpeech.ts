import type { PetState, StreakStatus } from "../../hooks/useStreakState";

export type BaronMood =
  | "unconfigured"
  | "idle"
  | "worried"
  | "panic"
  | "critical"
  | "happy"
  | "error";

const UNCONFIGURED_LINES: readonly string[] = [
  "Speak thy GitHub name, mortal. Setup awaits.",
  "Grant Us a token... or Our spies sit idle.",
  "An unconfigured throne? Unacceptable!",
  "Click here, foolish one. Swear fealty.",
];

const IDLE_LINES: readonly string[] = [
  "Nothing yet, mortal? We are watching.",
  "Our gaze rests upon your empty log...",
  "Silence on GitHub? Curious... very curious.",
  "We await your first tribute today, mortal.",
  "Write thy code, my apprentice. Do not delay.",
];

const WORRIED_LINES: readonly string[] = [
  "Do not test Our patience. Push your code.",
  "The sun sinks, foolish one. Commit soon.",
  "We grow restless... where is Our tribute?",
  "Your streak hangs by a thread, mortal.",
  "Heed Our decree, apprentice: git push.",
];

const PANIC_LINES: readonly string[] = [
  "Tick, tock, fool! The streak crumbles!",
  "Your streak hangs by a thread, mortal.",
  "Our patience is at zero, foolish one!",
  "Betray Us not at midnight, my apprentice!",
  "Darkness nears... push thy code at once!",
];

const ERROR_LINES: readonly string[] = [
  "Sabotage! Our spies cannot reach GitHub.",
  "The network betrays Us... hold the line!",
  "Dark interference blocks Our surveillance.",
  "Check the token, mortal. Our eyes are blind!",
];

function getHappyLines(streakDays: number): string[] {
  const safeDays = Math.max(1, streakDays);
  return [
    `Victory is Ours! Day ${safeDays} is secured.`,
    "Splendid. Your obedience pleases Us.",
    "The realm is secure... for today.",
    "Well done, my apprentice. Rest... briefly.",
    "Our dark empire approves this commit.",
  ];
}

function getCriticalLines(minutesLeft: number): string[] {
  const mins = Math.max(1, minutesLeft);
  return [
    `FINAL WARNING: ${mins} minutes remain. PUSH. NOW.`,
    "Tick, tock, fool! The streak crumbles!",
    "Your streak hangs by a thread, mortal.",
    "Seconds slip away! Defy midnight, apprentice!",
    "PUSH NOW, MORTAL! Our throne demands it!",
  ];
}

export function getMinutesLeftToday(): number {
  const now = new Date();
  const midnight = new Date(now);
  midnight.setHours(24, 0, 0, 0);
  return Math.max(1, Math.ceil((midnight.getTime() - now.getTime()) / 60_000));
}

export function resolveBaronMood(
  petState: PetState,
  streakStatus: StreakStatus,
  offline: boolean,
  minutesLeftToday: number,
): BaronMood {
  if (petState === "UNCONFIGURED") {
    return "unconfigured";
  }
  if (offline) {
    return "error";
  }
  if (petState === "CELEBRATING" || petState === "SLEEPING") {
    return "happy";
  }
  if (petState === "REMINDING") {
    return "worried";
  }
  if (petState === "URGENT") {
    return streakStatus.hoursLeftToday <= 1 || minutesLeftToday <= 60
      ? "critical"
      : "panic";
  }
  return "idle";
}

export function getBaronLinesForMood(
  mood: BaronMood,
  currentStreak: number,
  minutesLeftToday: number,
): readonly string[] {
  switch (mood) {
    case "unconfigured":
      return UNCONFIGURED_LINES;
    case "idle":
      return IDLE_LINES;
    case "worried":
      return WORRIED_LINES;
    case "panic":
      return PANIC_LINES;
    case "critical":
      return getCriticalLines(minutesLeftToday);
    case "happy":
      return getHappyLines(currentStreak);
    case "error":
      return ERROR_LINES;
  }
}

export function pickBaronSpeechLine(
  mood: BaronMood,
  rotationIndex: number,
  currentStreak: number,
  minutesLeftToday: number,
): string {
  const lines = getBaronLinesForMood(mood, currentStreak, minutesLeftToday);
  return lines[Math.abs(rotationIndex) % lines.length];
}
