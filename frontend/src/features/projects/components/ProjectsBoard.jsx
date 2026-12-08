import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  pointerWithin,
  rectIntersection,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useProjects } from "../hooks/useProjects";
import { STATUS_OPTIONS, getStatusConfig, statusPatch } from "../utils/projectStatus";
import { DueLabel, describeProject } from "./projectSummary";
import { Meter, focusRing } from "@/components/app";

const dotColors = { good: "#34d399", warning: "#fbb315", accent: "#6199f6", danger: "#f87171", neutral: "#8a8a99" };

const COLUMNS = STATUS_OPTIONS.map((option) => ({
  ...option,
  color: dotColors[getStatusConfig({ status: option.value }).tone],
}));

const columnLabel = (id) => COLUMNS.find((c) => c.value === id)?.label ?? id;

// Pointer first, so a card dropped onto a column's empty space still counts.
// Keyboard drags have no pointer, so they fall back to overlap.
function collision(args) {
  const hits = pointerWithin(args);
  return hits.length ? hits : rectIntersection(args);
}

// Left and right arrows jump a whole column, so a keyboard user moves a
// project in one press instead of nudging it 25px at a time.
function columnJump(event, { currentCoordinates, context }) {
  if (event.code !== "ArrowRight" && event.code !== "ArrowLeft") return undefined;
  event.preventDefault();
  const { collisionRect, droppableRects } = context;
  if (!collisionRect) return undefined;

  const columns = [...droppableRects.values()].sort((a, b) => a.left - b.left);
  const centre = collisionRect.left + collisionRect.width / 2;
  let index = columns.findIndex((r) => centre >= r.left && centre <= r.right);
  if (index === -1) index = 0;
  const target = columns[index + (event.code === "ArrowRight" ? 1 : -1)];
  if (!target) return undefined;

  return { x: currentCoordinates.x + (target.left - columns[index].left), y: currentCoordinates.y };
}

function BoardCardBody({ project, info }) {
  return (
    <>
      <p className="truncate text-[12.5px] text-night-400">{project.client_name || "No client"}</p>
      <h3 className="mt-[4px] line-clamp-2 text-[14.5px] font-semibold leading-[20px] tracking-[-0.01em] text-night-50">
        {project.name}
      </h3>
      <div className="mt-[14px] flex items-center gap-[10px]">
        <Meter
          value={info.progress}
          tone={project.status === "completed" ? "good" : "accent"}
          label={`${project.name} progress`}
          height={4}
          className="flex-1"
        />
        <span className="text-[12px] font-medium tabular-nums text-night-300">{info.progress}%</span>
      </div>
      <p className="mt-[10px] flex flex-wrap items-center gap-x-[12px] gap-y-[4px] text-[12px] text-night-400">
        <DueLabel info={info} />
        <span>{info.hours.toLocaleString("en-GB")} h</span>
      </p>
    </>
  );
}

const cardClass =
  "block rounded-[14px] border border-white/[0.07] bg-night-800 p-[14px] transition-colors hover:border-white/[0.16]";

function BoardCard({ project, suppressClick }) {
  const info = describeProject(project);
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: project.id, data: { project } });

  return (
    <Link
      ref={setNodeRef}
      to={`/projects/${project.id}`}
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
      <BoardCardBody project={project} info={info} />
    </Link>
  );
}

function Column({ column, projects, suppressClick, dragging }) {
  const { setNodeRef, isOver } = useDroppable({ id: column.value });

  return (
    <section
      ref={setNodeRef}
      aria-label={`${column.label}, ${projects.length}`}
      className={clsx(
        "flex min-h-[260px] flex-col rounded-[18px] border p-[8px] transition-colors",
        isOver ? "border-accent/50 bg-accent/[0.05]" : "border-white/[0.06] bg-white/[0.015]",
      )}
    >
      <header className="flex items-center gap-[8px] px-[8px] pb-[12px] pt-[6px]">
        <span aria-hidden="true" className="h-[7px] w-[7px] rounded-full" style={{ background: column.color }} />
        <h2 className="text-[13.5px] font-medium text-night-50">{column.label}</h2>
        <span className="text-[12.5px] tabular-nums text-night-400">{projects.length}</span>
      </header>

      <div className="flex flex-1 flex-col gap-[8px]">
        {projects.map((project) => (
          <BoardCard key={project.id} project={project} suppressClick={suppressClick} />
        ))}
        {projects.length === 0 && (
          <div
            className={clsx(
              "grid min-h-[96px] place-items-center rounded-[12px] border border-dashed px-[12px] text-center text-[12.5px] transition-colors",
              dragging ? "border-white/[0.14] text-night-300" : "border-white/[0.07] text-night-400",
            )}
          >
            {dragging ? `Drop here to mark ${column.label.toLowerCase()}` : "Nothing here"}
          </div>
        )}
      </div>
    </section>
  );
}

