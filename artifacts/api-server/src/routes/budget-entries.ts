import { Router, type IRouter } from "express";
import { db, vendorBudgetEntriesTable } from "@workspace/db";
import { eq, and, sum } from "drizzle-orm";

const router: IRouter = Router();

// Returns budget entries aggregated from vendor entries (sum by category+month)
router.get("/", async (req, res) => {
  const departmentId = parseInt(req.query.departmentId as string);
  const year = parseInt(req.query.year as string);

  if (isNaN(departmentId) || isNaN(year)) {
    res.status(400).json({ error: "departmentId and year are required" });
    return;
  }

  const rows = await db
    .select({
      categoryId: vendorBudgetEntriesTable.categoryId,
      month: vendorBudgetEntriesTable.month,
      amount: sum(vendorBudgetEntriesTable.amount),
    })
    .from(vendorBudgetEntriesTable)
    .where(
      and(
        eq(vendorBudgetEntriesTable.departmentId, departmentId),
        eq(vendorBudgetEntriesTable.year, year)
      )
    )
    .groupBy(vendorBudgetEntriesTable.categoryId, vendorBudgetEntriesTable.month);

  const formatted = rows.map((r, i) => ({
    id: i + 1,
    departmentId,
    categoryId: r.categoryId,
    year,
    month: r.month,
    amount: parseFloat(r.amount ?? "0"),
  }));

  res.json(formatted);
});

export default router;
