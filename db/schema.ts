import { desc, relations } from 'drizzle-orm';
import { index, integer, jsonb, pgTable, primaryKey, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';

export const usersTable = pgTable('users', {
  id: uuid('id').primaryKey().defaultRandom(),
  email: varchar('email', { length: 255 }).notNull().unique(),
  name: varchar('name', { length: 255 }),
  image: text('image'),
  emailVerified: timestamp('email_verified', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const accountsTable = pgTable(
  'accounts',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    type: varchar('type', { length: 64 }).notNull(),
    provider: varchar('provider', { length: 64 }).notNull(),
    providerAccountId: varchar('provider_account_id', { length: 255 }).notNull(),
    // OAuth token fields use snake_case to match the Auth.js adapter payload.
    refresh_token: text('refresh_token'),
    access_token: text('access_token'),
    expires_at: integer('expires_at'),
    token_type: varchar('token_type', { length: 64 }),
    scope: text('scope'),
    id_token: text('id_token'),
    session_state: text('session_state'),
  },
  (account) => ({
    compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
  })
);

export const sessionsTable = pgTable('sessions', {
  sessionToken: varchar('session_token', { length: 255 }).primaryKey(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  expires: timestamp('expires', { withTimezone: true }).notNull(),
});

export const profilesTable = pgTable('profiles', {
  userId: uuid('user_id')
    .primaryKey()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  fullName: varchar('full_name', { length: 255 }),
  headline: varchar('headline', { length: 255 }),
  summary: text('summary'),
  experience: jsonb('experience').$type<ProfileExperience[]>().notNull().default([]),
  education: jsonb('education').$type<ProfileEducation[]>().notNull().default([]),
  skills: jsonb('skills').$type<string[]>().notNull().default([]),
  contact: jsonb('contact').$type<ProfileContact>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const cvsTable = pgTable(
  'cvs',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    jobTitle: varchar('job_title', { length: 255 }).notNull(),
    company: varchar('company', { length: 255 }).notNull(),
    jobLink: text('job_link'),
    jobRequirement: text('job_requirement').notNull(),
    generatedContent: jsonb('generated_content').$type<CvGeneratedContent>(),
    status: varchar('status', { length: 32 }).notNull().default('draft'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // Serves `GET /api/cv`: equality on `user_id`, then the paginated ordering.
  // The `id` tiebreak keeps offset pagination stable across equal timestamps.
  (cv) => ({
    userCreatedIdx: index('cvs_user_created_idx').on(cv.userId, desc(cv.createdAt), desc(cv.id)),
  })
);

export const creditLedgerTable = pgTable(
  'credit_ledger',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => usersTable.id, { onDelete: 'cascade' }),
    delta: integer('delta').notNull(),
    reason: varchar('reason', { length: 64 }).notNull(),
    refType: varchar('ref_type', { length: 64 }),
    refId: uuid('ref_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  // Serves the paginated `GET /api/credit/history` read path.
  (entry) => ({
    userCreatedIdx: index('credit_ledger_user_created_idx').on(
      entry.userId,
      desc(entry.createdAt),
      desc(entry.id)
    ),
  })
);

export const topupsTable = pgTable('topups', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => usersTable.id, { onDelete: 'cascade' }),
  invoiceId: varchar('invoice_id', { length: 255 }).notNull().unique(),
  amountIdr: integer('amount_idr').notNull(),
  credits: integer('credits').notNull(),
  method: varchar('method', { length: 32 }).notNull(),
  // 'topup' | 'bonus' — the vocabulary lives in `topupSourceEnum` (`utils/payment/schema.ts`).
  // The default is the correct backfill for rows that predate this column (every one of them is a
  // paid QRIS topup), and it keeps inserts from deploys older than this column valid mid-release.
  source: varchar('source', { length: 32 }).notNull().default('topup'),
  status: varchar('status', { length: 32 }).notNull().default('pending'),
  paymentUrl: text('payment_url'),
  qrPayload: text('qr_payload'),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
});

export const usersRelations = relations(usersTable, ({ many, one }) => ({
  accounts: many(accountsTable),
  sessions: many(sessionsTable),
  profile: one(profilesTable, { fields: [usersTable.id], references: [profilesTable.userId] }),
  cvs: many(cvsTable),
  creditLedger: many(creditLedgerTable),
  topups: many(topupsTable),
}));

export const accountsRelations = relations(accountsTable, ({ one }) => ({
  user: one(usersTable, { fields: [accountsTable.userId], references: [usersTable.id] }),
}));

export const sessionsRelations = relations(sessionsTable, ({ one }) => ({
  user: one(usersTable, { fields: [sessionsTable.userId], references: [usersTable.id] }),
}));

export const profilesRelations = relations(profilesTable, ({ one }) => ({
  user: one(usersTable, { fields: [profilesTable.userId], references: [usersTable.id] }),
}));

export const cvsRelations = relations(cvsTable, ({ one }) => ({
  user: one(usersTable, { fields: [cvsTable.userId], references: [usersTable.id] }),
}));

export const creditLedgerRelations = relations(creditLedgerTable, ({ one }) => ({
  user: one(usersTable, { fields: [creditLedgerTable.userId], references: [usersTable.id] }),
}));

export const topupsRelations = relations(topupsTable, ({ one }) => ({
  user: one(usersTable, { fields: [topupsTable.userId], references: [usersTable.id] }),
}));

export type ProfileExperience = {
  company: string;
  title: string;
  location: string;
  start: string;
  end?: string;
  bullets: string[];
};

export type ProfileEducation = {
  school: string;
  degree: string;
  location: string;
  start: string;
  end?: string;
};

export type ProfileLink = {
  link: string;
  label: string;
};

export type ProfileContact = {
  email?: string;
  phone?: string;
  location?: string;
  links?: ProfileLink[];
};

export type CvGeneratedContent = {
  summary: string;
  experience: ProfileExperience[];
  skills: string[];
};

export type User = typeof usersTable.$inferSelect;
export type NewUser = typeof usersTable.$inferInsert;
export type Profile = typeof profilesTable.$inferSelect;
export type NewProfile = typeof profilesTable.$inferInsert;
export type Cv = typeof cvsTable.$inferSelect;
export type NewCv = typeof cvsTable.$inferInsert;
export type CreditLedgerEntry = typeof creditLedgerTable.$inferSelect;
export type NewCreditLedgerEntry = typeof creditLedgerTable.$inferInsert;
export type Topup = typeof topupsTable.$inferSelect;
export type NewTopup = typeof topupsTable.$inferInsert;