// Projects grouped by status. Dragging a card to another column changes its status.
export default function ProjectsBoard({ projects }) {
  const queryClient = useQueryClient();
  const { updateProject } = useProjects();
  const [activeId, setActiveId] = useState(null);
  const lastDragEnd = useRef(0);

  const sensors = useSensors(
    // A short distance before a drag starts, so a plain click still opens the project.
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    // On touch, a long press picks a card up and a swipe still scrolls.
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    // Enter stays free to open the link; Space picks a card up.
    useSensor(KeyboardSensor, {
      coordinateGetter: columnJump,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const byId = (id) => projects.find((p) => p.id === id);
  const active = activeId != null ? byId(activeId) : null;
  // The click that ends a drag shouldn't also open the project.
  const suppressClick = () => Date.now() - lastDragEnd.current < 300;

  const move = async (project, status) => {
    const patch = statusPatch(status);
    const previous = queryClient.getQueryData(["projects"]);
    const apply = (list) => list.map((p) => (p.id === project.id ? { ...p, ...patch } : p));
    queryClient.setQueryData(["projects"], (old) =>
      !old ? old : Array.isArray(old) ? apply(old) : { ...old, results: apply(old.results || []) },
    );
    try {
      await updateProject.mutateAsync({ id: project.id, ...patch });
    } catch {
      queryClient.setQueryData(["projects"], previous);
      toast.error(`Couldn't move ${project.name}`);
    }
  };

  const handleDragEnd = ({ active: dragged, over }) => {
    lastDragEnd.current = Date.now();
    setActiveId(null);
    const project = byId(dragged.id);
    if (!project || !over || over.id === project.status) return;
    move(project, over.id);
  };

  const announcements = {
    onDragStart: ({ active: a }) =>
      `Picked up ${byId(a.id)?.name}. Left and right arrows move it between statuses. Space drops it, Escape cancels.`,
    onDragOver: ({ active: a, over }) => (over ? `${byId(a.id)?.name} is over ${columnLabel(over.id)}.` : undefined),
    onDragEnd: ({ active: a, over }) =>
      over ? `${byId(a.id)?.name} moved to ${columnLabel(over.id)}.` : `${byId(a.id)?.name} put back.`,
    onDragCancel: ({ active: a }) => `Move cancelled. ${byId(a.id)?.name} stays where it was.`,
  };

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={collision}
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
            "Press Enter to open the project. To change its status, press Space, use the left and right arrows to pick a column, then press Space again.",
        },
      }}
    >
      <div className="-mx-[16px] overflow-x-auto px-[16px] pb-[4px] sm:-mx-[24px] sm:px-[24px] lg:mx-0 lg:px-0">
        <div className="grid auto-cols-[minmax(264px,1fr)] grid-flow-col gap-[12px]">
          {COLUMNS.map((column) => (
            <Column
              key={column.value}
              column={column}
              dragging={activeId != null}
              suppressClick={suppressClick}
              projects={projects.filter((p) => p.status === column.value)}
            />
          ))}
        </div>
      </div>

      <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
        {active ? (
          <div
            className={clsx(
              cardClass,
              "cursor-grabbing border-white/[0.2] bg-[#14141f] shadow-[0_24px_48px_-12px_rgba(0,0,0,0.8)]",
            )}
          >
            <BoardCardBody project={active} info={describeProject(active)} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
