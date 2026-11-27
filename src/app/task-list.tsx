"use client";

import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { AppRouter } from "@/server/router";
import { useTRPC } from "./providers";

type TaskPage = inferRouterOutputs<AppRouter>["tasks"]["list"];
type Message = { text: string; kind: "success" | "error" };

const savedMessages: Record<string, string> = { created: "Task created.", updated: "Task saved." };

// Slicing the ISO string gives the same text on the server and in the browser. Intl or toLocaleString can differ
// between the two (time zone, month names), and React would report a hydration mismatch.
function formatDate(iso: string) {
  return `${iso.slice(0, 16).replace("T", " ")} UTC`;
}

export function TaskList({ firstPage, saved }: { firstPage: TaskPage; saved?: string }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const [message, setMessage] = useState<Message | null>(
    saved && savedMessages[saved] ? { text: savedMessages[saved], kind: "success" } : null,
  );

  // Drop ?saved= from the address bar, so a reload does not show the message again.
  useEffect(() => {
    if (saved) window.history.replaceState(null, "", "/");
  }, [saved]);

  const tasks = useInfiniteQuery(
    trpc.tasks.list.infiniteQueryOptions(
      { limit: 10 },
      {
        // The server already fetched page one. Starting from it avoids asking for the same tasks again.
        initialData: { pages: [firstPage], pageParams: [null] },
        getNextPageParam: (page) => page.nextCursor,
      },
    ),
  );

  const deleteTask = useMutation(
    trpc.tasks.delete.mutationOptions({
      onSuccess: () => setMessage({ text: "Task deleted.", kind: "success" }),
      onError: (error) => setMessage({ text: error.message, kind: "error" }),
      // Refetch after a failure too: a NOT_FOUND means the list on screen is out of date.
      // Returning the promise keeps the button disabled until the fresh list arrives.
      onSettled: () => queryClient.invalidateQueries(trpc.tasks.list.pathFilter()),
    }),
  );

  // Infinite scroll: an empty element after the last task. When it comes near the viewport, load the next page.
  const sentinel = useRef<HTMLDivElement>(null);
  const { hasNextPage, isFetchingNextPage, fetchNextPage } = tasks;
  useEffect(() => {
    const element = sentinel.current;
    if (!element || !hasNextPage || isFetchingNextPage) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) fetchNextPage();
      },
      { rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const items = tasks.data.pages.flatMap((page) => page.items);

  return (
    <div className="client">
      {message && (
        <p role="status" className={message.kind}>
          {message.text}
        </p>
      )}

      {items.length === 0 ? (
        <p>
          No tasks yet. <Link href="/tasks/new">Create one</Link>.
        </p>
      ) : (
        <ul className="tasks">
          {items.map((task) => {
            const deleting = deleteTask.isPending && deleteTask.variables?.id === task.id;
            return (
              <li key={task.id}>
                <strong>{task.title}</strong>
                {task.description && <p>{task.description}</p>}
                <p className="note">
                  <time dateTime={task.createdAt}>{formatDate(task.createdAt)}</time>
                  <Link href={`/tasks/${task.id}/edit`}>Edit</Link>
                  <button
                    type="button"
                    disabled={deleting}
                    onClick={() => {
                      setMessage(null);
                      deleteTask.mutate({ id: task.id });
                    }}
                  >
                    {deleting ? "Deleting..." : "Delete"}
                  </button>
                </p>
              </li>
            );
          })}
        </ul>
      )}

      <div ref={sentinel} />
      <p className="note">
        {isFetchingNextPage && "Loading more..."}
        {tasks.isFetchNextPageError && (
          <>
            Could not load more tasks.{" "}
            <button type="button" onClick={() => fetchNextPage()}>
              Try again
            </button>
          </>
        )}
        {!hasNextPage && items.length > 0 && "No more tasks."}
      </p>
    </div>
  );
}
