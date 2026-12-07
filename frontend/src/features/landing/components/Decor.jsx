// Floating "3D" objects for the brand panels, drawn with gradients and shadows.
// Each takes absolute-position classes and an optional float delay (seconds).
import { clsx } from "clsx";
import { Check } from "lucide-react";

// Blue gradient panels. The hero one has no text on it, so it can start light;
// the call-to-action one stays dark enough for white text (about 6:1).
export const heroPanel = "bg-[linear-gradient(160deg,#b4cdff_0%,#6199f6_28%,#2f55d8_62%,#101f66_100%)]";
export const ctaPanel = "bg-[linear-gradient(160deg,#6199f6_0%,#2f55d8_45%,#101f66_100%)]";

function Floating({ className, delay = 0, children }) {
  return (
    <div aria-hidden="true" className={clsx("pointer-events-none absolute", className)}>
      <div className="motion-safe:animate-float" style={{ animationDelay: `${delay}s` }}>
        {children}
      </div>
    </div>
  );
}

export function Coin({ size = 88, symbol = "₵", className, delay }) {
  return (
    <Floating className={className} delay={delay}>
      <div
        className="flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#ffffff_0%,#e3e8f3_38%,#8e9ab6_100%)] shadow-[inset_-8px_-10px_18px_rgba(15,23,42,0.35),inset_5px_5px_10px_rgba(255,255,255,0.9),0_24px_40px_rgba(2,6,23,0.45)]"
        style={{ width: size, height: size }}
      >
        <div
          className="flex items-center justify-center rounded-full border border-slate-400/40 shadow-[inset_2px_3px_6px_rgba(15,23,42,0.22)]"
          style={{ width: size * 0.7, height: size * 0.7 }}
        >
          <span className="font-brand font-semibold leading-none text-slate-500" style={{ fontSize: size * 0.34 }}>
            {symbol}
          </span>
        </div>
      </div>
    </Floating>
  );
}

export function CheckBadge({ size = 72, className, delay }) {
  return (
    <Floating className={className} delay={delay}>
      <div
        className="flex items-center justify-center rounded-full bg-[radial-gradient(circle_at_30%_25%,#bbf7d0_0%,#22c55e_45%,#0f6b35_100%)] shadow-[inset_-6px_-8px_14px_rgba(5,46,22,0.45),inset_4px_4px_8px_rgba(255,255,255,0.55),0_20px_36px_rgba(2,6,23,0.45)]"
        style={{ width: size, height: size }}
      >
        <Check className="text-white drop-shadow" strokeWidth={3.5} style={{ width: size * 0.44, height: size * 0.44 }} />
      </div>
    </Floating>
  );
}

export function Ring({ size = 64, thickness = 9, color = "#facc15", className, delay }) {
  return (
    <Floating className={className} delay={delay}>
      <div
        className="rounded-full"
        style={{
          width: size,
          height: size,
          border: `${thickness}px solid ${color}`,
          boxShadow: "inset 0 2px 3px rgba(255,255,255,0.7), inset 0 -3px 5px rgba(0,0,0,0.25), 0 14px 28px rgba(2,6,23,0.4)",
          transform: "rotateX(58deg) rotateZ(-18deg)",
        }}
      />
    </Floating>
  );
}
