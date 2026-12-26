import { useQuery } from "@tanstack/vue-query";
import { request } from "./client";
import type { Member } from "./types";

export const useMembers = () =>
  useQuery({ queryKey: ["members"], queryFn: () => request<Member[]>("GET", "/members") });
