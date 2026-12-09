import { useMemo } from "react";
import { Link } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { CalendarClock, CalendarPlus, CircleCheck, Ellipsis, MessageSquareText, TriangleAlert, UserRound } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useClients, useDismissAttention } from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import { ClientAvatar, StagePill, followUpInfo, sinceText, stageOf } from "../clientLook";
import {
  Button,
  EmptyState,
  Page,
  PageHeader,
  focusRing,
  menuItemClass,
  menuPanelClass,
  plural,
} from "@/components/app";

function Row({ client, kind, dialogs, onHandled }) {
  const due = followUpInfo(client.next_followup_at);
  const last = sinceText(client.last_contacted_at);

  let detail;
  if (kind === "attention") {
    detail = (
      <>
        <span className="flex min-w-0 items-start gap-[6px] text-night-300">
          <TriangleAlert className="mt-[3px] h-[12px] w-[12px] shrink-0 text-warning" aria-hidden="true" />
          <span>
            {client.attention_reasons
              .map((r) => (r === "Follow-up overdue" && due ? `Follow-up ${due.label}` : r))
              .join(" · ")}
          </span>
        </span>
        {/* Already planned to get back to them. */}
        {due && !due.late && (
          <span className="inline-flex items-center gap-[6px]" title={due.full}>
            <CalendarClock className="h-[12px] w-[12px]" aria-hidden="true" />
            {due.label}
          </span>
        )}
      </>
    );
  } else if (due) {
    detail = (
      <span className="inline-flex items-center gap-[6px]" title={due.full}>
        <CalendarClock className="h-[12px] w-[12px]" aria-hidden="true" />
        {due.label}
      </span>
    );
  }

  return (
    <li className="flex flex-wrap items-center gap-x-[14px] gap-y-[10px] px-[16px] py-[14px] sm:flex-nowrap sm:px-[20px]">
      <ClientAvatar name={client.name} />
      <div className="min-w-0 shrink grow basis-[220px] sm:basis-0">
        <div className="flex flex-wrap items-center gap-x-[10px] gap-y-[4px]">
          <Link
            to={`/clients/${client.id}`}
            className={clsx("truncate rounded-[4px] text-[14.5px] font-medium text-night-50 hover:underline", focusRing)}
          >
            {client.name}
          </Link>
          <StagePill status={client.status} className="h-[22px] text-[11.5px]" />
        </div>
        <p className="mt-[4px] flex flex-wrap items-center gap-x-[14px] gap-y-[2px] text-[12.5px] text-night-400">
          {detail}
          <span>{last === "Never" ? "No contact yet" : `Last contact ${last.toLowerCase()}`}</span>
        </p>
      </div>
      <div className="ml-[52px] flex items-center gap-[6px] sm:ml-0">
        <Button size="sm" variant="secondary" onClick={() => dialogs.open("log", client)}>
          <MessageSquareText className="h-[14px] w-[14px]" aria-hidden="true" />
          Log contact
        </Button>
        <Button
          size="icon-sm"
          variant="ghost"
          title={due ? "Change the follow-up" : "Set a follow-up"}
          onClick={() => dialogs.open("followup", client)}
        >
          {due ? <CalendarClock className="h-[16px] w-[16px]" aria-hidden="true" /> : <CalendarPlus className="h-[16px] w-[16px]" aria-hidden="true" />}
          <span className="sr-only">{due ? `Change the follow-up with ${client.name}` : `Set a follow-up with ${client.name}`}</span>
        </Button>
        <Menu as="div" className="relative">
          <MenuButton
            className={clsx(
              "grid h-[30px] w-[30px] place-items-center rounded-[10px] text-night-400 transition-colors hover:bg-fg/[0.05] hover:text-night-50",
              focusRing,
            )}
          >
            <Ellipsis className="h-[16px] w-[16px]" aria-hidden="true" />
            <span className="sr-only">More for {client.name}</span>
          </MenuButton>
          <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[6px] w-[250px]")}>
            {kind === "attention" && (
              <MenuItem>
                <button onClick={() => onHandled(client)} className={clsx(menuItemClass, "items-start")}>
                  <CircleCheck className="mt-[2px] h-[15px] w-[15px] shrink-0" aria-hidden="true" />
                  <span>
                    Mark handled
                    <span className="mt-[2px] block text-[12px] text-night-400">Counts as contact today and clears the follow-up.</span>
                  </span>
                </button>
              </MenuItem>
            )}
            <MenuItem>
              <Link to={`/clients/${client.id}`} className={menuItemClass}>
                <UserRound className="h-[15px] w-[15px]" aria-hidden="true" />
                Open {client.name}
              </Link>
            </MenuItem>
          </MenuItems>
        </Menu>
      </div>
    </li>
  );
}

