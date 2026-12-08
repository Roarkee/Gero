import { useRef, useState } from "react";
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
import { CalendarClock, Plus, TriangleAlert } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useClients, useUpdateClient } from "../hooks/useClients";
import { useClientDialogs } from "../components/useClientDialogs";
import { ClientAvatar, GROUPS, STAGES, budgetText, followUpInfo, stageOf } from "../clientLook";
import { Button, EmptyState, focusRing, formatMoney, toNumber } from "@/components/app";
import { boardCollision, columnJump } from "@/components/app/boardDnd";

const stageLabel = (id) => stageOf(id).label;

function CardBody({ client }) {
  const stage = stageOf(client.status);
  const due = followUpInfo(client.next_followup_at);
  const money =
    stage.group === "leads"
      ? budgetText(client.min_budget, client.max_budget)
      : toNumber(client.lifetime_value) > 0
        ? `${formatMoney(client.lifetime_value, 0)} paid`
        : null;

  return (
    <>
      <div className="flex items-center gap-[10px]">
        <ClientAvatar name={client.name} size="sm" />
        <h3 className="min-w-0 flex-1 truncate text-[14px] font-semibold tracking-[-0.01em] text-night-50">{client.name}</h3>
        {client.attention_required && (
          <span className="h-[7px] w-[7px] shrink-0 rounded-full bg-[#fbb315]" title={client.attention_reasons?.join(", ")}>
            <span className="sr-only">Needs you: {client.attention_reasons?.join(", ")}</span>
          </span>
        )}
      </div>
      {(money || due) && (
        <p className="mt-[12px] flex flex-wrap items-center gap-x-[12px] gap-y-[4px] text-[12px] text-night-400">
          {money && <span className="tabular-nums text-night-300">{money}</span>}
          {due && (
            <span className={clsx("inline-flex items-center gap-[5px]", due.late && "text-night-50")}>
              {due.late ? (
                <TriangleAlert className="h-[12px] w-[12px] text-[#fbb315]" aria-hidden="true" />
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

const cardClass = "block rounded-[14px] border border-white/[0.07] bg-night-800 p-[12px] transition-colors hover:border-white/[0.16]";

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

function Column({ stage, clients, dragging, suppressClick }) {
  const { setNodeRef, isOver } = useDroppable({ id: stage.value });
  return (
    <section
      ref={setNodeRef}
      aria-label={`${stage.label}, ${clients.length}`}
      className={clsx(
        "flex min-h-[220px] flex-col rounded-[18px] border p-[8px] transition-colors",
        isOver ? "border-accent/50 bg-accent/[0.05]" : "border-white/[0.06] bg-white/[0.015]",
      )}
    >
      <header className="flex items-center gap-[8px] px-[8px] pb-[12px] pt-[6px]">
        <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: stageOf(stage.value).color }} />
        <h2 className="truncate text-[13.5px] font-medium text-night-50">{stage.label}</h2>
        <span className="text-[12.5px] tabular-nums text-night-400">{clients.length}</span>
      </header>
      <div className="flex flex-1 flex-col gap-[8px]">
        {clients.map((client) => (
          <Card key={client.id} client={client} suppressClick={suppressClick} />
        ))}
        {clients.length === 0 && (
          <div
            className={clsx(
              "grid min-h-[84px] place-items-center rounded-[12px] border border-dashed px-[12px] text-center text-[12.5px] transition-colors",
              dragging ? "border-white/[0.14] text-night-300" : "border-white/[0.07] text-night-400",
            )}
          >
            {dragging ? `Move to ${stage.label.toLowerCase()}` : "Nobody here"}
          </div>
        )}
      </div>
    </section>
  );
}

// Clients by stage. Dragging a card to another column changes their stage,
// which the client's history records.
export default function PipelineBoard() {
  const { data: clients = [], isLoading } = useClients();
  const updateClient = useUpdateClient();
  const { open, dialogs } = useClientDialogs();
  const [activeId, setActiveId] = useState(null);
  const lastDragEnd = useRef(0);

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: columnJump,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const byId = (id) => clients.find((c) => c.id === id);
  const active = activeId != null ? byId(activeId) : null;
  const suppressClick = () => Date.now() - lastDragEnd.current < 300;

  const handleDragEnd = ({ active: dragged, over }) => {
    lastDragEnd.current = Date.now();
    setActiveId(null);
    const client = byId(dragged.id);
    if (!client || !over || over.id === client.status) return;
    updateClient.mutate(
      { id: client.id, status: over.id },
      { onError: () => toast.error(`Couldn't move ${client.name}`) },
    );
  };

  const announcements = {
    onDragStart: ({ active: a }) =>
      `Picked up ${byId(a.id)?.name}. Left and right arrows move them between stages. Space drops, Escape cancels.`,
    onDragOver: ({ active: a, over }) => (over ? `${byId(a.id)?.name} is over ${stageLabel(over.id)}.` : undefined),
    onDragEnd: ({ active: a, over }) =>
      over ? `${byId(a.id)?.name} moved to ${stageLabel(over.id)}.` : `${byId(a.id)?.name} put back.`,
    onDragCancel: ({ active: a }) => `Move cancelled. ${byId(a.id)?.name} stays where they were.`,
  };

  return (
    <div className="flex h-full flex-col bg-night-900 font-brand text-night-50 antialiased">
      <div className="mx-auto w-full max-w-[1320px] shrink-0 px-[16px] pt-[24px] sm:px-[24px] sm:pt-[32px] lg:px-[40px] lg:pt-[36px]">
        <header className="flex flex-col gap-[16px] md:flex-row md:items-end md:justify-between">
          <div>
            <h1 className="text-[30px] font-semibold leading-[1.1] tracking-[-0.035em] sm:text-[36px]">Pipeline</h1>
            <p className="mt-[10px] text-[15px] leading-[22px] text-night-300">
              Every client by stage, from first enquiry to done. Drag one to move it on.
            </p>
          </div>
          <Button variant="primary" onClick={() => open("new")}>
            <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
            New client
          </Button>
        </header>
      </div>

      {isLoading ? (
        <div className="mx-auto mt-[24px] grid w-full max-w-[1320px] grid-cols-2 gap-[12px] px-[16px] sm:px-[24px] lg:grid-cols-4 lg:px-[40px]">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="h-[260px] rounded-[18px] bg-white/[0.04] motion-safe:animate-pulse" />
          ))}
        </div>
      ) : clients.length === 0 ? (
        <div className="mx-auto mt-[24px] w-full max-w-[1320px] px-[16px] sm:px-[24px] lg:px-[40px]">
          <div className="rounded-[20px] border border-dashed border-white/[0.1]">
            <EmptyState icon={Plus} title="Your pipeline is empty">
              Add a client or a lead, then move them along as the work does.
            </EmptyState>
          </div>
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
                "Press Enter to open the client. To change their stage, press Space, use the left and right arrows to pick a column, then press Space again.",
            },
          }}
        >
          {/* Relative, so nothing inside can escape the scroll box and widen the page. */}
          <div className="relative mt-[24px] min-h-0 flex-1 overflow-auto pb-[32px]">
            <div className="inline-flex gap-[20px] px-[16px] sm:px-[24px] lg:pl-[max(40px,calc((100%-1320px)/2+40px))] lg:pr-[40px]">
              {GROUPS.map((group) => (
                <div key={group.id} role="group" aria-label={group.label} className="shrink-0">
                  <p className="mb-[10px] px-[4px] font-brand-mono text-[11.5px] font-medium uppercase tracking-[0.08em] text-night-400">
                    {group.label}
                  </p>
                  <div className="grid auto-cols-[248px] grid-flow-col gap-[10px]">
                    {STAGES.filter((s) => s.group === group.id).map((stage) => (
                      <Column
                        key={stage.value}
                        stage={stage}
                        dragging={activeId != null}
                        suppressClick={suppressClick}
                        clients={clients
                          .filter((c) => c.status === stage.value)
                          .sort((a, b) => a.name.localeCompare(b.name))}
                      />
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
            {active ? (
              <div className={clsx(cardClass, "cursor-grabbing border-white/[0.2] bg-[#14141f] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)]")}>
                <CardBody client={active} />
              </div>
            ) : null}
          </DragOverlay>
        </DndContext>
      )}

      {dialogs}
    </div>
  );
}
