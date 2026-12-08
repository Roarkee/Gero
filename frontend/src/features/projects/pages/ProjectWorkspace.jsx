import { useEffect, useRef, useState } from "react";
import {
  Link,
  useNavigate,
  useParams,
  useSearchParams,
} from "react-router-dom";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { differenceInCalendarDays, format } from "date-fns";
import {
  Activity,
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronDown,
  Clock,
  Columns3,
  Gauge,
  LayoutDashboard,
  ListChecks,
  MessageSquare,
  Paperclip,
  Trash2,
  TriangleAlert,
  Wallet,
} from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProject, useProjects } from "../hooks/useProjects";
import ProjectOverviewTab from "../components/ProjectOverviewTab";
import ProjectBoardTab from "../components/ProjectBoardTab";
import ProjectTasksTab from "../components/ProjectTasksTab";
import ProjectMessagesTab from "../components/ProjectMessagesTab";
import ProjectTimeTrackingTab from "../components/ProjectTimeTrackingTab";
import ProjectBudgetTab from "../components/ProjectBudgetTab";
import ProjectIntelligenceTab from "../components/ProjectIntelligenceTab";
import ProjectActivityTab from "../components/ProjectActivityTab";
import ProjectFilesTab from "../components/ProjectFilesTab";
import {
  STATUS_OPTIONS,
  dueText,
  getStatusConfig,
  statusPatch,
} from "../utils/projectStatus";
import {
  Button,
  ButtonLink,
  EmptyState,
  Modal,
  Spinner,
  focusRing,
  formatMoney,
  menuItemClass,
  menuPanelClass,
} from "@/components/app";

const TABS = [
  {
    id: "overview",
    label: "Overview",
    icon: LayoutDashboard,
    component: ProjectOverviewTab,
  },
  { id: "board", label: "Board", icon: Columns3, component: ProjectBoardTab },
  { id: "tasks", label: "Tasks", icon: ListChecks, component: ProjectTasksTab },
  { id: "time", label: "Time", icon: Clock, component: ProjectTimeTrackingTab },
  { id: "budget", label: "Budget", icon: Wallet, component: ProjectBudgetTab },
  {
    id: "messages",
    label: "Messages",
    icon: MessageSquare,
    component: ProjectMessagesTab,
  },
  { id: "files", label: "Files", icon: Paperclip, component: ProjectFilesTab },
  {
    id: "intelligence",
    label: "Insights",
    icon: Gauge,
    component: ProjectIntelligenceTab,
  },
  {
    id: "activity",
    label: "Activity",
    icon: Activity,
    component: ProjectActivityTab,
  },
];

const dotColors = {
  good: "#34d399",
  warning: "#fbb315",
  accent: "#6199f6",
  danger: "#f87171",
  neutral: "#8a8a99",
};

function StatusMenu({ project }) {
  const { updateProject } = useProjects();
  const [isUpdating, setIsUpdating] = useState(false);
  const current = getStatusConfig(project);

  const change = async (value) => {
    if (value === project.status) return;
    setIsUpdating(true);
    try {
      await updateProject.mutateAsync({
        id: project.id,
        ...statusPatch(value),
      });
      toast.success(
        `Marked ${getStatusConfig({ status: value }).label.toLowerCase()}`,
      );
    } catch {
      toast.error("Couldn't change the status");
    } finally {
      setIsUpdating(false);
    }
  };

  return (
    <Menu as="div" className="relative">
      <MenuButton
        disabled={isUpdating}
        className={clsx(
          "inline-flex h-[30px] items-center gap-[7px] rounded-full border border-white/[0.1] bg-white/[0.03] pl-[10px] pr-[8px] text-[13px] font-medium text-night-50 transition-colors hover:border-white/25 disabled:opacity-60",
          focusRing,
        )}
      >
        {isUpdating ? (
          <Spinner className="h-[10px] w-[10px]" />
        ) : (
          <span
            aria-hidden="true"
            className="h-[7px] w-[7px] rounded-full"
            style={{ background: dotColors[current.tone] }}
          />
        )}
        {current.label}
        <ChevronDown
          className="h-[14px] w-[14px] text-night-400"
          aria-hidden="true"
        />
        <span className="sr-only">, change status</span>
      </MenuButton>
      <MenuItems
        anchor="bottom start"
        className={clsx(menuPanelClass, "mt-[6px]")}
      >
        {STATUS_OPTIONS.map((option) => {
          const look = getStatusConfig({ status: option.value });
          const selected = project.status === option.value;
          return (
            <MenuItem key={option.value}>
              <button
                onClick={() => change(option.value)}
                className={menuItemClass}
              >
                <span
                  aria-hidden="true"
                  className="h-[7px] w-[7px] rounded-full"
                  style={{ background: dotColors[look.tone] }}
                />
                <span className={clsx("flex-1", selected && "text-night-50")}>
                  {option.label}
                </span>
                {selected && (
                  <Check
                    className="h-[14px] w-[14px] text-accent"
                    aria-hidden="true"
                  />
                )}
              </button>
            </MenuItem>
          );
        })}
      </MenuItems>
    </Menu>
  );
}

