import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";

export type PetState =
  | "UNCONFIGURED"
  | "IDLE"
  | "REMINDING"
  | "URGENT"
  | "CELEBRATING"
  | "SLEEPING";

export const PET_STATES: readonly PetState[] = [
  "UNCONFIGURED",
  "IDLE",
  "REMINDING",
  "URGENT",
  "CELEBRATING",
  "SLEEPING",
] as const;

export type StreakBackendStatus = "ok" | "offline" | "unconfigured" | "error";

export interface StreakStatus {
  commitsToday: number;
  currentStreak: number;
  hoursLeftToday: number;
  lastUpdatedIso: string;
  status: StreakBackendStatus;
}

const CELEBRATION_DURATION_MS = 5000;
const CLOCK_CHECK_INTERVAL_MS = 60_000;

function getDefaultHoursLeftToday(): number {
  const now = new Date();
  return Math.max(0, 24 - now.getHours());
}

const INITIAL_STREAK_STATUS: StreakStatus = {
  commitsToday: 0,
  currentStreak: 0,
  hoursLeftToday: getDefaultHoursLeftToday(),
  lastUpdatedIso: "",
  status: "unconfigured",
};

export function computePetState({
  commitsToday,
  localHour,
  justCommitted,
  status,
}: {
  commitsToday: number;
  localHour: number;
  justCommitted: boolean;
  status: StreakBackendStatus;
}): PetState {
  if (status === "unconfigured") {
    return "UNCONFIGURED";
  }
  if (justCommitted) {
    return "CELEBRATING";
  }
  if (commitsToday >= 1) {
    return "SLEEPING";
  }
  if (localHour >= 6 && localHour < 17) {
    return "IDLE";
  }
  if (localHour >= 17 && localHour < 21) {
    return "REMINDING";
  }
  return "URGENT";
}

function getSimulatedStatusForOverride(
  overrideState: PetState,
  liveStatus: StreakStatus,
): StreakStatus {
  switch (overrideState) {
    case "UNCONFIGURED":
      return { ...liveStatus, commitsToday: 0, status: "unconfigured" };
    case "IDLE":
    case "REMINDING":
    case "URGENT":
      return {
        ...liveStatus,
        commitsToday: 0,
        currentStreak: liveStatus.currentStreak || 14,
        hoursLeftToday:
          overrideState === "IDLE" ? 10 : overrideState === "REMINDING" ? 4 : 1,
        status: "ok",
      };
    case "CELEBRATING":
    case "SLEEPING":
      return {
        ...liveStatus,
        commitsToday: Math.max(1, liveStatus.commitsToday),
        currentStreak: Math.max(1, liveStatus.currentStreak || 15),
        status: "ok",
      };
  }
}

export interface UseStreakStateResult {
  petState: PetState;
  streakStatus: StreakStatus;
  offline: boolean;
  devOverrideState: PetState | null;
  setDevOverrideState: (next: PetState | null) => void;
  cycleDevOverrideState: () => void;
}

export function useStreakState(): UseStreakStateResult {
  const [liveStatus, setLiveStatus] = useState<StreakStatus>(INITIAL_STREAK_STATUS);
  const [localHour, setLocalHour] = useState<number>(() => new Date().getHours());
  const [justCommitted, setJustCommitted] = useState(false);
  const [devOverrideState, setDevOverrideState] = useState<PetState | null>(null);

  const prevCommitsRef = useRef<number | null>(null);
  const celebrationRafRef = useRef<number | null>(null);

  const clearCelebrationTimer = useCallback(() => {
    if (celebrationRafRef.current !== null) {
      window.cancelAnimationFrame(celebrationRafRef.current);
      celebrationRafRef.current = null;
    }
  }, []);

  const applyStatusUpdate = useCallback(
    (next: StreakStatus) => {
      setLiveStatus(next);
      setLocalHour(new Date().getHours());

      if (next.status === "unconfigured") {
        prevCommitsRef.current = null;
        clearCelebrationTimer();
        setJustCommitted(false);
        return;
      }

      const prevCommits = prevCommitsRef.current;
      if (prevCommits !== null && prevCommits === 0 && next.commitsToday >= 1) {
        clearCelebrationTimer();
        setJustCommitted(true);
        const startedAt = performance.now();

        const tick = (now: number) => {
          if (now - startedAt >= CELEBRATION_DURATION_MS) {
            celebrationRafRef.current = null;
            setJustCommitted(false);
            return;
          }
          celebrationRafRef.current = window.requestAnimationFrame(tick);
        };

        celebrationRafRef.current = window.requestAnimationFrame(tick);
      } else if (next.commitsToday === 0) {
        clearCelebrationTimer();
        setJustCommitted(false);
      }

      prevCommitsRef.current = next.commitsToday;
    },
    [clearCelebrationTimer],
  );

  useEffect(() => {
    let active = true;

    invoke<StreakStatus>("get_streak_status")
      .then((initial) => {
        if (active && initial) {
          applyStatusUpdate(initial);
        }
      })
      .catch(() => {
        // Degrade gracefully when running outside Tauri or before backend init.
      });

    const unlistenPromise = listen<StreakStatus>("streak-updated", (event) => {
      if (active && event.payload) {
        applyStatusUpdate(event.payload);
      }
    });

    return () => {
      active = false;
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, [applyStatusUpdate]);

  // Keep local hour accurate across midnight using requestAnimationFrame (no setInterval).
  useEffect(() => {
    let rafId = 0;
    let lastCheckedAt = performance.now();

    const tick = (now: number) => {
      if (now - lastCheckedAt >= CLOCK_CHECK_INTERVAL_MS) {
        lastCheckedAt = now;
        const hour = new Date().getHours();
        setLocalHour((prev) => (prev === hour ? prev : hour));
      }
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, []);

  useEffect(() => {
    return () => {
      clearCelebrationTimer();
    };
  }, [clearCelebrationTimer]);

  const computedPetState = useMemo(
    () =>
      computePetState({
        commitsToday: liveStatus.commitsToday,
        localHour,
        justCommitted,
        status: liveStatus.status,
      }),
    [liveStatus.commitsToday, liveStatus.status, localHour, justCommitted],
  );

  const cycleDevOverrideState = useCallback(() => {
    if (!import.meta.env.DEV) {
      return;
    }
    setDevOverrideState((current) => {
      if (current === null) {
        return PET_STATES[0];
      }
      const nextIndex = PET_STATES.indexOf(current) + 1;
      return nextIndex >= PET_STATES.length ? null : PET_STATES[nextIndex];
    });
  }, []);

  const isDevOverrideActive = import.meta.env.DEV && devOverrideState !== null;
  const petState = isDevOverrideActive ? devOverrideState : computedPetState;
  const streakStatus = isDevOverrideActive
    ? getSimulatedStatusForOverride(devOverrideState, liveStatus)
    : liveStatus;
  const offline =
    streakStatus.status === "offline" || streakStatus.status === "error";

  return {
    petState,
    streakStatus,
    offline,
    devOverrideState: import.meta.env.DEV ? devOverrideState : null,
    setDevOverrideState: import.meta.env.DEV ? setDevOverrideState : () => {},
    cycleDevOverrideState,
  };
}
