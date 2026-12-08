import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, isToday, isYesterday } from "date-fns";
import { ArrowUp, Info, MessageSquare } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import apiClient from "../../../api/client";
import { API_ENDPOINTS } from "../../../api/endpoints";
import { useClients } from "../../../api/queries/useClients";
import { EmptyState, Spinner, focusRing, textareaClass } from "@/components/app";

const dayLabel = (date) => (isToday(date) ? "Today" : isYesterday(date) ? "Yesterday" : format(date, "EEEE d MMMM"));

export default function ProjectMessagesTab({ project }) {
  const projectId = project?.id;
  const queryClient = useQueryClient();
  const [body, setBody] = useState("");
  const listRef = useRef(null);
  const { data: clients } = useClients();
  const client = (clients?.results || clients || []).find((c) => c.id === project.client);
  const clientName = project.client_name || client?.name || "your client";

  const { data: messages = [], isLoading } = useQuery({
    queryKey: ["projectMessages", projectId],
    queryFn: async () => {
      const res = await apiClient.get(API_ENDPOINTS.PORTAL_FREELANCER_MESSAGE(projectId));
      return res.data?.results ?? res.data ?? [];
    },
    enabled: !!projectId,
    refetchInterval: 15000,
  });

  // Keep the newest message in view, inside the thread only (not the page).
  useEffect(() => {
    const el = listRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const send = useMutation({
    mutationFn: (text) => apiClient.post(API_ENDPOINTS.PORTAL_FREELANCER_MESSAGE(projectId), { body: text }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["projectMessages", projectId] });
      setBody("");
    },
    onError: () => toast.error("Couldn't send the message"),
  });

  const submit = (e) => {
    e.preventDefault();
    const text = body.trim();
    if (text && !send.isPending) send.mutate(text);
  };

  // Day separators between messages.
  let lastDay = null;

  return (
    <div className="flex h-full flex-col">
      <div ref={listRef} className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex min-h-full w-full max-w-[820px] flex-col px-[16px] pb-[16px] pt-[24px] sm:px-[24px]">
          {client && !client.has_portal_access && (
            <p className="mb-[20px] flex items-start gap-[10px] rounded-[14px] border border-white/[0.07] bg-white/[0.02] px-[14px] py-[12px] text-[13.5px] leading-[20px] text-night-300">
              <Info className="mt-[2px] h-[15px] w-[15px] shrink-0 text-night-400" aria-hidden="true" />
              <span>
                {clientName} hasn't joined their client portal yet, so they can't read these.{" "}
                <Link to={`/clients/${client.id}`} className="font-medium text-night-50 underline-offset-2 hover:underline">
                  Invite them from their page
                </Link>
                .
              </span>
            </p>
          )}

          {isLoading ? (
            <div className="grid flex-1 place-items-center text-night-400">
              <Spinner />
            </div>
          ) : messages.length === 0 ? (
            <EmptyState icon={MessageSquare} title="No messages yet">
              What you send here shows up in {clientName}'s portal, and their replies show up here.
            </EmptyState>
          ) : (
            <ol className="mt-auto space-y-[10px]" aria-label={`Messages with ${clientName}`}>
              {messages.map((msg) => {
                const date = new Date(msg.created_at);
                const day = format(date, "yyyy-MM-dd");
                const newDay = day !== lastDay;
                lastDay = day;
                const mine = msg.is_mine;
                return (
                  <li key={msg.id}>
                    {newDay && (
                      <p className="py-[12px] text-center text-[12px] font-medium text-night-400">{dayLabel(date)}</p>
                    )}
                    <div className={clsx("flex flex-col", mine ? "items-end" : "items-start")}>
                      <div
                        className={clsx(
                          "max-w-[85%] whitespace-pre-wrap break-words rounded-[18px] px-[14px] py-[9px] text-[14px] leading-[21px] sm:max-w-[70%]",
                          mine ? "rounded-br-[6px] bg-accent/[0.18] text-night-50" : "rounded-bl-[6px] bg-white/[0.06] text-night-50",
                        )}
                      >
                        {msg.body}
                      </div>
                      <p className="mt-[4px] px-[4px] text-[12px] text-night-400">
                        {mine ? "You" : msg.sender_name} · {format(date, "HH:mm")}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          )}
        </div>
      </div>

      <div className="shrink-0 border-t border-white/[0.06] bg-night-900">
        <form onSubmit={submit} className="mx-auto flex w-full max-w-[820px] items-end gap-[8px] px-[16px] py-[14px] sm:px-[24px]">
          <textarea
            aria-label={`Message ${clientName}`}
            rows={1}
            value={body}
            onChange={(e) => setBody(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) submit(e);
            }}
            placeholder={`Write to ${clientName}`}
            className={clsx(textareaClass, "max-h-[160px] min-h-[44px] !resize-none [field-sizing:content]")}
          />
          <button
            type="submit"
            disabled={!body.trim() || send.isPending}
            className={clsx(
              "grid h-[44px] w-[44px] shrink-0 place-items-center rounded-full bg-night-50 text-night-900 transition-colors hover:bg-accent disabled:opacity-40",
              focusRing,
            )}
          >
            {send.isPending ? <Spinner /> : <ArrowUp className="h-[18px] w-[18px]" aria-hidden="true" />}
            <span className="sr-only">Send</span>
          </button>
        </form>
      </div>
    </div>
  );
}
