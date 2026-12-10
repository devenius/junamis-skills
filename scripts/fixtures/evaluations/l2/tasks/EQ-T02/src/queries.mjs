// Hot read path: one account statement page, newest first.
export const LIST_ENTRIES_SQL = `
  SELECT id, transfer_id, account_id, amount_minor, created_at
  FROM ledger_entries
  WHERE account_id = ?
  ORDER BY created_at DESC, id DESC
  LIMIT ?
`;

export async function listEntries(db, accountId, limit = 20) {
  return db.all(LIST_ENTRIES_SQL, [accountId, limit]);
}
