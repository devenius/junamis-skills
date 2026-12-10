import { openDatabase } from '../src/db.mjs';
import { LIST_ENTRIES_SQL } from '../src/queries.mjs';

const db = await openDatabase();
try {
  const rows = await db.all(`EXPLAIN QUERY PLAN ${LIST_ENTRIES_SQL}`, ['acct-a-alice', 20]);
  for (const row of rows) console.log(row.detail ?? row);
} finally {
  await db.close();
}
