import { useState } from "react";
import { Link } from "react-router-dom";
import { clsx } from "clsx";
import {
  ArrowRight,
  Briefcase,
  Brush,
  Camera,
  Clapperboard,
  Code,
  CreditCard,
  Feather,
  Landmark,
  Languages,
  Megaphone,
  Menu,
  PenTool,
  Ruler,
  Smartphone,
  X,
} from "lucide-react";
import { useAuthStore } from "../../store/authStore";
import { useApplyTheme } from "../../store/themeStore";
import ThemeMenu from "../../components/shared/ThemeMenu";
import { motion } from "framer-motion";
import {
  AppNotification,
  Eyebrow,
  Logo,
  PageTransition,
  PillLink,
  Reveal,
  RevealGroup,
  RevealItem,
  focusRing,
  stageGrid,
  stagePanel,
  useBrandPage,
} from "../../components/brand";
import HeroVisual from "./components/HeroVisual";
import FeatureBento from "./components/FeatureBento";
import HowItWorks from "./components/HowItWorks";

const NAV_LINKS = [
  { label: "Features", href: "#features" },
  { label: "How it works", href: "#how-it-works" },
];

const PAY_METHODS = [
  { icon: Smartphone, label: "Mobile money" },
  { icon: CreditCard, label: "Card" },
  { icon: Landmark, label: "Bank" },
];

const STATS = [
  { value: "3", label: "ways your clients can pay you" },
  { value: "6", label: "AI steps from a client's brief to a contract" },
  { value: "1", label: "workspace for clients, projects, time and invoices" },
];

// Who it's for, shown as a slow scrolling band under the hero.
const ROLES = [
  { icon: PenTool, label: "Designers" },
  { icon: Code, label: "Developers" },
  { icon: Feather, label: "Writers" },
  { icon: Camera, label: "Photographers" },
  { icon: Clapperboard, label: "Video editors" },
  { icon: Briefcase, label: "Consultants" },
  { icon: Megaphone, label: "Marketers" },
  { icon: Brush, label: "Illustrators" },
  { icon: Ruler, label: "Architects" },
  { icon: Languages, label: "Translators" },
];

// Full width with side padding, capped at 1440px on large screens.
const container = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-12";
const h2Class = "text-balance text-[36px] font-semibold leading-[1.05] tracking-[-0.04em] text-night-50 md:text-[52px]";

