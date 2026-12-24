export type ActionResult = { ok: true } | { ok: false; code: string }
export type Host = { errorText: (err: unknown) => string; onChanged: () => Promise<void> | void }
export type RoleOption = { name: string; builtIn: boolean }
export type InviteStatus = "queued" | "sent" | "delivered" | "bounced" | "failed" | "suppressed" | "unknown"
export type MemberRow = { id: string; name: string; email: string; role: string; status: string; passwordSet: boolean; lastSignIn: number | null; latestInvite: unknown | null; inviteLink: string | null }
export type InviteResult = { ok: true; sent: boolean; inviteLink: string; reason?: string } | { ok: false; code: string }
export type RoleRow = { name: string; builtIn: boolean; permissions: string[]; memberCount: number }
export type PermissionGroup = { resource: string; label: string; actions: { permission: string; label: string }[] }
export type TeamRow = { id: string; name: string; members: { userId: string; name: string }[]; locked?: boolean }
export type Person = { id: string; name: string }
