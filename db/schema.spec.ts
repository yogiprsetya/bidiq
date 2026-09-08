import { describe, expect, it } from 'vitest';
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
});
