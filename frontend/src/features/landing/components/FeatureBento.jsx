// Feature grid where each tile shows the feature instead of describing it.
import { clsx } from "clsx";
import { Check, CreditCard, Landmark, Pause, Plus, Smartphone, Sparkles } from "lucide-react";
import { RevealGroup, RevealItem } from "../../../components/brand";

export default function FeatureBento() {
  return (
    <RevealGroup className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
      <Tile
        className="md:col-span-2"
        title="Pipeline"
        caption="Every lead and what it's worth."
        label="A pipeline board with deals in lead, proposal, contract and won columns"
      >
        <PipelineBoard />
      </Tile>
      <Tile title="Time tracking" caption="One click to start billing." label="A running timer and a week of logged hours">
        <TimeTracker />
      </Tile>
      <Tile
        title="AI proposals"
        caption="From client brief to priced proposal."
        label="A client's message turned into an AI-drafted proposal with a price"
      >
        <AiDraft />
      </Tile>
      <Tile title="Get paid" caption="Mobile money, card or bank." label="A paid invoice and the three ways to pay">
        <PaidInvoice />
      </Tile>
      <Tile title="Insights" caption="Revenue and cash flow at a glance." label="A revenue chart trending upward">
        <RevenueChart />
      </Tile>
      <Tile
        className="md:col-span-2"
        title="Client portal"
        caption="Clients follow progress and pay invoices themselves."
        label="A client's portal showing project progress, milestones and invoices"
      >
        <ClientPortal />
      </Tile>
      <Tile
        className="md:col-span-2 lg:col-span-1"
        title="Expenses and budgets"
        caption="Know where the money goes."
        label="Budget bars for software, equipment and travel"
      >
        <Budgets />
      </Tile>
    </RevealGroup>
  );
}

function Tile({ title, caption, label, className, children }) {
  return (
    <RevealItem
      as="article"
      whileHover={{ y: -4 }}
      className={clsx(
        "flex flex-col overflow-hidden rounded-[28px] border border-night-600/60 bg-night-800/60 p-6 transition-colors duration-300 hover:border-night-500 sm:p-8",
        className,
      )}
    >
      <h3 className="text-[19px] font-semibold tracking-[-0.02em] text-night-50">{title}</h3>
      <p className="mt-1.5 text-[14px] text-night-400">{caption}</p>
      <div role="img" aria-label={label} className="mt-8 flex flex-1 flex-col justify-center">
        {children}
      </div>
    </RevealItem>
  );
}

const PIPELINE = [
  { name: "Lead", deals: [{ client: "Harbour Coffee", value: "8,500" }, { client: "Bloom Bakery", value: "3,200" }] },
  { name: "Proposal", deals: [{ client: "Lumen Studio", value: "12,000", moving: true }] },
  { name: "Contract", deals: [{ client: "Northpoint Clinic", value: "24,700" }] },
  { name: "Won", deals: [{ client: "Kola Logistics", value: "5,400", won: true }] },
];

