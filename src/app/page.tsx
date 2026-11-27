import { createCaller } from "@/server/router";
import { TaskList } from "./task-list";

// Rendered on the server for every request (SSR). Reading searchParams already forces that; force-dynamic makes it
// explicit and keeps it true if the read ever goes away, since a page with no request data is built once, statically.
export const dynamic = "force-dynamic";

export default async function Home({ searchParams }: { searchParams: Promise<{ saved?: string }> }) {
  const { saved } = await searchParams;

  // A plain function call into the router, no HTTP. The tasks go straight into the HTML, and TaskList takes over
  // from this first page in the browser.
  const firstPage = await createCaller({}).tasks.list({ limit: 10 });
  const renderedAt = new Date().toISOString().slice(11, 19);

  return (
    <section className="server">
      <h1>Tasks</h1>
      <p className="note">
        This list was rendered on the server at {renderedAt} UTC. Reload the page and the time changes. Deleting a task
        and loading more as you scroll happen in the browser.
      </p>
      <TaskList firstPage={firstPage} saved={saved} />
    </section>
  );
}
