import { createInsertSchema } from "drizzle-zod";
import { integer, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const aiRequestSessionsTable = pgTable("ai_request_sessions", {
  sessionHash: varchar("session_hash", { length: 64 }).primaryKey(),
  windowStartedAt: timestamp("window_started_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  requestCount: integer("request_count").notNull().default(0),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertAiRequestSessionSchema = createInsertSchema(
  aiRequestSessionsTable,
).omit({ updatedAt: true });

export type InsertAiRequestSession = z.infer<
  typeof insertAiRequestSessionSchema
>;
export type AiRequestSession = typeof aiRequestSessionsTable.$inferSelect;
