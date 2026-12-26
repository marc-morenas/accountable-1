import { useMutation } from "@tanstack/vue-query";
import { request } from "./client";
import { defineResource } from "./resource";
import type { Chore, ChoreDetail, Completion } from "./types";

export const chores = defineResource<Chore, ChoreDetail>("chores");

/** Without a date, this ticks every outstanding day. */
export const tickChore = (id: number, due_date?: string) =>
  request<{ completions: Completion[] }>("POST", `/chores/${id}/tick`, due_date ? { due_date } : {});

/** Removes completions. One tick can have made several. */
export const useUndoTick = () =>
  useMutation({
    mutationFn: async (completionIds: number[]) => {
      for (const id of completionIds) await request<void>("DELETE", `/chore-completions/${id}`);
    },
  });
