import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import {
  ArrowLeft,
  CalendarClock,
  CalendarPlus,
  Check,
  ChevronDown,
  CircleCheck,
  Ellipsis,
  MessageSquareText,
  Pencil,
  Trash2,
  TriangleAlert,
  UserRoundX,
} from "lucide-react";
import { clsx } from "clsx";
import { format } from "date-fns";
import toast from "react-hot-toast";

import {
  useClientDetail,
  useClientIntelligence,
  useClientInvoices,
  useDeleteClient,
  useDismissAttention,
  useUpdateClient,
} from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import { ClientAvatar, GROUPS, HealthPill, STAGES, companyLine, followUpInfo, sinceText, stageOf } from "../clientLook";
import { InvoicesPanel, ProjectsPanel, owedSummary } from "../components/detail/ClientWork";
import ClientHistory from "../components/detail/ClientHistory";
import { DetailsCard, FollowUpCard, HealthCard, NoteCard, PortalCard } from "../components/detail/ClientSidebar";
import { useProjects } from "../../projects/hooks/useProjects";
import {
  Button,
  ButtonLink,
  EmptyState,
  Modal,
  Page,
  Pill,
  Spinner,
  Stat,
  focusRing,
  formatMoney,
  menuItemClass,
  menuPanelClass,
  plural,
  toNumber,
} from "@/components/app";

// ── Stage ────────────────────────────────────────────────────────────────────

function StageMenu({ client }) {
  const updateClient = useUpdateClient();
  const current = stageOf(client.status);

  const move = (value) => {
    if (value === client.status) return;
    updateClient.mutate(
      { id: client.id, status: value },
      {
        onSuccess: () => toast.success(`Moved to ${stageOf(value).label}`),
        onError: () => toast.error("Couldn't change the stage"),
      },
    );
  };

  return (
    <Menu as="div" className="relative">
      <MenuButton
        disabled={updateClient.isPending}
        className={clsx(
          "inline-flex h-[30px] items-center gap-[7px] rounded-full border border-white/[0.1] bg-white/[0.03] pl-[10px] pr-[8px] text-[13px] font-medium text-night-50 transition-colors hover:border-white/25 disabled:opacity-60",
          focusRing,
        )}
      >
        {updateClient.isPending ? (
          <Spinner className="h-[10px] w-[10px]" />
        ) : (
          <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: current.color }} />
        )}
        {current.label}
        <ChevronDown className="h-[14px] w-[14px] text-night-400" aria-hidden="true" />
        <span className="sr-only">, change stage</span>
      </MenuButton>
      <MenuItems anchor="bottom start" className={clsx(menuPanelClass, "mt-[6px] w-[220px]")}>
        {GROUPS.map((group, i) => (
          <div key={group.id} className={clsx(i > 0 && "mt-[4px] border-t border-white/[0.06] pt-[4px]")}>
            <p className="px-[10px] pb-[4px] pt-[6px] font-brand-mono text-[10.5px] uppercase tracking-[0.08em] text-night-400">
              {group.label}
            </p>
            {STAGES.filter((s) => s.group === group.id).map((stage) => {
              const selected = stage.value === client.status;
              return (
                <MenuItem key={stage.value}>
                  <button onClick={() => move(stage.value)} className={menuItemClass}>
                    <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: stageOf(stage.value).color }} />
                    <span className={clsx("flex-1", selected && "text-night-50")}>{stage.label}</span>
                    {selected && <Check className="h-[14px] w-[14px] text-accent" aria-hidden="true" />}
                  </button>
                </MenuItem>
              );
            })}
          </div>
        ))}
      </MenuItems>
    </Menu>
  );
}

// ── Needs you ────────────────────────────────────────────────────────────────

function AttentionBanner({ client, onLog }) {
  const dismiss = useDismissAttention();
  const due = followUpInfo(client.next_followup_at);
  // "Follow-up overdue" says more with the date: "was due at 10:00", "3 days late".
  const reasons = (client.attention_reasons || []).map((r) =>
    r === "Follow-up overdue" && due
      ? due.today
        ? `Follow-up was due at ${format(due.date, "HH:mm")}`
        : `Follow-up ${due.label}`
      : r,
  );

  const handled = () =>
    dismiss.mutate(client.id, {
      onSuccess: () => toast.success("Marked handled"),
      onError: () => toast.error("Couldn't update it"),
    });

  return (
    <div
      role="status"
      className="mt-[24px] flex flex-col gap-[14px] rounded-[18px] border border-[#fbb315]/25 bg-[#fbb315]/[0.06] px-[16px] py-[14px] sm:flex-row sm:items-center sm:px-[20px]"
    >
      <div className="flex min-w-0 flex-1 items-start gap-[12px]">
        <TriangleAlert className="mt-[2px] h-[17px] w-[17px] shrink-0 text-[#fbb315]" aria-hidden="true" />
        <div className="min-w-0">
          <p className="text-[14px] font-medium text-night-50">Needs you</p>
          <p className="mt-[2px] text-[13px] leading-[19px] text-night-300">{reasons.join(" · ")}</p>
        </div>
      </div>
      <div className="ml-[29px] flex shrink-0 items-center gap-[8px] sm:ml-0">
        <Button size="sm" variant="secondary" onClick={onLog}>
          <MessageSquareText className="h-[14px] w-[14px]" aria-hidden="true" />
          Log contact
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={handled}
          disabled={dismiss.isPending}
          title="Counts as contact today and clears the follow-up"
        >
          {dismiss.isPending ? <Spinner /> : <CircleCheck className="h-[14px] w-[14px]" aria-hidden="true" />}
          Mark handled
        </Button>
      </div>
    </div>
  );
}

