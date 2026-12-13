"use client"

import { type FormEvent } from "react"
import { ChevronLeftIcon, ChevronRightIcon } from "lucide-react"
import { Button } from "../button"
import { Input } from "../input"
import { ConsoleLink, useConsoleRouter } from "./router"
import { withParam } from "./search-param"

// The first, the last and the neighbours of the current page. A single skipped number is shown; more is a gap (0).
function around(page: number, pages: number) {
  const shown = [...new Set([1, page - 1, page, page + 1, pages])].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b)
  return shown.flatMap((n, i) => {
    const skipped = n - (shown[i - 1] ?? 0) - 1
    return skipped === 1 ? [n - 1, n] : skipped > 1 ? [0, n] : [n]
  })
}

/** Give `pages` when the total is known, for numbered pages and a go-to box; `hasNext` alone draws Previous and Next. */
export function Pager({ page, hasNext, pages, param = "page" }: { page: number; hasNext?: boolean; pages?: number; param?: string }) {
  const router = useConsoleRouter()
  const to = router.usePathname()
  const search = router.useSearch()
  const navigate = router.useNavigate()
  const at = (n: number) => withParam(search, param, n > 1 ? String(n) : "", [])
  const next = pages === undefined ? hasNext : page < pages
  if (page <= 1 && !next) return null

  const goTo = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const typed = String(new FormData(e.currentTarget).get(param)).trim()
    if (typed) navigate({ search: at(Math.min(pages!, Math.max(1, Math.floor(Number(typed)) || 1))) })
  }

  return (
    <nav aria-label="Pagination" className="flex flex-wrap items-center justify-end gap-2 px-4 pb-4">
      {pages === undefined ? null : <span className="mr-auto text-sm text-muted-foreground tabular-nums">{`Page ${page} of ${pages}`}</span>}
      {page > 1 ? (
        <Button variant="outline" render={<ConsoleLink to={to} search={at(page - 1)} />}>
          <ChevronLeftIcon />
          Previous
        </Button>
      ) : null}
      {pages === undefined
        ? null
        : around(page, pages).map((n, i) =>
            n ? (
              <Button
                key={n}
                size="icon"
                variant={n === page ? "secondary" : "ghost"}
                className="tabular-nums"
                aria-label={`Page ${n}`}
                aria-current={n === page ? "page" : undefined}
                render={<ConsoleLink to={to} search={at(n)} />}
              >
                {n}
              </Button>
            ) : (
              <span key={`gap-${i}`} aria-hidden className="px-1 text-muted-foreground">
                …
              </span>
            ),
          )}
      {next ? (
        <Button variant="outline" render={<ConsoleLink to={to} search={at(page + 1)} />}>
          Next
          <ChevronRightIcon />
        </Button>
      ) : null}
      {pages === undefined ? null : (
        // noValidate: a number past the end goes to the last page instead of being refused by the browser.
        <form key={page} onSubmit={goTo} noValidate className="flex items-center gap-2 text-sm text-muted-foreground">
          Go to
          <Input name={param} type="number" inputMode="numeric" min={1} max={pages} aria-label="Go to page" className="w-16" />
        </form>
      )}
    </nav>
  )
}
