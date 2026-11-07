import { Router, type IRouter } from "express";
import healthRouter from "./health";
import aiRouter from "./ai";
import profilesRouter from "./profiles";
import storageRouter from "./storage";

const router: IRouter = Router();

router.use(healthRouter);
router.use(aiRouter);
router.use(profilesRouter);
router.use(storageRouter);

export default router;
