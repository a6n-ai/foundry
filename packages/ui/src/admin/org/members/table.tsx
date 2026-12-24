"use client"

import { Avatar, AvatarFallback } from "../../../avatar"
import { Badge } from "../../../badge"
import { initials } from "../../../initials"
import { toast } from "../../../toast"
import { UsersIcon } from "lucide-react"
import { type ReactNode, useState } from "react"
import { ConfirmDialog } from "../../confirm-dialog"
import { LocalTime } from "../../local-time"
import { Panel } from "../../panel"
import { type Column, ResourceTable } from "../../resource-table"
import type { RowAction } from "../../row-menu"
import { confirmAction, runAction } from "../../run-action"
import { EmptyState } from "../empty"
import type { ActionResult, Host, InviteResult, InviteStatus, MemberRow, RoleOption } from "../types"
import { copyLink } from "./invite"
import { RoleSelect, roleLabel } from "./role-select"

const TONE: Record<InviteStatus, "neutral" | "info" | "warning" | "success" | "danger"> = {
  queued: "neutral",
  sent: "info",
  delivered: "success",
  bounced: "danger",
  failed: "danger",
  suppressed: "warning",
  unknown: "neutral",
}

const HINT: Partial<Record<InviteStatus, string>> = {
  suppressed: "Address opted out or bounced before",
  unknown: "Relay has no status for this invite yet",
}

// A member with no invite shows a dash; a key Relay did not return shows "unknown", never an error.
function InviteStatusBadge({ hasInvite, status }: { hasInvite: boolean; status: InviteStatus | undefined }) {
  if (!hasInvite) return <span className="text-muted-foreground">-</span>
  const shown = status ?? "unknown"
  return (
    <Badge variant={TONE[shown] ?? "neutral"} title={HINT[shown]}>
      {shown}
    </Badge>
  )
}

type Shown = { invite?: boolean; lastSignIn?: boolean }

const columns = <M extends MemberRow>(statuses: Record<string, InviteStatus>, role: (m: M) => ReactNode, extra: Column<M>[], shown: Shown = {}): Column<M>[] => [
  {
    header: "Member",
    cell: (m) => (
      <span className="flex items-center gap-3">
        <Avatar size="sm">
          <AvatarFallback>{initials(m.name)}</AvatarFallback>
        </Avatar>
        <span className="grid">
          <span className="font-medium text-(--strong)">{m.name}</span>
          <span className="text-muted-foreground">{m.email}</span>
        </span>
      </span>
    ),
  },
  { header: "Role", secondary: true, cell: role },
  ...extra,
  {
    header: "Status",
    cell: (m) =>
      m.status === "active" ? (
        <Badge variant={m.passwordSet ? "success" : "info"}>{m.passwordSet ? "Active" : "Invited"}</Badge>
      ) : (
        <Badge variant="neutral">Removed</Badge>
      ),
  },
  ...(shown.invite === false
    ? []
    : [{ header: "Invite", secondary: true, cell: (m: M) => <InviteStatusBadge hasInvite={m.latestInvite !== null} status={statuses[m.id]} /> }]),
  ...(shown.lastSignIn === false
    ? []
    : [{ header: "Last sign-in", secondary: true, cell: (m: M) => (m.lastSignIn === null ? "—" : <LocalTime at={m.lastSignIn} />) }]),
]

export type TeamTableProps<M extends MemberRow> = Host & {
  members: M[]
  statuses: Record<string, InviteStatus>
  selfId: string
  roles: RoleOption[]
  canChangeRoles: boolean
  canRemove: boolean
  actions: {
    resend?(id: string): Promise<InviteResult>
    remove(id: string): Promise<ActionResult>
    changeRole(id: string, role: string): Promise<ActionResult>
  }
  extraColumns?: Column<M>[]
  rowActions?: (m: M) => RowAction[]
  emptyDescription?: string
  removeDescription?: (m: M) => string
  /** Who may have their role changed or be removed. Everyone by default. */
  manageable?: (m: M) => boolean
  columns?: Shown
}

export function TeamTable<M extends MemberRow>({
  members,
  statuses,
  selfId,
  roles,
  canChangeRoles,
  canRemove,
  actions,
  extraColumns = [],
  rowActions,
  emptyDescription = "Invite someone above to add them to the team.",
  removeDescription = (m) => `${m.email} loses staff access now. Their account stays, as a customer account.`,
  manageable = () => true,
  columns: shown,
  errorText,
  onChanged,
  filtered,
}: TeamTableProps<M> & { filtered: boolean }) {
  const [removing, setRemoving] = useState<M | null>(null)
  const refresh = async () => onChanged()

  async function resend(m: M) {
    try {
      const res = await actions.resend!(m.id)
      if (!res.ok) return void toast.error(errorText(new Error(res.code)))
      if (res.sent) toast.success("Invite sent")
      else toast.error(res.reason ? errorText(new Error(res.reason)) : "The invite could not be sent. Copy the link and send it another way.")
      await onChanged()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  const changeRole = (m: M, role: string) => {
    if (role === m.role) return
    void runAction(() => actions.changeRole(m.id, role), `${m.name} is now ${roleLabel(role)}`, refresh, errorText)
  }

  const roleCell = (m: M) =>
    canChangeRoles && m.status === "active" && manageable(m) ? (
      <RoleSelect value={m.role} roles={roles} onChange={(r) => changeRole(m, r)} label={`Role for ${m.name}`} />
    ) : (
      <Badge variant="outline">{roleLabel(m.role)}</Badge>
    )

  const menu = (m: M): RowAction[] => {
    const active = m.status === "active"
    return [
      { label: "Resend invite", onSelect: () => void resend(m), hidden: !actions.resend || !active || m.passwordSet },
      { label: "Copy link", onSelect: () => void copyLink(m.inviteLink!), hidden: !m.inviteLink },
      ...(rowActions?.(m) ?? []),
      { label: "Remove", destructive: true, onSelect: () => setRemoving(m), hidden: !canRemove || !active || m.id === selfId || !manageable(m) },
    ]
  }

  return (
    <>
      <Panel>
        <ResourceTable
          label="Members"
          columns={columns(statuses, roleCell, extraColumns, shown)}
          rows={members}
          rowKey={(m) => m.id}
          rowLabel={(m) => m.name}
          menu={menu}
          empty={
            <EmptyState
              icon={UsersIcon}
              title={filtered ? "No members match" : "No team members yet"}
              description={filtered ? "Try a different search or clear the filters." : emptyDescription}
            />
          }
        />
      </Panel>
      <ConfirmDialog
        open={removing !== null}
        onOpenChange={(open) => {
          if (!open) setRemoving(null)
        }}
        title={`Remove ${removing?.name ?? "member"}?`}
        description={removing ? removeDescription(removing) : undefined}
        confirmLabel="Remove member"
        onConfirm={() => confirmAction(() => actions.remove(removing!.id), "Member removed", refresh, errorText)}
      />
    </>
  )
}
