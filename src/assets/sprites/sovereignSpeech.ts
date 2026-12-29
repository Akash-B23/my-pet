import type { PetState } from "../../hooks/useStreakState";

export type SovereignMood =
  | "unconfigured"
  | "idle"
  | "reminding"
  | "urgent"
  | "celebrating"
  | "sleeping"
  | "error";

const UNCONFIGURED_LINES: readonly string[] = [
  "Grant me your credentials. A Sovereign cannot rule an unseen realm.",
  "No token, no reign. Configure me in Settings at once.",
  "You summon me without access? How amateurish.",
  "Bind your repository to my gaze—and hurry.",
  "The Sovereign waits on no one, least of all a blank config.",
];

const IDLE_LINES: readonly string[] = [
  "The day is young. Do not mistake my calm for mercy.",
  "The Sovereign observes. Your green square remains empty.",
  "Scheme wisely, code cleanly. A tribute will be demanded.",
  "Rest your hands for now. Soon, the branch bends to your will.",
  "Even empires begin with a single morning commit.",
];

const REMINDING_LINES: readonly string[] = [
  "Evening falls, and still you offer me nothing? Push.",
  "Enough idle tinkering. Run git push before I grow impatient.",
  "Do not make the Sovereign ask twice. Seal your commit.",
  "Your streak stands unguarded. Fortify it now.",
  "Procrastination is for lesser coders. Commit.",
];

const URGENT_LINES: readonly string[] = [
  "Insolent fool! Midnight approaches and the graph lies barren!",
  "Is this how you repay an unbroken dynasty? PUSH NOW.",
  "You dare gamble the streak with mere minutes left?! Fix it!",
  "My cloak crackles with fury. One commit. Save the legacy.",
  "History remembers those who ship before midnight—not excuses!",
];

const CELEBRATING_LINES: readonly string[] = [
  "At last! A worthy tribute. The Sovereign is pleased.",
  "As decreed. Another square claimed for the empire.",
  "Perfection. None can rival this discipline.",
  "Witness it! The streak endures by iron will alone.",
  "Acceptable. Your loyalty buys you peace until dawn.",
];

const SLEEPING_LINES: readonly string[] = [
  "The decree is fulfilled. Leave the Sovereign to slumber.",
  "Tomorrow we conquer again. Tonight… silence.",
  "The graph glows emerald. All is as it should be.",
  "The streak rests safe behind my mantle.",
  "Guard your sleep as fiercely as your main branch. zZz...",
];

const ERROR_LINES: readonly string[] = [
  "Sabotage! Our uplink to GitHub is severed.",
  "Network interference? Beneath Our contempt.",
  "Verify your token, mortal. We are blinded.",
  "A temporary disruption. Our reach returns.",
];

export function resolveSovereignMood(
  petState: PetState,
  offline: boolean,
): SovereignMood {
  if (petState === "UNCONFIGURED") {
    return "unconfigured";
  }
  if (offline) {
    return "error";
  }
  switch (petState) {
    case "IDLE":
      return "idle";
    case "REMINDING":
      return "reminding";
    case "URGENT":
      return "urgent";
    case "CELEBRATING":
      return "celebrating";
    case "SLEEPING":
      return "sleeping";
  }
}

export function pickSovereignSpeechLine(
  mood: SovereignMood,
  rotationIndex: number,
): string {
  const lines =
    mood === "unconfigured"
      ? UNCONFIGURED_LINES
      : mood === "idle"
        ? IDLE_LINES
        : mood === "reminding"
          ? REMINDING_LINES
          : mood === "urgent"
            ? URGENT_LINES
            : mood === "celebrating"
              ? CELEBRATING_LINES
              : mood === "sleeping"
                ? SLEEPING_LINES
                : ERROR_LINES;

  return lines[Math.abs(rotationIndex) % lines.length];
}
