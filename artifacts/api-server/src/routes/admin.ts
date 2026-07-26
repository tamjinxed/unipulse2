import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import { db, usersTable, assessmentsTable, riskScoresTable } from "@workspace/db";
import { UpdateUserRoleParams, UpdateUserRoleBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/admin/analytics/heatmap", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "admin" && role !== "psychologist") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));

  const deptMap: Record<string, { scores: number[]; levels: Record<string, number> }> = {};
  for (const s of students) {
    const dept = s.department ?? "Unknown";
    if (!deptMap[dept]) deptMap[dept] = { scores: [], levels: { green: 0, yellow: 0, orange: 0, red: 0 } };

    const [latestRisk] = await db
      .select()
      .from(riskScoresTable)
      .where(eq(riskScoresTable.studentId, s.id))
      .orderBy(desc(riskScoresTable.createdAt))
      .limit(1);

    if (latestRisk) {
      deptMap[dept].scores.push(latestRisk.score);
      deptMap[dept].levels[latestRisk.level] = (deptMap[dept].levels[latestRisk.level] ?? 0) + 1;
    }
  }

  const result = Object.entries(deptMap).map(([department, data]) => {
    const avg = data.scores.length > 0
      ? Math.round(data.scores.reduce((a, b) => a + b, 0) / data.scores.length)
      : 50;
    let riskLevel: "green" | "yellow" | "orange" | "red" = "green";
    if (avg < 35) riskLevel = "red";
    else if (avg < 55) riskLevel = "orange";
    else if (avg < 75) riskLevel = "yellow";

    return {
      department,
      averageRiskScore: avg,
      riskLevel,
      studentCount: data.scores.length,
      redCount: data.levels.red ?? 0,
      orangeCount: data.levels.orange ?? 0,
      yellowCount: data.levels.yellow ?? 0,
      greenCount: data.levels.green ?? 0,
    };
  });

  res.json(result);
});

router.get("/admin/analytics/overview", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "admin" && role !== "psychologist") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  const allUsers = await db.select().from(usersTable);
  const students = allUsers.filter((u) => u.role === "student");
  const allAssessments = await db.select().from(assessmentsTable);
  const allRisk = await db.select().from(riskScoresTable);

  // Latest risk per student
  const latestRiskByStudent: Record<string, typeof riskScoresTable.$inferSelect> = {};
  for (const r of allRisk) {
    if (!latestRiskByStudent[r.studentId] || r.createdAt > latestRiskByStudent[r.studentId].createdAt) {
      latestRiskByStudent[r.studentId] = r;
    }
  }

  const distribution = { green: 0, yellow: 0, orange: 0, red: 0 };
  let totalScore = 0;
  let scoredCount = 0;
  for (const r of Object.values(latestRiskByStudent)) {
    distribution[r.level as keyof typeof distribution]++;
    totalScore += r.score;
    scoredCount++;
  }

  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const assessmentsThisMonth = allAssessments.filter((a) => a.createdAt >= startOfMonth).length;
  const newStudentsThisMonth = students.filter((s) => s.createdAt >= startOfMonth).length;

  res.json({
    totalUsers: allUsers.length,
    totalStudents: students.length,
    totalAssessments: allAssessments.length,
    completionRate: students.length > 0 ? Math.round((scoredCount / students.length) * 100) : 0,
    averageWellnessScore: scoredCount > 0 ? Math.round(totalScore / scoredCount) : 0,
    riskDistribution: distribution,
    assessmentsThisMonth,
    newStudentsThisMonth,
  });
});

router.patch("/admin/users/:userId/role", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const rawId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
  const params = UpdateUserRoleParams.safeParse({ userId: rawId });
  if (!params.success) {
    res.status(400).json({ error: "Invalid user id" });
    return;
  }
  const parsed = UpdateUserRoleBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const [updated] = await db
    .update(usersTable)
    .set({ role: parsed.data.role })
    .where(eq(usersTable.id, params.data.userId))
    .returning();
  if (!updated) {
    res.status(404).json({ error: "User not found" });
    return;
  }
  res.json({
    id: updated.id,
    email: updated.email,
    firstName: updated.firstName,
    lastName: updated.lastName,
    profileImageUrl: updated.profileImageUrl,
    role: updated.role,
    department: updated.department,
    studentId: updated.studentId,
    phone: updated.phone,
    createdAt: updated.createdAt,
  });
});

export default router;
