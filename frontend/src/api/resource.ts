import { useMutation, useQuery, useQueryClient } from "@tanstack/vue-query";
import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { request } from "./client";
import type { DeleteImpact } from "./types";

export type Values = Record<string, unknown>;

/** The list, page, save and delete requests that every kind of record has in common. */
export function defineResource<Row, Detail>(name: string, { onRemoved }: { onRemoved?: (id: number) => void } = {}) {
  return {
    name,

    useList: (enabled: MaybeRefOrGetter<boolean> = true) =>
      useQuery({
        queryKey: [name],
        queryFn: () => request<Row[]>("GET", `/${name}`),
        enabled: () => toValue(enabled),
      }),

    useOne: (id: MaybeRefOrGetter<number>) =>
      useQuery({
        queryKey: computed(() => [name, toValue(id)]),
        queryFn: () => request<Detail>("GET", `/${name}/${toValue(id)}`),
      }),

    /** Adds a record, or edits the one with this id. */
    useSave: () =>
      useMutation({
        mutationFn: ({ id, values }: { id?: number; values: Values }) =>
          id === undefined
            ? request<Detail & { id: number }>("POST", `/${name}`, values)
            : request<Detail & { id: number }>("PATCH", `/${name}/${id}`, values),
        meta: { saved: "Saved" },
      }),

    useDeleteImpact: (id: MaybeRefOrGetter<number>) =>
      useQuery({
        queryKey: computed(() => [name, toValue(id), "delete-impact"]),
        queryFn: () => request<DeleteImpact>("GET", `/${name}/${toValue(id)}/delete-impact`),
        gcTime: 0,
      }),

    useRemove: () => {
      const client = useQueryClient();
      return useMutation({
        mutationFn: ({ id, body }: { id: number; body?: Values }) => request<void>("DELETE", `/${name}/${id}`, body),
        // Otherwise its own page would ask for it again.
        onSuccess: (_data, { id }) => {
          client.removeQueries({ queryKey: [name, id] });
          onRemoved?.(id);
        },
        meta: { saved: "Deleted" },
      });
    },
  };
}
