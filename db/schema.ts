import { sql } from "drizzle-orm";
import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const bloodRequests = sqliteTable("blood_requests", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  hospital: text("hospital").notNull(),
  component: text("component").notNull(),
  bloodGroup: text("blood_group").notNull(),
  units: integer("units").notNull(),
  urgency: text("urgency").notNull(),
  // Legacy storage column name retained for a non-destructive local migration; the application contract is verificationRef and accepts no contact data.
  verificationRef: text("contact").notNull(),
  status: text("status").notNull().default("Verified"),
  centre: text("centre").notNull().default("Regional matching engine"),
  etaMinutes: integer("eta_minutes").notNull().default(45),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});

export const auditEvents = sqliteTable("audit_events", {
  id: integer("id").primaryKey({ autoIncrement: true }),
  eventType: text("event_type").notNull(),
  aggregateId: text("aggregate_id").notNull(),
  detail: text("detail").notNull(),
  evidenceMode: text("evidence_mode").notNull().default("SYNTHETIC"),
  createdAt: text("created_at").notNull().default(sql`CURRENT_TIMESTAMP`),
});
