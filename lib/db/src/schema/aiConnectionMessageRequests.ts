import { createInsertSchema } from "drizzle-zod";
import { jsonb, pgTable, serial, timestamp, varchar } from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export type AiConnectionMessageHistoryInput = {
  profileId: number;
  context: string | null;
};

export type AiConnectionMessageHistoryOutput =
  | {
      message: string;
    }
  | {
      raw: string;
    };

export const aiConnectionMessageRequestsTable = pgTable(
  "ai_connection_message_requests",
  {
    id: serial("id").primaryKey(),
    input: jsonb("input").$type<AiConnectionMessageHistoryInput>().notNull(),
    aiOutput: jsonb("ai_output").$type<AiConnectionMessageHistoryOutput>(),
    status: varchar("status", { length: 24 }).notNull().default("pending"),
    errorCode: varchar("error_code", { length: 40 }),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
);

export const insertAiConnectionMessageRequestSchema = createInsertSchema(
  aiConnectionMessageRequestsTable,
).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export type InsertAiConnectionMessageRequest = z.infer<
  typeof insertAiConnectionMessageRequestSchema
>;
export type AiConnectionMessageRequestHistory =
  typeof aiConnectionMessageRequestsTable.$inferSelect;
