import { eq } from "drizzle-orm";
import type { Database } from "@foundry/database";
import { assertInAppPath, makeCode, normalizeCode } from "./code";
import { shortLinks } from "./schema";

export { assertInAppPath, makeCode, normalizeCode };

const MAX_TRIES = 5;

export async function createShortLink(db: Database, input: { target: string; createdBy?: bigint | null }): Promise<string> {
  const target = assertInAppPath(input.target);
  for (let i = 0; i < MAX_TRIES; i++) {
    const code = makeCode();
    const rows = await db
      .insert(shortLinks)
      .values({ code, target, createdBy: input.createdBy ?? null })
      .onConflictDoNothing({ target: shortLinks.code })
      .returning({ code: shortLinks.code });
    if (rows.length) return code;
  }
  throw new Error("could not allocate a short link code");
}

export async function resolveShortLink(db: Database, rawCode: string): Promise<string | null> {
  const code = normalizeCode(rawCode);
  if (!code) return null;
  const [row] = await db.select({ target: shortLinks.target }).from(shortLinks).where(eq(shortLinks.code, code)).limit(1);
  return row ? assertInAppPath(row.target) : null;
}