function Facts({ project }) {
  const open = project.status === "active" || project.status === "inactive";
  const days = project.due_date
    ? differenceInCalendarDays(new Date(project.due_date), new Date())
    : null;
  const late = open && days !== null && days < 0;

  let billing = null;
  if (project.billing_type === "fixed" && project.fixed_price)
    billing = `Fixed price ${formatMoney(project.fixed_price, 0)}`;
  else if (project.billing_type === "hourly" && project.hourly_rate)
    billing = `${formatMoney(project.hourly_rate, 0)} an hour`;
  else if (project.billing_type === "retainer") billing = "Retainer";

  return (
    <div className="mt-[14px] flex flex-wrap items-center gap-x-[18px] gap-y-[8px] text-[13px] text-night-300">
      <StatusMenu project={project} />
      {project.due_date && (
        <span className="inline-flex items-center gap-[6px]">
          {late ? (
            <TriangleAlert
              className="h-[14px] w-[14px] text-[#fbb315]"
              aria-hidden="true"
            />
          ) : (
            <CalendarDays
              className="h-[14px] w-[14px] text-night-400"
              aria-hidden="true"
            />
          )}
          <span className={clsx(late && "text-night-50")}>
            {open && days !== null ? `${dueText(days)} · ` : "Due "}
            {format(new Date(project.due_date), "d MMM yyyy")}
          </span>
        </span>
      )}
      {billing && (
        <span className="inline-flex items-center gap-[6px]">
          <Wallet
            className="h-[14px] w-[14px] text-night-400"
            aria-hidden="true"
          />
          {billing}
        </span>
      )}
    </div>
  );
}

