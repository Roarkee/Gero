import { useMemo, useState } from "react";
import { CalendarDays, Flag, ListChecks, Search, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";

import { PRIORITY, PRIORITY_OPTIONS } from "../utils/projectStatus";
import TaskDetailDrawer from "./TaskDetailDrawer";
import { CompleteToggle, taskDue } from "./TaskCard";
import TabBody from "./TabBody";
import { EmptyState, STATUS, Select, focusRing, formatMinutes, inputClass } from "@/components/app";

const PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };

function TaskRow({ task, onOpen }) {
  const due = taskDue(task);
  const subtasks = task.subtasks || [];
  const doneSubtasks = subtasks.filter((s) => s.completed).length;
  const priority = PRIORITY[task.priority];

  return (
    <li className="group relative flex items-start gap-[12px] px-[16px] py-[13px] transition-colors hover:bg-white/[0.025] sm:px-[20px]">
      <CompleteToggle task={task} className="mt-[1px]" />
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={onOpen}
          className={clsx(
            "block max-w-full text-left text-[14px] font-medium leading-[20px] after:absolute after:inset-0 focus-visible:outline-none focus-visible:after:ring-2 focus-visible:after:ring-inset focus-visible:after:ring-accent",
            task.completed ? "text-night-400" : "text-night-50",
          )}
        >
          {task.title}
        </button>
        <p className="mt-[3px] flex flex-wrap items-center gap-x-[12px] gap-y-[3px] text-[12.5px] text-night-400">
          <span>{task.listName}</span>
          {subtasks.length > 0 && (
            <span className="inline-flex items-center gap-[4px]">
              <ListChecks className="h-[12px] w-[12px]" aria-hidden="true" />
              {doneSubtasks}/{subtasks.length}
              <span className="sr-only">subtasks done</span>
            </span>
          )}
          {task.labels?.map((label) => (
            <span key={label.id} className="inline-flex items-center gap-[5px]">
              <span aria-hidden="true" className="h-[6px] w-[6px] rounded-full" style={{ background: label.color }} />
              {label.name}
            </span>
          ))}
          {/* On small screens the columns fold in here. */}
          {due && (
            <span className={clsx("inline-flex items-center gap-[4px] md:hidden", due.late && "text-night-50")}>
              {due.late ? (
                <TriangleAlert className="h-[12px] w-[12px]" style={{ color: STATUS.warning }} aria-hidden="true" />
              ) : (
                <CalendarDays className="h-[12px] w-[12px]" aria-hidden="true" />
              )}
              {due.label}
            </span>
          )}
        </p>
      </div>

      <span
        className={clsx(
          "hidden w-[96px] shrink-0 items-center gap-[6px] pt-[2px] text-[13px] sm:inline-flex",
          task.priority === "high" || task.priority === "urgent" ? "text-night-50" : "text-night-300",
        )}
      >
        <Flag className="h-[13px] w-[13px]" style={{ color: priority?.color }} aria-hidden="true" />
        {priority?.label ?? "—"}
      </span>
      <span className={clsx("hidden w-[110px] shrink-0 pt-[2px] text-[13px] md:block", due?.late ? "text-night-50" : "text-night-300")}>
        {due ? (
          <span className="inline-flex items-center gap-[6px]">
            {due.late && <TriangleAlert className="h-[13px] w-[13px]" style={{ color: STATUS.warning }} aria-hidden="true" />}
            {due.label}
            {due.late && <span className="sr-only">, late</span>}
          </span>
        ) : (
          <span className="text-night-400">No date</span>
        )}
      </span>
      <span className="hidden w-[76px] shrink-0 pt-[2px] text-right text-[13px] tabular-nums text-night-300 lg:block">
        {task.total_minutes > 0 ? formatMinutes(task.total_minutes) : <span className="text-night-400">—</span>}
      </span>
    </li>
  );
}

