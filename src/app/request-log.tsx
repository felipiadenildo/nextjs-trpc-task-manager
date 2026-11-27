"use client";

import type { TRPCLink } from "@trpc/client";
import { observable } from "@trpc/server/observable";
import { useSyncExternalStore } from "react";
import type { AppRouter } from "@/server/router";

// The request log at the bottom of the page: a tRPC link that times every call the browser makes, a small store
// outside React that keeps the last calls, and the panel that shows them.

type Entry = { id: number; path: string; type: string; ms: number; result: string };

let entries: Entry[] = [];
let nextEntryId = 1;
const listeners = new Set<() => void>();
const noEntries: Entry[] = [];

function addEntry(entry: Omit<Entry, "id">) {
  // A new array on every change: useSyncExternalStore compares snapshots by reference.
  entries = [{ id: nextEntryId++, ...entry }, ...entries].slice(0, 50);
  listeners.forEach((listener) => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

// A link sits between the client and the network. This one only watches: it passes every result on unchanged and
// records how long the call took and how it ended. Only the browser goes through it, since the server calls the
// router directly with createCaller.
export const requestLogLink: TRPCLink<AppRouter> =
  () =>
  ({ op, next }) =>
    observable((observer) => {
      const start = performance.now();
      const record = (result: string) =>
        addEntry({ path: op.path, type: op.type, ms: Math.round(performance.now() - start), result });

      return next(op).subscribe({
        next(value) {
          record("ok");
          observer.next(value);
        },
        error(error) {
          record(error.data?.code ?? "error");
          observer.error(error);
        },
        complete() {
          observer.complete();
        },
      });
    });

export function RequestLog() {
  const log = useSyncExternalStore(subscribe, () => entries, () => noEntries);

  return (
    <details className="client">
      <summary>Request log ({log.length})</summary>
      <div className="log">
        <p className="note">
          tRPC calls made by this browser, newest first. The first page of tasks is not here: the server fetched it
          while rendering the page, without HTTP.
        </p>
        {log.length > 0 && (
          <table>
            <thead>
              <tr>
                <th>Procedure</th>
                <th>Type</th>
                <th>Time</th>
                <th>Result</th>
              </tr>
            </thead>
            <tbody>
              {log.map((entry) => (
                <tr key={entry.id}>
                  <td>
                    <code>{entry.path}</code>
                  </td>
                  <td>{entry.type}</td>
                  <td>{entry.ms} ms</td>
                  <td className={entry.result === "ok" ? "success" : "error"}>{entry.result}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </details>
  );
}
