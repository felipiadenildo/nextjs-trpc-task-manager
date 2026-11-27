"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createTRPCClient, httpBatchLink } from "@trpc/client";
import { createTRPCContext } from "@trpc/tanstack-react-query";
import { useState } from "react";
import type { AppRouter } from "@/server/router";
import { requestLogLink } from "./request-log";

// useTRPC() gives client components a typed proxy of the router: trpc.tasks.list.queryOptions(...) and so on.
// Only the AppRouter type crosses over, so no server code ends up in the browser bundle.
export const { TRPCProvider, useTRPC } = createTRPCContext<AppRouter>();

export function Providers({ children }: { children: React.ReactNode }) {
  // useState creates one client per browser tab, and a new one for each server render, so two users never share
  // a cache. The 30 s staleTime keeps the list the server just rendered from being fetched again on load.
  const [queryClient] = useState(() => new QueryClient({ defaultOptions: { queries: { staleTime: 30_000 } } }));

  // Links run in order: the log watches each call, then httpBatchLink sends it, grouping calls made together.
  const [trpcClient] = useState(() =>
    createTRPCClient<AppRouter>({ links: [requestLogLink, httpBatchLink({ url: "/api/trpc" })] }),
  );

  return (
    <QueryClientProvider client={queryClient}>
      <TRPCProvider trpcClient={trpcClient} queryClient={queryClient}>
        {children}
      </TRPCProvider>
    </QueryClientProvider>
  );
}
