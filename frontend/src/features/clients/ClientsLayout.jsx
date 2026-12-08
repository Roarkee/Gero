import { NavLink, Outlet, useLocation } from "react-router-dom";
import { CalendarClock, Columns3, LayoutDashboard, Users } from "lucide-react";
import { clsx } from "clsx";

import { useClients } from "./hooks/useClients";
import { focusRing } from "@/components/app";

const TABS = [
  { label: "Overview", to: "/clients", end: true, icon: LayoutDashboard },
  { label: "All clients", to: "/clients/list", icon: Users },
  { label: "Pipeline", to: "/clients/board", icon: Columns3 },
  { label: "Follow-ups", to: "/clients/follow-ups", icon: CalendarClock, badge: "attention" },
];

export default function ClientsLayout() {
  const { pathname } = useLocation();
  const { data: clients } = useClients();
  const path = pathname.replace(/\/$/, "") || "/";
  // A client's own page has its own header; the section tabs are for the lists.
  const onSection = TABS.some((t) => t.to === path);
  const needYou = (clients || []).filter((c) => c.attention_required).length;

  return (
    <div className="flex h-full flex-col bg-night-900 font-brand">
      {onSection && (
        <div className="shrink-0 border-b border-white/[0.06]">
          <nav
            aria-label="Clients"
            className="relative mx-auto flex w-full max-w-[1320px] gap-[2px] overflow-x-auto px-[12px] [scrollbar-width:none] sm:px-[20px] lg:px-[36px]"
          >
            {TABS.map(({ label, to, end, icon: Icon, badge }) => (
              <NavLink
                key={to}
                to={to}
                end={end}
                className={({ isActive }) =>
                  clsx(
                    "relative inline-flex h-[48px] shrink-0 items-center gap-[8px] rounded-t-[8px] px-[12px] text-[14px] font-medium transition-colors",
                    isActive ? "text-night-50" : "text-night-400 hover:text-night-50",
                    focusRing,
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon className={clsx("h-[16px] w-[16px]", isActive ? "text-accent" : "text-night-400")} aria-hidden="true" />
                    {label}
                    {badge === "attention" && needYou > 0 && (
                      <span className="grid h-[19px] min-w-[19px] place-items-center rounded-full bg-[#fbb315]/[0.16] px-[5px] text-[11.5px] font-semibold tabular-nums text-[#fcd34d]">
                        {needYou}
                        <span className="sr-only"> need you</span>
                      </span>
                    )}
                    {isActive && (
                      <span aria-hidden="true" className="absolute inset-x-[10px] bottom-0 h-[2px] rounded-full bg-accent" />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>
      )}

      <div className="min-h-0 flex-1">
        <Outlet />
      </div>
    </div>
  );
}
