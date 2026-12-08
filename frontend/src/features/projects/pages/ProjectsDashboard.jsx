import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Briefcase, Columns3, LayoutGrid, List as ListIcon, Plus, Search } from "lucide-react";
import { clsx } from "clsx";

import { useProjects } from "../hooks/useProjects";
import CreateProjectModal from "../CreateProjectModal";
import ProjectsBoard from "../components/ProjectsBoard";
import { DueLabel, describeProject as describe } from "../components/projectSummary";
import { STATUS_ORDER } from "../utils/projectStatus";
import { Button, EmptyState, Meter, Page, PageHeader, Pill, focusRing, inputClass, plural } from "@/components/app";

const VIEWS = [
  { id: "grid", label: "Cards", icon: LayoutGrid },
  { id: "list", label: "List", icon: ListIcon },
  { id: "board", label: "Board", icon: Columns3 },
];
const VIEW_KEY = "gero.projectsView";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "inactive", label: "On hold" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
];

function ProjectCard({ project }) {
  const info = describe(project);
  return (
    <Link
      to={`/projects/${project.id}`}
      className={clsx(
        "group flex min-h-[236px] flex-col rounded-[20px] border border-white/[0.06] bg-night-800 p-[20px] transition-colors hover:border-white/[0.14] hover:bg-[#12121e]",
        focusRing,
      )}
    >
      <div className="flex items-center justify-between gap-[12px]">
        <p className="min-w-0 truncate text-[13px] text-night-400">{project.client_name || "No client"}</p>
        <Pill tone={info.status.tone} dot>
          {info.status.label}
        </Pill>
      </div>
      <h3 className="mt-[8px] line-clamp-2 text-[17px] font-semibold leading-[23px] tracking-[-0.015em] text-night-50">
        {project.name}
      </h3>
      {project.description && (
        <p className="mt-[6px] line-clamp-2 text-[13.5px] leading-[20px] text-night-400">{project.description}</p>
      )}

      <div className="mt-auto pt-[20px]">
        <div className="flex items-baseline justify-between gap-[12px] text-[12.5px]">
          <span className="text-night-300">
            {info.total > 0 ? `${info.done} of ${plural(info.total, "task")} done` : "No tasks yet"}
          </span>
          <span className="font-medium tabular-nums text-night-50">{info.progress}%</span>
        </div>
        <Meter
          value={info.progress}
          tone={project.status === "completed" ? "good" : "accent"}
          label={`${project.name} progress`}
          className="mt-[8px]"
        />
        <p className="mt-[14px] flex flex-wrap items-center gap-x-[14px] gap-y-[4px] text-[12.5px] text-night-400">
          <DueLabel info={info} />
          <span>{info.hours.toLocaleString("en-GB")} h logged</span>
          {info.billing && <span>{info.billing}</span>}
        </p>
      </div>
    </Link>
  );
}

