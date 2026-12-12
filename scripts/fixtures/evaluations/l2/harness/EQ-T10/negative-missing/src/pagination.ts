export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
}

export function paginate<T>(all: readonly T[], page: number, pageSize: number): Page<T> {
  if (!Number.isInteger(page) || page < 1) throw new RangeError('page must be a positive integer');
  if (!Number.isInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer');
  const start = (page - 1) * pageSize;
  const end = Math.min(start + pageSize, all.length);
  const items = all.slice(start, end);
  return {
    items,
    page,
    pageSize,
    total: all.length,
    hasNext: end < all.length,
  };
}
