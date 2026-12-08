import { useRef, useState } from "react";
import { Dialog, DialogBackdrop, DialogPanel, DialogTitle } from "@headlessui/react";
import { format } from "date-fns";
import { Check, Clock, Play, Plus, Square, Trash2, X } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useSubtasks, useTasks } from "../hooks/useTasks";
import { useTimeTracking } from "../hooks/useTimeTracking";
import { PRIORITY, PRIORITY_OPTIONS } from "../utils/projectStatus";
import LabelSelector from "./LabelSelector";
import { CompleteToggle, taskDue } from "./TaskCard";
import {
  Button,
  Eyebrow,
  Modal,
  Select,
  Spinner,
  STATUS,
  focusRing,
  formatMinutes,
  inputClass,
  textareaClass,
} from "@/components/app";

const errorText = (err, fallback) => {
  const data = err?.response?.data;
  return data?.non_field_errors?.[0] || data?.due_date?.[0] || data?.detail || data?.error || fallback;
};

function Row({ label, children }) {
  return (
    <div className="grid grid-cols-[96px_1fr] items-center gap-[12px]">
      <dt className="text-[13px] text-night-400">{label}</dt>
      <dd className="min-w-0">{children}</dd>
    </div>
  );
}

function TimerBlock({ task }) {
  const { activeTimerQuery, startTimer, stopTimer } = useTimeTracking();
  const timer = activeTimerQuery.data;
  const running = timer?.task === task.id;
  const busy = startTimer.isPending || stopTimer.isPending;
  const minutes = task.total_minutes || 0;
  const onError = (err) => toast.error(errorText(err, "Couldn't change the timer"));

  return (
    <div
      className={clsx(
        "flex items-center justify-between gap-[12px] rounded-[14px] border px-[14px] py-[12px]",
        running ? "border-[#34d399]/30 bg-[#34d399]/[0.06]" : "border-white/[0.07] bg-white/[0.02]",
      )}
    >
      <div className="flex min-w-0 items-center gap-[10px]">
        {running ? (
          <span aria-hidden="true" className="h-[8px] w-[8px] shrink-0 rounded-full bg-[#34d399]" />
        ) : (
          <Clock className="h-[16px] w-[16px] shrink-0 text-night-400" aria-hidden="true" />
        )}
        <p className="text-[13.5px] text-night-300">
          {running ? (
            <span className="font-medium text-[#6ee7b7]">Timer running</span>
          ) : minutes > 0 ? (
            <>
              <span className="font-medium tabular-nums text-night-50">{formatMinutes(minutes)}</span> logged
            </>
          ) : (
            "No time logged yet"
          )}
        </p>
      </div>
      {running ? (
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => stopTimer.mutate(timer.id, { onError })}>
          {busy ? <Spinner className="h-[12px] w-[12px]" /> : <Square className="h-[12px] w-[12px] fill-current" aria-hidden="true" />}
          Stop
        </Button>
      ) : (
        <Button size="sm" variant="secondary" disabled={busy} onClick={() => startTimer.mutate({ task_id: task.id }, { onError })}>
          {busy ? <Spinner className="h-[12px] w-[12px]" /> : <Play className="h-[12px] w-[12px] fill-current" aria-hidden="true" />}
          Start timer
        </Button>
      )}
    </div>
  );
}

