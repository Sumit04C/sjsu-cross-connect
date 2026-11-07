import { createInsertSchema } from "drizzle-zod";
import { jsonb, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export type AiMatchHistoryInput = {
  query: string;
};

export type AiMatchHistoryOutput =
  | {
      matches: Array<{
        profileId: number;
        reason: string;
      }>;
    }
  | {
      raw: string;
    };

export const aiMatchRequestsTable = pgTable("ai_match_requests", {
  id: serial("id").primaryKey(),
  input: jsonb("input").$type<AiMatchHistoryInput>().notNull(),
  aiOutput: jsonb("ai_output").$type<AiMatchHistoryOutput>(),
  status: varchar("status", { length: 24 }).notNull().default("pending"),
  errorCode: varchar("error_code", { length: 40 }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  completedAt: timestamp("completed_at", { withTimezone: true }),
});

export const insertAiMatchRequestSchema = createInsertSchema(
  aiMatchRequestsTable,
).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export type InsertAiMatchRequest = z.infer<typeof insertAiMatchRequestSchema>;
export type AiMatchRequestHistory = typeof aiMatchRequestsTable.$inferSelect;
