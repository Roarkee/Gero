import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { CalendarClock, ChevronDown, Columns3, Plus, Rows3, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useClients, useUpdateClient } from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import { ClientAvatar, GROUPS, STAGES, budgetText, followUpInfo, stageOf } from "../clientLook";
import { Button, EmptyState, Page, PageHeader, focusRing, formatMoney, plural, toNumber } from "@/components/app";
import { boardCollision } from "@/components/app/boardDnd";

const stageLabel = (id) => stageOf(id).label;

const GROUP_BLURB = {
  leads: "People you're talking to",
  current: "Clients you're working with",
  past: "Finished, paused or lost",
};

const VIEW_KEY = "gero.pipelineView";

// Arrow keys step a picked-up card to the previous or next stage, in pipeline
// order: along a row, and on from the end of one group to the next.
function stageStep(event, { currentCoordinates, context }) {
  const forward = event.code === "ArrowRight" || event.code === "ArrowDown";
  const back = event.code === "ArrowLeft" || event.code === "ArrowUp";
  if (!forward && !back) return undefined;
  event.preventDefault();
  const { droppableRects, collisionRect, over } = context;
  if (!collisionRect) return undefined;

  const order = STAGES.map((s) => s.value).filter((id) => droppableRects.has(id));
  const index = Math.max(0, order.indexOf(over?.id));
  const target = droppableRects.get(order[index + (forward ? 1 : -1)]);
  if (!target) return undefined;

  const centre = (r) => ({ x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 60) });
  const from = centre(collisionRect);
  const to = centre(target);
  return { x: currentCoordinates.x + (to.x - from.x), y: currentCoordinates.y + (to.y - from.y) };
}

// What a client is worth at their stage: a lead's budget, or what they've paid.
function moneyOf(client) {
  if (stageOf(client.status).group === "leads") return budgetText(client.min_budget, client.max_budget);
  return toNumber(client.lifetime_value) > 0 ? `${formatMoney(client.lifetime_value, 0)} paid` : null;
}

function CardBody({ client }) {
  const due = followUpInfo(client.next_followup_at);
  const money = moneyOf(client);
  return (
    <>
      <div className="flex items-center gap-[10px]">
        <ClientAvatar name={client.name} size="sm" />
        <h4 className="min-w-0 flex-1 truncate text-[14px] font-semibold tracking-[-0.01em] text-night-50">{client.name}</h4>
        {client.attention_required && (
          <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-warning" title={client.attention_reasons?.join(", ")}>
            <span className="sr-only">Needs you: {client.attention_reasons?.join(", ")}</span>
          </span>
        )}
      </div>
      {(money || due) && (
        <p className="mt-[10px] flex flex-wrap items-center gap-x-[12px] gap-y-[4px] text-[12px] text-night-400">
          {money && <span className="tabular-nums text-night-300">{money}</span>}
          {due && (
            <span className={clsx("inline-flex items-center gap-[5px]", due.late && "text-night-50")}>
              {due.late ? (
                <TriangleAlert className="h-[12px] w-[12px] text-warning" aria-hidden="true" />
              ) : (
                <CalendarClock className="h-[12px] w-[12px]" aria-hidden="true" />
              )}
              {due.label}
            </span>
          )}
        </p>
      )}
    </>
  );
}

const cardClass = "block rounded-[14px] border border-fg/[0.07] bg-night-800 p-[12px] transition-colors hover:border-fg/[0.16]";

function Card({ client, suppressClick }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: client.id });
  return (
    <Link
      ref={setNodeRef}
      to={`/clients/${client.id}`}
      {...listeners}
      aria-describedby={attributes["aria-describedby"]}
      onClickCapture={(e) => {
        if (suppressClick()) e.preventDefault();
      }}
      className={clsx(
        cardClass,
        "cursor-grab select-none [-webkit-touch-callout:none] active:cursor-grabbing",
        isDragging && "opacity-40",
        focusRing,
      )}
    >
      <CardBody client={client} />
    </Link>
  );
}

