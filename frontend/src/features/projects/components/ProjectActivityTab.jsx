import { useMemo, useState } from "react";
import { format, isToday, isYesterday, startOfDay } from "date-fns";
import { History } from "lucide-react";
import { clsx } from "clsx";

import { useProjectActivities } from "../hooks/useProjects";
import { activityIcon } from "./activityLook";
import TabBody from "./TabBody";
import { Button, EmptyState, focusRing } from "@/components/app";

const dayLabel = (date) =>
  isToday(date)
    ? "Today"
    : isYesterday(date)
      ? "Yesterday"
      : format(date, "EEEE d MMMM");

const KINDS = [
  { id: "all", label: "Everything" },
  {
    id: "tasks",
    label: "Tasks",
    types: ["task_created", "task_completed", "task_updated", "task_moved"],
  },
  { id: "time", label: "Time", types: ["timer_started", "timer_stopped"] },
  { id: "files", label: "Files", types: ["file_uploaded"] },
];

const PAGE = 40;

export default function ProjectActivityTab({ project }) {
  const { activitiesQuery } = useProjectActivities(project.id);
  const [kind, setKind] = useState("all");
  const [shown, setShown] = useState(PAGE);

  const raw = activitiesQuery.data;
  const all = useMemo(
    () =>
      (raw?.results || raw || [])
        .filter((a) => a.project === project.id)
        .sort((a, b) => new Date(b.created_at) - new Date(a.created_at)),
    [raw, project.id],
  );

  const types = KINDS.find((k) => k.id === kind)?.types;
  const filtered = types
    ? all.filter((a) => types.includes(a.activity_type))
    : all;
  const visible = filtered.slice(0, shown);

  const days = useMemo(() => {
    const groups = [];
    visible.forEach((a) => {
      const day = startOfDay(new Date(a.created_at)).getTime();
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(a);
      else groups.push({ day, items: [a] });
    });
    return groups;
  }, [visible]);

  return (
    <TabBody>
      <div className="max-w-[880px]">
        <div
          role="group"
          aria-label="Show"
          className="flex flex-wrap gap-[4px]"
        >
          {KINDS.map((k) => (
            <button
              key={k.id}
              type="button"
              aria-pressed={kind === k.id}
              onClick={() => {
                setKind(k.id);
                setShown(PAGE);
              }}
              className={clsx(
                "inline-flex h-[34px] items-center rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                kind === k.id
                  ? "bg-white/[0.09] text-night-50"
                  : "text-night-300 hover:bg-white/[0.04] hover:text-night-50",
                focusRing,
              )}
            >
              {k.label}
            </button>
          ))}
        </div>

        {activitiesQuery.isLoading ? (
          <div className="mt-[24px] space-y-[12px]">
            {[0, 1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="h-[44px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={History}
            title="Nothing here yet"
            className="mt-[24px]"
          >
            New tasks, finished tasks, timers and files show up here as they
            happen.
          </EmptyState>
        ) : (
          <div className="mt-[20px] space-y-[24px]">
            {days.map(({ day, items }) => (
              <section key={day} aria-label={dayLabel(new Date(day))}>
                <h3 className="text-[12.5px] font-medium text-night-400">
                  {dayLabel(new Date(day))}
                </h3>
                <ol className="relative mt-[10px] space-y-[2px] before:absolute before:bottom-[18px] before:left-[15px] before:top-[18px] before:w-px before:bg-white/[0.07]">
                  {items.map((a) => {
                    const Icon = activityIcon(a.activity_type);
                    const done = a.activity_type === "task_completed";
                    return (
                      <li
                        key={a.id}
                        className="relative flex items-start gap-[14px] py-[7px]"
                      >
                        <span
                          className={clsx(
                            "relative grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full border bg-night-900",
                            done
                              ? "border-[#34d399]/30 text-[#34d399]"
                              : "border-white/[0.08] text-night-300",
                          )}
                        >
                          <Icon
                            className="h-[14px] w-[14px]"
                            aria-hidden="true"
                          />
                        </span>
                        <div className="min-w-0 flex-1 pt-[5px]">
                          <p className="text-[14px] leading-[20px] text-night-50">
                            {a.description}
                          </p>
                        </div>
                        <time
                          dateTime={a.created_at}
                          className="shrink-0 pt-[6px] text-[12.5px] tabular-nums text-night-400"
                        >
                          {format(new Date(a.created_at), "HH:mm")}
                        </time>
                      </li>
                    );
                  })}
                </ol>
              </section>
            ))}
            {filtered.length > shown && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => setShown((n) => n + PAGE)}
              >
                Show older
              </Button>
            )}
          </div>
        )}
      </div>
    </TabBody>
  );
}
