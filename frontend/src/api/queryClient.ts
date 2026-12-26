import { MutationCache, QueryClient } from "@tanstack/vue-query";
import { toast } from "vue-sonner";
import { ApiError } from "./client";

declare module "@tanstack/vue-query" {
  interface Register {
    mutationMeta: {
      /** Shown in a toast once the change is saved. */
      saved?: string;
    };
  }
}

export function createQueryClient(): QueryClient {
  const client: QueryClient = new QueryClient({
    defaultOptions: {
      queries: {
        // A refusal won't change by asking again. A dropped connection might.
        retry: (failures, error) => failures < 1 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        retryDelay: 500,
      },
    },
    mutationCache: new MutationCache({
      onSuccess: (_data, _variables, _result, mutation) => {
        if (mutation.meta?.saved) toast.success(mutation.meta.saved);
      },
      onError: (error) => {
        toast.error(error.message);
      },
      onSettled: () => {
        // Any change can show up on several screens, and there's little data, so reload what's
        // in view. While another change is still being saved, wait for that one to finish.
        if (client.isMutating() <= 1) void client.invalidateQueries();
      },
    }),
  });
  return client;
}
