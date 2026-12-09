// Feature grid. Every tile is a lit stage that shows the feature: Blender
// renders of real Gero screens and printouts (public/images/features), or a
// close-up of the app's own UI. Copy and numbers match what Gero really does.
import { clsx } from "clsx";
import { Sparkles, Square } from "lucide-react";
import { AppNotification, RevealGroup, RevealItem } from "../../../components/brand";

export default function FeatureBento() {
  return (
    <RevealGroup className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      <Tile
        tone="blue"
        wide
        className="md:col-span-2"
        title="Pipeline"
        caption="Every lead and proposal, and what each one is worth."
        label="A tablet showing Gero's pipeline board: six open deals worth 66,000 cedis across lead, proposal, contract and won, with one deal being dragged to proposal"
        aside={
          <div>
            <p className="text-[40px] font-semibold leading-none tracking-[-0.045em] text-night-50 tabular-nums">GH₵ 66,000</p>
            <p className="mt-2 text-[14px] text-fg/70">in play across 6 open deals</p>
          </div>
        }
      >
        {/* Positions are against the whole tile; the tablet's middle is 41.6% across the render. */}
        <Shot
          {...RENDERS.pipeline}
          className="left-[1%] top-[150px] w-[125%] sm:left-[4%] sm:w-[96%] md:left-[38%] md:top-[70px] md:w-[76%] lg:left-[40%] lg:top-[84px] lg:w-[72%]"
        />
      </Tile>

      <Tile
        tone="night"
        title="Time tracking"
        caption="Start a timer on any task. Every billable hour is counted."
        label="A running timer on the booking page task for Harbour Coffee, and this week's 31.5 tracked hours"
      >
        <TimeTracker />
      </Tile>

      <Tile
        tone="night"
        title="AI proposals"
        caption="From a client's brief to a priced proposal and contract."
        label="A printed proposal for Harbour Coffee's website with online table booking: 64 hours over 8 weeks for 12,000 cedis"
      >
        <Shot {...RENDERS.proposal} className="left-1/2 top-[140px] w-[112%] -translate-x-1/2 sm:w-[100%] md:w-[112%]" />
        <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
          <span className="flex items-center gap-2 whitespace-nowrap rounded-full bg-night-950/75 px-3.5 py-2 text-[12.5px] font-medium text-night-50 shadow-lg ring-1 ring-inset ring-fg/10 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5 text-accent" /> Drafted in six AI steps
          </span>
        </div>
      </Tile>

      <Tile
        tone="blue"
        title="Get paid"
        caption="Clients pay your invoice link by mobile money, card or bank."
        label="A phone showing an invoice for 12,000 cedis that the client can pay in full or in part, by mobile money, card or bank"
      >
        {/* The phone's middle is 33% across the render; the rest is its shadow. */}
        <Shot {...RENDERS.pay} className="left-1/2 top-[150px] w-[340px] -translate-x-[33%] sm:w-[360px]" />
      </Tile>

      <Tile
        tone="night"
        title="Insights"
        caption="Revenue, your top clients and what's still owed."
        label="Revenue of 48,250 cedis this quarter, up 18%, with monthly bars from July to December, a 94% collection rate and Harbour Coffee as the top client"
      >
        <Insights />
      </Tile>

      <Tile
        tone="blue"
        wide
        className="md:col-span-2"
        title="Client portal"
        caption="Clients follow the work, approve proposals, share files and see their invoices."
        label="A laptop showing Harbour Coffee's client portal: the website project at 62% with 18 of 29 tasks done, a paid deposit, a sent invoice and the latest message from the freelancer"
        aside={
          <ul className="flex max-w-[16rem] flex-wrap gap-2">
            {["Progress", "Proposals", "Files", "Messages", "Invoices"].map((item) => (
              <li
                key={item}
                className="rounded-full bg-fg/10 px-3 py-1.5 text-[13px] font-medium text-night-50 ring-1 ring-inset ring-fg/15 backdrop-blur-md"
              >
                {item}
              </li>
            ))}
          </ul>
        }
      >
        {/* The laptop spans 19% to 82% of the render's width; the rest is shadow. */}
        <Shot
          {...RENDERS.portal}
          className="left-[-30%] top-[150px] w-[150%] sm:left-[-14%] sm:w-[120%] md:left-[14%] md:top-[60px] md:w-[100%] lg:left-[16%] lg:top-[50px] lg:w-[102%]"
        />
      </Tile>

      <Tile
        tone="night"
        glow="amber"
        className="md:col-span-2 lg:col-span-1"
        title="Expenses and budgets"
        caption="Keep costs with their receipts. Gero warns you before a budget runs out."
        label="A co-working receipt for 450 cedis next to a phone showing it logged against the Harbour Coffee project, with the workspace budget 86% used"
      >
        <Shot {...RENDERS.expense} className="left-1/2 top-[136px] w-[100%] -translate-x-1/2 md:top-[112px] md:w-[52%] lg:top-[128px] lg:w-[104%]" />
        <div className="absolute bottom-6 left-1/2 z-10 -translate-x-1/2">
          <AppNotification title="Budget nearing its limit" time="2m ago">
            Your Workspace budget is 86% used. You have 140.00 remaining.
          </AppNotification>
        </div>
      </Tile>
    </RevealGroup>
  );
}

