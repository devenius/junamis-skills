// Prefixed ULIDs. Time-ordered, collision-resistant, no dependency.
//
// One ID format for every record: a 2-4 character prefix, an underscore, 26
// Crockford base32 characters (10 time + 16 random). Sorting by ID sorts by
// creation time, which is what the journal projection relies on.

import { randomBytes } from "node:crypto";

const ALPHABET = "0123456789ABCDEFGHJKMNPQRSTVWXYZ";
const TIME_LEN = 10;
const RANDOM_LEN = 16;

function encodeTime(ms: number): string {
  let value = ms;
  let out = "";
  for (let i = 0; i < TIME_LEN; i++) {
    const mod = value % 32;
    out = `${ALPHABET[mod] ?? "0"}${out}`;
    value = (value - mod) / 32;
  }
  return out;
}

function encodeRandom(): string {
  const bytes = randomBytes(RANDOM_LEN);
  let out = "";
  for (const byte of bytes) {
    out += ALPHABET[byte % 32] ?? "0";
  }
  return out;
}

export function ulid(at: number = Date.now()): string {
  return `${encodeTime(at)}${encodeRandom()}`;
}

export function makeId(prefix: string, at: number = Date.now()): string {
  return `${prefix}_${ulid(at)}`;
}

export function isIdOf(value: unknown, prefix: string): value is string {
  if (typeof value !== "string") return false;
  const head = `${prefix}_`;
  if (!value.startsWith(head)) return false;
  const body = value.slice(head.length);
  if (body.length !== TIME_LEN + RANDOM_LEN) return false;
  for (const char of body) {
    if (!ALPHABET.includes(char)) return false;
  }
  return true;
}
