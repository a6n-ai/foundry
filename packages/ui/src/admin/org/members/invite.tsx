"use client"

import { Button } from "../../../button"
import { Input } from "../../../input"
import { Label } from "../../../label"
import { toast } from "../../../toast"
import { type FormEvent, useId, useState } from "react"
import { CreateDialog } from "../../create-dialog"
import { FormError } from "../../form-error"
import { SettingsCard } from "../../settings-card"
import type { Host, InviteResult, RoleOption } from "../types"
import { RoleSelect } from "./role-select"

export async function copyLink(link: string) {
  try {
    await navigator.clipboard.writeText(link)
    toast.success("Invite link copied")
  } catch {
    toast.error("Could not copy. Select the link and copy it by hand.")
  }
}

export type Invite = (i: { email: string; name: string; role: string }) => Promise<InviteResult>

export type InviteOptions = {
  /** Off for apps that take the name from the person's account; `invite` then gets "". */
  askName?: boolean
  defaultRole?: string
  inviteFooter?: string
}

type InviteProps = Host & InviteOptions & { roles: RoleOption[]; invite: Invite }

type Result = { sent: boolean; inviteLink: string; email: string; reason?: string }

// `inline` renders the form as the members page card: fields in one row, Invite in the card footer.
export function InviteForm({
  done,
  roles,
  invite,
  errorText,
  onChanged,
  inline = false,
  askName = true,
  defaultRole,
  inviteFooter = "Roles decide what each person can do. Edit them in Roles.",
}: InviteProps & { done: () => void; inline?: boolean }) {
  const [email, setEmail] = useState("")
  const [name, setName] = useState("")
  const [role, setRole] = useState(defaultRole ?? roles.find((r) => r.name === "member")?.name ?? roles[0]?.name ?? "member")
  const [error, setError] = useState<string | null>(null)
  const [pending, setPending] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const formId = useId()

  async function submit(e: FormEvent) {
    e.preventDefault()
    setError(null)
    setPending(true)
    try {
      const res = await invite({ email, name, role })
      if (!res.ok) return setError(errorText(new Error(res.code)))
      setResult({ sent: res.sent, inviteLink: res.inviteLink, email: email.trim().toLowerCase(), reason: res.reason })
      await onChanged()
    } catch (err) {
      setError(errorText(err))
    } finally {
      setPending(false)
    }
  }

  if (result) {
    const finished = (
      <div className="grid gap-4">
        <p className="text-sm" role="status">
          {result.sent
            ? `Invite sent to ${result.email}.`
            : `The invite to ${result.email} could not be sent. ${result.reason ? `${errorText(new Error(result.reason))} ` : ""}Copy the link and send it another way.`}
        </p>
        {result.sent ? null : (
          <Input readOnly value={result.inviteLink} aria-label="Invite link" onFocus={(e) => e.currentTarget.select()} />
        )}
        <div className="flex gap-2">
          {result.sent ? null : <Button onClick={() => void copyLink(result.inviteLink)}>Copy link</Button>}
          <Button variant="outline" onClick={done}>
            Done
          </Button>
        </div>
      </div>
    )
    return inline ? <SettingsCard title="Invite team members">{finished}</SettingsCard> : finished
  }

  const form = (
    <form id={formId} onSubmit={submit} className={inline ? `grid gap-3 ${askName ? "sm:grid-cols-[1fr_1fr_auto]" : "sm:grid-cols-[1fr_auto]"}` : "grid gap-4"}>
      <div className="grid gap-2">
        <Label htmlFor={`${formId}-email`}>Email</Label>
        <Input id={`${formId}-email`} type="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      {askName ? (
        <div className="grid gap-2">
          <Label htmlFor={`${formId}-name`}>Name</Label>
          <Input id={`${formId}-name`} required value={name} onChange={(e) => setName(e.target.value)} />
        </div>
      ) : null}
      <div className="grid gap-2">
        <Label>Role</Label>
        <RoleSelect value={role} roles={roles} onChange={setRole} label="Role" />
      </div>
      {inline ? null : <Button type="submit" disabled={pending}>Send invite</Button>}
      <div className={inline ? "sm:col-span-full" : undefined}>
        <FormError error={error} />
      </div>
    </form>
  )
  if (!inline) return form
  return (
    <SettingsCard
      title="Invite team members"
      description="They get an email to set a password."
      footer={inviteFooter}
      action={
        <Button type="submit" form={formId} disabled={pending}>
          Invite
        </Button>
      }
    >
      {form}
    </SettingsCard>
  )
}

// Without `open` it renders its own "Invite" trigger.
export function InviteDialog({ open, onOpenChange, ...props }: InviteProps & { open?: boolean; onOpenChange?: (open: boolean) => void }) {
  return (
    <CreateDialog trigger={open === undefined ? "Invite" : undefined} open={open} onOpenChange={onOpenChange} title="Invite a team member">
      {(done) => <InviteForm {...props} done={done} />}
    </CreateDialog>
  )
}
