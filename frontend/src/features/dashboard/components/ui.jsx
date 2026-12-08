// Dashboard helpers. The shared pieces live in components/app.
import { differenceInCalendarDays, format, parseISO } from "date-fns";

export {
  Money,
  Panel,
  PanelLink,
  STATUS,
  compactNumber,
  focusRing,
  formatMoney,
  plural,
  toNumber,
} from "@/components/app";

// "today", "tomorrow", "Wednesday" (this week), else "Wed 23 Dec".
export function relativeDay(dateString) {
  if (!dateString) return "";
  const date = parseISO(dateString);
  const days = differenceInCalendarDays(date, new Date());
  if (days === 0) return "today";
  if (days === 1) return "tomorrow";
  if (days > 1 && days < 7) return format(date, "EEEE");
  return format(date, "EEE d MMM");
}

export function EmptyNote({ icon: Icon, title, children }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center px-[16px] py-[28px] text-center">
      {Icon && (
        <span className="mb-[12px] grid h-[40px] w-[40px] place-items-center rounded-full bg-white/[0.05]">
          <Icon className="h-[18px] w-[18px] text-night-300" aria-hidden="true" />
        </span>
      )}
      <p className="text-[14px] font-medium text-night-50">{title}</p>
      {children && <p className="mt-[4px] max-w-[280px] text-[13px] leading-[19px] text-night-400">{children}</p>}
    </div>
  );
}
