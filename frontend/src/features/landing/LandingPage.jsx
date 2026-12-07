import { useState } from "react";
import { Link } from "react-router-dom";
import { clsx } from "clsx";
import { ArrowRight, Menu, Smartphone, Sparkles, X } from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { motion } from "framer-motion";
import {
  Eyebrow,
  Logo,
  PageTransition,
  PillLink,
  Reveal,
  RevealGroup,
  RevealItem,
  ctaPanel,
  focusRing,
  useBrandPage,
} from "../../components/brand";
import HeroVisual from "./components/HeroVisual";
import FeatureBento from "./components/FeatureBento";
import HowItWorks from "./components/HowItWorks";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
];

const STATS = [
  { icon: Smartphone, value: "3", label: "ways your clients can pay" },
  { icon: Sparkles, value: "6", label: "AI steps from brief to contract" },
];

// Full width with side padding, capped at 1440px on large screens.
const container = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12";
const h2Class =
  "text-balance text-[36px] font-semibold leading-[1.05] tracking-[-0.04em] text-night-50 md:text-[52px]";

export default function LandingPage() {
  useBrandPage();
  const { isAuthenticated } = useAuthStore();

  return (
    // overflow-x-clip (not hidden) so the sticky header keeps working.
    <PageTransition className="relative min-h-screen overflow-x-clip bg-night-900 font-brand text-night-50 antialiased selection:bg-accent/30 selection:text-white">
      <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(ellipse_at_top,rgba(97,153,246,0.16)_0%,transparent_60%)]" />

      <SiteHeader isAuthenticated={isAuthenticated} />

      <main className="relative">
        {/* Hero */}
        <section className={clsx(container, "grid grid-cols-1 items-center gap-14 pb-8 pt-10 md:pt-16 lg:grid-cols-2 lg:gap-20")}>
          <RevealGroup immediate delay={0.1} stagger={0.1} className="lg:order-2">
            <h1 className="text-[44px] font-semibold leading-[1.02] tracking-[-0.045em] sm:text-[56px] lg:text-[60px] xl:text-[68px]">
              <RevealItem as="span" className="block text-night-50">
                Run your freelance business.
              </RevealItem>
              <RevealItem as="span" className="block text-night-400">
                Get paid without the chase.
              </RevealItem>
            </h1>
            <RevealItem as="p" className="mt-6 max-w-md text-[17px] leading-[1.6] text-night-400 md:text-[18px]">
              Clients, projects, time and invoices in one workspace.
            </RevealItem>

            <RevealItem className="mt-9 flex flex-wrap gap-3">
              {isAuthenticated ? (
                <PillLink to="/dashboard">
                  Go to dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </PillLink>
              ) : (
                <>
                  <PillLink to="/register">
                    Start free <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </PillLink>
                  <PillLink to="/login" variant="outline">
                    Sign in
                  </PillLink>
                </>
              )}
            </RevealItem>

            <RevealItem as="ul" className="mt-14 flex max-w-md divide-x divide-night-600">
              {STATS.map(({ icon: Icon, value, label }) => (
                <li key={label} className="flex-1 px-6 first:pl-0 last:pr-0">
                  <Icon className="h-5 w-5 text-accent" aria-hidden="true" />
                  <p className="mt-3 text-[44px] font-semibold leading-none tracking-[-0.04em] text-night-50">{value}</p>
                  <p className="mt-2 text-[13px] leading-[1.4] text-night-400">{label}</p>
                </li>
              ))}
            </RevealItem>
          </RevealGroup>

          <Reveal immediate delay={0.05} y={40} className="lg:order-1">
            <HeroVisual />
          </Reveal>
        </section>

        {/* Features */}
        <section id="features" className="scroll-mt-24">
          <div className={clsx(container, "py-24 md:py-32")}>
            <Reveal className="max-w-2xl">
              <Eyebrow>Features</Eyebrow>
              <h2 className={clsx(h2Class, "mt-5")}>Everything your business runs on.</h2>
            </Reveal>
            <div className="mt-12 md:mt-16">
              <FeatureBento />
            </div>
          </div>
        </section>

        {/* How it works */}
        <section id="how-it-works" className="scroll-mt-24 border-y border-night-600/40 bg-night-950">
          <div className={clsx(container, "py-24 md:py-32")}>
            <Reveal className="max-w-2xl">
              <Eyebrow>How it works</Eyebrow>
              <h2 className={clsx(h2Class, "mt-5")}>From first message to money in.</h2>
            </Reveal>
            <div className="mt-14 md:mt-16">
              <HowItWorks />
            </div>
          </div>
        </section>

        {/* Closing call to action */}
        <section className={clsx(container, "py-24 md:py-32")}>
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 24 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={{ once: true, amount: 0.3 }}
            transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
            className={clsx("relative overflow-hidden rounded-[40px] px-6 py-20 text-center sm:px-12 md:py-28", ctaPanel)}
          >
            <div aria-hidden="true" className="absolute -left-24 -bottom-24 h-80 w-80 rounded-full bg-[#0b1650]/60" />
            <div aria-hidden="true" className="absolute -right-16 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />

            <h2 className="relative mx-auto max-w-3xl text-balance text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] text-white md:text-[64px]">
              Start running your business on Gero.
            </h2>
            <div className="relative mt-10">
              <PillLink to={isAuthenticated ? "/dashboard" : "/register"} variant="inverse" size="lg">
                {isAuthenticated ? "Go to dashboard" : "Create your free account"}
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </PillLink>
            </div>
          </motion.div>
        </section>
      </main>

      <footer className="relative border-t border-night-600/40">
        <div className={clsx(container, "flex flex-col gap-8 py-12 md:flex-row md:items-center md:justify-between")}>
          <div className="flex items-center gap-5">
            <Logo />
            <span className="text-[14px] text-night-400">© {new Date().getFullYear()} Gero</span>
          </div>
          <nav aria-label="Footer" className="flex flex-wrap gap-x-8 gap-y-3 text-[14px] text-night-400">
            {NAV_LINKS.map((link) => (
              <a key={link.href} href={link.href} className={clsx("rounded hover:text-night-50", focusRing)}>
                {link.label}
              </a>
            ))}
            <Link to="/login" className={clsx("rounded hover:text-night-50", focusRing)}>
              Sign in
            </Link>
          </nav>
        </div>
      </footer>
    </PageTransition>
  );
}

