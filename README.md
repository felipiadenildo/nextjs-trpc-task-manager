# Task manager with Next.js and tRPC

A task manager that shows where each part of a Next.js page runs and logs every tRPC call.

I built it to learn [tRPC](https://trpc.io). Colored boxes mark what runs on the server and what runs in the
browser, a request log at the bottom lists every call, and the code is commented for reading. The tasks live in
memory: there is no database, no login and no tests.

Stack: [Next.js 15.5](https://nextjs.org/docs/15) (App Router), React 19, tRPC 11,
[TanStack Query 5](https://tanstack.com/query/v5) and [Zod 3](https://zod.dev). No CSS framework.

![The task list, with the server part marked in blue and the client part in orange](docs/list.png)

## Getting started

You need Node 20 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:3000. Restarting the server brings back the starting list.

The dev server renders every page on every request. To see the production build, where one page is static:

```bash
npm run build
npm start
```

## What to try

Each step is something to do in the app, what to notice, and the file that explains it.

1. Open the list and view the page source (Ctrl+U). The tasks are already in the HTML: the server rendered the page
   before sending it. That is
   [server-side rendering](https://web.dev/articles/rendering-on-the-web), in `src/app/page.tsx`.
2. Reload the page. The time in the gray note changes, because the list is rendered again for every request.
3. Look at the colored boxes. Blue marks
   [server components](https://nextjs.org/docs/15/app/getting-started/server-and-client-components), which run
   only on the server. Orange marks client components, which the server renders once and the browser then runs
   (`src/app/task-list.tsx`).
4. Delete a task and open the request log at the bottom. It shows `tasks.delete` and then `tasks.list` again, once
   for each page already loaded, because the list is fetched again after a change.

   ![The request log after deleting two tasks, one of them already gone](docs/request-log.png)

5. Open a task in two tabs, delete it in one and save it in the other. The server answers `NOT_FOUND` and the form
   shows its message (`src/server/router.ts`).
6. Click "New task" and save with an empty title. The form stops you before anything is sent
   (`src/app/task-form.tsx`).

   ![The new task form showing "Title is required."](docs/new-task.png)

7. Scroll to the end of the list. Each new page is one `tasks.list` call that sends the last id it has as a cursor.
8. Throttle the network in DevTools (Network tab, Slow 4G) and repeat any step to see "Deleting...", "Saving..." and
   "Loading more...". On a local server they go by too fast.

## How it works

### Rendering

In the production build:

| Route | Rendered | Why |
|---|---|---|
| `/` | on the server, for every request | It reads the query string, and the list must be current. |
| `/tasks/new` | once, by `next build` (static) | Nothing in it depends on the request. |
| `/tasks/[id]/edit` | on the server, for every request | It loads the task with that id, so the form arrives filled in. |

`npm run build` prints the same thing, with `ƒ` for dynamic and `○` for static:

```
Route (app)
┌ ƒ /
├ ƒ /api/trpc/[trpc]
├ ƒ /tasks/[id]/edit
└ ○ /tasks/new
```

With `npm start` running, the response headers show it too: `curl -I localhost:3000/tasks/new` answers
`x-nextjs-cache: HIT`, while the other two pages answer `Cache-Control: private, no-cache, no-store`.

The form on both task pages is a client component: it needs state and events, which only exist in the browser.

![The edit page, with the form filled in by the server](docs/edit-task.png)

### Data flow

The same router answers two kinds of callers. The browser goes over HTTP. The server components call it directly,
as a function, through a [server-side caller](https://trpc.io/docs/server/server-side-calls).

```mermaid
flowchart LR
  subgraph Browser
    UI[Client components] --> Log[requestLogLink] --> Batch[httpBatchLink]
  end
  subgraph Server
    Route["/api/trpc/[trpc]"] --> Router[appRouter]
    Page[Server components] -- "createCaller, no HTTP" --> Router
    Router --> Store[(In-memory store)]
  end
  Batch -- "GET for queries, POST for mutations" --> Route
```

### Code map

The files, in reading order. The first seven follow one task from the store to the screen:

```
src/
  server/
    store.ts                  the task list in memory, and the functions that change it
    router.ts                 the five procedures, their Zod checks and the error codes
  app/
    api/trpc/[trpc]/route.ts  where the browser's HTTP calls reach the router
    providers.tsx             the tRPC client in the browser, and the links each call goes through
    page.tsx                  the list page, which calls the router on the server
    task-list.tsx             the list in the browser, with delete and infinite scroll
    task-form.tsx             the create and edit form
    tasks/new/page.tsx        the static new-task page
    tasks/[id]/edit/page.tsx  the edit page, and not-found.tsx next to it
    layout.tsx                header, legend and request log, shared by every page
    request-log.tsx           the link that times each call, and the log panel
    globals.css               all the styles
```

### Decisions

Each one is explained in a comment where it is made.

- `page.tsx` passes the first page to the list as `initialData`, so the browser does not fetch the same tasks again.
- `createdAt` is an ISO string. A `Date` stays a `Date` through `createCaller` but turns into a string over HTTP, so
  the two paths would disagree.
- The `id` doubles as the cursor for infinite scroll. Ids only grow, so "older than the last id I have" stays right
  after a delete, which an offset would not.
- The form checks the title so an empty one never leaves the page. Zod checks it again in the router, because anyone
  can call the API without the form.

## Calling the API directly

With the server running, the router answers plain HTTP. These calls skip the form, so only the server's checks
apply:

```bash
# The first three tasks, and the cursor for the next page
curl 'localhost:3000/api/trpc/tasks.list?input=%7B%22limit%22%3A3%7D'

# An empty title: 400 BAD_REQUEST, "Title is required."
curl -X POST localhost:3000/api/trpc/tasks.create -H 'content-type: application/json' -d '{"title":"  "}'

# An id that does not exist: 404 NOT_FOUND
curl -X POST localhost:3000/api/trpc/tasks.delete -H 'content-type: application/json' -d '{"id":999}'
```

## Limitations and next steps

The data is in memory and lost on restart, and there is no database, no login and no tests. Next steps would be a
database, the user in the tRPC context, and router tests that use `createCaller`.

## License

MIT. Use it to study or as a starting point.
