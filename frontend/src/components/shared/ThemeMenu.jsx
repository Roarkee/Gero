import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { Check, Moon, Sun } from "lucide-react";
import { clsx } from "clsx";

import { THEMES, useResolvedTheme, useThemeStore } from "../../store/themeStore";
import { focusRing, menuItemClass, menuPanelClass } from "@/components/app";

// The sun/moon button beside the bell (and in the landing page's header).
// It shows the look you're seeing now; the menu offers Match device, Light, Dark.
export default function ThemeMenu({ className }) {
  const { theme, setTheme } = useThemeStore();
  const resolved = useResolvedTheme();
  const Icon = resolved === "light" ? Sun : Moon;
  const current = THEMES.find((t) => t.value === theme);

  return (
    <Menu as="div" className="relative">
      <MenuButton
        title="Theme"
        className={clsx(
          "grid h-[40px] w-[40px] place-items-center rounded-full text-night-300 transition-colors hover:bg-fg/[0.06] hover:text-night-50 data-[open]:bg-fg/[0.08] data-[open]:text-night-50",
          focusRing,
          className,
        )}
      >
        <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
        <span className="sr-only">Theme: {current?.label}</span>
      </MenuButton>
      <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[8px] w-[200px]")}>
        <p className="px-[10px] pb-[6px] pt-[6px] font-brand-mono text-[11px] uppercase tracking-[0.08em] text-night-400">Theme</p>
        {THEMES.map((t) => {
          const on = theme === t.value;
          return (
            <MenuItem key={t.value}>
              <button
                type="button"
                role="menuitemradio"
                aria-checked={on}
                onClick={() => setTheme(t.value)}
                className={clsx(menuItemClass, on && "text-night-50")}
              >
                <t.icon className="h-[15px] w-[15px]" aria-hidden="true" />
                {t.label}
                {on && <Check className="ml-auto h-[15px] w-[15px] text-accent" aria-hidden="true" />}
              </button>
            </MenuItem>
          );
        })}
      </MenuItems>
    </Menu>
  );
}
