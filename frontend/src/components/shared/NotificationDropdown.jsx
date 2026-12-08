import { Popover, PopoverButton, PopoverPanel, Transition } from "@headlessui/react";
import { Bell, Check, CheckCheck, CircleCheck, Clock, TriangleAlert } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { Link } from "react-router-dom";
import { clsx } from "clsx";
import { useNotifications } from "../../api/queries/useNotifications";

// The bell in the app's top bar and the panel it opens. Dark, sized in px
// (the app's root font is 13px).

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-night-900";

function NotificationIcon({ type }) {
  switch (type) {
    case "invoice_overdue":
    case "task_overdue":
    case "follow_up_overdue":
      return <Clock className="h-[16px] w-[16px] text-[#fbb315]" aria-hidden="true" />;
    case "budget_exceeded":
    case "budget_warning":
      return <TriangleAlert className="h-[16px] w-[16px] text-[#fbb315]" aria-hidden="true" />;
    case "payment_received":
    case "invoice_paid":
      return <CircleCheck className="h-[16px] w-[16px] text-[#34d399]" aria-hidden="true" />;
    default:
      return <Bell className="h-[16px] w-[16px] text-accent" aria-hidden="true" />;
  }
}

export default function NotificationDropdown({ align = "left" }) {
  const { notificationsQuery, unreadCountQuery, markReadMutation, markAllReadMutation } = useNotifications();

  const notifications = notificationsQuery.data?.results || notificationsQuery.data || [];
  const unreadCount = unreadCountQuery.data?.unread_notifications || 0;

  const handleMarkAsRead = (id, e) => {
    e.preventDefault();
    e.stopPropagation();
    markReadMutation.mutate(id);
  };

  const handleMarkAllAsRead = (e) => {
    e.preventDefault();
    e.stopPropagation();
    markAllReadMutation.mutate();
  };

  const positionClass = align === "right" ? "right-0 origin-top-right" : "left-0 origin-top-left";

  return (
    <Popover className="relative font-brand">
      <PopoverButton
        className={clsx(
          "relative grid h-[40px] w-[40px] place-items-center rounded-full text-night-300 transition-colors hover:bg-white/[0.06] hover:text-night-50 data-[open]:bg-white/[0.08] data-[open]:text-night-50",
          focusRing,
        )}
      >
        <Bell className="h-[19px] w-[19px]" aria-hidden="true" />
        <span className="sr-only">
          Notifications{unreadCount > 0 ? `, ${unreadCount} unread` : ""}
        </span>
        {unreadCount > 0 && (
          <span
            aria-hidden="true"
            className="absolute right-[5px] top-[5px] grid h-[17px] min-w-[17px] place-items-center rounded-full bg-accent px-[4px] text-[10.5px] font-semibold leading-none text-night-950 ring-2 ring-night-900"
          >
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </PopoverButton>

      <Transition
        enter="transition ease-out duration-200"
        enterFrom="opacity-0 translate-y-1"
        enterTo="opacity-100 translate-y-0"
        leave="transition ease-in duration-150"
        leaveFrom="opacity-100 translate-y-0"
        leaveTo="opacity-0 translate-y-1"
      >
        <PopoverPanel
          className={clsx(
            "absolute z-50 mt-[10px] flex max-h-[520px] w-[min(400px,calc(100vw-24px))] flex-col overflow-hidden rounded-[18px] border border-white/[0.08] bg-night-800 shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)] focus:outline-none",
            positionClass,
          )}
        >
          <div className="flex items-center justify-between border-b border-white/[0.06] px-[18px] py-[14px]">
            <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-night-50">Notifications</h3>
            {unreadCount > 0 && (
              <button
                onClick={handleMarkAllAsRead}
                disabled={markAllReadMutation.isPending}
                className={clsx(
                  "flex items-center gap-[6px] rounded-[6px] text-[13px] font-medium text-night-300 transition-colors hover:text-night-50 disabled:opacity-50",
                  focusRing,
                )}
              >
                <CheckCheck className="h-[14px] w-[14px]" aria-hidden="true" />
                Mark all as read
              </button>
            )}
          </div>

          <div className="flex-1 space-y-[2px] overflow-y-auto p-[8px]">
            {notificationsQuery.isLoading ? (
              <p className="p-[20px] text-center text-[14px] text-night-400">Loading…</p>
            ) : notifications.length === 0 ? (
              <div className="flex flex-col items-center px-[24px] py-[36px] text-center">
                <span className="mb-[12px] grid h-[44px] w-[44px] place-items-center rounded-full bg-white/[0.05]">
                  <Bell className="h-[20px] w-[20px] text-night-400" aria-hidden="true" />
                </span>
                <p className="text-[14px] font-medium text-night-50">You're all caught up</p>
                <p className="mt-[4px] text-[13px] text-night-400">New payments and reminders will show up here.</p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={clsx(
                    "group relative flex gap-[12px] rounded-[12px] p-[12px] transition-colors hover:bg-white/[0.04]",
                    !notification.is_read && "bg-white/[0.025]",
                  )}
                >
                  {notification.action_url ? (
                    <Link
                      to={notification.action_url}
                      className={clsx("absolute inset-0 z-0 rounded-[12px]", focusRing)}
                      aria-label={notification.title}
                    />
                  ) : null}

                  <span className="pointer-events-none z-10 mt-[1px] grid h-[32px] w-[32px] shrink-0 place-items-center rounded-full bg-white/[0.05]">
                    <NotificationIcon type={notification.type} />
                  </span>

                  <div className="pointer-events-none z-10 min-w-0 flex-1">
                    <p
                      className={clsx(
                        "text-[14px] leading-[19px]",
                        notification.is_read ? "font-medium text-night-300" : "font-semibold text-night-50",
                      )}
                    >
                      {notification.title}
                    </p>
                    <p className="mt-[3px] line-clamp-2 text-[13px] leading-[18px] text-night-300">{notification.message}</p>
                    <p className="mt-[6px] text-[12px] text-night-400">
                      {formatDistanceToNow(new Date(notification.created_at), { addSuffix: true })}
                    </p>
                  </div>

                  {!notification.is_read && (
                    <div className="relative z-10 flex shrink-0 flex-col items-end gap-[8px]">
                      <span className="mt-[6px] h-[7px] w-[7px] rounded-full bg-accent" aria-hidden="true" />
                      <button
                        onClick={(e) => handleMarkAsRead(notification.id, e)}
                        className={clsx(
                          "grid h-[28px] w-[28px] place-items-center rounded-[8px] text-night-400 opacity-0 transition hover:bg-white/[0.06] hover:text-night-50 focus:opacity-100 group-hover:opacity-100",
                          focusRing,
                        )}
                        title="Mark as read"
                      >
                        <Check className="h-[15px] w-[15px]" aria-hidden="true" />
                        <span className="sr-only">Mark as read</span>
                      </button>
                    </div>
                  )}
                </div>
              ))
            )}
          </div>

          <div className="border-t border-white/[0.06] p-[8px]">
            <Link
              to="/notifications"
              className={clsx(
                "flex h-[38px] items-center justify-center rounded-[10px] text-[13px] font-medium text-night-300 transition-colors hover:bg-white/[0.04] hover:text-night-50",
                focusRing,
              )}
            >
              See all notifications
            </Link>
          </div>
        </PopoverPanel>
      </Transition>
    </Popover>
  );
}
