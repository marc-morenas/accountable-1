import { useQuery } from "@tanstack/vue-query";
import { computed, toValue, type MaybeRefOrGetter } from "vue";
import { request } from "./client";
import { defineResource } from "./resource";
import type { Activity } from "./types";

export const activities = defineResource<Activity, Activity>("activities");

export type Subject = { person_id: number } | { project_id: number };

export const useTimeline = (subject: MaybeRefOrGetter<Subject>) =>
  useQuery({
    queryKey: computed(() => ["activities", toValue(subject)]),
    queryFn: () => {
      const [[field, id]] = Object.entries(toValue(subject)) as [[string, number]];
      return request<Activity[]>("GET", `/activities?${field}=${id}`);
    },
  });

export const setFollowUpDone = (id: number, done: boolean) =>
  request<Activity>("POST", `/activities/${id}/done`, { done });
