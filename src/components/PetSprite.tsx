import type { PetState } from "../hooks/useStreakState";
import petUnconfiguredSvg from "../assets/sprites/pet-unconfigured.svg";
import petIdleSvg from "../assets/sprites/pet-idle.svg";
import petRemindingSvg from "../assets/sprites/pet-reminding.svg";
import petUrgentSvg from "../assets/sprites/pet-urgent.svg";
import petCelebratingSvg from "../assets/sprites/pet-celebrating.svg";
import petSleepingSvg from "../assets/sprites/pet-sleeping.svg";

const SPRITE_BY_STATE: Record<PetState, string> = {
  UNCONFIGURED: petUnconfiguredSvg,
  IDLE: petIdleSvg,
  REMINDING: petRemindingSvg,
  URGENT: petUrgentSvg,
  CELEBRATING: petCelebratingSvg,
  SLEEPING: petSleepingSvg,
};

const ANIMATION_CLASS_BY_STATE: Record<PetState, string> = {
  UNCONFIGURED: "pet-anim-unconfigured",
  IDLE: "pet-anim-idle",
  REMINDING: "pet-anim-reminding",
  URGENT: "pet-anim-urgent",
  CELEBRATING: "pet-anim-celebrating",
  SLEEPING: "pet-anim-sleeping",
};

const ALT_TEXT_BY_STATE: Record<PetState, string> = {
  UNCONFIGURED: "GitHub Streak Pet waiting for setup",
  IDLE: "GitHub Streak Pet resting calmly",
  REMINDING: "GitHub Streak Pet reminding you to commit",
  URGENT: "GitHub Streak Pet urgently reminding you to commit",
  CELEBRATING: "GitHub Streak Pet celebrating your commit",
  SLEEPING: "GitHub Streak Pet sleeping safely",
};

interface PetSpriteProps {
  state: PetState;
  offline?: boolean;
}

export function PetSprite({ state, offline = false }: PetSpriteProps) {
  const src = SPRITE_BY_STATE[state];
  const animClass = ANIMATION_CLASS_BY_STATE[state];
  const alt = ALT_TEXT_BY_STATE[state];

  return (
    <div className="relative pointer-events-none select-none flex items-end justify-center w-[124px] h-[124px]">
      <img
        src={src}
        alt={alt}
        draggable={false}
        className={`pointer-events-none select-none w-[120px] h-[120px] ${animClass}`}
      />
      {offline && state !== "UNCONFIGURED" && (
        <span
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-2 right-2 w-3.5 h-3.5 rounded-full bg-amber-500/95 border border-slate-950 shadow-sm"
        />
      )}
    </div>
  );
}
