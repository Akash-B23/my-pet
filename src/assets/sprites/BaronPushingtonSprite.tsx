import type { PetState } from "../../hooks/useStreakState";

export type MicroBehavior = "blink" | "glance" | "scepter-tap" | null;

interface BaronPushingtonSpriteProps {
  state: PetState;
  offline?: boolean;
  moodPop?: boolean;
  microBehavior?: MicroBehavior;
}

const OUTLINE = "#0F172A";

function getEyeColor(state: PetState, offline: boolean): string {
  if (offline && state !== "UNCONFIGURED") {
    return "#FB7185";
  }
  switch (state) {
    case "REMINDING":
    case "URGENT":
      return "#F97316";
    case "CELEBRATING":
    case "SLEEPING":
    case "IDLE":
    case "UNCONFIGURED":
      return "#FCD34D";
  }
}

export function BaronPushingtonSprite({
  state,
  offline = false,
  moodPop = false,
  microBehavior = null,
}: BaronPushingtonSpriteProps) {
  const eyeColor = getEyeColor(state, offline);
  const moodClass = `baron-mood-${state.toLowerCase()}`;
  const isAngry = state === "REMINDING" || state === "URGENT";
  const isPleased = state === "CELEBRATING" || state === "SLEEPING";

  const popClass = moodPop ? "baron-mood-pop" : "";
  const microClass =
    microBehavior === "blink"
      ? "baron-micro-blink"
      : microBehavior === "glance"
        ? "baron-micro-glance"
        : microBehavior === "scepter-tap"
          ? "baron-micro-scepter-tap"
          : "";

  const browTransform =
    state === "URGENT"
      ? "translate(0, 2) scale(1.04, 1.08)"
      : state === "REMINDING"
        ? "translate(0, 1.2)"
        : state === "CELEBRATING"
          ? "translate(0, -2) scale(1.03, 0.96)"
          : state === "UNCONFIGURED"
            ? "rotate(-6 58 40)"
            : state === "SLEEPING"
              ? "translate(0, 0.8)"
              : "translate(0, 0)";

  const leftEyePath =
    state === "SLEEPING"
      ? "M44 48 Q49 51 54 48.5"
      : state === "URGENT"
        ? "M43 44.5 L55 48.5 L53.5 52.5 L44 50.5 Z"
        : state === "REMINDING"
          ? "M44 45.5 L55 48.5 L54 50.5 L44.5 49 Z"
          : state === "CELEBRATING"
            ? "M44 49 Q49.5 43.5 54.5 49 Q49.5 47 44 49 Z"
            : state === "UNCONFIGURED"
              ? "M44 47.5 Q49 44.5 54 47.5 Q49 51 44 47.5 Z"
              : "M44 47 L54 48 L53.5 50.2 L44.5 49.5 Z";

  const rightEyePath =
    state === "SLEEPING"
      ? "M66 48.5 Q71 51 76 48"
      : state === "URGENT"
        ? "M77 44.5 L65 48.5 L66.5 52.5 L76 50.5 Z"
        : state === "REMINDING"
          ? "M76 45.5 L65 48.5 L66 50.5 L75.5 49 Z"
          : state === "CELEBRATING"
            ? "M65.5 49 Q70.5 43.5 76 49 Q70.5 47 65.5 49 Z"
            : state === "UNCONFIGURED"
              ? "M66 48 L76 47.2 L75.2 49.5 L66.5 49.8 Z"
              : "M66 48 L76 47 L75.5 49.5 L66.5 50.2 Z";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`Baron Pushington (${state.toLowerCase()})`}
      className={`pointer-events-none select-none w-[106px] h-[106px] overflow-visible ${moodClass} ${popClass} ${microClass}`}
    >
      {/* Pre-drawn ground shadow (opacity/transform only, no box-shadow or filter) */}
      <ellipse
        cx="58"
        cy="112"
        rx={state === "CELEBRATING" ? "26" : "33"}
        ry="6"
        fill="#020617"
        fillOpacity="0.34"
      />

      {/* Layer 1: Cape + stiff high collar + shoulder scale plates (offset timing) */}
      <g className="baron-cape">
        <path
          d="M27 56 C16 74, 15 96, 22 108 L46 105 L60 108 L76 105 L95 107 C100 94, 96 72, 87 56 Z"
          fill="#881337"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Violet inner cloak lining */}
        <path
          d="M24 94 C28 103, 38 105, 44 103 L42 93 Z"
          fill="#6D28D9"
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        <path
          d="M92 94 C88 103, 78 105, 72 103 L74 93 Z"
          fill="#6D28D9"
          stroke={OUTLINE}
          strokeWidth="2.4"
          strokeLinejoin="round"
        />
        {/* High stiff crimson collar with violet inner lining */}
        <path
          d="M28 56 L22 33 L42 42 L58 45 L74 42 L92 33 L86 56 Z"
          fill="#6D28D9"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M25 54 L20 32 L38 41 L35 58 Z"
          fill="#9F1239"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        <path
          d="M89 54 L94 32 L76 41 L79 58 Z"
          fill="#9F1239"
          stroke={OUTLINE}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Overlapping dark-metal scale plates across shoulders */}
        <path
          d="M27 57 C27 48, 37 46, 44 53 C38 59, 31 61, 27 57 Z"
          fill="#334155"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M25 65 C27 57, 36 56, 42 62 C36 67, 29 68, 25 65 Z"
          fill="#1E293B"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M89 57 C89 48, 79 46, 72 53 C78 59, 85 61, 89 57 Z"
          fill="#334155"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path
          d="M91 65 C89 57, 80 56, 74 62 C80 67, 87 68, 91 65 Z"
          fill="#1E293B"
          stroke={OUTLINE}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
      </g>

      {/* Layer 2: Armor (plump charcoal chest plate, gold trim, boots, left gauntlet) */}
      <g className="baron-armor">
        <path
          d="M36 58 C32 69, 32 91, 39 101 C47 105, 69 105, 77 101 C84 91, 84 69, 80 58 Z"
          fill="#18181B"
          stroke={OUTLINE}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        <path
          d="M42 63 L58 72 L74 63"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M40 94 Q58 99 76 94"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <polygon
          points="58,74 63,81 58,88 53,81"
          fill="#FBBF24"
          stroke={OUTLINE}
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <ellipse
          cx="46"
          cy="104"
          rx="8"
          ry="5"
          fill="#09090B"
          stroke={OUTLINE}
          strokeWidth="2.8"
        />
        <ellipse
          cx="70"
          cy="104"
          rx="8"
          ry="5"
          fill="#09090B"
          stroke={OUTLINE}
          strokeWidth="2.8"
        />
        {/* Left gauntlet */}
        <ellipse
          cx="32"
          cy="82"
          rx="7.5"
          ry="7"
          fill="#18181B"
          stroke={OUTLINE}
          strokeWidth="2.8"
        />
        <path
          d="M26 79 Q32 76 38 79"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Layer 3: Sleek matte-black mask + gold crescent brow ridge (zero nose/mouth/rivets) */}
      <g className="baron-mask">
        <ellipse
          cx="58"
          cy="47"
          rx="23"
          ry="21"
          fill="#09090B"
          stroke={OUTLINE}
          strokeWidth="3.4"
        />
        <path
          d="M44 33 Q58 27 72 33"
          fill="none"
          stroke="#27272A"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <g transform={browTransform} className="baron-brow-layer">
          <path
            d={
              isAngry
                ? "M37 40 Q58 49 79 40 Q74 34 58 39 Q42 34 37 40 Z"
                : "M37 42 Q58 32 79 42 Q72 37 58 35 Q44 37 37 42 Z"
            }
            fill="#FBBF24"
            stroke={OUTLINE}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </g>

        {/* Layer 4: Eyes + pre-drawn opacity-animated glow halos (no SVG filters) */}
        <g className="baron-eyes">
          <ellipse
            cx="49"
            cy="48.5"
            rx="8"
            ry="5"
            fill={eyeColor}
            className="baron-eye-glow"
          />
          <ellipse
            cx="71"
            cy="48.5"
            rx="8"
            ry="5"
            fill={eyeColor}
            className="baron-eye-glow"
          />
          {state === "SLEEPING" ? (
            <>
              <path
                d={leftEyePath}
                fill="none"
                stroke={eyeColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
              <path
                d={rightEyePath}
                fill="none"
                stroke={eyeColor}
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path d={leftEyePath} fill={eyeColor} />
              <path d={rightEyePath} fill={eyeColor} />
            </>
          )}
          {/* Pre-drawn flash overlay for 300ms mood change eye flash */}
          <ellipse
            cx="49"
            cy="48.5"
            rx="7"
            ry="4"
            fill="#FFFBEB"
            className="baron-eye-flash"
          />
          <ellipse
            cx="71"
            cy="48.5"
            rx="7"
            ry="4"
            fill="#FFFBEB"
            className="baron-eye-flash"
          />
        </g>
      </g>

      {/* Layer 5: Tiny gold scepter + right gauntlet + pre-drawn orb glow halo */}
      <g className="baron-scepter">
        {/* Pre-drawn orb glow halo (opacity-animated, no filter) */}
        <circle
          cx="100"
          cy="44"
          r="10.5"
          fill={isPleased ? "#FDE047" : "#F97316"}
          className="baron-orb-glow"
        />
        <line
          x1="88"
          y1="95"
          x2="99"
          y2="49"
          stroke={OUTLINE}
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <line
          x1="88"
          y1="95"
          x2="99"
          y2="49"
          stroke="#F59E0B"
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <path
          d="M93 49 L99 39 L106 49"
          fill="none"
          stroke={OUTLINE}
          strokeWidth="4.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M93 49 L99 39 L106 49"
          fill="none"
          stroke="#FBBF24"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle
          cx="100"
          cy="44"
          r="5.5"
          fill={isPleased ? "#FDE047" : "#F97316"}
          stroke={OUTLINE}
          strokeWidth="2.5"
        />
        <circle cx="98.5" cy="42.5" r="1.7" fill="#FFF7ED" />

        {/* Right gauntlet gripping scepter */}
        <ellipse
          cx="88"
          cy="78"
          rx="7.5"
          ry="7"
          fill="#18181B"
          stroke={OUTLINE}
          strokeWidth="2.8"
        />
        <path
          d="M82 75 Q88 72 94 75"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
      </g>

      {/* Layer 6: Scepter sparks (4 small circles using transform/opacity only) */}
      <g className="baron-sparks">
        <circle cx="101" cy="31" r="2.2" fill="#FB923C" className="baron-spark-1" />
        <circle cx="111" cy="40" r="1.9" fill="#F97316" className="baron-spark-2" />
        <circle cx="90" cy="38" r="1.7" fill="#FDBA74" className="baron-spark-3" />
        <circle cx="108" cy="51" r="1.6" fill="#F97316" className="baron-spark-4" />
      </g>

      {/* Pure vector mood glyphs (no <text> fonts, consistent HiDPI/Retina rendering) */}
      {state === "SLEEPING" && (
        <g className="baron-sleep-z" fill="none" stroke="#FCD34D" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M84 19 L91 19 L84 26 L91 26" />
          <path d="M94 12 L99 12 L94 17 L99 17" />
        </g>
      )}
      {state === "UNCONFIGURED" && (
        <g fill="none" stroke="#FBBF24" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
          <path d="M84 18 C84 14, 92 14, 92 18 C92 21, 88 21, 88 24" />
          <circle cx="88" cy="28.5" r="1.3" fill="#FBBF24" stroke="none" />
        </g>
      )}
      {state === "CELEBRATING" && (
        <g fill="#FCD34D" stroke={OUTLINE} strokeWidth="1.2">
          <polygon points="20,22 22,27 27,27 23,30 24,35 20,32 16,35 17,30 13,27 18,27" />
          <polygon points="103,20 104.5,24 109,24 105.5,26.5 106.5,31 103,28.5 99.5,31 100.5,26.5 97,24 101.5,24" />
        </g>
      )}
    </svg>
  );
}