// Floating pill-shaped navigation bar.
function SiteHeader({ isAuthenticated }) {
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <motion.header
      initial={{ opacity: 0, y: -16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
      className="sticky top-0 z-40 mx-auto w-full max-w-[1440px] px-4 pt-4 sm:px-8 lg:px-12"
    >
      <div className="grid h-16 grid-cols-[1fr_auto] items-center rounded-full border border-night-600/60 bg-night-900/70 pl-5 pr-2.5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl md:grid-cols-[1fr_auto_1fr]">
        <Logo className="justify-self-start" />

        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-white/[0.04] p-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={clsx(
                "rounded-full px-4 py-2 text-[14px] text-night-300 transition-colors hover:bg-white/[0.06] hover:text-night-50",
                focusRing,
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 justify-self-end md:flex">
          {isAuthenticated ? (
            <PillLink to="/dashboard" size="sm">
              Go to dashboard
            </PillLink>
          ) : (
            <>
              <PillLink to="/login" variant="outline" size="sm">
                Sign in
              </PillLink>
              <PillLink to="/register" size="sm">
                Start free
              </PillLink>
            </>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMenuOpen((open) => !open)}
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          className={clsx("rounded-full p-2.5 text-night-300 hover:bg-white/[0.06] hover:text-night-50 md:hidden", focusRing)}
        >
          {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {menuOpen && (
        <div
          id="mobile-menu"
          className="mt-2 animate-slide-down rounded-3xl border border-night-600/60 bg-night-900/95 p-5 shadow-[0_8px_30px_rgba(0,0,0,0.35)] backdrop-blur-xl md:hidden"
        >
          <nav aria-label="Main" className="flex flex-col">
            {NAV_LINKS.map((link) => (
              <a
                key={link.href}
                href={link.href}
                onClick={() => setMenuOpen(false)}
                className="rounded-xl px-3 py-3.5 text-[16px] text-night-300 hover:bg-white/[0.04] hover:text-night-50"
              >
                {link.label}
              </a>
            ))}
          </nav>
          <div className="mt-4 flex flex-col gap-2.5">
            {isAuthenticated ? (
              <PillLink to="/dashboard">Go to dashboard</PillLink>
            ) : (
              <>
                <PillLink to="/register">Start free</PillLink>
                <PillLink to="/login" variant="outline">
                  Sign in
                </PillLink>
              </>
            )}
          </div>
        </div>
      )}
    </motion.header>
  );
}
