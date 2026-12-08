import { useMemo, useState } from "react";
import { format, isToday, isYesterday, startOfDay, startOfWeek } from "date-fns";
import { Clock, Plus, Timer } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useTimeTracking } from "../hooks/useTimeTracking";
import RunningTimer from "./RunningTimer";
import TabBody from "./TabBody";
import {
  Button,
  EmptyState,
  Field,
  Modal,
  Panel,
  Select,
  Spinner,
  Stat,
  focusRing,
  formatMinutes,
  formatMoney,
  inputClass,
  toNumber,
} from "@/components/app";

const dayLabel = (date) => (isToday(date) ? "Today" : isYesterday(date) ? "Yesterday" : format(date, "EEE d MMM"));

function LogTimeModal({ open, onClose, project, tasks }) {
  const { createTimeEntry } = useTimeTracking();
  const [form, setForm] = useState(() => ({
    task: "",
    date: format(new Date(), "yyyy-MM-dd"),
    start: "",
    end: "",
    description: "",
    billable: true,
  }));
  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));

  const startIso = form.start && `${form.date}T${form.start}:00`;
  const endIso = form.end && `${form.date}T${form.end}:00`;
  const minutes = startIso && endIso ? Math.round((new Date(endIso) - new Date(startIso)) / 60000) : null;
  const valid = form.task && form.date && minutes > 0;

  const submit = async (e) => {
    e.preventDefault();
    if (!valid) return;
    try {
      await createTimeEntry.mutateAsync({
        task: Number(form.task),
        project: project.id,
        start_time: startIso,
        end_time: endIso,
        description: form.description.trim(),
        is_billable: form.billable,
      });
      toast.success(`${formatMinutes(minutes)} logged`);
      setForm((f) => ({ ...f, start: "", end: "", description: "" }));
      onClose();
    } catch (err) {
      const data = err?.response?.data;
      toast.error(data?.task?.[0] || data?.detail || "Couldn't log the time");
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      icon={Clock}
      title="Log time"
      description="For work you did without the timer running."
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" type="submit" form="log-time-form" disabled={!valid || createTimeEntry.isPending}>
            {createTimeEntry.isPending && <Spinner />}
            {minutes > 0 ? `Log ${formatMinutes(minutes)}` : "Log time"}
          </Button>
        </>
      }
    >
      <form id="log-time-form" onSubmit={submit} className="space-y-[16px]">
        <Field label="Task" htmlFor="log-task">
          <Select id="log-task" value={form.task} onChange={set("task")}>
            <option value="">Choose a task</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </Select>
        </Field>
        <div className="grid grid-cols-3 gap-[10px]">
          <Field label="Date" htmlFor="log-date">
            <input id="log-date" type="date" value={form.date} onChange={set("date")} className={inputClass} />
          </Field>
          <Field label="From" htmlFor="log-start">
            <input id="log-start" type="time" value={form.start} onChange={set("start")} className={inputClass} />
          </Field>
          <Field label="To" htmlFor="log-end">
            <input id="log-end" type="time" value={form.end} onChange={set("end")} className={inputClass} />
          </Field>
        </div>
        {minutes !== null && minutes <= 0 && (
          <p className="text-[13px] text-[#fca5a5]">The end time needs to be after the start.</p>
        )}
        <Field label="Note" hint="Optional. Shows on the time log." htmlFor="log-note">
          <input
            id="log-note"
            value={form.description}
            onChange={set("description")}
            placeholder="What you worked on"
            className={inputClass}
          />
        </Field>
        <label className="flex items-center gap-[10px] text-[13.5px] text-night-300">
          <input
            type="checkbox"
            checked={form.billable}
            onChange={set("billable")}
            className="h-[16px] w-[16px] rounded-[4px] border-white/20 bg-night-900 text-accent focus:ring-accent/40 focus:ring-offset-night-800"
          />
          Billable to the client
        </label>
      </form>
    </Modal>
  );
}

