import { useState } from "react";
import { Link } from "react-router-dom";
import { MotionConfig } from "framer-motion";
import { format } from "date-fns";
import { CircleAlert, FileText, Plus, Receipt, RefreshCw } from "lucide-react";
import { clsx } from "clsx";

import { useDashboard } from "../hooks/useDashboard";
import { useAuthStore } from "@/store/authStore";
import { RevealGroup, RevealItem } from "@/components/brand";
import CreateProjectModal from "@/features/projects/CreateProjectModal";

import EarningsCard from "../components/EarningsCard";
import OwedCard from "../components/OwedCard";
import StatStrip from "../components/StatStrip";
import ProjectsCard from "../components/ProjectsCard";
import ComingUpCard from "../components/ComingUpCard";
import CashflowChart from "../components/CashflowChart";
import ActivityCard from "../components/ActivityCard";
import InvoiceStatusCard from "../components/InvoiceStatusCard";
import DashboardSkeleton from "../components/DashboardSkeleton";
import { focusRing, plural, relativeDay } from "../components/ui";

const ghostButton = clsx(
  "inline-flex h-[40px] items-center justify-center gap-[7px] whitespace-nowrap rounded-full border border-white/[0.1] bg-white/[0.03] px-[12px] sm:px-[16px] text-[14px] font-medium text-night-50 transition-colors hover:border-white/25 hover:bg-white/[0.07]",
  focusRing,
);

const primaryButton = clsx(
  "inline-flex h-[40px] items-center justify-center gap-[7px] whitespace-nowrap rounded-full bg-night-50 px-[12px] sm:px-[18px] text-[14px] font-medium text-night-900 shadow-lg shadow-black/30 transition-colors hover:bg-accent",
  focusRing,
);

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

// One or two plain sentences about what needs attention first.
function summaryOf({ overdue_invoices = [], tasks_due_soon = [] }) {
  const sentences = [];
  if (overdue_invoices.length) {
    sentences.push(`${plural(overdue_invoices.length, "invoice")} ${overdue_invoices.length === 1 ? "is" : "are"} overdue.`);
  }
  const next = tasks_due_soon[0];
  if (next) {
    sentences.push(`Next up: ${next.task_title}, due ${relativeDay(next.due_date)}.`);
  }
  return sentences.join(" ") || "Nothing needs your attention right now.";
}

