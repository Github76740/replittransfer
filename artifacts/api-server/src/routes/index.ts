import { Router, type IRouter } from "express";
import healthRouter from "./health";
import departmentsRouter from "./departments";
import categoriesRouter from "./categories";
import budgetEntriesRouter from "./budget-entries";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/departments", departmentsRouter);
router.use("/categories", categoriesRouter);
router.use("/budget-entries", budgetEntriesRouter);

export default router;
