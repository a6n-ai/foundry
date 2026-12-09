import { randomInt } from "node:crypto";
import { ValidationError } from "@foundry/commons";

// Same shape the better-auth username plugin enforces; usernames are stored
// lowercased (the unique key) with the typed casing kept for display.
const RULE = /^[a-zA-Z0-9_.]{3,30}$/;
export const USERNAME_RULE_MESSAGE = "Username must be 3–30 characters: letters, numbers, _ or .";

export function normalizeUsername(raw: string): { username: string; displayUsername: string } {
  const v = raw.trim().replace(/^@/, "");
  if (!RULE.test(v)) throw new ValidationError(USERNAME_RULE_MESSAGE);
  return { username: v.toLowerCase(), displayUsername: v };
}

const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/**
 * A username nobody can guess (36^8 ≈ 2.8e12). Used when a customer has not
 * picked one: a name-based default would let anyone who knows a name find them
 * by trying the few thousand suffixes.
 */
export function randomUsername(): string {
  let out = "user_";
  for (let i = 0; i < 8; i++) out += ALPHABET[randomInt(ALPHABET.length)];
  return out;
}
