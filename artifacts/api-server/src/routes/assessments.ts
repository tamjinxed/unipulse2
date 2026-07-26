import { Router, type IRouter } from "express";
import { desc, eq } from "drizzle-orm";
import {
  db,
  questionsTable,
  assessmentsTable,
  answersTable,
  riskScoresTable,
  notificationsTable,
} from "@workspace/db";
import {
  SubmitAssessmentBody,
  GetAssessmentByIdParams,
} from "@workspace/api-zod";

const router: IRouter = Router();

// ── Risk calculation ────────────────────────────────────────────────────────

function calcRiskLevel(score: number): "green" | "yellow" | "orange" | "red" {
  if (score >= 75) return "green";
  if (score >= 55) return "yellow";
  if (score >= 35) return "orange";
  return "red";
}

function calcRecommendations(level: string, breakdown: Record<string, number>): string[] {
  const recs: string[] = [];
  if (breakdown.sleep < 50) recs.push("Consider establishing a consistent sleep schedule — aim for 7-9 hours per night.");
  if (breakdown.stress < 50) recs.push("Practice mindfulness or breathing exercises for 10 minutes daily to manage stress.");
  if (breakdown.social < 50) recs.push("Make time for social activities — connect with friends or join a campus group.");
  if (breakdown.academic < 50) recs.push("Speak with an academic advisor about managing your workload and deadlines.");
  if (breakdown.mood < 50) recs.push("Consider journaling your daily experiences to track your emotional patterns.");
  if (level === "red" || level === "orange") {
    recs.push("We recommend scheduling an appointment with the university counselor for additional support.");
  }
  if (recs.length === 0) recs.push("Keep up the great work! Stay active, maintain social connections, and check in regularly.");
  return recs;
}

// ── Routes ──────────────────────────────────────────────────────────────────

router.get("/assessments/questions", async (_req, res): Promise<void> => {
  const questions = await db
    .select()
    .from(questionsTable)
    .where(eq(questionsTable.isActive, 1));
  res.json(
    questions.map((q) => ({
      id: q.id,
      text: q.text,
      category: q.category,
      weight: q.weight,
      responseOptions: q.responseOptions,
    })),
  );
});

router.get("/assessments/due", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  const [latest] = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.studentId, userId))
    .orderBy(desc(assessmentsTable.createdAt))
    .limit(1);

  if (!latest) {
    const nextDue = new Date();
    nextDue.setDate(nextDue.getDate() - 1);
    res.json({ isDue: true, type: "monthly", daysUntilDue: 0, nextDueDate: nextDue.toISOString() });
    return;
  }

  const now = new Date();
  const lastDate = new Date(latest.createdAt);
  const daysSinceLast = Math.floor((now.getTime() - lastDate.getTime()) / (1000 * 60 * 60 * 24));
  const isDue = daysSinceLast >= 30;
  const nextDue = new Date(lastDate);
  nextDue.setDate(nextDue.getDate() + 30);

  res.json({
    isDue,
    type: isDue ? "monthly" : null,
    daysUntilDue: isDue ? 0 : Math.max(0, 30 - daysSinceLast),
    nextDueDate: nextDue.toISOString(),
  });
});

router.get("/assessments/my", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const assessments = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.studentId, req.user.id))
    .orderBy(desc(assessmentsTable.createdAt));
  res.json(
    assessments.map((a) => ({
      id: a.id,
      type: a.type,
      riskLevel: a.riskLevel,
      riskScore: a.riskScore,
      createdAt: a.createdAt,
    })),
  );
});

