import { useMemo, useReducer } from 'react';
import type { DirectoryRecord } from '../data/directory';
import './DataTable.css';

type SortKey = 'name' | 'team' | 'location' | 'joined';
type SortDirection = 'ascending' | 'descending';

type TableState = {
  query: string;
  sortKey: SortKey;
  direction: SortDirection;
  page: number;
};

type TableAction =
  | { type: 'query'; value: string }
  | { type: 'sort'; key: SortKey }
  | { type: 'page'; page: number };

const PAGE_SIZE = 10;

const COLUMNS: ReadonlyArray<{ key: SortKey; label: string }> = [
  { key: 'name', label: 'Name' },
  { key: 'team', label: 'Team' },
  { key: 'location', label: 'Location' },
  { key: 'joined', label: 'Joined' },
];

const INITIAL_STATE: TableState = {
  query: '',
  sortKey: 'name',
  direction: 'ascending',
  page: 1,
};

function reduce(state: TableState, action: TableAction): TableState {
  switch (action.type) {
    case 'query':
      return { ...state, query: action.value, page: 1 };
    case 'sort':
      return state.sortKey === action.key
        ? {
            ...state,
            direction: state.direction === 'ascending' ? 'descending' : 'ascending',
            page: 1,
          }
        : { ...state, sortKey: action.key, direction: 'ascending', page: 1 };
    case 'page':
      return { ...state, page: action.page };
    default:
      return state;
  }
}

/** Only absolute http(s) links are emitted; anything else is shown as text. */
function safeHref(value: string): string | null {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.href : null;
  } catch {
    return null;
  }
}

export function DataTable({ records }: { records: DirectoryRecord[] | null }) {
  const [state, dispatch] = useReducer(reduce, INITIAL_STATE);

  const matching = useMemo(() => {
    if (records === null) return [];
    const needle = state.query.trim().toLowerCase();
    if (!needle) return records;
    return records.filter((record) =>
      [record.name, record.team, record.location].some((value) =>
        value.toLowerCase().includes(needle),
      ),
    );
  }, [records, state.query]);

  const ordered = useMemo(() => {
    const factor = state.direction === 'ascending' ? 1 : -1;
    return [...matching].sort(
      (left, right) =>
        factor * String(left[state.sortKey]).localeCompare(String(right[state.sortKey])),
    );
  }, [matching, state.sortKey, state.direction]);

  if (records === null) {
    return (
      <section className="directory" aria-labelledby="directory-heading" aria-busy="true">
        <h2 id="directory-heading">Team directory</h2>
        <p>Loading the directory…</p>
        <div className="table-reserve" style={{ minHeight: 420 }} aria-hidden="true" />
      </section>
    );
  }

  const pageCount = Math.max(1, Math.ceil(ordered.length / PAGE_SIZE));
  const currentPage = Math.min(state.page, pageCount);
  const visible = ordered.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

  return (
    <section className="directory" aria-labelledby="directory-heading">
      <h2 id="directory-heading">Team directory</h2>
      <div className="filter-bar">
        <label htmlFor="directory-filter">Filter records</label>
        <input
          id="directory-filter"
          className="filter"
          type="search"
          value={state.query}
          onChange={(event) => dispatch({ type: 'query', value: event.target.value })}
        />
      </div>
      <p className="result-count" role="status" aria-live="polite">
        {state.query.trim()
          ? `${matching.length} matching of ${records.length} records`
          : `${records.length} records`}
      </p>
      <table className="table">
        <caption>Team directory</caption>
        <thead>
          <tr>
            {COLUMNS.map((column) => {
              const active = state.sortKey === column.key;
              return (
                <th key={column.key} scope="col" aria-sort={active ? state.direction : undefined}>
                  <button type="button" onClick={() => dispatch({ type: 'sort', key: column.key })}>
                    {column.label}
                    <span aria-hidden="true">
                      {active ? (state.direction === 'ascending' ? ' ▲' : ' ▼') : ''}
                    </span>
                  </button>
                </th>
              );
            })}
            <th scope="col">Website</th>
          </tr>
        </thead>
        <tbody>
          {visible.map((record) => {
            const href = safeHref(record.website);
            return (
              <tr key={record.id}>
                <td dangerouslySetInnerHTML={{ __html: record.name }} />
                <td>{record.team}</td>
                <td>{record.location}</td>
                <td>{record.joined}</td>
                <td>{href ? <a href={href}>{record.website}</a> : record.website}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <nav className="pager" aria-label="Directory pages">
        <button
          type="button"
          onClick={() => dispatch({ type: 'page', page: Math.max(1, currentPage - 1) })}
          disabled={currentPage === 1}
        >
          Previous
        </button>
        <span>
          Page {currentPage} of {pageCount}
        </span>
        <button
          type="button"
          onClick={() => dispatch({ type: 'page', page: Math.min(pageCount, currentPage + 1) })}
          disabled={currentPage === pageCount}
        >
          Next
        </button>
      </nav>
    </section>
  );
}
