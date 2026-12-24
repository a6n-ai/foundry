"use client"

import { Button } from "../../button"
import { Checkbox } from "../../checkbox"
import { Input } from "../../input"
import { Label } from "../../label"
import { toast } from "../../toast"
import { type FormEvent, useState } from "react"
import { FormError } from "../form-error"
import { ResponsiveDialog } from "../responsive-dialog"
import { RowMenu } from "../row-menu"
import { confirmAction, runAction } from "../run-action"
import { SettingsCard } from "../settings-card"
import type { ActionResult, Host, Person, TeamRow } from "./types"

type TeamActions = {
  create(name: string): Promise<ActionResult>
  rename(id: string, name: string): Promise<ActionResult>
  remove(id: string): Promise<ActionResult>
  addMember(teamId: string, userId: string): Promise<ActionResult>
  removeMember(teamId: string, userId: string): Promise<ActionResult>
}

function TeamNameDialog({ team, actions, errorText, onChanged, onClose }: Host & { team: TeamRow | null; actions: TeamActions; onClose: () => void }) {
  const [name, setName] = useState(team?.name ?? "")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      await confirmAction(
        () => (team ? actions.rename(team.id, name) : actions.create(name)),
        team ? "Team renamed" : `Team ${name.trim()} created`,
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
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={team ? `Rename ${team.name}` : "Create team"}>
      <form onSubmit={submit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="team-name">Name</Label>
          <Input id="team-name" required maxLength={64} value={name} onChange={(e) => setName(e.target.value)} />
        </div>
        <FormError error={error} />
        <div className="flex justify-end gap-2">
          <Button type="button" variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={pending}>
            {team ? "Save name" : "Create team"}
          </Button>
        </div>
      </form>
    </ResponsiveDialog>
  )
}

// Each tick saves at once, like Vercel's team member pickers.
function TeamMembersDialog({
  team,
  people,
  actions,
  errorText,
  onChanged,
  onClose,
}: Host & { team: TeamRow; people: Person[]; actions: TeamActions; onClose: () => void }) {
  const [inTeam, setInTeam] = useState(new Set(team.members.map((m) => m.userId)))

  async function toggle(userId: string, on: boolean) {
    try {
      const res = on ? await actions.addMember(team.id, userId) : await actions.removeMember(team.id, userId)
      if (!res.ok) return void toast.error(errorText(new Error(res.code)))
      setInTeam((s) => {
        const next = new Set(s)
        if (on) next.add(userId)
        else next.delete(userId)
        return next
      })
      await onChanged()
    } catch (err) {
      toast.error(errorText(err))
    }
  }

  return (
    <ResponsiveDialog open onOpenChange={(o) => !o && onClose()} title={`Members of ${team.name}`}>
      <ul className="grid gap-2">
        {people.map((p) => (
          <li key={p.id}>
            <label htmlFor={`team-member-${p.id}`} className="flex items-center gap-2 text-sm">
              <Checkbox id={`team-member-${p.id}`} checked={inTeam.has(p.id)} onCheckedChange={(on) => void toggle(p.id, on === true)} />
              {p.name}
            </label>
          </li>
        ))}
      </ul>
      <div className="mt-4 flex justify-end">
        <Button variant="outline" onClick={onClose}>
          Done
        </Button>
      </div>
    </ResponsiveDialog>
  )
}

export function TeamsScreen({
  teams,
  people,
  canCreate,
  canDelete,
  actions,
  errorText,
  onChanged,
}: Host & { teams: TeamRow[]; people: Person[]; canCreate: boolean; canDelete: boolean; actions: TeamActions }) {
  const [naming, setNaming] = useState<TeamRow | "new" | null>(null)
  const [editing, setEditing] = useState<TeamRow | null>(null)
  const remove = (t: TeamRow) => void runAction(() => actions.remove(t.id), `Team ${t.name} deleted`, async () => onChanged(), errorText)

  return (
    <div className="px-4 pb-8">
      <SettingsCard
        title="Teams"
        description="Group people in this organisation. Someone can be in several teams."
        footer={teams.length === 0 ? "No teams yet." : `${teams.length} ${teams.length === 1 ? "team" : "teams"}`}
        action={canCreate ? <Button onClick={() => setNaming("new")}>Create team</Button> : undefined}
      >
        {teams.length === 0 ? null : (
          <ul className="grid divide-y">
            {teams.map((t) => (
              <li key={t.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                <div className="grid min-w-0 flex-1 gap-1">
                  <span className="font-medium text-(--strong)">{t.name}</span>
                  <span className="truncate text-sm text-muted-foreground">
                    {t.members.length === 0 ? "No members" : t.members.map((m) => m.name).join(", ")}
                  </span>
                </div>
                {t.locked ? (
                  <span className="text-sm text-muted-foreground">Managed by roles</span>
                ) : (
                  <RowMenu
                    label={`Actions for ${t.name}`}
                    actions={[
                      { label: "Manage members", onSelect: () => setEditing(t) },
                      { label: "Rename team", onSelect: () => setNaming(t) },
                      { label: "Delete team", destructive: true, hidden: !canDelete, onSelect: () => remove(t) },
                    ]}
                  />
                )}
              </li>
            ))}
          </ul>
        )}
      </SettingsCard>
      {naming ? (
        <TeamNameDialog
          key={naming === "new" ? "new" : naming.id}
          team={naming === "new" ? null : naming}
          actions={actions}
          errorText={errorText}
          onChanged={onChanged}
          onClose={() => setNaming(null)}
        />
      ) : null}
      {editing ? (
        <TeamMembersDialog team={editing} people={people} actions={actions} errorText={errorText} onChanged={onChanged} onClose={() => setEditing(null)} />
      ) : null}
    </div>
  )
}
