export interface Page<T> {
  items: T[];
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
}

export function paginate<T>(all: readonly T[], page: number, pageSize: number): Page<T> {
  if (!Number.isSafeInteger(page) || page < 1) throw new RangeError('page must be a positive integer');
  if (!Number.isSafeInteger(pageSize) || pageSize < 1) throw new RangeError('pageSize must be a positive integer');
  const offset = (page - 1) * pageSize;
  const items: T[] = [];
  for (let index = offset; index < offset + pageSize && index < all.length; index += 1) {
    items.push(all[index] as T);
  }
  return {
    items,
    page,
    pageSize,
    total: all.length,
    hasNext: offset + pageSize < all.length,
  };
}
