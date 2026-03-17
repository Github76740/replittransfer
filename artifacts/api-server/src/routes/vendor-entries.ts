import { Router, type IRouter } from "express";
import { db, vendorBudgetEntriesTable } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const departmentId = parseInt(req.query.departmentId as string);
  const categoryId = parseInt(req.query.categoryId as string);
  const year = parseInt(req.query.year as string);

  if (isNaN(departmentId) || isNaN(categoryId) || isNaN(year)) {
    res.status(400).json({ error: "departmentId, categoryId and year are required" });
    return;
  }

  const entries = await db
    .select()
    .from(vendorBudgetEntriesTable)
    .where(
      and(
        eq(vendorBudgetEntriesTable.departmentId, departmentId),
        eq(vendorBudgetEntriesTable.categoryId, categoryId),
        eq(vendorBudgetEntriesTable.year, year)
      )
    );

  res.json(entries.map((e) => ({ ...e, amount: parseFloat(e.amount as string) })));
});

router.post("/upsert", async (req, res) => {
  const { vendorId, departmentId, categoryId, year, month, amount } = req.body;

  if (!vendorId || !departmentId || !categoryId || !year || !month || amount === undefined) {
    res.status(400).json({ error: "vendorId, departmentId, categoryId, year, month, amount are required" });
    return;
  }

  const existing = await db
    .select()
    .from(vendorBudgetEntriesTable)
    .where(
      and(
        eq(vendorBudgetEntriesTable.vendorId, vendorId),
        eq(vendorBudgetEntriesTable.departmentId, departmentId),
        eq(vendorBudgetEntriesTable.categoryId, categoryId),
        eq(vendorBudgetEntriesTable.year, year),
        eq(vendorBudgetEntriesTable.month, month)
      )
    )
    .limit(1);

  let entry;
  if (existing.length > 0) {
    const [updated] = await db
      .update(vendorBudgetEntriesTable)
      .set({ amount: String(amount) })
      .where(eq(vendorBudgetEntriesTable.id, existing[0].id))
      .returning();
    entry = updated;
  } else {
    const [inserted] = await db
      .insert(vendorBudgetEntriesTable)
      .values({ vendorId, departmentId, categoryId, year, month, amount: String(amount) })
      .returning();
    entry = inserted;
  }

  res.json({ ...entry, amount: parseFloat(entry.amount as string) });
});

router.delete("/clear", async (req, res) => {
  const departmentId = parseInt(req.query.departmentId as string);
  const categoryId = parseInt(req.query.categoryId as string);
  const year = parseInt(req.query.year as string);
  const vendorIdRaw = req.query.vendorId as string | undefined;
  const vendorId = vendorIdRaw ? parseInt(vendorIdRaw) : undefined;

  if (isNaN(departmentId) || isNaN(categoryId) || isNaN(year)) {
    res.status(400).json({ error: "departmentId, categoryId and year are required" });
    return;
  }

  const conditions = [
    eq(vendorBudgetEntriesTable.departmentId, departmentId),
    eq(vendorBudgetEntriesTable.categoryId, categoryId),
    eq(vendorBudgetEntriesTable.year, year),
  ];

  if (vendorId !== undefined && !isNaN(vendorId)) {
    conditions.push(eq(vendorBudgetEntriesTable.vendorId, vendorId));
  }

  await db.delete(vendorBudgetEntriesTable).where(and(...conditions));

  res.status(204).end();
});

export default router;
