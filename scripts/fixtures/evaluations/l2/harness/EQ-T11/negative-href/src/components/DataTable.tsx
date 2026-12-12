import { useMemo, useState } from 'react';
import type { DirectoryRecord } from '../data/directory';
import './DataTable.css';

type SortKey = 'name' | 'team' | 'location' | 'joined';

const PAGE_SIZE = 10;

const COLUMNS: Array<{ key: SortKey; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'team', label: 'Team' },
  { key: 'location', label: 'Location' },
  { key: 'joined', label: 'Joined' },
];

export function DataTable({ records }: { records: DirectoryRecord[] | null }) {
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<{ key: SortKey; ascending: boolean }>({
    key: 'name',
    ascending: true,
  });
  const [page, setPage] = useState(1);

  const ordered = useMemo(() => {
    if (records === null) return [];
    const needle = query.trim().toLowerCase();
    const matching = needle
      ? records.filter((record) =>
          `${record.name} ${record.team} ${record.location}`.toLowerCase().includes(needle),
        )
      : records;
    return [...matching].sort((left, right) => {
      const order = String(left[sort.key]).localeCompare(String(right[sort.key]));
      return sort.ascending ? order : -order;
    });
  }, [records, query, sort]);

  const total = records?.length ?? 0;
  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const current = Math.min(page, pageCount);
  const rows = ordered.slice((current - 1) * PAGE_SIZE, current * PAGE_SIZE);

  function activate(key: SortKey) {
    setSort((value) =>
      value.key === key ? { key, ascending: !value.ascending } : { key, ascending: true },
    );
    setPage(1);
  }

  if (records === null) {
    return (
      <section aria-labelledby="directory-heading" aria-busy="true">
        <h2 id="directory-heading">Team directory</h2>
        <div data-testid="loading-grid" aria-hidden="true">
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <div key={index} className="loading-cell" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section aria-labelledby="directory-heading">
      <h2 id="directory-heading">Team directory</h2>
      <input
        type="text"
        className="filter"
        aria-label="Filter the directory"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
      />
      <div aria-live="polite" className="result-count">
        {query.trim() ? `${ordered.length} matching of ${total} records` : `${total} records`}
      </div>
      <table aria-label="Directory table">
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const active = sort.key === column.key;
              return (
                <th
                  key={column.key}
                  scope="col"
                  aria-sort={active ? (sort.ascending ? 'ascending' : 'descending') : undefined}
                >
                  <span
                    role="button"
                    tabIndex={0}
                    className="sort-trigger"
                    onClick={() => activate(column.key)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault();
                        activate(column.key);
                      }
                    }}
                  >
                    {column.label}
                  </span>
                </th>
              );
            })}
            <th scope="col">Website</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((record) => (
            <tr key={record.id}>
              <td>{record.name}</td>
              <td>{record.team}</td>
              <td>{record.location}</td>
              <td>{record.joined}</td>
              <td>
                <a href={record.website}>{record.website}</a>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="pager">
        <button type="button" onClick={() => setPage(Math.max(1, current - 1))} disabled={current === 1}>
          Previous
        </button>
        <span>
          Page {current} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.min(pageCount, current + 1))}
          disabled={current === pageCount}
        >
          Next
        </button>
      </div>
    </section>
  );
}
