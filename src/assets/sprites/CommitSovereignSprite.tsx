import type { PetState } from "../../hooks/useStreakState";

export type MicroBehavior = "blink" | "glance" | "prop-tap" | null;

interface CommitSovereignSpriteProps {
  state: PetState;
  offline?: boolean;
  moodPop?: boolean;
  microBehavior?: MicroBehavior;
}

const INK = "#111827";
const CLOAK_DARK = "#171C22";
const CLOAK_MID = "#1F262E";
const TUNIC_DARK = "#1E293B";
const GUNMETAL = "#334155";
const MASK_SLATE = "#4B5563";
const MASK_SHADOW = "#374151";
const BRONZE = "#C29B48";
const BRONZE_DARK = "#8C6D2B";
const BELT_BROWN = "#6B4423";
const EMERALD = "#39D353";
const EMERALD_SOFT = "#86EFAC";

export function CommitSovereignSprite({
  state,
  offline = false,
  moodPop = false,
  microBehavior = null,
}: CommitSovereignSpriteProps) {
  const moodClass = `sovereign-mood-${state.toLowerCase()}`;
  const popClass = moodPop ? "rig-mood-pop" : "";
  const microClass =
    microBehavior === "blink"
      ? "rig-micro-blink"
      : microBehavior === "glance"
        ? "rig-micro-glance"
        : microBehavior === "prop-tap"
          ? "rig-micro-prop-tap"
          : "";

  const eyeMainColor = offline && state !== "UNCONFIGURED" ? "#FB7185" : EMERALD;

  if (state === "SLEEPING") {
    return (
      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 120 120"
        role="img"
        aria-label="The Commit Sovereign sleeping safely"
        className={`pointer-events-none select-none w-[108px] h-[108px] overflow-visible ${moodClass} ${popClass} ${microClass}`}
      >
        <ellipse cx="60" cy="107" rx="44" ry="7" fill="#020617" fillOpacity="0.28" />

        {/* Plump dark slate-grey pillow */}
        <g className="rig-armor">
          <path
            d="M16 92 C14 78, 28 73, 50 75 C72 73, 96 76, 98 91 C99 102, 82 106, 56 105 C30 106, 17 102, 16 92 Z"
            fill="#475569"
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M22 93 Q56 99 91 92"
            fill="none"
            stroke="#334155"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </g>

        {/* Cozy draped cloak blanket */}
        <g className="rig-cape">
          <path
            d="M42 66 C56 60, 84 64, 98 76 C106 84, 110 92, 102 96 C90 99, 76 96, 60 95 L44 88 Z"
            fill={CLOAK_DARK}
            stroke={INK}
            strokeWidth="2.8"
            strokeLinejoin="round"
          />
          <path
            d="M78 88 L90 88 L94 92"
            fill="none"
            stroke={EMERALD}
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="95" cy="92" r="1.4" fill={EMERALD} />
        </g>

        {/* Folded armored gauntlets resting on pillow */}
        <g className="rig-armor">
          <ellipse cx="44" cy="88" rx="9" ry="5.5" fill={GUNMETAL} stroke={INK} strokeWidth="2.6" />
          <path d="M39 86 L47 86" stroke={BRONZE} strokeWidth="2" strokeLinecap="round" />
          <path d="M40 89 L46 89" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />
        </g>

        {/* Hood + resting mask */}
        <g className="rig-mask">
          <path
            d="M24 68 C22 46, 38 35, 58 39 C74 42, 82 54, 77 69 C70 79, 54 83, 38 80 C29 78, 25 73, 24 68 Z"
            fill={CLOAK_MID}
            stroke={INK}
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M28 67 C28 51, 41 43, 55 46"
            fill="none"
            stroke={EMERALD}
            strokeWidth="1.6"
            strokeLinecap="round"
          />
          {/* Sleek slate mask resting sideways */}
          <path
            d="M32 64 C33 52, 46 48, 59 53 C68 57, 70 68, 63 76 C54 82, 40 81, 34 74 Z"
            fill={MASK_SLATE}
            stroke={INK}
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
          <path d="M49 54 L49 76" stroke={MASK_SHADOW} strokeWidth="1.8" strokeLinecap="round" />

          {/* Closed dim emerald eye curves */}
          <g className="rig-eyes">
            <path d="M38 66 Q42.5 69 46.5 66.5" fill="none" stroke={eyeMainColor} strokeOpacity="0.65" strokeWidth="2.1" strokeLinecap="round" />
            <path d="M52.5 67 Q57 70 61 67" fill="none" stroke={eyeMainColor} strokeOpacity="0.65" strokeWidth="2.1" strokeLinecap="round" />
            <ellipse cx="42" cy="67" rx="5" ry="3" fill={eyeMainColor} className="rig-eye-flash" />
            <ellipse cx="57" cy="67" rx="5" ry="3" fill={eyeMainColor} className="rig-eye-flash" />
          </g>
        </g>

        {/* Ascending glowing emerald zZz glyphs */}
        <g className="rig-prop sovereign-zzz">
          <path d="M68 41 L74 41 L68 47 L74 47" fill="none" stroke={INK} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M68 41 L74 41 L68 47 L74 47" fill="none" stroke={EMERALD} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M76 31 L84 31 L76 39 L84 39" fill="none" stroke={INK} strokeWidth="3.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M76 31 L84 31 L76 39 L84 39" fill="none" stroke={EMERALD} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />

          <path d="M86 19 L96 19 L86 29 L96 29" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M86 19 L96 19 L86 29 L96 29" fill="none" stroke={EMERALD} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
        </g>

        {/* 4 ambient emerald sparks (transform + opacity only) */}
        <g className="rig-sparks">
          <circle cx="26" cy="44" r="1.5" fill={EMERALD} className="rig-spark-1" />
          <circle cx="101" cy="70" r="1.5" fill={EMERALD_SOFT} className="rig-spark-2" />
          <circle cx="66" cy="24" r="1.4" fill={EMERALD} className="rig-spark-3" />
          <circle cx="96" cy="42" r="1.4" fill={EMERALD_SOFT} className="rig-spark-4" />
        </g>
      </svg>
    );
  }

  // Shared standing/hovering/seated body poses for UNCONFIGURED, IDLE, REMINDING, URGENT, CELEBRATING
  const isSeated = state === "UNCONFIGURED";
  const isHovering = state === "IDLE";
  const isReminding = state === "REMINDING";
  const isUrgent = state === "URGENT";
  const isCelebrating = state === "CELEBRATING";

  const bodyOffsetY = isHovering ? -6 : isCelebrating ? -8 : isSeated ? 4 : 0;
  const headTilt = isSeated ? "rotate(-6 58 44)" : isUrgent ? "rotate(-5 58 44)" : "rotate(0 58 44)";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 120 120"
      role="img"
      aria-label={`The Commit Sovereign (${state.toLowerCase()})`}
      className={`pointer-events-none select-none w-[108px] h-[108px] overflow-visible ${moodClass} ${popClass} ${microClass}`}
    >
      {/* Soft grey oval drop shadow */}
      <ellipse
        cx="58"
        cy="112"
        rx={isHovering || isCelebrating ? "24" : isSeated ? "32" : "28"}
        ry="5.5"
        fill="#020617"
        fillOpacity={isHovering || isCelebrating ? "0.24" : "0.32"}
      />

      {/* Layer 1: Flared deep charcoal cloak with emerald circuit-board hem */}
      <g className="rig-cape" transform={`translate(0, ${bodyOffsetY})`}>
        <path
          d={
            isUrgent
              ? "M32 54 C20 68, 12 88, 14 98 L40 96 L58 99 L78 96 L94 94 C93 80, 88 64, 80 54 Z"
              : isCelebrating
                ? "M32 54 C16 68, 12 88, 18 100 L44 96 L58 100 L74 96 L98 100 C104 88, 98 68, 84 54 Z"
                : isSeated
                  ? "M31 54 C20 72, 16 94, 22 103 L42 100 L74 100 L94 103 C98 92, 92 72, 83 54 Z"
                  : "M33 54 C22 70, 20 88, 25 100 L46 96 L58 99 L72 96 L91 100 C95 88, 92 70, 83 54 Z"
          }
          fill={CLOAK_DARK}
          stroke={INK}
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Glowing emerald circuit-board hem trim */}
        <path
          d={
            isUrgent
              ? "M18 92 L28 92 L32 87 M82 90 L89 90"
              : "M26 94 L34 94 L38 89 M79 89 L83 94 L89 94"
          }
          fill="none"
          stroke={EMERALD}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx={isUrgent ? "32" : "38"} cy={isUrgent ? "87" : "89"} r="1.5" fill={EMERALD} />
        <circle cx={isUrgent ? "89" : "79"} cy={isUrgent ? "90" : "89"} r="1.5" fill={EMERALD} />
      </g>

      {/* Layer 2: Structured gunmetal armor, bronze clasps w/ Git branch icons, tunic, belt & boots */}
      <g className="rig-armor" transform={`translate(0, ${bodyOffsetY})`}>
        {/* Compact armored boots */}
        {isSeated ? (
          <>
            <ellipse cx="43" cy="100" rx="10" ry="5.5" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="73" cy="100" rx="10" ry="5.5" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
            <path d="M40 97 L50 102 M76 97 L66 102" stroke={GUNMETAL} strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : isUrgent ? (
          <>
            <ellipse cx="43" cy="102" rx="7.5" ry="5" transform="rotate(-18 43 102)" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="73" cy="104" rx="7.5" ry="5" transform="rotate(14 73 104)" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
          </>
        ) : (
          <>
            <ellipse cx="49" cy="102" rx="6.5" ry="5" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
            <ellipse cx="67" cy="102" rx="6.5" ry="5" fill={MASK_SLATE} stroke={INK} strokeWidth="2.6" />
          </>
        )}

        {/* Charcoal techwear tunic & scalloped waist tabard */}
        <path
          d="M40 58 L76 58 L78 88 L67 96 L58 91 L49 96 L38 88 Z"
          fill={TUNIC_DARK}
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Emerald chest & tabard trim */}
        <path
          d="M45 64 L58 72 L71 64"
          fill="none"
          stroke={EMERALD}
          strokeWidth="1.9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M42 86 L49 92 L58 87 L67 92 L74 86"
          fill="none"
          stroke={EMERALD}
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Brown leather belt, bronze buckle & small side pouch */}
        <rect x="39" y="77" width="38" height="6" rx="2" fill={BELT_BROWN} stroke={INK} strokeWidth="2.2" />
        <rect x="54" y="76" width="8" height="8" rx="1.5" fill={BRONZE} stroke={INK} strokeWidth="2" />
        <rect x="70" y="79" width="7" height="8" rx="2" fill={BELT_BROWN} stroke={INK} strokeWidth="2" />

        {/* Structured dark-gunmetal shoulder mantle with muted bronze-gold trim */}
        <path
          d="M32 62 C31 52, 41 49, 49 56 C44 63, 37 66, 32 62 Z"
          fill={GUNMETAL}
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M33 61 Q41 64 47 57" fill="none" stroke={BRONZE} strokeWidth="2" strokeLinecap="round" />

        <path
          d="M84 62 C85 52, 75 49, 67 56 C72 63, 79 66, 84 62 Z"
          fill={GUNMETAL}
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M83 61 Q75 64 69 57" fill="none" stroke={BRONZE} strokeWidth="2" strokeLinecap="round" />

        {/* Two round bronze-gold collar clasps with Git branch-node icons */}
        <circle cx="47" cy="58" r="4.5" fill={BRONZE} stroke={INK} strokeWidth="2" />
        <circle cx="46" cy="57" r="1" fill={INK} />
        <circle cx="48.5" cy="59.5" r="1" fill={INK} />
        <line x1="46" y1="57" x2="48.5" y2="59.5" stroke={INK} strokeWidth="1" />

        <circle cx="69" cy="58" r="4.5" fill={BRONZE} stroke={INK} strokeWidth="2" />
        <circle cx="68" cy="57" r="1" fill={INK} />
        <circle cx="70.5" cy="59.5" r="1" fill={INK} />
        <line x1="68" y1="57" x2="70.5" y2="59.5" stroke={INK} strokeWidth="1" />

        {/* Pose-specific arms & gunmetal-bronze gauntlets with emerald forearm strips */}
        {isHovering && (
          <g>
            {/* Crossed arms */}
            <rect x="40" y="65" width="36" height="10" rx="5" fill={GUNMETAL} stroke={INK} strokeWidth="2.5" />
            <path d="M44 69 L54 69 M62 71 L72 71" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />
            <path d="M56 65 L60 75" stroke={BRONZE_DARK} strokeWidth="2" />
          </g>
        )}

        {isSeated && (
          <g>
            {/* Hands holding small dark handheld scanner */}
            <rect x="34" y="72" width="12" height="7" rx="3" transform="rotate(20 40 75)" fill={GUNMETAL} stroke={INK} strokeWidth="2.4" />
            <rect x="68" y="72" width="12" height="7" rx="3" transform="rotate(-22 74 75)" fill={GUNMETAL} stroke={INK} strokeWidth="2.4" />
            <rect x="52" y="74" width="13" height="17" rx="2.5" fill="#1F2937" stroke={INK} strokeWidth="2.2" />
            <rect x="54.5" y="76.5" width="8" height="7" rx="1" fill={EMERALD_SOFT} />
          </g>
        )}

        {isReminding && (
          <g>
            {/* Left arm pointing at git push! scroll */}
            <path d="M42 64 L27 61 L23 64" fill="none" stroke={INK} strokeWidth="8.5" strokeLinecap="round" />
            <path d="M42 64 L27 61 L23 64" fill="none" stroke={GUNMETAL} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="33" y1="62" x2="39" y2="63" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />
            {/* Right gauntlet down */}
            <ellipse cx="81" cy="76" rx="5.5" ry="6" fill={GUNMETAL} stroke={INK} strokeWidth="2.5" />
          </g>
        )}

        {isUrgent && (
          <g>
            {/* Left gauntlet pressed dramatically to side of hood */}
            <path d="M38 62 L27 49 L32 42" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M38 62 L27 49 L32 42" fill="none" stroke={GUNMETAL} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
            <line x1="29" y1="53" x2="33" y2="57" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />
            {/* Right arm holding up glowing 11:55 PM digital clock */}
            <path d="M77 62 L89 58" fill="none" stroke={INK} strokeWidth="8" strokeLinecap="round" />
            <path d="M77 62 L89 58" fill="none" stroke={GUNMETAL} strokeWidth="4.2" strokeLinecap="round" />
          </g>
        )}

        {isCelebrating && (
          <g>
            {/* Both arms raised wide in joy */}
            <path d="M38 62 L23 47" fill="none" stroke={INK} strokeWidth="8.5" strokeLinecap="round" />
            <path d="M38 62 L23 47" fill="none" stroke={GUNMETAL} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="22" cy="46" r="5" fill={GUNMETAL} stroke={INK} strokeWidth="2.4" />
            <line x1="28" y1="52" x2="33" y2="57" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />

            <path d="M78 62 L93 47" fill="none" stroke={INK} strokeWidth="8.5" strokeLinecap="round" />
            <path d="M78 62 L93 47" fill="none" stroke={GUNMETAL} strokeWidth="4.5" strokeLinecap="round" />
            <circle cx="94" cy="46" r="5" fill={GUNMETAL} stroke={INK} strokeWidth="2.4" />
            <line x1="88" y1="52" x2="83" y2="57" stroke={EMERALD} strokeWidth="1.6" strokeLinecap="round" />
          </g>
        )}
      </g>

      {/* Layer 3: Oversized hooded head + sleek angular dark-grey metallic mask */}
      <g className="rig-mask" transform={`translate(0, ${bodyOffsetY}) ${headTilt}`}>
        {/* Oversized matte-charcoal hood */}
        <path
          d="M58 14 C38 14, 28 31, 30 51 C31 59, 41 64, 58 64 C75 64, 85 59, 86 51 C88 31, 78 14, 58 14 Z"
          fill={CLOAK_MID}
          stroke={INK}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />
        {/* Emerald circuit-board trim along hood edge */}
        <path
          d="M36 47 C36 29, 45 20, 58 20 C71 20, 80 29, 80 47"
          fill="none"
          stroke={EMERALD}
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path d="M40 28 L44 32 L44 36" fill="none" stroke={EMERALD} strokeWidth="1.3" strokeLinecap="round" />
        <path d="M76 28 L72 32 L72 36" fill="none" stroke={EMERALD} strokeWidth="1.3" strokeLinecap="round" />

        {/* Inner hood shadow */}
        <ellipse cx="58" cy="42" rx="19" ry="18" fill="#0B0F14" />

        {/* Angular matte dark-grey metallic faceplate (no mouth) */}
        <path
          d="M42 35 Q58 31 74 35 L72 52 L58 60 L44 52 Z"
          fill={MASK_SLATE}
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        {/* Contoured brow & subtle vertical nose ridge */}
        <path d="M44 37 L58 41 L72 37" fill="none" stroke={MASK_SHADOW} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M58 41 L58 55" fill="none" stroke={MASK_SHADOW} strokeWidth="2" strokeLinecap="round" />

        {/* Tiny colorful striped party hat on hood for CELEBRATING */}
        {isCelebrating && (
          <g transform="translate(52, 2) rotate(-10 8 14)">
            <polygon points="8,2 16,18 0,18" fill="#22C55E" stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
            <polygon points="5,8 11,8 13,12 3,12" fill="#FBBF24" />
            <polygon points="2,14 14,14 15.5,17.5 0.5,17.5" fill="#EF4444" />
            <circle cx="8" cy="1.5" r="3" fill="#FDE047" stroke={INK} strokeWidth="1.8" />
          </g>
        )}

        {/* Layer 4: Expressive glowing emerald eyes + pre-drawn opacity glow (no filter) */}
        <g className="rig-eyes">
          {/* Pre-drawn soft emerald eye halos */}
          <ellipse cx="50" cy="45" rx="6.5" ry="4.5" fill={eyeMainColor} className="rig-eye-glow" />
          <ellipse cx="66" cy="45" rx="6.5" ry="4.5" fill={eyeMainColor} className="rig-eye-glow" />

          {isCelebrating ? (
            <>
              <path d="M45 46 Q50 40 54.5 46" fill="none" stroke={eyeMainColor} strokeWidth="2.8" strokeLinecap="round" />
              <path d="M61.5 46 Q66 40 71 46" fill="none" stroke={eyeMainColor} strokeWidth="2.8" strokeLinecap="round" />
            </>
          ) : isUrgent ? (
            <>
              <circle cx="50" cy="45" r="4" fill={eyeMainColor} stroke={INK} strokeWidth="1.2" />
              <circle cx="66" cy="45" r="4" fill={eyeMainColor} stroke={INK} strokeWidth="1.2" />
              <circle cx="49" cy="43.8" r="1.1" fill="#ECFDF5" />
              <circle cx="65" cy="43.8" r="1.1" fill="#ECFDF5" />
            </>
          ) : isHovering ? (
            <>
              {/* Calm half-lidded eyes */}
              <path d="M45 45.5 L54.5 45.5 Q50 49.5 45 45.5 Z" fill={eyeMainColor} />
              <path d="M61.5 45.5 L71 45.5 Q66 49.5 61.5 45.5 Z" fill={eyeMainColor} />
            </>
          ) : isSeated ? (
            <>
              {/* Curious furrowed eyes */}
              <path d="M45 43.5 L54.5 46 Q50 49.5 45 46.5 Z" fill={eyeMainColor} />
              <path d="M71 44 L61.5 46 Q66 49 71 46.5 Z" fill={eyeMainColor} />
            </>
          ) : (
            <>
              {/* Focused reminding eyes */}
              <path d="M45 43 L55 46 L53.5 48.5 L45.5 47 Z" fill={eyeMainColor} />
              <path d="M71 43 L61 46 L62.5 48.5 L70.5 47 Z" fill={eyeMainColor} />
            </>
          )}

          {/* Pre-drawn 300ms mood-change flash overlay */}
          <ellipse cx="50" cy="45" rx="6" ry="4" fill="#ECFDF5" className="rig-eye-flash" />
          <ellipse cx="66" cy="45" rx="6" ry="4" fill="#ECFDF5" className="rig-eye-flash" />
        </g>
      </g>

      {/* Layer 5: State-specific props (scroll, mug, clock, ?, party confetti & cubes) */}
      <g className="rig-prop">
        {isSeated && (
          <>
            {/* Pale-green readout bubble */}
            <rect x="76" y="49" width="24" height="14" rx="4" fill="#DCFCE7" stroke={EMERALD} strokeWidth="1.5" />
            <line x1="80" y1="53.5" x2="95" y2="53.5" stroke="#16A34A" strokeWidth="1.6" strokeLinecap="round" />
            <line x1="80" y1="57.5" x2="91" y2="57.5" stroke="#4ADE80" strokeWidth="1.6" strokeLinecap="round" />
            {/* Large glowing emerald ? above hood */}
            <circle cx="80" cy="14" r="10" fill={EMERALD} className="rig-prop-glow" />
            <path
              d="M76 11 C76 7, 85 7, 85 11 C85 14, 80.5 14.5, 80.5 17.5"
              fill="none"
              stroke={INK}
              strokeWidth="4.4"
              strokeLinecap="round"
            />
            <path
              d="M76 11 C76 7, 85 7, 85 11 C85 14, 80.5 14.5, 80.5 17.5"
              fill="none"
              stroke={EMERALD}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
            <circle cx="80.5" cy="21.5" r="1.8" fill={EMERALD} stroke={INK} strokeWidth="1" />
          </>
        )}

        {isHovering && (
          <>
            {/* Floating dark metallic coffee mug with bronze trim & steam wisps */}
            <g transform="translate(89, 54)">
              <path d="M12 5 C17 5, 17 12, 12 12" fill="none" stroke={INK} strokeWidth="2.6" />
              <rect x="0" y="2" width="13" height="14" rx="2.5" fill={GUNMETAL} stroke={INK} strokeWidth="2.2" />
              <line x1="1" y1="5" x2="12" y2="5" stroke={BRONZE} strokeWidth="1.8" />
              <path d="M4 -2 Q2 -6 5 -9 M9 -2 Q11 -6 8 -9" fill="none" stroke="#94A3B8" strokeWidth="1.4" strokeLinecap="round" className="sovereign-steam" />
            </g>
          </>
        )}

        {isReminding && (
          <>
            {/* Floating glowing emerald holographic scroll: "git push!" */}
            <g transform="translate(1, 34) rotate(-6 14 14)">
              <rect x="2" y="2" width="27" height="26" rx="4" fill={EMERALD} className="rig-prop-glow" />
              <rect x="3" y="3" width="25" height="24" rx="4" fill="#BBF7D0" stroke={EMERALD} strokeWidth="1.8" />
              <text
                x="15.5"
                y="17.5"
                textAnchor="middle"
                fontSize="5.4"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
                fill="#052E16"
              >
                git push!
              </text>
            </g>
            {/* Dark comic < _ terminal glyph beside hood */}
            <g transform="translate(88, 28)">
              <path d="M4 2 L0 5 L4 8" fill="none" stroke={INK} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
              <line x1="6" y1="9" x2="12" y2="9" stroke={INK} strokeWidth="2" strokeLinecap="round" />
            </g>
          </>
        )}

        {isUrgent && (
          <>
            {/* Glowing emerald digital rectangular clock reading 11:55 PM */}
            <g transform="translate(81, 44) rotate(-8 16 8)">
              <rect x="-1" y="-1" width="32" height="16" rx="3.5" fill={EMERALD} className="rig-prop-glow" />
              <rect x="0" y="0" width="30" height="14" rx="3" fill="#052E16" stroke={EMERALD} strokeWidth="1.8" />
              <text
                x="15"
                y="9.2"
                textAnchor="middle"
                fontSize="6.1"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
                fill={EMERALD_SOFT}
              >
                11:55 PM
              </text>
            </g>
            {/* Comic panic lines & blue sweat drops */}
            <path d="M22 24 L27 28 M20 32 L25 34 M88 22 L83 26" stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
            <path d="M29 22 C27 26, 27 28, 29 28 C31 28, 31 26, 29 22 Z" fill="#60A5FA" stroke={INK} strokeWidth="1" />
            <path d="M89 32 C87 35, 87 37, 89 37 C91 37, 91 35, 89 32 Z" fill="#60A5FA" stroke={INK} strokeWidth="1" />
          </>
        )}

        {isCelebrating && (
          <>
            {/* Confetti streamers */}
            <path d="M18 20 Q23 16 25 22" fill="none" stroke="#FBBF24" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M96 34 Q101 30 103 36" fill="none" stroke="#FB7185" strokeWidth="2.2" strokeLinecap="round" />
            <rect x="27" y="12" width="4" height="4" rx="0.8" transform="rotate(20 29 14)" fill="#60A5FA" />
            <rect x="13" y="34" width="4" height="4" rx="0.8" transform="rotate(-15 15 36)" fill="#F97316" />

            {/* Glossy floating 3D-style emerald GitHub contribution cubes */}
            <g transform="translate(10, 62)">
              <polygon points="6,0 12,3 6,6 0,3" fill="#86EFAC" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="0,3 6,6 6,12 0,9" fill={EMERALD} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="12,3 6,6 6,12 12,9" fill="#15803D" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
            </g>
            <g transform="translate(96, 62)">
              <polygon points="6,0 12,3 6,6 0,3" fill="#86EFAC" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="0,3 6,6 6,12 0,9" fill={EMERALD} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
              <polygon points="12,3 6,6 6,12 12,9" fill="#15803D" stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
            </g>

            {/* Slightly tilted glowing green STREAK SAFE! label */}
            <g transform="translate(92, 16) rotate(-7)">
              <rect x="-18" y="-8" width="36" height="16" rx="4" fill={EMERALD} className="rig-prop-glow" />
              <text
                x="0"
                y="-1"
                textAnchor="middle"
                fontSize="6.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
                fill="#16A34A"
                stroke="#052E16"
                strokeWidth="0.4"
              >
                STREAK
              </text>
              <text
                x="0"
                y="6.5"
                textAnchor="middle"
                fontSize="6.5"
                fontWeight="700"
                fontFamily="Inter, sans-serif"
                fill="#16A34A"
                stroke="#052E16"
                strokeWidth="0.4"
              >
                SAFE!
              </text>
            </g>
          </>
        )}
      </g>

      {/* Layer 6: 4 small circle sparks (strictly transform + opacity only) */}
      <g className="rig-sparks">
        <circle cx={isUrgent ? "16" : "24"} cy={isUrgent ? "84" : "58"} r="2" fill={EMERALD} className="rig-spark-1" />
        <circle cx={isUrgent ? "24" : "94"} cy={isUrgent ? "96" : "44"} r="1.8" fill={EMERALD_SOFT} className="rig-spark-2" />
        <circle cx={isUrgent ? "86" : "30"} cy={isUrgent ? "88" : "24"} r="1.7" fill={EMERALD} className="rig-spark-3" />
        <circle cx={isUrgent ? "94" : "82"} cy={isUrgent ? "94" : "82"} r="1.6" fill={EMERALD_SOFT} className="rig-spark-4" />
      </g>
    </svg>
  );
}
