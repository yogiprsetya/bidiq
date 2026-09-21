import { describe, expect, it } from 'vitest';
import { getTableConfig } from 'drizzle-orm/pg-core';
import * as schema from './schema';

const tables = {
  usersTable: schema.usersTable,
  accountsTable: schema.accountsTable,
  sessionsTable: schema.sessionsTable,
  profilesTable: schema.profilesTable,
  cvsTable: schema.cvsTable,
  creditLedgerTable: schema.creditLedgerTable,
  topupsTable: schema.topupsTable,
};

describe('db/schema', () => {
  it.each(Object.entries(tables))('exports %s', (_name, table) => {
    expect(table).toBeDefined();
  });

  it('usersTable exposes the email column', () => {
    expect(schema.usersTable).toHaveProperty('email');
  });

  // `source` separates paid topups from granted bonuses. The default is both the backfill for
  // pre-existing rows and the safety net for inserts from deploys older than this column.
  it('topupsTable keeps source not null and defaults it to topup', () => {
    const { columns } = getTableConfig(schema.topupsTable);
    const source = columns.find((column) => column.name === 'source');

    expect(source?.notNull).toBe(true);
    expect(source?.default).toBe('topup');
  });

  // Both tables are read as `WHERE user_id = ? ORDER BY created_at DESC, id DESC`
  // by their paginated endpoints. Without these indexes the query seq-scans and
  // sorts on every page request.
  it.each([
    ['cvs', schema.cvsTable, 'cvs_user_created_idx'],
    ['credit_ledger', schema.creditLedgerTable, 'credit_ledger_user_created_idx'],
  ])('indexes %s for the paginated read path', (_name, table, indexName) => {
    const { indexes } = getTableConfig(table);
    const index = indexes.find((entry) => entry.config.name === indexName);

    expect(index).toBeDefined();
    expect(index?.config.columns).toHaveLength(3);
  });
});
