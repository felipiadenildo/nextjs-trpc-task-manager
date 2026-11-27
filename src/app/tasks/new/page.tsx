import type { Metadata } from "next";
import { TaskForm } from "@/app/task-form";

export const metadata: Metadata = { title: "New task" };

// Nothing here depends on the request, so next build renders this page once and serves the same HTML to everyone
// (static generation). The form inside is a client component and becomes interactive after hydration.
export default function NewTaskPage() {
  return (
    <section className="server">
      <h1>New task</h1>
      <p className="note">
        In production this page is static: next build renders it once. The form runs in the browser.
      </p>
      <TaskForm />
    </section>
  );
}
