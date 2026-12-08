import { motion, useReducedMotion } from "framer-motion";

/**
 * Official Jawahir wordmark lockup, matched to the supplied artwork:
 *   JAWAHIR  (gold serif, wide)
 *   Towards Certainity  (script)
 *   —— TOWARDS CERTAINITY ——  (letter-spaced caps with rules)
 */
export default function JawahirLockup({
  size = "hero",
  word = "JAWAHIR",
  script = "Towards Certainity",
  caps = "TOWARDS CERTAINITY",
  showCaps = true,
  animate = false,
  align = "center",
}: {
  size?: "hero" | "lg" | "md" | "sm";
  word?: string;
  script?: string;
  caps?: string;
  showCaps?: boolean;
  animate?: boolean;
  align?: "center" | "left";
}) {
  const reduce = useReducedMotion();
  const scale = {
    hero: {
      word: "text-[clamp(3.2rem,13vw,10.5rem)]",
      script: "text-[clamp(1.35rem,4.2vw,3rem)]",
      caps: "text-[clamp(0.6rem,1.5vw,0.95rem)]",
      gap: "mt-3 sm:mt-4",
      capsGap: "mt-4 sm:mt-6",
    },
    lg: {
      word: "text-[46px] sm:text-[60px]",
      script: "text-[24px] sm:text-[30px]",
      caps: "text-[11px] sm:text-[13px]",
      gap: "mt-2",
      capsGap: "mt-3",
    },
    md: {
      word: "text-[32px] sm:text-[38px]",
      script: "text-[20px] sm:text-[23px]",
      caps: "text-[9px] sm:text-[10px]",
      gap: "mt-1.5",
      capsGap: "mt-2.5",
    },
    sm: {
      word: "text-[22px]",
      script: "text-[15px]",
      caps: "text-[7.5px]",
      gap: "mt-1",
      capsGap: "mt-1.5",
    },
  }[size];

  const Motion = animate ? motion.div : "div";
  const motionProps = animate
    ? {
        initial: reduce ? false : { opacity: 0, y: 22 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] as const },
      }
    : {};

  return (
    <Motion
      {...motionProps}
      className={`flex flex-col ${align === "center" ? "items-center text-center" : "items-start text-left"}`}
    >
      <span
        className={`jawahir-wordmark block leading-[0.86] ${scale.word}`}
        style={{ fontFeatureSettings: '"liga" 1' }}
      >
        {word}
      </span>

      <span className={`aura-script block leading-tight ${scale.script} ${scale.gap}`}>
        {script}
      </span>

      {showCaps && (
        <span
          className={`flex items-center gap-3 ${scale.caps} ${scale.capsGap} font-extrabold uppercase tracking-[0.34em] text-cream/70`}
        >
          <span className="h-px w-6 bg-cream/30 sm:w-10" aria-hidden />
          {caps}
          <span className="h-px w-6 bg-cream/30 sm:w-10" aria-hidden />
        </span>
      )}
    </Motion>
  );
}
