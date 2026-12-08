// Four steps from a client's first message to money in. On large screens the
// steps scroll past a pinned phone whose screen changes to match the step in
// the middle of the viewport. On smaller screens each step shows its own phone.
// The phone pictures are Blender renders of real Gero screens, all the same size
// and pose, so swapping them reads as the screen changing.
import { useEffect, useState } from "react";
import { clsx } from "clsx";
import { Reveal, heroPanel } from "../../../components/brand";

const STEPS = [
  {
    title: "A client reaches out",
    text: "Paste their message into Gero. It picks out the project, features, timeline and budget.",
    alt: "A new brief from Harbour Coffee in Gero, with the project, features, timeline and budget picked out",
  },
  {
    title: "AI drafts the proposal",
    text: "Six AI steps scope the work, price it by the hour and write the proposal and contract, ready to export.",
    alt: "Gero's AI steps finishing a proposal priced at 12,000 cedis for 64 hours over 8 weeks",
  },
  {
    title: "You do the work",
    text: "The plan becomes a project with tasks. Start the timer and every hour is counted.",
    alt: "The Harbour Coffee project at 62% done, with a timer running on the booking page task",
  },
  {
    title: "You get paid",
    text: "Email the invoice with a pay link. Your client pays by mobile money, card or bank, and Gero marks it paid.",
    alt: "Invoice INV-0044 paid in full: 12,000 cedis from Harbour Coffee by mobile money",
  },
].map((step, i) => ({ ...step, src: `/images/how-it-works/step-${i + 1}.webp` }));

// Size of every render. The phone's centre sits 36.6% across; the rest is shadow.
const RENDER = { width: 974, height: 1663 };
const phoneOffset = "-translate-x-[36.6%]";

export default function HowItWorks() {
  const active = useActiveStep();

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-16 xl:gap-24">
      <ol className="relative space-y-20 lg:space-y-0">
        {/* Progress rail beside the steps (large screens). */}
        <div aria-hidden="true" className="absolute bottom-[calc(26vh+2rem)] left-[19px] top-[calc(26vh-2rem)] hidden w-px bg-night-600 lg:block">
          <div
            className="w-full origin-top bg-accent motion-safe:transition-transform motion-safe:duration-500"
            style={{ height: "100%", transform: `scaleY(${active / (STEPS.length - 1)})` }}
          />
        </div>
        {STEPS.map((step, i) => (
          <Step key={step.title} step={step} index={i} active={active === i} />
        ))}
      </ol>

      {/* Pinned phone (large screens). */}
      <div className="hidden lg:block">
        <div className="sticky top-28">
          <PhoneStage active={active} />
        </div>
      </div>
    </div>
  );
}

// The active step is the last one whose top has passed the middle of the
// viewport. Worked out from the scroll position, so it is right even after a
// jump (an anchor link, or reloading half way down the page).
function useActiveStep() {
  const [active, setActive] = useState(0);
  useEffect(() => {
    let frame = 0;
    const update = () => {
      frame = 0;
      const middle = window.innerHeight / 2;
      let current = 0;
      document.querySelectorAll("[data-how-step]").forEach((el, i) => {
        if (el.getBoundingClientRect().top < middle) current = i;
      });
      setActive(current);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, []);
  return active;
}

function Step({ step, index, active }) {
  return (
    <li data-how-step className="lg:flex lg:min-h-[52vh] lg:items-center">
      <Reveal className="w-full">
        <div className="relative lg:pl-16">
          <span
            className={clsx(
              "relative z-10 flex h-10 w-10 items-center justify-center rounded-full border font-brand-mono text-[13px] transition-colors duration-500 lg:absolute lg:left-0 lg:top-0",
              // Filled on small screens; on large ones only the step on the phone is filled.
              "border-accent bg-accent text-night-950",
              !active && "lg:border-night-500 lg:bg-night-950 lg:text-accent",
            )}
          >
            0{index + 1}
          </span>
          {/* Dim the steps that aren't showing (large screens). */}
          <div
            className={clsx(
              "lg:motion-safe:transition-opacity lg:motion-safe:duration-500",
              active ? "lg:opacity-100" : "lg:opacity-[0.35]",
            )}
          >
            <h3 className="mt-6 text-[28px] font-semibold leading-[1.1] tracking-[-0.035em] text-night-50 md:text-[36px] lg:mt-0 lg:pt-0.5">
              {step.title}
            </h3>
            <p className="mt-4 max-w-md text-[17px] leading-[1.6] text-night-400">{step.text}</p>
          </div>
        </div>

        {/* Smaller screens: each step carries its own phone. */}
        <div className={clsx("relative mt-10 h-[470px] overflow-hidden rounded-[28px] sm:h-[560px] lg:hidden", heroPanel)}>
          <div className={clsx("absolute left-1/2 top-8 w-[290px] sm:w-[350px]", phoneOffset)}>
            <img {...RENDER} src={step.src} alt={step.alt} loading="lazy" decoding="async" className="h-auto w-full" />
          </div>
        </div>
      </Reveal>
    </li>
  );
}

function PhoneStage({ active }) {
  return (
    <div
      role="img"
      aria-label={STEPS[active].alt}
      className={clsx("relative h-[min(640px,calc(100vh-9rem))] min-h-[560px] overflow-hidden rounded-[32px]", heroPanel)}
    >
      <div aria-hidden="true" className="absolute -left-28 top-[40%] h-80 w-80 rounded-full bg-[#0b1650]/60" />
      <div aria-hidden="true" className="absolute -right-16 -top-16 h-64 w-64 rounded-full bg-white/15 blur-2xl" />
      <div className={clsx("absolute left-1/2 top-10 w-[370px]", phoneOffset)}>
        {/* All four stay loaded and cross-fade, so the screen seems to change. */}
        {STEPS.map((step, i) => (
          <img
            key={step.src}
            {...RENDER}
            src={step.src}
            alt=""
            loading="lazy"
            decoding="async"
            className={clsx(
              "h-auto w-full motion-safe:transition-opacity motion-safe:duration-500",
              i > 0 && "absolute inset-0",
              i === active ? "opacity-100" : "opacity-0",
            )}
          />
        ))}
      </div>

      {/* Which step is showing. */}
      <div aria-hidden="true" className="absolute bottom-5 left-1/2 flex -translate-x-1/2 gap-1.5 rounded-full bg-night-950/40 p-2 backdrop-blur-md">
        {STEPS.map((step, i) => (
          <span
            key={step.src}
            className={clsx(
              "h-1.5 rounded-full transition-all duration-500",
              i === active ? "w-6 bg-white" : "w-1.5 bg-white/40",
            )}
          />
        ))}
      </div>
    </div>
  );
}