function ProjectTable({ projects }) {
  return (
    <div className="overflow-hidden rounded-[20px] border border-white/[0.06] bg-night-800">
      <table className="w-full text-left">
        <thead>
          <tr className="border-b border-white/[0.06] text-[12px] text-night-400">
            <th scope="col" className="px-[20px] py-[12px] font-medium">Project</th>
            <th scope="col" className="hidden px-[12px] py-[12px] font-medium sm:table-cell">Status</th>
            <th scope="col" className="hidden w-[200px] px-[12px] py-[12px] font-medium lg:table-cell">Progress</th>
            <th scope="col" className="hidden px-[12px] py-[12px] text-right font-medium md:table-cell">Hours</th>
            <th scope="col" className="hidden px-[20px] py-[12px] font-medium md:table-cell">Due</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-white/[0.05]">
          {projects.map((project) => {
            const info = describe(project);
            return (
              <tr key={project.id} className="group transition-colors hover:bg-white/[0.025]">
                <td className="px-[20px] py-[14px]">
                  <div className="flex items-start justify-between gap-[12px]">
                    <Link to={`/projects/${project.id}`} className={clsx("block min-w-0 rounded-[6px]", focusRing)}>
                      <span className="block text-[14.5px] font-medium text-night-50 group-hover:underline">{project.name}</span>
                      <span className="mt-[2px] block text-[12.5px] text-night-400">
                        {project.client_name || "No client"}
                        {/* Narrow screens hide the Due column, so the date rides here. */}
                        {info.due && (
                          <span className="md:hidden">
                            {" · "}
                            <DueLabel info={info} />
                          </span>
                        )}
                      </span>
                    </Link>
                    <div className="flex shrink-0 flex-col items-end gap-[6px] sm:hidden">
                      <Pill tone={info.status.tone} dot>
                        {info.status.label}
                      </Pill>
                      <span className="text-[12.5px] tabular-nums text-night-300">{info.progress}% done</span>
                    </div>
                  </div>
                </td>
                <td className="hidden px-[12px] py-[14px] sm:table-cell">
                  <Pill tone={info.status.tone} dot>
                    {info.status.label}
                  </Pill>
                </td>
                <td className="hidden px-[12px] py-[14px] lg:table-cell">
                  <div className="flex items-center gap-[10px]">
                    <Meter
                      value={info.progress}
                      tone={project.status === "completed" ? "good" : "accent"}
                      label={`${project.name} progress`}
                      className="flex-1"
                    />
                    <span className="w-[36px] text-right text-[12.5px] tabular-nums text-night-300">{info.progress}%</span>
                  </div>
                </td>
                <td className="hidden px-[12px] py-[14px] text-right text-[13px] tabular-nums text-night-300 md:table-cell">
                  {info.hours.toLocaleString("en-GB")} h
                </td>
                <td className="hidden px-[20px] py-[14px] text-[13px] text-night-400 md:table-cell">
                  <DueLabel info={info} />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function CardSkeleton() {
  return <div className="h-[236px] rounded-[20px] bg-white/[0.04] motion-safe:animate-pulse" />;
}

export default function ProjectsDashboard() {
  const { projectsQuery } = useProjects();
  const { data: rawProjects, isLoading } = projectsQuery;
  const projects = useMemo(() => rawProjects?.results || rawProjects || [], [rawProjects]);

  const [view, setView] = useState(() => {
    const saved = typeof window !== "undefined" ? window.localStorage.getItem(VIEW_KEY) : null;
    return VIEWS.some((v) => v.id === saved) ? saved : "grid";
  });
  useEffect(() => {
    window.localStorage.setItem(VIEW_KEY, view);
  }, [view]);
  const [search, setSearch] = useState("");
  const [filter, setFilter] = useState("all");
  const [isModalOpen, setIsModalOpen] = useState(false);

  const counts = useMemo(() => {
    const c = { all: projects.length };
    projects.forEach((p) => {
      c[p.status] = (c[p.status] || 0) + 1;
    });
    return c;
  }, [projects]);

  // Search applies to every view. The board shows each status as a column,
  // so the status filter only applies to cards and list.
  const searched = useMemo(() => {
    const q = search.trim().toLowerCase();
    return projects
      .filter(
        (p) =>
          !q ||
          p.name.toLowerCase().includes(q) ||
          (p.client_name || "").toLowerCase().includes(q) ||
          (p.description || "").toLowerCase().includes(q),
      )
      .sort((a, b) => {
        const byStatus = (STATUS_ORDER[a.status] ?? 9) - (STATUS_ORDER[b.status] ?? 9);
        if (byStatus !== 0) return byStatus;
        const ad = a.due_date ? new Date(a.due_date).getTime() : Infinity;
        const bd = b.due_date ? new Date(b.due_date).getTime() : Infinity;
        return a.status === "completed" ? bd - ad : ad - bd;
      });
  }, [projects, search]);

  const visible = useMemo(
    () => (view === "board" || filter === "all" ? searched : searched.filter((p) => p.status === filter)),
    [searched, filter, view],
  );

  const filters = FILTERS.filter((f) => f.id === "all" || f.id === "active" || counts[f.id]);
  const summary = [
    counts.active ? `${counts.active} active` : null,
    counts.inactive ? `${counts.inactive} on hold` : null,
    counts.completed ? `${counts.completed} completed` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <Page>
      <PageHeader
        title="Projects"
        description={isLoading ? "Loading your projects…" : summary || "The work you're doing for clients."}
        actions={
          <Button variant="primary" onClick={() => setIsModalOpen(true)}>
            <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
            New project
          </Button>
        }
      />

      <div className="mt-[28px] flex flex-wrap items-center gap-[12px]">
        <div className="relative order-1 min-w-0 flex-1 sm:w-[300px] sm:flex-none">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-[12px] top-1/2 h-[16px] w-[16px] -translate-y-1/2 text-night-400"
          />
          <input
            type="search"
            aria-label="Search projects"
            placeholder="Search projects or clients"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className={clsx(inputClass, "pl-[36px]")}
          />
        </div>

        {view !== "board" && (
          <div
            role="group"
            aria-label="Show projects by status"
            className="order-3 -mx-[2px] flex min-w-0 basis-full gap-[4px] overflow-x-auto px-[2px] sm:order-2 sm:flex-1"
          >
            {filters.map((f) => {
              const selected = filter === f.id;
              return (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => setFilter(f.id)}
                  className={clsx(
                    "inline-flex h-[36px] shrink-0 items-center gap-[7px] rounded-full px-[14px] text-[13.5px] font-medium transition-colors",
                    selected ? "bg-white/[0.09] text-night-50" : "text-night-300 hover:bg-white/[0.04] hover:text-night-50",
                    focusRing,
                  )}
                >
                  {f.label}
                  <span className={clsx("text-[12px] tabular-nums", selected ? "text-night-300" : "text-night-400")}>
                    {counts[f.id] || 0}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        <div
          role="group"
          aria-label="View"
          className="order-2 ml-auto flex shrink-0 items-center gap-[2px] rounded-[12px] border border-white/[0.08] p-[3px] sm:order-3"
        >
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => setView(id)}
              aria-pressed={view === id}
              title={label}
              className={clsx(
                "grid h-[30px] w-[34px] place-items-center rounded-[9px] transition-colors",
                view === id ? "bg-white/[0.09] text-night-50" : "text-night-400 hover:text-night-50",
                focusRing,
              )}
            >
              <Icon className="h-[16px] w-[16px]" aria-hidden="true" />
              <span className="sr-only">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="mt-[20px]">
        {isLoading ? (
          <div className="grid gap-[16px] md:grid-cols-2 xl:grid-cols-3">
            {[0, 1, 2, 3, 4, 5].map((i) => (
              <CardSkeleton key={i} />
            ))}
          </div>
        ) : projects.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState
              icon={Briefcase}
              title="No projects yet"
              action={
                <Button variant="primary" onClick={() => setIsModalOpen(true)}>
                  <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
                  Start your first project
                </Button>
              }
            >
              A project holds the tasks, time, files and messages for one piece of client work.
            </EmptyState>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState icon={Search} title="Nothing matches">
              Try another name, or show all projects.
            </EmptyState>
          </div>
        ) : view === "board" ? (
          <ProjectsBoard projects={searched} />
        ) : view === "grid" ? (
          <div className="grid gap-[16px] md:grid-cols-2 xl:grid-cols-3">
            {visible.map((project) => (
              <ProjectCard key={project.id} project={project} />
            ))}
          </div>
        ) : (
          <ProjectTable projects={visible} />
        )}
      </div>

      {isModalOpen && <CreateProjectModal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />}
    </Page>
  );
}
