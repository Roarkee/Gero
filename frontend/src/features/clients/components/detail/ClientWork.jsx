import { useState } from "react";
import { Link } from "react-router-dom";
import { format, isThisYear } from "date-fns";
import { Briefcase, Plus, ReceiptText } from "lucide-react";
import { clsx } from "clsx";

import { useProjects } from "../../../projects/hooks/useProjects";
import { DueLabel, describeProject } from "../../../projects/components/projectSummary";
import CreateProjectModal from "../../../projects/CreateProjectModal";
import NewInvoiceModal from "../../../invoices/components/NewInvoiceModal";
import { OPEN, statusOf } from "../../../invoices/invoiceLook";
import { Button, EmptyState, Meter, Panel, Pill, focusRing, formatMoney, plural, toNumber } from "@/components/app";

// ── Projects ─────────────────────────────────────────────────────────────────

export function ProjectsPanel({ client }) {
  const { projectsQuery } = useProjects();
  const [creating, setCreating] = useState(false);
  const raw = projectsQuery.data;
  const projects = (raw?.results || raw || [])
    .filter((p) => p.client === client.id)
    .sort((a, b) => (a.status === "completed") - (b.status === "completed") || new Date(b.created_at) - new Date(a.created_at));

  return (
    <Panel
      title="Projects"
      description={projects.length ? plural(projects.length, "project") : null}
      action={
        <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
          <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
          New project
        </Button>
      }
    >
      {projectsQuery.isLoading ? (
        <div className="space-y-[8px]">
          {[0, 1].map((i) => (
            <div key={i} className="h-[56px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : projects.length === 0 ? (
        <EmptyState icon={Briefcase} title="No projects yet" className="py-[20px]">
          Start one when the work is agreed. Its tasks, time and files live there.
        </EmptyState>
      ) : (
        <ul className="-mx-[8px] divide-y divide-white/[0.05]">
          {projects.map((project) => {
            const info = describeProject(project);
            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className={clsx(
                    "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-[16px] gap-y-[8px] rounded-[12px] px-[8px] py-[12px] transition-colors hover:bg-white/[0.025] sm:grid-cols-[minmax(0,1fr)_160px_auto]",
                    focusRing,
                  )}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-medium text-night-50">{project.name}</span>
                    <span className="mt-[2px] block truncate text-[12.5px] text-night-400">
                      {[info.due && <DueLabel key="due" info={info} />, info.billing].filter(Boolean).reduce(
                        (out, part, i) => (i ? [...out, " · ", part] : [part]),
                        [],
                      )}
                    </span>
                  </span>
                  <span className="hidden items-center gap-[10px] sm:flex">
                    <Meter
                      value={info.progress}
                      tone={project.status === "completed" ? "good" : "accent"}
                      label={`${project.name} progress`}
                      height={4}
                      className="flex-1"
                    />
                    <span className="w-[34px] text-right text-[12px] tabular-nums text-night-300">{info.progress}%</span>
                  </span>
                  <Pill tone={info.status.tone} dot>
                    {info.status.label}
                  </Pill>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
      {creating && <CreateProjectModal isOpen={creating} onClose={() => setCreating(false)} defaultClientId={client.id} />}
    </Panel>
  );
}

// ── Invoices ─────────────────────────────────────────────────────────────────

// What the client still owes, from their open invoices.
export function owedSummary(invoices = []) {
  const open = invoices.filter((i) => OPEN.includes(i.status));
  return {
    owed: open.reduce((sum, i) => sum + Math.max(0, toNumber(i.total_amount) - toNumber(i.amount_paid)), 0),
    overdue: open.filter((i) => i.status === "overdue").length,
    paidCount: invoices.filter((i) => i.status === "paid" || i.status === "partly_paid").length,
  };
}

export function InvoicesPanel({ client, invoices = [], isLoading }) {
  const [all, setAll] = useState(false);
  const [creating, setCreating] = useState(false);
  const shown = all ? invoices : invoices.slice(0, 5);
  const { owed } = owedSummary(invoices);

  return (
    <Panel
      title="Invoices"
      description={invoices.length ? `${plural(invoices.length, "invoice")}${owed ? ` · ${formatMoney(owed, 0)} owed` : ""}` : null}
      action={
        <Button size="sm" variant="secondary" onClick={() => setCreating(true)}>
          <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
          New invoice
        </Button>
      }
    >
      {isLoading ? (
        <div className="space-y-[8px]">
          {[0, 1].map((i) => (
            <div key={i} className="h-[52px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : invoices.length === 0 ? (
        <EmptyState icon={ReceiptText} title="No invoices yet" className="py-[20px]">
          Invoices you send them show here, with what's paid and what's owed.
        </EmptyState>
      ) : (
        <>
          <ul className="-mx-[8px] divide-y divide-white/[0.05]">
            {shown.map((invoice) => {
              const status = statusOf(invoice.status);
              const total = toNumber(invoice.total_amount);
              const paid = toNumber(invoice.amount_paid);
              const day = (iso) => format(new Date(iso), isThisYear(new Date(iso)) ? "d MMM" : "d MMM yyyy");
              const when =
                invoice.status === "paid" && invoice.paid_date
                  ? `Paid ${day(invoice.paid_date)}`
                  : invoice.due_date
                    ? `Due ${day(invoice.due_date)}`
                    : null;
              return (
                <li key={invoice.id}>
                  <Link
                    to={`/invoices/${invoice.id}`}
                    className={clsx(
                      "flex items-center gap-[14px] rounded-[12px] px-[8px] py-[11px] transition-colors hover:bg-white/[0.025]",
                      focusRing,
                    )}
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline gap-[8px]">
                        <span className="hidden shrink-0 font-brand-mono text-[12.5px] text-night-300 sm:inline">{invoice.invoice_number}</span>
                        <span className="truncate text-[14px] text-night-50">{invoice.title || invoice.project_name || invoice.invoice_number}</span>
                      </span>
                      <span className="mt-[2px] block truncate text-[12.5px] text-night-400">
                        <span className="sm:hidden">
                          <span className="font-brand-mono">{invoice.invoice_number}</span>
                          {when && " · "}
                        </span>
                        {when}
                      </span>
                    </span>
                    <Pill tone={status.tone} className="hidden sm:inline-flex">
                      {status.label}
                    </Pill>
                    <span className="w-[104px] shrink-0 text-right">
                      <span className="block text-[14px] tabular-nums text-night-50">{formatMoney(total, 0)}</span>
                      {invoice.status === "partly_paid" && (
                        <span className="block text-[12px] tabular-nums text-night-400">{formatMoney(paid, 0)} paid</span>
                      )}
                      <span className="block text-[12px] text-night-400 sm:hidden">{status.label}</span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
          {invoices.length > 5 && (
            <Button size="sm" variant="ghost" onClick={() => setAll((v) => !v)} className="mt-[10px] self-start">
              {all ? "Show fewer" : `Show all ${invoices.length}`}
            </Button>
          )}
        </>
      )}
      <NewInvoiceModal open={creating} onClose={() => setCreating(false)} defaultClientId={client?.id} />
    </Panel>
  );
}
