import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { differenceInCalendarDays, format } from "date-fns";
import { CalendarDays, Check, Clock, Flag, ListChecks, Play, Square, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useTimeTracking } from "../hooks/useTimeTracking";
import { useTasks } from "../hooks/useTasks";
import { PRIORITY } from "../utils/projectStatus";
import { Spinner, STATUS, focusRing, formatMinutes } from "@/components/app";

// "Today", "Tomorrow", "8 Dec", and whether it's late.
export function taskDue(task) {
  if (!task.due_date) return null;
  const date = new Date(task.due_date);
  const days = differenceInCalendarDays(date, new Date());
  const label = days === 0 ? "Today" : days === 1 ? "Tomorrow" : format(date, "d MMM");
  return { label, days, late: !task.completed && days < 0 };
}

export function CompleteToggle({ task, size = 18, className }) {
  const { updateTask } = useTasks();
  const done = !!task.completed;

  const toggle = async (e) => {
    e.stopPropagation();
    try {
      await updateTask.mutateAsync({ id: task.id, completed: !done });
    } catch {
      toast.error("Couldn't update the task");
    }
  };

  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={done}
      aria-label={`${task.title}, done`}
      onClick={toggle}
      disabled={updateTask.isPending}
      className={clsx(
        "relative z-10 grid shrink-0 place-items-center rounded-full border-[1.5px] transition-colors disabled:opacity-60",
        done ? "border-[#34d399] bg-[#34d399] text-night-900" : "border-night-400 text-transparent hover:border-night-50 hover:text-night-400",
        focusRing,
        className,
      )}
      style={{ width: size, height: size }}
    >
      <Check className="h-[70%] w-[70%]" strokeWidth={3} aria-hidden="true" />
    </button>
  );
}

function TimerButton({ task }) {
  const { activeTimerQuery, startTimer, stopTimer } = useTimeTracking();
  const timer = activeTimerQuery.data;
  const running = timer?.task === task.id;
  const busy = startTimer.isPending || stopTimer.isPending;

  const click = (e) => {
    e.stopPropagation();
    const onError = (err) => toast.error(err?.response?.data?.detail || err?.response?.data?.error || "Couldn't change the timer");
    if (running) stopTimer.mutate(timer.id, { onError });
    else startTimer.mutate({ task_id: task.id }, { onError });
  };

  return (
    <button
      type="button"
      onClick={click}
      disabled={busy}
      aria-label={running ? `Stop timer on ${task.title}` : `Start timer on ${task.title}`}
      title={running ? "Stop timer" : "Start timer"}
      className={clsx(
        "relative z-10 grid h-[26px] w-[26px] shrink-0 place-items-center rounded-[8px] transition-[opacity,background-color,color]",
        running
          ? "bg-[#34d399]/15 text-[#34d399] hover:bg-[#34d399]/25"
          : "text-night-400 opacity-0 hover:bg-white/[0.07] hover:text-night-50 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
        focusRing,
      )}
    >
      {busy ? (
        <Spinner className="h-[11px] w-[11px]" />
      ) : running ? (
        <Square className="h-[11px] w-[11px] fill-current" aria-hidden="true" />
      ) : (
        <Play className="h-[12px] w-[12px] fill-current" aria-hidden="true" />
      )}
    </button>
  );
}

