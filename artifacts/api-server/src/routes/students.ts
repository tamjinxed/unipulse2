import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, usersTable, riskScoresTable, assessmentsTable } from "@workspace/db";
import { GetAllStudentsQueryParams, GetStudentProfileParams, AssignStudentMonitoringParams, AssignStudentMonitoringBody } from "@workspace/api-zod";

const router: IRouter = Router();

function requirePrivileged(req: any, res: any): boolean {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return false;
  }
  const role = req.user.role;
  if (role !== "psychologist" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return false;
  }
  return true;
}

router.get("/students", async (req, res): Promise<void> => {
  if (!requirePrivileged(req, res)) return;

  const queryParams = GetAllStudentsQueryParams.safeParse(req.query);
  let students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));

  if (queryParams.success && queryParams.data.department) {
    students = students.filter((s) => s.department === queryParams.data.department);
  }

  const results = await Promise.all(
    students.map(async (s) => {
      const [latestRisk] = await db
        .select()
        .from(riskScoresTable)
        .where(eq(riskScoresTable.studentId, s.id))
        .orderBy(desc(riskScoresTable.createdAt))
        .limit(1);

      const lastTwo = await db
        .select()
        .from(riskScoresTable)
        .where(eq(riskScoresTable.studentId, s.id))
        .orderBy(desc(riskScoresTable.createdAt))
        .limit(2);

      let trend: "improving" | "stable" | "declining" | null = null;
      if (lastTwo.length >= 2) {
        const diff = lastTwo[0].score - lastTwo[1].score;
        if (diff > 5) trend = "improving";
        else if (diff < -5) trend = "declining";
        else trend = "stable";
      }

      const entry = {
        id: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        email: s.email,
        department: s.department,
        latestRiskLevel: latestRisk?.level ?? null,
        latestRiskScore: latestRisk?.score ?? null,
        lastAssessmentDate: latestRisk?.createdAt ?? null,
        trend,
        profileImageUrl: s.profileImageUrl,
      };

      if (queryParams.success && queryParams.data.riskLevel) {
        if (entry.latestRiskLevel !== queryParams.data.riskLevel) return null;
      }

      return entry;
    }),
  );

  res.json(results.filter(Boolean));
});

router.get("/students/:studentId", async (req, res): Promise<void> => {
  if (!requirePrivileged(req, res)) return;

  const raw = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const params = GetStudentProfileParams.safeParse({ studentId: raw });
  if (!params.success) {
    res.status(400).json({ error: "Invalid student id" });
    return;
  }

  const [student] = await db.select().from(usersTable).where(eq(usersTable.id, params.data.studentId));
  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const riskHistory = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, student.id))
    .orderBy(desc(riskScoresTable.createdAt));

  res.json({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    department: student.department,
    role: student.role,
    profileImageUrl: student.profileImageUrl,
    riskHistory: riskHistory.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      assessmentId: r.assessmentId,
      score: r.score,
      level: r.level,
      breakdown: r.breakdown,
      behaviorAlert: r.behaviorAlert === 1,
      createdAt: r.createdAt,
    })),
    monitoringFrequency: student.monitoringFrequency ?? "monthly",
    createdAt: student.createdAt,
  });
});

router.post("/students/:studentId/assign-monitoring", async (req, res): Promise<void> => {
  if (!requirePrivileged(req, res)) return;

  const rawId = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const params = AssignStudentMonitoringParams.safeParse({ studentId: rawId });
  if (!params.success) {
    res.status(400).json({ error: "Invalid student id" });
    return;
  }

  const parsed = AssignStudentMonitoringBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const [student] = await db
    .update(usersTable)
    .set({ monitoringFrequency: parsed.data.frequency })
    .where(eq(usersTable.id, params.data.studentId))
    .returning();

  if (!student) {
    res.status(404).json({ error: "Student not found" });
    return;
  }

  const riskHistory = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, student.id))
    .orderBy(desc(riskScoresTable.createdAt));

  res.json({
    id: student.id,
    firstName: student.firstName,
    lastName: student.lastName,
    email: student.email,
    department: student.department,
    role: student.role,
    profileImageUrl: student.profileImageUrl,
    riskHistory: riskHistory.map((r) => ({
      id: r.id,
      studentId: r.studentId,
      assessmentId: r.assessmentId,
      score: r.score,
      level: r.level,
      breakdown: r.breakdown,
      behaviorAlert: r.behaviorAlert === 1,
      createdAt: r.createdAt,
    })),
    monitoringFrequency: student.monitoringFrequency ?? "monthly",
    createdAt: student.createdAt,
  });
});

export default router;