function PipelineBoard() {
  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
      {PIPELINE.map((column) => (
        <div key={column.name} className="rounded-2xl bg-night-900/60 p-2.5">
          <div className="flex items-center justify-between px-1.5 pb-2.5 pt-1 text-[11px] text-night-400">
            <span className="font-brand-mono uppercase tracking-[0.08em]">{column.name}</span>
            <span>{column.deals.length}</span>
          </div>
          <div className="space-y-2">
            {column.deals.map((deal) => (
              <div
                key={deal.client}
                className={clsx(
                  "rounded-xl border bg-night-700 p-3 transition-transform",
                  deal.moving ? "-rotate-3 border-accent/60 shadow-xl shadow-accent/20" : "border-night-600",
                )}
              >
                <p className="truncate text-[12px] font-medium text-night-50">{deal.client}</p>
                <p className="mt-1 flex items-center gap-1.5 font-brand-mono text-[11px] tabular-nums text-night-300">
                  {deal.won && <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />}
                  GH₵ {deal.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

const WEEK = [
  { day: "M", hours: 55 },
  { day: "T", hours: 80 },
  { day: "W", hours: 45 },
  { day: "T", hours: 92 },
  { day: "F", hours: 70, today: true },
  { day: "S", hours: 18 },
  { day: "S", hours: 6 },
];

function TimeTracker() {
  return (
    <div>
      <div className="flex items-center gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-accent text-night-900 shadow-lg shadow-accent/30">
          <Pause className="h-5 w-5" fill="currentColor" />
        </span>
        <div>
          <p className="font-brand-mono text-[30px] font-semibold tabular-nums leading-none tracking-tight text-night-50">02:14:52</p>
          <p className="mt-1.5 text-[13px] text-night-400">Website redesign</p>
        </div>
      </div>
      <div className="mt-8 flex h-24 items-end gap-2">
        {WEEK.map((d, i) => (
          <div key={i} className="flex h-full flex-1 flex-col items-center justify-end gap-2">
            <div
              className={clsx("w-full rounded-md", d.today ? "bg-accent" : "bg-night-600")}
              style={{ height: `${d.hours}%` }}
            />
            <span className={clsx("text-[10px]", d.today ? "text-accent" : "text-night-400")}>{d.day}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function AiDraft() {
  return (
    <div className="space-y-3">
      <div className="max-w-[88%] rounded-2xl rounded-bl-md bg-night-700 px-4 py-3 text-[13px] leading-[1.5] text-night-300">
        "We need a new website with online booking before March."
      </div>
      <div className="ml-auto w-[92%] rounded-2xl border border-accent/30 bg-accent/[0.08] p-4">
        <p className="flex items-center gap-1.5 font-brand-mono text-[10px] uppercase tracking-[0.08em] text-accent">
          <Sparkles className="h-3.5 w-3.5" /> Drafted by AI
        </p>
        <p className="mt-2 text-[14px] font-medium text-night-50">Proposal · Lumen Studio</p>
        <div className="mt-3 space-y-1.5">
          <div className="h-1.5 w-full rounded bg-night-600" />
          <div className="h-1.5 w-4/5 rounded bg-night-600" />
        </div>
        <div className="mt-4 flex items-center justify-between text-[12px]">
          <span className="text-night-400">64 hours</span>
          <span className="font-brand-mono font-medium tabular-nums text-night-50">GH₵ 12,000</span>
        </div>
      </div>
    </div>
  );
}

const METHOD_CHIPS = [
  { icon: Smartphone, label: "Mobile money" },
  { icon: CreditCard, label: "Card" },
  { icon: Landmark, label: "Bank" },
];

function PaidInvoice() {
  return (
    <div>
      <div className="relative rounded-2xl bg-white p-5 text-slate-900 shadow-xl shadow-black/30">
        <span className="absolute right-4 top-4 -rotate-[8deg] rounded-md border-2 border-emerald-500 px-2 py-0.5 font-brand-mono text-[12px] font-bold tracking-[0.12em] text-emerald-600">
          PAID
        </span>
        <p className="font-brand-mono text-[10px] uppercase tracking-[0.08em] text-slate-400">INV-0042</p>
        <p className="mt-1 text-[14px] font-semibold">Harbour Coffee</p>
        <p className="mt-4 text-[26px] font-semibold tabular-nums tracking-[-0.02em]">GH₵ 6,000.00</p>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        {METHOD_CHIPS.map(({ icon: Icon, label }) => (
          <span key={label} className="flex items-center gap-1.5 rounded-full border border-night-600 px-3 py-1.5 text-[12px] text-night-300">
            <Icon className="h-3.5 w-3.5" /> {label}
          </span>
        ))}
      </div>
    </div>
  );
}

const CHART_LINE = "M0,86 C30,82 45,62 75,66 C105,70 120,42 150,46 C180,50 195,32 225,28 C255,24 270,14 300,8";

function RevenueChart() {
  return (
    <div>
      <div className="flex items-end justify-between gap-3">
        <p className="text-[28px] font-semibold tabular-nums leading-none tracking-[-0.03em] text-night-50">GH₵ 48,250</p>
        <span className="rounded-full bg-emerald-400/10 px-2.5 py-1 text-[12px] font-medium text-emerald-400">+18%</span>
      </div>
      <p className="mt-2 text-[12px] text-night-400">Revenue this quarter</p>
      <svg viewBox="0 0 300 110" preserveAspectRatio="none" className="mt-5 h-28 w-full">
        <defs>
          <linearGradient id="gero-revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#6199f6" stopOpacity="0.35" />
            <stop offset="1" stopColor="#6199f6" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${CHART_LINE} L300,110 L0,110 Z`} fill="url(#gero-revenue-fill)" />
        <path d={CHART_LINE} fill="none" stroke="#6199f6" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

const MILESTONES = [
  { name: "Design", state: "done" },
  { name: "Build", state: "active" },
  { name: "Launch", state: "todo" },
];

function ClientPortal() {
  return (
    <div className="rounded-2xl border border-night-600 bg-night-900/60 p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-[12px] text-night-400">Lumen Studio · Client portal</p>
          <p className="mt-1 text-[17px] font-semibold tracking-[-0.01em] text-night-50">Website redesign</p>
        </div>
        <span className="flex items-center gap-1.5 rounded-full bg-night-50 px-3.5 py-2 text-[12px] font-semibold text-night-900">
          <Plus className="h-3.5 w-3.5" /> New request
        </span>
      </div>

      <div className="mt-5">
        <div className="flex justify-between text-[12px]">
          <span className="text-night-300">Progress</span>
          <span className="font-brand-mono tabular-nums text-night-50">72%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-night-700">
          <div className="h-full w-[72%] rounded-full bg-gradient-to-r from-accent to-[#8fb6ff]" />
        </div>
      </div>

      <div className="mt-5 grid gap-3 sm:grid-cols-2">
        <div className="space-y-2">
          {MILESTONES.map((m) => (
            <div key={m.name} className="flex items-center gap-3 rounded-xl bg-night-800 px-3.5 py-2.5 text-[13px]">
              <span
                className={clsx(
                  "flex h-5 w-5 items-center justify-center rounded-full",
                  m.state === "done" && "bg-accent text-night-900",
                  m.state === "active" && "border-2 border-accent",
                  m.state === "todo" && "border-2 border-night-600",
                )}
              >
                {m.state === "done" && <Check className="h-3 w-3" strokeWidth={3} />}
              </span>
              <span className={m.state === "todo" ? "text-night-400" : "text-night-50"}>{m.name}</span>
              {m.state === "active" && <span className="ml-auto text-[11px] text-accent">In progress</span>}
            </div>
          ))}
        </div>
        <div className="space-y-2">
          <div className="flex items-center justify-between rounded-xl bg-night-800 px-3.5 py-2.5 text-[13px]">
            <span className="font-brand-mono text-[12px] text-night-300">INV-0042</span>
            <span className="rounded-full bg-emerald-400/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">Paid</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-night-800 px-3.5 py-2.5 text-[13px]">
            <span className="font-brand-mono text-[12px] text-night-300">INV-0043</span>
            <span className="rounded-full bg-night-50 px-3 py-0.5 text-[11px] font-semibold text-night-900">Pay now</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-night-800 px-3.5 py-2.5 text-[13px]">
            <span className="text-night-300">Shared files</span>
            <span className="font-brand-mono text-[12px] text-night-400">14</span>
          </div>
        </div>
      </div>
    </div>
  );
}

const BUDGETS = [
  { name: "Software", used: 62 },
  { name: "Equipment", used: 38 },
  { name: "Travel", used: 91, warn: true },
];

function Budgets() {
  return (
    <div>
      <p className="text-[28px] font-semibold tabular-nums leading-none tracking-[-0.03em] text-night-50">
        GH₵ 3,420 <span className="text-[15px] font-normal text-night-400">of 5,000</span>
      </p>
      <p className="mt-2 text-[12px] text-night-400">Spent this month</p>
      <div className="mt-6 space-y-4">
        {BUDGETS.map((b) => (
          <div key={b.name}>
            <div className="flex justify-between text-[12px]">
              <span className="text-night-300">{b.name}</span>
              <span className={clsx("font-brand-mono tabular-nums", b.warn ? "text-amber-400" : "text-night-400")}>{b.used}%</span>
            </div>
            <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-night-700">
              <div className={clsx("h-full rounded-full", b.warn ? "bg-amber-400" : "bg-accent")} style={{ width: `${b.used}%` }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
