import { useRef, useState } from "react";
import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { Menu, MenuButton, MenuItem, MenuItems } from "@headlessui/react";
import { MoreHorizontal, Pencil, Plus, Trash2 } from "lucide-react";
import { clsx } from "clsx";
import toast from "react-hot-toast";

import { useTaskLists, useTasks } from "../hooks/useTasks";
import { PRIORITY, PRIORITY_OPTIONS } from "../utils/projectStatus";
import TaskCard from "./TaskCard";
import {
  Button,
  Modal,
  Select,
  Spinner,
  focusRing,
  inputClass,
  menuItemClass,
  menuPanelClass,
  plural,
  textareaClass,
} from "@/components/app";

function AddTaskForm({ list, projectId, onClose }) {
  const { createTask } = useTasks();
  const [title, setTitle] = useState("");
  const [priority, setPriority] = useState("medium");
  const [dueDate, setDueDate] = useState("");
  const titleRef = useRef(null);

  const submit = async (e) => {
    e?.preventDefault();
    if (!title.trim()) return onClose();
    if (createTask.isPending) return;
    try {
      await createTask.mutateAsync({
        title: title.trim(),
        task_list: list.id,
        priority,
        due_date: dueDate ? `${dueDate}T00:00:00` : null,
        labels: [],
        project: projectId,
        position: list.tasks?.length || 0,
      });
      // Stay open for the next one, the way you jot down a list.
      setTitle("");
      setDueDate("");
      titleRef.current?.focus();
    } catch (err) {
      const data = err?.response?.data;
      toast.error(data?.non_field_errors?.[0] || data?.due_date?.[0] || "Couldn't add the task");
    }
  };

  return (
    <form onSubmit={submit} className="rounded-[12px] border border-white/[0.1] bg-night-800 p-[10px]">
      <textarea
        ref={titleRef}
        autoFocus
        rows={2}
        aria-label="Task"
        placeholder="What needs doing?"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) submit(e);
          if (e.key === "Escape") onClose();
        }}
        className={clsx(textareaClass, "!resize-none text-[13.5px]")}
      />
      <div className="mt-[8px] grid grid-cols-2 gap-[6px]">
        <Select aria-label="Priority" value={priority} onChange={(e) => setPriority(e.target.value)}>
          {PRIORITY_OPTIONS.map((p) => (
            <option key={p} value={p}>
              {PRIORITY[p].label}
            </option>
          ))}
        </Select>
        <input
          type="date"
          aria-label="Due date"
          value={dueDate}
          onChange={(e) => setDueDate(e.target.value)}
          className={clsx(inputClass, "px-[10px] text-[13px]")}
        />
      </div>
      <div className="mt-[10px] flex justify-end gap-[6px]">
        <Button size="sm" variant="ghost" onClick={onClose}>
          Done
        </Button>
        <Button size="sm" variant="primary" type="submit" disabled={!title.trim() || createTask.isPending}>
          {createTask.isPending && <Spinner className="h-[12px] w-[12px]" />}
          Add task
        </Button>
      </div>
    </form>
  );
}

