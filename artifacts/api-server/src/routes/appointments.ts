import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, appointmentsTable, usersTable, riskScoresTable } from "@workspace/db";
import {
  RequestAppointmentBody,
  UpdateAppointmentStatusParams,
  UpdateAppointmentStatusBody,
  GetAllAppointmentsQueryParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

function formatAppt(a: typeof appointmentsTable.$inferSelect) {
  return {
    id: a.id,
    studentId: a.studentId,
    psychologistId: a.psychologistId,
    status: a.status,
    isAnonymous: a.isAnonymous === 1,
    notes: a.notes,
    reason: a.reason,
    scheduledAt: a.scheduledAt,
    requestedAt: a.requestedAt,
    createdAt: a.createdAt,
  };
}

router.get("/appointments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const appts = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.studentId, req.user.id));
  res.json(appts.map(formatAppt));
});

router.post("/appointments", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = RequestAppointmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [appt] = await db
    .insert(appointmentsTable)
    .values({
      studentId: req.user.id,
      reason: parsed.data.reason,
      isAnonymous: parsed.data.isAnonymous ? 1 : 0,
      preferredDate: parsed.data.preferredDate,
      status: "pending",
      requestedAt: new Date(),
    })
    .returning();
  res.status(201).json(formatAppt(appt));
});

router.patch("/appointments/:appointmentId/status", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "psychologist" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const raw = Array.isArray(req.params.appointmentId) ? req.params.appointmentId[0] : req.params.appointmentId;
  const params = UpdateAppointmentStatusParams.safeParse({ appointmentId: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid appointment id" });
    return;
  }
  const parsed = UpdateAppointmentStatusBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const updates: Record<string, unknown> = { status: parsed.data.status };
  if (parsed.data.notes) updates.notes = parsed.data.notes;
  if (parsed.data.scheduledAt) updates.scheduledAt = new Date(parsed.data.scheduledAt);
  const [updated] = await db
    .update(appointmentsTable)
    .set(updates)
    .where(eq(appointmentsTable.id, params.data.appointmentId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Appointment not found" });
    return;
  }
  res.json(formatAppt(updated));
});

router.get("/appointments/all", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "psychologist" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const queryParams = GetAllAppointmentsQueryParams.safeParse(req.query);
  const appts = await db.select().from(appointmentsTable);
  const filtered = queryParams.success && queryParams.data.status
    ? appts.filter((a) => a.status === queryParams.data.status)
    : appts;

  const results = await Promise.all(
    filtered.map(async (a) => {
      if (a.isAnonymous === 1) {
        return {
          id: a.id,
          studentId: null,
          studentName: "Anonymous Student",
          studentDepartment: null,
          studentRiskLevel: null,
          psychologistId: a.psychologistId,
          status: a.status,
          isAnonymous: true,
          notes: a.notes,
          reason: a.reason,
          scheduledAt: a.scheduledAt,
          requestedAt: a.requestedAt,
          createdAt: a.createdAt,
        };
      }
      const [student] = await db.select().from(usersTable).where(eq(usersTable.id, a.studentId));
      const [latestRisk] = await db
        .select()
        .from(riskScoresTable)
        .where(eq(riskScoresTable.studentId, a.studentId))
        .orderBy(riskScoresTable.createdAt)
        .limit(1);
      return {
        id: a.id,
        studentId: student?.id ?? null,
        studentName: student ? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() : null,
        studentDepartment: student?.department ?? null,
        studentRiskLevel: latestRisk?.level ?? null,
        psychologistId: a.psychologistId,
        status: a.status,
        isAnonymous: false,
        notes: a.notes,
        reason: a.reason,
        scheduledAt: a.scheduledAt,
        requestedAt: a.requestedAt,
        createdAt: a.createdAt,
      };
    }),
  );
  res.json(results);
});

export default router;