// Renders and their pixel sizes (all have transparent backgrounds and soft shadows).
const RENDERS = {
  pipeline: { src: "/images/features/pipeline-tablet.webp", width: 1635, height: 1263 },
  proposal: { src: "/images/features/proposal-paper.webp", width: 1364, height: 1186 },
  pay: { src: "/images/pay-phone.webp", width: 1029, height: 1658 },
  portal: { src: "/images/features/portal-laptop.webp", width: 2082, height: 1243 },
  expense: { src: "/images/features/expense-flatlay.webp", width: 1277, height: 1202 },
};

const TONES = {
  // Deep brand blue with a soft light, for the renders of devices. Dark in both themes.
  blue: "theme-dark border-fg/10 bg-[radial-gradient(60%_55%_at_72%_38%,rgba(170,200,255,0.42)_0%,rgba(170,200,255,0)_70%),linear-gradient(160deg,#3463e6_0%,#2243c2_42%,#142b88_74%,#0b1550_100%)]",
  night: "border-night-600/60 bg-night-800",
};
const GLOWS = {
  blue: "bg-[radial-gradient(75%_55%_at_50%_38%,rgba(97,153,246,0.24)_0%,rgba(97,153,246,0)_70%)]",
  amber: "bg-[radial-gradient(75%_55%_at_50%_40%,rgba(251,191,36,0.16)_0%,rgba(251,191,36,0)_70%)]",
};

function Tile({ tone, glow = "blue", wide, title, caption, label, aside, className, children }) {
  const blue = tone === "blue";
  return (
    <RevealItem
      as="article"
      className={clsx(
        "group relative isolate min-h-[500px] overflow-hidden rounded-[28px] border sm:min-h-[540px]",
        wide && "md:min-h-[500px] lg:min-h-[540px]",
        TONES[tone],
        className,
      )}
    >
      {/* Light and a faint grid behind the picture. */}
      <div aria-hidden="true" className={clsx("absolute inset-0 -z-10", !blue && GLOWS[glow])} />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-[linear-gradient(rgba(255,255,255,0.06)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.06)_1px,transparent_1px)] bg-[size:44px_44px] [mask-image:radial-gradient(60%_55%_at_50%_45%,black,transparent)]"
      />

      <div className={clsx("relative z-10 p-7 sm:p-8", wide ? "md:max-w-[19rem] lg:max-w-[20rem]" : "max-w-[24rem]")}>
        <h3 className="text-[21px] font-semibold tracking-[-0.025em] text-night-50">{title}</h3>
        <p className={clsx("mt-2 text-[15px] leading-[1.55]", blue ? "text-fg/75" : "text-night-300")}>{caption}</p>
      </div>
      {/* The picture is placed against the whole tile, under the text. */}
      <div role="img" aria-label={label} className="absolute inset-0">
        {children}
      </div>
      {aside && <div className="absolute bottom-8 left-8 z-10 hidden md:block">{aside}</div>}
    </RevealItem>
  );
}

// A render placed inside its tile; it lifts a little when the tile is hovered.
function Shot({ src, width, height, className }) {
  return (
    <div className={clsx("pointer-events-none absolute", className)}>
      <img
        src={src}
        width={width}
        height={height}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        className="h-auto w-full select-none transition-transform duration-700 ease-out group-hover:-translate-y-2 motion-reduce:transition-none"
      />
    </div>
  );
}

// The timer as it looks in Gero while it runs, over a week of tracked hours.
// 31.5 h at the project's GH₵ 187.50 an hour is GH₵ 5,906.25.
const WEEK = [
  { day: "Mon", hours: 6.5 },
  { day: "Tue", hours: 7.5 },
  { day: "Wed", hours: 5 },
  { day: "Thu", hours: 8 },
  { day: "Fri", hours: 4.5, today: true },
];

