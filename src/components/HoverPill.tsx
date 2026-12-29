import { useEffect, useRef, useState } from "react";
import {
  pickSovereignSpeechLine,
  resolveSovereignMood,
} from "../assets/sprites/sovereignSpeech";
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
  const prevMoodKeyRef = useRef(`${petState}:${offline}`);

  // Reset to line 0 when mood changes; otherwise advance on reveal and every 6s via rAF.
  useEffect(() => {
    const moodKey = `${petState}:${offline}`;
    if (prevMoodKeyRef.current !== moodKey) {
      prevMoodKeyRef.current = moodKey;
      setRotationIndex(0);
    } else if (visible && !paused) {
      setRotationIndex((prev) => prev + 1);
    }

    if (!visible || paused) {
      return;
    }

    let rafId = 0;
    let lastRotatedAt = performance.now();

    const tick = (now: number) => {
      if (now - lastRotatedAt >= LINE_ROTATION_MS) {
        lastRotatedAt = now;
        setRotationIndex((prev) => prev + 1);
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [visible, paused, petState, offline]);

  const mood = resolveSovereignMood(petState, offline);
  const speechLine = pickSovereignSpeechLine(mood, rotationIndex);

  const isActionable =
    petState === "UNCONFIGURED" || streakStatus.status === "error";

  const committed = streakStatus.commitsToday >= 1;
  const statsLine =
    petState === "UNCONFIGURED"
      ? "INIT UPLINK ▸ SETTINGS"
      : offline
        ? streakStatus.status === "error"
          ? "TOKEN ERROR ▸ SETTINGS"
          : streakStatus.currentStreak > 0
            ? `OFFLINE • ${streakStatus.currentStreak}D`
            : "UPLINK OFFLINE"
        : committed
          ? `${streakStatus.currentStreak}D STREAK • ${streakStatus.commitsToday} TODAY • SAFE`
          : `${streakStatus.currentStreak}D STREAK • ${streakStatus.commitsToday}/1 • ${streakStatus.hoursLeftToday}H LEFT`;

  const hudColor =
    petState === "URGENT" || streakStatus.status === "error"
      ? "#FB7185"
      : petState === "REMINDING" || offline
        ? "#FBBF24"
        : "#39D353";

  const hudTextClass =
    petState === "URGENT" || streakStatus.status === "error"
      ? "text-rose-100"
      : petState === "REMINDING" || offline
        ? "text-amber-50"
        : "text-emerald-50";

  const hudSubClass =
    petState === "URGENT" || streakStatus.status === "error"
      ? "text-rose-400"
      : petState === "REMINDING" || offline
        ? "text-amber-300"
        : "text-[#39d353]";

  const wrapperClasses = [
    "holo-hud select-none relative flex flex-col items-center w-[158px] -mb-[6px]",
    visible
      ? "holo-hud-visible opacity-100"
      : "holo-hud-hidden opacity-0 pointer-events-none",
    visible && isActionable
      ? "pointer-events-auto cursor-pointer"
      : "pointer-events-none",
  ].join(" ");

  const body = (
    <>
      <div className="relative w-full px-[6px] py-[5px]">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 158 54"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 w-full h-full overflow-visible"
        >
          <polygon
            points="6,0 152,0 158,6 158,48 152,54 6,54 0,48 0,6"
            fill="#070B11"
            fillOpacity="0.88"
          />
          <polygon
            points="6,1 152,1 157,6 157,48 152,53 6,53 1,48 1,6"
            fill={hudColor}
            className="holo-scan-tint"
          />
          <path
            d="M0 11 L0 4 L4 0 L15 0"
            fill="none"
            stroke={hudColor}
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          <path
            d="M143 0 L154 0 L158 4 L158 11"
            fill="none"
            stroke={hudColor}
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          <path
            d="M0 43 L0 50 L4 54 L15 54"
            fill="none"
            stroke={hudColor}
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          <path
            d="M143 54 L154 54 L158 50 L158 43"
            fill="none"
            stroke={hudColor}
            strokeWidth="1.8"
            strokeLinecap="square"
          />
          <line
            x1="56"
            y1="0.5"
            x2="102"
            y2="0.5"
            stroke={hudColor}
            strokeOpacity="0.6"
            strokeWidth="1.1"
          />
          <line
            x1="60"
            y1="53.5"
            x2="98"
            y2="53.5"
            stroke={hudColor}
            strokeOpacity="0.6"
            strokeWidth="1.1"
          />
        </svg>

        <div className="relative z-10 text-center">
          <p className={`text-[9.5px] font-semibold leading-[11.5px] ${hudTextClass}`}>
            <span
              aria-hidden="true"
              className={`holo-cursor inline-block mr-[3px] font-bold ${hudSubClass}`}
            >
              &gt;_
            </span>
            {speechLine}
          </p>
          <p className={`mt-[3px] text-[8.5px] font-bold tracking-[0.03em] leading-[10px] ${hudSubClass} whitespace-nowrap truncate`}>
            {statsLine}
          </p>
        </div>
      </div>

      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 64 7"
        aria-hidden="true"
        className="pointer-events-none w-[64px] h-[7px] -mt-[1px]"
      >
        <polygon points="8,0 56,0 32,7" fill={hudColor} className="holo-beam" />
        <polygon points="29,0 35,0 32,4" fill={hudColor} fillOpacity="0.85" />
      </svg>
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
        className={`${wrapperClasses} bg-transparent border-0 p-0`}
        title="Open GitHub Streak Pet Settings"
      >
        {body}
      </button>
    );
  }

  return <div className={wrapperClasses}>{body}</div>;
}