// One stage: a column in its group's row. Always a place to drop a card.
function Column({ stage, clients, dragging, suppressClick }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });
  const empty = clients.length === 0;
  return (
    <div
      ref={setNodeRef}
      aria-label={`${stage.label}, ${plural(clients.length, "client")}`}
      className={clsx(
        "flex w-[264px] shrink-0 flex-col rounded-[18px] border p-[6px] transition-colors xl:w-auto xl:min-w-0 xl:flex-1",
        isOver ? "border-accent/50 bg-accent/[0.07]" : "border-fg/[0.06] bg-fg/[0.015]",
      )}
    >
      <div className="flex h-[38px] items-center gap-[8px] px-[8px]">
        <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: stageOf(stage.value).color }} />
        <h3 className="min-w-0 flex-1 truncate text-[13.5px] font-medium text-night-50">{stage.label}</h3>
        <span className="text-[12px] tabular-nums text-night-400">{clients.length}</span>
      </div>
      <div className="flex min-h-[92px] flex-1 flex-col gap-[6px]">
        {clients.map((client) => (
          <Card key={client.id} client={client} suppressClick={suppressClick} />
        ))}
        {empty && (
          <div
            className={clsx(
              "grid flex-1 place-items-center rounded-[12px] border border-dashed px-[12px] text-center text-[12.5px]",
              dragging ? "border-fg/[0.14] text-night-300" : "border-fg/[0.07] text-night-400",
            )}
          >
            {dragging ? (isOver ? "Drop here" : "Move here") : "No one here"}
          </div>
        )}
      </div>
    </div>
  );
}

function GroupHeader({ group, count }) {
  return (
    <header className="mb-[12px] flex items-end justify-between gap-[12px]">
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold tracking-[-0.015em] text-night-50">{group.label}</h2>
        <p className="mt-[2px] text-[13px] text-night-400">{GROUP_BLURB[group.id]}</p>
      </div>
      <span className="shrink-0 text-[13px] tabular-nums text-night-300">{plural(count, "client")}</span>
    </header>
  );
}

