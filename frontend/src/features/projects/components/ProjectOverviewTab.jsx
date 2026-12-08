import { useEffect, useState } from "react";
import { differenceInCalendarDays, format, isToday, isYesterday } from "date-fns";
import { CalendarCheck, History, Square, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProjectIntelligence } from "../hooks/useProjectIntelligence";
import { useProjectActivities } from "../hooks/useProjects";
import { useTimeTracking } from "../hooks/useTimeTracking";
import { PRIORITY, dueText } from "../utils/projectStatus";
import { activityIcon } from "./activityLook";
import {
  Button,
  EmptyState,
  Meter,
  Panel,
  STATUS,
  Spinner,
  Stat,
  focusRing,
  formatMinutes,
  formatMoney,
  plural,
  toNumber,
} from "@/components/app";

function when(timestamp) {
  const date = new Date(timestamp);
  if (isToday(date)) return `Today, ${format(date, "HH:mm")}`;
  if (isYesterday(date)) return `Yesterday, ${format(date, "HH:mm")}`;
  return format(date, "EEE d MMM, HH:mm");
}

function clock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((part) => String(part).padStart(2, "0")).join(":");
}

// A timer running on one of this project's tasks.
function RunningTimer({ timer, onStop, stopping }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const elapsed = Math.max(0, Math.floor((now - new Date(timer.start_time).getTime()) / 1000));

  return (
    <div className="relative flex flex-col gap-[14px] overflow-hidden rounded-[20px] border border-[#34d399]/20 bg-[linear-gradient(120deg,rgba(52,211,153,0.10),rgba(52,211,153,0.02)_60%)] p-[18px] sm:flex-row sm:items-center sm:justify-between sm:p-[20px]">
      <div className="min-w-0">
        <p className="flex items-center gap-[8px] text-[13px] text-night-300">
          <span aria-hidden="true" className="h-[8px] w-[8px] rounded-full bg-[#34d399] shadow-[0_0_0_4px_rgba(52,211,153,0.15)]" />
          Timer running since {format(new Date(timer.start_time), "HH:mm")}
        </p>
        <p className="mt-[6px] truncate text-[16px] font-semibold">{timer.task_title || "Untitled task"}</p>
      </div>
      <div className="flex items-center gap-[14px]">
        <p className="font-brand-mono text-[26px] font-medium tabular-nums tracking-[-0.02em]">{clock(elapsed)}</p>
        <Button variant="primary" size="sm" onClick={onStop} disabled={stopping}>
          {stopping ? <Spinner /> : <Square className="h-[11px] w-[11px] fill-current" aria-hidden="true" />}
          Stop
        </Button>
      </div>
    </div>
  );
}

