import { useEffect, useLayoutEffect, useState } from "react";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Monitor, Moon, Sun } from "lucide-react";

// The app's look: follow the device (the default), or always light or dark.
export const THEMES = [
  { value: "system", label: "Match device", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

export const useThemeStore = create(
  persist(
    (set) => ({
      theme: "system",
      setTheme: (theme) => set({ theme: THEMES.some((t) => t.value === theme) ? theme : "system" }),
    }),
    { name: "gero.theme" },
  ),
);

const lightQuery = () => (typeof window !== "undefined" ? window.matchMedia("(prefers-color-scheme: light)") : null);

// "light" or "dark": the choice, or the device's setting when it's "system".
export function useResolvedTheme() {
  const theme = useThemeStore((s) => s.theme);
  const [deviceLight, setDeviceLight] = useState(() => !!lightQuery()?.matches);

  useEffect(() => {
    const query = lightQuery();
    if (!query) return undefined;
    const onChange = (e) => setDeviceLight(e.matches);
    query.addEventListener("change", onChange);
    return () => query.removeEventListener("change", onChange);
  }, []);

  if (theme === "light" || theme === "dark") return theme;
  return deviceLight ? "light" : "dark";
}

// Puts a page in the chosen theme while it's on screen, before the first paint.
// Used by the signed-in app, the landing page and sign-in. Pages that don't
// call it (the public client pages for now) stay dark. `bar` is the phone
// browser bar's colour in each theme, to match the page's top edge.
export function useApplyTheme(bar = { light: "#e8e8ef", dark: "#040407" }) {
  const resolved = useResolvedTheme();
  const barColor = bar[resolved];

  useLayoutEffect(() => {
    const html = document.documentElement;
    const meta = document.querySelector('meta[name="theme-color"]');
    const before = meta?.getAttribute("content");
    html.classList.toggle("theme-light", resolved === "light");
    meta?.setAttribute("content", barColor);
    return () => {
      html.classList.remove("theme-light");
      if (meta && before) meta.setAttribute("content", before);
    };
  }, [resolved, barColor]);

  return resolved;
}