export default function TaskList({ list, projectId, onTaskClick }) {
  const { setNodeRef } = useDroppable({ id: `list-${list.id}` });
  const { updateTaskList, deleteTaskList } = useTaskLists();

  const [isAdding, setIsAdding] = useState(false);
  const [isRenaming, setIsRenaming] = useState(false);
  const [listName, setListName] = useState(list.name);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const tasks = list.tasks || [];
  const open = tasks.filter((t) => !t.completed).length;

  const rename = async () => {
    const name = listName.trim();
    setIsRenaming(false);
    if (!name || name === list.name) return setListName(list.name);
    try {
      await updateTaskList.mutateAsync({ id: list.id, name });
    } catch {
      setListName(list.name);
      toast.error("Couldn't rename the list");
    }
  };

  const remove = async () => {
    try {
      await deleteTaskList.mutateAsync(list.id);
      toast.success("List deleted");
      setConfirmDelete(false);
    } catch {
      toast.error("Couldn't delete the list");
    }
  };

  return (
    <section
      aria-label={list.name}
      className="flex max-h-full w-[296px] shrink-0 flex-col rounded-[18px] border border-white/[0.06] bg-white/[0.015]"
    >
      <header className="flex items-center gap-[8px] py-[10px] pl-[14px] pr-[8px]">
        {isRenaming ? (
          <input
            autoFocus
            aria-label="List name"
            value={listName}
            onChange={(e) => setListName(e.target.value)}
            onBlur={rename}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.currentTarget.blur();
              if (e.key === "Escape") {
                setListName(list.name);
                setIsRenaming(false);
              }
            }}
            className={clsx(inputClass, "h-[32px] text-[13.5px] font-medium")}
          />
        ) : (
          <>
            <h3 className="min-w-0 truncate text-[13.5px] font-medium text-night-50">{list.name}</h3>
            <span className="text-[12.5px] tabular-nums text-night-400" title={`${open} open, ${tasks.length - open} done`}>
              {tasks.length}
            </span>
          </>
        )}

        <Menu as="div" className="ml-auto">
          <MenuButton
            className={clsx(
              "grid h-[28px] w-[28px] place-items-center rounded-[8px] text-night-400 transition-colors hover:bg-white/[0.06] hover:text-night-50",
              focusRing,
            )}
          >
            <MoreHorizontal className="h-[16px] w-[16px]" aria-hidden="true" />
            <span className="sr-only">{list.name} options</span>
          </MenuButton>
          <MenuItems anchor="bottom end" className={clsx(menuPanelClass, "mt-[4px] min-w-[170px]")}>
            <MenuItem>
              <button type="button" onClick={() => setIsRenaming(true)} className={menuItemClass}>
                <Pencil className="h-[15px] w-[15px]" aria-hidden="true" />
                Rename
              </button>
            </MenuItem>
            <MenuItem>
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className={clsx(menuItemClass, "text-[#fca5a5] data-[focus]:bg-[#f87171]/10 data-[focus]:text-[#fca5a5]")}
              >
                <Trash2 className="h-[15px] w-[15px]" aria-hidden="true" />
                Delete list
              </button>
            </MenuItem>
          </MenuItems>
        </Menu>
      </header>

      <div
        ref={setNodeRef}
        data-list-scroll="true"
        className="flex min-h-0 flex-1 flex-col gap-[8px] overflow-y-auto px-[8px] pb-[8px]"
      >
        <SortableContext items={tasks.map((t) => t.id)} strategy={verticalListSortingStrategy}>
          {tasks.map((task) => (
            <TaskCard key={task.id} task={task} onClick={() => onTaskClick(task)} />
          ))}
        </SortableContext>

        {tasks.length === 0 && !isAdding && (
          <div className="grid min-h-[64px] place-items-center rounded-[12px] border border-dashed border-white/[0.08] text-[12.5px] text-night-400">
            No tasks yet
          </div>
        )}

        {isAdding && <AddTaskForm list={list} projectId={projectId} onClose={() => setIsAdding(false)} />}
      </div>

      {!isAdding && (
        <div className="px-[8px] pb-[8px]">
          <button
            type="button"
            onClick={() => setIsAdding(true)}
            className={clsx(
              "flex h-[36px] w-full items-center gap-[8px] rounded-[10px] px-[10px] text-[13px] font-medium text-night-400 transition-colors hover:bg-white/[0.04] hover:text-night-50",
              focusRing,
            )}
          >
            <Plus className="h-[15px] w-[15px]" aria-hidden="true" />
            Add a task
          </button>
        </div>
      )}

      <Modal
        open={confirmDelete}
        onClose={() => !deleteTaskList.isPending && setConfirmDelete(false)}
        icon={Trash2}
        tone="danger"
        size="sm"
        title={`Delete “${list.name}”?`}
        description={
          tasks.length
            ? `Its ${plural(tasks.length, "task")} ${tasks.length === 1 ? "goes" : "go"} with it, with subtasks and any time logged. This can't be undone.`
            : "This can't be undone."
        }
        footer={
          <>
            <Button variant="ghost" onClick={() => setConfirmDelete(false)} disabled={deleteTaskList.isPending}>
              Cancel
            </Button>
            <Button variant="danger" onClick={remove} disabled={deleteTaskList.isPending}>
              {deleteTaskList.isPending && <Spinner />}
              Delete list
            </Button>
          </>
        }
      />
    </section>
  );
}
