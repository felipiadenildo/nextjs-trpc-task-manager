import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@/server/router";

// Every tRPC call from the browser lands here: queries as GET, mutations as POST.
// The [trpc] segment holds the procedure path, for example tasks.list.
function handler(req: Request) {
  return fetchRequestHandler({ endpoint: "/api/trpc", req, router: appRouter, createContext: () => ({}) });
}

export { handler as GET, handler as POST };
