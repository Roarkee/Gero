import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { projectsApi } from "../api/projects.api";

// A project's detail is cached under ["project", id]. These helpers change the
// tasks inside every cached project at once (a query-key prefix match), so a
// tick or an edit shows straight away, and put things back if the request fails.
async function patchCachedProjects(queryClient, updateLists) {
  await queryClient.cancelQueries({ queryKey: ["project"] });
  const previous = queryClient.getQueriesData({ queryKey: ["project"] });
  queryClient.setQueriesData({ queryKey: ["project"] }, (old) =>
    old?.task_lists ? { ...old, task_lists: updateLists(old.task_lists) } : old,
  );
  return { previous };
}

function restoreCachedProjects(queryClient, context) {
  context?.previous?.forEach(([key, data]) => queryClient.setQueryData(key, data));
}

const mapTasks = (lists, fn) => lists.map((list) => ({ ...list, tasks: (list.tasks || []).map(fn) }));

// Everything that reads task counts or completion.
function refreshTaskViews(queryClient) {
  queryClient.invalidateQueries({ queryKey: ["tasks"] });
  queryClient.invalidateQueries({ queryKey: ["project"] });
  queryClient.invalidateQueries({ queryKey: ["projects"] });
  queryClient.invalidateQueries({ queryKey: ["projectOverview"] });
  queryClient.invalidateQueries({ queryKey: ["projectHealth"] });
}

export const useTaskLists = () => {
  const queryClient = useQueryClient();

  const taskListsQuery = useQuery({
    queryKey: ["taskLists"],
    queryFn: projectsApi.getTaskLists,
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["taskLists"] });
    queryClient.invalidateQueries({ queryKey: ["project"] });
  };

  const createTaskList = useMutation({ mutationFn: projectsApi.createTaskList, onSuccess: refresh });
  const updateTaskList = useMutation({ mutationFn: projectsApi.updateTaskList, onSuccess: refresh });
  const deleteTaskList = useMutation({
    mutationFn: projectsApi.deleteTaskList,
    onSuccess: () => {
      refresh();
      refreshTaskViews(queryClient);
    },
  });

  return {
    taskListsQuery,
    createTaskList,
    updateTaskList,
    deleteTaskList,
  };
};

export const useTasks = () => {
  const queryClient = useQueryClient();

  const tasksQuery = useQuery({
    queryKey: ["tasks"],
    queryFn: projectsApi.getTasks,
  });

  const createTask = useMutation({
    mutationFn: projectsApi.createTask,
    onSuccess: () => refreshTaskViews(queryClient),
  });

  const updateTask = useMutation({
    mutationFn: projectsApi.updateTask,
    onMutate: (changes) => {
      // Labels are sent as ids but shown as objects; swap them in from the labels cache.
      let shown = changes;
      if (Array.isArray(changes.labels)) {
        const known = queryClient.getQueryData(["labels"]) || [];
        shown = {
          ...changes,
          labels: changes.labels.map((l) => (typeof l === "object" ? l : known.find((k) => k.id === l))).filter(Boolean),
        };
      }
      return patchCachedProjects(queryClient, (lists) =>
        mapTasks(lists, (t) => (t.id === changes.id ? { ...t, ...shown } : t)),
      );
    },
    onError: (err, variables, context) => restoreCachedProjects(queryClient, context),
    onSettled: () => refreshTaskViews(queryClient),
  });

  // Saves a drag on the board: list and position changes for several tasks,
  // sent together and refreshed once, so the board doesn't flicker between them.
  const moveTasks = useMutation({
    mutationFn: (changes) => Promise.all(changes.map((change) => projectsApi.updateTask(change))),
    onSettled: () => refreshTaskViews(queryClient),
  });

  const deleteTask = useMutation({
    mutationFn: projectsApi.deleteTask,
    onMutate: (taskId) =>
      patchCachedProjects(queryClient, (lists) =>
        lists.map((list) => ({ ...list, tasks: (list.tasks || []).filter((t) => t.id !== taskId) })),
      ),
    onError: (err, variables, context) => restoreCachedProjects(queryClient, context),
    onSettled: () => refreshTaskViews(queryClient),
  });

  return {
    tasksQuery,
    createTask,
    updateTask,
    moveTasks,
    deleteTask,
  };
};

export const useSubtasks = () => {
  const queryClient = useQueryClient();

  const createSubtask = useMutation({
    mutationFn: projectsApi.createSubtask,
    onMutate: (data) =>
      patchCachedProjects(queryClient, (lists) =>
        mapTasks(lists, (t) =>
          t.id === data.task
            ? { ...t, subtasks: [...(t.subtasks || []), { id: `temp-${Date.now()}`, ...data, completed: false }] }
            : t,
        ),
      ),
    onError: (err, variables, context) => restoreCachedProjects(queryClient, context),
    onSettled: () => refreshTaskViews(queryClient),
  });

  const updateSubtask = useMutation({
    mutationFn: projectsApi.updateSubtask,
    onMutate: (data) =>
      patchCachedProjects(queryClient, (lists) =>
        mapTasks(lists, (t) =>
          t.subtasks?.some((st) => st.id === data.id)
            ? { ...t, subtasks: t.subtasks.map((st) => (st.id === data.id ? { ...st, ...data } : st)) }
            : t,
        ),
      ),
    onError: (err, variables, context) => restoreCachedProjects(queryClient, context),
    onSettled: () => refreshTaskViews(queryClient),
  });

  const deleteSubtask = useMutation({
    mutationFn: projectsApi.deleteSubtask,
    onMutate: (subtaskId) =>
      patchCachedProjects(queryClient, (lists) =>
        mapTasks(lists, (t) =>
          t.subtasks?.some((st) => st.id === subtaskId)
            ? { ...t, subtasks: t.subtasks.filter((st) => st.id !== subtaskId) }
            : t,
        ),
      ),
    onError: (err, variables, context) => restoreCachedProjects(queryClient, context),
    onSettled: () => refreshTaskViews(queryClient),
  });

  return {
    createSubtask,
    updateSubtask,
    deleteSubtask,
  };
};