function EntryRow({ entry }) {
  const { updateTimeEntry, deleteTimeEntry } = useTimeTracking();
  const [confirming, setConfirming] = useState(false);
  const start = new Date(entry.start_time);
  const end = entry.end_time ? new Date(entry.end_time) : null;

  const toggleBillable = () =>
    updateTimeEntry.mutate(
      { id: entry.id, is_billable: !entry.is_billable },
      { onError: () => toast.error("Couldn't change it") },
    );

  const remove = () => {
    if (!confirming) return setConfirming(true);
    deleteTimeEntry.mutate(entry.id, {
      onSuccess: () => toast.success("Entry deleted"),
      onError: () => toast.error("Couldn't delete the entry"),
    });
  };

  // Shown under the times on phones, and beside the duration on wider screens.
  const billable = (className) => (
    <button
      type="button"
      onClick={toggleBillable}
      aria-pressed={!!entry.is_billable}
      title={entry.is_billable ? "Billable. Click to mark not billed." : "Not billed. Click to mark billable."}
      className={clsx(
        "h-[24px] shrink-0 items-center gap-[6px] rounded-full px-[9px] text-[12px] font-medium transition-colors",
        entry.is_billable
          ? "bg-[#34d399]/[0.12] text-[#6ee7b7] hover:bg-[#34d399]/20"
          : "bg-white/[0.06] text-night-400 hover:text-night-50",
        focusRing,
        className,
      )}
    >
      {entry.is_billable ? "Billable" : "Not billed"}
    </button>
  );

  return (
    <li className="group flex items-center gap-[12px] px-[16px] py-[12px] sm:px-[20px]">
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-medium text-night-50">{entry.task_title || "Untitled task"}</p>
        <p className="mt-[2px] truncate text-[12.5px] text-night-400">
          <span className="tabular-nums">
            {format(start, "HH:mm")}
            {end && `–${format(end, "HH:mm")}`}
          </span>
          {entry.description && <span> · {entry.description}</span>}
        </p>
        {billable("mt-[8px] inline-flex sm:hidden")}
      </div>
      {billable("hidden sm:inline-flex")}
      <span className="w-[64px] shrink-0 text-right text-[14px] font-medium tabular-nums text-night-50">
        {formatMinutes(entry.duration_minutes)}
      </span>
      <button
        type="button"
        onClick={remove}
        onBlur={() => setConfirming(false)}
        className={clsx(
          "h-[28px] shrink-0 rounded-[8px] px-[8px] text-[12.5px] transition-[opacity,color,background-color] focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
          confirming ? "bg-[#f87171]/10 text-[#fca5a5] opacity-100" : "text-night-400 opacity-0 hover:text-[#fca5a5]",
          focusRing,
        )}
      >
        {confirming ? "Delete?" : "Delete"}
        <span className="sr-only">
          {" "}
          {formatMinutes(entry.duration_minutes)} on {entry.task_title}
        </span>
      </button>
    </li>
  );
}

