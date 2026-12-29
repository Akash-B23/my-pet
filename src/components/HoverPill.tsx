import { useEffect, useState } from "react";
import {
  getMinutesLeftToday,
  pickBaronSpeechLine,
  resolveBaronMood,
} from "../assets/sprites/baronSpeech";
import type { PetState, StreakStatus } from "../hooks/useStreakState";

interface HoverPillProps {
  petState: PetState;
  streakStatus: StreakStatus;
  offline: boolean;
  visible: boolean;
  paused?: boolean;
  onOpenSettings: () => void;
}

const LINE_ROTATION_MS = 6000;

export function HoverPill({
  petState,
  streakStatus,
  offline,
  visible,
  paused = false,
  onOpenSettings,
}: HoverPillProps) {
  const [rotationIndex, setRotationIndex] = useState(0);
  const [minutesLeftToday, setMinutesLeftToday] = useState(() =>
    getMinutesLeftToday(),
  );

  // Rotate speech line on hover entry and every 6s while visible via requestAnimationFrame.
  useEffect(() => {
    if (!visible || paused) {
      return;
    }

    setMinutesLeftToday(getMinutesLeftToday());
    setRotationIndex((prev) => prev + 1);

    let rafId = 0;
    let lastRotatedAt = performance.now();

    const tick = (now: number) => {
      if (now - lastRotatedAt >= LINE_ROTATION_MS) {
        lastRotatedAt = now;
        setMinutesLeftToday(getMinutesLeftToday());
        setRotationIndex((prev) => prev + 1);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, paused, petState, offline]);

  const mood = resolveBaronMood(petState, streakStatus, offline, minutesLeftToday);
  const effectiveIndex =
    petState === "CELEBRATING" || petState === "URGENT" ? 0 : rotationIndex;
  const speechLine = pickBaronSpeechLine(
    mood,
    effectiveIndex,
    streakStatus.currentStreak,
    minutesLeftToday,
  );

  const isActionable =
    petState === "UNCONFIGURED" || streakStatus.status === "error";

  const committed = streakStatus.commitsToday >= 1;
  const statsLine =
    petState === "UNCONFIGURED"
      ? "⚙ Click to configure GitHub"
      : offline
        ? streakStatus.status === "error"
          ? "⚠ Token/API error • Open Settings"
          : streakStatus.currentStreak > 0
            ? `⚠ Offline • 🔥 ${streakStatus.currentStreak}d`
            : "⚠ Offline"
        : committed
          ? `🔥 ${streakStatus.currentStreak}d • ${streakStatus.commitsToday} today • Safe!`
          : `🔥 ${streakStatus.currentStreak}d • ${streakStatus.commitsToday}/1 today • ${streakStatus.hoursLeftToday}h left`;

  const accentBorder =
    petState === "URGENT" || streakStatus.status === "error"
      ? "border-orange-500/80"
      : petState === "REMINDING" || offline
        ? "border-amber-500/75"
        : petState === "CELEBRATING" || committed
          ? "border-amber-300/80"
          : "border-rose-900/90";

  const bubbleClasses = [
    "select-none relative max-w-[152px] px-2 py-1 rounded-xl",
    "bg-slate-950/95 text-slate-100 border",
    accentBorder,
    "text-center transition-opacity duration-200 ease-out",
    visible ? "opacity-100" : "opacity-0 pointer-events-none",
    visible && isActionable
      ? "pointer-events-auto cursor-pointer hover:bg-slate-900"
      : "pointer-events-none",
  ].join(" ");

  const content = (
    <>
      <p className="text-[8.5px] font-semibold leading-[10.5px] text-amber-100 line-clamp-2">
        {speechLine}
      </p>
      <p className="mt-0.5 text-[8px] font-medium leading-[10px] text-amber-300/90 whitespace-nowrap truncate">
        {statsLine}
      </p>
    </>
  );

  if (isActionable) {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onOpenSettings();
        }}
        className={bubbleClasses}
        title="Open GitHub Streak Pet Settings"
      >
        {content}
      </button>
    );
  }

  return <div className={bubbleClasses}>{content}</div>;
}
