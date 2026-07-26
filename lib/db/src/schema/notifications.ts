import { integer, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { usersTable } from './auth';

export const notificationsTable = pgTable('notifications', {
  id: serial('id').primaryKey(),
  userId: varchar('user_id').notNull().references(() => usersTable.id),
  title: varchar('title').notNull(),
  message: text('message').notNull(),
  type: varchar('type').notNull().default('system'), // assessment_reminder, appointment_reminder, risk_alert, system, message
  isRead: integer('is_read').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Notification = typeof notificationsTable.$inferSelect;