function Subtasks({ task }) {
  const { createSubtask, updateSubtask, deleteSubtask } = useSubtasks();
  const [draft, setDraft] = useState("");
  const subtasks = task.subtasks || [];
  const done = subtasks.filter((s) => s.completed).length;

  const add = (e) => {
    e.preventDefault();
    const todo = draft.trim();
    if (!todo) return;
    createSubtask.mutate({ todo, task: task.id }, { onError: () => toast.error("Couldn't add the subtask") });
    setDraft("");
  };

  return (
    <section>
      <div className="flex items-baseline justify-between">
        <Eyebrow>Subtasks</Eyebrow>
        {subtasks.length > 0 && (
          <span className="text-[12.5px] tabular-nums text-night-400">
            {done} of {subtasks.length} done
          </span>
        )}
      </div>
      <ul className="mt-[10px] space-y-[2px]">
        {subtasks.map((st) => {
          const isTemp = String(st.id).startsWith("temp-");
          return (
            <li key={st.id} className="group flex items-center gap-[10px] rounded-[10px] px-[6px] py-[6px] hover:bg-white/[0.03]">
              <button
                type="button"
                role="checkbox"
                aria-checked={!!st.completed}
                aria-label={st.todo}
                disabled={isTemp}
                onClick={() => updateSubtask.mutate({ id: st.id, completed: !st.completed })}
                className={clsx(
                  "grid h-[16px] w-[16px] shrink-0 place-items-center rounded-[5px] border-[1.5px] transition-colors",
                  st.completed ? "border-[#34d399] bg-[#34d399] text-night-900" : "border-night-400 text-transparent hover:border-night-50",
                  focusRing,
                )}
              >
                <Check className="h-[11px] w-[11px]" strokeWidth={3} aria-hidden="true" />
              </button>
              <span className={clsx("min-w-0 flex-1 text-[13.5px]", st.completed ? "text-night-400 line-through" : "text-night-50")}>
                {st.todo}
              </span>
              {!isTemp && (
                <button
                  type="button"
                  onClick={() => deleteSubtask.mutate(st.id)}
                  className={clsx(
                    "grid h-[24px] w-[24px] place-items-center rounded-[6px] text-night-400 opacity-0 transition-opacity hover:bg-white/[0.06] hover:text-night-50 focus-visible:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-100",
                    focusRing,
                  )}
                >
                  <X className="h-[13px] w-[13px]" aria-hidden="true" />
                  <span className="sr-only">Remove {st.todo}</span>
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <form onSubmit={add} className="mt-[6px] flex items-center gap-[10px] rounded-[10px] px-[6px] focus-within:bg-white/[0.04]">
        <Plus className="h-[16px] w-[16px] shrink-0 text-night-400" aria-hidden="true" />
        <input
          type="text"
          aria-label="Add a subtask"
          placeholder="Add a subtask"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          className="h-[34px] min-w-0 flex-1 border-0 bg-transparent px-0 text-[13.5px] text-night-50 placeholder:text-night-400 focus:outline-none focus:ring-0"
        />
      </form>
    </section>
  );
}

// Keyed by task id, so the editable fields start fresh for each task.
function TaskDetail({ task, listName, projectId, onClose }) {
  const { updateTask, deleteTask } = useTasks();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || "");
  const [estimate, setEstimate] = useState(task.estimated_hours ?? "");
  const [confirmDelete, setConfirmDelete] = useState(false);
  const due = taskDue(task);

  const save = (changes, fallback = "Couldn't save the change") =>
    updateTask.mutate({ id: task.id, ...changes }, { onError: (err) => toast.error(errorText(err, fallback)) });

  const saveTitle = () => {
    const next = title.trim();
    if (!next) return setTitle(task.title);
    if (next !== task.title) save({ title: next });
  };

  const remove = () => {
    deleteTask.mutate(task.id, {
      onSuccess: () => toast.success("Task deleted"),
      onError: () => toast.error("Couldn't delete the task"),
    });
    setConfirmDelete(false);
    onClose();
  };

  return (
    <>
      <div className="flex items-center gap-[10px] border-b border-white/[0.06] px-[20px] py-[14px] sm:px-[24px]">
        <p className="min-w-0 flex-1 truncate text-[13px] text-night-400">
          {listName ? (
            <>
              In <span className="text-night-300">{listName}</span>
            </>
          ) : (
            "Task"
          )}
        </p>
        <Button variant="danger-ghost" size="icon-sm" onClick={() => setConfirmDelete(true)} title="Delete task">
          <Trash2 className="h-[16px] w-[16px]" aria-hidden="true" />
          <span className="sr-only">Delete task</span>
        </Button>
        <Button variant="ghost" size="icon-sm" onClick={onClose}>
          <X className="h-[17px] w-[17px]" aria-hidden="true" />
          <span className="sr-only">Close</span>
        </Button>
      </div>

      <div className="flex-1 space-y-[26px] overflow-y-auto px-[20px] py-[22px] sm:px-[24px]">
        <div className="flex items-start gap-[12px]">
          <CompleteToggle task={task} size={22} className="mt-[7px]" />
          <div className="min-w-0 flex-1">
            <DialogTitle className="sr-only">{task.title}</DialogTitle>
            <textarea
              aria-label="Task title"
              rows={1}
              value={title}
              onChange={(e) => setTitle(e.target.value.replace(/\n/g, ""))}
              onBlur={saveTitle}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  e.currentTarget.blur();
                }
                if (e.key === "Escape") {
                  e.stopPropagation();
                  setTitle(task.title);
                }
              }}
              className={clsx(
                "block w-full resize-none rounded-[8px] border border-transparent bg-transparent px-[6px] py-[2px] text-[20px] font-semibold leading-[28px] tracking-[-0.02em] [field-sizing:content] hover:border-white/[0.08] focus:border-accent/60 focus:outline-none focus:ring-0",
                task.completed ? "text-night-300" : "text-night-50",
              )}
            />
            {task.completed && <p className="mt-[4px] px-[6px] text-[13px] text-[#6ee7b7]">Done</p>}
          </div>
        </div>

        <TimerBlock task={task} />

        <dl className="space-y-[10px]">
          <Row label="Priority">
            <Select
              aria-label="Priority"
              value={task.priority || "medium"}
              onChange={(e) => save({ priority: e.target.value })}
              className="max-w-[220px]"
            >
              {PRIORITY_OPTIONS.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY[p].label}
                </option>
              ))}
            </Select>
          </Row>
          <Row label="Due">
            <div className="flex items-center gap-[10px]">
              <input
                type="date"
                aria-label="Due date"
                value={task.due_date ? format(new Date(task.due_date), "yyyy-MM-dd") : ""}
                onChange={(e) =>
                  save({ due_date: e.target.value ? `${e.target.value}T00:00:00` : null }, "Couldn't change the due date")
                }
                className={clsx(inputClass, "max-w-[220px]")}
              />
              {due?.late && (
                <span className="inline-flex items-center gap-[5px] text-[12.5px] text-night-50">
                  <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full" style={{ background: STATUS.warning }} />
                  Late
                </span>
              )}
            </div>
          </Row>
          <Row label="Estimate">
            <div className="relative max-w-[220px]">
              <input
                type="number"
                min="0"
                step="0.5"
                inputMode="decimal"
                aria-label="Estimate in hours"
                placeholder="0"
                value={estimate}
                onChange={(e) => setEstimate(e.target.value)}
                onBlur={() => {
                  const next = estimate === "" ? null : Number(estimate);
                  const current = task.estimated_hours == null ? null : Number(task.estimated_hours);
                  if (next !== current) save({ estimated_hours: next });
                }}
                className={clsx(inputClass, "pr-[52px]")}
              />
              <span className="pointer-events-none absolute right-[12px] top-1/2 -translate-y-1/2 text-[13px] text-night-400">
                hours
              </span>
            </div>
          </Row>
          <Row label="Labels">
            <LabelSelector
              projectId={projectId}
              selectedLabels={task.labels || []}
              onChange={(ids) => save({ labels: ids }, "Couldn't change the labels")}
            />
          </Row>
        </dl>

        <section>
          <Eyebrow>Notes</Eyebrow>
          <textarea
            aria-label="Notes"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            onBlur={() => description !== (task.description || "") && save({ description })}
            placeholder="Details, links, what the client asked for"
            className={clsx(textareaClass, "mt-[10px] min-h-[104px]")}
          />
        </section>

        <Subtasks task={task} />
      </div>

      <Modal
        open={confirmDelete}
        onClose={() => setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title="Delete this task?"
        description={
          task.total_minutes > 0
            ? `“${task.title}”, its subtasks and the ${formatMinutes(task.total_minutes)} logged on it will be deleted. This can't be undone.`
            : `“${task.title}” and its subtasks will be deleted. This can't be undone.`
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove}>
              Delete task
            </Button>
          </>
        }
      />
    </>
  );
}

export default function TaskDetailDrawer({ task, isOpen, onClose, projectId, listName }) {
  // Keep showing the last task while the panel slides away.
  const last = useRef(task);
  if (task) last.current = task;
  const shown = task || last.current;

  return (
    <Dialog open={isOpen && !!shown} onClose={onClose} className="relative z-50">
      <DialogBackdrop
        transition
        className="fixed inset-0 bg-night-950/60 transition-opacity duration-200 data-[closed]:opacity-0"
      />
      <div className="fixed inset-y-0 right-0 flex w-full max-w-[480px]">
        <DialogPanel
          transition
          className="flex w-full flex-col border-l border-white/[0.08] bg-night-800 font-brand text-night-50 shadow-[-24px_0_60px_-20px_rgba(0,0,0,0.8)] transition duration-200 ease-out data-[closed]:translate-x-[24px] data-[closed]:opacity-0"
        >
          {shown && <TaskDetail key={shown.id} task={shown} listName={listName} projectId={projectId} onClose={onClose} />}
        </DialogPanel>
      </div>
    </Dialog>
  );
}
