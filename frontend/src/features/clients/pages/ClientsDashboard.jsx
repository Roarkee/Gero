import { useMemo } from "react";
import { Link } from "react-router-dom";
import { format } from "date-fns";
import { CalendarClock, CircleCheck, Plus, TriangleAlert, Users } from "lucide-react";
import { clsx } from "clsx";

import { useClients, useDashboardIntelligence } from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import {
  ClientAvatar,
  DOT,
  GROUPS,
  STAGES,
  budgetText,
  followUpInfo,
  stageOf,
} from "../clientLook";
import {
  Button,
  ButtonLink,
  EmptyState,
  Eyebrow,
  Page,
  PageHeader,
  Panel,
  PanelLink,
  Stat,
  focusRing,
  formatMoney,
  plural,
  toNumber,
} from "@/components/app";

// Bars for counts and amounts: one hue, the number beside it carries the value.
const BAR = "#6199f6";

function NeedsYou({ clients, onLog }) {
  if (!clients.length) {
    return (
      <EmptyState icon={CircleCheck} title="Nobody's waiting on you" className="py-[28px]">
        Late follow-ups, unanswered proposals and quiet clients show up here.
      </EmptyState>
    );
  }
  return (
    <ul className="-mx-[8px] divide-y divide-white/[0.05]">
      {clients.slice(0, 5).map((client) => {
        const due = followUpInfo(client.next_followup_at);
        return (
          <li key={client.id} className="flex items-center gap-[12px] px-[8px] py-[11px]">
            <ClientAvatar name={client.name} size="sm" />
            <div className="min-w-0 flex-1">
              <Link
                to={`/clients/${client.id}`}
                className={clsx("block truncate rounded-[4px] text-[14px] font-medium text-night-50 hover:underline", focusRing)}
              >
                {client.name}
              </Link>
              <p className="mt-[1px] flex items-center gap-[6px] truncate text-[12.5px] text-night-300">
                <TriangleAlert className="h-[12px] w-[12px] shrink-0 text-[#fbb315]" aria-hidden="true" />
                <span className="truncate">
                  {client.attention_reasons
                    .map((r) => (r === "Follow-up overdue" && due ? `Follow-up ${due.label}` : r))
                    .join(" · ")}
                </span>
              </p>
            </div>
            <Button size="sm" variant="secondary" onClick={() => onLog(client)}>
              Log contact
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

function ComingUp({ clients }) {
  if (!clients.length) {
    return (
      <EmptyState icon={CalendarClock} title="No follow-ups planned" className="py-[28px]">
        Set one from a client's page or after you log a call, and it shows up here.
      </EmptyState>
    );
  }
  return (
    <ul className="space-y-[6px]">
      {clients.slice(0, 5).map((client) => {
        const due = followUpInfo(client.next_followup_at);
        return (
          <li key={client.id}>
            <Link
              to={`/clients/${client.id}`}
              className={clsx(
                "-mx-[8px] flex items-center gap-[14px] rounded-[12px] px-[8px] py-[8px] transition-colors hover:bg-white/[0.03]",
                focusRing,
              )}
            >
              <span className="grid h-[44px] w-[44px] shrink-0 place-content-center rounded-[12px] border border-white/[0.07] bg-night-900 text-center">
                <span className="text-[10.5px] font-medium uppercase leading-none tracking-[0.06em] text-night-400">
                  {format(due.date, "EEE")}
                </span>
                <span className="mt-[3px] text-[16px] font-semibold leading-none text-night-50">{format(due.date, "d")}</span>
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[14px] font-medium text-night-50">{client.name}</span>
                <span className="mt-[1px] block truncate text-[12.5px] text-night-400">
                  {due.label} · {stageOf(client.status).label}
                </span>
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

function Pipeline({ counts }) {
  const max = Math.max(1, ...Object.values(counts));
  return (
    <div className="space-y-[18px]">
      {GROUPS.map((group) => (
        <div key={group.id}>
          <Eyebrow>{group.label}</Eyebrow>
          <ul className="mt-[8px] space-y-[2px]">
            {STAGES.filter((s) => s.group === group.id).map((stage) => {
              const n = counts[stage.value] || 0;
              return (
                <li key={stage.value} className="grid grid-cols-[132px_1fr_28px] items-center gap-[12px] py-[4px] text-[13px]">
                  <span className={clsx("flex items-center gap-[8px] truncate", n ? "text-night-50" : "text-night-400")}>
                    <span aria-hidden="true" className="h-[6px] w-[6px] shrink-0 rounded-full" style={{ background: DOT[stage.tone] }} />
                    {stage.label}
                  </span>
                  <span className="h-[6px] overflow-hidden rounded-full bg-white/[0.05]" aria-hidden="true">
                    {n > 0 && <span className="block h-full rounded-full" style={{ width: `${(n / max) * 100}%`, background: BAR }} />}
                  </span>
                  <span className={clsx("text-right tabular-nums", n ? "text-night-50" : "text-night-400")}>{n}</span>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </div>
  );
}

function TopClients({ clients }) {
  const paying = clients.filter((c) => toNumber(c.lifetime_value) > 0);
  if (!paying.length) {
    return (
      <EmptyState icon={Users} title="No payments yet" className="py-[28px]">
        When a client pays an invoice, they rank here by what they've paid you.
      </EmptyState>
    );
  }
  const max = Math.max(...paying.map((c) => toNumber(c.lifetime_value)));
  return (
    <ol className="space-y-[14px]">
      {paying.map((client, i) => (
        <li key={client.id}>
          <div className="flex items-baseline gap-[10px] text-[13.5px]">
            <span className="w-[14px] shrink-0 text-[12px] tabular-nums text-night-400">{i + 1}</span>
            <Link
              to={`/clients/${client.id}`}
              className={clsx("min-w-0 flex-1 truncate rounded-[4px] font-medium text-night-50 hover:underline", focusRing)}
            >
              {client.name}
            </Link>
            <span className="shrink-0 tabular-nums text-night-50">{formatMoney(client.lifetime_value, 0)}</span>
          </div>
          <div className="ml-[24px] mt-[7px] h-[6px] overflow-hidden rounded-full bg-white/[0.05]" aria-hidden="true">
            <div
              className="h-full rounded-full"
              style={{ width: `${(toNumber(client.lifetime_value) / max) * 100}%`, background: BAR }}
            />
          </div>
        </li>
      ))}
    </ol>
  );
}

export default function ClientsDashboard() {
  const { data: clients = [], isLoading, isError, refetch } = useClients();
  const { data: intel } = useDashboardIntelligence();
  const { open, dialogs } = useClientDialogs();

  const view = useMemo(() => {
    const counts = {};
    clients.forEach((c) => {
      counts[c.status] = (counts[c.status] || 0) + 1;
    });
    const inGroup = (group) => clients.filter((c) => stageOf(c.status).group === group);
    const leads = inGroup("leads");
    const current = inGroup("current");
    const lo = leads.reduce((sum, c) => sum + toNumber(c.min_budget || c.max_budget), 0);
    const hi = leads.reduce((sum, c) => sum + toNumber(c.max_budget || c.min_budget), 0);
    const now = new Date();
    const needYou = clients
      .filter((c) => c.attention_required)
      .sort((a, b) => new Date(a.next_followup_at || 8.64e15) - new Date(b.next_followup_at || 8.64e15));
    const comingUp = clients
      .filter((c) => c.next_followup_at && new Date(c.next_followup_at) >= now)
      .sort((a, b) => new Date(a.next_followup_at) - new Date(b.next_followup_at));
    return {
      counts,
      leads,
      current,
      waiting: counts.waiting_on_client || 0,
      leadValue: lo || hi ? budgetText(lo, hi) : null,
      leadsWithBudget: leads.filter((c) => toNumber(c.min_budget) || toNumber(c.max_budget)).length,
      needYou,
      comingUp,
      topClients: [...clients].sort((a, b) => toNumber(b.lifetime_value) - toNumber(a.lifetime_value)).slice(0, 5),
    };
  }, [clients]);

  const paid = intel?.revenue?.total_revenue ?? clients.reduce((sum, c) => sum + toNumber(c.lifetime_value), 0);
  const payingCount = clients.filter((c) => toNumber(c.lifetime_value) > 0).length;

  const summary = [
    plural(clients.length, "client"),
    view.current.length ? `${view.current.length} current` : null,
    view.leads.length ? plural(view.leads.length, "lead") : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const newClient = (
    <Button variant="primary" onClick={() => open("new")}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      New client
    </Button>
  );

  if (isError) {
    return (
      <Page>
        <EmptyState
          icon={TriangleAlert}
          title="Couldn't load your clients"
          action={
            <Button variant="secondary" onClick={() => refetch()}>
              Try again
            </Button>
          }
        >
          Check your connection and try again.
        </EmptyState>
      </Page>
    );
  }

  return (
    <Page>
      <PageHeader
        title="Clients"
        description={isLoading ? "Loading your clients…" : clients.length ? summary : "The people and businesses you work for."}
        actions={newClient}
      />

      {isLoading ? (
        <div className="mt-[28px] grid grid-cols-2 gap-[12px] xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[124px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-white/[0.1]">
          <EmptyState icon={Users} title="No clients yet" action={newClient}>
            Add the people you work for, and the leads you're talking to. Projects and invoices hang off them.
          </EmptyState>
        </div>
      ) : (
        <>
          <div className="mt-[28px] grid grid-cols-2 gap-[12px] xl:grid-cols-4">
            <Stat
              label="Paid to you"
              value={formatMoney(paid, 0)}
              valueClassName="text-[22px] sm:text-[28px]"
              note={payingCount ? `All time, from ${plural(payingCount, "client")}` : "No payments yet"}
            />
            <Stat
              label="Leads"
              value={view.leads.length}
              note={
                view.leadValue
                  ? `Worth ${view.leadValue} by ${view.leadsWithBudget === view.leads.length ? "their" : `${view.leadsWithBudget} of their`} budgets`
                  : "Note a budget to see what they're worth"
              }
            />
            <Stat
              label="Current"
              value={view.current.length}
              note={view.waiting ? `${view.waiting} waiting on the client` : "Clients you're working with"}
            />
            <Stat
              label="Need you"
              value={view.needYou.length}
              valueClassName={view.needYou.length ? "text-[#fcd34d]" : undefined}
              note={view.needYou.length ? "Late follow-ups and quiet clients" : "Nothing waiting on you"}
            />
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
            <Panel
              title="Needs you"
              description="Who to get back to first."
              action={<PanelLink to="/clients/follow-ups">Follow-ups</PanelLink>}
            >
              <NeedsYou clients={view.needYou} onLog={(c) => open("log", c)} />
            </Panel>
            <Panel title="Coming up" description="Follow-ups you've planned.">
              <ComingUp clients={view.comingUp} />
            </Panel>
          </div>

          <div className="mt-[16px] grid gap-[16px] lg:grid-cols-2">
            <Panel title="Pipeline" description="How many clients are at each stage." action={<PanelLink to="/clients/board">Board</PanelLink>}>
              <Pipeline counts={view.counts} />
            </Panel>
            <Panel title="Top clients" description="By what they've paid you." action={<PanelLink to="/clients/list">All clients</PanelLink>}>
              <TopClients clients={view.topClients} />
            </Panel>
          </div>
        </>
      )}

      {dialogs}
    </Page>
  );
}
