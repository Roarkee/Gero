import { useMemo } from "react";
import { format, isThisYear, isToday, isYesterday, startOfDay } from "date-fns";
import { History, MessageSquareText } from "lucide-react";
import { clsx } from "clsx";

import { useClientActivities } from "../../hooks/useClients";
import { activityLook, activityText } from "../../clientLook";
import { Button, EmptyState, Panel, Spinner } from "@/components/app";

const dayLabel = (date) =>
  isToday(date) ? "Today" : isYesterday(date) ? "Yesterday" : format(date, isThisYear(date) ? "EEEE d MMMM" : "d MMMM yyyy");

const ring = {
  good: "border-[#34d399]/30 text-[#34d399]",
  warning: "border-[#fbb315]/30 text-[#fbb315]",
};

export default function ClientHistory({ client, onLog }) {
  const query = useClientActivities(client.id);
  const items = useMemo(() => query.data?.pages.flatMap((p) => p.results) ?? [], [query.data]);

  const days = useMemo(() => {
    const groups = [];
    items.forEach((a) => {
      const day = startOfDay(new Date(a.created_at)).getTime();
      const last = groups[groups.length - 1];
      if (last && last.day === day) last.items.push(a);
      else groups.push({ day, items: [a] });
    });
    return groups;
  }, [items]);

  return (
    <Panel
      title="History"
      description="Calls, emails, meetings and notes, with stage changes and payments."
      action={
        <Button size="sm" variant="secondary" onClick={onLog}>
          <MessageSquareText className="h-[14px] w-[14px]" aria-hidden="true" />
          Log contact
        </Button>
      }
    >
      {query.isLoading ? (
        <div className="space-y-[12px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[40px] rounded-[12px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : items.length === 0 ? (
        <EmptyState icon={History} title="Nothing logged yet" className="py-[20px]">
          Log your calls, emails and meetings to keep the whole story in one place.
        </EmptyState>
      ) : (
        <div className="space-y-[20px]">
          {days.map(({ day, items: entries }) => (
            <section key={day} aria-label={dayLabel(new Date(day))}>
              <h3 className="text-[12.5px] font-medium text-night-400">{dayLabel(new Date(day))}</h3>
              <ol className="relative mt-[8px] space-y-[2px] before:absolute before:bottom-[18px] before:left-[15px] before:top-[18px] before:w-px before:bg-white/[0.07]">
                {entries.map((a) => {
                  const look = activityLook(a.activity_type);
                  const Icon = look.icon;
                  const note = a.metadata?.note;
                  return (
                    <li key={a.id} className="relative flex items-start gap-[14px] py-[7px]">
                      <span
                        className={clsx(
                          "relative grid h-[31px] w-[31px] shrink-0 place-items-center rounded-full border bg-night-800",
                          ring[look.tone] || "border-white/[0.08] text-night-300",
                        )}
                      >
                        <Icon className="h-[14px] w-[14px]" aria-hidden="true" />
                      </span>
                      <div className="min-w-0 flex-1 pt-[5px]">
                        <p className="text-[14px] leading-[20px] text-night-50">
                          <span className="sr-only">{look.label}: </span>
                          {activityText(a)}
                        </p>
                        {note && (
                          <p className="mt-[6px] border-l-2 border-white/[0.1] pl-[10px] text-[13px] leading-[19px] text-night-300">
                            {note}
                          </p>
                        )}
                      </div>
                      <time dateTime={a.created_at} className="shrink-0 pt-[6px] text-[12.5px] tabular-nums text-night-400">
                        {format(new Date(a.created_at), "HH:mm")}
                      </time>
                    </li>
                  );
                })}
              </ol>
            </section>
          ))}
          {query.hasNextPage && (
            <Button size="sm" variant="ghost" onClick={() => query.fetchNextPage()} disabled={query.isFetchingNextPage}>
              {query.isFetchingNextPage && <Spinner />}
              Show older
            </Button>
          )}
        </div>
      )}
    </Panel>
  );
}
