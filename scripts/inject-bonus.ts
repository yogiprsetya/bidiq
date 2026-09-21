import { pool } from '~/config/db';
import { findUserByEmail, grantBonus, MAX_BONUS_CREDITS, parseBonusArgs } from '~/utils/credit/grant-bonus';
import { formatIdr } from '~/utils/currency';

const USAGE = `Grant bonus credits to an account, identified by email.

Usage:
  pnpm bonus:inject --email <email> --credit <n> [--commit]

Options:
  --email <email>  Account email (matched case-insensitively).
  --credit <n>    Whole number of credits to grant (1-${MAX_BONUS_CREDITS}).
  --commit         Write the grant. Without this the script only previews.
  --help           Print this message.

Dry run is the default, so a typo'd email cannot hand out credits. The script
resolves the account and prints what it would write; add --commit to apply.

A commit writes one \`topups\` row (source=bonus, method=manual, amount=0,
status=paid) and one \`credit_ledger\` row (delta=+n, reason=bonus), in a single
transaction.

Example:
  pnpm bonus:inject --email user@example.com --credit 5 --commit`;

const main = async (): Promise<number> => {
  const argv = process.argv.slice(2);

  if (argv.includes('--help') || argv.includes('-h')) {
    console.log(USAGE);

    return 0;
  }

  const parsed = parseBonusArgs(argv);

  if ('error' in parsed) {
    console.error(`error: ${parsed.error}\n\n${USAGE}`);

    return 1;
  }

  const { email, credits, commit } = parsed;
  const user = await findUserByEmail(email);

  if (!user) {
    console.error(`error: no account found for ${email}`);

    return 1;
  }

  const account = user.name ? `${user.name} <${user.email}>` : user.email;

  if (!commit) {
    console.log('DRY RUN - nothing written. Re-run with --commit to apply.\n');
    console.log(`  account     : ${account}`);
    console.log(`  user id     : ${user.id}`);
    console.log(`  grant       : +${credits} credit`);
    console.log(`  would write : topups row (source=bonus, method=manual, amount=0, status=paid)`);
    console.log(`                credit_ledger row (delta=+${credits}, reason=bonus)`);

    return 0;
  }

  const { topup, balance } = await grantBonus({ userId: user.id, credits });

  console.log(`Granted +${credits} credit to ${account}\n`);
  console.log(`  user id    : ${user.id}`);
  console.log(`  topup id   : ${topup.id}`);
  console.log(`  invoice id : ${topup.invoiceId}`);
  console.log(`  source     : ${topup.source} / ${topup.method}`);
  console.log(`  amount     : ${formatIdr(topup.amountIdr)} IDR (no charge)`);
  console.log(`  balance    : ${balance} credit`);

  return 0;
};

const run = async (): Promise<void> => {
  const exitCode = await main().catch((error: unknown) => {
    console.error(`error: ${error instanceof Error ? error.message : String(error)}`);

    return 1;
  });

  // Without this the pg pool keeps the event loop alive and the process hangs.
  await pool.end();

  process.exit(exitCode);
};

void run();