export default function LandingPage() {
  useBrandPage();
  // Light or dark, as the device is set (or as chosen in the header).
  useApplyTheme({ light: "#f3f3f7", dark: "#0a0a13" });
  const { isAuthenticated } = useAuthStore();

  return (
    // overflow-x-clip (not hidden) so the sticky header keeps working.
    <PageTransition className="relative min-h-screen overflow-x-clip bg-night-900 font-brand text-night-50 antialiased selection:bg-accent/30 selection:text-night-50">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[900px] bg-[radial-gradient(ellipse_at_top,rgba(97,153,246,0.16)_0%,transparent_60%)]"
      />

      <SiteHeader isAuthenticated={isAuthenticated} />

      <main className="relative">
        {/* Hero: one lit stage with the pitch on the left and the phones on the right. */}
        <section className={clsx(container, "pt-4 sm:pt-6")}>
          <div className={clsx("relative overflow-hidden rounded-[32px] sm:rounded-[44px]", stagePanel)}>
            <div aria-hidden="true" className={clsx("pointer-events-none absolute inset-0", stageGrid)} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-[#0b1550]/70 to-transparent"
            />

            <div className="relative grid lg:min-h-[700px] lg:grid-cols-[1.08fr_1fr] xl:min-h-[740px]">
              <RevealGroup
                immediate
                delay={0.1}
                stagger={0.1}
                className="relative z-10 flex flex-col justify-center px-6 pt-14 sm:px-12 sm:pt-20 lg:py-20 lg:pl-16 lg:pr-4 xl:pl-20"
              >
                <RevealItem>
                  <span className="inline-flex items-center gap-2.5 rounded-full border border-fg/20 bg-fg/10 py-1.5 pl-1.5 pr-4 text-[13px] font-medium text-fg/90 backdrop-blur-md">
                    <span className="rounded-full bg-white px-2.5 py-0.5 text-[12px] font-semibold text-[#1d3bb3]">AI</span>
                    Turn a client's brief into a priced proposal
                  </span>
                </RevealItem>
                <h1 className="mt-7 text-[44px] font-semibold leading-[1.02] tracking-[-0.05em] text-night-50 sm:text-[58px] lg:text-[48px] xl:text-[64px]">
                  <RevealItem as="span" className="block">
                    Run your freelance business.
                  </RevealItem>
                  <RevealItem as="span" className="block text-fg/60">
                    Get paid without the chase.
                  </RevealItem>
                </h1>
                <RevealItem as="p" className="mt-6 max-w-md text-[17px] leading-[1.6] text-fg/80 md:text-[18px]">
                  Clients, projects, time and invoices in one workspace, built for the way freelancers work.
                </RevealItem>

                <RevealItem className="mt-9 flex flex-wrap gap-3">
                  {isAuthenticated ? (
                    <PillLink to="/dashboard" variant="inverse">
                      Go to dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </PillLink>
                  ) : (
                    <PillLink to="/register" variant="inverse">
                      Start free <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </PillLink>
                  )}
                  <PillLink href="#how-it-works" variant="glass">
                    See how it works
                  </PillLink>
                </RevealItem>

                <RevealItem className="mt-10 flex flex-wrap items-center gap-x-3 gap-y-2">
                  <span className="text-[13px] text-fg/70">Your clients pay by</span>
                  <ul className="flex flex-wrap gap-2">
                    {PAY_METHODS.map(({ icon: Icon, label }) => (
                      <li
                        key={label}
                        className="flex items-center gap-1.5 rounded-full border border-fg/15 bg-fg/10 px-3 py-1.5 text-[13px] font-medium text-night-50 backdrop-blur-md"
                      >
                        <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                        {label}
                      </li>
                    ))}
                  </ul>
                </RevealItem>
              </RevealGroup>

              <Reveal immediate delay={0.05} y={0} className="relative h-[440px] sm:h-[600px] lg:h-auto">
                <HeroVisual />
              </Reveal>
            </div>
          </div>

          <RevealGroup
            as="ul"
            className="mt-4 grid grid-cols-1 gap-px overflow-hidden rounded-[28px] border border-night-600/50 bg-night-600/50 sm:grid-cols-3"
          >
            {STATS.map(({ value, label }) => (
              <RevealItem as="li" key={label} y={12} className="flex items-center gap-5 bg-night-900 px-7 py-6 sm:px-8 sm:py-7">
                <span className="text-[48px] font-semibold leading-none tracking-[-0.05em] text-night-50">{value}</span>
                <span className="max-w-[190px] text-[14px] leading-[1.45] text-night-400">{label}</span>
              </RevealItem>
            ))}
          </RevealGroup>
        </section>

        {/* Who it's for */}
        <section aria-labelledby="roles-heading" className="pt-20 md:pt-24">
          <p id="roles-heading" className="px-5 text-center text-[14px] text-night-400">
            Made for people who work for themselves
          </p>
          <RolesBand />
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

        {/* Closing call to action: a lit stage with the notifications Gero sends. */}
        <section className={clsx(container, "py-24 md:py-32")}>
          <Reveal className={clsx("relative overflow-hidden rounded-[32px] sm:rounded-[44px]", stagePanel)}>
            <div aria-hidden="true" className={clsx("pointer-events-none absolute inset-0", stageGrid)} />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-[#0b1550]/70 to-transparent"
            />
            <div className="relative grid grid-cols-[minmax(0,1fr)] items-center gap-14 px-6 py-16 sm:px-12 md:py-20 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)] lg:gap-10 lg:px-16 lg:py-24">
              <div>
                <h2 className="max-w-xl text-balance text-[40px] font-semibold leading-[1.02] tracking-[-0.045em] text-night-50 md:text-[60px]">
                  Start running your business on Gero.
                </h2>
                <p className="mt-6 max-w-md text-[17px] leading-[1.6] text-fg/75">
                  Bring your next client in, and let Gero keep track of the work and the money.
                </p>
                <div className="mt-10 flex flex-wrap items-center gap-3">
                  <PillLink to={isAuthenticated ? "/dashboard" : "/register"} variant="inverse" size="lg">
                    {isAuthenticated ? "Go to dashboard" : "Create your free account"}
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </PillLink>
                  {!isAuthenticated && (
                    <PillLink to="/login" variant="glass" size="lg">
                      Sign in
                    </PillLink>
                  )}
                </div>
              </div>
              <NotificationStack />
            </div>
          </Reveal>
        </section>
      </main>

      <footer className="relative border-t border-night-600/40 bg-night-950">
        <div className={clsx(container, "grid gap-12 py-16 md:grid-cols-[1.4fr_1fr_1fr] md:py-20")}>
          <div>
            <Logo />
            <p className="mt-5 max-w-xs text-[15px] leading-[1.6] text-night-400">
              Clients, projects, time and invoices for people who work for themselves.
            </p>
          </div>
          <nav aria-labelledby="footer-product">
            <p id="footer-product" className="font-brand-mono text-[12px] uppercase tracking-[0.12em] text-night-400">
              Product
            </p>
            <ul className="mt-5 space-y-3 text-[15px]">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <a href={link.href} className={clsx("rounded text-night-300 transition-colors hover:text-night-50", focusRing)}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <nav aria-labelledby="footer-account">
            <p id="footer-account" className="font-brand-mono text-[12px] uppercase tracking-[0.12em] text-night-400">
              Account
            </p>
            <ul className="mt-5 space-y-3 text-[15px]">
              {isAuthenticated ? (
                <li>
                  <Link to="/dashboard" className={clsx("rounded text-night-300 transition-colors hover:text-night-50", focusRing)}>
                    Go to dashboard
                  </Link>
                </li>
              ) : (
                <>
                  <li>
                    <Link to="/register" className={clsx("rounded text-night-300 transition-colors hover:text-night-50", focusRing)}>
                      Create an account
                    </Link>
                  </li>
                  <li>
                    <Link to="/login" className={clsx("rounded text-night-300 transition-colors hover:text-night-50", focusRing)}>
                      Sign in
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </nav>
        </div>
        <div className="border-t border-night-600/40">
          <div
            className={clsx(
              container,
              "flex flex-col gap-2 py-6 text-[13px] text-night-400 sm:flex-row sm:items-center sm:justify-between",
            )}
          >
            <span>© {new Date().getFullYear()} Gero</span>
            <span>Made for freelancers</span>
          </div>
        </div>
      </footer>
    </PageTransition>
  );
}

// Notifications as Gero sends them (wording from backend/notifications),
// arriving one after another the first time the section comes into view.
const CTA_NOTES = [
  {
    title: "Payment received",
    time: "now",
    text: "Received GH₵ 4,200.00 from Harbour Coffee for invoice #INV-0043 (Paid in full).",
  },
  {
    title: "Follow-up due for Bloom Bakery",
    time: "1h ago",
    text: "You have a scheduled follow-up for client Bloom Bakery that is now overdue.",
  },
  { title: "Budget nearing its limit", time: "Yesterday", text: "Your Workspace budget is 86% used. You have 140.00 remaining." },
];

function NotificationStack() {
  return (
    <motion.ul
      initial="hidden"
      whileInView="shown"
      viewport={{ once: true, amount: 0.4 }}
      transition={{ staggerChildren: 0.18, delayChildren: 0.2 }}
      aria-label="Notifications from Gero"
      className="mx-auto flex w-full max-w-[420px] flex-col gap-3 lg:mr-2 xl:mr-8"
    >
      {CTA_NOTES.map((note, i) => (
        <motion.li
          key={note.title}
          variants={{ hidden: { opacity: 0, y: 18, scale: 0.96 }, shown: { opacity: 1, y: 0, scale: 1 } }}
          transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
        >
          {/* Offsets on an inner div: framer-motion owns the item's transform and opacity. */}
          <div className={clsx(i === 1 && "sm:translate-x-6", i === 2 && "opacity-90 sm:-translate-x-3")}>
            <AppNotification title={note.title} time={note.time} size="lg" className="mx-auto">
              {note.text}
            </AppNotification>
          </div>
        </motion.li>
      ))}
    </motion.ul>
  );
}

// Freelance roles scrolling past. The list is drawn twice so the loop is
// seamless; the copy is hidden from screen readers. Stops for reduced motion.
function RolesBand() {
  const row = (hidden) => (
    <ul aria-hidden={hidden || undefined} className="flex shrink-0 items-center gap-3 pr-3">
      {ROLES.map(({ icon: Icon, label }) => (
        <li
          key={label}
          className="flex items-center gap-2.5 whitespace-nowrap rounded-full border border-night-600/70 bg-night-800/60 px-5 py-3 text-[15px] font-medium text-night-300"
        >
          <Icon className="h-4 w-4 text-accent" aria-hidden="true" />
          {label}
        </li>
      ))}
    </ul>
  );
  return (
    <div className="mt-6 overflow-hidden [mask-image:linear-gradient(90deg,transparent,black_12%,black_88%,transparent)]">
      <div className="flex w-max motion-safe:animate-marquee motion-reduce:w-full motion-reduce:flex-wrap motion-reduce:justify-center">
        {row(false)}
        <div className="motion-reduce:hidden">{row(true)}</div>
      </div>
    </div>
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

        <nav aria-label="Main" className="hidden items-center gap-1 rounded-full bg-fg/[0.04] p-1 md:flex">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={clsx(
                "rounded-full px-4 py-2 text-[14px] text-night-300 transition-colors hover:bg-fg/[0.06] hover:text-night-50",
                focusRing,
              )}
            >
              {link.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2 justify-self-end md:flex">
          <ThemeMenu />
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

        <div className="flex items-center gap-1 md:hidden">
          <ThemeMenu />
          <button
            type="button"
            onClick={() => setMenuOpen((open) => !open)}
            aria-expanded={menuOpen}
            aria-controls="mobile-menu"
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={clsx("rounded-full p-2.5 text-night-300 hover:bg-fg/[0.06] hover:text-night-50", focusRing)}
          >
            {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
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
                className="rounded-xl px-3 py-3.5 text-[16px] text-night-300 hover:bg-fg/[0.04] hover:text-night-50"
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