export default function ProjectTasksTab({ project }) {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("open");
  const [priority, setPriority] = useState("all");
  const [selectedTaskId, setSelectedTaskId] = useState(null);

  const allTasks = useMemo(
    () =>
      [...(project?.task_lists || [])]
        .sort((a, b) => a.position - b.position)
        .flatMap((list, listIndex) =>
          (list.tasks || []).map((task) => ({ ...task, listName: list.name, listIndex })),
        ),
    [project],
  );

  const counts = useMemo(() => {
    const open = allTasks.filter((t) => !t.completed);
    return {
      open: open.length,
      done: allTasks.length - open.length,
      all: allTasks.length,
      late: open.filter((t) => taskDue(t)?.late).length,
    };
  }, [allTasks]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    const time = (t) => (t.due_date ? new Date(t.due_date).getTime() : Infinity);
    return allTasks
      .filter((t) => (status === "all" ? true : status === "done" ? t.completed : !t.completed))
      .filter((t) => priority === "all" || t.priority === priority)
      .filter((t) => !q || t.title.toLowerCase().includes(q) || (t.description || "").toLowerCase().includes(q))
      .sort(
        (a, b) =>
          Number(a.completed) - Number(b.completed) ||
          time(a) - time(b) ||
          (PRIORITY_RANK[a.priority] ?? 9) - (PRIORITY_RANK[b.priority] ?? 9) ||
          a.listIndex - b.listIndex ||
          a.position - b.position,
      );
  }, [allTasks, status, priority, search]);

  const selectedTask = allTasks.find((t) => t.id === selectedTaskId) || null;

  return (
    <TabBody>
      <div className="flex flex-wrap items-center gap-[12px]">
        <div className="relative min-w-0 flex-1 sm:max-w-[300px]">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
          />
          <input
            type="search"
            aria-label="Search tasks"
            placeholder="Search tasks"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(inputClass, "pl-[36px]")}
          />
        </div>
        <div role="group" aria-label="Show tasks" className="order-last flex w-full gap-[4px] sm:order-none sm:w-auto">
          {[
            { id: "open", label: "Open" },
            { id: "done", label: "Done" },
            { id: "all", label: "All" },
          ].map((f) => (
            <button
              key={f.id}
              type="button"
              aria-pressed={status === f.id}
              onClick={() => setStatus(f.id)}
              className={clsx(
                "inline-flex h-[36px] items-center gap-[7px] rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                status === f.id ? "bg-white/[0.09] text-night-50" : "text-night-300 hover:bg-white/[0.04] hover:text-night-50",
                focusRing,
              )}
            >
              {f.label}
              <span className="text-[12px] tabular-nums text-night-400">{counts[f.id]}</span>
            </button>
          ))}
        </div>
        <Select
          aria-label="Priority"
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="w-[140px] sm:ml-auto sm:w-[160px]"
        >
          <option value="all">Any priority</option>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {PRIORITY[p].label}
            </option>
          ))}
        </Select>
      </div>

      {counts.late > 0 && status !== "done" && (
        <p className="mt-[14px] inline-flex items-center gap-[7px] text-[13px] text-night-300">
          <TriangleAlert className="h-[14px] w-[14px]" style={{ color: STATUS.warning }} aria-hidden="true" />
          {counts.late === 1 ? "1 open task is past its due date." : `${counts.late} open tasks are past their due date.`}
        </p>
      )}

      <section aria-label="Tasks" className="mt-[16px] overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
        <div className="flex items-center gap-[12px] border-b border-white/[0.06] px-[16px] py-[11px] text-[12px] text-night-400 sm:px-[20px]">
          <span className="w-[18px]" />
          <span className="flex-1">Task</span>
          <span className="hidden w-[96px] sm:block">Priority</span>
          <span className="hidden w-[110px] md:block">Due</span>
          <span className="hidden w-[76px] text-right lg:block">Time</span>
        </div>
        {visible.length === 0 ? (
          <EmptyState icon={allTasks.length ? Search : ListChecks} title={allTasks.length ? "No tasks match" : "No tasks yet"}>
            {allTasks.length
              ? status === "open" && counts.open === 0
                ? "Everything here is done."
                : "Try another word or priority."
              : "Add tasks from the board, one list per stage of the work."}
          </EmptyState>
        ) : (
          <ul className="divide-y divide-white/[0.05]">
            {visible.map((task) => (
              <TaskRow key={task.id} task={task} onOpen={() => setSelectedTaskId(task.id)} />
            ))}
          </ul>
        )}
      </section>

      <TaskDetailDrawer
        isOpen={!!selectedTask}
        onClose={() => setSelectedTaskId(null)}
        task={selectedTask}
        listName={selectedTask?.listName}
        projectId={project.id}
      />
    </TabBody>
  );
}
