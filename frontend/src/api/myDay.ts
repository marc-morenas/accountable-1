import { useQuery } from "@tanstack/vue-query";
import { computed } from "vue";
import { memberId } from "@/member/currentMember";
import { request } from "./client";
import type { MyDay } from "./types";

// Kept apart for each member, so switching never shows someone else's day.
export const myDayKey = () => ["my-day", memberId.value];

export const useMyDay = () =>
  useQuery({ queryKey: computed(myDayKey), queryFn: () => request<MyDay>("GET", "/my-day") });
