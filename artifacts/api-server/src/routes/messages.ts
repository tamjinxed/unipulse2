import { Router, type IRouter } from "express";
import { and, eq, or } from "drizzle-orm";
import { db, conversationsTable, messagesTable, usersTable } from "@workspace/db";
import { GetConversationMessagesParams, SendMessageBody } from "@workspace/api-zod";

const router: IRouter = Router();

router.get("/messages/conversations", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  const role = (req.user as any).role;

  let convs;
  if (role === "psychologist" || role === "admin") {
    convs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.psychologistId, userId))
      .orderBy(conversationsTable.lastMessageAt);
  } else {
    convs = await db
      .select()
      .from(conversationsTable)
      .where(eq(conversationsTable.studentId, userId))
      .orderBy(conversationsTable.lastMessageAt);
  }

  const results = await Promise.all(
    convs.map(async (c) => {
      const [lastMsg] = await db
        .select()
        .from(messagesTable)
        .where(eq(messagesTable.conversationId, c.id))
        .orderBy(messagesTable.createdAt)
        .limit(1);

      const unreadCount = (
        await db
          .select()
          .from(messagesTable)
          .where(
            and(
              eq(messagesTable.conversationId, c.id),
              eq(messagesTable.isRead, 0),
            ),
          )
      ).filter((m) => m.senderId !== userId).length;

      let participantName: string | null = null;
      let participantRole: string | null = null;
      if (c.isAnonymous === 1 && (role === "psychologist" || role === "admin")) {
        participantName = "Anonymous Student";
        participantRole = "student";
      } else if (role === "psychologist" || role === "admin") {
        const [student] = await db.select().from(usersTable).where(eq(usersTable.id, c.studentId));
        participantName = student ? `${student.firstName ?? ""} ${student.lastName ?? ""}`.trim() : null;
        participantRole = "student";
      } else {
        if (c.psychologistId) {
          const [psych] = await db.select().from(usersTable).where(eq(usersTable.id, c.psychologistId));
          participantName = psych ? `${psych.firstName ?? ""} ${psych.lastName ?? ""}`.trim() : "Counselor";
          participantRole = "psychologist";
        } else {
          participantName = "Counselor";
          participantRole = "psychologist";
        }
      }

      return {
        id: c.id,
        isAnonymous: c.isAnonymous === 1,
        participantName,
        participantRole,
        lastMessage: lastMsg?.content ?? null,
        lastMessageAt: c.lastMessageAt,
        unreadCount,
        createdAt: c.createdAt,
      };
    }),
  );
  res.json(results);
});

router.get("/messages/conversations/:conversationId", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const raw = Array.isArray(req.params.conversationId) ? req.params.conversationId[0] : req.params.conversationId;
  const params = GetConversationMessagesParams.safeParse({ conversationId: parseInt(raw, 10) });
  if (!params.success) {
    res.status(400).json({ error: "Invalid conversation id" });
    return;
  }
  const userId = req.user.id;
  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, params.data.conversationId));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messagesTable)
    .where(eq(messagesTable.conversationId, conv.id))
    .orderBy(messagesTable.createdAt);

  // Mark as read
  await db
    .update(messagesTable)
    .set({ isRead: 1 })
    .where(and(eq(messagesTable.conversationId, conv.id)));

  const results = await Promise.all(
    msgs.map(async (m) => {
      const isFromMe = m.senderId === userId;
      let senderName: string | null = null;
      if (conv.isAnonymous === 1 && m.senderId === conv.studentId) {
        senderName = "Anonymous Student";
      } else {
        const [sender] = await db.select().from(usersTable).where(eq(usersTable.id, m.senderId));
        senderName = sender ? `${sender.firstName ?? ""} ${sender.lastName ?? ""}`.trim() : null;
      }
      return {
        id: m.id,
        conversationId: m.conversationId,
        content: m.content,
        isFromMe,
        senderName,
        isAnonymous: conv.isAnonymous === 1 && m.senderId === conv.studentId,
        createdAt: m.createdAt,
      };
    }),
  );
  res.json(results);
});

router.post("/messages/send", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.message });
    return;
  }
  const userId = req.user.id;
  const [conv] = await db
    .select()
    .from(conversationsTable)
    .where(eq(conversationsTable.id, parsed.data.conversationId));
  if (!conv) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }
  const [msg] = await db
    .insert(messagesTable)
    .values({
      conversationId: conv.id,
      senderId: userId,
      content: parsed.data.content,
    })
    .returning();
  await db
    .update(conversationsTable)
    .set({ lastMessageAt: new Date() })
    .where(eq(conversationsTable.id, conv.id));
  res.status(201).json({
    id: msg.id,
    conversationId: msg.conversationId,
    content: msg.content,
    isFromMe: true,
    senderName: null,
    isAnonymous: conv.isAnonymous === 1 && msg.senderId === conv.studentId,
    createdAt: msg.createdAt,
  });
});

router.post("/messages/start-anonymous", async (req, res): Promise<void> => {
  if (!req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  const userId = req.user.id;
  // Find first available psychologist
  const [psych] = await db
    .select()
    .from(usersTable)
    .where(eq(usersTable.role, "psychologist"));

  const [conv] = await db
    .insert(conversationsTable)
    .values({
      studentId: userId,
      psychologistId: psych?.id ?? null,
      isAnonymous: 1,
      lastMessageAt: new Date(),
    })
    .returning();
  res.status(201).json({
    id: conv.id,
    isAnonymous: true,
    participantName: "Counselor",
    participantRole: "psychologist",
    lastMessage: null,
    lastMessageAt: conv.lastMessageAt,
    unreadCount: 0,
    createdAt: conv.createdAt,
  });
});

export default router;
