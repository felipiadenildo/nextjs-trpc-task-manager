import "server-only";

// Tasks live in memory, in this server process. Restarting the server brings back the seed list.

export type Task = {
  id: number;
  title: string;
  description?: string;
  // An ISO 8601 string rather than a Date: the page calls the router directly and the browser calls it over HTTP,
  // and a Date only survives the first path. A string looks the same on both.
  createdAt: string;
};

type Store = {
  tasks: Task[]; // newest first
  nextId: number;
};

// The dev server reloads modules when a file changes, and the API route and the pages are bundled separately.
// Keeping the store on globalThis gives all of them the same list instead of one fresh copy each.
const globalForStore = globalThis as unknown as { taskStore?: Store };
const store = (globalForStore.taskStore ??= createSeededStore());

export function listTasks({ cursor, limit }: { cursor?: number | null; limit: number }) {
  // The cursor is the id of the last task the client already has. Ids only grow, so "older than the cursor" stays
  // correct even after tasks are deleted, which an index-based offset would get wrong.
  const older = cursor == null ? store.tasks : store.tasks.filter((task) => task.id < cursor);
  const items = older.slice(0, limit);
  const nextCursor = older.length > limit ? items[items.length - 1].id : null;
  return { items, nextCursor };
}

export function getTask(id: number) {
  return store.tasks.find((task) => task.id === id);
}

export function createTask(input: { title: string; description?: string }) {
  const task: Task = { id: store.nextId++, ...input, createdAt: new Date().toISOString() };
  store.tasks.unshift(task);
  return task;
}

export function updateTask(id: number, input: { title: string; description?: string }) {
  const task = getTask(id);
  if (!task) return undefined;
  task.title = input.title;
  task.description = input.description;
  return task;
}

export function deleteTask(id: number) {
  const index = store.tasks.findIndex((task) => task.id === id);
  if (index === -1) return false;
  store.tasks.splice(index, 1);
  return true;
}

function createSeededStore(): Store {
  // The first four tasks are a short tour of the app. The rest give the list enough length to scroll.
  const seed: { title: string; description?: string }[] = [
    { title: "Clean up the study notes" },
    { title: "Read about streaming with Suspense" },
    { title: "Write a test for the router with createCaller", description: "No HTTP needed: call the procedures directly." },
    { title: "Compare GraphQL and tRPC for a public API" },
    { title: "Read the tRPC docs on links" },
    { title: "Look up what the server-only package does" },
    { title: "Check how notFound() works in the App Router" },
    { title: "Read the useSyncExternalStore docs" },
    { title: "Note what changes between server and client components" },
    { title: "Send an unknown id to tasks.update with curl", description: "The answer should be a 404 with the code NOT_FOUND." },
    { title: "Find where the tRPC context is created" },
    { title: "Read how ISR decides when to rebuild a page" },
    { title: "Compare SSR and SSG for a blog" },
    { title: "Throttle the network and watch the loading states", description: "DevTools, Network tab, Slow 4G." },
    { title: "Read the TanStack Query guide on infinite queries" },
    { title: "List the Zod checks on each procedure" },
    { title: "Test the API with curl" },
    { title: "Sketch the request flow on paper" },
    { title: "Read about React Server Components" },
    { title: "Look up how httpBatchLink groups calls" },
    { title: "Open view-source and find the tasks in the HTML" },
    { title: "Load the app with JavaScript disabled", description: "The list still shows. The buttons do nothing." },
    { title: "Find out what force-dynamic changes" },
    { title: "Write down when hydration happens" },
    { title: "Compare REST and tRPC error codes" },
    { title: "Read the Next.js docs on caching" },
    {
      title: "Open this task in two tabs",
      description: "Delete it in one tab, then save it in the other. The server answers NOT_FOUND.",
    },
    {
      title: "Try to save a task with an empty title",
      description: "The form stops you first. The server would refuse it too.",
    },
    {
      title: "Delete this task, then open the request log",
      description: "The log at the bottom of the page lists every tRPC call: procedure, type, time and result.",
    },
    {
      title: "Reload the page and check the render time",
      description: "The list is rendered on the server for every request, so the time in the note under the heading changes.",
    },
  ];

  // Fixed dates, 90 minutes apart, so the seed sorts the same way on every start.
  const start = Date.UTC(2026, 10, 20, 9, 0);
  const tasks = seed
    .map((task, i) => ({ id: i + 1, ...task, createdAt: new Date(start + i * 90 * 60_000).toISOString() }))
    .reverse();

  return { tasks, nextId: seed.length + 1 };
}
