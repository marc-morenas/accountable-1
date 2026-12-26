import { useMutation, useQueryClient } from "@tanstack/vue-query";
import { moveCard } from "@/lib/pipeline";
import { request } from "./client";
import { today } from "./now";
import { defineResource } from "./resource";
import type { Project, Stage } from "./types";

export const projects = defineResource<Project, Project>("projects");

interface Move {
  id: number;
  stage: Stage;
  position: number;
}

/** Moves a card straight away, and puts it back if the save fails. */
export function useMoveProject() {
  const client = useQueryClient();
  const queryKey = ["projects"];
  const save = useMutation({
    mutationFn: ({ id, stage, position }: Move & { before?: Project[] }) =>
      request<Project>("PATCH", `/projects/${id}/move`, { stage, position }),
    onError: (_error, { before }) => client.setQueryData(queryKey, before),
  });
  /** Resolves once the board shows the move, before the server has answered. */
  return async (move: Move) => {
    await client.cancelQueries({ queryKey, exact: true });
    const before = client.getQueryData<Project[]>(queryKey);
    client.setQueryData<Project[]>(queryKey, (all) => all && moveCard(all, move.id, move.stage, move.position, today.value));
    save.mutate({ ...move, before });
  };
}
