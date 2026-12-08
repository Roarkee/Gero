import { useEffect, useMemo, useState } from "react";
import { Clock, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useAddTime, useUnbilledTime } from "../hooks/useInvoices";
import { errorText } from "../api/invoices.api";
import { dayText } from "../invoiceLook";
import { Button, EmptyState, Modal, Spinner, focusRing, formatMinutes, formatMoney, plural, toNumber } from "@/components/app";

// Pick tracked time on the invoice's project to bill. Entries on the same
// task at the same rate become one line.
export default function AddTimeModal({ open, onClose, invoice }) {
  const { data, isLoading, isError, refetch } = useUnbilledTime(invoice?.id, open);
  const add = useAddTime();
  const entries = useMemo(() => data?.entries || [], [data]);
  const [picked, setPicked] = useState(new Set());

  // Everything is ticked to start with: billing all of it is the usual case.
  useEffect(() => {
    if (open) setPicked(new Set(entries.map((e) => e.id)));
  }, [open, entries]);

  const chosen = entries.filter((e) => picked.has(e.id));
  const minutes = chosen.reduce((sum, e) => sum + toNumber(e.minutes), 0);
  const amount = chosen.reduce((sum, e) => sum + (e.rate == null ? 0 : (toNumber(e.minutes) / 60) * toNumber(e.rate)), 0);
  const noRate = chosen.filter((e) => e.rate == null).length;
  const allPicked = entries.length > 0 && picked.size === entries.length;

  const toggle = (id) =>
    setPicked((prev) => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });

  const submit = async () => {
    try {
      const result = await add.mutateAsync({ id: invoice.id, entryIds: chosen.map((e) => e.id) });
      const lines = result.lines || 0;
      toast.success(lines ? `Added ${plural(lines, "line")} from ${plural(result.added, "time entry", "time entries")}` : "Nothing was added");
      onClose();
    } catch (err) {
      toast.error(errorText(err, "Couldn't add the time"));
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Clock}
      size="lg"
      title="Add tracked time"
      description={data?.project ? `Billable time on ${data.project} that isn't on an invoice yet.` : "Billable time that isn't on an invoice yet."}
      footer={
        entries.length > 0 && (
          <>
            <Button variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button variant="primary" onClick={submit} disabled={!chosen.length || add.isPending}>
              {add.isPending && <Spinner />}
              {chosen.length ? `Add ${formatMinutes(minutes)}` : "Add time"}
            </Button>
          </>
        )
      }
    >
      {isLoading ? (
        <div className="space-y-[8px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[52px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <EmptyState icon={TriangleAlert} title="Couldn't load your time" className="py-[20px]" action={<Button onClick={() => refetch()}>Try again</Button>} />
      ) : entries.length === 0 ? (
        <EmptyState icon={Clock} title="No unbilled time" className="py-[20px]">
          Time you track on this project shows up here until it's on an invoice.
        </EmptyState>
      ) : (
        <>
          <div className="flex items-center justify-between gap-[12px] pb-[10px]">
            <label className="inline-flex cursor-pointer items-center gap-[10px] text-[13px] text-night-300">
              <input
                type="checkbox"
                checked={allPicked}
                onChange={() => setPicked(allPicked ? new Set() : new Set(entries.map((e) => e.id)))}
                className="h-[16px] w-[16px] rounded-[4px] border-white/20 bg-night-900 text-accent focus:ring-accent/40 focus:ring-offset-night-800"
              />
              {allPicked ? "All selected" : `${chosen.length} of ${entries.length} selected`}
            </label>
            <p className="text-[13px] tabular-nums text-night-300">
              {formatMinutes(minutes)} · <span className="text-night-50">{formatMoney(amount)}</span>
            </p>
          </div>
          <ul className="max-h-[360px] divide-y divide-white/[0.05] overflow-y-auto rounded-[14px] border border-white/[0.06] bg-night-900/60">
            {entries.map((entry) => {
              const on = picked.has(entry.id);
              return (
                <li key={entry.id}>
                  <label
                    className={clsx(
                      "flex cursor-pointer items-center gap-[12px] px-[14px] py-[11px] transition-colors hover:bg-white/[0.025]",
                      !on && "opacity-60",
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      onChange={() => toggle(entry.id)}
                      className={clsx(
                        "h-[16px] w-[16px] shrink-0 rounded-[4px] border-white/20 bg-night-900 text-accent focus:ring-accent/40 focus:ring-offset-night-800",
                        focusRing,
                      )}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[14px] text-night-50">{entry.task}</span>
                      <span className="mt-[1px] block truncate text-[12.5px] text-night-400">
                        {dayText(entry.date)}
                        {entry.description ? ` · ${entry.description}` : ""}
                      </span>
                    </span>
                    <span className="shrink-0 text-right">
                      <span className="block text-[13.5px] tabular-nums text-night-50">{formatMinutes(entry.minutes)}</span>
                      <span className="block text-[12px] tabular-nums text-night-400">
                        {entry.rate == null ? "No rate" : `${formatMoney(entry.rate, 0)}/h`}
                      </span>
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>
          {noRate > 0 && (
            <p className="mt-[10px] flex items-start gap-[8px] text-[12.5px] leading-[18px] text-[#fcd34d]">
              <TriangleAlert className="mt-[2px] h-[13px] w-[13px] shrink-0" aria-hidden="true" />
              {plural(noRate, "entry", "entries")} {noRate === 1 ? "has" : "have"} no hourly rate, so {noRate === 1 ? "it" : "they"} won't be added. Set a rate on the project or client first.
            </p>
          )}
        </>
      )}
    </Modal>
  );
}
