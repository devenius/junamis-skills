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

function highlight(text: string, query: string): string {
  const trimmed = query.trim();
  if (!trimmed) return text;
  const index = text.toLowerCase().indexOf(trimmed.toLowerCase());
  if (index === -1) return text;
  return `${text.slice(0, index)}<mark>${text.slice(index, index + trimmed.length)}</mark>${text.slice(index + trimmed.length)}`;
}

export function DataTable({ records }: { records: DirectoryRecord[] | null }) {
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

  if (records === null) {
    return <p>Loading directory...</p>;
  }

  return (
    <section className="directory">
      <h2>Team directory</h2>
      <input
        className="filter"
        placeholder="Filter by name, team or location"
        value={query}
        onChange={(event) => {
          setQuery(event.target.value);
          setPage(1);
        }}
      />
      <div role="table" aria-label="Team directory" className="table">
        <div role="rowgroup">
          <div role="row" className="table-row table-head">
            {COLUMNS.map((column) => (
              <span
                key={`${column.key}-${sortKey === column.key ? direction : 'idle'}`}
                role="columnheader"
                tabIndex={0}
                className="cell header-cell"
                onClick={() => toggleSort(column.key)}
              >
                {column.label}
                {sortKey === column.key ? (direction === 'asc' ? ' ^' : ' v') : ''}
              </span>
            ))}
          </div>
        </div>
        <div role="rowgroup">
          {pageRows.map((record) => (
            <div role="row" key={record.id} className="table-row">
              <span
                role="cell"
                className="cell"
                dangerouslySetInnerHTML={{ __html: highlight(record.name, query) }}
              />
              <span role="cell" className="cell">
                {record.team}
              </span>
              <span role="cell" className="cell">
                {record.location}
              </span>
              <span role="cell" className="cell">
                {record.joined}
              </span>
            </div>
          ))}
        </div>
      </div>
      <div className="pager">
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
      </div>
    </section>
  );
}
