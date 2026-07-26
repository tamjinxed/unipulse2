import { Router, type IRouter } from "express";
import { and, eq } from "drizzle-orm";
import { db, notificationsTable } from "@workspace/db";
import { MarkNotificationReadParams } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/notifications", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const notifications = await db
    .select()
    .from(notificationsTable)
    .where(eq(notificationsTable.userId, req.user.id))
    .orderBy(notificationsTable.createdAt);
  res.json(
    notifications.map((n) => ({
      id: n.id,
      title: n.title,
      message: n.message,
      type: n.type,
      isRead: n.isRead === 1,
      createdAt: n.createdAt,
    })),
  );
});

router.patch("/notifications/:notificationId/read", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = Array.isArray(req.params.notificationId) ? req.params.notificationId[0] : req.params.notificationId;
  const parsed = MarkNotificationReadParams.safeParse({ notificationId: parseInt(raw, 10) });
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid notification id" });
    return;
  }
  const [updated] = await db
    .update(notificationsTable)
    .set({ isRead: 1 })
    .where(
      and(
        eq(notificationsTable.id, parsed.data.notificationId),
        eq(notificationsTable.userId, req.user.id),
      ),
    )
    .returning();
  if (!updated) {
    res.status(404).json({ error: "Notification not found" });
    return;
  }
  res.json({
    id: updated.id,
    title: updated.title,
    message: updated.message,
    type: updated.type,
    isRead: updated.isRead === 1,
    createdAt: updated.createdAt,
  });
});

router.patch("/notifications/read-all", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  await db
    .update(notificationsTable)
    .set({ isRead: 1 })
    .where(eq(notificationsTable.userId, req.user.id));
  res.json({ success: true });
});

export default router;
