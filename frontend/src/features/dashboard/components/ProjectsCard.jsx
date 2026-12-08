import { Link } from "react-router-dom";
import { Briefcase, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import { EmptyNote, Panel, PanelLink, STATUS, focusRing, toNumber } from "./ui";

function dueText(days) {
  if (days === undefined || days === null) return null;
  if (days <= 0) return "Due today";
  if (days === 1) return "Due tomorrow";
  return `Due in ${days} days`;
}

// Active projects: how far along each is, its budget and the hours put in.
export default function ProjectsCard({ projects = [], deadlines = [], onNewProject, className }) {
  const daysLeft = Object.fromEntries(deadlines.map((deadline) => [deadline.id, deadline.days_remaining]));

  return (
    <Panel
      title="Projects in progress"
      action={<PanelLink to="/projects">All projects</PanelLink>}
      className={className}
    >
      {projects.length === 0 ? (
        <EmptyNote icon={Briefcase} title="No active projects">
          <span>
            When you start work for a client, it shows up here.{" "}
            {onNewProject && (
              <button type="button" onClick={onNewProject} className="font-medium text-accent hover:underline">
                Start a project
              </button>
            )}
          </span>
        </EmptyNote>
      ) : (
        <ul role="list" className="-my-[4px] divide-y divide-white/[0.06]">
          {projects.map((project) => {
            const progress = Math.min(100, Math.max(0, Math.round(toNumber(project.progress_percentage))));
            const budget = Math.round(toNumber(project.budget_used_percentage));
            const hours = toNumber(project.hours_logged);
            const due = dueText(daysLeft[project.id]);
            const soon = daysLeft[project.id] !== undefined && daysLeft[project.id] <= 7;
            return (
              <li key={project.id}>
                <Link
                  to={`/projects/${project.id}`}
                  className={clsx(
                    "-mx-[12px] block rounded-[14px] px-[12px] py-[14px] transition-colors hover:bg-white/[0.035]",
                    focusRing,
                  )}
                >
                  <div className="flex items-baseline justify-between gap-[16px]">
                    <p className="min-w-0 truncate text-[15px] font-medium tracking-[-0.01em] text-night-50">
                      {project.project_name}
                    </p>
                    <p className="shrink-0 text-[14px] font-medium tabular-nums text-night-50">{progress}%</p>
                  </div>
                  <p className="mt-[2px] flex min-w-0 items-center gap-[6px] text-[13px] text-night-400">
                    <span className="truncate">{project.client_name}</span>
                    {due && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={clsx("shrink-0", soon ? "text-night-50" : "")}>{due}</span>
                      </>
                    )}
                  </p>
                  <div
                    role="progressbar"
                    aria-label={`${project.project_name} progress`}
                    aria-valuenow={progress}
                    aria-valuemin={0}
                    aria-valuemax={100}
                    className="mt-[12px] h-[6px] overflow-hidden rounded-full bg-accent/15"
                  >
                    <div className="h-full rounded-full bg-accent" style={{ width: `${progress}%` }} />
                  </div>
                  <p className="mt-[10px] flex flex-wrap items-center gap-x-[14px] gap-y-[4px] text-[12.5px] text-night-400">
                    <span className={clsx("inline-flex items-center gap-[5px]", budget >= 90 && "text-night-50")}>
                      {budget >= 90 && (
                        <TriangleAlert className="h-[13px] w-[13px]" style={{ color: STATUS.warning }} aria-hidden="true" />
                      )}
                      Budget {budget}% used
                    </span>
                    <span>{hours.toLocaleString("en-GB", { maximumFractionDigits: 1 })} h logged</span>
                  </p>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
