import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, riskScoresTable, usersTable } from "@workspace/db";
import { GetHighRiskStudentsQueryParams, GetStudentRiskHistoryParams } from "@workspace/api-zod";

const router: IRouter = Router();

function formatRiskScore(r: typeof riskScoresTable.$inferSelect) {
  return {
    id: r.id,
    studentId: r.studentId,
    assessmentId: r.assessmentId,
    score: r.score,
    level: r.level,
    breakdown: r.breakdown,
    behaviorAlert: r.behaviorAlert === 1,
    createdAt: r.createdAt,
  };
}

router.get("/risk/my", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const scores = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, req.user.id))
    .orderBy(desc(riskScoresTable.createdAt));
  res.json(scores.map(formatRiskScore));
});

router.get("/risk/students", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "psychologist" && role !== "admin" && role !== "faculty") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const queryParams = GetHighRiskStudentsQueryParams.safeParse(req.query);
  const filterLevel = queryParams.success ? queryParams.data.level : undefined;

  const students = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "student"));

  const results = await Promise.all(
    students.map(async (s) => {
      const [latestRisk] = await db
        .select()
        .from(riskScoresTable)
        .where(eq(riskScoresTable.studentId, s.id))
        .orderBy(desc(riskScoresTable.createdAt))
        .limit(1);

      // Calculate trend from last 2 scores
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

      return {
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
    }),
  );

  const filtered = filterLevel ? results.filter((r) => r.latestRiskLevel === filterLevel) : results;
  res.json(filtered);
});

router.get("/risk/students/:studentId", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "psychologist" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const raw = Array.isArray(req.params.studentId) ? req.params.studentId[0] : req.params.studentId;
  const params = GetStudentRiskHistoryParams.safeParse({ studentId: raw });
  if (!params.success) {
    res.status(400).json({ error: "Invalid student id" });
    return;
  }
  const scores = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, params.data.studentId))
    .orderBy(desc(riskScoresTable.createdAt));
  res.json(scores.map(formatRiskScore));
});

export default router;
