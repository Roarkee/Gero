import { Link } from "react-router-dom";
import { CalendarCheck } from "lucide-react";
import { clsx } from "clsx";
import { differenceInCalendarDays, format, parseISO } from "date-fns";
import { EmptyNote, Panel, focusRing } from "./ui";

function whenText(dateString) {
  const days = differenceInCalendarDays(parseISO(dateString), new Date());
  if (days <= 0) return "Today";
  if (days === 1) return "Tomorrow";
  return `In ${days} days`;
}

function initials(name = "") {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join("");
}

// The next tasks with a due date, and clients the freelancer is waiting on.
export default function ComingUpCard({ tasks = [], waitingOn = [], className }) {
  return (
    <Panel title="Coming up" description="Your next tasks with a due date" className={className}>
      {tasks.length === 0 ? (
        <EmptyNote icon={CalendarCheck} title="Nothing due">
          Tasks you give a due date will line up here.
        </EmptyNote>
      ) : (
        <ul role="list" className="space-y-[2px]">
          {tasks.map((task) => {
            const date = task.due_date ? parseISO(task.due_date) : null;
            return (
              <li key={task.id}>
                <Link
                  to={`/projects/${task.project_id}?tab=tasks`}
                  className={clsx(
                    "-mx-[10px] flex items-center gap-[14px] rounded-[14px] px-[10px] py-[9px] transition-colors hover:bg-white/[0.04]",
                    focusRing,
                  )}
                >
                  <span className="flex h-[48px] w-[46px] shrink-0 flex-col items-center justify-center rounded-[12px] border border-white/[0.07] bg-white/[0.03]">
                    <span className="font-brand-mono text-[10px] font-medium uppercase leading-none tracking-[0.08em] text-night-400">
                      {date ? format(date, "EEE") : "—"}
                    </span>
                    <span className="mt-[5px] text-[17px] font-semibold leading-none text-night-50">
                      {date ? format(date, "d") : ""}
                    </span>
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14px] font-medium text-night-50">{task.task_title}</span>
                    <span className="mt-[2px] block truncate text-[12.5px] text-night-400">{task.project_name}</span>
                  </span>
                  {task.due_date && (
                    <span className="shrink-0 text-[12.5px] text-night-300">{whenText(task.due_date)}</span>
                  )}
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {waitingOn.length > 0 && (
        <div className="mt-[18px] border-t border-white/[0.06] pt-[16px]">
          <h3 className="font-brand-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-night-400">
            Waiting to hear back
          </h3>
          <ul role="list" className="mt-[8px] space-y-[2px]">
            {waitingOn.map((client) => (
              <li key={client.id}>
                <Link
                  to={`/clients/${client.id}`}
                  className={clsx(
                    "-mx-[10px] flex items-center gap-[12px] rounded-[12px] px-[10px] py-[8px] transition-colors hover:bg-white/[0.04]",
                    focusRing,
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full bg-white/[0.07] text-[11.5px] font-semibold text-night-50"
                  >
                    {initials(client.client_name)}
                  </span>
                  <span className="min-w-0 flex-1 truncate text-[14px] font-medium text-night-50">{client.client_name}</span>
                  {client.last_activity_date && (
                    <span className="shrink-0 text-[12.5px] text-night-400">
                      Updated {format(parseISO(client.last_activity_date), "d MMM")}
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Panel>
  );
}