export default function ProjectOverviewTab({ project, onOpenTab }) {
  const { overviewQuery } = useProjectIntelligence(project.id);
  const { activitiesQuery } = useProjectActivities(project.id);
  const { activeTimerQuery, stopTimer } = useTimeTracking();

  const overview = overviewQuery.data || {};
  const productivity = overview.productivity || {};
  const delivery = overview.delivery || {};
  const budget = overview.budget || {};

  const rawActivities = activitiesQuery.data;
  const activities = (rawActivities?.results || rawActivities || []).filter((a) => a.project === project.id).slice(0, 6);
  const timer = activeTimerQuery.data;
  const timerHere = timer?.id && timer.is_running !== false && (timer.project === project.id || timer.project_name === project.name);

  // Every task from every list on the board.
  const lists = [...(project.task_lists || [])].sort((a, b) => a.position - b.position);
  const tasks = lists.flatMap((list) => (list.tasks || []).map((task) => ({ ...task, listName: list.name })));
  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const progress = total ? Math.round((done / total) * 100) : 0;
  const open = total - done;
  const overdue = toNumber(delivery.overdue_tasks);

  const upcoming = tasks
    .filter((t) => !t.completed && t.due_date)
    .map((t) => ({ ...t, days: differenceInCalendarDays(new Date(t.due_date), new Date()) }))
    .sort((a, b) => a.days - b.days)
    .slice(0, 6);

  const loggedMinutes = toNumber(productivity.time_logged_minutes);
  const rate = toNumber(productivity.effective_hourly_rate);
  const hasBudget = project.budget !== null && project.budget !== undefined && toNumber(budget.budget) > 0;
  const budgetUsed = toNumber(budget.budget_usage_percentage);

  const stop = async () => {
    try {
      await stopTimer.mutateAsync(timer.id);
      toast.success("Timer stopped and time logged");
    } catch {
      toast.error("Couldn't stop the timer");
    }
  };

  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto w-full max-w-[1320px] space-y-[16px] px-[16px] pb-[64px] pt-[24px] sm:px-[24px] lg:px-[40px] xl:space-y-[20px]">
        {timerHere && <RunningTimer timer={timer} onStop={stop} stopping={stopTimer.isPending} />}

        <div className="grid grid-cols-2 gap-[10px] sm:gap-[16px] xl:grid-cols-4 xl:gap-[20px]">
          <Stat
            label="Progress"
            value={`${progress}%`}
            note={
              <>
                <Meter value={progress} label="Tasks done" className="mb-[8px]" />
                {total ? `${done} of ${plural(total, "task")} done` : "No tasks yet"}
              </>
            }
          />
          <Stat
            label="Open tasks"
            value={open}
            note={
              overdue > 0 ? (
                <span className="inline-flex items-center gap-[5px] text-night-50">
                  <TriangleAlert className="h-[13px] w-[13px]" style={{ color: STATUS.warning }} aria-hidden="true" />
                  {overdue} overdue
                </span>
              ) : (
                "None overdue"
              )
            }
          />
          <Stat
            label="Time logged"
            value={formatMinutes(loggedMinutes)}
            note={rate > 0 ? `Earning ${formatMoney(rate, 0)} an hour so far` : "Start a timer from any task"}
          />
          {hasBudget ? (
            <Stat
              label="Budget used"
              value={`${Math.round(budgetUsed)}%`}
              note={
                <>
                  <Meter
                    value={budgetUsed}
                    tone={budget.is_over_budget ? "danger" : budgetUsed >= 85 ? "warning" : "accent"}
                    label="Budget used"
                    className="mb-[8px]"
                  />
                  {budget.is_over_budget
                    ? `${formatMoney(Math.abs(toNumber(budget.remaining_budget)), 0)} over budget`
                    : `${formatMoney(budget.remaining_budget, 0)} left`}
                </>
              }
            />
          ) : (
            <Stat
              label="Budget"
              value="Not set"
              valueClassName="text-[20px] sm:text-[22px]"
              note={
                <button
                  type="button"
                  onClick={() => onOpenTab?.("budget")}
                  className="font-medium text-accent hover:underline"
                >
                  Set a budget
                </button>
              }
            />
          )}
        </div>

        <div className="grid gap-[16px] xl:grid-cols-12 xl:gap-[20px]">
          <div className="space-y-[16px] xl:col-span-7 xl:space-y-[20px]">
            <Panel title="About this project">
              {project.description ? (
                <p className="whitespace-pre-line text-[14px] leading-[22px] text-night-300">{project.description}</p>
              ) : (
                <p className="text-[14px] text-night-400">No description.</p>
              )}
              <dl className="mt-[20px] grid grid-cols-2 gap-x-[16px] gap-y-[16px] border-t border-white/[0.06] pt-[18px] sm:grid-cols-3">
                <div>
                  <dt className="text-[12.5px] text-night-400">Started</dt>
                  <dd className="mt-[3px] text-[14px] font-medium">
                    {project.start_date ? format(new Date(project.start_date), "d MMM yyyy") : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-night-400">Due</dt>
                  <dd className="mt-[3px] text-[14px] font-medium">
                    {project.due_date ? format(new Date(project.due_date), "d MMM yyyy") : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[12.5px] text-night-400">At this pace, done by</dt>
                  <dd className="mt-[3px] text-[14px] font-medium">
                    {open > 0 && delivery.estimated_completion_date
                      ? format(new Date(delivery.estimated_completion_date), "d MMM yyyy")
                      : "—"}
                  </dd>
                </div>
              </dl>
            </Panel>

            <Panel
              title="Where the work is"
              description="Tasks in each list on the board"
              action={
                <button
                  type="button"
                  onClick={() => onOpenTab?.("board")}
                  className={clsx("rounded-[6px] text-[13px] font-medium text-night-300 hover:text-night-50", focusRing)}
                >
                  Open board
                </button>
              }
            >
              {lists.length === 0 ? (
                <p className="text-[14px] text-night-400">No lists yet. Add one on the board.</p>
              ) : (
                <ul role="list" className="space-y-[14px]">
                  {lists.map((list) => {
                    const count = list.tasks?.length || 0;
                    const listDone = (list.tasks || []).filter((t) => t.completed).length;
                    return (
                      <li key={list.id} className="grid grid-cols-[minmax(0,140px)_minmax(0,1fr)_auto] items-center gap-[14px]">
                        <span className="truncate text-[13.5px] text-night-300">{list.name}</span>
                        <span className="h-[10px] rounded-r-[4px] bg-white/[0.03]">
                          {count > 0 && (
                            <span
                              className="block h-full rounded-r-[4px] bg-accent"
                              style={{ width: `${(count / Math.max(...lists.map((l) => l.tasks?.length || 0), 1)) * 100}%` }}
                            />
                          )}
                        </span>
                        <span className="w-[86px] text-right text-[13px] tabular-nums text-night-50">
                          {plural(count, "task")}
                          {listDone > 0 && listDone < count && <span className="sr-only">, {listDone} done</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>
          </div>

          <div className="space-y-[16px] xl:col-span-5 xl:space-y-[20px]">
            <Panel title="Coming up" description="Open tasks by due date">
              {upcoming.length === 0 ? (
                <EmptyState icon={CalendarCheck} title="Nothing due" className="py-[20px]">
                  Give tasks a due date and they'll line up here.
                </EmptyState>
              ) : (
                <ul role="list" className="space-y-[2px]">
                  {upcoming.map((task) => {
                    const date = new Date(task.due_date);
                    const late = task.days < 0;
                    return (
                      <li key={task.id}>
                        <button
                          type="button"
                          onClick={() => onOpenTab?.("tasks")}
                          className={clsx(
                            "-mx-[10px] flex w-[calc(100%+20px)] items-center gap-[14px] rounded-[14px] px-[10px] py-[9px] text-left transition-colors hover:bg-white/[0.04]",
                            focusRing,
                          )}
                        >
                          <span className="flex h-[48px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[12px] border border-white/[0.07] bg-white/[0.03]">
                            <span className="font-brand-mono text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-night-400">
                              {format(date, "EEE")}
                            </span>
                            <span className="mt-[5px] text-[17px] font-semibold leading-none">{format(date, "d")}</span>
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block truncate text-[14px] font-medium">{task.title}</span>
                            <span className="mt-[2px] flex items-center gap-[6px] truncate text-[12.5px] text-night-400">
                              <span
                                aria-hidden="true"
                                className="h-[6px] w-[6px] shrink-0 rounded-full"
                                style={{ background: PRIORITY[task.priority]?.color || PRIORITY.medium.color }}
                              />
                              {task.listName}
                            </span>
                          </span>
                          <span
                            className={clsx(
                              "inline-flex shrink-0 items-center gap-[5px] text-[12.5px]",
                              late ? "text-night-50" : "text-night-300",
                            )}
                          >
                            {late && (
                              <TriangleAlert className="h-[13px] w-[13px]" style={{ color: STATUS.warning }} aria-hidden="true" />
                            )}
                            {dueText(task.days)}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel
              title="Recent activity"
              action={
                <button
                  type="button"
                  onClick={() => onOpenTab?.("activity")}
                  className={clsx("rounded-[6px] text-[13px] font-medium text-night-300 hover:text-night-50", focusRing)}
                >
                  See all
                </button>
              }
            >
              {activitiesQuery.isLoading ? (
                <div className="py-[20px] text-center text-night-400">
                  <Spinner />
                </div>
              ) : activities.length === 0 ? (
                <EmptyState icon={History} title="Nothing yet" className="py-[20px]">
                  Finished tasks, timers and files will show up here.
                </EmptyState>
              ) : (
                <ol role="list">
                  {activities.map((activity, index) => {
                    const Icon = activityIcon(activity.activity_type);
                    return (
                      <li key={activity.id} className="relative flex gap-[12px] py-[8px]">
                        {index < activities.length - 1 && (
                          <span aria-hidden="true" className="absolute bottom-[-6px] left-[15px] top-[38px] w-px bg-white/[0.08]" />
                        )}
                        <span className="relative z-10 grid h-[30px] w-[30px] shrink-0 place-items-center rounded-full bg-night-800 ring-1 ring-inset ring-white/[0.08]">
                          <Icon className="h-[14px] w-[14px] text-night-300" aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] leading-[19px]">{activity.description}</span>
                          <span className="mt-[3px] block text-[12px] text-night-400">{when(activity.created_at)}</span>
                        </span>
                      </li>
                    );
                  })}
                </ol>
              )}
            </Panel>
          </div>
        </div>
      </div>
    </div>
  );
}
