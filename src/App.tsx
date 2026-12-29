import { useCallback, useEffect, useRef, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import { getCurrentWindow } from "@tauri-apps/api/window";
import { HoverPill } from "./components/HoverPill";
import { PetSprite } from "./components/PetSprite";
import {
  PET_STATES,
  type PetState,
  useStreakState,
} from "./hooks/useStreakState";

const DEV_STATE_LABELS: Record<PetState, string> = {
  UNCONFIGURED: "U",
  IDLE: "I",
  REMINDING: "R",
  URGENT: "!",
  CELEBRATING: "C",
  SLEEPING: "S",
};

const BUBBLE_FLASH_MS = 5000;

export function App() {
  const [isGhostMode, setIsGhostMode] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const [isHidden, setIsHidden] = useState(() => document.hidden);
  const [isMinimized, setIsMinimized] = useState(false);
  const [isStateFlashVisible, setIsStateFlashVisible] = useState(false);

  const prevStateRef = useRef<PetState | null>(null);
  const flashRafRef = useRef<number | null>(null);

  const {
    petState,
    streakStatus,
    offline,
    devOverrideState,
    setDevOverrideState,
  } = useStreakState();

  // Reveal the hidden transparent window only after React finishes its first paint (prevents white flash).
  useEffect(() => {
    let raf1 = 0;
    let raf2 = 0;

    raf1 = window.requestAnimationFrame(() => {
      raf2 = window.requestAnimationFrame(() => {
        void invoke("show_main_window").catch(() => {
          // Ignore outside Tauri runtime.
        });
      });
    });

    return () => {
      window.cancelAnimationFrame(raf1);
      window.cancelAnimationFrame(raf2);
    };
  }, []);

  // Pause all animations when the document is hidden or the OS window is minimized.
  useEffect(() => {
    const handleVisibilityChange = () => {
      setIsHidden(document.hidden);
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);

    let unlistenResize: (() => void) | undefined;
    try {
      const appWindow = getCurrentWindow();
      void appWindow
        .isMinimized()
        .then((minimized) => setIsMinimized(minimized))
        .catch(() => {});

      void appWindow
        .onResized(async () => {
          try {
            const minimized = await appWindow.isMinimized();
            setIsMinimized(minimized);
          } catch {
            // Ignore outside Tauri runtime.
          }
        })
        .then((unlisten) => {
          unlistenResize = unlisten;
        })
        .catch(() => {});
    } catch {
      // Ignore outside Tauri runtime.
    }

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      if (unlistenResize) {
        unlistenResize();
      }
    };
  }, []);

  useEffect(() => {
    let active = true;
    const unlistenPromise = listen<boolean>("ghost-mode-changed", (event) => {
      if (active) {
        setIsGhostMode(Boolean(event.payload));
      }
    });

    return () => {
      active = false;
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  // Show speech bubble briefly on streak save or escalation via requestAnimationFrame (zero OS notifications).
  useEffect(() => {
    const prev = prevStateRef.current;
    prevStateRef.current = petState;

    const shouldFlash =
      prev !== null &&
      prev !== petState &&
      (petState === "CELEBRATING" ||
        petState === "URGENT" ||
        (petState === "REMINDING" && prev === "IDLE"));

    if (shouldFlash) {
      if (flashRafRef.current !== null) {
        window.cancelAnimationFrame(flashRafRef.current);
      }
      setIsStateFlashVisible(true);
      const start = performance.now();

      const tick = (now: number) => {
        if (now - start >= BUBBLE_FLASH_MS) {
          flashRafRef.current = null;
          setIsStateFlashVisible(false);
          return;
        }
        flashRafRef.current = window.requestAnimationFrame(tick);
      };

      flashRafRef.current = window.requestAnimationFrame(tick);
    }
  }, [petState]);

  useEffect(() => {
    return () => {
      if (flashRafRef.current !== null) {
        window.cancelAnimationFrame(flashRafRef.current);
      }
    };
  }, []);

  const handleOpenSettings = useCallback(() => {
    void invoke("open_settings_window").catch(() => {
      // Ignore outside Tauri runtime.
    });
  }, []);

  const animationsPaused = isHidden || isMinimized;
  const showBubble = isHovered || isStateFlashVisible;

  return (
    <main
      onContextMenu={(e) => e.preventDefault()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      style={{ opacity: isGhostMode ? 0.3 : 1 }}
      className={`pet-overlay-root relative w-[160px] h-[180px] overflow-hidden flex flex-col items-center justify-end bg-transparent ${
        import.meta.env.DEV ? "pb-[15px]" : "pb-[2px]"
      } ${isGhostMode ? "pointer-events-none" : ""} ${
        animationsPaused ? "animations-paused" : ""
      }`}
    >
      <div className="w-full flex justify-center items-end px-[1px] mb-[0px] min-h-[54px] z-10">
        <HoverPill
          petState={petState}
          streakStatus={streakStatus}
          offline={offline}
          visible={showBubble}
          paused={animationsPaused}
          onOpenSettings={handleOpenSettings}
        />
      </div>

      {/* data-tauri-drag-region is strictly scoped to the character area, never on buttons */}
      <div
        data-tauri-drag-region
        onDoubleClick={() => {
          if (petState === "UNCONFIGURED") {
            handleOpenSettings();
          }
        }}
        className="pet-character-drag flex items-end justify-center w-[114px] h-[108px]"
      >
        <PetSprite
          state={petState}
          offline={offline}
          paused={animationsPaused}
        />
      </div>

      {import.meta.env.DEV && (
        <div
          className="absolute bottom-[2px] left-1/2 -translate-x-1/2 flex items-center gap-[2px] px-[4px] py-[2px] rounded-full bg-slate-950/90 border border-slate-700/80"
          title="Dev State Override"
        >
          <button
            type="button"
            onClick={() => setDevOverrideState(null)}
            className={`px-[4px] rounded text-[8px] font-semibold leading-tight cursor-pointer ${
              devOverrideState === null
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:text-white"
            }`}
            title="Use live backend state"
          >
            LIVE
          </button>
          {PET_STATES.map((state) => (
            <button
              key={state}
              type="button"
              onClick={() => setDevOverrideState(state)}
              className={`w-[14px] h-[14px] rounded-full text-[8px] font-bold leading-none flex items-center justify-center cursor-pointer ${
                devOverrideState === state
                  ? "bg-amber-400 text-slate-950"
                  : "text-slate-300 hover:bg-slate-800"
              }`}
              title={`Simulate ${state}`}
            >
              {DEV_STATE_LABELS[state]}
            </button>
          ))}
        </div>
      )}
    </main>
  );
}

export default App;
