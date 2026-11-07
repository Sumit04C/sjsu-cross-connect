import { createInsertSchema } from "drizzle-zod";
import {
  pgTable,
  serial,
  text,
  timestamp,
  varchar,
} from "drizzle-orm/pg-core";
import { z } from "zod/v4";

export const directoryProfilesTable = pgTable("directory_profiles", {
  id: serial("id").primaryKey(),
  clerkUserId: varchar("clerk_user_id", { length: 255 }).notNull().unique(),
  firstName: varchar("first_name", { length: 100 }).notNull(),
  middleName: varchar("middle_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }).notNull(),
  email: varchar("email", { length: 320 }).notNull().unique(),
  college: varchar("college", { length: 255 }).notNull(),
  major: varchar("major", { length: 255 }).notNull(),
  interests: text("interests").array().notNull().default([]),
  resumeObjectPath: text("resume_object_path"),
  resumeFileName: varchar("resume_file_name", { length: 255 }),
  externalLinks: text("external_links")
    .array()
    .notNull()
    .default([]),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
});

export const insertDirectoryProfileSchema = createInsertSchema(
  directoryProfilesTable,
  {
    email: z.string().email().regex(/@sjsu\.edu$/i),
    interests: z.array(z.string().trim().min(1).max(80)).min(3).max(5),
    externalLinks: z.array(z.string().url()).max(3),
  },
).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export type InsertDirectoryProfile = z.infer<
  typeof insertDirectoryProfileSchema
>;
export type DirectoryProfile = typeof directoryProfilesTable.$inferSelect;
