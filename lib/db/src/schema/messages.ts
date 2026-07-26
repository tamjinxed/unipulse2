import { integer, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { usersTable } from './auth';

export const conversationsTable = pgTable('conversations', {
  id: serial('id').primaryKey(),
  studentId: varchar('student_id').notNull().references(() => usersTable.id),
  psychologistId: varchar('psychologist_id').references(() => usersTable.id),
  isAnonymous: integer('is_anonymous').notNull().default(0),
  lastMessageAt: timestamp('last_message_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const messagesTable = pgTable('messages', {
  id: serial('id').primaryKey(),
  conversationId: integer('conversation_id').notNull().references(() => conversationsTable.id),
  senderId: varchar('sender_id').notNull().references(() => usersTable.id),
  content: text('content').notNull(),
  isRead: integer('is_read').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Conversation = typeof conversationsTable.$inferSelect;
export type Message = typeof messagesTable.$inferSelect;
