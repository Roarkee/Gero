import { differenceInCalendarDays, format } from "date-fns";
import { TriangleAlert } from "lucide-react";
import { clsx } from "clsx";

import { dueText, getStatusConfig } from "../utils/projectStatus";
import { STATUS, formatMoney, toNumber } from "@/components/app";

// Everything a project card, row or board card needs, worked out once.
export function describeProject(project) {
  const total = project.task_total ?? 0;
  const done = project.task_done ?? 0;
  const progress = total > 0 ? Math.round((done / total) * 100) : project.status === "completed" ? 100 : 0;
  const hours = Math.round((toNumber(project.logged_minutes) / 60) * 10) / 10;
  const days = project.due_date ? differenceInCalendarDays(new Date(project.due_date), new Date()) : null;
  const open = project.status === "active" || project.status === "inactive";

  let due = null;
  if (project.status === "completed") {
    const finished = project.completed_at || project.due_date;
    due = finished ? `Finished ${format(new Date(finished), "d MMM yyyy")}` : "Finished";
  } else if (open && days !== null) {
    due = dueText(days);
  } else if (project.due_date) {
    due = `Due ${format(new Date(project.due_date), "d MMM yyyy")}`;
  }

  let billing = null;
  if (project.billing_type === "fixed" && project.fixed_price) billing = `Fixed ${formatMoney(project.fixed_price, 0)}`;
  else if (project.billing_type === "hourly" && project.hourly_rate) billing = `${formatMoney(project.hourly_rate, 0)} an hour`;
  else if (project.billing_type === "retainer") billing = "Retainer";

  return {
    total,
    done,
    progress,
    hours,
    due,
    late: open && days !== null && days < 0,
    soon: open && days !== null && days >= 0 && days <= 7,
    billing,
    status: getStatusConfig(project),
  };
}

export function DueLabel({ info }) {
  if (!info.due) return null;
  return (
    <span className={clsx("inline-flex items-center gap-[5px]", (info.soon || info.late) && "text-night-50")}>
      {info.late && <TriangleAlert className="h-[13px] w-[13px]" style={{ color: STATUS.warning }} aria-hidden="true" />}
      {info.due}
    </span>
  );
}
