import { ValidationError } from "@foundry/commons/errors"
import { toast } from "../toast"

// Server actions return { ok: false, code } for expected refusals instead of throwing.
function refusal(result: unknown): string | null {
  if (typeof result !== "object" || result === null || !("ok" in result) || result.ok !== false) return null
  return "code" in result && typeof result.code === "string" ? result.code : ""
}

// The action already succeeded; a failed refresh must not be reported as a failed action.
async function refresh(invalidate: () => Promise<void>): Promise<void> {
  try {
    await invalidate()
  } catch (err) {
    console.error("refresh after action failed", err)
  }
}

export async function runAction(
  action: () => Promise<unknown>,
  success: string,
  invalidate: () => Promise<void>,
  errorText: (err: unknown) => string,
): Promise<void> {
  try {
    const code = refusal(await action())
    if (code !== null) {
      toast.error(errorText(new Error(code)))
      return
    }
    toast.success(success)
  } catch (err) {
    toast.error(errorText(err))
    return
  }
  await refresh(invalidate)
}

// For a confirm dialog: rejects with the mapped copy, which the dialog shows as a toast.
export async function confirmAction(
  action: () => Promise<unknown>,
  success: string,
  invalidate: () => Promise<void>,
  errorText: (err: unknown) => string,
): Promise<void> {
  let code: string | null
  try {
    code = refusal(await action())
  } catch (err) {
    throw Object.assign(new ValidationError(errorText(err)), { cause: err })
  }
  if (code !== null) throw new ValidationError(errorText(new Error(code)))
  toast.success(success)
  await refresh(invalidate)
}
