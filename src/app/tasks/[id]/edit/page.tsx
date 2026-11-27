import { TRPCError } from "@trpc/server";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TaskForm } from "@/app/task-form";
import { createCaller } from "@/server/router";

export const metadata: Metadata = { title: "Edit task" };

export default async function EditTaskPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  // The task is loaded on the server, so the form arrives already filled in. An unknown id, or one that is not a
  // number, shows the not-found page. notFound() works by throwing, so it is called from .catch, where nothing
  // around it would catch it again.
  const task = await createCaller({})
    .tasks.byId({ id: Number(id) })
    .catch((error) => {
      if (error instanceof TRPCError && (error.code === "NOT_FOUND" || error.code === "BAD_REQUEST")) notFound();
      throw error;
    });

  const renderedAt = new Date().toISOString().slice(11, 19);

  return (
    <section className="server">
      <h1>Edit task</h1>
      <p className="note">The server loaded this task at {renderedAt} UTC and sent the form already filled in.</p>
      <TaskForm task={task} />
    </section>
  );
}
