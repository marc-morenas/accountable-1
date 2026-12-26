import { useQuery } from "@tanstack/vue-query";
import { request } from "./client";
import type { Dashboard } from "./types";

export const useDashboard = () =>
  useQuery({ queryKey: ["dashboard"], queryFn: () => request<Dashboard>("GET", "/dashboard") });
