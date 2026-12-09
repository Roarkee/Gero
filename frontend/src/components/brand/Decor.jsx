// Blue brand panels and the pieces that sit over them.
import { clsx } from "clsx";
import LogoMark from "./LogoMark";

// Blue gradient panels. The hero one has no text on it, so it can start light;
// the call-to-action one stays dark enough for white text (about 6:1).
export const heroPanel = "theme-dark bg-[linear-gradient(160deg,#b4cdff_0%,#6199f6_28%,#2f55d8_62%,#101f66_100%)]";
export const ctaPanel = "theme-dark bg-[linear-gradient(160deg,#6199f6_0%,#2f55d8_45%,#101f66_100%)]";

// Deep blue stage that carries white text (body text stays above 4.5:1), with a
// soft light behind the product on the right.
export const stagePanel =
  "theme-dark bg-[radial-gradient(55%_60%_at_78%_26%,rgba(170,200,255,0.5)_0%,rgba(170,200,255,0)_70%),linear-gradient(160deg,#3463e6_0%,#2243c2_42%,#142b88_72%,#0b1550_100%)]";

// Faint grid drawn over a stage, fading out towards the edges.
export const stageGrid =
  "bg-[linear-gradient(rgba(255,255,255,0.07)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.07)_1px,transparent_1px)] bg-[size:56px_56px] [mask-image:radial-gradient(70%_60%_at_60%_30%,black,transparent)]";

// White card that sits over the blue panels.
export const floatingCard = "rounded-2xl bg-white p-4 text-slate-900 shadow-[0_24px_50px_rgba(2,6,23,0.45)]";

// A Gero notification drawn like a real phone banner: frosted glass that picks
// up the colours behind it, the app icon, a title, the time and a short message.
// Use the wording the app really sends (see backend/notifications).
// size "lg" is wider, for longer messages shown on their own.
export function AppNotification({ title, time = "now", size, children, className }) {
  return (
    <div
      className={clsx(
        size === "lg" ? "w-full max-w-[400px]" : "w-[min(330px,calc(100vw-2.5rem))]",
        "flex items-start gap-3 rounded-[24px] bg-[rgba(246,247,251,0.78)] p-3 text-left font-brand text-slate-950 ring-1 ring-inset ring-white/60 backdrop-blur-2xl backdrop-saturate-[1.8] sm:p-3.5",
        "shadow-[0_1px_1px_rgba(8,15,52,0.06),0_10px_20px_-6px_rgba(8,15,52,0.22),0_28px_56px_-14px_rgba(8,15,52,0.5)]",
        className,
      )}
    >
      <LogoMark className="h-[38px] w-[38px]" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2">
          <p className="min-w-0 flex-1 truncate text-[14px] font-semibold leading-5 tracking-[-0.01em]">{title}</p>
          <span className="shrink-0 text-[12px] text-slate-500">{time}</span>
        </div>
        <p className="mt-px line-clamp-2 text-[13px] leading-[1.35] text-slate-700 sm:text-[13.5px]">{children}</p>
      </div>
    </div>
  );
}
