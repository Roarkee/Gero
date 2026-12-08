import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarClock, Plus, Search, TriangleAlert, Users } from "lucide-react";
import { clsx } from "clsx";

import { useClients } from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import {
  ClientAvatar,
  GROUPS,
  HealthPill,
  StagePill,
  companyLine,
  followUpInfo,
  sinceText,
  stageOf,
} from "../clientLook";
import {
  Button,
  EmptyState,
  Page,
  PageHeader,
  Select,
  focusRing,
  formatMoney,
  inputClass,
  plural,
  toNumber,
} from "@/components/app";

const FILTERS = [{ id: "all", label: "All" }, ...GROUPS, { id: "attention", label: "Need you" }];

const SORTS = {
  name: { label: "Name", fn: (a, b) => a.name.localeCompare(b.name) },
  attention: {
    label: "Need you first",
    fn: (a, b) => Number(b.attention_required) - Number(a.attention_required) || a.name.localeCompare(b.name),
  },
  quiet: {
    label: "Longest without contact",
    fn: (a, b) => new Date(a.last_contacted_at || 0) - new Date(b.last_contacted_at || 0),
  },
  paid: { label: "Paid to you", fn: (a, b) => toNumber(b.lifetime_value) - toNumber(a.lifetime_value) },
};

function FollowUpCell({ client }) {
  const due = followUpInfo(client.next_followup_at);
  if (!due) return <span className="text-night-400">—</span>;
  return (
    <span className={clsx("inline-flex items-center gap-[6px]", due.late ? "text-night-50" : "text-night-300")} title={due.full}>
      {due.late ? (
        <TriangleAlert className="h-[13px] w-[13px] text-[#fbb315]" aria-hidden="true" />
      ) : (
        <CalendarClock className="h-[13px] w-[13px] text-night-400" aria-hidden="true" />
      )}
      {due.label}
    </span>
  );
}

