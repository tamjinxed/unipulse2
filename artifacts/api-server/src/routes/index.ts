import { Router, type IRouter } from "express";
import healthRouter from "./health";
import authRouter from "./auth";
import usersRouter from "./users";
import assessmentsRouter from "./assessments";
import riskRouter from "./risk";
import appointmentsRouter from "./appointments";
import messagesRouter from "./messages";
import notificationsRouter from "./notifications";
import studentsRouter from "./students";
import dashboardRouter from "./dashboard";
import adminRouter from "./admin";

const router: IRouter = Router();

router.use(healthRouter);
router.use(authRouter);
router.use(usersRouter);
router.use(assessmentsRouter);
router.use(riskRouter);
router.use(appointmentsRouter);
router.use(messagesRouter);
router.use(notificationsRouter);
router.use(studentsRouter);
router.use(dashboardRouter);
router.use(adminRouter);

export default router;
