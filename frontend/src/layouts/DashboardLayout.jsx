import { useEffect, useState } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { Dialog, DialogPanel } from "@headlessui/react";
import {
  Bell,
  Briefcase,
  FileText,
  House,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Settings,
  Sparkles,
  SquareArrowOutUpRight,
  Users,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuthStore } from "../store/authStore";
import { useNotificationWebSocket } from "../api/queries/useNotificationWebSocket";
import { useNotifications } from "../api/queries/useNotifications";
import NotificationDropdown from "../components/shared/NotificationDropdown";
import { LogoMark } from "../components/brand";

// The app frame for signed-in freelancers: a dark sidebar and a slim top bar.
// Sizes are in px because the app's root font is 13px (see index.css), so
// rem-based sizes would shrink here but not on the brand pages.

const mainNav = [
  { name: "Home", href: "/dashboard", icon: House, exact: true },
  { name: "AI Workflow", href: "/dashboard/ai-history", icon: Sparkles, also: ["/dashboard/ai-workflow"] },
  { name: "Projects", href: "/projects", icon: Briefcase },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "Invoices", href: "/invoices", icon: FileText },
  { name: "Expenses", href: "/expenses", icon: Receipt },
];

const accountNav = [
  { name: "Notifications", href: "/notifications", icon: Bell, badge: "unread" },
  { name: "Settings", href: "/settings", icon: Settings },
];

const allNav = [...mainNav, ...accountNav];

function isActive(item, pathname) {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.also || [])].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night-950";

function initialsOf(user) {
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ").trim();
  if (name) {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("");
  }
  return user?.email?.[0]?.toUpperCase() || "U";
}

function NavItem({ item, collapsed, active, unread, onNavigate }) {
  const Icon = item.icon;
  const showBadge = item.badge === "unread" && unread > 0;
  return (
    <li>
      <Link
        to={item.href}
        onClick={onNavigate}
        title={collapsed ? item.name : undefined}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "group relative flex h-[40px] items-center rounded-[10px] text-[14px] font-medium transition-colors duration-150",
          collapsed ? "justify-center" : "gap-[12px] px-[12px]",
          active ? "bg-white/[0.07] text-night-50" : "text-night-300 hover:bg-white/[0.04] hover:text-night-50",
          focusRing,
        )}
      >
        {active && (
          <span aria-hidden="true" className="absolute -left-[12px] top-[10px] h-[20px] w-[3px] rounded-r-full bg-accent" />
        )}
        <Icon
          aria-hidden="true"
          className={clsx(
            "h-[18px] w-[18px] shrink-0 transition-colors",
            active ? "text-accent" : "text-night-400 group-hover:text-night-50",
          )}
        />
        {!collapsed && <span className="truncate">{item.name}</span>}
        {showBadge &&
          (collapsed ? (
            <span className="absolute right-[10px] top-[9px] h-[7px] w-[7px] rounded-full bg-accent ring-2 ring-night-950" />
          ) : (
            <span className="ml-auto rounded-full bg-accent/15 px-[7px] py-[1px] font-brand-mono text-[11px] font-medium text-accent">
              {unread > 99 ? "99+" : unread}
              <span className="sr-only"> unread</span>
            </span>
          ))}
      </Link>
    </li>
  );
}

