import { desc, eq } from 'drizzle-orm';
import { sendVerificationStatusEmail } from '../lib/mailer.ts';
import { db } from './index.ts';
import { verificationNotifications } from './schema.ts';
import { formatVerificationTimestamp } from './users.ts';

export type VerificationStage =
  | 'submitted'
  | 'resubmitted'
  | 'under_review'
  | 'verified'
  | 'rejected';

export interface NotificationDispatchInput {
  userId: number;
  toEmail: string;
  contactPerson: string;
  companyName: string;
  accountType: string;
  stage: VerificationStage;
  statusSnapshot: string;
  title: string;
  message: string;
  actorLabel: string;
  ntnNumber?: string;
  registrationNumber?: string;
  reviewerNotes?: string;
}

export async function recordVerificationNotificationAndEmail(
  input: NotificationDispatchInput
) {
  const createdAtLabel = formatVerificationTimestamp();

  const [inserted] = await db
    .insert(verificationNotifications)
    .values({
      userId: input.userId,
      stage: input.stage,
      statusSnapshot: input.statusSnapshot,
      title: input.title,
      message: input.message,
      actorLabel: input.actorLabel,
      emailStatus: 'Dispatching...',
      emailError: '',
      isRead: false,
      createdAtLabel,
    })
    .returning();

  const emailResult = await sendVerificationStatusEmail({
    toEmail: input.toEmail,
    contactPerson: input.contactPerson,
    companyName: input.companyName,
    accountType: input.accountType,
    stage: input.stage,
    statusLabel: input.statusSnapshot,
    headline: input.title,
    detailMessage: input.message,
    ntnNumber: input.ntnNumber,
    registrationNumber: input.registrationNumber,
    reviewerNotes: input.reviewerNotes,
  });

  const [updated] = await db
    .update(verificationNotifications)
    .set({
      emailStatus: emailResult.emailStatus,
      emailError: emailResult.emailError,
    })
    .where(eq(verificationNotifications.id, inserted.id))
    .returning();

  return updated ?? inserted;
}

export async function getUserVerificationNotifications(userId: number) {
  try {
    const rows = await db
      .select()
      .from(verificationNotifications)
      .where(eq(verificationNotifications.userId, userId))
      .orderBy(desc(verificationNotifications.id));

    return rows.map((row) => ({
      id: row.id,
      stage: row.stage,
      statusSnapshot: row.statusSnapshot,
      title: row.title,
      message: row.message,
      actorLabel: row.actorLabel,
      emailStatus: row.emailStatus,
      emailError: row.emailError,
      isRead: row.isRead,
      createdAtLabel: row.createdAtLabel,
      createdAt: row.createdAt ? row.createdAt.toISOString() : '',
    }));
  } catch (error) {
    console.error('Database error in getUserVerificationNotifications:', error);
    throw new Error('Failed to load verification notifications.', { cause: error });
  }
}

export async function markUserNotificationsRead(userId: number) {
  try {
    await db
      .update(verificationNotifications)
      .set({ isRead: true })
      .where(eq(verificationNotifications.userId, userId));
    return true;
  } catch (error) {
    console.error('Database error in markUserNotificationsRead:', error);
    throw new Error('Failed to mark notifications read.', { cause: error });
  }
}