// The same clients as rows, a table per group. The stage can be changed here
// too, without dragging.
function GroupTable({ group, clients, onMove }) {
  const stages = STAGES.filter((s) => s.group === group.id);
  if (!clients.length) {
    return (
      <div className="rounded-[18px] border border-dashed border-fg/[0.08] px-[20px] py-[18px] text-[13.5px] text-night-400">
        No {group.label.toLowerCase()} right now.
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-[20px] border border-fg/[0.06] bg-night-800">
      <table className="w-full table-fixed text-left">
        <thead>
          <tr className="border-b border-fg/[0.06] text-[12px] text-night-400">
            <th scope="col" className="px-[16px] py-[11px] font-medium sm:px-[20px]">
              Client
            </th>
            <th scope="col" className="w-[170px] px-[12px] py-[11px] font-medium sm:w-[200px]">
              Stage
            </th>
            <th scope="col" className="hidden w-[170px] px-[12px] py-[11px] font-medium md:table-cell">
              {group.id === "leads" ? "Budget" : "Paid"}
            </th>
            <th scope="col" className="hidden w-[170px] px-[12px] py-[11px] font-medium lg:table-cell">
              Follow-up
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-fg/[0.05]">
          {clients.map((client) => {
            const due = followUpInfo(client.next_followup_at);
            return (
              <tr key={client.id} className="group transition-colors hover:bg-fg/[0.02]">
                <td className="px-[16px] py-[10px] sm:px-[20px]">
                  <Link
                    to={`/clients/${client.id}`}
                    className={clsx("flex min-w-0 items-center gap-[10px] rounded-[8px]", focusRing)}
                  >
                    <ClientAvatar name={client.name} size="sm" />
                    <span className="min-w-0">
                      <span className="block truncate text-[14px] font-medium text-night-50 group-hover:underline">
                        {client.name}
                      </span>
                      {client.company_name && client.company_name !== client.name && (
                        <span className="block truncate text-[12.5px] text-night-400">{client.company_name}</span>
                      )}
                    </span>
                    {client.attention_required && (
                      <span
                        className="h-[7px] w-[7px] shrink-0 rounded-full bg-warning"
                        title={client.attention_reasons?.join(", ")}
                      >
                        <span className="sr-only">Needs you</span>
                      </span>
                    )}
                  </Link>
                </td>
                <td className="px-[12px] py-[10px]">
                  <label className="sr-only" htmlFor={`stage-${client.id}`}>
                    Stage for {client.name}
                  </label>
                  <span className="relative block">
                    <select
                      id={`stage-${client.id}`}
                      value={client.status}
                      onChange={(e) => onMove(client, e.target.value)}
                      className={clsx(
                        "h-[32px] w-full cursor-pointer appearance-none rounded-full border border-fg/[0.08] bg-fg/[0.03] bg-none pl-[26px] pr-[30px] text-[13px] text-night-50 [color-scheme:var(--scheme)] hover:border-fg/20",
                        focusRing,
                      )}
                      style={{
                        backgroundImage: `radial-gradient(circle at 13px 50%, ${stageOf(client.status).color} 3.5px, transparent 4px)`,
                        // The forms plugin sizes and places a select's background for its own arrow.
                        backgroundPosition: "0 0",
                        backgroundSize: "100% 100%",
                      }}
                    >
                      <optgroup label={group.label}>
                        {stages.map((s) => (
                          <option key={s.value} value={s.value}>
                            {s.label}
                          </option>
                        ))}
                      </optgroup>
                      {GROUPS.filter((g) => g.id !== group.id).map((g) => (
                        <optgroup key={g.id} label={g.label}>
                          {STAGES.filter((s) => s.group === g.id).map((s) => (
                            <option key={s.value} value={s.value}>
                              {s.label}
                            </option>
                          ))}
                        </optgroup>
                      ))}
                    </select>
                    <ChevronDown
                      aria-hidden="true"
                      className="pointer-events-none absolute right-[10px] top-1/2 h-[14px] w-[14px] -translate-y-1/2 text-night-400"
                    />
                  </span>
                </td>
                <td className="hidden px-[12px] py-[10px] text-[13px] tabular-nums text-night-300 md:table-cell">
                  {group.id === "leads" ? (
                    budgetText(client.min_budget, client.max_budget) || <span className="text-night-400">—</span>
                  ) : toNumber(client.lifetime_value) > 0 ? (
                    formatMoney(client.lifetime_value, 0)
                  ) : (
                    <span className="text-night-400">—</span>
                  )}
                </td>
                <td className="hidden px-[12px] py-[10px] text-[13px] lg:table-cell">
                  {due ? (
                    <span className={clsx("inline-flex items-center gap-[5px]", due.late ? "text-night-50" : "text-night-300")}>
                      {due.late && <TriangleAlert className="h-[12px] w-[12px] text-warning" aria-hidden="true" />}
                      {due.label}
                    </span>
                  ) : (
                    <span className="text-night-400">—</span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function ViewSwitch({ view, onChange }) {
  const options = [
    { id: "board", label: "Board", icon: Columns3 },
    { id: "table", label: "Table", icon: Rows3 },
  ];
  return (
    <div role="radiogroup" aria-label="View" className="flex rounded-full border border-fg/[0.08] p-[3px]">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          role="radio"
          aria-checked={view === o.id}
          onClick={() => onChange(o.id)}
          className={clsx(
            "inline-flex h-[32px] items-center gap-[6px] rounded-full px-[12px] text-[13px] font-medium transition-colors",
            view === o.id ? "bg-fg/[0.1] text-night-50" : "text-night-400 hover:text-night-50",
            focusRing,
          )}
        >
          <o.icon className="h-[14px] w-[14px]" aria-hidden="true" />
          {o.label}
        </button>
      ))}
    </div>
  );
}

// Clients by stage: Leads, then Current, then Past, each its own board (or
// table). Moving a card changes the stage, which the client's history records.
export default function PipelineBoard() {
  const { data: clients = [], isLoading } = useClients();
  const updateClient = useUpdateClient();
  const { open, dialogs } = useClientDialogs();
  const [activeId, setActiveId] = useState(null);
  const lastDragEnd = useRef(0);
  const [view, setView] = useState(() => {
    try {
      return localStorage.getItem(VIEW_KEY) === "table" ? "table" : "board";
    } catch {
      return "board";
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(VIEW_KEY, view);
    } catch {
      // Private mode: the choice just won't be remembered.
    }
  }, [view]);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: stageStep,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const byId = (id) => clients.find((c) => c.id === id);
  const active = activeId != null ? byId(activeId) : null;
  const suppressClick = () => Date.now() - lastDragEnd.current < 300;
  const inStage = (value) => clients.filter((c) => c.status === value).sort((a, b) => a.name.localeCompare(b.name));
  const inGroup = (groupId) => STAGES.filter((s) => s.group === groupId).flatMap((s) => inStage(s.value));

  const move = (client, status) => {
    if (!client || status === client.status) return;
    updateClient.mutate(
      { id: client.id, status },
      {
        onSuccess: () => toast.success(`${client.name} moved to ${stageLabel(status).toLowerCase()}`),
        onError: () => toast.error(`Couldn't move ${client.name}`),
      },
    );
  };

  const handleDragEnd = ({ active: dragged, over }) => {
    lastDragEnd.current = Date.now();
    setActiveId(null);
    if (over) move(byId(dragged.id), over.id);
  };

  const announcements = {
    onDragStart: ({ active: a }) =>
      `Picked up ${byId(a.id)?.name}. Arrow keys move them to the previous or next stage. Space drops, Escape cancels.`,
    onDragOver: ({ active: a, over }) => (over ? `${byId(a.id)?.name} is over ${stageLabel(over.id)}.` : undefined),
    onDragEnd: ({ active: a, over }) =>
      over ? `${byId(a.id)?.name} moved to ${stageLabel(over.id)}.` : `${byId(a.id)?.name} put back.`,
    onDragCancel: ({ active: a }) => `Move cancelled. ${byId(a.id)?.name} stays where they were.`,
  };

  return (
    <Page>
      <PageHeader
        title="Pipeline"
        description="Every client by stage, from first enquiry to done. Drag a card to move it along."
        actions={
          <>
            <ViewSwitch view={view} onChange={setView} />
            <Button variant="primary" onClick={() => open("new")}>
              <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
              New client
            </Button>
          </>
        }
      />

      {isLoading ? (
        <div className="mt-[28px] space-y-[28px]">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-[220px] rounded-[20px] bg-fg/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="mt-[28px] rounded-[20px] border border-dashed border-fg/[0.1]">
          <EmptyState icon={Plus} title="Your pipeline is empty">
            Add a client or a lead, then move them along as the work does.
          </EmptyState>
        </div>
      ) : view === "table" ? (
        <div className="mt-[28px] space-y-[32px]">
          {GROUPS.map((group) => {
            const rows = inGroup(group.id);
            return (
              <section key={group.id} aria-label={group.label}>
                <GroupHeader group={group} count={rows.length} />
                <GroupTable group={group} clients={rows} onMove={move} />
              </section>
            );
          })}
        </div>
      ) : (
        <DndContext
          sensors={sensors}
          collisionDetection={boardCollision}
          autoScroll={{ canScroll: (el) => el !== document.scrollingElement }}
          onDragStart={({ active: a }) => setActiveId(a.id)}
          onDragEnd={handleDragEnd}
          onDragCancel={() => {
            lastDragEnd.current = Date.now();
            setActiveId(null);
          }}
          accessibility={{
            announcements,
            screenReaderInstructions: {
              draggable:
                "Press Enter to open the client. To change their stage, press Space, use the arrow keys to pick a stage, then press Space again.",
            },
          }}
        >
          <div className="mt-[28px] space-y-[32px]">
            {GROUPS.map((group) => {
              const stages = STAGES.filter((s) => s.group === group.id);
              return (
                <section key={group.id} role="group" aria-label={group.label}>
                  <GroupHeader group={group} count={inGroup(group.id).length} />
                  <div className="-mx-[4px] flex items-stretch gap-[10px] overflow-x-auto px-[4px] pb-[6px] [scrollbar-width:thin]">
                    {stages.map((stage) => (
                      <Column
                        key={stage.value}
                        stage={stage}
                        clients={inStage(stage.value)}
                        dragging={activeId != null}
                        suppressClick={suppressClick}
                      />
                    ))}
                  </div>
                </section>
              );
            })}
          </div>

          <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
            {active ? (
              <div
                className={clsx(
                  cardClass,
                  "w-[252px] cursor-grabbing border-fg/[0.2] bg-night-700 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)]",
                )}
              >
                <CardBody client={active} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {dialogs}
    </Page>
  );
}
