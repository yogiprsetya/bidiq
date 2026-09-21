import { randomUUID } from 'node:crypto';

import { eq } from 'drizzle-orm';

import { db } from '~/config/db';
import { creditLedgerTable, topupsTable, usersTable, type Topup, type User } from '~/db/schema';
import { getCreditBalance } from '~/utils/credit/debit';
import { BONUS_TOPUP_METHOD, BONUS_TOPUP_SOURCE } from '~/utils/payment/schema';

/**
 * Ledger reason for a granted bonus. The billing history renders `reason` verbatim, so this is
 * also the label the user sees next to the entry.
 */
export const BONUS_LEDGER_REASON = 'bonus';

/** Guardrail against a typo'd `--credit` handing out an absurd balance in a single run. */
export const MAX_BONUS_CREDITS = 1000;

const FLAGS_WITH_VALUES = ['--email', '--credit'];

export type BonusArgs = {
  email: string;
  credits: number;
  commit: boolean;
};

export type ParsedBonusArgs = { error: string } | BonusArgs;

/**
 * Parses the CLI argv. Mirrors the `{ error } | { value }` shape of `parseJsonBody` and
 * `parsePaginationQuery` so callers handle one error convention.
 */
export const parseBonusArgs = (argv: string[]): ParsedBonusArgs => {
  const flags = new Map<string, string>();
  let commit = false;

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];

    if (arg === '--commit') {
      commit = true;
      continue;
    }

    if (!FLAGS_WITH_VALUES.includes(arg)) return { error: `Unknown argument: ${arg}` };

    const value = argv[index + 1];

    // A flag in the value slot means the value was omitted, not that the flag was passed a
    // literal like "--commit".
    if (value === undefined || value.startsWith('--')) return { error: `Missing value for ${arg}` };

    flags.set(arg, value);
    index += 1;
  }

  const rawEmail = flags.get('--email');

  if (rawEmail === undefined) return { error: 'Missing required --email <email>' };

  // `users.email` is unique but case-sensitive, so normalise here rather than making an
  // operator guess the casing that Google stored.
  const email = rawEmail.trim().toLowerCase();

  if (!email) return { error: 'Missing required --email <email>' };

  const rawCredits = flags.get('--credit');

  if (rawCredits === undefined) return { error: 'Missing required --credit <n>' };

  const credits = Number(rawCredits);

  if (!Number.isInteger(credits) || credits < 1) {
    return { error: `--credit must be a positive whole number, got "${rawCredits}"` };
  }

  if (credits > MAX_BONUS_CREDITS) {
    return { error: `--credit must be at most ${MAX_BONUS_CREDITS}, got ${credits}` };
  }

  return { email, credits, commit };
};

export const findUserByEmail = async (email: string): Promise<User | null> => {
  const rows = await db.select().from(usersTable).where(eq(usersTable.email, email.trim().toLowerCase())).limit(1);

  return rows[0] ?? null;
};

export type GrantBonusInput = {
  userId: string;
  credits: number;
};

export type GrantBonusResult = {
  topup: Topup;
  balance: number;
};

/**
 * Mirrors `buildOrderId`'s shape (`utils/payment/client.ts`). `invoiceId` is NOT NULL and
 * unique, so the random suffix keeps two grants to the same user inside the same millisecond
 * from colliding on that index.
 */
const buildBonusInvoiceId = (userId: string): string => {
  const short = userId.replace(/-/g, '').slice(0, 8);

  return `BIDIQ-BONUS-${short}-${Date.now()}-${randomUUID().slice(0, 8)}`;
};

/**
 * Records a bonus grant and credits the balance in one transaction, so a ledger row can never
 * exist without the `topups` row it references, or the reverse.
 *
 * `userId` must already exist — the foreign key enforces that. The CLI resolves the account from
 * an email first, so a typo cannot reach this function.
 */
export const grantBonus = async ({ userId, credits }: GrantBonusInput): Promise<GrantBonusResult> => {
  return db.transaction(async (tx) => {
    const [topup] = await tx
      .insert(topupsTable)
      .values({
        userId,
        invoiceId: buildBonusInvoiceId(userId),
        // No money changes hands, so the row carries no charge and no payment channel.
        amountIdr: 0,
        credits,
        method: BONUS_TOPUP_METHOD,
        source: BONUS_TOPUP_SOURCE,
        // A bonus is effective the moment it is granted. 'paid' is the settled state the payment
        // webhook also lands on, so the billing history treats both the same way.
        status: 'paid',
        paidAt: new Date(),
      })
      .returning();

    await tx.insert(creditLedgerTable).values({
      userId,
      delta: credits,
      reason: BONUS_LEDGER_REASON,
      refType: 'topup',
      refId: topup.id,
    });

    // Read inside the transaction so the reported balance includes the grant above.
    const balance = await getCreditBalance(tx, userId);

    return { topup, balance };
  });
};