export default function ProjectTimeTrackingTab({ project }) {
  const { timeEntriesQuery, activeTimerQuery, stopTimer } = useTimeTracking();
  const [logging, setLogging] = useState(false);

  const raw = timeEntriesQuery.data;
  const timer = activeTimerQuery.data;
  const timerHere = timer?.id && timer.project === project.id;

  const entries = useMemo(
    () =>
      (raw?.results || raw || [])
        .filter((e) => e.project === project.id && !e.is_running)
        .sort((a, b) => new Date(b.start_time) - new Date(a.start_time)),
    [raw, project.id],
  );

  const tasks = useMemo(
    () =>
      [...(project.task_lists || [])]
        .sort((a, b) => a.position - b.position)
        .flatMap((l) => l.tasks || []),
    [project],
  );

  const totals = useMemo(() => {
    const weekStart = startOfWeek(new Date(), { weekStartsOn: 1 });
    const sum = (list) => list.reduce((acc, e) => acc + (e.duration_minutes || 0), 0);
    return {
      all: sum(entries),
      billable: sum(entries.filter((e) => e.is_billable)),
      week: sum(entries.filter((e) => new Date(e.start_time) >= weekStart)),
    };
  }, [entries]);

  // Entries grouped by day, newest first.
  const days = useMemo(() => {
    const groups = new Map();
    entries.forEach((e) => {
      const key = startOfDay(new Date(e.start_time)).getTime();
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    });
    return [...groups.entries()].map(([key, list]) => ({
      date: new Date(key),
      entries: list,
      minutes: list.reduce((acc, e) => acc + (e.duration_minutes || 0), 0),
    }));
  }, [entries]);

  // Time per task, biggest first.
  const byTask = useMemo(() => {
    const map = new Map();
    entries.forEach((e) => map.set(e.task_title || "Untitled task", (map.get(e.task_title || "Untitled task") || 0) + (e.duration_minutes || 0)));
    return [...map.entries()].sort((a, b) => b[1] - a[1]);
  }, [entries]);

  // What the time is worth, depending on how the project is billed.
  const hours = totals.all / 60;
  let worth = null;
  if (project.billing_type === "hourly" && toNumber(project.hourly_rate) > 0) {
    worth = {
      label: "Billable value",
      value: formatMoney((totals.billable / 60) * toNumber(project.hourly_rate), 0),
      note: `At ${formatMoney(project.hourly_rate, 0)} an hour`,
    };
  } else if (project.billing_type === "fixed" && toNumber(project.fixed_price) > 0 && hours > 0) {
    worth = {
      label: "Your hourly rate",
      value: formatMoney(toNumber(project.fixed_price) / hours, 0),
      note: `${formatMoney(project.fixed_price, 0)} fixed price over ${formatMinutes(totals.all)}`,
    };
  }

  const stop = () =>
    stopTimer.mutate(timer.id, {
      onSuccess: () => toast.success("Timer stopped and time logged"),
      onError: () => toast.error("Couldn't stop the timer"),
    });

  if (timeEntriesQuery.isLoading) {
    return (
      <TabBody>
        <div className="grid gap-[12px] sm:grid-cols-2 xl:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[118px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      </TabBody>
    );
  }

  const largest = byTask[0]?.[1] || 1;

  return (
    <TabBody className="space-y-[16px]">
      {timerHere && <RunningTimer timer={timer} onStop={stop} stopping={stopTimer.isPending} />}

      <div className={clsx("grid grid-cols-2 gap-[12px]", worth ? "xl:grid-cols-4" : "xl:grid-cols-3")}>
        <Stat label="Logged" value={formatMinutes(totals.all)} note={`${entries.length} ${entries.length === 1 ? "entry" : "entries"}`} />
        <Stat
          label="Billable"
          value={formatMinutes(totals.billable)}
          note={totals.all ? `${Math.round((totals.billable / totals.all) * 100)}% of your time` : "Nothing logged yet"}
        />
        <Stat label="This week" value={formatMinutes(totals.week)} note="Since Monday" />
        {worth && <Stat label={worth.label} value={worth.value} note={worth.note} />}
      </div>

      <div className="grid gap-[16px] xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:items-start">
        <section className="min-w-0 overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
          <header className="flex items-center justify-between gap-[12px] px-[20px] py-[16px] sm:px-[24px]">
            <h2 className="text-[16px] font-semibold tracking-[-0.015em] text-night-50">Time log</h2>
            <Button size="sm" variant="secondary" onClick={() => setLogging(true)} disabled={!tasks.length}>
              <Plus className="h-[14px] w-[14px]" aria-hidden="true" />
              Log time
            </Button>
          </header>
          {days.length === 0 ? (
            <EmptyState icon={Timer} title="No time logged yet" className="pb-[40px]">
              Start the timer on a task from the board, or log time you've already done.
            </EmptyState>
          ) : (
            <div>
              {days.map((day) => (
                <section key={day.date.getTime()} aria-label={dayLabel(day.date)}>
                  <header className="flex items-baseline justify-between border-t border-white/[0.05] bg-white/[0.015] px-[16px] py-[8px] text-[12.5px] sm:px-[20px]">
                    <h3 className="font-medium text-night-300">{dayLabel(day.date)}</h3>
                    <span className="tabular-nums text-night-400">{formatMinutes(day.minutes)}</span>
                  </header>
                  <ul className="divide-y divide-white/[0.04]">
                    {day.entries.map((entry) => (
                      <EntryRow key={entry.id} entry={entry} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </section>

        {byTask.length > 0 && (
          <Panel title="Where the time went" description={`${byTask.length} ${byTask.length === 1 ? "task" : "tasks"}`}>
            <ul className="space-y-[14px]">
              {byTask.slice(0, 8).map(([title, minutes]) => (
                <li key={title}>
                  <div className="flex items-baseline justify-between gap-[12px] text-[13px]">
                    <span className="min-w-0 truncate text-night-300">{title}</span>
                    <span className="shrink-0 tabular-nums text-night-50">{formatMinutes(minutes)}</span>
                  </div>
                  <div className="mt-[6px] h-[6px] overflow-hidden rounded-full bg-white/[0.05]">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${(minutes / largest) * 100}%` }} />
                  </div>
                </li>
              ))}
            </ul>
            {byTask.length > 8 && (
              <p className="mt-[14px] text-[12.5px] text-night-400">
                And {byTask.length - 8} more, {formatMinutes(byTask.slice(8).reduce((a, [, m]) => a + m, 0))} in all.
              </p>
            )}
          </Panel>
        )}
      </div>

      <LogTimeModal open={logging} onClose={() => setLogging(false)} project={project} tasks={tasks} />
    </TabBody>
  );
}
