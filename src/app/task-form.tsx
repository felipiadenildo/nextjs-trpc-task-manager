"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { inferRouterOutputs } from "@trpc/server";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import type { AppRouter } from "@/server/router";
import { useTRPC } from "./providers";

type Task = inferRouterOutputs<AppRouter>["tasks"]["byId"];

// The same limits as the Zod schema in the router.
const TITLE_MAX = 120;
const DESCRIPTION_MAX = 500;

function checkTitle(title: string) {
  if (title.trim() === "") return "Title is required.";
  if (title.trim().length > TITLE_MAX) return `Keep the title under ${TITLE_MAX} characters.`;
  return null;
}

// One form for both pages: with a task it edits, without one it creates.
export function TaskForm({ task }: { task?: Task }) {
  const trpc = useTRPC();
  const queryClient = useQueryClient();
  const router = useRouter();
  const [title, setTitle] = useState(task?.title ?? "");
  const [description, setDescription] = useState(task?.description ?? "");
  const [showTitleError, setShowTitleError] = useState(false);

  const onSuccess = () => {
    // Drop the cached list rather than refetch it: the list page is rendered on the server again, and its fresh
    // first page becomes the new starting point. Invalidating would show the old list first, then reload it.
    queryClient.removeQueries(trpc.tasks.list.pathFilter());
    router.push(task ? "/?saved=updated" : "/?saved=created");
  };
  const create = useMutation(trpc.tasks.create.mutationOptions({ onSuccess }));
  const update = useMutation(trpc.tasks.update.mutationOptions({ onSuccess }));
  const mutation = task ? update : create;

  // Checked in the browser so an empty title never leaves the page. The router checks again on the server.
  const titleError = checkTitle(title);
  const serverTitleError = mutation.error?.data?.fieldErrors?.title?.[0];
  // Still disabled after success, while the browser moves to the list, so a second click cannot save twice.
  const busy = mutation.isPending || mutation.isSuccess;

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setShowTitleError(true);
    if (titleError) return;
    if (task) update.mutate({ id: task.id, title, description });
    else create.mutate({ title, description });
  }

  return (
    <form className="client" onSubmit={handleSubmit} noValidate>
      <label>
        Title
        <input
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          onBlur={() => setShowTitleError(true)}
          maxLength={TITLE_MAX}
          aria-invalid={showTitleError && titleError ? true : undefined}
          autoFocus
        />
      </label>
      {showTitleError && titleError && <p className="error">{titleError}</p>}
      {serverTitleError && <p className="error">{serverTitleError}</p>}

      <label>
        Description (optional)
        <textarea
          value={description}
          onChange={(event) => setDescription(event.target.value)}
          maxLength={DESCRIPTION_MAX}
          rows={4}
        />
      </label>

      {mutation.error && !serverTitleError && (
        <p role="alert" className="error">
          {mutation.error.message}
        </p>
      )}

      <p>
        <button type="submit" disabled={busy}>
          {busy ? "Saving..." : task ? "Save changes" : "Create task"}
        </button>{" "}
        <Link href="/">Cancel</Link>
      </p>
    </form>
  );
}
