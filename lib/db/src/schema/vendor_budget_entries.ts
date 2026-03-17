import { pgTable, serial, integer, numeric } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";
import { vendorsTable } from "./vendors";
import { departmentsTable } from "./departments";
import { categoriesTable } from "./categories";

export const vendorBudgetEntriesTable = pgTable("vendor_budget_entries", {
  id: serial("id").primaryKey(),
  vendorId: integer("vendor_id").notNull().references(() => vendorsTable.id, { onDelete: "cascade" }),
  departmentId: integer("department_id").notNull().references(() => departmentsTable.id, { onDelete: "cascade" }),
  categoryId: integer("category_id").notNull().references(() => categoriesTable.id, { onDelete: "cascade" }),
  year: integer("year").notNull(),
  month: integer("month").notNull(),
  amount: numeric("amount", { precision: 15, scale: 2 }).notNull().default("0"),
});

export const insertVendorBudgetEntrySchema = createInsertSchema(vendorBudgetEntriesTable).omit({ id: true });
export type InsertVendorBudgetEntry = z.infer<typeof insertVendorBudgetEntrySchema>;
export type VendorBudgetEntry = typeof vendorBudgetEntriesTable.$inferSelect;
