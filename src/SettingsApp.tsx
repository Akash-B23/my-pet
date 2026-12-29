import { useEffect, useState, type FormEvent } from "react";
import { invoke } from "@tauri-apps/api/core";
import { listen } from "@tauri-apps/api/event";
import type { StreakStatus } from "./hooks/useStreakState";

interface AppConfig {
  githubUsername: string;
  githubToken: string;
  pollIntervalMinutes: number;
  autoStart: boolean;
}

type FeedbackKind = "success" | "warning" | "error" | "info";

interface InlineFeedback {
  kind: FeedbackKind;
  message: string;
}

function getStatusBadge(status: StreakStatus["status"]): {
  label: string;
  classes: string;
} {
  switch (status) {
    case "ok":
      return {
        label: "Connected",
        classes: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
      };
    case "unconfigured":
      return {
        label: "Not configured",
        classes: "bg-amber-500/15 text-amber-300 border-amber-500/40",
      };
    case "offline":
      return {
        label: "Offline",
        classes: "bg-amber-500/15 text-amber-300 border-amber-500/40",
      };
    case "error":
      return {
        label: "Auth / API Error",
        classes: "bg-rose-500/15 text-rose-300 border-rose-500/40",
      };
  }
}

function formatUpdatedTime(iso: string): string {
  if (!iso) {
    return "Not synced yet";
  }
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return iso;
  }
  return date.toLocaleString();
}

