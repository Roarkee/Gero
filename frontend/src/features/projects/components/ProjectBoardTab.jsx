import { useCallback, useEffect, useRef, useState } from "react";
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  MouseSensor,
  TouchSensor,
  closestCorners,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import { arrayMove, sortableKeyboardCoordinates } from "@dnd-kit/sortable";
import { Plus } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useTaskLists, useTasks } from "../hooks/useTasks";
import TaskList from "./TaskList";
import { TaskCardPreview } from "./TaskCard";
import TaskDetailDrawer from "./TaskDetailDrawer";
import { Button, Spinner, focusRing, inputClass } from "@/components/app";

const sortLists = (lists) =>
  [...lists]
    .sort((a, b) => a.position - b.position)
    .map((list) => ({ ...list, tasks: [...(list.tasks || [])].sort((a, b) => a.position - b.position) }));

const isListId = (id) => typeof id === "string" && id.startsWith("list-");

export default function ProjectBoardTab({ project }) {
  const { createTaskList } = useTaskLists();
  const { moveTasks } = useTasks();

  const [taskLists, setTaskLists] = useState([]);
  const [isCreatingList, setIsCreatingList] = useState(false);
  const [newListName, setNewListName] = useState("");
  const [selectedTaskId, setSelectedTaskId] = useState(null);
  const [activeTaskId, setActiveTaskId] = useState(null);

  const boardRef = useRef(null);
  // The board as it was when a drag started: to undo a cancelled drag, and to
  // work out which tasks actually changed when it ends.
  const dragOrigin = useRef(null);

  // Follow the server's copy, except mid-drag, when the local order is the truth.
  useEffect(() => {
    if (dragOrigin.current || !project?.task_lists) return;
    setTaskLists(sortLists(project.task_lists));
  }, [project]);

  // A plain mouse wheel over the board's empty space scrolls sideways.
  useEffect(() => {
    const el = boardRef.current;
    if (!el) return;
    const onWheel = (e) => {
      if (e.deltaX !== 0 || e.target.closest('[data-list-scroll="true"]')) return;
      if (e.deltaY !== 0 && el.scrollWidth > el.clientWidth) {
        e.preventDefault();
        el.scrollLeft += e.deltaY;
      }
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, []);

  const scrollToEnd = useCallback(() => {
    requestAnimationFrame(() => {
      const el = boardRef.current;
      if (el) el.scrollTo({ left: el.scrollWidth, behavior: "smooth" });
    });
  }, []);

  const handleCreateList = async () => {
    const name = newListName.trim();
    if (!name || createTaskList.isPending) return;
    try {
      await createTaskList.mutateAsync({ name, project: project.id, list_type: "custom", position: taskLists.length });
      setNewListName("");
      setIsCreatingList(false);
      scrollToEnd();
    } catch {
      toast.error("Couldn't add the list");
    }
  };

  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 250, tolerance: 8 } }),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
      keyboardCodes: { start: ["Space"], cancel: ["Escape"], end: ["Space", "Enter"] },
    }),
  );

  const listIdOf = (id, lists = taskLists) => {
    if (isListId(id)) return Number(id.slice(5));
    return lists.find((l) => l.tasks.some((t) => t.id === id))?.id;
  };
  const taskById = (id) => taskLists.flatMap((l) => l.tasks).find((t) => t.id === id);

  const handleDragStart = ({ active }) => {
    dragOrigin.current = taskLists;
    setActiveTaskId(active.id);
  };

  // Moving into another list happens while dragging, so its cards make room.
  const handleDragOver = ({ active, over }) => {
    if (!over) return;
    setTaskLists((lists) => {
      const from = listIdOf(active.id, lists);
      const to = listIdOf(over.id, lists);
      if (from == null || to == null || from === to) return lists;
      const source = lists.find((l) => l.id === from);
      const target = lists.find((l) => l.id === to);
      const task = source.tasks.find((t) => t.id === active.id);
      const overIndex = target.tasks.findIndex((t) => t.id === over.id);
      const index = overIndex === -1 ? target.tasks.length : overIndex;
      return lists.map((l) => {
        if (l.id === from) return { ...l, tasks: l.tasks.filter((t) => t.id !== active.id) };
        if (l.id === to) return { ...l, tasks: [...l.tasks.slice(0, index), task, ...l.tasks.slice(index)] };
        return l;
      });
    });
  };

  const handleDragCancel = () => {
    if (dragOrigin.current) setTaskLists(dragOrigin.current);
    dragOrigin.current = null;
    setActiveTaskId(null);
  };

  const handleDragEnd = async ({ active, over }) => {
    const origin = dragOrigin.current;
    setActiveTaskId(null);
    if (!origin || !over) return handleDragCancel();

    // Reorder within the list the card has ended up in.
    let next = taskLists;
    const listId = listIdOf(active.id);
    const list = next.find((l) => l.id === listId);
    if (list && !isListId(over.id)) {
      const from = list.tasks.findIndex((t) => t.id === active.id);
      const to = list.tasks.findIndex((t) => t.id === over.id);
      if (to !== -1 && from !== to) {
        next = next.map((l) => (l.id === listId ? { ...l, tasks: arrayMove(l.tasks, from, to) } : l));
      }
    }
    setTaskLists(next);

    // Save only what changed: a new list, or a new place in one.
    const before = new Map();
    origin.forEach((l) => l.tasks.forEach((t, i) => before.set(t.id, { list: l.id, index: i })));
    const changes = [];
    next.forEach((l) =>
      l.tasks.forEach((t, i) => {
        const was = before.get(t.id);
        if (!was || was.list !== l.id || was.index !== i) {
          changes.push({ id: t.id, position: i, ...(was?.list !== l.id ? { task_list: l.id } : {}) });
        }
      }),
    );

    try {
      if (changes.length) await moveTasks.mutateAsync(changes);
    } catch {
      setTaskLists(origin);
      toast.error("Couldn't move the task");
    } finally {
      dragOrigin.current = null;
    }
  };

  const activeTask = activeTaskId != null ? taskById(activeTaskId) : null;
  const selectedTask = selectedTaskId != null ? taskById(selectedTaskId) : null;
  const selectedList = selectedTask ? taskLists.find((l) => l.id === listIdOf(selectedTask.id)) : null;

  const announcements = {
    onDragStart: ({ active }) => `Picked up ${taskById(active.id)?.title}.`,
    onDragOver: ({ active, over }) => {
      if (!over) return undefined;
      const list = taskLists.find((l) => l.id === listIdOf(over.id));
      return list ? `${taskById(active.id)?.title} is in ${list.name}.` : undefined;
    },
    onDragEnd: ({ active }) => {
      const list = taskLists.find((l) => l.id === listIdOf(active.id));
      return `${taskById(active.id)?.title} dropped${list ? ` in ${list.name}` : ""}.`;
    },
    onDragCancel: ({ active }) => `Move cancelled. ${taskById(active.id)?.title} is back where it was.`,
  };

  return (
    <div className="flex h-full flex-col overflow-hidden bg-night-900 font-brand">
      <div ref={boardRef} style={{ position: "relative", flex: "1 1 0%", overflowX: "auto", overflowY: "hidden" }}>
        <div
          className="inline-flex flex-nowrap items-start gap-[12px] px-[16px] pb-[24px] pt-[20px] sm:px-[24px] lg:pl-[max(40px,calc((100%-1320px)/2+40px))] lg:pr-[40px]"
          style={{ height: "100%" }}
        >
          <DndContext
            sensors={sensors}
            collisionDetection={closestCorners}
            // Scroll the board, never the page: the app shell doesn't scroll, and a
            // card hanging past the window edge would otherwise nudge it sideways.
            autoScroll={{ canScroll: (el) => el !== document.scrollingElement }}
            onDragStart={handleDragStart}
            onDragOver={handleDragOver}
            onDragEnd={handleDragEnd}
            onDragCancel={handleDragCancel}
            accessibility={{
              announcements,
              screenReaderInstructions: {
                draggable:
                  "Press Enter to open the task. To move it, press Space, use the arrow keys, then press Space again. Escape cancels.",
              },
            }}
          >
            {taskLists.map((list) => (
              <TaskList key={list.id} list={list} projectId={project.id} onTaskClick={(task) => setSelectedTaskId(task.id)} />
            ))}

            <DragOverlay dropAnimation={{ duration: 180, easing: "cubic-bezier(0.2, 0, 0, 1)" }}>
              {activeTask ? (
                <div className="w-[280px]">
                  <TaskCardPreview task={activeTask} />
                </div>
              ) : null}
            </DragOverlay>
          </DndContext>

          {/* Adding a list: always the last column. */}
          <div className="w-[296px] shrink-0">
            {isCreatingList ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleCreateList();
                }}
                className="rounded-[18px] border border-white/[0.08] bg-night-800 p-[10px]"
              >
                <input
                  autoFocus
                  type="text"
                  aria-label="List name"
                  placeholder="List name..."
                  value={newListName}
                  onChange={(e) => setNewListName(e.target.value)}
                  onKeyDown={(e) => e.key === "Escape" && setIsCreatingList(false)}
                  className={clsx(inputClass, "text-[13.5px]")}
                />
                <div className="mt-[10px] flex justify-end gap-[6px]">
                  <Button size="sm" variant="ghost" onClick={() => setIsCreatingList(false)}>
                    Cancel
                  </Button>
                  <Button size="sm" variant="primary" type="submit" disabled={!newListName.trim() || createTaskList.isPending}>
                    {createTaskList.isPending && <Spinner className="h-[12px] w-[12px]" />}
                    Add list
                  </Button>
                </div>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => {
                  setIsCreatingList(true);
                  scrollToEnd();
                }}
                className={clsx(
                  "flex h-[46px] w-full items-center justify-center gap-[8px] rounded-[18px] border border-dashed border-white/[0.1] text-[13.5px] font-medium text-night-400 transition-colors hover:border-white/25 hover:text-night-50",
                  focusRing,
                )}
              >
                <Plus className="h-[16px] w-[16px]" aria-hidden="true" />
                Add another list
              </button>
            )}
          </div>
        </div>
      </div>

      <TaskDetailDrawer
        isOpen={!!selectedTask}
        onClose={() => setSelectedTaskId(null)}
        task={selectedTask}
        listName={selectedList?.name}
        projectId={project.id}
      />
    </div>
  );
}
