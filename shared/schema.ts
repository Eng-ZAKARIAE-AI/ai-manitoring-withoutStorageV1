import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const equipmentTypes = ['ATB', 'BTB', 'MSR', 'BGR', 'DCP', 'PC'] as const;
export const equipmentAreas = ['CHECK_IN', 'BOARDING', 'BACKOFFICE'] as const;
export const equipmentStatuses = ['UP', 'DOWN', 'WARNING', 'OFFLINE'] as const;
export const alertLevels = ['CRITICAL', 'MAJOR', 'MINOR', 'RESOLVED'] as const;

export const equipment = pgTable("equipment", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  type: text("type").notNull(),
  area: text("area").notNull(),
  location: text("location").notNull(),
  status: text("status").notNull().default('UP'),
  uptime: text("uptime").default('99.9%'),
  lastUpdate: timestamp("last_update").defaultNow(),
  metadata: jsonb("metadata").default({}),
});

export const alerts = pgTable("alerts", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  equipmentId: varchar("equipment_id").references(() => equipment.id),
  level: text("level").notNull(),
  message: text("message").notNull(),
  timestamp: timestamp("timestamp").defaultNow(),
  resolved: integer("resolved").default(0),
  whatsappSent: integer("whatsapp_sent").default(0),
  aiAnalysis: text("ai_analysis"),
});

export const systemStats = pgTable("system_stats", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  globalAvailability: text("global_availability").default('0%'),
  resolvedIncidents: integer("resolved_incidents").default(0),
  avgResolutionTime: text("avg_resolution_time").default('0m'),
  whatsappAlerts: integer("whatsapp_alerts").default(0),
  lastUpdate: timestamp("last_update").defaultNow(),
});

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
  role: text("role").default('technician'),
});

export const insertEquipmentSchema = createInsertSchema(equipment).omit({
  id: true,
  lastUpdate: true,
});

export const insertAlertSchema = createInsertSchema(alerts).omit({
  id: true,
  timestamp: true,
});

export const insertUserSchema = createInsertSchema(users).omit({
  id: true,
});

export type Equipment = typeof equipment.$inferSelect;
export type InsertEquipment = z.infer<typeof insertEquipmentSchema>;
export type Alert = typeof alerts.$inferSelect;
export type InsertAlert = z.infer<typeof insertAlertSchema>;
export type SystemStats = typeof systemStats.$inferSelect;
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;

export type EquipmentType = typeof equipmentTypes[number];
export type EquipmentArea = typeof equipmentAreas[number];
export type EquipmentStatus = typeof equipmentStatuses[number];
export type AlertLevel = typeof alertLevels[number];