function Page({ children }) {
  return (
    <div className="h-full overflow-y-auto bg-night-900 font-brand text-night-50 antialiased">
      <div className="mx-auto w-full max-w-[1320px] px-[16px] pb-[64px] pt-[24px] sm:px-[24px] sm:pt-[32px] lg:px-[40px] lg:pt-[36px]">
        {children}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, isLoading, isError, error, refetch, isRefetching } = useDashboard();
  const { user } = useAuthStore();
  const [isCreateProjectOpen, setIsCreateProjectOpen] = useState(false);

  if (isLoading) {
    return (
      <Page>
        <DashboardSkeleton />
      </Page>
    );
  }

  if (isError || !data) {
    return (
      <Page>
        <div className="mx-auto mt-[10vh] max-w-[440px] rounded-[20px] border border-white/[0.08] bg-night-800 p-[32px] text-center">
          <span className="mx-auto grid h-[48px] w-[48px] place-items-center rounded-full bg-[#fbb315]/10">
            <CircleAlert className="h-[22px] w-[22px] text-[#fbb315]" aria-hidden="true" />
          </span>
          <h1 className="mt-[16px] text-[20px] font-semibold tracking-[-0.02em]">Your dashboard didn't load</h1>
          <p className="mt-[8px] text-[14px] leading-[21px] text-night-300">
            {error?.message || "We couldn't reach Gero. Check your connection and try again."}
          </p>
          <button type="button" onClick={() => refetch()} className={clsx(primaryButton, "mt-[24px]")}>
            <RefreshCw className={clsx("h-[15px] w-[15px]", isRefetching && "animate-spin")} aria-hidden="true" />
            Try again
          </button>
        </div>
      </Page>
    );
  }

  const {
    kpis = {},
    overdue_invoices = [],
    upcoming_deadlines = [],
    tasks_due_soon = [],
    clients_waiting_on_response = [],
    recent_activity = [],
    financial_summary = {},
    project_health = [],
  } = data;

  const name = user?.first_name || user?.email?.split("@")[0] || "there";

  return (
    <Page>
      <MotionConfig reducedMotion="user">
        <RevealGroup immediate stagger={0.06} className="space-y-[16px] xl:space-y-[20px]">
          <RevealItem as="header" className="flex flex-col gap-[20px] pb-[12px] md:flex-row md:items-end md:justify-between">
            <div className="min-w-0">
              <p className="font-brand-mono text-[12px] font-medium uppercase tracking-[0.08em] text-accent">
                {format(new Date(), "EEEE d MMMM")}
              </p>
              <h1 className="mt-[10px] text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[38px]">
                {greeting()}, {name}
              </h1>
              <p className="mt-[10px] text-[15px] leading-[22px] text-night-300">{summaryOf(data)}</p>
            </div>

            <div className="grid grid-cols-3 gap-[8px] sm:flex sm:flex-wrap sm:items-center">
              <button
                type="button"
                onClick={() => refetch()}
                disabled={isRefetching}
                title="Refresh"
                className={clsx(
                  "hidden h-[40px] w-[40px] place-items-center rounded-full border border-white/[0.1] text-night-300 transition-colors hover:border-white/25 hover:text-night-50 sm:grid",
                  focusRing,
                )}
              >
                <RefreshCw className={clsx("h-[16px] w-[16px]", isRefetching && "animate-spin")} aria-hidden="true" />
                <span className="sr-only">Refresh</span>
              </button>
              <button type="button" onClick={() => setIsCreateProjectOpen(true)} className={ghostButton}>
                <Plus className="h-[16px] w-[16px] text-night-300" aria-hidden="true" />
                <span className="sm:hidden">Project</span>
                <span className="hidden sm:inline">New project</span>
              </button>
              <Link to="/invoices" className={ghostButton}>
                <FileText className="h-[16px] w-[16px] text-night-300" aria-hidden="true" />
                <span className="sm:hidden">Invoice</span>
                <span className="hidden sm:inline">New invoice</span>
              </Link>
              <Link to="/expenses/new" className={primaryButton}>
                <Receipt className="h-[16px] w-[16px]" aria-hidden="true" />
                <span className="sm:hidden">Expense</span>
                <span className="hidden sm:inline">Log expense</span>
              </Link>
            </div>
          </RevealItem>

          <RevealItem className="grid gap-[16px] xl:grid-cols-12 xl:gap-[20px]">
            <EarningsCard kpis={kpis} months={financial_summary.revenue_vs_expenses} className="xl:col-span-7" />
            <OwedCard kpis={kpis} overdueInvoices={overdue_invoices} className="xl:col-span-5" />
          </RevealItem>

          <RevealItem>
            <StatStrip kpis={kpis} />
          </RevealItem>

          <RevealItem className="grid gap-[16px] xl:grid-cols-12 xl:gap-[20px]">
            <CashflowChart months={financial_summary.revenue_vs_expenses} className="xl:col-span-7" />
            <InvoiceStatusCard breakdown={financial_summary.outstanding_invoice_breakdown} className="xl:col-span-5" />
          </RevealItem>

          <RevealItem className="grid gap-[16px] xl:grid-cols-12 xl:gap-[20px]">
            <ProjectsCard
              projects={project_health}
              deadlines={upcoming_deadlines}
              onNewProject={() => setIsCreateProjectOpen(true)}
              className="xl:col-span-7"
            />
            <ComingUpCard tasks={tasks_due_soon} waitingOn={clients_waiting_on_response} className="xl:col-span-5" />
          </RevealItem>

          <RevealItem>
            <ActivityCard activities={recent_activity} wide />
          </RevealItem>
        </RevealGroup>
      </MotionConfig>

      <CreateProjectModal
        isOpen={isCreateProjectOpen}
        onClose={() => {
          setIsCreateProjectOpen(false);
          refetch();
        }}
      />
    </Page>
  );
}