export default function ProjectWorkspace() {
  const { projectId } = useParams();
  const navigate = useNavigate();
  const { projectQuery } = useProject(projectId);
  const { data: project, isLoading } = projectQuery;
  const { deleteProject } = useProjects();

  const [searchParams, setSearchParams] = useSearchParams();
  const activeTab = TABS.some((t) => t.id === searchParams.get("tab"))
    ? searchParams.get("tab")
    : "overview";
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const openTab = (id) =>
    setSearchParams(id === "overview" ? {} : { tab: id }, { replace: true });

  // On narrow screens the tab strip scrolls sideways: keep the open tab in view.
  const tabsRef = useRef(null);
  useEffect(() => {
    const nav = tabsRef.current;
    const tab = nav?.querySelector("[aria-current='page']");
    if (!nav || !tab || nav.scrollWidth <= nav.clientWidth) return;
    const left =
      tab.getBoundingClientRect().left -
      nav.getBoundingClientRect().left +
      nav.scrollLeft;
    nav.scrollTo({ left: left - (nav.clientWidth - tab.offsetWidth) / 2 });
  }, [activeTab, project]);

  if (isLoading) {
    return (
      <div className="h-full bg-night-900 px-[16px] pt-[24px] sm:px-[24px] lg:px-[40px]">
        <div className="motion-safe:animate-pulse space-y-[12px]">
          <div className="h-[12px] w-[80px] rounded-full bg-white/[0.06]" />
          <div className="h-[12px] w-[120px] rounded-full bg-white/[0.05]" />
          <div className="h-[32px] w-[360px] max-w-full rounded-[10px] bg-white/[0.06]" />
          <div className="h-[28px] w-[280px] max-w-full rounded-full bg-white/[0.04]" />
        </div>
      </div>
    );
  }

  if (!project) {
    return (
      <div className="grid h-full place-items-center bg-night-900 font-brand">
        <EmptyState
          icon={TriangleAlert}
          title="Project not found"
          action={
            <ButtonLink to="/projects" variant="secondary">
              <ArrowLeft className="h-[16px] w-[16px]" aria-hidden="true" />
              Back to projects
            </ButtonLink>
          }
        >
          It may have been deleted, or the link is wrong.
        </EmptyState>
      </div>
    );
  }

  const ActiveComponent =
    TABS.find((t) => t.id === activeTab)?.component || ProjectOverviewTab;

  const handleDeleteProject = async () => {
    setIsDeleting(true);
    try {
      await deleteProject.mutateAsync(project.id);
      toast.success("Project deleted");
      navigate("/projects", { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.detail || "Couldn't delete the project");
      setShowDeleteConfirm(false);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-night-900 font-brand text-night-50 antialiased">
      <header className="shrink-0 border-b border-white/[0.06]">
        <div className="mx-auto w-full max-w-[1320px] px-[16px] pt-[18px] sm:px-[24px] lg:px-[40px] lg:pt-[22px]">
          <Link
            to="/projects"
            className={clsx(
              "inline-flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-400 transition-colors hover:text-night-50",
              focusRing,
            )}
          >
            <ArrowLeft className="h-[14px] w-[14px]" aria-hidden="true" />
            Projects
          </Link>

          <div className="mt-[12px] flex items-start justify-between gap-[16px]">
            <div className="min-w-0">
              {project.client_name && (
                <p className="text-[13.5px] text-night-400">
                  {project.client_name}
                </p>
              )}
              <h1 className="mt-[2px] text-[24px] font-semibold leading-[1.15] tracking-[-0.03em] sm:text-[30px]">
                {project.name}
              </h1>
              <Facts project={project} />
            </div>
            <Button
              variant="danger-ghost"
              size="icon"
              onClick={() => setShowDeleteConfirm(true)}
              title="Delete project"
            >
              <Trash2 className="h-[17px] w-[17px]" aria-hidden="true" />
              <span className="sr-only">Delete project</span>
            </Button>
          </div>

          <nav
            ref={tabsRef}
            aria-label="Project sections"
            className="relative -mx-[4px] mt-[18px] flex gap-[2px] overflow-x-auto px-[4px] [scrollbar-width:none]"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const selected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => openTab(tab.id)}
                  aria-current={selected ? "page" : undefined}
                  className={clsx(
                    "relative inline-flex h-[44px] shrink-0 items-center gap-[8px] rounded-t-[8px] px-[12px] text-[14px] font-medium transition-colors",
                    selected
                      ? "text-night-50"
                      : "text-night-400 hover:text-night-50",
                    focusRing,
                  )}
                >
                  <Icon
                    className={clsx(
                      "h-[16px] w-[16px]",
                      selected ? "text-accent" : "text-night-400",
                    )}
                    aria-hidden="true"
                  />
                  {tab.label}
                  {selected && (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-[10px] bottom-0 h-[2px] rounded-full bg-accent"
                    />
                  )}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <div className="min-h-0 min-w-0 flex-1 overflow-hidden">
        <ActiveComponent project={project} onOpenTab={openTab} />
      </div>

      <Modal
        open={showDeleteConfirm}
        onClose={() => !isDeleting && setShowDeleteConfirm(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title="Delete this project?"
        description={`${project.name} will be removed for good.`}
        footer={
          <>
            <Button
              variant="ghost"
              onClick={() => setShowDeleteConfirm(false)}
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteProject}
              disabled={isDeleting}
            >
              {isDeleting && <Spinner />}
              Delete project
            </Button>
          </>
        }
      >
        <div className="space-y-[12px] text-[13.5px] leading-[20px] text-night-300">
          <p>
            This deletes its tasks and subtasks, files and activity history. It
            can't be undone.
          </p>
          <p className="text-night-400">
            Invoices and expenses stay in your records, just no longer linked to
            this project.
          </p>
        </div>
      </Modal>
    </div>
  );
}