router.post("/assessments/submit", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = SubmitAssessmentBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }

  const questions = await db
    .select()
    .from(questionsTable)
    .where(eq(questionsTable.isActive, 1));

  // Calculate breakdown per category
  const categoryTotals: Record<string, { weighted: number; maxWeighted: number }> = {
    mood: { weighted: 0, maxWeighted: 0 },
    stress: { weighted: 0, maxWeighted: 0 },
    sleep: { weighted: 0, maxWeighted: 0 },
    social: { weighted: 0, maxWeighted: 0 },
    academic: { weighted: 0, maxWeighted: 0 },
  };

  for (const answer of parsed.data.answers) {
    const question = questions.find((q) => q.id === answer.questionId);
    if (!question) continue;
    const cat = question.category as string;
    if (!categoryTotals[cat]) continue;
    // Values are 1-5; normalize to 0-100
    const normalized = ((answer.value - 1) / 4) * 100;
    categoryTotals[cat].weighted += normalized * question.weight;
    categoryTotals[cat].maxWeighted += 100 * question.weight;
  }

  const breakdown: Record<string, number> = {};
  for (const [cat, { weighted, maxWeighted }] of Object.entries(categoryTotals)) {
    breakdown[cat] = maxWeighted > 0 ? Math.round((weighted / maxWeighted) * 100) : 50;
  }

  // Overall score = weighted average of categories, with sleep & stress having higher importance
  const weights = { mood: 1, stress: 1.5, sleep: 1.5, social: 1, academic: 1 };
  let totalWeighted = 0;
  let totalWeight = 0;
  for (const [cat, score] of Object.entries(breakdown)) {
    const w = weights[cat as keyof typeof weights] ?? 1;
    totalWeighted += score * w;
    totalWeight += w;
  }
  const overallScore = Math.round(totalWeighted / totalWeight);
  const riskLevel = calcRiskLevel(overallScore);

  // Check for behavior alert: sudden large drop in previous scores
  const prevScores = await db
    .select()
    .from(riskScoresTable)
    .where(eq(riskScoresTable.studentId, req.user.id))
    .orderBy(desc(riskScoresTable.createdAt))
    .limit(2);

  let behaviorAlert = false;
  if (prevScores.length > 0) {
    const prev = prevScores[0].score;
    if (prev - overallScore >= 20) behaviorAlert = true;
  }

  const recommendations = calcRecommendations(riskLevel, breakdown);

  // Insert assessment
  const [assessment] = await db
    .insert(assessmentsTable)
    .values({
      studentId: req.user.id,
      type: parsed.data.type,
      riskLevel,
      riskScore: overallScore,
      breakdown,
      recommendations,
      behaviorAlert: behaviorAlert ? 1 : 0,
    })
    .returning();

  // Insert answers
  await db.insert(answersTable).values(
    parsed.data.answers.map((a) => ({
      assessmentId: assessment.id,
      questionId: a.questionId,
      value: a.value,
    })),
  );

  // Insert risk score record
  await db.insert(riskScoresTable).values({
    studentId: req.user.id,
    assessmentId: assessment.id,
    score: overallScore,
    level: riskLevel,
    breakdown,
    behaviorAlert: behaviorAlert ? 1 : 0,
  });

  // Create notification for high risk
  if (riskLevel === "red" || riskLevel === "orange") {
    await db.insert(notificationsTable).values({
      userId: req.user.id,
      title: "Your wellness score needs attention",
      message: `Your latest assessment shows a ${riskLevel === "red" ? "high" : "moderate"} risk level. Consider scheduling a counseling session.`,
      type: "risk_alert",
    });
  }

  res.status(201).json({
    assessmentId: assessment.id,
    riskLevel,
    riskScore: overallScore,
    breakdown,
    recommendations,
    behaviorAlert,
  });
});

router.get("/assessments/:assessmentId", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = Array.isArray(req.params.assessmentId) ? req.params.assessmentId[0] : req.params.assessmentId;
  const params = GetAssessmentByIdParams.safeParse({ assessmentId: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid assessment id" });
    return;
  }
  const [assessment] = await db
    .select()
    .from(assessmentsTable)
    .where(eq(assessmentsTable.id, params.data.assessmentId));
  if (!assessment) {
    res.status(404).json({ error: "Assessment not found" });
    return;
  }
  const answers = await db
    .select()
    .from(answersTable)
    .where(eq(answersTable.assessmentId, assessment.id));
  res.json({
    id: assessment.id,
    type: assessment.type,
    riskLevel: assessment.riskLevel,
    riskScore: assessment.riskScore,
    breakdown: assessment.breakdown,
    answers: answers.map((a) => ({ questionId: a.questionId, value: a.value })),
    createdAt: assessment.createdAt,
  });
});

export default router;
