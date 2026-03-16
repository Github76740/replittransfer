import { Router, type IRouter } from "express";
import { db, budgetEntriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const departmentId = parseInt(req.query.departmentId as string);
  const year = parseInt(req.query.year as string);

  if (isNaN(departmentId) || isNaN(year)) {
    res.status(400).json({ error: "departmentId and year are required" });
    return;
  }

  const entries = await db
    .select()
    .from(budgetEntriesTable)
    .where(
      and(
        eq(budgetEntriesTable.departmentId, departmentId),
        eq(budgetEntriesTable.year, year)
      )
    );

  const formatted = entries.map((e) => ({
    ...e,
    amount: parseFloat(e.amount as string),
  }));

  res.json(formatted);
});

router.post("/upsert", async (req, res) => {
  const { departmentId, categoryId, year, month, amount } = req.body;

  if (!departmentId || !categoryId || !year || !month || amount === undefined) {
    res.status(400).json({ error: "departmentId, categoryId, year, month, amount are required" });
    return;
  }

  const existing = await db
    .select()
    .from(budgetEntriesTable)
    .where(
      and(
        eq(budgetEntriesTable.departmentId, departmentId),
        eq(budgetEntriesTable.categoryId, categoryId),
        eq(budgetEntriesTable.year, year),
        eq(budgetEntriesTable.month, month)
      )
    )
    .limit(1);

  let entry;
  if (existing.length > 0) {
    const [updated] = await db
      .update(budgetEntriesTable)
      .set({ amount: String(amount) })
      .where(eq(budgetEntriesTable.id, existing[0].id))
      .returning();
    entry = updated;
  } else {
    const [inserted] = await db
      .insert(budgetEntriesTable)
      .values({ departmentId, categoryId, year, month, amount: String(amount) })
      .returning();
    entry = inserted;
  }

  res.json({ ...entry, amount: parseFloat(entry.amount as string) });
});

export default router;