function ClientTable({ clients }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-white/[0.06] text-[12px] text-night-400">
            <th scope="col" className="px-[20px] py-[12px] font-medium">Client</th>
            <th scope="col" className="hidden px-[12px] py-[12px] font-medium sm:table-cell">Stage</th>
            <th scope="col" className="hidden px-[12px] py-[12px] font-medium xl:table-cell">Health</th>
            <th scope="col" className="hidden px-[12px] py-[12px] font-medium md:table-cell">Last contact</th>
            <th scope="col" className="hidden px-[12px] py-[12px] font-medium lg:table-cell">Follow-up</th>
            <th scope="col" className="hidden px-[20px] py-[12px] text-right font-medium sm:table-cell">Paid to you</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {clients.map((client) => (
            <tr key={client.id} className="group transition-colors hover:bg-white/[0.025]">
              <td className="px-[16px] py-[12px] sm:px-[20px]">
                <div className="flex items-center gap-[12px]">
                  <ClientAvatar name={client.name} />
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/clients/${client.id}`}
                      className={clsx("flex items-center gap-[7px] rounded-[6px] text-[14.5px] font-medium text-night-50", focusRing)}
                    >
                      <span className="truncate group-hover:underline">{client.name}</span>
                      {client.attention_required && (
                        <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#fbb315]" title={client.attention_reasons?.join(", ")}>
                          <span className="sr-only">, needs you</span>
                        </span>
                      )}
                    </Link>
                    <p className="mt-[2px] truncate text-[12.5px] text-night-400">
                      {/* Phones hide the other columns, so the essentials ride here. */}
                      <span className="sm:hidden">
                        {stageOf(client.status).label} · {sinceText(client.last_contacted_at) === "Never" ? "No contact yet" : `Last contact ${sinceText(client.last_contacted_at).toLowerCase()}`}
                      </span>
                      <span className="hidden sm:inline">{companyLine(client)}</span>
                    </p>
                  </div>
                </div>
              </td>
              <td className="hidden px-[12px] py-[12px] sm:table-cell">
                <StagePill status={client.status} />
              </td>
              <td className="hidden px-[12px] py-[12px] xl:table-cell">
                <HealthPill client={client} />
              </td>
              <td className="hidden px-[12px] py-[12px] text-[13px] text-night-300 md:table-cell">{sinceText(client.last_contacted_at)}</td>
              <td className="hidden px-[12px] py-[12px] text-[13px] lg:table-cell">
                <FollowUpCell client={client} />
              </td>
              <td className="hidden px-[20px] py-[12px] text-right text-[13.5px] tabular-nums sm:table-cell">
                {toNumber(client.lifetime_value) > 0 ? (
                  <span className="text-night-50">{formatMoney(client.lifetime_value, 0)}</span>
                ) : (
                  <span className="text-night-400">—</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function ClientsList() {
  const { data: clients = [], isLoading, isError, refetch } = useClients();
  const { open, dialogs } = useClientDialogs();
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [sort, setSort] = useState("name");

  const counts = useMemo(() => {
    const c = { all: clients.length, attention: 0, leads: 0, current: 0, past: 0 };
    clients.forEach((client) => {
      c[stageOf(client.status).group] += 1;
      if (client.attention_required) c.attention += 1;
    });
    return c;
  }, [clients]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return clients
      .filter((c) => {
        if (filter === "attention" && !c.attention_required) return false;
        if (["leads", "current", "past"].includes(filter) && stageOf(c.status).group !== filter) return false;
        if (!q) return true;
        return [c.name, c.company_name, c.email, c.phone_number].some((v) => (v || "").toLowerCase().includes(q));
      })
      .sort(SORTS[sort].fn);
  }, [clients, search, filter, sort]);

  const newClient = (
    <Button variant="primary" onClick={() => open("new")}>
      <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
      New client
    </Button>
  );

  return (
    <Page>
      <PageHeader
        title="All clients"
        description={isLoading ? "Loading your clients…" : `${plural(clients.length, "client")}, leads included.`}
        actions={newClient}
      />

      <div className="mt-[28px] flex flex-wrap items-center gap-[12px]">
        <div className="relative order-1 min-w-0 flex-1 sm:w-[300px] sm:flex-none">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
          />
          <input
            type="search"
            aria-label="Search clients"
            placeholder="Search name, company, email"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(inputClass, "pl-[36px]")}
          />
        </div>

        <div
          role="group"
          aria-label="Show clients"
          className="order-3 -mx-[2px] flex min-w-0 basis-full gap-[4px] overflow-x-auto px-[2px] [scrollbar-width:none] sm:order-2 sm:flex-1 sm:basis-auto"
        >
          {FILTERS.map((f) => {
            const selected = filter === f.id;
            return (
              <button
                key={f.id}
                type="button"
                aria-pressed={selected}
                onClick={() => setFilter(f.id)}
                className={clsx(
                  "inline-flex h-[36px] shrink-0 items-center gap-[7px] rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                  selected ? "bg-white/[0.09] text-night-50" : "text-night-300 hover:bg-white/[0.04] hover:text-night-50",
                  focusRing,
                )}
              >
                {f.id === "attention" && counts.attention > 0 && (
                  <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full bg-[#fbb315]" />
                )}
                {f.label}
                <span className={clsx("text-[12px] tabular-nums", selected ? "text-night-300" : "text-night-400")}>
                  {counts[f.id] || 0}
                </span>
              </button>
            );
          })}
        </div>

        <Select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="order-2 w-[150px] sm:order-3 sm:w-[200px]">
          {Object.entries(SORTS).map(([id, s]) => (
            <option key={id} value={id}>
              {s.label}
            </option>
          ))}
        </Select>
      </div>

      <div className="mt-[20px]">
        {isError ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState
              icon={TriangleAlert}
              title="Couldn't load your clients"
              action={
                <Button variant="secondary" onClick={() => refetch()}>
                  Try again
                </Button>
              }
            />
          </div>
        ) : isLoading ? (
          <div className="space-y-[8px]">
            {[0, 1, 2, 3, 4].map((i) => (
              <div key={i} className="h-[64px] rounded-[14px] bg-white/[0.04] motion-safe:animate-pulse" />
            ))}
          </div>
        ) : clients.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState icon={Users} title="No clients yet" action={newClient}>
              Add the people you work for, and the leads you're talking to.
            </EmptyState>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState icon={Search} title="Nothing matches">
              {filter === "attention" ? "Nobody's waiting on you right now." : "Try another name, or show all clients."}
            </EmptyState>
          </div>
        ) : (
          <ClientTable clients={visible} />
        )}
      </div>

      {dialogs}
    </Page>
  );
}
