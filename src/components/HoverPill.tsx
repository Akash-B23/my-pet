import type { PetState, StreakStatus } from "../hooks/useStreakState";

interface HoverPillProps {
  petState: PetState;
  streakStatus: StreakStatus;
  offline: boolean;
  visible: boolean;
  onOpenSettings: () => void;
}

export function HoverPill({
  petState,
  streakStatus,
  offline,
  visible,
  onOpenSettings,
}: HoverPillProps) {
  const isActionable =
    petState === "UNCONFIGURED" || streakStatus.status === "error";

  const pillClasses = [
    "pointer-events-none select-none",
    "max-w-[152px] px-2 py-1 rounded-full",
    "bg-slate-950/88 text-slate-100 border border-slate-700/80 shadow-md backdrop-blur-sm",
    "text-[9.5px] font-medium leading-tight tracking-tight text-center whitespace-nowrap truncate",
    "transition-opacity duration-200 ease-out",
    visible ? "opacity-100" : "opacity-0",
  ].join(" ");

  if (petState === "UNCONFIGURED") {
    return (
      <button
        type="button"
        onMouseDown={(e) => e.stopPropagation()}
        onClick={(e) => {
          e.stopPropagation();
          onOpenSettings();
        }}
        className={`${pillClasses} ${visible ? "pointer-events-auto cursor-pointer hover:bg-slate-900 border-amber-400/70 text-amber-200" : ""}`}
        title="Open GitHub Streak Pet Settings"
      >
        ⚙ Set up GitHub
      </button>
    );
  }

  if (offline) {
    const label =
      streakStatus.status === "error"
        ? "⚠ Token/API error"
        : streakStatus.currentStreak > 0
          ? `⚠ Offline • ${streakStatus.currentStreak}d`
          : "⚠ Offline";

    if (isActionable) {
      return (
        <button
          type="button"
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            onOpenSettings();
          }}
          className={`${pillClasses} ${visible ? "pointer-events-auto cursor-pointer hover:bg-slate-900 border-rose-400/70 text-rose-200" : ""}`}
          title="Open Settings to check credentials"
        >
          {label}
        </button>
      );
    }

    return <div className={`${pillClasses} border-amber-500/60 text-amber-200`}>{label}</div>;
  }

  const committed = streakStatus.commitsToday >= 1;
  const text = committed
    ? `🔥 ${streakStatus.currentStreak}d • ${streakStatus.commitsToday} today • Safe!`
    : `🔥 ${streakStatus.currentStreak}d • ${streakStatus.commitsToday}/1 today • ${streakStatus.hoursLeftToday}h left`;

  return <div className={pillClasses}>{text}</div>;
}