function TimeTracker() {
  return (
    <div className="absolute inset-x-5 bottom-5 top-[150px] flex flex-col justify-end gap-3 sm:inset-x-8 sm:bottom-8">
      <div className="rounded-[22px] border border-fg/10 bg-night-900/80 p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur">
        <div className="flex items-center gap-2 text-[12px] font-medium">
          <span className="flex items-center gap-1.5 rounded-full bg-emerald-400/10 px-2.5 py-1 text-emerald-400">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" /> Running
          </span>
          <span className="rounded-full bg-fg/[0.06] px-2.5 py-1 text-night-300">Billable</span>
        </div>
        <p className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-night-50">Booking page</p>
        <p className="mt-0.5 truncate text-[13px] text-night-400">Harbour Coffee · Website with online table booking</p>
        <div className="mt-4 flex items-end justify-between gap-3">
          <p className="font-brand-mono text-[40px] font-medium leading-none tracking-[-0.04em] text-night-50 tabular-nums">02:14:52</p>
          <span className="flex h-11 items-center gap-2 rounded-full bg-night-50 px-4 text-[13px] font-semibold text-night-900">
            <Square className="h-3 w-3" fill="currentColor" /> Stop
          </span>
        </div>
      </div>

      <div className="rounded-[22px] border border-fg/[0.07] bg-night-900/60 p-5">
        <div className="flex items-baseline justify-between text-[13px]">
          <span className="text-night-300">
            This week <span className="font-semibold text-night-50">31.5 h</span>
          </span>
          <span className="font-brand-mono text-[12px] text-night-400">GH₵ 5,906.25</span>
        </div>
        <div className="mt-4 flex h-[72px] items-end gap-2.5">
          {WEEK.map((d) => (
            <div key={d.day} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
              <div
                className={clsx("w-full max-w-[30px] rounded-[8px]", d.today ? "bg-accent" : "bg-fg/[0.12]")}
                style={{ height: `${(d.hours / 8) * 100}%` }}
              />
              <span className={clsx("text-[11px]", d.today ? "text-accent" : "text-night-400")}>{d.day}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// Monthly revenue as Gero's insights report it. Oct + Nov + Dec = 48,250,
// 18% up on Jul + Aug + Sep (40,890).
const MONTHS = [
  { m: "Jul", v: 12300 },
  { m: "Aug", v: 13690 },
  { m: "Sep", v: 14900 },
  { m: "Oct", v: 14100 },
  { m: "Nov", v: 15750 },
  { m: "Dec", v: 18400 },
];
const PEAK = 18400;

function Insights() {
  return (
    <div className="absolute inset-x-5 bottom-5 top-[150px] flex flex-col justify-end gap-3 sm:inset-x-8 sm:bottom-8">
      <div className="rounded-[22px] border border-fg/10 bg-night-900/80 p-5 shadow-[0_30px_60px_-20px_rgba(0,0,0,0.7)] backdrop-blur">
        <p className="text-[13px] text-night-400">Revenue this quarter</p>
        <div className="mt-1.5 flex items-center gap-3">
          <p className="text-[32px] font-semibold leading-none tracking-[-0.04em] text-night-50 tabular-nums">GH₵ 48,250</p>
          <span className="rounded-full bg-emerald-400/10 px-2 py-0.5 text-[12px] font-medium text-emerald-400">+18%</span>
        </div>
        <div className="relative mt-5 flex h-[120px] items-end gap-2.5">
          {MONTHS.map((d, i) => {
            const last = i === MONTHS.length - 1;
            return (
              <div key={d.m} className="relative flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                {last && (
                  <span className="absolute -top-1 whitespace-nowrap rounded-md bg-night-50 px-1.5 py-0.5 font-brand-mono text-[10.5px] font-medium text-night-900">
                    18.4k
                  </span>
                )}
                <div
                  className={clsx(
                    "w-full max-w-[34px] rounded-[8px]",
                    last ? "bg-gradient-to-t from-[#2f55d8] to-accent" : i >= 3 ? "bg-fg/[0.16]" : "bg-fg/[0.08]",
                  )}
                  style={{ height: `${(d.v / PEAK) * 78}%` }}
                />
                <span className={clsx("text-[11px]", last ? "text-night-50" : "text-night-400")}>{d.m}</span>
              </div>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div className="rounded-[20px] border border-fg/[0.07] bg-night-900/60 p-4">
          <p className="text-[12px] text-night-400">Collection rate</p>
          <p className="mt-1 text-[20px] font-semibold tracking-[-0.02em] text-night-50 tabular-nums">94%</p>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-fg/[0.08]">
            <div className="h-full w-[94%] rounded-full bg-emerald-400" />
          </div>
        </div>
        <div className="rounded-[20px] border border-fg/[0.07] bg-night-900/60 p-4">
          <p className="text-[12px] text-night-400">Top client</p>
          <p className="mt-1 truncate text-[15px] font-semibold text-night-50">Harbour Coffee</p>
          <p className="mt-1 text-[12px] text-night-400">31% of revenue</p>
        </div>
      </div>
    </div>
  );
}
