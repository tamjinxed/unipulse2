import { Router, type IRouter } from "express";
import { desc, eq, count } from "drizzle-orm";
import {
  db,
  usersTable,
  assessmentsTable,
  riskScoresTable,
  appointmentsTable,
  messagesTable,
  conversationsTable,
} from "@workspace/db";
import { GetWellnessTrendQueryParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/dashboard/student-summary", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;

  const [latestRisk] = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, userId))
    .orderBy(desc(riskScoresTable.createdAt))
    .limit(1);

  const allAssessments = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.studentId, userId))
    .orderBy(assessmentsTable.createdAt);

  const pendingAppts = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.studentId, userId));
  const pendingCount = pendingAppts.filter((a) => a.status === "pending").length;

  // Count unread messages in conversations
  const userConvs = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.studentId, userId));
  let unreadMessages = 0;
  for (const conv of userConvs) {
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, conv.id));
    unreadMessages += msgs.filter((m) => m.senderId !== userId && m.isRead === 0).length;
  }

  // Next due date
  const [latestAssessment] = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.studentId, userId))
    .orderBy(desc(assessmentsTable.createdAt))
    .limit(1);

  let nextAssessmentDue: string | null = null;
  if (latestAssessment) {
    const next = new Date(latestAssessment.createdAt);
    next.setDate(next.getDate() + 30);
    nextAssessmentDue = next.toISOString();
  } else {
    nextAssessmentDue = new Date().toISOString();
  }

  const recentRecommendations: string[] = Array.isArray((latestRisk as any)?.recommendations)
    ? []
    : [];

  // Get latest assessment recommendations
  if (latestRisk) {
    const [latestA] = await db
      .select()
      .from(assessmentsTable)
      .where(eq(assessmentsTable.id, latestRisk.assessmentId));
    if (latestA && Array.isArray(latestA.recommendations)) {
      recentRecommendations.push(...(latestA.recommendations as string[]));
    }
  }

  res.json({
    currentRiskLevel: latestRisk?.level ?? null,
    currentRiskScore: latestRisk?.score ?? null,
    assessmentStreak: allAssessments.length,
    totalAssessments: allAssessments.length,
    nextAssessmentDue,
    lastBreakdown: latestRisk?.breakdown ?? null,
    recentRecommendations: recentRecommendations.slice(0, 3),
    pendingAppointments: pendingCount,
    unreadMessages,
  });
});

router.get("/dashboard/psychologist-summary", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const role = (req.user as any).role;
  if (role !== "psychologist" && role !== "admin") {
    res.status(403).json({ error: "Forbidden" });
    return;
  }
  const userId = req.user.id;

  const students = await db.select().from(usersTable).where(eq(usersTable.role, "student"));
  const totalStudents = students.length;

  // Count by risk level
  let redRiskCount = 0, orangeRiskCount = 0, yellowRiskCount = 0, greenRiskCount = 0;
  const recentlyFlagged: any[] = [];

  for (const s of students) {
    const [latestRisk] = await db
      .select()
      .from(riskScoresTable)
      .where(eq(riskScoresTable.studentId, s.id))
      .orderBy(desc(riskScoresTable.createdAt))
      .limit(1);

    if (!latestRisk) continue;
    if (latestRisk.level === "red") { redRiskCount++; recentlyFlagged.push({ student: s, risk: latestRisk }); }
    else if (latestRisk.level === "orange") { orangeRiskCount++; recentlyFlagged.push({ student: s, risk: latestRisk }); }
    else if (latestRisk.level === "yellow") yellowRiskCount++;
    else greenRiskCount++;
  }

  const pendingAppts = await db
    .select()
    .from(appointmentsTable)
    .where(eq(appointmentsTable.status, "pending"));

  const behaviorAlerts = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.behaviorAlert, 1));

  // Unread messages for psychologist
  const psychConvs = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.psychologistId, userId));
  let unreadMessages = 0;
  for (const conv of psychConvs) {
    const msgs = await db
      .select()
      .from(messagesTable)
      .where(eq(messagesTable.conversationId, conv.id));
    unreadMessages += msgs.filter((m) => m.senderId !== userId && m.isRead === 0).length;
  }

  const flaggedSorted = recentlyFlagged
    .sort((a, b) => b.risk.createdAt.getTime() - a.risk.createdAt.getTime())
    .slice(0, 5)
    .map(({ student: s, risk: r }) => ({
      id: s.id,
      firstName: s.firstName,
      lastName: s.lastName,
      email: s.email,
      department: s.department,
      latestRiskLevel: r.level,
      latestRiskScore: r.score,
      lastAssessmentDate: r.createdAt,
      trend: null,
      profileImageUrl: s.profileImageUrl,
    }));

  res.json({
    totalStudents,
    redRiskCount,
    orangeRiskCount,
    yellowRiskCount,
    greenRiskCount,
    pendingAppointments: pendingAppts.length,
    behaviorAlerts: behaviorAlerts.length,
    recentlyFlagged: flaggedSorted,
    unreadMessages,
  });
});

router.get("/dashboard/wellness-trend", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const qp = GetWellnessTrendQueryParams.safeParse(req.query);
  const months = qp.success && qp.data.months ? qp.data.months : 6;
  const userId = req.user.id;

  const scores = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, userId))
    .orderBy(desc(riskScoresTable.createdAt))
    .limit(months);

  res.json(
    scores.reverse().map((r) => ({
      date: r.createdAt.toISOString().split("T")[0],
      score: r.score,
      riskLevel: r.level,
    })),
  );
});

router.get("/dashboard/subcategory-breakdown", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const [latest] = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, req.user.id))
    .orderBy(desc(riskScoresTable.createdAt))
    .limit(1);

  if (!latest) {
    res.json({ mood: 50, stress: 50, sleep: 50, social: 50, academic: 50 });
    return;
  }
  const breakdown = latest.breakdown as Record<string, number>;
  res.json({
    mood: breakdown.mood ?? 50,
    stress: breakdown.stress ?? 50,
    sleep: breakdown.sleep ?? 50,
    social: breakdown.social ?? 50,
    academic: breakdown.academic ?? 50,
  });
});

export default router;
