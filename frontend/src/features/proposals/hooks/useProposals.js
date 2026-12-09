import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { proposalsApi } from "../api/proposals.api";

export const useProposals = () => useQuery({ queryKey: ["proposals"], queryFn: proposalsApi.list });

export const useProposal = (id) =>
  useQuery({
    queryKey: ["proposal", String(id)],
    queryFn: () => proposalsApi.state(id),
    enabled: !!id,
    retry: (count, error) => error?.response?.status !== 404 && count < 2,
  });

// One step's data changed: show it at once, then refetch for the server's
// timestamps (which tell later steps they're out of date).
export function useStepMutation(id, key, fn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onSuccess: (result) => {
      queryClient.setQueryData(["proposal", String(id)], (old) =>
        old
          ? {
              ...old,
              [key]: key === "project_id" ? result?.project_id : result,
              updated: { ...(old.updated || {}), [key]: new Date().toISOString() },
            }
          : old,
      );
      queryClient.invalidateQueries({ queryKey: ["proposal", String(id)] });
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
      if (key === "project_id") {
        ["projects", "dashboard", "clients"].forEach((k) => queryClient.invalidateQueries({ queryKey: [k] }));
      }
    },
  });
}

export function useCreateProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: proposalsApi.create,
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["proposals"] }),
  });
}

export function useRetryProposal(id) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => proposalsApi.retry(id),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: ["proposal", String(id)] });
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
    },
  });
}

export function useDeleteProposal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: proposalsApi.remove,
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: ["proposal", String(id)] });
      queryClient.invalidateQueries({ queryKey: ["proposals"] });
    },
  });
}
