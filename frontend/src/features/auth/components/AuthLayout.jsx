// Shared frame for /login and /register (a layout route): blue picture panel on
// the left (desktop), form on the right. The panel stays in place when switching
// between the two pages; its picture cross-fades and the form slides across.
import { Link, useLocation, useOutlet } from "react-router-dom";
import { clsx } from "clsx";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { Logo, easeOut, focusRing, useBrandPage } from "../../../components/brand";
import AuthVisual from "./AuthVisual";
import { useApplyTheme } from "../../../store/themeStore";

const PAGES = {
  "/login": { variant: "signin", prompt: "New to Gero?", label: "Create an account", to: "/register" },
  "/register": { variant: "signup", prompt: "Already have an account?", label: "Sign in", to: "/login" },
};

export function AuthHeading({ title, subtitle }) {
  return (
    <>
      <h1 className="text-[34px] font-semibold leading-[1.1] tracking-[-0.04em] text-night-50 sm:text-[40px]">{title}</h1>
      <p className="mt-3 text-[16px] leading-[1.5] text-night-400">{subtitle}</p>
    </>
  );
}

export default function AuthLayout() {
  useBrandPage();
  useApplyTheme({ light: "#f3f3f7", dark: "#0a0a13" });
  const { pathname } = useLocation();
  // Keep the outgoing page's element so it can animate out after the URL changes.
  const outlet = useOutlet();
  const page = PAGES[pathname] ?? PAGES["/login"];

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen bg-night-900 font-brand text-night-50 antialiased selection:bg-accent/30 selection:text-night-50 lg:grid lg:grid-cols-2">
        <aside className="hidden p-4 lg:block">
          <motion.div
            initial={{ opacity: 0, x: -40 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, ease: easeOut }}
            className="sticky top-4 h-[calc(100vh-2rem)] min-h-[640px]"
          >
            <AuthVisual variant={page.variant} />
          </motion.div>
        </aside>

        <div className="relative flex min-h-screen flex-col overflow-hidden px-6 py-6 sm:px-10 lg:px-16">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(97,153,246,0.12)_0%,transparent_55%)]"
          />

          <header className="relative flex h-12 items-center justify-between gap-4">
            <Logo className="lg:hidden" />
            <p className="ml-auto text-[14px] text-night-400">
              <span className="hidden sm:inline">{page.prompt} </span>
              <Link to={page.to} className={clsx("rounded font-medium text-night-50 transition-colors hover:text-accent", focusRing)}>
                {page.label}
              </Link>
            </p>
          </header>

          <main className="relative flex flex-1 items-center justify-center py-12">
            <AnimatePresence mode="wait">
              <motion.div
                key={pathname}
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -16 }}
                transition={{ duration: 0.4, ease: easeOut }}
                className="w-full max-w-[400px]"
              >
                {outlet}
              </motion.div>
            </AnimatePresence>
          </main>

          <footer className="relative flex items-center justify-between text-[13px] text-night-400">
            <Link to="/" className={clsx("flex items-center gap-1.5 rounded transition-colors hover:text-night-50", focusRing)}>
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" /> Back to home
            </Link>
            <span>© {new Date().getFullYear()} Gero</span>
          </footer>
        </div>
      </div>
    </MotionConfig>
  );
}
