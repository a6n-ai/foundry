"use client"

import { useEffect, useRef, useState } from "react"
import { SearchInput, Toolbar } from "../../toolbar"
import { FilterBar, filterMembers, memberFacets, type MemberSearch } from "./filters"
import { type Invite, InviteForm, type InviteOptions } from "./invite"
import type { MemberRow } from "../types"
import { TeamTable, type TeamTableProps } from "./table"

export { FilterBar, filterMembers, memberFacets, memberStatus, STATUS_FACET, type MemberSearch, type MemberStatus } from "./filters"
export { InviteDialog } from "./invite"
export { RoleSelect, roleLabel } from "./role-select"

// The same typing delay as useUrlFilter, but through props: the app owns where the search lives.
function useSearchText(search: MemberSearch, onSearch: (next: MemberSearch) => void) {
  const current = search.q ?? ""
  const [value, setValue] = useState(current)
  const pushed = useRef(current)

  useEffect(() => {
    if (current === pushed.current) return
    pushed.current = current
    setValue(current)
  }, [current])

  useEffect(() => {
    const next = value.trim()
    if (next === pushed.current) return
    const t = setTimeout(() => {
      pushed.current = next
      onSearch({ ...search, q: next || undefined })
    }, 300)
    return () => clearTimeout(t)
  }, [value, search, onSearch])

  return [value, setValue] as const
}

export function MembersScreen<M extends MemberRow>({
  search,
  onSearch,
  actions,
  members,
  askName,
  defaultRole,
  inviteFooter,
  ...table
}: Omit<TeamTableProps<M>, "actions"> & InviteOptions & {
  search: MemberSearch
  onSearch: (next: MemberSearch) => void
  actions: TeamTableProps<M>["actions"] & { invite: Invite }
}) {
  const [q, setQ] = useSearchText(search, onSearch)
  const [round, setRound] = useState(0)
  const { roles, errorText, onChanged } = table
  return (
    <div className="grid min-w-0 content-start gap-6 px-4 pb-8">
      <InviteForm key={round} inline roles={roles} invite={actions.invite} errorText={errorText} onChanged={onChanged} done={() => setRound(round + 1)} askName={askName} defaultRole={defaultRole} inviteFooter={inviteFooter} />
      <section aria-label="Members" className="grid [&>div:first-child]:px-0 [&_[data-slot=card-content]]:mx-0 [&_[data-slot=card-content]]:mb-0">
        <Toolbar
          search={<SearchInput value={q} onChange={setQ} placeholder="Search name or email" />}
          filters={<FilterBar facets={memberFacets(roles.map((r) => r.name))} value={search} onChange={onSearch} />}
        />
        <TeamTable {...table} actions={actions} members={filterMembers(members, search)} filtered={Boolean(search.q || search.role || search.status)} />
      </section>
    </div>
  )
}
