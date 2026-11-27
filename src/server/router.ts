import { initTRPC, TRPCError } from "@trpc/server";
import { z, ZodError } from "zod";
import { createTask, deleteTask, getTask, listTasks, updateTask } from "./store";

// The tRPC backend: one router with five procedures. The browser reaches it over HTTP through
// app/api/trpc/[trpc]/route.ts, and server components call it directly with createCaller, without HTTP.

const t = initTRPC.create({
  // A failed Zod check becomes a BAD_REQUEST whose message is Zod's whole issue list as JSON. Using the first
  // issue's text instead, and passing the per-field messages along, lets the form show "Title is required."
  errorFormatter({ shape, error }) {
    const zodError = error.code === "BAD_REQUEST" && error.cause instanceof ZodError ? error.cause : null;
    return {
      ...shape,
      message: zodError?.issues[0]?.message ?? shape.message,
      data: { ...shape.data, fieldErrors: zodError?.flatten().fieldErrors ?? null },
    };
  },
});

// The same rules run in the form, but only this check counts: anyone can call the API without the form.
const taskInput = z.object({
  title: z
    .string({ required_error: "Title is required." })
    .trim()
    .min(1, "Title is required.")
    .max(120, "Keep the title under 120 characters."),
  description: z
    .string()
    .trim()
    .max(500, "Keep the description under 500 characters.")
    .optional()
    .transform((value) => value || undefined),
});

const taskId = z.object({ id: z.number().int().positive() });

function notFound(id: number): never {
  throw new TRPCError({ code: "NOT_FOUND", message: `Task ${id} was not found. It may have been deleted.` });
}

export const appRouter = t.router({
  tasks: t.router({
    // useInfiniteQuery fills in the cursor (and adds a "direction" field, which z.object drops).
    list: t.procedure
      .input(z.object({ cursor: z.number().int().nullish(), limit: z.number().int().min(1).max(50).default(10) }))
      .query(({ input }) => listTasks(input)),

    byId: t.procedure.input(taskId).query(({ input }) => getTask(input.id) ?? notFound(input.id)),

    create: t.procedure.input(taskInput).mutation(({ input }) => createTask(input)),

    update: t.procedure
      .input(taskInput.extend(taskId.shape))
      .mutation(({ input: { id, ...fields } }) => updateTask(id, fields) ?? notFound(id)),

    delete: t.procedure.input(taskId).mutation(({ input }) => {
      if (!deleteTask(input.id)) notFound(input.id);
      return { id: input.id };
    }),
  }),
});

export type AppRouter = typeof appRouter;

export const createCaller = t.createCallerFactory(appRouter);
