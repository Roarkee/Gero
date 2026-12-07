// Blue brand panels and the white UI cards that float over them.
import { clsx } from "clsx";
import { Check } from "lucide-react";

// Blue gradient panels. The hero one has no text on it, so it can start light;
// the call-to-action one stays dark enough for white text (about 6:1).
export const heroPanel = "bg-[linear-gradient(160deg,#b4cdff_0%,#6199f6_28%,#2f55d8_62%,#101f66_100%)]";
export const ctaPanel = "bg-[linear-gradient(160deg,#6199f6_0%,#2f55d8_45%,#101f66_100%)]";

// White card that sits over the blue panels, like a notification.
export const floatingCard = "rounded-2xl bg-white p-4 text-slate-900 shadow-[0_24px_50px_rgba(2,6,23,0.45)]";

export function PaymentReceivedCard({ amount = "GH₵ 6,000.00", from = "Harbour Coffee", method = "Mobile money", className }) {
  return (
    <div className={clsx(floatingCard, "w-[184px] sm:w-[228px]", className)}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 whitespace-nowrap text-[11px] font-semibold sm:text-[12px]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
            <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />
          </span>
          Payment received
        </span>
        <span className="text-[10px] text-slate-400">now</span>
      </div>
      <p className="mt-3 text-[22px] font-semibold tabular-nums tracking-[-0.02em]">{amount}</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="truncate">{from}</span>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">{method}</span>
      </div>
    </div>
  );
}
