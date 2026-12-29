import { useCallback, useEffect, useState } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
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

export function App() {
  const [isGhostMode, setIsGhostMode] = useState(false);
  const [isHovered, setIsHovered] = useState(false);
  const {
    petState,
    streakStatus,
    offline,
    devOverrideState,
    setDevOverrideState,
  } = useStreakState();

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

  const handleOpenSettings = useCallback(() => {
    void invoke("open_settings_window").catch(() => {
      // Ignore outside Tauri runtime.
    });
  }, []);

  return (
    <main
      data-tauri-drag-region
      onContextMenu={(e) => e.preventDefault()}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onDoubleClick={() => {
        if (petState === "UNCONFIGURED") {
          handleOpenSettings();
        }
      }}
      style={{ opacity: isGhostMode ? 0.3 : 1 }}
      className={`pet-drag-region relative w-[160px] h-[180px] overflow-hidden flex flex-col items-center justify-end bg-transparent ${
        import.meta.env.DEV ? "pb-5" : "pb-2"
      } ${isGhostMode ? "pointer-events-none" : ""}`}
    >
      <div
        data-tauri-drag-region
        className="w-full flex justify-center items-center px-1 mb-0.5 min-h-[26px]"
      >
        <HoverPill
          petState={petState}
          streakStatus={streakStatus}
          offline={offline}
          visible={isHovered}
          onOpenSettings={handleOpenSettings}
        />
      </div>

      <PetSprite state={petState} offline={offline} />

      {import.meta.env.DEV && (
        <div
          onMouseDown={(e) => e.stopPropagation()}
          className="absolute bottom-0.5 left-1/2 -translate-x-1/2 flex items-center gap-0.5 px-1 py-0.5 rounded-full bg-slate-950/85 border border-slate-700/80 shadow"
          title="Dev State Override"
        >
          <button
            type="button"
            onClick={() => setDevOverrideState(null)}
            className={`px-1 rounded text-[8px] font-semibold leading-tight cursor-pointer ${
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
              className={`w-3.5 h-3.5 rounded-full text-[8px] font-bold leading-none flex items-center justify-center cursor-pointer ${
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
