"use client"

import { useId, type ComponentProps } from "react"
import { cn } from "../cn"
import { Input } from "../input"

export type DestructiveConfirmationInputProps = Omit<ComponentProps<typeof Input>, "aria-label"> & {
  verificationPhrase: string
  verificationLabel?: string
  error?: string | globalThis.Error | null
}

export function DestructiveConfirmationInput({
  verificationPhrase,
  verificationLabel,
  error,
  id,
  className,
  ...props
}: DestructiveConfirmationInputProps) {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const labelId = `${inputId}-label`
  const errorId = `${inputId}-error`
  const errorMessage =
    error instanceof globalThis.Error ? error.message : (error ?? null)

  return (
    <div data-slot="destructive-confirmation-input" className="grid gap-1.5">
      <label
        id={labelId}
        htmlFor={inputId}
        translate="no"
        className="notranslate text-sm leading-snug text-foreground"
      >
        To confirm, type {verificationLabel ? `the ${verificationLabel} ` : ""}
        &ldquo;
        <span
          lang="zxx"
          dir="ltr"
          translate="no"
          className="notranslate font-mono font-medium"
        >
          {verificationPhrase}
        </span>
        &rdquo;
      </label>
      <Input
        id={inputId}
        aria-labelledby={labelId}
        aria-invalid={errorMessage ? true : undefined}
        aria-describedby={errorMessage ? errorId : undefined}
        translate="no"
        lang="zxx"
        dir="ltr"
        autoComplete="off"
        autoCorrect="off"
        autoCapitalize="none"
        spellCheck={false}
        className={cn("notranslate font-mono", className)}
        {...props}
      />
      {errorMessage ? (
        <p id={errorId} role="alert" className="text-sm text-destructive">
          {errorMessage}
        </p>
      ) : null}
    </div>
  )
}
