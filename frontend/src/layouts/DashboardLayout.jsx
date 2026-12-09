import { useEffect, useState } from "react";
import { Outlet, useLocation, Link } from "react-router-dom";
import { Dialog, DialogPanel, Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  Briefcase,
  FileSignature,
  FileText,
  House,
  LogOut,
  Menu as MenuIcon,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  Search,
  Settings,
  SquareArrowOutUpRight,
  Users,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import { useAuthStore } from "../store/authStore";
import { useNotificationWebSocket } from "../api/queries/useNotificationWebSocket";
import NotificationDropdown from "../components/shared/NotificationDropdown";
import { LogoMark } from "../components/brand";
import { menuItemClass, menuPanelClass } from "@/components/app";
import { NewMenu, useCreate } from "./shell/create";
import CommandPalette from "./shell/CommandPalette";
import { useApplyTheme } from "../store/themeStore";
import ThemeMenu from "../components/shared/ThemeMenu";

// The app frame for signed-in freelancers. The sidebar and top bar are one
// dark frame; the work sits on a raised canvas inside it, with no divider
// lines. On large screens the current section's tab joins into the canvas.
// Sizes are in px because the app's root font is 13px (see index.css).

const NAV = [
  { name: "Home", href: "/dashboard", icon: House, exact: true },
  { name: "Proposals", href: "/proposals", icon: FileSignature },
  { name: "Projects", href: "/projects", icon: Briefcase },
  { name: "Clients", href: "/clients", icon: Users },
  { name: "Invoices", href: "/invoices", icon: FileText },
  { name: "Expenses", href: "/expenses", icon: Receipt },
];

// Pages not yet moved to the dark design keep their light sheet.
const LIGHT_PAGES = ["/notifications", "/settings"];

function isActive(item, pathname) {
  if (item.exact) return pathname === item.href;
  return [item.href, ...(item.also || [])].some((href) => pathname === href || pathname.startsWith(`${href}/`));
}

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night-950";

const isMac = typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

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

// The joined tab's curved corners: a quarter circle cut from a canvas-coloured square.
const JOIN_CORNERS =
  "relative before:pointer-events-none before:absolute before:-right-[12px] before:-top-[16px] before:h-[16px] before:w-[16px] before:bg-[radial-gradient(circle_at_0_0,transparent_15.5px,rgb(var(--canvas))_16px)] before:content-[''] after:pointer-events-none after:absolute after:-bottom-[16px] after:-right-[12px] after:h-[16px] after:w-[16px] after:bg-[radial-gradient(circle_at_0_100%,transparent_15.5px,rgb(var(--canvas))_16px)] after:content-['']";

function NavItem({ item, collapsed, active, joined, onNavigate }) {
  const Icon = item.icon;
  const join = active && joined;
  return (
    <li className={clsx(join && JOIN_CORNERS)}>
      <Link
        to={item.href}
        onClick={onNavigate}
        title={collapsed ? item.name : undefined}
        aria-current={active ? "page" : undefined}
        className={clsx(
          "group relative flex h-[42px] items-center text-[14px] font-medium transition-colors duration-150",
          collapsed ? "justify-center" : "gap-[12px] px-[12px]",
          join
            ? clsx("-mr-[12px] rounded-l-[12px] bg-canvas text-night-50", collapsed && "pr-[12px]")
            : clsx(
                "rounded-[12px]",
                active ? "bg-fg/[0.07] text-night-50" : "text-night-300 hover:bg-fg/[0.04] hover:text-night-50",
              ),
          focusRing,
        )}
      >
        <Icon
          aria-hidden="true"
          className={clsx(
            "h-[18px] w-[18px] shrink-0 transition-colors",
            active ? "text-accent" : "text-night-400 group-hover:text-night-50",
          )}
        />
        {!collapsed && <span className="truncate">{item.name}</span>}
      </Link>
    </li>
  );
}

function SidebarContent({ collapsed = false, joined = false, onToggle, onNavigate, onCreate }) {
  const location = useLocation();

  return (
    <div className="flex h-full flex-col bg-night-950 font-brand">
      <div
        className={clsx(
          "flex h-[60px] shrink-0 items-center",
          collapsed ? "justify-center px-[12px]" : "justify-between pl-[20px] pr-[14px]",
        )}
      >
        <Link
          to="/dashboard"
          onClick={onNavigate}
          aria-label="Gero home"
          className={clsx(
            "flex items-center gap-[10px] rounded-[8px] text-[19px] font-semibold tracking-[-0.03em] text-night-50",
            focusRing,
          )}
        >
          <LogoMark className="h-[30px] w-[30px]" />
          {!collapsed && "Gero"}
        </Link>
        {onToggle && !collapsed && (
          <button
            type="button"
            onClick={onToggle}
            className={clsx(
              "grid h-[32px] w-[32px] place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-fg/[0.05] hover:text-night-50",
              focusRing,
            )}
          >
            <PanelLeftClose className="h-[17px] w-[17px]" aria-hidden="true" />
            <span className="sr-only">Collapse sidebar</span>
          </button>
        )}
      </div>

      <nav aria-label="Main" className="flex flex-1 flex-col overflow-y-auto px-[12px] pb-[16px] pt-[10px]">
        {onToggle && collapsed && (
          <button
            type="button"
            onClick={onToggle}
            title="Expand sidebar"
            className={clsx(
              "mb-[8px] grid h-[40px] w-full place-items-center rounded-[10px] text-night-400 transition-colors hover:bg-fg/[0.04] hover:text-night-50",
              focusRing,
            )}
          >
            <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="sr-only">Expand sidebar</span>
          </button>
        )}

        <NewMenu collapsed={collapsed} onCreate={onCreate} />

        <ul role="list" className="mt-[22px] space-y-[4px]">
          {NAV.map((item) => (
            <NavItem
              key={item.href}
              item={item}
              collapsed={collapsed}
              joined={joined}
              active={isActive(item, location.pathname)}
              onNavigate={onNavigate}
            />
          ))}
        </ul>
      </nav>
    </div>
  );
}

// "Search or jump to": a wide pill on large screens, an icon on phones.
function SearchButton({ onOpen, compact = false }) {
  if (!compact) {
    return (
      <button
        type="button"
        onClick={onOpen}
        className={clsx(
          "hidden h-[38px] w-[320px] items-center gap-[10px] rounded-full bg-fg/[0.04] pl-[14px] pr-[8px] text-[13.5px] text-night-400 shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] transition-colors hover:bg-fg/[0.07] hover:text-night-300 lg:flex",
          focusRing,
        )}
      >
        <Search className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
        <span className="flex-1 text-left">Search or jump to…</span>
        <kbd className="rounded-[6px] border border-fg/[0.1] px-[6px] py-[1px] font-brand-mono text-[11px] text-night-400">
          {isMac ? "⌘K" : "Ctrl K"}
        </kbd>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onOpen}
      className={clsx(
        "grid h-[38px] w-[38px] place-items-center rounded-full text-night-300 transition-colors hover:bg-fg/[0.06] hover:text-night-50 lg:hidden",
        focusRing,
      )}
    >
      <Search className="h-[18px] w-[18px]" aria-hidden="true" />
      <span className="sr-only">Search</span>
    </button>
  );
}

// The signed-in person, top right: who you are and the account actions.
function ProfileMenu() {
  const { user, logout } = useAuthStore();
  const name = [user?.first_name, user?.last_name].filter(Boolean).join(" ") || user?.email?.split("@")[0] || "You";
  return (
    <Menu as="div" className="relative">
      <MenuButton
        className={clsx(
          "grid h-[36px] w-[36px] place-items-center rounded-full bg-[linear-gradient(140deg,#8fb6ff,#2f55d8)] text-[12.5px] font-semibold text-white ring-2 ring-transparent transition-shadow hover:ring-fg/20 data-[open]:ring-fg/30",
          focusRing,
        )}
      >
        <span aria-hidden="true">{initialsOf(user)}</span>
        <span className="sr-only">Your account</span>
      </MenuButton>
      <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[8px] w-[260px]")}>
        <div className="flex items-center gap-[10px] px-[10px] pb-[10px] pt-[8px]">
          <span
            aria-hidden="true"
            className="grid h-[36px] w-[36px] shrink-0 place-items-center rounded-full bg-[linear-gradient(140deg,#8fb6ff,#2f55d8)] text-[12.5px] font-semibold text-white"
          >
            {initialsOf(user)}
          </span>
          <div className="min-w-0">
            <p className="truncate text-[14px] font-medium leading-[19px] text-night-50">{name}</p>
            <p className="truncate text-[12.5px] leading-[17px] text-night-400">{user?.email}</p>
          </div>
        </div>
        <div className="mx-[6px] mb-[5px] h-px bg-fg/[0.06]" />
        <MenuItem>
          <Link to="/settings" className={menuItemClass}>
            <Settings className="h-[15px] w-[15px]" aria-hidden="true" />
            Settings
          </Link>
        </MenuItem>
        {(user?.is_client || user?.has_client_portal) && (
          <MenuItem>
            <Link to="/portal" className={menuItemClass}>
              <SquareArrowOutUpRight className="h-[15px] w-[15px]" aria-hidden="true" />
              Client portal
            </Link>
          </MenuItem>
        )}
        <div className="mx-[6px] my-[5px] h-px bg-fg/[0.06]" />
        <MenuItem>
          <button type="button" onClick={() => logout()} className={menuItemClass}>
            <LogOut className="h-[15px] w-[15px]" aria-hidden="true" />
            Sign out
          </button>
        </MenuItem>
      </MenuItems>
    </Menu>
  );
}

const COLLAPSE_KEY = "gero.sidebarCollapsed";

export default function DashboardLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const [collapsed, setCollapsed] = useState(() => {
    try {
      return localStorage.getItem(COLLAPSE_KEY) === "1";
    } catch {
      return false;
    }
  });
  const location = useLocation();
  const { create, dialogs } = useCreate();

  // Connect to real-time notification WebSocket
  useNotificationWebSocket();
  // Light or dark, as chosen in the avatar menu (or as the device is set).
  useApplyTheme();

  useEffect(() => {
    try {
      localStorage.setItem(COLLAPSE_KEY, collapsed ? "1" : "0");
    } catch {
      // Private mode: the choice just won't be remembered.
    }
  }, [collapsed]);

  // Ctrl/⌘ K opens search from anywhere.
  useEffect(() => {
    const onKey = (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearching((open) => !open);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const light = LIGHT_PAGES.some((prefix) => location.pathname.startsWith(prefix));

  return (
    <div className="flex h-screen overflow-hidden bg-night-950 font-sans">
      {/* Mobile sidebar */}
      <Dialog open={sidebarOpen} onClose={setSidebarOpen} className="relative z-50 lg:hidden">
        <div className="fixed inset-0 bg-[rgb(var(--backdrop))] backdrop-blur-sm" aria-hidden="true" />
        <div className="fixed inset-0 flex">
          <DialogPanel className="relative flex w-full max-w-[300px] flex-1">
            <button
              type="button"
              className="absolute right-[-52px] top-[12px] grid h-[40px] w-[40px] place-items-center rounded-full bg-fg/10 text-white"
              onClick={() => setSidebarOpen(false)}
            >
              <span className="sr-only">Close menu</span>
              <X className="h-[20px] w-[20px]" aria-hidden="true" />
            </button>
            <div className="w-full">
              <SidebarContent
                onNavigate={() => setSidebarOpen(false)}
                onCreate={(kind) => {
                  setSidebarOpen(false);
                  create(kind);
                }}
              />
            </div>
          </DialogPanel>
        </div>
      </Dialog>

      {/* Desktop sidebar */}
      <aside
        className={clsx(
          "hidden transition-[width] duration-300 ease-out lg:fixed lg:inset-y-0 lg:z-40 lg:block",
          collapsed ? "lg:w-[76px]" : "lg:w-[248px]",
        )}
      >
        <SidebarContent
          collapsed={collapsed}
          joined={!light}
          onToggle={() => setCollapsed((value) => !value)}
          onCreate={create}
        />
      </aside>

      <div
        className={clsx(
          "flex min-w-0 flex-1 flex-col transition-[padding] duration-300 ease-out",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[248px]",
        )}
      >
        <header className="flex h-[60px] shrink-0 items-center justify-between gap-[12px] px-[12px] font-brand sm:px-[20px] lg:pl-0 lg:pr-[10px]">
          <div className="flex min-w-0 items-center gap-[10px]">
            <button
              type="button"
              className={clsx(
                "grid h-[40px] w-[40px] place-items-center rounded-[10px] text-night-300 hover:bg-fg/[0.05] hover:text-night-50 lg:hidden",
                focusRing,
              )}
              onClick={() => setSidebarOpen(true)}
            >
              <span className="sr-only">Open menu</span>
              <MenuIcon className="h-[20px] w-[20px]" aria-hidden="true" />
            </button>
            <Link to="/dashboard" aria-label="Gero home" className={clsx("rounded-[8px] lg:hidden", focusRing)}>
              <LogoMark className="h-[28px] w-[28px]" />
            </Link>
            <SearchButton onOpen={() => setSearching(true)} />
          </div>
          <div className="flex items-center gap-[6px] sm:gap-[10px]">
            <SearchButton compact onOpen={() => setSearching(true)} />
            <ThemeMenu />
            <NotificationDropdown align="right" />
            <ProfileMenu />
          </div>
        </header>

        {/* The canvas: lifted off the frame by light and shadow, not lines. */}
        <main
          className={clsx(
            "relative min-h-0 flex-1 overflow-hidden rounded-t-[20px] lg:mb-[10px] lg:mr-[10px] lg:rounded-[24px]",
            light
              ? "bg-[#ECF0F1]"
              : "bg-canvas bg-[radial-gradient(1100px_340px_at_28%_-140px,rgba(97,153,246,0.075),transparent_70%)] shadow-[inset_0_1px_0_rgba(255,255,255,0.08),0_40px_90px_-40px_rgba(0,0,0,1)]",
          )}
        >
          <Outlet />
        </main>
      </div>

      <CommandPalette
        open={searching}
        onClose={() => setSearching(false)}
        onCreate={(kind) => {
          setSearching(false);
          create(kind);
        }}
      />
      {dialogs}
    </div>
  );
}
