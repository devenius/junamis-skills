import { ITEMS, type Item } from './data.ts';
import { paginate } from './pagination.ts';

export interface ItemsResponse {
  items: Item[];
  page: number;
  pageSize: number;
  total: number;
  hasNext: boolean;
  nextCursor: string | null;
}

export function buildItemsResponse(page: number, pageSize: number): ItemsResponse {
  const result = paginate(ITEMS, page, pageSize);
  const last = result.items.at(-1);
  return {
    items: result.items,
    page: result.page,
    pageSize: result.pageSize,
    total: result.total,
    hasNext: result.hasNext,
    nextCursor: result.hasNext && last ? last.id : null,
  };
}