function SidebarContent({ collapsed = false, onToggle, onNavigate }) {
  const location = useLocation();
  const { user, logout } = useAuthStore();
  const { unreadCountQuery } = useNotifications();
  const unread = unreadCountQuery.data?.unread_notifications || 0;
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email?.split("@")[0] || "You";

  return (
    <div className="flex h-full flex-col bg-night-950 font-brand">
      <div className={clsx("flex h-[64px] shrink-0 items-center", collapsed ? "justify-center px-[12px]" : "justify-between px-[20px]")}>
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Gero home"
          className={clsx("flex items-center gap-[10px] rounded-[8px] text-[19px] font-semibold tracking-[-0.03em] text-night-50", focusRing)}
        >
          <LogoMark className="h-[30px] w-[30px]" />
          {!collapsed && "Gero"}
        </Link>
        {onToggle && !collapsed && (
          <button
            type="button"
            onClick={onToggle}
            className={clsx("grid h-[32px] w-[32px] place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-white/[0.05] hover:text-night-50", focusRing)}
          >
            <PanelLeftClose className="h-[17px] w-[17px]" aria-hidden="true" />
            <span className="sr-only">Collapse sidebar</span>
          </button>
        )}
      </div>

      <nav aria-label="Main" className={clsx("flex flex-1 flex-col overflow-y-auto pb-[16px] pt-[8px]", collapsed ? "px-[12px]" : "px-[12px]")}>
        {onToggle && collapsed && (
          <button
            type="button"
            onClick={onToggle}
            title="Expand sidebar"
            className={clsx("mb-[8px] grid h-[40px] w-full place-items-center rounded-[10px] text-night-400 transition-colors hover:bg-white/[0.04] hover:text-night-50", focusRing)}
          >
            <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="sr-only">Expand sidebar</span>
          </button>
        )}
        <ul role="list" className="space-y-[2px]">
          {mainNav.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              collapsed={collapsed}
              active={isActive(item, location.pathname)}
              onNavigate={onNavigate}
            />
          ))}
        </ul>

        <div className={clsx("mb-[8px] mt-[24px] h-px bg-white/[0.06]", collapsed ? "mx-[6px]" : "mx-[12px]")} />

        <ul role="list" className="space-y-[2px]">
          {accountNav.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              collapsed={collapsed}
              active={isActive(item, location.pathname)}
              unread={unread}
              onNavigate={onNavigate}
            />
          ))}
        </ul>

        <div className="mt-auto space-y-[12px] pt-[24px]">
          {(user?.is_client || user?.has_client_portal) && (
            <Link
              to="/portal"
              onClick={onNavigate}
              title={collapsed ? "Client portal" : undefined}
              className={clsx(
                "flex h-[40px] items-center rounded-[10px] border border-white/[0.08] text-[13px] font-medium text-night-300 transition-colors hover:border-white/20 hover:text-night-50",
                collapsed ? "justify-center" : "gap-[10px] px-[12px]",
                focusRing,
              )}
            >
              <SquareArrowOutUpRight className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
              {!collapsed && "Client portal"}
            </Link>
          )}

          <div
            className={clsx(
              "flex items-center rounded-[14px] border border-white/[0.06] bg-white/[0.03]",
              collapsed ? "flex-col gap-[6px] p-[6px]" : "gap-[10px] p-[10px]",
            )}
          >
            <span
              aria-hidden="true"
              className="grid h-[34px] w-[34px] shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,#8fb6ff,#2f55d8)] text-[12.5px] font-semibold text-white"
            >
              {initialsOf(user)}
            </span>
            {!collapsed && (
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-medium leading-[18px] text-night-50">{name}</p>
                <p className="truncate text-[12px] leading-[16px] text-night-400">{user?.email}</p>
              </div>
            )}
            <button
              type="button"
              onClick={() => logout()}
              title="Sign out"
              className={clsx(
                "grid h-[32px] w-[32px] shrink-0 place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-white/[0.06] hover:text-night-50",
                focusRing,
              )}
            >
              <LogOut className="h-[16px] w-[16px]" aria-hidden="true" />
              <span className="sr-only">Sign out</span>
            </button>
          </div>
        </div>
      </nav>
    </div>
  );
}

const COLLAPSE_KEY = "gero.sidebarCollapsed";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const location = useLocation();

  // Connect to real-time notification WebSocket
  useNotificationWebSocket();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      // Private mode: the choice just won't be remembered.
    }
  }, [collapsed]);

  const section = allNav.find((item) => isActive(item, location.pathname))?.name || "Gero";

  return (
    <div className="flex h-screen overflow-hidden bg-night-900 font-sans">
      {/* Mobile sidebar */}
      <Dialog open={sidebarOpen} onClose={setSidebarOpen} className="relative z-50 lg:hidden">
        <div className="fixed inset-0 bg-night-950/70 backdrop-blur-sm" aria-hidden="true" />
        <div className="fixed inset-0 flex">
          <DialogPanel className="relative flex w-full max-w-[300px] flex-1 border-r border-white/[0.06]">
            <button
              type="button"
              className="absolute right-[-52px] top-[14px] grid h-[40px] w-[40px] place-items-center rounded-full bg-white/10 text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <X className="h-[20px] w-[20px]" aria-hidden="true" />
            </button>
            <div className="w-full">
              <SidebarContent onNavigate={() => setSidebarOpen(false)} />
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      {/* Desktop sidebar */}
      <aside
        className={clsx(
          "hidden border-r border-white/[0.06] transition-[width] duration-300 ease-out lg:fixed lg:inset-y-0 lg:z-40 lg:block",
          collapsed ? "lg:w-[76px]" : "lg:w-[248px]",
        )}
      >
        <SidebarContent collapsed={collapsed} onToggle={() => setCollapsed((value) => !value)} />
      </aside>

      <div
        className={clsx(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]",
        )}
      >
        <header className="sticky top-0 z-30 flex h-[60px] shrink-0 items-center justify-between gap-[12px] border-b border-white/[0.06] bg-night-900 px-[16px] font-brand sm:px-[24px] lg:h-[64px] lg:px-[32px]">
          <div className="flex min-w-0 items-center gap-[12px]">
            <button
              type="button"
              className={clsx("-ml-[6px] grid h-[40px] w-[40px] place-items-center rounded-[10px] text-night-300 hover:bg-white/[0.05] hover:text-night-50 lg:hidden", focusRing)}
              onClick={() => setSidebarOpen(true)}
            >
              <span className="sr-only">Open menu</span>
              <Menu className="h-[20px] w-[20px]" aria-hidden="true" />
            </button>
            <Link to="/dashboard" aria-label="Gero home" className="lg:hidden">
              <LogoMark className="h-[28px] w-[28px]" />
            </Link>
            <p className="hidden truncate text-[15px] font-medium tracking-[-0.01em] text-night-50 lg:block">{section}</p>
          </div>
          <NotificationDropdown align="right" />
        </header>

        <main className="flex-1 overflow-hidden bg-[#ECF0F1]">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
