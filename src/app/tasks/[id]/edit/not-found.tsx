import Link from "next/link";

export default function TaskNotFound() {
  return (
    <section className="server">
      <h1>Task not found</h1>
      <p>
        It may have been deleted, or the address is wrong. <Link href="/">Back to the tasks</Link>.
      </p>
    </section>
  );
}
