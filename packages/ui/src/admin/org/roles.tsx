"use client"

import { Badge } from "../../badge"
import { Button } from "../../button"
import { Checkbox } from "../../checkbox"
import { Input } from "../../input"
import { Label } from "../../label"
import { type FormEvent, useState } from "react"
import { FormError } from "../form-error"
import { ResponsiveDialog } from "../responsive-dialog"
import { RowMenu } from "../row-menu"
import { confirmAction, runAction } from "../run-action"
import { SettingsCard } from "../settings-card"
import { roleLabel } from "./members/role-select"
import type { ActionResult, Host, PermissionGroup, RoleRow } from "./types"

type RoleInput = { name: string; permissions: string[] }
type RoleActions = {
  create(i: RoleInput): Promise<ActionResult>
  update(i: RoleInput): Promise<ActionResult>
  remove(name: string): Promise<ActionResult>
}
type Mode = { kind: "create" } | ({ kind: "edit" } & RoleInput)

const countOf = (n: number, noun: string) => `${n} ${noun}${n === 1 ? "" : "s"}`

// Ticks you cannot grant stay disabled: nobody can build a role stronger than their own.
function PermissionGrid({
  groups,
  value,
  onChange,
  mine,
}: {
  groups: PermissionGroup[]
  value: string[]
  onChange: (next: string[]) => void
  mine: string[]
}) {
  const toggle = (p: string, on: boolean) => onChange(on ? [...new Set([...value, p])] : value.filter((x) => x !== p))
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      {groups.map((g) => (
        <fieldset key={g.resource} className="grid content-start gap-2">
          <legend className="mb-1 text-sm font-medium text-(--strong)">{g.label}</legend>
          {g.actions.map((a) => {
            const id = `perm-${a.permission.replace(":", "-")}`
            const allowed = mine.includes(a.permission)
            return (
              <label key={a.permission} htmlFor={id} className="flex items-center gap-2 text-sm data-[off=true]:text-muted-foreground" data-off={!allowed}>
                <Checkbox id={id} checked={value.includes(a.permission)} disabled={!allowed} onCheckedChange={(on) => toggle(a.permission, on === true)} />
                {a.label}
              </label>
            )
          })}
        </fieldset>
      ))}
    </div>
  )
}

function RoleDialog({
  mode,
  groups,
  mine,
  actions,
  errorText,
  onChanged,
  onClose,
}: Host & { mode: Mode; groups: PermissionGroup[]; mine: string[]; actions: RoleActions; onClose: () => void }) {
  const [name, setName] = useState(mode.kind === "edit" ? mode.name : "")
  const [perms, setPerms] = useState(mode.kind === "edit" ? mode.permissions : [])
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    const data = { name: name.trim().toLowerCase(), permissions: perms }
    try {
      await confirmAction(
        () => (mode.kind === "create" ? actions.create(data) : actions.update(data)),
        mode.kind === "create" ? `Role ${data.name} created` : `Role ${data.name} saved`,
        async () => {
          onClose()
          await onChanged()
        },
        errorText,
      )
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setPending(false)
    }
  }

  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={mode.kind === "create" ? "Create role" : `Edit ${mode.name}`}>
      <form onSubmit={submit} className="grid gap-5">
        {mode.kind === "create" ? (
          <div className="grid gap-2">
            <Label htmlFor="role-name">Name</Label>
            <Input id="role-name" required maxLength={32} placeholder="sales-lead" value={name} onChange={(e) => setName(e.target.value)} />
            <p className="text-sm text-muted-foreground">Lowercase letters, numbers, - and _. The name cannot change later.</p>
          </div>
        ) : null}
        <PermissionGrid groups={groups} value={perms} onChange={setPerms} mine={mine} />
        <FormError error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending || perms.length === 0}>
            {mode.kind === "create" ? "Create role" : "Save role"}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  )
}

export function RolesScreen({
  roles,
  groups,
  mine,
  canCreate,
  canUpdate,
  canDelete,
  actions,
  errorText,
  onChanged,
  showPermissions = false,
  description = "What each role can do in this organisation. Owner, Admin and Member are built in; create your own for anything else.",
  footer = "People get a role when they are invited, and an admin can change it on Members.",
}: Host & {
  showPermissions?: boolean
  description?: string
  footer?: string
  roles: RoleRow[]
  groups: PermissionGroup[]
  mine: string[]
  canCreate: boolean
  canUpdate: boolean
  canDelete: boolean
  actions: RoleActions
}) {
  const [dialog, setDialog] = useState<Mode | null>(null)
  const remove = (name: string) => void runAction(() => actions.remove(name), `Role ${name} deleted`, async () => onChanged(), errorText)

  return (
    <div className="px-4 pb-8">
      <SettingsCard
        title="Roles"
        description={description}
        footer={footer}
        action={canCreate ? <Button onClick={() => setDialog({ kind: "create" })}>Create role</Button> : undefined}
      >
        <ul className="grid divide-y">
          {roles.map((r) => (
            <li key={r.name} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
              <div className="grid min-w-0 flex-1 gap-1">
                <span className="flex items-center gap-2 font-medium text-(--strong)">
                  {roleLabel(r.name)}
                  {r.builtIn ? <Badge variant="outline">Built-in</Badge> : null}
                </span>
                <span className="text-sm text-muted-foreground">
                  {countOf(r.permissions.length, "permission")} · {countOf(r.memberCount, "member")}
                </span>
                {showPermissions
                  ? groups.map((g) => {
                      const held = g.actions.filter((a) => r.permissions.includes(a.permission))
                      return held.length ? (
                        <span key={g.resource} className="text-sm">
                          {`${g.label}: ${held.map((a) => a.label).join(", ")}`}
                        </span>
                      ) : null
                    })
                  : null}
              </div>
              {r.builtIn ? null : (
                <RowMenu
                  label={`Actions for ${r.name}`}
                  actions={[
                    { label: "Edit role", hidden: !canUpdate, onSelect: () => setDialog({ kind: "edit", name: r.name, permissions: r.permissions }) },
                    { label: "Delete role", destructive: true, hidden: !canDelete, onSelect: () => remove(r.name) },
                  ]}
                />
              )}
            </li>
          ))}
        </ul>
      </SettingsCard>
      {dialog ? (
        <RoleDialog
          key={dialog.kind === "edit" ? dialog.name : "new"}
          mode={dialog}
          groups={groups}
          mine={mine}
          actions={actions}
          errorText={errorText}
          onChanged={onChanged}
          onClose={() => setDialog(null)}
        />
      ) : null}
    </div>
  )
}
