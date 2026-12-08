import { useEffect, useState } from "react";
import { format } from "date-fns";
import { Square } from "lucide-react";

import { Button, Spinner } from "@/components/app";

function clock(totalSeconds) {
  const h = Math.floor(totalSeconds / 3600);
  const m = Math.floor((totalSeconds % 3600) / 60);
  const s = totalSeconds % 60;
  return [h, m, s].map((part) => String(part).padStart(2, "0")).join(":");
}

// A timer running on one of this project's tasks.
export default function RunningTimer({ timer, onStop, stopping }) {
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
