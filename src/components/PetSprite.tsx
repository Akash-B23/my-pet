import { useEffect, useRef, useState } from "react";
import {
  BaronPushingtonSprite,
  type MicroBehavior,
} from "../assets/sprites/BaronPushingtonSprite";
import type { PetState } from "../hooks/useStreakState";

const ANIMATION_CLASS_BY_STATE: Record<PetState, string> = {
  UNCONFIGURED: "pet-anim-unconfigured",
  IDLE: "pet-anim-idle",
  REMINDING: "pet-anim-reminding",
  URGENT: "pet-anim-urgent",
  CELEBRATING: "pet-anim-celebrating",
  SLEEPING: "pet-anim-sleeping",
};

const MICRO_BEHAVIORS: readonly Exclude<MicroBehavior, null>[] = [
  "blink",
  "glance",
  "scepter-tap",
];

const MICRO_MIN_DELAY_MS = 3000;
const MICRO_MAX_DELAY_MS = 8000;
const MICRO_DURATION_MS = 480;
const MOOD_POP_DURATION_MS = 300;

interface PetSpriteProps {
  state: PetState;
  offline?: boolean;
  paused?: boolean;
}

function randomMicroDelayMs(): number {
  return (
    MICRO_MIN_DELAY_MS +
    Math.random() * (MICRO_MAX_DELAY_MS - MICRO_MIN_DELAY_MS)
  );
}

export function PetSprite({
  state,
  offline = false,
  paused = false,
}: PetSpriteProps) {
  const animClass = ANIMATION_CLASS_BY_STATE[state];
  const [moodPop, setMoodPop] = useState(false);
  const [microBehavior, setMicroBehavior] = useState<MicroBehavior>(null);
  const prevStateRef = useRef<PetState>(state);

  // 300ms squash/stretch scale pop + eye flash + cape flare on mood change (rAF-driven).
  useEffect(() => {
    if (prevStateRef.current === state) {
      return;
    }
    prevStateRef.current = state;

    if (paused) {
      setMoodPop(false);
      return;
    }

    let rafId = 0;
    const start = performance.now();
    setMoodPop(true);

    const tick = (now: number) => {
      if (now - start >= MOOD_POP_DURATION_MS) {
        setMoodPop(false);
        return;
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      setMoodPop(false);
    };
  }, [state, paused]);

  // Random one-shot micro-behaviors every 3 to 8 seconds using requestAnimationFrame (paused when hidden/minimized).
  useEffect(() => {
    if (paused) {
      setMicroBehavior(null);
      return;
    }

    let rafId = 0;
    let nextFireAt = performance.now() + randomMicroDelayMs();
    let clearAt = 0;
    let activeBehavior: MicroBehavior = null;

    const tick = (now: number) => {
      if (activeBehavior !== null && now >= clearAt) {
        activeBehavior = null;
        setMicroBehavior(null);
        nextFireAt = now + randomMicroDelayMs();
      } else if (activeBehavior === null && now >= nextFireAt) {
        const picked =
          MICRO_BEHAVIORS[Math.floor(Math.random() * MICRO_BEHAVIORS.length)];
        activeBehavior = picked;
        clearAt = now + MICRO_DURATION_MS;
        setMicroBehavior(picked);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
      setMicroBehavior(null);
    };
  }, [paused]);

  return (
    <div
      className={`relative pointer-events-none select-none flex items-end justify-center w-[112px] h-[110px] ${
        paused ? "animations-paused" : ""
      }`}
    >
      <div className={`pointer-events-none select-none ${animClass}`}>
        <BaronPushingtonSprite
          state={state}
          offline={offline}
          moodPop={moodPop}
          microBehavior={microBehavior}
        />
      </div>
      {offline && state !== "UNCONFIGURED" && (
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-1.5 right-1.5 w-3.5 h-3.5 rounded-full bg-rose-500/95 border border-slate-950"
        />
      )}
    </div>
  );
}
