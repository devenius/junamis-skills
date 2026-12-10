import { itemSchema } from '@acme/contracts';

export function validateItem(item) {
  return Object.entries(itemSchema).every(([key, type]) => typeof item[key] === type);
}