function Section({ title, note, children, tone }) {
  return (
    <section className="overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
      <header className="flex flex-wrap items-baseline justify-between gap-[8px] border-b border-fg/[0.05] px-[16px] py-[14px] sm:px-[20px]">
        <h2 className="flex items-center gap-[8px] text-[15px] font-semibold tracking-[-0.01em] text-night-50">
          {tone && <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: tone }} />}
          {title}
        </h2>
        {note && <p className="text-[12.5px] text-night-400">{note}</p>}
      </header>
      <ul className="divide-y divide-fg/[0.05]">{children}</ul>
    </section>
  );
}

export default function FollowUpQueue() {
  const { data: clients = [], isLoading } = useClients();
  const dismiss = useDismissAttention();
  const dialogs = useClientDialogs();

  const groups = useMemo(() => {
    const byDue = (a, b) => new Date(a.next_followup_at) - new Date(b.next_followup_at);
    const attention = clients
      .filter((c) => c.attention_required)
      .sort((a, b) => {
        // Late follow-ups first (oldest first), then whoever's been quiet longest.
        const ad = a.next_followup_at ? new Date(a.next_followup_at).getTime() : Infinity;
        const bd = b.next_followup_at ? new Date(b.next_followup_at).getTime() : Infinity;
        if (ad !== bd) return ad - bd;
        return new Date(a.last_contacted_at || a.created_at) - new Date(b.last_contacted_at || b.created_at);
      });
    const rest = clients.filter((c) => !c.attention_required);
    const scheduled = rest.filter((c) => c.next_followup_at).sort(byDue);
    return {
      attention,
      today: scheduled.filter((c) => followUpInfo(c.next_followup_at).today),
      later: scheduled.filter((c) => !followUpInfo(c.next_followup_at).today),
      // Leads and current clients with nothing planned. Past clients aren't nagged here.
      unplanned: rest
        .filter((c) => !c.next_followup_at && stageOf(c.status).group !== "past")
        .sort((a, b) => a.name.localeCompare(b.name)),
    };
  }, [clients]);

  const handled = (client) =>
    dismiss.mutate(client.id, {
      onSuccess: () => toast.success(`${client.name} marked handled`),
      onError: () => toast.error("Couldn't update it"),
    });

  const summary = [
    groups.attention.length ? `${groups.attention.length} need you` : null,
    groups.today.length ? `${groups.today.length} today` : null,
    groups.later.length ? `${groups.later.length} coming up` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  const allClear = !groups.attention.length && !groups.today.length && !groups.later.length;

  return (
    <Page>
      <PageHeader
        title="Follow-ups"
        description={isLoading ? "Loading…" : summary || "Who to get back to, and when."}
      />

      <div className="mt-[28px] max-w-[960px] space-y-[16px]">
        {isLoading ? (
          [0, 1, 2].map((i) => <div key={i} className="h-[140px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />)
        ) : (
          <>
            {allClear && (
              <div className="rounded-[20px] border border-dashed border-fg/[0.1]">
                <EmptyState icon={CircleCheck} title="You're all caught up">
                  No follow-ups due and nobody waiting on you. Set a follow-up after a call and it shows up here.
                </EmptyState>
              </div>
            )}

            {groups.attention.length > 0 && (
              <Section title="Needs you" tone="rgb(var(--warning))" note="Late follow-ups, unanswered proposals and quiet clients">
                {groups.attention.map((c) => (
                  <Row key={c.id} client={c} kind="attention" dialogs={dialogs} onHandled={handled} />
                ))}
              </Section>
            )}

            {groups.today.length > 0 && (
              <Section title="Today" tone="rgb(var(--accent))">
                {groups.today.map((c) => (
                  <Row key={c.id} client={c} kind="scheduled" dialogs={dialogs} />
                ))}
              </Section>
            )}

            {groups.later.length > 0 && (
              <Section title="Coming up">
                {groups.later.map((c) => (
                  <Row key={c.id} client={c} kind="scheduled" dialogs={dialogs} />
                ))}
              </Section>
            )}

            {groups.unplanned.length > 0 && (
              <Section title="Nothing planned" note={`${plural(groups.unplanned.length, "lead or client", "leads and clients")} with no follow-up set`}>
                {groups.unplanned.map((c) => (
                  <Row key={c.id} client={c} kind="unplanned" dialogs={dialogs} />
                ))}
              </Section>
            )}
          </>
        )}
      </div>

      {dialogs.dialogs}
    </Page>
  );
}
