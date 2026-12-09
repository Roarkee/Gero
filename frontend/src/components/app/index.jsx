// Shared pieces for the signed-in app: dark brand surfaces, Geist type.
// Sizes are in px because the app's root font is 13px (see index.css), so
// rem-based sizes would come out smaller here than on the brand pages.
import { Link } from "react-router-dom";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { ArrowRight, ChevronDown, X } from "lucide-react";
import { clsx } from "clsx";

export const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night-900";

// Status colours. Reserved for state (paid, overdue, over budget), never for a chart series.
export const STATUS = {
  good: "rgb(var(--good))",
  warning: "rgb(var(--warning))",
  danger: "rgb(var(--danger))",
};

// ── Numbers ──────────────────────────────────────────────────────────────────

export const toNumber = (value) => {
  const n = parseFloat(value);
  return Number.isFinite(n) ? n : 0;
};

export const formatMoney = (value, decimals = 2) =>
  // A non-breaking space keeps the sign on the same line as the amount.
  `GH₵ ${toNumber(value).toLocaleString("en-GB", {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;

// 15,510 -> "15.5K", for axis ticks.
export const compactNumber = (value) => {
  const n = toNumber(value);
  if (Math.abs(n) >= 1000) return `${(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return `${n}`;
};

export const plural = (count, one, many = `${one}s`) => `${count} ${count === 1 ? one : many}`;

// 135 -> "2h 15m", 45 -> "45m", 120 -> "2h".
export function formatMinutes(minutes) {
  const total = Math.round(toNumber(minutes));
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

// An amount with a small currency sign and quieter pennies.
export function Money({ value, className, currencyClassName, centsClassName }) {
  const [whole, cents] = toNumber(value)
    .toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })
    .split(".");
  return (
    <span className={className}>
      <span className={currencyClassName}>GH₵</span> {whole}
      <span className={centsClassName}>.{cents}</span>
    </span>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

// A scrolling dark page with the content centred.
export function Page({ children, className, innerClassName }) {
  return (
    <div className={clsx("h-full overflow-y-auto font-brand text-night-50 antialiased", className)}>
      <div
        className={clsx(
          "mx-auto w-full max-w-[1320px] px-[16px] pb-[64px] pt-[24px] sm:px-[24px] sm:pt-[32px] lg:px-[40px] lg:pt-[36px]",
          innerClassName,
        )}
      >
        {children}
      </div>
    </div>
  );
}

export function PageHeader({ eyebrow, title, description, actions, className }) {
  return (
    <header className={clsx("flex flex-col gap-[20px] md:flex-row md:items-end md:justify-between", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="font-brand-mono text-[12px] font-medium uppercase tracking-[0.08em] text-accent">{eyebrow}</p>
        )}
        <h1 className={clsx("text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[36px]", eyebrow && "mt-[10px]")}>
          {title}
        </h1>
        {description && <p className="mt-[10px] text-[15px] leading-[22px] text-night-300">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-[8px]">{actions}</div>}
    </header>
  );
}

// Small mono heading for a group inside a card.
export function Eyebrow({ children, className }) {
  return (
    <h3 className={clsx("font-brand-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-night-400", className)}>
      {children}
    </h3>
  );
}

// ── Buttons ──────────────────────────────────────────────────────────────────

const buttonVariants = {
  primary: "bg-night-50 text-night-900 shadow-lg shadow-black/30 hover:bg-accent",
  secondary: "border border-fg/[0.1] bg-fg/[0.03] text-night-50 hover:border-fg/25 hover:bg-fg/[0.07]",
  ghost: "text-night-300 hover:bg-fg/[0.05] hover:text-night-50",
  danger: "bg-[#e5484d] text-white hover:bg-[#d13d42]",
  "danger-ghost": "text-night-300 hover:bg-danger/10 hover:text-danger",
};

const buttonSizes = {
  sm: "h-[32px] gap-[6px] px-[12px] text-[13px]",
  md: "h-[40px] gap-[8px] px-[16px] text-[14px]",
  icon: "h-[36px] w-[36px] justify-center",
  "icon-sm": "h-[30px] w-[30px] justify-center",
};

export function buttonClass(variant = "secondary", size = "md", className) {
  return clsx(
    "inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-full font-medium transition-colors disabled:pointer-events-none disabled:opacity-50",
    size.startsWith("icon") && "rounded-[10px]",
    buttonVariants[variant],
    buttonSizes[size],
    focusRing,
    className,
  );
}

export function Button({ variant, size, className, type = "button", ...props }) {
  return <button type={type} className={buttonClass(variant, size, className)} {...props} />;
}

export function ButtonLink({ variant, size, className, ...props }) {
  return <Link className={buttonClass(variant, size, className)} {...props} />;
}

export function Spinner({ className }) {
  return (
    <span
      aria-hidden="true"
      className={clsx("inline-block h-[14px] w-[14px] animate-spin rounded-full border-2 border-current border-t-transparent", className)}
    />
  );
}

// ── Cards ────────────────────────────────────────────────────────────────────

export function Panel({ title, description, action, className, children, ...props }) {
  return (
    <section
      className={clsx(
        "flex min-w-0 flex-col rounded-[20px] border border-fg/[0.06] bg-night-800 p-[20px] sm:p-[24px]",
        className,
      )}
      {...props}
    >
      {(title || action) && (
        <header className="mb-[18px] flex items-start justify-between gap-[12px]">
          <div className="min-w-0">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-night-50">{title}</h2>
            {description && <p className="mt-[3px] text-[13px] text-night-400">{description}</p>}
          </div>
          {action}
        </header>
      )}
      {children}
    </section>
  );
}

export function PanelLink({ to, children }) {
  return (
    <Link
      to={to}
      className={clsx(
        "group inline-flex shrink-0 items-center gap-[4px] rounded-[6px] text-[13px] font-medium text-night-300 transition-colors hover:text-night-50",
        focusRing,
      )}
    >
      {children}
      <ArrowRight className="h-[14px] w-[14px] transition-transform group-hover:translate-x-[2px]" aria-hidden="true" />
    </Link>
  );
}

// A small figure: label, value, optional note underneath.
export function Stat({ label, value, unit, note, className, valueClassName = "" }) {
  // Two classes of the same kind (two colours, two sizes) don't reliably
  // override each other, so the defaults step aside when the caller sets one.
  const ownSize = /(^|\s)text-\[\d/.test(valueClassName);
  const ownColor = /(^|\s)text-(\[#|night-|white|accent|good|warning|danger)/.test(valueClassName);
  return (
    <div className={clsx("flex min-w-0 flex-col rounded-[20px] border border-fg/[0.06] bg-night-800 p-[16px] sm:p-[20px]", className)}>
      <p className="text-[13px] leading-[18px] text-night-300">{label}</p>
      <p
        className={clsx(
          "mt-[10px] truncate font-semibold leading-none tracking-[-0.03em]",
          !ownSize && "text-[26px] sm:text-[28px]",
          !ownColor && "text-night-50",
          valueClassName,
        )}
      >
        {value}
        {unit && <span className="ml-[4px] text-[15px] font-medium tracking-normal text-night-400">{unit}</span>}
      </p>
      {note && <div className="mt-auto pt-[12px] text-[12.5px] leading-[17px] text-night-400">{note}</div>}
    </div>
  );
}

export function EmptyState({ icon: Icon, title, children, action, className }) {
  return (
    <div className={clsx("flex flex-1 flex-col items-center justify-center px-[16px] py-[36px] text-center", className)}>
      {Icon && (
        <span className="mb-[14px] grid h-[44px] w-[44px] place-items-center rounded-full bg-fg/[0.05]">
          <Icon className="h-[20px] w-[20px] text-night-300" aria-hidden="true" />
        </span>
      )}
      <p className="text-[15px] font-medium text-night-50">{title}</p>
      {children && <p className="mt-[6px] max-w-[340px] text-[13.5px] leading-[20px] text-night-400">{children}</p>}
      {action && <div className="mt-[18px]">{action}</div>}
    </div>
  );
}

// ── Pills and meters ─────────────────────────────────────────────────────────

const pillTones = {
  neutral: { box: "bg-fg/[0.06] text-night-300", dot: "rgb(var(--night-400))" },
  accent: { box: "bg-accent/[0.14] text-accent-soft", dot: "rgb(var(--accent))" },
  good: { box: "bg-good/[0.12] text-good-soft", dot: STATUS.good },
  warning: { box: "bg-warning/[0.12] text-warning-soft", dot: STATUS.warning },
  danger: { box: "bg-danger/[0.12] text-danger-soft", dot: STATUS.danger },
};

export function Pill({ tone = "neutral", dot = false, children, className }) {
  const look = pillTones[tone] || pillTones.neutral;
  return (
    <span
      className={clsx(
        "inline-flex h-[24px] shrink-0 items-center gap-[6px] whitespace-nowrap rounded-full px-[9px] text-[12px] font-medium",
        look.box,
        className,
      )}
    >
      {dot && <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full" style={{ background: look.dot }} />}
      {children}
    </span>
  );
}

// A thin progress bar. `tone` follows severity: accent, warning, danger, good.
export function Meter({ value, tone = "accent", label, className, height = 6 }) {
  const pct = Math.max(0, Math.min(100, toNumber(value)));
  const fills = { accent: "rgb(var(--accent))", warning: STATUS.warning, danger: STATUS.danger, good: STATUS.good };
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuenow={Math.round(pct)}
      aria-valuemin={0}
      aria-valuemax={100}
      className={clsx("overflow-hidden rounded-full bg-fg/[0.07]", className)}
      style={{ height }}
    >
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: fills[tone] || fills.accent }} />
    </div>
  );
}

// ── Form fields ──────────────────────────────────────────────────────────────

export const inputClass =
  "block h-[40px] w-full rounded-[10px] border border-fg/[0.1] bg-night-900 px-[12px] text-[14px] text-night-50 placeholder:text-night-400 transition-colors [color-scheme:var(--scheme)] hover:border-fg/20 focus:border-accent/70 focus:outline-none focus:ring-2 focus:ring-accent/25 disabled:opacity-50";

export const textareaClass =
  "block w-full resize-y rounded-[10px] border border-fg/[0.1] bg-night-900 px-[12px] py-[10px] text-[14px] leading-[21px] text-night-50 placeholder:text-night-400 transition-colors hover:border-fg/20 focus:border-accent/70 focus:outline-none focus:ring-2 focus:ring-accent/25";

// A money amount in cedis: a number input with the currency sign inside.
export function MoneyInput({ className, ...props }) {
  return (
    <div className={clsx("relative", className)}>
      <span className="pointer-events-none absolute left-[12px] top-1/2 -translate-y-1/2 text-[13px] text-night-400">GH₵</span>
      <input
        type="number"
        min="0"
        step="0.01"
        inputMode="decimal"
        placeholder="0.00"
        {...props}
        className={clsx(inputClass, "pl-[48px] tabular-nums")}
      />
    </div>
  );
}

// A short row of choices (one picked), as pills.
export function Segmented({ label, options, value, onChange, className }) {
  return (
    <div role="radiogroup" aria-label={label} className={clsx("flex flex-wrap gap-[6px]", className)}>
      {options.map((option) => {
        const selected = value === option.value;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => onChange(option.value)}
            className={clsx(
              "inline-flex h-[34px] items-center gap-[7px] rounded-full border px-[13px] text-[13.5px] font-medium transition-colors",
              selected
                ? "border-accent/60 bg-accent/[0.14] text-night-50"
                : "border-fg/[0.1] text-night-300 hover:border-fg/25 hover:text-night-50",
              focusRing,
            )}
          >
            {option.icon && <option.icon className="h-[15px] w-[15px]" aria-hidden="true" />}
            {option.label}
          </button>
        );
      })}
    </div>
  );
}

export function Field({ label, hint, htmlFor, children, className }) {
  return (
    <div className={className}>
      {label && (
        <label htmlFor={htmlFor} className="mb-[6px] block text-[13px] font-medium text-night-300">
          {label}
        </label>
      )}
      {children}
      {hint && <p className="mt-[6px] text-[12.5px] text-night-400">{hint}</p>}
    </div>
  );
}

// Native select with a dark look and our own chevron.
export function Select({ className, children, ...props }) {
  return (
    <div className={clsx("relative", className)}>
      <select className={clsx(inputClass, "appearance-none bg-none pr-[36px]")} {...props}>
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
      />
    </div>
  );
}

// ── Menus and dialogs ────────────────────────────────────────────────────────

// For Headless UI MenuItems / PopoverPanel.
export const menuPanelClass =
  "z-50 min-w-[190px] rounded-[14px] border border-fg/[0.08] bg-night-800 p-[5px] font-brand shadow-[0_20px_50px_-12px_rgba(0,0,0,0.8)] focus:outline-none";

export const menuItemClass =
  "flex w-full items-center gap-[10px] rounded-[9px] px-[10px] py-[8px] text-left text-[13.5px] text-night-300 data-[focus]:bg-fg/[0.06] data-[focus]:text-night-50";

const modalSizes = { sm: "max-w-[420px]", md: "max-w-[520px]", lg: "max-w-[680px]" };

export function Modal({ open, onClose, title, description, icon: Icon, tone, children, footer, size = "md" }) {
  return (
    <Dialog open={open} onClose={onClose} className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-[rgb(var(--backdrop))] backdrop-blur-sm transition-opacity duration-200 data-[closed]:opacity-0"
      />
      <div className="fixed inset-0 overflow-y-auto">
        <div className="flex min-h-full items-center justify-center p-[16px]">
          <DialogPanel
            transition
            className={clsx(
              "w-full overflow-hidden rounded-[22px] border border-fg/[0.08] bg-night-800 font-brand text-night-50 shadow-[0_40px_80px_-20px_rgba(0,0,0,0.85)] transition duration-200 ease-out data-[closed]:translate-y-[8px] data-[closed]:opacity-0",
              modalSizes[size],
            )}
          >
            <div className={clsx("flex items-start gap-[14px] px-[24px] pt-[22px]", children ? "pb-[4px]" : "pb-[22px]")}>
              {Icon && (
                <span
                  className={clsx(
                    "grid h-[40px] w-[40px] shrink-0 place-items-center rounded-full",
                    tone === "danger" ? "bg-danger/[0.12] text-danger" : "bg-fg/[0.06] text-night-50",
                  )}
                >
                  <Icon className="h-[19px] w-[19px]" aria-hidden="true" />
                </span>
              )}
              <div className="min-w-0 flex-1 pt-[2px]">
                <DialogTitle className="text-[18px] font-semibold tracking-[-0.02em]">{title}</DialogTitle>
                {description && <p className="mt-[4px] text-[13.5px] leading-[20px] text-night-300">{description}</p>}
              </div>
              <button
                type="button"
                onClick={onClose}
                className={clsx(
                  "-mr-[6px] -mt-[2px] grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-fg/[0.06] hover:text-night-50",
                  focusRing,
                )}
              >
                <X className="h-[17px] w-[17px]" aria-hidden="true" />
                <span className="sr-only">Close</span>
              </button>
            </div>
            {children && <div className="px-[24px] pb-[24px] pt-[18px]">{children}</div>}
            {footer && (
              <div className="flex flex-wrap justify-end gap-[8px] border-t border-fg/[0.06] bg-night-900/40 px-[24px] py-[16px]">
                {footer}
              </div>
            )}
          </DialogPanel>
        </div>
      </div>
    </Dialog>
  );
}
