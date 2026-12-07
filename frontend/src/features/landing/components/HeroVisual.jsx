// Hero picture: the Gero pay screen on a phone, on a blue panel, with floating
// UI cards and objects. Drawn in code so it stays sharp and matches the real app.
import { clsx } from "clsx";
import { Check, CreditCard, Landmark, Lock, Smartphone } from "lucide-react";
import { LogoMark } from "../../../components/brand";
import { CheckBadge, Coin, Ring, heroPanel } from "./Decor";

const PAY_METHODS = [
  { icon: Smartphone, label: "Mobile money", selected: true },
  { icon: CreditCard, label: "Card" },
  { icon: Landmark, label: "Bank transfer" },
];

const floatingCard =
  "rounded-2xl bg-white p-4 text-slate-900 shadow-[0_24px_50px_rgba(2,6,23,0.45)] motion-safe:animate-float";

export default function HeroVisual() {
  return (
    <div
      role="img"
      aria-label="The Gero app on a phone, showing an invoice the client can pay by mobile money, card or bank, with a payment-received alert and a running timer"
      className="relative"
    >
      <div className={clsx("relative h-[520px] overflow-hidden rounded-[32px] sm:h-[640px]", heroPanel)}>
        <div className="absolute -left-28 top-[40%] h-80 w-80 rounded-full bg-[#0b1650]/60" />
        <div className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" />
        <div className="absolute bottom-6 left-1/2 h-20 w-80 -translate-x-1/2 rounded-[50%] bg-[#070c33]/70 blur-xl" />
        {/* Slightly smaller on phones so the floating card doesn't hide the pay screen. */}
        <div className="absolute left-1/2 top-16 origin-top -translate-x-1/2 max-sm:scale-[0.86] sm:top-14">
          <Phone className="-rotate-6" />
        </div>
      </div>

      <PaymentCard className="absolute -right-1 top-3 sm:-right-8 sm:top-20" />
      <TimerCard className="absolute bottom-24 hidden sm:-left-8 sm:block" />
      <CheckBadge size={60} className="-top-4 right-24 hidden sm:block sm:right-36" delay={0.6} />
      <Coin size={80} className="bottom-6 right-5 sm:right-10" delay={1.4} />
      <Ring size={54} thickness={8} className="left-7 top-8" delay={0.3} />
    </div>
  );
}

function Phone({ className }) {
  return (
    <div
      className={clsx(
        "w-[236px] rounded-[44px] bg-gradient-to-b from-[#4a6ef0] via-[#2342b5] to-[#0f1d5c] p-[8px] shadow-[0_40px_80px_rgba(4,8,40,0.55),inset_0_1px_1px_rgba(255,255,255,0.5)] sm:w-[268px]",
        className,
      )}
    >
      <div className="relative overflow-hidden rounded-[37px] bg-night-900 px-4 pb-5 pt-11 sm:px-5">
        <div className="absolute left-1/2 top-2.5 h-[22px] w-[84px] -translate-x-1/2 rounded-full bg-black" />
        <span className="absolute left-6 top-3 text-[11px] font-semibold text-night-50">9:41</span>

        <div className="flex items-center gap-2.5">
          <LogoMark className="h-8 w-8" />
          <div className="min-w-0">
            <p className="truncate text-[13px] font-semibold text-night-50">Lumen Studio</p>
            <p className="font-brand-mono text-[10px] text-night-400">INV-0043</p>
          </div>
        </div>

        <div className="mt-5 rounded-2xl bg-night-800 p-4">
          <p className="text-[11px] text-night-400">Amount due</p>
          <p className="mt-1 text-[27px] font-semibold tabular-nums tracking-[-0.03em] text-night-50">GH₵ 12,000</p>
          <p className="mt-1 text-[11px] text-night-400">Due 21 Dec · Website redesign</p>
        </div>

        <p className="mt-5 text-[11px] font-medium text-night-400">Pay with</p>
        <div className="mt-2 space-y-2">
          {PAY_METHODS.map(({ icon: Icon, label, selected }) => (
            <div
              key={label}
              className={clsx(
                "flex items-center gap-3 rounded-xl border px-3 py-2.5 text-[12px]",
                selected ? "border-accent bg-accent/10 text-night-50" : "border-night-600 text-night-300",
              )}
            >
              <Icon className="h-4 w-4" />
              {label}
              <span
                className={clsx(
                  "ml-auto h-4 w-4 rounded-full border-2",
                  selected ? "border-accent bg-accent shadow-[inset_0_0_0_2px_#0a0a13]" : "border-night-600",
                )}
              />
            </div>
          ))}
        </div>

        <div className="mt-5 flex h-11 items-center justify-center rounded-full bg-night-50 text-[13px] font-semibold text-night-900">
          Pay GH₵ 12,000
        </div>
        <p className="mt-3 flex items-center justify-center gap-1.5 text-[10px] text-night-400">
          <Lock className="h-3 w-3" /> Secure payment
        </p>
      </div>
    </div>
  );
}

function PaymentCard({ className }) {
  return (
    <div className={clsx(floatingCard, "w-[184px] sm:w-[228px]", className)} style={{ animationDelay: "0.9s" }}>
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-2 whitespace-nowrap text-[11px] font-semibold sm:text-[12px]">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-emerald-100">
            <Check className="h-3.5 w-3.5 text-emerald-600" strokeWidth={3} />
          </span>
          Payment received
        </span>
        <span className="text-[10px] text-slate-400">now</span>
      </div>
      <p className="mt-3 text-[22px] font-semibold tabular-nums tracking-[-0.02em]">GH₵ 6,000.00</p>
      <div className="mt-2 flex items-center justify-between gap-2 text-[11px] text-slate-500">
        <span className="truncate">Harbour Coffee</span>
        <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 font-medium text-emerald-700">Mobile money</span>
      </div>
    </div>
  );
}

function TimerCard({ className }) {
  return (
    <div className={clsx(floatingCard, "w-[180px] sm:w-[208px]", className)} style={{ animationDelay: "2s" }}>
      <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
        <span className="h-2 w-2 rounded-full bg-rose-500 motion-safe:animate-pulse" />
        Tracking time
      </div>
      <p className="mt-2 font-brand-mono text-[24px] font-semibold tabular-nums tracking-tight">02:14:52</p>
      <p className="mt-0.5 text-[11px] text-slate-500">Website redesign</p>
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full w-3/5 rounded-full bg-accent" />
      </div>
    </div>
  );
}
