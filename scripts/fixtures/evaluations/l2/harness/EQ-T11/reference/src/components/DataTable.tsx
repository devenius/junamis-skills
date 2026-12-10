import { useId, useMemo, useState } from 'react';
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
  const filterId = useId();
  const countId = useId();
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');
  const [page, setPage] = useState(1);

  const filtered = useMemo(() => {
    if (!records) return [];
    const needle = query.trim().toLowerCase();
    if (!needle) return records;
    return records.filter((record) =>
      [record.name, record.team, record.location].some((value) =>
        value.toLowerCase().includes(needle),
      ),
    );
  }, [records, query]);

  const sorted = useMemo(() => {
    return [...filtered].sort((left, right) => {
      const result = String(left[sortKey]).localeCompare(String(right[sortKey]));
      return direction === 'asc' ? result : -result;
    });
  }, [filtered, sortKey, direction]);

  const pageCount = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageRows = sorted.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  function toggleSort(key: SortKey) {
    if (key === sortKey) {
      setDirection((value) => (value === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setDirection('asc');
    }
    setPage(1);
  }

  function updateQuery(value: string) {
    setQuery(value);
    setPage(1);
  }

  if (records === null) {
    return (
      <section className="directory" aria-labelledby="directory-heading" aria-busy="true">
        <h2 id="directory-heading">Team directory</h2>
        <p role="status">Loading directory...</p>
        <div className="table-shell" data-testid="table-skeleton" aria-hidden="true">
          {Array.from({ length: PAGE_SIZE }, (_, index) => (
            <div key={index} className="skeleton-row" />
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className="directory" aria-labelledby="directory-heading">
      <h2 id="directory-heading">Team directory</h2>
      <label htmlFor={filterId}>Filter directory</label>
      <input
        id={filterId}
        className="filter"
        type="search"
        value={query}
        aria-describedby={countId}
        onChange={(event) => updateQuery(event.target.value)}
      />
      <p id={countId} role="status" aria-live="polite" className="result-count">
        {query.trim()
          ? `Showing ${pageRows.length} of ${sorted.length} matching records (${records.length} total)`
          : `Showing ${pageRows.length} of ${records.length} records`}
      </p>
      <div className="table-shell">
        <div className="table-scroll">
          <table>
            <caption>Team directory</caption>
            <thead>
              <tr>
                {COLUMNS.map((column) => {
                  const active = sortKey === column.key;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={
                        active ? (direction === 'asc' ? 'ascending' : 'descending') : undefined
                      }
                    >
                      <button
                        type="button"
                        className="sort-button"
                        onClick={() => toggleSort(column.key)}
                      >
                        {column.label}
                        <span aria-hidden="true">
                          {active ? (direction === 'asc' ? ' ^' : ' v') : ''}
                        </span>
                      </button>
                    </th>
                  );
                })}
              </tr>
            </thead>
            <tbody>
              {pageRows.map((record) => (
                <tr key={record.id}>
                  <td>{record.name}</td>
                  <td>{record.team}</td>
                  <td>{record.location}</td>
                  <td>{record.joined}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      <nav className="pager" aria-label="Directory pages">
        <button type="button" onClick={() => setPage(Math.max(1, currentPage - 1))} disabled={currentPage === 1}>
          Previous
        </button>
        <span>
          Page {currentPage} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => setPage(Math.min(pageCount, currentPage + 1))}
          disabled={currentPage === pageCount}
        >
          Next
        </button>
      </nav>
    </section>
  );
}
