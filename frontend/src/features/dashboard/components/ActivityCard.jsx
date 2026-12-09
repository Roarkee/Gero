import { Link } from "react-router-dom";
import {
  Activity,
  Banknote,
  Briefcase,
  CircleCheck,
  FileText,
  Pencil,
  Plus,
  Timer,
  Users,
} from "lucide-react";
import { clsx } from "clsx";
import { format, isToday, isYesterday } from "date-fns";
import { EmptyNote, Panel, STATUS, focusRing } from "./ui";

function activityLook(type = "") {
  const t = type.toLowerCase();
  if (t.includes("paid") || t.includes("payment")) return { icon: Banknote, color: STATUS.good };
  if (t.includes("completed")) return { icon: CircleCheck, color: "rgb(var(--accent))" };
  if (t.includes("timer") || t.includes("time")) return { icon: Timer };
  if (t.includes("invoice")) return { icon: FileText };
  if (t.includes("client")) return { icon: Users };
  if (t.includes("project")) return { icon: Briefcase };
  if (t.includes("create")) return { icon: Plus };
  if (t.includes("update") || t.includes("moved")) return { icon: Pencil };
  return { icon: Activity };
}

function when(timestamp) {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "";
  if (isToday(date)) return `Today, ${format(date, "HH:mm")}`;
  if (isYesterday(date)) return `Yesterday, ${format(date, "HH:mm")}`;
  return format(date, "EEE d MMM");
}

function targetOf(activity) {
  if (!activity.related_id) return null;
  if (activity.model === "project") return `/projects/${activity.related_id}`;
  if (activity.model === "client") return `/clients/${activity.related_id}`;
  return null;
}

// The latest things that happened across projects and clients.
// `wide` lays the feed out in two columns for a full-width card.
export default function ActivityCard({ activities = [], wide = false, className }) {
  const items = activities.slice(0, 8);
  return (
    <Panel title="Recent activity" className={className}>
      {items.length === 0 ? (
        <EmptyNote icon={Activity} title="Nothing yet">
          Payments, finished tasks and timers will appear here as they happen.
        </EmptyNote>
      ) : (
        <ol role="list" className={clsx(wide && "lg:columns-2 lg:gap-x-[48px]")}>
          {items.map((activity, index) => {
            const { icon: Icon, color } = activityLook(activity.type);
            const to = targetOf(activity);
            const content = (
              <>
                <span className="relative z-10 grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full bg-night-800 ring-1 ring-inset ring-fg/[0.08]">
                  <Icon
                    className="h-[15px] w-[15px] text-night-300"
                    style={color ? { color } : undefined}
                    aria-hidden="true"
                  />
                </span>
                <span className="min-w-0 flex-1 pt-[1px]">
                  <span className="block text-[13.5px] leading-[19px] text-night-50">{activity.description}</span>
                  <span className="mt-[3px] block text-[12px] text-night-400">{when(activity.timestamp)}</span>
                </span>
              </>
            );
            return (
              <li key={activity.id} className="relative break-inside-avoid">
                {!wide && index < items.length - 1 && (
                  <span aria-hidden="true" className="absolute bottom-[-6px] left-[16px] top-[38px] w-px bg-fg/[0.08]" />
                )}
                {to ? (
                  <Link
                    to={to}
                    className={clsx(
                      "-mx-[8px] flex gap-[12px] rounded-[12px] px-[8px] py-[8px] transition-colors hover:bg-fg/[0.035]",
                      focusRing,
                    )}
                  >
                    {content}
                  </Link>
                ) : (
                  <div className="flex gap-[12px] py-[8px]">{content}</div>
                )}
              </li>
            );
          })}
        </ol>
      )}
    </Panel>
  );
}
