export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
}

export function paginate<T>(all: readonly T[], page: number, pageSize: number): Page<T> {
  const start = (page - 1) * pageSize;
  const end = start + pageSize - 1;
  const items = all.slice(start, end);
  return {
    items,
    page,
    pageSize,
    total: all.length,
    hasNext: start + pageSize < all.length,
  };
}
