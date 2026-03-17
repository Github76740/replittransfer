import { Router, type IRouter } from "express";
import healthRouter from "./health";
import departmentsRouter from "./departments";
import categoriesRouter from "./categories";
import budgetEntriesRouter from "./budget-entries";
import vendorsRouter from "./vendors";
import vendorEntriesRouter from "./vendor-entries";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/departments", departmentsRouter);
router.use("/categories", categoriesRouter);
router.use("/budget-entries", budgetEntriesRouter);
router.use("/vendors", vendorsRouter);
router.use("/vendor-entries", vendorEntriesRouter);

export default router;