// ── Page ─────────────────────────────────────────────────────────────────────

function Loading() {
  return (
    <Page>
      <div className="motion-safe:animate-pulse">
        <div className="h-[12px] w-[70px] rounded-full bg-white/[0.06]" />
        <div className="mt-[22px] flex items-center gap-[16px]">
          <div className="h-[56px] w-[56px] rounded-[16px] bg-white/[0.06]" />
          <div className="space-y-[10px]">
            <div className="h-[26px] w-[260px] max-w-[60vw] rounded-[8px] bg-white/[0.06]" />
            <div className="h-[12px] w-[160px] rounded-full bg-white/[0.05]" />
          </div>
        </div>
        <div className="mt-[28px] grid grid-cols-2 gap-[12px] lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[108px] rounded-[20px] bg-white/[0.04]" />
          ))}
        </div>
        <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1fr)_340px]">
          <div className="h-[320px] rounded-[20px] bg-white/[0.04]" />
          <div className="h-[320px] rounded-[20px] bg-white/[0.04]" />
        </div>
      </div>
    </Page>
  );
}

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { data: client, isLoading, isError, error } = useClientDetail(id);
  const { data: intel } = useClientIntelligence(id);
  const invoicesQuery = useClientInvoices(id);
  const { projectsQuery } = useProjects();
  const deleteClient = useDeleteClient();
  const dialogs = useClientDialogs();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (isLoading) return <Loading />;

  if (!client) {
    const missing = isError && error?.response?.status === 404;
    return (
      <div className="grid h-full place-items-center bg-night-900 font-brand">
        <EmptyState
          icon={missing ? UserRoundX : TriangleAlert}
          title={missing ? "Client not found" : "Couldn't load this client"}
          action={
            <ButtonLink to="/clients/list" variant="secondary">
              <ArrowLeft className="h-[16px] w-[16px]" aria-hidden="true" />
              Back to clients
            </ButtonLink>
          }
        >
          {missing ? "They may have been deleted, or the link is wrong." : "Check your connection and try again."}
        </EmptyState>
      </div>
    );
  }

  const invoices = Array.isArray(invoicesQuery.data) ? invoicesQuery.data : invoicesQuery.data?.results || [];
  const { owed, overdue } = owedSummary(invoices);
  const raw = projectsQuery.data;
  const projects = (raw?.results || raw || []).filter((p) => p.client === client.id);
  const activeProjects = projects.filter((p) => p.status === "active").length;
  const since = sinceText(client.last_contacted_at);
  const company = companyLine(client);

  const remove = () =>
    deleteClient.mutate(client.id, {
      onSuccess: () => {
        toast.success(`${client.name} deleted`);
        navigate("/clients/list", { replace: true });
      },
      onError: (err) => {
        toast.error(err?.response?.data?.detail || "Couldn't delete the client");
        setConfirmDelete(false);
      },
    });

  return (
    <Page>
      <Link
        to="/clients/list"
        className={clsx(
          "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-400 transition-colors hover:text-night-50",
          focusRing,
        )}
      >
        <ArrowLeft className="h-[14px] w-[14px]" aria-hidden="true" />
        Clients
      </Link>

      {/* Header */}
      <div className="mt-[18px] flex flex-col gap-[18px] md:flex-row md:items-start md:justify-between">
        <div className="flex min-w-0 items-start gap-[16px]">
          <ClientAvatar name={client.name} size="lg" className="hidden sm:grid" />
          <div className="min-w-0">
            <h1 className="text-[24px] font-semibold leading-[1.15] tracking-[-0.03em] text-night-50 sm:text-[30px]">
              {client.name}
            </h1>
            {company && <p className="mt-[4px] truncate text-[14px] text-night-400">{company}</p>}
            <div className="mt-[12px] flex flex-wrap items-center gap-[8px]">
              <StageMenu client={client} />
              <HealthPill client={client} className="!h-[30px] !px-[11px] !text-[12.5px]" />
              {client.client_priority === "high" && (
                <Pill tone="warning" className="!h-[30px] !px-[11px] !text-[12.5px]">
                  High priority
                </Pill>
              )}
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-[8px]">
          <Button variant="primary" onClick={() => dialogs.open("log", client)}>
            <MessageSquareText className="h-[15px] w-[15px]" aria-hidden="true" />
            Log contact
          </Button>
          <Button variant="secondary" onClick={() => dialogs.open("followup", client)}>
            {client.next_followup_at ? (
              <CalendarClock className="h-[15px] w-[15px]" aria-hidden="true" />
            ) : (
              <CalendarPlus className="h-[15px] w-[15px]" aria-hidden="true" />
            )}
            Follow-up
          </Button>
          <Menu as="div" className="relative">
            <MenuButton
              className={clsx(
                "grid h-[38px] w-[38px] place-items-center rounded-[12px] border border-white/[0.1] text-night-300 transition-colors hover:border-white/25 hover:text-night-50",
                focusRing,
              )}
            >
              <Ellipsis className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="sr-only">More for {client.name}</span>
            </MenuButton>
            <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[6px] w-[200px]")}>
              <MenuItem>
                <button onClick={() => dialogs.open("edit", client)} className={menuItemClass}>
                  <Pencil className="h-[15px] w-[15px]" aria-hidden="true" />
                  Edit details
                </button>
              </MenuItem>
              <MenuItem>
                <button
                  onClick={() => setConfirmDelete(true)}
                  className={clsx(menuItemClass, "text-[#f87171] data-[focus]:text-[#f87171]")}
                >
                  <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
                  Delete client
                </button>
              </MenuItem>
            </MenuItems>
          </Menu>
        </div>
      </div>

      {client.attention_required && <AttentionBanner client={client} onLog={() => dialogs.open("log", client)} />}

      {/* Numbers */}
      <div className="mt-[24px] grid grid-cols-2 gap-[12px] lg:grid-cols-4">
        <Stat
          label="Paid to you"
          value={formatMoney(client.lifetime_value, 0)}
          valueClassName="text-[22px] sm:text-[28px]"
          note={toNumber(client.lifetime_value) ? "From the payments you've recorded" : "Nothing paid yet"}
        />
        <Stat
          label="Owed"
          value={invoicesQuery.isLoading ? "…" : formatMoney(owed, 0)}
          valueClassName={clsx("text-[22px] sm:text-[28px]", overdue && "text-[#fbb315]")}
          note={
            overdue ? (
              <span className="text-[#fbb315]">{plural(overdue, "invoice")} overdue</span>
            ) : owed ? (
              "On open invoices"
            ) : (
              "All settled"
            )
          }
        />
        <Stat
          label="Projects"
          value={projectsQuery.isLoading ? "…" : activeProjects}
          unit={projects.length ? `of ${projects.length}` : undefined}
          note={projects.length ? "Active now" : "None yet"}
        />
        <Stat
          label="Last contact"
          value={since}
          valueClassName="text-[22px] sm:text-[24px]"
          note={client.last_contacted_at ? "Call, email or meeting" : "Log one to start the clock"}
        />
      </div>

      {/* Body */}
      <div className="mt-[16px] grid gap-[16px] lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="flex min-w-0 flex-col gap-[16px]">
          <ProjectsPanel client={client} />
          <InvoicesPanel client={client} invoices={invoices} isLoading={invoicesQuery.isLoading} />
          <ClientHistory client={client} onLog={() => dialogs.open("log", client)} />
        </div>
        <aside className="flex min-w-0 flex-col gap-[16px]" aria-label="About this client">
          <FollowUpCard client={client} onSet={() => dialogs.open("followup", client)} />
          <HealthCard client={client} intel={intel} />
          <DetailsCard client={client} intel={intel} onEdit={() => dialogs.open("edit", client)} />
          <NoteCard client={client} />
          <PortalCard client={client} />
        </aside>
      </div>

      {dialogs.dialogs}

      <Modal
        open={confirmDelete}
        onClose={() => !deleteClient.isPending && setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title={`Delete ${client.name}?`}
        description="This can't be undone."
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleteClient.isPending}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={deleteClient.isPending}>
              {deleteClient.isPending && <Spinner />}
              Delete client
            </Button>
          </>
        }
      >
        <div className="space-y-[12px] text-[13.5px] leading-[20px] text-night-300">
          <p>
            {projects.length
              ? `Their ${plural(projects.length, "project")}, with every task, time entry and file, ${projects.length === 1 ? "is" : "are"} deleted too, along with their history and portal invites.`
              : "Their history and portal invites are deleted too."}
          </p>
          <p className="text-night-400">Invoices stay in your records, just no longer linked to them.</p>
        </div>
      </Modal>
    </Page>
  );
}