export function SettingsApp() {
  const [githubUsername, setGithubUsername] = useState("");
  const [githubToken, setGithubToken] = useState("");
  const [pollIntervalInput, setPollIntervalInput] = useState("15");
  const [autoStart, setAutoStart] = useState(true);
  const [showToken, setShowToken] = useState(false);

  const [streakStatus, setStreakStatus] = useState<StreakStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [feedback, setFeedback] = useState<InlineFeedback | null>(null);

  useEffect(() => {
    let active = true;

    Promise.allSettled([
      invoke<AppConfig>("get_config"),
      invoke<StreakStatus>("get_streak_status"),
    ]).then(([configResult, statusResult]) => {
      if (!active) {
        return;
      }

      if (configResult.status === "fulfilled" && configResult.value) {
        setGithubUsername(configResult.value.githubUsername ?? "");
        setGithubToken(configResult.value.githubToken ?? "");
        setPollIntervalInput(String(configResult.value.pollIntervalMinutes || 15));
        setAutoStart(Boolean(configResult.value.autoStart));
      }

      if (statusResult.status === "fulfilled" && statusResult.value) {
        setStreakStatus(statusResult.value);
      }

      setLoading(false);
    });

    const unlistenPromise = listen<StreakStatus>("streak-updated", (event) => {
      if (active && event.payload) {
        setStreakStatus(event.payload);
      }
    });

    return () => {
      active = false;
      void unlistenPromise.then((unlisten) => unlisten());
    };
  }, []);

  const applyStatusFeedback = (result: StreakStatus, actionLabel: string) => {
    setStreakStatus(result);

    if (result.status === "ok") {
      setFeedback({
        kind: "success",
        message: `${actionLabel} succeeded: ${result.currentStreak}d streak, ${result.commitsToday} commit(s) today.`,
      });
    } else if (result.status === "unconfigured") {
      setFeedback({
        kind: "warning",
        message: "Settings saved, but GitHub username or token is still missing.",
      });
    } else if (result.status === "offline") {
      setFeedback({
        kind: "warning",
        message: "Saved settings, but GitHub is currently unreachable (offline).",
      });
    } else {
      setFeedback({
        kind: "error",
        message: "GitHub API returned an error. Verify your username and PAT permissions.",
      });
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedUsername = githubUsername.trim();
    const trimmedToken = githubToken.trim();
    const parsedInterval = Number(pollIntervalInput);
    const clampedInterval = Math.min(
      1440,
      Math.max(1, Number.isFinite(parsedInterval) && parsedInterval > 0 ? Math.round(parsedInterval) : 15),
    );

    if (!trimmedUsername || !trimmedToken) {
      setFeedback({
        kind: "error",
        message: "Please enter both your GitHub username and Personal Access Token.",
      });
      return;
    }

    setSaving(true);
    setFeedback({ kind: "info", message: "Saving settings and testing GitHub GraphQL..." });

    try {
      const result = await invoke<StreakStatus>("save_config", {
        githubUsername: trimmedUsername,
        githubToken: trimmedToken,
        pollIntervalMinutes: clampedInterval,
        autoStart,
      });
      setPollIntervalInput(String(clampedInterval));
      applyStatusFeedback(result, "Save & Test");
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setFeedback({
        kind: "error",
        message: `Failed to save settings: ${detail}`,
      });
    } finally {
      setSaving(false);
    }
  };

  const handleRefreshNow = async () => {
    setRefreshing(true);
    setFeedback({ kind: "info", message: "Refreshing contribution streak from GitHub..." });

    try {
      const result = await invoke<StreakStatus>("refresh_streak_now");
      applyStatusFeedback(result, "Refresh");
    } catch (err) {
      const detail = err instanceof Error ? err.message : String(err);
      setFeedback({
        kind: "error",
        message: `Refresh failed: ${detail}`,
      });
    } finally {
      setRefreshing(false);
    }
  };

  const badge = streakStatus ? getStatusBadge(streakStatus.status) : null;

  const feedbackClasses: Record<FeedbackKind, string> = {
    success: "bg-emerald-500/10 border-emerald-500/40 text-emerald-200",
    warning: "bg-amber-500/10 border-amber-500/40 text-amber-200",
    error: "bg-rose-500/10 border-rose-500/40 text-rose-200",
    info: "bg-sky-500/10 border-sky-500/40 text-sky-200",
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 p-5 flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3 border-b border-slate-800 pb-3">
        <div>
          <h1 className="text-base font-semibold tracking-tight text-white">
            GitHub Streak Pet Settings
          </h1>
          <p className="text-xs text-slate-400 mt-0.5">
            Visual-only companion. Zero OS notifications or focus-stealing alerts.
          </p>
        </div>
        {badge && (
          <span
            className={`shrink-0 px-2.5 py-0.5 rounded-full text-[11px] font-medium border ${badge.classes}`}
          >
            {badge.label}
          </span>
        )}
      </header>

      {loading ? (
        <div className="text-xs text-slate-400 py-8 text-center">
          Loading saved settings...
        </div>
      ) : (
        <form onSubmit={handleSave} className="flex flex-col gap-3.5">
          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-300">
              GitHub Username
            </span>
            <input
              type="text"
              value={githubUsername}
              onChange={(e) => setGithubUsername(e.target.value)}
              placeholder="octocat"
              autoComplete="off"
              spellCheck={false}
              className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
          </label>

          <label className="flex flex-col gap-1">
            <span className="text-xs font-medium text-slate-300">
              Personal Access Token (read-only)
            </span>
            <div className="relative flex items-center">
              <input
                type={showToken ? "text" : "password"}
                value={githubToken}
                onChange={(e) => setGithubToken(e.target.value)}
                placeholder="github_pat_..."
                autoComplete="off"
                spellCheck={false}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 pl-3 pr-14 py-2 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
              />
              <button
                type="button"
                onClick={() => setShowToken((prev) => !prev)}
                className="absolute right-2 px-2 py-0.5 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                {showToken ? "Hide" : "Show"}
              </button>
            </div>
            <span className="text-[11px] text-slate-400">
              Stored locally via Tauri Store. Public contribution read access is sufficient.
            </span>
          </label>

          <div className="grid grid-cols-2 gap-3 items-end">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-medium text-slate-300">
                Poll Interval (minutes)
              </span>
              <input
                type="number"
                min={1}
                max={1440}
                value={pollIntervalInput}
                onChange={(e) => setPollIntervalInput(e.target.value)}
                className="w-full rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 text-sm text-white focus:outline-none focus:border-amber-400"
              />
            </label>

            <label className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 border border-slate-700 px-3 py-2 cursor-pointer">
              <span className="text-xs font-medium text-slate-200">
                Start on Boot
              </span>
              <input
                type="checkbox"
                checked={autoStart}
                onChange={(e) => setAutoStart(e.target.checked)}
                className="h-4 w-4 accent-amber-400 cursor-pointer"
              />
            </label>
          </div>

          {feedback && (
            <div
              role="status"
              className={`rounded-lg border px-3 py-2 text-xs leading-relaxed ${feedbackClasses[feedback.kind]}`}
            >
              {feedback.message}
            </div>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="submit"
              disabled={saving || refreshing}
              className="flex-1 rounded-lg bg-amber-400 hover:bg-amber-300 disabled:opacity-50 text-slate-950 font-semibold text-xs py-2.5 px-4 transition-colors cursor-pointer"
            >
              {saving ? "Saving & Testing..." : "Save & Test"}
            </button>
            <button
              type="button"
              onClick={handleRefreshNow}
              disabled={saving || refreshing}
              className="rounded-lg bg-slate-800 hover:bg-slate-700 disabled:opacity-50 text-slate-100 border border-slate-700 font-medium text-xs py-2.5 px-4 transition-colors cursor-pointer"
            >
              {refreshing ? "Refreshing..." : "Refresh Now"}
            </button>
          </div>
        </form>
      )}

      {streakStatus && (
        <section className="mt-auto rounded-lg bg-slate-950/70 border border-slate-800 p-3 flex flex-col gap-1.5 text-xs">
          <div className="flex items-center justify-between text-slate-300">
            <span>Current Streak</span>
            <span className="font-semibold text-white">
              {streakStatus.currentStreak} day(s)
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Commits Today (local)</span>
            <span className="font-semibold text-white">
              {streakStatus.commitsToday}
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-300">
            <span>Hours Left Today</span>
            <span className="font-semibold text-white">
              {streakStatus.hoursLeftToday}h
            </span>
          </div>
          <div className="flex items-center justify-between text-slate-400 pt-1 border-t border-slate-800/80 text-[11px]">
            <span>Last Sync</span>
            <span>{formatUpdatedTime(streakStatus.lastUpdatedIso)}</span>
          </div>
        </section>
      )}
    </div>
  );
}

export default SettingsApp;
