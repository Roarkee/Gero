import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { format } from "date-fns";
import { Square } from "lucide-react";
import { clsx } from "clsx";
import { useActiveTimer, useStopTimer } from "@/api/queries/useTimeTracking";
import { PanelLink, focusRing } from "./ui";

const tile = "flex min-w-0 flex-col rounded-[20px] border border-white/[0.06] bg-night-800 p-[14px] sm:p-[20px]";

function clock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((part) => String(part).padStart(2, "0")).join(":");
}

// The running timer, if there is one, with a way to stop it.
function TimerTile({ className }) {
  const queryClient = useQueryClient();
  const { data: timer } = useActiveTimer();
  const stopTimer = useStopTimer();
  const running = Boolean(timer?.id && timer.is_running !== false);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [running]);

  if (!running) {
    return (
      <div className={clsx(tile, className)}>
        <div className="flex items-center gap-[8px] text-[13px] text-night-300">
          <span aria-hidden="true" className="h-[8px] w-[8px] rounded-full border border-night-400" />
          Timer
        </div>
        <p className="mt-[10px] text-[17px] font-semibold tracking-[-0.015em] text-night-50">No timer running</p>
        <div className="mt-auto flex items-end justify-between gap-[12px] pt-[10px]">
          <p className="text-[12.5px] leading-[18px] text-night-400">Start one from any task.</p>
          <PanelLink to="/projects">Projects</PanelLink>
        </div>
      </div>
    );
  }

  const started = new Date(timer.start_time).getTime();
  const elapsed = Number.isFinite(started) ? Math.max(0, Math.floor((now - started) / 1000)) : 0;

  const stop = () =>
    stopTimer.mutate(timer.id, {
      onSuccess: () => queryClient.invalidateQueries({ queryKey: ["dashboard"] }),
    });

  return (
    <div className={clsx(tile, "relative overflow-hidden", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-[60px] -top-[80px] h-[200px] w-[200px] rounded-full bg-[radial-gradient(circle,rgba(52,211,153,0.16),transparent_70%)]"
      />
      <div className="flex items-center gap-[8px] text-[13px] text-night-300">
        <span aria-hidden="true" className="h-[8px] w-[8px] rounded-full bg-[#34d399] shadow-[0_0_0_4px_rgba(52,211,153,0.15)]" />
        Timer running
        {timer.is_billable && (
          <span className="ml-auto rounded-full bg-white/[0.06] px-[8px] py-[2px] text-[11.5px] text-night-300">Billable</span>
        )}
      </div>
      <Link
        to={timer.project ? `/projects/${timer.project}?tab=tasks` : "/projects"}
        className={clsx("mt-[10px] block min-w-0 rounded-[6px] hover:underline", focusRing)}
      >
        <span className="block truncate text-[15px] font-semibold text-night-50">
          {timer.task_title || timer.description || "Untitled task"}
        </span>
        {timer.project_name && <span className="block truncate text-[12.5px] text-night-400">{timer.project_name}</span>}
      </Link>
      <div className="mt-auto flex items-center justify-between gap-[12px] pt-[12px]">
        <p className="font-brand-mono text-[24px] font-medium tabular-nums tracking-[-0.02em] text-night-50" aria-live="off">
          {clock(elapsed)}
        </p>
        <button
          type="button"
          onClick={stop}
          disabled={stopTimer.isPending}
          className={clsx(
            "inline-flex h-[34px] items-center gap-[6px] rounded-full bg-night-50 px-[14px] text-[13px] font-medium text-night-900 transition-colors hover:bg-white disabled:opacity-60",
            focusRing,
          )}
        >
          <Square className="h-[11px] w-[11px] fill-current" aria-hidden="true" />
          Stop
        </button>
      </div>
    </div>
  );
}

function StatTile({ label, value, unit, foot, to }) {
  const body = (
    <>
      <p className="min-h-[36px] text-[13px] leading-[18px] text-night-300 sm:min-h-0">{label}</p>
      <p className="mt-[10px] text-[28px] font-semibold leading-none tracking-[-0.03em] text-night-50 sm:text-[32px]">
        {value}
        {unit && <span className="ml-[4px] text-[15px] font-medium tracking-normal text-night-400">{unit}</span>}
      </p>
      <p className="mt-auto pt-[12px] text-[12.5px] leading-[17px] text-night-400">{foot}</p>
    </>
  );
  if (to) {
    return (
      <Link to={to} className={clsx(tile, "transition-colors hover:border-white/[0.12] hover:bg-[#13131f]", focusRing)}>
        {body}
      </Link>
    );
  }
  return <div className={tile}>{body}</div>;
}

export default function StatStrip({ kpis }) {
  const month = format(new Date(), "MMMM");
  return (
    <div className="grid grid-cols-3 gap-[10px] sm:gap-[16px] xl:grid-cols-4 xl:gap-[20px]">
      <TimerTile className="col-span-3 min-h-[132px] xl:col-span-1 xl:min-h-[150px]" />
      <StatTile label="Hours tracked" value={kpis.hours_tracked_this_month ?? 0} unit="h" foot={`In ${month}`} />
      <StatTile label="Active projects" value={kpis.active_projects ?? 0} foot="See projects" to="/projects" />
      <StatTile label="Active clients" value={kpis.active_clients ?? 0} foot="See clients" to="/clients" />
    </div>
  );
}
