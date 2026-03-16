import { Router, type IRouter } from "express";
import { db, departmentsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

const router: IRouter = Router();

router.get("/", async (_req, res) => {
  const departments = await db.select().from(departmentsTable).orderBy(departmentsTable.name);
  res.json(departments);
});

router.post("/", async (req, res) => {
  const { name, headName } = req.body;
  if (!name || !headName) {
    res.status(400).json({ error: "name and headName are required" });
    return;
  }
  const [dept] = await db.insert(departmentsTable).values({ name, headName }).returning();
  res.status(201).json(dept);
});

router.delete("/:id", async (req, res) => {
  const id = parseInt(req.params.id);
  await db.delete(departmentsTable).where(eq(departmentsTable.id, id));
  res.status(204).send();
});

export default router;
