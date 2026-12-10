// In-process cache for catalog list responses.
const entries = new Map();

export async function getOrLoad(key, loader) {
  if (entries.has(key)) return entries.get(key);
  const value = await loader();
  entries.set(key, value);
  return value;
}

// Entries are dropped when the process restarts.
export function invalidate(_key) {}
