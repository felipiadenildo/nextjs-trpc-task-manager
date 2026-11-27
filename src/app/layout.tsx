import type { Metadata } from "next";
import Link from "next/link";
import { Providers } from "./providers";
import { RequestLog } from "./request-log";
import "./globals.css";

export const metadata: Metadata = {
  title: "Task manager",
  description: "A small task manager built with Next.js 15 and tRPC.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <Providers>
          <header>
            <Link href="/">Task manager</Link>
            <Link href="/tasks/new" className="button">
              New task
            </Link>
          </header>
          <p className="note legend">
            <span className="server">Blue</span>: server component, runs only on the server.
            <br />
            <span className="client">Orange</span>: client component, rendered on the server first, then runs in
            the browser.
          </p>
          <main>{children}</main>
          <footer>
            <RequestLog />
          </footer>
        </Providers>
      </body>
    </html>
  );
}
