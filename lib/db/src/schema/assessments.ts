import { integer, jsonb, pgTable, real, serial, text, timestamp, varchar } from 'drizzle-orm/pg-core';
import { usersTable } from './auth';

export const questionsTable = pgTable('questions', {
  id: serial('id').primaryKey(),
  text: text('text').notNull(),
  category: varchar('category').notNull(), // mood, stress, sleep, social, academic
  weight: real('weight').notNull().default(1.0),
  responseOptions: jsonb('response_options').notNull(),
  isActive: integer('is_active').notNull().default(1),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const assessmentsTable = pgTable('assessments', {
  id: serial('id').primaryKey(),
  studentId: varchar('student_id').notNull().references(() => usersTable.id),
  type: varchar('type').notNull().default('monthly'), // monthly, weekly, daily
  riskLevel: varchar('risk_level').notNull().default('green'), // green, yellow, orange, red
  riskScore: real('risk_score').notNull().default(0),
  breakdown: jsonb('breakdown').notNull().default({}),
  recommendations: jsonb('recommendations').notNull().default([]),
  behaviorAlert: integer('behavior_alert').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const answersTable = pgTable('answers', {
  id: serial('id').primaryKey(),
  assessmentId: integer('assessment_id').notNull().references(() => assessmentsTable.id),
  questionId: integer('question_id').notNull().references(() => questionsTable.id),
  value: integer('value').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export const riskScoresTable = pgTable('risk_scores', {
  id: serial('id').primaryKey(),
  studentId: varchar('student_id').notNull().references(() => usersTable.id),
  assessmentId: integer('assessment_id').notNull().references(() => assessmentsTable.id),
  score: real('score').notNull(),
  level: varchar('level').notNull(), // green, yellow, orange, red
  breakdown: jsonb('breakdown').notNull().default({}),
  behaviorAlert: integer('behavior_alert').default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
});

export type Question = typeof questionsTable.$inferSelect;
export type Assessment = typeof assessmentsTable.$inferSelect;
export type Answer = typeof answersTable.$inferSelect;
export type RiskScore = typeof riskScoresTable.$inferSelect;
