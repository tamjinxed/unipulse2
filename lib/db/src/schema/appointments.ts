import { integer, pgTable, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { usersTable } from './auth';

export const appointmentsTable = pgTable('appointments', {
  id: serial('id').primaryKey(),
  studentId: varchar('student_id').notNull().references(() => usersTable.id),
  psychologistId: varchar('psychologist_id').references(() => usersTable.id),
  status: varchar('status').notNull().default('pending'), // pending, confirmed, completed, cancelled
  isAnonymous: integer('is_anonymous').notNull().default(0),
  reason: text('reason'),
  notes: text('notes'),
  preferredDate: varchar('preferred_date'),
  scheduledAt: timestamp('scheduled_at', { withTimezone: true }),
  requestedAt: timestamp('requested_at', { withTimezone: true }).notNull().defaultNow(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow().$onUpdate(() => new Date()),
});

export type Appointment = typeof appointmentsTable.$inferSelect;
