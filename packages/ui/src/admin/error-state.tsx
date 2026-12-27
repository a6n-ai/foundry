"use client"

import * as React from "react"
import { Button } from "../button"
import { showError } from "../toast"
import { AlertCircleIcon, LockIcon } from "lucide-react"
import { EmptyState } from "./empty-state"

const DEFAULT_MESSAGE = "Something went wrong. Try again."

export function ErrorState({ error, onRetry, errorText }: { error: unknown; onRetry?: () => void; errorText?: (err: unknown) => string }) {
  const message = errorText ? errorText(error) : DEFAULT_MESSAGE
  React.useEffect(() => showError(message), [message])
  return (
    <div>
      <EmptyState
        icon={AlertCircleIcon}
        title={message}
        action={onRetry ? <Button variant="outline" onClick={onRetry}>Retry</Button> : undefined}
      />
    </div>
  )
}

export function DeniedState({ title = "No access", description = "Ask an admin to give you access to this page." }: { title?: string; description?: string }) {
  return <EmptyState icon={LockIcon} title={title} description={description} />
}