function Meta({ task, running }) {
  const due = taskDue(task);
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s) => s.completed).length;
  const priority = task.priority === "high" || task.priority === "urgent" ? PRIORITY[task.priority] : null;
  const minutes = task.total_minutes || 0;

  if (!due && !subtasks.length && !priority && !minutes && !running) return null;

  return (
    <div className="mt-[10px] flex flex-wrap items-center gap-x-[12px] gap-y-[4px] pl-[28px] text-[12px] text-night-400">
      {priority && (
        <span className="inline-flex items-center gap-[4px]" style={{ color: priority.color }}>
          <Flag className="h-[12px] w-[12px]" aria-hidden="true" />
          {priority.label}
        </span>
      )}
      {due && (
        <span className={clsx("inline-flex items-center gap-[4px]", due.late && "text-night-50")}>
          {due.late ? (
            <TriangleAlert className="h-[12px] w-[12px]" style={{ color: STATUS.warning }} aria-hidden="true" />
          ) : (
            <CalendarDays className="h-[12px] w-[12px]" aria-hidden="true" />
          )}
          {due.label}
          {due.late && <span className="sr-only">, late</span>}
        </span>
      )}
      {subtasks.length > 0 && (
        <span className="inline-flex items-center gap-[4px]">
          <ListChecks className="h-[12px] w-[12px]" aria-hidden="true" />
          {doneSubtasks}/{subtasks.length}
          <span className="sr-only">subtasks done</span>
        </span>
      )}
      {running ? (
        <span className="ml-auto inline-flex items-center gap-[5px] font-medium text-[#34d399]">
          <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full bg-[#34d399]" />
          Timing
        </span>
      ) : (
        minutes > 0 && (
          <span className="ml-auto inline-flex items-center gap-[4px] tabular-nums">
            <Clock className="h-[12px] w-[12px]" aria-hidden="true" />
            {formatMinutes(minutes)}
          </span>
        )
      )}
    </div>
  );
}

function Labels({ labels }) {
  if (!labels?.length) return null;
  return (
    <div className="mb-[9px] flex flex-wrap gap-[4px] pl-[28px]">
      {labels.map((label) => (
        <span
          key={label.id}
          title={label.name}
          className="h-[4px] w-[22px] rounded-full"
          style={{ background: label.color || "#8a8a99" }}
        />
      ))}
      <span className="sr-only">Labels: {labels.map((l) => l.name).join(", ")}</span>
    </div>
  );
}

const cardBase = "relative rounded-[12px] border bg-night-800 p-[12px] font-brand";

// What a card looks like while it's being dragged.
export function TaskCardPreview({ task }) {
  return (
    <div className={clsx(cardBase, "cursor-grabbing border-white/[0.2] bg-[#14141f] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)]")}>
      <Labels labels={task.labels} />
      <div className="flex items-start gap-[10px]">
        <span
          aria-hidden="true"
          className={clsx(
            "mt-[1px] h-[18px] w-[18px] shrink-0 rounded-full border-[1.5px]",
            task.completed ? "border-[#34d399] bg-[#34d399]" : "border-night-400",
          )}
        />
        <p className="min-w-0 flex-1 text-[13.5px] font-medium leading-[19px] text-night-50">{task.title}</p>
      </div>
      <Meta task={task} />
    </div>
  );
}

export default function TaskCard({ task, onClick }) {
  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition, isDragging } = useSortable({
    id: task.id,
  });
  const { activeTimerQuery } = useTimeTracking();
  const running = activeTimerQuery.data?.task === task.id;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Translate.toString(transform), transition }}
      {...listeners}
      className={clsx(
        cardBase,
        "group cursor-grab select-none transition-colors [-webkit-touch-callout:none] active:cursor-grabbing",
        running ? "border-[#34d399]/40" : "border-white/[0.07] hover:border-white/[0.16]",
        isDragging && "opacity-40",
      )}
    >
      <Labels labels={task.labels} />
      <div className="flex items-start gap-[10px]">
        <CompleteToggle task={task} className="mt-[1px]" />
        {/* The title opens the task. Its ::after covers the card, so a click
            anywhere opens it; the tick box and timer sit above that layer. */}
        <button
          ref={setActivatorNodeRef}
          type="button"
          onClick={onClick}
          aria-describedby={attributes["aria-describedby"]}
          className={clsx(
            "min-w-0 flex-1 text-left text-[13.5px] font-medium leading-[19px] after:absolute after:inset-0 after:rounded-[12px] focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-accent",
            task.completed ? "text-night-400" : "text-night-50",
          )}
        >
          {task.title}
        </button>
        <TimerButton task={task} />
      </div>
      <Meta task={task} running={running} />
    </div>
  );
}
